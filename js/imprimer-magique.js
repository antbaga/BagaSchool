// À imprimer (maternelle et CP), v0.145 : points à relier et coloriage magique.
// - Points à relier : contour des illustrations de l'imagier, simplifié à 10-60 points (js/data/points.js,
//   tools/points-relier.py), détails intérieurs déjà tracés (img/anglais/points). Nombres, ou lettres jusqu'à 26 points.
// - Coloriage magique : l'image (imagier ou Mes documents) devient une grille de cases ; chaque case porte le code
//   de sa couleur (chiffre, dé ou forme), la légende donne la couleur. Calcul dans le navigateur (canvas), au rendu.
// Mise en page commune avec imprimer-exos-mat.js (en-tête Prénom / Date, titre, consigne, demi-fiches).
import { IMAGIER, sansDeterminant } from "./data/imagier.js";
import { SUJETS_POINTS, POINTS } from "./data/points.js";
import { feuille, f2, W, HP, COUPE, HAUT_TETE, LIGNE, ENCRE, melange, POLICE } from "./imprimer-exos-mat.js";
import { lire as lireDoc } from "./ressources.js";

const NIVEAUX_PTS = [10, 15, 20, 25, 30, 40, 50, 60];
const svg = (w, h, inner) => `<svg class="xm-svg" viewBox="0 0 ${f2(w)} ${f2(h)}" width="${f2(w)}mm" height="${f2(h)}mm">${inner}</svg>`;
const T = (x, y, t, fs, extra = "") => `<text x="${f2(x)}" y="${f2(y)}" text-anchor="middle" dominant-baseline="central" font-family="${POLICE.script}" font-weight="700" font-size="${f2(fs)}" fill="${ENCRE}" ${extra}>${t}</text>`;

// ---------- Points à relier ----------
const LETTRES = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
// Point à l'intérieur du polygone (règle pair-impair).
function dedans(x, y, pts) {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}
// Nombre de points proposé : le plus proche de la demande parmi ceux qui permettent de reconnaître le sujet.
const nPour = (f, demande) => { const min = SUJETS_POINTS.find((s) => s[0] === f)?.[2] ?? 15; return NIVEAUX_PTS.find((n) => n >= Math.max(min, demande)) ?? 60; };

