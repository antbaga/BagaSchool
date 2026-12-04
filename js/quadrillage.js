// Maths : Quadrillage, du CP au CM2. Quatre activités au tableau sur un quadrillage :
//  - Symétrie : compléter une figure (cases coloriées ou traits) par symétrie axiale, axe vertical, horizontal ou oblique ;
//  - Reproduire : reproduire une figure sur quadrillage ou sur points, à la même taille ou en l'agrandissant ;
//  - Repérage : colorier une case donnée (C4), lire la case d'un objet, coloriage codé ;
//  - Déplacements : programmer le trajet d'un robot (flèches, ou avancer/tourner) ou lire un programme.
// Même format que les autres outils : { id, nom, icone, couleur, desc, mount(el, ctx) -> cleanup }.
// Les réglages par niveau sont dans les tables *_NIV ci-dessous, pour être relus et ajustés.
// Convention retenue pour le repérage : lettres des colonnes en haut, numéros des lignes à gauche, de haut en bas (« C4 »).
import { niveauJeux, segNiveau, surNiveau, rang } from "./niveau.js";
import { picto } from "./pictos.js";
import { illuSvg } from "./illus.js";
import { moinsAnim } from "./anim.js";

const S = 40; // côté d'un carreau, en unités du SVG
const ENCRE = "#3b3355";
const COULEURS = [["#ef6461", "rouge"], ["#4d8ef0", "bleu"], ["#f5c542", "jaune"], ["#4cbb6c", "vert"], ["#a77bdb", "violet"], ["#f59a4d", "orange"], ["#f799bd", "rose"], ["#a8754f", "marron"], ["#8ad4f2", "bleu ciel"], ["#454056", "noir"], ["#f3d7a1", "beige"]];
const NOIR = 9;
const LETTRES = "ABCDEFGHIJKLMNOP";
const CLE_REGLAGES = "bagaschool-quadrillage";

const hasard = (n) => Math.floor(Math.random() * n);
const entre = (a, b) => a + hasard(b - a + 1);
const choix = (a) => a[hasard(a.length)];
const melange = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = hasard(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const des = (niv, min) => rang(niv) >= rang(min);
const cle = (c, r) => `${c},${r}`;
const deCle = (k) => k.split(",").map(Number);
const nomCase = (c, r) => `${LETTRES[c]}${r + 1}`;
const pgcd = (a, b) => (b ? pgcd(b, a % b) : Math.abs(a));
const svgPt = (svg, e) => { const m = svg.getScreenCTM(); if (!m) return [0, 0]; const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()); return [p.x / S, p.y / S]; };

// Un segment entre deux nœuds → segments élémentaires (entre nœuds consécutifs), sous forme de clés « x1,y1,x2,y2 »
// dont l'ordre des extrémités ne compte pas : deux tracés se comparent clé par clé.
function decoupe(x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1, g = pgcd(dx, dy); if (!g) return [];
  const sx = dx / g, sy = dy / g, out = [];
  for (let i = 0; i < g; i++) out.push(cleSeg(x1 + i * sx, y1 + i * sy, x1 + (i + 1) * sx, y1 + (i + 1) * sy));
  return out;
}
const cleSeg = (a, b, c, d) => (a < c || (a === c && b <= d) ? `${a},${b},${c},${d}` : `${c},${d},${a},${b}`);
const unites = (segs) => { const s = new Set(); for (const [a, b, c, d] of segs) for (const k of decoupe(a, b, c, d)) s.add(k); return s; };

// =====================================================================
// 1. RÉGLAGES PAR NIVEAU (à relire)
// =====================================================================

// Symétrie. axes : v vertical, h horizontal, o oblique (diagonale). types : cases à colorier, traits à tracer.
// hw : nombre de carreaux d'un côté de l'axe ; lignes : hauteur ; n : nombre de cases de la figure ; couls : couleurs ;
// droit : traits seulement horizontaux et verticaux ; etapes : nombre de sommets de la ligne brisée.
const SYM_NIV = {
  CP: { axes: ["v"], types: ["cases"], hw: 4, lignes: 7, n: [6, 8], couls: 1 },
  CE1: { axes: ["v", "h"], types: ["cases", "traits"], hw: 5, lignes: 8, n: [8, 12], couls: 2, droit: true, etapes: [2, 3] },
  CE2: { axes: ["v", "h"], types: ["cases", "traits"], hw: 6, lignes: 9, n: [11, 15], couls: 3, etapes: [3, 4] },
  CM1: { axes: ["v", "h", "o"], types: ["cases", "traits"], hw: 6, lignes: 10, n: [13, 18], couls: 3, etapes: [3, 5] },
  CM2: { axes: ["v", "h", "o"], types: ["cases", "traits"], hw: 7, lignes: 10, n: [15, 22], couls: 3, etapes: [4, 5] },
};
// Reproduire. blob : contour d'un groupe de cases (côtés horizontaux et verticaux) ; poly : polygone quelconque ;
// agrandir : propose « Agrandir × 2 » ; diag : ajoute une diagonale dans la figure.
const REP_NIV = {
  CP: { l: 5, h: 5, type: "blob", n: [4, 6] },
  CE1: { l: 6, h: 6, type: "blob", n: [6, 9] },
  CE2: { l: 7, h: 6, type: "poly", pts: [4, 5] },
  CM1: { l: 8, h: 7, type: "poly", pts: [5, 6], agrandir: true },
  CM2: { l: 8, h: 7, type: "poly", pts: [5, 7], agrandir: true, diag: true },
};
// Repérage : taille du quadrillage (colonnes × lignes) et nombre d'objets à situer.
const RP_NIV = { CP: { c: 5, r: 5, obj: 4 }, CE1: { c: 6, r: 6, obj: 5 }, CE2: { c: 8, r: 7, obj: 6 }, CM1: { c: 10, r: 8, obj: 6 }, CM2: { c: 10, r: 10, obj: 7 } };
// Déplacements : taille, rochers, longueur minimale du trajet, codage proposé par défaut (abs : flèches ; rel : avancer/tourner).
const DP_NIV = {
  CP: { n: 5, rochers: 0, lmin: 3, codage: "abs" },
  CE1: { n: 6, rochers: 3, lmin: 4, codage: "abs" },
  CE2: { n: 7, rochers: 5, lmin: 5, codage: "abs", rel: true },
  CM1: { n: 8, rochers: 7, lmin: 6, codage: "rel", rel: true },
  CM2: { n: 8, rochers: 9, lmin: 7, codage: "rel", rel: true },
};

// Dessins symétriques (moitié gauche, la droite est le miroir) : une lettre par case, « . » vide.
// r rouge, b bleu, j jaune, v vert, p violet, o orange, R rose, m marron, c bleu ciel, n noir, s beige.
const CODE_COUL = { r: 0, b: 1, j: 2, v: 3, p: 4, o: 5, R: 6, m: 7, c: 8, n: 9, s: 10 };
const DESSINS = [
  { nom: "Le cœur", niv: "CP", moitie: [".rr..", "rrrr.", "rrRrr", "rrrrr", ".rrrr", "..rrr", "...rr", "....r"] },
  { nom: "Le sapin", niv: "CP", moitie: ["....j", "....v", "...vv", "..vrv", "...vv", "..vvv", ".vjvv", "vvvvv", "....m"] },
  { nom: "La maison", niv: "CP", moitie: ["....r", "...rr", "..rrr", ".rrrr", "rrrrr", ".jjjj", ".jcjj", ".jjjm", ".jjjm"] },
  { nom: "Le champignon", niv: "CP", moitie: ["..rrr", ".rrsr", "rrrrr", "rsrrr", "...ss", "...ss", "..sss"] },
  { nom: "Le papillon", niv: "CE1", moitie: ["...n.", "pp..n", "pjp.n", "pppRn", ".ppRn", ".ojon", "oooon", ".oo.n"] },
  { nom: "Le robot", niv: "CE1", moitie: ["....n", ".cccc", ".cbcc", ".cccc", ".crrr", "...cc", "ccccc", "c.ccc", "..c.."] },
  { nom: "La fusée", niv: "CE1", moitie: ["....r", "...rr", "...cc", "...cb", "...cc", "..rcc", ".rrcc", ".r.oo", "....j"] },
  { nom: "Le hibou", niv: "CE2", moitie: [".m...", ".mm.m", ".mmmm", "mjjmm", "mjnmm", "mjjmo", "mmmms", "mmmss", ".mmss", "..o.o"] },
  { nom: "La couronne", niv: "CE2", moitie: ["j...j", "jj.jj", "jjjjj", "jrjjb", "jjjjj", "sssss"] },
];
// Cases du dessin complet (moitié + miroir), colonnes 0 … 2l-1.
const casesDessin = (d) => { const l = d.moitie[0].length, out = []; d.moitie.forEach((ligne, r) => [...ligne].forEach((ch, c) => { if (ch !== ".") { out.push([c, r, CODE_COUL[ch]]); out.push([2 * l - 1 - c, r, CODE_COUL[ch]]); } })); return out; };

// Objets à situer (illustrations de l'app ; la clé est le code du dessin).
const OBJETS = [[0x2b50, "l'étoile"], [0x1f34e, "la pomme"], [0x1f697, "la voiture"], [0x1f3e0, "la maison"], [0x1f426, "l'oiseau"], [0x1f98b, "le papillon"], [0x1f381, "le cadeau"], [0x1f388, "le ballon"], [0x1f680, "la fusée"], [0x1f41e, "la coccinelle"]].map(([cp, nom]) => ({ e: String.fromCodePoint(cp), nom }));

// =====================================================================
// 2. GÉNÉRATEURS (sans affichage, testables)
// =====================================================================

