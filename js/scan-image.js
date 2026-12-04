// Numériser un document (v0.78) : traitement d'image, 100 % sur l'appareil.
// Fonctions pures sur des images { w, h, d } (d = RGBA, Uint8ClampedArray) ou des niveaux de gris { w, h, g } :
// - detecterPage : trouve les 4 coins de la feuille sur la photo (feuille claire sur fond plus sombre) ;
// - redresser : remet la feuille à plat (homographie), au format A4 quand la photo en est proche ;
// - nettoyer : enlève les ombres et le fond jaunâtre (division par le fond estimé), en couleur, gris ou noir et blanc ;
// - encre : masque des pixels d'encre ; traits : lignes horizontales et verticales (tableaux, lignes d'écriture) ;
// - tableaux : regroupe les traits en grilles ; zonesImages : dessins et illustrations (encre qui n'est pas du texte).
// Rien ne sort de l'appareil : pas de réseau ici.

export const luma = (r, g, b) => (r * 299 + g * 587 + b * 114) / 1000;

// Réduction par moyenne de blocs (rapide, sans crénelage), taille max du plus grand côté.
export function reduire(img, maxCote) {
  const f = Math.max(1, Math.ceil(Math.max(img.w, img.h) / maxCote));
  if (f === 1) return { img, f: 1 };
  const w = Math.floor(img.w / f), h = Math.floor(img.h / f), d = new Uint8ClampedArray(w * h * 4), s = img.d, n = f * f;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let r = 0, g = 0, b = 0;
    for (let j = 0; j < f; j++) { let o = ((y * f + j) * img.w + x * f) * 4; for (let i = 0; i < f; i++, o += 4) { r += s[o]; g += s[o + 1]; b += s[o + 2]; } }
    const o = (y * w + x) * 4; d[o] = r / n; d[o + 1] = g / n; d[o + 2] = b / n; d[o + 3] = 255;
  }
  return { img: { w, h, d }, f };
}

export function gris(img) {
  const g = new Uint8Array(img.w * img.h), d = img.d;
  for (let i = 0, o = 0; i < g.length; i++, o += 4) g[i] = luma(d[o], d[o + 1], d[o + 2]);
  return { w: img.w, h: img.h, g };
}

// Seuil d'Otsu sur un histogramme de 256 cases.
export function otsu(hist) {
  let tot = 0, sum = 0;
  for (let i = 0; i < 256; i++) { tot += hist[i]; sum += i * hist[i]; }
  let wB = 0, sB = 0, best = 0, t = 127;
  for (let i = 0; i < 256; i++) {
    wB += hist[i]; if (!wB) continue;
    const wF = tot - wB; if (!wF) break;
    sB += i * hist[i];
    const mB = sB / wB, mF = (sum - sB) / wF, v = wB * wF * (mB - mF) ** 2;
    if (v > best) { best = v; t = i; }
  }
  return t;
}

// Composantes connexes (4-voisins) d'un masque ; renvoie les étiquettes et, par composante, aire, boîte, somme des x/y.
export function composantes(m, w, h) {
  const lab = new Int32Array(w * h), comps = [], pile = new Int32Array(w * h);
  let n = 0;
  for (let i = 0; i < m.length; i++) {
    if (!m[i] || lab[i]) continue;
    n++; let sp = 0; pile[sp++] = i; lab[i] = n;
    const c = { id: n, aire: 0, x0: w, y0: h, x1: 0, y1: 0, sx: 0, sy: 0 };
    while (sp) {
      const p = pile[--sp], x = p % w, y = (p - x) / w;
      c.aire++; c.sx += x; c.sy += y;
      if (x < c.x0) c.x0 = x; if (x > c.x1) c.x1 = x; if (y < c.y0) c.y0 = y; if (y > c.y1) c.y1 = y;
      if (x > 0 && m[p - 1] && !lab[p - 1]) { lab[p - 1] = n; pile[sp++] = p - 1; }
      if (x < w - 1 && m[p + 1] && !lab[p + 1]) { lab[p + 1] = n; pile[sp++] = p + 1; }
      if (y > 0 && m[p - w] && !lab[p - w]) { lab[p - w] = n; pile[sp++] = p - w; }
      if (y < h - 1 && m[p + w] && !lab[p + w]) { lab[p + w] = n; pile[sp++] = p + w; }
    }
    comps.push(c);
  }
  return { lab, comps };
}

// Dilatation / érosion binaires carrées (rayon r), séparables.
function morpho(m, w, h, r, dilater) {
  const t = new Uint8Array(m.length), o = new Uint8Array(m.length), v = dilater ? 1 : 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let a = !v; for (let k = -r; k <= r; k++) { const xx = x + k; const val = xx < 0 || xx >= w ? !v : m[y * w + xx]; if (dilater ? val : !val) { a = v; break; } }
    t[y * w + x] = dilater ? a : !a ? 0 : 1;
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let a = !v; for (let k = -r; k <= r; k++) { const yy = y + k; const val = yy < 0 || yy >= h ? !v : t[yy * w + x]; if (dilater ? val : !val) { a = v; break; } }
    o[y * w + x] = dilater ? a : !a ? 0 : 1;
  }
  return o;
}
export const dilater = (m, w, h, r) => morpho(m, w, h, r, true);
export const eroder = (m, w, h, r) => morpho(m, w, h, r, false);

