// À imprimer (maternelle à CE1) : points à relier et coloriage magique.
// Les deux fiches partent de dessins au trait faits pour elles (img/magique/<id>.json, chargés à la demande,
// tools/dessins-magiques.py ; liste et noms dans js/data/dessins-magiques.js) :
// - Points à relier : contour du dessin simplifié à 10-60 points (au moins ce qu'il faut pour le reconnaître),
//   détails intérieurs vectoriels déjà tracés. Nombres, de 2 en 2, ou lettres jusqu'à 26 points.
// - Coloriage magique : zones qui suivent les formes du dessin, fond du cadre en morceaux ; chaque zone porte un code
//   (nombre, calcul, dé ou forme) dont la légende donne la couleur.
// Mise en page commune avec imprimer-exos-mat.js (en-tête Prénom / Date, titre, consigne, demi-fiches).
import { DESSINS } from "./data/dessins-magiques.js";
import { feuille, f2, W, LIGNE, ENCRE, melange, POLICE } from "./imprimer-exos-mat.js";

const svg = (w, h, inner) => `<svg class="xm-svg" viewBox="0 0 ${f2(w)} ${f2(h)}" width="${f2(w)}mm" height="${f2(h)}mm">${inner}</svg>`;
const T = (x, y, t, fs, extra = "") => `<text x="${f2(x)}" y="${f2(y)}" text-anchor="middle" dominant-baseline="central" font-family="${POLICE.script}" font-weight="700" font-size="${f2(fs)}" fill="${ENCRE}" ${extra}>${t}</text>`;
const nomDe = (k) => DESSINS.find((d) => d[0] === k)?.[1] ?? "";
const majuscule = (s) => s.replace(/^(l’|la |le |les )/, "").replace(/^./, (c) => c.toUpperCase());

// Données d'un dessin, chargées une fois (puis gardées par le service worker pour le hors-ligne).
const cache = new Map();
function charger(k) {
  if (!cache.has(k)) cache.set(k, fetch(`img/magique/${k}.json`).then((r) => { if (!r.ok) throw new Error("Dessin introuvable, vérifie la connexion puis réessaie."); return r.json(); }).catch((e) => { cache.delete(k); throw e; }));
  return cache.get(k);
}

// ---------- Points à relier ----------
const LETTRES = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const NIVEAUX_PTS = [10, 15, 20, 30, 40, 60];
const nPour = (min, demande) => NIVEAUX_PTS.find((n) => n >= Math.max(min, demande)) ?? 60;
function dedans(x, y, pts) {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}
// Le segment [a, b] coupe-t-il le rectangle r = [x1, y1, x2, y2] ? (découpage de Liang-Barsky)
function coupe([ax, ay], [bx, by], [x1, y1, x2, y2]) {
  let t0 = 0, t1 = 1; const dx = bx - ax, dy = by - ay;
  for (const [p, q] of [[-dx, ax - x1], [dx, x2 - ax], [-dy, ay - y1], [dy, y2 - ay]]) {
    if (p === 0) { if (q < 0) return false; continue; }
    const t = q / p;
    if (p < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; }
  }
  return true;
}
// Place des numéros : hors du dessin de préférence, sans toucher un autre numéro, un point ni le trait à tracer.
function placerNumeros(pts, textes, fs, zone) {
  const places = [], res = [], n = pts.length;
  pts.forEach(([x, y], i) => {
    const [ax, ay] = pts[(i - 1 + n) % n], [bx, by] = pts[(i + 1) % n];
    const u1 = Math.hypot(ax - x, ay - y) || 1, u2 = Math.hypot(bx - x, by - y) || 1;
    let dx = -((ax - x) / u1 + (bx - x) / u2), dy = -((ay - y) / u1 + (by - y) / u2), l = Math.hypot(dx, dy);
    if (l < 0.05) { dx = by - ay; dy = -(bx - ax); l = Math.hypot(dx, dy) || 1; }
    dx /= l; dy /= l;
    if (dedans(x + dx * 0.8, y + dy * 0.8, pts)) { dx = -dx; dy = -dy; }
    const t = textes[i], lw = fs * 0.6 * t.length + 0.5, lh = fs * 0.78;
    let best = null;
    for (let a = 0; a < 16; a++) {
      const an = (a * Math.PI) / 8, ux = Math.cos(an), uy = Math.sin(an), ecart = Math.acos(Math.max(-1, Math.min(1, ux * dx + uy * dy)));
      for (const [di, dist] of [1, 1.3, 1.7].entries()) {
        // Distance au centre de la boîte : le bord de la boîte reste à ~0,5 mm du point quelle que soit la direction.
        const rx = lw / 2 + (i ? 0.9 : 1.4), ry = lh / 2 + (i ? 0.9 : 1.4), k = dist * Math.min(rx / Math.abs(ux || 1e-9), ry / Math.abs(uy || 1e-9));
        const cx = x + ux * k, cy = y + uy * k, b = [cx - lw / 2, cy - lh / 2, cx + lw / 2, cy + lh / 2];
        let cout = ecart * 1.2 + di * 0.8;
        if (places.some((q) => b[0] < q[2] + 0.4 && b[2] > q[0] - 0.4 && b[1] < q[3] + 0.3 && b[3] > q[1] - 0.3)) cout += 100;
        if (pts.some(([px, py], j) => j !== i && px > b[0] - 0.9 && px < b[2] + 0.9 && py > b[1] - 0.9 && py < b[3] + 0.9)) cout += 60;
        for (let j = 0; j < n; j++) if (coupe(pts[j], pts[(j + 1) % n], b)) cout += 6;
        if (b[0] < zone[0] || b[1] < zone[1] || b[2] > zone[2] || b[3] > zone[3]) cout += 30;
        if (!best || cout < best.cout) best = { cout, cx, cy, b };
      }
    }
    places.push(best.b); res.push([best.cx, best.cy]);
  });
  return res;
}