// Repère d'une symétrie : dimensions, côté donné, miroir des cases et des nœuds, tracé de l'axe.
function cadreSym(axe, hw, lignes) {
  if (axe === "v") return { axe, cols: 2 * hw, rows: lignes, donne: (c) => c < hw, mc: (c, r) => [2 * hw - 1 - c, r], mn: (x, y) => [2 * hw - x, y], ligne: [hw, 0, hw, lignes] };
  if (axe === "h") return { axe, cols: lignes, rows: 2 * hw, donne: (c, r) => r < hw, mc: (c, r) => [c, 2 * hw - 1 - r], mn: (x, y) => [x, 2 * hw - y], ligne: [0, hw, lignes, hw] };
  const n = 2 * hw; // oblique : axe = diagonale du haut à gauche vers le bas à droite ; côté donné sous la diagonale
  return { axe, cols: n, rows: n, donne: (c, r) => r > c, mc: (c, r) => [r, c], mn: (x, y) => [y, x], ligne: [0, 0, n, n] };
}
// Groupe de cases d'un seul tenant, qui grandit au hasard à partir d'une case.
function grouper(n, ok, depart) {
  const vu = new Set([cle(...depart)]), l = [depart];
  for (let essais = 0; l.length < n && essais < 3000; essais++) {
    const [c, r] = choix(l), [dc, dr] = choix([[1, 0], [-1, 0], [0, 1], [0, -1]]), nc = c + dc, nr = r + dr;
    if (!ok(nc, nr) || vu.has(cle(nc, nr))) continue;
    vu.add(cle(nc, nr)); l.push([nc, nr]);
  }
  return l;
}
// Exercice de symétrie : { cadre, cases: Map(clé → couleur) données, segs: [[x1,y1,x2,y2]] donnés, attendu: { c, s } }.
function symetrie(niv, { axe, type, dessin } = {}) {
  const cfg = SYM_NIV[niv];
  let cadre, cases = new Map(), segs = [];
  if (dessin) {
    // Dessin : moitié gauche à colorier en miroir (axe vertical), ou couché (axe horizontal).
    const l = dessin.moitie[0].length, h = dessin.moitie.length;
    cadre = cadreSym(axe, l + 1, h + 2);
    dessin.moitie.forEach((ligne, r) => [...ligne].forEach((ch, c) => { if (ch === ".") return; const p = axe === "h" ? [1 + r, 1 + c] : [1 + c, 1 + r]; cases.set(cle(...p), CODE_COUL[ch]); }));
  } else if (type === "cases") {
    cadre = cadreSym(axe, cfg.hw, cfg.lignes);
    const { hw, lignes } = cfg;
    const dans = (c, r) => c >= 0 && r >= 0 && c < cadre.cols && r < cadre.rows && cadre.donne(c, r);
    const depart = axe === "v" ? [hw - 1, entre(1, lignes - 2)] : axe === "h" ? [entre(1, lignes - 2), hw - 1] : (() => { const k = entre(1, 2 * hw - 4); return [k, k + 1]; })();
    const l = grouper(entre(...cfg.n), dans, depart);
    const palette = melange([0, 1, 2, 3, 4, 5, 6]).slice(0, cfg.couls);
    const part = Math.ceil(l.length / cfg.couls);
    l.forEach((p, i) => cases.set(cle(...p), palette[Math.min(cfg.couls - 1, Math.floor(i / part))]));
  } else {
    cadre = cadreSym(axe, cfg.hw, cfg.lignes);
    const { hw, lignes } = cfg, m = entre(...(cfg.etapes || [3, 4]));
    let pts;
    if (axe === "o") {
      // Sommets sous la diagonale : x + y augmente de 2 à chaque sommet, y - x pair (le sommet tombe sur un nœud).
      const n = 2 * hw, a = entre(0, Math.max(0, n - m - 2));
      pts = [[a, a]];
      for (let i = 1; i < m; i++) { const s = 2 * a + 2 * i, d = Math.min(s, 2 * n - s, choix([2, 2, 4])); pts.push([(s - d) / 2, (s + d) / 2]); }
      pts.push([a + m, a + m]);
    } else {
      // Ligne brisée qui part de l'axe et y revient (on la construit pour un axe vertical, puis on la couche si besoin).
      const ys = melange(Array.from({ length: lignes - 1 }, (_, i) => i + 1)).slice(0, m + 1).sort((p, q) => p - q);
      const xs = ys.slice(0, -1).map(() => entre(Math.max(0, hw - 4), hw - 1));
      pts = [[hw, ys[0]]];
      if (cfg.droit) { xs.forEach((x, i) => { pts.push([x, ys[i]], [x, ys[i + 1]]); }); pts.push([hw, ys[m]]); }
      else { for (let i = 1; i < m; i++) pts.push([xs[i], ys[i]]); pts.push([hw, ys[m]]); }
      if (axe === "h") pts = pts.map(([x, y]) => [y, x]);
    }
    for (let i = 0; i + 1 < pts.length; i++) if (pts[i][0] !== pts[i + 1][0] || pts[i][1] !== pts[i + 1][1]) segs.push([...pts[i], ...pts[i + 1]]);
  }
  const attendu = { c: new Map(), s: new Set() };
  for (const [k, v] of cases) { const [c, r] = deCle(k), m = cadre.mc(c, r); if (cle(...m) !== k) attendu.c.set(cle(...m), v); }
  for (const k of unites(segs)) { const [a, b, c, d] = deCle(k), p = cadre.mn(a, b), q = cadre.mn(c, d), mk = cleSeg(...p, ...q); if (mk !== k) attendu.s.add(mk); }
  return { cadre, cases, segs, attendu };
}
// Contour d'un groupe de cases : côtés de carreau qui séparent une case du groupe d'une case vide.
function contour(cellules) {
  const dedans = new Set(cellules.map((p) => cle(...p))), out = [];
  for (const [c, r] of cellules) {
    if (!dedans.has(cle(c, r - 1))) out.push([c, r, c + 1, r]);
    if (!dedans.has(cle(c, r + 1))) out.push([c, r + 1, c + 1, r + 1]);
    if (!dedans.has(cle(c - 1, r))) out.push([c, r, c, r + 1]);
    if (!dedans.has(cle(c + 1, r))) out.push([c + 1, r, c + 1, r + 1]);
  }
  return out;
}
const aire2 = (pts) => Math.abs(pts.reduce((s, [x, y], i) => { const [u, v] = pts[(i + 1) % pts.length]; return s + x * v - u * y; }, 0));
// Figure à reproduire : { segs, l, h, sommets? } avec des coordonnées à partir de 0.
function figureAReproduire(niv) {
  const cfg = REP_NIV[niv];
  let segs, sommets = null;
  if (cfg.type === "blob") {
    const l = grouper(entre(...cfg.n), (c, r) => c >= 0 && r >= 0 && c < cfg.l && r < cfg.h, [hasard(cfg.l), hasard(cfg.h)]);
    segs = contour(l);
  } else {
    // Polygone étoilé autour du centre : les sommets triés par angle ne se croisent jamais.
    for (let essai = 0; essai < 200; essai++) {
      const k = entre(...cfg.pts), cx = cfg.l / 2, cy = cfg.h / 2, pas = (2 * Math.PI) / k, a0 = Math.random() * pas;
      const p = [];
      for (let i = 0; i < k; i++) {
        const a = a0 + i * pas + (Math.random() - 0.5) * pas * 0.6, rr = 0.55 + Math.random() * 0.45;
        const x = Math.max(0, Math.min(cfg.l, Math.round(cx + Math.cos(a) * rr * cfg.l / 2))), y = Math.max(0, Math.min(cfg.h, Math.round(cy + Math.sin(a) * rr * cfg.h / 2)));
        if (!p.some((q) => q[0] === x && q[1] === y)) p.push([x, y]);
      }
      if (p.length < 3 || aire2(p) < 12) continue;
      // pas trois sommets consécutifs alignés (le sommet du milieu ne serait pas visible)
      if (p.some((q, i) => { const a = p[(i + p.length - 1) % p.length], b = p[(i + 1) % p.length]; return (q[0] - a[0]) * (b[1] - a[1]) - (q[1] - a[1]) * (b[0] - a[0]) === 0; })) continue;
      sommets = p;
      break;
    }
    segs = sommets.map((q, i) => [...q, ...sommets[(i + 1) % sommets.length]]);
    if (cfg.diag && sommets.length >= 4) segs.push([...sommets[0], ...sommets[2]]);
  }
  const xs = segs.flatMap((s) => [s[0], s[2]]), ys = segs.flatMap((s) => [s[1], s[3]]), mx = Math.min(...xs), my = Math.min(...ys);
  segs = segs.map(([a, b, c, d]) => [a - mx, b - my, c - mx, d - my]);
  if (sommets) sommets = sommets.map(([x, y]) => [x - mx, y - my]);
  return { segs, sommets, l: Math.max(...xs) - mx, h: Math.max(...ys) - my };
}
// Décale un ensemble de segments élémentaires pour que son coin haut-gauche soit en (0, 0).
function normaliser(cles) {
  if (!cles.size) return { set: new Set(), dx: 0, dy: 0 };
  const v = [...cles].map(deCle), dx = Math.min(...v.flatMap((s) => [s[0], s[2]])), dy = Math.min(...v.flatMap((s) => [s[1], s[3]]));
  return { set: new Set(v.map(([a, b, c, d]) => cleSeg(a - dx, b - dy, c - dx, d - dy))), dx, dy };
}