// ---------- détection de la feuille ----------
const aireQuad = (q) => { let a = 0; for (let i = 0; i < 4; i++) { const p = q[i], n = q[(i + 1) % 4]; a += p.x * n.y - n.x * p.y; } return Math.abs(a) / 2; };
const croix = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
function enveloppe(pts) {
  pts = pts.slice().sort((a, b) => a.x - b.x || a.y - b.y);
  const bas = [], haut = [];
  for (const p of pts) { while (bas.length >= 2 && croix(bas[bas.length - 2], bas[bas.length - 1], p) <= 0) bas.pop(); bas.push(p); }
  for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (haut.length >= 2 && croix(haut[haut.length - 2], haut[haut.length - 1], p) <= 0) haut.pop(); haut.push(p); }
  return bas.slice(0, -1).concat(haut.slice(0, -1));
}
// Quadrilatère d'aire maximale inscrit dans l'enveloppe (ajustement itératif des 4 sommets).
function quadMax(hull) {
  const n = hull.length; if (n < 4) return null;
  const ext = (f) => { let b = 0; for (let i = 1; i < n; i++) if (f(hull[i]) > f(hull[b])) b = i; return b; };
  let idx = [ext((p) => -p.x - p.y), ext((p) => p.x - p.y), ext((p) => p.x + p.y), ext((p) => -p.x + p.y)];
  if (new Set(idx).size < 4) return null;
  const tri = (a, b, c) => Math.abs(croix(a, b, c));
  for (let tour = 0; tour < 6; tour++) {
    let change = false;
    for (let k = 0; k < 4; k++) {
      const a = hull[idx[(k + 3) % 4]], c = hull[idx[(k + 1) % 4]];
      let best = idx[k], bv = tri(a, hull[best], c);
      for (let j = (idx[(k + 3) % 4] + 1) % n; j !== idx[(k + 1) % 4]; j = (j + 1) % n) { const v = tri(a, hull[j], c); if (v > bv) { bv = v; best = j; } }
      if (best !== idx[k]) { idx[k] = best; change = true; }
    }
    if (!change) break;
  }
  return idx.map((i) => ({ ...hull[i] }));
}
// Affine chaque côté : droite ajustée (moindres carrés totaux) sur les points du bord proches de ce côté.
function affinerCotes(q, bord, tol) {
  const lignes = [];
  for (let k = 0; k < 4; k++) {
    const a = q[k], b = q[(k + 1) % 4], dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1;
    const pts = bord.filter((p) => {
      const t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / (L * L);
      return t > 0.12 && t < 0.88 && Math.abs((p.x - a.x) * dy - (p.y - a.y) * dx) / L < tol;
    });
    if (pts.length < 8) { lignes.push(null); continue; }
    let mx = 0, my = 0; for (const p of pts) { mx += p.x; my += p.y; } mx /= pts.length; my /= pts.length;
    let sxx = 0, syy = 0, sxy = 0; for (const p of pts) { const u = p.x - mx, v = p.y - my; sxx += u * u; syy += v * v; sxy += u * v; }
    const ang = 0.5 * Math.atan2(2 * sxy, sxx - syy);
    lignes.push({ x: mx, y: my, dx: Math.cos(ang), dy: Math.sin(ang) });
  }
  const inter = (l1, l2) => {
    const det = l1.dx * l2.dy - l1.dy * l2.dx; if (Math.abs(det) < 1e-6) return null;
    const t = ((l2.x - l1.x) * l2.dy - (l2.y - l1.y) * l2.dx) / det;
    return { x: l1.x + t * l1.dx, y: l1.y + t * l1.dy };
  };
  return q.map((p, k) => {
    const l1 = lignes[(k + 3) % 4], l2 = lignes[k];
    if (!l1 || !l2) return p;
    const i = inter(l1, l2);
    return i && Math.hypot(i.x - p.x, i.y - p.y) < tol * 3 ? i : p;
  });
}

// Flou boîte rapide (image intégrale), rayon r.
function flouBoite(src, w, h, r) {
  const I = new Float64Array((w + 1) * (h + 1)), out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) { let s = 0; for (let x = 0; x < w; x++) { s += src[y * w + x]; I[(y + 1) * (w + 1) + x + 1] = I[y * (w + 1) + x + 1] + s; } }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const x0 = Math.max(0, x - r), x1 = Math.min(w, x + r + 1), y0 = Math.max(0, y - r), y1 = Math.min(h, y + r + 1);
    out[y * w + x] = (I[y1 * (w + 1) + x1] - I[y0 * (w + 1) + x1] - I[y1 * (w + 1) + x0] + I[y0 * (w + 1) + x0]) / ((x1 - x0) * (y1 - y0));
  }
  return out;
}
// Quadrilatère de la plus grande zone « papier » d'un masque, ou null.
function quadDepuisMasque(m, w, h) {
  m = eroder(dilater(m, w, h, 2), w, h, 2); // fermeture : relie le papier coupé par le texte
  m = dilater(eroder(m, w, h, 2), w, h, 2); // ouverture : enlève les reflets isolés
  const { lab, comps } = composantes(m, w, h);
  if (!comps.length) return null;
  const cx = w / 2, cy = h / 2;
  const note = (c) => c.aire * (1 - 0.5 * Math.min(1, Math.hypot(c.sx / c.aire - cx, c.sy / c.aire - cy) / Math.hypot(cx, cy)));
  const c = comps.reduce((a, b) => (note(b) > note(a) ? b : a));
  if (c.aire < w * h * 0.1) return null;
  const bord = [];
  for (let y = c.y0; y <= c.y1; y++) for (let x = c.x0; x <= c.x1; x++) {
    const i = y * w + x; if (lab[i] !== c.id) continue;
    if (x === 0 || y === 0 || x === w - 1 || y === h - 1 || lab[i - 1] !== c.id || lab[i + 1] !== c.id || lab[i - w] !== c.id || lab[i + w] !== c.id) bord.push({ x, y });
  }
  let q = quadMax(enveloppe(bord));
  if (!q) return null;
  q = affinerCotes(q, bord, Math.hypot(w, h) * 0.02);
  if (aireQuad(q) < w * h * 0.1) return null;
  const sg = [0, 1, 2, 3].map((k) => Math.sign(croix(q[k], q[(k + 1) % 4], q[(k + 2) % 4])));
  return sg.every((v) => v === sg[0]) ? ordonner(q) : null;
}
// Appui d'un quadrilatère sur les contours de l'image : force moyenne du contraste le long de ses côtés.
function appui(q, G, w, h) {
  let tot = 0;
  for (let k = 0; k < 4; k++) {
    const a = q[k], b = q[(k + 1) % 4], L = Math.hypot(b.x - a.x, b.y - a.y) || 1, nx = -(b.y - a.y) / L, ny = (b.x - a.x) / L;
    const auBord = [a, b].every((p) => p.x < 3 || p.y < 3 || p.x > w - 4 || p.y > h - 4);
    if (auBord) { tot += 0.5; continue; } // côté coupé par le cadre de la photo : neutre
    const vals = [];
    for (let i = 1; i < 30; i++) {
      const t = 0.08 + (i / 30) * 0.84, x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t;
      let m = 0;
      for (let d = -2; d <= 2; d++) { const xx = Math.round(x + nx * d), yy = Math.round(y + ny * d); if (xx >= 0 && yy >= 0 && xx < w && yy < h) m = Math.max(m, G[yy * w + xx]); }
      vals.push(m);
    }
    vals.sort((u, v) => u - v);
    tot += Math.min(1, vals[Math.floor(vals.length * 0.35)]); // la plupart des points du côté doivent être sur un contour
  }
  return tot / 4;
}

