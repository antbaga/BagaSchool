// « Numériser un document » (v0.79) : photo d'une feuille → document modifiable, 100 % sur l'appareil.
// 1. Sources : appareil photo du téléphone, caméra en direct (webcam, visualiseur) avec repérage de la feuille, images, PDF.
// 2. Recadrage : coins de la feuille trouvés tout seuls, déplaçables à la main (loupe), rotation, couleur / gris / noir et blanc.
// 3. Lecture : redressement, nettoyage, reconnaissance du texte (scan-ocr.js), structure (scan-structure.js).
// 4. Éditeur : titres, gras, listes, alignement, tableaux, lignes d'écriture, polices d'école ; mots incertains à vérifier
//    à côté de l'original ; export Word (scan-docx.js), copie (Google Docs, Word), impression ou PDF.
// Les numérisations restent sur l'appareil (IndexedDB « bagaschool-numerisations ») : ni synchro, ni export JSON.
import * as I from "./scan-image.js";
import { aide } from "./aide.js";
import { analyserPage, LANGUES } from "./scan-ocr.js";
import { construire } from "./scan-structure.js";
import { versDocx } from "./scan-docx.js";
import { chargerPdfjs } from "./documents.js";
import { nomPropre } from "./pdf.js";
import { picto } from "./pictos.js";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const attendre = () => new Promise((r) => setTimeout(r, 0));
// Petit message en bas de l'écran, qui s'efface seul.
function toast(t) {
  document.querySelector(".sc-toast")?.remove();
  const d = document.createElement("div"); d.className = "sc-toast"; d.setAttribute("role", "status"); d.textContent = t;
  document.body.append(d); setTimeout(() => d.remove(), 3200);
}

// ---------- stockage ----------
const DB = "bagaschool-numerisations", ST = "docs";
let dbp;
const ouvrirDB = () => (dbp ??= new Promise((ok, ko) => {
  const r = indexedDB.open(DB, 1);
  r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains(ST)) r.result.createObjectStore(ST, { keyPath: "id" }); };
  r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error);
}));
const tx = async (mode, fn) => { const db = await ouvrirDB(); return new Promise((ok, ko) => { const t = db.transaction(ST, mode); const q = fn(t.objectStore(ST)); t.oncomplete = () => ok(q?.result); t.onerror = () => ko(t.error); t.onabort = () => ko(t.error); }); };
export const lister = async () => ((await tx("readonly", (s) => s.getAll())) || []).sort((a, b) => (b.modifie || "").localeCompare(a.modifie || ""));
// v0.84 : les numérisations apparaissent aussi dans Mes documents (catégories f.cats, dossier dossierId/dossier, comme un fichier).
export const lire = (id) => tx("readonly", (s) => s.get(id));
// v0.248 : chaque écriture est signalée au retour en arrière (js/historique.js), avec la version d'avant.
let espion = null;
export const espionner = (f) => { espion = f; };
export const enregistrer = async (d) => {
  const av = espion ? await lire(d.id).catch(() => null) : null;
  await tx("readwrite", (s) => s.put(d));
  if (espion) { let ap; try { ap = structuredClone(d); } catch { ap = { ...d }; } espion("num", d.id, av, ap); }
};
export const supprimer = async (id) => { const av = espion ? await lire(id).catch(() => null) : null; await tx("readwrite", (s) => s.delete(id)); if (av) espion?.("num", id, av, null); };
export const remettre = (id, o) => (o ? tx("readwrite", (s) => s.put(o)) : tx("readwrite", (s) => s.delete(id)));
// Dossier et catégorie donnés à la prochaine numérisation, quand elle est lancée depuis Mes documents.
let destination = null;
export const viserDossier = (m) => { destination = m; };
export const toutSupprimer = () => tx("readwrite", (s) => s.clear());

// ---------- images ----------
const MAX_SOURCE = 3200;
const nouveauCanvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const imgDe = (c) => { const d = c.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, c.width, c.height); return { w: c.width, h: c.height, d: d.data }; };
const canvasDe = (img) => { const c = nouveauCanvas(img.w, img.h); c.getContext("2d").putImageData(new ImageData(img.d, img.w, img.h), 0, 0); return c; };
const reduireCanvas = (src, max) => {
  const k = Math.min(1, max / Math.max(src.width, src.height)), c = nouveauCanvas(Math.round(src.width * k), Math.round(src.height * k));
  const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(src, 0, 0, c.width, c.height); return c;
};
function tournerCanvas(src, sens) { // sens 1 : quart de tour horaire, -1 : antihoraire
  const c = nouveauCanvas(src.height, src.width), g = c.getContext("2d");
  g.translate(c.width / 2, c.height / 2); g.rotate((sens * Math.PI) / 2); g.drawImage(src, -src.width / 2, -src.height / 2);
  return c;
}
async function canvasDeFichierImage(file) {
  let src;
  try { src = await createImageBitmap(file, { imageOrientation: "from-image" }); }
  catch { src = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ko(new Error("Image illisible")); i.src = URL.createObjectURL(file); }); }
  const w = src.width || src.naturalWidth, h = src.height || src.naturalHeight, k = Math.min(1, MAX_SOURCE / Math.max(w, h));
  const c = nouveauCanvas(Math.round(w * k), Math.round(h * k)), g = c.getContext("2d");
  g.imageSmoothingQuality = "high"; g.drawImage(src, 0, 0, c.width, c.height); src.close?.();
  return c;
}
// Une page par image ; une page par page de PDF (déjà à plat : pas de redressement).
async function pagesDeFichiers(files, surEtape) {
  const out = [];
  for (const f of files) {
    if (f.type === "application/pdf" || /\.pdf$/i.test(f.name)) {
      const pdfjs = await chargerPdfjs();
      const doc = await pdfjs.getDocument({ data: new Uint8Array(await f.arrayBuffer()) }).promise;
      try {
        for (let n = 1; n <= Math.min(doc.numPages, 20); n++) {
          surEtape?.(`Page ${n} du PDF…`);
          const p = await doc.getPage(n), v1 = p.getViewport({ scale: 1 }), s = 2400 / Math.max(v1.width, v1.height), vp = p.getViewport({ scale: s });
          const c = nouveauCanvas(Math.ceil(vp.width), Math.ceil(vp.height)), g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
          await p.render({ canvasContext: g, viewport: vp }).promise;
          out.push(nouvellePage(c, true));
        }
      } finally { doc.destroy(); }
    } else if (f.type.startsWith("image/") || /\.(jpe?g|png|webp|heic|heif|gif|bmp)$/i.test(f.name)) {
      surEtape?.("Ouverture de la photo…");
      out.push(nouvellePage(await canvasDeFichierImage(f), false));
    }
  }
  return out;
}
function nouvellePage(src, plat, coins = null) {
  const p = { id: uid(), src, plat, mode: "couleur", coins };
  if (!p.coins) detecter(p);
  return p;
}
function detecter(p) {
  const { width: w, height: h } = p.src;
  if (p.plat) { p.coins = I.coinsParDefaut(w, h, 0); p.auto = false; return; }
  const petit = reduireCanvas(p.src, 900), k = p.src.width / petit.width;
  const q = I.detecterPage(imgDe(petit));
  p.auto = !!q;
  p.coins = q ? q.map((c) => ({ x: c.x * k, y: c.y * k })) : I.coinsParDefaut(w, h);
}
// Feuille redressée puis nettoyée (taille réduite pour l'aperçu).
function traiter(p, apercu = false) {
  const img = imgDe(p.src);
  const t = apercu ? I.tailleSortie(p.coins, { min: 700, max: 1200 }) : I.tailleSortie(p.coins);
  let r = I.redresser(img, p.coins, t.w, t.h), propre = I.nettoyer(r, p.mode);
  // Texte encore un peu penché (coins approximatifs, feuille gondolée) : on le remet droit.
  const a = I.inclinaison(propre.encre, r.w, r.h);
  if (Math.abs(a) >= 0.4) { r = I.pivoter(r, -a); propre = I.nettoyer(r, p.mode); }
  return propre;
}