function fichePoints(p, k, d, esc) {
  // En demi-page, 30 points au plus (sinon les numéros se serrent), sauf si le dessin en demande plus.
  const min = DESSINS.find((x) => x[0] === k)?.[4] || 20, n = nPour(min, p.format === "demi" ? Math.min(30, +p.points || 20) : +p.points || 20);
  const base = d?.pts?.n?.[n] ?? [];
  const lettres = p.suite === "lettres" && base.length <= 26;
  const etiquette = (i) => (lettres ? LETTRES[i] : p.suite === "deux" ? String(2 * (i + 1)) : String(i + 1));
  const dernier = etiquette(base.length - 1);
  const consigne = lettres ? `Relie les points dans l’ordre de l’alphabet, de A à ${dernier}, puis colorie.`
    : p.suite === "deux" ? `Relie les points en comptant de 2 en 2, de 2 à ${dernier}, puis colorie.`
    : `Relie les points dans l’ordre, de 1 à ${dernier}, puis colorie.`;
  const corps = (h) => {
    if (!base.length) return `<p class="ws-empty">${esc(d?.erreur ?? "Dessin indisponible.")}</p>`;
    const xs = base.map((q) => q[0]), ys = base.map((q) => q[1]);
    const bx = Math.min(...xs), by = Math.min(...ys), bw = Math.max(...xs) - bx, bh = Math.max(...ys) - by;
    const fs = h < 150 ? (n > 30 ? 2.5 : n > 15 ? 2.9 : 3.3) : n > 40 ? 2.9 : n > 25 ? 3.4 : 4;
    const m = fs * 2.2, hh = h - 2;
    const e = Math.min((W - 2 * m) / bw, (hh - 2 * m) / bh), ox = (W - bw * e) / 2 - bx * e, oy = (hh - bh * e) / 2 - by * e;
    const pts = base.map(([x, y]) => [ox + x * e, oy + y * e]);
    const textes = base.map((_, i) => etiquette(i));
    let s = "";
    if (p.details && d.pts.det) s += `<path d="${d.pts.det}" transform="translate(${f2(ox)} ${f2(oy)}) scale(${(+e).toFixed(5)})" fill="${ENCRE}" fill-rule="evenodd"/>`;
    if (p.solution) s += `<polygon points="${pts.map((q) => q.map(f2).join(",")).join(" ")}" fill="none" stroke="#b9b0d6" stroke-width="0.4" stroke-dasharray="1.2 1"/>`;
    const pos = placerNumeros(pts, textes, fs, [0, 0, W, hh]);
    pts.forEach(([x, y], i) => {
      const premier = i === 0;
      s += `<circle cx="${f2(x)}" cy="${f2(y)}" r="${premier ? 1.2 : 0.75}" fill="${premier ? "#2e9d4a" : ENCRE}"/>`;
      s += T(pos[i][0], pos[i][1], esc(textes[i]), fs, premier ? 'fill="#2e9d4a"' : "");
    });
    return svg(W, hh, s);
  };
  return { titre: p.titre?.trim() || "Points à relier", consigne, ico: "spline", corps };
}

