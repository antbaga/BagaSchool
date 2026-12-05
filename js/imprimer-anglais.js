// Anglais à imprimer (v0.127) : exercices de vocabulaire en images, lexique illustré.
// Mêmes images et mêmes mots que les jeux d'anglais au tableau (anglais.js : THEMES, imageHTML),
// mot français repris de l'imagier quand l'image est la même (data/imagier.js), sinon d'une petite liste ci-dessous.
// Contrat des générateurs : voir imprimer.js. Dimensions en mm.

import { THEMES, imageHTML } from "./anglais.js";
import { IMAGIER } from "./data/imagier.js";
import { ficheExos, paginer, tete, lettres100 } from "./imprimer-plus.js";

const ri = (rnd, a, b) => a + Math.floor(rnd() * (b - a + 1));
const melange = (a, rnd) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const vide = (msg) => [`<div class="page"><div class="ws-empty">${msg}</div></div>`];
const pic = (it, cls = "") => `<span class="ax-pic ${cls}">${imageHTML(it, "", false)}</span>`;
const unMot = (w) => !/[\s-]/.test(w);

// ---------- mot français ----------
const FR_IMAGIER = new Map();
for (const th of Object.values(IMAGIER)) for (const it of th.items) FR_IMAGIER.set(it.img.replace(/^img\/anglais\//, ""), it.mot);
const FR_PLUS = {
  red: "rouge", blue: "bleu", yellow: "jaune", green: "vert", orange: "orange", purple: "violet", pink: "rose", brown: "marron", black: "noir", white: "blanc", grey: "gris",
  circle: "le cercle", square: "le carré", rectangle: "le rectangle", triangle: "le triangle", oval: "l'ovale", star: "l'étoile", heart: "le cœur", diamond: "le losange", crescent: "le croissant",
  skull: "la tête de mort",
};
export function motFrancais([mot, img], theme) {
  if (img.startsWith("fr:")) return img.slice(3);
  if (img.startsWith("n:")) return lettres100(+img.slice(2));
  if (img.startsWith("i:") && theme !== "shapes") { const f = FR_IMAGIER.get(img.slice(2)); if (f) return f; }
  return FR_PLUS[mot] ?? "";
}

// ---------- réglages communs : thème et mots ----------
const reglagesTheme = [
  { key: "theme", label: "Thème", type: "select", options: Object.entries(THEMES).map(([k, v]) => [k, v.nom]), def: "animals" },
  { key: "mots", label: "Mots", type: "multi", options: (p) => (THEMES[p.theme] ?? THEMES.animals).items.map(([m]) => [m, m]), def: [], toutRien: true },
];
function changeTheme(p, k) {
  if (!THEMES[p.theme]) p.theme = "animals";
  const ws = THEMES[p.theme].items.map(([m]) => m);
  if (k === "theme" || !Array.isArray(p.mots) || !p.mots.some((m) => ws.includes(m))) { p.mots = ws; return true; }
  if (!k) p.mots = p.mots.filter((m) => ws.includes(m));
  return false;
}
const itemsChoisis = (p) => (THEMES[p.theme] ?? THEMES.animals).items.filter(([m]) => p.mots.includes(m));

// ---------- exercices ----------
const EXOS_EN = [["relier", "Relier image et mot"], ["ecrire", "Écrire le mot"], ["entourer", "Entourer le bon mot"], ["lettres", "Lettres qui manquent"], ["melange", "Lettres mélangées"]];
const CONSIGNES = {
  relier: ["Relie chaque image à son mot.", "Match the pictures and the words."],
  ecrire: ["Écris le mot anglais sous chaque image.", "Write the words."],
  entourer: ["Entoure le bon mot.", "Circle the right word."],
  lettres: ["Complète les mots avec les lettres qui manquent.", "Fill in the missing letters."],
  melange: ["Remets les lettres dans l'ordre pour écrire le mot.", "Unscramble the words."],
};
function exoAnglais(id, rnd, p, corrige, esc) {
  const tous = itemsChoisis(p), en = p.langue === "en" ? 1 : 0;
  const choix = (filtre = () => true) => melange(tous.filter(([m]) => filtre(m)), rnd).slice(0, +p.n);
  const c = CONSIGNES[id][en];
  if (id === "relier") {
    const its = choix().slice(0, 8);
    if (its.length < 2) return null;
    const droite = melange(its.map((_, i) => i), rnd), H = 19, n = its.length;
    const lignes = corrige ? its.map((_, i) => { const j = droite.indexOf(i); return `<line x1="2" y1="${i * H + H / 2}" x2="48" y2="${j * H + H / 2}" stroke="#e0475c" stroke-width=".7" stroke-linecap="round"/>`; }).join("") : "";
    return [c, `<div class="ax-relier" style="--h:${H}mm;--n:${n}">
      <div class="ax-rg">${its.map((it) => `<div>${pic(it)}<i class="ax-pt"></i></div>`).join("")}</div>
      <svg class="ax-rl" viewBox="0 0 50 ${n * H}" width="50mm" height="${n * H}mm" preserveAspectRatio="none">${lignes}</svg>
      <div class="ax-rd">${droite.map((i) => `<div><i class="ax-pt"></i><span>${esc(its[i][0])}</span></div>`).join("")}</div></div>`];
  }
  if (id === "ecrire") {
    const its = choix();
    const banque = p.aide === "banque" ? `<div class="wx-banque">${melange(its, rnd).map(([m]) => `<span>${esc(m)}</span>`).join("")}</div>` : "";
    const ligne = ([m]) => corrige ? `<b class="ax-ecr rouge">${esc(m)}</b>`
      : p.aide === "tirets" ? `<b class="ax-tirets">${[...m].map((ch) => (ch === " " ? `<i class="esp"></i>` : ch === "-" ? "-" : "<i></i>")).join("")}</b>` : `<b class="ax-ecr"></b>`;
    return [c, banque + `<div class="ax-cartes">${its.map((it) => `<div>${pic(it, "grand")}${ligne(it)}</div>`).join("")}</div>`];
  }
  if (id === "entourer") {
    const its = choix();
    if (tous.length < 3) return null;
    return [c, `<div class="ax-cartes">${its.map((it) => {
      const autres = melange(tous.filter((x) => x[0] !== it[0]), rnd).slice(0, 2).map(([m]) => m);
      const mots = melange([it[0], ...autres], rnd);
      return `<div>${pic(it, "grand")}<span class="ax-choix">${mots.map((m) => `<span class="${corrige && m === it[0] ? "on" : ""}">${esc(m)}</span>`).join("")}</span></div>`;
    }).join("")}</div>`];
  }
  if (id === "lettres") {
    const its = choix((m) => unMot(m) && m.length >= 3);
    if (!its.length) return null;
    return [c, `<div class="ax-cartes">${its.map((it) => {
      const m = it[0], L = [...m], k = Math.max(1, Math.round(L.length / 3));
      const pos = melange(L.map((_, i) => i).slice(1), rnd).slice(0, k); // jamais la première lettre
      return `<div>${pic(it, "grand")}<b class="ax-trous">${L.map((ch, i) => (pos.includes(i) ? `<i class="${corrige ? "rouge" : ""}">${corrige ? esc(ch) : ""}</i>` : esc(ch))).join("")}</b></div>`;
    }).join("")}</div>`];
  }
  if (id === "melange") {
    const its = choix((m) => unMot(m) && m.length >= 3);
    if (!its.length) return null;
    return [c, `<div class="ax-cartes">${its.map((it) => {
      const L = [...it[0].toLowerCase()];
      let m = L; for (let i = 0; i < 8 && m.join("") === L.join(""); i++) m = melange(L, rnd);
      return `<div>${pic(it, "grand")}<span class="ax-melange">${m.map((ch) => `<span>${esc(ch)}</span>`).join("")}</span>${corrige ? `<b class="ax-ecr rouge">${esc(it[0])}</b>` : `<b class="ax-ecr"></b>`}</div>`;
    }).join("")}</div>`];
  }
  return null;
}

export const GEN_ANGLAIS = [
  {
    id: "anglais-exos", cat: "anglais", nom: "Exercices de vocabulaire", couleur: "#cfe6ff", desc: "Relier, écrire, entourer, lettres qui manquent, avec les images", aleatoire: true,
    motsCles: "anglais vocabulaire english exercices relier écrire entourer mots images worksheet",
    params: [
      { key: "titre", label: "Titre", type: "text", def: "English" },
      ...reglagesTheme,
      { key: "exos", label: "Exercices", type: "multi", options: EXOS_EN, def: ["relier", "ecrire", "entourer"] },
      { key: "aide", label: "Écrire le mot : aide", type: "seg", options: [["banque", "Mots à recopier"], ["tirets", "Une case par lettre"], ["rien", "Sans aide"]], def: "banque", si: (p) => p.exos?.includes("ecrire") },
      { key: "n", label: "Images par exercice", type: "seg", options: [["4", "4"], ["6", "6"], ["8", "8"]], def: "6" },
      { key: "langue", label: "Consignes", type: "seg", options: [["fr", "En français"], ["en", "En anglais"]], def: "fr" },
      { key: "corrige", label: "Ajouter le corrigé", type: "toggle", def: true },
    ],
    change(p, k) { const r = changeTheme(p, k); return r || k === "exos"; },
    render(p, { rnd, esc }) {
      if (!itemsChoisis(p).length) return vide("Aucun mot choisi. Touche les mots à travailler, ou « Tous ».");
      return ficheExos(p, rnd, esc, EXOS_EN, (id, r, q, corr) => exoAnglais(id, r, q, corr, esc));
    },
  },
  {
    id: "anglais-lexique", cat: "anglais", nom: "Lexique illustré", couleur: "#d7ccff", desc: "Image, mot anglais et mot français, pour le cahier", aleatoire: false,
    motsCles: "anglais lexique vocabulaire liste mots traduction français english word list cahier",
    params: [
      ...reglagesTheme,
      { key: "forme", label: "Présentation", type: "seg", options: [["tableau", "Tableau"], ["cartes", "Vignettes"]], def: "tableau" },
      { key: "anglais", label: "Le mot anglais", type: "seg", options: [["ecrit", "Écrit"], ["completer", "À écrire par l'élève"]], def: "ecrit" },
      { key: "francais", label: "Le mot français", type: "seg", options: [["ecrit", "Écrit"], ["completer", "À écrire par l'élève"], ["sans", "Sans"]], def: "ecrit" },
      { key: "titre", label: "Titre (sinon le nom du thème)", type: "text", def: "" },
    ],
    change: changeTheme,
    render(p, { esc }) {
      const its = itemsChoisis(p);
      if (!its.length) return vide("Aucun mot choisi. Touche les mots du lexique, ou « Tous ».");
      const titre = p.titre || (THEMES[p.theme] ?? THEMES.animals).nom, fr = p.francais !== "sans";
      const cel = (txt, cls) => `<td class="${cls}">${txt}</td>`;
      const motEn = (it) => (p.anglais === "ecrit" ? `<b>${esc(it[0])}</b>` : ""), motFr = (it) => (p.francais === "ecrit" ? esc(motFrancais(it, p.theme)) : "");
      const debut = tete(titre, esc, false, p.anglais === "completer" || p.francais === "completer");
      if (p.forme === "cartes") {
        const blocs = [];
        for (let i = 0; i < its.length; i += 3) blocs.push(`<div class="ax-lex-rang">${its.slice(i, i + 3).map((it) => `<div class="ax-lex-c">${pic(it, "lex")}<span class="ax-lex-en ${p.anglais}">${motEn(it)}</span>${fr ? `<span class="ax-lex-fr ${p.francais}">${motFr(it)}</span>` : ""}</div>`).join("")}</div>`);
        return paginer(blocs, { debut, suite: `<div class="wx-suite-tete">${esc(titre)} (suite)</div>` });
      }
      const tetes = `<tr><th></th><th>English</th>${fr ? "<th>Français</th>" : ""}</tr>`;
      const blocs = its.map((it) => `<table class="ax-lex-t"><tr>${cel(pic(it, "lex-t"), "img")}${cel(motEn(it), "len " + p.anglais)}${fr ? cel(motFr(it), "lfr " + p.francais) : ""}</tr></table>`);
      return paginer([`<table class="ax-lex-t tete">${tetes}</table>`, ...blocs], { debut, suite: `<div class="wx-suite-tete">${esc(titre)} (suite)</div>` });
    },
  },
];
