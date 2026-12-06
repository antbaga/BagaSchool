// À imprimer : patrons à monter (solides du programme et objets simples), v0.141.
// Chaque patron polyédrique est obtenu en dépliant un modèle 3D en millimètres : les arêtes à coller sont donc
// appariées par construction (mêmes sommets 3D, même longueur). Les languettes sont découpées pour tenir sous
// la face où elles se collent, et placées sur celle des deux arêtes où elles ne chevauchent rien.
// Cylindre et cône : patron calculé directement (longueur du rectangle = périmètre du disque, arc du secteur = périmètre de la base).
// Côté imprimé = extérieur du solide : on plie vers l'arrière, les languettes se collent à l'intérieur.
import { picto } from "./pictos.js";

const ENCRE = "#2b2b45", LANG = "#e6e3ee";
const f2 = (v) => +v.toFixed(2);

// ---------- Vecteurs ----------
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const moy3 = (P) => P.reduce((s, p) => [s[0] + p[0] / P.length, s[1] + p[1] / P.length, s[2] + p[2] / P.length], [0, 0, 0]);
const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const s2 = (a, b) => [a[0] - b[0], a[1] - b[1]], d2 = (a, b) => a[0] * b[0] + a[1] * b[1], l2 = (a) => Math.hypot(a[0], a[1]);
const centre2 = (P) => P.reduce((s, p) => [s[0] + p[0] / P.length, s[1] + p[1] / P.length], [0, 0]);
const aire = (P) => P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
const cle = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`);

// ---------- Modèles 3D ----------
function newell(P) {
  const n = [0, 0, 0];
  for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; n[0] += (a[1] - b[1]) * (a[2] + b[2]); n[1] += (a[2] - b[2]) * (a[0] + b[0]); n[2] += (a[0] - b[0]) * (a[1] + b[1]); }
  return norm(n);
}
// Solide convexe : normales extérieures orientées depuis le centre des sommets.
function solide(V, F, noms) {
  const c = moy3(V);
  const N = F.map((f) => { const P = f.map((i) => V[i]); const n = newell(P); return dot(n, sub(moy3(P), c)) < 0 ? mul(n, -1) : n; });
  return { V, F, N, noms };
}
// Prisme droit : profil 2D convexe (x, y) extrudé selon z. Faces b0 (z = 0), b1 (z = h), l0… (faces latérales).
function prisme(profil, h) {
  const n = profil.length, V = [...profil.map(([x, y]) => [x, y, 0]), ...profil.map(([x, y]) => [x, y, h])];
  const F = [[...Array(n).keys()], Array.from({ length: n }, (_, i) => n + i)], noms = ["b0", "b1"];
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; F.push([i, j, n + j, n + i]); noms.push(`l${i}`); }
  return solide(V, F, noms);
}
// Pyramide : base (profil) et sommet à la verticale du centre de la base. Faces b, t0…
function pyramide(profil, h) {
  const n = profil.length, c = centre2(profil), V = [...profil.map(([x, y]) => [x, y, 0]), [c[0], c[1], h]];
  const F = [[...Array(n).keys()]], noms = ["b"];
  for (let i = 0; i < n; i++) { F.push([i, (i + 1) % n, n]); noms.push(`t${i}`); }
  return solide(V, F, noms);
}
// Polygone régulier de côté c, un côté en bas.
const regulier = (n, c) => { const R = c / (2 * Math.sin(Math.PI / n)), a0 = -Math.PI / 2 - Math.PI / n; return Array.from({ length: n }, (_, i) => [R * Math.cos(a0 + (2 * Math.PI * i) / n), R * Math.sin(a0 + (2 * Math.PI * i) / n)]); };
const rect = (L, l) => [[0, 0], [L, 0], [L, l], [0, l]];
const comptes = (m) => { const E = new Set(); m.F.forEach((f) => f.forEach((a, k) => E.add(cle(a, f[(k + 1) % f.length])))); return { faces: m.F.length, aretes: E.size, sommets: m.V.length }; };

// Arbres de dépliage (nom de face → face mère, null pour la face posée à plat).
// Prisme : faces latérales en bande à partir de celle du milieu, les deux bases accrochées à celle-ci (croix pour le cube).
function arbrePrisme(n) {
  const r = Math.floor((n - 1) / 2), par = { [`l${r}`]: null, b0: `l${r}`, b1: `l${r}` };
  for (let k = 0; k < n; k++) if (k !== r) par[`l${k}`] = `l${k < r ? k + 1 : k - 1}`;
  return par;
}
const arbrePyramide = (n) => { const par = { b: null }; for (let k = 0; k < n; k++) par[`t${k}`] = "b"; return par; };

// ---------- Dépliage ----------
// La face racine est posée côté extérieur vers le lecteur ; chaque face fille est rabattue autour de l'arête
// commune, du côté opposé à sa mère (dépliage rigide, donc longueurs et angles conservés).
function deplier(m, par) {
  const idx = Object.fromEntries(m.noms.map((n, i) => [n, i])), noms = Object.keys(par), racine = noms.find((n) => par[n] === null);
  const pos = {}, out = [];
  {
    const fi = idx[racine], f = m.F[fi], P = f.map((i) => m.V[i]), ex = norm(sub(P[1], P[0])), ey = cross(ex, m.N[fi]);
    pos[racine] = new Map(f.map((i, k) => { const d = sub(P[k], P[0]); return [i, [dot(d, ex), dot(d, ey)]]; }));
    out.push({ nom: racine, fi, ids: f, parent: null });
  }
  const file = [racine];
  while (file.length) {
    const p = file.shift(), pf = m.F[idx[p]], cp = centre2(pf.map((i) => pos[p].get(i)));
    for (const c of noms) {
      if (par[c] !== p) continue;
      const fi = idx[c], fc = m.F[fi], com = fc.filter((i) => pf.includes(i));
      if (com.length !== 2) throw new Error(`faces ${p} et ${c} sans arête commune`);
      const [a, b] = com, A = pos[p].get(a), B = pos[p].get(b), Va = m.V[a], e = norm(sub(m.V[b], Va)), Lg = l2(s2(B, A)), u = [(B[0] - A[0]) / Lg, (B[1] - A[1]) / Lg];
      let v = [-u[1], u[0]]; if (d2(v, s2(cp, A)) > 0) v = [-v[0], -v[1]];
      pos[c] = new Map(fc.map((i) => { const d = sub(m.V[i], Va), al = dot(d, e), h = len(sub(d, mul(e, al))); return [i, [A[0] + al * u[0] + h * v[0], A[1] + al * u[1] + h * v[1]]]; }));
      out.push({ nom: c, fi, ids: fc, parent: p, charniere: cle(a, b) });
      file.push(c);
    }
  }
  for (const f of out) {
    f.pts = f.ids.map((i) => pos[f.nom].get(i));
    if (aire(f.pts) < 0) { f.pts.reverse(); f.ids = [...f.ids].reverse(); } // sens direct pour les calculs
  }
  return out;
}
// Point 3D d'une face → point du patron (application affine définie par trois sommets de la face).
function vers2D(m, f) {
  const [A, B, C] = [0, 1, 2].map((k) => m.V[f.ids[k]]), [a, b, c] = [0, 1, 2].map((k) => f.pts[k]);
  const u = sub(B, A), v = sub(C, A), uu = dot(u, u), uv = dot(u, v), vv = dot(v, v), det = uu * vv - uv * uv;
  return (P) => { const w = sub(P, A), wu = dot(w, u), wv = dot(w, v), s = (vv * wu - uv * wv) / det, t = (uu * wv - uv * wu) / det; return [a[0] + s * (b[0] - a[0]) + t * (c[0] - a[0]), a[1] + s * (b[1] - a[1]) + t * (c[1] - a[1])]; };
}

// ---------- Polygones convexes ----------
// Garde la partie du polygone du côté (X - P)·w ≥ d.
function couper(poly, P, w, d) {
  const out = [], f = (X) => d2(s2(X, P), w) - d;
  for (let i = 0; i < poly.length; i++) {
    const A = poly[i], B = poly[(i + 1) % poly.length], fa = f(A), fb = f(B);
    if (fa >= 0) out.push(A);
    if ((fa >= 0) !== (fb >= 0)) { const t = fa / (fa - fb); out.push([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t]); }
  }
  return out;
}
// Chevauchement de deux polygones convexes (axes séparateurs), au-delà d'une tolérance en mm.
function chevauche(P, Q, eps = 0.3) {
  for (const poly of [P, Q]) for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], n = [a[1] - b[1], b[0] - a[0]], l = l2(n) || 1, ax = [n[0] / l, n[1] / l];
    const pr = (R) => R.reduce(([lo, hi], X) => { const v = d2(X, ax); return [Math.min(lo, v), Math.max(hi, v)]; }, [Infinity, -Infinity]);
    const [p0, p1] = pr(P), [q0, q1] = pr(Q);
    if (Math.min(p1, q1) - Math.max(p0, q0) < eps) return false;
  }
  return true;
}
const normInt = (poly, A, B) => { const u = s2(B, A), l = l2(u), c = centre2(poly); let w = [-u[1] / l, u[0] / l]; if (d2(w, s2(c, A)) < 0) w = [-w[0], -w[1]]; return w; };

// Languette sur l'arête libre o (face F), collée sous la face G de l'arête jumelle g.
// Trapèze à 45° tracé dans G, rogné pour rester à `marge` mm des autres bords de G, puis reporté sur F.
function languette(o, g, h, marge = 1.2) {
  const PG = (v) => (v === g.i ? g.A : g.B), AG = PG(o.i), BG = PG(o.j), L = l2(s2(BG, AG));
  const uG = [(BG[0] - AG[0]) / L, (BG[1] - AG[1]) / L], nG = normInt(g.poly, AG, BG);
  const uF = [(o.B[0] - o.A[0]) / L, (o.B[1] - o.A[1]) / L], nF = normInt(o.poly, o.A, o.B).map((x) => -x);
  const loc = (X) => { const d = s2(X, AG); return [d2(d, uG), d2(d, nG)]; };
  const hh = Math.min(h, L * 0.4);
  let tab = [[0, 0], [L, 0], [L - hh, hh], [hh, hh]];
  const G = g.poly.map(loc);
  for (let k = 0; k < G.length; k++) {
    const P = G[k], Q = G[(k + 1) % G.length];
    if (Math.abs(P[1]) < 1e-6 && Math.abs(Q[1]) < 1e-6) continue; // l'arête de collage elle-même
    tab = couper(tab, P, normInt(G, P, Q), marge);
    if (tab.length < 3) return null;
  }
  if (Math.abs(aire(tab)) < Math.max(4, L * 1.2)) return null;
  return { poly: tab.map(([s, t]) => [o.A[0] + s * uF[0] + t * nF[0], o.A[1] + s * uF[1] + t * nF[1]]), loc: tab, L };
}

// Arête dont une partie [s0, s1] porte une languette (pli) et le reste est à découper.
function areteMixte(A, B, inter, coupes, plis) {
  const L = l2(s2(B, A)), at = (s) => [A[0] + ((B[0] - A[0]) * s) / L, A[1] + ((B[1] - A[1]) * s) / L];
  let s = 0;
  for (const [s0, s1] of [...inter].sort((x, y) => x[0] - y[0])) {
    if (s0 - s > 0.05) coupes.push([at(s), at(s0)]);
    plis.push([at(s0), at(s1)]); s = s1;
  }
  if (L - s > 0.05) coupes.push([at(s), B]);
}

// ---------- Patron polyédrique complet ----------
// o : { languettes, hLang, decor, couleurs(nom, k) }
function patronPoly(m, par, o, deco3D) {
  const net = deplier(m, par), plis = [], coupes = [], langs = [], libres = new Map(), charn = new Set(net.filter((f) => f.charniere).map((f) => f.charniere)), vus = new Set();
  for (const f of net) f.ids.forEach((i, k) => {
    const j = f.ids[(k + 1) % f.ids.length], key = cle(i, j), A = f.pts[k], B = f.pts[(k + 1) % f.pts.length];
    if (charn.has(key)) { if (!vus.has(key)) { vus.add(key); plis.push([A, B]); } return; }
    if (!libres.has(key)) libres.set(key, []);
    libres.get(key).push({ f, i, j, A, B, poly: f.pts });
  });
  const polys = net.map((f) => f.pts), poses = new Map(), sansLang = [];
  if (o.languettes) for (const [key, occ] of libres) {
    if (occ.length !== 2) continue; // bord libre (boîte ouverte)
    let ok = null;
    for (const h of [o.hLang, o.hLang * 0.6]) {
      for (const [a, b] of [[occ[0], occ[1]], [occ[1], occ[0]]]) {
        const t = languette(a, b, h); if (!t) continue;
        if (polys.some((P) => chevauche(P, t.poly)) || langs.some((P) => chevauche(P, t.poly))) continue;
        ok = { a, t }; break;
      }
      if (ok) break;
    }
    if (ok) { langs.push(ok.t.poly); poses.set(ok.a, ok.t); } else sansLang.push(key);
  }
  for (const occ of libres.values()) for (const e of occ) {
    const t = poses.get(e);
    if (!t) { coupes.push([e.A, e.B]); continue; }
    const base = t.loc.filter(([, tt]) => Math.abs(tt) < 1e-6).map(([s]) => s);
    areteMixte(e.A, e.B, [[Math.min(...base), Math.max(...base)]], coupes, plis);
    // contour de la languette sans sa base
    const P = t.poly, Lc = t.loc;
    for (let k = 0; k < P.length; k++) { const k2 = (k + 1) % P.length; if (Math.abs(Lc[k][1]) < 1e-6 && Math.abs(Lc[k2][1]) < 1e-6) continue; coupes.push([P[k], P[k2]]); }
  }
  const formes = net.map((f, k) => ({ poly: f.pts, fill: o.couleurs?.(f.nom, k) ?? "#fff" }));
  const textes = o.decor === "numeros" ? net.map((f, k) => ({ p: centre2(f.pts), t: String(k + 1) })) : [];
  let decos = "";
  if (deco3D) for (const f of net) {
    const P2 = vers2D(m, f), items = deco3D[f.nom] ?? [];
    for (const it of items) {
      if (it.rond) { const c = P2(it.rond); decos += `<circle cx="${f2(c[0])}" cy="${f2(c[1])}" r="${f2(it.r)}" fill="${it.fill ?? ENCRE}"/>`; continue; }
      const pts = it.pts.map(P2).map(([x, y]) => `${f2(x)},${f2(y)}`).join(" ");
      decos += it.ferme === false ? `<polyline points="${pts}" fill="none" stroke="${it.stroke ?? ENCRE}" stroke-width="${it.w ?? 0.3}" stroke-linecap="round"/>`
        : `<polygon points="${pts}" fill="${it.fill ?? "none"}" stroke="${it.stroke ?? ENCRE}" stroke-width="${it.w ?? 0.3}" stroke-linejoin="round"/>`;
    }
  }
  // vérification : chaque arête libre a sa jumelle de même longueur
  const ecarts = [...libres.values()].filter((occ) => occ.length === 2).map(([a, b]) => Math.abs(l2(s2(a.B, a.A)) - l2(s2(b.B, b.A))));
  return { formes, plis, coupes, langs, textes, decos, pts: [...polys.flat(), ...langs.flat()], verif: { net, libres, sansLang, ecartMax: Math.max(0, ...ecarts) } };
}

// ---------- Cylindre et cône ----------
const DISQUE = (c, r, n = 72) => Array.from({ length: n }, (_, k) => [c[0] + r * Math.cos((2 * Math.PI * k) / n), c[1] + r * Math.sin((2 * Math.PI * k) / n)]);
const cercle = (c, r, fill) => `<circle cx="${f2(c[0])}" cy="${f2(c[1])}" r="${f2(r)}" fill="${fill}"/>`;

function patronCylindre(a, o) {
  const r = a / 2, h = Math.round(a * 1.1), W = 2 * Math.PI * r, plis = [], coupes = [], langs = [];
  const ch = [W / 2, -r], cb = [W / 2, h + r], R = [[0, 0], [W, 0], [W, h], [0, h]], obst = [R, DISQUE(ch, r, 48), DISQUE(cb, r, 48)];
  const haut = [], bas = [];
  if (o.languettes) {
    const t = Math.min(o.hLang * 0.85, r * 0.35), n = Math.max(6, Math.round(W / 11)), pas = W / n;
    for (const [y, sg, liste] of [[0, -1, haut], [h, 1, bas]]) for (let k = 0; k < n; k++) {
      const x0 = k * pas + 0.6, x1 = (k + 1) * pas - 0.6, P = [[x0, y], [x1, y], [x1 - t * 0.55, y + sg * t], [x0 + t * 0.55, y + sg * t]];
      if (obst.some((Q) => chevauche(Q, P)) || langs.some((Q) => chevauche(Q, P))) continue;
      langs.push(P); liste.push([x0, x1]);
      coupes.push([P[1], P[2]], [P[2], P[3]], [P[3], P[0]]);
    }
    const g = Math.min(o.hLang, h * 0.3), S = [[W, 1], [W + g, 1 + g * 0.6], [W + g, h - 1 - g * 0.6], [W, h - 1]];
    langs.push(S); coupes.push([S[0], S[1]], [S[1], S[2]], [S[2], S[3]]);
    areteMixte([W, 0], [W, h], [[1, h - 1]], coupes, plis);
  } else coupes.push([[W, 0], [W, h]]);
  areteMixte([0, 0], [W, 0], haut, coupes, plis);
  areteMixte([0, h], [W, h], bas, coupes, plis);
  coupes.push([[0, 0], [0, h]]);
  const [cR, cD] = o.decor === "couleur" ? ["#cfe6ff", "#ffe3a3"] : ["#fff", "#fff"];
  const formes = [{ poly: R, fill: cR }, { svg: cercle(ch, r, cD), poly: DISQUE(ch, r) }, { svg: cercle(cb, r, cD), poly: DISQUE(cb, r) }];
  const arcs = `<circle cx="${f2(ch[0])}" cy="${f2(ch[1])}" r="${f2(r)}" class="pm-coupe"/><circle cx="${f2(cb[0])}" cy="${f2(cb[1])}" r="${f2(r)}" class="pm-coupe"/>`;
  const textes = o.decor === "numeros" ? [{ p: ch, t: "1" }, { p: [W / 2, h / 2], t: "2" }, { p: cb, t: "3" }] : [];
  return { formes, plis, coupes, langs, textes, decos: arcs, pts: [...R, ...DISQUE(ch, r), ...DISQUE(cb, r), ...langs.flat()], verif: { perimetre: 2 * Math.PI * r, longueur: W, h, sansLang: [] }, dims: { r, h } };
}

function patronCone(a, o) {
  const r = a / 2, h = Math.round(a * 1.1), g = Math.hypot(r, h), th = (2 * Math.PI * r) / g, plis = [], coupes = [], langs = [];
  const P = (phi) => [g * Math.sin(phi), g * Math.cos(phi)], O = [0, 0], A = P(-th / 2), B = P(th / 2), C = [0, g + r];
  const fan = Array.from({ length: 36 }, (_, k) => [O, P(-th / 2 + (th * k) / 36), P(-th / 2 + (th * (k + 1)) / 36)]);
  const nD = 2 * Math.max(6, Math.min(14, Math.round((Math.PI * r) / 9))), Q = Array.from({ length: nD }, (_, k) => { const al = -Math.PI / 2 + (2 * Math.PI * k) / nD; return [C[0] + r * Math.cos(al), C[1] + r * Math.sin(al)]; });
  const arcD = (p, q) => `M${f2(p[0])},${f2(p[1])} A${f2(r)},${f2(r)} 0 0,1 ${f2(q[0])},${f2(q[1])}`;
  let discD = "";
  if (o.languettes) {
    for (let k = 0; k < nD; k++) {
      const p = Q[k], q = Q[(k + 1) % nD], L = l2(s2(q, p)), u = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], n = normInt(Q, p, q).map((x) => -x);
      const t = Math.min(o.hLang * 0.8, r * 0.3, L * 0.6), ins = Math.min(t * 0.5, L * 0.25);
      const at = (s, tt) => [p[0] + u[0] * s + n[0] * tt, p[1] + u[1] * s + n[1] * tt];
      const T = [at(0.3, 0), at(L - 0.3, 0), at(L - 0.3 - ins, t), at(0.3 + ins, t)];
      if (fan.some((F) => chevauche(F, T)) || langs.some((F) => chevauche(F, T))) { discD += arcD(p, q); continue; }
      langs.push(T); plis.push([p, q]); coupes.push([T[1], T[2]], [T[2], T[3]], [T[3], T[0]]);
    }
    const gs = Math.min(o.hLang, g * 0.12), L = g, u = [B[0] / g, B[1] / g], n = normInt([O, A, B], O, B).map((x) => -x);
    const at = (s, tt) => [u[0] * s + n[0] * tt, u[1] * s + n[1] * tt], s0 = g * 0.12;
    const S = [at(s0, 0), at(L - 1, 0), at(L - 1 - gs * 0.8, gs), at(s0 + gs * 2, gs)];
    langs.push(S); coupes.push([S[1], S[2]], [S[2], S[3]], [S[3], S[0]]);
    areteMixte(O, B, [[s0, L - 1]], coupes, plis);
  } else { discD = arcD(Q[0], Q[nD / 2]) + arcD(Q[nD / 2], Q[0]); coupes.push([O, B]); }
  coupes.push([O, A]);
  const [cS, cD] = o.decor === "couleur" ? ["#cfe6ff", "#ffe3a3"] : ["#fff", "#fff"];
  const secteur = `M0,0 L${f2(A[0])},${f2(A[1])} A${f2(g)},${f2(g)} 0 ${th > Math.PI ? 1 : 0},0 ${f2(B[0])},${f2(B[1])} Z`;
  const formes = [{ svg: `<path d="${secteur}" fill="${cS}"/>`, poly: [O, ...fan.map((F) => F[1]), B] }, { svg: cercle(C, r, cD), poly: DISQUE(C, r) }];
  const decos = `<path d="M${f2(A[0])},${f2(A[1])} A${f2(g)},${f2(g)} 0 ${th > Math.PI ? 1 : 0},0 ${f2(B[0])},${f2(B[1])}" class="pm-coupe"/>${discD ? `<path d="${discD}" class="pm-coupe"/>` : ""}`;
  const textes = o.decor === "numeros" ? [{ p: [0, g * 0.6], t: "1" }, { p: C, t: "2" }] : [];
  return { formes, plis, coupes, langs, textes, decos, pts: [O, ...fan.map((F) => F[1]), B, ...DISQUE(C, r), ...langs.flat()], verif: { perimetre: 2 * Math.PI * r, arc: g * th, g, sansLang: [] }, dims: { r, h } };
}

// ---------- Couleurs et décors ----------
const PASTELS = ["#ffd0dc", "#cfe6ff", "#ffe3a3", "#c9ecd4", "#d7ccff", "#ffd7bf", "#d6f0f5", "#f3d9ff"];
const coulBases = (base, cote) => (nom) => (nom.startsWith("b") ? base : cote);
const coulToutes = (nom, k) => PASTELS[k % PASTELS.length];

// Points du dé : faces opposées = 7.
const VALEURS_DE = { b0: 1, b1: 6, l0: 2, l2: 5, l1: 3, l3: 4 };
const POINTS_DE = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
function decoDe(m, a, couleur) {
  const out = {};
  m.noms.forEach((nom, fi) => {
    const f = m.F[fi], P = f.map((i) => m.V[i]), c = moy3(P), e1 = norm(sub(P[1], P[0])), e2 = cross(m.N[fi], e1), k = a * 0.27, v = VALEURS_DE[nom];
    out[nom] = POINTS_DE[v].map(([x, y]) => ({ rond: [c[0] + (e1[0] * x + e2[0] * y) * k, c[1] + (e1[1] * x + e2[1] * y) * k, c[2] + (e1[2] * x + e2[2] * y) * k], r: a * (v === 1 ? 0.11 : 0.085), fill: couleur && v === 1 ? "#e53935" : ENCRE }));
  });
  return out;
}
// Maison : profil (largeur w, murs hm, toit ht) extrudé sur la profondeur d. Décor en 3D : porte, fenêtres, tuiles.
function decoMaison(w, hm, ht, d, couleur) {
  const R = (x0, y0, x1, y1, z, fill) => ({ pts: [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], fill });
  const mur = (x, z0, z1, y0, y1, fill) => ({ pts: [[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0]], fill });
  const vitre = couleur ? "#cfe8ff" : "#fff", bois = couleur ? "#c98b5a" : "#fff";
  const fen = (x0, y0, x1, y1, z) => [R(x0, y0, x1, y1, z, vitre), { pts: [[(x0 + x1) / 2, y0, z], [(x0 + x1) / 2, y1, z]], ferme: false }, { pts: [[x0, (y0 + y1) / 2, z], [x1, (y0 + y1) / 2, z]], ferme: false }];
  const fenMur = (x, z0, z1, y0, y1) => [mur(x, z0, z1, y0, y1, vitre), { pts: [[x, y0, (z0 + z1) / 2], [x, y1, (z0 + z1) / 2]], ferme: false }, { pts: [[x, (y0 + y1) / 2, z0], [x, (y0 + y1) / 2, z1]], ferme: false }];
  const dw = w * 0.13, dh = hm * 0.62;
  const b0 = [R(w / 2 - dw, 0, w / 2 + dw, dh, 0, bois), { rond: [w / 2 + dw * 0.55, dh * 0.5, 0], r: Math.max(0.5, w * 0.012) },
    ...fen(w * 0.07, hm * 0.4, w * 0.27, hm * 0.72, 0), ...fen(w * 0.73, hm * 0.4, w * 0.93, hm * 0.72, 0)];
  const oeil = Array.from({ length: 28 }, (_, k) => [w / 2 + w * 0.09 * Math.cos((2 * Math.PI * k) / 28), hm + ht * 0.32 + w * 0.09 * Math.sin((2 * Math.PI * k) / 28), d]);
  const b1 = [{ pts: oeil, fill: vitre }, ...fen(w * 0.36, hm * 0.35, w * 0.64, hm * 0.72, d)];
  const murs = (x) => [...fenMur(x, d * 0.15, d * 0.4, hm * 0.35, hm * 0.72), ...fenMur(x, d * 0.6, d * 0.85, hm * 0.35, hm * 0.72)];
  const tuiles = (xb) => [0.25, 0.5, 0.75].map((t) => ({ pts: [lerp3([xb, hm, 0], [w / 2, hm + ht, 0], t), lerp3([xb, hm, d], [w / 2, hm + ht, d], t)], ferme: false, w: 0.25 }));
  return { b0, b1, l1: murs(w), l4: murs(0), l2: tuiles(w), l3: tuiles(0) };
}

// ---------- Catalogue ----------
// a : mesure de référence en mm (voir `ref`). build(a, o) → liste de patrons (plusieurs pour la boîte et son couvercle).
const cm = (mm) => `${String(+(mm / 10).toFixed(1)).replace(".", ",")} cm`;
const DIMS_PRISME = { prisme3: 1.5, prisme5: 1.3, prisme6: 1.2 }, H_PYR = { pyr4: 0.9, pyr6: 1.6 };
const ITEMS = [
  { id: "cube", nom: "Cube", de: "du cube", niv: "CP", ref: "Arête", modele: (a) => prisme(rect(a, a), a), par: arbrePrisme(4), couleurs: () => coulToutes, dims: (a) => `Arête : ${cm(a)}` },
  { id: "pave", nom: "Pavé droit", de: "du pavé droit", niv: "CP", ref: "Longueur", modele: (a) => prisme(rect(a, Math.round(a * 0.6)), Math.round(a * 0.4)), par: arbrePrisme(4), couleurs: () => coulToutes,
    dims: (a) => `${cm(a)} × ${cm(Math.round(a * 0.6))} × ${cm(Math.round(a * 0.4))}` },
  { id: "pyr4", nom: "Pyramide à base carrée", de: "de la pyramide à base carrée", niv: "CE1", ref: "Côté de la base", modele: (a) => pyramide(rect(a, a), Math.round(a * H_PYR.pyr4)), par: arbrePyramide(4), couleurs: () => coulBases("#ffe3a3", "#d7ccff"),
    dims: (a) => `Côté de la base : ${cm(a)} · Hauteur : ${cm(Math.round(a * H_PYR.pyr4))}` },
  { id: "cylindre", nom: "Cylindre", de: "du cylindre", niv: "CE2", ref: "Diamètre", courbe: "cylindre", dims: (a) => `Diamètre : ${cm(a)} · Hauteur : ${cm(Math.round(a * 1.1))}`,
    texte: "2 faces planes (des disques) et 1 surface courbe. Pas de sommet.", trous: "Faces planes : … · Sommets : …" },
  { id: "prisme3", nom: "Prisme droit à base triangulaire", de: "du prisme droit à base triangulaire", niv: "CM1", ref: "Côté de la base", modele: (a) => prisme(regulier(3, a), Math.round(a * DIMS_PRISME.prisme3)), par: arbrePrisme(3), couleurs: () => coulBases("#ffe3a3", "#c9ecd4"),
    dims: (a) => `Côté de la base : ${cm(a)} · Hauteur : ${cm(Math.round(a * DIMS_PRISME.prisme3))}` },
  { id: "prisme6", nom: "Prisme droit à base hexagonale", de: "du prisme droit à base hexagonale", niv: "CM1", ref: "Côté de la base", modele: (a) => prisme(regulier(6, a), Math.round(a * DIMS_PRISME.prisme6)), par: arbrePrisme(6), couleurs: () => coulBases("#ffe3a3", "#cfe6ff"),
    dims: (a) => `Côté de la base : ${cm(a)} · Hauteur : ${cm(Math.round(a * DIMS_PRISME.prisme6))}` },
  { id: "tetra", nom: "Pyramide à base triangulaire", de: "de la pyramide à base triangulaire", niv: "CM1", ref: "Arête", modele: (a) => pyramide(regulier(3, a), a * Math.sqrt(2 / 3)), par: arbrePyramide(3), couleurs: () => coulToutes,
    dims: (a) => `Arête : ${cm(a)} (tétraèdre régulier)` },
  { id: "cone", nom: "Cône", de: "du cône", niv: "CM1", ref: "Diamètre", courbe: "cone", dims: (a) => `Diamètre de la base : ${cm(a)} · Hauteur : ${cm(Math.round(a * 1.1))}`,
    texte: "1 face plane (un disque), 1 surface courbe et 1 sommet.", trous: "Faces planes : … · Sommets : …" },
  { id: "prisme5", nom: "Prisme droit à base pentagonale", de: "du prisme droit à base pentagonale", niv: "CM2", ref: "Côté de la base", modele: (a) => prisme(regulier(5, a), Math.round(a * DIMS_PRISME.prisme5)), par: arbrePrisme(5), couleurs: () => coulBases("#ffe3a3", "#ffd0dc"),
    dims: (a) => `Côté de la base : ${cm(a)} · Hauteur : ${cm(Math.round(a * DIMS_PRISME.prisme5))}` },
  { id: "pyr6", nom: "Pyramide à base hexagonale", de: "de la pyramide à base hexagonale", niv: "CM2", ref: "Côté de la base", modele: (a) => pyramide(regulier(6, a), Math.round(a * H_PYR.pyr6)), par: arbrePyramide(6), couleurs: () => coulBases("#ffe3a3", "#ffd7bf"),
    dims: (a) => `Côté de la base : ${cm(a)} · Hauteur : ${cm(Math.round(a * H_PYR.pyr6))}` },
  // Objets
  { id: "de", nom: "Dé à jouer", de: "du dé", niv: "GS", objet: true, ref: "Arête", modele: (a) => prisme(rect(a, a), a), par: arbrePrisme(4), deco: (m, a, o) => decoDe(m, a, o.decor === "couleur"),
    couleurs: (o) => () => (o.decor === "couleur" ? "#fffbea" : "#fff"), dims: (a) => `Arête : ${cm(a)}`, texte: "Un dé est un cube : 6 faces, 12 arêtes, 8 sommets. Deux faces opposées font toujours 7." },
  { id: "maison", nom: "Maison", de: "de la maison", niv: "GS", objet: true, ref: "Largeur",
    modele: (a) => { const w = a, hm = Math.round(a * 0.8), ht = Math.round(a * 0.45); return prisme([[0, 0], [w, 0], [w, hm], [w / 2, hm + ht], [0, hm]], Math.round(a * 1.2)); },
    par: { l0: null, l1: "l0", l2: "l1", l4: "l0", l3: "l4", b0: "l0", b1: "l0" },
    deco: (m, a, o) => decoMaison(a, Math.round(a * 0.8), Math.round(a * 0.45), Math.round(a * 1.2), o.decor === "couleur"),
    couleurs: (o) => (nom) => (o.decor !== "couleur" ? "#fff" : nom === "l2" || nom === "l3" ? "#f2a48f" : nom === "l0" ? "#e9e2d0" : "#fdf0d5"),
    dims: (a) => `Largeur : ${cm(a)} · Profondeur : ${cm(Math.round(a * 1.2))} · Hauteur : ${cm(Math.round(a * 0.8) + Math.round(a * 0.45))}`,
    texte: "La maison est un prisme droit à base pentagonale : 7 faces, 15 arêtes, 10 sommets." },
  { id: "boite", nom: "Boîte avec couvercle", de: "de la boîte avec couvercle", niv: "CP", objet: true, ref: "Longueur",
    dims: (a) => { const [l, h, hc] = [Math.round(a * 0.7), Math.round(a * 0.45), Math.max(10, Math.round(a * 0.22))]; return `Boîte : ${cm(a)} × ${cm(l)} × ${cm(h)} · Couvercle : ${cm(a + 2)} × ${cm(l + 2)} × ${cm(hc)}`; },
    texte: "Le couvercle a 2 mm de plus que la boîte pour s'emboîter dessus." },
];
const PAR_ID = Object.fromEntries(ITEMS.map((it) => [it.id, it]));
const ORDRE_NIV = ["GS", "CP", "CE1", "CE2", "CM1", "CM2"];
const PRESETS = {
  GS: ["de", "maison", "cube"], CP: ["cube", "pave", "de", "maison"], CE1: ["cube", "pave", "pyr4", "de"], CE2: ["cube", "pave", "pyr4", "cylindre"],
  CM1: ["cube", "pave", "prisme3", "prisme6", "pyr4", "tetra", "cylindre", "cone"], CM2: ["cube", "pave", "prisme3", "prisme5", "prisme6", "pyr4", "tetra", "pyr6", "cylindre", "cone"],
};

// Boîte ouverte (fond + 4 côtés) : les coins se collent, le haut reste ouvert.
const boiteOuverte = (L, l, h, o, fill) => patronPoly(prisme(rect(L, l), h), { b0: null, l0: "b0", l1: "b0", l2: "b0", l3: "b0" }, { ...o, couleurs: () => fill });

function construire(it, a, o) {
  if (it.courbe === "cylindre") return [patronCylindre(a, o)];
  if (it.courbe === "cone") return [patronCone(a, o)];
  const ob = it.objet && o.decor === "numeros" ? { ...o, decor: "blanc" } : o; // pas de numéros sur le dé ni la maison
  if (it.id === "boite") {
    const l = Math.round(a * 0.7), h = Math.round(a * 0.45), hc = Math.max(10, Math.round(a * 0.22)), coul = o.decor === "couleur";
    return [boiteOuverte(a, l, h, ob, coul ? "#ffe3a3" : "#fff"), boiteOuverte(a + 2, l + 2, hc, ob, coul ? "#cfe6ff" : "#fff")];
  }
  const m = it.modele(a);
  return [patronPoly(m, it.par, { ...ob, couleurs: o.decor === "couleur" || it.objet ? it.couleurs?.(o) : null }, it.deco?.(m, a, o))];
}

// ---------- Mise en page ----------
const tourne = ([x, y], deg) => { const c = Math.cos((deg * Math.PI) / 180), s = Math.sin((deg * Math.PI) / 180); return [x * c - y * s, x * s + y * c]; };
const boite = (pts, deg) => { let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const p of pts) { const [x, y] = tourne(p, deg); x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 }; };
const ECART = 6;
// Meilleure orientation (et disposition côte à côte ou l'un sous l'autre) pour une cellule cw × ch.
function disposer(nets, cw, ch, angles) {
  let best = null;
  for (const deg of angles) {
    const bs = nets.map((n) => boite(n.pts, deg));
    for (const enLigne of nets.length > 1 ? [true, false] : [true]) {
      const W = enLigne ? bs.reduce((s, b) => s + b.w, 0) + ECART * (bs.length - 1) : Math.max(...bs.map((b) => b.w));
      const H = enLigne ? Math.max(...bs.map((b) => b.h)) : bs.reduce((s, b) => s + b.h, 0) + ECART * (bs.length - 1);
      const k = Math.min(cw / W, ch / H), droit = deg % 90 === 0;
      if (!best || k > best.k * (droit && best.deg % 90 ? 0.97 : droit || best.deg % 90 ? 1 : 1.03)) best = { deg, enLigne, bs, W, H, k };
    }
  }
  return best;
}
const ANGLES = [0, 90]; // patrons droits sur la feuille (plus simples à découper)

// Taille la plus grande (par demi-centimètre) qui tient dans la cellule, ou la taille demandée si elle tient.
function dimensionner(it, cw, ch, o, voulu) {
  const a0 = 100, d0 = disposer(construire(it, a0, o), cw, ch, ANGLES);
  let a = Math.max(15, Math.floor((a0 * d0.k * 1.1) / 5) * 5);
  if (voulu) a = Math.min(a, voulu);
  for (let essai = 0; essai < 40; essai++) {
    const nets = construire(it, a, o), d = disposer(nets, cw, ch, ANGLES);
    if (d.W <= cw && d.H <= ch) return { a, nets, d, reduit: voulu && a < voulu };
    a -= a > 20 ? 5 : 1;
    if (a < 8) break;
  }
  const nets = construire(it, a, o);
  return { a, nets, d: disposer(nets, cw, ch, ANGLES), reduit: !!voulu };
}

function dessinerNet(n, ox, oy, deg, taillePolice) {
  const tr = (p) => { const [x, y] = tourne(p, deg); return [x + ox, y + oy]; };
  const ligne = ([A, B]) => `M${f2(A[0])},${f2(A[1])} L${f2(B[0])},${f2(B[1])}`;
  let s = `<g transform="translate(${f2(ox)} ${f2(oy)}) rotate(${deg})">`;
  s += n.langs.map((P) => `<polygon points="${P.map(([x, y]) => `${f2(x)},${f2(y)}`).join(" ")}" fill="${LANG}"/>`).join("");
  s += n.formes.map((f) => f.svg ?? `<polygon points="${f.poly.map(([x, y]) => `${f2(x)},${f2(y)}`).join(" ")}" fill="${f.fill}"/>`).join("");
  s += n.decos;
  s += `<path d="${n.plis.map(ligne).join(" ")}" class="pm-pli"/>`;
  s += `<path d="${n.coupes.map(ligne).join(" ")}" class="pm-coupe"/>`;
  s += `</g>`;
  s += n.textes.map(({ p, t }) => { const [x, y] = tr(p); return `<text x="${f2(x)}" y="${f2(y)}" class="pm-num" font-size="${f2(taillePolice)}">${t}</text>`; }).join("");
  return s;
}

const LIGNE = 4.6;
// Coupe un texte en lignes qui tiennent dans la largeur w (mm), largeur moyenne d'un caractère ≈ 0,52 em.
function couperTexte(t, w, taille) {
  const max = Math.max(12, Math.floor(w / (taille * 0.52))), out = [];
  let l = "";
  for (const mot of t.split(" ")) { if (l && (l + " " + mot).length > max) { out.push(l); l = mot; } else l = l ? l + " " + mot : mot; }
  if (l) out.push(l);
  return out;
}
function lignesInfo(it, a, p, avecNom, w) {
  const l = [], aj = (t, b) => couperTexte(t, w, b ? 3.9 : 3.4).forEach((x) => l.push({ t: x, b }));
  if (avecNom && p.infos !== "aucune") aj(it.nom, true);
  if (p.infos === "nombres") {
    if (it.texte) aj(it.texte);
    else if (it.modele) { const c = comptes(it.modele(100)); aj(`${c.faces} faces · ${c.aretes} arêtes · ${c.sommets} sommets`); }
  } else if (p.infos === "completer" && it.id !== "boite") aj(it.trous ?? "Faces : ……… · Arêtes : ……… · Sommets : ………");
  if (p.mesures) aj(it.dims(a));
  return l;
}

function cellule(it, x, y, cw, ch, p, o, avecNom) {
  const voulu = p.taille === "auto" ? 0 : +p.taille * 10, marge = 2, zw = cw - 2 * marge;
  const nb = lignesInfo(it, 55, p, avecNom, zw).length + (p.mesures && voulu ? 1 : 0), hl = nb ? nb * LIGNE + 1.5 : 0;
  const zh = ch - hl - 2 * marge;
  const { a, nets, d, reduit } = dimensionner(it, zw, zh, o, voulu);
  const it2 = reduit ? { ...it, dims: (v) => `${it.dims(v)} (réduit pour tenir)` } : it;
  const lignes = lignesInfo(it2, a, p, avecNom, zw);
  let s = lignes.map((l, k) => `<text x="${f2(x + marge)}" y="${f2(y + marge + (k + 0.8) * LIGNE)}" class="pm-info${l.b ? " b" : ""}">${l.t}</text>`).join("");
  // placement : centré dans la zone sous les lignes
  let cx = x + marge + (zw - d.W) / 2, cy = y + marge + hl + (zh - d.H) / 2;
  const police = Math.max(3, Math.min(9, a * 0.16));
  nets.forEach((n, k) => {
    const b = d.bs[k];
    const ox = d.enLigne ? cx - b.x0 : x + marge + (zw - b.w) / 2 - b.x0;
    const oy = d.enLigne ? y + marge + hl + (zh - b.h) / 2 - b.y0 : cy - b.y0;
    s += dessinerNet(n, ox, oy, d.deg, police);
    if (d.enLigne) cx += b.w + ECART; else cy += b.h + ECART;
  });
  return { svg: s, a };
}

const LEGENDE = `<span class="pm-leg"><svg viewBox="0 0 12 4" width="12mm" height="4mm"><path d="M0,2 L12,2" class="pm-coupe"/></svg>à découper</span>
  <span class="pm-leg"><svg viewBox="0 0 12 4" width="12mm" height="4mm"><path d="M0,2 L12,2" class="pm-pli"/></svg>à plier</span>
  <span class="pm-leg"><svg viewBox="0 0 8 5" width="8mm" height="5mm"><path d="M0.4,4.6 L1.8,0.6 L6.2,0.6 L7.6,4.6 Z" fill="${LANG}"/><path d="M0.4,4.6 L1.8,0.6 L6.2,0.6 L7.6,4.6" class="pm-coupe"/><path d="M0.4,4.6 L7.6,4.6" class="pm-pli"/></svg>languette à coller</span>`;

const ZW = 194, ZH = 256;
function page(items, p, o, esc) {
  const n = +p.parPage, cols = n === 4 ? 2 : 1, rows = n === 1 ? 1 : 2, cw = ZW / cols, ch = ZH / rows, seul = new Set(items.map((it) => it.id)).size === 1;
  const titre = seul ? `Patron ${items[0].de}` : "Patrons à monter";
  let svg = "";
  items.forEach((it, k) => { svg += cellule(it, (k % cols) * cw, Math.floor(k / cols) * ch, cw, ch, p, o, !seul).svg; });
  const sep = n === 1 ? "" : `<path d="${rows > 1 ? `M0,${ch} L${ZW},${ch}` : ""}${cols > 1 ? ` M${cw},0 L${cw},${ZH}` : ""}" class="pm-sep"/>`;
  const pied = p.legende ? `<div class="pm-pied"><div class="pm-legende"><span class="pm-cis">${picto("scissors")}</span>${LEGENDE}</div>
    <p>Découpe sur les traits pleins. Plie sur les pointillés, vers l'arrière. Colle chaque languette à l'intérieur, sous la face voisine.</p></div>` : "";
  return `<div class="page pm-page"><div class="pm-tete"><h1>${esc(titre)}</h1></div>
    <svg class="pm-zone" viewBox="0 0 ${ZW} ${ZH}" width="${ZW}mm" height="${ZH}mm">${sep}${svg}</svg>${pied}</div>`;
}

const opts = (p) => ({ languettes: p.languettes !== false, hLang: +p.parPage === 4 ? 6 : 7.5, decor: p.decor });

export const GEN_PATRONS = [{
  id: "patrons", cat: "maths", niveaux: ORDRE_NIV, college: true, nom: "Patrons à monter", couleur: "#d6f0f5", aleatoire: false,
  desc: "Solides et objets à découper, plier et coller : cube, pavé, prismes, pyramides, cylindre, cône, dé, maison, boîte",
  motsCles: "patron patrons solide solides géométrie espace cube pavé droit prisme pyramide tétraèdre cylindre cône dé maison boîte couvercle découper plier coller monter languettes faces arêtes sommets volume",
  params: [
    { key: "niveau", label: "Niveau", type: "seg", options: ORDRE_NIV.map((n) => [n, n]), def: "CM1" },
    { key: "patrons", label: "Patrons", type: "multi", options: ITEMS.map((it) => [it.id, it.nom]), def: PRESETS.CM1, toutRien: true },
    { key: "parPage", label: "Par page", type: "seg", options: [["1", "1 grand"], ["2", "2"], ["4", "4"]], def: "1" },
    { key: "completer", label: "Remplir la dernière page avec des copies", type: "toggle", def: true, si: (p) => p.parPage !== "1" },
    { key: "taille", label: "Taille", type: "select", options: [["auto", "La plus grande qui tient"], ...[3, 4, 5, 6, 8, 10].map((c) => [String(c), `${c} cm (arête, côté ou diamètre)`])], def: "auto" },
    { key: "decor", label: "Faces", type: "seg", options: [["blanc", "Blanches"], ["couleur", "En couleur"], ["numeros", "Numérotées"]], def: "blanc" },
    { key: "languettes", label: "Languettes de collage", type: "toggle", def: true },
    { key: "infos", label: "Sous chaque patron", type: "seg", options: [["aucune", "Rien"], ["nom", "Le nom"], ["nombres", "Nom et nombres"], ["completer", "Nombres à compléter"]], def: "nom" },
    { key: "mesures", label: "Écrire les mesures", type: "toggle", def: false },
    { key: "legende", label: "Légende découper, plier, coller", type: "toggle", def: true },
  ],
  change(p, k) {
    if (!Array.isArray(p.patrons)) p.patrons = [...PRESETS[p.niveau] ?? PRESETS.CM1];
    if (k === "niveau") { p.patrons = [...PRESETS[p.niveau] ?? PRESETS.CM1]; return true; }
    return k === "parPage";
  },
  render(p, { esc }) {
    const choisis = ITEMS.filter((it) => (p.patrons ?? []).includes(it.id));
    if (!choisis.length) return [`<div class="page"><div class="ws-empty">Aucun patron choisi. Touche les patrons à imprimer, ou « Tous ».</div></div>`];
    const n = +p.parPage || 1, liste = [...choisis];
    if (n > 1 && p.completer !== false) for (let k = 0; liste.length % n; k++) liste.push(choisis[k % choisis.length]);
    const o = opts(p), pages = [];
    for (let i = 0; i < liste.length; i += n) pages.push(page(liste.slice(i, i + n), p, o, esc));
    return pages;
  },
}];

// Pour les tests : construction et vérification d'un patron à une taille donnée.
export const _patrons = { ITEMS, construire, comptes, chevauche, PAR_ID, opts };