// Part de la bande extérieure de l'image (3 px) claire ou de la couleur médiane du papier dans q, pour chaque côté (triée), ou null.
function pourtourPapier(d, w, h, q) {
  const med = (arr) => (arr.sort((a, b) => a - b), arr[arr.length >> 1]);
  const xs = q.map((p) => p.x), ys = q.map((p) => p.y), R = [], G = [], B = [];
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  for (let k = 0; k < 3000; k++) {
    const x = Math.floor(x0 + ((k * 0.618034) % 1) * (x1 - x0)), y = Math.floor(y0 + ((k * 0.7548777) % 1) * (y1 - y0)), o = (y * w + x) * 4;
    R.push(d[o]); G.push(d[o + 1]); B.push(d[o + 2]);
  }
  const pr = med(R), pg = med(G), pb = med(B);
  if (luma(pr, pg, pb) < 150) return null;
  const proche = (x, y) => { const o = (y * w + x) * 4; return luma(d[o], d[o + 1], d[o + 2]) > 180 || Math.abs(d[o] - pr) + Math.abs(d[o + 1] - pg) + Math.abs(d[o + 2] - pb) < 45; }; // clair (marge d'un scan), ou couleur du papier
  const cote = (pts) => pts.filter(([x, y]) => proche(x, y)).length / pts.length;
  const H = [], Bs = [], L = [], Rt = [];
  for (let e = 0; e < 3; e++) {
    for (let x = 0; x < w; x++) { H.push([x, e]); Bs.push([x, h - 1 - e]); }
    for (let y = 0; y < h; y++) { L.push([e, y]); Rt.push([w - 1 - e, y]); }
  }
  return [H, Bs, L, Rt].map(cote).sort((a, b) => a - b); // du côté le plus chargé au plus vide
}

// Coins de la feuille (haut-gauche, haut-droit, bas-droit, bas-gauche) en pixels de img, ou null si rien de convaincant.
// La feuille est la grande zone claire et peu colorée. Plusieurs seuils sont essayés (avec et sans correction de
// l'éclairage, pour les ombres) ; on garde le quadrilatère dont les côtés tombent le mieux sur des contours.
export function detecterPage(img, { maxCote = 420, plat = true } = {}) {
  const { img: p, f } = reduire(img, maxCote), w = p.w, h = p.h, d = p.d, n = w * h;
  const sc = new Uint8Array(n), gr = new Float32Array(n);
  for (let i = 0, o = 0; i < n; i++, o += 4) {
    const r = d[o], g = d[o + 1], b = d[o + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b), s = mx ? (mx - mn) / mx : 0, l = luma(r, g, b);
    sc[i] = Math.max(0, Math.min(255, l * (1 - 0.7 * s))); gr[i] = l;
  }
  // Contours : gradient de Sobel sur le gris lissé, ramené à [0, 1] par le 92e centile.
  const lis = flouBoite(gr, w, h, 1), G = new Float32Array(n);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x;
    const gx = lis[i - w + 1] + 2 * lis[i + 1] + lis[i + w + 1] - lis[i - w - 1] - 2 * lis[i - 1] - lis[i + w - 1];
    const gy = lis[i + w - 1] + 2 * lis[i + w] + lis[i + w + 1] - lis[i - w - 1] - 2 * lis[i - w] - lis[i - w + 1];
    G[i] = Math.hypot(gx, gy);
  }
  const ech = Array.from({ length: 4000 }, (_, k) => G[Math.floor(((k + 0.5) * 2654435761) % n)]) /* échantillon fixe : même photo, même détection */.sort((a, b) => a - b), ref = Math.max(8, ech[Math.floor(ech.length * 0.92)]);
  for (let i = 0; i < n; i++) G[i] = Math.min(1.5, G[i] / ref);
  // Cartes « papier » : brute, et corrigée de l'éclairage (divisée par la moyenne locale large).
  const flou = flouBoite(sc, w, h, Math.round(Math.max(w, h) / 6)), corr = new Uint8Array(n);
  for (let i = 0; i < n; i++) corr[i] = Math.max(0, Math.min(255, (sc[i] / Math.max(10, flou[i])) * 128));
  let best = null, bestNote = 0;
  for (const carte of [sc, corr]) {
    const hist = new Uint32Array(256); for (let i = 0; i < n; i++) hist[carte[i]]++;
    const t0 = otsu(hist);
    for (const dt of [0, -14, 14, -28]) {
      const t = t0 + dt; if (t < 5 || t > 250) continue;
      const m = new Uint8Array(n); for (let i = 0; i < n; i++) m[i] = carte[i] > t ? 1 : 0;
      const q = quadDepuisMasque(m, w, h); if (!q) continue;
      const a = aireQuad(q) / n;
      const note = appui(q, G, w, h) * (a > 0.97 ? 0.6 : 1); // tout le cadre : peu probable
      if (note > bestNote) { bestNote = note; best = q; }
    }
  }
  // Image déjà à plat (scan, capture, PDF) : le pourtour a la couleur du papier détecté, sur les quatre côtés.
  // Le « quadrilatère » trouvé n'est alors qu'un cadre intérieur du document : on garde toute l'image.
  // Le contenu (bandeaux, texte) peut toucher le bord par endroits ; une petite image (capture, document numérique)
  // peut même avoir un ou deux côtés décorés (frise, motif).
  const v = plat && pourtourPapier(d, w, h, best || [{ x: 0, y: 0 }, { x: w - 1, y: 0 }, { x: w - 1, y: h - 1 }, { x: 0, y: h - 1 }]);
  if (v && (v[0] > 0.6 && v[1] > 0.85 && v[0] + v[1] + v[2] + v[3] > 3.2 || Math.max(img.w, img.h) < 1400 && v[1] > 0.5 && v[2] > 0.85)) return [{ x: 0, y: 0 }, { x: img.w, y: 0 }, { x: img.w, y: img.h }, { x: 0, y: img.h }];
  if (!best || bestNote < 0.3) return null;
  return ordonner(best.map((pt) => ({ x: Math.max(0, Math.min(img.w, (pt.x + 0.5) * f)), y: Math.max(0, Math.min(img.h, (pt.y + 0.5) * f)) })));
}
// Ordre haut-gauche, haut-droit, bas-droit, bas-gauche.
export function ordonner(q) {
  const cx = q.reduce((s, p) => s + p.x, 0) / 4, cy = q.reduce((s, p) => s + p.y, 0) / 4;
  const s = q.slice().sort((a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx)); // sens horaire à l'écran
  let k = 0; for (let i = 1; i < 4; i++) if (s[i].x + s[i].y < s[k].x + s[k].y) k = i;
  return [0, 1, 2, 3].map((i) => s[(k + i) % 4]);
}
export const coinsParDefaut = (w, h, marge = 0.03) => [{ x: w * marge, y: h * marge }, { x: w * (1 - marge), y: h * marge }, { x: w * (1 - marge), y: h * (1 - marge) }, { x: w * marge, y: h * (1 - marge) }];