// v0.216 : le texte d'une photo, sans écran (photo jointe à Turing). Même chaîne que la lecture d'un document :
// feuille repérée, redressée, nettoyée, lue sur l'appareil. Renvoie { texte, mots, confiance } (confiance moyenne des mots, sur 100).
export async function texteDePhoto(file, progres = null) {
  const p = nouvellePage(await canvasDeFichierImage(file), false), propre = traiter(p);
  const A = await analyserPage(propre, { langs: localStorage.getItem(LANGS_KEY) || "fra", progres });
  const confs = [];
  const voir = (n) => { if (!n) return; for (const l of n.lignes || []) for (const m of l.mots) if (/[\p{L}\d]{2,}/u.test(m.t)) confs.push(m.conf); (n.enfants || []).forEach(voir); if (n.contenu) voir(n.contenu); };
  voir(A.arbre);
  const r = construire(A, { encre: propre.encre, couleur: propre.img, page: 0, decouper: () => "" });
  const d = new DOMParser().parseFromString((r.html || "").replace(/<img[^>]*>/g, "").replace(/<\/(td|th)>/g, " | ").replace(/<br\s*\/?>|<\/(p|li|h\d|tr|div|blockquote)>/g, "\n"), "text/html");
  const texte = d.body.textContent.split("\n").map((l) => l.replace(/\s+/g, " ").replace(/( \| )+$/, "").trim()).filter(Boolean).join("\n");
  return { texte, mots: confs.length, confiance: confs.length ? Math.round(confs.reduce((t, c) => t + c, 0) / confs.length) : 0 };
}

// ---------- session de numérisation (gardée en mémoire tant que l'app est ouverte) ----------
let session = null; // { pages: [], courante, langs }
const LANGS_KEY = "bagaschool-numeriser-langue";
const CHOIX_LANGUES = [["fra", "Français"], ["fra+eng", "Français et anglais"], ["eng", "Anglais"], ["spa", "Espagnol"], ["fra+spa", "Français et espagnol"]];

// ---------- point d'entrée ----------
// ctx : { openModal, closeModal, toast }
export function viewNumeriser(el, id, ctx) {
  let fin = null;
  window.scrollTo(0, 0); // chaque étape commence en haut (le routeur garde sinon la position de la page précédente)
  if (id === "nouveau") fin = vueRecadrer(el, ctx);
  else if (id) fin = vueEditeur(el, id, ctx);
  else fin = vueListe(el, ctx);
  return () => fin?.();
}

const tactile = () => matchMedia("(pointer: coarse)").matches;
const cameraDispo = () => !!navigator.mediaDevices?.getUserMedia;

async function demarrer(files, el, ctx) {
  const msg = el.querySelector(".sc-attente");
  if (msg) { msg.hidden = false; msg.textContent = "Ouverture…"; }
  try {
    const pages = await pagesDeFichiers(files, (t) => { if (msg) msg.textContent = t; });
    if (!pages.length) { if (msg) msg.textContent = "Aucune image ni PDF dans ce que tu as choisi."; return; }
    session ??= { pages: [], courante: 0 };
    session.pages.push(...pages);
    session.courante = session.pages.length - pages.length;
    if (location.hash !== "#/numeriser/nouveau") location.hash = "#/numeriser/nouveau";
    else return true;
  } catch (e) { if (msg) msg.textContent = `Impossible d'ouvrir ce fichier (${e?.message || e}).`; }
}

// Depuis Mes documents (photo prise au téléphone) : ouvre directement le recadrage.
export async function numeriserFichiers(files, dest = null) {
  destination = dest;
  const pages = await pagesDeFichiers(files);
  if (!pages.length) return false;
  session ??= { pages: [], courante: 0 };
  session.pages.push(...pages);
  session.courante = session.pages.length - pages.length;
  location.hash = "#/numeriser/nouveau";
  return true;
}

// ---------- liste ----------
function vueListe(el, ctx) {
  let fini = false;
  const sources = () => {
    const photo = `<label class="btn primary sc-gros">${picto("camera")} Prendre une photo<input type="file" accept="image/*" capture="environment" hidden data-in="photo"></label>`;
    const cam = cameraDispo() ? `<button type="button" class="${tactile() ? "ghost" : "primary sc-gros"}" data-a="camera">${picto("scan-text")} Caméra en direct</button>` : "";
    const imp = `<label class="btn ghost">${picto("upload")} ${tactile() ? "Importer" : "Importer une image ou un PDF"}<input type="file" accept="image/*,.pdf,application/pdf" multiple hidden data-in="fichiers"></label>`;
    return tactile() ? `${photo}<span class="colle">${cam}${imp}</span>` : `${cam}<span class="colle">${imp}</span>`;
  };
  const rendre = async () => {
    let docs = [];
    try { docs = await lister(); } catch (e) { el.innerHTML = `<div class="sheet"><p class="err">Impossible d'ouvrir le stockage de cet appareil (${esc(e?.message || e)}).</p></div>`; return; }
    if (fini) return;
    el.innerHTML = `
      <div class="sheet sc-accueil">
        <p class="sc-intro">Une photo d'une fiche imprimée devient un <b>document modifiable</b>. Rien ne quitte l'appareil.${aide("L'app redresse la page, lit le texte et refait les titres, listes, tableaux et images. Marche bien : texte imprimé, listes, tableaux à traits, schémas. Moins bien : écriture à la main, pages très chargées. Les mots dont l'app n'est pas sûre sont surlignés pour que tu les vérifies.")}</p>
        <div class="sc-sources">${sources()}</div>
        ${session?.pages.length ? `<p class="sc-reprise">${picto("rotate-ccw")} <a href="#/numeriser/nouveau">Reprendre la numérisation en cours (${session.pages.length} page${session.pages.length > 1 ? "s" : ""})</a></p>` : ""}
        <p class="sc-attente hint" hidden></p>
      </div>
      <h3 class="sc-h3">Mes numérisations</h3>
      ${docs.length ? `<div class="sc-grille">${docs.map((d) => `
        <a class="sc-carte" href="#/numeriser/${d.id}">
          <span class="sc-vig">${d.vignette ? `<img src="${d.vignette}" alt="" draggable="false">` : picto("file-text")}</span>
          <span class="sc-carte-t"><b>${esc(d.titre || "Sans titre")}</b><span class="hint">${new Date(d.modifie || d.cree).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })} · ${d.pages?.length || 1} page${(d.pages?.length || 1) > 1 ? "s" : ""}${d.doutes ? ` · ${d.doutes} mot${d.doutes > 1 ? "s" : ""} à vérifier` : ""}</span></span>
        </a>`).join("")}</div>`
        : `<div class="empty"><span>${picto("scan-text")}</span><p>Aucune numérisation pour l'instant.</p></div>`}`;
  };
  el.onchange = async (e) => {
    const input = e.target.closest("input[type=file]"); if (!input) return;
    const files = [...input.files]; input.value = "";
    if (files.length) await demarrer(files, el, ctx);
  };
  el.onclick = (e) => {
    const b = e.target.closest("[data-a]"); if (!b) return;
    if (b.dataset.a === "camera") cameraEnDirect(ctx, (pages) => { session ??= { pages: [], courante: 0 }; session.pages.push(...pages); session.courante = session.pages.length - pages.length; location.hash = "#/numeriser/nouveau"; });
  };
  rendre();
  return () => { fini = true; el.onchange = el.onclick = null; };
}

