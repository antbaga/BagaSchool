// BagaSchool v0.259 : « Version tableau » d'un site web enregistré dans Mes documents.
// La prof donne l'adresse d'une page ; la fonction :
//  1. vérifie la session, l'accès à Turing et les crédits du mois (mêmes règles et mêmes tables que la fonction « assistant ») ;
//  2. télécharge la page (http ou https publics seulement, 3 redirections au plus, 3 Mo au plus) et en tire le texte et les images ;
//  3. demande à Gemini de la refaire pour la projection (titre, parties courtes, gros texte, sans menus ni publicités),
//     en Markdown simple (celui de l'éditeur de documents de l'app), avec [photo N] pour les images à garder ;
//  4. télécharge ces images (6 au plus) et les renvoie en base64, avec le document. Rien n'est gardé ici.
// Secrets : GEMINI_API_KEY, IA_MODELE, IA_OUVERT, IA_QUOTA, IA_PRIX_*, IA_DOLLARS_CREDIT (voir la fonction « assistant »).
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
const dollarsPour = (entree: number, sortie: number, cache = 0) => {
  const pe = nombre("IA_PRIX_ENTREE", 0.30), c = Math.max(0, Math.min(entree, cache));
  return ((entree - c) * pe + c * nombre("IA_PRIX_CACHE", pe / 10) + sortie * nombre("IA_PRIX_SORTIE", 2.50)) / 1e6;
};
const creditsPour = (entree: number, sortie: number, cache = 0) => Math.max(1, Math.ceil(dollarsPour(entree, sortie, cache) / nombre("IA_DOLLARS_CREDIT", 0.002)));

// ---------- adresse : seulement des sites publics ----------
export function adressePublique(brut: string): URL | null {
  let u: URL;
  try { u = new URL(String(brut ?? "").trim()); } catch { return null; }
  if (!/^https?:$/.test(u.protocol) || u.username || u.password) return null;
  if (u.port && !["80", "443"].includes(u.port)) return null;
  const h = u.hostname.toLowerCase().replace(/\.$/, "");
  if (!h.includes(".") || h.startsWith("[") || /^[\d.]+$/.test(h) || /^0x/i.test(h)) return null; // pas d'adresse IP écrite en chiffres
  if (/(^|\.)(localhost|local|internal|intranet|lan|home|corp|localdomain|supabase\.co|supabase\.in)$/.test(h)) return null;
  return u;
}
const NAVIGATEUR = "Mozilla/5.0 (compatible; BagaSchool/1.0; +https://antbaga.github.io/BagaSchool/)";
async function telecharger(adresse: URL, accepte: string, max: number): Promise<{ url: URL; type: string; octets: Uint8Array } | { erreur: string }> {
  let u = adresse;
  for (let saut = 0; saut < 4; saut++) {
    let r: Response;
    try {
      r = await fetch(u, { redirect: "manual", headers: { "User-Agent": NAVIGATEUR, Accept: accepte, "Accept-Language": "fr,en;q=0.7" }, signal: AbortSignal.timeout(12000) });
    } catch { return { erreur: "site_injoignable" }; }
    if (r.status >= 300 && r.status < 400 && r.headers.get("location")) {
      const suite = adressePublique(new URL(r.headers.get("location")!, u).href);
      await r.body?.cancel();
      if (!suite) return { erreur: "adresse" };
      u = suite; continue;
    }
    if (!r.ok) { await r.body?.cancel(); return { erreur: r.status === 403 || r.status === 401 ? "site_refuse" : "site_injoignable" }; }
    const lecteur = r.body?.getReader(); if (!lecteur) return { erreur: "site_vide" };
    const bouts: Uint8Array[] = []; let n = 0;
    for (;;) {
      const { done, value } = await lecteur.read(); if (done) break;
      n += value.length; if (n > max) { await lecteur.cancel(); return { erreur: "trop_lourd" }; }
      bouts.push(value);
    }
    const octets = new Uint8Array(n); let k = 0; for (const b of bouts) { octets.set(b, k); k += b.length; }
    return { url: u, type: (r.headers.get("content-type") ?? "").toLowerCase(), octets };
  }
  return { erreur: "site_injoignable" };
}