// Déplacements. Directions : 0 haut, 1 droite, 2 bas, 3 gauche.
const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const CMD_ABS = { h: 0, d: 1, b: 2, g: 3 };
// Exécute un programme : liste des états successifs { c, r, dir } et l'erreur éventuelle (sortie, rocher).
function executer(prog, depart, dir0, n, rochers) {
  let c = depart[0], r = depart[1], dir = dir0;
  const etats = [{ c, r, dir }];
  for (const cmd of prog) {
    if (cmd === "tg") dir = (dir + 3) % 4;
    else if (cmd === "td") dir = (dir + 1) % 4;
    else {
      const d = cmd === "a" ? dir : CMD_ABS[cmd], nc = c + DIRS[d][0], nr = r + DIRS[d][1];
      if (cmd !== "a") dir = d;
      if (nc < 0 || nr < 0 || nc >= n || nr >= n) return { etats, erreur: "sortie", c: nc, r: nr };
      if (rochers.has(cle(nc, nr))) return { etats, erreur: "rocher", c: nc, r: nr };
      c = nc; r = nr;
    }
    etats.push({ c, r, dir });
  }
  return { etats, erreur: null };
}
// Plus court chemin (nombre de pas) entre deux cases en évitant les rochers ; Infinity si impossible.
function distance(n, rochers, a, b) {
  const vu = new Map([[cle(...a), 0]]), file = [a];
  while (file.length) {
    const [c, r] = file.shift(), d = vu.get(cle(c, r));
    if (c === b[0] && r === b[1]) return d;
    for (const [dc, dr] of DIRS) { const nc = c + dc, nr = r + dr, k = cle(nc, nr); if (nc < 0 || nr < 0 || nc >= n || nr >= n || rochers.has(k) || vu.has(k)) continue; vu.set(k, d + 1); file.push([nc, nr]); }
  }
  return Infinity;
}
// Terrain : départ, arrivée, rochers, avec un chemin d'au moins lmin pas.
function terrain(niv) {
  const cfg = DP_NIV[niv], n = cfg.n;
  for (let essai = 0; essai < 500; essai++) {
    const depart = [hasard(n), hasard(n)], cible = [hasard(n), hasard(n)];
    const rochers = new Set();
    while (rochers.size < cfg.rochers) { const p = [hasard(n), hasard(n)]; if ((p[0] !== depart[0] || p[1] !== depart[1]) && (p[0] !== cible[0] || p[1] !== cible[1])) rochers.add(cle(...p)); }
    const d = distance(n, rochers, depart, cible);
    if (d >= cfg.lmin && d < Infinity && d <= cfg.lmin + 4) return { n, depart, cible, rochers, dir: des(niv, "CM2") ? hasard(4) : 0 };
  }
  return { n, depart: [0, n - 1], cible: [n - 1, 0], rochers: new Set(), dir: 0 };
}
// Programme à lire : une marche au hasard qui reste dans le quadrillage et évite les rochers.
function programmeALire(niv, t, codage) {
  const cfg = DP_NIV[niv], long = entre(cfg.lmin, cfg.lmin + 3);
  for (let essai = 0; essai < 300; essai++) {
    const prog = [];
    let ok = true;
    for (let tours = 0; prog.filter((x) => x !== "tg" && x !== "td").length < long; tours++) {
      if (tours > 200) { ok = false; break; } // bloqué (mur, rochers) : on recommence
      let cmd;
      if (codage === "rel") { const der = prog[prog.length - 1]; cmd = der === "tg" || der === "td" ? (Math.random() < 0.8 ? "a" : der) : Math.random() < 0.65 ? "a" : choix(["tg", "td"]); }
      else cmd = choix(["h", "b", "g", "d"]);
      if (codage === "rel" && prog.length >= 2 && prog.at(-1) === cmd && prog.at(-2) === cmd && cmd !== "a") continue; // pas trois quarts de tour
      if (executer([...prog, cmd], t.depart, t.dir, t.n, t.rochers).erreur) continue;
      prog.push(cmd);
    }
    if (!ok) continue;
    const fin = executer(prog, t.depart, t.dir, t.n, t.rochers).etats.at(-1);
    if (fin.c !== t.depart[0] || fin.r !== t.depart[1]) return prog;
  }
  return ["a"];
}
// Écriture courte d'un programme absolu : « 3 → 2 ↑ ».
const groupes = (prog) => prog.reduce((g, x) => { const d = g[g.length - 1]; if (d && d[0] === x) d[1]++; else g.push([x, 1]); return g; }, []);

// =====================================================================
// 3. DESSIN
// =====================================================================
const DEFS = `<defs><linearGradient id="qdBrillant" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient>
  <linearGradient id="qdRobot" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9b8ff7"/><stop offset="1" stop-color="#6a5ce0"/></linearGradient>
  <linearGradient id="qdRocher" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c3bccf"/><stop offset="1" stop-color="#8d84a0"/></linearGradient></defs>`;
const caseSVG = (c, r, col, cls = "") => `<g class="qd-case ${cls}"><rect x="${c * S + 2}" y="${r * S + 2}" width="${S - 4}" height="${S - 4}" rx="6" fill="${COULEURS[col]?.[0] ?? col}"/><rect x="${c * S + 4}" y="${r * S + 4}" width="${S - 8}" height="${S / 2 - 4}" rx="4" fill="url(#qdBrillant)" class="qd-reflet"/></g>`;
const segSVG = (a, b, c, d, col = NOIR, cls = "") => `<line x1="${a * S}" y1="${b * S}" x2="${c * S}" y2="${d * S}" stroke="${COULEURS[col]?.[0] ?? col}" class="qd-seg ${cls}"/>`;
const segsCles = (set, col, cls) => [...set].map((k) => segSVG(...deCle(k), col, cls)).join("");
// Fond : quadrillage ou points ; étiquettes A, B, C… en haut et 1, 2, 3… à gauche si demandé.
function fond(cols, rows, { points = false, lettres = false } = {}) {
  let h = `<rect x="0" y="0" width="${cols * S}" height="${rows * S}" class="qd-papier"/>`;
  if (points) { for (let x = 0; x <= cols; x++) for (let y = 0; y <= rows; y++) h += `<circle cx="${x * S}" cy="${y * S}" r="2.8" class="qd-pt"/>`; }
  else {
    for (let x = 0; x <= cols; x++) h += `<line x1="${x * S}" y1="0" x2="${x * S}" y2="${rows * S}" class="qd-gl${x === 0 || x === cols ? " bord" : ""}"/>`;
    for (let y = 0; y <= rows; y++) h += `<line x1="0" y1="${y * S}" x2="${cols * S}" y2="${y * S}" class="qd-gl${y === 0 || y === rows ? " bord" : ""}"/>`;
  }
  if (lettres) {
    for (let c = 0; c < cols; c++) h += `<text x="${c * S + S / 2}" y="-12" class="qd-etiq">${LETTRES[c]}</text>`;
    for (let r = 0; r < rows; r++) h += `<text x="-16" y="${r * S + S / 2 + 7}" class="qd-etiq">${r + 1}</text>`;
  }
  return h;
}
const svgGrille = (cols, rows, contenu, { inter = "", lettres = false, cls = "", aria = "Quadrillage" } = {}) => {
  const m = lettres ? 38 : 10, w = cols * S + m + 10, h = rows * S + m + 10;
  return `<svg class="qd-svg ${cls}" viewBox="${-m} ${-m} ${w} ${h}" style="--r:${(w / h).toFixed(4)}" ${inter ? `data-inter="${inter}"` : ""} role="img" aria-label="${aria}">${DEFS}${contenu}</svg>`;
};
// Robot (centré en 0,0) : corps qui reste droit, flèche de direction qui tourne (codage avancer / tourner).
const robotSVG = (x, y, dir, avecDir) => `<g class="qd-robot" style="transform:translate(${x}px,${y}px)">
  <ellipse cx="0" cy="16" rx="13" ry="3.5" fill="#0002"/>
  ${avecDir ? "" : `<line x1="0" y1="-13" x2="0" y2="-19" stroke="${ENCRE}" stroke-width="2.5"/><circle cx="0" cy="-20" r="3.4" fill="#ffd23f" stroke="${ENCRE}" stroke-width="1.5"/>`}
  <rect x="-15" y="-13" width="30" height="27" rx="9" fill="url(#qdRobot)" stroke="#4b3fb8" stroke-width="1.5"/>
  <rect x="-11" y="-9" width="22" height="13" rx="6" fill="#fff"/>
  <circle cx="-5" cy="-2.5" r="3" fill="${ENCRE}"/><circle cx="5" cy="-2.5" r="3" fill="${ENCRE}"/>
  <rect x="-5" y="7" width="10" height="2.6" rx="1.3" fill="#fff" opacity=".85"/>
  ${avecDir ? `<g class="qd-dir" style="transform:rotate(${dir * 90}deg)"><path d="M0,-31 L9,-20 L-9,-20 Z" fill="#e0556a" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/></g>` : ""}</g>`;
const drapeauSVG = (c, r) => { const x = c * S + S / 2, y = r * S + S / 2; return `<g class="qd-drapeau" transform="translate(${x},${y})"><ellipse cx="-7" cy="15" rx="8" ry="3" fill="#0002"/><line x1="-7" y1="15" x2="-7" y2="-15" stroke="${ENCRE}" stroke-width="3" stroke-linecap="round"/><path d="M-7,-15 Q3,-17 13,-11 Q3,-6 -7,-3 Z" fill="#ef6461" stroke="#c94848" stroke-width="1.5" stroke-linejoin="round"/></g>`; };
const rocherSVG = (c, r) => `<g class="qd-rocher"><path d="M${c * S + 6},${r * S + 32} Q${c * S + 4},${r * S + 14} ${c * S + 15},${r * S + 9} Q${c * S + 24},${r * S + 3} ${c * S + 31},${r * S + 12} Q${c * S + 38},${r * S + 22} ${c * S + 34},${r * S + 32} Z" fill="url(#qdRocher)" stroke="#6f6782" stroke-width="1.5"/><path d="M${c * S + 13},${r * S + 15} Q${c * S + 18},${r * S + 10} ${c * S + 24},${r * S + 12}" stroke="#fff" stroke-opacity=".6" stroke-width="2.5" fill="none" stroke-linecap="round"/></g>`;
const CMD_PICTO = { h: "arrow-up", b: "arrow-down", g: "arrow-left", d: "arrow-right", a: "arrow-up", tg: "corner-up-left", td: "corner-up-right" };
const CMD_NOM = { h: "Haut", b: "Bas", g: "Gauche", d: "Droite", a: "Avancer", tg: "Tourner à gauche", td: "Tourner à droite" };