// ---------- caméra en direct ----------
// La feuille est repérée en continu (contour vert) ; on capture d'un geste, ou tout seul quand la feuille ne bouge plus.
function cameraEnDirect(ctx, fini) {
  const pages = [];
  let flux = null, arret = false, minuterie = 0, stable = 0, dernier = null, auto = localStorage.getItem("bagaschool-numeriser-auto") !== "0", pause = 0;
  const box = document.createElement("div");
  box.className = "sc-cam";
  box.innerHTML = `
    <video playsinline muted autoplay></video>
    <svg class="sc-cam-svg"><polygon></polygon></svg>
    <div class="sc-cam-haut"><button type="button" class="sc-cam-btn" data-a="fermer">${picto("x")} Fermer</button><span class="sc-cam-info">Cadre la feuille entière, bien à plat</span><label class="sc-cam-auto"><input type="checkbox" ${auto ? "checked" : ""}> Capture automatique</label></div>
    <div class="sc-cam-bas"><span class="sc-cam-n"></span><button type="button" class="sc-cam-declencheur" data-a="capturer" aria-label="Capturer la page"><span></span></button><button type="button" class="sc-cam-btn primary" data-a="terminer" disabled>${picto("check")} Terminer</button></div>
    <div class="sc-cam-flash"></div>`;
  document.body.append(box);
  const video = box.querySelector("video"), poly = box.querySelector("polygon"), svg = box.querySelector("svg"), info = box.querySelector(".sc-cam-info");
  const fermer = () => { arret = true; clearTimeout(minuterie); flux?.getTracks().forEach((t) => t.stop()); box.remove(); document.removeEventListener("keydown", clavier); };
  const clavier = (e) => { if (e.key === "Escape") fermer(); if (e.key === " " || e.key === "Enter") { e.preventDefault(); capturer(); } };
  document.addEventListener("keydown", clavier);
  const majN = () => { box.querySelector(".sc-cam-n").textContent = pages.length ? `${pages.length} page${pages.length > 1 ? "s" : ""}` : ""; box.querySelector("[data-a=terminer]").disabled = !pages.length; };
  const capturer = () => {
    if (!video.videoWidth) return;
    const c = nouveauCanvas(video.videoWidth, video.videoHeight); c.getContext("2d").drawImage(video, 0, 0);
    const src = c.width > MAX_SOURCE || c.height > MAX_SOURCE ? reduireCanvas(c, MAX_SOURCE) : c, k = src.width / video.videoWidth;
    pages.push(nouvellePage(src, false, dernier ? dernier.map((p) => ({ x: p.x * k, y: p.y * k })) : null));
    const fl = box.querySelector(".sc-cam-flash"); fl.classList.remove("on"); void fl.offsetWidth; fl.classList.add("on");
    stable = 0; pause = Date.now() + 2500; majN();
    info.textContent = "Page capturée. Mets la suivante, ou Terminer.";
  };
  // Repérage : image réduite, toutes les ~250 ms.
  const petit = nouveauCanvas(1, 1);
  const boucle = () => {
    if (arret) return;
    if (video.videoWidth) {
      const k = 480 / Math.max(video.videoWidth, video.videoHeight);
      petit.width = Math.round(video.videoWidth * k); petit.height = Math.round(video.videoHeight * k);
      petit.getContext("2d", { willReadFrequently: true }).drawImage(video, 0, 0, petit.width, petit.height);
      const q = I.detecterPage(imgDe(petit), { maxCote: 240, plat: false });
      const vb = `0 0 ${video.videoWidth} ${video.videoHeight}`;
      if (svg.getAttribute("viewBox") !== vb) svg.setAttribute("viewBox", vb);
      if (q) {
        const qq = q.map((p) => ({ x: p.x / k, y: p.y / k }));
        const bouge = dernier ? Math.max(...qq.map((p, i) => Math.hypot(p.x - dernier[i].x, p.y - dernier[i].y))) / Math.max(video.videoWidth, video.videoHeight) : 1;
        stable = bouge < 0.012 ? stable + 1 : 0;
        dernier = qq;
        poly.setAttribute("points", qq.map((p) => `${p.x},${p.y}`).join(" "));
        poly.classList.toggle("stable", stable >= 3);
        svg.classList.remove("vide");
        if (auto && stable >= 5 && Date.now() > pause) capturer();
        else if (Date.now() > pause) info.textContent = stable >= 3 && auto ? "Ne bouge plus…" : "Feuille repérée";
      } else { dernier = null; stable = 0; svg.classList.add("vide"); if (Date.now() > pause) info.textContent = "Cadre la feuille entière, sur un fond plus sombre si possible"; }
    }
    minuterie = setTimeout(boucle, 250);
  };
  box.addEventListener("click", (e) => {
    const b = e.target.closest("[data-a]"); if (!b) return;
    if (b.dataset.a === "fermer") fermer();
    if (b.dataset.a === "capturer") capturer();
    if (b.dataset.a === "terminer") { fermer(); fini(pages); }
  });
  box.querySelector(".sc-cam-auto input").onchange = (e) => { auto = e.target.checked; localStorage.setItem("bagaschool-numeriser-auto", auto ? "1" : "0"); };
  // L'objectif de la caméra arrière quand il y en a une, en haute définition.
  navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 3840 }, height: { ideal: 2160 } } })
    .then((s) => { if (arret) { s.getTracks().forEach((t) => t.stop()); return; } flux = s; video.srcObject = s; video.play().catch(() => {}); majN(); boucle(); })
    .catch((e) => { info.textContent = /NotAllowed|Permission/i.test(e?.name + e?.message) ? "Accès à la caméra refusé. Autorise la caméra pour ce site dans les réglages du navigateur." : `Caméra indisponible (${e?.message || e}).`; });
}

