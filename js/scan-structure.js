// Numériser un document (v0.78) : du texte reconnu (mots + positions) à un document modifiable.
// Règles géométriques, sans réseau ni IA en ligne :
// - lignes coupées aux grands blancs (« Prénom : …… Date : …… », colonnes) ;
// - colonnes : lignes côte à côte alignées sur plusieurs rangées ;
// - paragraphes : écart vertical, retrait, changement de taille, ligne courte terminée par un point ;
// - titres : taille de ligne nettement plus grande que le texte courant, ou ligne courte en gras ;
// - gras : épaisseur du trait des lettres plus forte que celle des mots de même taille ;
// - listes : puce ou numéro en début de ligne ; tableaux : grilles de traits (scan-image.js) ;
// - illustrations : encre qui n'est ni du texte, ni un tableau, ni un trait (découpée en image) ;
// - mots mal reconnus (confiance basse) marqués « à vérifier ».
import { zonesImages } from "./scan-image.js";

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const med = (a) => { if (!a.length) return 0; const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const recouvreX = (a, b) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0));
const recouvreY = (a, b) => Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
const boite = (l) => ({ x0: Math.min(...l.map((m) => m.x0)), y0: Math.min(...l.map((m) => m.y0)), x1: Math.max(...l.map((m) => m.x1)), y1: Math.max(...l.map((m) => m.y1)) });
export const SEUIL_DOUTE = 62;
// Confusions classiques de la reconnaissance (« 1er » lu « ler »…) : mots qui n'existent pas en français.
const CORRECTIONS = { ler: "1er", lère: "1ère", lre: "1re", "ler,": "1er,", Ier: "1er", "1€": "1e" };

// Épaisseur moyenne du trait dans un rectangle : encre / nombre de segments horizontaux d'encre.
function epaisseur(encre, w, r) {
  let n = 0, runs = 0;
  for (let y = Math.max(0, Math.floor(r.y0)); y < Math.ceil(r.y1); y++) {
    let prev = 0;
    for (let x = Math.max(0, Math.floor(r.x0)); x < Math.min(w, Math.ceil(r.x1)); x++) { const v = encre[y * w + x]; n += v; if (v && !prev) runs++; prev = v; }
  }
  return runs ? n / runs : 0;
}

const PUCE = /^[•●○◦▪▫■□►▸➢➤✓✔☐❑*·∙◆◇–—-]$/;
const PUCE_LUE = /^[eo°«»©®@ö¢]$/; // puces souvent lues comme ces lettres : acceptées seulement si le « mot » est petit
const NUMERO = /^(\(?\d{1,2}[.)°]|\d{1,2}\s?[-–]|[a-hA-H][.)]|\(?[a-h]\)|[IVX]{1,4}[.)])$/;
// Puce ou numéro en tête de ligne : le blanc qui le suit n'est pas une gouttière de colonnes.
const estMarqueur = (m, hl) => PUCE.test(m.t) || NUMERO.test(m.t) || (PUCE_LUE.test(m.t) && m.x1 - m.x0 < hl * 0.55);
function marqueur(l) {
  const m = l.mots[0]; if (!m || l.mots.length < 2) return null;
  const petit = m.x1 - m.x0 < l.hl * 0.55 && m.y1 - m.y0 < l.hl * 0.6;
  if (PUCE.test(m.t) || (PUCE_LUE.test(m.t) && petit)) return { genre: "ul" };
  if (NUMERO.test(m.t)) {
    const n = m.t.replace(/[^0-9a-zA-Z]/g, "");
    return { genre: "ol", type: /^\d+$/.test(n) ? "1" : /^[IVX]+$/.test(n) ? "I" : /^[A-H]$/.test(n) ? "A" : "a", n };
  }
  return null;
}

