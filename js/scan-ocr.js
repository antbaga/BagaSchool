// Numériser un document (v0.79) : reconnaissance du texte sur l'appareil, avec Tesseract 5 compilé en WebAssembly.
// Le moteur et les langues sont servis par l'app (js/vendor/tesseract) : aucune image ni aucun texte n'est envoyé ailleurs.
// Premier usage : ~4 Mo de moteur + ~1 à 3 Mo par langue, gardés ensuite par le navigateur (hors ligne).
import * as I from "./scan-image.js";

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

const versCanvas = (G) => {
  const c = document.createElement("canvas"); c.width = G.w; c.height = G.h;
  const g = c.getContext("2d"), im = g.createImageData(G.w, G.h);
  for (let i = 0, o = 0; i < G.g.length; i++, o += 4) { im.data[o] = im.data[o + 1] = im.data[o + 2] = G.g[i]; im.data[o + 3] = 255; }
  g.putImageData(im, 0, 0);
  return c;
};

// Lit un gris { w, h, g } ; psm : 3 = page entière (mise en page auto), 6 = bloc, 11 = texte épars.
// Renvoie les lignes : [{ x0, y0, x1, y1, hl (hauteur de ligne), bloc, para, mots: [{ t, x0, y0, x1, y1, conf }] }].
export function lire(G, { langs = "fra", psm = 3, dx = 0, dy = 0, progres = null } = {}) {
  return enFile(async () => {
    suivi = progres;
    try {
      const w = await moteur(langs);
      await w.setParameters({ tessedit_pageseg_mode: String(psm), preserve_interword_spaces: "1", user_defined_dpi: "300" });
      const r = await w.recognize(versCanvas(G), {}, { blocks: true, text: false });
      const lignes = [];
      (r.data.blocks || []).forEach((b, ib) => b.paragraphs.forEach((p, ip) => p.lines.forEach((l) => {
        const mots = l.words.filter((m) => m.text.trim()).map((m) => ({ t: m.text.trim(), conf: m.confidence, x0: m.bbox.x0 + dx, y0: m.bbox.y0 + dy, x1: m.bbox.x1 + dx, y1: m.bbox.y1 + dy }));
        if (!mots.length) return;
        lignes.push({ x0: l.bbox.x0 + dx, y0: l.bbox.y0 + dy, x1: l.bbox.x1 + dx, y1: l.bbox.y1 + dy, hl: l.rowAttributes?.rowHeight || l.bbox.y1 - l.bbox.y0, bloc: ib, para: `${ib}.${ip}`, mots });
      })));
      return lignes;
    } finally { suivi = null; }
  });
}

