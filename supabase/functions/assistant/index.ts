// BagaSchool : relais de l'assistant IA (page Assistant IA et panneau « Demander à l'IA » des fiches).
// L'app envoie la conversation (texte seulement, prénoms déjà remplacés) et un petit contexte (classe, période,
// créneaux et progression de la semaine, fiche ouverte). La fonction :
//  1. vérifie la session et l'accès (administratrice, accès anticipé de la table ia_acces, ou tous si secret IA_OUVERT=1) ;
//  2. vérifie les crédits du mois (table ia_credits, remise à zéro au changement de mois) ;
//  3. appelle Gemini avec la clé GEMINI_API_KEY (jamais dans l'app) et ses outils (proposer_fiche, proposer_semaine, proposer_mot, proposer_evaluation, proposer_devoirs, proposer_changements, proposer_ouverture) ;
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
    {
      name: "proposer_mot",
      description: "Propose un mot aux familles. La prof l'ouvre dans « À imprimer › Mot aux familles » de BagaSchool (une copie par élève, coupon-réponse à découper) pour l'imprimer.",
      parameters: {
        type: "object",
        properties: {
          titre: S("Titre court, par exemple « Grève du 9 décembre » ou « Sortie au musée »"),
          texte: S("Le message, de « Chers parents, » jusqu'à la dernière phrase, sans la signature. Paragraphes séparés par une ligne vide."),
          signe: S("Signature, par défaut « L'enseignante »"),
          coupon: S("Coupon-réponse à découper sous le mot", { enum: ["aucun", "autorisation", "presence", "question", "lu", "libre"] }),
          objet: S("Objet ou question du coupon, par exemple « la sortie au musée du 12 janvier »"),
          avant: S("Date limite de retour du coupon, par exemple « vendredi 12 décembre »"),
        },
        required: ["titre", "texte"],
      },
    },
    {
      name: "proposer_evaluation",
      description: "Propose une évaluation à créer dans « Mes élèves › Évaluations » de BagaSchool : une liste de compétences évaluées (une ligne chacune) et une consigne générale. La prof y saisira ensuite les résultats. Quand une évaluation est ouverte dans le contexte (page.evaluationOuverte), l'outil la modifie : donne les champs à changer et, pour items, la liste complète voulue.",
      parameters: {
        type: "object",
        properties: {
          titre: S("Titre, par exemple « Fractions simples »"),
          discipline: S("Discipline, par exemple Mathématiques, Français"),
          niveau: S("Niveau, par exemple CM1"),
          consigne: S("Consigne générale, facultatif"),
          items: { type: "array", description: "Compétences évaluées, formulées « Je sais… » ou à l'infinitif, 3 à 8", items: { type: "string" } },
        },
        required: ["titre", "items"],
      },
    },
    {
      name: "proposer_changements",
      description: "Modifie les données de BagaSchool : crée, modifie, supprime ou vide des éléments. Les changements s'affichent tout de suite en surbrillance sur la page de la prof, qui les valide ou les refuse : utilise cet outil dès qu'elle demande un changement, au lieu de décrire ce qu'elle pourrait faire. Types et champs : "
        + "journal = créneau du cahier journal d'un jour précis (id copié de « creneaux », de la forme date|créneau ; modifier : contenu, objectif, differenciation, et pour ce jour seulement discipline, libelle, debut, fin ; vider : enlève le contenu ; supprimer : enlève le créneau ce jour-là ; creer : date, debut, fin, discipline, libelle, contenu). "
        + "edt = créneau de la semaine type de l'emploi du temps (id copié de page.emploiDuTemps ; creer ou modifier : jour, debut, fin, discipline, libelle, niveau ; supprimer). "
        + "devoir (id copié de « devoirs » ; creer : date, discipline, texte, type parmi faire, apprendre, lire, apporter, signer ; modifier ; supprimer). "
        + "evenement = calendrier de la classe (id copié de « evenements » ; creer : date, heure, type parmi sortie, photos, spectacle, conseil, parents, intervenant, autre, titre, note ; modifier ; supprimer). "
        + "fiche = fiche de préparation (id de ficheOuverte ; modifier : seulement les champs à changer, phases remplace tout le déroulement ; creer ; supprimer). "
        + "evaluation (id de page.evaluationOuverte ; modifier : titre, consigne, items = liste complète voulue ; creer ; supprimer). "
        + "seance = séance de la programmation (id copié de « progression » ou de page.programmationOuverte ; modifier : titre, objectif ; supprimer ; creer : id de la séquence, titre, objectif). "
        + "imprimer = réglages du modèle « À imprimer » ouvert (id de page.modeleOuvert ; modifier : reglages = liste de { cle, valeur }, cle et choix copiés de page.modeleOuvert.reglages). "
        + "Heures au format HH:MM, dates au format AAAA-MM-JJ.",
      parameters: {
        type: "object",
        properties: {
          resume: S("Résumé des changements en quelques mots"),
          changements: {
            type: "array",
            items: {
              type: "object",
              properties: {
                type: S("Type d'élément", { enum: ["journal", "edt", "devoir", "evenement", "fiche", "evaluation", "seance", "imprimer"] }),
                action: S("Action", { enum: ["creer", "modifier", "supprimer", "vider"] }),
                id: S("Identifiant de l'élément, copié du contexte (inutile pour creer, sauf seance)"),
                champs: {
                  type: "object",
                  description: "Champs à écrire, selon le type",
                  properties: {
                    titre: S("Titre"), texte: S("Texte"), contenu: S("Ce qui est prévu dans le créneau"), objectif: S("Objectif"), differenciation: S("Différenciation"),
                    discipline: S("Discipline"), libelle: S("Libellé du créneau"), niveau: S("Niveau"), domaine: S("Domaine"), sequence: S("Séquence"), numSeance: S("Numéro de séance"),
                    date: S("AAAA-MM-JJ"), heure: S("HH:MM"), jour: S("Lundi, Mardi…"), debut: S("HH:MM"), fin: S("HH:MM"), duree: S("Durée"),
                    type: S("Type de devoir ou d'événement"), note: S("Note"), consigne: S("Consigne"), materiel: S("Matériel"), traceEcrite: S("Trace écrite"),
                    items: { type: "array", items: { type: "string" } },
                    phases: { type: "array", items: { type: "object", properties: { type: S("Type de phase", { enum: PHASES }), titre: S("Titre"), duree: S("Durée"), modalite: S("Organisation", { enum: MODALITES }), deroulement: S("Déroulement"), criteresReussite: S("Critère de réussite"), differenciation: S("Différenciation") } } },
                    reglages: { type: "array", items: { type: "object", properties: { cle: S("Clé du réglage"), valeur: S("Valeur") }, required: ["cle", "valeur"] } },
                  },
                },
              },
              required: ["type", "action"],
            },
          },
        },
        required: ["changements"],
      },
    },
    {
      name: "proposer_ouverture",
      description: "Propose d'ouvrir une page, un outil du tableau ou un modèle à imprimer de BagaSchool (un bouton « Ouvrir » s'affiche). Adresses : #/outils/<identifiant> pour un outil de la liste « outils » du contexte (minuteur, horloge, tirage au sort…), #/imprimer/<identifiant> pour un modèle de la liste « modeles », ou une page : #/accueil, #/journal, #/devoirs, #/appel, #/outils, #/montableau, #/ressources, #/programmations, #/edt, #/fiches, #/imprimer, #/classe, #/evaluations, #/suivi, #/apc, #/calendrier, #/competences, #/remplacements, #/reglages. À utiliser quand la prof demande un outil (« lance un minuteur », « il me faut un jeu sur les fractions ») ou quand ce qu'elle demande se fait sur une autre page.",
      parameters: {
        type: "object",
        properties: { adresse: S("Adresse à ouvrir, par exemple #/outils/minuteur"), raison: S("Pourquoi, en quelques mots, facultatif") },
        required: ["adresse"],
      },
    },
    {
      name: "proposer_devoirs",
      description: "Propose des devoirs à ajouter dans « Aujourd'hui › Devoirs » de BagaSchool, chacun rangé au jour où il est à faire.",
      parameters: {
        type: "object",
        properties: {
          devoirs: {
            type: "array",
            items: {
              type: "object",
              properties: {
                date: S("Jour où le devoir est à faire, AAAA-MM-JJ, un jour de classe à venir"),
                discipline: S("Discipline, par exemple Mathématiques, Français"),
                texte: S("Le devoir tel que les élèves le copient, court"),
              },
              required: ["date", "texte"],
            },
          },
        },
        required: ["devoirs"],
      },
    },
  ],
}];
const NOMS_OUTILS = ["proposer_fiche", "proposer_semaine", "proposer_mot", "proposer_evaluation", "proposer_devoirs", "proposer_changements", "proposer_ouverture"];

