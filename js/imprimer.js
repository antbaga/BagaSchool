// Générateurs de fiches à imprimer (format A4).
// Chaque générateur : { id, nom, icone, couleur, desc, aleatoire, params: [...], render(p, ctx) -> [html de page, ...] }
// ctx = { rnd: () => [0,1[ (graine fixe), eleves, esc, xRatio }
// Toutes les dimensions des pages sont en millimètres.

import { grilleMotsMeles } from "./motsmeles.js";
import { THEMES, imageHTML } from "./anglais.js";
import { picto } from "./pictos.js";
import { illu } from "./illus.js";
import { GEN_MAT, typoCursive } from "./imprimer-mat.js";
import { GEN_PLUS } from "./imprimer-plus.js";
import { GEN_PB } from "./imprimer-pb.js";
import { GEN_JEUX } from "./imprimer-jeux.js";
import { GEN_ANGLAIS } from "./imprimer-anglais.js";
import { GEN_DECOUVRIR } from "./imprimer-decouvrir.js";
import { GEN_AUTRES } from "./imprimer-autres.js";
import { GEN_DECOUPAGE } from "./imprimer-decoupage.js";
import { GEN_PATRONS } from "./imprimer-patrons.js";
import { GEN_EXOS_MAT } from "./imprimer-exos-mat.js";
import { GEN_MAGIQUE } from "./imprimer-magique.js";
import { GEN_ECRIRE } from "./imprimer-ecrire.js";
import { GEN_COLORIAGES } from "./imprimer-coloriages.js";

const ELEM = ["CP", "CE1", "CE2", "CM1", "CM2"];

const pad = (n) => String(n).padStart(2, "0");
const ri = (rnd, a, b) => a + Math.floor(rnd() * (b - a + 1)); // entier dans [a, b]
const LETTRES = "ABCDEFGHJKLMNPRSTUVWXYZ";

// ---------- éléments communs ----------
function entete(p, esc, extra = "") {
  return `
    <div class="ws-head"><span>Prénom : <i class="ws-dots"></i></span><span>Date : <i class="ws-dots short"></i></span></div>
    <h1 class="ws-title">${esc(p.titre)}${p.corrige ? ` <small class="ws-key">Corrigé</small>` : ""}</h1>
    ${p.consigne ? `<p class="ws-consigne"><b class="ws-num">1</b> ${esc(p.consigne)}</p>` : ""}${extra}`;
}
const page = (inner, cls = "") => `<div class="page ${cls}">${inner}</div>`;

// Lignes Seyès en SVG. inter = interligne en mm. Une « rangée » = 4 interlignes (ligne foncée en haut).
// Largeur d'un texte en cursive, en em (police chargée avant le rendu par cursiveRatio).
let ctxCursive = null;
// Cursive : Marelle (majuscules cursives liées, par défaut depuis le 2026-12-09) ou Marelle Baton (majuscules bâton), SIL OFL 1.1.
const MAJ_CURSIVE = { key: "maj", label: "Majuscules en cursive", type: "seg", options: [["cursives", "Cursives (liées)"], ["baton", "Bâton"]] };
const policeCursive = (maj) => (maj === "baton" ? "Marelle Baton" : "Marelle");
function largeurCursive(t, famille = "Marelle") {
  try { ctxCursive ??= document.createElement("canvas").getContext("2d"); ctxCursive.font = `100px "${famille}"`; return ctxCursive.measureText(t).width / 100; }
  catch { return t.length * 0.7; }
}
// Hauteur d'un tracé d'Andika (« x » ou « H »), en em ; valeur mesurée par défaut si le canvas manque.
function hauteurAndika(c, def) {
  try { ctxCursive ??= document.createElement("canvas").getContext("2d"); ctxCursive.font = '100px "Andika"'; return ctxCursive.measureText(c).actualBoundingBoxAscent / 100 || def; }
  catch { return def; }
}
function seyesLines(W, H, inter, marge = 18) {
  let s = "";
  for (let y = 0, i = 0; y <= H + 0.01; y += inter, i++) {
    s += `<line x1="0" x2="${W}" y1="${y}" y2="${y}" stroke="${i % 4 ? "#c9d3f2" : "#7b8fd6"}" stroke-width="${i % 4 ? 0.15 : 0.3}"/>`;
  }
  for (let x = marge + inter * 4; x < W; x += inter * 4) s += `<line y1="0" y2="${H}" x1="${x}" x2="${x}" stroke="#e3e8f7" stroke-width="0.12"/>`;
  s += `<line y1="0" y2="${H}" x1="${marge}" x2="${marge}" stroke="#ef8fa3" stroke-width="0.35"/>`;
  return s;
}

// Horloge statique en SVG
function clockSVG(h, m, hands = true, size = 46) {
  let s = `<svg viewBox="-55 -55 110 110" width="${size}mm" height="${size}mm" class="ws-clock"><circle r="52" fill="#fff" stroke="#3b3355" stroke-width="2.5"/>`;
  for (let i = 0; i < 60; i++) {
    const a = (i * 6 * Math.PI) / 180, r1 = i % 5 ? 47 : 44;
    s += `<line x1="${Math.sin(a) * r1}" y1="${-Math.cos(a) * r1}" x2="${Math.sin(a) * 50}" y2="${-Math.cos(a) * 50}" stroke="#3b3355" stroke-width="${i % 5 ? 0.6 : 1.6}"/>`;
  }
  for (let i = 1; i <= 12; i++) { const a = (i * 30 * Math.PI) / 180; s += `<text x="${Math.sin(a) * 36}" y="${-Math.cos(a) * 36}" font-size="10" font-weight="800" text-anchor="middle" dominant-baseline="central" fill="#3b3355">${i}</text>`; }
  if (hands) {
    s += `<line x2="0" y2="-24" stroke="#e0556a" stroke-width="4.5" stroke-linecap="round" transform="rotate(${(h % 12) * 30 + m * 0.5})"/>`;
    s += `<line x2="0" y2="-40" stroke="#3f7fe0" stroke-width="2.8" stroke-linecap="round" transform="rotate(${m * 6})"/>`;
  }
  return s + `<circle r="3" fill="#3b3355"/></svg>`;
}

