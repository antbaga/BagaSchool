// Jeux à imprimer (v0.124) : labyrinthe, sudoku, dominos, loto, mots croisés, et le bingo d'anglais (même moteur que le loto).
// Même contrat que les autres générateurs (imprimer.js) : { id, nom, couleur, desc, cat, niveaux, aleatoire, params, render(p, ctx) -> [pages] }.
// Toutes les dimensions sont en mm (page A4, zone utile 182 × 273 sous les marges).
// Les contenus viennent des banques de l'app : images et mots d'anglais (anglais.js), imagier français (data/imagier.js),
// paires calcul / heure / nombre du « J'ai… Qui a ? » (imprimer-plus.js).

import { THEMES, imageHTML } from "./anglais.js";
import { IMAGIER, sansDeterminant } from "./data/imagier.js";
import { pairesJaiQuiA, horlogeMini, lettres100, THEMES_JQ } from "./imprimer-plus.js";
import { ECRITURES, typoCursive } from "./imprimer-mat.js";
import { picto } from "./pictos.js";

const ELEM = ["CP", "CE1", "CE2", "CM1", "CM2"];
const ri = (rnd, a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = (rnd, a) => a[Math.floor(rnd() * a.length)];
const melange = (a, rnd) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const f2 = (x) => +x.toFixed(2);
const tete = (titre, esc, corrige = false, prenom = true) => `
  ${prenom ? `<div class="ws-head"><span>Prénom : <i class="ws-dots"></i></span><span>Date : <i class="ws-dots short"></i></span></div>` : ""}
  <h1 class="ws-title">${esc(titre)}${corrige ? ` <small class="ws-key">Corrigé</small>` : ""}</h1>`;
const consigne = (t) => (t ? `<p class="ws-consigne"><b class="ws-num">1</b> ${t}</p>` : "");
const vide = (msg) => [`<div class="page"><div class="ws-empty">${msg}</div></div>`];
const IMG = (f) => `img/anglais/ia/${f}.webp`;

// Thèmes de l'imagier et de l'anglais qui ont de vraies images (pas de pastilles de couleur, de nombres ou de mots français).
const optsImagier = Object.entries(IMAGIER).map(([k, v]) => [k, v.nom]);
const themesImages = Object.keys(THEMES).filter((k) => THEMES[k].items.every(([, im]) => im.startsWith("i:")));
const optsAnglais = themesImages.map((k) => [k, THEMES[k].nom]);

// =====================================================================
// LABYRINTHE
// =====================================================================
// Arbre couvrant d'une grille (« growing tree ») : branche = probabilité de repartir d'une case au hasard plutôt que de la dernière,
// 0 donne de longs couloirs (facile à suivre), plus haut donne plus d'impasses (plus difficile).
function genLabyrinthe(cols, rows, rnd, branche) {
  const H = Array.from({ length: rows + 1 }, () => Array(cols).fill(true)); // H[r][c] : mur au-dessus de la case (r, c)
  const V = Array.from({ length: rows }, () => Array(cols + 1).fill(true)); // V[r][c] : mur à gauche de la case (r, c)
  const vu = Array.from({ length: rows }, () => Array(cols).fill(false));
  const actives = [[ri(rnd, 0, rows - 1), ri(rnd, 0, cols - 1)]];
  vu[actives[0][0]][actives[0][1]] = true;
  while (actives.length) {
    const k = rnd() < branche ? ri(rnd, 0, actives.length - 1) : actives.length - 1;
    const [r, c] = actives[k];
    const libres = [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < rows && b < cols && !vu[a][b]);
    if (!libres.length) { actives.splice(k, 1); continue; }
    const [a, b] = pick(rnd, libres);
    if (a < r) H[r][c] = false; else if (a > r) H[a][c] = false; else if (b < c) V[r][c] = false; else V[r][b] = false;
    vu[a][b] = true; actives.push([a, b]);
  }
  H[0][0] = false; H[rows][cols - 1] = false; // entrée en haut à gauche, sortie en bas à droite
  return { H, V, cols, rows };
}
function cheminLabyrinthe({ H, V, cols, rows }) {
  const prev = new Map([["0,0", null]]), file = [[0, 0]];
  while (file.length) {
    const [r, c] = file.shift();
    if (r === rows - 1 && c === cols - 1) break;
    const pas = [[r - 1, c, !H[r][c]], [r + 1, c, r + 1 < rows && !H[r + 1][c]], [r, c - 1, !V[r][c]], [r, c + 1, c + 1 < cols && !V[r][c + 1]]];
    for (const [a, b, ok] of pas) if (ok && a >= 0 && !prev.has(`${a},${b}`)) { prev.set(`${a},${b}`, [r, c]); file.push([a, b]); }
  }
  const out = [];
  for (let x = [rows - 1, cols - 1]; x; x = prev.get(`${x[0]},${x[1]}`)) out.unshift(x);
  return out;
}
// Personnages et ce qu'ils cherchent (illustrations de l'imagier).
const PAIRES_LAB = [["animals-rabbit", "food-carrot", "Aide le lapin à trouver la carotte."], ["animals-mouse", "food-cheese", "Aide la souris à trouver le fromage."],
  ["animals-monkey", "food-banana", "Aide le singe à trouver la banane."], ["animals-bear", "food-honey", "Aide l'ours à trouver le miel."],
  ["animals-bee", "seasons-spring", "Aide l'abeille à trouver les fleurs."], ["animals-dog", "body-bone", "Aide le chien à trouver son os."],
  ["family-baby", "toys-teddy-bear", "Aide le bébé à retrouver son ours."], ["transport-car", "house-house", "Aide la voiture à rentrer à la maison."],
  ["animals-penguin", "animals-fish", "Aide le pingouin à attraper le poisson."], ["christmas-father-christmas", "christmas-present", "Aide le père Noël à trouver le cadeau."],
  ["transport-rocket", "halloween-full-moon", "Aide la fusée à aller jusqu'à la Lune."], ["animals-cat", "food-milk", "Aide le chat à trouver le lait."]];
const NIVEAUX_LAB = { // colonnes, épaisseur relative des murs, taux d'impasses
  "tres-facile": { cols: 4, mur: 0.1, branche: 0, img: 32 }, facile: { cols: 6, mur: 0.09, branche: 0.05, img: 26 },
  moyen: { cols: 10, mur: 0.08, branche: 0.25, img: 20 }, difficile: { cols: 15, mur: 0.08, branche: 0.4, img: 16 }, expert: { cols: 22, mur: 0.09, branche: 0.5, img: 14 },
};
function svgLabyrinthe(L, s, nv, paire, avecImages, corrige) {
  const { H, V, cols, rows } = L, w = Math.max(0.5, s * nv.mur), W = cols * s, img = avecImages ? Math.min(nv.img, Math.max(12, s * 1.9)) : 7;
  const y0 = img + 1, hTot = y0 + rows * s + 1 + img;
  let d = "";
  for (let r = 0; r <= rows; r++) for (let c = 0; c < cols; c++) if (H[r][c]) d += `M${f2(c * s)} ${f2(y0 + r * s)}h${f2(s)}`;
  for (let r = 0; r < rows; r++) for (let c = 0; c <= cols; c++) if (V[r][c]) d += `M${f2(c * s)} ${f2(y0 + r * s)}v${f2(s)}`;
  const xe = s / 2, xs = W - s / 2, yb = y0 + rows * s;
  let deco = "";
  if (avecImages) {
    const pose = (f, cx, y) => `<image href="${IMG(f)}" x="${f2(Math.max(0, Math.min(W - img, cx - img / 2)))}" y="${f2(y)}" width="${img}" height="${img}" preserveAspectRatio="xMidYMid meet"/>`;
    deco = pose(paire[0], xe, 0) + pose(paire[1], xs, yb + 1);
  } else {
    const t = 4.2;
    deco = `<text x="${f2(xe + s * 0.35 + 1)}" y="${f2(y0 - 2)}" font-size="${t}" font-weight="800" fill="#2f7de1">Départ</text><text x="${f2(xs - s * 0.35 - 1)}" y="${f2(yb + 5.5)}" font-size="${t}" font-weight="800" text-anchor="end" fill="#e0475c">Arrivée</text>`;
  }
  let sol = "";
  if (corrige) {
    const pts = cheminLabyrinthe(L).map(([r, c]) => `${f2(c * s + s / 2)},${f2(y0 + r * s + s / 2)}`);
    sol = `<polyline points="${f2(xe)},${f2(y0 - s * 0.3)} ${pts.join(" ")} ${f2(xs)},${f2(yb + s * 0.3)}" fill="none" stroke="#e0475c" stroke-width="${f2(Math.max(0.8, s * 0.22))}" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/>`;
  }
  return `<svg class="jx-lab" viewBox="${f2(-w)} 0 ${f2(W + 2 * w)} ${f2(hTot)}" width="${f2(W + 2 * w)}mm" height="${f2(hTot)}mm">${sol}<path d="${d}" fill="none" stroke="#2b2b45" stroke-width="${f2(w)}" stroke-linecap="round"/>${deco}</svg>`;
}

// =====================================================================
// SUDOKU
// =====================================================================
const BLOCS = { 4: [2, 2], 6: [2, 3], 9: [3, 3] }; // lignes × colonnes d'un bloc
function sudokuPlein(n, rnd) {
  const [br, bc] = BLOCS[n], g = Array(n * n).fill(0), vals = Array.from({ length: n }, (_, i) => i + 1);
  const ok = (i, v) => {
    const r = Math.floor(i / n), c = i % n, r0 = r - (r % br), c0 = c - (c % bc);
    for (let k = 0; k < n; k++) if (g[r * n + k] === v || g[k * n + c] === v) return false;
    for (let a = 0; a < br; a++) for (let b = 0; b < bc; b++) if (g[(r0 + a) * n + c0 + b] === v) return false;
    return true;
  };
  const remplir = (i) => { if (i === n * n) return true; for (const v of melange(vals, rnd)) if (ok(i, v)) { g[i] = v; if (remplir(i + 1)) return true; } g[i] = 0; return false; };
  remplir(0);
  return g;
}
// Nombre de solutions (on s'arrête à « limite »), en remplissant d'abord la case qui a le moins de candidats.
function nbSolutions(g0, n, limite = 2) {
  const [br, bc] = BLOCS[n], g = [...g0], tout = (1 << (n + 1)) - 2;
  let nb = 0;
  const cand = (i) => {
    const r = Math.floor(i / n), c = i % n, r0 = r - (r % br), c0 = c - (c % bc);
    let m = 0;
    for (let k = 0; k < n; k++) m |= (1 << g[r * n + k]) | (1 << g[k * n + c]);
    for (let a = 0; a < br; a++) for (let b = 0; b < bc; b++) m |= 1 << g[(r0 + a) * n + c0 + b];
    return tout & ~m;
  };
  const rec = () => {
    let best = -1, bm = 0, bn = 99;
    for (let i = 0; i < n * n; i++) if (!g[i]) {
      const m = cand(i); let k = 0; for (let x = m; x; x &= x - 1) k++;
      if (!k) return;
      if (k < bn) { best = i; bm = m; bn = k; if (k === 1) break; }
    }
    if (best < 0) { nb++; return; }
    for (let v = 1; v <= n; v++) if (bm & (1 << v)) { g[best] = v; rec(); if (nb >= limite) break; }
    g[best] = 0;
  };
  rec();
  return nb;
}
const DONNEES_SUDOKU = { 4: { facile: 10, moyen: 8, difficile: 6 }, 6: { facile: 22, moyen: 17, difficile: 13 }, 9: { facile: 40, moyen: 32, difficile: 26 } };
function genSudoku(n, niveau, rnd) {
  const sol = sudokuPlein(n, rnd), g = [...sol], cible = DONNEES_SUDOKU[n][niveau] ?? DONNEES_SUDOKU[n].moyen;
  let donnees = n * n;
  for (const i of melange([...g.keys()], rnd)) {
    if (donnees <= cible) break;
    const v = g[i]; g[i] = 0;
    if (nbSolutions(g, n) !== 1) g[i] = v; else donnees--;
  }
  return { g, sol };
}
function svgSudoku(S, n, s, corrige, images) {
  const [br, bc] = BLOCS[n], W = n * s;
  let cells = "", lignes = "";
  for (let i = 0; i < n * n; i++) {
    const r = Math.floor(i / n), c = i % n, v = S.g[i] || (corrige ? S.sol[i] : 0);
    if (!v) continue;
    const x = c * s, y = r * s, donnee = !!S.g[i];
    if (images) {
      const m = s * 0.12;
      cells += `<image href="${images[v - 1].img}" x="${f2(x + m)}" y="${f2(y + m)}" width="${f2(s - 2 * m)}" height="${f2(s - 2 * m)}" preserveAspectRatio="xMidYMid meet"${donnee ? "" : ` opacity=".9"`}/>`;
      if (!donnee) cells += `<rect x="${f2(x + 0.8)}" y="${f2(y + 0.8)}" width="${f2(s - 1.6)}" height="${f2(s - 1.6)}" rx="1" fill="none" stroke="#e0475c" stroke-width=".6"/>`;
    } else {
      cells += `<text x="${f2(x + s / 2)}" y="${f2(y + s / 2)}" font-size="${f2(s * 0.58)}" font-weight="${donnee ? 800 : 700}" text-anchor="middle" dominant-baseline="central" fill="${donnee ? "#2b2b45" : "#e0475c"}">${v}</text>`;
    }
  }
  for (let k = 0; k <= n; k++) {
    const fortH = k % br === 0, fortV = k % bc === 0;
    lignes += `<line x1="0" x2="${W}" y1="${f2(k * s)}" y2="${f2(k * s)}" stroke="${fortH ? "#2b2b45" : "#a9a3bf"}" stroke-width="${fortH ? 0.8 : 0.25}"/>`;
    lignes += `<line y1="0" y2="${W}" x1="${f2(k * s)}" x2="${f2(k * s)}" stroke="${fortV ? "#2b2b45" : "#a9a3bf"}" stroke-width="${fortV ? 0.8 : 0.25}"/>`;
  }
  return `<svg class="jx-sudoku" viewBox="-0.5 -0.5 ${W + 1} ${W + 1}" width="${W + 1}mm" height="${W + 1}mm">${cells}${lignes}</svg>`;
}

// =====================================================================
// DOMINOS, LOTO : paires question / réponse
// =====================================================================
// Points d'un dé (1 à 6) ou boîte de dix (1 à 10), en SVG.
function de(n, mm) {
  const P = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }[n];
  return `<svg viewBox="-12 -12 24 24" width="${mm}mm" height="${mm}mm"><rect x="-11" y="-11" width="22" height="22" rx="4" fill="#fff" stroke="#2b2b45" stroke-width="1"/>${P.map(([x, y]) => `<circle cx="${x * 6}" cy="${y * 6}" r="2.2" fill="#2b2b45"/>`).join("")}</svg>`;
}
function boiteDix(n, mm) {
  let s = `<svg viewBox="0 0 52 22" width="${mm}mm" height="${f2(mm * 22 / 52)}mm"><rect x="1" y="1" width="50" height="20" rx="1.5" fill="#fff" stroke="#2b2b45" stroke-width=".8"/>`;
  for (let k = 1; k < 5; k++) s += `<line x1="${1 + k * 10}" x2="${1 + k * 10}" y1="1" y2="21" stroke="#2b2b45" stroke-width=".5"/>`;
  s += `<line x1="1" x2="51" y1="11" y2="11" stroke="#2b2b45" stroke-width=".5"/>`;
  for (let i = 0; i < n; i++) s += `<circle cx="${6 + (i % 5) * 10}" cy="${i < 5 ? 6 : 16}" r="3.3" fill="#e0475c"/>`;
  return s + "</svg>";
}
// Une paire = { q, r } : q (question) et r (réponse) sont des « contenus » { t: texte } ou { h: html } ; cle rend les réponses uniques.
const T_ = (t) => ({ t: String(t) }), H_ = (h, alt = "") => ({ h, alt });
function pairesJeu(p, rnd, nVoulu) {
  const c = p.contenu;
  if (["tables", "additions", "complements", "doubles", "heures", "lettres"].includes(c)) {
    return pairesJaiQuiA(p, rnd, nVoulu).map(({ q, r }) => ({ q: T_(q), r: r.startsWith("<") ? H_(r, q) : T_(r) }));
  }
  if (c === "nombres") {
    const max = +p.max, xs = melange(Array.from({ length: max + 1 }, (_, i) => i).filter((x) => x > 0 || max <= 20), rnd).slice(0, nVoulu);
    return xs.map((x) => ({ q: T_(lettres100(x)), r: T_(x), n: x }));
  }
  if (c === "constellations") {
    const max = p.rep === "dix" ? 10 : 6;
    return melange(Array.from({ length: max }, (_, i) => i + 1), rnd).slice(0, nVoulu).map((x) => ({ q: H_(p.rep === "dix" ? boiteDix(x, 34) : de(x, 30), `${x} (${p.rep === "dix" ? "boîte de dix" : "dé"})`), r: T_(x) }));
  }
  if (c === "imagier") {
    const th = IMAGIER[p.themeFr] ?? IMAGIER.animaux;
    return melange(th.items, rnd).slice(0, nVoulu).map((it) => ({ q: H_(`<img class="jx-img" src="${it.img}" alt="" draggable="false">`, `image : ${sansDeterminant(it.mot)}`), r: { t: p.determinant ? it.mot : sansDeterminant(it.mot), ecr: p.ecriture } }));
  }
  if (c === "anglais") {
    const its = [...new Map((p.themesEn?.length ? p.themesEn : ["animals"]).flatMap((k) => THEMES[k]?.items ?? []).map((it) => [it[0], it])).values()];
    return melange(its, rnd).slice(0, nVoulu).map((it) => ({ q: T_(it[0]), r: H_(`<span class="jx-en">${imageHTML(it, "", false)}</span>`, `image : ${it[0]}`) }));
  }
  return [];
}
// Taille de texte qui tient dans une case de w × h mm : sur 1, 2 ou 3 lignes (coupées aux espaces), mesurée sur la vraie police.
let ctxMes = null;
const POLICES = { ui: "800 100px Nunito, sans-serif", capitales: "700 100px Andika, Nunito, sans-serif", script: "400 100px Andika, Nunito, sans-serif", cursive: "400 100px 'Marelle Baton', cursive" };
function largeur(t, police) {
  try { ctxMes ??= document.createElement("canvas").getContext("2d"); ctxMes.font = POLICES[police]; return ctxMes.measureText(t).width / 100; }
  catch { return t.length * 0.6; }
}
export function ajuste(t, w, h, max, police = "ui", lh = 1.15) {
  // On ne coupe qu'entre deux mots écrits en lettres (ou après une ponctuation) : « 5 × 8 », « 1 h 30 », « de 75 à 100 » restent d'un bloc.
  const mots = String(t).trim().replace(/(\S) (?=\S)/g, (m, a, i, all) => (/[\p{L},;:.!?»)]/u.test(a) && /[\p{L}«(]/u.test(all[i + 2]) ? a + "\n" : a + "\u00a0")).split("\n");
  let best = { fs: 0, lignes: [String(t)] };
  for (let n = 1; n <= Math.min(3, mots.length); n++) {
    // coupe équilibrée en n lignes : on essaie toutes les coupures (peu de mots)
    const coupes = (reste, k) => {
      if (k === 1) return [[reste.join(" ")]];
      const out = [];
      for (let i = 1; i <= reste.length - k + 1; i++) for (const suite of coupes(reste.slice(i), k - 1)) out.push([reste.slice(0, i).join(" "), ...suite]);
      return out;
    };
    for (const lignes of coupes(mots, n)) {
      const lw = Math.max(...lignes.map((l) => largeur(l, police)));
      const fs = Math.min(max, w / lw, h / (n * lh));
      // moins de lignes, sauf si le texte y gagne nettement en taille ; à nombre de lignes égal,
      // la plus grande taille, puis les lignes les plus équilibrées (pas « Siège / d'Alésia : Vercingétorix / vaincu »).
      if (best.n === n ? fs > best.fs + 1e-6 || (fs > best.fs - 1e-6 && lw < best.lw) : fs > best.fs * 1.25) best = { fs, lignes, n, lw };
    }
  }
  return best;
}
// Contenu HTML d'une moitié de domino ou d'une case de w × h mm.
// max : taille plafond (mm), pour donner la même taille à toutes les cases d'une série (tailleCommune).
function contenu(x, esc, w, h = w, max = 30) {
  if (x.h) return x.h;
  const police = x.ecr ?? "ui", lh = police === "cursive" ? 1.5 : 1.15;
  const { fs, lignes } = ajuste(x.ecr === "capitales" ? x.t.toLocaleUpperCase("fr-FR") : x.t, w * 0.9, h * 0.86, Math.min(h * 0.5, max), police, lh);
  if (x.ecr) return `<span class="mt-ecr ${x.ecr} jx-ecr" style="font-size:${f2(fs)}mm;line-height:${lh}">${lignes.map((l) => esc(x.ecr === "cursive" ? typoCursive(l) : l)).join("<br>")}</span>`;
  return `<span class="jx-t" style="font-size:${f2(fs)}mm">${lignes.map(esc).join("<br>")}</span>`;
}
const tailleCommune = (xs, w, h = w) => Math.min(30, h * 0.5, ...xs.filter((x) => x.t !== undefined).map((x) => ajuste(x.ecr === "capitales" ? x.t.toLocaleUpperCase("fr-FR") : x.t, w * 0.9, h * 0.86, h * 0.5, x.ecr ?? "ui", x.ecr === "cursive" ? 1.5 : 1.15).fs));
const CONTENUS_CALC = [["tables", "Tables de multiplication"], ["additions", "Additions et soustractions"], ["complements", "Compléments"], ["doubles", "Doubles et moitiés"], ["heures", "Lire l'heure"]];
const reglagesCalc = (cond = () => true) => [
  { key: "tables", label: "Tables, ex. 2,3,4,5", type: "text", def: "2,3,4,5", si: (p) => cond(p) && p.contenu === "tables" },
  { key: "max", label: "Nombres jusqu'à", type: "seg", options: [["10", "10"], ["20", "20"], ["50", "50"], ["100", "100"]], def: "20", si: (p) => cond(p) && ["additions", "doubles", "lettres", "nombres"].includes(p.contenu) },
  { key: "cible", label: "Compléments à", type: "seg", options: [["10", "10"], ["20", "20"], ["100", "100"]], def: "10", si: (p) => cond(p) && p.contenu === "complements" },
  { key: "heures", label: "Heures", type: "seg", options: [["pile", "Pile"], ["demie", "Et demie"], ["quart", "Et quart"], ["cinq", "Par 5 min"]], def: "demie", si: (p) => cond(p) && p.contenu === "heures" },
];

