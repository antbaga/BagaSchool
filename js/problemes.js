// Résolution de problèmes (v0.85) : schémas en barres et proportionnalité.
// Même format que outils.js : { id, nom, icone, couleur, desc, mount(el, ctx) -> cleanup }.
// Repères (programmes de mathématiques, education.gouv.fr, lus le 2026-12-04) :
// - cycle 2 : problèmes « parties-tout » et « de comparaison », appuyés sur des représentations schématiques ;
// - cycle 3 (CM1) : parties-tout, comparaison, problèmes multiplicatifs « parties-tout » et comparaison multiplicative ;
//   « des relations faisant intervenir des nombres inconnus peuvent aussi être représentées par des schémas en barre » ;
// - proportionnalité : domaine du cycle 3 (le détail des attendus CM1/CM2 n'a pas été relu mot à mot).
// Tous les énoncés d'exemple sont dans les listes EX_* ci-dessous, pour être relus et ajustés.
import { niveauJeux, choisirNiveau, NIVEAUX_JEUX } from "./niveau.js";
import { picto } from "./pictos.js";

// ---------------------------------------------------------------------
// Utilitaires
// ---------------------------------------------------------------------
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const entre = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const choisir = (l) => l[Math.floor(Math.random() * l.length)];
const FINE = " ";
// Nombre écrit à la française : 12 345,5. Arrondi au centième ; approx = true si l'arrondi a changé la valeur.
const arrondi = (x) => Math.round(x * 100) / 100;
const fmt = (x) => {
  if (x == null || !isFinite(x)) return "?";
  const r = arrondi(x), [e, d] = String(Math.abs(r)).split(".");
  return (r < 0 ? "−" : "") + e.replace(/\B(?=(\d{3})+(?!\d))/g, FINE) + (d ? "," + d : "");
};
const approx = (x) => Math.abs(arrondi(x) - x) > 1e-9;
const lire = (t) => { const s = String(t ?? "").trim().replace(/[\s  ]/g, "").replace(",", "."); return /^\d*\.?\d+$/.test(s) ? +s : null; };
const egal = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
const entier = (x) => egal(x, Math.round(x));
const lsLire = (cle) => { try { return JSON.parse(localStorage.getItem(cle) || "null"); } catch { return null; } };
const lsEcrire = (cle, v) => { try { localStorage.setItem(cle, JSON.stringify(v)); } catch { /* stockage plein : on continue sans */ } };
const surDiv = (el, sel) => el.querySelector(sel);

const PRENOMS = [["Léo", "il"], ["Inès", "elle"], ["Noah", "il"], ["Jade", "elle"], ["Adam", "il"], ["Lina", "elle"], ["Hugo", "il"], ["Chloé", "elle"], ["Sacha", "il"], ["Maya", "elle"], ["Yanis", "il"], ["Zoé", "elle"], ["Malo", "il"], ["Lou", "elle"]];
const qui = (sauf) => { let p; do p = choisir(PRENOMS); while (sauf && p[0] === sauf.n); return { n: p[0], il: p[1], Il: p[1] === "il" ? "Il" : "Elle" }; };
const deP = (n) => (/^[AEIOUYÉÈ]/i.test(n) ? "d'" : "de ") + n;

// Petits schémas (trait, comme les pictos Lucide) pour les boutons de type.
const SCH = {
  parties: `<path d="M3 7V5h18v2"/><path d="M12 5V3"/><rect x="3" y="10" width="18" height="8" rx="2"/><path d="M11 10v8"/>`,
  comparaison: `<rect x="3" y="4" width="18" height="6" rx="2"/><rect x="3" y="14" width="10" height="6" rx="2"/><path d="M16 14h5v6h-5" stroke-dasharray="2 2"/>`,
  egales: `<path d="M3 6V4h18v2"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M9 9v8M15 9v8"/>`,
  fois: `<rect x="3" y="4" width="6" height="6" rx="2"/><rect x="3" y="14" width="18" height="6" rx="2"/><path d="M9 14v6M15 14v6"/>`,
};
const sch = (k) => `<svg class="pi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SCH[k]}</svg>`;

// =====================================================================
// 1. SCHÉMAS EN BARRES
// =====================================================================
// Un schéma = { type, f: { clé: { v, lab } }, np (parties), inc (clé de l'inconnue), unite, enonce, rep }.
// - parties : t (le tout), p0…p3 (les parties)
// - comparaison : g (la plus grande quantité, lab = son nom), p (la plus petite), e (l'écart)
// - egales : t (le tout), u (une part), n (nombre de parts, entier)
// - fois : u (la quantité de référence, lab = son nom), c (la quantité comparée), k (combien de fois, entier)
const TYPES = [
  ["parties", "Parties et tout"],
  ["comparaison", "Comparaison"],
  ["egales", "Parts égales"],
  ["fois", "Fois plus"],
];
const MAX_PARTIES = 4, MAX_N = 12;
const o = (v, lab = "") => ({ v, lab });
// Ordres de grandeur par niveau (problèmes additifs) et tables (problèmes multiplicatifs).
const MAXI = { CP: 20, CE1: 100, CE2: 1000, CM1: 10000, CM2: 100000 };
const A = (N, f1 = 0.2, f2 = 0.55) => entre(Math.max(2, Math.round(MAXI[N] * f1)), Math.round(MAXI[N] * f2));
const MULT = { CP: { n: [2, 4], u: [2, 5] }, CE1: { n: [2, 5], u: [2, 10] }, CE2: { n: [3, 9], u: [3, 10] }, CM1: { n: [3, 9], u: [6, 25] }, CM2: { n: [4, 12], u: [12, 60] } };
const nMul = (N) => entre(...MULT[N].n), uMul = (N) => entre(...MULT[N].u);
const cm = (N) => N === "CM1" || N === "CM2";