function fichePoints(p, f, esc) {
  const n = nPour(f, +p.points || 20), base = POINTS[f]?.[n] ?? [];
  const lettres = p.suite === "lettres" && base.length <= 26;
  const etiquette = (i) => (lettres ? LETTRES[i] : p.suite === "deux" ? String(2 * (i + 1)) : String(i + 1));
  const dernier = etiquette(base.length - 1);
  const consigne = lettres ? `Relie les points dans l’ordre de l’alphabet, de A à ${dernier}, puis colorie.`
    : p.suite === "deux" ? `Relie les points en comptant de 2 en 2, de 2 à ${dernier}, puis colorie.`
    : `Relie les points dans l’ordre, de 1 à ${dernier}, puis colorie.`;
  const corps = (h) => {
    const cote = Math.min(W, h - 2), x0 = (W - cote) / 2, m = cote * 0.07, k = cote - 2 * m;
    const pts = base.map(([x, y]) => [x0 + m + x * k, m + y * k]);
    const fs = Math.max(2.6, Math.min(4.6, cote / (base.length > 40 ? 46 : base.length > 25 ? 38 : 30)));
    let s = "";
    if (p.details) s += `<image href="img/anglais/points/${f}.webp" x="${f2(x0 + m)}" y="${f2(m)}" width="${f2(k)}" height="${f2(k)}" preserveAspectRatio="xMidYMid meet"/>`;
    if (p.solution) s += `<polygon points="${pts.map((q) => q.map(f2).join(",")).join(" ")}" fill="none" stroke="#c9c2dd" stroke-width="0.35" stroke-dasharray="1 1"/>`;
    const places = [];
    pts.forEach(([x, y], i) => {
      // Étiquette à l'extérieur du dessin, dans la bissectrice des deux côtés du point.
      const [ax, ay] = pts[(i - 1 + pts.length) % pts.length], [bx, by] = pts[(i + 1) % pts.length];
      const u1 = Math.hypot(ax - x, ay - y) || 1, u2 = Math.hypot(bx - x, by - y) || 1;
      let dx = (ax - x) / u1 + (bx - x) / u2, dy = (ay - y) / u1 + (by - y) / u2, l = Math.hypot(dx, dy);
      if (l < 0.05) { dx = -(by - ay); dy = bx - ax; l = Math.hypot(dx, dy) || 1; }
      dx /= l; dy /= l;
      if (dedans(x + dx * 0.8, y + dy * 0.8, pts)) { dx = -dx; dy = -dy; }
      const premier = i === 0, txt = etiquette(i), lw = fs * 0.62 * txt.length + 0.6, lh = fs * 0.9;
      // Première place libre (ni sur un autre numéro, ni sur un point) en s'écartant puis en tournant autour du point.
      let best = null;
      for (const dist of [0.95, 1.4, 1.9]) {
        for (const rot of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.4, -2.4]) {
          const c = Math.cos(rot), sn = Math.sin(rot), ux = dx * c - dy * sn, uy = dx * sn + dy * c;
          const cx = x + ux * fs * dist, cy = y + uy * fs * dist, b = [cx - lw / 2, cy - lh / 2, cx + lw / 2, cy + lh / 2];
          const libre = !places.some((q) => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1]) && !pts.some(([px, py], j) => j !== i && px > b[0] - 0.6 && px < b[2] + 0.6 && py > b[1] - 0.6 && py < b[3] + 0.6);
          if (libre) { best = [cx, cy, b]; break; }
        }
        if (best) break;
      }
      best ??= [x + dx * fs, y + dy * fs, [0, 0, 0, 0]];
      places.push(best[2]);
      s += `<circle cx="${f2(x)}" cy="${f2(y)}" r="${premier ? 1.3 : 0.85}" fill="${premier ? "#2e9d4a" : LIGNE}"/>`;
      s += T(best[0], best[1], esc(txt), premier ? fs * 1.1 : fs, premier ? 'fill="#2e9d4a"' : "");
    });
    return svg(W, cote + 2, s);
  };
  const nom = SUJETS_POINTS.find((s) => s[0] === f)?.[1] ?? "";
  return { titre: p.titre?.trim() || "Points à relier", consigne, ico: "spline", corps, nom };
}

