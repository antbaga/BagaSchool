// Modèles « À imprimer » ajoutés en v0.97 : numération, fractions, mesures et conversions, feuilles lignées et quadrillées,
// liste de classe à cocher, « J'ai… qui a ? », carte muette.
// Même contrat que les autres générateurs (imprimer.js) : { id, nom, couleur, desc, cat, niveaux, aleatoire, params, render(p, ctx) -> [pages] }.
// Un réglage peut porter si(p) : il n'est montré que quand il sert (viewGenerateur, app.js).
// Les fiches d'exercices sont découpées en blocs non sécables, rangés sur autant de pages A4 que nécessaire (paginer).

import { THEMES, imageHTML } from "./anglais.js";
import { DEPTS, REGIONS18, TRAITS_REGIONS } from "./data/decouvrir/geo-departements.js";
import { ZONES, FRANCE, LACS } from "./data/decouvrir/geo-relief.js";
import { TRACES_FLEUVES, VILLES } from "./data/decouvrir/geo-fleuves.js";
import { RELIEF, FLEUVES, MERS } from "./data/decouvrir/geo-infos.js";
import { CARTE, CONT_D, FLEUVES_D } from "./data/decouvrir/monde-carte.js";
import { CONTINENTS } from "./data/decouvrir/monde-infos.js";
import { CONT_FICHE, OCEANS, LIMITE_EU_AS, LIGNES, FLEUVES as FLEUVES_MONDE, MASSIFS } from "./data/decouvrir/monde-physique.js";