// ---------- recadrage des pages ----------
function vueRecadrer(el, ctx) {
  if (!session?.pages.length) { location.replace("#/numeriser"); return null; }
  let fini = false, apercu = false, apercuCache = new Map();
  const langs = () => localStorage.getItem(LANGS_KEY) || "fra";
  const page = () => session.pages[session.courante];
  el.innerHTML = `
    <div class="sc-rec">
      <div class="sc-rec-haut">
        <a class="btn ghost small" href="#/numeriser">${picto("arrow-left")} Retour</a>
        <b class="sc-rec-titre"></b>
        <span class="grow"></span>
        <span class="hint sc-rec-aide">Glisse les coins sur ceux de la feuille.</span>
      </div>
      <div class="sc-rec-outils">
        <span class="colle"><button type="button" class="ghost small" data-a="gauche" title="Pivoter à gauche" aria-label="Pivoter à gauche">${picto("rotate-ccw")}</button><button type="button" class="ghost small" data-a="droite" title="Pivoter à droite" aria-label="Pivoter à droite">${picto("rotate-cw")}</button></span>
        <span class="colle"><button type="button" class="ghost small" data-a="auto" title="Retrouver les bords de la feuille">${picto("sparkles")} Bords auto</button><button type="button" class="ghost small" data-a="tout" title="Garder toute la photo">${picto("maximize")} Toute la photo</button></span>
        <div class="seg sc-modes">${[["couleur", "Couleur"], ["gris", "Gris"], ["nb", "Noir et blanc"]].map(([k, n]) => `<button type="button" data-mode="${k}">${n}</button>`).join("")}</div>
        <span class="colle"><button type="button" class="ghost small" data-a="apercu">${picto("eye")} Aperçu</button><button type="button" class="ghost small" data-a="suppr" title="Retirer cette page" aria-label="Retirer cette page">${picto("trash-2")}</button></span>
      </div>
      <div class="sc-rec-scene"><canvas class="sc-photo"></canvas><svg class="sc-cadre"><polygon></polygon></svg><canvas class="sc-loupe" width="140" height="140" hidden></canvas><img class="sc-apercu" alt="" hidden><p class="sc-calcul hint" hidden>Calcul de l'aperçu…</p></div>
      <div class="sc-pages"></div>
      <div class="sc-rec-bas">
        <label class="sc-langue">Langue du document <select>${CHOIX_LANGUES.map(([k, n]) => `<option value="${k}" ${langs() === k ? "selected" : ""}>${n}</option>`).join("")}</select></label>
        <button type="button" class="big-btn" data-a="lire">${picto("scan-text")} Reconnaître le texte</button>
      </div>
      <div class="sc-lecture" hidden></div>
    </div>`;
  const $ = (s) => el.querySelector(s);
  const scene = $(".sc-rec-scene"), cv = $(".sc-photo"), svg = $(".sc-cadre"), poly = svg.querySelector("polygon"), loupe = $(".sc-loupe");
  let ech = 1, ox = 0, oy = 0; // image → écran

  const dessiner = () => {
    const p = page(); if (!p) return;
    const W = scene.clientWidth, H = scene.clientHeight; if (W < 20 || H < 20) return;
    ech = Math.min((W - 24) / p.src.width, (H - 24) / p.src.height);
    const w = Math.round(p.src.width * ech), h = Math.round(p.src.height * ech);
    ox = Math.round((W - w) / 2); oy = Math.round((H - h) / 2);
    const dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = w * dpr; cv.height = h * dpr; cv.style.width = w + "px"; cv.style.height = h + "px"; cv.style.left = ox + "px"; cv.style.top = oy + "px";
    const g = cv.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(p.src, 0, 0, cv.width, cv.height);
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.style.width = W + "px"; svg.style.height = H + "px";
    majCadre();
  };
  const versEcran = (c) => ({ x: ox + c.x * ech, y: oy + c.y * ech });
  const majCadre = () => {
    const p = page(), pts = p.coins.map(versEcran);
    poly.setAttribute("points", pts.map((q) => `${q.x},${q.y}`).join(" "));
    svg.querySelectorAll("circle").forEach((c) => c.remove());
    pts.forEach((q, i) => svg.insertAdjacentHTML("beforeend", `<circle class="sc-coin" data-i="${i}" cx="${q.x}" cy="${q.y}" r="${tactile() ? 18 : 12}"></circle>`));
  };
  const majPages = () => {
    $(".sc-rec-titre").textContent = session.pages.length > 1 ? `Page ${session.courante + 1} sur ${session.pages.length}` : "Recadrer la feuille";
    $(".sc-pages").innerHTML = session.pages.map((p, i) => `<button type="button" class="sc-mini ${i === session.courante ? "on" : ""}" data-page="${i}" aria-label="Page ${i + 1}"><img src="${vignette(p)}" alt=""><span>${i + 1}</span></button>`).join("")
      + `<label class="sc-mini sc-ajout" title="Ajouter une page">${picto("plus")}<span>Page</span><input type="file" accept="image/*,.pdf,application/pdf" ${tactile() ? 'capture="environment"' : "multiple"} hidden></label>`
      + (tactile() ? `<label class="sc-mini sc-ajout" title="Ajouter depuis la galerie ou un PDF">${picto("upload")}<span>Fichier</span><input type="file" accept="image/*,.pdf,application/pdf" multiple hidden></label>` : "")
      + (cameraDispo() ? `<button type="button" class="sc-mini sc-ajout" data-a="camera" title="Ajouter avec la caméra en direct">${picto("scan-text")}<span>Caméra</span></button>` : "");
    el.querySelectorAll(".sc-modes button").forEach((b) => b.classList.toggle("on", b.dataset.mode === page().mode));
    $("[data-a=lire]").innerHTML = `${picto("scan-text")} Reconnaître le texte${session.pages.length > 1 ? ` (${session.pages.length} pages)` : ""}`;
    $(".sc-rec-aide").textContent = page().plat ? "Page de PDF : déjà à plat." : page().auto ? "Bords trouvés. Ajuste les coins si besoin." : "Bords non trouvés : place les 4 coins sur ceux de la feuille.";
  };
  const vignettes = new WeakMap();
  const vignette = (p) => { if (!vignettes.has(p.src)) vignettes.set(p.src, reduireCanvas(p.src, 160).toDataURL("image/jpeg", 0.7)); return vignettes.get(p.src); };

  const montrerApercu = async () => {
    const img = $(".sc-apercu"), calc = $(".sc-calcul");
    if (!apercu) { img.hidden = true; calc.hidden = true; cv.hidden = svg.hidden = false; $("[data-a=apercu]").classList.remove("on"); return; }
    $("[data-a=apercu]").classList.add("on");
    const p = page(), cle = `${p.id}|${p.mode}|${p.coins.map((c) => Math.round(c.x) + "," + Math.round(c.y)).join(";")}|${p.src.width}`;
    cv.hidden = svg.hidden = true; calc.hidden = false;
    await attendre(); await attendre();
    if (!apercuCache.has(cle)) apercuCache.set(cle, canvasDe(traiter(p, true).img).toDataURL("image/jpeg", 0.85));
    if (fini || !apercu) return;
    img.src = apercuCache.get(cle); img.hidden = false; calc.hidden = true;
  };

  // Coins déplaçables, avec loupe.
  let glisse = -1;
  svg.addEventListener("pointerdown", (e) => {
    const c = e.target.closest(".sc-coin");
    if (!c) return;
    glisse = +c.dataset.i; svg.setPointerCapture(e.pointerId); e.preventDefault(); bouger(e);
  });
  const bouger = (e) => {
    if (glisse < 0) return;
    const r = svg.getBoundingClientRect(), p = page();
    const x = Math.max(0, Math.min(p.src.width, (e.clientX - r.left - ox) / ech)), y = Math.max(0, Math.min(p.src.height, (e.clientY - r.top - oy) / ech));
    p.coins[glisse] = { x, y }; p.auto = false;
    majCadre();
    // Loupe : zone agrandie autour du coin, placée du côté opposé pour ne pas être sous le doigt.
    loupe.hidden = false;
    const g = loupe.getContext("2d"), z = 46 / Math.max(ech, 0.05) / 2.6;
    g.fillStyle = "#fff"; g.fillRect(0, 0, 140, 140);
    g.drawImage(p.src, x - z, y - z, z * 2, z * 2, 0, 0, 140, 140);
    g.strokeStyle = "#7a6cf0"; g.lineWidth = 2; g.beginPath(); g.moveTo(70, 50); g.lineTo(70, 90); g.moveTo(50, 70); g.lineTo(90, 70); g.stroke();
    const gauche = e.clientX - r.left > r.width / 2;
    loupe.style.left = gauche ? "12px" : ""; loupe.style.right = gauche ? "" : "12px";
  };
  svg.addEventListener("pointermove", bouger);
  const lacher = () => { if (glisse < 0) return; glisse = -1; loupe.hidden = true; page().coins = I.ordonner(page().coins); majCadre(); majPages(); };
  svg.addEventListener("pointerup", lacher); svg.addEventListener("pointercancel", lacher);

  const ro = new ResizeObserver(() => dessiner()); ro.observe(scene);

  const lireTout = async () => {
    const box = $(".sc-lecture"), langsChoisies = $(".sc-langue select").value;
    localStorage.setItem(LANGS_KEY, langsChoisies);
    box.hidden = false;
    const n = session.pages.length;
    box.innerHTML = `<div class="sc-lecture-boite"><h3>${picto("scan-text")} Lecture du document</h3><p class="sc-l-etape">Préparation…</p><div class="sc-barre-prog"><span></span></div><p class="hint">La première fois, l'app télécharge son moteur de lecture depuis son propre site (environ 6 Mo, une seule fois). Ensuite tout marche hors ligne. Rien n'est envoyé.</p></div>`;
    const etape = box.querySelector(".sc-l-etape"), barre = box.querySelector(".sc-barre-prog span");
    const pagesDoc = [], morceaux = [];
    let doutes = 0;
    try {
      for (const [i, p] of session.pages.entries()) {
        const avant = i / n, part = 1 / n, pref = n > 1 ? `Page ${i + 1} sur ${n} : ` : "";
        etape.textContent = `${pref}redressement et nettoyage…`; barre.style.width = `${Math.round(avant * 100)}%`;
        await attendre(); await attendre();
        const propre = traiter(p);
        const cvp = canvasDe(propre.img);
        const A = await analyserPage(propre, { langs: langsChoisies, progres: ({ etape: t, p: v }) => { etape.textContent = pref + t + "…"; barre.style.width = `${Math.round((avant + part * v) * 100)}%`; } });
        if (fini) return;
        if (localStorage.getItem("bagaschool-numeriser-debug")) (window.__scan ??= []).push({ A, propre, coins: p.coins, w: propre.norm.w, h: propre.norm.h, encre: propre.encre });
        const r = construire(A, {
          encre: propre.encre, couleur: propre.img, page: i,
          decouper: (f) => { const c = nouveauCanvas(Math.round(f.x1 - f.x0), Math.round(f.y1 - f.y0)); c.getContext("2d").drawImage(cvp, f.x0, f.y0, c.width, c.height, 0, 0, c.width, c.height); return c.toDataURL("image/jpeg", 0.88); },
        });
        doutes += r.doutes;
        morceaux.push(r.html || "<p><br></p>");
        const blob = await new Promise((ok) => cvp.toBlob(ok, "image/jpeg", 0.82));
        pagesDoc.push({ blob, w: cvp.width, h: cvp.height });
        if (i === 0) pagesDoc.vignette = reduireCanvas(cvp, 260).toDataURL("image/jpeg", 0.75);
      }
      barre.style.width = "100%"; etape.textContent = "Terminé.";
      const html = morceaux.join('<hr class="sc-saut">');
      const maintenant = new Date().toISOString();
      const doc = { cats: ["cours"], ...(destination || {}), id: uid(), titre: titreDe(html), cree: maintenant, modifie: maintenant, html, langs: langsChoisies, police: "classique", taille: 12, pages: pagesDoc.map(({ blob, w, h }) => ({ blob, w, h })), vignette: pagesDoc.vignette, doutes };
      await enregistrer(doc);
      session = null; destination = null;
      location.hash = `#/numeriser/${doc.id}`;
    } catch (e) {
      console.error(e);
      box.innerHTML = `<div class="sc-lecture-boite"><h3>La lecture n'a pas abouti</h3><p class="err">${esc(/fetch|network|Failed to load|NetworkError|importScripts/i.test(e?.message || "") ? "Le moteur de lecture n'a pas pu être chargé. Il faut une connexion la première fois." : e?.message || e)}</p><button type="button" class="ghost" data-a="fermer-lecture">Fermer</button></div>`;
    }
  };

  el.onclick = async (e) => {
    const b = e.target.closest("button, [data-page]"); if (!b) return;
    const p = page();
    if (b.dataset.page != null) { session.courante = +b.dataset.page; apercu = false; montrerApercu(); dessiner(); majPages(); return; }
    if (b.dataset.mode) { p.mode = b.dataset.mode; majPages(); if (!apercu) { apercu = true; } montrerApercu(); return; }
    const a = b.dataset.a;
    if (a === "gauche" || a === "droite") {
      const s = a === "droite" ? 1 : -1, w = p.src.width, h = p.src.height;
      p.src = tournerCanvas(p.src, s);
      p.coins = I.ordonner(p.coins.map((c) => (s === 1 ? { x: h - c.y, y: c.x } : { x: c.y, y: w - c.x })));
      dessiner(); majPages(); montrerApercu();
    }
    if (a === "auto") { detecter(p); dessiner(); majPages(); montrerApercu(); }
    if (a === "tout") { p.coins = I.coinsParDefaut(p.src.width, p.src.height, 0); p.auto = false; dessiner(); majPages(); montrerApercu(); }
    if (a === "apercu") { apercu = !apercu; montrerApercu(); }
    if (a === "suppr") {
      session.pages.splice(session.courante, 1);
      if (!session.pages.length) { session = null; location.hash = "#/numeriser"; return; }
      session.courante = Math.min(session.courante, session.pages.length - 1); apercu = false; montrerApercu(); dessiner(); majPages();
    }
    if (a === "camera") cameraEnDirect(ctx, (pages) => { session.pages.push(...pages); session.courante = session.pages.length - pages.length; dessiner(); majPages(); });
    if (a === "lire") lireTout();
    if (a === "fermer-lecture") $(".sc-lecture").hidden = true;
  };
  el.onchange = async (e) => {
    const input = e.target.closest("input[type=file]"); if (!input) return;
    const files = [...input.files]; input.value = "";
    const pages = await pagesDeFichiers(files).catch(() => []);
    if (!pages.length || fini) return;
    session.pages.push(...pages); session.courante = session.pages.length - pages.length; apercu = false; montrerApercu(); dessiner(); majPages();
  };
  majPages(); dessiner();
  return () => { fini = true; ro.disconnect(); el.onclick = el.onchange = null; };
}

