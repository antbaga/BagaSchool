// BagaSchool v0.263 : « Présenter aux élèves » un site web enregistré dans Mes documents (v0.260 : « Version tableau »).
// La prof donne l'adresse d'une page ; la fonction :
//  1. vérifie la session, l'accès à Turing et les crédits du mois (mêmes règles et mêmes tables que la fonction « assistant ») ;
//  2. télécharge la page (http ou https publics seulement, 3 redirections au plus, 3 Mo au plus) et en tire le texte et les images ;
//  3. demande à Gemini de la refaire pour la classe, au niveau des élèves (corps.niveau : PS … CM2) : une présentation
//     pour le tableau (diapositives courtes séparées par [saut]) et/ou une fiche élève à imprimer qui l'accompagne
//     (corps.sortie : "tableau", "fiche" ou "deux"), en Markdown simple (celui de l'éditeur de documents de l'app),
//     avec [photo N] pour les images à garder. Sans niveau ni sortie (app v0.260-0.262) : présentation seule, comme avant ;
//  4. télécharge ces images (6 au plus) et les renvoie en base64, avec le document. Rien n'est gardé ici.
// v0.266 : corps.options (« Les deux » guidé) : ecrans 5|8|12, retenir, exercices [trous, vraifaux, questions, choix,
// legender], pages 1|2, lien "parties"|"bilan", numeros, corrige (renvoie aussi un corrigé de la fiche).
// v0.264 : corps.mode = "copie" : copie hors ligne d'un site (texte de la page + 12 images au plus), sans Gemini ni
// crédit ; il suffit d'être connecté (pas besoin de l'accès à Turing).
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
export function extraire(html: string, base: URL, max = 30000, maxPhotos = 25) {
  let h = html.replace(/<!--[\s\S]*?-->/g, "");
  const titre = entites((/<meta[^>]+property=["']og:title["'][^>]*>/i.exec(h)?.[0] ?? "").replace(/^[\s\S]*content=["']([^"']*)["'][\s\S]*$/i, "$1")
    || /<title[^>]*>([\s\S]*?)<\/title>/i.exec(h)?.[1] || "").replace(/\s+/g, " ").trim().slice(0, 200);
  // v0.269 : les schémas dessinés en SVG dans la page deviennent des images (data:) ; les petites icônes sont ignorées.
  const svgs: string[] = [];
  h = h.replace(/<svg\b[\s\S]*?<\/svg>/gi, (b) => {
    const tete = /<svg\b[^>]*>/i.exec(b)?.[0] ?? "", vb = attr(tete, "viewBox").split(/[\s,]+/).map(Number);
    const w = parseFloat(attr(tete, "width")) || vb[2] || 0, hh = parseFloat(attr(tete, "height")) || vb[3] || 0;
    if (w < 120 || hh < 80 || b.length > 150000 || (b.match(/<(path|line|rect|circle|polygon|polyline|text|ellipse)\b/gi) ?? []).length < 3) return " ";
    let x = b.replace(/<script\b[\s\S]*?<\/script>/gi, "").replace(/\son\w+\s*=\s*("[^"]*"|'[^']*')/gi, "");
    if (!/\sxmlns=/.test(tete)) x = x.replace(/<svg\b/i, '<svg xmlns="http://www.w3.org/2000/svg"');
    if (!attr(tete, "width") && vb[2]) x = x.replace(/<svg\b/i, `<svg width="${vb[2]}" height="${vb[3]}"`);
    svgs.push(x); return `<img src="@@SVG${svgs.length - 1}@@" alt="${((/<title>([\s\S]*?)<\/title>/i.exec(b)?.[1] ?? "") || ("schéma " + [...b.matchAll(/<text\b[^>]*>([^<]{1,30})<\/text>/gi)].map((m) => m[1].trim()).filter(Boolean).slice(0, 12).join(", ")).trim()).replace(/<[^>]+>|"/g, "").trim().slice(0, 120)}">`;
  });
  h = h.replace(/<(script|style|noscript|iframe|template|form|select|button|canvas|video|audio|object)\b[\s\S]*?<\/\1>/gi, " ");
  // v0.269 : a<sup>2</sup> → a² (sinon « a2 + b2 = c2 » une fois les balises retirées).
  const EXP = "⁰¹²³⁴⁵⁶⁷⁸⁹", IND = "₀₁₂₃₄₅₆₇₈₉";
  h = h.replace(/<sup\b[^>]*>\s*(-?\d{1,3})\s*<\/sup>/gi, (_, n: string) => n.replace("-", "⁻").replace(/\d/g, (d) => EXP[+d]))
    .replace(/<sub\b[^>]*>\s*(\d{1,3})\s*<\/sub>/gi, (_, n: string) => n.replace(/\d/g, (d) => IND[+d]));
  // Le cœur de la page s'il est balisé, sinon le corps sans menus ni pied de page.
  const coeur = /<main\b[\s\S]*?<\/main>/i.exec(h)?.[0] ?? /<article\b[\s\S]*?<\/article>/i.exec(h)?.[0] ?? "";
  if (coeur.replace(/<[^>]+>/g, "").trim().length > 400) h = coeur;
  else h = (/<body\b[\s\S]*<\/body>/i.exec(h)?.[0] ?? h).replace(/<(nav|footer|aside)\b[\s\S]*?<\/\1>/gi, " ");
  const photos: { n: number; src: string; alt: string }[] = [];
  h = h.replace(/<img\b[^>]*>/gi, (b) => {
    const src = attr(b, "data-src") || attr(b, "src") || attr(b, "data-lazy-src") || (attr(b, "srcset").split(",")[0] ?? "").trim().split(/\s+/)[0];
    const w = +attr(b, "width"), hh = +attr(b, "height"), svg = /^@@SVG(\d+)@@$/.exec(src);
    if (!src || (!svg && /^data:/i.test(src)) || (w && w < 120) || (hh && hh < 80) || /(pixel|tracking|logo|icon|avatar|sprite|spacer|badge|flag)/i.test(src)) return " ";
    let abs: string; try { abs = svg ? "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svgs[+svg[1]]))) : new URL(src, base).href; } catch { return " "; }
    if (photos.length >= maxPhotos || photos.some((p) => p.src === abs)) return " ";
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
  return { titre, texte: texte.slice(0, max), photos };
}
// Images choisies (numéros des repères), en base64 ; 1,5 Mo chacune, environ 5 Mo en tout.
async function images64(photos: { n: number; src: string; alt: string }[], numeros: number[]) {
  let total = 0;
  return (await Promise.all(numeros.map(async (n) => {
    const p = photos.find((x) => x.n === n)!;
    if (p.src.startsWith("data:image/svg+xml;base64,")) return { n, type: "image/svg+xml", alt: p.alt, data: p.src.slice(26) };
    const u2 = adressePublique(p.src); if (!u2) return null;
    const im = await telecharger(u2, "image/avif,image/webp,image/png,image/jpeg,image/svg+xml,image/*;q=0.8", 1_500_000);
    if ("erreur" in im || !/^image\/(jpeg|png|webp|gif|svg\+xml)/.test(im.type)) return null;
    let bin = ""; for (let i = 0; i < im.octets.length; i += 0x8000) bin += String.fromCharCode(...im.octets.subarray(i, i + 0x8000));
    return { n, type: im.type.split(";")[0], alt: p.alt, data: btoa(bin) };
  }))).filter((x) => x && (total += x.data.length) <= 6_800_000);
}
function decoder(octets: Uint8Array, type: string) {
  const tete = new TextDecoder("latin1").decode(octets.slice(0, 4000));
  const cs = (/charset=([\w-]+)/i.exec(type)?.[1] || /<meta[^>]+charset=["']?([\w-]+)/i.exec(tete)?.[1] || "utf-8").toLowerCase();
  try { return new TextDecoder(cs).decode(octets); } catch { return new TextDecoder().decode(octets); }
}

// Ce que les élèves de chaque niveau peuvent lire : longueur des phrases, vocabulaire, quantité de texte.
const NIVEAUX: Record<string, string> = {
  PS: "petite section de maternelle (3-4 ans) : les élèves ne lisent pas. Très peu de mots par diapositive (un titre et une phrase très simple, que la prof lit à voix haute), surtout des images.",
  MS: "moyenne section de maternelle (4-5 ans) : les élèves ne lisent pas. Un titre et une ou deux phrases très simples par diapositive, que la prof lit à voix haute, et des images.",
  GS: "grande section de maternelle (5-6 ans) : les élèves reconnaissent quelques mots. Un titre et deux phrases très simples par diapositive, mots courants, et des images.",
  CP: "CP (6-7 ans), lecteurs débutants : phrases très courtes (5 à 8 mots), mots simples et courants, 3 phrases au plus par diapositive.",
  CE1: "CE1 (7-8 ans) : phrases courtes (10 mots environ), vocabulaire simple, un mot difficile est expliqué, 4 lignes au plus par diapositive.",
  CE2: "CE2 (8-9 ans) : phrases courtes, vocabulaire courant, mots du sujet expliqués simplement, 5 lignes au plus par diapositive.",
  CM1: "CM1 (9-10 ans) : phrases simples, vocabulaire du sujet gardé et expliqué, 6 lignes au plus par diapositive.",
  CM2: "CM2 (10-11 ans) : phrases claires, vocabulaire précis du sujet gardé et expliqué, 7 lignes au plus par diapositive.",
};

const COMMUN = `Tu es Turing, l'assistant de BagaSchool, une app pour les enseignants d'école primaire. La prof veut présenter une page web à sa classe.
On te donne le texte de la page (menus et scripts déjà retirés, parfois imparfaitement) et des repères [photo N : description] là où il y avait des images.
Règles générales :
- Garde le contenu utile à la classe, fidèlement : tu peux simplifier, réorganiser, découper, mais n'invente aucun fait et ne change pas le sens.
- Écris tout en français (la classe est française), titres compris, même si la page est dans une autre langue. Seule exception : une page qui sert à apprendre une langue (anglais, espagnol…) garde les mots et phrases à apprendre dans cette langue.
- Écris en texte brut : jamais d'entités HTML (« &eacute; », « &amp; ») ni de balises. Les puissances s'écrivent avec les exposants Unicode : a², b³, 10⁶ (jamais « a2 » ni « a^2 »).
- Fais un vrai support de cours, pas un résumé : définitions expliquées simplement, au moins un exemple concret résolu pas à pas quand le sujet s'y prête (calcul, méthode), les mots du sujet expliqués, et les schémas de la page quand il y en a.
- Retire tout ce qui ne sert pas en classe : menus, publicités, cookies, inscription, liens de partage, commentaires, mentions légales, « lire aussi ».
- Markdown simple : listes « - », **gras** pour les mots importants. Pas de liens. Pas de tableau de plus de 4 colonnes.
- Ne reproduis pas les paroles complètes d'une chanson encore protégée : le titre et une ou deux lignes suffisent.`;

type Options = { ecrans?: number; retenir?: boolean; exercices?: string[]; pages?: number; lien?: string; numeros?: boolean; corrige?: boolean };
const EXERCICES: Record<string, string> = {
  trous: "texte à trous (mots manquants remplacés par « ………… », avec la liste des mots à placer)",
  vraifaux: "vrai ou faux (une ligne par affirmation commençant par « [ ] Vrai [ ] Faux : »)",
  questions: "questions avec « [lignes 2] » seul sur une ligne pour écrire la réponse",
  choix: "questions à choix (une ligne « [ ] » par réponse proposée)",
  legender: "légender une image (« [photo N] » puis la liste des légendes à placer)",
};
export function lireOptions(o: unknown): Options {
  const x = (o && typeof o === "object" ? o : {}) as Record<string, unknown>;
  const ex = Array.isArray(x.exercices) ? x.exercices.map(String).filter((k) => EXERCICES[k]) : [];
  return {
    ecrans: [5, 8, 12].includes(Number(x.ecrans)) ? Number(x.ecrans) : undefined,
    retenir: x.retenir === undefined ? true : !!x.retenir,
    exercices: ex.length ? ex : undefined,
    pages: [1, 2].includes(Number(x.pages)) ? Number(x.pages) : undefined,
    lien: x.lien === "bilan" ? "bilan" : "parties",
    numeros: !!x.numeros, corrige: !!x.corrige,
  };
}

// v0.269 : la présentation est demandée écran par écran (champ "ecrans" structuré) et assemblée ici : avec un seul
// texte Markdown, Gemini mettait parfois tout sur une ligne, avec des « [saut] » et « ## » au milieu (test réel de Kiara).
const PRESENTATION = (o: Options) => `PRÉSENTATION AU TABLEAU (champ "ecrans") : des écrans projetés sur le tableau de la classe, lus de loin. Un élément du tableau "ecrans" = un écran :
- "titre" : titre court de l'écran. Le premier écran est la couverture : le titre du cours (et une image si elle est utile), "lignes" vide ou une phrase.
- "lignes" : le texte de l'écran, une phrase ou un point par élément (commence par « - » pour une liste). Une seule idée par écran. Respecte le nombre de lignes du niveau : un écran trop chargé est illisible.
- "photo" : le numéro d'un repère [photo N] qui illustre cet écran (schéma, figure, carte, photo du sujet), 0 sinon. Utilise les schémas de la page : ils aident beaucoup à comprendre. Pas de logos ni de bannières.
- ${o.ecrans ? `${o.ecrans} écrans (couverture comprise), pas moins de ${Math.max(3, o.ecrans - 1)}.` : "6 à 10 écrans selon la richesse de la page."}${o.retenir === false ? " Pas d'écran de résumé à la fin." : " Le dernier écran s'appelle « À retenir » (2 à 4 points courts)."}`;

const FICHE = (avecPresentation: boolean, o: Options) => `FICHE ÉLÈVE À IMPRIMER (champ "fiche") : une feuille A4 que chaque élève remplit${avecPresentation ? ", qui accompagne la présentation : mêmes mots, les réponses se trouvent dans la présentation" : " d'après la page"}.
- Markdown, une ligne par élément (retours à la ligne réels). Commence par « [prenom] » seul sur une ligne, puis le titre « # » (en français).
${avecPresentation && o.lien === "bilan" ? "- Une fiche bilan, à faire après toute la présentation : quelques exercices qui reprennent l'ensemble, sous des titres « ## »." : `- Pour chaque partie${avecPresentation ? " (dans l'ordre des écrans de la présentation)" : ""} : « ## » titre, puis des exercices.`}
- Exercices${o.exercices ? " (seulement ceux-ci)" : " adaptés au niveau"} : ${(o.exercices ?? Object.keys(EXERCICES)).map((k) => EXERCICES[k]).join(" ; ")}.
${avecPresentation && o.numeros ? "- Écris le numéro de l'écran où trouver la réponse au début de la consigne de chaque exercice, ainsi : « (écran 3) ». Le premier écran (titre) est l'écran 1.\n" : ""}- Consigne en gras avant chaque exercice, courte, au niveau des élèves. En maternelle : consignes que la prof lit (« Entoure », « Colorie », « Relie »), presque pas de texte à lire, des images.
- ${o.pages ? `${o.pages === 1 ? "Une page" : "Deux pages"} au plus.` : "Une ou deux pages au plus."} Pas de corrigé sur la fiche.${o.corrige ? "\n- CORRIGÉ (champ \"corrige\") : la même fiche, en Markdown avec de vrais retours à la ligne, avec les réponses écrites en **gras** à la place des trous, des lignes et des cases (cocher « [x] » la bonne case). Sans « [prenom] » ; titre « # Corrigé : … »." : ""}`;

function consignes(niveau: string, sortie: string, o: Options = lireOptions({})) {
  const n = NIVEAUX[niveau];
  const avecP = sortie !== "fiche", avecF = sortie !== "tableau";
  const parts = [COMMUN, n ? `Niveau des élèves : ${n} Adapte le vocabulaire, la longueur des phrases et la quantité de texte à ce niveau.` : "", avecP ? PRESENTATION(o) : "", avecF ? FICHE(avecP, o) : ""];
  const champs = [avecP ? `"ecrans": [{"titre": "…", "lignes": ["…"], "photo": 0}]` : "", avecF ? `"fiche": "le Markdown de la fiche élève"` : "", avecF && o.corrige ? `"corrige": "le Markdown du corrigé"` : ""].filter(Boolean).join(", ");
  parts.push(`Réponds en JSON : {"titre": "titre court du cours, en français", ${champs}, "photos": [numéros gardés, dans l'ordre]}. Si la page n'a pas de contenu utilisable (page vide, connexion demandée, erreur), réponds avec des champs vides.`);
  return parts.filter(Boolean).join("\n\n");
}

// v0.269 : texte renvoyé par Gemini → Markdown propre. Entités HTML décodées, exposants écrits « a^2 » corrigés, et
// repères collés sur une seule ligne remis sur leurs lignes ([saut], titres, cases, lignes d'écriture, listes).
export function propre(t: unknown, ligne = false) {
  let s = entites(String(t ?? "")).replace(/\r\n?/g, "\n").replace(/\\n/g, "\n")
    .replace(/([A-Za-z0-9)])\^(\d)/g, (_, a, d) => a + "⁰¹²³⁴⁵⁶⁷⁸⁹"[+d]).trim();
  if (ligne) return s.replace(/\s+/g, " ");
  if (!s.includes("\n") && /\[saut\]/.test(s)) s = s.replace(/[ \t]*\[saut\][ \t]*/g, "\n\n").replace(/\n\n(?=## )/g, "\n\n[saut]\n\n");
  s = s.replace(/[ \t]*\[saut\][ \t]*/g, "\n\n[saut]\n\n");
  if (s.split("\n").length < 4 && s.length > 120) {
    s = s.replace(/[ \t]+(#{1,3} )/g, "\n\n$1").replace(/[ \t]+(\[prenom\]|\[lignes \d+\])/g, "\n$1").replace(/(\[prenom\]|\[lignes \d+\])[ \t]+/g, "$1\n")
      .replace(/([.!?:])[ \t]+(- |\[ \] |\*\*)/g, "$1\n$2").replace(/^(#{1,3} [^\n*]+?)[ \t]+\*\*/gm, "$1\n**");
  }
  return s.replace(/\n{3,}/g, "\n\n").trim();
}
export function assembler(ecrans: unknown) {
  if (!Array.isArray(ecrans)) return "";
  const parts = ecrans.filter((e) => e && typeof e === "object").map((e: { titre?: unknown; lignes?: unknown; photo?: unknown }, i) => {
    const titre = propre(e.titre, true).replace(/^#+\s*/, "");
    const lignes = (Array.isArray(e.lignes) ? e.lignes : [e.lignes]).map((l) => propre(l, true)).filter(Boolean);
    const photo = Number(e.photo) > 0 ? `[photo ${Math.round(Number(e.photo))}]` : "";
    const corps = lignes.map((l, k) => (/^(- |\d+[.)] |\|)/.test(l) && /^(- |\d+[.)] |\|)/.test(lignes[k + 1] ?? "") ? l + "\n" : l + "\n\n")).join("").trim();
    return [titre ? `${i ? "##" : "#"} ${titre}` : "", i ? corps : "", photo, i ? "" : corps].filter(Boolean).join("\n\n");
  }).filter(Boolean);
  return parts.join("\n\n[saut]\n\n");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return rep({ erreur: "methode" }, 405);
  const jeton = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  const admin = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: u, error: eu } = await admin.auth.getUser(jeton);
  if (eu || !u?.user) return rep({ erreur: "session" }, 401);
  const uid = u.user.id;

  let corps: { url?: string; niveau?: string; sortie?: string; mode?: string; options?: unknown } = {};
  try { corps = await req.json(); } catch { /* corps vide */ }
  const adresse = adressePublique(corps.url ?? "");
  if (!adresse) return rep({ erreur: "adresse" }, 400);

  // Copie hors ligne : la page lisible et ses images, sans IA.
  if (corps.mode === "copie") {
    const pg = await telecharger(adresse, "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5", 3_000_000);
    if ("erreur" in pg) return rep({ erreur: pg.erreur }, 502);
    if (pg.type && !/html|xml|text\/plain/.test(pg.type)) return rep({ erreur: "pas_une_page" }, 422);
    const x = extraire(decoder(pg.octets, pg.type), pg.url, 200000, 12);
    if (x.texte.replace(/\[photo[^\]]*\]/g, "").trim().length < 80) return rep({ erreur: "site_vide" }, 422);
    return rep({ titre: x.titre, texte: x.texte, photos: await images64(x.photos, x.photos.map((p) => p.n)), source: pg.url.href });
  }
  const { data: a, error: ea } = await admin.from("admins").select("user_id").eq("user_id", uid).maybeSingle();
  if (ea) { console.error("admins", ea.code, ea.message); return rep({ erreur: "base_non_prete" }, 503); }
  const { data: acces, error: eacc } = await admin.from("ia_acces").select("illimite, quota").eq("user_id", uid).maybeSingle();
  if (eacc) console.error("ia_acces", eacc.code, eacc.message);
  if (!a && !acces && env("IA_OUVERT") !== "1") return rep({ erreur: "acces" }, 403);
  const illimite = !!a || !!acces?.illimite;

  const niveau = NIVEAUX[String(corps.niveau ?? "")] ? String(corps.niveau) : "";
  const voulu = ["tableau", "fiche", "deux"].includes(String(corps.sortie)) ? String(corps.sortie) : "tableau";
  const avecP = voulu !== "fiche", avecF = voulu !== "tableau";
  const opts = lireOptions(corps.options), avecC = avecF && !!opts.corrige;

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
        systemInstruction: { parts: [{ text: consignes(niveau, voulu, opts) }] },
        contents: [{ role: "user", parts: [{ text: `Adresse : ${page.url.href}\nTitre de la page : ${titre}\n\nTexte de la page :\n${texte}` }] }],
        generationConfig: { maxOutputTokens: avecP && avecF ? (avecC ? 28000 : 20000) : 12000, responseMimeType: "application/json", thinkingConfig: { thinkingLevel: "medium" },
          responseSchema: { type: "object", properties: { titre: { type: "string" }, ...(avecP ? { ecrans: { type: "array", minItems: opts.ecrans ? Math.max(3, opts.ecrans - 1) : 4, maxItems: (opts.ecrans ?? 10) + 2, items: { type: "object", properties: { titre: { type: "string" }, lignes: { type: "array", items: { type: "string" } }, photo: { type: "integer" } }, required: ["titre", "lignes"] } } } : {}), ...(avecF ? { fiche: { type: "string" } } : {}), ...(avecC ? { corrige: { type: "string" } } : {}), photos: { type: "array", items: { type: "integer" } } },
            required: ["titre", ...(avecP ? ["ecrans"] : []), ...(avecF ? ["fiche"] : [])] } },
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

  let sortieIA: { titre?: string; ecrans?: unknown; presentation?: string; fiche?: string; corrige?: string; photos?: number[] } = {};
  const brut = (g?.candidates?.[0]?.content?.parts ?? []).filter((p: { text?: string; thought?: boolean }) => p.text && !p.thought).map((p: { text: string }) => p.text).join("");
  try { sortieIA = JSON.parse(brut); } catch { console.error("json illisible", brut.slice(0, 200)); }
  const contenu = avecP ? (assembler(sortieIA.ecrans) || propre(sortieIA.presentation)).slice(0, 40000) : "";
  const fiche = avecF ? propre(sortieIA.fiche).slice(0, 40000) : "";
  const corrige = avecC ? propre(sortieIA.corrige).slice(0, 40000) : "";
  if ((avecP && !contenu) || (avecF && !fiche)) return rep({ erreur: "site_vide", cout, credits: solde() }, 422);

  // Images gardées par Turing (celles citées dans le texte), 6 au plus, 1,5 Mo chacune, 5 Mo en tout.
  const voulues = [...new Set([...(Array.isArray(sortieIA.photos) ? sortieIA.photos : []), ...[...`${contenu}\n${fiche}\n${corrige}`.matchAll(/\[photo (\d+)\]/g)].map((m) => +m[1])])]
    .filter((n) => photos.some((p) => p.n === n)).slice(0, 6);
  const images = await images64(photos, voulues);

  // contenu = la présentation (nom gardé pour l'app v0.260-0.262), fiche = la fiche élève.
  return rep({ titre: entites(String(sortieIA.titre ?? "")).replace(/\s+/g, " ").trim().slice(0, 120) || titre, contenu, fiche, corrige, niveau, sortie: voulu, photos: images, source: page.url.href, cout, credits: solde() });
});
