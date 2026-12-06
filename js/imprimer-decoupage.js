// À imprimer : cahier de découpage (maternelle), v0.140.
// Fiches paysage numérotées : bandeau (numéro, ciseaux, consigne, prénom) puis tracés à découper,
// dans l'ordre d'une progression (droites, franges, lignes brisées, courbes, formes, images, spirales, puzzle).
// Tous les tracés sont générés ici en SVG (millimètres). Même contrat que les autres générateurs (voir imprimer.js).
import { picto } from "./pictos.js";

const MAT_CP = ["PS", "MS", "GS", "CP"];
const W = 279, H = 174; // zone de découpe (page 297 × 210, marges 8 mm, bandeau 15 mm + 3 mm ; +1 mm de trait)
const ENCRE = "#2b2b45";
let nClip = 0;

// Illustrations de l'app (img/anglais/ia), objets et animaux faciles à reconnaître.
const IMAGES = ["animals-cat", "animals-dog", "animals-rabbit", "animals-fish", "animals-elephant", "animals-lion", "animals-duck", "animals-frog", "animals-owl", "animals-pig",
  "animals-butterfly", "animals-tortoise", "animals-bear", "animals-penguin", "animals-giraffe", "food-apple", "food-banana", "food-strawberry", "food-pear", "food-carrot",
  "food-cake", "food-ice-cream", "food-cherries", "toys-ball", "toys-teddy-bear", "toys-kite", "toys-balloon", "transport-car", "transport-boat", "transport-plane",
  "transport-bus", "transport-rocket", "house-house", "christmas-star", "christmas-present", "halloween-pumpkin", "weather-sunny", "school-pencil"];
const PUZZLE = ["animals-lion", "animals-elephant", "animals-giraffe", "animals-owl", "animals-penguin", "animals-tortoise", "animals-butterfly", "animals-frog", "transport-rocket", "house-house", "animals-bear", "animals-cat"];

const COUL = { rouge: "#e53935", orange: "#ff8a1f", jaune: "#ffd23f", vert: "#2e9d4a", bleu: "#1e63d6", violet: "#8e44ad" };

// id, libellé du réglage, consigne, niveaux où la fiche est proposée par défaut
const FICHES = [
  ["verticales", "Lignes verticales", "Je découpe sur les lignes verticales.", ["PS", "MS", "GS"]],
  ["horizontales", "Lignes horizontales", "Je découpe sur les lignes horizontales.", ["PS", "MS", "GS"]],
  ["obliques", "Lignes obliques", "Je découpe sur les lignes obliques.", ["PS", "MS", "GS"]],
  ["franges", "Franges", "Je découpe les franges et je m'arrête au trait.", ["PS", "MS", "GS"]],
  ["creneaux", "Créneaux", "Je découpe les créneaux.", ["MS", "GS"]],
  ["escaliers", "Escaliers", "Je découpe les escaliers.", ["MS", "GS"]],
  ["zigzags", "Zigzags", "Je découpe les zigzags.", ["MS", "GS"]],
  ["vagues", "Vagues", "Je découpe les vagues.", ["PS", "MS", "GS"]],
  ["ponts", "Ponts", "Je découpe les ponts.", ["MS", "GS"]],
  ["chemins", "Chemins jusqu'à l'image", "Je découpe le chemin jusqu'à l'image.", ["MS", "GS"]],
  ["ronds", "Ronds", "Je découpe les ronds.", ["PS", "MS", "GS"]],
  ["formes", "Formes", "Je découpe les formes.", ["MS", "GS"]],
  ["images", "Images à détourer", "Je découpe les images sur les pointillés.", ["PS", "MS", "GS"]],
  ["arc", "Arc-en-ciel à colorier", "Je colorie puis je découpe l'arc-en-ciel.", ["MS", "GS"]],
  ["spirales", "Spirales", "Je découpe les spirales sur les pointillés.", ["GS"]],
  ["puzzle", "Puzzle en bandes", "Je découpe les bandes, je les mélange, puis je refais l'image.", ["MS", "GS"]],
];
const preset = (niv) => FICHES.filter((f) => f[3].includes(niv === "CP" ? "GS" : niv)).map((f) => f[0]);

