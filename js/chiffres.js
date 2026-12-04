// Reconnaissance de chiffres manuscrits, entièrement sur l'appareil (aucun envoi, marche hors ligne).
// Pas de DOM ici : ce module sert aussi à l'entraînement (Node) avec exactement le même dessin des traits.
//
// Chaîne : traits du stylo (coordonnées écran) -> image 28 × 28 « façon MNIST » (chiffre tenu dans 20 × 20,
// épaisseur fixe, centré sur son centre de gravité) -> petit réseau convolutif (≈ 57 000 poids, int8 par canal)
// -> le chiffre le plus probable et le suivant. Les gestes (barrer, gribouiller pour effacer) sont reconnus
// à la forme du trait avant le réseau.
import { MODELE } from "./data/chiffres-modele.js";

const N = 28, BOITE = 20, EPAIS = 2.3;

// Une image 28 × 28 (Float32Array, 0 = fond, 1 = encre) à partir de traits [[[x, y], …], …], ou null si trop petit.
export function rasteriser(traits, epais = EPAIS) {
  const pts = traits.flat();
  if (!pts.length) return null;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of pts) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const cote = Math.max(x1 - x0, y1 - y0);
  if (!(cote > 0)) return null;
  const s = BOITE / cote, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const segs = [];
  for (const t of traits) {
    const q = t.map(([x, y]) => [(x - cx) * s, (y - cy) * s]);
    if (q.length === 1) segs.push([q[0], q[0]]);
    for (let i = 1; i < q.length; i++) segs.push([q[i - 1], q[i]]);
  }
  const dessiner = (dx, dy) => {
    const img = new Float32Array(N * N), r = epais / 2 + 0.5;
    for (const [[ax0, ay0], [bx0, by0]] of segs) {
      const ax = ax0 + dx, ay = ay0 + dy, bx = bx0 + dx, by = by0 + dy;
      const vx = bx - ax, vy = by - ay, l2 = vx * vx + vy * vy;
      const i0 = Math.max(0, Math.floor(Math.min(ax, bx) - r)), i1 = Math.min(N - 1, Math.ceil(Math.max(ax, bx) + r));
      const j0 = Math.max(0, Math.floor(Math.min(ay, by) - r)), j1 = Math.min(N - 1, Math.ceil(Math.max(ay, by) + r));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const px = i + 0.5, py = j + 0.5;
        let t = l2 ? ((px - ax) * vx + (py - ay) * vy) / l2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
        const d = Math.hypot(px - ax - t * vx, py - ay - t * vy), v = r - d;
        if (v > 0) { const k = j * N + i, w = v > 1 ? 1 : v; if (w > img[k]) img[k] = w; }
      }
    }
    return img;
  };
  // 1er dessin centré sur la boîte, puis recentrage sur le centre de gravité (comme MNIST)
  let img = dessiner(N / 2, N / 2), m = 0, mx = 0, my = 0;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const v = img[j * N + i]; m += v; mx += v * (i + 0.5); my += v * (j + 0.5); }
  if (m > 0) {
    const lim = 3.5, dx = Math.max(-lim, Math.min(lim, N / 2 - mx / m)), dy = Math.max(-lim, Math.min(lim, N / 2 - my / m));
    img = dessiner(N / 2 + dx, N / 2 + dy);
  }
  return img;
}

// ---------- réseau (poids int8 dans data/chiffres-modele.js) ----------
let poids = null;
const decoder = () => {
  if (poids) return poids;
  const bin = typeof atob === "function" ? Uint8Array.from(atob(MODELE.donnees), (c) => c.charCodeAt(0)) : Uint8Array.from(Buffer.from(MODELE.donnees, "base64"));
  const i8 = new Int8Array(bin.buffer, bin.byteOffset, bin.length);
  poids = {}; let o = 0;
  for (const { nom, forme, echelle } of MODELE.tenseurs) {
    const n = forme.reduce((a, b) => a * b, 1), f = new Float32Array(n), O = echelle.length; // une échelle par sortie
    for (let k = 0; k < n; k++) f[k] = i8[o + k] * echelle[k % O];
    poids[nom] = { f, forme }; o += n;
  }
  return poids;
};
// conv 3 × 3 sans marge + relu, entrée/sortie HWC (même ordre que TensorFlow)
const conv = (x, H, W, C, k, b, O) => {
  const h = H - 2, w = W - 2, y = new Float32Array(h * w * O);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const base = (j * w + i) * O;
    for (let o = 0; o < O; o++) y[base + o] = b[o];
    for (let dj = 0; dj < 3; dj++) for (let di = 0; di < 3; di++) {
      const xi = ((j + dj) * W + i + di) * C, ki = (dj * 3 + di) * C * O;
      for (let c = 0; c < C; c++) { const v = x[xi + c]; if (!v) continue; const kc = ki + c * O; for (let o = 0; o < O; o++) y[base + o] += v * k[kc + o]; }
    }
    for (let o = 0; o < O; o++) if (y[base + o] < 0) y[base + o] = 0;
  }
  return [y, h, w];
};
const pool = (x, H, W, C) => {
  const h = Math.floor(H / 2), w = Math.floor(W / 2), y = new Float32Array(h * w * C);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) for (let c = 0; c < C; c++) {
    const a = (r, s) => x[((2 * j + r) * W + 2 * i + s) * C + c];
    y[(j * w + i) * C + c] = Math.max(a(0, 0), a(0, 1), a(1, 0), a(1, 1));
  }
  return [y, h, w];
};
const dense = (x, k, b, O, relu) => {
  const I = x.length, y = Float32Array.from(b);
  for (let i = 0; i < I; i++) { const v = x[i]; if (!v) continue; const ki = i * O; for (let o = 0; o < O; o++) y[o] += v * k[ki + o]; }
  if (relu) for (let o = 0; o < O; o++) if (y[o] < 0) y[o] = 0;
  return y;
};
// Probabilités des 10 chiffres pour une image 28 × 28
export function probabilites(img) {
  const P = decoder();
  const C1 = P.c1k.forme[3], C2 = P.c2k.forme[3];
  let [x, h, w] = conv(img, N, N, 1, P.c1k.f, P.c1b.f, C1);
  [x, h, w] = pool(x, h, w, C1);
  [x, h, w] = conv(x, h, w, C1, P.c2k.f, P.c2b.f, C2);
  [x, h, w] = pool(x, h, w, C2);
  x = dense(x, P.d1k.f, P.d1b.f, P.d1k.forme[1], true);
  const z = dense(x, P.d2k.f, P.d2b.f, 10, false), m = Math.max(...z);
  const e = z.map((v) => Math.exp(v - m)), s = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / s);
}