// ---------- Coloriage magique ----------
// Couleurs des crayons de la classe. La légende écrit aussi le nom (imprimante noir et blanc).
const COULEURS = [
  ["rouge", "#e53935"], ["orange", "#fb8c00"], ["jaune", "#fdd835"], ["vert", "#43a047"], ["vert clair", "#9ccc65"],
  ["bleu", "#1e88e5"], ["bleu clair", "#81d4fa"], ["violet", "#8e24aa"], ["rose", "#f48fb1"], ["marron", "#8d5524"],
  ["beige", "#e8c9a0"], ["gris", "#9e9e9e"], ["noir", "#263238"],
];
const RGB = COULEURS.map(([, h]) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
// Distance de couleurs pondérée (rouge-moyen), suffisante pour ranger un pixel dans une couleur de crayon.
function proche(r, g, b, liste) {
  let best = -1, dm = Infinity;
  for (const k of liste) {
    const [R, G, B] = RGB[k], rm = (r + R) / 2, d = (2 + rm / 256) * (r - R) ** 2 + 4 * (g - G) ** 2 + (2 + (255 - rm) / 256) * (b - B) ** 2;
    if (d < dm) { dm = d; best = k; }
  }
  return best;
}
const SUJETS_COLORIAGE = ["animaux", "aliments", "vetements", "jouets", "transports", "noel", "halloween", "ecole", "maison", "meteo"];
const itemsColoriage = (theme) => (IMAGIER[theme]?.items ?? []).filter((it) => !/\/(family-tree|weather-(cloudy|cold|foggy|hot|rainy|snowy|stormy|windy)|seasons|actions|feelings|jobs)/.test(it.img));
const cacheGrilles = new Map();
function chargerImage(source) {
  return new Promise((ok, ko) => {
    const img = new Image(), url = typeof source === "string" ? source : URL.createObjectURL(source);
    img.onload = () => { if (typeof source !== "string") URL.revokeObjectURL(url); ok(img); };
    img.onerror = () => { if (typeof source !== "string") URL.revokeObjectURL(url); ko(new Error("Cette image ne peut pas être lue ici. Enregistre-la en JPEG ou PNG puis importe-la à nouveau.")); };
    img.src = url;
  });
}
// Grille de cases : chaque case prend la couleur de crayon la plus fréquente de ses pixels (blanc = case vide),
// puis on garde les nb couleurs les plus présentes ; les autres cases prennent la plus proche de celles-là.
async function grilleCouleurs(cle, source, cols, nb) {
  const k = `${cle}|${cols}|${nb}`;
  if (cacheGrilles.has(k)) return cacheGrilles.get(k);
  const pr = (async () => {
    const img = await chargerImage(source);
    const S = 6, w0 = img.naturalWidth, h0 = img.naturalHeight;
    // Recadrage sur ce qui n'est pas blanc (fond des illustrations), avec une case de marge.
    const cv0 = document.createElement("canvas"), e0 = Math.min(1, 600 / Math.max(w0, h0));
    cv0.width = Math.round(w0 * e0); cv0.height = Math.round(h0 * e0);
    const c0 = cv0.getContext("2d", { willReadFrequently: true }); c0.fillStyle = "#fff"; c0.fillRect(0, 0, cv0.width, cv0.height); c0.drawImage(img, 0, 0, cv0.width, cv0.height);
    const d0 = c0.getImageData(0, 0, cv0.width, cv0.height).data;
    let x1 = cv0.width, y1 = cv0.height, x2 = 0, y2 = 0;
    for (let y = 0; y < cv0.height; y++) for (let x = 0; x < cv0.width; x++) {
      const i = (y * cv0.width + x) * 4, mn = Math.min(d0[i], d0[i + 1], d0[i + 2]), mx = Math.max(d0[i], d0[i + 1], d0[i + 2]);
      if (mn < 232 || mx - mn > 22) { if (x < x1) x1 = x; if (x > x2) x2 = x; if (y < y1) y1 = y; if (y > y2) y2 = y; }
    }
    if (x2 <= x1 || y2 <= y1) { x1 = 0; y1 = 0; x2 = cv0.width - 1; y2 = cv0.height - 1; }
    const bw = x2 - x1 + 1, bh = y2 - y1 + 1, rows = Math.max(4, Math.min(Math.floor(cols * 1.4), Math.round((cols * bh) / bw))), pas = Math.max(bw / cols, bh / rows) * 1.06;
    const ox = x1 + bw / 2 - (pas * cols) / 2, oy = y1 + bh / 2 - (pas * rows) / 2;
    const cv = document.createElement("canvas"); cv.width = cols * S; cv.height = rows * S;
    const cx = cv.getContext("2d", { willReadFrequently: true }); cx.fillStyle = "#fff"; cx.fillRect(0, 0, cv.width, cv.height);
    cx.imageSmoothingQuality = "high"; cx.drawImage(cv0, ox, oy, pas * cols, pas * rows, 0, 0, cv.width, cv.height);
    const d = cx.getImageData(0, 0, cv.width, cv.height).data, tous = COULEURS.map((_, i) => i);
    const brut = [], compte = new Array(COULEURS.length).fill(0);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const h = new Array(COULEURS.length).fill(0); let blanc = 0;
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const i = ((r * S + y) * cv.width + c * S + x) * 4, mn = Math.min(d[i], d[i + 1], d[i + 2]), mx = Math.max(d[i], d[i + 1], d[i + 2]);
        if (mn > 225 && mx - mn < 25) blanc++; else h[proche(d[i], d[i + 1], d[i + 2], tous)]++;
      }
      let best = -1, bm = 0; h.forEach((v, j) => { if (v > bm) { bm = v; best = j; } });
      const v = blanc > S * S * 0.55 || best < 0 ? -1 : best; brut.push(v); if (v >= 0) compte[v]++;
    }
    const garder = compte.map((v, i) => [v, i]).filter(([v]) => v > 0).sort((a, b) => b[0] - a[0]).slice(0, nb).map(([, i]) => i).sort((a, b) => a - b);
    let cases = brut.map((v) => (v < 0 ? -1 : garder.includes(v) ? v : proche(...RGB[v], garder)));
    // Cases isolées (moins de 2 voisines de leur couleur sur 8) : couleur la plus fréquente autour (enlève le bruit
    // des contours et des dégradés ; une case vide n'est pas remplie).
    cases = cases.map((v, n) => {
      if (v < 0) return v;
      const r = Math.floor(n / cols), c = n % cols, h = new Map(); let pareil = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const rr = r + dy, cc = c + dx; if (rr < 0 || cc < 0 || rr >= rows || cc >= cols) continue;
        const w = cases[rr * cols + cc]; if (w === v) pareil++; if (w >= 0) h.set(w, (h.get(w) ?? 0) + 1);
      }
      if (pareil >= 2 || !h.size) return v;
      return [...h.entries()].sort((a, b) => b[1] - a[1])[0][0];
    });
    return { cols, rows, cases, couleurs: garder.filter((v) => cases.includes(v)) };
  })().catch((err) => { cacheGrilles.delete(k); return { erreur: err.message || String(err) }; });
  cacheGrilles.set(k, pr);
  if (cacheGrilles.size > 12) cacheGrilles.delete(cacheGrilles.keys().next().value);
  return pr;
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