// Énoncés d'exemple. Chaque fonction reçoit le niveau et renvoie un schéma complet (inconnue comprise).
// rep : phrase réponse, {x} = la valeur trouvée.
const EX = {
  parties: [
    (N) => { const p = qui(), a = A(N), b = A(N, 0.1, 0.4); return { enonce: `${p.n} a ${a} billes rouges et ${b} billes bleues. Combien de billes a-t-${p.il} en tout ?`, f: { t: o(a + b, "toutes les billes"), p0: o(a, "rouges"), p1: o(b, "bleues") }, np: 2, inc: "t", rep: `${p.Il} a {x} billes en tout.` }; },
    (N) => { const p = qui(), a = A(N), b = A(N, 0.1, 0.4); return { enonce: `${p.n} a ${a + b} billes, des rouges et des bleues. ${a} billes sont rouges. Combien de billes sont bleues ?`, f: { t: o(a + b, "toutes les billes"), p0: o(a, "rouges"), p1: o(b, "bleues") }, np: 2, inc: "p1", rep: `{x} billes sont bleues.` }; },
    (N) => { const a = A(N, 0.2, 0.5), b = A(N, 0.1, 0.4); return { enonce: `Dans le bus, il y a ${a} passagers. À l'arrêt, ${b} passagers montent. Combien y a-t-il de passagers dans le bus maintenant ?`, f: { t: o(a + b, "passagers maintenant"), p0: o(a, "au départ"), p1: o(b, "montent") }, np: 2, inc: "t", rep: `Il y a {x} passagers dans le bus.` }; },
    (N) => { const r = A(N, 0.2, 0.5), d = A(N, 0.1, 0.4); return { enonce: `Dans le bus, il y a ${r + d} passagers. À l'arrêt, ${d} passagers descendent. Combien de passagers restent dans le bus ?`, f: { t: o(r + d, "passagers au départ"), p0: o(r, "restent"), p1: o(d, "descendent") }, np: 2, inc: "p0", rep: `{x} passagers restent dans le bus.` }; },
    (N) => { const p = qui(), a = A(N, 0.25, 0.6), b = A(N, 0.1, 0.35); return { enonce: `${p.n} veut acheter un vélo qui coûte ${a + b} €. ${p.Il} a déjà ${a} €. Combien d'argent lui manque-t-il ?`, unite: "€", f: { t: o(a + b, "prix du vélo"), p0: o(a, "déjà économisé"), p1: o(b, "il manque") }, np: 2, inc: "p1", rep: `Il lui manque {x} €.` }; },
    (N) => { if (N === "CP") return null; const a = A(N, 0.15, 0.35), b = A(N, 0.1, 0.3), c = A(N, 0.1, 0.3); return { enonce: `La bibliothèque de l'école a ${a} albums, ${b} romans et ${c} bandes dessinées. Combien de livres a-t-elle en tout ?`, f: { t: o(a + b + c, "tous les livres"), p0: o(a, "albums"), p1: o(b, "romans"), p2: o(c, "BD") }, np: 3, inc: "t", rep: `La bibliothèque a {x} livres.` }; },
    (N) => { if (N === "CP") return null; const a = A(N, 0.15, 0.35), b = A(N, 0.1, 0.3), c = A(N, 0.1, 0.3); return { enonce: `L'école compte ${a + b + c} élèves : ${a} en maternelle, ${b} au cycle 2 et les autres au cycle 3. Combien d'élèves sont au cycle 3 ?`, f: { t: o(a + b + c, "tous les élèves"), p0: o(a, "maternelle"), p1: o(b, "cycle 2"), p2: o(c, "cycle 3") }, np: 3, inc: "p2", rep: `{x} élèves sont au cycle 3.` }; },
    (N) => { if (!cm(N)) return null; const t = entre(25, 60) / 2, a = entre(8, Math.floor(t * 10) - 20) / 10; return { enonce: `Un ruban mesure ${fmt(t)} m. On en coupe un morceau de ${fmt(a)} m. Quelle longueur de ruban reste-t-il ?`, unite: "m", f: { t: o(t, "le ruban"), p0: o(a, "coupé"), p1: o(arrondi(t - a), "reste") }, np: 2, inc: "p1", rep: `Il reste {x} m de ruban.` }; },
  ],
  comparaison: [
    (N) => { const p1 = qui(), p2 = qui(p1), a = A(N, 0.15, 0.5), d = A(N, 0.1, 0.35); return { enonce: `${p1.n} a ${a} images. ${p2.n} en a ${d} de plus. Combien d'images a ${p2.n} ?`, f: { g: o(a + d, p2.n), p: o(a, p1.n), e: o(d, "de plus") }, inc: "g", rep: `${p2.n} a {x} images.` }; },
    (N) => { const p1 = qui(), p2 = qui(p1), g = A(N, 0.4, 0.8), d = A(N, 0.1, 0.3); return { enonce: `${p1.n} a ${g} €. ${p2.n} a ${d} € de moins. Combien d'argent a ${p2.n} ?`, unite: "€", f: { g: o(g, p1.n), p: o(g - d, p2.n), e: o(d, "de moins") }, inc: "p", rep: `${p2.n} a {x} €.` }; },
    (N) => { const p1 = qui(), p2 = qui(p1), g = A(N, 0.4, 0.8), d = A(N, 0.1, 0.3); return { enonce: `${p1.n} a ${g} points. ${p1.Il} a ${d} points de plus que ${p2.n}. Combien de points a ${p2.n} ?`, f: { g: o(g, p1.n), p: o(g - d, p2.n), e: o(d, "de plus") }, inc: "p", rep: `${p2.n} a {x} points.` }; },
    (N) => { const p1 = qui(), p2 = qui(p1), a = N === "CP" ? entre(10, 19) : entre(110, 160), d = N === "CP" ? entre(2, 8) : entre(4, 25); return { enonce: N === "CP" ? `La tour de ${p1.n} a ${a + d} cubes. Celle de ${p2.n} a ${a} cubes. Combien de cubes la tour de ${p1.n} a-t-elle de plus ?` : `${p1.n} mesure ${a + d} cm. ${p2.n} mesure ${a} cm. De combien de centimètres ${p1.n} est-${p1.il} plus grand${p1.il === "elle" ? "e" : ""} ?`, unite: N === "CP" ? "" : "cm", f: { g: o(a + d, p1.n), p: o(a, p2.n), e: o(d, "de plus") }, inc: "e", rep: N === "CP" ? `Elle a {x} cubes de plus.` : `${p1.Il} est plus grand${p1.il === "elle" ? "e" : ""} de {x} cm.` }; },
    (N) => { const g = A(N, 0.4, 0.8), d = A(N, 0.1, 0.35); return { enonce: `Le CE2 a récolté ${g} bouchons pour une association. Le CM1 en a récolté ${g - d}. Combien de bouchons le CM1 a-t-il récoltés de moins que le CE2 ?`, f: { g: o(g, "CE2"), p: o(g - d, "CM1"), e: o(d, "de moins") }, inc: "e", rep: `Le CM1 en a récolté {x} de moins.` }; },
  ],
  egales: [
    (N) => { const n = nMul(N), u = Math.min(uMul(N), N === "CP" ? 5 : 12); return { enonce: `On achète ${n} boîtes de ${u} œufs. Combien d'œufs cela fait-il en tout ?`, f: { t: o(n * u, "tous les œufs"), u: o(u, "œufs par boîte"), n: o(n, "boîtes") }, inc: "t", rep: `Cela fait {x} œufs.` }; },
    (N) => { const p = qui(), n = nMul(N), u = uMul(N); return { enonce: `${p.n} partage ${n * u} bonbons entre ${n} amis. Chacun reçoit autant de bonbons. Combien de bonbons chaque ami reçoit-il ?`, f: { t: o(n * u, "tous les bonbons"), u: o(u, "pour un ami"), n: o(n, "amis") }, inc: "u", rep: `Chaque ami reçoit {x} bonbons.` }; },
    (N) => { const n = nMul(N), u = N === "CP" ? entre(2, 5) : entre(3, 8); return { enonce: `Il y a ${n * u} élèves dans la cour. On fait des équipes de ${u} élèves. Combien d'équipes peut-on faire ?`, f: { t: o(n * u, "tous les élèves"), u: o(u, "élèves par équipe"), n: o(n, "équipes") }, inc: "n", rep: `On peut faire {x} équipes.` }; },
    (N) => { if (N === "CP") return null; const n = nMul(N), u = uMul(N); return { enonce: `Une fleuriste prépare ${n} bouquets de ${u} roses. Combien de roses lui faut-il ?`, f: { t: o(n * u, "toutes les roses"), u: o(u, "roses par bouquet"), n: o(n, "bouquets") }, inc: "t", rep: `Il lui faut {x} roses.` }; },
    (N) => { if (!cm(N)) return null; const n = entre(3, 8), u = entre(6, 48) / 4; return { enonce: `${n} cahiers identiques coûtent ${fmt(n * u)} €. Quel est le prix d'un cahier ?`, unite: "€", f: { t: o(arrondi(n * u), "prix des cahiers"), u: o(u, "un cahier"), n: o(n, "cahiers") }, inc: "u", rep: `Un cahier coûte {x} €.` }; },
  ],
  fois: [
    (N) => { const p1 = qui(), p2 = qui(p1), k = Math.min(nMul(N), N === "CP" ? 3 : 9), u = uMul(N); return { enonce: `${p1.n} a ${u} cartes. ${p2.n} en a ${k} fois plus. Combien de cartes a ${p2.n} ?`, f: { u: o(u, p1.n), c: o(k * u, p2.n), k: o(k) }, inc: "c", rep: `${p2.n} a {x} cartes.` }; },
    (N) => { if (N === "CP") return null; const k = entre(2, cm(N) ? 9 : 5), u = cm(N) ? entre(3, 9) : entre(2, 6); return { enonce: `Le chien de la ferme pèse ${k * u} kg. C'est ${k} fois plus que le chat. Combien pèse le chat ?`, unite: "kg", f: { u: o(u, "le chat"), c: o(k * u, "le chien"), k: o(k) }, inc: "u", rep: `Le chat pèse {x} kg.` }; },
    (N) => { if (N === "CP") return null; const k = entre(2, cm(N) ? 8 : 5), u = cm(N) ? entre(4, 15) : entre(2, 6); return { enonce: `Une gomme mesure ${u} cm. Une règle mesure ${k * u} cm. Combien de fois la règle est-elle plus longue que la gomme ?`, unite: "cm", f: { u: o(u, "la gomme"), c: o(k * u, "la règle"), k: o(k) }, inc: "k", rep: `La règle est {x} fois plus longue.` }; },
    (N) => { const p = qui(), k = Math.min(nMul(N), 5), u = N === "CP" ? entre(2, 5) : uMul(N); return { enonce: `${p.n} a ${u} ans. Son grand-père est ${k} fois plus âgé. Quel âge a son grand-père ?`, unite: "ans", f: { u: o(u, p.n), c: o(k * u, "grand-père"), k: o(k) }, inc: "c", rep: `Son grand-père a {x} ans.`, _ok: k * u <= 99 && k * u >= 50 }; },
  ],
};
// Schéma vierge d'un type (valeurs simples, l'inconnue sur le tout).
const VIERGE = {
  parties: () => ({ f: { t: o(10, ""), p0: o(6, ""), p1: o(4, "") }, np: 2, inc: "t" }),
  comparaison: () => ({ f: { g: o(10, ""), p: o(6, ""), e: o(4, "") }, inc: "e" }),
  egales: () => ({ f: { t: o(12, ""), u: o(4, ""), n: o(3, "") }, inc: "t" }),
  fois: () => ({ f: { u: o(3, ""), c: o(12, ""), k: o(4) }, inc: "c" }),
};
function exemple(type, N) {
  for (let i = 0; i < 40; i++) {
    const s = choisir(EX[type])(N);
    if (!s || s._ok === false) continue;
    delete s._ok;
    return { type, unite: "", ...s };
  }
  return { type, unite: "", enonce: "", rep: "", ...VIERGE[type]() };
}