// ---------- forme des traits ----------
const longueur = (t) => { let l = 0; for (let i = 1; i < t.length; i++) l += Math.hypot(t[i][0] - t[i - 1][0], t[i][1] - t[i - 1][1]); return l; };
export function boite(traits) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const t of traits) for (const [x, y] of t) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 };
}
// Un trait presque droit ? -> son angle avec l'horizontale (0 à 90°), sinon null
export function traitDroit(t) {
  const L = longueur(t), a = t[0], b = t[t.length - 1], corde = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (!L || corde / L < 0.9) return null;
  const deg = Math.abs(Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI);
  return deg > 90 ? 180 - deg : deg;
}
// Gribouillis : un long trait qui revient sur lui-même plusieurs fois (gomme)
export function gribouillis(traits) {
  if (traits.length !== 1) return false;
  const t = traits[0], B = boite(traits), diag = Math.hypot(B.w, B.h) || 1;
  if (longueur(t) / diag < 3.2) return false;
  let demi = 0, sens = 0, cumul = 0;
  const axeX = B.w >= B.h * 0.6;
  for (let i = 1; i < t.length; i++) {
    const d = axeX ? t[i][0] - t[i - 1][0] : t[i][1] - t[i - 1][1];
    if (!d) continue;
    const s = Math.sign(d);
    if (s === sens) cumul += Math.abs(d);
    else { if (cumul > (axeX ? B.w : B.h) * 0.3) demi++; sens = s; cumul = Math.abs(d); }
  }
  if (cumul > (axeX ? B.w : B.h) * 0.3) demi++;
  return demi >= 5;
}

// Analyse d'un groupe de traits écrit dans une case.
// pleine : la case contient déjà quelque chose (barrer / effacer n'ont de sens que là).
// -> { type: "chiffre", v, p, alt } | { type: "barre" } | { type: "efface" } | { type: "rien" }
export function analyser(traits, { pleine = false, gestes = true } = {}) {
  traits = traits.filter((t) => t.length);
  if (!traits.length) return { type: "rien" };
  if (gestes && gribouillis(traits)) return pleine ? { type: "efface" } : { type: "rien" };
  if (traits.length === 1) {
    const ang = traitDroit(traits[0]);
    // trait droit penché ou couché : barrer si la case est remplie ; un trait couché seul n'est pas un chiffre
    if (ang !== null && ang < 62) return gestes && pleine ? { type: "barre" } : ang < 30 ? { type: "rien" } : chiffre(traits);
  }
  return chiffre(traits);
}
export function chiffre(traits) {
  const img = rasteriser(traits);
  if (!img) return { type: "rien" };
  const p = probabilites(img), ord = [...p.keys()].sort((a, b) => p[b] - p[a]);
  return { type: "chiffre", v: String(ord[0]), p: p[ord[0]], alt: String(ord[1]), pAlt: p[ord[1]] };
}

// Plusieurs chiffres écrits à la suite (zone de réponse) : on regroupe les traits qui se chevauchent
// horizontalement, de gauche à droite. Un petit trait bas entre deux chiffres = virgule (si permise).
export function segmenter(traits) {
  const items = traits.filter((t) => t.length).map((t) => ({ traits: [t], ...boite([t]) })).sort((a, b) => a.x0 - b.x0);
  const groupes = [];
  for (const it of items) {
    const g = groupes.find((G) => { const recouvre = Math.min(G.x1, it.x1) - Math.max(G.x0, it.x0); return recouvre > 0.35 * Math.min(G.w || 1, it.w || 1) || (recouvre > -0.1 * G.h && it.x0 > G.x0 && it.x1 <= G.x1 + 0.25 * G.h); });
    if (g) { g.traits.push(...it.traits); Object.assign(g, boite(g.traits)); } else groupes.push({ ...it, traits: [...it.traits] });
  }
  return groupes.sort((a, b) => a.x0 - b.x0);
}
export function lireNombre(traits, { virgule = false } = {}) {
  const gs = segmenter(traits);
  if (!gs.length) return "";
  const H = Math.max(...gs.map((g) => g.h)), bas = Math.max(...gs.map((g) => g.y1)), haut = Math.min(...gs.map((g) => g.y0));
  let s = "";
  gs.forEach((g, k) => {
    const petit = g.h < 0.35 * H && Math.max(g.w, g.h) < 0.4 * H;
    if (petit) { if (virgule && k > 0 && k < gs.length - 1 && g.y0 > haut + 0.5 * (bas - haut)) s += ","; return; }
    if (g.traits.length === 1) { const ang = traitDroit(g.traits[0]); if (ang !== null && ang < 30) return; }
    const r = chiffre(g.traits);
    if (r.type === "chiffre") s += r.v;
  });
  return s;
}