// Analyse complète d'une page déjà redressée et nettoyée.
// propre = résultat de I.nettoyer ; couleur = image affichée (RGBA) pour découper les illustrations.
// Renvoie les éléments bruts que scan-structure.js transforme en document.
export async function analyserPage(propre, { langs = "fra", progres = null } = {}) {
  const { w, h } = propre.norm, encre = propre.encre;
  const etape = (t, p) => progres?.({ etape: t, p });
  etape("Repérage des tableaux et des lignes", 0.02);
  const T = I.traits(encre, w, h), tb = I.tableaux(T, w, h);
  // Texte de la page sans les tableaux (lus à part, cellule par cellule) ni les lignes de réponse pleines.
  // Bords des encadrés : effacés aussi, leur texte est lu avec le reste de la page.
  const bordsCadres = [...T.h, ...T.v].filter((s) => tb.cadres.some((c) => s.x0 >= c.x0 - 4 && s.x1 <= c.x1 + 4 && s.y0 >= c.y0 - 4 && s.y1 <= c.y1 + 4));
  const sansTab = I.effacer(propre.norm, [...tb.tableaux, ...tb.restes, ...bordsCadres], 2);
  const lignes = await lire(sansTab, { langs, psm: 3, progres: (m) => m.status === "recognizing text" ? etape("Lecture du texte", 0.05 + m.progress * 0.75) : etape(libelle(m.status), 0.04) });
  // Tableaux : chaque tableau est lu à part, traits effacés, puis chaque mot va dans la cellule qui contient son centre.
  const tableaux = [];
  for (const [k, t] of tb.tableaux.entries()) {
    etape(`Lecture du tableau ${tb.tableaux.length > 1 ? k + 1 : ""}`.trim(), 0.8 + (k / tb.tableaux.length) * 0.12);
    const traitsTab = [...T.h, ...T.v].filter((s) => s.x0 >= t.x0 - 4 && s.x1 <= t.x1 + 4 && s.y0 >= t.y0 - 4 && s.y1 <= t.y1 + 4);
    const zone = I.decouperGris(I.effacer(propre.norm, traitsTab, 3), t, 2);
    const lt = await lire(zone, { langs, psm: 11, dx: zone.x0, dy: zone.y0 });
    const cellules = t.cellules.map((ligne) => ligne.map((c) => ({ ...c, mots: [] })));
    for (const l of lt) for (const m of l.mots) {
      const cx = (m.x0 + m.x1) / 2, cy = (m.y0 + m.y1) / 2;
      const c = cellules.flat().find((c) => cx >= c.x0 && cx <= c.x1 && cy >= c.y0 && cy <= c.y1);
      if (c) c.mots.push({ ...m, hl: l.hl });
    }
    // Cellule encrée mais restée vide (souvent un en-tête en gras) : relue seule, comme une ligne.
    for (const c of cellules.flat()) {
      if (c.mots.length) continue;
      const m = Math.max(4, (c.y1 - c.y0) * 0.12), r = { x0: c.x0 + m, y0: c.y0 + m, x1: c.x1 - m, y1: c.y1 - m };
      if (r.x1 - r.x0 < 8 || r.y1 - r.y0 < 8 || I.densite(encre, w, r) < 0.01) continue;
      const zc = I.decouperGris(I.effacer(propre.norm, traitsTab, 3), r, 6);
      const lc = await lire(zc, { langs, psm: 7, dx: zc.x0, dy: zc.y0 });
      for (const l of lc) for (const mo of l.mots) if (mo.conf >= 40) c.mots.push({ ...mo, hl: l.hl });
    }
    tableaux.push({ ...t, cellules });
  }
  // Encre restée sans mot (texte isolé que la mise en page automatique a sauté, comme « Date : …… » en haut à droite) :
  // les zones qui ont la forme d'une ligne de texte sont relues une par une.
  etape("Relecture des oublis", 0.92);
  const hlTyp = [...lignes.map((l) => l.hl)].sort((a, b) => a - b)[Math.floor(lignes.length / 2)] || 30;
  const exclus = [...lignes.flatMap((l) => l.mots.map((m) => ({ x0: m.x0 - 3, y0: m.y0 - 3, x1: m.x1 + 3, y1: m.y1 + 3 }))), ...tb.tableaux.map((t) => ({ x0: t.x0 - 4, y0: t.y0 - 4, x1: t.x1 + 4, y1: t.y1 + 4 })), ...[...tb.restes, ...T.p, ...bordsCadres].map((s) => ({ x0: s.x0 - 2, y0: s.y0 - 3, x1: s.x1 + 2, y1: s.y1 + 3 }))];
  const oublis = I.zonesImages(encre, w, h, exclus, { min: hlTyp * 0.6 }).filter((z) => z.y1 - z.y0 <= hlTyp * 4.5 && z.x1 - z.x0 >= (z.y1 - z.y0) * 0.9).slice(0, 16);
  for (const z of oublis) {
    const zg = I.decouperGris(I.effacer(propre.norm, [...tb.restes, ...T.p], 1), z, hlTyp * 0.4);
    const lz = await lire(zg, { langs, psm: 6, dx: zg.x0, dy: zg.y0 });
    for (const l of lz) {
      const mots = l.mots.filter((m) => m.conf >= 55 && /[\p{L}\p{N}]/u.test(m.t) || (m.conf >= 55 && /^[:;?!.]$/.test(m.t)));
      if (mots.some((m) => /[\p{L}\p{N}]{2,}/u.test(m.t))) lignes.push({ ...l, mots, bloc: -1, para: "oubli" });
    }
  }
  etape("Mise en page", 0.96);
  return { w, h, lignes, tableaux, cadres: tb.cadres, bordsCadres, bruts: T, traits: [...tb.restes, ...T.p].filter((s) => !tb.tableaux.some((t) => s.y >= t.y0 - 4 && s.y <= t.y1 + 4 && s.x0 >= t.x0 - 8 && s.x1 <= t.x1 + 8)), verticaux: tb.verticaux };
}
const libelle = (s) => ({ "loading tesseract core": "Chargement du moteur de lecture", "initializing tesseract": "Préparation du moteur", "loading language traineddata": "Chargement de la langue", "initializing api": "Préparation du moteur" }[s] || "Préparation");