// ---------- construction ----------
// A : résultat de analyserPage ; encre : masque ; decouper(rect) → URL d'image (illustrations).
export function construire(A, { encre, couleur = null, decouper, page = 0 }) {
  const { w, h } = A;
  // 1. Mots : on enlève le bruit (traits lus comme des lettres, confiance quasi nulle).
  let lignes = A.lignes.map((l) => ({ ...l, mots: l.mots.filter((m, i) => (m.conf >= 15 || /\p{L}{3,}/u.test(m.t) || (i === 0 && l.mots.length > 1 && (PUCE.test(m.t) || PUCE_LUE.test(m.t)))) && !/^[|_=~\\/'`"¦]+$/.test(m.t)) })).filter((l) => l.mots.length);

  // 1 bis. Mots lus deux fois (lignes qui se chevauchent sur un pli, relecture des oublis) : on garde la lecture la plus sûre.
  {
    const tous = lignes.flatMap((l) => l.mots.map((m) => ({ m, l }))).sort((a, b) => b.m.conf - a.m.conf), gardes = [];
    for (const e of tous) {
      const a = (e.m.x1 - e.m.x0) * (e.m.y1 - e.m.y0);
      if (gardes.some((g) => recouvreX(g.m, e.m) * recouvreY(g.m, e.m) > Math.min(a, (g.m.x1 - g.m.x0) * (g.m.y1 - g.m.y0)) * 0.5)) e.m.double = true;
      else gardes.push(e);
    }
    lignes = lignes.map((l) => ({ ...l, mots: l.mots.filter((m) => !m.double) })).filter((l) => l.mots.length);
  }

  // 2. Illustrations : encre restante une fois retirés les mots sûrs, les tableaux et les traits.
  const hlTyp = med(lignes.map((l) => l.hl)) || 30;
  // Mots « sûrs » : bonne confiance et taille de texte plausible (un dessin est parfois lu comme un gros mot).
  // Un mot bien plus haut que ses voisins de ligne (un dessin lu comme « AN ») n'est pas sûr, même avec une bonne confiance.
  const sur = lignes.flatMap((l) => {
    const hm = l.mots.length >= 3 ? med(l.mots.map((m) => m.y1 - m.y0)) : Infinity;
    return l.mots.filter((m) => /[\p{L}\p{N}]/u.test(m.t) && m.y1 - m.y0 <= Math.max(hm * 1.5, hlTyp * 1.3) && (m.conf >= 75 || (m.conf >= 50 && l.hl <= hlTyp * 1.6)));
  });
  const exclus = [
    ...sur.map((m) => ({ x0: m.x0 - 2, y0: m.y0 - 2, x1: m.x1 + 2, y1: m.y1 + 2 })),
    ...A.tableaux.map((t) => ({ x0: t.x0 - 4, y0: t.y0 - 4, x1: t.x1 + 4, y1: t.y1 + 4 })),
    ...A.traits.map((s) => ({ x0: s.x0 - 2, y0: s.y0 - 4, x1: s.x1 + 2, y1: s.y1 + 4 })),
    ...[...(A.verticaux || []), ...(A.bordsCadres || [])].map((s) => ({ x0: s.x0 - 3, y0: s.y0 - 3, x1: s.x1 + 3, y1: s.y1 + 3 })),
  ];
  const tousMots = lignes.flatMap((l) => l.mots.filter((m) => /[\p{L}\p{N}]{2,}/u.test(m.t)));
  const dans = (m, f, t = 3) => m.x0 >= f.x0 - t && m.x1 <= f.x1 + t && m.y0 >= f.y0 - t && m.y1 <= f.y1 + t;
  let figures = encre ? zonesImages(encre, w, h, exclus) : [];
  // Une « illustration » couverte surtout de mots sûrs est du texte bruité : on l'ignore.
  figures = figures.filter((f) => {
    const fw = f.x1 - f.x0, fh = f.y1 - f.y0, aire = fw * fh;
    const texte = sur.reduce((s, m) => s + recouvreX(f, m) * recouvreY(f, m), 0);
    if (texte >= aire * 0.25) return false;
    // Zone où la lecture a trouvé beaucoup de mots, même incertains : du texte mal lu (pli, encre pâle), pas un dessin.
    const lus = tousMots.reduce((s, m) => s + recouvreX(f, m) * recouvreY(f, m), 0);
    if (lus >= aire * 0.35) return false;
    const lignesDedans = lignes.filter((l) => l.mots.length >= 3 && (l.y0 + l.y1) / 2 > f.y0 && (l.y0 + l.y1) / 2 < f.y1 && recouvreX(l, f) > (l.x1 - l.x0) * 0.5).length;
    if (lignesDedans >= 2 && lus >= aire * 0.15) return false;
    // Bandeau de titre (texte clair sur fond de couleur) dont le texte a été lu : le titre suffit.
    if (fh <= hlTyp * 3.5 && lignes.some((l) => l.mots.filter((m) => sur.includes(m) && dans(m, f)).length >= 2 && recouvreX(l, f) >= fw * 0.3 && recouvreY(l, f) > 0)) return false;
    // Petite zone au milieu d'une ligne de texte (et pas devant) : un mot que la lecture a sauté, pas une image.
    const cx = (f.x0 + f.x1) / 2;
    if (f.y1 - f.y0 <= hlTyp * 3 && lignes.some((l) => l.mots.length >= 3 && recouvreY(l, f) > Math.min(l.y1 - l.y0, f.y1 - f.y0) * 0.5 && cx > l.x0 && cx < l.x1)) return false;
    // Restes de pointillés ou de traits : zone basse et très allongée, ou presque vide.
    if (fh < hlTyp * 2.4 && fw > fh * 3) return false;
    // Encre presque toute sous des mots sûrs (halo de lettres grasses ou floues) : du texte, pas un dessin.
    const proches = sur.filter((m) => recouvreX(f, m) > 0 && recouvreY(f, m) > 0), mg = Math.max(3, hlTyp * 0.3);
    let n = 0, t = 0, reste = 0;
    for (let y = f.y0; y < f.y1; y += 2) for (let x = f.x0; x < f.x1; x += 2) {
      t++; if (!encre[y * w + x]) continue;
      n++; if (!proches.some((m) => x >= m.x0 - mg && x <= m.x1 + mg && y >= m.y0 - mg && y <= m.y1 + mg)) reste++;
    }
    return t && n / t >= 0.02 && reste >= n * 0.3;
  });
  const aireM = (m) => Math.max(1, (m.x1 - m.x0) * (m.y1 - m.y0));
  lignes = lignes.map((l) => ({ ...l, mots: l.mots.filter((m) => sur.includes(m) || !figures.some((f) => dans(m, f) || (m.conf < 60 && recouvreX(m, f) * recouvreY(m, f) > aireM(m) * 0.5))) })).filter((l) => l.mots.length);

  // 3. Gras : épaisseur du trait comparée aux mots de hauteur voisine (texte courant et cellules des tableaux).
  if (encre) {
    const cellMots = A.tableaux.flatMap((t) => t.cellules.flat().flatMap((c) => c.mots));
    const tous = [...lignes.flatMap((l) => l.mots.map((m) => { m.hl = l.hl; return m; })), ...cellMots.map((m) => { m.hl ??= m.y1 - m.y0; return m; })];
    tous.forEach((m) => (m.ep = epaisseur(encre, w, m)));
    const longs = tous.filter((v) => v.t.length >= 3);
    for (const m of tous) {
      const voisins = longs.filter((v) => Math.abs(v.hl - m.hl) <= m.hl * 0.25).map((v) => v.ep);
      const ref = med(voisins.length >= 5 ? voisins : longs.map((v) => v.ep));
      m.gras = ref > 0 && m.ep > ref * 1.3 && /[\p{L}\p{N}]/u.test(m.t);
    }
    // Mots courts (« se », « à ») : trop peu d'encre pour juger seuls ; gras seulement si un voisin l'est.
    for (const l of [...lignes.map((l) => l.mots), ...A.tableaux.flatMap((t) => t.cellules.flat().map((c) => c.mots))]) {
      const g = l.map((m) => m.gras);
      l.forEach((m, i) => { if (m.t.replace(/[^\p{L}\p{N}]/gu, "").length < 3) m.gras = g[i] && (!!g[i - 1] || !!g[i + 1]); });
    }
  }

  // 3 bis. Couleur des mots (titres en couleur, mots mis en évidence) : moyenne des pixels d'encre les plus foncés.
  if (encre && couleur) {
    const cd = couleur.d;
    const tous = [...lignes.flatMap((l) => l.mots), ...A.tableaux.flatMap((t) => t.cellules.flat().flatMap((c) => c.mots))];
    for (const m of tous) {
      let r = 0, g = 0, b = 0, n = 0;
      const pas = Math.max(1, Math.round((m.y1 - m.y0) / 12));
      for (let y = Math.max(0, m.y0 | 0); y < Math.min(h, m.y1); y += pas) for (let x = Math.max(0, m.x0 | 0); x < Math.min(w, m.x1); x += pas) {
        const i = y * w + x; if (!encre[i]) continue;
        const o = i * 4; r += cd[o]; g += cd[o + 1]; b += cd[o + 2]; n++;
      }
      if (n < 6) continue;
      r /= n; g /= n; b /= n;
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
      if (mx - mn < 55 || mx > 235) continue; // noir, gris ou trop pâle : couleur par défaut
      const k = Math.min(1, 200 / mx); // un peu plus soutenu que la moyenne (bords des lettres plus clairs)
      m.coul = "#" + [r, g, b].map((v) => Math.round(Math.max(0, v * k - (mn * k) * 0.15)).toString(16).padStart(2, "0")).join("");
    }
    // Teintes voisines (même encre, éclairage inégal) ramenées à une seule couleur, pour regrouper les mots d'un même titre.
    const palette = [], rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
    for (const m of tous.filter((m) => m.coul)) {
      const v = rgb(m.coul), p = palette.find((p) => p.v.reduce((s, x, i) => s + Math.abs(x - v[i]), 0) < 60);
      if (p) m.coul = p.c; else palette.push({ v, c: m.coul });
    }
    // Feuille imprimée entièrement en couleur (encre orange, bleue…) : cette couleur est celle du texte, on écrit en noir.
    const poids = new Map(); let total = 0;
    for (const m of tous) { const n = m.t.length; total += n; if (m.coul) poids.set(m.coul, (poids.get(m.coul) || 0) + n); }
    const dist = (a, b) => { const u = rgb(a), v = rgb(b); return u.reduce((s, x, i) => s + Math.abs(x - v[i]), 0); };
    const dom = [...poids.keys()].map((c) => ({ c, n: [...poids].filter(([d]) => dist(c, d) < 110).reduce((s, [, n]) => s + n, 0) })).sort((a, b) => b.n - a.n)[0];
    if (dom && dom.n >= total * 0.4) for (const m of tous) if (m.coul && dist(m.coul, dom.c) < 110) m.coul = null;
    // Un mot isolé de couleur dans une ligne noire est souvent un reflet : il faut au moins deux mots ou un mot long.
    for (const l of lignes) l.mots.forEach((m, i) => { if (m.coul && m.t.length < 4 && !l.mots[i - 1]?.coul && !l.mots[i + 1]?.coul) m.coul = null; });
  }

  // 4. Traits isolés : blancs à compléter dans une ligne, soulignements, ou lignes de réponse.
  const lignesReponse = [];
  for (const s of A.traits) {
    const l = lignes.find((l) => s.y >= l.y0 - l.hl * 0.1 && s.y <= l.y1 + l.hl * 0.4 && s.x0 < l.x1 + l.hl * 6 && s.x1 > l.x0 - l.hl * 6);
    if (!l) { lignesReponse.push(s); continue; }
    // Pointillés « trouvés » au milieu de mots bien lus : c'était le texte lui-même.
    if (s.pointille && l.mots.some((m) => ((m.conf >= 60 && /\p{L}{2,}/u.test(m.t)) || /\p{L}{4,}/u.test(m.t)) && recouvreX(m, s) > Math.min(m.x1 - m.x0, s.x1 - s.x0) * 0.3)) continue;
    // Points ou tirets déjà lus par la reconnaissance à cet endroit : remplacés par le blanc.
    l.mots = l.mots.filter((m) => !(recouvreX(m, s) > (m.x1 - m.x0) * 0.5 && (/^[._…\-—–:]+$/.test(m.t) || m.conf < 50)));
    const dessous = l.mots.filter((m) => recouvreX(m, s) > (m.x1 - m.x0) * 0.6);
    if (!s.pointille && dessous.length && dessous.reduce((a, m) => a + (m.x1 - m.x0), 0) > (s.x1 - s.x0) * 0.5) { dessous.forEach((m) => (m.souligne = true)); continue; }
    l.mots.push({ t: "", blanc: s.pointille ? "pointille" : "plein", lon: s.x1 - s.x0, hl: l.hl, x0: s.x0, x1: s.x1, y0: l.y0, y1: l.y1, conf: 100 });
    l.mots.sort((a, b) => a.x0 - b.x0);
  }

  // 5. Lignes coupées aux grands blancs → segments.
  // Gouttières : un même blanc vertical sur au moins 3 lignes qui se suivent sépare des colonnes,
  // même quand ce blanc est à peine plus large qu'un espace de texte justifié.
  const ordre = lignes.map((l, i) => i).sort((a, b) => lignes[a].y0 - lignes[b].y0);
  const triees = lignes.map((l) => l.mots.slice().sort((a, b) => a.x0 - b.x0));
  const cand = lignes.map((l, li) => triees[li].slice(1).map((m, i) => ({ x0: triees[li][i].x1, x1: m.x0, i: i + 1 })).filter((g) => g.x1 - g.x0 >= l.hl * 0.8 && !(g.i === 1 && estMarqueur(triees[li][0], l.hl))));
  const coupes = lignes.map(() => new Set());
  for (let a = 0; a < ordre.length; a++) for (const g of cand[ordre[a]]) {
    let inter = { x0: g.x0, x1: g.x1 }; const run = [{ li: ordre[a], g }];
    for (let b = a + 1; b < ordre.length; b++) {
      const lb = lignes[ordre[b]], la = lignes[run[run.length - 1].li];
      if (lb.y0 - la.y1 > lb.hl * 1.5) break;
      if (lb.y0 < la.y1 - la.hl * 0.5) continue; // même rangée (autre colonne déjà découpée)
      const gb = cand[ordre[b]].find((x) => Math.min(x.x1, inter.x1) - Math.max(x.x0, inter.x0) >= lb.hl * 0.4);
      if (!gb) break;
      inter = { x0: Math.max(inter.x0, gb.x0), x1: Math.min(inter.x1, gb.x1) }; run.push({ li: ordre[b], g: gb });
    }
    if (run.length >= 3) run.forEach((r) => coupes[r.li].add(r.g.i));
  }
  // Lignes coupées aux gouttières et aux très grands blancs → segments.
  const items = [];
  lignes.forEach((l, li) => {
    const ms = triees[li];
    const ecarts = ms.slice(1).map((m, i) => m.x0 - ms[i].x1), eTyp = Math.min(Math.max(med(ecarts), l.hl * 0.25), l.hl * 0.8);
    const parts = []; let cur = [ms[0]];
    for (let i = 1; i < ms.length; i++) {
      if (coupes[li].has(i) || ms[i].x0 - ms[i - 1].x1 > Math.max(l.hl * 2, eTyp * 3, w * 0.05)) { parts.push(cur); cur = []; }
      cur.push(ms[i]);
    }
    parts.push(cur);
    // Morceaux de tailles différentes réunis dans une même ligne (« N° 51070 » à côté d'un titre) : chacun garde sa taille.
    const hMed = med(ms.filter((m) => !m.blanc).map((m) => m.y1 - m.y0)) || 1;
    for (const p of parts) {
      const hp = med(p.filter((m) => !m.blanc).map((m) => m.y1 - m.y0)) || hMed;
      items.push({ ...boite(p), hl: parts.length > 1 ? l.hl * Math.min(1, hp / hMed) : l.hl, mots: p });
    }
  });
  // Puce dessinée (rond, carré) que la reconnaissance a ignorée : petite tache d'encre juste avant le premier mot.
  if (encre) for (const it of items) {
    if (marqueur(it)) continue;
    const hl = it.hl, cy = (it.y0 + it.y1) / 2, r = { x0: Math.max(0, Math.round(it.x0 - hl * 2)), x1: Math.round(it.x0 - hl * 0.15), y0: Math.round(cy - hl * 0.4), y1: Math.round(cy + hl * 0.4) };
    if (r.x1 - r.x0 < 4) continue;
    let n = 0, bx0 = 1e9, by0 = 1e9, bx1 = -1, by1 = -1;
    for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) if (encre[y * w + x]) { n++; if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y; }
    if (!n) continue;
    const bw = bx1 - bx0 + 1, bh = by1 - by0 + 1;
    if (bw <= hl * 0.5 && bh <= hl * 0.5 && bw >= hl * 0.1 && bh >= hl * 0.1 && n / (bw * bh) >= 0.3 && Math.abs(bw - bh) <= Math.max(bw, bh) * 0.5) {
      it.mots.unshift({ t: "•", conf: 100, x0: bx0, y0: by0, x1: bx1, y1: by1, hl });
      it.x0 = bx0;
    }
  }
  const corps = med(items.filter((i) => i.mots.length >= 3).map((i) => i.hl)) || med(items.map((i) => i.hl)) || 30;
  const X0 = items.length ? med(items.map((i) => i.x0).sort((a, b) => a - b).slice(0, Math.max(1, Math.ceil(items.length * 0.1)))) : 0;
  const X1 = items.length ? med(items.map((i) => i.x1).sort((a, b) => b - a).slice(0, Math.max(1, Math.ceil(items.length * 0.1)))) : w;
  const larg = Math.max(1, X1 - X0);
  // Texte des encadrés : mis de côté, il forme son propre bloc.
  const cadres = (A.cadres || []).map((c) => ({ ...c, items: [] }));
  for (let i = items.length - 1; i >= 0; i--) {
    const it = items[i], cx = (it.x0 + it.x1) / 2, cy = (it.y0 + it.y1) / 2;
    const c = cadres.find((c) => cx > c.x0 && cx < c.x1 && cy > c.y0 && cy < c.y1);
    if (c) { c.items.unshift(it); items.splice(i, 1); }
  }

  // 6. Rangées (segments à la même hauteur) puis régions en colonnes.
  items.sort((a, b) => (a.y0 + a.y1) / 2 - (b.y0 + b.y1) / 2);
  const rangees = [];
  for (const it of items) {
    const cy = (it.y0 + it.y1) / 2, r = rangees.find((r) => Math.abs(r.cy - cy) < Math.min(r.hl, it.hl) * 0.5 && Math.max(r.hl, it.hl) < Math.min(r.hl, it.hl) * 1.45);
    if (r) { r.items.push(it); r.hl = Math.min(r.hl, it.hl); } else rangees.push({ cy, hl: it.hl, items: [it] });
  }
  rangees.forEach((r) => { r.items.sort((a, b) => a.x0 - b.x0); r.y0 = Math.min(...r.items.map((i) => i.y0)); r.y1 = Math.max(...r.items.map((i) => i.y1)); });
  rangees.sort((a, b) => a.y0 - b.y0);

  const blocs = []; // { y0, y1, genre, ... }
  // Un tableau, une illustration ou des lignes de réponse entre deux rangées coupent le texte à cet endroit.
  const barrieres = [...A.tableaux.map((t) => t.y0), ...cadres.map((c) => c.y0), ...figures.map((f) => f.y0), ...A.traits.filter((s) => !lignes.some((l) => s.y >= l.y0 - l.hl * 0.1 && s.y <= l.y1 + l.hl * 0.4)).map((s) => s.y0)];
  const barriere = (ya, yb) => barrieres.some((y) => y > ya - 2 && y < yb + 2);
  const tol = larg * 0.05;
  for (let i = 0; i < rangees.length;) {
    const r = rangees[i];
    if (r.items.length >= 2) {
      // Colonnes candidates : les intervalles de cette rangée.
      const cols = r.items.map((it) => ({ x0: it.x0, x1: it.x1 }));
      const memes = [r]; let j = i + 1;
      const correspond = (rr) => rr.items.length <= cols.length && rr.items.every((it) => {
        const k = cols.findIndex((c) => it.x0 >= c.x0 - tol && it.x0 <= c.x1 && it.x1 <= (cols[cols.indexOf(c) + 1]?.x0 ?? X1 + tol) + tol / 2);
        return k >= 0;
      });
      while (j < rangees.length && correspond(rangees[j]) && rangees[j].y0 - rangees[j - 1].y1 < corps * (rangees[j].items.length >= 2 ? 1.6 : 0.7) && !barriere(rangees[j - 1].y1, rangees[j].y0) && (rangees[j].items.length >= 2 || memes.filter((m) => m.items.length >= 2).length >= 2)) {
        memes.push(rangees[j]);
        rangees[j].items.forEach((it) => { const c = cols.find((c) => it.x0 >= c.x0 - tol && it.x0 <= c.x1); if (c) { c.x0 = Math.min(c.x0, it.x0); c.x1 = Math.max(c.x1, it.x1); } });
        j++;
      }
      const multi = memes.filter((m) => m.items.length >= 2).length;
      const colonnes = cols.map(() => []);
      for (const m of memes) for (const it of m.items) {
        let k = cols.findIndex((c) => it.x0 >= c.x0 - tol && it.x0 <= c.x1); if (k < 0) k = 0;
        colonnes[k].push(it);
      }
      // Vraies colonnes : chacune a au moins deux lignes (sinon ce sont des morceaux d'une ligne mal lue).
      if (multi >= 2 && colonnes.every((c) => c.length >= 2)) {
        blocs.push({ genre: "colonnes", y0: memes[0].y0, y1: memes[memes.length - 1].y1, colonnes: colonnes.map((c, k) => ({ items: c, x0: cols[k].x0, x1: cols[k].x1 })) });
        i = j; continue;
      }
      // « Prénom : …… Date : …… » : quelques mots de chaque côté. Une longue ligne coupée par un trou de lecture reste une ligne.
      if (r.items.every((it) => it.mots.filter((m) => !m.blanc).length <= 6)) {
        blocs.push({ genre: "deux", y0: r.y0, y1: r.y1, items: r.items });
        i++; continue;
      }
      const mots = r.items.flatMap((it) => it.mots).sort((a, b) => a.x0 - b.x0);
      r.items = [{ ...boite(mots), hl: Math.min(...r.items.map((it) => it.hl)), mots }];
    }
    // Rangées simples consécutives : un flux de texte.
    const flux = blocs[blocs.length - 1]?.genre === "flux" && blocs[blocs.length - 1].fin === i - 1 && !barriere(rangees[i - 1].y1, r.y0) ? blocs[blocs.length - 1] : null;
    if (flux) { flux.items.push(r.items[0]); flux.y1 = r.y1; flux.fin = i; } else blocs.push({ genre: "flux", y0: r.y0, y1: r.y1, items: [r.items[0]], fin: i });
    i++;
  }
  for (const t of A.tableaux) blocs.push({ genre: "tableau", y0: t.y0, y1: t.y1, t });
  for (const c of cadres) blocs.push({ genre: "cadre", y0: c.y0, y1: c.y1, c, items: c.items.sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0) });
  for (const f of figures) blocs.push({ genre: "figure", y0: f.y0, y1: f.y1, f });
  // Lignes de réponse : morceaux d'une même ligne recollés (pointillés pâles, trous), puis lignes qui se suivent regroupées.
  lignesReponse.sort((a, b) => a.x0 - b.x0);
  const lr = [];
  for (const s of lignesReponse) {
    const p = lr.find((q) => Math.abs(q.y - s.y) < corps * 0.3);
    if (p) { p.x0 = Math.min(p.x0, s.x0); p.x1 = Math.max(p.x1, s.x1); p.y0 = Math.min(p.y0, s.y0); p.y1 = Math.max(p.y1, s.y1); p.pointille = p.pointille && s.pointille; }
    else lr.push({ ...s });
  }
  lr.sort((a, b) => a.y - b.y);
  for (const s of lr) {
    const b = blocs.find((b) => b.genre === "lignes" && s.y - b.y1 < corps * 3 && Math.abs(b.x0 - s.x0) < larg * 0.1);
    if (b) { b.n++; b.y1 = s.y1; } else blocs.push({ genre: "lignes", y0: s.y0, y1: s.y1, x0: s.x0, x1: s.x1, n: 1, pointille: !!s.pointille });
  }
  blocs.sort((a, b) => a.y0 - b.y0);

  // 7. Rendu HTML.
  let doutes = 0;
  const motHTML = (m) => {
    if (m.blanc) {
      const n = m.blanc === "pointille" ? Math.max(4, Math.min(90, Math.round(m.lon / (m.hl || corps) / 0.27))) : Math.max(3, Math.min(60, Math.round(m.lon / (m.hl || corps) / 0.5)));
      return `<span class="sc-blanc">${(m.blanc === "pointille" ? "." : "_").repeat(n)}</span>`;
    }
    let t = esc(CORRECTIONS[m.t] ?? m.t);
    if (m.conf < SEUIL_DOUTE && /[\p{L}\p{N}]/u.test(m.t)) { doutes++; t = `<span class="sc-doute" data-zone="${page},${Math.round(m.x0)},${Math.round(m.y0)},${Math.round(m.x1)},${Math.round(m.y1)}">${t}</span>`; }
    if (m.souligne) t = `<u>${t}</u>`;
    return t;
  };
  // Mots → HTML avec le gras regroupé.
  // Mots → HTML : suites de mots de même style (gras, couleur) regroupées.
  const motsHTML = (ms, sansCouleur = false) => {
    const runs = [];
    for (const m of ms) {
      const g = !!m.gras && !m.blanc, c = sansCouleur || m.blanc ? null : m.coul || null, r = runs[runs.length - 1];
      if (r && r.g === g && r.c === c) r.ms.push(m); else runs.push({ g, c, ms: [m] });
    }
    return runs.map((r) => {
      let t = r.ms.map(motHTML).join(" ");
      if (r.g) t = `<b>${t}</b>`;
      if (r.c) t = `<span style="color:${r.c}">${t}</span>`;
      return t;
    }).join(" ");
  };
  // Lignes d'un paragraphe → mots, avec les coupures de mots en fin de ligne recollées.
  const joindre = (ls) => {
    const ms = [];
    ls.forEach((l, i) => {
      const mots = l.mots.map((m) => ({ ...m }));
      if (i && ms.length) {
        const der = ms[ms.length - 1], prem = mots[0];
        if (der && prem && !der.blanc && !prem.blanc && /\p{L}-$/u.test(der.t) && /^\p{Ll}/u.test(prem.t)) { der.t = der.t.slice(0, -1) + prem.t; der.conf = Math.min(der.conf, prem.conf); der.x1 = Math.max(der.x1, prem.x1); mots.shift(); }
        else if (der && prem && der.t === "-" && /^\p{L}/u.test(prem.t)) { ms.pop(); prem.t = "-" + prem.t; }
      }
      ms.push(...mots);
    });
    return ms;
  };
  const alignement = (ls, c0, c1) => {
    const L = c1 - c0;
    const centre = ls.every((l) => { const g = l.x0 - c0, d = c1 - l.x1; return g > L * 0.06 && Math.abs(g - d) < L * 0.07; });
    if (centre) return "center";
    if (ls.every((l) => c1 - l.x1 < L * 0.03 && l.x0 - c0 > L * 0.3)) return "right";
    return "";
  };

  // Paragraphes d'une suite de lignes (une colonne) ; c0-c1 = bornes de la colonne.
  const paragraphes = (its, c0, c1) => {
    const ps = [];
    for (const it of its) {
      const mk = marqueur(it), p = ps[ps.length - 1], prev = p?.lignes[p.lignes.length - 1];
      let nouveau = !p || !!mk;
      if (!nouveau) {
        const ecart = it.y0 - prev.y1, tailleChange = Math.abs(it.hl - prev.hl) > Math.max(it.hl, prev.hl) * 0.22;
        const prevCourte = prev.x1 < c1 - (c1 - c0) * 0.15 && /[.!?:»]$/.test(prev.mots[prev.mots.length - 1]?.t || "");
        const grasChange = prev.mots.every((m) => m.gras) !== it.mots.every((m) => m.gras);
        const retrait = p.marqueur ? Math.abs(it.x0 - p.texteX0) > corps * 1.2 && it.x0 < p.texteX0 - corps * 0.8 : Math.abs(it.x0 - prev.x0) > corps * 1.2 && p.lignes.length > 1;
        // Suite de très courtes lignes (nombres, mots d'une liste sans puces) : une par ligne, pas un paragraphe.
        const courtes = prev.mots.length <= 2 && it.mots.length <= 2 && !/\p{L}-$/u.test(prev.mots[prev.mots.length - 1]?.t || "");
        nouveau = ecart > Math.min(it.hl, prev.hl) * 0.75 || tailleChange || prevCourte || grasChange || retrait || courtes || !!p.titre;
      }
      if (nouveau) {
        const np = { lignes: [it], marqueur: mk, texteX0: mk ? it.mots[1]?.x0 ?? it.x0 : it.x0, motMarqueur: mk ? it.mots[0] : null };
        if (mk) it.mots = it.mots.slice(1);
        ps.push(np);
      } else p.lignes.push(it);
      const q = ps[ps.length - 1];
      // Titre ? (décidé dès la première ligne, revu à la fin)
      q.hl = med(q.lignes.map((l) => l.hl));
    }
    for (const p of ps) {
      const ms = p.lignes.flatMap((l) => l.mots), txt = ms.map((m) => m.t).join(" ");
      const rapport = p.hl / corps, toutGras = ms.length && ms.filter((m) => m.gras).length >= ms.length * 0.8;
      const enCouleur = ms.length && ms.every((m) => m.coul && m.coul === ms[0].coul);
      // « 1) Calcule. » en gras, en couleur ou plus grand : c'est un titre d'exercice numéroté, pas une liste.
      if (p.marqueur?.genre === "ol" && p.lignes.length === 1 && txt.length <= 90 && (toutGras || enCouleur || rapport >= 1.15)) {
        p.lignes[0].mots.unshift(p.motMarqueur); p.marqueur = null; ms.unshift(p.motMarqueur);
        if (!toutGras && !enCouleur && rapport < 1.2) p.titre = 3;
        if (toutGras || enCouleur) p.titre = rapport >= 1.2 ? 2 : 3;
      }
      if (!p.marqueur && p.lignes.length <= 3 && rapport >= 1.55) p.titre = 1;
      else if (!p.marqueur && p.lignes.length <= 3 && rapport >= 1.2) p.titre = 2;
      else if (!p.marqueur && p.lignes.length <= 2 && txt.length <= 120 && (toutGras || /^(exercice|exo|ex\.?|activit[ée]|partie|le[çc]on|probl[èe]me|question|consigne|je retiens|r[ée]sum[ée]|rappel)\s*(n°\s*)?\d*\s*[:.\-–]/i.test(txt))) p.titre = 3;
      if (p.titre) {
        ms.forEach((m) => (m.gras = false)); // le style du titre suffit
        if (ms.length && ms.every((m) => m.coul && m.coul === ms[0].coul)) p.couleur = ms[0].coul;
      }
      p.align = alignement(p.lignes, c0, c1);
    }
    return ps;
  };
  const parasHTML = (ps) => {
    let out = "", liste = null;
    const fermer = () => { if (liste) { out += `</${liste.genre}>`; liste = null; } };
    for (const p of ps) {
      const contenu = motsHTML(joindre(p.lignes), !!p.couleur) || "<br>";
      const css = [p.align ? `text-align:${p.align}` : "", p.couleur ? `color:${p.couleur}` : ""].filter(Boolean).join(";");
      const st = css ? ` style="${css}"` : "";
      if (p.marqueur) {
        const mk = p.marqueur;
        if (!liste || liste.genre !== mk.genre || (mk.genre === "ol" && liste.type !== mk.type)) {
          fermer(); liste = mk;
          const start = mk.genre === "ol" && mk.type === "1" && +mk.n > 1 ? ` start="${+mk.n}"` : "";
          out += mk.genre === "ol" ? `<ol${mk.type !== "1" ? ` type="${mk.type}"` : ""}${start}>` : "<ul>";
        }
        out += `<li>${contenu}</li>`;
        continue;
      }
      fermer();
      out += p.titre ? `<h${p.titre}${st}>${contenu}</h${p.titre}>` : `<p${st}>${contenu}</p>`;
    }
    fermer();
    return out;
  };

  // Paragraphes de tout la page d'abord, pour harmoniser les niveaux de titre (« Exercice 1 », « Exercice 2 »… au même niveau).
  for (const b of blocs) {
    if (b.genre === "flux") b.paras = paragraphes(b.items, X0, X1);
    if (b.genre === "cadre") b.paras = paragraphes(b.items, b.c.x0 + corps * 0.3, b.c.x1 - corps * 0.3);
    if (b.genre === "colonnes") b.colonnes.forEach((c) => (c.paras = paragraphes(c.items, c.x0, c.x1)));
  }
  const titres = blocs.flatMap((b) => b.paras ?? b.colonnes?.flatMap((c) => c.paras) ?? []).filter((p) => p.titre);
  for (const t of titres) for (const u of titres) if (u.titre < t.titre && t.titre > 1 && Math.abs(u.hl - t.hl) <= Math.max(u.hl, t.hl) * 0.15) t.titre = Math.max(2, u.titre);
  if (!titres.some((t) => t.titre === 1) && titres.length) { const big = titres.reduce((a, b) => (b.hl > a.hl ? b : a)); if (big.hl >= corps * 1.4 && titres.filter((t) => t.hl >= big.hl * 0.9).length === 1) big.titre = 1; }

  let html = "";
  for (const b of blocs) {
    if (b.genre === "flux") html += parasHTML(b.paras);
    else if (b.genre === "cadre") html += `<div class="sc-encadre">${parasHTML(b.paras) || "<p><br></p>"}</div>`;
    else if (b.genre === "deux") {
      const [g, ...d] = b.items;
      const droite = d.map((it) => motsHTML(it.mots)).join(" ");
      html += d.length && b.items[b.items.length - 1].x1 > X1 - larg * 0.08 ? `<p class="sc-deux"><span>${motsHTML(g.mots)}</span><span>${droite}</span></p>` : `<p>${b.items.map((it) => motsHTML(it.mots)).join(" &nbsp; &nbsp; ")}</p>`;
    } else if (b.genre === "colonnes") {
      html += `<div class="sc-cols" style="--n:${b.colonnes.length}">${b.colonnes.map((c) => `<div class="sc-col">${parasHTML(c.paras) || "<p><br></p>"}</div>`).join("")}</div>`;
    } else if (b.genre === "tableau") {
      const t = b.t, pleines = (t.cellules[0] || []).filter((c) => c.mots.length), entete = pleines.length >= 2 && pleines.filter((c) => c.mots.every((m) => m.gras)).length >= pleines.length * 0.7 && (t.cellules[1] || []).every((c) => !c.mots.length || !c.mots.every((m) => m.gras));
      html += `<table class="sc-table"><tbody>${t.cellules.map((ligne, r) => `<tr>${ligne.map((c) => {
        const ms = c.mots.sort((a, b) => (Math.abs(a.y0 - b.y0) > (a.hl || corps) * 0.5 ? a.y0 - b.y0 : a.x0 - b.x0));
        const tag = r === 0 && entete ? "th" : "td";
        if (tag === "th") ms.forEach((m) => (m.gras = false));
        return `<${tag}${c.span > 1 ? ` colspan="${c.span}"` : ""}>${motsHTML(ms) || "<br>"}</${tag}>`;
      }).join("")}</tr>`).join("")}</tbody></table>`;
    } else if (b.genre === "figure") {
      const f = b.f, src = decouper?.(f);
      if (!src) continue;
      const pct = Math.max(12, Math.min(100, Math.round(((f.x1 - f.x0) / larg) * 100)));
      // À côté d'un texte (pas au milieu de la largeur) : flottante à droite ou à gauche.
      const cote = pct < 60 ? (f.x0 > X0 + larg * 0.45 ? "right" : f.x1 < X0 + larg * 0.55 ? "left" : "") : "";
      html += `<figure class="sc-fig${cote ? " sc-" + (cote === "right" ? "droite" : "gauche") : ""}" style="width:${pct}%"><img src="${src}" alt=""></figure>`;
    } else if (b.genre === "lignes") {
      html += Array.from({ length: b.n }, () => `<p class="sc-ligne${b.pointille ? " sc-pointille" : ""}"><br></p>`).join("");
    }
  }
  // Les figures flottantes passent avant le texte qu'elles bordent : déjà le cas (tri par le haut).
  return { html, doutes, figures: figures.length, tableaux: A.tableaux.length };
}