function ficheColoriage(p, prep, esc) {
  const consigne = { chiffres: "Colorie chaque case avec la couleur de son nombre.", de: "Colorie chaque case avec la couleur de son dé.", formes: "Colorie chaque case avec la couleur de sa forme." }[p.code] ?? "Colorie chaque case avec la bonne couleur.";
  const corps = (h) => {
    if (!prep || prep.vide) return `<p class="ws-empty">Choisis une image dans Mes documents ou importe-la.</p>`;
    if (prep.erreur) return `<p class="ws-empty">${esc(prep.erreur)}</p>`;
    const { cols, rows, cases, couleurs } = prep, deuxRangs = couleurs.length > 4, hLeg = 16 + (deuxRangs ? 13 : 0);
    const t = Math.min(W / cols, (h - hLeg - 4) / rows), gw = t * cols, gh = t * rows, x0 = (W - gw) / 2;
    let s = "";
    cases.forEach((v, n) => {
      const r = Math.floor(n / cols), c = n % cols, x = x0 + c * t, y = r * t, j = couleurs.indexOf(v);
      if (p.solution && v >= 0) s += `<rect x="${f2(x)}" y="${f2(y)}" width="${f2(t)}" height="${f2(t)}" fill="${COULEURS[v][1]}"/>`;
      s += `<rect x="${f2(x)}" y="${f2(y)}" width="${f2(t)}" height="${f2(t)}" fill="none" stroke="#6b6585" stroke-width="0.25"/>`;
      if (v >= 0 && !p.solution) s += code(p, j, x + t / 2, y + t / 2, t);
    });
    s += `<rect x="${f2(x0)}" y="0" width="${f2(gw)}" height="${f2(gh)}" fill="none" stroke="${LIGNE}" stroke-width="0.6"/>`;
    // Légende : code = pastille de couleur + nom.
    const parLigne = deuxRangs ? Math.ceil(couleurs.length / 2) : 4, lw = W / parLigne, y0 = gh + 5;
    couleurs.forEach((v, j) => {
      const x = (j % parLigne) * lw, y = y0 + Math.floor(j / parLigne) * 13, b = 10;
      s += `<rect x="${f2(x + 0.5)}" y="${f2(y)}" width="${f2(lw - 1)}" height="11" rx="2" fill="none" stroke="#c9c2dd" stroke-width="0.35"/>`;
      s += `<rect x="${f2(x + 1.5)}" y="${f2(y + 0.5)}" width="${b}" height="${b}" rx="1.5" fill="#fff" stroke="#6b6585" stroke-width="0.3"/>` + code(p, j, x + 1.5 + b / 2, y + 0.5 + b / 2, b);
      s += `<rect x="${f2(x + 13.5)}" y="${f2(y + 2)}" width="7" height="7" rx="1.5" fill="${COULEURS[v][1]}" stroke="#6b6585" stroke-width="0.3"/>`;
      s += `<text x="${f2(x + 22)}" y="${f2(y + 7.2)}" font-family="${POLICE.script}" font-weight="700" font-size="${f2(Math.min(4.2, ((lw - 24) / COULEURS[v][0].length) * 1.75))}" fill="${ENCRE}">${COULEURS[v][0]}</text>`;
    });
    return svg(W, Math.min(h, gh + 5 + hLeg), s);
  };
  return { titre: p.titre?.trim() || "Coloriage magique", consigne, ico: "palette", corps };
}