// ---------- Calcul posé ----------
function genOperation(rnd, op, nd, retenue) {
  const digits = (n) => Array.from({ length: n }, (_, i) => (i === 0 ? ri(rnd, 1, 9) : ri(rnd, 0, 9)));
  const toN = (d) => +d.join("");
  for (let essai = 0; essai < 200; essai++) {
    if (op === "×") {
      const a = toN(digits(nd)), b = ri(rnd, 2, 9);
      const sansRet = String(a).split("").every((c) => +c * b < 10);
      if (retenue === "sans" && !sansRet) continue;
      if (retenue === "avec" && sansRet) continue;
      return { a, b, op, r: a * b };
    }
    let A = digits(nd), B = digits(nd);
    if (op === "+") {
      const carry = A.some((d, i) => d + B[i] >= 10);
      if (retenue === "sans" && carry) continue;
      if (retenue === "avec" && !carry) continue;
      return { a: toN(A), b: toN(B), op, r: toN(A) + toN(B) };
    }
    if (toN(A) < toN(B)) [A, B] = [B, A];
    const borrow = A.some((d, i) => d < B[i]);
    if (retenue === "sans" && borrow) continue;
    if (retenue === "avec" && !borrow) continue;
    if (toN(A) === toN(B)) continue;
    return { a: toN(A), b: toN(B), op, r: toN(A) - toN(B) };
  }
  return { a: 12, b: 3, op, r: op === "+" ? 15 : op === "−" ? 9 : 36 };
}
function opTable(o, couleurs, corrige) {
  const w = Math.max(String(o.a).length, String(o.b).length, String(o.r).length) + 1;
  const cells = (n, show = true) => {
    const s = String(n).padStart(w, " ").split("");
    return s.map((c, i) => { const rank = w - 1 - i; return `<td class="${couleurs && c !== " " ? "pv" + Math.min(rank, 3) : ""}">${show && c !== " " ? c : ""}</td>`; }).join("");
  };
  const opRow = String(o.b).padStart(w, " ").split("").map((c, i) => `<td class="${couleurs && c !== " " ? "pv" + Math.min(w - 1 - i, 3) : ""}">${i === 0 ? o.op : c === " " ? "" : c}</td>`).join("");
  return `<table class="ws-cp"><tr class="carry">${"<td></td>".repeat(w)}</tr><tr>${cells(o.a)}</tr><tr class="opline">${opRow}</tr><tr class="res">${corrige ? cells(o.r) : "<td></td>".repeat(w)}</tr></table>`;
}

// ---------- Graphisme ----------
function motifPath(motif, x0, x1, base, h) {
  const pts = [];
  const step = 0.4;
  if (motif === "lignes") return `M${x0},${base - h / 2} L${x1},${base - h / 2}`;
  if (motif === "verticaux" || motif === "obliques") {
    let s = ""; const pas = Math.max(4, h * 0.55), dx = motif === "obliques" ? h * 0.45 : 0;
    for (let x = x0; x + dx <= x1; x += pas) s += `M${x},${base} L${x + dx},${base - h} `;
    return s;
  }
  if (motif === "spirales") {
    // escargots : spirale qui s'enroule vers le centre, l'une après l'autre
    let s = ""; const r = h / 2;
    for (let cx = x0 + r; cx + r <= x1; cx += h * 1.35) {
      const pts = [];
      for (let a = 0; a <= Math.PI * 5; a += 0.2) { const rr = r * (1 - a / (Math.PI * 5.4)); pts.push([cx + rr * Math.cos(a + Math.PI), base - r + rr * Math.sin(a + Math.PI)]); }
      s += pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(2)},${y.toFixed(2)}`).join(" ") + " ";
    }
    return s;
  }
  if (motif === "ronds") {
    let s = ""; const r = h / 2;
    for (let x = x0 + r; x + r <= x1; x += h * 1.5) s += `M${x + r},${base - r} a${r},${r} 0 1,0 ${-2 * r},0 a${r},${r} 0 1,0 ${2 * r},0 `;
    return s;
  }
  for (let x = x0; x <= x1; x += step) {
    const t = (x - x0) / h; let y;
    if (motif === "vagues") y = base - h / 2 - (h / 2) * Math.sin(t * Math.PI);
    if (motif === "ponts") y = base - h * Math.abs(Math.sin((t * Math.PI) / 1.2));
    if (motif === "coupes") y = base - h + h * Math.abs(Math.sin((t * Math.PI) / 1.2));
    if (motif === "creneaux") { const k = Math.floor(t / 0.8) % 2; y = base - (k ? h : 0); }
    if (motif === "scie") { const u = (t / 0.8) % 2; y = base - h * (u < 1 ? u : 2 - u); }
    if (motif === "boucles") {
      // cycloïde allongée : forme des boucles « l l l »
      const th = t * 4, R = h * 0.25, d = h * 0.5;
      pts.push([x0 + R * th + d * Math.sin(th), base - (d - d * Math.cos(th))]);
      continue;
    }
    pts.push([x, y]);
  }
  const filtered = motif === "boucles" ? pts.filter(([x]) => x <= x1 && x >= x0) : pts;
  return filtered.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(2)},${y.toFixed(2)}`).join(" ");
}