// ---------- Coloriage magique ----------
// Couleurs des crayons de la classe (même ordre que tools/dessins-magiques.py). La légende écrit aussi le nom
// (imprimante noir et blanc).
const COULEURS = [
  ["rouge", "#e53935"], ["orange", "#fb8c00"], ["jaune", "#fdd835"], ["vert", "#43a047"], ["vert clair", "#9ccc65"],
  ["bleu", "#1e88e5"], ["bleu clair", "#81d4fa"], ["violet", "#8e24aa"], ["rose", "#f48fb1"], ["marron", "#8d5524"],
  ["beige", "#e8c9a0"], ["gris", "#9e9e9e"], ["noir", "#263238"],
];
const CODES = [
  ["nombres", "Nombres"], ["de", "Dés"], ["formes", "Formes"], ["doubles", "Doubles"],
  ["add10", "Additions jusqu’à 10"], ["add20", "Additions jusqu’à 20"], ["sous", "Soustractions"], ["tables", "Tables de multiplication"],
];
const CALCUL = new Set(["doubles", "add10", "add20", "sous", "tables"]);
const ri = (rnd, a, b) => a + Math.floor(rnd() * (b - a + 1));
// Résultat associé à chaque couleur (k couleurs), selon le code.
function resultats(code, k, rnd) {
  const tirer = (liste) => melange(liste, rnd).slice(0, k).sort((a, b) => a - b);
  const de = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  if (code === "doubles") return de(1, k).map((v) => 2 * v);
  if (code === "add10") return tirer(de(2, Math.max(10, k + 1)));
  if (code === "add20") return tirer(de(11, Math.max(20, 10 + k)));
  if (code === "sous") return tirer(de(0, Math.max(9, k - 1)));
  if (code === "tables") {
    const prod = [...new Set([2, 3, 4, 5].flatMap((a) => de(2, 10).map((b) => a * b)))];
    return tirer(prod);
  }
  return de(1, k);
}
// Un calcul dont le résultat est v (varie d'une zone à l'autre).
function calcul(code, v, rnd) {
  if (code === "doubles") return `${v / 2} + ${v / 2}`;
  if (code === "add10" || code === "add20") { const a = ri(rnd, code === "add20" ? Math.max(1, v - 10) : 1, Math.max(1, v - 1)); return `${a} + ${v - a}`; }
  if (code === "sous") { const b = ri(rnd, 1, Math.max(1, 10 - v)); return `${v + b} − ${b}`; }
  if (code === "tables") {
    const ps = [];
    for (const a of [2, 3, 4, 5]) for (let b = 2; b <= 10; b++) if (a * b === v) ps.push(rnd() < 0.5 ? [a, b] : [b, a]);
    const [a, b] = ps[Math.floor(rnd() * ps.length)] ?? [1, v];
    return `${a} × ${b}`;
  }
  return String(v);
}
// Codes des couleurs : chiffres, constellations du dé, formes.
const FORMES = ["rond", "carre", "triangle", "etoile", "coeur", "losange", "croix", "lune", "goutte", "pentagone", "hexagone", "fleche", "demi"];
function forme(k, cx, cy, r, fill = ENCRE) {
  const a = `fill="${fill}"`, P = (ps) => `<polygon points="${ps.map(([x, y]) => `${f2(cx + x * r)},${f2(cy + y * r)}`).join(" ")}" ${a}/>`;
  const reg = (n, rot = -Math.PI / 2) => P(Array.from({ length: n }, (_, i) => [Math.cos(rot + (i * 2 * Math.PI) / n), Math.sin(rot + (i * 2 * Math.PI) / n)]));
  if (k === "rond") return `<circle cx="${f2(cx)}" cy="${f2(cy)}" r="${f2(r * 0.85)}" ${a}/>`;
  if (k === "carre") return P([[-0.75, -0.75], [0.75, -0.75], [0.75, 0.75], [-0.75, 0.75]]);
  if (k === "triangle") return P([[0, -0.95], [0.9, 0.7], [-0.9, 0.7]]);
  if (k === "etoile") return P(Array.from({ length: 10 }, (_, i) => { const an = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? 0.42 : 1; return [rr * Math.cos(an), rr * Math.sin(an)]; }));
  if (k === "coeur") return `<path d="M${f2(cx)},${f2(cy + r * 0.85)} C${f2(cx - r * 1.3)},${f2(cy - r * 0.1)} ${f2(cx - r * 0.7)},${f2(cy - r * 1.1)} ${f2(cx)},${f2(cy - r * 0.4)} C${f2(cx + r * 0.7)},${f2(cy - r * 1.1)} ${f2(cx + r * 1.3)},${f2(cy - r * 0.1)} ${f2(cx)},${f2(cy + r * 0.85)} Z" ${a}/>`;
  if (k === "losange") return P([[0, -1], [0.7, 0], [0, 1], [-0.7, 0]]);
  if (k === "croix") return P([[-0.3, -0.9], [0.3, -0.9], [0.3, -0.3], [0.9, -0.3], [0.9, 0.3], [0.3, 0.3], [0.3, 0.9], [-0.3, 0.9], [-0.3, 0.3], [-0.9, 0.3], [-0.9, -0.3], [-0.3, -0.3]]);
  if (k === "lune") return `<path d="M${f2(cx + r * 0.3)},${f2(cy - r * 0.9)} A${f2(r * 0.9)},${f2(r * 0.9)} 0 1,0 ${f2(cx + r * 0.3)},${f2(cy + r * 0.9)} A${f2(r * 0.65)},${f2(r * 0.65)} 0 1,1 ${f2(cx + r * 0.3)},${f2(cy - r * 0.9)} Z" ${a}/>`;
  if (k === "goutte") return `<path d="M${f2(cx)},${f2(cy - r)} C${f2(cx + r * 0.3)},${f2(cy - r * 0.4)} ${f2(cx + r * 0.75)},${f2(cy)} ${f2(cx + r * 0.75)},${f2(cy + r * 0.3)} A${f2(r * 0.75)},${f2(r * 0.7)} 0 0,1 ${f2(cx - r * 0.75)},${f2(cy + r * 0.3)} C${f2(cx - r * 0.75)},${f2(cy)} ${f2(cx - r * 0.3)},${f2(cy - r * 0.4)} ${f2(cx)},${f2(cy - r)} Z" ${a}/>`;
  if (k === "pentagone") return reg(5);
  if (k === "hexagone") return reg(6, 0);
  if (k === "fleche") return P([[0, -0.95], [0.85, 0], [0.35, 0], [0.35, 0.9], [-0.35, 0.9], [-0.35, 0], [-0.85, 0]]);
  return `<path d="M${f2(cx - r * 0.9)},${f2(cy + r * 0.4)} A${f2(r * 0.9)},${f2(r * 0.9)} 0 0,1 ${f2(cx + r * 0.9)},${f2(cy + r * 0.4)} Z" ${a}/>`;
}
const PIPS = { 1: [[1, 1]], 2: [[0, 0], [2, 2]], 3: [[0, 0], [1, 1], [2, 2]], 4: [[0, 0], [2, 0], [0, 2], [2, 2]], 5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]], 6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]] };
function code(p, i, cx, cy, t) {
  if (p.code === "formes") return forme(FORMES[i % FORMES.length], cx, cy, t * 0.3);
  if (p.code === "de" && i < 6) return (PIPS[i + 1] ?? []).map(([a, b]) => `<circle cx="${f2(cx + (a - 1) * t * 0.24)}" cy="${f2(cy + (b - 1) * t * 0.24)}" r="${f2(t * 0.075)}" fill="${ENCRE}"/>`).join("");
  return T(cx, cy, String(i + 1), t * 0.5, 'font-weight="700"');
}