// ---------- Générateurs ----------
const PAGES = { key: "pages", label: "Nombre de feuilles", type: "seg", options: [["1", "1"], ["2", "2"], ["3", "3"], ["4", "4"]], def: "1" };
export const GEN_MAGIQUE = [
  {
    id: "mat-points", nom: "Points à relier", couleur: "#e3f0ff", cat: "maths", niveaux: ["MS", "GS", "CP", "CE1"], aleatoire: true,
    desc: "Relier les points numérotés pour faire apparaître un dessin, puis le colorier",
    motsCles: "maternelle points à relier relie les points numérotés dessin suite numérique comptine alphabet colorier fiche",
    params: [
      { key: "sujet", label: "Dessin", type: "select", options: [["hasard", "Au hasard"], ...SUJETS_POINTS.map(([f, n]) => [f, sansDeterminant(n)[0].toUpperCase() + sansDeterminant(n).slice(1)])], def: "hasard" },
      { key: "points", label: "Nombre de points (au moins ce qu’il faut pour reconnaître le dessin)", type: "seg", options: [["10", "10"], ["15", "15"], ["20", "20"], ["30", "30"], ["40", "40"], ["60", "60"]], def: "20" },
      { key: "suite", label: "Suite", type: "seg", options: [["nombres", "1, 2, 3…"], ["deux", "2, 4, 6…"], ["lettres", "A, B, C…"]], def: "nombres" },
      { key: "details", label: "Détails de l’intérieur déjà dessinés", type: "toggle", def: true },
      { key: "format", label: "Mise en page", type: "seg", options: [["pleine", "1 par page"], ["demi", "2 par page"]], def: "pleine" },
      PAGES,
      { key: "solution", label: "Corrigé (contour en pointillés)", type: "toggle", def: false },
      { key: "titre", label: "Titre", type: "text", def: "" },
    ],
    render(p, { esc, rnd }) {
      const n = +p.points || 20, nb = (+p.pages || 1) * (p.format === "demi" ? 2 : 1);
      // Au hasard : des sujets qui se reconnaissent avec ce nombre de points, sans répétition.
      const possibles = SUJETS_POINTS.filter((s) => s[2] <= Math.max(15, n)).map((s) => s[0]);
      const liste = p.sujet !== "hasard" ? Array(nb).fill(p.sujet) : melange(possibles.length ? possibles : SUJETS_POINTS.map((s) => s[0]), rnd);
      const fiches = Array.from({ length: nb }, (_, i) => fichePoints(p, liste[i % liste.length], esc));
      const pages = [];
      for (let i = 0; i < fiches.length; i += p.format === "demi" ? 2 : 1) pages.push(feuille(fiches.slice(i, i + 2), p.format === "demi", esc));
      return pages;
    },
  },
  {
    id: "mat-coloriage", nom: "Coloriage magique", couleur: "#ffe6d5", cat: "maths", niveaux: ["PS", "MS", "GS", "CP", "CE1"], aleatoire: false,
    desc: "Une image en cases à colorier selon le code : nombres, dés ou formes, avec la légende des couleurs",
    motsCles: "maternelle coloriage magique code couleurs cases pixel nombres dé constellations formes légende colorier",
    params: [
      { key: "source", label: "Image", type: "seg", options: [["imagier", "Imagier"], ["perso", "Mon image"]], def: "imagier" },
      { key: "theme", label: "Thème", type: "select", options: SUJETS_COLORIAGE.map((k) => [k, IMAGIER[k].nom]), def: "aliments", si: (p) => p.source !== "perso" },
      { key: "image", label: "Image de l'imagier", type: "select", options: (p) => itemsColoriage(p.theme).map((x) => [x.mot, sansDeterminant(x.mot)]), def: "", si: (p) => p.source !== "perso" },
      { key: "doc", label: "Fichier", type: "image", dossier: "Coloriages", def: "", si: (p) => p.source === "perso" },
      { key: "cases", label: "Cases en largeur", type: "seg", options: [["8", "8"], ["10", "10"], ["12", "12"], ["16", "16"], ["20", "20"], ["24", "24"]], def: "12" },
      { key: "couleurs", label: "Couleurs au plus", type: "seg", options: [["3", "3"], ["4", "4"], ["5", "5"], ["6", "6"], ["8", "8"], ["10", "10"]], def: "5" },
      { key: "code", label: "Code", type: "seg", options: [["chiffres", "Nombres"], ["de", "Dés"], ["formes", "Formes"]], def: "chiffres" },
      { key: "solution", label: "Corrigé (cases colorées)", type: "toggle", def: false },
      { key: "titre", label: "Titre", type: "text", def: "" },
    ],
    change(p, k) {
      if (!SUJETS_COLORIAGE.includes(p.theme)) p.theme = "animaux";
      const ws = itemsColoriage(p.theme).map((x) => x.mot);
      if (k === "theme" || !ws.includes(p.image)) { p.image = ws[0]; return true; }
      // Le dé ne va que jusqu'à 6 couleurs.
      if (p.code === "de" && +p.couleurs > 6) { p.couleurs = "6"; return true; }
      // Au-delà de 16 cases, les points du dé deviennent trop petits pour être lus.
      if (p.code === "de" && +p.cases > 16) { p.cases = "16"; return true; }
      return k === "source" || k === "code";
    },
    async prepare(p) {
      const nb = Math.min(+p.couleurs || 5, p.code === "de" ? 6 : 13), cols = +p.cases || 12;
      if (p.source === "perso") {
        if (!p.doc) return { vide: true };
        const f = await lireDoc(p.doc).catch(() => null);
        if (!f?.blob) return { erreur: "Cette image n'est plus dans Mes documents. Choisis-en une autre." };
        return grilleCouleurs(`doc:${p.doc}:${f.taille || f.blob.size}`, f.blob, cols, nb);
      }
      const it = itemsColoriage(p.theme).find((x) => x.mot === p.image) ?? itemsColoriage(p.theme)[0];
      return grilleCouleurs(it.img, it.img, cols, nb);
    },
    render(p, { esc, prep }) {
      return [feuille([ficheColoriage(p, prep, esc)], false, esc)];
    },
  },
];