const ELEM = ["CP", "CE1", "CE2", "CM1", "CM2"];
const ri = (rnd, a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = (rnd, a) => a[Math.floor(rnd() * a.length)];
const melange = (a, rnd) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const lignes = (t) => String(t ?? "").split("\n").map((s) => s.trim()).filter(Boolean);
const fmt = (v, d = 0) => v.toLocaleString("fr-FR", { minimumFractionDigits: d, maximumFractionDigits: d });
const fmtV = (v) => v.toLocaleString("fr-FR", { maximumFractionDigits: 6 });
const NIV_ORDRE = ["CP", "CE1", "CE2", "CM1", "CM2"];

// ---------- mise en page commune ----------
export const tete = (titre, esc, corrige = false, prenom = true) => `
  ${prenom ? `<div class="ws-head"><span>Prénom : <i class="ws-dots"></i></span><span>Date : <i class="ws-dots short"></i></span></div>` : ""}
  <h1 class="ws-title">${esc(titre)}${corrige ? ` <small class="ws-key">Corrigé</small>` : ""}</h1>`;
const section = (num, consigne, corps, cls = "") => `<section class="wx-sec ${cls}"><p class="ws-consigne"><b class="ws-num">${num}</b> ${consigne}</p>${corps}</section>`;
const vide = (msg) => [`<div class="page"><div class="ws-empty">${msg}</div></div>`];

// Range des blocs (chacun un seul élément racine, non sécable) sur des feuilles A4 : mesure réelle dans le document.
export function paginer(blocs, { cls = "", debut = "", suite = "" } = {}) {
  const box = document.createElement("div");
  box.style.cssText = "position:fixed;left:-10000px;top:0;visibility:hidden;pointer-events:none";
  document.body.append(box);
  const pages = [];
  let cur, n = 0;
  const nouvelle = (premiere) => { box.innerHTML = `<div class="page ${cls}">${premiere ? debut : suite}</div>`; cur = box.firstElementChild; n = 0; };
  nouvelle(true);
  for (const b of blocs) {
    cur.insertAdjacentHTML("beforeend", b);
    if (n > 0 && cur.scrollHeight > cur.clientHeight + 1) {
      cur.lastElementChild.remove(); pages.push(cur.outerHTML);
      nouvelle(false); cur.insertAdjacentHTML("beforeend", b);
    }
    n++;
  }
  pages.push(cur.outerHTML);
  box.remove();
  return pages;
}

// Fractions écrites en colonne. vide : cases à remplir.
const frac = (a, b, cls = "") => `<span class="fr ${cls}"><i>${a}</i><i>${b}</i></span>`;
const fracVide = (b = "") => `<span class="fr vide"><i></i><i class="${b === "" ? "" : "plein"}">${b}</i></span>`;
// Réponse : trait à compléter, ou la réponse en rouge (corrigé).
export const rep = (corrige, txt, cls = "") => `<b class="wx-r ${cls}">${corrige ? txt : ""}</b>`;
export const rond = (corrige, s) => `<b class="wx-rond">${corrige ? s : ""}</b>`;
const cmp = (a, b) => (Math.abs(a - b) < 1e-9 ? "=" : a < b ? "<" : ">");
export const liste = (items, cols = 2, cls = "") => `<ol class="wx-items wx-c${cols} ${cls}">${items.map((x) => `<li>${x}</li>`).join("")}</ol>`;

// =====================================================================
// NUMÉRATION
// =====================================================================
const RANGS = ["unités", "dizaines", "centaines", "milliers", "dizaines de mille", "centaines de mille", "millions", "dizaines de millions", "centaines de millions"];
const RANGS_UN = ["unité", "dizaine", "centaine", "millier", "dizaine de mille", "centaine de mille", "million", "dizaine de millions", "centaine de millions"];
const DIX = ["dixièmes", "centièmes", "millièmes"], DIX_UN = ["dixième", "centième", "millième"];
// Nombre tiré au hasard : partie entière e (chaîne) et décimales f (chaîne, dernier chiffre non nul).
function nombre(rnd, max, d, len = null) {
  const L = String(max - 1).length;
  len ??= rnd() < 0.75 ? L : ri(rnd, Math.max(1, L - 2), L);
  let e = String(ri(rnd, 1, 9));
  for (let i = 1; i < len; i++) e += rnd() < 0.2 ? "0" : String(ri(rnd, 0, 9));
  if (d && len === 1 && rnd() < 0.2) e = "0";
  let f = "";
  for (let i = 0; i < d; i++) f += String(i === d - 1 ? ri(rnd, 1, 9) : ri(rnd, 0, 9));
  return mk(e, f);
}
const mk = (e, f = "") => ({ e: String(+e), f, v: +(String(+e) + (f ? "." + f : "")) });
const ecrire = (n) => fmt(+n.e) + (n.f ? "," + n.f : "");
// Variante proche (même taille, un chiffre changé) pour comparer et ranger.
function voisin(rnd, n) {
  const ch = (n.e + n.f).split(""), lim = n.e.length;
  for (let essai = 0; essai < 20; essai++) {
    const c = [...ch], i = ri(rnd, 0, c.length - 1), x = String(ri(rnd, i === 0 ? 1 : 0, 9));
    if (x === c[i]) continue;
    c[i] = x;
    let f = c.slice(lim).join("");
    if (f && f.endsWith("0")) continue;
    const m = mk(c.slice(0, lim).join(""), f);
    if (m.v !== n.v) return m;
  }
  return mk(String(+n.e + 1), n.f);
}
const termesDecomp = (n) => {
  const t = [];
  n.e.split("").forEach((c, i) => { if (c !== "0") t.push(fmt(+c * 10 ** (n.e.length - 1 - i))); });
  n.f.split("").forEach((c, i) => { if (c !== "0") t.push(frac(c, fmt(10 ** (i + 1)))); });
  return t.length ? t.join(" + ") : "0";
};
const unRang = (k, c) => `${c} ${+c > 1 ? RANGS[k] : RANGS_UN[k]}`;
const unDix = (k, c) => `${c} ${+c > 1 ? DIX[k] : DIX_UN[k]}`;

const NUM_EXOS = [
  ["decomposer", "Décomposer"], ["recomposer", "Recomposer"], ["tableau", "Tableau de numération"], ["valeur", "Chiffre des… nombre de…"],
  ["comparer", "Comparer"], ["ranger", "Ranger"], ["encadrer", "Encadrer"], ["suites", "Suites de nombres"],
];
function exoNumeration(id, rnd, p, corrige) {
  const max = +p.max, d = +p.decimales, n = +p.n;
  const maxE = d ? Math.min(max, 10000) : max;
  const nb = () => nombre(rnd, maxE, d);
  if (id === "decomposer") {
    const L = String(maxE - 1).length, xs = Array.from({ length: n }, () => nombre(rnd, maxE, d, ri(rnd, Math.max(2, L - 1), L))), long = maxE > 10000 || d > 0;
    return [d ? "Décompose chaque nombre (partie entière, puis dixièmes, centièmes…)." : "Décompose chaque nombre comme dans l'exemple : 352 = 300 + 50 + 2.",
      liste(xs.map((x) => `<span>${ecrire(x)} =</span>${rep(corrige, termesDecomp(x), "large")}`), long ? 1 : 2)];
  }
  if (id === "recomposer") {
    const xs = Array.from({ length: n }, nb);
    return ["Écris le nombre en chiffres.", liste(xs.map((x) => {
      const t = [];
      x.e.split("").forEach((c, i) => { if (c !== "0") t.push(unRang(x.e.length - 1 - i, c)); });
      x.f.split("").forEach((c, i) => { if (c !== "0") t.push(unDix(i, c)); });
      return `<span>${melange(t, rnd).join(" + ")} =</span>${rep(corrige, ecrire(x))}`;
    }), 1)];
  }
  if (id === "tableau") {
    const L = String(maxE - 1).length, xs = Array.from({ length: Math.min(n, 8) }, () => nombre(rnd, maxE, d, ri(rnd, Math.max(1, L - 1), L)));
    const classes = [["unités simples", 0], ["mille", 3], ["millions", 6]].filter(([, k]) => k < L).reverse();
    const head1 = classes.map(([nom, k]) => `<th colspan="${Math.min(3, L - k)}">${k === 0 ? "Unités" : nom === "mille" ? "Milliers" : "Millions"}</th>`).join("") + (d ? `<th colspan="${d}" class="dec">Partie décimale</th>` : "");
    const ab = ["u", "d", "c"];
    const cols = [...Array.from({ length: L }, (_, i) => L - 1 - i), ...Array.from({ length: d }, (_, i) => -(i + 1))];
    const head2 = cols.map((k) => k >= 0 ? `<th class="${k % 3 === 0 && k ? "sep" : ""}${k === 0 && d ? " virg" : ""}">${ab[k % 3]}</th>` : `<th class="dec">${["dixièmes", "centièmes", "millièmes"][-k - 1]}</th>`).join("");
    const ligne = (x) => `<tr><td class="nb">${ecrire(x)}</td>${cols.map((k) => {
      const c = k >= 0 ? (k < x.e.length ? x.e[x.e.length - 1 - k] : "") : x.f[-k - 1] ?? "";
      return `<td class="${k % 3 === 0 && k > 0 ? "sep" : ""}${k === 0 && d ? " virg" : ""}${k < 0 ? " dec" : ""}">${corrige ? c : ""}</td>`;
    }).join("")}</tr>`;
    return ["Écris chaque nombre dans le tableau, un chiffre par case.",
      `<table class="wx-tnum"><thead><tr><th rowspan="2" class="nb">Nombre</th>${head1}</tr><tr>${head2}</tr></thead><tbody>${xs.map(ligne).join("")}</tbody></table>`];
  }
  if (id === "valeur") {
    const xs = Array.from({ length: n }, () => { const L = String(maxE - 1).length; return nombre(rnd, maxE, d, Math.max(2, L)); });
    return ["Réponds pour chaque nombre.", liste(xs.map((x) => {
      const k = ri(rnd, d && rnd() < 0.4 ? -1 : 0, Math.min(x.e.length - 1, 8));
      if (k < 0) { const j = ri(rnd, 0, d - 1); return `<span>Dans <b>${ecrire(x)}</b>, le chiffre des ${DIX[j]} :</span>${rep(corrige, x.f[j], "court")}`; }
      const chiffre = rnd() < 0.5 || k === 0;
      if (chiffre) return `<span>Dans <b>${ecrire(x)}</b>, le chiffre des ${RANGS[k]} :</span>${rep(corrige, x.e[x.e.length - 1 - k], "court")}`;
      const nbDe = Math.floor(+x.e / 10 ** k);
      return `<span>Dans <b>${ecrire(x)}</b>, le nombre de ${RANGS[k]} :</span>${rep(corrige, fmt(nbDe), "moyen")}`;
    }), 1)];
  }
  if (id === "comparer") {
    const items = Array.from({ length: n }, () => {
      const a = nb();
      let b = rnd() < 0.85 ? voisin(rnd, a) : nb();
      if (d && rnd() < 0.35) { // piège classique : 3,5 et 3,45
        const f = a.f.length > 1 ? a.f.slice(0, -1) : a.f + String(ri(rnd, 1, 9));
        b = mk(a.e, f.replace(/0+$/, "") || "");
      }
      if (b.v === a.v) b = voisin(rnd, a);
      return rnd() < 0.5 ? [a, b] : [b, a];
    });
    return ["Complète avec &lt;, &gt; ou =.", liste(items.map(([a, b]) => `<span class="wx-cmp">${ecrire(a)} ${rond(corrige, cmp(a.v, b.v))} ${ecrire(b)}</span>`), 2, "centre")];
  }
  if (id === "ranger") {
    const k = Math.max(4, Math.min(6, n));
    const serie = () => {
      const L = String(maxE - 1).length, base = nombre(rnd, maxE, d, Math.max(1, L)), s = [base];
      for (let i = 0; s.length < k && i < 100; i++) { const v = rnd() < 0.75 ? voisin(rnd, pick(rnd, s)) : nombre(rnd, maxE, d, Math.max(1, L - (rnd() < 0.3 ? 1 : 0))); if (!s.some((x) => x.v === v.v)) s.push(v); }
      return melange(s, rnd);
    };
    const s1 = serie(), s2 = serie();
    const bloc = (s, sens) => {
      const tri = [...s].sort((a, b) => (sens === "<" ? a.v - b.v : b.v - a.v));
      return `<div class="wx-ranger"><p class="wx-serie">${s.map(ecrire).join(" ; ")}</p><p class="wx-sens">${sens === "<" ? "Du plus petit au plus grand" : "Du plus grand au plus petit"}</p>
        <div class="wx-cases">${tri.map((x, i) => `${i ? `<span>${sens}</span>` : ""}<b class="wx-case">${corrige ? ecrire(x) : ""}</b>`).join("")}</div></div>`;
    };
    return ["Range les nombres.", bloc(s1, "<") + bloc(s2, ">")];
  }
  if (id === "encadrer") {
    const items = [];
    for (let essai = 0; items.length < n && essai < 200; essai++) {
      const x = nb(), choix = [];
      for (let k = 1; 10 ** k <= Math.max(10, x.v) && k <= 6; k++) if (10 ** k < maxE) choix.push(10 ** k);
      if (d) choix.push(1, ...(d > 1 ? [0.1] : []));
      if (!choix.length) continue;
      const pas = pick(rnd, choix), bas = Math.floor(x.v / pas + 1e-9) * pas;
      if (Math.abs(bas - x.v) < 1e-9) continue;
      const nomPas = { 1: "à l'unité", 0.1: "au dixième", 10: "à la dizaine", 100: "à la centaine", 1000: "au millier", 10000: "à la dizaine de mille", 100000: "à la centaine de mille", 1000000: "au million" }[pas];
      items.push(`${rep(corrige, fmtV(+bas.toFixed(3)), "moyen")} <span>&lt; ${ecrire(x)} &lt;</span> ${rep(corrige, fmtV(+(bas + pas).toFixed(3)), "moyen")} <small>${nomPas}</small>`);
    }
    return ["Encadre chaque nombre.", liste(items, 1, "encadrer")];
  }
  if (id === "suites") {
    const pasPossibles = d ? [0.1, 0.5, 1, 0.01].slice(0, d + 2) : [1, 2, 5, 10, 100, 1000, 10000].filter((x) => x * 20 < maxE);
    const items = Array.from({ length: Math.min(n, 8) }, () => {
      const pas = pick(rnd, pasPossibles.length ? pasPossibles : [1]), desc = rnd() < 0.3, len = 7;
      let v0 = ri(rnd, 0, Math.max(1, Math.floor((Math.min(maxE, 1e7) - pas * len) / pas))) * pas;
      if (pas < 1) v0 = ri(rnd, 0, 50) + ri(rnd, 0, 9) * pas;
      const vals = Array.from({ length: len }, (_, i) => +(v0 + (desc ? (len - 1 - i) : i) * pas).toFixed(2));
      const trous = new Set(melange([...Array(len).keys()].slice(1), rnd).slice(0, 3));
      return `<span class="wx-suite">${vals.map((v, i) => trous.has(i) ? `<b class="wx-case">${corrige ? fmtV(v) : ""}</b>` : `<span>${fmtV(v)}</span>`).join("")}</span>`;
    });
    return ["Complète les suites de nombres.", liste(items, 1)];
  }
  return null;
}

// =====================================================================
// FRACTIONS
// =====================================================================
const GRILLE_FR = { 2: [1, 2], 3: [1, 3], 4: [2, 2], 5: [1, 5], 6: [2, 3], 8: [2, 4], 10: [2, 5], 12: [3, 4] };
const COUL = "#ffb3c1";
// Une ou plusieurs unités partagées en d parts, k parts coloriées (k peut dépasser d).
function forme(type, d, k, colorie, mm = 22) {
  const unites = Math.max(1, Math.ceil(k / d));
  const svgs = [];
  for (let u = 0; u < unites; u++) {
    const c = colorie ? Math.max(0, Math.min(d, k - u * d)) : 0;
    let s = "";
    if (type === "disque") {
      if (d === 1) s = `<circle r="12" fill="${c ? COUL : "#fff"}" stroke="#3b3355" stroke-width=".5"/>`;
      else for (let i = 0; i < d; i++) {
        const a0 = (i / d) * 2 * Math.PI - Math.PI / 2, a1 = ((i + 1) / d) * 2 * Math.PI - Math.PI / 2;
        s += `<path d="M0,0 L${(12 * Math.cos(a0)).toFixed(2)},${(12 * Math.sin(a0)).toFixed(2)} A12,12 0 ${a1 - a0 > Math.PI ? 1 : 0},1 ${(12 * Math.cos(a1)).toFixed(2)},${(12 * Math.sin(a1)).toFixed(2)} Z" fill="${i < c ? COUL : "#fff"}" stroke="#3b3355" stroke-width=".5" stroke-linejoin="round"/>`;
      }
      svgs.push(`<svg viewBox="-13 -13 26 26" width="${mm}mm" height="${mm}mm">${s}</svg>`);
    } else {
      const [r, co] = type === "bande" ? [1, d] : GRILLE_FR[d] ?? [1, d];
      const W = type === "bande" ? Math.max(30, d * 4) : co * 7, H = type === "bande" ? 8 : r * 7;
      for (let i = 0; i < d; i++) {
        const x = (i % co) * (W / co), y = Math.floor(i / co) * (H / r);
        s += `<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${(W / co).toFixed(2)}" height="${(H / r).toFixed(2)}" fill="${i < c ? COUL : "#fff"}" stroke="#3b3355" stroke-width=".4"/>`;
      }
      const echelle = type === "bande" ? (mm * 1.6) / W : mm / Math.max(W, H);
      svgs.push(`<svg viewBox="-.5 -.5 ${W + 1} ${H + 1}" width="${((W + 1) * echelle).toFixed(1)}mm" height="${((H + 1) * echelle).toFixed(1)}mm">${s}</svg>`);
    }
  }
  return `<span class="wx-formes">${svgs.join("")}</span>`;
}
const FR_EXOS = [
  ["colorier", "Colorier"], ["lire", "Écrire la fraction"], ["droite", "Droite graduée"], ["comparer1", "Comparer à 1"],
  ["comparer", "Comparer deux fractions"], ["entier", "Partie entière"], ["decimales", "Fractions décimales"],
];
function exoFractions(id, rnd, p, corrige) {
  const dens = (p.dens.length ? p.dens : ["2", "4"]).map(Number), n = +p.n, sup = !!p.sup1;
  const typeForme = (d) => p.formes === "mix" ? pick(rnd, d > 8 ? ["rect", "bande"] : ["disque", "rect", "bande"]) : p.formes === "disque" && d > 12 ? "rect" : p.formes;
  const tire = (permetSup = sup) => { const d = pick(rnd, dens); return [ri(rnd, 1, permetSup ? Math.min(3 * d - 1, d * 2 + d - 1) : d - 1 || 1), d]; };
  if (id === "colorier" || id === "lire") {
    const vus = new Set(), items = [];
    for (let essai = 0; items.length < n && essai < 100; essai++) {
      const [a, b] = tire(); if (a === 0 || vus.has(a + "/" + b)) continue; vus.add(a + "/" + b);
      const t = typeForme(b);
      items.push(id === "colorier"
        ? `${forme(t, b, a, corrige)}<span class="wx-frl">${frac(a, b)}</span>`
        : `${forme(t, b, a, true)}<span class="wx-frl">${corrige ? frac(a, b, "rouge") : fracVide()}</span>`);
    }
    return [id === "colorier" ? "Colorie la fraction indiquée." : "Écris la fraction coloriée.", `<div class="wx-grid fr">${items.map((x) => `<div class="wx-case-fr">${x}</div>`).join("")}</div>`];
  }
  if (id === "droite") {
    const nl = Math.max(2, Math.ceil(n / 2)), out = [];
    let L = 0;
    for (let i = 0; i < nl; i++) {
      const d = pick(rnd, dens.filter((x) => x <= 12).length ? dens.filter((x) => x <= 12) : [4]), U = sup ? (d <= 4 ? 3 : 2) : 1, N = d * U, W = 176;
      const x = (k) => 6 + (k * (W - 14)) / N;
      const picks = melange([...Array(N).keys()].slice(1).filter((k) => k % d), rnd).slice(0, Math.min(3, N - U)).sort((a, b) => a - b);
      let s = `<svg viewBox="0 0 ${W} 24" width="${W}mm" height="24mm"><line x1="2" x2="${W - 2}" y1="13" y2="13" stroke="#3b3355" stroke-width=".6"/>`;
      for (let k = 0; k <= N; k++) {
        const ent = k % d === 0;
        s += `<line x1="${x(k)}" x2="${x(k)}" y1="${13 - (ent ? 3.5 : 2)}" y2="${13 + (ent ? 3.5 : 2)}" stroke="#3b3355" stroke-width="${ent ? 0.6 : 0.35}"/>`;
        if (ent) s += `<text x="${x(k)}" y="22" font-size="4" font-weight="800" text-anchor="middle" fill="#3b3355">${k / d}</text>`;
      }
      const noms = picks.map(() => "ABCDEFGHJKLMNPRSTUVWXYZ"[L++ % 23]);
      picks.forEach((k, j) => { s += `<path d="M${x(k)},6.8 L${x(k)},10.5" stroke="#e0556a" stroke-width=".6"/><text x="${x(k)}" y="5.4" font-size="4.2" font-weight="900" text-anchor="middle" fill="#e0556a">${noms[j]}</text>`; });
      out.push(`<div class="wx-droite">${s}</svg><div class="wx-droite-r">${picks.map((k, j) => `<span><b>${noms[j]}</b> = ${corrige ? frac(k, d, "rouge") : fracVide()}</span>`).join("")}</div></div>`);
    }
    return ["Écris la fraction qui correspond à chaque lettre.", out.join("")];
  }
  if (id === "comparer1") {
    const items = Array.from({ length: n }, () => { const d = pick(rnd, dens), r = rnd(); const a = r < 0.15 ? d : r < (sup ? 0.55 : 0.6) ? ri(rnd, 1, Math.max(1, d - 1)) : ri(rnd, d + 1, d * 3); return [a, d]; });
    return ["Complète avec &lt;, &gt; ou =.", liste(items.map(([a, b]) => `<span class="wx-cmp">${frac(a, b)} ${rond(corrige, cmp(a / b, 1))} 1</span>`), 3, "centre")];
  }
  if (id === "comparer") {
    const items = Array.from({ length: n }, () => {
      if (rnd() < 0.6 || dens.length < 2) { const d = pick(rnd, dens), lim = sup ? 2 * d : d; let a = ri(rnd, 1, lim), b = ri(rnd, 1, lim); if (a === b) b = a === 1 ? 2 : a - 1; return [[a, d], [b, d]]; }
      const [d1, d2] = melange(dens, rnd), num = ri(rnd, 1, Math.min(d1, d2)); return [[num, d1], [num, d2]];
    });
    return ["Complète avec &lt;, &gt; ou =.", liste(items.map(([[a, b], [c, e]]) => `<span class="wx-cmp">${frac(a, b)} ${rond(corrige, cmp(a / b, c / e))} ${frac(c, e)}</span>`), 3, "centre")];
  }
  if (id === "entier") {
    const items = Array.from({ length: n }, () => { const d = pick(rnd, dens.filter((x) => x > 1)), e = ri(rnd, 1, 3), r = ri(rnd, 1, Math.max(1, d - 1)); return [e * d + r, d, e, r]; });
    return ["Écris chaque fraction sous la forme d'un entier et d'une fraction plus petite que 1.",
      liste(items.map(([a, d, e, r]) => `<span class="wx-cmp">${frac(a, d)} = ${rep(corrige, e, "court")} + ${corrige ? frac(r, d, "rouge") : fracVide(d)}</span>`), 2)];
  }
  if (id === "decimales") {
    const items = Array.from({ length: n }, (_, i) => {
      const den = rnd() < 0.55 ? 10 : 100, a = den === 10 ? ri(rnd, 1, 99) : ri(rnd, 1, 999), v = a / den;
      return i % 2 ? `<span class="wx-cmp">${fmtV(v)} = ${corrige ? frac(a, den, "rouge") : fracVide(den)}</span>` : `<span class="wx-cmp">${frac(a, den)} = ${rep(corrige, fmtV(v), "moyen")}</span>`;
    });
    return ["Complète.", liste(items, 2)];
  }
  return null;
}

// =====================================================================
// MESURES ET CONVERSIONS
// =====================================================================
// e = puissance de 10 par rapport à l'unité de base (m, g, L). min = plus petite unité.
const GRANDEURS = {
  longueurs: { nom: "Longueurs", u: { km: 3, hm: 2, dam: 1, m: 0, dm: -1, cm: -2, mm: -3 }, base: "m", simples: [["km", "m"], ["m", "cm"], ["m", "dm"], ["dm", "cm"], ["cm", "mm"], ["m", "mm"]], complexes: [["m", "cm"], ["km", "m"], ["cm", "mm"]] },
  masses: { nom: "Masses", u: { t: 6, q: 5, kg: 3, hg: 2, dag: 1, g: 0, dg: -1, cg: -2, mg: -3 }, base: "g", simples: [["kg", "g"], ["g", "mg"], ["t", "kg"], ["kg", "hg"], ["g", "cg"]], complexes: [["kg", "g"], ["t", "kg"]] },
  contenances: { nom: "Contenances", u: { hL: 2, daL: 1, L: 0, dL: -1, cL: -2, mL: -3 }, base: "L", simples: [["L", "dL"], ["L", "cL"], ["L", "mL"], ["dL", "cL"], ["cL", "mL"], ["hL", "L"]], complexes: [["L", "cL"], ["L", "mL"], ["hL", "L"]] },
};
const DUREES = { s: 1, min: 60, h: 3600, j: 86400, semaines: 604800 };
const DUREES_NOMS = { s: "s", min: "min", h: "h", j: "jours", semaines: "semaines", mois: "mois", ans: "ans", "siècles": "siècles" };
const CAL = { mois: 1, ans: 12, "siècles": 1200 };
const PAIRES_DUREES = { simples: [["h", "min"], ["min", "s"], ["j", "h"], ["semaines", "j"], ["ans", "mois"], ["siècles", "ans"]], eloignees: [["h", "s"], ["j", "min"], ["semaines", "h"]] };
const facteurD = (u) => DUREES[u] ?? CAL[u];
const famille = (u) => (u in CAL ? "cal" : "s");

// Quantité entière q dans la plus petite unité (10^min) → valeur dans l'unité u.
const enUnite = (g, q, u) => q / 10 ** (g.u[u] - Math.min(...Object.values(g.u)));
const versQ = (g, v, u) => Math.round(v * 10 ** (g.u[u] - Math.min(...Object.values(g.u))));
const decimalesDe = (v) => { const s = fmtV(v); return s.includes(",") ? s.split(",")[1].length : 0; };

function convertirG(rnd, g, diff) {
  const us = Object.keys(g.u).filter((u) => u !== "q" || diff !== "simple");
  let a, b;
  if (diff === "simple") [a, b] = pick(rnd, g.simples);
  else for (let i = 0; i < 50; i++) { a = pick(rnd, us); b = pick(rnd, us); const gap = Math.abs(g.u[a] - g.u[b]); if (a !== b && (diff === "eloignees" ? gap >= 2 && gap <= 4 : gap >= 1 && gap <= 3)) break; }
  if (g.u[a] < g.u[b]) [a, b] = [b, a]; // a = la plus grande
  let q;
  if (diff === "decimaux") { const k = ri(rnd, 1, 2); q = versQ(g, ri(rnd, 1, 999) / 10 ** k, a); if (!Number.isInteger(enUnite(g, q, b) * 1000)) q = versQ(g, ri(rnd, 2, 99), a); }
  else q = versQ(g, ri(rnd, 2, diff === "simple" ? 30 : 60), a);
  return rnd() < 0.5 ? [q, a, b] : [q, b, a];
}
function exoMesures(id, rnd, p, corrige) {
  const grs = p.grandeurs.length ? p.grandeurs : ["longueurs"], n = +p.n, diff = p.diff;
  const lignesG = (gen) => Array.from({ length: n }, (_, i) => gen(grs[i % grs.length]));
  if (id === "convertir") {
    return ["Convertis dans l'unité demandée.", liste(lignesG((gk) => {
      if (gk === "durees") {
        const [a, b] = pick(rnd, diff === "eloignees" ? PAIRES_DUREES.eloignees : PAIRES_DUREES.simples), x = ri(rnd, 2, a === "siècles" ? 9 : 12), fa = facteurD(a) / facteurD(b);
        return rnd() < 0.5 ? `<span>${x} ${DUREES_NOMS[a]} =</span>${rep(corrige, fmtV(x * fa))}<span>${DUREES_NOMS[b]}</span>` : `<span>${fmtV(x * fa)} ${DUREES_NOMS[b]} =</span>${rep(corrige, x)}<span>${DUREES_NOMS[a]}</span>`;
      }
      const g = GRANDEURS[gk], [q, a, b] = convertirG(rnd, g, diff);
      return `<span>${fmtV(enUnite(g, q, a))} ${a} =</span>${rep(corrige, fmtV(enUnite(g, q, b)))}<span>${b}</span>`;
    }), 2)];
  }
  if (id === "complexes") {
    return ["Complète.", liste(lignesG((gk) => {
      let a, b, ratio;
      if (gk === "durees") { [a, b] = pick(rnd, [["h", "min"], ["min", "s"], ["j", "h"], ["semaines", "j"], ["ans", "mois"]]); ratio = facteurD(a) / facteurD(b); }
      else { const g = GRANDEURS[gk]; [a, b] = pick(rnd, g.complexes); ratio = 10 ** (g.u[a] - g.u[b]); }
      const x = ri(rnd, 1, 9), y = ri(rnd, 1, ratio - 1), tot = x * ratio + y, A = DUREES_NOMS[a] ?? a, B = DUREES_NOMS[b] ?? b;
      return rnd() < 0.5 ? `<span>${x} ${A} ${y} ${B} =</span>${rep(corrige, fmtV(tot))}<span>${B}</span>`
        : `<span>${fmtV(tot)} ${B} =</span>${rep(corrige, x, "court")}<span>${A}</span>${rep(corrige, y, "court")}<span>${B}</span>`;
    }), 2)];
  }
  if (id === "comparer") {
    return ["Complète avec &lt;, &gt; ou =.", liste(lignesG((gk) => {
      if (gk === "durees") {
        const [a, b] = pick(rnd, PAIRES_DUREES.simples.filter(([x]) => famille(x) === "s")), ratio = facteurD(a) / facteurD(b), x = ri(rnd, 1, 5);
        const y = rnd() < 0.25 ? x * ratio : Math.max(1, x * ratio + pick(rnd, [-1, 1]) * ri(rnd, 1, Math.ceil(ratio / 2)));
        const g = [`${x} ${DUREES_NOMS[a]}`, x * ratio], d = [`${fmtV(y)} ${DUREES_NOMS[b]}`, y];
        const [l, r] = rnd() < 0.5 ? [g, d] : [d, g];
        return `<span class="wx-cmp">${l[0]} ${rond(corrige, cmp(l[1], r[1]))} ${r[0]}</span>`;
      }
      const g = GRANDEURS[gk], [a, b] = diff === "simple" ? pick(rnd, g.simples) : convertirG(rnd, g, diff).slice(1).sort((x, y) => g.u[y] - g.u[x]);
      const [A, B] = g.u[a] > g.u[b] ? [a, b] : [b, a];
      const v = diff === "decimaux" ? ri(rnd, 11, 99) / 10 : ri(rnd, 1, 20), q1 = versQ(g, v, A), pasB = versQ(g, 1, B);
      // écart « rond » (1, 2, 5, 10, 20, 50… unités de B), jamais plus de la moitié de la mesure
      const ecarts = [1, 2, 5, 10, 20, 50, 100, 200, 500].filter((e) => e * pasB * 2 <= q1);
      const q2 = rnd() < 0.25 || !ecarts.length ? q1 : q1 + pick(rnd, [-1, 1]) * pasB * pick(rnd, ecarts);
      const g1 = [`${fmtV(enUnite(g, q1, A))} ${A}`, q1], g2 = [`${fmtV(enUnite(g, q2, B))} ${B}`, q2];
      const [l, r] = rnd() < 0.5 ? [g1, g2] : [g2, g1];
      return `<span class="wx-cmp">${l[0]} ${rond(corrige, cmp(l[1], r[1]))} ${r[0]}</span>`;
    }), 2, "centre")];
  }
  if (id === "ranger") {
    const blocs = grs.filter((gk) => gk !== "durees").map((gk) => {
      const g = GRANDEURS[gk], [a, b] = pick(rnd, g.simples), qs = new Set();
      const base = versQ(g, ri(rnd, 2, 9), a);
      for (let i = 0; qs.size < 5 && i < 100; i++) qs.add(Math.max(1, base + ri(rnd, -base * 0.6, base * 0.6) - (base % versQ(g, 1, b))) - 0);
      const vals = [...qs].map((q) => { const nice = Object.keys(g.u).filter((u) => { const v = enUnite(g, q, u); return v >= 0.01 && v < 100000 && decimalesDe(v) <= (diff === "decimaux" ? 2 : 0); }); const u = nice.includes(a) && rnd() < 0.5 ? a : nice.includes(b) ? b : pick(rnd, nice.length ? nice : [b]); return [q, `${fmtV(enUnite(g, q, u))} ${u}`]; });
      const tri = [...vals].sort((x, y) => x[0] - y[0]);
      return `<div class="wx-ranger"><p class="wx-serie">${melange(vals, rnd).map((x) => x[1]).join(" ; ")}</p><p class="wx-sens">Du plus petit au plus grand</p>
        <div class="wx-cases">${tri.map((x, i) => `${i ? "<span>&lt;</span>" : ""}<b class="wx-case">${corrige ? x[1] : ""}</b>`).join("")}</div></div>`;
    });
    if (!blocs.length) return null;
    return ["Range ces mesures.", blocs.join("")];
  }
  return null;
}
function tableauConversion(gk) {
  const g = GRANDEURS[gk], es = Object.values(g.u), hi = Math.max(...es), lo = Math.min(...es);
  const cols = [];
  for (let e = hi; e >= lo; e--) cols.push(Object.keys(g.u).find((u) => g.u[u] === e) ?? "");
  return `<div class="wx-tconv"><b>${g.nom}</b><table><tr>${cols.map((u) => `<th class="${u === g.base ? "base" : ""}">${u}</th>`).join("")}</tr>${"<tr>" + cols.map(() => "<td></td>").join("") + "</tr>"}${"<tr>" + cols.map(() => "<td></td>").join("") + "</tr>"}${"<tr>" + cols.map(() => "<td></td>").join("") + "</tr>"}</table></div>`;
}

// =====================================================================
// FEUILLES LIGNÉES ET QUADRILLÉES
// =====================================================================
const COUL_PAPIER = { bleu: ["#7b8fd6", "#c9d3f2", "#ef8fa3"], gris: ["#9a9aa8", "#d4d4dc", "#d9a0ac"], clair: ["#c3c3cc", "#e6e6ec", "#ecc4cc"] };
function fondPapier(p, W, H) {
  const [fort, fin, marge] = COUL_PAPIER[p.couleur] ?? COUL_PAPIER.bleu;
  const mg = p.marge ? 22 : 0;
  let s = "";
  const hl = (y, c, w) => `<line x1="0" x2="${W}" y1="${y.toFixed(2)}" y2="${y.toFixed(2)}" stroke="${c}" stroke-width="${w}"/>`;
  const vl = (x, c, w) => `<line y1="0" y2="${H}" x1="${x.toFixed(2)}" x2="${x.toFixed(2)}" stroke="${c}" stroke-width="${w}"/>`;
  if (p.type === "seyes") {
    const it = +p.inter;
    for (let y = it * 4, i = 0; y <= H + 0.01; y += it, i++) s += hl(y, i % 4 ? fin : fort, i % 4 ? 0.15 : 0.3);
    for (let x = mg + it * 4; x < W; x += it * 4) s += vl(x, fin, 0.15);
  } else if (p.type === "lignes") {
    const it = +p.espace;
    for (let y = it; y <= H + 0.01; y += it) s += hl(y, fort, 0.25);
  } else if (p.type === "carreaux5" || p.type === "carreaux10") {
    const c = p.type === "carreaux5" ? 5 : 10, x0 = (W - Math.floor(W / c) * c) / 2, y0 = (H - Math.floor(H / c) * c) / 2;
    for (let y = y0; y <= H + 0.01; y += c) s += hl(y, p.type === "carreaux10" ? fort : fin, p.type === "carreaux10" ? 0.25 : 0.2);
    for (let x = x0; x <= W + 0.01; x += c) s += vl(x, p.type === "carreaux10" ? fort : fin, p.type === "carreaux10" ? 0.25 : 0.2);
  } else if (p.type === "millimetre") {
    const x0 = (W - Math.floor(W / 10) * 10) / 2, y0 = (H - Math.floor(H / 10) * 10) / 2;
    for (let k = 0; y0 + k <= H + 0.01; k++) s += `<line x1="${x0}" x2="${W - x0}" y1="${y0 + k}" y2="${y0 + k}" stroke="#e8a27a" stroke-width="${k % 10 ? 0.06 : k % 5 ? 0.15 : 0.3}"/>`;
    for (let k = 0; x0 + k <= W + 0.01; k++) s += `<line y1="${y0}" y2="${H - y0}" x1="${x0 + k}" x2="${x0 + k}" stroke="#e8a27a" stroke-width="${k % 10 ? 0.06 : 0.3}"/>`;
    s = s.replaceAll(`stroke-width="${0.15}"`, `stroke-width="0.15"`);
  } else if (p.type === "pointe5" || p.type === "pointe10") {
    const c = p.type === "pointe5" ? 5 : 10, x0 = (W - Math.floor(W / c) * c) / 2, y0 = (H - Math.floor(H / c) * c) / 2, r = c === 5 ? 0.32 : 0.45;
    for (let y = y0; y <= H + 0.01; y += c) for (let x = x0; x <= W + 0.01; x += c) s += `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${r}" fill="${fort}"/>`;
  } else if (p.type === "iso") {
    const c = 8, h = c * Math.sqrt(3) / 2;
    for (let j = 0, y = 2; y <= H; j++, y += h) for (let x = (j % 2 ? c / 2 : 0) + 2; x <= W; x += c) s += `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r=".4" fill="${fort}"/>`;
  }
  if (mg && (p.type === "seyes" || p.type === "lignes")) s += vl(mg, marge, 0.35);
  return `<svg class="wx-papier" viewBox="0 0 ${W} ${H}" width="${W}mm" height="${H}mm" preserveAspectRatio="none">${s}</svg>`;
}

// =====================================================================
// LISTE DE CLASSE
// =====================================================================
const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const isoJ = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
function moisProposes() {
  const now = new Date(), out = [];
  for (let i = -1; i < 11; i++) { const d = new Date(now.getFullYear(), now.getMonth() + i, 1); out.push([`${d.getFullYear()}-${d.getMonth()}`, `${MOIS[d.getMonth()]} ${d.getFullYear()}`]); }
  return out;
}
function joursDeClasse(cle, mercredi, statutJour) {
  const [y, m] = cle.split("-").map(Number), out = [];
  for (let d = new Date(y, m, 1, 12); d.getMonth() === m; d.setDate(d.getDate() + 1)) {
    const wd = d.getDay();
    if (wd === 0 || wd === 6 || (wd === 3 && !mercredi)) continue;
    const st = statutJour?.(isoJ(d));
    if (st && st.type !== "weekend") continue;
    out.push(new Date(d));
  }
  return out;
}

// =====================================================================
// J'AI… QUI A ?
// =====================================================================
const UNITES_L = ["", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix", "onze", "douze", "treize", "quatorze", "quinze", "seize"];
const DIZ_L = ["", "dix", "vingt", "trente", "quarante", "cinquante", "soixante"];
export function lettres100(n) { // 0 à 100, orthographe rectifiée (traits d'union partout)
  if (n === 0) return "zéro"; if (n === 100) return "cent";
  if (n <= 16) return UNITES_L[n];
  if (n < 20) return "dix-" + UNITES_L[n - 10];
  const d = Math.floor(n / 10), u = n % 10;
  if (d === 7 || d === 9) return (d === 7 ? "soixante" : "quatre-vingt") + (n % 20 === 11 && d === 7 ? "-et-onze" : "-" + lettres100(10 + u));
  if (d === 8) return u ? "quatre-vingt-" + UNITES_L[u] : "quatre-vingts";
  return DIZ_L[d] + (u === 1 ? "-et-un" : u ? "-" + UNITES_L[u] : "");
}
export function horlogeMini(h, m, mm = 26) {
  let s = `<svg viewBox="-55 -55 110 110" width="${mm}mm" height="${mm}mm"><circle r="52" fill="#fff" stroke="#3b3355" stroke-width="3"/>`;
  for (let i = 0; i < 12; i++) { const a = (i * 30 * Math.PI) / 180; s += `<line x1="${Math.sin(a) * 44}" y1="${-Math.cos(a) * 44}" x2="${Math.sin(a) * 50}" y2="${-Math.cos(a) * 50}" stroke="#3b3355" stroke-width="2.4"/>`; }
  for (let i = 1; i <= 12; i++) { const a = (i * 30 * Math.PI) / 180; s += `<text x="${Math.sin(a) * 35}" y="${-Math.cos(a) * 35}" font-size="13" font-weight="800" text-anchor="middle" dominant-baseline="central" fill="#3b3355">${i}</text>`; }
  s += `<line x2="0" y2="-24" stroke="#e0556a" stroke-width="5.5" stroke-linecap="round" transform="rotate(${(h % 12) * 30 + m * 0.5})"/><line x2="0" y2="-40" stroke="#3f7fe0" stroke-width="3.5" stroke-linecap="round" transform="rotate(${m * 6})"/>`;
  return s + `<circle r="3.5" fill="#3b3355"/></svg>`;
}
// Anglais : seulement des thèmes de noms concrets, avec l'article qui va (a fox, an owl, trousers, some milk).
export const THEMES_JQ = ["animals", "clothes", "food", "school", "toys", "transport", "house", "body", "christmas", "halloween", "jobs"];
const PLURIELS_EN = new Set(["trousers", "shorts", "glasses", "sunglasses", "boots", "gloves", "shoes", "socks", "trainers", "flip-flops", "grapes", "cherries", "chips", "sweets", "scissors"]);
const INDENOMBRABLES_EN = new Set(["milk", "bread", "rice", "cheese", "honey", "juice", "chocolate", "pasta", "soup", "paper"]);
export function avecArticle(w) {
  if (PLURIELS_EN.has(w) || /^[A-Z]/.test(w) && !/^(T-shirt|Christmas)/.test(w)) return w;
  if (INDENOMBRABLES_EN.has(w)) return "some " + w;
  return (/^[aeiou]/i.test(w) && !/^uni/i.test(w) ? "an " : "a ") + w;
}
// Paires (question, réponse) dont les réponses sont toutes différentes. Réponse : { html, cle }.
export function pairesJaiQuiA(p, rnd, nVoulu) {
  const out = [], vues = new Set();
  const ajoute = (q, rHtml, cle) => { if (vues.has(cle)) return; vues.add(cle); out.push({ q, r: rHtml }); };
  const essais = nVoulu * 40;
  for (let i = 0; i < essais && out.length < nVoulu; i++) {
    if (p.contenu === "tables") {
      const T = String(p.tables).split(/[,; ]+/).map(Number).filter((t) => t >= 1 && t <= 12), t = pick(rnd, T.length ? T : [2]), b = ri(rnd, 1, 10);
      ajoute(rnd() < 0.5 ? `${t} × ${b}` : `${b} × ${t}`, String(t * b), t * b);
    } else if (p.contenu === "additions") {
      const max = +p.max, a = ri(rnd, 0, max), b = ri(rnd, 0, max - a);
      if (rnd() < 0.5) ajoute(`${a} + ${b}`, String(a + b), a + b); else ajoute(`${a + b} − ${b}`, String(a), a);
    } else if (p.contenu === "complements") {
      const cible = +p.cible, pas = cible === 100 ? pick(rnd, [1, 5, 10]) : 1, a = ri(rnd, 1, cible / pas - 1) * pas;
      ajoute(`le complément de ${a} à ${cible}`, String(cible - a), cible - a);
    } else if (p.contenu === "doubles") {
      const x = ri(rnd, 1, +p.max / 2);
      if (rnd() < 0.5) ajoute(`le double de ${x}`, String(2 * x), 2 * x); else ajoute(`la moitié de ${2 * x}`, String(x), x);
    } else if (p.contenu === "heures") {
      const mins = { pile: [0], demie: [0, 30], quart: [0, 15, 30, 45], cinq: [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55] }[p.heures] ?? [0, 30];
      const h = ri(rnd, 1, 12), m = pick(rnd, mins);
      ajoute(`${h} h${m ? " " + String(m).padStart(2, "0") : ""}`, horlogeMini(h, m), `${h}:${m}`);
    } else if (p.contenu === "lettres") {
      const x = ri(rnd, +p.max > 100 ? 17 : 0, Math.min(100, +p.max));
      ajoute(lettres100(x), String(x), x);
    } else if (p.contenu === "anglais") {
      const th = THEMES[p.theme] ?? THEMES.animals, it = pick(rnd, th.items);
      ajoute(avecArticle(it[0]), `<span class="jq-img">${imageHTML(it, "", false)}</span>`, it[0]);
    }
  }
  return melange(out, rnd);
}

// =====================================================================
// CARTE MUETTE
// =====================================================================
const K_FR = Math.cos((46.5 * Math.PI) / 180);
const PF = ([lon, lat]) => [(lon + 5.5) * K_FR * 100, (51.5 - lat) * 100];
// Villes de métropole (préfectures de région + grandes villes), en plus de celles des fleuves.
const VILLES_FR = { Paris: [2.35, 48.86], Lyon: [4.84, 45.76], Marseille: [5.37, 43.3], Toulouse: [1.44, 43.6], Nice: [7.26, 43.7], Nantes: [-1.55, 47.22], Strasbourg: [7.75, 48.58], Montpellier: [3.88, 43.61], Bordeaux: [-0.58, 44.84], Lille: [3.06, 50.63], Rennes: [-1.68, 48.11], Rouen: [1.1, 49.44], Dijon: [5.04, 47.32], Orléans: [1.91, 47.9], Ajaccio: [8.74, 41.93], Brest: [-4.49, 48.39], "Clermont-Ferrand": [3.08, 45.78], Grenoble: [5.72, 45.19], Limoges: [1.26, 45.83], Metz: [6.18, 49.12] };
const VILLES_PREF = ["Paris", "Lyon", "Marseille", "Toulouse", "Nantes", "Strasbourg", "Bordeaux", "Lille", "Rennes", "Rouen", "Dijon", "Orléans", "Ajaccio"];
const VILLES_NIV = { CE2: ["Paris", "Lyon", "Marseille", "Toulouse", "Bordeaux", "Lille", "Nantes", "Strasbourg"], CM1: VILLES_PREF, CM2: Object.keys(VILLES_FR) };
// Position des étiquettes de région : moyenne des centres des départements.
const CENTRES_REG = (() => {
  const acc = {};
  for (const d of DEPTS) { const [c, , , reg, , x, y] = d; if (+c > 970 || !REGIONS18[reg]) continue; (acc[reg] ??= []).push([x, y]); }
  const out = {};
  for (const [r, pts] of Object.entries(acc)) out[r] = [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length];
  out["11"] = [560, 270]; out["94"] = PF([9.05, 42.15]);
  return out;
})();
// Monde : projection Equal Earth (mêmes constantes que js/decouvrir/monde.js).
const { W: MW, H: MH, S: MS } = CARTE;
const A1 = 1.340264, A2 = -0.081106, A3 = 0.000893, A4 = 0.003796, MM = Math.sqrt(3) / 2;
function PM(lon, lat) {
  const l = (lon * Math.PI) / 180, t = Math.asin(MM * Math.sin((Math.max(-89.99, Math.min(89.99, lat)) * Math.PI) / 180)), t2 = t * t, t6 = t2 * t2 * t2;
  return [MW / 2 + ((l * Math.cos(t)) / (MM * (A1 + 3 * A2 * t2 + t6 * (7 * A3 + 9 * A4 * t2)))) * MS, MH / 2 - t * (A1 + A2 * t2 + t6 * (A3 + A4 * t2)) * MS];
}
const lignePM = (pts) => "M" + pts.map((q) => PM(...q).map((v) => v.toFixed(1)).join(",")).join("L");
const SPHERE_M = (() => { const g = [], d = []; for (let la = -90; la <= 90; la += 3) g.push(PM(-180, la)); for (let la = 90; la >= -90; la -= 3) d.push(PM(180, la)); return "M" + [...g, ...d].map((q) => q.map((v) => v.toFixed(1)).join(",")).join("L") + "Z"; })();
const nivOK = (niv, cur) => NIV_ORDRE.indexOf(niv) <= NIV_ORDRE.indexOf(cur);

const FR_CONTENUS = [["regions", "Régions"], ["fleuves", "Fleuves et rivières"], ["reliefs", "Montagnes et plaines"], ["villes", "Grandes villes"], ["mers", "Mers et océan"], ["departements", "Limites des départements"]];
const MO_CONTENUS = [["continents", "Continents"], ["oceans", "Océans"], ["lignes", "Équateur, tropiques, cercles polaires"], ["fleuves", "Grands fleuves"], ["massifs", "Grandes chaînes de montagnes"]];

function carteFrance(p, esc) {
  const niv = p.niveau, c = new Set(p.contenu), coul = p.couleur;
  let fond = `<rect x="-40" y="-40" width="1150" height="1110" fill="${coul ? "#e4f2fc" : "#fff"}"/>`;
  fond += `<path d="${FRANCE}" fill="${coul ? "#fffdf6" : "#fff"}" stroke="#3b3355" stroke-width="2.6" stroke-linejoin="round"/>`;
  const items = []; // { x, y, nom, type }
  if (c.has("reliefs")) for (const r of RELIEF) {
    if (!nivOK(r.niv, niv) || !ZONES[r.id]) continue;
    const lac = r.type === "l";
    fond += `<path d="${lac ? LACS[r.id] ?? ZONES[r.id] : ZONES[r.id]}" fill="${lac ? (coul ? "#9fd0f2" : "#ddd") : r.type === "m" ? (coul ? "#e2b98a" : "#d6d6d6") : (coul ? "#cfe6b0" : "#efefef")}" stroke="${lac ? "#5a8fc0" : r.type === "m" ? "#a87a4c" : "#8fae6a"}" stroke-width="${lac ? 1 : 1.2}" ${r.type === "m" ? "" : `stroke-dasharray="${lac ? "" : "5 4"}"`} opacity=".9"/>`;
    items.push({ ...xy(PF(r.pos)), nom: r.nom, type: r.type === "m" ? "Montagne" : r.type === "l" ? "Lac" : "Plaine" });
  }
  if (c.has("departements")) fond += DEPTS.filter((d) => +d[0] < 970).map((d) => `<path d="${d[4]}" fill="none" stroke="#9a94ad" stroke-width=".9"/>`).join("");
  if (c.has("regions")) {
    fond += `<path d="${TRAITS_REGIONS}" fill="none" stroke="#6b6585" stroke-width="2" stroke-dasharray="7 4" stroke-linejoin="round"/>`;
    for (const [code, [nom]] of Object.entries(REGIONS18)) if (CENTRES_REG[code]) items.push({ ...xy(CENTRES_REG[code]), nom, type: "Région" });
  }
  if (c.has("fleuves")) for (const f of FLEUVES) {
    if (f.guyane || !nivOK(f.niv, niv) || !TRACES_FLEUVES[f.id]) continue;
    fond += `<path d="${TRACES_FLEUVES[f.id]}" fill="none" stroke="${coul ? "#2f7de1" : "#555"}" stroke-width="${f.f ? 3 : 2}" stroke-linejoin="round" stroke-linecap="round"/>`;
    items.push({ ...xy(PF(f.pos)), nom: f.nom.replace(/^(la |le |l')/, "").replace(/^./, (m) => m.toUpperCase()), type: f.f ? "Fleuve" : "Rivière", bord: true });
  }
  if (c.has("mers")) for (const m of MERS) items.push({ ...xy(PF(m.pos)), nom: m.nom.replace(/^(la |le |l')/, "").replace(/^./, (x) => x.toUpperCase()), type: "Mer" });
  if (c.has("villes")) for (const v of VILLES_NIV[niv] ?? VILLES_PREF) {
    const [x, y] = PF(VILLES_FR[v]);
    fond += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6" fill="#3b3355" stroke="#fff" stroke-width="2"/>`;
    items.push({ x: x + 9, y: y - 7, nom: v, type: "Ville", anc: "start" });
  }
  return { vb: "-20 -20 1107 1070", fond, items, ratio: 1070 / 1107, txt: 16 };
}
const xy = ([x, y]) => ({ x, y });
// Couleur des noms sur la carte « leçon » (lisible aussi en noir et blanc : tous foncés).
const COUL_NOMS = { "Région": "#5b4fc4", Mer: "#1f5f9e", "Océan": "#1f5f9e", Fleuve: "#1f5f9e", "Rivière": "#1f5f9e", Montagne: "#7a4526", Montagnes: "#7a4526", Plaine: "#3f6b22", Lac: "#1f5f9e", Ligne: "#a8432c" };
function carteMonde(p) {
  const niv = p.niveau, c = new Set(p.contenu), coul = p.couleur;
  let fond = `<path d="${SPHERE_M}" fill="${coul ? "#e4f2fc" : "#fff"}" stroke="#3b3355" stroke-width="4"/>`;
  fond += Object.values(CONT_D).map((d) => `<path d="${d}" fill="${coul ? "#fffdf6" : "#fff"}" stroke="#3b3355" stroke-width="5" stroke-linejoin="round"/>`).join("");
  const items = [];
  if (c.has("massifs")) for (const [k, m] of Object.entries(MASSIFS)) {
    if (!nivOK(m[3], niv) || !m[4]) continue;
    fond += `<path d="${lignePM(m[4])}Z" fill="${coul ? "#e2b98a" : "#d6d6d6"}" stroke="#a87a4c" stroke-width="2" opacity=".9"/>`;
    const mid = m[1][Math.floor(m[1].length / 2)];
    items.push({ ...xy(PM(...mid)), nom: m[0], type: "Montagnes" });
  }
  if (c.has("fleuves")) for (const [k, f] of Object.entries(FLEUVES_MONDE)) {
    if (!nivOK(f[3], niv) || !FLEUVES_D[k]) continue;
    fond += `<path d="${FLEUVES_D[k]}" fill="none" stroke="${coul ? "#2f7de1" : "#555"}" stroke-width="10" stroke-linejoin="round" stroke-linecap="round"/>`;
    items.push({ ...xy(PM(...f[1])), nom: f[0], type: "Fleuve" });
  }
  if (c.has("lignes")) {
    for (const [k, l] of Object.entries(LIGNES)) {
      if (l[1] === null) continue;
      if (niv === "CE2" && k !== "equateur") continue;
      const pts = []; for (let lo = -180; lo <= 180; lo += 5) pts.push([lo, l[1]]);
      fond += `<path d="${lignePM(pts)}" fill="none" stroke="${k === "equateur" ? "#e0556a" : "#e08a3c"}" stroke-width="${k === "equateur" ? 8 : 6}" stroke-dasharray="${k === "equateur" ? "" : "26 16"}"/>`;
      items.push({ ...xy(PM(...l[3])), nom: l[0], type: "Ligne" });
    }
  }
  if (c.has("continents")) {
    fond += `<path d="${LIMITE_EU_AS.map(lignePM).join("")}" fill="none" stroke="#9a94ad" stroke-width="3" stroke-dasharray="10 8"/>`;
    for (const k of ["af", "eu", "as", "na", "sa", "oc", "an"]) items.push({ ...xy(PM(...CONT_FICHE[k][0])), nom: CONTINENTS[k], type: "Continent" });
  }
  if (c.has("oceans")) for (const [k, o] of Object.entries(OCEANS)) {
    if (niv === "CE2" && !["pacifique", "atlantique", "indien"].includes(k)) continue;
    if (niv === "CM1" && k === "mediterranee") continue;
    items.push({ ...xy(PM(...o[1])), nom: o[0].replace(/^./, (m) => m.toUpperCase()), type: "Océan" });
  }
  return { vb: `-10 -10 ${MW + 20} ${MH + 20}`, fond, items, ratio: (MH + 20) / (MW + 20), txt: 64 };
}

// =====================================================================
// LES GÉNÉRATEURS
// =====================================================================
export const GEN_PLUS = [
  {
    id: "numeration", cat: "maths", niveaux: ELEM, nom: "Numération", couleur: "#cfe6ff", desc: "Décomposer, comparer, ranger, encadrer, tableau", aleatoire: true,
    motsCles: "nombres entiers décimaux décomposition comparer ranger encadrer tableau de numération suites",
    params: [
      { key: "titre", label: "Titre", type: "text", def: "Numération" },
      { key: "max", label: "Nombres", type: "select", options: [["100", "Jusqu'à 100 (CP)"], ["1000", "Jusqu'à 1 000 (CE1)"], ["10000", "Jusqu'à 10 000 (CE2)"], ["1000000", "Jusqu'au million (CM1)"], ["1000000000", "Jusqu'au milliard (CM2)"]], def: "1000" },
      { key: "decimales", label: "Nombres décimaux", type: "seg", options: [["0", "Non"], ["1", "1 décimale"], ["2", "2 décimales"], ["3", "3 décimales"]], def: "0" },
      { key: "exos", label: "Exercices", type: "multi", options: NUM_EXOS, def: ["decomposer", "comparer", "ranger", "encadrer"], toutRien: true },
      { key: "n", label: "Questions par exercice", type: "seg", options: [["4", "4"], ["6", "6"], ["8", "8"]], def: "6" },
      { key: "corrige", label: "Ajouter le corrigé à la fin", type: "toggle", def: true },
    ],
    render(p, { rnd, esc }) { return ficheExos(p, rnd, esc, NUM_EXOS, exoNumeration); },
  },
  {
    id: "fractions", cat: "maths", niveaux: ["CE1", "CE2", "CM1", "CM2"], college: true, nom: "Fractions", couleur: "#ffd0dc", desc: "Colorier, lire, droite graduée, comparer", aleatoire: true,
    motsCles: "fraction partage disque bande droite graduée comparer décimale numérateur dénominateur",
    params: [
      { key: "titre", label: "Titre", type: "text", def: "Les fractions" },
      { key: "dens", label: "Dénominateurs", type: "multi", options: [["2", "2"], ["3", "3"], ["4", "4"], ["5", "5"], ["6", "6"], ["8", "8"], ["10", "10"], ["12", "12"]], def: ["2", "3", "4"] },
      { key: "exos", label: "Exercices", type: "multi", options: FR_EXOS, def: ["colorier", "lire", "droite", "comparer1"], toutRien: true },
      { key: "formes", label: "Formes", type: "seg", options: [["mix", "Mélangées"], ["disque", "Disques"], ["rect", "Rectangles"], ["bande", "Bandes"]], def: "mix" },
      { key: "sup1", label: "Fractions plus grandes que 1 (CM1, CM2)", type: "toggle", def: false },
      { key: "n", label: "Questions par exercice", type: "seg", options: [["4", "4"], ["6", "6"], ["8", "8"]], def: "6" },
      { key: "corrige", label: "Ajouter le corrigé à la fin", type: "toggle", def: true },
    ],
    render(p, { rnd, esc }) { return ficheExos(p, rnd, esc, FR_EXOS, exoFractions); },
  },
  {
    id: "mesures", cat: "maths", niveaux: ["CE1", "CE2", "CM1", "CM2"], nom: "Mesures et conversions", couleur: "#ffe3a3", desc: "Longueurs, masses, contenances, durées", aleatoire: true,
    motsCles: "conversion tableau de conversion longueur masse contenance durée mètre gramme litre heure",
    params: [
      { key: "titre", label: "Titre", type: "text", def: "Mesures et conversions" },
      { key: "grandeurs", label: "Grandeurs", type: "multi", options: [["longueurs", "Longueurs"], ["masses", "Masses"], ["contenances", "Contenances"], ["durees", "Durées"]], def: ["longueurs", "masses"] },
      { key: "diff", label: "Difficulté", type: "seg", options: [["simple", "Unités courantes"], ["eloignees", "Unités éloignées"], ["decimaux", "Avec des décimaux"]], def: "simple" },
      { key: "exos", label: "Exercices", type: "multi", options: [["convertir", "Convertir"], ["complexes", "Deux unités (2 m 35 cm)"], ["comparer", "Comparer"], ["ranger", "Ranger"]], def: ["convertir", "complexes", "comparer"], toutRien: true },
      { key: "tableau", label: "Tableaux de conversion vierges en haut de la fiche", type: "toggle", def: true },
      { key: "n", label: "Questions par exercice", type: "seg", options: [["6", "6"], ["8", "8"], ["10", "10"]], def: "8" },
      { key: "corrige", label: "Ajouter le corrigé à la fin", type: "toggle", def: true },
    ],
    render(p, { rnd, esc }) {
      const avant = p.tableau ? p.grandeurs.filter((g) => GRANDEURS[g]) : [];
      return ficheExos(p, rnd, esc, [["convertir"], ["complexes"], ["comparer"], ["ranger"]], exoMesures,
        avant.length ? `<div class="wx-sec wx-tconvs">${avant.map(tableauConversion).join("")}</div>` : "");
    },
  },
  {
    id: "papier", cat: "autres", nom: "Feuilles lignées et quadrillées", couleur: "#d7ccff", desc: "Seyès, lignes, carreaux, papier pointé, millimétré", aleatoire: false,
    motsCles: "seyès grands carreaux petits carreaux papier pointé isométrique millimétré lignes cahier feuille",
    params: [
      { key: "type", label: "Feuille", type: "select", options: [["seyes", "Seyès (grands carreaux)"], ["lignes", "Lignes simples"], ["carreaux5", "Petits carreaux (5 mm)"], ["carreaux10", "Quadrillage 1 cm"], ["pointe5", "Papier pointé 5 mm"], ["pointe10", "Papier pointé 1 cm"], ["iso", "Papier pointé triangulaire"], ["millimetre", "Papier millimétré"]], def: "seyes" },
      { key: "inter", label: "Interligne", type: "seg", options: [["2", "2 mm (classique)"], ["2.5", "2,5 mm"], ["3", "3 mm (CP)"], ["4", "4 mm (GS)"]], def: "2", si: (p) => p.type === "seyes" },
      { key: "espace", label: "Écart entre les lignes", type: "seg", options: [["8", "8 mm"], ["10", "10 mm"], ["12", "12 mm"], ["15", "15 mm"]], def: "10", si: (p) => p.type === "lignes" },
      { key: "marge", label: "Marge à gauche", type: "toggle", def: true, si: (p) => p.type === "seyes" || p.type === "lignes" },
      { key: "couleur", label: "Couleur des lignes", type: "seg", options: [["bleu", "Bleu"], ["gris", "Gris"], ["clair", "Très clair"]], def: "bleu", si: (p) => p.type !== "millimetre" },
      { key: "dessin", label: "Cadre pour dessiner", type: "seg", options: [["0", "Aucun"], ["tiers", "En haut (un tiers)"], ["moitie", "En haut (la moitié)"]], def: "0" },
      { key: "entete", label: "Prénom et date en haut", type: "toggle", def: false },
      { key: "titre", label: "Titre (facultatif)", type: "text", def: "" },
      { key: "sens", label: "Orientation", type: "seg", options: [["portrait", "Portrait"], ["paysage", "Paysage"]], def: "portrait" },
    ],
    change(p, k) { return k === "type"; },
    render(p, { esc }) {
      const pay = p.sens === "paysage", W = pay ? 297 : 210, H = pay ? 210 : 297, m = 10;
      const haut = (p.entete ? 9 : 0) + (p.titre ? 13 : 0);
      const zone = H - 2 * m - haut, dessin = p.dessin === "tiers" ? Math.round(zone / 3) : p.dessin === "moitie" ? Math.round(zone / 2) : 0;
      const hl = zone - dessin - (dessin ? 4 : 0);
      return [`<div class="page papier ${pay ? "paysage" : ""}">
        ${p.entete ? `<div class="ws-head"><span>Prénom : <i class="ws-dots"></i></span><span>Date : <i class="ws-dots short"></i></span></div>` : ""}
        ${p.titre ? `<h1 class="ws-title wx-titre-papier">${esc(p.titre)}</h1>` : ""}
        ${dessin ? `<div class="wx-dessin" style="height:${dessin}mm"></div>` : ""}
        ${fondPapier(p, W - 2 * m, hl)}</div>`];
    },
  },
  {
    id: "liste-classe", cat: "gestion", nom: "Liste de classe à cocher", couleur: "#c9ecd4", desc: "Autorisations, cantine du mois, suivi des rendus", aleatoire: false,
    motsCles: "liste élèves cocher appel cantine autorisation coopérative mois jours tableau de suivi",
    params: [
      { key: "titre", label: "Titre", type: "text", def: "Liste de la classe" },
      { key: "source", label: "Élèves", type: "seg", options: [["classe", "Mes élèves"], ["liste", "Liste ci-dessous"]], def: "classe" },
      { key: "liste", label: "Liste (un élève par ligne)", type: "textarea", def: "", si: (p) => p.source === "liste" },
      { key: "colonnes", label: "Colonnes", type: "seg", options: [["libres", "Mes colonnes"], ["mois", "Jours du mois"], ["vides", "Colonnes vides"]], def: "libres" },
      { key: "entetes", label: "Titres des colonnes (un par ligne)", type: "textarea", def: "Autorisation de sortie\nCoopérative\nAssurance\nFiche de renseignements\nPhoto", si: (p) => p.colonnes === "libres" },
      { key: "mois", label: "Mois", type: "select", options: () => moisProposes(), def: (() => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth()}`; })(), si: (p) => p.colonnes === "mois" },
      { key: "mercredi", label: "Compter le mercredi", type: "toggle", def: false, si: (p) => p.colonnes === "mois" },
      { key: "nbcol", label: "Nombre de colonnes", type: "seg", options: [["4", "4"], ["6", "6"], ["8", "8"], ["10", "10"], ["15", "15"]], def: "8", si: (p) => p.colonnes === "vides" },
      { key: "tri", label: "Ordre", type: "seg", options: [["saisie", "Comme dans la liste"], ["alpha", "Alphabétique"]], def: "alpha" },
      { key: "numeros", label: "Numéroter les élèves", type: "toggle", def: true },
      { key: "total", label: "Colonne Total à droite", type: "toggle", def: false },
      { key: "plus", label: "Lignes vides en bas", type: "seg", options: [["0", "0"], ["2", "2"], ["4", "4"]], def: "2" },
      { key: "sens", label: "Orientation", type: "seg", options: [["auto", "Automatique"], ["portrait", "Portrait"], ["paysage", "Paysage"]], def: "auto" },
    ],
    change(p, k) { return k === "source" || k === "colonnes"; },
    render(p, { esc, eleves, statutJour }) {
      let noms = p.source === "classe" ? eleves.map((e) => e.prenom) : lignes(p.liste);
      if (!noms.length) return vide("Aucun élève. Ajoute tes élèves dans « Mes élèves » ou choisis « Liste ci-dessous ».");
      if (p.tri === "alpha") noms = [...noms].sort((a, b) => a.localeCompare(b, "fr", { sensitivity: "base" }));
      let cols = [], sous = "";
      if (p.colonnes === "libres") cols = lignes(p.entetes).map((t) => ({ t }));
      else if (p.colonnes === "mois") {
        const js = joursDeClasse(p.mois, p.mercredi, statutJour);
        cols = js.map((d) => ({ t: `<small>${["di", "lu", "ma", "me", "je", "ve", "sa"][d.getDay()]}</small>${d.getDate()}`, html: true, lundi: d.getDay() === 1 }));
        const [y, m] = p.mois.split("-").map(Number);
        sous = `${MOIS[m]} ${y}`;
      } else cols = Array.from({ length: +p.nbcol }, () => ({ t: "" }));
      if (p.total) cols.push({ t: "Total", total: true });
      if (!cols.length) cols = [{ t: "" }];
      const longs = cols.some((c) => !c.html && c.t.length > 10);
      const pay = p.sens === "paysage" || (p.sens === "auto" && (cols.length > 10 || (longs && cols.length > 5)));
      const rows = [...noms.map((n, i) => [i + 1, n]), ...Array.from({ length: +p.plus }, () => ["", ""])];
      const hNom = pay ? 50 : 52, larg = (pay ? 277 : 190) - hNom - (p.numeros ? 8 : 0);
      const wCol = Math.min(30, larg / cols.length), vert = longs && wCol < 22;
      // Hauteur des lignes : 8,2 mm, resserrée jusqu'à 5,8 mm si toute la classe tient alors sur une feuille.
      const dispo = (pay ? 190 : 277) - 20 - (vert ? 34 : 10);
      const hr = rows.length * 8.2 > dispo && rows.length * 5.8 <= dispo ? dispo / rows.length : 8.2;
      const perPage = Math.floor(dispo / hr);
      const pages = [];
      for (let i = 0; i < rows.length; i += perPage) {
        const lot = rows.slice(i, i + perPage);
        pages.push(`<div class="page wx-liste ${pay ? "paysage" : ""}">
          <h1 class="ws-title">${esc(p.titre)}${sous ? ` <small class="wx-sous">${esc(sous)}</small>` : ""}${i ? ` <small class="wx-sous">(suite)</small>` : ""}</h1>
          <table class="wx-lc ${vert ? "vert" : ""}" style="--wc:${wCol.toFixed(1)}mm;--hr:${hr.toFixed(2)}mm"><thead><tr>${p.numeros ? `<th class="n"></th>` : ""}<th class="nom">Élève</th>${cols.map((c) => `<th class="${c.lundi ? "lundi" : ""}${c.total ? " total" : ""}">${vert ? `<span>${esc(c.t)}</span>` : c.html ? c.t : esc(c.t)}</th>`).join("")}</tr></thead>
          <tbody>${lot.map(([k, n]) => `<tr>${p.numeros ? `<td class="n">${k}</td>` : ""}<td class="nom">${esc(n)}</td>${cols.map((c) => `<td class="${c.lundi ? "lundi" : ""}${c.total ? " total" : ""}"></td>`).join("")}</tr>`).join("")}</tbody></table></div>`);
      }
      return pages;
    },
  },
  {
    id: "jai-qui-a", cat: "jeux", niveaux: ["GS", ...ELEM], nom: "J'ai… Qui a ?", couleur: "#ffd7bf", desc: "Jeu de cartes en chaîne pour toute la classe", aleatoire: true,
    motsCles: "j'ai qui a jeu cartes chaîne calcul mental tables heure anglais who has",
    params: [
      { key: "contenu", label: "Contenu", type: "select", options: [["tables", "Tables de multiplication"], ["additions", "Additions et soustractions"], ["complements", "Compléments"], ["doubles", "Doubles et moitiés"], ["heures", "Lire l'heure"], ["lettres", "Nombres en lettres"], ["anglais", "Anglais : vocabulaire (I have… Who has…?)"]], def: "tables" },
      { key: "tables", label: "Tables, ex. 2,3,4,5", type: "text", def: "2,3,4,5", si: (p) => p.contenu === "tables" },
      { key: "max", label: "Nombres jusqu'à", type: "seg", options: [["10", "10"], ["20", "20"], ["50", "50"], ["100", "100"]], def: "20", si: (p) => ["additions", "doubles", "lettres"].includes(p.contenu) },
      { key: "cible", label: "Compléments à", type: "seg", options: [["10", "10"], ["20", "20"], ["100", "100"]], def: "10", si: (p) => p.contenu === "complements" },
      { key: "heures", label: "Heures", type: "seg", options: [["pile", "Pile"], ["demie", "Et demie"], ["quart", "Et quart"], ["cinq", "Par 5 min"]], def: "demie", si: (p) => p.contenu === "heures" },
      { key: "theme", label: "Thème", type: "select", options: THEMES_JQ.filter((k) => THEMES[k]).map((k) => [k, THEMES[k].nom ?? k]), def: "animals", si: (p) => p.contenu === "anglais" },
      { key: "nombre", label: "Nombre de cartes", type: "seg", options: [["classe", "Autant que d'élèves"], ["12", "12"], ["16", "16"], ["20", "20"], ["24", "24"], ["30", "30"]], def: "classe" },
      { key: "forme", label: "Partie", type: "seg", options: [["boucle", "En boucle"], ["debut", "Carte Départ et carte Fin"]], def: "boucle" },
      { key: "format", label: "Cartes par page", type: "seg", options: [["8", "8 (grandes)"], ["12", "12"]], def: "8" },
      { key: "couleur", label: "Cartes en couleur", type: "toggle", def: true },
      { key: "prof", label: "Feuille de l'enseignant (ordre de la chaîne)", type: "toggle", def: true },
    ],
    change(p, k) { return k === "contenu"; },
    render(p, { rnd, esc, eleves }) {
      const en = p.contenu === "anglais";
      let N = p.nombre === "classe" ? eleves.length || 24 : +p.nombre;
      N = Math.max(6, Math.min(40, N));
      const boucle = p.forme === "boucle";
      const paires = pairesJaiQuiA(p, rnd, boucle ? N : N - 1);
      const n = boucle ? paires.length : paires.length + 1;
      if (paires.length < 4) return vide("Pas assez de questions différentes avec ces réglages. Ajoute des tables ou augmente les nombres.");
      const J = en ? "I have" : "J'ai", Q = en ? "Who has" : "Qui a", fin = en ? "The end!" : "C'est fini !", depart = en ? "I start." : "Je commence.";
      const cartes = [];
      for (let i = 0; i < n; i++) {
        let haut, bas;
        if (boucle) { haut = paires[i].r; bas = paires[(i + 1) % n].q; }
        else { haut = i === 0 ? null : paires[i - 1].r; bas = i === n - 1 ? null : paires[i].q; }
        cartes.push(`<div class="jq-carte ${p.couleur ? "jq-c" + (i % 6) : ""}">
          <div class="jq-haut">${haut === null ? `<span class="jq-depart">${depart}</span>` : `<span class="jq-lab">${J}</span><span class="jq-rep">${haut}</span>`}</div>
          <div class="jq-bas">${bas === null ? `<span class="jq-depart">${fin}</span>` : `<span class="jq-lab">${Q}</span><span class="jq-q">${esc(bas)}${en ? "?" : " ?"}</span>`}</div>
          <span class="jq-num">${i + 1}</span></div>`);
      }
      const per = +p.format, pages = [];
      for (let i = 0; i < cartes.length; i += per) pages.push(`<div class="page jq n${per}"><div class="jq-grille">${cartes.slice(i, i + per).join("")}</div></div>`);
      if (p.prof) {
        const etapes = [];
        for (let i = 0; i < n; i++) {
          const repTxt = (r) => (r.includes("<svg") || r.includes("<img") || r.includes("jq-img") ? "" : r);
          etapes.push(`<li><b>Carte ${i + 1}</b> · ${boucle || i ? `${J} ${repTxt(boucle ? paires[i].r : paires[i - 1].r) || (en ? paires[boucle ? i : i - 1].q : boucle ? paires[i].q : paires[i - 1].q)}` : depart} → ${boucle || i < n - 1 ? `${Q} ${esc(boucle ? paires[(i + 1) % n].q : paires[i].q)}${en ? "?" : " ?"}` : fin}</li>`);
        }
        pages.push(`<div class="page"><h1 class="ws-title">J'ai… Qui a ? <small class="ws-key">Pour l'enseignant</small></h1>
          <p class="wx-note">${n} cartes${boucle ? ", en boucle : n'importe quelle carte peut commencer, la partie s'arrête quand on revient à la première." : ", de la carte Départ à la carte Fin."} Distribue une carte par élève (ou deux). Ordre de la chaîne :</p>
          <ol class="jq-ordre">${etapes.join("")}</ol></div>`);
      }
      return pages;
    },
  },
  {
    id: "carte-muette", cat: "decouvrir", niveaux: ["CE2", "CM1", "CM2"], college: true, nom: "Carte muette", couleur: "#c9ecd4", desc: "France ou monde, à compléter, avec corrigé", aleatoire: true,
    motsCles: "géographie carte muette france régions fleuves montagnes relief villes monde continents océans",
    params: [
      { key: "carte", label: "Carte", type: "seg", options: [["france", "France"], ["monde", "Monde"]], def: "france" },
      { key: "contenu", label: "Sur la carte", type: "multi", options: (p) => (p.carte === "monde" ? MO_CONTENUS : FR_CONTENUS), def: ["fleuves", "reliefs"] },
      { key: "niveau", label: "Niveau (quels fleuves, montagnes, villes)", type: "seg", options: [["CE2", "CE2"], ["CM1", "CM1"], ["CM2", "CM2"]], def: "CM1" },
      { key: "exercice", label: "Fiche", type: "seg", options: [["nommer", "Numéros à nommer"], ["banque", "Numéros + mots à placer"], ["legendee", "Carte avec les noms (leçon)"], ["vierge", "Fond seul"]], def: "banque" },
      { key: "couleur", label: "En couleur", type: "toggle", def: true },
      { key: "titre", label: "Titre", type: "text", def: "" },
      { key: "corrige", label: "Ajouter le corrigé", type: "toggle", def: true, si: (p) => p.exercice === "nommer" || p.exercice === "banque" },
    ],
    change(p, k) {
      if (k === "carte") { p.contenu = p.carte === "monde" ? ["continents", "oceans"] : ["fleuves", "reliefs"]; return true; }
      const ok = (p.carte === "monde" ? MO_CONTENUS : FR_CONTENUS).map(([c]) => c);
      p.contenu = (p.contenu ?? []).filter((c) => ok.includes(c));
      return k === "exercice";
    },
    render(p, { rnd, esc }) {
      if (!p.contenu.length && p.exercice !== "vierge") return vide("Choisis au moins un élément à mettre sur la carte.");
      const monde = p.carte === "monde";
      const C = monde ? carteMonde(p) : carteFrance(p, esc);
      const titre = p.titre || (monde ? "Carte du monde" : "Carte de France");
      const items = p.exercice === "vierge" ? [] : melange(C.items, rnd).sort((a, b) => a.y - b.y || a.x - b.x);
      // La carte prend la place laissée par la liste et la banque de mots (zone utile 273 mm, en-tête compris).
      const cols = items.length > 14 ? 3 : 2, hListe = p.exercice === "nommer" || p.exercice === "banque" ? Math.ceil(items.length / cols) * 7.6 : 0;
      const hBanque = p.exercice === "banque" ? Math.ceil(items.reduce((s, it) => s + it.nom.length * 2.1 + 9, 0) / 182) * 7.5 + 3 : 0;
      const largeur = 182, hauteur = Math.max(110, Math.min(largeur * C.ratio, 273 - 38 - hListe - hBanque));
      const t = C.txt * Math.max(1, (largeur * C.ratio) / hauteur * 0.9);
      // Carte avec les noms : écarte verticalement les étiquettes qui se chevauchent (boîtes approchées).
      if (p.exercice === "legendee") {
        const T = t * 1.15, boite = (it) => { const w = it.nom.length * T * 0.56; return [it.anc === "start" ? it.x : it.x - w / 2, w]; };
        for (let pass = 0; pass < 40; pass++) {
          let bouge = false;
          for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
            const a = items[i], b = items[j], [ax, aw] = boite(a), [bx, bw] = boite(b), h = T * 1.2;
            if (ax < bx + bw && bx < ax + aw && Math.abs(a.y - b.y) < h) { const d = (h - Math.abs(a.y - b.y)) / 2 + 0.5, s = a.y <= b.y ? 1 : -1; a.y -= s * d; b.y += s * d; bouge = true; }
          }
          if (!bouge) break;
        }
      }
      // Écarte les pastilles qui se chevauchent (quelques passes).
      const rmin = p.exercice === "legendee" ? 0 : t * 2.1;
      for (let pass = 0; pass < 30; pass++) {
        let bouge = false;
        for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
          const a = items[i], b = items[j], dx = b.x - a.x, dy = b.y - a.y, dist = Math.hypot(dx, dy);
          if (dist < rmin) { const k = (rmin - dist) / 2 / (dist || 1), ux = dist ? dx : 1, uy = dist ? dy : 0; a.x -= ux * k; a.y -= uy * k; b.x += ux * k; b.y += uy * k; bouge = true; }
        }
        if (!bouge) break;
      }
      const marque = (it, i, corr) => {
        if (p.exercice === "legendee" || corr === "noms") return `<text x="${it.x.toFixed(1)}" y="${it.y.toFixed(1)}" font-size="${(t * 1.15).toFixed(1)}" font-weight="800" text-anchor="${it.anc ?? "middle"}" dominant-baseline="central" fill="${COUL_NOMS[it.type] ?? "#2b2b45"}"${["Mer", "Océan"].includes(it.type) ? ` font-style="italic"` : ""} stroke="#fff" stroke-width="${t / 4}" paint-order="stroke" class="wx-carte-nom">${esc(it.nom)}</text>`;
        const r = t * 0.85;
        return `<g><circle cx="${it.x.toFixed(1)}" cy="${it.y.toFixed(1)}" r="${r}" fill="#fff" stroke="#e0556a" stroke-width="${t / 8}"/><text x="${it.x.toFixed(1)}" y="${it.y.toFixed(1)}" font-size="${t}" font-weight="900" text-anchor="middle" dominant-baseline="central" fill="#e0556a">${i + 1}</text></g>`;
      };
      const svg = (corr) => `<svg class="wx-carte" viewBox="${C.vb}" width="${largeur}mm" height="${hauteur.toFixed(1)}mm" preserveAspectRatio="xMidYMid meet">${C.fond}${p.exercice === "vierge" ? "" : items.map((it, i) => marque(it, i, corr)).join("")}</svg>`;
      const types = [...new Set(items.map((i) => i.type))];
      const legende = p.exercice === "legendee" || p.exercice === "vierge" ? "" : (corr) => `<ol class="wx-carte-liste wx-c${cols}">${items.map((it, i) => `<li><b>${i + 1}</b><i class="${corr ? "rouge" : ""}">${corr ? esc(it.nom) : ""}</i>${types.length > 1 ? `<small>${esc(it.type)}</small>` : ""}</li>`).join("")}</ol>`;
      const banque = p.exercice === "banque" ? `<div class="wx-banque">${[...items].sort((a, b) => a.nom.localeCompare(b.nom, "fr")).map((it) => `<span>${esc(it.nom)}</span>`).join("")}</div>` : "";
      const consigne = p.exercice === "nommer" ? "Écris le nom de chaque élément numéroté." : p.exercice === "banque" ? "Écris le nom de chaque élément numéroté. Aide-toi des mots ci-dessous." : "";
      const feuille = (corr) => `<div class="page wx-carte-page">${tete(titre, esc, corr, !corr && p.exercice !== "legendee")}${consigne && !corr ? `<p class="ws-consigne"><b class="ws-num">1</b> ${consigne}</p>` : ""}
        <div class="wx-carte-box">${svg(corr ? "num" : "")}</div>${!corr ? banque : ""}${legende ? legende(corr) : ""}</div>`;
      const pages = [tasserCarte(feuille(false))];
      if (p.corrige && legende) pages.push(tasserCarte(feuille(true)));
      return pages;
    },
  },
];

// La hauteur de la carte est estimée avant le rendu ; si la liste et la banque de mots prennent plus de place que prévu
// (beaucoup d'éléments, noms longs), on mesure la feuille et on réduit la carte d'autant (elle garde ses proportions).
function tasserCarte(html) {
  const box = document.createElement("div");
  box.style.cssText = "position:fixed;left:-10000px;top:0;visibility:hidden;pointer-events:none";
  box.innerHTML = html; document.body.append(box);
  const page = box.firstElementChild, svg = page.querySelector(".wx-carte");
  for (let i = 0; i < 3 && svg && page.scrollHeight > page.clientHeight + 1; i++) {
    const trop = ((page.scrollHeight - page.clientHeight) * 25.4) / 96 + 1, h = parseFloat(svg.getAttribute("height"));
    svg.setAttribute("height", Math.max(70, h - trop).toFixed(1) + "mm");
  }
  const out = page.outerHTML;
  box.remove();
  return out;
}

// Fiche d'exercices : un bloc par exercice choisi (dans l'ordre de la liste), puis le corrigé sur une nouvelle page.
export function ficheExos(p, rnd, esc, liste, gen, avant = "") {
  const choisis = liste.map(([k]) => k).filter((k) => p.exos.includes(k));
  if (!choisis.length) return vide("Choisis au moins un exercice.");
  // Même graine pour la fiche et son corrigé : on tire les exercices une fois par version.
  const etat = rnd();
  const faire = (corrige) => {
    const r = (() => { let a = Math.floor(etat * 4294967296) >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();
    const blocs = [];
    if (avant && !corrige) blocs.push(avant);
    let num = 1;
    for (const k of choisis) { const ex = gen(k, r, p, corrige); if (ex) blocs.push(section(num++, ex[0], ex[1], "ex-" + k)); }
    return paginer(blocs, { debut: tete(p.titre, esc, corrige, !corrige), suite: corrige ? "" : `<div class="wx-suite-tete">${esc(p.titre)} (suite)</div>` });
  };
  return [...faire(false), ...(p.corrige ? faire(true) : [])];
}
