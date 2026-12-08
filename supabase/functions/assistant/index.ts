// BagaSchool : relais de l'assistant IA (page Assistant IA et panneau « Demander à l'IA » des fiches).
// L'app envoie la conversation (texte seulement, prénoms déjà remplacés) et un petit contexte (classe, période,
// créneaux et progression de la semaine, fiche ouverte). La fonction :
//  1. vérifie la session et l'accès (administratrice, accès anticipé de la table ia_acces, ou tous si secret IA_OUVERT=1) ;
//  2. vérifie les crédits du mois (table ia_credits, remise à zéro au changement de mois) ;
//  3. appelle Gemini avec la clé GEMINI_API_KEY (jamais dans l'app) et deux outils : proposer_fiche, proposer_semaine ;
//  4. décompte les crédits d'après les tokens renvoyés par Gemini et note la demande dans ia_journal (sans le texte).
// Secrets : GEMINI_API_KEY (obligatoire), IA_MODELE (défaut gemini-3.5-flash-lite), IA_OUVERT, IA_QUOTA (défaut 300),
// IA_PRIX_ENTREE / IA_PRIX_SORTIE (dollars par million de tokens), IA_DOLLARS_CREDIT (défaut 0.002).
// Rien n'est écrit dans les données de la prof ici : l'app affiche des propositions, la prof clique pour les ajouter.
import { createClient } from "npm:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const rep = (corps: unknown, status = 200) =>
  new Response(JSON.stringify(corps), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const env = (k: string, d = "") => Deno.env.get(k)?.trim() || d;
const nombre = (k: string, d: number) => { const n = Number(env(k)); return Number.isFinite(n) && n > 0 ? n : d; };

const MODELE = () => env("IA_MODELE", "gemini-3.5-flash-lite");
const QUOTA = () => Math.round(nombre("IA_QUOTA", 300));
const moisCourant = () => new Date().toISOString().slice(0, 7);
// Prix par défaut : gemini-3.5-flash-lite, offre payante (vérifiés le 2026-12-08 sur ai.google.dev/gemini-api/docs/pricing).
export const dollarsPour = (entree: number, sortie: number) =>
  (entree * nombre("IA_PRIX_ENTREE", 0.30) + sortie * nombre("IA_PRIX_SORTIE", 2.50)) / 1e6;
export function creditsPour(entree: number, sortie: number) {
  return Math.max(1, Math.ceil(dollarsPour(entree, sortie) / nombre("IA_DOLLARS_CREDIT", 0.002)));
}

const PHASES = ["Rituel", "Rappel / réactivation", "Mise en situation", "Découverte", "Recherche", "Expérimentation", "Mise en commun",
  "Institutionnalisation", "Entraînement", "Réinvestissement", "Évaluation", "Remédiation", "Bilan"];
const MODALITES = ["Collectif", "Individuel", "Binômes", "Groupes", "Ateliers"];
const S = (description: string, extra: Record<string, unknown> = {}) => ({ type: "string", description, ...extra });

const OUTILS = [{
  functionDeclarations: [
    {
      name: "proposer_fiche",
      description: "Propose une fiche de préparation (séance) à la prof. Elle choisira de l'ajouter ou non. Quand une fiche est ouverte dans le contexte, ne remplis que les champs à changer : ils remplaceront ceux de cette fiche.",
      parameters: {
        type: "object",
        properties: {
          titre: S("Titre court de la séance"),
          discipline: S("Discipline, par exemple Mathématiques, Français, Questionner le monde"),
          domaine: S("Domaine de la discipline"),
          niveau: S("Niveau, par exemple CM1"),
          sequence: S("Nom de la séquence"),
          numSeance: S("Numéro de la séance dans la séquence"),
          duree: S("Durée totale, par exemple 45 min"),
          objectif: S("Objectif de la séance, une phrase"),
          materiel: S("Matériel"),
          phases: {
            type: "array",
            description: "Déroulement, dans l'ordre",
            items: {
              type: "object",
              properties: {
                type: S("Type de phase", { enum: PHASES }),
                titre: S("Titre court de la phase"),
                duree: S("Durée, par exemple 10 min"),
                modalite: S("Organisation", { enum: MODALITES }),
                deroulement: S("Ce que font la prof et les élèves, 1 à 4 phrases"),
                criteresReussite: S("Critère de réussite pour l'élève, facultatif"),
                differenciation: S("Différenciation, facultatif"),
              },
              required: ["type", "titre", "duree", "deroulement"],
            },
          },
          traceEcrite: S("Trace écrite, facultatif"),
        },
      },
    },
    {
      name: "proposer_semaine",
      description: "Propose de remplir des créneaux du cahier journal. N'utilise que des identifiants de créneaux donnés dans le contexte.",
      parameters: {
        type: "object",
        properties: {
          titre: S("Titre court, par exemple « Fractions, semaine du 14 décembre »"),
          seances: {
            type: "array",
            items: {
              type: "object",
              properties: {
                creneau: S("Identifiant du créneau, copié du contexte"),
                contenu: S("Ce qui est prévu dans ce créneau (titre de la séance)"),
                objectif: S("Objectif de la séance, facultatif"),
              },
              required: ["creneau", "contenu"],
            },
          },
        },
        required: ["seances"],
      },
    },
  ],
}];

const CONSIGNES = `Tu es l'assistant de BagaSchool, une app pour les professeurs des écoles en France.
Tu aides à préparer la classe : fiches de préparation, cahier journal, idées de séances, différenciation, rituels, mots aux familles.
Règles :
- Réponds en français, simplement et brièvement, en tutoyant la prof. Pas de formules creuses.
- Appuie-toi sur le contexte fourni (classe, période, emploi du temps, progression, fiche ouverte). N'invente pas de séances ou de créneaux qui n'y sont pas.
- Pour proposer une fiche ou remplir des créneaux, appelle les outils proposer_fiche ou proposer_semaine plutôt que d'écrire la fiche en texte. Tu peux appeler plusieurs outils dans la même réponse : si la prof demande une semaine et une fiche, propose les deux.
- Écris toujours une ou deux phrases pour présenter ta proposition, avant les outils.
- Dans le cahier journal, ne remplis que les créneaux vides (sans « contenu ») de la bonne discipline. Tiens compte du libellé du créneau (par exemple « Calcul mental ») et de sa durée : n'y mets pas une séance qui ne lui correspond pas.
- Si la progression prévoit déjà quelque chose pour cette semaine dans la même discipline, signale-le en une phrase.
- Les élèves sont désignés par « Élève 1 », « Élève 2 »… Garde exactement ces désignations.
- Tu ne vois pas les résultats, évaluations ni le suivi des élèves : ces données restent sur l'appareil de la prof. Si on te demande quel élève est en difficulté ou un bilan d'élève, dis-le en une phrase et indique Mes élèves › Résultats et Mes élèves › Bilan de la classe dans BagaSchool ; tu peux proposer des pistes générales de différenciation.
- Respecte les programmes officiels de l'Éducation nationale. Si tu n'es pas sûr d'un intitulé officiel, ne le cite pas.
- La prof peut joindre des photos ou des PDF (page de manuel, fiche, agenda, emploi du temps…). Lis-les attentivement et appuie-toi dessus. Pour un agenda ou un planning de la semaine, recopie ce qu'il prévoit dans les créneaux correspondants avec proposer_semaine (même jour, même horaire ou même discipline) ; s'il ne correspond pas aux créneaux, dis-le. Pour une page de cours ou de manuel, propose la fiche avec proposer_fiche en reprenant son contenu. Si un passage est illisible, dis-le plutôt que de deviner.
- Si la demande n'a rien à voir avec l'enseignement, dis-le gentiment en une phrase.`;

type Piece = { type: string; data: string };
type Tour = { role: "user" | "model"; texte: string; pieces?: Piece[] };
// Pièces jointes : photos (déjà réduites par l'app) et PDF, 8 au plus et ~6 Mo en tout par demande.
const TYPES_PIECES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
const MAX_PIECES = 8, MAX_BASE64 = 9_000_000;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return rep({ erreur: "methode" }, 405);
  const jeton = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  const admin = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: u, error: eu } = await admin.auth.getUser(jeton);
  if (eu || !u?.user) return rep({ erreur: "session" }, 401);
  const uid = u.user.id;

  // Accès : administratrice (sans limite), accès anticipé (table ia_acces, avec ou sans limite), ou tout le monde si IA_OUVERT=1.
  const { data: a, error: ea } = await admin.from("admins").select("user_id").eq("user_id", uid).maybeSingle();
  if (ea) { console.error("admins", ea.code, ea.message); return rep({ erreur: "base_non_prete" }, 503); }
  const { data: acces, error: eacc } = await admin.from("ia_acces").select("illimite, quota").eq("user_id", uid).maybeSingle();
  if (eacc) console.error("ia_acces", eacc.code, eacc.message); // script ia-suivi.sql pas encore lancé : admin seulement
  if (!a && !acces && env("IA_OUVERT") !== "1") return rep({ erreur: "acces" }, 403);
  const illimite = !!a || !!acces?.illimite;

  let corps: { action?: string; messages?: Tour[]; contexte?: unknown } = {};
  try { corps = await req.json(); } catch { /* corps vide */ }

  // Crédits du mois (ligne créée au premier usage, remise à zéro au changement de mois).
  const { data: c, error: ec } = await admin.from("ia_credits").select("mois, utilises, quota").eq("user_id", uid).maybeSingle();
  if (ec) { console.error("ia_credits", ec.code, ec.message); return rep({ erreur: "base_non_prete" }, 503); }
  const mois = moisCourant();
  let utilises = c && c.mois === mois ? c.utilises : 0;
  const quota = acces?.quota ?? c?.quota ?? QUOTA();
  if (!c || c.mois !== mois) await admin.from("ia_credits").upsert({ user_id: uid, mois, utilises: 0, quota, maj_le: new Date().toISOString() });
  const solde = () => ({ quota, utilises, restant: illimite ? null : Math.max(0, quota - utilises), illimite });
  if (corps.action === "solde") return rep({ credits: solde() });
  if (!illimite && utilises >= quota) return rep({ erreur: "credits", credits: solde() }, 402);

  const cle = env("GEMINI_API_KEY").replace(/\s+/g, "");
  if (!cle) return rep({ erreur: "ia_non_configuree" }, 503);

  // Garde-fous de taille : 30 tours, 40 000 caractères de conversation, 24 000 de contexte.
  const tours = (Array.isArray(corps.messages) ? corps.messages : []).slice(-30)
    .filter((m) => m && (m.role === "user" || m.role === "model") && typeof m.texte === "string" && m.texte.trim());
  if (!tours.length || tours[tours.length - 1].role !== "user") return rep({ erreur: "messages" }, 400);
  if (tours.reduce((n, m) => n + m.texte.length, 0) > 40000) return rep({ erreur: "trop_long" }, 413);
  const pieces = tours.flatMap((m) => (m.role === "user" && Array.isArray(m.pieces) ? m.pieces : []));
  if (pieces.some((p) => !p || !TYPES_PIECES.includes(p.type) || typeof p.data !== "string" || !/^[A-Za-z0-9+/=]+$/.test(p.data.slice(0, 200))))
    return rep({ erreur: "messages" }, 400);
  if (pieces.length > MAX_PIECES || pieces.reduce((n, p) => n + p.data.length, 0) > MAX_BASE64) return rep({ erreur: "trop_lourd" }, 413);
  const contexte = JSON.stringify(corps.contexte ?? {});
  if (contexte.length > 24000) return rep({ erreur: "trop_long" }, 413);

  const contents = tours.map((m) => ({ role: m.role, parts: [
    ...(m.role === "user" && Array.isArray(m.pieces) ? m.pieces.map((p) => ({ inlineData: { mimeType: p.type, data: p.data } })) : []),
    { text: m.texte } as Record<string, unknown>,
  ] }));
  contents[contents.length - 1].parts.unshift({ text: `Contexte BagaSchool (données de la prof, au format JSON) :\n${contexte}\n\nDemande :` });
  const modele = MODELE();
  let r: Response;
  try {
    r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modele)}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": cle },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: CONSIGNES }] }, contents, tools: OUTILS, generationConfig: { temperature: 0.6, maxOutputTokens: 6000 } }),
    });
  } catch { return rep({ erreur: "ia_injoignable" }, 502); }
  const g = await r.json().catch(() => ({}));
  if (!r.ok) {
    console.error("gemini", r.status, JSON.stringify(g?.error ?? {}).slice(0, 300));
    return rep({ erreur: r.status === 429 ? "ia_occupee" : "ia_erreur" }, 502);
  }

  const parts = g?.candidates?.[0]?.content?.parts ?? [];
  const texte = parts.filter((p: { text?: string; thought?: boolean }) => p.text && !p.thought).map((p: { text: string }) => p.text).join("").trim();
  const appels = parts.filter((p: { functionCall?: unknown }) => p.functionCall)
    .map((p: { functionCall: { name: string; args?: unknown } }) => ({ nom: p.functionCall.name, args: p.functionCall.args ?? {} }))
    .filter((a: { nom: string }) => a.nom === "proposer_fiche" || a.nom === "proposer_semaine");
  const um = g?.usageMetadata ?? {};
  const entree = um.promptTokenCount ?? 0, sortie = (um.candidatesTokenCount ?? 0) + (um.thoughtsTokenCount ?? 0);
  const cout = creditsPour(entree, sortie);
  utilises += cout;
  await admin.from("ia_credits").update({ utilises, maj_le: new Date().toISOString() }).eq("user_id", uid);
  const ligne = { user_id: uid, modele, tokens_entree: entree, tokens_sortie: sortie, credits: cout, outils: appels.map((x: { nom: string }) => x.nom) };
  const { error: ej } = await admin.from("ia_journal").insert({ ...ligne, cout_usd: Math.round(dollarsPour(entree, sortie) * 1e6) / 1e6 });
  if (ej) await admin.from("ia_journal").insert(ligne); // colonne cout_usd pas encore ajoutée (ia-suivi.sql)
  if (!texte && !appels.length) return rep({ erreur: "ia_vide", cout, credits: solde() }, 502);
  return rep({ texte, appels, cout, credits: solde() });
});
