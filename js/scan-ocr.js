// Numériser un document (v0.101) : reconnaissance du texte sur l'appareil, avec Tesseract 5 compilé en WebAssembly.
// Le moteur, les langues et la liste de mots sont servis par l'app (js/vendor) : aucune image ni aucun texte n'est envoyé ailleurs.
// Premier usage : ~4 Mo de moteur + ~1 à 3 Mo par langue + 0,8 Mo de mots français, gardés ensuite par le navigateur (hors ligne).
// La qualité passe avant la vitesse : la page est d'abord analysée (scan-page.js), puis chaque bloc est lu à part,
// agrandi à la taille où le moteur lit le mieux, en plusieurs passes si besoin ; les mots douteux sont relus seuls
// et départagés avec le dictionnaire.
import * as I from "./scan-image.js";
import { analyserMiseEnPage } from "./scan-page.js";

const BASE = new URL("./vendor/tesseract/", import.meta.url).href;
export const LANGUES = [["fra", "Français"], ["eng", "Anglais"], ["spa", "Espagnol"]];

let tessP = null, worker = null, workerLangs = "", file = Promise.resolve();
const tesseract = () => (tessP ??= import("./vendor/tesseract/tesseract.esm.min.js").then((m) => m.default).catch((e) => { tessP = null; throw e; }));

// Un seul moteur à la fois ; les demandes passent l'une après l'autre.
const enFile = (fn) => { const p = file.then(fn, fn); file = p.catch(() => {}); return p; };

let suivi = null; // fonction de progression de la tâche en cours
async function moteur(langs) {
  const T = await tesseract();
  if (worker && workerLangs === langs) return worker;
  if (worker) { await worker.reinitialize(langs, 1); workerLangs = langs; return worker; }
  worker = await T.createWorker(langs, 1, {
    workerPath: BASE + "worker.min.js", corePath: BASE + "core/", langPath: BASE + "lang", gzip: true,
    workerBlobURL: false, cacheMethod: "write",
    logger: (m) => suivi?.(m),
    errorHandler: (e) => console.warn("Tesseract", e),
  });
  workerLangs = langs;
  return worker;
}
export async function arreter() { const w = worker; worker = null; workerLangs = ""; await w?.terminate().catch(() => {}); }