function titreDe(html) {
  const d = document.createElement("div"); d.innerHTML = html;
  // Un titre d'exercice (« 1) Calcule. ») ne nomme pas la fiche : on prend alors la date.
  const exo = (e) => /^\s*(\d{1,2}|[a-h])\s*[).°-]|^\s*exercice/i.test(e.textContent);
  const el = d.querySelector("h1") || [...d.querySelectorAll("h2")].find((e) => !exo(e)) || (d.querySelector("h2, h3") ? null : d.querySelector("p:not(.sc-deux):not(.sc-ligne)"));
  const t = el?.textContent.trim().replace(/\s+/g, " ") || "";
  return t ? (t.length > 70 ? t.slice(0, 68) + "…" : t) : `Numérisation du ${new Date().toLocaleDateString("fr-FR")}`;
}

// ---------- éditeur ----------
export const styleDoc = (d) => STYLE_DOC(d.police, d.taille || 12);
export const POLICES = [["classique", "Classique", "Arial, Helvetica, sans-serif"], ["ecole", "École (Andika)", "'Andika', sans-serif"], ["lisible", "Très lisible (dys)", "'Atkinson Hyperlegible', sans-serif"], ["cursive", "Cursive", "'Marelle', cursive"]];
const TAILLES = [10, 11, 12, 14, 16, 18, 20, 24];
const COULEURS = [["", "Couleur"], ["#111111", "Noir"], ["#d32f2f", "Rouge"], ["#c2185b", "Rose"], ["#1565c0", "Bleu"], ["#2e7d32", "Vert"], ["#6a1b9a", "Violet"], ["#ef6c00", "Orange"]];
const STYLE_DOC = (police, taille) => `font-family:${POLICES.find((p) => p[0] === police)?.[2] || POLICES[0][2]};font-size:${taille}pt`;