const FH = 186; // hauteur du cadre des données (mm), largeur W
function ficheColoriage(p, d, rnd, esc) {
  const calc = CALCUL.has(p.code);
  const consigne = calc ? "Calcule, puis colorie chaque zone avec la couleur du résultat."
    : { de: "Colorie chaque zone avec la couleur de son dé.", formes: "Colorie chaque zone avec la couleur de sa forme." }[p.code] ?? "Colorie chaque zone avec la couleur de son nombre.";
  const corps = (h) => {
    const c = d?.col;
    if (!c) return `<p class="ws-empty">${esc(d?.erreur ?? "Dessin indisponible.")}</p>`;
    const utilisees = [...new Set(c.zones.map((z) => z[0]).filter((v) => v >= 0))].sort((a, b) => a - b);
    const k = utilisees.length, res = resultats(p.code, k, rnd), jDe = (v) => utilisees.indexOf(v);
    // Légende en haut : pastille de couleur, son code dessous, le nom de la couleur.
    const parLigne = k > 7 ? Math.ceil(k / 2) : k, lw = Math.min(26, W / parLigne), lignes = Math.ceil(k / parLigne), hl = 19;
    const hLeg = lignes * hl + 2, x0l = (W - lw * parLigne) / 2;
    let s = "";
    utilisees.forEach((v, j) => {
      const x = x0l + (j % parLigne) * lw, y = Math.floor(j / parLigne) * hl, b = Math.min(10, lw - 6), cx = x + lw / 2;
      s += `<rect x="${f2(cx - b / 2)}" y="${f2(y + 0.5)}" width="${f2(b)}" height="${f2(b * 0.62)}" rx="1.2" fill="${COULEURS[v][1]}" stroke="${LIGNE}" stroke-width="0.3"/>`;
      s += `<rect x="${f2(cx - b / 2)}" y="${f2(y + 0.5 + b * 0.62)}" width="${f2(b)}" height="${f2(b * 0.62)}" rx="1.2" fill="#fff" stroke="${LIGNE}" stroke-width="0.3"/>`;
      const yc = y + 0.5 + b * 0.93;
      s += calc || p.code === "nombres" || (p.code === "de" && j >= 6) ? T(cx, yc, String(res[j]), Math.min(4.2, b * 0.42)) : code(p, j, cx, yc, b * 0.62);
      s += `<text x="${f2(cx)}" y="${f2(y + 0.5 + b * 1.24 + 3)}" text-anchor="middle" font-family="${POLICE.script}" font-weight="700" font-size="${f2(Math.min(2.9, (lw - 1) / COULEURS[v][0].length * 1.7))}" fill="${ENCRE}">${COULEURS[v][0]}</text>`;
    });
    // Le dessin, à l'échelle de la place qui reste.
    const dispo = h - hLeg - 2, e = Math.min(1, dispo / FH), ox = (W - W * e) / 2, oy = hLeg + 1;
    let g = "";
    if (p.solution) for (const [v, , z] of c.zones) g += `<path d="${z}" fill="${v < 0 ? "#fff" : COULEURS[v][1]}"/>`;
    g += `<path d="${c.trait}" fill="${ENCRE}" fill-rule="evenodd"/>`;
    let blancs = false;
    if (!p.solution) for (const [v, ets] of c.zones) {
      if (v < 0) { if (ets[0][2] >= 2) blancs = true; continue; }
      const j = jDe(v);
      for (const [x, y, r] of ets) {
        if (r < 1.1) continue;
        if (calc || p.code === "nombres" || (p.code === "de" && j >= 6)) {
          const t = calc ? calcul(p.code, res[j], rnd) : String(res[j]);
          // Taille réelle visée 4 mm au plus, réduite pour tenir dans la zone.
          const fs = Math.min(4 / e, r * 1.25, (r * 1.8) / (0.52 * t.length));
          g += T(x, y, t, fs);
        } else g += code(p, j, x, y, Math.min(7 / e, r * 1.6));
      }
    }
    s += `<g transform="translate(${f2(ox)} ${f2(oy)}) scale(${e.toFixed(4)})">${g}</g>`;
    if (blancs && !p.solution) s += `<text x="${f2(W / 2)}" y="${f2(oy + FH * e + 3.2)}" text-anchor="middle" font-family="${POLICE.script}" font-size="2.8" fill="${ENCRE}">Les zones sans code restent blanches.</text>`;
    return svg(W, Math.min(h, oy + FH * e + (blancs ? 5 : 1)), s);
  };
  return { titre: p.titre?.trim() || "Coloriage magique", consigne, ico: "palette", corps };
}