const TRAITS = { pointilles: { w: 0.6, d: "2 1.6" }, gros: { w: 1.1, d: "3.4 2.2" }, plein: { w: 0.7, d: "" } };
const FACT = { moins: 0.7, normal: 1, plus: 1.35 };
const melange = (a, rnd) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const f2 = (v) => +v.toFixed(2);
const chemin = (pts) => pts.map(([x, y], i) => `${i ? "L" : "M"}${f2(x)},${f2(y)}`).join(" ");

// Ligne d'un motif de x0 à x1, centrée sur la hauteur mid, d'amplitude amp, de période per.
function motif(m, x0, x1, mid, amp, per) {
  const haut = mid - amp / 2, bas = mid + amp / 2, pts = [];
  if (m === "creneaux" || m === "zigzags") {
    const demi = per / 2;
    if (m === "zigzags") pts.push([x0, bas]);
    for (let x = x0, k = 0; x < x1 - 0.01; k++) {
      const xe = Math.min(x + demi, x1);
      if (m === "creneaux") { const y = k % 2 ? haut : bas; pts.push([x, y], [xe, y]); }
      else pts.push([xe, k % 2 ? bas : haut]);
      x = xe;
    }
    return pts;
  }
  for (let x = x0; ; x = Math.min(x + 0.8, x1)) {
    const t = (x - x0) / per;
    if (m === "vagues") pts.push([x, mid - (amp / 2) * Math.sin(t * 2 * Math.PI)]);
    else if (m === "ponts") pts.push([x, bas - amp * Math.abs(Math.sin(t * Math.PI))]);
    else pts.push([x, mid]);
    if (x >= x1) break;
  }
  return pts;
}

// Formes centrées en (cx, cy), taille t : liste de points (fermée) ou chemin SVG.
function formeD(k, cx, cy, t) {
  const r = t / 2;
  const poly = (ps) => `${chemin(ps)} Z`;
  if (k === "rond") return `M${f2(cx)},${f2(cy - r)} a${r},${r} 0 1,1 0,${2 * r} a${r},${r} 0 1,1 0,${-2 * r} Z`;
  if (k === "carre") return poly([[cx - r * 0.85, cy - r * 0.85], [cx + r * 0.85, cy - r * 0.85], [cx + r * 0.85, cy + r * 0.85], [cx - r * 0.85, cy + r * 0.85]]);
  if (k === "rectangle") return poly([[cx - r, cy - r * 0.55], [cx + r, cy - r * 0.55], [cx + r, cy + r * 0.55], [cx - r, cy + r * 0.55]]);
  if (k === "triangle") return poly([[cx, cy - r], [cx + r, cy + r * 0.8], [cx - r, cy + r * 0.8]]);
  if (k === "losange") return poly([[cx, cy - r], [cx + r * 0.72, cy], [cx, cy + r], [cx - r * 0.72, cy]]);
  if (k === "etoile") return poly(Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.48 : r; return [cx + rr * Math.cos(a), cy + rr * Math.sin(a)]; }));
  if (k === "coeur") return `M${f2(cx)},${f2(cy - r * 0.45)} C${f2(cx + r * 0.75)},${f2(cy - r * 1.25)} ${f2(cx + r * 1.45)},${f2(cy - r * 0.1)} ${f2(cx)},${f2(cy + r * 0.9)} C${f2(cx - r * 1.45)},${f2(cy - r * 0.1)} ${f2(cx - r * 0.75)},${f2(cy - r * 1.25)} ${f2(cx)},${f2(cy - r * 0.45)} Z`;
  return "";
}
// Point de départ d'une forme (premier sommet, ou haut du rond)
const departForme = (k, cx, cy, t) => {
  const r = t / 2;
  return { carre: [cx - r * 0.85, cy - r * 0.85], rectangle: [cx - r, cy - r * 0.55], losange: [cx, cy - r], triangle: [cx, cy - r], etoile: [cx, cy - r], coeur: [cx, cy - r * 0.45] }[k] ?? [cx, cy - r];
};