// ---------- redressement ----------
// Homographie qui envoie le rectangle (0,0)-(W,H) sur le quadrilatère q (pour échantillonner la source).
function homographie(q, W, H) {
  const src = [[0, 0], [W, 0], [W, H], [0, H]], A = [], B = [];
  for (let i = 0; i < 4; i++) {
    const [u, v] = src[i], { x, y } = q[i];
    A.push([u, v, 1, 0, 0, 0, -u * x, -v * x]); B.push(x);
    A.push([0, 0, 0, u, v, 1, -u * y, -v * y]); B.push(y);
  }
  for (let c = 0; c < 8; c++) { // Gauss avec pivot partiel
    let p = c; for (let r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]]; [B[c], B[p]] = [B[p], B[c]];
    for (let r = 0; r < 8; r++) { if (r === c) continue; const k = A[r][c] / A[c][c]; for (let j = c; j < 8; j++) A[r][j] -= k * A[c][j]; B[r] -= k * B[c]; }
  }
  return B.map((b, i) => b / A[i][i]);
}
// Taille de sortie : celle mesurée sur la photo, ramenée au format A4 si on en est proche, plus grand côté entre min et max.
export function tailleSortie(q, { min = 1700, max = 3200 } = {}) {
  const L = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  let w = Math.max(L(q[0], q[1]), L(q[3], q[2])), h = Math.max(L(q[0], q[3]), L(q[1], q[2]));
  const r = h / w, A4 = Math.SQRT2;
  if (Math.abs(r - A4) / A4 < 0.12) h = w * A4; else if (Math.abs(r - 1 / A4) * A4 < 0.12) h = w / A4;
  const k = Math.min(max, Math.max(min, Math.max(w, h))) / Math.max(w, h);
  return { w: Math.round(w * k), h: Math.round(h * k) };
}
// Poids de Catmull-Rom pour un décalage t dans [0, 1[ (taps -1, 0, 1, 2).
function poidsCubique(t, w) {
  const t2 = t * t, t3 = t2 * t;
  w[0] = (-t3 + 2 * t2 - t) / 2; w[1] = (3 * t3 - 5 * t2 + 2) / 2; w[2] = (-3 * t3 + 4 * t2 + t) / 2; w[3] = (t3 - t2) / 2;
}
export function redresser(img, q, W, H) {
  const [a, b, c, d2, e, f, g, h] = homographie(q, W, H), out = new Uint8ClampedArray(W * H * 4), s = img.d, sw = img.w, sh = img.h;
  // Fort agrandissement (petite image, capture) : interpolation bicubique, plus nette que la bilinéaire pour l'OCR.
  const L = (p, r) => Math.hypot(p.x - r.x, p.y - r.y), agr = Math.min(W / Math.max(L(q[0], q[1]), L(q[3], q[2])), H / Math.max(L(q[0], q[3]), L(q[1], q[2])));
  const cub = agr > 1.4, wx = new Float64Array(4), wy = new Float64Array(4);
  for (let v = 0; v < H; v++) for (let u = 0; u < W; u++) {
    const den = g * u + h * v + 1, x = (a * u + b * v + c) / den - 0.5, y = (d2 * u + e * v + f) / den - 0.5;
    const o = (v * W + u) * 4;
    const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
    if (cub && x0 >= 1 && y0 >= 1 && x0 < sw - 2 && y0 < sh - 2) {
      poidsCubique(fx, wx); poidsCubique(fy, wy);
      for (let k = 0; k < 3; k++) {
        let acc = 0;
        for (let j = 0; j < 4; j++) { const r = ((y0 - 1 + j) * sw + x0 - 1) * 4 + k; acc += wy[j] * (wx[0] * s[r] + wx[1] * s[r + 4] + wx[2] * s[r + 8] + wx[3] * s[r + 12]); }
        out[o + k] = acc;
      }
      out[o + 3] = 255; continue;
    }
    if (x0 < 0 || y0 < 0 || x0 >= sw - 1 || y0 >= sh - 1) { out[o] = out[o + 1] = out[o + 2] = 255; out[o + 3] = 255; continue; }
    const i00 = (y0 * sw + x0) * 4, i10 = i00 + 4, i01 = i00 + sw * 4, i11 = i01 + 4;
    for (let k = 0; k < 3; k++) out[o + k] = (s[i00 + k] * (1 - fx) + s[i10 + k] * fx) * (1 - fy) + (s[i01 + k] * (1 - fx) + s[i11 + k] * fx) * fy;
    out[o + 3] = 255;
  }
  return { w: W, h: H, d: out };
}
// Inclinaison du texte (degrés, sens horaire positif) : angle qui rend le profil des lignes d'encre le plus contrasté.
export function inclinaison(encre, w, h, max = 8) {
  const pts = [], pas = Math.max(2, Math.round(Math.max(w, h) / 700));
  for (let y = 0; y < h; y += pas) for (let x = 0; x < w; x += pas) if (encre[y * w + x]) pts.push(x, y);
  if (pts.length < 400) return 0;
  const H = Math.ceil(Math.hypot(w, h) / pas) + 4, prof = new Float32Array(H);
  const note = (deg) => {
    const a = (deg * Math.PI) / 180, s = Math.sin(a), c = Math.cos(a);
    prof.fill(0);
    for (let i = 0; i < pts.length; i += 2) { const yy = ((pts[i + 1] * c - pts[i] * s) / pas + H / 2) | 0; if (yy >= 0 && yy < H) prof[yy]++; }
    let v = 0; for (let i = 1; i < H; i++) { const dd = prof[i] - prof[i - 1]; v += dd * dd; }
    return v;
  };
  let best = 0, bv = note(0);
  for (let d = -max; d <= max; d += 0.5) { const v = note(d); if (v > bv) { bv = v; best = d; } }
  for (let d = best - 0.45; d <= best + 0.45; d += 0.1) { const v = note(d); if (v > bv) { bv = v; best = d; } }
  return Math.round(best * 10) / 10;
}
// Rotation d'un angle quelconque (degrés, sens horaire), fond blanc, même taille.
export function pivoter(img, deg) {
  const { w, h, d } = img, a = (-deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), cx = w / 2, cy = h / 2, out = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const X = c * (x - cx) - s * (y - cy) + cx - 0.5, Y = s * (x - cx) + c * (y - cy) + cy - 0.5, o = (y * w + x) * 4;
    const x0 = Math.floor(X), y0 = Math.floor(Y), fx = X - x0, fy = Y - y0;
    if (x0 < 0 || y0 < 0 || x0 >= w - 1 || y0 >= h - 1) { out[o] = out[o + 1] = out[o + 2] = out[o + 3] = 255; continue; }
    const i00 = (y0 * w + x0) * 4, i10 = i00 + 4, i01 = i00 + w * 4, i11 = i01 + 4;
    for (let k = 0; k < 3; k++) out[o + k] = (d[i00 + k] * (1 - fx) + d[i10 + k] * fx) * (1 - fy) + (d[i01 + k] * (1 - fx) + d[i11 + k] * fx) * fy;
    out[o + 3] = 255;
  }
  return { w, h, d: out };
}