function vueEditeur(el, id, ctx) {
  let fini = false, doc = null, minuterie = 0, urls = [], pagesImg = [];
  const sauver = (tout = false) => {
    clearTimeout(minuterie);
    const etat = el.querySelector(".sc-etat");
    if (etat) etat.textContent = "…";
    minuterie = setTimeout(async () => {
      if (!doc) return;
      const ed = el.querySelector(".sc-doc"); if (!ed) return;
      doc.html = ed.innerHTML; doc.doutes = ed.querySelectorAll(".sc-doute").length; doc.modifie = new Date().toISOString();
      try { await enregistrer(doc); if (etat) etat.textContent = "Enregistré"; } catch (e) { if (etat) etat.textContent = "Non enregistré : " + (e?.message || e); }
    }, tout ? 0 : 700);
  };
  (async () => {
    doc = await lire(id).catch(() => null);
    if (fini) return;
    if (!doc) { el.innerHTML = `<div class="sheet"><p>Cette numérisation n'existe plus sur cet appareil. <a href="#/ressources">Retour</a></p></div>`; return; }
    pagesImg = (doc.pages || []).map((p) => { const u = URL.createObjectURL(p.blob); urls.push(u); return { ...p, url: u }; });
    rendre(); window.scrollTo(0, 0);
  })();

  const rendre = () => {
    el.innerHTML = `
      <div class="sc-ed">
        <div class="sc-ed-tete">
          <a class="btn ghost small" href="#/ressources" title="Mes documents" aria-label="Retour à Mes documents">${picto("arrow-left")}</a>
          <input class="title-input sc-titre" value="${esc(doc.titre)}" aria-label="Titre du document">
          <span class="sc-etat hint">Enregistré</span>
          <span class="colle"><button type="button" class="ghost small" data-a="copier" title="Copier, pour coller dans Google Docs, Word ou un mail">${picto("copy")} Copier</button><button type="button" class="ghost small" data-a="word" title="Télécharger au format Word (.docx)">${picto("download")} Word</button><button type="button" class="ghost small" data-a="imprimer" title="Imprimer ou enregistrer en PDF">${picto("printer")} Imprimer</button></span>
          <button type="button" class="ghost small" data-a="suppr" title="Supprimer cette numérisation" aria-label="Supprimer">${picto("trash-2")}</button>
        </div>
        <div class="sc-barre" role="toolbar" aria-label="Mise en forme">
          <span class="colle"><button type="button" data-c="undo" title="Annuler (Ctrl+Z)" aria-label="Annuler">${picto("undo-2")}</button><button type="button" data-c="redo" title="Rétablir (Ctrl+Y)" aria-label="Rétablir">${picto("redo-2")}</button></span>
          <select data-style aria-label="Style du paragraphe"><option value="p">Texte</option><option value="h1">Titre</option><option value="h2">Sous-titre</option><option value="h3">Intertitre</option></select>
          <span class="colle"><button type="button" data-c="bold" title="Gras (Ctrl+B)" aria-label="Gras">${picto("bold")}</button><button type="button" data-c="italic" title="Italique (Ctrl+I)" aria-label="Italique">${picto("italic")}</button><button type="button" data-c="underline" title="Souligné (Ctrl+U)" aria-label="Souligné">${picto("underline")}</button></span>
          <span class="colle"><button type="button" data-c="insertUnorderedList" title="Liste à puces" aria-label="Liste à puces">${picto("list")}</button><button type="button" data-c="insertOrderedList" title="Liste numérotée" aria-label="Liste numérotée">${picto("list-ordered")}</button></span>
          <span class="colle"><button type="button" data-c="justifyLeft" title="Aligner à gauche" aria-label="Aligner à gauche">${picto("align-left")}</button><button type="button" data-c="justifyCenter" title="Centrer" aria-label="Centrer">${picto("align-center")}</button><button type="button" data-c="justifyRight" title="Aligner à droite" aria-label="Aligner à droite">${picto("align-right")}</button></span>
          <select data-couleur aria-label="Couleur du texte" title="Couleur du texte">${COULEURS.map(([c, n]) => `<option value="${c}">${n}</option>`).join("")}</select>
          <span class="colle"><button type="button" data-a="ligne" title="Ajouter une ligne d'écriture">${picto("minus")} Ligne</button><button type="button" data-a="cadre" title="Mettre le paragraphe dans un cadre">${picto("square")} Cadre</button><button type="button" data-a="tableau" title="Insérer un tableau" aria-label="Insérer un tableau">${picto("table")}</button></span>
          <span class="colle sc-tab-outils" hidden><button type="button" data-t="ligne+" title="Ajouter une ligne au tableau">+ Ligne</button><button type="button" data-t="col+" title="Ajouter une colonne">+ Colonne</button><button type="button" data-t="ligne-" title="Supprimer la ligne">− Ligne</button><button type="button" data-t="col-" title="Supprimer la colonne">− Colonne</button></span>
          <span class="colle"><select data-police aria-label="Police">${POLICES.map(([k, n]) => `<option value="${k}" ${doc.police === k ? "selected" : ""}>${n}</option>`).join("")}</select><select data-taille aria-label="Taille du texte">${TAILLES.map((t) => `<option value="${t}" ${+doc.taille === t ? "selected" : ""}>${t} pt</option>`).join("")}</select></span>
          <span class="grow"></span>
          <span class="colle"><button type="button" data-a="verifier" class="sc-verif"></button>${pagesImg.length ? `<button type="button" data-a="original" title="Voir la photo d'origine à côté">${picto("image")} Original</button>` : ""}</span>
        </div>
        <div class="sc-ed-corps">
          <aside class="sc-orig" hidden>${pagesImg.map((p, i) => `<div class="sc-orig-page" data-p="${i}" style="aspect-ratio:${p.w}/${p.h}"><img src="${p.url}" alt="Page ${i + 1} d'origine"><span class="sc-orig-zone" hidden></span></div>`).join("")}</aside>
          <div class="sc-feuille"><div class="sc-doc" contenteditable="true" spellcheck="true" lang="${/^eng/.test(doc.langs || "") ? "en" : /^spa/.test(doc.langs || "") ? "es" : "fr"}" style="${STYLE_DOC(doc.police, doc.taille)}">${doc.html}</div></div>
        </div>
        <div class="sc-pop" hidden></div>
      </div>`;
    const $ = (s) => el.querySelector(s), ed = $(".sc-doc");
    try { document.execCommand("styleWithCSS", false, false); document.execCommand("defaultParagraphSeparator", false, "p"); } catch {}
    majVerif();

    ed.addEventListener("input", () => { sauver(); majVerif(); });
    $(".sc-titre").addEventListener("input", (e) => { doc.titre = e.target.value.trim() || "Sans titre"; sauver(); });
    // Coller : texte seul (pas de styles venus d'ailleurs).
    ed.addEventListener("paste", (e) => {
      const t = e.clipboardData?.getData("text/plain"); if (t == null) return;
      e.preventDefault(); document.execCommand("insertText", false, t);
    });
    // Style courant et outils de tableau selon la position du curseur.
    const surSelection = () => {
      if (fini || !el.isConnected) return;
      const s = getSelection(); if (!s.rangeCount || !ed.contains(s.anchorNode)) return;
      let n = s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentElement;
      const bloc = n.closest("h1,h2,h3,p,li,td,th");
      const sel = $("[data-style]");
      if (sel && bloc) sel.value = /^H[123]$/.test(bloc.tagName) ? bloc.tagName.toLowerCase() : "p";
      $(".sc-tab-outils").hidden = !n.closest("td,th");
      el.querySelectorAll("[data-c]").forEach((b) => { if (/^(bold|italic|underline|insertUnorderedList|insertOrderedList|justifyLeft|justifyCenter|justifyRight)$/.test(b.dataset.c)) { try { b.classList.toggle("on", document.queryCommandState(b.dataset.c)); } catch {} } });
    };
    document.addEventListener("selectionchange", surSelection);
    nettoyages.push(() => document.removeEventListener("selectionchange", surSelection));

    // Les boutons de la barre ne prennent pas le focus (la sélection reste dans le document).
    $(".sc-barre").addEventListener("mousedown", (e) => { if (e.target.closest("button")) e.preventDefault(); });
    $(".sc-barre").addEventListener("change", (e) => {
      const t = e.target;
      if (t.dataset.style != null) { ed.focus(); document.execCommand("formatBlock", false, t.value); sauver(); }
      if (t.dataset.couleur != null && t.value) {
        ed.focus();
        try { document.execCommand("styleWithCSS", false, true); document.execCommand("foreColor", false, t.value); } finally { document.execCommand("styleWithCSS", false, false); }
        t.value = ""; sauver();
      }
      if (t.dataset.police != null) { doc.police = t.value; ed.setAttribute("style", STYLE_DOC(doc.police, doc.taille)); sauver(true); }
      if (t.dataset.taille != null) { doc.taille = +t.value; ed.setAttribute("style", STYLE_DOC(doc.police, doc.taille)); sauver(true); }
    });
    ed.addEventListener("click", (e) => { const d = e.target.closest(".sc-doute"); if (d) ouvrirDoute(d); });
  };
  const nettoyages = [];

  const majVerif = () => {
    const b = el.querySelector(".sc-verif"); if (!b) return;
    const n = el.querySelectorAll(".sc-doc .sc-doute").length;
    b.innerHTML = n ? `${picto("search")} À vérifier (${n})` : `${picto("check")} Rien à vérifier`;
    b.disabled = !n; b.classList.toggle("sc-a-faire", !!n);
  };

  // Mot incertain : la photo du mot, le mot lu, et on corrige ou on valide.
  const imagesCache = new Map();
  const imagePage = (i) => {
    if (!imagesCache.has(i)) imagesCache.set(i, new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = pagesImg[i]?.url || ""; }));
    return imagesCache.get(i);
  };
  const ouvrirDoute = async (span) => {
    const pop = el.querySelector(".sc-pop"), ed = el.querySelector(".sc-doc");
    if (!pop || !span) return;
    el.querySelectorAll(".sc-doute.actif").forEach((d) => d.classList.remove("actif"));
    span.classList.add("actif");
    span.scrollIntoView({ block: "center", behavior: "smooth" });
    const [p, x0, y0, x1, y1] = (span.dataset.zone || "").split(",").map(Number);
    pop.hidden = false;
    pop.innerHTML = `<div class="sc-pop-img"><canvas></canvas></div>
      <label>Mot lu<span class="colle"><input class="sc-pop-in" value="${esc(span.textContent)}"><button type="button" class="primary small" data-p="ok">${picto("check")} Valider</button></span></label>
      <div class="row sc-pop-act"><button type="button" class="ghost small" data-p="suivant">Mot suivant ${picto("chevron-right")}</button><span class="grow"></span><button type="button" class="ghost small" data-p="fermer">Fermer</button></div>`;
    const input = pop.querySelector("input");
    input.focus(); input.select();
    // Extrait de la photo autour du mot.
    const im = Number.isFinite(p) ? await imagePage(p) : null;
    const c = pop.querySelector("canvas");
    if (im) {
      const h = y1 - y0, m = h * 0.8, sx = Math.max(0, x0 - h * 3), sy = Math.max(0, y0 - m), sw = Math.min(im.naturalWidth - sx, x1 - x0 + h * 6), sh = Math.min(im.naturalHeight - sy, h + m * 2);
      const k = Math.min(3, 300 / sw, 90 / sh);
      c.width = Math.round(sw * k); c.height = Math.round(sh * k);
      const g = c.getContext("2d"); g.drawImage(im, sx, sy, sw, sh, 0, 0, c.width, c.height);
      g.strokeStyle = "#e0556a"; g.lineWidth = 2; g.strokeRect((x0 - sx) * k - 3, (y0 - sy) * k - 3, (x1 - x0) * k + 6, (y1 - y0) * k + 6);
      // Et dans l'original, si la colonne est ouverte.
      const z = el.querySelector(`.sc-orig-page[data-p="${p}"] .sc-orig-zone`);
      el.querySelectorAll(".sc-orig-zone").forEach((o) => (o.hidden = true));
      if (z && pagesImg[p]) {
        const P = pagesImg[p]; z.hidden = false;
        Object.assign(z.style, { left: `${(x0 / P.w) * 100}%`, top: `${(y0 / P.h) * 100}%`, width: `${((x1 - x0) / P.w) * 100}%`, height: `${((y1 - y0) / P.h) * 100}%` });
        if (!el.querySelector(".sc-orig").hidden) z.scrollIntoView({ block: "center", behavior: "smooth" });
      }
    } else c.hidden = true;
    const valider = (suivant) => {
      const v = input.value;
      // Remplace le mot (et sa marque) par le texte validé, en passant par l'historique d'annulation.
      const r = document.createRange(); r.selectNode(span);
      const s = getSelection(); s.removeAllRanges(); s.addRange(r);
      ed.focus();
      document.execCommand("insertText", false, v);
      // Si le navigateur a gardé le span, on le défait.
      ed.querySelectorAll(".sc-doute.actif").forEach((d) => d.replaceWith(document.createTextNode(d.textContent)));
      sauver(); majVerif();
      if (suivant) { const n = ed.querySelector(".sc-doute"); if (n) return ouvrirDoute(n); }
      fermerPop();
    };
    pop.onclick = (e) => {
      const b = e.target.closest("[data-p]"); if (!b) return;
      if (b.dataset.p === "ok") valider(true);
      if (b.dataset.p === "suivant") { const tous = [...ed.querySelectorAll(".sc-doute")], i = tous.indexOf(span); const n = tous[i + 1] || tous[0]; if (n && n !== span) ouvrirDoute(n); }
      if (b.dataset.p === "fermer") fermerPop();
    };
    input.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); valider(true); } if (e.key === "Escape") fermerPop(); };
  };
  const fermerPop = () => { const pop = el.querySelector(".sc-pop"); if (pop) pop.hidden = true; el.querySelectorAll(".sc-doute.actif").forEach((d) => d.classList.remove("actif")); el.querySelectorAll(".sc-orig-zone").forEach((o) => (o.hidden = true)); };

  // Copie propre du document (sans les marques de l'éditeur), pour l'export.
  const copiePropre = () => {
    const d = document.createElement("div"); d.innerHTML = el.querySelector(".sc-doc").innerHTML;
    d.querySelectorAll(".sc-doute").forEach((s) => s.replaceWith(document.createTextNode(s.textContent)));
    d.querySelectorAll(".sc-blanc").forEach((s) => s.replaceWith(document.createTextNode(s.textContent)));
    return d;
  };
  const CSS_EXPORT = (police, taille) => `body{${STYLE_DOC(police, taille)};color:#111;line-height:1.45;margin:0}
    h1{font-size:1.75em;margin:.5em 0 .35em}h2{font-size:1.35em;margin:.6em 0 .3em}h3{font-size:1.12em;margin:.6em 0 .25em}p{margin:0 0 .45em}
    table{border-collapse:collapse;margin:.4em 0 .8em}td,th{border:1px solid #333;padding:.25em .6em;vertical-align:top}th{font-weight:bold}
    .sc-deux{display:flex;justify-content:space-between;gap:2em}.sc-cols{display:grid;grid-template-columns:repeat(var(--n,2),1fr);gap:2em}
    .sc-ligne{border-bottom:1px solid #555;min-height:1.6em;margin:.2em 0 .5em}.sc-pointille{border-bottom-style:dotted}
    .sc-encadre{border:1.5px solid #333;border-radius:6px;padding:.5em .8em;margin:.5em 0 .8em}.sc-encadre>:last-child{margin-bottom:0}
    .sc-encadre.sc-pointille{border-style:dashed;border-radius:14px}.sc-bandeau{padding:.25em .6em;border-radius:6px;-webkit-print-color-adjust:exact;print-color-adjust:exact}sup{font-size:.62em;line-height:0}
    figure{margin:.3em 0}figure img{width:100%;display:block}.sc-droite{float:right;margin:0 0 .5em 1em}.sc-gauche{float:left;margin:0 1em .5em 0}
    .sc-ligne-img{margin:.2em 0}.sc-ligne-img img{max-width:100%;height:auto;vertical-align:middle}.sc-case{font-size:1.15em;line-height:1}table.sc-grille{width:100%;margin:.2em 0 .5em}table.sc-grille td{border:0;padding:.15em .6em .15em 0}
    hr.sc-saut{border:0;break-after:page;page-break-after:always;margin:0}`;

  el.onclick = async (e) => {
    const ed = el.querySelector(".sc-doc"); if (!ed) return;
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.c) { ed.focus(); document.execCommand(b.dataset.c, false, null); sauver(); return; }
    if (b.dataset.t) { modifierTableau(b.dataset.t); sauver(); return; }
    const a = b.dataset.a;
    if (a === "ligne") { ed.focus(); document.execCommand("insertHTML", false, '<p class="sc-ligne"><br></p>'); sauver(); }
    if (a === "cadre") {
      // Encadre le bloc du curseur, ou le retire s'il est déjà dans un cadre.
      const s = getSelection(); if (!s.rangeCount || !ed.contains(s.anchorNode)) return;
      const n = s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentElement;
      const cadre = n.closest(".sc-encadre");
      if (cadre) cadre.replaceWith(...cadre.childNodes);
      else { const bloc = n.closest("h1,h2,h3,p,ul,ol,table"); if (bloc && bloc !== ed) { const d = document.createElement("div"); d.className = "sc-encadre"; bloc.replaceWith(d); d.append(bloc); } }
      sauver();
    }
    if (a === "tableau") { ed.focus(); document.execCommand("insertHTML", false, `<table class="sc-table"><tbody>${"<tr><td><br></td><td><br></td><td><br></td></tr>".repeat(3)}</tbody></table><p><br></p>`); sauver(); }
    if (a === "verifier") { const d = ed.querySelector(".sc-doute"); if (d) ouvrirDoute(d); }
    if (a === "original") { const o = el.querySelector(".sc-orig"); o.hidden = !o.hidden; b.classList.toggle("on", !o.hidden); el.querySelector(".sc-ed-corps").classList.toggle("avec-orig", !o.hidden); }
    if (a === "suppr") {
      if (!confirm(`Supprimer « ${doc.titre} » de cet appareil ?`)) return;
      const d = doc; doc = null; clearTimeout(minuterie);
      await supprimer(d.id); location.hash = "#/ressources";
    }
    if (a === "copier") {
      const d = copiePropre(), html = `<div style="${STYLE_DOC(doc.police, doc.taille)}">${d.innerHTML}</div>`, texte = d.innerText || d.textContent;
      try {
        await navigator.clipboard.write([new ClipboardItem({ "text/html": new Blob([html], { type: "text/html" }), "text/plain": new Blob([texte], { type: "text/plain" }) })]);
        toast("Copié. Colle-le dans Google Docs, Word ou un mail.");
      } catch {
        // Secours : sélection d'une copie cachée.
        const tmp = document.createElement("div"); tmp.innerHTML = html; tmp.style.cssText = "position:fixed;left:-9999px;top:0"; document.body.append(tmp);
        const r = document.createRange(); r.selectNodeContents(tmp); const s = getSelection(); s.removeAllRanges(); s.addRange(r);
        const ok = document.execCommand("copy"); tmp.remove(); s.removeAllRanges();
        toast(ok ? "Copié. Colle-le dans Google Docs, Word ou un mail." : "La copie n'a pas marché sur ce navigateur.");
      }
    }
    if (a === "word") {
      b.disabled = true;
      try {
        const blob = await versDocx(copiePropre(), { titre: doc.titre, police: doc.police, taille: doc.taille });
        const lien = document.createElement("a"); lien.href = URL.createObjectURL(blob); lien.download = `${nomPropre(doc.titre)}.docx`;
        document.body.append(lien); lien.click(); lien.remove(); setTimeout(() => URL.revokeObjectURL(lien.href), 30000);
      } catch (err) { alert(`Le fichier Word n'a pas pu être créé (${err?.message || err}).`); }
      finally { b.disabled = false; }
    }
    if (a === "imprimer") {
      const f = document.createElement("iframe");
      f.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0";
      document.body.append(f);
      const polices = new URL("css/polices.css", location.href).href;
      f.srcdoc = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>${esc(doc.titre)}</title><link rel="stylesheet" href="${polices}"><style>@page{size:A4;margin:16mm}${CSS_EXPORT(doc.police, doc.taille)}</style></head><body>${copiePropre().innerHTML}</body></html>`;
      f.onload = async () => {
        try { await f.contentDocument.fonts?.ready; } catch {}
        setTimeout(() => { f.contentWindow.focus(); f.contentWindow.print(); setTimeout(() => f.remove(), 60000); }, 150);
      };
    }
  };
  const modifierTableau = (op) => {
    const s = getSelection(); if (!s.rangeCount) return;
    const n = s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentElement, cel = n.closest("td,th"); if (!cel) return;
    const tr = cel.parentElement, table = cel.closest("table"), idx = [...tr.children].indexOf(cel);
    if (op === "ligne+") { const nv = tr.cloneNode(true); nv.querySelectorAll("td,th").forEach((c) => { const td = document.createElement("td"); td.innerHTML = "<br>"; if (c.colSpan > 1) td.colSpan = c.colSpan; c.replaceWith(td); }); tr.after(nv); }
    if (op === "ligne-") { if (table.rows.length > 1) tr.remove(); else table.remove(); }
    if (op === "col+") for (const r of table.rows) { const c = r.children[Math.min(idx, r.children.length - 1)]; const td = document.createElement(c?.tagName === "TH" ? "th" : "td"); td.innerHTML = "<br>"; c ? c.after(td) : r.append(td); }
    if (op === "col-") { for (const r of table.rows) { const c = r.children[Math.min(idx, r.children.length - 1)]; if (r.children.length > 1) c?.remove(); } }
  };

  return () => { fini = true; clearTimeout(minuterie); if (doc && el.querySelector(".sc-doc")) { doc.html = el.querySelector(".sc-doc").innerHTML; doc.modifie = new Date().toISOString(); enregistrer(doc).catch(() => {}); } nettoyages.forEach((f) => f()); urls.forEach((u) => URL.revokeObjectURL(u)); el.onclick = null; };
}