// ---------- page HTML → texte simple, avec repères [photo N] ----------
const ENTITES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", hellip: "…", eacute: "é", egrave: "è", agrave: "à", ccedil: "ç", ecirc: "ê", ocirc: "ô", ucirc: "û", icirc: "î", laquo: "«", raquo: "»", ndash: "–", mdash: "—", deg: "°", euro: "€" };
export const entites = (s: string) => s.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (m, e: string) =>
  e[0] === "#" ? (() => { const c = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : +e.slice(1); return c > 0 && c < 0x110000 ? String.fromCodePoint(c) : ""; })() : ENTITES[e.toLowerCase()] ?? m);
const attr = (balise: string, nom: string) => { const m = new RegExp(`\\s${nom}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, "i").exec(balise); return m ? entites(m[2] ?? m[3] ?? m[4] ?? "") : ""; };
export function extraire(html: string, base: URL) {
  let h = html.replace(/<!--[\s\S]*?-->/g, "");
  const titre = entites((/<meta[^>]+property=["']og:title["'][^>]*>/i.exec(h)?.[0] ?? "").replace(/^[\s\S]*content=["']([^"']*)["'][\s\S]*$/i, "$1")
    || /<title[^>]*>([\s\S]*?)<\/title>/i.exec(h)?.[1] || "").replace(/\s+/g, " ").trim().slice(0, 200);
  h = h.replace(/<(script|style|noscript|svg|iframe|template|form|select|button|canvas|video|audio|object)\b[\s\S]*?<\/\1>/gi, " ");
  // Le cœur de la page s'il est balisé, sinon le corps sans menus ni pied de page.
  const coeur = /<main\b[\s\S]*?<\/main>/i.exec(h)?.[0] ?? /<article\b[\s\S]*?<\/article>/i.exec(h)?.[0] ?? "";
  if (coeur.replace(/<[^>]+>/g, "").trim().length > 400) h = coeur;
  else h = (/<body\b[\s\S]*<\/body>/i.exec(h)?.[0] ?? h).replace(/<(nav|footer|aside)\b[\s\S]*?<\/\1>/gi, " ");
  const photos: { n: number; src: string; alt: string }[] = [];
  h = h.replace(/<img\b[^>]*>/gi, (b) => {
    const src = attr(b, "data-src") || attr(b, "src") || attr(b, "data-lazy-src") || (attr(b, "srcset").split(",")[0] ?? "").trim().split(/\s+/)[0];
    const w = +attr(b, "width"), hh = +attr(b, "height");
    if (!src || /^data:/i.test(src) || /\.svg(\?|$)/i.test(src) || (w && w < 120) || (hh && hh < 80) || /(pixel|tracking|logo|icon|avatar|sprite|spacer)/i.test(src)) return " ";
    let abs: string; try { abs = new URL(src, base).href; } catch { return " "; }
    if (photos.length >= 25 || photos.some((p) => p.src === abs)) return " ";
    const n = photos.length + 1; photos.push({ n, src: abs, alt: attr(b, "alt").slice(0, 120) });
    return `\n[photo ${n}${photos[n - 1].alt ? " : " + photos[n - 1].alt.replace(/[\]\n]/g, " ") : ""}]\n`;
  });
  const texte = entites(h
    .replace(/<h([1-3])\b[^>]*>/gi, (_, n) => "\n\n" + "#".repeat(+n) + " ").replace(/<\/h[1-6]>/gi, "\n\n")
    .replace(/<h[4-6]\b[^>]*>/gi, "\n\n### ")
    .replace(/<li\b[^>]*>/gi, "\n- ").replace(/<(td|th)\b[^>]*>/gi, " | ").replace(/<\/tr>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n").replace(/<\/?(p|div|section|ul|ol|table|tr|blockquote|figure|figcaption|dd|dt|header)\b[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, ""))
    .replace(/[ \t\u00a0]+/g, " ").replace(/ *\n */g, "\n").replace(/^[|\s-]*$/gm, "").replace(/\n{3,}/g, "\n\n").trim();
  return { titre, texte: texte.slice(0, 30000), photos };
}
function decoder(octets: Uint8Array, type: string) {
  const tete = new TextDecoder("latin1").decode(octets.slice(0, 4000));
  const cs = (/charset=([\w-]+)/i.exec(type)?.[1] || /<meta[^>]+charset=["']?([\w-]+)/i.exec(tete)?.[1] || "utf-8").toLowerCase();
  try { return new TextDecoder(cs).decode(octets); } catch { return new TextDecoder().decode(octets); }
}

const CONSIGNES = `Tu es Turing, l'assistant de BagaSchool, une app pour les enseignants d'école primaire. La prof veut projeter une page web au tableau (TBI) devant sa classe.
On te donne le texte de la page (menus et scripts déjà retirés, parfois imparfaitement) et des repères [photo N : description] là où il y avait des images.
Refais la page pour la projection, en Markdown simple :
- « # » pour le titre, « ## » pour chaque partie, phrases courtes, listes « - » quand c'est une énumération, **gras** pour les mots importants.
- Garde le contenu utile à la classe, fidèlement : tu peux raccourcir, réorganiser, découper, mais n'invente rien et ne change pas le sens. Garde la langue de la page (une page en anglais reste en anglais).
- Retire tout ce qui ne sert pas en classe : menus, publicités, cookies, inscription, liens de partage, commentaires, mentions légales, « lire aussi ».
- Une partie tient sur un écran : 6 à 10 lignes au plus. Mets « [saut] » seul sur une ligne entre deux parties, pour qu'elles s'affichent une par une.
- Images utiles (schéma, carte, photo du sujet) : écris « [photo N] » seul sur une ligne à l'endroit voulu, avec le numéro du repère. Six au plus. Pas de logos ni de bannières.
- Pas de tableau de plus de 4 colonnes. Pas de liens.
- Ne reproduis pas les paroles complètes d'une chanson encore protégée : le titre et une ou deux lignes suffisent.
Réponds en JSON : {"titre": "titre court", "contenu": "le Markdown", "photos": [numéros gardés, dans l'ordre]}. Si la page n'a pas de contenu utilisable (page vide, connexion demandée, erreur), réponds {"titre": "", "contenu": "", "photos": []}.`;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return rep({ erreur: "methode" }, 405);
  const jeton = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  const admin = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: u, error: eu } = await admin.auth.getUser(jeton);
  if (eu || !u?.user) return rep({ erreur: "session" }, 401);
  const uid = u.user.id;
  const { data: a, error: ea } = await admin.from("admins").select("user_id").eq("user_id", uid).maybeSingle();
  if (ea) { console.error("admins", ea.code, ea.message); return rep({ erreur: "base_non_prete" }, 503); }
  const { data: acces, error: eacc } = await admin.from("ia_acces").select("illimite, quota").eq("user_id", uid).maybeSingle();
  if (eacc) console.error("ia_acces", eacc.code, eacc.message);
  if (!a && !acces && env("IA_OUVERT") !== "1") return rep({ erreur: "acces" }, 403);
  const illimite = !!a || !!acces?.illimite;

  let corps: { url?: string } = {};
  try { corps = await req.json(); } catch { /* corps vide */ }
  const adresse = adressePublique(corps.url ?? "");
  if (!adresse) return rep({ erreur: "adresse" }, 400);

  const { data: c, error: ec } = await admin.from("ia_credits").select("mois, utilises, quota").eq("user_id", uid).maybeSingle();
  if (ec) { console.error("ia_credits", ec.code, ec.message); return rep({ erreur: "base_non_prete" }, 503); }
  const mois = new Date().toISOString().slice(0, 7);
  let utilises = c && c.mois === mois ? c.utilises : 0;
  const quota = acces?.quota ?? c?.quota ?? Math.round(nombre("IA_QUOTA", 300));
  if (!c || c.mois !== mois) await admin.from("ia_credits").upsert({ user_id: uid, mois, utilises: 0, quota, maj_le: new Date().toISOString() });
  const solde = () => ({ quota, utilises, restant: illimite ? null : Math.max(0, quota - utilises), illimite });
  if (!illimite && utilises >= quota) return rep({ erreur: "credits", credits: solde() }, 402);
  const cle = env("GEMINI_API_KEY").replace(/\s+/g, "");
  if (!cle) return rep({ erreur: "ia_non_configuree" }, 503);

  const page = await telecharger(adresse, "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5", 3_000_000);
  if ("erreur" in page) return rep({ erreur: page.erreur }, 502);
  if (page.type && !/html|xml|text\/plain/.test(page.type)) return rep({ erreur: "pas_une_page" }, 422);
  const { titre, texte, photos } = extraire(decoder(page.octets, page.type), page.url);
  if (texte.replace(/\[photo[^\]]*\]/g, "").trim().length < 80) return rep({ erreur: "site_vide" }, 422);

  const modele = env("IA_MODELE", "gemini-3.5-flash-lite");
  let r: Response;
  try {
    r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modele)}:generateContent`, {
      method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": cle },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: CONSIGNES }] },
        contents: [{ role: "user", parts: [{ text: `Adresse : ${page.url.href}\nTitre de la page : ${titre}\n\nTexte de la page :\n${texte}` }] }],
        generationConfig: { maxOutputTokens: 12000, responseMimeType: "application/json", thinkingConfig: { thinkingLevel: "low" },
          responseSchema: { type: "object", properties: { titre: { type: "string" }, contenu: { type: "string" }, photos: { type: "array", items: { type: "integer" } } }, required: ["titre", "contenu"] } },
      }),
    });
  } catch { return rep({ erreur: "ia_injoignable" }, 502); }
  const g = await r.json().catch(() => ({}));
  if (!r.ok) { console.error("gemini", r.status, JSON.stringify(g?.error ?? {}).slice(0, 300)); return rep({ erreur: r.status === 429 ? "ia_occupee" : "ia_erreur" }, 502); }
  const um = g?.usageMetadata ?? {};
  const entree = um.promptTokenCount ?? 0, sortie = (um.candidatesTokenCount ?? 0) + (um.thoughtsTokenCount ?? 0), cache = um.cachedContentTokenCount ?? 0;
  const cout = creditsPour(entree, sortie, cache);
  utilises += cout;
  await admin.from("ia_credits").update({ utilises, maj_le: new Date().toISOString() }).eq("user_id", uid);
  const ligne = { user_id: uid, modele, tokens_entree: entree, tokens_sortie: sortie, credits: cout, outils: ["preparer_site"] };
  const { error: ej } = await admin.from("ia_journal").insert({ ...ligne, cout_usd: Math.round(dollarsPour(entree, sortie, cache) * 1e6) / 1e6 });
  if (ej) await admin.from("ia_journal").insert(ligne);

  let sortieIA: { titre?: string; contenu?: string; photos?: number[] } = {};
  const brut = (g?.candidates?.[0]?.content?.parts ?? []).filter((p: { text?: string; thought?: boolean }) => p.text && !p.thought).map((p: { text: string }) => p.text).join("");
  try { sortieIA = JSON.parse(brut); } catch { console.error("json illisible", brut.slice(0, 200)); }
  const contenu = String(sortieIA.contenu ?? "").trim();
  if (!contenu) return rep({ erreur: "site_vide", cout, credits: solde() }, 422);

  // Images gardées par Turing (celles citées dans le texte), 6 au plus, 1,5 Mo chacune, 5 Mo en tout.
  const voulues = [...new Set([...(Array.isArray(sortieIA.photos) ? sortieIA.photos : []), ...[...contenu.matchAll(/\[photo (\d+)\]/g)].map((m) => +m[1])])]
    .filter((n) => photos.some((p) => p.n === n)).slice(0, 6);
  let total = 0;
  const images = (await Promise.all(voulues.map(async (n) => {
    const p = photos.find((x) => x.n === n)!, u2 = adressePublique(p.src); if (!u2) return null;
    const im = await telecharger(u2, "image/avif,image/webp,image/png,image/jpeg,image/*;q=0.8", 1_500_000);
    if ("erreur" in im || !/^image\/(jpeg|png|webp|gif)/.test(im.type)) return null;
    let bin = ""; for (let i = 0; i < im.octets.length; i += 0x8000) bin += String.fromCharCode(...im.octets.subarray(i, i + 0x8000));
    return { n, type: im.type.split(";")[0], alt: p.alt, data: btoa(bin) };
  }))).filter((x) => x && (total += x.data.length) <= 6_800_000);

  return rep({ titre: String(sortieIA.titre ?? "").trim().slice(0, 120) || titre, contenu: contenu.slice(0, 40000), photos: images, source: page.url.href, cout, credits: solde() });
});