// =====================================================================
// LOTO / BINGO
// =====================================================================
function renderLoto(p, { rnd, esc, eleves }, anglais) {
  const k = +p.grille, cases = k * k;
  let N = p.planches === "classe" ? eleves.length || 24 : +p.planches;
  N = Math.max(2, Math.min(36, N));
  const q = anglais ? { ...p, contenu: "anglais" } : p;
  const pool = pairesJeu(q, rnd, Math.max(cases + 8, Math.min(40, cases * 2)));
  if (pool.length < cases) return vide(`Il faut au moins ${cases} ${anglais ? "mots" : "réponses différentes"} pour des grilles de ${k} × ${k} (${pool.length} possibles avec ces réglages). ${anglais ? "Ajoute un thème" : "Élargis les nombres ou les tables"}, ou choisis une grille plus petite.`);
  // Des planches toutes différentes (si le nombre de combinaisons le permet).
  const vues = new Set(), planches = [];
  for (let essai = 0; planches.length < N && essai < N * 30; essai++) {
    const pl = melange(pool, rnd).slice(0, cases), cle = pl.map((x) => pool.indexOf(x)).sort((a, b) => a - b).join(",");
    if (vues.has(cle) && essai < N * 25) continue;
    vues.add(cle); planches.push(pl);
  }
  const titre = p.titre || (anglais ? "Bingo" : "Loto"), s = Math.min(182 / k, 118 / k), pages = [];
  const fsCase = tailleCommune(pool.map((x) => x.r), s - 3.5), fsCarte = tailleCommune(pool.map((x) => x.q), 41, pool[0].n !== undefined ? 30 : 38);
  const planche = (pl, i) => `<div class="jx-loto" style="--k:${k};--s:${f2(s)}mm">
    <div class="jx-loto-tete"><b>${esc(titre)}</b><span>${anglais ? "Name" : "Prénom"} : <i class="ws-dots"></i></span><small>${anglais ? "Card" : "Planche"} ${i + 1}</small></div>
    <div class="jx-loto-g ${p.couleur ? "coul" : ""}">${pl.map((x) => `<div>${contenu(x.r, esc, s - 3.5, s - 3.5, fsCase)}</div>`).join("")}</div></div>`;
  for (let i = 0; i < planches.length; i += 2) pages.push(`<div class="page jx-loto-page">${planches.slice(i, i + 2).map((pl, j) => planche(pl, i + j)).join("")}</div>`);
  if (p.tirage) {
    // Cartes à tirer : une par élément du jeu ; le meneur lit la question, les joueurs cherchent la réponse.
    const utilises = pool.filter((x) => planches.some((pl) => pl.includes(x)));
    for (let i = 0; i < utilises.length; i += 24) pages.push(`<div class="page jx-tirage-page"><div class="jx-tirage">${utilises.slice(i, i + 24).map((x) => `<div><span class="jx-tq">${contenu(x.q, esc, 41, x.n !== undefined ? 30 : 38, fsCarte)}</span>${x.n !== undefined ? `<small>${x.n}</small>` : ""}</div>`).join("")}</div></div>`);
  }
  if (p.suivi) {
    const lignes = pool.filter((x) => planches.some((pl) => pl.includes(x)));
    const rep = (x) => x.r.t ?? "";
    pages.push(`<div class="page">${tete(`${titre} : feuille du meneur`, esc, false, false)}
      <p class="wx-note">${planches.length} ${anglais ? "cartes" : "planches"} de ${k} × ${k}, ${lignes.length} ${anglais ? "mots" : "cartes à tirer"}. Coche chaque carte tirée pour vérifier les grilles gagnantes.</p>
      <ol class="jx-suivi">${lignes.map((x) => `<li>${picto("square")}<span>${x.q.t ? esc(x.q.t) : ""}${rep(x) && !anglais ? ` <b>→ ${esc(rep(x))}</b>` : ""}</span></li>`).join("")}</ol></div>`);
  }
  return pages;
}