// Grille de n cases réparties sur 2 ou 3 rangées
function grille(n) {
  const rows = n > 12 ? 3 : n > 5 ? 2 : n > 3 ? 2 : 1;
  const cols = Math.ceil(n / rows), cw = W / cols, ch = H / rows;
  return { cases: Array.from({ length: n }, (_, i) => { const r = Math.floor(i / cols), c = i % cols, nbL = Math.min(cols, n - r * cols); return { cx: (W - nbL * cw) / 2 + cw * (c + 0.5), cy: ch * (r + 0.5) }; }), t: Math.min(cw, ch) };
}

// Découpe d'un segment horizontal ou vertical par le cadre [0, W] × [0, H]
function clipSeg([x1, y1], [x2, y2]) {
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  if (x1 === x2) { if (x1 < 0 || x1 > W) return null; const a = cl(Math.min(y1, y2), 0, H), b = cl(Math.max(y1, y2), 0, H); if (b - a < 0.01) return null; return y1 > y2 ? [[x1, b], [x1, a]] : [[x1, a], [x1, b]]; }
  if (y1 < 0 || y1 > H) return null;
  const a = cl(Math.min(x1, x2), 0, W), b = cl(Math.max(x1, x2), 0, W); if (b - a < 0.01) return null;
  return x1 > x2 ? [[b, y1], [a, y1]] : [[a, y1], [b, y1]];
}
const longueur = (pts) => pts.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0);