// Rotation par quart de tour (1 = 90° horaire).
export function tourner(img, quarts) {
  quarts = ((quarts % 4) + 4) % 4; if (!quarts) return img;
  const { w, h, d } = img, W = quarts % 2 ? h : w, H = quarts % 2 ? w : h, out = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const [X, Y] = quarts === 1 ? [h - 1 - y, x] : quarts === 2 ? [w - 1 - x, h - 1 - y] : [y, w - 1 - x];
    const i = (y * w + x) * 4, o = (Y * W + X) * 4;
    out[o] = d[i]; out[o + 1] = d[i + 1]; out[o + 2] = d[i + 2]; out[o + 3] = 255;
  }
  return { w: W, h: H, d: out };
}

// ---------- nettoyage ----------
// Fond estimé : maximum local (le papier est plus clair que l'encre) sur une grille réduite, lissé, puis interpolé.
function fond(gimg) {
  const { w, h, g } = gimg, k = Math.max(8, Math.round(Math.max(w, h) / 160)), bw = Math.ceil(w / k), bh = Math.ceil(h / k);
  let b = new Float32Array(bw * bh);
  for (let by = 0; by < bh; by++) for (let bx = 0; bx < bw; bx++) {
    // 90e centile du bloc plutôt que le max (robuste aux pixels brûlés et au bruit).
    const hist = new Uint16Array(32); let n = 0;
    for (let y = by * k; y < Math.min(h, by * k + k); y++) for (let x = bx * k; x < Math.min(w, bx * k + k); x++) { hist[g[y * w + x] >> 3]++; n++; }
    let acc = 0, v = 31; for (; v >= 0; v--) { acc += hist[v]; if (acc >= n * 0.1) break; }
    b[by * bw + bx] = v * 8 + 4;
  }
  // max 5×5 (les gros titres et les zones très encrées n'assombrissent pas le fond), puis deux flous boîte.
  const passe = (src, f) => { const o = new Float32Array(src.length); for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) o[y * bw + x] = f(x, y, src); return o; };
  const rmax = 2;
  b = passe(b, (x, y, s) => { let m = 0; for (let j = -rmax; j <= rmax; j++) for (let i = -rmax; i <= rmax; i++) { const xx = Math.min(bw - 1, Math.max(0, x + i)), yy = Math.min(bh - 1, Math.max(0, y + j)); if (s[yy * bw + xx] > m) m = s[yy * bw + xx]; } return m; });
  for (let t = 0; t < 2; t++) b = passe(b, (x, y, s) => { let m = 0, n = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const xx = x + i, yy = y + j; if (xx < 0 || yy < 0 || xx >= bw || yy >= bh) continue; m += s[yy * bw + xx]; n++; } return m / n; });
  return { b, bw, bh, k };
}
const fondEn = (F, x, y) => {
  const fx = Math.min(F.bw - 1.001, Math.max(0, x / F.k - 0.5)), fy = Math.min(F.bh - 1.001, Math.max(0, y / F.k - 0.5));
  const x0 = Math.floor(fx), y0 = Math.floor(fy), ax = fx - x0, ay = fy - y0, i = y0 * F.bw + x0;
  const x1 = Math.min(F.bw - 1, x0 + 1) - x0, y1 = Math.min(F.bh - 1, y0 + 1) - y0;
  return (F.b[i] * (1 - ax) + F.b[i + x1] * ax) * (1 - ay) + (F.b[i + y1 * F.bw] * (1 - ax) + F.b[i + y1 * F.bw + x1] * ax) * ay;
};
// mode : "couleur" (fond blanc, couleurs gardées), "gris", "nb" (noir et blanc net, comme un scanner).
// Renvoie { img (RGBA, affichage), norm (gris normalisé pour la reconnaissance), encre (masque 0/1) }.
// Gris d'encre : la luminance seule rend pâle une encre de couleur (orange, rose, vert) ;
// le canal le plus sombre la fait ressortir autant qu'un texte noir.
function grisEncre(img) {
  const g = new Uint8Array(img.w * img.h), d = img.d;
  for (let i = 0, o = 0; i < g.length; i++, o += 4) g[i] = (luma(d[o], d[o + 1], d[o + 2]) + 2 * Math.min(d[o], d[o + 1], d[o + 2])) / 3;
  return { w: img.w, h: img.h, g };
}