// ---------- Générateurs ----------
const PAGES = { key: "pages", label: "Nombre de feuilles", type: "seg", options: [["1", "1"], ["2", "2"], ["3", "3"], ["4", "4"]], def: "1" };
const AVEC_POINTS = DESSINS.filter((x) => x[4] > 0), AVEC_COL = DESSINS.filter((x) => x[3]);
export const GEN_MAGIQUE = [
  {
    id: "mat-points", nom: "Points à relier", couleur: "#e3f0ff", cat: "maths", niveaux: ["MS", "GS", "CP", "CE1"], aleatoire: true,
    desc: "Relier les points numérotés pour faire apparaître un dessin, puis le colorier",
    motsCles: "maternelle points à relier relie les points numérotés dessin suite numérique comptine alphabet colorier fiche",
    params: [
      { key: "sujet", label: "Dessin", type: "select", options: [["hasard", "Au hasard"], ...AVEC_POINTS.map(([k, n]) => [k, majuscule(n)])], def: "hasard" },
      { key: "points", label: "Nombre de points (au moins ce qu’il faut pour reconnaître le dessin)", type: "seg", options: [["10", "10"], ["15", "15"], ["20", "20"], ["30", "30"], ["40", "40"], ["60", "60"]], def: "20" },
      { key: "suite", label: "Suite", type: "seg", options: [["nombres", "1, 2, 3…"], ["deux", "2, 4, 6…"], ["lettres", "A, B, C…"]], def: "nombres" },
      { key: "details", label: "Détails de l’intérieur déjà dessinés", type: "toggle", def: true },
      { key: "format", label: "Mise en page", type: "seg", options: [["pleine", "1 par page"], ["demi", "2 par page"]], def: "pleine" },
      PAGES,
      { key: "solution", label: "Corrigé (contour en pointillés)", type: "toggle", def: false },
      { key: "titre", label: "Titre", type: "text", def: "" },
    ],
    async prepare(p, ctx) {
      const n = +p.points || 20, nb = (+p.pages || 1) * (p.format === "demi" ? 2 : 1), rnd = ctx?.rnd ?? Math.random;
      let liste;
      if (p.sujet !== "hasard" && AVEC_POINTS.some((x) => x[0] === p.sujet)) liste = Array(nb).fill(p.sujet);
      else {
        // Au hasard : des dessins qui se reconnaissent avec ce nombre de points (ou les plus simples), sans répétition.
        let ok = AVEC_POINTS.filter((x) => x[4] <= n);
        if (ok.length < 4) ok = [...AVEC_POINTS].sort((a, b) => a[4] - b[4]).slice(0, 8);
        const m = melange(ok.map((x) => x[0]), rnd);
        liste = Array.from({ length: nb }, (_, i) => m[i % m.length]);
      }
      const data = {};
      await Promise.all([...new Set(liste)].map((k) => charger(k).then((d) => { data[k] = d; }, (e) => { data[k] = { erreur: e.message }; })));
      return { liste, data };
    },
    render(p, { esc, prep }) {
      if (!prep?.liste) return [`<div class="page xm-page"><p class="ws-empty">Chargement des dessins…</p></div>`];
      const fiches = prep.liste.map((k) => fichePoints(p, k, prep.data[k], esc));
      const pages = [];
      for (let i = 0; i < fiches.length; i += p.format === "demi" ? 2 : 1) pages.push(feuille(fiches.slice(i, i + 2), p.format === "demi", esc));
      return pages;
    },
  },
  {
    id: "mat-coloriage", nom: "Coloriage magique", couleur: "#ffe6d5", cat: "maths", niveaux: ["PS", "MS", "GS", "CP", "CE1"], aleatoire: true,
    desc: "Un dessin en zones à colorier selon le code : nombres, calculs, dés ou formes, avec la légende des couleurs",
    motsCles: "maternelle coloriage magique code couleurs zones nombres calculs additions doubles soustractions tables dé constellations formes légende colorier",
    params: [
      { key: "dessin", label: "Dessin", type: "select", options: AVEC_COL.map(([k, n]) => [k, majuscule(n)]), def: "coccinelle" },
      { key: "code", label: "Code", type: "select", options: CODES, def: "nombres" },
      { key: "solution", label: "Corrigé (zones colorées)", type: "toggle", def: false },
      { key: "titre", label: "Titre", type: "text", def: "" },
    ],
    async prepare(p) {
      const k = AVEC_COL.some((x) => x[0] === p.dessin) ? p.dessin : "coccinelle";
      return charger(k).catch((e) => ({ erreur: e.message }));
    },
    render(p, { esc, rnd, prep }) {
      return [feuille([ficheColoriage(p, prep, rnd, esc)], false, esc)];
    },
  },
];
