// À imprimer (GS-CP) : apprendre à écrire les lettres et les nombres, une feuille par lettre ou par chiffre.
// - Lettre : modèle (cursive Marelle Baton par défaut, règles Dumont : capitales bâton en maternelle) avec le point
//   de départ et le sens du premier tracé, le geste graphique de la lettre à répéter (rond, boucle, pont, coupe…),
//   la lettre puis un mot illustré à repasser et à écrire seul, et la lettre à retrouver dans les autres écritures.
// - Nombre (0 à 9) : modèle avec point de départ, chiffres creux à repasser dedans, chiffres gris à repasser,
//   écrire seul, et colorier autant d'objets que le nombre.
// Mise en page commune avec imprimer-exos-mat.js (en-tête Prénom / Date, titre, consigne).
import { sansDeterminant } from "./data/imagier.js";
import { feuille, f2, W, LIGNE, ENCRE, melange, MOTS_TRACER, initiale, srcMot, TRAIT } from "./imprimer-exos-mat.js";
import { POLICE as PM, zoneLigne, taillePolice, enGraphie, corpsPourLargeur } from "./imprimer-mat.js";

const GRIS = "#c3c7de", VERT = "#2e9d4a", ROUGE = "#e5533d";
const LETTRES = "abcdefghijklmnopqrstuvwxyz".split("");
const CHIFFRES = "0123456789".split("");
const NOMS_NB = ["zéro", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf"];
const poids = (e) => (e === "cursive" ? 400 : 700);

// Mesure du tracé d'un texte (en mm pour une taille fs), sur la vraie police (chargée avant le rendu).
let ctxM = null;
function encre(t, e, fs) {
  try {
    ctxM ??= document.createElement("canvas").getContext("2d");
    ctxM.font = `${poids(e)} 100px ${PM[e]}`;
    const m = ctxM.measureText(t), k = fs / 100;
    return { g: m.actualBoundingBoxLeft * k, d: m.actualBoundingBoxRight * k, h: m.actualBoundingBoxAscent * k, b: m.actualBoundingBoxDescent * k, l: m.width * k };
  } catch { return { g: 0, d: fs * 0.6, h: fs * 0.7, b: 0, l: fs * 0.6 }; }
}

// Point de départ et sens du premier tracé. x : fraction de la largeur du tracé ; y : hauteur au-dessus de la ligne
// de base, en hauteurs de x (cursive) ou de chiffre ; a : direction en degrés (0 = vers la droite, 90 = vers le haut).
// Cursive (Dumont) : les lettres rondes partent du haut du rond vers la gauche, les autres de la ligne avec l'attaque.
const DEPARTS = {
  a: [0.6, 0.97, 180], c: [0.82, 0.8, 140], d: [0.55, 0.97, 180], g: [0.6, 0.97, 180], o: [0.48, 0.97, 180], q: [0.6, 0.97, 180],
  b: [0.02, 0.05, 55], e: [0.03, 0.15, 30], f: [0.04, 0.05, 55], h: [0.03, 0.05, 55], i: [0.03, 0.05, 55], j: [0.03, 0.05, 55],
  k: [0.03, 0.05, 55], l: [0.03, 0.05, 55], m: [0.02, 0.15, 65], n: [0.02, 0.15, 65], p: [0.03, 0.05, 55], r: [0.03, 0.05, 55],
  s: [0.03, 0.05, 55], t: [0.03, 0.05, 55], u: [0.03, 0.05, 55], v: [0.02, 0.55, 60], w: [0.02, 0.55, 60], x: [0.05, 0.75, 20],
  y: [0.02, 0.55, 60], z: [0.03, 0.6, 30],
  0: [0.5, 1, 180], 1: [0.12, 0.72, 45], 2: [0.1, 0.72, 70], 3: [0.12, 0.85, 40], 4: [0.62, 1, 240], 5: [0.25, 1, 270],
  6: [0.72, 1, 225], 7: [0.06, 1, 0], 8: [0.72, 0.85, 160], 9: [0.78, 0.78, 160],
};
// Rond vert au départ et petite flèche rouge à côté, dans le sens du tracé.
function depart(car, e, x, base, fs, xh) {
  const d = DEPARTS[car];
  if (!d) return "";
  const m = encre(car, e, fs), px = x - m.g + d[0] * (m.g + m.d), py = base - d[1] * xh;
  const a = (d[2] * Math.PI) / 180, ux = Math.cos(a), uy = -Math.sin(a);
  // La flèche est décalée sur le côté du tracé qui s'éloigne du centre de la lettre, pour ne pas couvrir l'encre.
  const cx = x - m.g + (m.g + m.d) / 2, cy = base - (/[0-9]/.test(car) ? m.h : xh) / 2; // centre de la zone de x
  let nx = -uy, ny = ux;
  if (nx * (cx - px) + ny * (cy - py) > 0) { nx = -nx; ny = -ny; }
  const r = Math.max(1.2, fs * 0.045), o = r * 3, L = Math.max(6, fs * 0.2);
  const sx = px + nx * o, sy = py + ny * o, ex = sx + ux * L, ey = sy + uy * L, t = Math.max(1.2, r * 1.1);
  return `<line x1="${f2(sx)}" y1="${f2(sy)}" x2="${f2(ex - ux * t)}" y2="${f2(ey - uy * t)}" stroke="${ROUGE}" stroke-width="${f2(r * 0.55)}" stroke-linecap="round"/>`
    + `<polygon points="${f2(ex)},${f2(ey)} ${f2(ex - ux * t * 1.6 + nx * t)},${f2(ey - uy * t * 1.6 + ny * t)} ${f2(ex - ux * t * 1.6 - nx * t)},${f2(ey - uy * t * 1.6 - ny * t)}" fill="${ROUGE}"/>`
    + `<circle cx="${f2(px)}" cy="${f2(py)}" r="${f2(r)}" fill="${VERT}" stroke="#fff" stroke-width="${f2(r * 0.25)}"/>`;
}

// ---------- Lignes d'écriture ----------
// Une ligne avec ses guides et une suite de morceaux [texte, ton] (modele, repasser, creux) espacés.
function ligne(morceaux, e, corps, xr, esc, { w = W, gap = 1 } = {}) {
  const z = zoneLigne(e, xr), haut = corps * z.haut, H = haut + corps * z.bas, y0 = haut;
  const L = (y, c, sw, d = "") => `<line x1="0" x2="${f2(w)}" y1="${f2(y)}" y2="${f2(y)}" stroke="${c}" stroke-width="${sw}"${d}/>`;
  let s = L(y0, "#7b8fd6", 0.35) + L(y0 - corps, "#c9d3f2", 0.25);
  if (e !== "capitales") s += L(y0 - corps * 2, "#e3e8f7", 0.2, ' stroke-dasharray="1 1"');
  if (e === "cursive") s += L(y0 - corps * 3, "#e3e8f7", 0.2, ' stroke-dasharray="1 1"');
  const fs = taillePolice(e, corps, xr);
  let x = 4;
  for (const [t, ton] of morceaux) {
    const g = enGraphie(t, e);
    if (ton !== "vide") {
      const st = ton === "creux" ? `fill="none" stroke="${ENCRE}" stroke-width="0.35"` : `fill="${ton === "modele" ? ENCRE : GRIS}"`;
      s += `<text x="${f2(x)}" y="${f2(y0)}" font-family="${PM[e]}" font-weight="${poids(e)}" font-size="${f2(fs)}" ${st}>${esc(g)}</text>`;
    }
    x += encre(g, e, fs).l + corps * gap;
  }
  return `<svg class="ae-ligne" viewBox="0 0 ${f2(w)} ${f2(H)}" width="${f2(w)}mm" height="${f2(H)}mm">${s}</svg>`;
}
const hLigne = (e, corps, xr) => { const z = zoneLigne(e, xr); return corps * (z.haut + z.bas); };
// Autant de répétitions que la ligne en contient.
function repetitions(t, e, corps, xr, gap, w = W) {
  const fs = taillePolice(e, corps, xr), l = encre(enGraphie(t, e), e, fs).l + corps * gap;
  return Math.max(1, Math.floor((w - 8) / l));
}

// ---------- Gestes graphiques ----------
// Famille de geste de chaque lettre cursive et de chaque capitale.
const GESTE_CUR = { a: "ronds", c: "ronds", d: "ronds", g: "ronds", o: "ronds", q: "ronds", b: "boucles", e: "boucles", f: "boucles", h: "boucles", k: "boucles", l: "boucles",
  m: "ponts", n: "ponts", p: "ponts", x: "ponts", i: "coupes", r: "coupes", s: "coupes", t: "coupes", u: "coupes", v: "coupes", w: "coupes", y: "coupes", j: "boucles-bas", z: "vagues" };
const GESTE_CAP = { E: "droits", F: "droits", H: "droits", I: "droits", L: "droits", T: "droits", A: "obliques", K: "obliques", M: "obliques", N: "obliques", V: "obliques", W: "obliques", X: "obliques", Y: "obliques", Z: "obliques",
  C: "ronds", G: "ronds", O: "ronds", Q: "ronds", S: "vagues", B: "ponts-droits", D: "ponts-droits", P: "ponts-droits", R: "ponts-droits", J: "coupes", U: "coupes" };
const NOM_GESTE = { ronds: "des ronds", boucles: "des boucles", "boucles-bas": "des boucles vers le bas", ponts: "des ponts", coupes: "des coupes", vagues: "des vagues", droits: "des traits droits", obliques: "des traits penchés", "ponts-droits": "des traits et des ponts" };
// Chemin d'une rangée de gestes entre x0 et x1, ligne de base b, hauteur h (hauteur de x).
function geste(k, x0, x1, b, h) {
  const w = h * 1.25, n = Math.max(2, Math.floor((x1 - x0) / w)), P = (v) => f2(v);
  let d = "";
  if (k === "ronds") {
    for (let i = 0; i < Math.floor((x1 - x0) / (h * 1.6)); i++) { const cx = x0 + h * 0.6 + i * h * 1.6, cy = b - h / 2, r = h / 2;
      d += `M${P(cx + r * 0.5)},${P(cy - r * 0.87)} A${P(r)},${P(r)} 0 1,0 ${P(cx + r * 0.51)},${P(cy - r * 0.86)} `; }
    return d;
  }
  if (k === "droits") { for (let x = x0 + 2; x < x1; x += h * 0.9) d += `M${P(x)},${P(b - h)} L${P(x)},${P(b)} `; return d; }
  if (k === "obliques") { for (let x = x0 + 2, i = 0; x + h * 0.6 < x1; x += h * 0.6, i++) d += i ? `L${P(x + h * 0.6)},${P(i % 2 ? b : b - h)} ` : `M${P(x)},${P(b)} L${P(x + h * 0.6)},${P(b - h)} `; return d; }
  d = `M${P(x0)},${P(k === "ponts" || k === "ponts-droits" ? b : k === "boucles-bas" ? b - h : b - h * (k === "vagues" ? 0.5 : 1))} `;
  for (let i = 0, x = x0; i < n; i++, x += w) {
    if (k === "coupes") d += `C${P(x + w * 0.05)},${P(b + h * 0.05)} ${P(x + w * 0.95)},${P(b + h * 0.05)} ${P(x + w)},${P(b - h)} `;
    else if (k === "ponts") d += `C${P(x + w * 0.05)},${P(b - h * 1.05)} ${P(x + w * 0.95)},${P(b - h * 1.05)} ${P(x + w)},${P(b)} `;
    else if (k === "ponts-droits") d += `L${P(x)},${P(b - h)} C${P(x + w * 0.9)},${P(b - h)} ${P(x + w * 0.9)},${P(b - h * 0.5)} ${P(x)},${P(b - h * 0.5)} M${P(x + w)},${P(b)} `;
    else if (k === "vagues") d += `C${P(x + w * 0.35)},${P(b - h * 1.1)} ${P(x + w * 0.65)},${P(b + h * 0.1)} ${P(x + w)},${P(b - h * 0.5)} `;
    else if (k === "boucles") d += `C${P(x + w * 0.55)},${P(b - h * 0.3)} ${P(x + w * 0.85)},${P(b - h * 2.6)} ${P(x + w * 0.55)},${P(b - h * 2.6)} C${P(x + w * 0.25)},${P(b - h * 2.6)} ${P(x + w * 0.4)},${P(b - h * 0.4)} ${P(x + w * 0.5)},${P(b)} C${P(x + w * 0.6)},${P(b + h * 0.1)} ${P(x + w * 0.85)},${P(b - h * 0.05)} ${P(x + w)},${P(b)} `;
    else if (k === "boucles-bas") d += `C${P(x + w * 0.5)},${P(b - h)} ${P(x + w * 0.6)},${P(b + h * 1.6)} ${P(x + w * 0.4)},${P(b + h * 1.6)} C${P(x + w * 0.2)},${P(b + h * 1.6)} ${P(x + w * 0.4)},${P(b)} ${P(x + w)},${P(b - h)} `;
  }
  return d;
}
function rangeeGeste(k, e, corps, xr) {
  const z = zoneLigne(e, xr), haut = corps * z.haut, H = haut + corps * z.bas, b = haut, h = e === "capitales" ? corps : corps * 1.1;
  const L = (y, c, sw, dd = "") => `<line x1="0" x2="${W}" y1="${f2(y)}" y2="${f2(y)}" stroke="${c}" stroke-width="${sw}"${dd}/>`;
  let s = L(b, "#7b8fd6", 0.35) + L(b - corps, "#c9d3f2", 0.25);
  if (e === "cursive") s += L(b - corps * 2, "#e3e8f7", 0.2, ' stroke-dasharray="1 1"') + L(b - corps * 3, "#e3e8f7", 0.2, ' stroke-dasharray="1 1"');
  // Le premier motif en modèle (trait plein), la suite en pointillés à repasser.
  const xm = 4 + h * 2.6;
  s += `<path d="${geste(k, 4, xm, b, h)}" fill="none" stroke="${ENCRE}" stroke-width="0.7" stroke-linecap="round" stroke-linejoin="round"/>`;
  s += `<path d="${geste(k, xm + h * 0.6, W - 4, b, h)}" fill="none" stroke="#9aa0bf" stroke-width="0.6" stroke-dasharray="0.4 1.3" stroke-linecap="round"/>`;
  s += `<circle cx="${f2(xm + h * 0.6)}" cy="${f2(k === "ponts" || k === "ponts-droits" || k === "obliques" ? b : k === "ronds" ? b - h * 0.93 : k === "droits" ? b - h : k === "boucles-bas" ? b - h : b - h * (k === "vagues" ? 0.5 : k === "boucles" ? 0 : 1))}" r="0.9" fill="${VERT}"/>`;
  return `<svg class="ae-ligne" viewBox="0 0 ${W} ${f2(H)}" width="${W}mm" height="${f2(H)}mm">${s}</svg>`;
}

// ---------- Fiche lettre ----------
const VOISINES = { a: "odqe", b: "dph", c: "eo", d: "bpq", e: "ca", f: "tl", g: "qpy", h: "nbk", i: "jlt", j: "igy", k: "hx", l: "itf", m: "nw", n: "muh", o: "ace", p: "qbd", q: "pdg", r: "nv", s: "zc", t: "fli", u: "nvw", v: "uwy", w: "vm", x: "kz", y: "vgj", z: "sx" };
const etape = (n, t) => `<div class="ae-etape"><span>${n}</span>${t}</div>`;

function ficheLettre(p, l, rnd, esc, xr) {
  const e = p.ecriture === "capitales" ? "capitales" : "cursive";
  const lt = e === "capitales" ? l.toUpperCase() : l;
  // Mots illustrés commençant par la lettre, ceux qui ont une image au trait d'abord.
  const ok = (m) => initiale(m) === l.toUpperCase();
  const vus = new Set(), tous = melange(MOTS_TRACER.filter(ok), rnd);
  const mots = [...tous.filter((m) => TRAIT.has(m.f)), ...tous.filter((m) => !TRAIT.has(m.f))].filter((m) => !vus.has(m.mot) && vus.add(m.mot));
  const mot = mots.find((m) => sansDeterminant(m.mot).length <= 7) ?? mots[0];
  const motT = mot ? sansDeterminant(mot.mot) : "";
  const corps = (h) => {
    let html = "";
    // En-tête : grand modèle avec départ et sens, les autres écritures, l'image et son mot.
    const hb = 44, bm = 52;
    const fsM = e === "cursive" ? 13 / xr : 90; // hauteur de x du modèle cursif : 13 mm au plus
    const m0 = encre(enGraphie(lt, e), e, fsM), echelle = Math.min(1, (hb - 12) / (m0.h + m0.b), (bm - 16) / (m0.g + m0.d));
    const fs = fsM * echelle, mm = encre(enGraphie(lt, e), e, fs), xh = e === "cursive" ? fs * xr : mm.h;
    const base = (hb - (mm.h + mm.b)) / 2 + mm.h, x = (bm - (mm.g + mm.d)) / 2 + mm.g;
    let s = `<rect x="0.3" y="0.3" width="${bm - 0.6}" height="${hb - 0.6}" rx="3" fill="none" stroke="#8e7cc3" stroke-width="1"/>`;
    s += `<text x="${f2(x)}" y="${f2(base)}" font-family="${PM[e]}" font-weight="${poids(e)}" font-size="${f2(fs)}" fill="${ENCRE}">${esc(enGraphie(lt, e))}</text>`;
    if (e === "cursive") s += depart(l, e, x, base, fs, xh);
    // Les autres écritures de la lettre.
    const autres = e === "cursive" ? [[l.toUpperCase(), "capitales", "capitale"], [l, "script", "script"]] : [[l, "script", "script"], [l, "cursive", "cursive"]];
    autres.forEach(([t, ee, nom], i) => {
      const cx = bm + 14 + i * 24, f = ee === "capitales" ? 15 : 16, mt = encre(enGraphie(t, ee), ee, f);
      s += `<text x="${f2(cx)}" y="${f2(hb / 2 + 5)}" text-anchor="middle" font-family="${PM[ee]}" font-weight="${poids(ee)}" font-size="${f}" fill="${ENCRE}">${esc(enGraphie(t, ee))}</text>`;
      s += `<text x="${f2(cx)}" y="${f2(hb / 2 + 13)}" text-anchor="middle" font-family="${PM.script}" font-size="3" fill="#8a86a3">${nom}</text>`;
      void mt;
    });
    if (mot) {
      const xi = W - 46;
      s += `<rect x="${xi}" y="0.3" width="45.7" height="${hb - 0.6}" rx="3" fill="none" stroke="${LIGNE}" stroke-width="0.4"/>`;
      s += `<image href="${srcMot(mot, { images: "trait" })}" x="${xi + 6}" y="2" width="33.7" height="${hb - 13}" preserveAspectRatio="xMidYMid meet"/>`;
      const fm = Math.min(e === "cursive" ? 8 : 6, (40 / Math.max(1, motT.length)) * (e === "cursive" ? 1.7 : 1.5));
      s += `<text x="${xi + 23}" y="${hb - 4}" text-anchor="middle" font-family="${PM[e]}" font-weight="${poids(e)}" font-size="${f2(fm)}" fill="${ENCRE}">${esc(enGraphie(motT, e))}</text>`;
    }
    html += `<svg class="ae-tete" viewBox="0 0 ${W} ${hb}" width="${W}mm" height="${hb}mm">${s}</svg>`;
    // Corps des lignes : 4 mm en cursive (Seyès agrandi), 8 mm en capitales ; réduit si la page manque de place.
    const c = e === "cursive" ? 5 : 9, hl = hLigne(e, c, xr);
    const k = GESTE_CUR[l] && e === "cursive" ? GESTE_CUR[l] : GESTE_CAP[l.toUpperCase()] ?? "coupes";
    html += etape(1, `Je m’entraîne à faire ${NOM_GESTE[k]}.`) + rangeeGeste(k, e, c, xr);
    const nr = repetitions(lt, e, c, xr, 2.2);
    html += etape(2, `Je repasse la lettre ${enGraphie(lt, e === "cursive" ? "script" : e)}.`) + ligne(Array(nr).fill([lt, "repasser"]), e, c, xr, esc, { gap: 2.2 });
    html += etape(3, "J’écris la lettre toute seule, à côté du modèle.") + ligne([[lt, "modele"]], e, c, xr, esc);
    if (motT) {
      const cm = Math.min(c, corpsPourLargeur(`${motT}  ${motT}`, e, W, xr));
      html += etape(4, "Je repasse le mot, puis je l’écris.") + ligne([[motT, "repasser"], [motT, "repasser"]], e, cm, xr, esc, { gap: 4 }) + ligne([[motT, "modele"]], e, cm, xr, esc);
    } else {
      // Pas de mot illustré : des syllabes (consonne + voyelle, voyelle après l, m, r ; « qu » pour q).
      const sy0 = l === "q" ? ["qua", "qui", "quo"] : "aeiouy".includes(l) ? ["l", "m", "r"].map((c0) => c0 + l) : ["a", "i", "o"].map((v) => l + v);
      const sy = sy0.map((t) => (e === "capitales" ? t.toUpperCase() : t));
      html += etape(4, "Je repasse les syllabes, puis je les écris.") + ligne(sy.map((t) => [t, "repasser"]), e, c, xr, esc, { gap: 3 }) + ligne(sy.map((t) => [t, "modele"]), e, c, xr, esc, { gap: 3 });
    }
    // Retrouver la lettre parmi d'autres, en capitales et en script.
    const vois = (VOISINES[l] ?? "aeiou").split("").filter((v) => v !== l);
    let cases = [l, l.toUpperCase(), l, l.toUpperCase()];
    while (cases.length < 10) { const v = vois[Math.floor(rnd() * vois.length)]; cases.push(rnd() < 0.5 ? v : v.toUpperCase()); }
    cases = melange(cases, rnd);
    const cw = W / 10;
    let r = "";
    cases.forEach((t, i) => {
      r += `<rect x="${f2(i * cw + 1)}" y="0.5" width="${f2(cw - 2)}" height="15" rx="2" fill="none" stroke="#c9c2dd" stroke-width="0.35"/>`;
      r += `<text x="${f2(i * cw + cw / 2)}" y="12" text-anchor="middle" font-family="${PM.script}" font-size="10" fill="${ENCRE}">${esc(t)}</text>`;
    });
    html += etape(5, `J’entoure toutes les lettres ${l.toUpperCase()} et ${l}.`) + `<svg class="ae-ligne" viewBox="0 0 ${W} 16" width="${W}mm" height="16mm">${r}</svg>`;
    void h; void hl;
    return `<div class="ae-fiche">${html}</div>`;
  };
  return { titre: p.titre?.trim() || `J’apprends à écrire la lettre ${l.toUpperCase()}`, consigne: e === "cursive" ? "Je commence au point vert et je suis la flèche." : "Je regarde le modèle, puis je repasse et j’écris.", ico: "pencil", corps };
}

// ---------- Fiche nombre ----------
function ficheNombre(p, n, rnd, esc, xr) {
  const e = "capitales", ch = String(n);
  const objets = MOTS_TRACER.filter((m) => TRAIT.has(m.f) && !/^(body|house)-/.test(m.f));
  const obj = objets[Math.floor(rnd() * objets.length)];
  const corps = () => {
    let html = "";
    const hb = 44, bm = 40, fs = 52 * (hb - 16) / encre("8", e, 52).h, mm = encre(ch, e, fs), base = (hb - mm.h) / 2 + mm.h, x = (bm - (mm.g + mm.d)) / 2 + mm.g;
    let s = `<rect x="0.3" y="0.3" width="${bm - 0.6}" height="${hb - 0.6}" rx="3" fill="none" stroke="#8e7cc3" stroke-width="1"/>`;
    s += `<text x="${f2(x)}" y="${f2(base)}" font-family="${PM[e]}" font-weight="700" font-size="${f2(fs)}" fill="${ENCRE}">${ch}</text>` + depart(ch, e, x, base, fs, mm.h);
    s += `<text x="${bm + 6}" y="11" font-family="${PM.cursive}" font-size="9" fill="${ENCRE}">${esc(NOMS_NB[n])}</text>`;
    // Le nombre en images (au trait, à colorier).
    if (n > 0 && obj) {
      const zone = W - bm - 8, t = Math.min(14, zone / n - 1.5);
      for (let i = 0; i < n; i++) s += `<image href="${srcMot(obj, { images: "trait" })}" x="${f2(bm + 6 + i * (t + 1.5))}" y="${f2(hb - t - 4)}" width="${f2(t)}" height="${f2(t)}" preserveAspectRatio="xMidYMid meet"/>`;
    } else s += `<rect x="${bm + 6}" y="${hb - 22}" width="30" height="18" rx="2" fill="none" stroke="${LIGNE}" stroke-width="0.4"/><text x="${bm + 40}" y="${hb - 10}" font-family="${PM.script}" font-size="4" fill="#8a86a3">La boîte est vide.</text>`;
    html += `<svg class="ae-tete" viewBox="0 0 ${W} ${hb}" width="${W}mm" height="${hb}mm">${s}</svg>`;
    // Chiffres creux, puis gris, puis plus petits, puis seul.
    const c1 = 17, c2 = 11, c3 = 7;
    html += etape(1, "Je repasse dans le chiffre, sans dépasser.") + ligne(Array(repetitions(ch, e, c1, xr, 1.2)).fill([ch, "creux"]), e, c1, xr, esc, { gap: 1.2 });
    html += etape(2, "Je repasse les chiffres gris.") + ligne([[ch, "modele"], ...Array(repetitions(ch, e, c2, xr, 1.6) - 1).fill([ch, "repasser"])], e, c2, xr, esc, { gap: 1.6 });
    html += etape(3, "Je continue la ligne.") + ligne([[ch, "modele"], [ch, "repasser"], [ch, "repasser"]], e, c3, xr, esc, { gap: 1.8 });
    html += etape(4, "J’écris le chiffre tout seul.") + ligne([[ch, "modele"]], e, c3, xr, esc) + ligne([], e, c3, xr, esc);
    if (n > 0 && obj) {
      const t = 15.5, cw = W / 10;
      let r = "";
      for (let i = 0; i < 10; i++) r += `<image href="${srcMot(obj, { images: "trait" })}" x="${f2(i * cw + (cw - t) / 2)}" y="0.5" width="${t}" height="${t}" preserveAspectRatio="xMidYMid meet"/>`;
      html += etape(5, `Je colorie ${n} ${n > 1 ? "objets" : "objet"}.`) + `<svg class="ae-ligne" viewBox="0 0 ${W} 16.5" width="${W}mm" height="16.5mm">${r}</svg>`;
    } else html += etape(5, "J’écris encore le chiffre.") + ligne([], e, c3, xr, esc);
    return `<div class="ae-fiche">${html}</div>`;
  };
  return { titre: p.titre?.trim() || `J’apprends à écrire le chiffre ${ch}`, consigne: "Je commence au point vert et je suis la flèche.", ico: "pencil", corps };
}

// ---------- Générateurs ----------
const choix = (p, liste) => {
  if (p.quoi !== "suite") return liste.includes(p.quoi) ? [p.quoi] : [liste[0]];
  const i = liste.indexOf(p.de), j = liste.indexOf(p.a);
  return liste.slice(Math.min(i, j) < 0 ? 0 : Math.min(i, j), (Math.max(i, j) < 0 ? liste.length - 1 : Math.max(i, j)) + 1);
};
export const GEN_ECRIRE = [
  {
    id: "mat-ecrire-lettres", nom: "Apprendre à écrire les lettres", couleur: "#ffe3ec", cat: "francais", niveaux: ["GS", "CP"], cursive: true, aleatoire: true,
    desc: "Une feuille par lettre : modèle avec le point de départ et le sens, geste à répéter, lettre et mot à repasser puis à écrire, lettre à retrouver",
    motsCles: "maternelle GS CP écriture apprendre à écrire lettre cursive capitales geste graphique ronds boucles ponts coupes sens du tracé point de départ repasser fichier d’écriture alphabet",
    params: [
      { key: "quoi", label: "Lettre", type: "select", options: [["suite", "Plusieurs lettres (une par feuille)"], ...LETTRES.map((l) => [l, `${l.toUpperCase()} ${l}`])], def: "a" },
      { key: "de", label: "De", type: "select", options: LETTRES.map((l) => [l, l.toUpperCase()]), def: "a", si: (p) => p.quoi === "suite" },
      { key: "a", label: "À", type: "select", options: LETTRES.map((l) => [l, l.toUpperCase()]), def: "z", si: (p) => p.quoi === "suite" },
      { key: "ecriture", label: "Écriture", type: "seg", options: [["cursive", "Cursive"], ["capitales", "Capitales"]], def: "cursive" },
      { key: "titre", label: "Titre (vide = « J’apprends à écrire la lettre … »)", type: "text", def: "" },
    ],
    change: (p, k) => k === "quoi",
    render(p, { esc, rnd, xRatio }) {
      return choix(p, LETTRES).map((l) => feuille([ficheLettre(p, l, rnd, esc, xRatio)], false, esc));
    },
  },
  {
    id: "mat-ecrire-nombres", nom: "Apprendre à écrire les chiffres", couleur: "#e3f6e8", cat: "maths", niveaux: ["MS", "GS", "CP"], cursive: true, aleatoire: true,
    desc: "Une feuille par chiffre de 0 à 9 : modèle avec le point de départ et le sens, chiffres creux et gris à repasser, écrire seul, colorier autant d’objets",
    motsCles: "maternelle GS CP écriture des chiffres nombres 0 1 2 3 4 5 6 7 8 9 apprendre à écrire sens du tracé point de départ repasser colorier quantité",
    params: [
      { key: "quoi", label: "Chiffre", type: "select", options: [["suite", "Plusieurs chiffres (un par feuille)"], ...CHIFFRES.map((c) => [c, c])], def: "1" },
      { key: "de", label: "De", type: "select", options: CHIFFRES.map((c) => [c, c]), def: "0", si: (p) => p.quoi === "suite" },
      { key: "a", label: "À", type: "select", options: CHIFFRES.map((c) => [c, c]), def: "9", si: (p) => p.quoi === "suite" },
      { key: "titre", label: "Titre (vide = « J’apprends à écrire le chiffre … »)", type: "text", def: "" },
    ],
    change: (p, k) => k === "quoi",
    render(p, { esc, rnd, xRatio }) {
      return choix(p, CHIFFRES).map((c) => feuille([ficheNombre(p, +c, rnd, esc, xRatio)], false, esc));
    },
  },
];