export function nettoyer(img, mode = "couleur") {
  const G = grisEncre(img), F = fond(G), { w, h } = img, n = w * h;
  const out = new Uint8ClampedArray(n * 4), norm = new Uint8Array(n), hist = new Uint32Array(256), s = img.d;
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
    const bg = Math.max(40, fondEn(F, x, y)), k = 255 / bg, o = i * 4;
    const v = Math.min(255, G.g[i] * k);
    norm[i] = v; hist[norm[i]]++;
    if (mode === "couleur") {
      for (let c = 0; c < 3; c++) {
        let u = Math.min(1, (s[o + c] * k) / 255);
        u = u > 0.9 ? 1 : Math.pow(u / 0.9, 1.25); // papier blanc franc, encre un peu plus soutenue
        out[o + c] = u * 255;
      }
    }
    out[o + 3] = 255;
  }
  // Seuil d'encre : Otsu sur le gris normalisé, plafonné (une page presque vide ne doit pas tout noircir).
  const t = Math.min(otsu(hist), 200), encre = new Uint8Array(n);
  for (let i = 0; i < n; i++) encre[i] = norm[i] < t ? 1 : 0;
  if (mode !== "couleur") {
    for (let i = 0, o = 0; i < n; i++, o += 4) {
      let v = norm[i];
      if (mode === "nb") v = v < t ? Math.max(0, (v / t) * 60) : v < t + 25 ? 60 + ((v - t) / 25) * 195 : 255;
      else v = v > 230 ? 255 : Math.pow(v / 230, 1.3) * 255;
      out[o] = out[o + 1] = out[o + 2] = v;
    }
  }
  // Gris pour la reconnaissance : contraste étiré, fond à 255.
  for (let i = 0; i < n; i++) norm[i] = norm[i] > 235 ? 255 : Math.round(Math.pow(norm[i] / 235, 1.2) * 255);
  // Papier teinté (formulaire CERFA crème, rose…) : zones plus claires que le papier, comme les cases blanches sans bord.
  const hp = new Uint32Array(256); for (let i = 0; i < n; i += 3) if (!encre[i]) hp[G.g[i]]++;
  let tot = 0, acc = 0, Pm = 255; for (let v = 0; v < 256; v++) tot += hp[v];
  for (let v = 0; v < 256; v++) { acc += hp[v]; if (acc >= tot / 2) { Pm = v; break; } }
  let clair = null;
  if (255 - Pm >= 12) { const sc = Pm + Math.max(8, (255 - Pm) * 0.4); clair = new Uint8Array(n); for (let i = 0; i < n; i++) clair[i] = G.g[i] > sc ? 1 : 0; }
  return { img: { w, h, d: out }, norm: { w, h, g: norm }, encre, seuil: t, clair };
}

// Part d'encre sur une rangée (horizontale) de x0 à x1.
function rangee(encre, w, h, y, x0, x1) {
  if (y < 0 || y >= h) return 0;
  let n = 0; for (let x = x0; x <= x1; x++) n += encre[y * w + x];
  return n / (x1 - x0 + 1);
}
function colonne(encre, w, h, x, y0, y1) {
  if (x < 0 || x >= w) return 0;
  let n = 0; for (let y = y0; y <= y1; y++) n += encre[y * w + x];
  return n / (y1 - y0 + 1);
}

// ---------- traits (tableaux, lignes d'écriture, soulignements) ----------
// Segments horizontaux puis verticaux : composantes formées de longues suites de pixels d'encre, fines et allongées.
export function traits(encre, w, h) {
  const res = { h: [], v: [], vCourts: [] };
  for (const sens of ["h", "v"]) {
    const H_ = sens === "h", L = H_ ? w : h, N = H_ ? h : w, minRun = H_ ? Math.max(24, Math.round(L * 0.03)) : Math.max(20, Math.round(L * 0.015)), m = new Uint8Array(w * h); // vertical : assez court pour un tableau d'une rangée
    for (let a = 0; a < N; a++) {
      let deb = -1, trou = 0;
      for (let b = 0; b <= L; b++) {
        const on = b < L && encre[H_ ? a * w + b : b * w + a];
        if (on) { if (deb < 0) deb = b; trou = 0; continue; }
        if (deb >= 0 && b < L && trou < 1) { trou++; continue; } // un pixel manquant toléré (photo), pas plus : les lettres grasses se touchent presque
        if (deb >= 0) { const fin = b - trou; if (fin - deb >= minRun) for (let k = deb; k < fin; k++) m[H_ ? a * w + k : k * w + a] = 1; }
        deb = -1; trou = 0;
      }
    }
    const { comps } = composantes(m, w, h);
    const epMax = Math.max(6, Math.round(Math.max(w, h) * 0.006)), minLong = H_ ? Math.max(40, w * 0.045) : Math.max(36, h * 0.022);
    for (const c of comps) {
      const lon = H_ ? c.x1 - c.x0 + 1 : c.y1 - c.y0 + 1, ep = H_ ? c.y1 - c.y0 + 1 : c.x1 - c.x0 + 1;
      // Vertical court (séparateur d'un tableau d'une seule rangée) : gardé à part, retenu s'il relie deux traits horizontaux.
      const court = !H_ && lon < minLong && lon >= 20;
      if (lon < minLong && !court) continue;
      if (H_ ? c.y0 <= 2 || c.y1 >= h - 3 : c.x0 <= 2 || c.x1 >= w - 3) continue; // bord de l'image (rogné de travers), pas un trait
      if (ep > epMax + lon * 0.02 || c.aire / lon > epMax) continue; // trop épais : une zone remplie, pas un trait
      // Un vrai trait a du blanc juste au-dessus et au-dessous (ou à gauche et à droite) ; des lettres grasses collées, non.
      const e = Math.round(c.aire / lon) + 3;
      const cote = H_ ? Math.max(rangee(encre, w, h, c.y0 - e, c.x0, c.x1), rangee(encre, w, h, c.y1 + e, c.x0, c.x1))
        : Math.max(colonne(encre, w, h, c.x0 - e, c.y0, c.y1), colonne(encre, w, h, c.x1 + e, c.y0, c.y1));
      if (cote > 0.4) continue;
      // Trait trop épais pour un filet imprimé : pli ou ombre qui noircit une ligne de texte.
      if (c.aire / lon > Math.max(5, Math.max(w, h) * 0.0035)) continue;
      // Bas d'un mot gras ou d'une ligne de texte empâtée : d'autres rangées presque pleines juste à côté.
      const R = Math.round(c.aire / lon) * 2 + 6, pleine = (k) => (H_ ? rangee(encre, w, h, k, c.x0, c.x1) : colonne(encre, w, h, k, c.y0, c.y1)) > 0.6;
      let voisines = 0;
      for (let k = 1; k <= R; k++) voisines += pleine((H_ ? c.y0 : c.x0) - k) + pleine((H_ ? c.y1 : c.x1) + k);
      if (voisines >= Math.max(4, Math.round(c.aire / lon))) continue;
      (court ? res.vCourts : res[sens]).push(H_ ? { x0: c.x0, x1: c.x1, y0: c.y0, y1: c.y1, y: c.sy / c.aire, ep: c.aire / lon } : { y0: c.y0, y1: c.y1, x0: c.x0, x1: c.x1, x: c.sx / c.aire, ep: c.aire / lon });
    }
  }
  res.p = pointilles(encre, w, h, res.h);
  return res;
}