function dessiner(id, p, rnd) {
  const lvl = { PS: 0, MS: 1, GS: 2, CP: 2 }[p.niveau] ?? 2;
  const L = (a, b, c) => [a, b, c][lvl];
  const q = (n) => Math.max(1, Math.round(n * (FACT[p.qte] ?? 1)));
  const tr = TRAITS[p.trait] ?? TRAITS.pointilles;
  const cut = (d, extra = "") => `<path d="${d}" fill="none" stroke="${ENCRE}" stroke-width="${tr.w}"${tr.d ? ` stroke-dasharray="${tr.d}"` : ""} stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
  const dep = (x, y) => (p.depart ? `<circle cx="${f2(x)}" cy="${f2(y)}" r="1.9" fill="#2e9d4a"/>` : "");
  const stop = (x, y) => `<circle cx="${f2(x)}" cy="${f2(y)}" r="1.5" fill="#e0556a"/>`;
  let s = "";

  if (id === "verticales") {
    const n = q(L(6, 8, 10));
    for (let i = 1; i <= n; i++) { const x = (W * i) / (n + 1); s += cut(`M${f2(x)},${H} L${f2(x)},0`) + dep(x, H - 0.1); }
  } else if (id === "horizontales") {
    const n = q(L(3, 4, 6));
    for (let i = 1; i <= n; i++) { const y = (H * i) / (n + 1); s += cut(`M0,${f2(y)} L${W},${f2(y)}`) + dep(0.1, y); }
  } else if (id === "obliques") {
    // Droites parallèles montant vers la droite, coupées au cadre ; trop courtes = écartées.
    const n = q(L(5, 7, 9)), k = 1.5, dx = H / k, cmin = -dx;
    for (let i = 1; i <= n; i++) {
      const c = cmin + ((W - cmin) * i) / (n + 1);
      const t0 = Math.max(0, -c / dx), t1 = Math.min(1, (W - c) / dx);
      const a = [c + t0 * dx, H - t0 * H], b = [c + t1 * dx, H - t1 * H];
      if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 30) continue;
      s += cut(chemin([a, b])) + dep(...a);
    }
  } else if (id === "franges") {
    const nb = L(2, 3, 3), bh = H / nb, m = q(L(7, 11, 15)), prof = bh * L(0.55, 0.62, 0.7);
    for (let b = 0; b < nb; b++) {
      const yb = (b + 1) * bh, ys = yb - prof;
      if (b < nb - 1) s += cut(`M0,${f2(yb)} L${W},${f2(yb)}`) + dep(0.1, yb);
      s += `<line x1="0" x2="${W}" y1="${f2(ys)}" y2="${f2(ys)}" stroke="#c9c4dd" stroke-width="0.5"/>`;
      for (let i = 1; i <= m; i++) { const x = (W * i) / (m + 1); s += cut(`M${f2(x)},${f2(yb)} L${f2(x)},${f2(ys)}`) + stop(x, ys); }
    }
  } else if (["creneaux", "zigzags", "vagues", "ponts"].includes(id)) {
    const n = q(L(3, 4, 5)), pitch = H / n, amp = Math.min(pitch * L(0.5, 0.46, 0.42), 30);
    const per = amp * { creneaux: 2.6, zigzags: 1.5, vagues: 2.4, ponts: 3 }[id] * L(1.25, 1.1, 1);
    for (let i = 0; i < n; i++) { const pts = motif(id, 0, W, pitch * (i + 0.5), amp, per); s += cut(chemin(pts)) + dep(...pts[0]); }
  } else if (id === "escaliers") {
    const n = q(L(4, 5, 7)), sw = L(26, 20, 15), sh = sw * 0.75, cmin = -(H / sh) * sw;
    for (let i = 1; i <= n; i++) {
      const c = cmin + ((W - cmin) * i) / (n + 1);
      const brut = [[c, H + sh]];
      for (let x = c, y = H + sh; y > -sh && x < W + sw; ) { brut.push([x, y - sh]); y -= sh; brut.push([x + sw, y]); x += sw; }
      const pts = [];
      for (let j = 1; j < brut.length; j++) { const seg = clipSeg(brut[j - 1], brut[j]); if (!seg) continue; if (!pts.length) pts.push(seg[0]); pts.push(seg[1]); }
      if (pts.length < 2 || longueur(pts) < 30) continue;
      s += cut(chemin(pts)) + dep(...pts[0]);
    }
  } else if (id === "chemins") {
    const n = q(L(3, 3, 4)), pitch = H / n, t = Math.min(pitch * 0.82, 34), amp = Math.min(pitch * 0.42, 26);
    const ms = L(["vagues", "ponts"], ["vagues", "creneaux", "ponts", "zigzags"], ["creneaux", "vagues", "zigzags", "ponts"]);
    const imgs = melange(IMAGES, rnd);
    for (let i = 0; i < n; i++) {
      const mid = pitch * (i + 0.5), m = ms[i % ms.length], x1 = W - t - 3;
      const pts = motif(m, 0, x1, mid, amp, amp * { creneaux: 2.6, zigzags: 1.5, vagues: 2.4, ponts: 3 }[m] * 1.1);
      pts.push([x1 + 3, pts[pts.length - 1][1]]);
      s += cut(chemin(pts)) + dep(...pts[0]);
      s += `<image href="img/anglais/ia/${imgs[i % imgs.length]}.webp" x="${f2(W - t)}" y="${f2(mid - t / 2)}" width="${f2(t)}" height="${f2(t)}" preserveAspectRatio="xMidYMid meet"/>`;
    }
  } else if (id === "ronds" || id === "formes") {
    const g = grille(q(L(6, 8, 10)));
    const kinds = id === "ronds" ? ["rond"] : L(["carre", "triangle", "rectangle"], ["carre", "triangle", "rond", "losange"], ["coeur", "etoile", "triangle", "losange", "carre"]);
    g.cases.forEach(({ cx, cy }, i) => { const k = kinds[i % kinds.length], tt = g.t * (k === "coeur" ? 0.66 : 0.78); s += cut(formeD(k, cx, cy, tt)) + dep(...departForme(k, cx, cy, tt)); });
  } else if (id === "images") {
    const g = grille(q(L(6, 8, 10))), imgs = melange(IMAGES, rnd);
    const contours = L(["carre"], ["carre", "rond"], ["rond", "coeur", "carre", "rond"]);
    g.cases.forEach(({ cx, cy }, i) => {
      const k = contours[i % contours.length], tt = g.t * (k === "carre" ? 0.82 : 0.86);
      const ti = tt * { carre: 0.72, rond: 0.64, coeur: 0.56 }[k], ty = k === "coeur" ? cy - tt * 0.1 : cy;
      s += `<image href="img/anglais/ia/${imgs[i % imgs.length]}.webp" x="${f2(cx - ti / 2)}" y="${f2(ty - ti / 2)}" width="${f2(ti)}" height="${f2(ti)}" preserveAspectRatio="xMidYMid meet"/>`;
      s += cut(formeD(k, cx, cy, tt)) + dep(...departForme(k, cx, cy, tt));
    });
  } else if (id === "arc") {
    const cols = L(["rouge", "jaune", "bleu"], ["rouge", "orange", "jaune", "vert", "bleu"], ["rouge", "orange", "jaune", "vert", "bleu", "violet"]);
    const cx = W / 2, cy = H - 6, R = Math.min(H - 12, W / 2 - 12), ri = R * L(0.46, 0.42, 0.38), bw = (R - ri) / cols.length;
    for (let j = 1; j < cols.length; j++) { const r = ri + j * bw; s += `<path d="M${f2(cx - r)},${cy} A${f2(r)},${f2(r)} 0 0,1 ${f2(cx + r)},${cy}" fill="none" stroke="#9a94ad" stroke-width="0.45"/>`; }
    // Repères de couleur : une pastille au pied de chaque bande (de l'extérieur vers l'intérieur)
    cols.forEach((c, j) => { const r = R - (j + 0.5) * bw; s += `<circle cx="${f2(cx - r)}" cy="${cy - 4}" r="${f2(Math.min(2.6, bw * 0.28))}" fill="${COUL[c]}" stroke="${ENCRE}" stroke-width="0.25"/>`; });
    s += cut(`M${f2(cx - R)},${cy} A${f2(R)},${f2(R)} 0 0,1 ${f2(cx + R)},${cy} L${f2(cx + ri)},${cy} A${f2(ri)},${f2(ri)} 0 0,0 ${f2(cx - ri)},${cy} Z`) + dep(cx - R, cy);
  } else if (id === "spirales") {
    const g = grille(q(L(6, 8, 10))), tours = L(1.5, 2, 2.5);
    g.cases.forEach(({ cx, cy }) => {
      const rmax = g.t * 0.4, th = tours * 2 * Math.PI, pts = [];
      for (let a = 0.9; a <= th + 0.001; a += 0.12) { const r = (rmax * a) / th; pts.push([cx + r * Math.cos(a - Math.PI / 2), cy + r * Math.sin(a - Math.PI / 2)]); }
      s += cut(chemin(pts)) + dep(...pts[pts.length - 1]);
    });
  } else if (id === "puzzle") {
    const n = q(L(3, 4, 6)), bande = 11, side = Math.min(H - bande - 8, 150), x0 = (W - side) / 2, y0 = 3;
    const img = PUZZLE[Math.floor(rnd() * PUZZLE.length)];
    s += `<image href="img/anglais/ia/${img}.webp" x="${f2(x0)}" y="${y0}" width="${f2(side)}" height="${f2(side)}" preserveAspectRatio="xMidYMid meet"/>`;
    for (let i = 0; i < n; i++) s += `<text x="${f2(x0 + (side * (i + 0.5)) / n)}" y="${f2(y0 + side + bande * 0.72)}" text-anchor="middle" font-size="7" font-weight="700" fill="#55506b" font-family="Andika, Nunito, sans-serif">${i + 1}</text>`;
    s += cut(`M${f2(x0)},${y0} h${f2(side)} v${side + bande} h${f2(-side)} Z`);
    for (let i = 1; i < n; i++) { const x = x0 + (side * i) / n; s += cut(`M${f2(x)},${y0} L${f2(x)},${y0 + side + bande}`); }
  }
  return s;
}

function fiche(f, num, p, rnd, esc) {
  const [id, , consigne] = f, clip = `cx${++nClip}`;
  const svg = `<svg class="cx-zone" viewBox="-0.5 -0.5 ${W + 1} ${H + 1}" width="${W + 1}mm" height="${H + 1}mm">
    <defs><clipPath id="${clip}"><rect x="0" y="0" width="${W}" height="${H}"/></clipPath></defs>
    <g clip-path="url(#${clip})">${dessiner(id, p, rnd)}</g>
    <rect x="0" y="0" width="${W}" height="${H}" rx="2" fill="none" stroke="#3b3355" stroke-width="0.5"/></svg>`;
  return `<div class="page paysage cx-page"><div class="cx-tete"><b class="cx-num">${num}</b><span class="cx-cis">${picto("scissors")}</span><span class="cx-consigne">${esc(consigne)}</span><span class="cx-prenom"></span></div>${svg}</div>`;
}

function garde(fs, p, esc) {
  const tuiles = fs.map((f, i) => `<div class="cx-suivi-t"><b class="cx-num">${i + 1}</b><span>${esc(f[1])}</span></div>`).join("");
  return `<div class="page paysage cx-page cx-garde">
    <div class="cx-garde-haut"><span class="cx-garde-cis">${picto("scissors")}</span><div><h1>${esc(p.titre || "Mon cahier de découpage")}</h1><p class="cx-garde-nom">Prénom : <i></i></p></div></div>
    <h2>Je colorie le numéro quand j'ai fini la fiche.</h2>
    <div class="cx-suivi">${tuiles}</div></div>`;
}

export const GEN_DECOUPAGE = [{
  id: "decoupage", cat: "francais", niveaux: MAT_CP, nom: "Cahier de découpage", couleur: "#ffe2b8", aleatoire: true,
  desc: "Progression de fiches à découper : lignes, franges, créneaux, vagues, formes, images, spirales, puzzle",
  motsCles: "maternelle découpage découper ciseaux motricité fine graphisme lignes franges créneaux zigzags vagues ponts spirales arc-en-ciel puzzle cahier",
  params: [
    { key: "niveau", label: "Niveau", type: "seg", options: [["PS", "PS"], ["MS", "MS"], ["GS", "GS"]], def: "GS" },
    { key: "fiches", label: "Fiches", type: "multi", options: FICHES.map(([k, lab]) => [k, lab]), def: preset("GS"), toutRien: true },
    { key: "qte", label: "Quantité de tracés", type: "seg", options: [["moins", "Moins"], ["normal", "Normal"], ["plus", "Plus"]], def: "normal" },
    { key: "trait", label: "Trait", type: "seg", options: [["pointilles", "Pointillés"], ["gros", "Gros pointillés"], ["plein", "Trait plein"]], def: "pointilles" },
    { key: "depart", label: "Point vert de départ", type: "toggle", def: true },
    { key: "garde", label: "Page de garde avec suivi des fiches", type: "toggle", def: false },
    { key: "titre", label: "Titre de la page de garde", type: "text", def: "Mon cahier de découpage", si: (p) => p.garde },
  ],
  // Changer de niveau propose les fiches adaptées et le trait (gros pointillés en PS) (on peut ensuite en ajouter ou en retirer).
  change(p, k) {
    if (!Array.isArray(p.fiches)) p.fiches = preset(p.niveau);
    if (k === "niveau") { p.fiches = preset(p.niveau); p.trait = p.niveau === "PS" ? "gros" : "pointilles"; return true; }
    return false;
  },
  render(p, { esc, rnd }) {
    const fs = FICHES.filter((f) => (p.fiches ?? []).includes(f[0]));
    if (!fs.length) return [`<div class="page paysage"><div class="ws-empty">Aucune fiche choisie. Touche les fiches à imprimer, ou « Tous ».</div></div>`];
    const pages = fs.map((f, i) => fiche(f, i + 1, p, rnd, esc));
    return p.garde ? [garde(fs, p, esc), ...pages] : pages;
  },
}];
