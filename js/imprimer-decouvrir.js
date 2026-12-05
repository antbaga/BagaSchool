// Découvrir le monde à imprimer (v0.127) : frise chronologique, exercices d'histoire, pays et capitales.
// Données de l'app : repères et frises de Découvrir > Histoire (data/decouvrir/histoire-reperes.js, programmes 2026 et repères
// « hors programme » signalés), pays et capitales de Découvrir > Le monde (data/decouvrir/monde-infos.js).
// Contrat des générateurs : voir imprimer.js. Dimensions en mm ; frise sur une page A4 à l'italienne (zone utile 269 × 186).

import { PERIODES, REPERES, FRISES } from "./data/decouvrir/histoire-reperes.js";
import { CONTINENTS, PAYS_INFO } from "./data/decouvrir/monde-infos.js";
import { ficheExos, tete, rep, liste } from "./imprimer-plus.js";
import { picto } from "./pictos.js";
import { ajuste } from "./imprimer-jeux.js";

const NIV = ["CP", "CE1", "CE2", "CM1", "CM2"], NI = (n) => NIV.indexOf(n);
const melange = (a, rnd) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const f2 = (x) => +x.toFixed(2);
const vide = (msg, pay = false) => [`<div class="page ${pay ? "paysage" : ""}"><div class="ws-empty">${msg}</div></div>`];
const nb = (n) => (Math.abs(n) >= 10000 ? Math.round(n).toLocaleString("fr-FR") : String(Math.round(n)));
const fmtAn = (y) => (y < 0 ? `${nb(-y)} av. J.-C.` : y === 0 ? "an 1" : nb(y));
const ROM = [[1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"], [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
const romain = (n) => ROM.reduce((s, [v, r]) => { while (n >= v) { s += r; n -= v; } return s; }, "");
const siecleTxt = (y) => { const k = Math.ceil(y / 100); return `${romain(k)}<sup>${k === 1 ? "er" : "e"}</sup> siècle`; };
const BASTILLE = REPERES.find((r) => r.id === "bastille")?.v ?? 1789.53;
const perDe = (v) => (v < -3000 ? 0 : v < 476 ? 1 : v < 1492 ? 2 : v < BASTILLE ? 3 : 4);
const en1789 = (r) => !r.b && r.v >= 1789 && r.v < 1790;
const dispo = (p) => REPERES.filter((r) => NI(r.n) <= NI(p.niveau) && (p.hp || !r.hp));
const niveauParam = { key: "niveau", label: "Niveau (quels repères)", type: "seg", options: [["CE1", "CE1"], ["CE2", "CE2"], ["CM1", "CM1"], ["CM2", "CM2"]], def: "CM1" };
const hpParam = { key: "hp", label: "Ajouter des repères hors programme", type: "toggle", def: false };

// =====================================================================
// FRISE CHRONOLOGIQUE
// =====================================================================
// Frises proposées : la grande frise des périodes (pas à l'échelle, mêmes largeurs que l'outil), puis les frises de période de l'outil.
const POIDS = [1.4, 1.2, 1.15, 1.05, 1.25];
const FRISES_IMP = [["periodes", "Les grandes périodes"], ...FRISES.filter((f) => !f.mois).map((f) => [f.id, `${f.nom} (${f.sous})`])];
// Échelle : année -> x (mm) sur [x0, x1].
function echelle(fr, x0, x1) {
  if (fr === "periodes") {
    const tot = POIDS.reduce((a, b) => a + b, 0), bornes = [-3000, 476, 1492, 1789];
    const larg = POIDS.map((w) => ((x1 - x0) * w) / tot), deb = larg.map((_, i) => x0 + larg.slice(0, i).reduce((a, b) => a + b, 0));
    const fin = [-3000, 476, 1492, BASTILLE, new Date().getFullYear() + 1], debA = [-40000, -3000, 476, 1492, BASTILLE];
    return (v) => { const i = perDe(v), t = Math.min(1, Math.max(0, (v - debA[i]) / (fin[i] - debA[i]))); return deb[i] + t * larg[i]; };
  }
  return (v) => x0 + ((v - fr.a) / (fr.b - fr.a)) * (x1 - x0);
}
function svgFrise(p, frId, reps, mode, corrige, W, esc) {
  const fr = frId === "periodes" ? "periodes" : FRISES.find((f) => f.id === frId);
  const x0 = 6, x1 = W - 6, X = echelle(fr, x0, x1);
  const placer = mode === "placer" || mode === "vierge";
  const lanes = placer ? 0 : 3, laneH = 20, haut = placer ? 20 : lanes * laneH + 4, bandH = placer ? 16 : 13, yb = haut, yAxe = yb + bandH;
  const H = yAxe + 9 + (placer ? 20 : lanes * laneH + 2);
  let s = "";
  // bande des périodes
  if (fr === "periodes") {
    PERIODES.forEach((pe, i) => {
      const a = X(i === 0 ? -40000 : [-3000, -3000, 476, 1492, BASTILLE][i]), b = i === 4 ? x1 : X([-3000, 476, 1492, BASTILLE][i]);
      const nom = corrige || mode !== "completer" ? pe.nom : "";
      s += `<rect x="${f2(a)}" y="${yb}" width="${f2(b - a)}" height="${bandH}" fill="${p.couleur ? pe.coul : "#fff"}" stroke="#2b2b45" stroke-width=".35"/>`;
      if (mode === "vierge" && !corrige) return;
      if (!nom) return;
      // Nom de la période ajusté à sa case (« Époque contemporaine » passe sur deux lignes si besoin).
      const aj = ajuste(nom, b - a - (i === 4 ? 6 : 3), bandH - 2, 4.8), lh = aj.fs * 1.1, y0 = yb + bandH / 2 - (aj.lignes.length - 1) * lh / 2;
      s += `<text x="${f2((a + b - (i === 4 ? 3 : 0)) / 2)}" font-size="${f2(aj.fs)}" font-weight="900" text-anchor="middle" dominant-baseline="central" fill="${corrige && mode === "completer" ? "#e0475c" : "#2b2b45"}">${aj.lignes.map((l, k) => `<tspan x="${f2((a + b - (i === 4 ? 3 : 0)) / 2)}" y="${f2(y0 + k * lh)}">${esc(l)}</tspan>`).join("")}</text>`;
    });
    s += `<path d="M${x1 - 3},${yb - 2} L${x1 + 3},${yb + bandH / 2} L${x1 - 3},${yb + bandH + 2}" fill="none" stroke="#2b2b45" stroke-width=".5"/>`;
    // bornes
    const B = [[-3000, "3000 av. J.-C."], [476, "476"], [1492, "1492"], [BASTILLE, "1789"]];
    for (const [v, t] of B) {
      const x = X(v);
      s += `<line x1="${f2(x)}" x2="${f2(x)}" y1="${yb - 2}" y2="${yAxe + 2}" stroke="#2b2b45" stroke-width=".6"/>`;
      if (mode === "completer" && !corrige) s += `<rect x="${f2(x - 11)}" y="${yAxe + 3}" width="22" height="6.5" rx="1" fill="#fff" stroke="#9a94ad" stroke-width=".3"/>`;
      else if (mode !== "vierge" || corrige) s += `<text x="${f2(x)}" y="${yAxe + 7}" font-size="3.6" font-weight="800" text-anchor="middle" fill="${corrige && mode === "completer" ? "#e0475c" : "#2b2b45"}">${t}</text>`;
    }
    s += `<text x="${x1}" y="${yAxe + 7}" font-size="3.2" font-weight="700" text-anchor="end" fill="#6b6585">aujourd'hui</text>`;
  } else {
    // bande colorée selon la période des années couvertes, graduations
    for (let i = 0; i < 5; i++) {
      const debs = [-1e7, -3000, 476, 1492, BASTILLE, 1e7], a = Math.max(fr.a, debs[i]), b = Math.min(fr.b, debs[i + 1]);
      if (b > a) s += `<rect x="${f2(X(a))}" y="${yb}" width="${f2(X(b) - X(a))}" height="${bandH}" fill="${p.couleur ? PERIODES[i].coul : "#fff"}"/>`;
    }
    s += `<rect x="${x0}" y="${yb}" width="${x1 - x0}" height="${bandH}" fill="none" stroke="#2b2b45" stroke-width=".35"/>`;
    s += `<path d="M${x1 - 1},${yb - 2} L${x1 + 4},${yb + bandH / 2} L${x1 - 1},${yb + bandH + 2}" fill="none" stroke="#2b2b45" stroke-width=".5"/>`;
    const premier = Math.ceil(fr.a / fr.min) * fr.min;
    for (let v = premier; v <= fr.b + 1e-9; v += fr.min) {
      const vv = +v.toFixed(4), maj = Math.abs(vv / fr.maj - Math.round(vv / fr.maj)) < 1e-6, x = X(vv);
      s += `<line x1="${f2(x)}" x2="${f2(x)}" y1="${maj ? yb : yAxe - 3}" y2="${yAxe + (maj ? 2 : 0)}" stroke="#2b2b45" stroke-width="${maj ? 0.5 : 0.25}"/>`;
      if (maj) s += `<text x="${f2(x)}" y="${yAxe + 6.5}" font-size="3.4" font-weight="800" text-anchor="middle" fill="#2b2b45">${fmtAn(vv)}</text>`;
    }
  }
  if (placer) return { svg: `<svg class="fx-frise" viewBox="0 0 ${W} ${f2(H)}" width="${W}mm" height="${f2(H)}mm">${s}</svg>`, H };
  // repères : étiquettes placées sur 3 rangées au-dessus et 3 en dessous, sans chevauchement
  const wL = 41, gap = 2, rangs = Array.from({ length: lanes * 2 }, () => []);
  const ordreRangs = [0, 3, 1, 4, 2, 5]; // haut 1, bas 1, haut 2…
  const poses = reps.map((r) => {
    const x = X(r.v), g = Math.min(Math.max(x - wL / 2, 0), W - wL);
    let k = ordreRangs.find((k) => rangs[k].every(([a, b]) => g + wL + gap <= a || g >= b + gap));
    if (k === undefined) k = ordreRangs.reduce((m, k) => (rangs[k].length < rangs[m].length ? k : m), 0);
    rangs[k].push([g, g + wL]);
    return { r, x, g, k };
  });
  poses.forEach(({ r, x, g, k }, i) => {
    const dessus = k < lanes, j = k % lanes, yL = dessus ? haut - 4 - (j + 1) * laneH + 2 : yAxe + 9 + j * laneH + 1, hL = laneH - 3;
    const yAncre = dessus ? yL + hL : yL;
    const montrer = mode === "lecon" || corrige;
    s += `<line x1="${f2(x)}" x2="${f2(x)}" y1="${dessus ? yb : yAxe}" y2="${f2(yAncre)}" stroke="#e0475c" stroke-width=".35" stroke-dasharray="${montrer ? "none" : "1 .8"}"/>`;
    s += `<circle cx="${f2(x)}" cy="${dessus ? yb : yAxe}" r="1.1" fill="#e0475c"/>`;
    if (r.f !== undefined && montrer) s += `<rect x="${f2(Math.min(x, X(r.f)))}" y="${dessus ? yb - 1.6 : yAxe + 0.4}" width="${f2(Math.max(0.8, Math.abs(X(r.f) - x)))}" height="1.2" fill="#e0475c"/>`;
    s += `<rect x="${f2(g)}" y="${f2(yL)}" width="${wL}" height="${hL}" rx="1.6" fill="#fff" stroke="${montrer ? "#e0475c" : "#9a94ad"}" stroke-width="${montrer ? 0.4 : 0.3}"/>`;
    s += `<text x="${f2(g + 1.6)}" y="${f2(yL + 3.4)}" font-size="2.8" font-weight="900" fill="#6b6585">${i + 1}</text>`;
    if (montrer) {
      // Date puis événement, en texte SVG (lignes calculées sur la vraie police) : le PDF garde le texte net.
      const d = ajuste(r.d, wL - 6, 3.6, 3.3), t = ajuste(r.t, wL - 6, hL - 6, 3.5);
      s += `<text x="${f2(g + 4.5)}" y="${f2(yL + 3.6)}" font-size="${f2(d.fs)}" font-weight="900" fill="#e0475c">${esc(d.lignes.join(" "))}</text>`;
      s += `<text x="${f2(g + 4.5)}" y="${f2(yL + 4.9 + t.fs * 0.85)}" font-size="${f2(t.fs)}" font-weight="700" fill="#2b2b45">${t.lignes.map((l, k) => `<tspan x="${f2(g + 4.5)}" dy="${k ? f2(t.fs * 1.15) : 0}">${esc(l)}</tspan>`).join("")}</text>`;
    }
  });
  return { svg: `<svg class="fx-frise" viewBox="0 0 ${W} ${f2(H)}" width="${W}mm" height="${f2(H)}mm">${s}</svg>`, H };
}
function choisirReperes(p, frId, rnd) {
  let reps;
  if (frId === "periodes") reps = dispo(p).filter((r) => !r.b && !en1789(r) && r.v >= -40000);
  else { const fr = FRISES.find((f) => f.id === frId); const fin = fr.per < 4 ? Math.min(fr.b, [-3000, 476, 1492, BASTILLE][fr.per] + 1) : fr.b; reps = dispo(p).filter((r) => r.v >= fr.a && r.v < fin && !(fr.id !== "an-1789" && en1789(r) && r.id !== "bastille")); }
  const prog = melange(reps.filter((r) => !r.hp), rnd), hors = melange(reps.filter((r) => r.hp), rnd);
  return [...prog, ...hors].slice(0, +p.nombre).sort((a, b) => a.v - b.v);
}

// =====================================================================
// EXERCICES D'HISTOIRE
// =====================================================================
const EXOS_HI = [["relier", "Relier la date et l'événement"], ["ordre", "Ranger dans l'ordre"], ["periode", "Dans quelle période ?"], ["siecle", "En quel siècle ?"], ["date", "Écrire la date"]];
function exoHistoire(id, rnd, p, corrige, esc) {
  const pers = p.periodes?.length ? p.periodes.map(Number) : [0, 1, 2, 3, 4];
  const base = dispo(p).filter((r) => !r.b && pers.includes(perDe(r.v)));
  const tirer = (n, filtre = () => true) => melange(base.filter(filtre), rnd).slice(0, n);
  const unique = (xs) => { const vus = new Set(); return xs.filter((r) => (vus.has(r.d) ? false : vus.add(r.d))); };
  if (id === "relier") {
    const rs = unique(tirer(+p.n + 3)).slice(0, Math.min(7, +p.n));
    if (rs.length < 3) return null;
    const droite = melange(rs.map((_, i) => i), rnd), H = 13;
    const lignes = corrige ? rs.map((_, i) => `<line x1="2" y1="${i * H + H / 2}" x2="28" y2="${droite.indexOf(i) * H + H / 2}" stroke="#e0475c" stroke-width=".6"/>`).join("") : "";
    return ["Relie chaque date à l'événement qui lui correspond.", `<div class="ax-relier fx-relier" style="--h:${H}mm;--n:${rs.length}">
      <div class="ax-rg">${rs.map((r) => `<div><b class="fx-date">${esc(r.d)}</b><i class="ax-pt"></i></div>`).join("")}</div>
      <svg class="ax-rl" viewBox="0 0 30 ${rs.length * H}" width="30mm" height="${rs.length * H}mm" preserveAspectRatio="none">${lignes}</svg>
      <div class="ax-rd">${droite.map((i) => `<div><i class="ax-pt"></i><span>${esc(rs[i].t)}</span></div>`).join("")}</div></div>`];
  }
  if (id === "ordre") {
    const rs = unique(tirer(12)).slice(0, Math.min(6, Math.max(4, +p.n - 2)));
    if (rs.length < 3) return null;
    const tri = [...rs].sort((a, b) => a.v - b.v), lettres = "ABCDEFGH";
    const affiches = melange(rs, rnd);
    return ["Range ces événements du plus ancien au plus récent : écris les lettres dans l'ordre.", `<ul class="fx-ordre">${affiches.map((r, i) => `<li><b>${lettres[i]}</b> ${esc(r.t)}${p.datesOrdre ? ` <small>(${esc(r.d)})</small>` : ""}</li>`).join("")}</ul>
      <div class="wx-cases">${tri.map((r, i) => `${i ? "<span>→</span>" : ""}<b class="wx-case court">${corrige ? lettres[affiches.indexOf(r)] : ""}</b>`).join("")}</div>`];
  }
  if (id === "periode") {
    const rs = tirer(+p.n);
    if (!rs.length) return null;
    return ["Écris la période de chaque événement : Préhistoire, Antiquité, Moyen Âge, Temps modernes, Époque contemporaine.", liste(rs.map((r) => `<span class="fx-ev">${esc(r.t)} <small>${esc(r.d)}</small></span>${rep(corrige, PERIODES[perDe(r.v)].nom, "large")}`), 1)];
  }
  if (id === "siecle") {
    const rs = tirer(+p.n, (r) => r.v >= 1 && /^\d{1,4}$/.test(r.d.trim()));
    if (!rs.length) return null;
    return ["En quel siècle a eu lieu chaque événement ? Écris le siècle en chiffres romains.", liste(rs.map((r) => `<span class="fx-ev"><b>${esc(r.d)}</b> · ${esc(r.t)}</span>${rep(corrige, siecleTxt(Math.floor(r.v)), "moyen")}`), 1)];
  }
  if (id === "date") {
    const rs = tirer(+p.n, (r) => !/vers|environ|siècle/i.test(r.d));
    if (!rs.length) return null;
    return ["Écris la date de chaque événement.", liste(rs.map((r) => `<span class="fx-ev">${esc(r.t)}</span>${rep(corrige, esc(r.d), "moyen")}`), 1)];
  }
  return null;
}

// =====================================================================
// PAYS ET CAPITALES
// =====================================================================
const CONT_OPTS = Object.entries(CONTINENTS).filter(([k]) => k !== "an");
const PALIER = { CE2: 1, CM1: 2, CM2: 3 };
const EXOS_PAYS = [["relier", "Relier le pays et sa capitale"], ["capitale", "Écrire la capitale"], ["pays", "Écrire le pays"], ["continent", "Sur quel continent ?"], ["tableau", "Tableau à compléter"]];
function exoPays(id, rnd, p, corrige, esc) {
  const conts = p.continents?.length ? p.continents : ["eu"];
  // Pays dont la capitale porte le même nom (Luxembourg, Monaco, Vatican…) : sans intérêt pour l'exercice.
  const nu = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const evident = (nom, cap) => nu(cap) === nu(nom) || nu(cap).startsWith(nu(nom) + "-") || nu(cap).startsWith(nu(nom) + " ");
  const base = Object.values(PAYS_INFO).filter(([nom, cap, c, pal]) => cap && pal >= 1 && pal <= PALIER[p.niveau] && conts.includes(c) && !evident(nom, cap));
  const tirer = (n) => melange(base, rnd).slice(0, n);
  if (id === "relier") {
    const ps = tirer(Math.min(8, +p.n));
    if (ps.length < 3) return null;
    const droite = melange(ps.map((_, i) => i), rnd), H = 11;
    const lignes = corrige ? ps.map((_, i) => `<line x1="2" y1="${i * H + H / 2}" x2="38" y2="${droite.indexOf(i) * H + H / 2}" stroke="#e0475c" stroke-width=".6"/>`).join("") : "";
    return ["Relie chaque pays à sa capitale.", `<div class="ax-relier fx-relier" style="--h:${H}mm;--n:${ps.length}">
      <div class="ax-rg">${ps.map(([nom]) => `<div><span>${esc(nom)}</span><i class="ax-pt"></i></div>`).join("")}</div>
      <svg class="ax-rl" viewBox="0 0 40 ${ps.length * H}" width="40mm" height="${ps.length * H}mm" preserveAspectRatio="none">${lignes}</svg>
      <div class="ax-rd">${droite.map((i) => `<div><i class="ax-pt"></i><span>${esc(ps[i][1])}</span></div>`).join("")}</div></div>`];
  }
  if (id === "capitale" || id === "pays") {
    const ps = tirer(+p.n);
    if (!ps.length) return null;
    const banque = p.banque ? `<div class="wx-banque">${melange(ps, rnd).map((x) => `<span>${esc(id === "capitale" ? x[1] : x[0])}</span>`).join("")}</div>` : "";
    return [id === "capitale" ? "Écris la capitale de chaque pays." : "Écris le pays dont c'est la capitale.", banque + liste(ps.map(([nom, cap]) => id === "capitale"
      ? `<span class="fx-nw">${esc(nom)}</span>${rep(corrige, esc(cap), "fx-rl")}` : `<span class="fx-nw">${esc(cap)}</span>${rep(corrige, esc(nom), "fx-rl")}`), 2)];
  }
  if (id === "continent") {
    const tous = Object.values(PAYS_INFO).filter(([, cap, , pal]) => cap && pal >= 1 && pal <= PALIER[p.niveau]);
    const ps = melange(tous, rnd).slice(0, +p.n);
    return [`Écris le continent de chaque pays : ${CONT_OPTS.map(([, n]) => n).join(", ")}.`, liste(ps.map(([nom, , c]) => `<span class="fx-nw">${esc(nom)}</span>${rep(corrige, esc(CONTINENTS[c]), "fx-rl")}`), 2)];
  }
  if (id === "tableau") {
    const ps = tirer(+p.n);
    if (!ps.length) return null;
    const cell = (v, cache) => `<td class="${cache ? "trou" : ""}">${cache ? (corrige ? `<b class="rouge">${esc(v)}</b>` : "") : esc(v)}</td>`;
    return ["Complète le tableau.", `<table class="fx-tab"><tr><th>Pays</th><th>Capitale</th><th>Continent</th></tr>${ps.map(([nom, cap, c]) => {
      const k = Math.floor(rnd() * 3);
      return `<tr>${cell(nom, k === 0)}${cell(cap, k === 1)}${cell(CONTINENTS[c], k === 2)}</tr>`;
    }).join("")}</table>`];
  }
  return null;
}

export const GEN_DECOUVRIR = [
  {
    id: "frise", cat: "decouvrir", niveaux: ["CE1", "CE2", "CM1", "CM2"], college: true, nom: "Frise chronologique", couleur: "#ffe3a3", desc: "Leçon, repères à retrouver ou à placer, frise vierge", aleatoire: true,
    motsCles: "histoire frise chronologique périodes repères dates préhistoire antiquité moyen âge temps modernes contemporaine",
    params: [
      { key: "frise", label: "Frise", type: "select", options: FRISES_IMP, def: "periodes" },
      { key: "mode", label: "Fiche", type: "seg", options: [["lecon", "Leçon (tout est écrit)"], ["completer", "Étiquettes à coller"], ["placer", "Dates à placer"], ["vierge", "Frise vierge"]], def: "completer" },
      niveauParam,
      { key: "nombre", label: "Nombre de repères", type: "seg", options: [["6", "6"], ["8", "8"], ["10", "10"], ["12", "12"]], def: "8", si: (p) => p.mode !== "vierge" },
      hpParam,
      { key: "couleur", label: "Périodes en couleur", type: "toggle", def: true },
      { key: "titre", label: "Titre (sinon le nom de la frise)", type: "text", def: "" },
      { key: "corrige", label: "Ajouter le corrigé", type: "toggle", def: true, si: (p) => p.mode === "completer" || p.mode === "placer" },
    ],
    change(p, k) { return k === "mode"; },
    render(p, { rnd, esc }) {
      const frId = FRISES_IMP.some(([k]) => k === p.frise) ? p.frise : "periodes";
      const nom = FRISES_IMP.find(([k]) => k === frId)[1], titre = p.titre || (frId === "periodes" ? "Les grandes périodes de l'histoire" : `Frise : ${nom}`);
      const reps = p.mode === "vierge" ? [] : choisirReperes(p, frId, rnd);
      if (p.mode !== "vierge" && reps.length < 2) return vide("Pas assez de repères pour cette frise à ce niveau. Choisis un niveau plus haut ou ajoute les repères hors programme.", true);
      const W = 269, note = frId === "periodes" ? `<p class="fx-note">${picto("ruler")} Frise non proportionnelle : les périodes n'ont pas la même durée (la Préhistoire dure environ 3 millions d'années).</p>` : "";
      const consigne = { lecon: "", completer: "Découpe les étiquettes et colle chacune dans la case qui porte son numéro.", placer: "Place chaque événement sur la frise : trace un trait à sa date et écris son numéro.", vierge: "" }[p.mode];
      const cons = consigne ? `<p class="ws-consigne"><b class="ws-num">1</b> ${consigne}</p>` : "";
      const feuille = (corr) => {
        const { svg } = svgFrise(p, frId, reps, p.mode, corr, W, esc);
        const liste = p.mode === "placer" ? `<ol class="fx-placer">${reps.map((r) => `<li><b>${esc(r.d)}</b> ${esc(r.t)}</li>`).join("")}</ol>` : "";
        // Corrigé de « Dates à placer » : la même frise en mode leçon.
        const svgCorr = p.mode === "placer" && corr ? svgFrise(p, frId, reps, "lecon", true, W, esc).svg : svg;
        return `<div class="page paysage fx-page">${tete(titre, esc, corr, !corr && p.mode !== "lecon")}${corr ? "" : cons}<div class="fx-box">${svgCorr}</div>${note}${corr && p.mode === "placer" ? "" : liste}</div>`;
      };
      const pages = [feuille(false)];
      if (p.mode === "completer") {
        // Étiquettes à découper : le numéro, la date et l'événement (deux jeux si la place le permet).
        const etq = reps.map((r, i) => `<div class="fx-etq"><b>${i + 1}</b><span><em>${esc(r.d)}</em>${esc(r.t)}</span></div>`).join("");
        pages.push(`<div class="page paysage fx-page"><h1 class="ws-title">${esc(titre)} <small class="ws-key">Étiquettes</small></h1>
          <p class="fx-note">${picto("scissors")} À découper. Plusieurs jeux par feuille pour plusieurs élèves.</p><div class="fx-etqs">${etq}${reps.length <= 6 ? etq : ""}</div></div>`);
      }
      if (p.corrige && (p.mode === "completer" || p.mode === "placer")) pages.push(feuille(true));
      return pages;
    },
  },
  {
    id: "histoire-exos", cat: "decouvrir", niveaux: ["CE1", "CE2", "CM1", "CM2"], nom: "Exercices d'histoire", couleur: "#ffd7bf", desc: "Dates et événements, ordre, périodes, siècles", aleatoire: true,
    motsCles: "histoire exercices dates événements siècles chiffres romains périodes chronologie",
    params: [
      { key: "titre", label: "Titre", type: "text", def: "Histoire" },
      { key: "exos", label: "Exercices", type: "multi", options: EXOS_HI, def: ["relier", "ordre", "periode"] },
      { key: "periodes", label: "Périodes", type: "multi", options: PERIODES.map((pe, i) => [String(i), pe.nom]), def: ["0", "1", "2", "3", "4"], toutRien: true },
      niveauParam,
      hpParam,
      { key: "datesOrdre", label: "Ranger dans l'ordre : avec les dates", type: "toggle", def: false, si: (p) => p.exos?.includes("ordre") },
      { key: "n", label: "Questions par exercice", type: "seg", options: [["4", "4"], ["6", "6"], ["8", "8"]], def: "6" },
      { key: "corrige", label: "Ajouter le corrigé", type: "toggle", def: true },
    ],
    change(p, k) { return k === "exos"; },
    render(p, { rnd, esc }) { return ficheExos(p, rnd, esc, EXOS_HI, (id, r, q, c) => exoHistoire(id, r, q, c, esc)); },
  },
  {
    id: "pays-capitales", cat: "decouvrir", niveaux: ["CE2", "CM1", "CM2"], college: true, nom: "Pays et capitales", couleur: "#c9ecd4", desc: "Relier, compléter, continents, par continent et par niveau", aleatoire: true,
    motsCles: "géographie pays capitales continents monde europe afrique asie amérique océanie",
    params: [
      { key: "titre", label: "Titre", type: "text", def: "Pays et capitales" },
      { key: "exos", label: "Exercices", type: "multi", options: EXOS_PAYS, def: ["relier", "capitale", "tableau"] },
      { key: "continents", label: "Continents", type: "multi", options: CONT_OPTS, def: ["eu"] },
      { key: "niveau", label: "Pays", type: "seg", options: [["CE2", "Très connus (CE2)"], ["CM1", "Connus (CM1)"], ["CM2", "Tous (CM2)"]], def: "CM1" },
      { key: "banque", label: "Mots à recopier", type: "toggle", def: true, si: (p) => p.exos?.some((e) => e === "capitale" || e === "pays") },
      { key: "n", label: "Questions par exercice", type: "seg", options: [["4", "4"], ["6", "6"], ["8", "8"]], def: "6" },
      { key: "corrige", label: "Ajouter le corrigé", type: "toggle", def: true },
    ],
    change(p, k) { return k === "exos"; },
    render(p, { rnd, esc }) { return ficheExos(p, rnd, esc, EXOS_PAYS, (id, r, q, c) => exoPays(id, r, q, c, esc)); },
  },
];