// Pointillés horizontaux (« Prénom : ........ », lignes de réponse) : suite régulière de petits points sur une bande fine.
// Une ligne de texte remplit aussi ce critère sur toute sa hauteur : la bande trop haute est rejetée.
export function pointilles(encre, w, h, pleins = []) {
  const G = Math.max(5, Math.round(w * 0.005)), minL = Math.max(70, Math.round(w * 0.07)), m = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    let deb = -1, der = -1, n = 0, sauts = 0;
    const clore = () => {
      const L = der - deb + 1;
      if (deb >= 0 && L >= minL && n / L >= 0.22 && n / L <= 0.8 && sauts >= L / (G * 2.5)) m.fill(1, y * w + deb, y * w + der + 1);
    };
    for (let x = 0; x < w; x++) {
      if (!encre[y * w + x]) continue;
      if (deb >= 0 && x - der > G) { clore(); deb = -1; }
      if (deb < 0) { deb = x; n = 0; sauts = 0; } else if (x - der > 1) sauts++;
      der = x; n++;
    }
    clore();
  }
  const { comps } = composantes(dilater(m, w, h, 1), w, h), epMax = Math.max(4, Math.round(Math.max(w, h) * 0.0025)), out = [];
  for (const c of comps) {
    const lon = c.x1 - c.x0 + 1, ep = c.y1 - c.y0 + 1;
    if (lon < minL || ep > epMax + 2) continue;
    const e = ep + 2, x0 = c.x0 + 1, x1 = c.x1 - 1;
    // Isolé au-dessus et au-dessous, assez loin pour sortir des jambages d'une ligne de texte (p, q, g, virgules).
    const d1 = Math.max(3, Math.round(w * 0.006)), d2 = d1 * 2;
    if (Math.max(...[e, e + 3, e + d1, e + d2].flatMap((d) => [rangee(encre, w, h, c.y0 - d, x0, x1), rangee(encre, w, h, c.y1 + d, x0, x1)])) > 0.06) continue;
    if (pleins.some((s) => s.x0 <= c.x0 + 4 && s.x1 >= c.x1 - 4 && Math.abs(s.y - (c.y0 + c.y1) / 2) < epMax)) continue;
    out.push({ x0: c.x0 + 1, x1: c.x1 - 1, y0: c.y0 + 1, y1: c.y1 - 1, y: (c.y0 + c.y1) / 2, ep: ep - 2, pointille: true });
  }
  // Morceaux d'une même ligne coupés par un trou plus grand que G : on les recolle.
  out.sort((a, b) => a.x0 - b.x0);
  const fus = [];
  for (const s of out) {
    const p = fus.find((f) => Math.abs(f.y - s.y) <= epMax && s.x0 - f.x1 <= G * 4 && f.x0 - s.x1 <= G * 4);
    if (p) p.x0 = Math.min(p.x0, s.x0);
    if (p) { p.x1 = Math.max(p.x1, s.x1); p.y0 = Math.min(p.y0, s.y0); p.y1 = Math.max(p.y1, s.y1); } else fus.push({ ...s });
  }
  return fus;
}