// Valeurs complètes (inconnue calculée) + calcul écrit. ok = false si les nombres connus ne permettent pas de résoudre.
function resoudre(s, N) {
  const f = s.f, V = {}, inc = s.inc;
  for (const k in f) V[k] = f[k].v;
  let x = null, calc = "", msg = "";
  const sig = (a) => fmt(a);
  if (s.type === "parties") {
    const ps = Array.from({ length: s.np }, (_, i) => "p" + i);
    if (inc === "t") { x = ps.reduce((a, k) => a + V[k], 0); calc = `${ps.map((k) => sig(V[k])).join(" + ")} = ${fmt(x)}`; }
    else { const autres = ps.filter((k) => k !== inc); x = V.t - autres.reduce((a, k) => a + V[k], 0); calc = `${sig(V.t)} − ${autres.map((k) => sig(V[k])).join(" − ")} = ${fmt(x)}`; if (!(x > 0)) msg = "Le tout doit être plus grand que les parties connues."; }
  } else if (s.type === "comparaison") {
    if (inc === "g") { x = V.p + V.e; calc = `${sig(V.p)} + ${sig(V.e)} = ${fmt(x)}`; }
    else if (inc === "p") { x = V.g - V.e; calc = `${sig(V.g)} − ${sig(V.e)} = ${fmt(x)}`; if (!(x > 0)) msg = "L'écart doit être plus petit que la plus grande quantité."; }
    else { x = V.g - V.p; calc = `${sig(V.g)} − ${sig(V.p)} = ${fmt(x)}`; if (!(x > 0)) msg = "La première barre doit être la plus grande."; }
  } else if (s.type === "egales" || s.type === "fois") {
    const [T, U, K] = s.type === "egales" ? ["t", "u", "n"] : ["c", "u", "k"];
    if (inc === T) {
      x = V[K] * V[U];
      calc = N === "CP" && V[K] <= 6 ? `${Array(V[K]).fill(sig(V[U])).join(" + ")} = ${fmt(x)}` : `${V[K]} × ${sig(V[U])} = ${fmt(x)}`;
    } else if (inc === U) {
      x = V[T] / V[K]; calc = `${sig(V[T])} ÷ ${V[K]} = ${approx(x) ? "≈ " : ""}${fmt(x)}`;
      if (!(x > 0)) msg = "Il faut un tout plus grand que zéro.";
    } else {
      x = V[T] / V[U]; calc = `${sig(V[T])} ÷ ${sig(V[U])} = ${fmt(x)}`;
      if (!entier(x)) { const q = Math.floor(V[T] / V[U]); msg = `${sig(V[T])} ÷ ${sig(V[U])} ne tombe pas juste (${q} fois, il reste ${fmt(V[T] - q * V[U])}).`; }
      else if (x > MAX_N * 4 || x < (s.type === "fois" ? 2 : 1)) msg = s.type === "fois" ? "Il faut au moins 2 fois." : "Trop de parts pour le schéma.";
      x = Math.round(x);
    }
  }
  if (!msg) V[inc] = x;
  return { V, x: msg ? null : x, calc, msg };
}

// Accolade en CSS (6 morceaux) : bas = sous la barre (pointe vers le bas).
const accolade = (bas = false) => `<span class="pb-acc-trait${bas ? " bas" : ""}" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span>`;