// ---------- générateurs ----------
// ---------- Nombres en lettres ----------
// rect = orthographe rectifiée de 1990 (traits d'union entre tous les mots).
const UNITES = ["zéro", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix", "onze", "douze", "treize", "quatorze", "quinze", "seize"];
const DIZAINES = ["", "dix", "vingt", "trente", "quarante", "cinquante", "soixante"];
function moins100(n, rect, final) {
  if (n < 17) return UNITES[n];
  if (n < 20) return "dix-" + UNITES[n - 10];
  const d = Math.floor(n / 10), u = n % 10, et = rect ? "-et-" : " et ";
  if (d === 7) return u === 1 ? "soixante" + et + "onze" : "soixante-" + moins100(10 + u, rect, final);
  if (d === 8) return u === 0 ? (final ? "quatre-vingts" : "quatre-vingt") : "quatre-vingt-" + UNITES[u];
  if (d === 9) return "quatre-vingt-" + moins100(10 + u, rect, final);
  return DIZAINES[d] + (u === 0 ? "" : u === 1 ? et + "un" : "-" + UNITES[u]);
}
function moins1000(n, rect, final) {
  const sep = rect ? "-" : " ", c = Math.floor(n / 100), r = n % 100;
  const cent = c === 0 ? "" : (c === 1 ? "" : UNITES[c] + sep) + (c > 1 && r === 0 && final ? "cents" : "cent");
  const reste = r ? moins100(r, rect, final) : "";
  return [cent, reste].filter(Boolean).join(sep);
}
export function enLettres(n, rect = true) {
  if (n === 0) return "zéro";
  const sep = rect ? "-" : " ", m = Math.floor(n / 1000), r = n % 1000;
  const mille = m === 0 ? "" : m === 1 ? "mille" : moins1000(m, rect, false) + sep + "mille";
  return [mille, r ? moins1000(r, rect, true) : ""].filter(Boolean).join(sep);
}

export const GENERATEURS = [
  {
    id: "calcul-pose", cat: "maths", niveaux: ELEM, nom: "Calcul posé", icone: picto("plus"), couleur: "#cfe6ff", desc: "Opérations en colonnes", aleatoire: true,
    params: [
      { key: "titre", label: "Titre", type: "text", def: "Calcul posé" },
      { key: "consigne", label: "Consigne", type: "text", def: "Pose et calcule." },
      { key: "op", label: "Opération", type: "seg", options: [["+", "Addition"], ["−", "Soustraction"], ["×", "Multiplication"]], def: "+" },
      { key: "nd", label: "Nombre de chiffres", type: "seg", options: [["2", "2"], ["3", "3"], ["4", "4"]], def: "3" },
      { key: "retenue", label: "Retenues", type: "seg", options: [["sans", "Sans"], ["avec", "Avec"], ["mix", "Mélangé"]], def: "mix" },
      { key: "n", label: "Nombre d'opérations", type: "seg", options: [["6", "6"], ["9", "9"], ["12", "12"]], def: "9" },
      { key: "couleurs", label: "Couleurs unités / dizaines / centaines", type: "toggle", def: true },
      { key: "corrige", label: "Afficher le corrigé", type: "toggle", def: false },
    ],
    render(p, { rnd, esc }) {
      const ops = Array.from({ length: +p.n }, () => genOperation(rnd, p.op, +p.nd, p.retenue === "mix" ? (rnd() < 0.5 ? "sans" : "avec") : p.retenue));
      const legend = p.couleurs ? `<p class="ws-legend"><span class="pv0">u</span> unités · <span class="pv1">d</span> dizaines · <span class="pv2">c</span> centaines · <span class="pv3">m</span> milliers</p>` : "";
      return [page(entete(p, esc, legend) + `<div class="ws-grid3">${ops.map((o, i) => `<div class="ws-box"><span class="ws-tag">${String.fromCharCode(97 + i)}</span>${opTable(o, p.couleurs, p.corrige)}</div>`).join("")}</div>`)];
    },
  },
  {
    id: "calcul-ligne", cat: "maths", niveaux: ELEM, nom: "Calcul en ligne", icone: picto("hash"), couleur: "#ffe3a3", desc: "Séries d'additions, soustractions, tables", aleatoire: true,
    params: [
      { key: "titre", label: "Titre", type: "text", def: "Calcul en ligne" },
      { key: "consigne", label: "Consigne", type: "text", def: "Calcule." },
      { key: "op", label: "Opération", type: "seg", options: [["+", "+"], ["−", "−"], ["×", "×"], ["mix", "Mélangé"]], def: "+" },
      { key: "max", label: "Nombres jusqu'à (+ et −)", type: "select", options: [["10", "10"], ["20", "20"], ["50", "50"], ["100", "100"], ["1000", "1 000"]], def: "20" },
      { key: "tables", label: "Tables (×), ex. 2,3,4", type: "text", def: "2,3,4,5" },
      { key: "n", label: "Nombre de calculs", type: "seg", options: [["20", "20"], ["30", "30"], ["40", "40"]], def: "30" },
      { key: "corrige", label: "Afficher le corrigé", type: "toggle", def: false },
    ],
    render(p, { rnd, esc }) {
      const tables = String(p.tables).split(/[,; ]+/).map(Number).filter((t) => t >= 1 && t <= 20);
      const T = tables.length ? tables : [2];
      const max = +p.max;
      const items = Array.from({ length: +p.n }, () => {
        const op = p.op === "mix" ? ["+", "−", "×"][ri(rnd, 0, 2)] : p.op;
        if (op === "+") { const a = ri(rnd, 0, max), b = ri(rnd, 0, max - a); return [`${a} + ${b}`, a + b]; }
        if (op === "−") { const a = ri(rnd, 0, max), b = ri(rnd, 0, a); return [`${a} − ${b}`, a - b]; }
        const a = T[ri(rnd, 0, T.length - 1)], b = ri(rnd, 1, 10);
        return rnd() < 0.5 ? [`${a} × ${b}`, a * b] : [`${b} × ${a}`, a * b];
      });
      return [page(entete(p, esc) + `<ol class="ws-inline">${items.map(([q, r]) => `<li><span>${q} =</span><b class="ws-ans">${p.corrige ? r : ""}</b></li>`).join("")}</ol>`)];
    },
  },
  {
    id: "heure", cat: "maths", niveaux: ELEM, nom: "Lire l'heure", icone: picto("clock"), couleur: "#c9ecd4", desc: "Horloges à lire ou à compléter", aleatoire: true,
    params: [
      { key: "titre", label: "Titre", type: "text", def: "Lire l'heure" },
      { key: "mode", label: "Exercice", type: "seg", options: [["lire", "Écrire l'heure"], ["dessiner", "Dessiner les aiguilles"]], def: "lire" },
      { key: "niveau", label: "Heures", type: "select", options: [["pile", "Heures pile"], ["demie", "Et demie"], ["quart", "Et quart, moins le quart"], ["cinq", "Par 5 minutes"], ["minute", "À la minute"]], def: "demie" },
      { key: "n", label: "Nombre d'horloges", type: "seg", options: [["6", "6"], ["9", "9"], ["12", "12"]], def: "9" },
      { key: "corrige", label: "Afficher le corrigé", type: "toggle", def: false },
    ],
    render(p, { rnd, esc }) {
      const mins = { pile: [0], demie: [0, 30], quart: [0, 15, 30, 45], cinq: Array.from({ length: 12 }, (_, i) => i * 5), minute: Array.from({ length: 60 }, (_, i) => i) }[p.niveau];
      const times = Array.from({ length: +p.n }, () => [ri(rnd, 1, 12), mins[ri(rnd, 0, mins.length - 1)]]);
      const lire = p.mode === "lire";
      const consigne = lire ? "Écris l'heure indiquée par chaque horloge." : "Dessine les aiguilles pour indiquer l'heure.";
      const size = +p.n === 12 ? 40 : 48;
      return [page(entete({ ...p, consigne }, esc) + `<div class="ws-grid3 clocks">${times.map(([h, m]) => `
        <div class="ws-clockbox">${clockSVG(h, m, lire || p.corrige, size)}
          <div class="ws-time">${lire && !p.corrige ? `<i></i> h <i></i>` : `${h} h ${pad(m)}`}</div></div>`).join("")}</div>`)];
    },
  },
  {
    id: "droite", cat: "maths", niveaux: ELEM, nom: "Droite graduée", icone: picto("ruler"), couleur: "#d7ccff", desc: "Retrouver les nombres placés", aleatoire: true,
    params: [
      { key: "titre", label: "Titre", type: "text", def: "Droite graduée" },
      { key: "consigne", label: "Consigne", type: "text", def: "Écris le nombre qui correspond à chaque lettre." },
      { key: "pas", label: "Une graduation vaut", type: "seg", options: [["1", "1"], ["2", "2"], ["10", "10"], ["100", "100"]], def: "1" },
      { key: "max", label: "Nombres jusqu'à", type: "select", options: [["20", "20"], ["100", "100"], ["1000", "1 000"], ["10000", "10 000"]], def: "100" },
      { key: "n", label: "Nombre de droites", type: "seg", options: [["4", "4"], ["5", "5"], ["6", "6"]], def: "5" },
      { key: "corrige", label: "Afficher le corrigé", type: "toggle", def: false },
    ],
    render(p, { rnd, esc }) {
      const pas = +p.pas, max = +p.max, N = 20, W = 176;
      let lettre = 0;
      const lines = Array.from({ length: +p.n }, () => {
        const startMax = Math.max(0, Math.floor((max - N * pas) / (pas * 10)));
        const start = ri(rnd, 0, startMax) * pas * 10;
        const picks = new Set();
        while (picks.size < 3) { const k = ri(rnd, 1, N - 1); if (k % 10 && !picks.has(k - 1) && !picks.has(k + 1)) picks.add(k); }
        const ks = [...picks].sort((a, b) => a - b);
        const x = (k) => 4 + (k * (W - 8)) / N;
        let svg = `<svg viewBox="0 0 ${W} 26" width="${W}mm" height="26mm"><line x1="1" x2="${W - 1}" y1="14" y2="14" stroke="#3b3355" stroke-width="0.6"/><path d="M${W - 3},12 L${W - 0.5},14 L${W - 3},16" fill="none" stroke="#3b3355" stroke-width="0.6"/>`;
        for (let k = 0; k <= N; k++) {
          const big = k % 10 === 0, mid = k % 5 === 0;
          svg += `<line x1="${x(k)}" x2="${x(k)}" y1="${14 - (big ? 3.5 : mid ? 2.5 : 1.6)}" y2="${14 + (big ? 3.5 : mid ? 2.5 : 1.6)}" stroke="#3b3355" stroke-width="${big ? 0.6 : 0.35}"/>`;
          if (big) svg += `<text x="${x(k)}" y="23" font-size="3.6" font-weight="800" text-anchor="middle" fill="#3b3355">${(start + k * pas).toLocaleString("fr-FR")}</text>`;
        }
        const names = ks.map(() => LETTRES[lettre++ % LETTRES.length]);
        ks.forEach((k, i) => { svg += `<path d="M${x(k)},8.5 L${x(k)},11.5" stroke="#e0556a" stroke-width="0.6"/><text x="${x(k)}" y="7" font-size="3.8" font-weight="900" text-anchor="middle" fill="#e0556a">${names[i]}</text>`; });
        svg += "</svg>";
        return `<div class="ws-nl">${svg}<div class="ws-nl-ans">${ks.map((k, i) => `<span><b>${names[i]}</b> = <i>${p.corrige ? (start + k * pas).toLocaleString("fr-FR") : ""}</i></span>`).join("")}</div></div>`;
      });
      return [page(entete(p, esc) + lines.join(""))];
    },
  },
  {
    id: "ecriture", cat: "francais", niveaux: ["GS", ...ELEM], cursive: true, nom: "Modèle d'écriture", icone: picto("pen-line"), couleur: "#ffd0dc", desc: "Mots en cursive ou en script sur lignes Seyès", aleatoire: false,
    params: [
      { key: "titre", label: "Titre", type: "text", def: "Écriture" },
      { key: "consigne", label: "Consigne", type: "text", def: "Recopie chaque mot sur les lignes." },
      { key: "mots", label: "Mots ou phrases (un par ligne)", type: "textarea", def: "le\nla\nl'école\nl'écriture" },
      { key: "ecriture", label: "Écriture", type: "seg", options: [["cursive", "Cursive"], ["script", "Script minuscule"], ["capitales", "Script majuscule"]], def: "cursive",
        aide: "Script minuscule : lettres d’imprimerie, hauteur des minuscules = 1 interligne. Script majuscule : tout en capitales, hauteur = 2 interlignes." },
      { key: "taille", label: "Lignes", type: "seg", options: [["4", "Très grandes (GS)"], ["3", "Grand Seyès (CP)"], ["2", "Seyès classique"]], def: "3" },
      { key: "repasser", label: "Une ligne en pointillés à repasser", type: "toggle", def: true },
      { key: "lignes", label: "Lignes vides par mot", type: "seg", options: [["1", "1"], ["2", "2"], ["3", "3"]], def: "2" },
      { ...MAJ_CURSIVE, def: "cursives", si: (p) => (p.ecriture ?? "cursive") === "cursive" },
    ],
    render(p, { esc, xRatio }) {
      const inter = +p.taille, row = inter * 4, W = 182;
      // Cursive : hauteur de x = 1 interligne. Script (Andika) : minuscules = 1 interligne ; capitales = 2 interlignes.
      const ecr = ["script", "capitales"].includes(p.ecriture) ? p.ecriture : "cursive";
      const fs = ecr === "cursive" ? inter / (xRatio || 0.42) : ecr === "script" ? inter / hauteurAndika("x", 0.5) : (2 * inter) / hauteurAndika("H", 0.72);
      const mots = String(p.mots).split("\n").map((s) => typoCursive(s.trim())).filter(Boolean) // typographie du modèle Dumont
        .map((m) => (ecr === "capitales" ? m.toLocaleUpperCase("fr-FR") : m));
      const rowsPer = 1 + (p.repasser ? 1 : 0) + +p.lignes;
      const usable = 297 - 16 - 48; // hauteur dispo sous l'en-tête (mm)
      const perPage = Math.max(1, Math.floor(usable / (rowsPer * row)));
      const pages = [];
      for (let i = 0; i < Math.max(1, mots.length); i += perPage) {
        const chunk = mots.slice(i, i + perPage);
        const H = chunk.length * rowsPer * row + inter;
        let svg = `<svg viewBox="0 -${inter} ${W} ${H}" width="${W}mm" height="${H}mm" class="ws-seyes">${seyesLines(W, H - inter, inter)}`;
        chunk.forEach((m, j) => {
          const y0 = j * rowsPer * row;
          const base = (r) => y0 + r * row + row; // ligne foncée du bas de la rangée
          // Phrase trop longue pour la ligne (de la marge à 4 mm du bord) : on réduit sa taille plutôt que de la couper.
          const fam = ecr === "cursive" ? policeCursive(p.maj) : "Andika", f = Math.min(fs, (W - 24) / largeurCursive(m, fam)).toFixed(2);
          const ff = ecr === "cursive" ? `'${fam}', cursive` : "'Andika','Nunito',sans-serif";
          svg += `<text x="20" y="${base(0)}" font-family="${ff}" font-size="${f}" fill="#2b2b55">${esc(m)}</text>`;
          if (p.repasser) svg += `<text x="20" y="${base(1)}" font-family="${ff}" font-size="${f}" fill="#c3c9e6">${esc(m)}</text>`;
        });
        pages.push(page((i === 0 ? entete(p, esc) : "") + svg + "</svg>"));
      }
      return pages;
    },
  },
  {
    id: "graphisme", cat: "francais", niveaux: ["PS", "MS", "GS", "CP"], nom: "Graphisme", icone: picto("spline"), couleur: "#ffd7bf", desc: "Motifs à repasser puis reproduire, chemins à suivre", aleatoire: false,
    motsCles: "maternelle geste écriture tracer lignes boucles ponts spirales chemins",
    params: [
      { key: "mode", label: "Fiche", type: "seg", options: [["motifs", "Lignes de motifs"], ["chemins", "Chemins à suivre"]], def: "motifs" },
      { key: "titre", label: "Titre", type: "text", def: "Graphisme" },
      { key: "consigne", label: "Consigne", type: "text", def: "Repasse les pointillés, puis continue seul." },
      { key: "motifs", label: "Motifs", type: "multi", options: [["lignes", "Traits horizontaux"], ["verticaux", "Traits verticaux"], ["obliques", "Traits obliques"], ["ronds", "Ronds"], ["spirales", "Spirales"], ["vagues", "Vagues"], ["ponts", "Ponts"], ["coupes", "Coupes"], ["creneaux", "Créneaux"], ["scie", "Dents de scie"], ["boucles", "Boucles"]], def: ["boucles", "ponts", "vagues", "creneaux"] },
      { key: "taille", label: "Taille", type: "seg", options: [["tres", "Très grand (PS)"], ["grand", "Grand"], ["moyen", "Moyen"]], def: "grand" },
    ],
    render(p, { esc }) {
      const motifs = (p.motifs || []).length ? p.motifs : ["vagues"];
      const h = { tres: 20, grand: 12, moyen: 8 }[p.taille] ?? 12, W = 182;
      const pages = [];
      if (p.mode === "chemins") {
        // Chemin entre deux images : couloir clair et trait en pointillés au milieu (motifs continus seulement).
        const continus = motifs.filter((m) => !["ronds", "spirales", "verticaux", "obliques"].includes(m));
        const ms = continus.length ? continus : ["lignes"];
        const PAIRES = [["animals-rabbit", "food-carrot"], ["animals-mouse", "food-cheese"], ["animals-monkey", "food-banana"], ["animals-bear", "food-honey"], ["transport-car", "house-house"], ["animals-bee", "food-honey"], ["family-baby", "toys-teddy-bear"], ["animals-dog", "body-bone"]];
        const amp = Math.min(h, 14), hRow = amp + 22, par = Math.max(1, Math.floor(215 / hRow));
        const consigne = p.consigne === "Repasse les pointillés, puis continue seul." ? "Suis le chemin avec ton doigt, puis avec ton crayon, sans sortir de la route." : p.consigne;
        for (let i = 0; i < ms.length; i += par) {
          const lot = ms.slice(i, i + par), H = lot.length * hRow;
          let svg = `<svg viewBox="0 0 ${W} ${H}" width="${W}mm" height="${H}mm" class="ws-graph">`;
          lot.forEach((m, j) => {
            const [d1, d2] = PAIRES[(i + j) % PAIRES.length], base = j * hRow + hRow / 2 + amp / 2, t = Math.min(hRow - 4, 20);
            const d = m === "lignes" ? `M24,${base - amp / 2} L${W - 24},${base - amp / 2}` : motifPath(m, 24, W - 24, base, amp);
            svg += `<path d="${d}" fill="none" stroke="#eef0fb" stroke-width="${Math.max(7, amp * 0.55)}" stroke-linecap="round" stroke-linejoin="round"/>`;
            svg += `<path d="${d}" fill="none" stroke="#9aa3c9" stroke-width="0.7" stroke-dasharray="1.2 1.4" stroke-linecap="round"/>`;
            svg += `<image href="img/anglais/ia/${d1}.webp" x="0" y="${base - amp / 2 - t / 2}" width="${t}" height="${t}"/><image href="img/anglais/ia/${d2}.webp" x="${W - t}" y="${base - amp / 2 - t / 2}" width="${t}" height="${t}"/>`;
          });
          pages.push(page((i ? "" : entete({ ...p, consigne }, esc)) + svg + "</svg>"));
        }
        return pages;
      }
      const gap = h + 10, par = Math.max(1, Math.floor(225 / (gap * 2)));
      for (let i = 0; i < motifs.length; i += par) {
        const lot = motifs.slice(i, i + par), H = lot.length * gap * 2;
        let svg = `<svg viewBox="0 0 ${W} ${H}" width="${W}mm" height="${H}mm" class="ws-graph">`;
        lot.forEach((m, k) => {
          const b1 = k * gap * 2 + h + 4, b2 = b1 + gap;
          for (const b of [b1, b2]) svg += `<line x1="0" x2="${W}" y1="${b}" y2="${b}" stroke="#c9d3f2" stroke-width="0.3"/><line x1="0" x2="${W}" y1="${b - h}" y2="${b - h}" stroke="#e3e8f7" stroke-width="0.25"/>`;
          const sw = h >= 20 ? 1.3 : 0.9;
          svg += `<path d="${motifPath(m, 4, 40, b1, h)}" fill="none" stroke="#e0556a" stroke-width="${sw}" stroke-linecap="round"/>`;
          svg += `<path d="${motifPath(m, 44, W - 4, b1, h)}" fill="none" stroke="#9aa3c9" stroke-width="${sw * 0.7}" stroke-dasharray="1 1.2" stroke-linecap="round"/>`;
          svg += `<path d="${motifPath(m, 4, 40, b2, h)}" fill="none" stroke="#9aa3c9" stroke-width="${sw * 0.7}" stroke-dasharray="1 1.2" stroke-linecap="round"/>`;
        });
        pages.push(page((i ? "" : entete(p, esc)) + svg + "</svg>"));
      }
      return pages;
    },
  },
  {
    id: "conjugaison", cat: "francais", niveaux: ["CE1", "CE2", "CM1", "CM2"], nom: "Tableaux de conjugaison", icone: picto("book-open"), couleur: "#cfe6ff", desc: "Tableaux vierges à compléter", aleatoire: false,
    params: [
      { key: "titre", label: "Titre", type: "text", def: "Conjugaison" },
      { key: "consigne", label: "Consigne", type: "text", def: "Complète les tableaux de conjugaison." },
      { key: "verbes", label: "Verbes (séparés par des virgules)", type: "text", def: "chanter, finir, être, avoir, aller, prendre" },
      { key: "temps", label: "Temps", type: "select", options: [["Présent", "Présent"], ["Imparfait", "Imparfait"], ["Futur", "Futur"], ["Passé composé", "Passé composé"], ["Passé simple", "Passé simple"]], def: "Présent" },
    ],
    render(p, { esc }) {
      const verbes = String(p.verbes).split(",").map((s) => s.trim()).filter(Boolean).slice(0, 8);
      const pron = ["je", "tu", "il, elle, on", "nous", "vous", "ils, elles"];
      return [page(entete(p, esc) + `<div class="ws-conj">${verbes.map((v) => `
        <div class="ws-conj-box"><div class="ws-conj-head"><b>${esc(v)}</b><span>${esc(p.temps)}</span></div>
        ${pron.map((x) => `<div class="ws-conj-row"><span>${x}</span><i></i></div>`).join("")}</div>`).join("")}</div>`)];
    },
  },
  {
    id: "etiquettes", cat: "gestion", cursive: true, nom: "Étiquettes prénoms", icone: picto("tag"), couleur: "#c9ecd4", desc: "Pour les tables, casiers, porte-manteaux", aleatoire: false,
    change: (p, k) => k === "cursive", // montre ou masque le choix des majuscules
    params: [
      { key: "source", label: "Prénoms", type: "seg", options: [["classe", "Mes élèves"], ["liste", "Liste ci-dessous"]], def: "classe" },
      { key: "liste", label: "Liste (un prénom par ligne)", type: "textarea", def: "" },
      { key: "theme", label: "Couleurs", type: "seg", options: [["arcenciel", "Arc-en-ciel"], ["doux", "Pastel"], ["sobre", "Sobre"]], def: "arcenciel" },
      { key: "deco", label: "Décoration", type: "select", options: [["", "Aucune"], ["⭐", "Étoiles"], ["🍎", "Pommes"], ["🌸", "Fleurs"], ["🦋", "Papillons"], ["🚀", "Fusées"], ["🌈", "Arcs-en-ciel"]], def: "⭐" },
      { key: "casse", label: "Prénom", type: "seg", options: [["tel", "Tel qu'écrit"], ["capitales", "En capitales"]], def: "tel" },
      { key: "script", label: "Ajouter le prénom en script (maternelle)", type: "toggle", def: false },
      { key: "cursive", label: "Ajouter le prénom en cursive", type: "toggle", def: true },
      { ...MAJ_CURSIVE, def: "cursives", si: (p) => p.cursive },
      { key: "photo", label: "Cadre pour coller une photo (maternelle)", type: "toggle", def: false },
      { key: "format", label: "Format", type: "seg", options: [["2", "Grandes (2 par ligne)"], ["3", "Petites (3 par ligne)"]], def: "2" },
    ],
    render(p, { esc, eleves }) {
      const noms = p.source === "classe" ? eleves.map((e) => e.prenom) : String(p.liste).split("\n").map((s) => s.trim()).filter(Boolean);
      if (!noms.length) return [page(`<div class="ws-empty">Aucun prénom. Ajoute tes élèves dans « Mes élèves » ou choisis « Liste ci-dessous ».</div>`)];
      const pal = { arcenciel: ["#ffb3c1", "#ffd6a5", "#fdffb6", "#caffbf", "#9bf6ff", "#bdb2ff"], doux: ["#d9c8ff", "#bfe3ff", "#ffc8de", "#d4f5b0", "#ffe6a3"], sobre: ["#e5e7eb"] }[p.theme];
      const cols = +p.format, rows = cols === 2 ? 7 : 9, per = cols * rows;
      const pages = [];
      for (let i = 0; i < noms.length; i += per) {
        pages.push(page(`<div class="ws-labels cols${cols}">${noms.slice(i, i + per).map((n, k) => `
          <div class="ws-label ${p.photo ? "photo" : ""} ${p.script && p.cursive ? "trois" : ""}" style="--lc:${pal[(i + k) % pal.length]}">${p.photo ? `<span class="ws-photo">photo</span>` : p.deco ? `<span class="ws-deco">${illu(p.deco)}</span>` : ""}
            <div><div class="ws-label-name">${esc(p.casse === "capitales" ? n.toLocaleUpperCase("fr-FR") : n)}</div>${p.script ? `<div class="ws-label-scr">${esc(n)}</div>` : ""}${p.cursive ? `<div class="ws-label-cur" style="font-family:'${policeCursive(p.maj)}',cursive">${esc(typoCursive(n))}</div>` : ""}</div>
            ${p.deco ? `<span class="ws-deco">${illu(p.deco)}</span>` : ""}</div>`).join("")}</div>`, "labels"));
      }
      return pages;
    },
  },
  GEN_PB,
  {
    id: "dictee-nombres", cat: "maths", niveaux: ELEM, nom: "Dictée de nombres", icone: picto("hash"), couleur: "#cfe6ff", desc: "Fiche élève et liste en lettres pour l'enseignant", aleatoire: true,
    params: [
      { key: "titre", label: "Titre", type: "text", def: "Dictée de nombres" },
      { key: "mode", label: "Exercice", type: "seg", options: [["dictee", "Dictée : écrire en chiffres"], ["lettres", "Écrire en lettres"]], def: "dictee" },
      { key: "plage", label: "Nombres", type: "select", options: [["100", "De 0 à 100"], ["1000", "De 0 à 1 000"], ["10000", "De 0 à 10 000"], ["1000000", "Jusqu'à 999 999"]], def: "100" },
      { key: "n", label: "Nombre de nombres", type: "seg", options: [["10", "10"], ["15", "15"], ["20", "20"]], def: "10" },
      { key: "ortho", label: "Orthographe", type: "seg", options: [["rect", "Rectifiée (traits d'union partout)"], ["trad", "Traditionnelle"]], def: "rect" },
      { key: "corrige", label: "Afficher le corrigé", type: "toggle", def: false },
    ],
    render(p, { rnd, esc }) {
      const max = +p.plage, rect = p.ortho === "rect";
      const vus = new Set(), nb = [];
      while (nb.length < +p.n && vus.size < max) {
        // On mélange les tailles de nombres pour ne pas avoir que des grands nombres
        const chiffres = String(max).length - 1, ordre = Math.pow(10, ri(rnd, Math.max(1, chiffres - 2), chiffres));
        const x = ri(rnd, 0, Math.min(max, ordre) - (max === 1000000 ? 1 : 0));
        if (!vus.has(x)) { vus.add(x); nb.push(x); }
      }
      const fmt = (x) => x.toLocaleString("fr-FR");
      const dictee = p.mode === "dictee";
      const consigne = dictee ? "Écris en chiffres les nombres dictés." : "Écris ces nombres en lettres.";
      const eleve = page(entete({ ...p, consigne }, esc) + `<ol class="ws-dn ${dictee ? "" : "lettres"}">${nb.map((x) => `<li>${dictee ? `<b class="ws-ans">${p.corrige ? fmt(x) : ""}</b>` : `<b class="ws-dn-n">${fmt(x)}</b><i class="ws-dots">${p.corrige ? `<span class="ws-pb-key">${enLettres(x, rect)}</span>` : ""}</i>`}</li>`).join("")}</ol>`);
      if (!dictee) return [eleve];
      const prof = page(`<h1 class="ws-title">${esc(p.titre)} <small class="ws-key">Pour l'enseignant</small></h1>
        <p class="ws-consigne">Orthographe ${rect ? "rectifiée de 1990 (traits d'union entre tous les mots)" : "traditionnelle"}.</p>
        <ol class="ws-dn prof">${nb.map((x) => `<li><b>${fmt(x)}</b><span>${enLettres(x, rect)}</span></li>`).join("")}</ol>`);
      return [eleve, prof];
    },
  },
  {
    id: "fiche-lecture", cat: "francais", niveaux: ELEM, nom: "Fiche de lecture", icone: picto("library"), couleur: "#d7ccff", desc: "Pour garder la trace d'un livre lu", aleatoire: false,
    params: [
      { key: "titre", label: "Titre de la fiche", type: "text", def: "Ma fiche de lecture" },
      { key: "niveau", label: "Version", type: "seg", options: [["c2", "Cycle 2 (simple)"], ["c3", "Cycle 3"]], def: "c2" },
      { key: "livre", label: "Titre du livre (facultatif, sinon à remplir)", type: "text", def: "" },
      { key: "auteur", label: "Auteur (facultatif)", type: "text", def: "" },
      { key: "dessin", label: "Cadre pour dessiner", type: "toggle", def: true },
    ],
    render(p, { esc }) {
      const c3 = p.niveau === "c3";
      const champ = (lab, val) => `<div class="ws-fl-row"><span>${lab} :</span><i class="ws-dots">${val ? `<b class="ws-fl-val">${esc(val)}</b>` : ""}</i></div>`;
      const lignes = (n) => `<div class="ws-fl-lines">${Array.from({ length: n }, () => `<i></i>`).join("")}</div>`;
      const genres = c3 ? ["Roman", "Album", "Bande dessinée", "Conte", "Documentaire", "Poésie", "Théâtre"] : ["Album", "Bande dessinée", "Conte", "Documentaire", "Poésie"];
      return [page(`
        <div class="ws-head"><span>Prénom : <i class="ws-dots"></i></span><span>Date : <i class="ws-dots short"></i></span></div>
        <h1 class="ws-title">${esc(p.titre)}</h1>
        <div class="ws-fl ${c3 ? "fl-c3" : "fl-c2"}">
          <div class="ws-fl-id">
            ${champ("Titre", p.livre)}${champ("Auteur", p.auteur)}${c3 ? champ("Illustrateur", "") + champ("Éditeur", "") : ""}
            <div class="ws-fl-row"><span>C'est :</span><span class="ws-fl-genres">${genres.map((g) => `<span>${picto("square")} ${g}</span>`).join("")}</span></div>
          </div>
          <h3>${c3 ? "Les personnages principaux" : "Les personnages"}</h3>${lignes(c3 ? 2 : 2)}
          <h3>${c3 ? "Résume l'histoire en quelques phrases" : "Ce qui se passe dans l'histoire"}</h3>${lignes(c3 ? 5 : 3)}
          ${c3 ? `<h3>Mon passage préféré, et pourquoi</h3>${lignes(3)}` : ""}
          ${p.dessin ? `<h3>${c3 ? "J'illustre un moment de l'histoire" : "Je dessine mon moment préféré"}</h3><div class="ws-fl-draw ${c3 ? "small" : ""}"></div>` : ""}
          <h3>Mon avis</h3>
          <div class="ws-fl-avis">${c3 ? "☆ ☆ ☆ ☆ ☆" : "<span>" + picto("laugh") + "</span><span>" + picto("smile") + "</span><span>" + picto("meh") + "</span><span>" + picto("frown") + "</span>"}</div>
          ${c3 ? lignes(2) : ""}
        </div>`)];
    },
  },
  {
    id: "mots-meles", cat: "francais", niveaux: ELEM, college: true, nom: "Mots mêlés", icone: picto("search"), couleur: "#c9ecd4", desc: "Grille générée avec tes mots", aleatoire: true,
    params: [
      { key: "titre", label: "Titre", type: "text", def: "Mots mêlés" },
      { key: "consigne", label: "Consigne", type: "text", def: "Retrouve et entoure les mots cachés dans la grille." },
      { key: "mots", label: "Mots à cacher (un par ligne ou séparés par des virgules)", type: "textarea", def: "soleil, nuage, pluie, neige, orage, vent, arc-en-ciel, brouillard" },
      { key: "taille", label: "Taille de la grille", type: "seg", options: [["8", "8 × 8"], ["10", "10 × 10"], ["12", "12 × 12"], ["15", "15 × 15"]], def: "12" },
      { key: "niveau", label: "Sens des mots", type: "seg", options: [["facile", "→ et ↓"], ["moyen", "+ diagonales"], ["difficile", "+ à l'envers"]], def: "facile" },
      { key: "corrige", label: "Afficher le corrigé", type: "toggle", def: false },
    ],
    render(p, { rnd, esc }) {
      const n = +p.taille;
      const { grille, places, rejetes } = grilleMotsMeles(String(p.mots).split(/[\n,;]/), n, p.niveau, rnd);
      const sol = new Set(p.corrige ? places.flatMap((x) => x.cells.map(([r, c]) => `${r},${c}`)) : []);
      return [page(entete(p, esc) + `
        <div class="ws-mm" style="--n:${n}">${grille.map((row, r) => row.map((l, c) => `<span class="${sol.has(`${r},${c}`) ? "on" : ""}">${l}</span>`).join("")).join("")}</div>
        <ul class="ws-mm-list">${places.map((x) => `<li>${picto("square")} ${esc(x.mot)}</li>`).join("")}</ul>
        ${rejetes.length ? `<p class="ws-empty no-print">Non placés (trop longs pour la grille ?) : ${rejetes.map(esc).join(", ")}</p>` : ""}`)];
    },
  },
  {
    // Les mêmes images que les flashcards d'English games, pour avoir les mêmes sur papier.
    id: "anglais-cartes", cat: "anglais", nom: "Cartes d'anglais", couleur: "#cfe6ff", desc: "Les images des flashcards, à afficher ou à découper", aleatoire: false,
    params: [
      { key: "theme", label: "Thème", type: "select", options: Object.entries(THEMES).map(([k, v]) => [k, v.nom]), def: "animals" },
      { key: "mots", label: "Mots", type: "multi", options: (p) => THEMES[p.theme].items.map(([m]) => [m, m]), def: [], toutRien: true },
      { key: "taille", label: "Taille des cartes (feuille A4)", type: "seg", options: [["1", "Affiche (1 par page)"], ["2", "Grande (2)"], ["4", "Moyenne (4)"], ["9", "Petite (9)"], ["16", "Mini (16)"]], def: "4" },
      { key: "texte", label: "Le mot anglais", type: "seg", options: [["dessous", "Sous l'image"], ["sans", "Sans le mot"], ["etiquettes", "Sans, et étiquettes-mots à part"]], def: "dessous" },
      { key: "coupe", label: "Pointillés pour découper", type: "toggle", def: true },
    ],
    // Thème changé (ou réglages anciens) : on repart de tous les mots du thème.
    change(p, k) {
      if (!THEMES[p.theme]) p.theme = "animals";
      const ws = THEMES[p.theme].items.map(([m]) => m);
      if (k === "theme" || !Array.isArray(p.mots) || !p.mots.some((m) => ws.includes(m))) { p.mots = ws; return true; }
      if (!k) p.mots = p.mots.filter((m) => ws.includes(m));
      return false;
    },
    render(p, { esc }) {
      const th = THEMES[p.theme] ?? THEMES.animals;
      const its = th.items.filter(([m]) => p.mots.includes(m));
      if (!its.length) return [page(`<div class="ws-empty">Aucun mot choisi. Touche les mots à imprimer, ou « Tous ».</div>`)];
      const n = +p.taille, cls = `ws-en n${n} ${p.coupe ? "coupe" : ""}`;
      const carte = (it, motSeul = false) => motSeul
        ? `<div class="ws-en-c seul"><div class="ws-en-mot">${esc(it[0])}</div></div>`
        : `<div class="ws-en-c"><div class="ws-en-img">${imageHTML(it, "", false)}</div>${p.texte === "dessous" ? `<div class="ws-en-mot">${esc(it[0])}</div>` : ""}</div>`;
      const pages = [];
      const remplir = (motSeul) => { for (let i = 0; i < its.length; i += n) pages.push(page(`<div class="${cls}">${its.slice(i, i + n).map((it) => carte(it, motSeul)).join("")}</div>`, "en-cartes")); };
      remplir(false);
      if (p.texte === "etiquettes") remplir(true);
      return pages;
    },
  },
  ...GEN_MAT,
  ...GEN_EXOS_MAT,
  ...GEN_MAGIQUE,
  ...GEN_ECRIRE,
  ...GEN_COLORIAGES,
  ...GEN_PLUS,
  ...GEN_JEUX,
  ...GEN_ANGLAIS,
  ...GEN_DECOUVRIR,
  ...GEN_AUTRES,
  ...GEN_DECOUPAGE,
  ...GEN_PATRONS,
];

// Générateur pseudo-aléatoire à graine (même série tant qu'on ne demande pas « Nouvelle série »)
export function seeded(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