// Regroupe les traits qui se croisent en tableaux ; renvoie { tableaux, cadres, restes, verticaux } (restes = traits horizontaux isolés).
export function tableaux(T, w, h) {
  const tol = Math.max(6, Math.round(Math.max(w, h) * 0.004));
  // Séparateurs courts qui vont exactement d'un trait horizontal à un autre (tableau d'une seule rangée).
  const relie = (v) => { const sur = (s, y) => Math.abs(s.y - y) <= tol && s.x0 - tol <= v.x && s.x1 + tol >= v.x; return T.h.some((s) => sur(s, v.y0)) && T.h.some((s) => sur(s, v.y1)); };
  T = { ...T, v: [...T.v, ...(T.vCourts || []).filter(relie)] };
  const all = [...T.h.map((s) => ({ ...s, sens: "h" })), ...T.v.map((s) => ({ ...s, sens: "v" }))];
  const parent = all.map((_, i) => i), find = (i) => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  const touche = (a, b) => a.x0 - tol <= b.x1 && b.x0 - tol <= a.x1 && a.y0 - tol <= b.y1 && b.y0 - tol <= a.y1;
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) if (all[i].sens !== all[j].sens && touche(all[i], all[j])) parent[find(i)] = find(j);
  const groupes = new Map(); all.forEach((s, i) => { const r = find(i); if (!groupes.has(r)) groupes.set(r, []); groupes.get(r).push(s); });
  const tabs = [], cadres = [], pris = new Set();
  const grouper = (vals) => { vals.sort((a, b) => a - b); const out = []; for (const v of vals) { if (out.length && v - out[out.length - 1].fin <= tol * 1.5) { const g = out[out.length - 1]; g.s += v; g.n++; g.fin = v; } else out.push({ s: v, n: 1, fin: v }); } return out.map((g) => g.s / g.n); };
  for (const g of groupes.values()) {
    const hs = g.filter((s) => s.sens === "h"), vs = g.filter((s) => s.sens === "v");
    if (hs.length < 2 || vs.length < 2) continue;
    const x0 = Math.min(...g.map((s) => s.x0)), x1 = Math.max(...g.map((s) => s.x1)), y0 = Math.min(...g.map((s) => s.y0)), y1 = Math.max(...g.map((s) => s.y1));
    if (x1 - x0 < w * 0.08 || y1 - y0 < Math.max(tol * 3, h * 0.012)) continue;
    let ys = grouper(hs.map((s) => s.y)), xs = grouper(vs.map((s) => s.x));
    // Bords manquants (tableau sans cadre) : on prend la boîte englobante.
    if (ys[0] - y0 > tol * 2) ys.unshift(y0); if (y1 - ys[ys.length - 1] > tol * 2) ys.push(y1);
    if (xs[0] - x0 > tol * 2) xs.unshift(x0); if (x1 - xs[xs.length - 1] > tol * 2) xs.push(x1);
    const nl = ys.length - 1, nc = xs.length - 1;
    if (nl < 1 || nc < 1) continue;
    // Une seule case : c'est un encadré (« Je retiens », consigne dans un cadre), pas un tableau.
    if (nl * nc === 1) { cadres.push({ x0, y0, x1, y1 }); g.forEach((s) => pris.add(s)); continue; }
    // Un trait couvre-t-il la frontière ? (sinon les cellules voisines sont fusionnées)
    const couvreV = (x, ya, yb) => vs.some((s) => Math.abs(s.x - x) <= tol * 1.5 && s.y0 <= ya + (yb - ya) * 0.3 && s.y1 >= yb - (yb - ya) * 0.3);
    const cellules = [];
    for (let r = 0; r < nl; r++) {
      const ligne = []; let c = 0;
      while (c < nc) {
        let span = 1;
        while (c + span < nc && !couvreV(xs[c + span], ys[r], ys[r + 1])) span++;
        ligne.push({ r, c, span, x0: xs[c], x1: xs[c + span], y0: ys[r], y1: ys[r + 1] });
        c += span;
      }
      cellules.push(ligne);
    }
    tabs.push({ x0, y0, x1, y1, xs, ys, cellules });
    g.forEach((s) => pris.add(s));
  }
  return { tableaux: tabs, cadres, restes: T.h.filter((s) => !all.some((a) => pris.has(a) && a.sens === "h" && a.x0 === s.x0 && a.y0 === s.y0)), verticaux: T.v.filter((s) => !all.some((a) => pris.has(a) && a.sens === "v" && a.x0 === s.x0 && a.y0 === s.y0)) };
}

// Efface (blanc) des rectangles et des traits dans un gris, pour la reconnaissance du texte.
export function effacer(G, rects, marge = 0) {
  const { w, h, g } = G, o = new Uint8Array(g);
  for (const r of rects) {
    const x0 = Math.max(0, Math.floor(r.x0 - marge)), x1 = Math.min(w - 1, Math.ceil(r.x1 + marge)), y0 = Math.max(0, Math.floor(r.y0 - marge)), y1 = Math.min(h - 1, Math.ceil(r.y1 + marge));
    for (let y = y0; y <= y1; y++) o.fill(255, y * w + x0, y * w + x1 + 1);
  }
  return { w, h, g: o };
}
export function decouperGris(G, r, marge = 0) {
  const x0 = Math.max(0, Math.floor(r.x0 - marge)), x1 = Math.min(G.w, Math.ceil(r.x1 + marge)), y0 = Math.max(0, Math.floor(r.y0 - marge)), y1 = Math.min(G.h, Math.ceil(r.y1 + marge));
  const w = x1 - x0, h = y1 - y0, g = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) g.set(G.g.subarray((y0 + y) * G.w + x0, (y0 + y) * G.w + x1), y * w);
  return { w, h, g, x0, y0 };
}

// ---------- illustrations ----------
// Encre qui reste une fois le texte reconnu, les tableaux et les traits retirés : on la regroupe en zones (dessins, schémas).
export function zonesImages(encre, w, h, exclus, { min = 0 } = {}) {
  const k = Math.max(6, Math.round(Math.max(w, h) / 220)), gw = Math.ceil(w / k), gh = Math.ceil(h / k);
  const m = new Uint8Array(encre), cnt = new Uint16Array(gw * gh);
  for (const r of exclus) {
    const x0 = Math.max(0, Math.floor(r.x0)), x1 = Math.min(w - 1, Math.ceil(r.x1)), y0 = Math.max(0, Math.floor(r.y0)), y1 = Math.min(h - 1, Math.ceil(r.y1));
    for (let y = y0; y <= y1; y++) m.fill(0, y * w + x0, y * w + x1 + 1);
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (m[y * w + x]) cnt[((y / k) | 0) * gw + ((x / k) | 0)]++;
  let gm = new Uint8Array(gw * gh); const seuil = k * k * 0.04;
  for (let i = 0; i < gm.length; i++) gm[i] = cnt[i] > seuil ? 1 : 0;
  gm = dilater(gm, gw, gh, 2);
  const { comps } = composantes(gm, gw, gh), zones = [];
  const minC = min || Math.max(w, h) * 0.035;
  for (const c of comps) {
    const bw = (c.x1 - c.x0 + 1) * k, bh = (c.y1 - c.y0 + 1) * k;
    if (min ? bh < minC || bw < minC : bw < minC || bh < minC || c.aire < 12) continue;
    let enc = 0; for (let y = c.y0; y <= c.y1; y++) for (let x = c.x0; x <= c.x1; x++) if (cnt[y * gw + x] > seuil) enc++;
    if (enc < (min ? 3 : 10)) continue;
    // Bords ramenés au contenu réel (la dilatation élargit de 2 cases).
    zones.push({ x0: Math.max(0, (c.x0 + 1) * k), y0: Math.max(0, (c.y0 + 1) * k), x1: Math.min(w, c.x1 * k), y1: Math.min(h, c.y1 * k) });
  }
  return zones;
}

// Part d'encre dans un rectangle (sert à repérer le gras).
export function densite(encre, w, r) {
  let n = 0, t = 0;
  for (let y = Math.floor(r.y0); y < Math.ceil(r.y1); y++) for (let x = Math.floor(r.x0); x < Math.ceil(r.x1); x++) { t++; n += encre[y * w + x]; }
  return t ? n / t : 0;
}