function schemasBarres(el) {
  const CLE = "bagaschool-schemas-barres";
  const sv = lsLire(CLE);
  let N = niveauJeux();
  let s = sv?.s?.f ? sv.s : exemple("parties", N);
  const parType = sv?.parType ?? {}; // dernier schéma de chaque type
  let voir = false, sel = null;
  const garder = () => { parType[s.type] = s; lsEcrire(CLE, { s, parType }); };

  const val = (R, k) => {
    const estInc = k === s.inc;
    if (estInc && !voir) return `<span class="pb-q">?</span>`;
    if (estInc && R.x == null) return `<span class="pb-q">?</span>`;
    return `<b class="pb-nb${estInc ? " pb-rev" : ""}">${fmt(R.V[k])}${s.unite && !["n", "k"].includes(k) ? `<small class="pb-u">${FINE}${esc(s.unite)}</small>` : ""}</b>`;
  };
  const lab = (k) => s.f[k]?.lab ? `<span class="pb-lab">${esc(s.f[k].lab)}</span>` : "";
  const ed = (k) => `data-ed="${k}"${sel === k ? ' aria-pressed="true"' : ""}`;
  // Largeurs : proportionnelles aux valeurs, avec un minimum lisible.
  const largeurs = (vals, min = 9) => {
    const tot = vals.reduce((a, b) => a + Math.max(0, b), 0) || 1;
    let w = vals.map((v) => Math.max(min, (Math.max(0, v) / tot) * 100));
    const somme = w.reduce((a, b) => a + b, 0);
    return w.map((x) => (x / somme) * 100);
  };

  const dessin = (R) => {
    const V = R.V;
    const seg = (k, w, cls = "", contenu = null, i = 0) => `<button type="button" class="pb-seg c${i % 4} ${k === s.inc && !voir ? "inc" : ""} ${cls}" style="--w:${w}%" ${ed(k)}>${contenu ?? val(R, k)}</button>`;
    const accHaut = (k, l, w, bas = false) => `<div class="pb-acc ${bas ? "bas" : "haut"}" style="--l:${l}%;--w:${w}%">${bas ? accolade(true) : ""}<button type="button" class="pb-acc-txt" ${ed(k)}>${val(R, k)}${lab(k)}</button>${bas ? "" : accolade()}</div>`;
    const ligne = (nom, barre, cote = "") => `<div class="pb-nom">${nom}</div><div class="pb-zone">${barre}</div><div class="pb-cote">${cote}</div>`;
    const nomBtn = (k) => `<button type="button" class="pb-nom-b" ${ed(k)}>${esc(s.f[k].lab) || `<span class="pb-vide">nom</span>`}</button>`;

    if (s.type === "parties") {
      const ps = Array.from({ length: s.np }, (_, i) => "p" + i);
      const w = largeurs(ps.map((k) => (R.x == null && k === s.inc ? V.t / s.np : V[k])));
      return `<div class="pb-sch sans-nom">
        ${ligne("", `<div class="pb-acc-l">${accHaut("t", 0, 100)}</div>`)}
        ${ligne("", `<div class="pb-barre">${ps.map((k, i) => seg(k, w[i], "", null, i)).join("")}</div>`)}
        ${ligne("", `<div class="pb-labs">${ps.map((k, i) => `<span style="--w:${w[i]}%">${lab(k)}</span>`).join("")}</div>`)}
      </div>`;
    }
    if (s.type === "comparaison") {
      const g = Math.max(V.g, V.p, 0.0001), wp = Math.min(91, Math.max(9, (V.p / g) * 100));
      return `<div class="pb-sch">
        ${ligne(nomBtn("g"), `<div class="pb-barre">${seg("g", 100, "", null, 0)}</div>`)}
        ${ligne(nomBtn("p"), `<div class="pb-barre">${seg("p", wp, "", null, 1)}<span class="pb-ecart" style="--w:${100 - wp}%"></span></div>`)}
        ${ligne("", `<div class="pb-acc-l">${accHaut("e", wp, 100 - wp, true)}</div>`)}
      </div>`;
    }
    if (s.type === "egales") {
      const n = s.inc === "n" && !voir ? null : (R.x == null && s.inc === "n" ? null : V.n);
      let barre;
      if (n == null) {
        const w1 = Math.min(45, Math.max(10, (V.u / Math.max(V.t, V.u)) * 100));
        barre = seg("u", w1, "", null, 2) + `<button type="button" class="pb-seg reste" style="--w:${100 - w1}%" ${ed("n")}><span class="pb-reste">…</span></button>`;
      } else {
        barre = Array.from({ length: n }, (_, i) => seg("u", 100 / n, i ? "suite" : "", i && s.inc === "u" && !voir ? "" : null, 2)).join("");
      }
      return `<div class="pb-sch sans-nom">
        ${ligne("", `<div class="pb-acc-l">${accHaut("t", 0, 100)}</div>`)}
        ${ligne("", `<div class="pb-barre">${barre}</div>`)}
        ${ligne("", `<div class="pb-labs libre"><span style="--w:${n == null ? Math.min(45, Math.max(10, (V.u / Math.max(V.t, V.u)) * 100)) : 100 / (n || 1)}%">${lab("u")}</span></div>`)}
        ${ligne("", `<div class="pb-acc-l">${accHaut("n", 0, 100, true)}</div>`)}
      </div>`;
    }
    // fois
    const k = s.inc === "k" && (!voir || R.x == null) ? null : V.k;
    const kAff = k ?? Math.max(2, Math.round(V.c / V.u) || 3);
    const wu = Math.max(6, 100 / kAff);
    const comp = k == null
      ? `<button type="button" class="pb-seg c0 fant" style="--w:${wu}%" ${ed("u")}></button><button type="button" class="pb-seg reste" style="--w:${100 - wu}%" ${ed("k")}><span class="pb-reste">…</span></button>`
      : Array.from({ length: k }, (_, i) => `<button type="button" class="pb-seg c0 fant${i ? " suite" : ""}" style="--w:${100 / k}%" ${ed("u")}></button>`).join("");
    const fois = `<button type="button" class="pb-fois" ${ed("k")}>×${FINE}${s.inc === "k" && (!voir || R.x == null) ? `<span class="pb-q">?</span>` : `<b class="${s.inc === "k" ? "pb-rev" : ""}">${V.k}</b>`}</button>`;
    return `<div class="pb-sch">
      ${ligne(nomBtn("u"), `<div class="pb-barre">${seg("u", wu, "", null, 0)}</div>`)}
      ${ligne(nomBtn("c"), `<div class="pb-barre">${comp}</div>`, fois)}
      ${ligne("", `<div class="pb-acc-l">${accHaut("c", 0, 100, true)}</div>`)}
    </div>`;
  };

  // Ce que l'on peut modifier pour chaque clé.
  const NOMS_CLE = {
    parties: (k) => (k === "t" ? "Le tout" : `Partie ${+k.slice(1) + 1}`),
    comparaison: (k) => ({ g: "Première quantité (la plus grande)", p: "Deuxième quantité", e: "L'écart" }[k]),
    egales: (k) => ({ t: "Le tout", u: "Une part", n: "Nombre de parts" }[k]),
    fois: (k) => ({ u: "Quantité de départ", c: "Quantité comparée", k: "Combien de fois" }[k]),
  };
  const editeur = () => {
    if (!sel || !s.f[sel]) return "";
    const f = s.f[sel], estInc = sel === s.inc, compte = (s.type === "egales" && sel === "n") || (s.type === "fois" && sel === "k");
    const nomSeul = s.type === "fois" && sel === "k";
    const peutSup = s.type === "parties" && sel !== "t" && s.np > 2;
    return `<div class="pb-ed" data-mv-ignore>
      <span class="pb-ed-t">${esc(NOMS_CLE[s.type](sel))}</span>
      <div class="pb-ed-champs">
        ${estInc ? `<span class="pb-ed-inc">${picto("circle-help")} C'est l'inconnue</span>` : `<label class="pb-ed-c"><span>${compte ? "Nombre" : "Valeur"}</span><input data-f="v" inputmode="${compte ? "numeric" : "decimal"}" value="${esc(fmt(f.v))}" autocomplete="off"></label>`}
        ${nomSeul ? "" : `<label class="pb-ed-c large"><span>${["comparaison", "fois"].includes(s.type) && ["g", "p", "u", "c"].includes(sel) ? "Nom" : "Légende"}</span><input data-f="lab" value="${esc(f.lab)}" maxlength="40" autocomplete="off" placeholder="facultatif"></label>`}
        ${compte ? "" : `<label class="pb-ed-c court"><span>Unité</span><input data-f="unite" value="${esc(s.unite)}" maxlength="8" autocomplete="off" placeholder="€, cm…"></label>`}
      </div>
      <span class="colle">${estInc ? "" : `<button type="button" class="pill" data-a="inc">${picto("circle-help")} En faire l'inconnue</button>`}${peutSup ? `<button type="button" class="pill" data-a="sup">${picto("trash-2")} Retirer</button>` : ""}<button type="button" class="pill on" data-a="fermer">${picto("check")} OK</button></span>
    </div>`;
  };

  const rendreSchema = () => {
    const R = resoudre(s, N);
    surDiv(el, ".pb-dessin").innerHTML = dessin(R);
    surDiv(el, ".pb-sol").innerHTML = voir
      ? (R.msg ? `<div class="banner ko">${esc(R.msg)}</div>` : `<div class="pb-sol-in"><span class="pb-calc">${esc(R.calc)}${s.unite && !["n", "k"].includes(s.inc) ? ` ${esc(s.unite)}` : ""}</span>${s.rep ? `<span class="pb-rep">${picto("circle-check")} ${esc(s.rep.replace("{x}", fmt(R.x)))}</span>` : ""}</div>`)
      : (R.msg ? `<p class="pb-alerte">${picto("triangle-alert")} ${esc(R.msg)}</p>` : "");
    const b = surDiv(el, "[data-a=voir]"); if (b) { b.classList.toggle("on", voir); b.innerHTML = voir ? `${picto("eye-off")} Cacher` : `${picto("eye")} Solution`; }
  };
  const rendreEditeur = () => { surDiv(el, ".pb-ed-zone").innerHTML = editeur(); };
  const render = () => {
    el.innerHTML = `
      <div class="pb">
        <div class="tool-top wrap">
          <div class="seg niv-seg" role="group" aria-label="Niveau">${NIVEAUX_JEUX.map((n) => `<button type="button" data-niv="${n}" class="${n === N ? "on" : ""}">${n}</button>`).join("")}</div>
          <div class="seg pb-types" role="group" aria-label="Type de problème">${TYPES.map(([t, nom]) => `<button type="button" data-type="${t}" class="${t === s.type ? "on" : ""}" title="${nom}">${sch(t)}<span>${nom}</span></button>`).join("")}</div>
        </div>
        <div class="pb-enonce" contenteditable="true" spellcheck="false" data-ph="Écris l'énoncé ici, ou clique sur Exemple." data-mv-ignore>${esc(s.enonce)}</div>
        <div class="pb-dessin"></div>
        <div class="pb-sol" aria-live="polite"></div>
        <div class="pb-ed-zone"></div>
        <div class="pb-actions">
          <span class="colle"><button type="button" class="pill" data-a="exemple">${picto("dices")} Exemple</button><button type="button" class="pill" data-a="vierge">${picto("eraser")} Vierge</button></span>
          ${s.type === "parties" ? `<span class="colle"><button type="button" class="pill" data-a="plus" ${s.np >= MAX_PARTIES ? "disabled" : ""}>${picto("plus")} Partie</button><button type="button" class="pill" data-a="moins" ${s.np <= 2 ? "disabled" : ""}>${picto("minus")}</button></span>` : ""}
          <button type="button" class="big-btn pb-voir" data-a="voir"></button>
        </div>
        <p class="pb-astuce">${picto("pointer")} Touche une barre, une accolade ou un nom pour changer le nombre, la légende ou l'inconnue.</p>
      </div>`;
    rendreSchema(); rendreEditeur();
  };

  const changerType = (t) => {
    garder();
    s = parType[t]?.f ? parType[t] : exemple(t, N);
    voir = false; sel = null;
  };
  // Rendre l'inconnue à une autre clé : l'ancienne inconnue garde sa valeur calculée, le schéma reste juste.
  const deplacerInc = (k) => {
    const R = resoudre(s, N);
    if (R.x != null) s.f[s.inc].v = R.x;
    s.inc = k; voir = false;
  };

  el.onclick = (e) => {
    const niv = e.target.closest("[data-niv]");
    if (niv) { N = niv.dataset.niv; choisirNiveau(N); s = exemple(s.type, N); voir = false; sel = null; garder(); return render(); }
    const ty = e.target.closest("[data-type]");
    if (ty) { if (ty.dataset.type !== s.type) { changerType(ty.dataset.type); garder(); render(); } return; }
    const edb = e.target.closest("[data-ed]");
    if (edb) { sel = sel === edb.dataset.ed ? null : edb.dataset.ed; rendreSchema(); rendreEditeur(); const i = surDiv(el, ".pb-ed input"); if (i && matchMedia("(pointer:fine)").matches) i.select(); return; }
    const a = e.target.closest("[data-a]")?.dataset.a; if (!a) return;
    if (a === "exemple") { s = exemple(s.type, N); voir = false; sel = null; garder(); return render(); }
    if (a === "vierge") { s = { type: s.type, unite: "", enonce: "", rep: "", ...VIERGE[s.type]() }; voir = false; sel = null; garder(); return render(); }
    if (a === "voir") { voir = !voir; rendreSchema(); return; }
    if (a === "plus" && s.type === "parties" && s.np < MAX_PARTIES) { const R = resoudre(s, N); s.f["p" + s.np] = o(Math.max(1, Math.round((R.V.t || 10) / (s.np + 1))), ""); if (s.inc !== "t") { s.f.t.v = (R.x != null ? R.V.t : s.f.t.v) + s.f["p" + s.np].v; } s.np++; s.rep = ""; garder(); return render(); }
    if ((a === "moins" || a === "sup") && s.type === "parties" && s.np > 2) {
      const k = a === "sup" ? sel : "p" + (s.np - 1), R = resoudre(s, N);
      if (s.inc === k) s.inc = "t";
      if (s.inc !== "t" && R.x != null) s.f.t.v = R.V.t - R.V[k];
      // décaler les parties suivantes
      const i0 = +k.slice(1);
      for (let i = i0; i < s.np - 1; i++) s.f["p" + i] = s.f["p" + (i + 1)];
      delete s.f["p" + (s.np - 1)]; s.np--; sel = null; s.rep = ""; garder(); return render();
    }
    if (a === "inc" && sel) { deplacerInc(sel); s.rep = ""; garder(); rendreSchema(); rendreEditeur(); return; }
    if (a === "fermer") { sel = null; rendreSchema(); rendreEditeur(); }
  };
  el.oninput = (e) => {
    if (e.target.matches(".pb-enonce")) { s.enonce = e.target.innerText.trim(); s.rep = s.rep || ""; garder(); return; }
    const c = e.target.dataset.f; if (!c || !sel) return;
    if (c === "unite") s.unite = e.target.value.trim();
    else if (c === "lab") s.f[sel].lab = e.target.value;
    else if (c === "v") {
      const compte = (s.type === "egales" && sel === "n") || (s.type === "fois" && sel === "k");
      let v = lire(e.target.value); if (v == null || v <= 0) return;
      if (compte) { v = Math.round(v); if (v < (s.type === "fois" ? 2 : 1) || v > MAX_N) return; }
      s.f[sel].v = v;
    }
    s.rep = ""; // la phrase réponse de l'exemple ne correspond plus
    garder(); rendreSchema();
  };
  el.onkeydown = (e) => { if (e.key === "Enter" && e.target.matches(".pb-ed input")) { sel = null; rendreSchema(); rendreEditeur(); } };
  render();
  return () => garder();
}

// =====================================================================
// 2. PROPORTIONNALITÉ
// =====================================================================
// Tableau à 2 lignes. Une case = "" (vide), "?" (à trouver) ou un nombre (texte tapé).
// Pour une case « ? », l'outil cherche les procédures possibles à partir des colonnes complètes :
// - fois : colonne connue × un nombre simple (ou ÷) ; - somme : addition (ou différence) de deux colonnes ;
// - unite : passage par l'unité ; - coef : coefficient de proportionnalité (d'une ligne à l'autre).
const EX_PROP = [
  { niv: "CM1", t: "Pour faire 6 crêpes, il faut 150 g de farine. Quelle masse de farine faut-il pour 12 crêpes ? Pour 18 crêpes ? Pour 30 crêpes ?", l: ["Nombre de crêpes", "Farine (g)"], c: [["6", "150"], ["12", "?"], ["18", "?"], ["30", "?"]] },
  { niv: "CM1", t: "3 cahiers coûtent 6 €. Combien coûtent 6 cahiers ? 9 cahiers ? Et 1 seul cahier ?", l: ["Nombre de cahiers", "Prix (€)"], c: [["3", "6"], ["6", "?"], ["9", "?"], ["1", "?"]] },
  { niv: "CM1", t: "Un cycliste roule toujours à la même vitesse : il parcourt 15 km en 1 heure. Quelle distance parcourt-il en 2 h ? En 3 h ? En 5 h ?", l: ["Durée (h)", "Distance (km)"], c: [["1", "15"], ["2", "?"], ["3", "?"], ["5", "?"]] },
  { niv: "CM1", t: "Pour 4 bouquets, la fleuriste utilise 20 roses. Pour 8 bouquets, elle utilise 40 roses. Combien de roses pour 12 bouquets ? Combien de bouquets avec 100 roses ?", l: ["Nombre de bouquets", "Nombre de roses"], c: [["4", "20"], ["8", "40"], ["12", "?"], ["?", "100"]] },
  { niv: "CM1", t: "À 2 ans, Léa mesurait 85 cm. À 4 ans, elle mesurait 100 cm. Combien mesurera-t-elle à 8 ans ?", l: ["Âge (ans)", "Taille (cm)"], c: [["2", "85"], ["4", "100"], ["8", "?"]], nonProp: true },
  { niv: "CM2", t: "Pour 4 personnes, il faut 250 g de pâtes. Quelle quantité de pâtes faut-il pour 2 personnes ? Pour 10 personnes ? Pour 6 personnes ?", l: ["Nombre de personnes", "Pâtes (g)"], c: [["4", "250"], ["2", "?"], ["10", "?"], ["6", "?"]] },
  { niv: "CM2", t: "Une voiture consomme 6 L d'essence pour 100 km. Combien consomme-t-elle pour 50 km ? Pour 300 km ? Pour 350 km ?", l: ["Distance (km)", "Essence (L)"], c: [["100", "6"], ["50", "?"], ["300", "?"], ["350", "?"]] },
  { niv: "CM2", t: "Sur un plan, 1 cm représente 50 m en réalité. Quelle distance réelle représentent 3 cm ? 7 cm ? Quelle longueur sur le plan pour 400 m ?", l: ["Sur le plan (cm)", "En réalité (m)"], c: [["1", "50"], ["3", "?"], ["7", "?"], ["?", "400"]] },
  { niv: "CM2", t: "Pour louer un vélo, on paie 4 € de caution, puis 3 € par heure. 1 heure coûte 7 €, 2 heures coûtent 10 €. Combien coûtent 4 heures ? Le prix est-il proportionnel à la durée ?", l: ["Durée (h)", "Prix (€)"], c: [["1", "7"], ["2", "10"], ["4", "?"]], nonProp: true },
  { niv: "CM2", t: "2,5 kg de pommes coûtent 5 €. Combien coûtent 1 kg ? 4 kg ? 7,5 kg ?", l: ["Masse (kg)", "Prix (€)"], c: [["2,5", "5"], ["1", "?"], ["4", "?"], ["7,5", "?"]] },
];
const MAX_COLS = 6;
// Multiplicateur « simple » à montrer sur une flèche : entier jusqu'à 100, 10/100/1000, ou leur inverse, ou 1,5 / 2,5.
const simple = (m) => {
  if (!(m > 0) || egal(m, 1)) return null;
  if (entier(m) && m <= 100) return { op: "×", n: Math.round(m) };
  const inv = 1 / m;
  if (entier(inv) && inv <= 100) return { op: "÷", n: Math.round(inv) };
  if ([1.5, 2.5, 0.5].some((x) => egal(x, m))) return { op: "×", n: m };
  return null;
};
const opTxt = (o) => `${o.op}${FINE}${fmt(o.n)}`;

function analyse(p) {
  const nb = p.c.map((col) => col.map(lire));
  const pleines = nb.map((c, i) => (c[0] != null && c[1] != null ? i : -1)).filter((i) => i >= 0);
  // Coefficient : vérifier qu'il est le même pour toutes les colonnes complètes.
  let coef = null, contre = null;
  for (const i of pleines) {
    if (nb[i][0] === 0) continue;
    const k = nb[i][1] / nb[i][0];
    if (coef == null) coef = { k, i }; else if (!egal(k, coef.k)) { contre = { i: coef.i, j: i }; break; }
  }
  const prop = coef != null && !contre;
  // Colonnes « résolues » : une case « ? » calculable compte comme connue pour les méthodes des autres cases
  // (ex. 30 = 12 + 18 une fois 12 et 18 trouvés).
  const nbR = nb.map((c, j) => c.map((v, r) => (v == null && p.c[j][r] === "?" && prop && c[1 - r] != null ? (r === 1 ? c[0] * coef.k : c[1] / coef.k) : v)));
  // Procédures pour chaque case « ? » (une seule ligne inconnue dans sa colonne).
  const cases = [];
  p.c.forEach((col, j) => {
    for (const r of [0, 1]) {
      if (col[r] !== "?") continue;
      const autre = nb[j][1 - r];
      const c = { j, r, val: null, procs: [] };
      // colonnes complètes au départ, plus les colonnes résolues situées avant (on remplit de gauche à droite)
      const src = nbR.map((x, i) => (i === j || (i > j && (nb[i][0] == null || nb[i][1] == null)) ? [null, null] : x));
      const sources = src.map((x, i) => (x[0] != null && x[1] != null && x[1 - r] !== 0 ? i : -1)).filter((i) => i >= 0);
      if (autre != null && prop) {
        c.val = r === 1 ? autre * coef.k : autre / coef.k;
        // × ou ÷ depuis une colonne complète
        for (const i of sources) { const m = simple(autre / src[i][1 - r]); if (m) c.procs.push({ type: "fois", i, m }); }
        // addition / différence de deux colonnes complètes
        for (const a of sources) for (const b of sources) {
          if (a < b && egal(src[a][1 - r] + src[b][1 - r], autre)) c.procs.push({ type: "somme", a, b });
          if (a !== b && egal(src[a][1 - r] - src[b][1 - r], autre) && src[a][1 - r] > src[b][1 - r]) c.procs.push({ type: "diff", a, b });
        }
        // passage par l'unité (depuis la première colonne complète dont la valeur n'est pas déjà 1)
        const iu = pleines.find((i) => !egal(nb[i][1 - r], 1) && nb[i][1 - r] !== 0);
        if (iu != null && !egal(autre, 1)) c.procs.push({ type: "unite", i: iu });
        c.procs.push({ type: "coef" });
        // pas de doublons de type « fois » identiques
        c.procs = c.procs.filter((x, n, l) => x.type !== "fois" || l.findIndex((y) => y.type === "fois" && y.m.op === x.m.op && egal(y.m.n, x.m.n)) === n);
      }
      cases.push(c);
    }
  });
  return { nb: nbR, brut: nb, pleines, coef, contre, prop, cases };
}

function proportionnalite(el) {
  const CLE = "bagaschool-proportionnalite";
  const sv = lsLire(CLE);
  const nivP = () => (niveauJeux() === "CM2" ? "CM2" : "CM1");
  let N = nivP();
  const depuis = (ex) => ({ t: ex.t, l: [...ex.l], c: ex.c.map((x) => [...x]), nonProp: !!ex.nonProp });
  let p = sv?.c ? sv : depuis(EX_PROP.find((x) => x.niv === N));
  let selC = null, proc = 0, toutVoir = false, verif = false, coefVoir = false;
  let dernierEx = -1;
  const garder = () => lsEcrire(CLE, p);

  // Flèches : arcs en CSS positionnés en % de la grille (colonnes de largeur égale).
  const arc = (i, j, txt, bas, haut = 1) => {
    const a = Math.min(i, j), b = Math.max(i, j);
    return `<div class="pp-arc ${bas ? "bas" : "haut"} ${j < i ? "gauche" : "droite"}" style="--a:${a};--b:${b};--h:${haut}"><span class="pp-arc-t">${txt}</span></div>`;
  };
  const coefFleche = (k, inverse) => `<div class="pp-coef ${inverse ? "monte" : ""}"><span class="pp-arc-t">${inverse ? `÷${FINE}${fmt(k)}` : `×${FINE}${fmt(k)}`}</span></div>`;

  const explication = (A, c) => {
    const pr = c.procs[proc % c.procs.length], r = c.r, nb = A.nb, autre = nb[c.j][1 - r];
    const nomCol = (i) => `${fmt(nb[i][1 - r])}`;
    let arcs = "", texte = "", coefA = false;
    if (pr.type === "fois") {
      const res = r === 1 ? nb[pr.i][1] * (pr.m.op === "×" ? pr.m.n : 1 / pr.m.n) : nb[pr.i][0] * (pr.m.op === "×" ? pr.m.n : 1 / pr.m.n);
      arcs = arc(pr.i, c.j, opTxt(pr.m), false) + arc(pr.i, c.j, opTxt(pr.m), true);
      texte = `<b>On multiplie</b> : ${nomCol(pr.i)} ${opTxt(pr.m)} = ${fmt(autre)}, donc ${fmt(nb[pr.i][r])} ${opTxt(pr.m)} = <b>${fmt(res)}</b>.`;
    } else if (pr.type === "somme" || pr.type === "diff") {
      const s = pr.type === "somme" ? "+" : "−";
      arcs = arc(pr.a, c.j, "", false, 1) + arc(pr.b, c.j, "", false, 1.6) + arc(pr.a, c.j, "", true, 1) + arc(pr.b, c.j, "", true, 1.6);
      texte = `<b>On ${pr.type === "somme" ? "ajoute" : "soustrait"} deux colonnes</b> : ${nomCol(pr.a)} ${s} ${nomCol(pr.b)} = ${fmt(autre)}, donc ${fmt(nb[pr.a][r])} ${s} ${fmt(nb[pr.b][r])} = <b>${fmt(c.val)}</b>.`;
    } else if (pr.type === "unite") {
      const x = nb[pr.i][1 - r], y = nb[pr.i][r], u = y / x;
      texte = `<b>On passe par 1</b> : pour 1, c'est ${fmt(y)} ÷ ${fmt(x)} = ${approx(u) ? "≈ " : ""}${fmt(u)}. Pour ${fmt(autre)}, c'est ${fmt(u)} × ${fmt(autre)} = <b>${fmt(c.val)}</b>.`;
      arcs = `<div class="pp-unite" style="--a:${pr.i}"><span>pour 1 : ${approx(u) ? "≈ " : ""}${fmt(u)}</span></div>`;
    } else {
      coefA = true;
      texte = r === 1 ? `<b>Coefficient de proportionnalité</b> : on passe de la 1<sup>re</sup> ligne à la 2<sup>e</sup> en multipliant par ${fmt(A.coef.k)}. ${fmt(autre)} × ${fmt(A.coef.k)} = <b>${fmt(c.val)}</b>.`
        : `<b>Coefficient de proportionnalité</b> : on remonte de la 2<sup>e</sup> ligne à la 1<sup>re</sup> en divisant par ${fmt(A.coef.k)}. ${fmt(autre)} ÷ ${fmt(A.coef.k)} = <b>${fmt(c.val)}</b>.`;
    }
    return { arcs, texte, coefA, nom: { fois: "Multiplier", somme: "Additionner", diff: "Soustraire", unite: "Passer par 1", coef: "Coefficient" }[pr.type] };
  };

  const rendreTableau = () => {
    const A = analyse(p), n = p.c.length;
    const cSel = selC && A.cases.find((c) => c.j === selC.j && c.r === selC.r);
    const vu = (c) => toutVoir || (cSel && cSel === c && cSel.val != null);
    let arcs = "", expl = "", coefA = coefVoir && A.prop && A.coef;
    if (cSel && cSel.val != null && cSel.procs.length) { const x = explication(A, cSel); arcs = x.arcs; expl = x.texte; coefA = coefA || x.coefA; }
    const cellule = (j, r) => {
      const v = p.c[j][r], c = A.cases.find((x) => x.j === j && x.r === r);
      if (v === "?") {
        const montre = c && c.val != null && vu(c);
        return `<button type="button" class="pp-cel r${r} inc ${cSel === c ? "sel" : ""} ${montre ? "pp-rev" : ""}" data-cel="${j},${r}">${montre ? `${approx(c.val) ? "≈" : ""}${fmt(c.val)}` : "?"}</button>`;
      }
      return `<input class="pp-cel r${r}" data-in="${j},${r}" value="${esc(v)}" inputmode="decimal" autocomplete="off" aria-label="Ligne ${r + 1}, colonne ${j + 1}">`;
    };
    surDiv(el, ".pp-tab").innerHTML = `
      <div class="pp-grille ${coefA ? "avec-coef" : ""}" style="--n:${n}">
        ${arcs}
        ${coefA ? coefFleche(A.coef.k, cSel && cSel.r === 0 && !coefVoir) : ""}
        ${[0, 1].map((r) => `<div class="pp-tete" data-tete="${r}" contenteditable="true" spellcheck="false" role="textbox" aria-label="Nom de la ligne ${r + 1}" data-ph="Ligne ${r + 1}" data-mv-ignore>${esc(p.l[r])}</div>${p.c.map((_, j) => cellule(j, r)).join("")}`).join("")}
      </div>`;
    // Procédures
    let bas = "";
    if (cSel) {
      if (cSel.val == null) bas = A.contre && verif ? "" : `<div class="banner ko">${A.contre ? "On ne peut pas calculer cette case : ce n'est pas une situation de proportionnalité." : "Il faut au moins une colonne complète pour trouver cette case."}</div>`;
      else bas = `<div class="pp-procs"><span class="pp-procs-t">Méthode</span><span class="colle">${cSel.procs.map((pr, i) => `<button type="button" class="pill ${i === proc % cSel.procs.length ? "on" : ""}" data-proc="${i}">${{ fois: () => opTxt(pr.m), somme: () => `${fmt(A.nb[pr.a][1 - cSel.r])} + ${fmt(A.nb[pr.b][1 - cSel.r])}`, diff: () => `${fmt(A.nb[pr.a][1 - cSel.r])} − ${fmt(A.nb[pr.b][1 - cSel.r])}`, unite: () => "Passer par 1", coef: () => "Coefficient" }[pr.type]()}</button>`).join("")}</span></div><p class="pp-expl">${expl}</p>`;
    }
    if (verif) {
      bas += A.pleines.length < 2 && !A.contre && !p.nonProp
        ? `<div class="banner">Il faut au moins deux colonnes complètes pour vérifier.</div>`
        : A.contre
          ? `<div class="banner ko">Ce n'est pas un tableau de proportionnalité : ${fmt(A.brut[A.contre.i][0])} → ${fmt(A.brut[A.contre.i][1])} (× ${fmt(A.brut[A.contre.i][1] / A.brut[A.contre.i][0])}), mais ${fmt(A.brut[A.contre.j][0])} → ${fmt(A.brut[A.contre.j][1])} (× ${fmt(A.brut[A.contre.j][1] / A.brut[A.contre.j][0])}).</div>`
          : `<div class="banner ok">C'est un tableau de proportionnalité : on multiplie toujours par ${approx(A.coef.k) ? "≈ " : ""}${fmt(A.coef.k)}.</div>`;
    }
    surDiv(el, ".pp-bas").innerHTML = bas;
    const bc = surDiv(el, "[data-a=coef]"); if (bc) bc.classList.toggle("on", coefVoir);
    const bv = surDiv(el, "[data-a=tout]"); if (bv) bv.classList.toggle("on", toutVoir);
    const bp = surDiv(el, "[data-a=verif]"); if (bp) bp.classList.toggle("on", verif);
  };

  const render = () => {
    el.innerHTML = `
      <div class="pp">
        <div class="tool-top wrap">
          <div class="seg niv-seg" role="group" aria-label="Niveau">${["CM1", "CM2"].map((n) => `<button type="button" data-niv="${n}" class="${n === N ? "on" : ""}">${n}</button>`).join("")}</div>
          <span class="colle"><button type="button" class="pill" data-a="exemple">${picto("dices")} Exemple</button><button type="button" class="pill" data-a="vierge">${picto("eraser")} Vierge</button></span>
          <span class="colle"><button type="button" class="pill" data-a="col+" ${p.c.length >= MAX_COLS ? "disabled" : ""}>${picto("plus")}<span class="pc-seul"> Colonne</span></button><button type="button" class="pill" data-a="col-" ${p.c.length <= 2 ? "disabled" : ""}>${picto("minus")}</button></span>
        </div>
        <div class="pp-enonce" contenteditable="true" spellcheck="false" data-ph="Écris la situation ici, ou clique sur Exemple." data-mv-ignore>${esc(p.t)}</div>
        <div class="pp-tab"></div>
        <div class="pp-bas" aria-live="polite"></div>
        <div class="pb-actions">
          <span class="colle plein-tel"><button type="button" class="pill" data-a="coef">${picto("arrow-right")} <span class="pc-seul">Coefficient</span><span class="tel-seul">Coef.</span></button><button type="button" class="pill" data-a="verif">${picto("scale")} <span class="pc-seul">Proportionnel ?</span><span class="tel-seul">Vérifier</span></button><button type="button" class="pill" data-a="tout">${picto("eye")} Tout<span class="pc-seul"> montrer</span></button></span>
        </div>
        <p class="pb-astuce">${picto("pointer")} Tape « ? » dans une case à trouver, puis touche-la pour voir les méthodes.</p>
      </div>`;
    rendreTableau();
  };

  el.onclick = (e) => {
    const niv = e.target.closest("[data-niv]");
    if (niv) { N = niv.dataset.niv; choisirNiveau(N); charger(); return; }
    const cel = e.target.closest("[data-cel]");
    if (cel) { const [j, r] = cel.dataset.cel.split(",").map(Number); selC = selC && selC.j === j && selC.r === r ? null : { j, r }; proc = 0; return rendreTableau(); }
    const pr = e.target.closest("[data-proc]");
    if (pr) { proc = +pr.dataset.proc; return rendreTableau(); }
    const a = e.target.closest("[data-a]")?.dataset.a; if (!a) return;
    if (a === "exemple") return charger();
    if (a === "vierge") { p = { t: "", l: ["", ""], c: [["", ""], ["", ""], ["", ""]] }; reset(); garder(); return render(); }
    if (a === "col+" && p.c.length < MAX_COLS) { p.c.push(["", ""]); garder(); return render(); }
    if (a === "col-" && p.c.length > 2) { p.c.pop(); if (selC && selC.j >= p.c.length) selC = null; garder(); return render(); }
    if (a === "coef") coefVoir = !coefVoir;
    if (a === "verif") verif = !verif;
    if (a === "tout") toutVoir = !toutVoir;
    rendreTableau();
  };
  const reset = () => { selC = null; proc = 0; toutVoir = verif = coefVoir = false; };
  const charger = () => {
    const l = EX_PROP.map((x, i) => [x, i]).filter(([x]) => x.niv === N && EX_PROP.indexOf(x) !== dernierEx);
    const [ex, i] = choisir(l); dernierEx = i;
    p = depuis(ex); reset(); garder(); render();
  };
  el.oninput = (e) => {
    const t = e.target;
    if (t.matches(".pp-enonce")) { p.t = t.innerText.trim(); return garder(); }
    if (t.dataset.tete) { p.l[+t.dataset.tete] = t.innerText.trim(); return garder(); }
    if (t.dataset.in) {
      const [j, r] = t.dataset.in.split(",").map(Number);
      p.c[j][r] = t.value.trim();
      garder();
      if (p.c[j][r] === "?") { selC = { j, r }; proc = 0; rendreTableau(); surDiv(el, `[data-cel="${j},${r}"]`)?.focus(); }
    }
  };
  // Mettre à jour flèches et vérifications quand on quitte une case (sans perdre la saisie en cours).
  el.addEventListener("focusout", (e) => { if (e.target.matches?.("[data-in]")) setTimeout(() => { if (!el.contains(document.activeElement) || !document.activeElement.matches("[data-in]")) rendreTableau(); }, 0); });
  // Sur une case « ? » sélectionnée, Retour arrière la vide pour retaper un nombre.
  el.onkeydown = (e) => {
    const cel = e.target.closest?.("[data-cel]");
    if (cel && (e.key === "Backspace" || e.key === "Delete")) { const [j, r] = cel.dataset.cel.split(",").map(Number); p.c[j][r] = ""; selC = null; garder(); rendreTableau(); surDiv(el, `[data-in="${j},${r}"]`)?.focus(); e.preventDefault(); }
    if (e.key === "Enter" && e.target.matches("[data-in]")) e.target.blur();
  };
  render();
  return () => garder();
}

export const PROBLEMES = [
  { id: "schemas-barres", nom: "Schémas en barres", icone: picto("square-split-horizontal"), couleur: "#d9f0ff", desc: "Modéliser un problème : parties et tout, comparaison, parts égales, fois plus", mount: schemasBarres },
  { id: "proportionnalite", nom: "Proportionnalité", icone: picto("table"), couleur: "#e4f7d9", desc: "Tableau à compléter, avec les méthodes fléchées", niveaux: ["CM1", "CM2"], mount: proportionnalite },
];