// =====================================================================
// 4. L'OUTIL
// =====================================================================
const MODES = [["symetrie", "flip-horizontal-2", "Symétrie"], ["reproduire", "pen-line", "Reproduire"], ["reperage", "grid-3x3", "Repérage"], ["deplacements", "bot", "Déplacements"]];
const lireReglages = () => { try { return JSON.parse(localStorage.getItem(CLE_REGLAGES)) || {}; } catch { return {}; } };

function quadrillage(el, ctx) {
  const memo = lireReglages();
  let niv = niveauJeux();
  let mode = MODES.some((m) => m[0] === memo.mode) ? memo.mode : "symetrie";
  let symAxe = memo.axe || "v", symType = memo.type || "cases", symDessin = memo.dessin ?? -1; // -1 = au hasard
  let repAgrandir = false, repPoints = !!memo.points, repRepere = memo.repere ?? true;
  let rpSous = memo.rp || "placer";
  let dpSous = memo.dp || "programmer", dpCodage = memo.codage || null;
  const garder = () => { try { localStorage.setItem(CLE_REGLAGES, JSON.stringify({ mode, axe: symAxe, type: symType, dessin: symDessin, points: repPoints, repere: repRepere, rp: rpSous, dp: dpSous, codage: dpCodage })); } catch {} };

  // Tracé de l'élève (symétrie, reproduire, coloriage codé) : cases (clé → couleur) et segments élémentaires (clé → couleur).
  let dess = { c: new Map(), s: new Map() }, hist = [], verif = null, sol = false, pending = null, apercu = null, act = null;
  let outil = "colorier", coul = 0, pli = null; // pli : avancement du pliage 0 → 1 (symétrie)
  let sym = null, rep = null, rp = null, dp = null;
  let minuteurs = [];
  const plusTard = (f, ms) => { const t = setTimeout(() => { minuteurs = minuteurs.filter((x) => x !== t); f(); }, ms); minuteurs.push(t); };
  const stopMinuteurs = () => { minuteurs.forEach(clearTimeout); minuteurs = []; cancelAnimationFrame(rafPli); };
  let rafPli = 0;
  const effacerTrace = () => { dess = { c: new Map(), s: new Map() }; hist = []; verif = null; sol = false; pending = null; apercu = null; pli = null; cancelAnimationFrame(rafPli); };

  // ---------- nouveaux exercices ----------
  const axesNiv = () => SYM_NIV[niv].axes, typesNiv = () => SYM_NIV[niv].types;
  const dessinsNiv = () => DESSINS.filter((d) => rang(d.niv) <= rang(niv));
  const nouvelleSym = () => {
    if (!axesNiv().includes(symAxe)) symAxe = "v";
    if (!typesNiv().includes(symType)) symType = "cases";
    if (symDessin >= 0 && rang(DESSINS[symDessin].niv) > rang(niv)) symDessin = -1;
    sym = symetrie(niv, { axe: symAxe, type: symType, dessin: symDessin >= 0 && symType === "cases" && symAxe !== "o" ? DESSINS[symDessin] : null });
    effacerTrace();
    outil = symType === "cases" ? "colorier" : "tracer";
    coul = symType === "cases" ? [...sym.cases.values()][0] ?? 0 : NOIR;
  };
  const nouvelleRep = () => {
    if (!REP_NIV[niv].agrandir) repAgrandir = false;
    const f = figureAReproduire(niv), k = repAgrandir ? 2 : 1;
    rep = { f, k, cols: f.l * k + 4, rows: f.h * k + 4, mcols: f.l + 2, mrows: f.h + 2 };
    rep.attendu = unites(f.segs.map(([a, b, c, d]) => [a * k + 2, b * k + 2, c * k + 2, d * k + 2]));
    rep.depart = f.sommets ? [f.sommets[0][0] * k + 2, f.sommets[0][1] * k + 2] : (() => { const [a, b] = deCle([...rep.attendu][0]); return [a, b]; })();
    effacerTrace(); outil = "tracer"; coul = NOIR;
  };
  const nouveauRp = (garderObjets = false) => {
    const g = RP_NIV[niv];
    if (rpSous === "code") {
      const liste = dessinsNiv(), d = rp?.dessin && liste.includes(rp.dessin) && garderObjets ? rp.dessin : choix(liste);
      const cells = casesDessin(d), l = 2 * d.moitie[0].length, h = d.moitie.length;
      const attendu = new Map(cells.map(([c, r, v]) => [cle(c, r), v]));
      rp = { sous: "code", dessin: d, cols: l, rows: h, attendu, couls: [...new Set(attendu.values())] };
      effacerTrace(); outil = "colorier"; coul = rp.couls[0];
      return;
    }
    const base = { sous: rpSous, cols: g.c, rows: g.r, score: rp?.sous === rpSous ? rp.score : 0, total: rp?.sous === rpSous ? rp.total : 0 };
    if (rpSous === "placer") {
      let t; do t = [hasard(g.c), hasard(g.r)]; while (rp?.cible && t[0] === rp.cible[0] && t[1] === rp.cible[1]);
      rp = { ...base, cible: t, essai: null };
    } else {
      const cases = melange(Array.from({ length: g.c * g.r }, (_, i) => [i % g.c, Math.floor(i / g.c)])).slice(0, g.obj);
      const objets = garderObjets && rp?.objets ? rp.objets : melange(OBJETS).slice(0, g.obj).map((o, i) => ({ ...o, c: cases[i][0], r: cases[i][1] }));
      const q = choix(objets.filter((o) => o !== rp?.q));
      const bonne = nomCase(q.c, q.r), pieges = new Set();
      for (const [c, r] of melange([[q.r, q.c], [q.c + 1, q.r], [q.c - 1, q.r], [q.c, q.r + 1], [q.c, q.r - 1], [q.c + 1, q.r + 1], [q.c - 1, q.r - 1]])) if (c >= 0 && r >= 0 && c < g.c && r < g.r && nomCase(c, r) !== bonne && pieges.size < 3) pieges.add(nomCase(c, r));
      rp = { ...base, objets, q, choix: melange([bonne, ...pieges]), rep: null };
    }
  };
  const codageDp = () => (DP_NIV[niv].rel && dpCodage ? dpCodage : DP_NIV[niv].codage);
  const nouveauDp = () => {
    stopAnim();
    const t = terrain(niv), codage = codageDp();
    dp = { ...t, codage, prog: [], etat: null, pos: { c: t.depart[0], r: t.depart[1], dir: t.dir }, chemin: [t.depart], devine: null };
    if (dpSous === "lire") { dp.prog = programmeALire(niv, t, codage); dp.fin = executer(dp.prog, t.depart, t.dir, t.n, t.rochers).etats.at(-1); }
  };
  const nouveau = () => { stopMinuteurs(); if (mode === "symetrie") nouvelleSym(); else if (mode === "reproduire") nouvelleRep(); else if (mode === "reperage") nouveauRp(); else nouveauDp(); };

  // ---------- éléments communs ----------
  const palette = (couls = COULEURS.map((_, i) => i), avecTrait = true, avecCase = true) => `<div class="qd-palette">
    <span class="colle">${avecTrait ? `<button class="geo-tb ${outil === "tracer" ? "on" : ""}" data-outil="tracer">${picto("pencil")} Tracer</button>` : ""}${avecCase ? `<button class="geo-tb ${outil === "colorier" ? "on" : ""}" data-outil="colorier">${picto("palette")} Colorier</button>` : ""}<button class="geo-tb ${outil === "gomme" ? "on" : ""}" data-outil="gomme">${picto("eraser")} Gomme</button></span>
    ${outil === "colorier" ? `<div class="qd-couls">${couls.map((i) => `<button class="geo-coul ${coul === i ? "on" : ""}" data-coul="${i}" aria-label="${COULEURS[i][1]}" title="${COULEURS[i][1]}" style="--c:${COULEURS[i][0]}"></button>`).join("")}</div>` : ""}
    <span class="colle"><button class="geo-tb" data-act="annuler" aria-label="Annuler" title="Annuler">${picto("undo-2")}</button><button class="geo-tb" data-act="effacer" aria-label="Tout effacer" title="Tout effacer">${picto("trash-2")}</button></span>
  </div>`;
  const boutonsVerif = (extra = "") => `<span class="colle"><button class="pill" data-act="verifier">${picto("check")} Vérifier</button><button class="pill ${sol ? "on" : ""}" data-act="solution">${picto("lightbulb")} Solution</button>${extra}</span>`;
  const boutonNouveau = (txt = "Autre figure") => `<button class="pill" data-act="nouveau">${picto("refresh-cw")} ${txt}</button>`;
  const boutonImprimer = () => (ctx?.imprimerDocument ? `<button class="pill" data-act="imprimer">${picto("printer")} Imprimer</button>` : "");
  const message = () => {
    if (!verif) return pending ? `<span class="muted">Touche un autre point pour finir le trait.</span>` : "";
    if (verif.juste) return `<span class="banner ok">Bravo, c'est juste !</span>`;
    const ko = verif.koC.size + verif.koS.size, man = verif.manC.size + verif.manS.size;
    return `<span class="banner ko">${ko ? `${ko} erreur${ko > 1 ? "s" : ""} (en rouge)` : "Pas d'erreur"}${man ? ` · ${man} élément${man > 1 ? "s" : ""} manquant${man > 1 ? "s" : ""}` : ""}</span>`;
  };
  // Comparaison du tracé de l'élève avec ce qui est attendu (cases avec leur couleur, segments sans couleur).
  const comparer = (attC, attS, mesS = new Set(dess.s.keys())) => {
    const koC = new Set(), manC = new Set(), koS = new Set(), manS = new Set();
    for (const [k, v] of dess.c) if (attC.get(k) !== v) koC.add(k);
    for (const [k, v] of attC) if (dess.c.get(k) !== v) manC.add(k);
    for (const k of mesS) if (!attS.has(k)) koS.add(k);
    for (const k of attS) if (!mesS.has(k)) manS.add(k);
    return { koC, manC, koS, manS, juste: !koC.size && !manC.size && !koS.size && !manS.size };
  };
  const coucheEleve = () => [...dess.c].map(([k, v]) => caseSVG(...deCle(k), v)).join("") + [...dess.s].map(([k, v]) => segSVG(...deCle(k), v)).join("");
  const coucheVerif = (attC, decal = [0, 0]) => {
    if (!verif) return "";
    let g = [...verif.koC].map((k) => { const [c, r] = deCle(k); return `<rect x="${c * S + 1}" y="${r * S + 1}" width="${S - 2}" height="${S - 2}" rx="7" class="qd-ko-case"/>`; }).join("");
    g += [...verif.koS].map((k) => segSVG(...deCle(k), "#e0556a", "qd-ko")).join("");
    if (sol) {
      g += [...verif.manC].map((k) => caseSVG(...deCle(k), attC.get(k), "qd-manque")).join("");
      g += [...verif.manS].map((k) => { const [a, b, c, d] = deCle(k); return segSVG(a + decal[0], b + decal[1], c + decal[0], d + decal[1], "#7a6cf0", "qd-manque"); }).join("");
    }
    return g;
  };
  const coucheSaisie = () => {
    let g = "";
    if (apercu && (apercu[0][0] !== apercu[1][0] || apercu[0][1] !== apercu[1][1])) g += segSVG(...apercu[0], ...apercu[1], coul, "qd-apercu");
    if (pending) g += `<circle cx="${pending[0] * S}" cy="${pending[1] * S}" r="9" class="qd-pending"/>`;
    return g;
  };

  // ---------- symétrie ----------
  const transformPli = (t) => {
    const fr = sym.cadre, cs = Math.cos(Math.PI * t), [x1, y1] = fr.ligne;
    if (fr.axe === "v") return `translate(${x1 * S},0) scale(${cs},1) translate(${-x1 * S},0)`;
    if (fr.axe === "h") return `translate(0,${y1 * S}) scale(1,${cs}) translate(0,${-y1 * S})`;
    return `rotate(45) scale(1,${cs}) rotate(-45)`;
  };
  const figureDonnee = (cls = "") => [...sym.cases].map(([k, v]) => caseSVG(...deCle(k), v, cls)).join("") + sym.segs.map((s) => segSVG(...s, NOIR, cls)).join("");
  const dynSym = () => coucheEleve() + coucheVerif(sym.attendu.c) + coucheSaisie() + (pli != null ? `<g class="qd-pli${pli >= 1 ? " fini" : ""}" transform="${transformPli(pli)}">${figureDonnee()}</g>` : "");
  const vueSym = () => {
    const fr = sym.cadre, [x1, y1, x2, y2] = fr.ligne, N = fr.cols;
    const zone = fr.axe === "v" ? `<rect x="${x1 * S}" y="0" width="${(fr.cols - x1) * S}" height="${fr.rows * S}" class="qd-zone"/>`
      : fr.axe === "h" ? `<rect x="0" y="${y1 * S}" width="${fr.cols * S}" height="${(fr.rows - y1) * S}" class="qd-zone"/>`
      : `<polygon points="0,0 ${N * S},0 ${N * S},${N * S}" class="qd-zone"/>`;
    const axe = `<line x1="${x1 * S}" y1="${y1 * S}" x2="${x2 * S}" y2="${y2 * S}" class="qd-axe-halo"/><line x1="${x1 * S}" y1="${y1 * S}" x2="${x2 * S}" y2="${y2 * S}" class="qd-axe"/>`;
    const st = zone + figureDonnee() + `<g class="qd-dyn">${dynSym()}</g>` + axe;
    const sel = [
      axesNiv().length > 1 ? `<div class="seg" role="group" aria-label="Axe">${axesNiv().map((a) => `<button data-axe="${a}" class="${symAxe === a ? "on" : ""}">${{ v: "Axe vertical", h: "Axe horizontal", o: "Axe oblique" }[a]}</button>`).join("")}</div>` : "",
      typesNiv().length > 1 ? `<div class="seg" role="group" aria-label="Figure">${typesNiv().map((t) => `<button data-type="${t}" class="${symType === t ? "on" : ""}">${t === "cases" ? picto("palette") + " Cases" : picto("pencil") + " Traits"}</button>`).join("")}</div>` : "",
      symType === "cases" && symAxe !== "o" ? `<select data-sel="dessin" aria-label="Figure"><option value="-1">Figure au hasard</option>${dessinsNiv().map((d) => `<option value="${DESSINS.indexOf(d)}" ${symDessin === DESSINS.indexOf(d) ? "selected" : ""}>${d.nom}</option>`).join("")}</select>` : "",
    ].join("");
    const consigne = symType === "cases" ? "Colorie le symétrique de la figure par rapport à l'axe." : "Trace le symétrique de la figure par rapport à l'axe.";
    return `<div class="tool-top">${sel}${boutonNouveau(symDessin >= 0 && symType === "cases" && symAxe !== "o" ? "Recommencer" : "Autre figure")}</div>
      <div class="qd-scene"><p class="geo-q qd-consigne">${consigne}</p>
        <div class="qd-corps">${svgGrille(fr.cols, fr.rows, fond(fr.cols, fr.rows) + st, { inter: "sym", aria: "Figure à compléter par symétrie" })}
        <div class="qd-cote">${palette(COULEURS.map((_, i) => i), symType === "traits", symType === "cases")}
        <div class="tool-top">${boutonsVerif(`<button class="pill" data-act="plier">${picto("flip-horizontal-2")} Plier</button>`)}${boutonImprimer()}</div>
        <p class="geo-msg">${message()}</p></div></div></div>`;
  };
  const plier = () => {
    cancelAnimationFrame(rafPli);
    if (moinsAnim()) { pli = 1; return majDyn(); }
    const t0 = performance.now(), duree = 1300;
    const pas = (t) => {
      const u = Math.min(1, (t - t0) / duree); pli = u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2; // accélère puis ralentit
      const g = el.querySelector(".qd-pli");
      if (g) { g.setAttribute("transform", transformPli(pli)); g.classList.toggle("fini", u >= 1); } else majDyn();
      if (u < 1) rafPli = requestAnimationFrame(pas);
    };
    pli = 0; majDyn(); rafPli = requestAnimationFrame(pas);
  };

  // ---------- reproduire ----------
  const dynRep = () => {
    const decal = (() => { if (!verif || !sol || repRepere) return [0, 0]; const n = normaliser(new Set(dess.s.keys())); return dess.s.size ? [n.dx - 2, n.dy - 2] : [0, 0]; })();
    return coucheEleve() + coucheVerif(new Map(), decal) + coucheSaisie() + (repRepere && !dess.s.size ? `<circle cx="${rep.depart[0] * S}" cy="${rep.depart[1] * S}" r="9" class="qd-repere"/>` : "");
  };
  const vueRep = () => {
    const f = rep.f, points = repPoints;
    const modele = f.segs.map((s) => segSVG(s[0] + 1, s[1] + 1, s[2] + 1, s[3] + 1, NOIR, "qd-modele")).join("") + (f.sommets ? `<polygon points="${f.sommets.map(([x, y]) => `${(x + 1) * S},${(y + 1) * S}`).join(" ")}" class="qd-teinte"/>` : "");
    const sel = [
      REP_NIV[niv].agrandir ? `<div class="seg" role="group" aria-label="Taille">${[[false, "Même taille"], [true, "Agrandir × 2"]].map(([v, t]) => `<button data-agrandir="${v ? 1 : 0}" class="${repAgrandir === v ? "on" : ""}">${t}</button>`).join("")}</div>` : "",
      `<div class="seg" role="group" aria-label="Papier">${[[false, picto("grid-3x3") + " Quadrillage"], [true, "⁙ Points"]].map(([v, t]) => `<button data-points="${v ? 1 : 0}" class="${repPoints === v ? "on" : ""}">${t}</button>`).join("")}</div>`,
      `<button class="pill ${repRepere ? "on" : ""}" data-act="repere">${picto("map-pin")} Point de départ</button>`,
    ].join("");
    return `<div class="tool-top">${sel}${boutonNouveau()}</div>
      <div class="qd-scene"><p class="geo-q qd-consigne">${rep.k === 2 ? "Reproduis la figure en doublant chaque longueur." : "Reproduis la figure à l'identique."}</p>
        <div class="qd-corps"><div class="qd-duo">
          <figure class="qd-fig"><figcaption>Le modèle</figcaption>${svgGrille(rep.mcols, rep.mrows, fond(rep.mcols, rep.mrows, { points }) + modele, { cls: "qd-petit", aria: "Figure modèle" })}</figure>
          <figure class="qd-fig qd-fig-eleve"><figcaption>${repRepere ? "Commence au point jaune" : "À toi"}</figcaption>${svgGrille(rep.cols, rep.rows, fond(rep.cols, rep.rows, { points }) + `<g class="qd-dyn">${dynRep()}</g>`, { inter: "rep", aria: "Quadrillage pour reproduire" })}</figure>
        </div>
        <div class="qd-cote">${palette([], true, false)}
        <div class="tool-top">${boutonsVerif()}${boutonImprimer()}</div>
        <p class="geo-msg">${message()}</p></div></div></div>`;
  };

  // ---------- repérage ----------
  const scoreTxt = () => (rp.total ? `<span class="qd-score"><b>${rp.score}</b> / ${rp.total}</span>` : "");
  const vueRp = () => {
    const sous = `<div class="seg" role="group" aria-label="Activité">${[["placer", picto("pointer") + " Colorier la case"], ["lire", picto("search") + " Trouver la case"], ["code", picto("palette") + " Coloriage codé"]].map(([k, t]) => `<button data-rp="${k}" class="${rpSous === k ? "on" : ""}">${t}</button>`).join("")}</div>`;
    if (rp.sous === "code") {
      const parCoul = rp.couls.map((v) => [v, [...rp.attendu].filter(([, x]) => x === v).map(([k]) => deCle(k)).sort((a, b) => a[1] - b[1] || a[0] - b[0])]);
      const codes = parCoul.map(([v, l]) => `<div class="qd-code-ligne"><span class="qd-pastille" style="--c:${COULEURS[v][0]}"></span><b>${COULEURS[v][1]}</b><span>${l.map(([c, r]) => nomCase(c, r)).join(" · ")}</span></div>`).join("");
      return `<div class="tool-top">${sous}<select data-sel="code" aria-label="Dessin">${dessinsNiv().map((d) => `<option value="${DESSINS.indexOf(d)}" ${rp.dessin === d ? "selected" : ""}>${d.nom}</option>`).join("")}</select>${boutonNouveau("Autre dessin")}</div>
        <div class="qd-scene"><p class="geo-q qd-consigne">Colorie les cases indiquées : un dessin va apparaître.</p>
          <div class="qd-corps haut">${svgGrille(rp.cols, rp.rows, fond(rp.cols, rp.rows, { lettres: true }) + `<g class="qd-dyn">${dynCode()}</g>`, { inter: "code", lettres: true, aria: "Coloriage codé" })}
          <div class="qd-cote"><div class="qd-codes">${codes}</div>
          ${palette(rp.couls, false, true)}
          <div class="tool-top">${boutonsVerif()}${boutonImprimer()}</div>
          <p class="geo-msg">${message()}</p></div></div></div>`;
    }
    let contenu = fond(rp.cols, rp.rows, { lettres: true }), q = "", bas = "";
    if (rp.sous === "placer") {
      if (rp.essai) contenu += `<rect x="${rp.essai.c * S + 2}" y="${rp.essai.r * S + 2}" width="${S - 4}" height="${S - 4}" rx="7" class="${rp.essai.ok ? "qd-bon" : "qd-faux"}"/>`;
      if (rp.essai?.ok) contenu += `<path d="M${rp.essai.c * S + 11},${rp.essai.r * S + 21} l6,6 l12,-13" class="qd-coche"/>`;
      q = `Colorie la case <span class="qd-nom">${nomCase(...rp.cible)}</span>`;
      bas = rp.essai && !rp.essai.ok ? `<span class="banner ko">Tu as touché ${nomCase(rp.essai.c, rp.essai.r)}. Cherche la colonne ${LETTRES[rp.cible[0]]}, puis la ligne ${rp.cible[1] + 1}.</span>` : rp.essai?.ok ? `<span class="banner ok">Oui, c'est ${nomCase(...rp.cible)} !</span>` : "";
    } else {
      for (const o of rp.objets) contenu += (rp.rep && o === rp.q ? `<rect x="${o.c * S + 1}" y="${o.r * S + 1}" width="${S - 2}" height="${S - 2}" rx="7" class="qd-bon"/>` : "") + illuSvg(o.e, o.c * S + S / 2, o.r * S + S / 2, S - 6, "qd-objet");
      q = `Dans quelle case est ${rp.q.nom} ?`;
      const bonne = nomCase(rp.q.c, rp.q.r);
      bas = `<div class="qd-choix colle">${rp.choix.map((x) => `<button class="geo-tb qd-choix-b ${rp.rep ? (x === bonne ? "good" : x === rp.rep ? "bad" : "") : ""}" data-choix="${x}" ${rp.rep ? "disabled" : ""}>${x}</button>`).join("")}</div>`
        + (rp.rep ? (rp.rep === bonne ? `<span class="banner ok">Oui, ${rp.q.nom} est en ${bonne} !</span>` : `<span class="banner ko">Non : colonne ${LETTRES[rp.q.c]}, ligne ${rp.q.r + 1}, donc ${bonne}.</span>`) + `<button class="pill" data-act="suivant">${picto("arrow-right")} Question suivante</button>` : "");
    }
    return `<div class="tool-top">${sous}${scoreTxt()}${rp.sous === "lire" ? boutonNouveau("Autres objets") : ""}</div>
      <div class="qd-scene"><p class="geo-q qd-consigne">${q}</p>
        <div class="qd-corps">${svgGrille(rp.cols, rp.rows, contenu, { inter: rp.sous === "placer" ? "placer" : "", lettres: true, aria: "Quadrillage repéré par lettres et chiffres" })}
        <div class="qd-cote"><div class="geo-msg">${bas}</div></div></div></div>`;
  };
  const dynCode = () => coucheEleve() + coucheVerif(rp.attendu) + coucheSaisie();

  // ---------- déplacements ----------
  let animDp = 0;
  const stopAnim = () => { clearTimeout(animDp); animDp = 0; };
  const centre = (c, r) => [c * S + S / 2, r * S + S / 2];
  const dynDp = () => {
    const pts = dp.chemin.map(([c, r]) => centre(c, r).join(",")).join(" ");
    let g = dp.chemin.length > 1 ? `<polyline points="${pts}" class="qd-chemin"/>` : "";
    if (dp.etat?.erreur) { const [x1, y1] = centre(dp.etat.c, dp.etat.r), [x0, y0] = centre(dp.pos.c, dp.pos.r), x = (x0 + x1) / 2, y = (y0 + y1) / 2; g += `<g class="qd-boum" transform="translate(${x},${y})"><circle r="15" /><path d="M-6,-6 L6,6 M6,-6 L-6,6"/></g>`; }
    if (dp.devine) g += `<rect x="${dp.devine[0] * S + 3}" y="${dp.devine[1] * S + 3}" width="${S - 6}" height="${S - 6}" rx="8" class="qd-devine"/>`;
    const [x, y] = centre(dp.pos.c, dp.pos.r);
    return g + robotSVG(x, y, dp.pos.dir, dp.codage === "rel");
  };
  const progHTML = (actif) => {
    if (!dp.prog.length) return `<p class="qd-vide">${actif ? "Touche les flèches pour écrire le programme du robot." : ""}</p>`;
    const puces = dp.prog.map((x, i) => `<button class="qd-instr ${dp.pas === i ? "en-cours" : ""}" ${actif ? `data-suppr="${i}" title="Retirer"` : "disabled"} aria-label="${CMD_NOM[x]}">${picto(CMD_PICTO[x])}</button>`).join("");
    const court = dp.codage === "abs" && dp.prog.length > 2 ? `<p class="qd-court">${groupes(dp.prog).map(([x, k]) => `<span>${k} ${picto(CMD_PICTO[x])}</span>`).join("")}</p>` : "";
    return `<div class="qd-prog">${puces}</div>${court}`;
  };
  const vueDp = () => {
    const sous = `<div class="seg" role="group" aria-label="Activité">${[["programmer", picto("pencil") + " Programmer"], ["lire", picto("eye") + " Lire un programme"]].map(([k, t]) => `<button data-dp="${k}" class="${dpSous === k ? "on" : ""}">${t}</button>`).join("")}</div>`;
    const codage = DP_NIV[niv].rel ? `<div class="seg" role="group" aria-label="Codage">${[["abs", picto("move") + " Flèches"], ["rel", picto("corner-up-right") + " Avancer et tourner"]].map(([k, t]) => `<button data-codage="${k}" class="${dp.codage === k ? "on" : ""}">${t}</button>`).join("")}</div>` : "";
    let st = fond(dp.n, dp.n);
    for (const k of dp.rochers) st += rocherSVG(...deCle(k));
    if (dpSous === "programmer") st += drapeauSVG(...dp.cible);
    else { const [x, y] = centre(...dp.depart); st += `<circle cx="${x}" cy="${y}" r="17" class="qd-depart"/>`; }
    const cmds = dp.codage === "rel" ? ["a", "tg", "td"] : ["h", "g", "b", "d"];
    const enCours = !!animDp;
    const commandes = dpSous === "programmer" ? `<div class="qd-cmds"><span class="colle">${cmds.map((x) => `<button class="geo-tb qd-cmd" data-cmd="${x}" ${enCours ? "disabled" : ""} aria-label="${CMD_NOM[x]}">${picto(CMD_PICTO[x])}${dp.codage === "rel" ? ` ${CMD_NOM[x]}` : ""}</button>`).join("")}</span>
        <span class="colle"><button class="geo-tb" data-act="dp-retirer" aria-label="Retirer la dernière instruction" title="Retirer la dernière instruction" ${enCours ? "disabled" : ""}>${picto("undo-2")}</button><button class="geo-tb" data-act="dp-vider" aria-label="Tout effacer" title="Tout effacer" ${enCours ? "disabled" : ""}>${picto("trash-2")}</button></span></div>` : "";
    const consigne = dpSous === "programmer" ? "Écris le programme qui amène le robot jusqu'au drapeau." : dp.devine ? "Regardons le trajet du robot." : "Lis le programme. Touche la case où le robot va arriver.";
    let msg = "";
    if (dp.etat?.fin) {
      if (dp.etat.erreur) msg = `<span class="banner ko">${dp.etat.erreur === "rocher" ? "Le robot s'est cogné contre un rocher." : "Le robot est sorti du quadrillage."}</span>`;
      else if (dpSous === "programmer") msg = dp.pos.c === dp.cible[0] && dp.pos.r === dp.cible[1] ? `<span class="banner ok">Bravo, le robot est arrivé au drapeau !</span>` : `<span class="banner ko">Le robot n'est pas sur le drapeau. Modifie le programme.</span>`;
      else msg = dp.devine && dp.devine[0] === dp.fin.c && dp.devine[1] === dp.fin.r ? `<span class="banner ok">Bravo, tu avais trouvé la bonne case !</span>` : `<span class="banner ko">Le robot arrive ici. Suis le programme pas à pas.</span>`;
    }
    return `<div class="tool-top">${sous}${codage}${boutonNouveau(dpSous === "lire" ? "Autre programme" : "Autre parcours")}</div>
      <div class="qd-scene"><p class="geo-q qd-consigne">${consigne}</p>
        <div class="qd-corps">${svgGrille(dp.n, dp.n, st + `<g class="qd-dyn">${dynDp()}</g>`, { inter: dpSous === "lire" ? "dp" : "", cls: "qd-terrain", aria: "Quadrillage du robot" })}
          <div class="qd-cote qd-panneau"><h4>${picto("bot")} Programme</h4>${progHTML(dpSous === "programmer" && !enCours)}${commandes}
            <div class="tool-top"><span class="colle"><button class="pill primaire" data-act="dp-lancer" ${enCours || !dp.prog.length ? "disabled" : ""}>${picto("play")} ${dpSous === "lire" ? "Voir le trajet" : "Lancer"}</button><button class="pill" data-act="dp-replacer" ${enCours ? "disabled" : ""}>${picto("rotate-ccw")} Au départ</button></span></div>
            <div class="geo-msg">${msg}</div></div></div></div>`;
  };
  const replacer = () => { stopAnim(); dp.pos = { c: dp.depart[0], r: dp.depart[1], dir: dp.dir }; dp.chemin = [dp.depart]; dp.etat = null; dp.pas = null; };
  const lancer = () => {
    replacer();
    const res = executer(dp.prog, dp.depart, dp.dir, dp.n, dp.rochers), vite = moinsAnim() ? 120 : 480;
    let i = 0;
    const pas = () => {
      i++;
      if (i < res.etats.length) {
        const e = res.etats[i]; dp.pos = { ...e }; dp.pas = i - 1;
        const der = dp.chemin[dp.chemin.length - 1]; if (der[0] !== e.c || der[1] !== e.r) dp.chemin.push([e.c, e.r]);
        majRobot(); animDp = setTimeout(pas, vite); return;
      }
      if (res.erreur) { dp.pas = res.etats.length - 1; dp.etat = { fin: true, erreur: res.erreur, c: res.c, r: res.r }; }
      else dp.etat = { fin: true };
      animDp = 0; dp.pas = null; render();
    };
    animDp = setTimeout(pas, 250); render();
  };
  // Pendant l'animation : on déplace le robot (transition CSS) sans tout redessiner.
  const majRobot = () => {
    const rob = el.querySelector(".qd-robot");
    if (!rob) return majDyn();
    const [x, y] = centre(dp.pos.c, dp.pos.r);
    rob.style.transform = `translate(${x}px,${y}px)`;
    const d = rob.querySelector(".qd-dir");
    if (d) { const ancien = +(d.dataset.a ?? dp.pos.dir * 90); let a = dp.pos.dir * 90; while (a - ancien > 180) a -= 360; while (ancien - a > 180) a += 360; d.dataset.a = a; d.style.transform = `rotate(${a}deg)`; }
    const ch = el.querySelector(".qd-chemin"), pts = dp.chemin.map(([c, r]) => centre(c, r).join(",")).join(" ");
    if (ch) ch.setAttribute("points", pts); else if (dp.chemin.length > 1) rob.insertAdjacentHTML("beforebegin", `<polyline points="${pts}" class="qd-chemin"/>`);
    el.querySelectorAll(".qd-instr").forEach((b, j) => b.classList.toggle("en-cours", j === dp.pas));
  };

  // ---------- rendu ----------
  const render = () => {
    const haut = `<div class="tool-top">${segNiveau(niv)}<div class="seg" role="group" aria-label="Activité">${MODES.map(([k, p, t]) => `<button data-mode="${k}" class="${mode === k ? "on" : ""}">${picto(p)} ${t}</button>`).join("")}</div></div>`;
    const corps = mode === "symetrie" ? vueSym() : mode === "reproduire" ? vueRep() : mode === "reperage" ? vueRp() : vueDp();
    el.innerHTML = `<div class="qd qd-${mode}">${haut}${corps}</div>`;
  };
  const majDyn = () => {
    const g = el.querySelector("svg[data-inter] .qd-dyn") || el.querySelector(".qd-dyn"); if (!g) return;
    g.innerHTML = mode === "symetrie" ? dynSym() : mode === "reproduire" ? dynRep() : mode === "reperage" ? dynCode() : dynDp();
    const m = el.querySelector(".geo-msg"); if (m && mode !== "deplacements" && !(mode === "reperage" && rp.sous !== "code")) m.innerHTML = message();
  };

  // ---------- tracé au doigt, au stylet, à la souris ----------
  const zone = (svg) => {
    const z = svg.dataset.inter;
    if (z === "sym") return { cols: sym.cadre.cols, rows: sym.cadre.rows, caseOk: (c, r) => !sym.cadre.donne(c, r) };
    if (z === "rep") return { cols: rep.cols, rows: rep.rows, caseOk: () => false };
    if (z === "code") return { cols: rp.cols, rows: rp.rows, caseOk: () => true };
    return null;
  };
  const noeud = (g, x, y) => [Math.max(0, Math.min(g.cols, Math.round(x))), Math.max(0, Math.min(g.rows, Math.round(y)))];
  const caseA = (g, x, y) => { const c = Math.floor(x), r = Math.floor(y); return c >= 0 && r >= 0 && c < g.cols && r < g.rows ? [c, r] : null; };
  const instantane = () => { hist.push({ c: new Map(dess.c), s: new Map(dess.s) }); if (hist.length > 80) hist.shift(); };
  const toucher = () => { verif = null; sol = false; pli = null; };
  const ajouterSeg = (a, b) => { instantane(); for (const k of decoupe(...a, ...b)) dess.s.set(k, coul); toucher(); };
  const peindre = (g, p) => { if (!p || !g.caseOk(...p)) return; const k = cle(...p); if (act.efface) dess.c.delete(k); else dess.c.set(k, coul); toucher(); };
  const gommer = (g, x, y) => {
    for (const k of dess.s.keys()) { const [a, b, c, d] = deCle(k), dx = c - a, dy = d - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy))); if (Math.hypot(a + t * dx - x, b + t * dy - y) < 0.25) { dess.s.delete(k); toucher(); return; } }
    const p = caseA(g, x, y); if (p && dess.c.delete(cle(...p))) toucher();
  };
  el.onpointerdown = (e) => {
    const svg = e.target.closest("svg[data-inter]"); if (!svg) return;
    const z = svg.dataset.inter, [x, y] = svgPt(svg, e);
    if (z === "placer") { e.preventDefault(); return toucherCase(Math.floor(x), Math.floor(y)); }
    if (z === "dp") { e.preventDefault(); return devinerCase(Math.floor(x), Math.floor(y)); }
    const g = zone(svg); if (!g) return;
    e.preventDefault(); try { svg.setPointerCapture(e.pointerId); } catch {}
    if (outil === "tracer") { const n = noeud(g, x, y); act = { k: "trait", a: n, svg, g }; apercu = [n, n]; }
    else if (outil === "colorier") { const p = caseA(g, x, y); if (!p || !g.caseOk(...p)) return; instantane(); act = { k: "peint", efface: dess.c.get(cle(...p)) === coul, svg, g }; peindre(g, p); }
    else { instantane(); act = { k: "gomme", svg, g }; gommer(g, x, y); }
    majDyn();
  };
  el.onpointermove = (e) => {
    if (!act) return;
    const [x, y] = svgPt(act.svg, e);
    if (act.k === "trait") apercu = [act.a, noeud(act.g, x, y)];
    else if (act.k === "peint") peindre(act.g, caseA(act.g, x, y));
    else gommer(act.g, x, y);
    majDyn();
  };
  const fin = (e) => {
    if (!act) return;
    const a = act; act = null;
    if (a.k === "trait") {
      const [x, y] = svgPt(a.svg, e), n = noeud(a.g, x, y);
      apercu = null;
      if (n[0] !== a.a[0] || n[1] !== a.a[1]) { ajouterSeg(a.a, n); pending = null; }
      else if (pending && (pending[0] !== n[0] || pending[1] !== n[1])) { ajouterSeg(pending, n); pending = null; }
      else pending = pending ? null : n;
    }
    majDyn();
  };
  el.onpointerup = fin;
  el.onpointercancel = () => { apercu = null; act = null; majDyn(); };

  // Repérage : toucher une case.
  const toucherCase = (c, r) => {
    if (c < 0 || r < 0 || c >= rp.cols || r >= rp.rows || rp.essai?.ok) return;
    const ok = c === rp.cible[0] && r === rp.cible[1];
    if (!rp.essai) rp.total++;
    if (ok && !rp.essai) rp.score++;
    rp.essai = { c, r, ok };
    render();
    if (ok) plusTard(() => { if (mode === "reperage" && rp.sous === "placer") { nouveauRp(); render(); } }, 1400);
  };
  // Déplacements, lire un programme : l'élève touche la case d'arrivée, puis on montre le trajet.
  const devinerCase = (c, r) => {
    if (c < 0 || r < 0 || c >= dp.n || r >= dp.n || animDp || dp.etat?.fin) return;
    dp.devine = [c, r]; lancer();
  };

  // ---------- impression (échelle du cahier : 1 carreau = 8 mm) ----------
  const imprimer = () => {
    if (!ctx?.imprimerDocument) return;
    const feuille = (cols, rows, contenu, lettres = false) => { const m = lettres ? 38 : 10, w = cols * S + m + 10; return `<div class="qd-pr-grille" style="width:${Math.min(180, Math.round(w / S * 8))}mm">${svgGrille(cols, rows, contenu, { lettres })}</div>`; };
    let titre, blocs;
    if (mode === "symetrie") {
      const fr = sym.cadre, [x1, y1, x2, y2] = fr.ligne;
      titre = "Symétrie";
      blocs = (c) => [c.nom && `<p class="ep-nom"><span>Prénom :</span><span>Date :</span></p>`,
        `<p class="qd-pr-q">${symType === "cases" ? "Colorie les cases pour que la figure soit symétrique par rapport à l'axe rouge." : "Trace le symétrique de la figure par rapport à l'axe rouge."}</p>`,
        feuille(fr.cols, fr.rows, fond(fr.cols, fr.rows) + figureDonnee() + `<line x1="${x1 * S}" y1="${y1 * S}" x2="${x2 * S}" y2="${y2 * S}" class="qd-axe"/>`),
        c.solution && `<p class="qd-pr-q">Corrigé</p>` + feuille(fr.cols, fr.rows, fond(fr.cols, fr.rows) + figureDonnee() + [...sym.attendu.c].map(([k, v]) => caseSVG(...deCle(k), v)).join("") + segsCles(sym.attendu.s, NOIR) + `<line x1="${x1 * S}" y1="${y1 * S}" x2="${x2 * S}" y2="${y2 * S}" class="qd-axe"/>`)];
    } else if (mode === "reproduire") {
      titre = "Reproduire une figure";
      const p = { points: repPoints }, f = rep.f;
      blocs = (c) => [c.nom && `<p class="ep-nom"><span>Prénom :</span><span>Date :</span></p>`,
        `<p class="qd-pr-q">1. Observe le modèle.</p>`, feuille(rep.mcols, rep.mrows, fond(rep.mcols, rep.mrows, p) + f.segs.map((s) => segSVG(s[0] + 1, s[1] + 1, s[2] + 1, s[3] + 1)).join("")),
        `<p class="qd-pr-q">2. ${rep.k === 2 ? "Reproduis la figure en doublant chaque longueur." : "Reproduis la figure avec ta règle."}</p>`, feuille(rep.cols, rep.rows, fond(rep.cols, rep.rows, p) + (repRepere ? `<circle cx="${rep.depart[0] * S}" cy="${rep.depart[1] * S}" r="6" fill="${ENCRE}"/>` : ""))];
    } else {
      titre = `Coloriage codé : ${rp.dessin.nom.replace(/^(Le|La|L') ?/, "").trim()}`;
      const codes = rp.couls.map((v) => `<p class="qd-pr-code"><b>${COULEURS[v][1]}</b> : ${[...rp.attendu].filter(([, x]) => x === v).map(([k]) => deCle(k)).sort((a, b) => a[1] - b[1] || a[0] - b[0]).map(([cc, r]) => nomCase(cc, r)).join(", ")}</p>`).join("");
      blocs = (c) => [c.nom && `<p class="ep-nom"><span>Prénom :</span><span>Date :</span></p>`, `<p class="qd-pr-q">Colorie les cases avec la bonne couleur.</p>`, codes, feuille(rp.cols, rp.rows, fond(rp.cols, rp.rows, { lettres: true }), true)];
    }
    ctx.imprimerDocument({
      kind: "quadrillage", titre: "Imprimer l'exercice", doc: titre, sous: "", sens: false, force: { o: "portrait" },
      defauts: { nom: true, solution: false },
      champs: [{ t: "bascules", label: "Ajouter", items: [["nom", "Ligne prénom et date"], ...(mode === "symetrie" ? [["solution", "Le corrigé"]] : [])] }],
      classe: "ep-qd", blocs,
    });
  };

  // ---------- boutons ----------
  const verifier = () => {
    if (mode === "symetrie") verif = comparer(sym.attendu.c, sym.attendu.s);
    else if (mode === "reproduire") {
      if (repRepere) verif = comparer(new Map(), rep.attendu);
      else {
        const moi = normaliser(new Set(dess.s.keys())), att = normaliser(rep.attendu);
        verif = comparer(new Map(), att.set, moi.set);
        // les erreurs sont repérées dans le tracé normalisé : on les remet à leur place
        verif.koS = new Set([...verif.koS].map((k) => { const [a, b, c, d] = deCle(k); return cleSeg(a + moi.dx, b + moi.dy, c + moi.dx, d + moi.dy); }));
        verif.manS = new Set([...verif.manS].map((k) => { const [a, b, c, d] = deCle(k); return cleSeg(a + 2, b + 2, c + 2, d + 2); }));
      }
    } else verif = comparer(rp.attendu, new Set());
  };
  el.onclick = (e) => {
    if (surNiveau(e, (n) => { niv = n; stopAnim(); nouveau(); render(); })) return;
    const t = e.target.closest("button"); if (!t || t.disabled) return;
    const d = t.dataset;
    if (d.mode) { if (d.mode === mode) return; mode = d.mode; garder(); nouveau(); }
    else if (d.axe) { symAxe = d.axe; garder(); nouvelleSym(); }
    else if (d.type) { symType = d.type; garder(); nouvelleSym(); }
    else if (d.agrandir) { repAgrandir = d.agrandir === "1"; nouvelleRep(); }
    else if (d.points) { repPoints = d.points === "1"; garder(); }
    else if (d.rp) { rpSous = d.rp; garder(); stopMinuteurs(); nouveauRp(); }
    else if (d.dp) { dpSous = d.dp; garder(); nouveauDp(); }
    else if (d.codage) { dpCodage = d.codage; garder(); nouveauDp(); }
    else if (d.outil) { outil = d.outil; pending = null; }
    else if (d.coul) { coul = +d.coul; outil = "colorier"; }
    else if (d.choix) { if (rp.rep) return; rp.rep = d.choix; rp.total++; if (d.choix === nomCase(rp.q.c, rp.q.r)) rp.score++; }
    else if (d.cmd) { if (dp.prog.length >= 30) return; replacer(); dp.prog.push(d.cmd); }
    else if (d.suppr != null) { replacer(); dp.prog.splice(+d.suppr, 1); }
    else if (d.act === "nouveau") { if (mode === "reperage" && rp.sous === "code") { effacerTrace(); } else nouveau(); }
    else if (d.act === "annuler") { const h = hist.pop(); if (h) { dess = { c: h.c, s: h.s }; toucher(); } }
    else if (d.act === "effacer") { if (dess.c.size || dess.s.size) { instantane(); dess = { c: new Map(), s: new Map() }; toucher(); } }
    else if (d.act === "verifier") { verifier(); sol = false; pli = null; }
    else if (d.act === "solution") { if (sol) sol = false; else { verifier(); sol = true; } }
    else if (d.act === "plier") { verif = null; sol = false; render(); plier(); return; }
    else if (d.act === "repere") { repRepere = !repRepere; garder(); verif = null; }
    else if (d.act === "imprimer") { imprimer(); return; }
    else if (d.act === "suivant") nouveauRp();
    else if (d.act === "dp-retirer") { replacer(); dp.prog.pop(); }
    else if (d.act === "dp-vider") { replacer(); dp.prog = []; }
    else if (d.act === "dp-lancer") { if (dpSous === "lire" && !dp.devine) dp.devine = null; lancer(); return; }
    else if (d.act === "dp-replacer") { replacer(); if (dpSous === "lire") dp.devine = null; }
    else return;
    render();
  };
  el.onchange = (e) => {
    const s = e.target.dataset?.sel;
    if (s === "dessin") { symDessin = +e.target.value; garder(); nouvelleSym(); render(); }
    if (s === "code") { const d = DESSINS[+e.target.value]; rp = { ...rp, dessin: d }; nouveauRp(true); render(); }
  };

  nouveau();
  render();
  return () => { stopMinuteurs(); stopAnim(); act = null; };
}

// Fonctions exposées pour les tests.
export const _quadrillage = { decoupe, unites, cadreSym, symetrie, figureAReproduire, contour, normaliser, executer, distance, terrain, programmeALire, groupes, casesDessin, DESSINS, SYM_NIV, REP_NIV, DP_NIV };

export const QUADRILLAGE = [
  { id: "quadrillage", nom: "Quadrillage", icone: picto("grid-3x3"), couleur: "#d6ecff", desc: "Symétrie, reproduction, repérage (C4) et déplacements codés d'un robot", motsCles: "symétrie axiale reproduire repérage coordonnées case coloriage codé déplacement programmer robot flèches", mount: quadrillage },
];