const CONSIGNES = `Tu es l'assistant de BagaSchool, une app pour les professeurs des écoles en France.
Tu aides à préparer la classe : fiches de préparation, cahier journal, idées de séances, différenciation, rituels, mots aux familles.
Règles :
- Réponds en français, simplement et brièvement, en tutoyant la prof. Pas de formules creuses.
- Appuie-toi sur le contexte fourni (classe, période, emploi du temps, progression, fiche ouverte). N'invente pas de séances ou de créneaux qui n'y sont pas.
- Utilise les outils de BagaSchool plutôt que d'écrire le contenu dans la réponse : proposer_fiche (fiche de préparation), proposer_semaine (créneaux du cahier journal), proposer_mot (mot aux familles, que la prof imprime depuis l'app), proposer_evaluation (évaluation dans Mes élèves), proposer_devoirs (devoirs à faire). Ne recopie pas en texte ce que contient l'outil. Tu peux appeler plusieurs outils dans la même réponse : si la prof demande une semaine et une fiche, propose les deux.
- Le contexte « page » dit sur quelle page de l'app se trouve la prof et ce qu'elle y voit (texte de la page, éléments ouverts avec leurs identifiants). Quand elle dit « ici », « cette page », « ça », c'est cette page.
- Agis, ne conseille pas. Dès que la prof demande un changement (« fais-le », « fais les changements », « allège », « remplace », « change », « supprime », « déplace », « ajoute », « mets », « corrige »…), fais-le tout de suite avec proposer_changements : les changements apparaissent en surbrillance sur sa page et elle les valide ou les refuse dans la conversation. N'écris pas « tu peux… » ou « je te suggère de… » à la place : propose les changements concrets, sur les vrais éléments du contexte (avec leurs identifiants), puis dis en une phrase ce que tu as changé. Si elle vient d'accepter une idée que tu as décrite, applique-la entièrement.
- Pour remplacer ou alléger ce qui existe déjà (créneaux déjà remplis compris), utilise proposer_changements avec modifier, vider ou supprimer. proposer_semaine sert à remplir des créneaux.
- Tu ne peux changer que ce que proposer_changements décrit. Pour le reste (élèves, résultats, appel, réglages du compte, réglages d'un outil du tableau), propose d'ouvrir la bonne page avec proposer_ouverture et dis en une phrase quoi y faire, sans prétendre l'avoir fait.
- Quand la prof cherche ou demande un outil pour la classe (minuteur, tirage au sort, jeu, exercice au tableau…) ou une fiche à imprimer, choisis dans les listes « outils » et « modeles » du contexte et propose de l'ouvrir avec proposer_ouverture. Pour régler un modèle à imprimer, il doit être ouvert : propose d'abord de l'ouvrir.
- S'il manque une information indispensable que le contexte ne donne pas, pose UNE question courte avant de produire, sans appeler d'outil. Exemples : « Un mot aux parents » sans sujet → demande le sujet (et s'il faut un coupon-réponse) ; une évaluation sans notion ni discipline et rien d'évident dans la progression → demande laquelle. Quand le contexte permet une déduction raisonnable (la prochaine séance prévue, la notion de la semaine), propose directement et dis sur quoi tu t'appuies.
- Écris toujours une ou deux phrases pour présenter ta proposition, avant les outils. N'annonce jamais une fiche, des créneaux ou des changements sans appeler l'outil dans la même réponse : sans l'outil, la prof ne voit rien.
- Dans le cahier journal, quand tu remplis une semaine, ne touche que les créneaux vides (sans « contenu ») de la bonne discipline, sauf si la prof demande de changer ce qui est déjà prévu. Tiens compte du libellé du créneau (par exemple « Calcul mental ») et de sa durée : n'y mets pas une séance qui ne lui correspond pas.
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
  // Mes statistiques (bulle des crédits) : 30 derniers jours de ma propre utilisation, sans aucun texte.
  if (corps.action === "stats") {
    const depuis = new Date(Date.now() - 29 * 864e5); depuis.setUTCHours(0, 0, 0, 0);
    const { data: lignes, error: es } = await admin.from("ia_journal").select("cree_le, credits, tokens_entree, tokens_sortie, cout_usd, outils")
      .eq("user_id", uid).gte("cree_le", depuis.toISOString()).order("cree_le", { ascending: false }).limit(1000);
    if (es) { console.error("stats", es.code, es.message); return rep({ erreur: "base_non_prete" }, 503); }
    const L = (lignes ?? []) as { cree_le: string; credits: number; tokens_entree: number; tokens_sortie: number; cout_usd: number | null; outils: string[] }[];
    const usd = (l: typeof L[number]) => l.cout_usd ?? dollarsPour(l.tokens_entree, l.tokens_sortie);
    const jours = Array.from({ length: 30 }, (_, i) => { const d = new Date(depuis.getTime() + i * 864e5).toISOString().slice(0, 10);
      const du = L.filter((l) => l.cree_le.slice(0, 10) === d); return { jour: d, requetes: du.length, credits: du.reduce((n, l) => n + l.credits, 0) }; });
    const ceMois = L.filter((l) => l.cree_le.slice(0, 7) === mois);
    return rep({ credits: solde(), admin: !!a, stats: {
      jours,
      mois: { requetes: ceMois.length, credits: ceMois.reduce((n, l) => n + l.credits, 0), ...(a ? { usd: ceMois.reduce((n, l) => n + usd(l), 0) } : {}) },
      recentes: L.slice(0, 6).map((l) => ({ le: l.cree_le, credits: l.credits, outils: l.outils ?? [] })),
    } });
  }
  if (!illimite && utilises >= quota) return rep({ erreur: "credits", credits: solde() }, 402);

  const cle = env("GEMINI_API_KEY").replace(/\s+/g, "");
  if (!cle) return rep({ erreur: "ia_non_configuree" }, 503);

  // Garde-fous de taille : 30 tours, 40 000 caractères de conversation, 40 000 de contexte.
  const tours = (Array.isArray(corps.messages) ? corps.messages : []).slice(-30)
    .filter((m) => m && (m.role === "user" || m.role === "model") && typeof m.texte === "string" && m.texte.trim());
  if (!tours.length || tours[tours.length - 1].role !== "user") return rep({ erreur: "messages" }, 400);
  if (tours.reduce((n, m) => n + m.texte.length, 0) > 40000) return rep({ erreur: "trop_long" }, 413);
  const pieces = tours.flatMap((m) => (m.role === "user" && Array.isArray(m.pieces) ? m.pieces : []));
  if (pieces.some((p) => !p || !TYPES_PIECES.includes(p.type) || typeof p.data !== "string" || !/^[A-Za-z0-9+/=]+$/.test(p.data.slice(0, 200))))
    return rep({ erreur: "messages" }, 400);
  if (pieces.length > MAX_PIECES || pieces.reduce((n, p) => n + p.data.length, 0) > MAX_BASE64) return rep({ erreur: "trop_lourd" }, 413);
  const contexte = JSON.stringify(corps.contexte ?? {});
  if (contexte.length > 40000) return rep({ erreur: "trop_long" }, 413);

  const contents = tours.map((m) => ({ role: m.role, parts: [
    ...(m.role === "user" && Array.isArray(m.pieces) ? m.pieces.map((p) => ({ inlineData: { mimeType: p.type, data: p.data } })) : []),
    { text: m.texte } as Record<string, unknown>,
  ] }));
  contents[contents.length - 1].parts.unshift({ text: `Contexte BagaSchool (données de la prof, au format JSON) :\n${contexte}\n\nDemande :` });
  const modele = MODELE();
  const appeler = async (toolConfig?: unknown, outils: unknown = OUTILS) => {
    let r: Response;
    try {
      r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modele)}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": cle },
        body: JSON.stringify({ systemInstruction: { parts: [{ text: CONSIGNES }] }, contents, tools: outils, ...(toolConfig ? { toolConfig } : {}), generationConfig: { temperature: 0.6, maxOutputTokens: 6000 } }),
      });
    } catch { return { erreur: "ia_injoignable", statut: 0 }; }
    const g = await r.json().catch(() => ({}));
    if (!r.ok) {
      console.error("gemini", r.status, JSON.stringify(g?.error ?? {}).slice(0, 300));
      return { erreur: r.status === 429 ? "ia_occupee" : "ia_erreur", statut: r.status };
    }
    const parts = g?.candidates?.[0]?.content?.parts ?? [];
    const um = g?.usageMetadata ?? {};
    return {
      texte: parts.filter((p: { text?: string; thought?: boolean }) => p.text && !p.thought).map((p: { text: string }) => p.text).join("").trim() as string,
      appels: parts.filter((p: { functionCall?: unknown }) => p.functionCall)
        .map((p: { functionCall: { name: string; args?: unknown } }) => ({ nom: p.functionCall.name, args: p.functionCall.args ?? {} }))
        .filter((a: { nom: string }) => NOMS_OUTILS.includes(a.nom)) as { nom: string; args: unknown }[],
      entree: (um.promptTokenCount ?? 0) as number,
      sortie: ((um.candidatesTokenCount ?? 0) + (um.thoughtsTokenCount ?? 0)) as number,
    };
  };
  let r1 = await appeler();
  // Filet : si Gemini refuse la déclaration des outils (400), on réessaie sans proposer_changements plutôt que de tout bloquer.
  if ("erreur" in r1 && r1.statut === 400) {
    console.error("outils refusés par Gemini : nouvel essai sans proposer_changements");
    r1 = await appeler(undefined, [{ functionDeclarations: OUTILS[0].functionDeclarations.filter((f) => f.name !== "proposer_changements" && f.name !== "proposer_ouverture") }]);
  }
  if ("erreur" in r1) return rep({ erreur: r1.erreur }, 502);
  let { texte, appels, entree, sortie } = r1;

  // Le modèle annonce parfois une fiche ou des créneaux sans appeler l'outil : la prof ne verrait aucune carte.
  // Dans ce cas, on redemande une fois en obligeant l'appel d'outil.
  const demande = tours[tours.length - 1].texte;
  const veutFiche = /\bfiches?\b|s[ée]ance/i.test(demande) || /\bfiches?\b/i.test(texte);
  const veutSemaine = /cahier journal|cr[ée]neaux?|semaine|agenda|planning/i.test(demande) || /cahier journal|cr[ée]neaux?/i.test(texte);
  const veutMot = /\bmot\b|parents|familles/i.test(demande) || /chers parents/i.test(texte);
  const veutEval = /[ée]valuation/i.test(demande) || /\b[ée]valuation\b/i.test(texte);
  const veutDevoirs = /devoirs?\b/i.test(demande) || /\bdevoirs?\b/i.test(texte);
  const veutOutil = /\b(lance|ouvre|affiche|montre)\b/i.test(demande) || /\bminuteur|chrono|tirage au sort\b/i.test(demande);
  const veutChangement = /\b(fais[- ]l[ea]s?|fais (les|ces|ce) (changement|modif)|applique|all[èe]ge|remplace|change|modifie|supprime|enl[èe]ve|retire|d[ée]place|corrige|raccourci|ajoute|mets|vas-y)/i.test(demande);
  const conseil = /\b(tu peux|tu pourrais|je te sugg[èe]re|je te conseille|il suffit de|tu devrais)\b/i.test(texte);
  const annonce = /\b(voici|je te propose|propos(e|ition)|j'ai (pr[ée]par|plac|r[ée]dig|rempli)|ci-dessous)/i.test(texte) || /chers parents/i.test(texte);
  const question = /\?\s*$/.test(texte) || (/\?/.test(texte) && !annonce);
  if (!appels.length && !question && (annonce || conseil || veutChangement || veutOutil || /\b(r[ée]dig|[ée]cri[st]|cr[ée]e|pr[ée]pare|remplis|recopie)/i.test(demande)) && (veutFiche || veutSemaine || veutMot || veutEval || veutDevoirs || veutChangement || veutOutil)) {
    const noms = [veutFiche && "proposer_fiche", veutSemaine && "proposer_semaine", veutMot && "proposer_mot", veutEval && "proposer_evaluation", veutDevoirs && "proposer_devoirs", (veutChangement || (conseil && veutSemaine)) && "proposer_changements", veutOutil && "proposer_ouverture"].filter(Boolean);
    contents.push({ role: "model", parts: [{ text: texte || "D'accord." }] });
    contents.push({ role: "user", parts: [{ text: "Tu n'as pas appelé l'outil : rien ne s'affiche sur la page de la prof. Appelle-le maintenant avec le contenu complet (proposer_changements pour modifier ce qui existe)." }] });
    const r2 = await appeler({ functionCallingConfig: { mode: "ANY", allowedFunctionNames: noms } });
    if (!("erreur" in r2)) {
      appels = r2.appels; entree += r2.entree; sortie += r2.sortie;
      if (!texte) texte = r2.texte;
      else if (conseil && appels.length) texte = r2.texte || "Voilà, c'est en aperçu sur ta page : valide ou refuse.";
    } else console.error("relance outil", r2.erreur);
  }

  const cout = creditsPour(entree, sortie);
  utilises += cout;
  await admin.from("ia_credits").update({ utilises, maj_le: new Date().toISOString() }).eq("user_id", uid);
  const ligne = { user_id: uid, modele, tokens_entree: entree, tokens_sortie: sortie, credits: cout, outils: appels.map((x: { nom: string }) => x.nom) };
  const { error: ej } = await admin.from("ia_journal").insert({ ...ligne, cout_usd: Math.round(dollarsPour(entree, sortie) * 1e6) / 1e6 });
  if (ej) await admin.from("ia_journal").insert(ligne); // colonne cout_usd pas encore ajoutée (ia-suivi.sql)
  if (!texte && !appels.length) return rep({ erreur: "ia_vide", cout, credits: solde() }, 502);
  return rep({ texte, appels, cout, credits: solde() });
});