// =====================================================================
// MOTS CROISÉS
// =====================================================================
const sansAccent = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "");
// Mot -> lettres de la grille : capitales, sans espace ni trait d'union ni apostrophe ; œ/æ écrits en deux lettres.
const lettresMot = (m, accents) => {
  const s = m.toLocaleUpperCase("fr-FR").replace(/Œ/g, "OE").replace(/Æ/g, "AE").replace(/[\s\-'’.]/g, "");
  return accents ? s : sansAccent(s);
};
// Place les mots en se croisant ; garde la meilleure de plusieurs tentatives (le plus de mots placés, puis la grille la plus compacte).
function genMotsCroises(entrees, rnd, essais = 40) {
  let best = null;
  for (let e = 0; e < essais; e++) {
    const ordre = e === 0 ? [...entrees].sort((a, b) => b.l.length - a.l.length) : melange(entrees, rnd).sort((a, b) => b.l.length - a.l.length + (rnd() - 0.5) * 3);
    const grille = new Map(), places = [];
    const at = (r, c) => grille.get(`${r},${c}`);
    const peut = (l, r, c, dir) => {
      const dr = dir === "v" ? 1 : 0, dc = dir === "h" ? 1 : 0;
      if (at(r - dr, c - dc) || at(r + dr * l.length, c + dc * l.length)) return -1;
      let croise = 0;
      for (let i = 0; i < l.length; i++) {
        const R = r + dr * i, C = c + dc * i, x = at(R, C);
        if (x) { if (x !== l[i]) return -1; croise++; continue; }
        if (at(R + dc, C + dr) || at(R - dc, C - dr)) return -1; // pas de lettre collée sur le côté
      }
      return croise;
    };
    const poser = (w, r, c, dir) => { const dr = dir === "v" ? 1 : 0, dc = dir === "h" ? 1 : 0; for (let i = 0; i < w.l.length; i++) grille.set(`${r + dr * i},${c + dc * i}`, w.l[i]); places.push({ ...w, r, c, dir }); };
    const [w0, ...reste] = ordre;
    poser(w0, 0, 0, rnd() < 0.5 ? "h" : "v");
    for (let tour = 0; tour < 2; tour++) for (const w of reste) {
      if (places.some((x) => x.id === w.id)) continue;
      const cands = [];
      for (const [k, x] of grille) {
        const [R, C] = k.split(",").map(Number);
        for (let i = 0; i < w.l.length; i++) if (w.l[i] === x) for (const dir of ["h", "v"]) {
          const r = dir === "v" ? R - i : R, c = dir === "h" ? C - i : C, n = peut(w.l, r, c, dir);
          if (n > 0) cands.push({ r, c, dir, n });
        }
      }
      if (!cands.length) continue;
      const bornes = () => { let a = 1e9, b = -1e9, d = 1e9, f = -1e9; for (const k of grille.keys()) { const [R, C] = k.split(",").map(Number); a = Math.min(a, R); b = Math.max(b, R); d = Math.min(d, C); f = Math.max(f, C); } return [a, b, d, f]; };
      const [a, b, d, f] = bornes();
      for (const x of cands) { // compacité : aire de la grille après pose, et préférence pour l'équilibre h/v
        const dr = x.dir === "v" ? w.l.length - 1 : 0, dc = x.dir === "h" ? w.l.length - 1 : 0;
        const h = Math.max(b, x.r + dr) - Math.min(a, x.r) + 1, l = Math.max(f, x.c + dc) - Math.min(d, x.c) + 1;
        x.score = x.n * 6 - h * l * 0.05 - Math.abs(h * 1.35 - l) * 0.3 + rnd();
      }
      cands.sort((x, y) => y.score - x.score);
      poser(w, cands[0].r, cands[0].c, cands[0].dir);
    }
    let a = 1e9, b = -1e9, d = 1e9, f = -1e9;
    for (const k of grille.keys()) { const [R, C] = k.split(",").map(Number); a = Math.min(a, R); b = Math.max(b, R); d = Math.min(d, C); f = Math.max(f, C); }
    const res = { places: places.map((x) => ({ ...x, r: x.r - a, c: x.c - d })), rows: b - a + 1, cols: f - d + 1 };
    const note = places.length * 1000 - res.rows * res.cols - Math.abs(res.rows * 1.3 - res.cols) * 2;
    if (!best || note > best.note) best = { ...res, note };
    if (places.length === entrees.length && e > 12) break;
  }
  // Numéros : de gauche à droite et de haut en bas, un numéro par case de départ (partagé entre horizontal et vertical).
  const starts = [...new Set(best.places.map((x) => `${x.r},${x.c}`))].map((k) => k.split(",").map(Number)).sort((x, y) => x[0] - y[0] || x[1] - y[1]);
  const num = new Map(starts.map(([r, c], i) => [`${r},${c}`, i + 1]));
  best.places.forEach((x) => { x.num = num.get(`${x.r},${x.c}`); });
  best.places.sort((x, y) => x.num - y.num);
  return best;
}
function svgMotsCroises(M, s, corrige, premiere) {
  const lettres = new Map();
  for (const x of M.places) for (let i = 0; i < x.l.length; i++) lettres.set(`${x.r + (x.dir === "v" ? i : 0)},${x.c + (x.dir === "h" ? i : 0)}`, { l: x.l[i], debut: i === 0 });
  const debuts = new Map(M.places.map((x) => [`${x.r},${x.c}`, x.num]));
  let out = "";
  for (const [k, v] of lettres) {
    const [r, c] = k.split(",").map(Number), x = c * s, y = r * s, n = debuts.get(k);
    out += `<rect x="${f2(x)}" y="${f2(y)}" width="${f2(s)}" height="${f2(s)}" fill="#fff" stroke="#2b2b45" stroke-width=".35"/>`;
    if (n) out += `<text x="${f2(x + 0.7)}" y="${f2(y + s * 0.3)}" font-size="${f2(s * 0.27)}" font-weight="800" fill="#6b6585">${n}</text>`;
    const montrer = corrige || (premiere && M.places.some((w) => w.r === r && w.c === c));
    if (montrer) out += `<text x="${f2(x + s / 2)}" y="${f2(y + s * 0.6)}" font-size="${f2(s * 0.56)}" font-weight="800" text-anchor="middle" dominant-baseline="central" fill="${corrige && !(premiere && n) ? "#e0475c" : "#2b2b45"}">${v.l}</text>`;
  }
  return `<svg class="jx-mc" viewBox="-0.5 -0.5 ${f2(M.cols * s + 1)} ${f2(M.rows * s + 1)}" width="${f2(M.cols * s + 1)}mm" height="${f2(M.rows * s + 1)}mm">${out}</svg>`;
}

// =====================================================================
// GÉNÉRATEURS
// =====================================================================
const LOTO_PARAMS = (anglais) => [
  { key: "titre", label: "Titre", type: "text", def: anglais ? "Bingo" : "Loto" },
  ...(anglais
    ? [{ key: "themesEn", label: "Thèmes (plusieurs possibles)", type: "multi", options: Object.entries(THEMES).map(([k, v]) => [k, v.nom]), def: ["animals"] }]
    : [{ key: "contenu", label: "Contenu", type: "select", options: [...CONTENUS_CALC, ["nombres", "Nombres (écrits en chiffres)"]], def: "tables" }, ...reglagesCalc()]),
  { key: "grille", label: anglais ? "Grille" : "Planche", type: "seg", options: [["3", "3 × 3"], ["4", "4 × 4"], ["5", "5 × 5"]], def: "3" },
  { key: "planches", label: anglais ? "Nombre de cartes" : "Nombre de planches", type: "seg", options: [["classe", "Autant que d'élèves"], ["6", "6"], ["12", "12"], ["24", "24"], ["30", "30"]], def: "classe" },
  { key: "couleur", label: "Cases en couleur", type: "toggle", def: true },
  { key: "tirage", label: anglais ? "Cartes à tirer (le mot écrit)" : "Cartes à tirer", type: "toggle", def: true },
  { key: "suivi", label: "Feuille du meneur (liste à cocher)", type: "toggle", def: true },
];

export const GEN_JEUX = [
  {
    id: "labyrinthe", cat: "jeux", nom: "Labyrinthes", couleur: "#c9ecd4", desc: "Du très facile (maternelle) à l'expert, avec la solution", aleatoire: true,
    motsCles: "labyrinthe chemin maternelle graphisme repérage espace jeu",
    params: [
      { key: "niveau", label: "Difficulté", type: "seg", options: [["tres-facile", "Très facile (PS-MS)"], ["facile", "Facile (GS-CP)"], ["moyen", "Moyen (CE)"], ["difficile", "Difficile (CM)"], ["expert", "Expert"]], def: "facile" },
      { key: "par", label: "Labyrinthes par page", type: "seg", options: [["1", "1"], ["2", "2"]], def: "1" },
      { key: "pages", label: "Nombre de pages", type: "seg", options: [["1", "1"], ["2", "2"], ["4", "4"]], def: "1" },
      { key: "images", label: "Un personnage et ce qu'il cherche", type: "toggle", def: true },
      { key: "titre", label: "Titre", type: "text", def: "Labyrinthe" },
      { key: "corrige", label: "Ajouter la solution", type: "toggle", def: true },
    ],
    render(p, { rnd, esc }) {
      const nv = NIVEAUX_LAB[p.niveau] ?? NIVEAUX_LAB.facile, par = +p.par, nb = par * +p.pages;
      const W = 182, haut = 273 - 32, dispo = par === 1 ? haut : (haut - 8) / 2;
      const img = p.images ? nv.img : 7, cols = par === 2 && ["facile", "moyen"].includes(p.niveau) ? Math.round(nv.cols * 0.8) : nv.cols;
      const s0 = Math.min(W / cols, 46), rows = Math.max(3, Math.floor((dispo - 2 * img - 4) / s0));
      const s = Math.min(s0, (dispo - 2 * img - 4) / rows);
      const labs = Array.from({ length: nb }, (_, i) => ({ L: genLabyrinthe(cols, rows, rnd, nv.branche), paire: PAIRES_LAB[(Math.floor(rnd() * PAIRES_LAB.length) + i) % PAIRES_LAB.length] }));
      const cons = (x) => (p.images ? x.paire[2] : "Trouve le chemin du départ jusqu'à l'arrivée.");
      const feuille = (lot, corr) => `<div class="page jx-lab-page">${tete(p.titre, esc, corr, !corr)}${lot.map((x) => `<div class="jx-lab-box">${par === 2 || nb > 1 || p.images ? consigne(cons(x)) : consigne(cons(x))}${svgLabyrinthe(x.L, s, nv, x.paire, p.images, corr)}</div>`).join("")}</div>`;
      const pages = [];
      for (let i = 0; i < nb; i += par) pages.push(feuille(labs.slice(i, i + par), false));
      if (p.corrige) for (let i = 0; i < nb; i += par) pages.push(feuille(labs.slice(i, i + par), true));
      return pages;
    },
  },
  {
    id: "sudoku", cat: "jeux", niveaux: ["GS", ...ELEM], college: true, nom: "Sudoku", couleur: "#d7ccff", desc: "4 × 4 en images ou en chiffres, 6 × 6, 9 × 9, avec corrigé", aleatoire: true,
    motsCles: "sudoku logique grille chiffres images jeu raisonnement",
    params: [
      { key: "taille", label: "Grille", type: "seg", options: [["4", "4 × 4 (GS-CE1)"], ["6", "6 × 6 (CE)"], ["9", "9 × 9 (CM)"]], def: "4" },
      { key: "symboles", label: "Avec", type: "seg", options: [["chiffres", "Des chiffres"], ["images", "Des images"]], def: "chiffres", si: (p) => p.taille !== "9" },
      { key: "themeFr", label: "Images", type: "select", options: optsImagier, def: "animaux", si: (p) => p.taille !== "9" && p.symboles === "images" },
      { key: "decoupe", label: "Images à découper et coller", type: "toggle", def: true, si: (p) => p.taille !== "9" && p.symboles === "images" },
      { key: "niveau", label: "Difficulté", type: "seg", options: [["facile", "Facile"], ["moyen", "Moyen"], ["difficile", "Difficile"]], def: "facile" },
      { key: "par", label: "Grilles par page", type: "seg", options: [["1", "1"], ["2", "2"], ["4", "4"], ["6", "6"]], def: "4", si: (p) => !(p.taille !== "9" && p.symboles === "images" && p.decoupe) },
      { key: "titre", label: "Titre", type: "text", def: "Sudoku" },
      { key: "corrige", label: "Ajouter le corrigé", type: "toggle", def: true },
    ],
    change(p, k) { return ["taille", "symboles", "decoupe"].includes(k); },
    render(p, { rnd, esc }) {
      const n = +p.taille, imgs = n !== 9 && p.symboles === "images";
      const images = imgs ? melange((IMAGIER[p.themeFr] ?? IMAGIER.animaux).items, rnd).slice(0, n) : null;
      if (imgs && images.length < n) return vide(`Ce thème n'a pas assez d'images pour une grille de ${n} × ${n}.`);
      const decoupe = imgs && p.decoupe, par = decoupe ? 1 : n === 6 && +p.par === 6 ? 4 : n === 9 && +p.par === 6 ? 4 : +p.par;
      const grilles = Array.from({ length: par }, () => genSudoku(n, p.niveau, rnd));
      const [br, bc] = BLOCS[n];
      const regle = imgs ? `Chaque image une seule fois dans chaque ligne, chaque colonne et chaque ${br === bc ? "carré" : "rectangle"}.` : `Écris les chiffres de 1 à ${n} : chacun une seule fois dans chaque ligne, chaque colonne et chaque ${br === bc ? "carré" : "rectangle"}.`;
      const legende = imgs ? `<div class="jx-sud-leg">${images.map((x) => `<img src="${x.img}" alt="">`).join("")}</div>` : "";
      // Place : 182 mm de large, environ 222 mm de haut sous l'en-tête et la consigne.
      const cols = par === 1 || (par === 2 && n > 4) ? 1 : 2, lignes = Math.ceil(par / cols), hDispo = (decoupe ? 150 : 222 - (imgs ? 22 : 0)) / lignes - 8;
      const s = Math.min((182 / cols - 8) / n, hDispo / n, n === 4 ? 30 : 20);
      const pieces = (S) => {
        const manque = S.g.map((v, i) => (v ? 0 : S.sol[i])).filter(Boolean).sort((a, b) => a - b);
        const t = Math.min(s * 0.85, 26);
        return `<p class="jx-sud-coupe">${picto("scissors")} Découpe les images et colle-les dans les cases vides.</p><div class="jx-pieces" style="--t:${f2(t)}mm">${manque.map((v) => `<div><img src="${images[v - 1].img}" alt=""></div>`).join("")}</div>`;
      };
      const feuille = (corr) => `<div class="page jx-sud-page">${tete(p.titre, esc, corr, !corr)}${corr ? "" : consigne(regle)}${legende}
        <div class="jx-sud-g k${cols}">${grilles.map((S, i) => `<div class="jx-sud-box">${par > 1 ? `<span class="ws-tag">${String.fromCharCode(97 + i)}</span>` : ""}${svgSudoku(S, n, s, corr, images)}</div>`).join("")}</div>
        ${decoupe && !corr ? pieces(grilles[0]) : ""}</div>`;
      return [feuille(false), ...(p.corrige ? [feuille(true)] : [])];
    },
  },
  {
    id: "dominos", cat: "jeux", niveaux: ["MS", "GS", ...ELEM], cursive: true, nom: "Dominos", couleur: "#ffe3a3", desc: "Calcul, heure, constellations, imagier, anglais : une chaîne à reconstituer", aleatoire: true,
    motsCles: "dominos jeu chaîne calcul mental tables heure constellations dé imagier anglais maternelle",
    params: [
      { key: "contenu", label: "Contenu", type: "select", options: [["constellations", "Constellations et nombres (maternelle)"], ["imagier", "Image et mot (imagier)"], ...CONTENUS_CALC, ["lettres", "Nombres en lettres"], ["anglais", "Anglais : image et mot"]], def: "tables" },
      { key: "rep", label: "Quantités", type: "seg", options: [["de", "Dé (1 à 6)"], ["dix", "Boîte de dix (1 à 10)"]], def: "de", si: (p) => p.contenu === "constellations" },
      { key: "themeFr", label: "Thème", type: "select", options: optsImagier, def: "animaux", si: (p) => p.contenu === "imagier" },
      { key: "ecriture", label: "Le mot", type: "seg", options: ECRITURES, def: "capitales", si: (p) => p.contenu === "imagier" },
      { key: "determinant", label: "Avec le déterminant (le, la, l'…)", type: "toggle", def: true, si: (p) => p.contenu === "imagier" },
      { key: "themesEn", label: "Thèmes", type: "multi", options: optsAnglais, def: ["animals"], si: (p) => p.contenu === "anglais" },
      ...reglagesCalc(),
      { key: "nombre", label: "Nombre de dominos", type: "seg", options: [["8", "8"], ["12", "12"], ["16", "16"], ["24", "24"]], def: "12" },
      { key: "couleur", label: "Dominos en couleur", type: "toggle", def: true },
      { key: "prof", label: "Feuille de l'enseignant (ordre de la chaîne)", type: "toggle", def: false },
    ],
    change(p, k) { return k === "contenu"; },
    render(p, { rnd, esc }) {
      const paires = pairesJeu(p, rnd, +p.nombre);
      if (paires.length < 3) return vide("Pas assez de paires différentes avec ces réglages. Élargis les nombres, ajoute des tables ou un thème.");
      const n = paires.length, mm = 38, hm = 34;
      // Domino i : à gauche la réponse du domino précédent, à droite sa question. La chaîne se referme sur elle-même.
      const fsG = tailleCommune(paires.map((x) => x.r), mm, hm), fsD = tailleCommune(paires.map((x) => x.q), mm, hm);
      const dominos = paires.map((x, i) => `<div class="jx-dom ${p.couleur ? "jq-c" + (i % 6) : ""}"><div class="jx-dom-g">${contenu(paires[(i + n - 1) % n].r, esc, mm, hm, fsG)}</div><div class="jx-dom-d">${contenu(x.q, esc, mm, hm, fsD)}</div><span class="jq-num">${i + 1}</span></div>`);
      const melanges = melange(dominos.map((d, i) => [d, i]), rnd);
      const pages = [];
      for (let i = 0; i < n; i += 12) pages.push(`<div class="page jx-dom-page"><div class="jx-dom-grille">${melanges.slice(i, i + 12).map(([d]) => d).join("")}</div></div>`);
      if (p.prof) {
        const t = (x) => x.t ?? x.alt ?? "";
        pages.push(`<div class="page">${tete("Dominos : pour l'enseignant", esc, false, false)}
          <p class="wx-note">${n} dominos${n < +p.nombre ? ` (pas plus de ${n} réponses différentes avec ces réglages)` : ""}. Les dominos sont mélangés sur la feuille ; le petit numéro donne l'ordre de la chaîne, qui se referme : le dernier domino s'accroche au premier.</p>
          <ol class="jq-ordre">${paires.map((x, i) => `<li><b>Domino ${i + 1}</b> · ${esc(t(paires[(i + n - 1) % n].r))} | ${esc(t(x.q))} <b>→ ${esc(t(x.r))}</b></li>`).join("")}</ol></div>`);
      }
      return pages;
    },
  },
  {
    id: "loto", cat: "jeux", niveaux: ["GS", ...ELEM], nom: "Loto", couleur: "#ffd0dc", desc: "Planches toutes différentes, cartes à tirer et feuille du meneur", aleatoire: true,
    motsCles: "loto jeu calcul mental tables heure nombres planches classe",
    params: LOTO_PARAMS(false),
    change(p, k) { return k === "contenu"; },
    render(p, ctx) { return renderLoto(p, ctx, false); },
  },
  {
    id: "anglais-bingo", cat: "anglais", nom: "Bingo d'anglais", couleur: "#cfe6ff", desc: "Cartes de bingo en images, une par élève, et les mots à tirer", aleatoire: true,
    motsCles: "bingo anglais loto vocabulary words images english game",
    params: LOTO_PARAMS(true),
    change(p) { if (!Array.isArray(p.themesEn) || !p.themesEn.length) p.themesEn = ["animals"]; p.themesEn = p.themesEn.filter((k) => THEMES[k]); return false; },
    render(p, ctx) { return renderLoto(p, ctx, true); },
  },
  {
    id: "mots-croises", cat: "jeux", niveaux: ELEM, college: true, nom: "Mots croisés", couleur: "#cfe6ff", desc: "Avec tes définitions, ou en images (imagier, anglais)", aleatoire: true,
    motsCles: "mots croisés grille définitions vocabulaire orthographe anglais crossword images",
    params: [
      { key: "source", label: "Mots", type: "seg", options: [["liste", "Mes mots et définitions"], ["imagier", "Imagier (images)"], ["anglais", "Anglais (images)"]], def: "liste" },
      { key: "liste", label: "Un mot par ligne : mot = définition", type: "textarea", def: "soleil = Il brille dans le ciel le jour.\nnuage = Il est blanc ou gris et donne la pluie.\nneige = Elle tombe en hiver, blanche et froide.\norage = Pluie avec des éclairs et du tonnerre.\nvent = Il fait bouger les feuilles des arbres.\npluie = De l'eau qui tombe du ciel.\narc-en-ciel = Il a sept couleurs.", si: (p) => p.source === "liste" },
      { key: "themeFr", label: "Thème", type: "select", options: optsImagier, def: "animaux", si: (p) => p.source === "imagier" },
      { key: "themeEn", label: "Theme", type: "select", options: optsAnglais, def: "animals", si: (p) => p.source === "anglais" },
      { key: "n", label: "Nombre de mots", type: "seg", options: [["6", "6"], ["8", "8"], ["10", "10"], ["12", "12"]], def: "8", si: (p) => p.source !== "liste" },
      { key: "aideMots", label: "Liste des mots à placer", type: "toggle", def: false },
      { key: "premiere", label: "Première lettre de chaque mot donnée", type: "toggle", def: false },
      { key: "accents", label: "Garder les accents (É, È, À…)", type: "toggle", def: false, si: (p) => p.source !== "anglais" },
      { key: "titre", label: "Titre", type: "text", def: "Mots croisés" },
      { key: "corrige", label: "Ajouter le corrigé", type: "toggle", def: true },
    ],
    change(p, k) { return k === "source"; },
    render(p, { rnd, esc }) {
      let entrees = [];
      if (p.source === "liste") {
        entrees = String(p.liste).split("\n").map((s) => s.trim()).filter(Boolean).map((s) => { const m = s.match(/^(.+?)\s*[=:]\s*(.+)$/); return m ? { mot: m[1].trim(), def: m[2].trim() } : { mot: s, def: "" }; });
      } else if (p.source === "imagier") {
        // Mots d'un seul tenant (« le ballon de baudruche », « avoir peur » sont laissés de côté).
        entrees = (IMAGIER[p.themeFr] ?? IMAGIER.animaux).items.map((it) => ({ mot: sansDeterminant(it.mot), img: it.img })).filter((x) => !/\s/.test(x.mot));
        entrees = melange(entrees, rnd).slice(0, +p.n);
      } else {
        entrees = (THEMES[p.themeEn] ?? THEMES.animals).items.filter(([m]) => !/\s/.test(m)).map((it) => ({ mot: it[0], it }));
        entrees = melange(entrees, rnd).slice(0, +p.n);
      }
      entrees = entrees.map((x, i) => ({ ...x, id: i, l: lettresMot(x.mot, p.accents && p.source !== "anglais") })).filter((x) => x.l.length >= 2 && /^[A-ZÀ-ÖØ-Þ]+$/.test(x.l)).slice(0, 24);
      const vus = new Set(); entrees = entrees.filter((x) => (vus.has(x.l) ? false : vus.add(x.l)));
      if (entrees.length < 2) return vide("Il faut au moins deux mots (un par ligne, par exemple : soleil = Il brille dans le ciel).");
      const M = genMotsCroises(entrees, rnd);
      const images = p.source !== "liste", hors = entrees.filter((e) => !M.places.some((x) => x.id === e.id));
      const lignesDef = Math.max(M.places.filter((x) => x.dir === "h").length, M.places.filter((x) => x.dir === "v").length);
      const hIndices = images ? Math.ceil(M.places.length / 6) * 30 : lignesDef * 7 + 12, hBanque = p.aideMots ? Math.ceil(M.places.length / 9) * 7 + 3 : 0;
      const hGrille = Math.max(90, 222 - hIndices - hBanque), s = Math.min(182 / M.cols, hGrille / M.rows, 13);
      const h = M.places.filter((x) => x.dir === "h"), v = M.places.filter((x) => x.dir === "v");
      const fl = (x) => picto(x.dir === "h" ? "arrow-right" : "arrow-down");
      const indices = images
        ? `<div class="jx-mc-img">${M.places.map((x) => `<div><b>${x.num}</b>${fl(x)}${x.img ? `<img src="${x.img}" alt="">` : `<span class="jx-en">${imageHTML(x.it, "", false)}</span>`}</div>`).join("")}</div>`
        : `<div class="jx-mc-def"><div><h3>${picto("arrow-right")} Horizontalement</h3><ol>${h.map((x) => `<li value="${x.num}">${esc(x.def || "…")}</li>`).join("")}</ol></div><div><h3>${picto("arrow-down")} Verticalement</h3><ol>${v.map((x) => `<li value="${x.num}">${esc(x.def || "…")}</li>`).join("")}</ol></div></div>`;
      const banque = p.aideMots ? `<div class="wx-banque">${[...M.places].sort((a, b) => a.mot.localeCompare(b.mot, "fr")).map((x) => `<span>${esc(x.mot)}</span>`).join("")}</div>` : "";
      const note = hors.length ? `<p class="ws-empty no-print jx-hors">Non placés (aucune lettre en commun) : ${hors.map((x) => esc(x.mot)).join(", ")}</p>` : "";
      const feuille = (corr) => `<div class="page jx-mc-page">${tete(p.titre, esc, corr, !corr)}${corr ? "" : consigne(images ? "Écris le nom de chaque image dans la grille, en suivant le numéro et la flèche." : "Lis les définitions et écris les mots dans la grille.")}
        <div class="jx-mc-box">${svgMotsCroises(M, s, corr, p.premiere)}</div>${corr ? "" : banque + indices + note}</div>`;
      return [feuille(false), ...(p.corrige ? [feuille(true)] : [])];
    },
  },
];