// ---------- dictionnaire (français) ----------
let motsP = null;
export const dictionnaire = () => (motsP ??= (async () => {
  const r = await fetch(new URL("./vendor/mots-fr/mots.txt.gz", import.meta.url));
  if (!r.ok) throw new Error("mots");
  const txt = await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).text();
  return new Set(txt.split("\n"));
})().catch(() => { motsP = null; return null; }));
// Mot présent dans le dictionnaire (élisions « l' », « d' »… et ponctuation retirées). Nombres et sigles acceptés.
export function connu(dico, t) {
  if (!dico) return true;
  const m = t.toLowerCase().replace(/[’`]/g, "'").replace(/^[«"“(\[]+|[»"”)\],.;:!?…]+$/g, "");
  if (!m) return true;
  if (/^[\d\s.,:/%€$°+\-=×x()]+$/.test(m)) return true;
  if (/^(n°|n[o°]\.?|#)\d*$/.test(m) || /^#\d+$/.test(m)) return true; // « N° 51070 #02 »
  if (/^([a-z]\)|\d+\))?[\d\s.,:/%€$°+\-=×x÷()]+$/.test(m.replace(/=[^\d=]{1,3}$/, "="))) return true; // « c)58+27+14= » : calcul numéroté
  const sans = m.replace(/^(l|d|j|m|n|s|t|c|qu|jusqu|lorsqu|puisqu)'/, "");
  // Écriture inclusive des formulaires : « assuré(e) », « pensionné(e) », « intéressé(e)s ».
  const incl = sans.replace(/\((e|s|es|e\)s|ne|le)\)?$/, "").replace(/[()]/g, "");
  return dico.has(m) || dico.has(sans) || (incl !== sans && dico.has(incl)) || (/^[A-ZÉÈ]{2,}$/.test(t) && t.length <= 6);
}

// ---------- lecture d'une image ----------
const versCanvas = (G) => {
  const c = document.createElement("canvas"); c.width = G.w; c.height = G.h;
  const g = c.getContext("2d"), im = g.createImageData(G.w, G.h);
  for (let i = 0, o = 0; i < G.g.length; i++, o += 4) { im.data[o] = im.data[o + 1] = im.data[o + 2] = G.g[i]; im.data[o + 3] = 255; }
  g.putImageData(im, 0, 0);
  return c;
};
const agrandir = (c, s) => {
  if (Math.abs(s - 1) < 0.05) return c;
  const o = document.createElement("canvas"); o.width = Math.round(c.width * s); o.height = Math.round(c.height * s);
  const g = o.getContext("2d"); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high"; g.drawImage(c, 0, 0, o.width, o.height);
  return o;
};

// Lit un canvas ; psm : 3 = page, 4 = colonne, 6 = bloc, 7 = une ligne, 8 = un mot, 11 = texte épars.
// Les positions sont ramenées à la page : x / s + dx.
function lireCanvas(c, { langs = "fra", psm = 6, s = 1, dx = 0, dy = 0, progres = null } = {}) {
  return enFile(async () => {
    suivi = progres;
    try {
      const w = await moteur(langs);
      await w.setParameters({ tessedit_pageseg_mode: String(psm), preserve_interword_spaces: "1", user_defined_dpi: "300" });
      const r = await w.recognize(c, {}, { blocks: true, text: false });
      const P = (v, d) => v / s + d, lignes = [];
      (r.data.blocks || []).forEach((b, ib) => b.paragraphs.forEach((p, ip) => p.lines.forEach((l) => {
        const mots = l.words.filter((m) => m.text.trim()).map((m) => ({ t: m.text.trim(), conf: m.confidence, x0: P(m.bbox.x0, dx), y0: P(m.bbox.y0, dy), x1: P(m.bbox.x1, dx), y1: P(m.bbox.y1, dy) }));
        if (!mots.length) return;
        // Boîte de mot qui déborde sur les mots suivants (Tesseract étend parfois un mot à toute la ligne) : ramenée avant le suivant.
        mots.forEach((m, i) => { const n = mots[i + 1]; if (n && m.x1 > n.x0 && m.x0 < n.x0) m.x1 = Math.max(m.x0 + 1, n.x0 - 1); });
        lignes.push({ x0: P(l.bbox.x0, dx), y0: P(l.bbox.y0, dy), x1: P(l.bbox.x1, dx), y1: P(l.bbox.y1, dy), hl: (l.rowAttributes?.rowHeight || l.bbox.y1 - l.bbox.y0) / s, bloc: ib, para: `${ib}.${ip}`, mots });
      })));
      return lignes;
    } finally { suivi = null; }
  });
}
// Compatibilité : lecture d'un gris { w, h, g }.
export const lire = (G, o = {}) => lireCanvas(versCanvas(G), o);

// Note d'une lecture : confiance moyenne pondérée par la longueur, et part des mots connus du dictionnaire.
function note(lignes, dico) {
  let c = 0, n = 0, k = 0, t = 0;
  for (const l of lignes) for (const m of l.mots) {
    const L = Math.max(1, m.t.replace(/[^\p{L}\p{N}]/gu, "").length);
    c += m.conf * L; n += L;
    if (/\p{L}{2,}/u.test(m.t)) { t++; if (connu(dico, m.t)) k++; }
  }
  if (!n) return 0;
  return (c / n) * 0.6 + (t ? (k / t) * 100 : 70) * 0.4;
}

// Texte pâle (photo floue, gris clair) : l'encre la plus foncée du morceau est ramenée au noir.
function contraste(c) {
  const g = c.getContext("2d"), im = g.getImageData(0, 0, c.width, c.height), d = im.data, v = [];
  for (let i = 0; i < d.length; i += 4) if (d[i] < 235) v.push(d[i]);
  if (v.length < 20) return;
  v.sort((a, b) => a - b);
  const lo = v[Math.floor(v.length * 0.05)];
  if (lo < 60) return; // déjà assez noir
  const k = 255 / Math.max(1, 245 - lo);
  for (let i = 0; i < d.length; i += 4) { const x = Math.max(0, Math.min(255, (d[i] - lo) * k)); d[i] = d[i + 1] = d[i + 2] = x; }
  g.putImageData(im, 0, 0);
}

// Noir et blanc net (seuil d'Otsu) sur un morceau déjà agrandi : aide le moteur sur les lettres minuscules et floues.
function binariser(c) {
  const o = document.createElement("canvas"); o.width = c.width; o.height = c.height;
  const g = o.getContext("2d"); g.drawImage(c, 0, 0);
  const im = g.getImageData(0, 0, o.width, o.height), d = im.data, hist = new Uint32Array(256);
  for (let i = 0; i < d.length; i += 4) hist[d[i]]++;
  const n = d.length / 4; let sum = 0; for (let t = 0; t < 256; t++) sum += t * hist[t];
  let sB = 0, wB = 0, best = 0, seuil = 128;
  for (let t = 0; t < 256; t++) { wB += hist[t]; if (!wB) continue; const wF = n - wB; if (!wF) break; sB += t * hist[t]; const mB = sB / wB, mF = (sum - sB) / wF, v = wB * wF * (mB - mF) ** 2; if (v > best) { best = v; seuil = t; } }
  for (let i = 0; i < d.length; i += 4) { const v = d[i] <= seuil ? 0 : 255; d[i] = d[i + 1] = d[i + 2] = v; }
  g.putImageData(im, 0, 0);
  return o;
}

// ---------- analyse complète d'une page ----------
const med = (a) => { if (!a.length) return 0; const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const CIBLE = 30; // hauteur de lettre visée (pixels) pour la lecture

// propre = résultat de I.nettoyer. Renvoie l'arbre de la page, dont chaque bloc porte ses lignes lues.
export async function analyserPage(propre, { langs = "fra", progres = null } = {}) {
  const { w, h } = propre.norm, encre = propre.encre;
  const etape = (t, p) => progres?.({ etape: t, p });
  etape("Analyse de la mise en page", 0.02);
  const L = analyserMiseEnPage(propre);
  const dico = /fra/.test(langs) ? await dictionnaire() : null;
  // Gris pour la lecture : l'encre qui n'est pas du texte (décor, cadres, dessins) et les traits sont effacés.
  const g = new Uint8Array(propre.norm.g);
  for (let i = 0; i < g.length; i++) if (encre[i] && !L.texte[i]) g[i] = 255;
  // Pointillés effacés aussi (« Nom : ...... » se lit mieux), sauf s'ils traversent des lettres (faux pointillé sur un mot).
  const surLettres = (s) => L.lettres.some((c) => c.bh >= L.th * 0.6 && c.x1 > s.x0 && c.x0 < s.x1 && c.y1 > s.y0 - 2 && c.y0 < s.y1 + 2);
  const GT = I.effacer(I.effacer({ w, h, g }, L.traits.filter((s) => !s.pointille), 2), L.traits.filter((s) => s.pointille && !surLettres(s)), 1);
  const GTc = versCanvas(GT);

  // Blocs dans l'ordre de lecture.
  const feuilles = [];
  const parcourir = (n) => { if (!n) return; if (n.genre === "bloc" || n.genre === "tableau" || n.genre === "bandeau") feuilles.push(n); (n.enfants || []).forEach(parcourir); if (n.contenu) parcourir(n.contenu); };
  parcourir(L.arbre);
  etape("Préparation du moteur de lecture", 0.05);
  await moteur(langs);

  const lettres = (r) => {
    const hs = [];
    for (const c of L.lettres) if (c.x0 >= r.x0 - 2 && c.x1 <= r.x1 + 2 && c.y0 >= r.y0 - 2 && c.y1 <= r.y1 + 2) hs.push(c.bh);
    return hs.length >= 3 ? med(hs) : L.th;
  };
  const decoupe = (src, r, m) => {
    const x0 = Math.max(0, Math.floor(r.x0 - m)), y0 = Math.max(0, Math.floor(r.y0 - m)), x1 = Math.min(w, Math.ceil(r.x1 + m)), y1 = Math.min(h, Math.ceil(r.y1 + m));
    const c = document.createElement("canvas"); c.width = x1 - x0; c.height = y1 - y0;
    c.getContext("2d").drawImage(src, x0, y0, c.width, c.height, 0, 0, c.width, c.height);
    contraste(c);
    return { c, x0, y0 };
  };

  // Part de l'encre de texte d'un bloc qui tombe dans une boîte de mot.
  const couverture = (lignes, b) => {
    const bx = lignes.flatMap((l) => l.mots).map((m) => ({ x0: m.x0 - 3, y0: m.y0 - 3, x1: m.x1 + 3, y1: m.y1 + 3 }));
    let n = 0, k = 0;
    for (let y = Math.max(0, b.y0 | 0); y < Math.min(h, b.y1); y += 2) for (let x = Math.max(0, b.x0 | 0); x < Math.min(w, b.x1); x += 2) {
      if (!L.texte[y * w + x] || GT.g[y * w + x] === 255) continue;
      n++; if (bx.some((r) => x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1)) k++;
    }
    return n ? k / n : 1;
  };
  let fait = 0;
  for (const b of feuilles) {
    etape("Lecture du texte", 0.08 + (fait++ / Math.max(1, feuilles.length)) * 0.72);
    if (b.genre === "tableau") { b.cellules = await lireTableau(b, L, propre, langs, dico); continue; }
    const thb = lettres(b);
    if (b.genre === "bandeau") {
      // Texte clair sur fond de couleur : image inversée.
      const N = negatif(propre, b);
      b.src = versCanvas(N);
      // Lecture resserrée sur le texte du bandeau (un large bandeau presque vide gêne le moteur).
      let tx0 = Infinity, tx1 = -1, ty0 = Infinity, ty1 = -1;
      for (let y = Math.max(0, b.y0 | 0); y < Math.min(h, b.y1); y++) for (let x = Math.max(0, b.x0 | 0); x < Math.min(w, b.x1); x++) if (N.g[y * w + x] < 128) { if (x < tx0) tx0 = x; if (x > tx1) tx1 = x; if (y < ty0) ty0 = y; if (y > ty1) ty1 = y; }
      const zt = tx1 > tx0 ? { x0: tx0, y0: ty0, x1: tx1 + 1, y1: ty1 + 1 } : b;
      const { c, x0, y0 } = decoupe(b.src, zt, Math.max(6, (zt.y1 - zt.y0) * 0.4)), s = Math.min(4, Math.max(1, CIBLE / Math.max(8, (zt.y1 - zt.y0) * 0.75)));
      let best = null;
      for (const [psm, sc] of [[6, s], [7, s], [6, Math.min(5, s * 1.5)]]) {
        const r = await lireCanvas(agrandir(c, sc), { langs, psm, s: sc, dx: x0, dy: y0 }), q = note(r, dico);
        if (!best || q > best.q + 1) best = { r, q };
        if (best.q >= 85) break;
      }
      b.lignes = best.r; b.note = best.q;
      continue;
    }
    const { c, x0, y0 } = decoupe(GTc, b, Math.max(6, thb * 0.6));
    const s = Math.min(4, Math.max(1, CIBLE / thb)), uneLigne = b.y1 - b.y0 < thb * 2.3;
    // Note d'une lecture = qualité des mots lus × part de l'encre du bloc couverte par des mots (un mot sauté se voit).
    const essai = async (psm, sc, bin = false) => { const r = await lireCanvas(bin ? binariser(agrandir(c, sc)) : agrandir(c, sc), { langs, psm, s: sc, dx: x0, dy: y0 }); const cv = couverture(r, b); return { r, cv, n: note(r, dico) * (0.4 + 0.6 * cv), q: note(r, dico) }; };
    let best = await essai(uneLigne ? 7 : 6, s);
    const autres = uneLigne ? [[6, s], [7, Math.min(5, s * 1.4)], [8, s]] : [[4, Math.min(5, s * 1.4)], [11, s], [6, Math.min(5, s * 1.8)]];
    // Très petit texte : passes de plus, plus grandes et en noir et blanc net (le temps n'est pas compté).
    if (thb < 11) autres.push(...(uneLigne ? [[7, Math.min(6, s * 1.5), true], [6, Math.min(6, s * 1.5)]] : [[6, Math.min(6, s * 1.5), true], [4, Math.min(6, s * 1.5)], [6, s, true]]));
    for (const [psm, sc, bin] of autres) {
      if (best.q >= 85 && best.cv >= 0.93) break;
      const alt = await essai(psm, sc, bin);
      if (alt.n > best.n + 1) best = alt;
    }
    b.lignes = best.r; b.note = best.q; b.couv = best.cv; b.th = thb;
  }

  // Mots douteux relus seuls, plus grands ; le dictionnaire départage.
  etape("Relecture des mots douteux", 0.82);
  const douteux = [];
  for (const b of feuilles) for (const l of b.lignes || []) for (const m of l.mots) if (/\p{L}{3,}/u.test(m.t) && (m.conf < 70 || !connu(dico, m.t))) douteux.push({ m, b });
  for (const [i, { m, b }] of douteux.slice(0, 160).entries()) {
    if (i % 8 === 0) etape("Relecture des mots douteux", 0.82 + (i / Math.min(160, douteux.length)) * 0.13);
    const hh = m.y1 - m.y0, { c, x0, y0 } = decoupe(b.src || GTc, m, Math.max(4, hh * 0.35)), s = Math.min(5, Math.max(1.5, (CIBLE * 1.3) / Math.max(8, hh * 0.75)));
    const r = await lireCanvas(agrandir(c, s), { langs, psm: 8, s, dx: x0, dy: y0 });
    const n = r.flatMap((l) => l.mots);
    if (n.length !== 1) continue;
    const t = n[0].t, ok = connu(dico, t), avant = connu(dico, m.t);
    if ((ok && !avant) || (ok === avant && n[0].conf > m.conf + 15)) { m.t = t; m.conf = Math.max(m.conf, ok ? Math.max(n[0].conf, 75) : n[0].conf); m.relu = true; }
    else if (avant && ok && t === m.t) m.conf = Math.max(m.conf, n[0].conf);
  }
  if (dico) for (const b of feuilles) for (const l of b.lignes || []) for (const m of l.mots) m.connu = connu(dico, m.t);

  etape("Mise en page", 0.96);
  return { w, h, th: L.th, arbre: L.arbre, traits: L.traits, cases: L.cases, cadres: L.cadres, deco: L.deco, texte: L.texte, dico: !!dico, gris: GT };
}

// Bandeau : gris inversé (le texte clair devient sombre).
export function negatif(propre, r) {
  const { w, h } = propre.norm, d = propre.img.d, encre = propre.encre, g = new Uint8Array(w * h).fill(255);
  const X0 = Math.max(0, r.x0 | 0), X1 = Math.min(w, Math.ceil(r.x1)), Y0 = Math.max(0, r.y0 | 0), Y1 = Math.min(h, Math.ceil(r.y1));
  // Couleur du fond du bandeau : médiane des pixels d'encre (le texte clair n'est pas de l'encre), prise par tranches
  // de colonnes larges de quelques hauteurs de bandeau : un bandeau en dégradé change de couleur d'un bout à l'autre.
  const md = (a) => { a.sort((u, v) => u - v); return a[a.length >> 1] || 0; };
  const hb = Y1 - Y0, pas = Math.max(8, hb), demi = Math.max(hb * 2, 24), fonds = [];
  for (let cx = X0; cx < X1 + pas; cx += pas) {
    const R = [], G = [], B = [], a = Math.max(X0, cx - demi), b = Math.min(X1, cx + demi);
    for (let y = Y0; y < Y1; y += 2) for (let x = a; x < b; x += 2) { const i = y * w + x; if (!encre[i]) continue; R.push(d[i * 4]); G.push(d[i * 4 + 1]); B.push(d[i * 4 + 2]); }
    fonds.push(R.length >= 20 ? [md(R), md(G), md(B)] : null);
  }
  for (let k = 0; k < fonds.length; k++) if (!fonds[k]) fonds[k] = fonds.slice(0, k).reverse().find(Boolean) || fonds.slice(k).find(Boolean) || [0, 0, 0];
  // Texte = ce qui s'éloigne de la couleur du fond ; étiré pour que le texte devienne noir sur blanc.
  const dist = new Float32Array((X1 - X0) * (Y1 - Y0)), tri = [];
  for (let y = Y0, k = 0; y < Y1; y++) for (let x = X0; x < X1; x++, k++) {
    const t = (x - X0) / pas, j = Math.min(fonds.length - 2, Math.floor(t)), f = Math.min(1, t - j), A = fonds[j], Bf = fonds[j + 1] || A;
    const i = (y * w + x) * 4; dist[k] = Math.hypot(d[i] - (A[0] + (Bf[0] - A[0]) * f), d[i + 1] - (A[1] + (Bf[1] - A[1]) * f), d[i + 2] - (A[2] + (Bf[2] - A[2]) * f));
    if ((x + y) % 5 === 0) tri.push(dist[k]);
  }
  tri.sort((u, v) => u - v);
  const lo = tri[Math.floor(tri.length * 0.5)] || 0, hi = Math.max(lo + 20, tri[Math.floor(tri.length * 0.97)] || 255);
  for (let y = Y0, k = 0; y < Y1; y++) for (let x = X0; x < X1; x++, k++) g[y * w + x] = 255 - Math.max(0, Math.min(255, ((dist[k] - lo) / (hi - lo)) * 255));
  // Filet ou bord du bandeau (rangée ou colonne foncée presque d'un bout à l'autre) : effacé, ce n'est pas du texte.
  for (let y = Y0; y < Y1; y++) { let n = 0; for (let x = X0; x < X1; x++) if (g[y * w + x] < 200) n++; if (n > (X1 - X0) * 0.6) g.fill(255, y * w + X0, y * w + X1); }
  for (let x = X0; x < X1; x++) {
    if (x - X0 > (Y1 - Y0) * 1.5 && X1 - x > (Y1 - Y0) * 1.5) continue; // aux bouts seulement : un « l » est aussi haut que le bandeau étroit
    let n = 0; for (let y = Y0; y < Y1; y++) if (g[y * w + x] < 200) n++; if (n > (Y1 - Y0) * 0.8) for (let y = Y0; y < Y1; y++) g[y * w + x] = 255;
  }
  // Taches collées aux bouts du bandeau (dégradé, ombre, coin arrondi) ou poussière : effacées, une lettre n'y touche pas.
  const bw = X1 - X0, bh = Y1 - Y0, m = new Uint8Array(bw * bh);
  // (rangées du haut et du bas laissées hors masque : un reste de ligne voisine y relierait toutes les lettres au bord)
  for (let y = 2; y < bh - 2; y++) for (let x = 0; x < bw; x++) m[y * bw + x] = g[(Y0 + y) * w + X0 + x] < 140 ? 1 : 0;
  const { lab, comps } = I.composantes(m, bw, bh), jeter = new Set();
  for (const c of comps) if (c.x0 <= 1 || c.x1 >= bw - 2 || c.aire < 4 || (c.y0 <= 1 && c.y1 >= bh - 2 && c.x1 - c.x0 > bh * 2)) jeter.add(c.id);
  // Petits points loin de toute lettre (reste d'une ligne de texte voisine, grain) : pas des accents ni des points.
  const hauts = comps.filter((c) => !jeter.has(c.id) && c.y1 - c.y0 + 1 >= bh * 0.3);
  for (const c of comps) if (!jeter.has(c.id) && c.y1 - c.y0 + 1 < bh * 0.3 && !hauts.some((o) => c.x1 >= o.x0 - bh * 0.4 && c.x0 <= o.x1 + bh * 0.4)) jeter.add(c.id);
  if (jeter.size) for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) if (jeter.has(lab[y * bw + x])) {
    const i = (Y0 + y) * w + X0 + x; g[i] = 255;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < bw && yy < bh && !m[yy * bw + xx]) g[(Y0 + yy) * w + X0 + xx] = 255; } // halo gris
  }
  // Hors de l'étendue des lettres gardées (à une hauteur de bandeau près) : blanc ; voile gris léger : blanc.
  const lettresB = comps.filter((c) => !jeter.has(c.id) && c.y1 - c.y0 + 1 >= bh * 0.3);
  if (lettresB.length) {
    const a = Math.max(0, Math.min(...lettresB.map((c) => c.x0)) - bh), b = Math.min(bw, Math.max(...lettresB.map((c) => c.x1)) + bh);
    for (let y = Y0; y < Y1; y++) { g.fill(255, y * w + X0, y * w + X0 + a); g.fill(255, y * w + X0 + b, y * w + X1); }
  }
  // Tout ce qui n'est pas une lettre gardée (ni son liseré d'un pixel) : blanc.
  const garde = new Uint8Array(bw * bh);
  for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) { const id = lab[y * bw + x], e = y === 2 || y === bh - 3 ? 2 : 1; if (id && !jeter.has(id)) for (let dy = -e; dy <= e; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < bw && yy < bh) garde[yy * bw + xx] = 1; } }
  for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) if (!garde[y * bw + x]) g[(Y0 + y) * w + X0 + x] = 255;
  return { w, h, g };
}

// Tableau : traits effacés, chaque mot va dans la case qui contient son centre ; case encrée restée vide relue seule.
async function lireTableau(t, L, propre, langs, dico = null) {
  const { w } = propre.norm, encre = propre.encre, T = L.bruts;
  const traitsTab = [...T.h, ...T.v, ...(T.vCourts || [])].filter((s) => s.x0 >= t.x0 - 4 && s.x1 <= t.x1 + 4 && s.y0 >= t.y0 - 4 && s.y1 <= t.y1 + 4);
  const sans = I.effacer(propre.norm, traitsTab, 3), zone = I.decouperGris(sans, t, 2);
  const hs = L.lettres.filter((c) => c.x0 >= t.x0 && c.x1 <= t.x1 && c.y0 >= t.y0 && c.y1 <= t.y1).map((c) => c.bh);
  const s = Math.min(4, Math.max(1, CIBLE / (hs.length >= 3 ? med(hs) : L.th)));
  const lt = await lireCanvas(agrandir(versCanvas(zone), s), { langs, psm: 11, s, dx: zone.x0, dy: zone.y0 });
  const cellules = t.t.cellules.map((ligne) => ligne.map((c) => ({ ...c, mots: [] })));
  for (const l of lt) for (const m of l.mots) {
    const cx = (m.x0 + m.x1) / 2, cy = (m.y0 + m.y1) / 2;
    const c = cellules.flat().find((c) => cx >= c.x0 && cx <= c.x1 && cy >= c.y0 && cy <= c.y1);
    if (c) c.mots.push({ ...m, hl: l.hl, ln: lt.indexOf(l) });
  }
  // Case de plusieurs lignes (liste numérotée, paragraphe) : relue seule en mode bloc, qui garde les numéros et l'ordre
  // des lignes mieux que la lecture éparse du tableau entier ; la meilleure des deux lectures est gardée.
  for (const c of cellules.flat()) {
    const lignesC = new Set(c.mots.map((m) => Math.round(m.y0 / Math.max(8, (m.hl || L.th) * 0.8)))).size;
    if (c.mots.length < 6 || lignesC < 2) continue;
    const zc = I.decouperGris(sans, { x0: c.x0 + 3, y0: c.y0 + 3, x1: c.x1 - 3, y1: c.y1 - 3 }, 0);
    const lc = await lireCanvas(agrandir(versCanvas(zc), s), { langs, psm: 6, s, dx: zc.x0, dy: zc.y0 });
    const mc = lc.flatMap((l, i) => l.mots.map((m) => ({ ...m, hl: l.hl, ln: 1e6 + i })));
    const nv = note(lc, dico), av = note([{ mots: c.mots }], dico), lettresN = (ms) => ms.reduce((a, m) => a + m.t.replace(/[^\p{L}\p{N}]/gu, "").length, 0);
    if (nv >= av - 2 && lettresN(mc) >= lettresN(c.mots) * 0.95) c.mots = mc;
  }
  for (const c of cellules.flat()) {
    if (c.mots.length) continue;
    const m = Math.max(4, (c.y1 - c.y0) * 0.12), r = { x0: c.x0 + m, y0: c.y0 + m, x1: c.x1 - m, y1: c.y1 - m };
    if (r.x1 - r.x0 < 8 || r.y1 - r.y0 < 8 || I.densite(encre, w, r) < 0.01) continue;
    const zc = I.decouperGris(sans, r, 6), sc = Math.min(4, Math.max(1, CIBLE / Math.max(8, (r.y1 - r.y0) * 0.5)));
    const lc = await lireCanvas(agrandir(versCanvas(zc), sc), { langs, psm: 7, s: sc, dx: zc.x0, dy: zc.y0 });
    for (const l of lc) for (const mo of l.mots) if (mo.conf >= 40) c.mots.push({ ...mo, hl: l.hl });
  }
  return cellules;
}
