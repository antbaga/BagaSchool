// Cahier au tableau : une page de cahier qui remplit l'écran (outil seul ou zone de « Mon tableau »).
//
// - Un menu complet en haut (ou en bas, au choix) : outils, mise en forme, insertion, page.
// - Texte tapé, comme sur du papier : on touche n'importe où pour poser un bloc de texte ; toucher un bloc
//   le modifie. Rien n'entoure le texte (v0.253) : l'outil Déplacer bouge, élargit ou supprime textes et zones ;
//   Aligner est dans le menu. Les blocs se calent sur les lignes du cahier. Toucher n'importe où sur la page pour écrire.
// - v0.253 : taille en points, plus d'écritures, surligneur en couleurs, zoom de la page (boutons, Ctrl + molette,
//   deux doigts), Insérer : date, zone de dessin, calculatrice, règle, équerre, rapporteur, compas (cahier-plus.js). L'écriture (cursive, script, capitales,
//   arrondie) et la taille s'appliquent à la sélection, sinon à toute la page : plusieurs écritures par page.
// - Encre du tableau (encre.js) : stylo, surligneur, formes, gomme.
// - Zones de dessin : des cadres blancs à déplacer et redimensionner, chacun avec son propre dessin.
// - Mettre au propre : on écrit au stylet, l'écriture est reconnue et devient du texte tapé.
//   Reconnaissance : celle du navigateur si elle existe (hors ligne, Chromebook), sinon le service
//   de reconnaissance d'écriture de Google (en ligne ; seuls les traits sont envoyés).
import { creerEncre, nettoyerHTML, POLICES, COULEURS, SURLIGNEURS } from "./encre.js";
import { zoomDe } from "./anim.js";
import { creerInstruments, creerCalculatrice } from "./cahier-plus.js";

// Pictos Lucide v1.85 (licence ISC, https://lucide.dev), trait, couleur du texte.
const ICONES = {
  "type": `<path d="M12 4v16"/><path d="M4 7V5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v2"/><path d="M9 20h6"/>`,
  "pencil": `<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/><path d="m15 5 4 4"/>`,
  "highlighter": `<path d="m9 11-6 6v3h9l3-3"/><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/>`,
  "eraser": `<path d="M21 21H8a2 2 0 0 1-1.42-.587l-3.994-3.999a2 2 0 0 1 0-2.828l10-10a2 2 0 0 1 2.829 0l5.999 6a2 2 0 0 1 0 2.828L12.834 21"/><path d="m5.082 11.09 8.828 8.828"/>`,
  "ruler": `<path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z"/><path d="m14.5 12.5 2-2"/><path d="m11.5 9.5 2-2"/><path d="m8.5 6.5 2-2"/><path d="m17.5 15.5 2-2"/>`,
  "circle": `<circle cx="12" cy="12" r="10"/>`,
  "square": `<rect width="18" height="18" x="3" y="3" rx="2"/>`,
  "arrow-up-right": `<path d="M7 7h10v10"/><path d="M7 17 17 7"/>`,
  "undo-2": `<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11"/>`,
  "redo-2": `<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5A5.5 5.5 0 0 0 4 14.5A5.5 5.5 0 0 0 9.5 20H13"/>`,
  "trash-2": `<path d="M10 11v6"/><path d="M14 11v6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>`,
  "file-plus": `<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/><path d="M9 15h6"/><path d="M12 18v-6"/>`,
  "chevron-left": `<path d="m15 18-6-6 6-6"/>`,
  "chevron-right": `<path d="m9 18 6-6-6-6"/>`,
  "chevron-down": `<path d="m6 9 6 6 6-6"/>`,
  "panel-bottom": `<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 15h18"/>`,
  "panel-top": `<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/>`,
  "wand-sparkles": `<path d="m21.64 3.64-1.28-1.28a1.21 1.21 0 0 0-1.72 0L2.36 18.64a1.21 1.21 0 0 0 0 1.72l1.28 1.28a1.2 1.2 0 0 0 1.72 0L21.64 5.36a1.2 1.2 0 0 0 0-1.72"/><path d="m14 7 3 3"/><path d="M5 6v4"/><path d="M19 14v4"/><path d="M10 2v2"/><path d="M7 8H3"/><path d="M21 16h-4"/><path d="M11 3H9"/>`,
  "bold": `<path d="M6 12h9a4 4 0 010 8H7a1 1 0 01-1-1V5a1 1 0 011-1h7a4 4 0 010 8"/>`,
  "underline": `<path d="M6 4v6a6 6 0 0 0 12 0V4"/><line x1="4" x2="20" y1="20" y2="20"/>`,
  "strikethrough": `<path d="M16 4H9a3 3 0 0 0-2.83 4"/><path d="M14 12a4 4 0 0 1 0 8H6"/><line x1="4" x2="20" y1="12" y2="12"/>`,
  "baseline": `<path d="M4 20h16"/><path d="m6 16 6-12 6 12"/><path d="M8 12h8"/>`,
  "case-upper": `<path d="M15 11h4.5a1 1 0 0 1 0 5h-4a.5.5 0 0 1-.5-.5v-9a.5.5 0 0 1 .5-.5h3a1 1 0 0 1 0 5"/><path d="m2 16 4.039-9.69a.5.5 0 0 1 .923 0L11 16"/><path d="M3.304 13h6.392"/>`,
  "text-align-start": `<path d="M21 5H3"/><path d="M15 12H3"/><path d="M17 19H3"/>`,
  "text-align-center": `<path d="M21 5H3"/><path d="M17 12H7"/><path d="M19 19H5"/>`,
  "text-align-end": `<path d="M21 5H3"/><path d="M21 12H9"/><path d="M21 19H7"/>`,
  "move": `<path d="M12 2v20"/><path d="m15 19-3 3-3-3"/><path d="m19 9 3 3-3 3"/><path d="M2 12h20"/><path d="m5 9-3 3 3 3"/><path d="m9 5 3-3 3 3"/>`,
  "calendar": `<path d="M8 2v3"/><path d="M16 2v3"/><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/>`,
  "image-plus": `<path d="M16 5h6"/><path d="M19 2v6"/><path d="M21 11.5V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7.5"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/><circle cx="9" cy="9" r="2"/>`,
  "grip-vertical": `<circle cx="9" cy="12" r="1"/><circle cx="9" cy="5" r="1"/><circle cx="9" cy="19" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="15" cy="5" r="1"/><circle cx="15" cy="19" r="1"/>`,
  "x": `<path d="M18 6 6 18"/><path d="m6 6 12 12"/>`,
  "check": `<path d="M20 6 9 17l-5-5"/>`,
  "remove-formatting": `<path d="M4 7V4h16v3"/><path d="M5 20h6"/><path d="M13 4 8 20"/><path d="m15 15 5 5"/><path d="m20 15-5 5"/>`,
  "a-arrow-up": `<path d="m14 11 4-4 4 4"/><path d="M18 16V7"/><path d="m2 16 4.039-9.69a.5.5 0 0 1 .923 0L11 16"/><path d="M3.304 13h6.392"/>`,
  "a-arrow-down": `<path d="m14 12 4 4 4-4"/><path d="M18 16V7"/><path d="m2 16 4.039-9.69a.5.5 0 0 1 .923 0L11 16"/><path d="M3.304 13h6.392"/>`,
  "shapes": `<path d="M8.3 10a.7.7 0 0 1-.626-1.079L11.4 3a.7.7 0 0 1 1.198-.043L16.3 8.9a.7.7 0 0 1-.572 1.1Z"/><rect x="3" y="14" width="7" height="7" rx="1"/><circle cx="17.5" cy="17.5" r="3.5"/>`,
  "delete": `<path d="M10 5a2 2 0 0 0-1.344.519l-6.328 5.74a1 1 0 0 0 0 1.481l6.328 5.741A2 2 0 0 0 10 19h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2z"/><path d="m12 9 6 6"/><path d="m18 9-6 6"/>`,
  "calculator": `<rect width="16" height="20" x="4" y="2" rx="2"/><line x1="8" x2="16" y1="6" y2="6"/><line x1="16" x2="16" y1="14" y2="18"/><path d="M16 10h.01"/><path d="M12 10h.01"/><path d="M8 10h.01"/><path d="M12 14h.01"/><path d="M8 14h.01"/><path d="M12 18h.01"/><path d="M8 18h.01"/>`,
  "drafting-compass": `<path d="m12.99 6.74 1.93 3.44"/><path d="M19.136 12a10 10 0 0 1-14.271 0"/><path d="m21 21-2.16-3.84"/><path d="m3 21 8.02-14.26"/><circle cx="12" cy="5" r="2"/>`,
  "triangle-right": `<path d="M22 18a2 2 0 0 1-2 2H3c-1.1 0-1.3-.6-.4-1.3L20.4 4.3c.9-.7 1.6-.4 1.6.7Z"/>`,
  "rapporteur": `<path d="M2 18a10 10 0 0 1 20 0Z"/><path d="M12 18 16 11"/><path d="M6 18a6 6 0 0 1 12 0"/>`,
  "square-plus": `<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M8 12h8"/><path d="M12 8v8"/>`,
  "zoom-in": `<circle cx="11" cy="11" r="8"/><line x1="21" x2="16.65" y1="21" y2="16.65"/><line x1="11" x2="11" y1="8" y2="14"/><line x1="8" x2="14" y1="11" y2="11"/>`,
  "zoom-out": `<circle cx="11" cy="11" r="8"/><line x1="21" x2="16.65" y1="21" y2="16.65"/><line x1="8" x2="14" y1="11" y2="11"/>`,
  "file-x": `<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/><path d="m14.5 12.5-5 5"/><path d="m9.5 12.5 5 5"/>`,
};
const ic = (n) => `<svg class="pi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONES[n] ?? ""}</svg>`;

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const dateLongue = (d = new Date()) => { const s = d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }); return s.charAt(0).toUpperCase() + s.slice(1); };

const PAPIERS = [["seyes", "Seyès"], ["carreaux", "Petits carreaux"], ["blanc", "Blanc"]];
const TAILLES_PAGE = [["Petite", 0.75], ["Normale", 1], ["Grande", 1.35], ["Très grande", 1.75]];
// v0.253 : taille du texte en points, comme dans un traitement de texte. 14 = la taille normale de la page.
const POINTS = [8, 10, 11, 12, 13, 14, 16, 18, 20, 24, 28, 32, 40, 48, 60, 72], PT_BASE = 14;
const emDe = (pt) => Math.round((pt / PT_BASE) * 1000) / 1000 + "em";
// v0.253 : plus d'écritures (polices livrées avec l'app, css/polices.css, ou du système). La cursive reste Marelle (règles Dumont).
const ECRITURES = [...POLICES,
  ["baton", "Bâton", '"Marelle Baton", "Andika", sans-serif'],
  ["manuscrite", "Manuscrite", '"Patrick Hand", "Andika", sans-serif'],
  ["lisible", "Très lisible", '"Atkinson Hyperlegible", sans-serif'],
  ["lexend", "Lexend", '"Lexend", sans-serif'],
  ["dys", "OpenDyslexic", '"OpenDyslexic", sans-serif'],
  ["comic", "Comic", '"Comic Neue", sans-serif'],
  ["ronde", "Ronde", '"Fredoka", sans-serif'],
  ["playpen", "Feutre", '"Playpen Sans", sans-serif'],
  ["lato", "Lato", '"Lato", sans-serif'],
  ["arial", "Arial", "Arial, sans-serif"],
  ["verdana", "Verdana", "Verdana, sans-serif"],
  ["times", "Times", '"Times New Roman", Times, serif'],
];
const BASE_ECR = new Set(POLICES.map((p) => p[0]));
const INSTRUMENTS = [["regle", "ruler", "Règle"], ["equerre", "triangle-right", "Équerre"], ["rapporteur", "rapporteur", "Rapporteur"], ["compas", "drafting-compass", "Compas"]];
const CLE_ZOOM = "bagaschool-cahier-zoom";
const ZOOM_MIN = 0.5, ZOOM_MAX = 3;
const COULEURS_TEXTE = [["#1d3a8a", "Bleu"], ["#d0342c", "Rouge"], ["#1f8a4c", "Vert"], ["#1f2a44", "Noir"], ["#f29a12", "Orange"], ["#8a3fd1", "Violet"]];
const EPAISSEURS = ["Fin", "Moyen", "Épais", "Très épais"];
const FORMES = [["trait", "ruler", "Trait à la règle"], ["ellipse", "circle", "Entourer"], ["rect", "square", "Encadrer"], ["fleche", "arrow-up-right", "Flèche"]];
const OUTILS = [["texte", "type", "Texte"], ["stylo", "pencil", "Stylo"], ["surligneur", "highlighter", "Surligneur"], ["forme", "shapes", "Formes"], ["gomme", "eraser", "Gomme"], ["propre", "wand-sparkles", "Au propre"], ["deplacer", "move", "Déplacer"]];
const CLE_BARRE = "bagaschool-cahier-barre";
const REF = 1000; // largeur de la page en unités (comme encre.js)

// ---------- reconnaissance d'écriture ----------
// Sans reconnaissance intégrée au navigateur, les traits partent chez Google (inputtools) : seulement après accord,
// gardé sur cet appareil (vie privée : on peut écrire des prénoms d'élèves).
const CLE_GOOGLE = "bagaschool-ecriture-google";
export const accordEcritureGoogle = (v) => { try { if (v !== undefined) localStorage.setItem(CLE_GOOGLE, v ? "oui" : "non"); return localStorage.getItem(CLE_GOOGLE); } catch { return null; } };
// traits : [[[x…], [y…]], …] en pixels ; renvoie une liste de propositions (la meilleure d'abord).
export async function reconnaitreEcriture(traits, largeur, hauteur) {
  if ("createHandwritingRecognizer" in navigator) {
    try {
      const ok = await navigator.queryHandwritingRecognizer?.({ languages: ["fr"] });
      if (ok !== null) {
        const rec = await navigator.createHandwritingRecognizer({ languages: ["fr"] });
        const dessin = rec.startDrawing({ recognitionType: "text", inputType: "stylus", alternatives: 4 });
        for (const [xs, ys] of traits) {
          const st = new HandwritingStroke();
          xs.forEach((x, k) => st.addPoint({ x, y: ys[k], t: k * 12 }));
          dessin.addStroke(st);
        }
        const res = (await dessin.getPrediction()).map((p) => p.text).filter(Boolean);
        dessin.clear(); rec.finish();
        if (res.length) return res;
      }
    } catch {}
  }
  if (accordEcritureGoogle() !== "oui") throw new Error("accord");
  if (!navigator.onLine) throw new Error("hors-ligne");
  const r = await fetch("https://inputtools.google.com/request?itc=fr-t-i0-handwrit&app=bagaschool", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ options: "enable_pre_space", requests: [{ writing_guide: { writing_area_width: Math.round(largeur), writing_area_height: Math.round(hauteur) }, ink: traits.map(([xs, ys]) => [xs, ys, []]), language: "fr", max_num_results: 5, max_completions: 0 }] }),
  });
  const j = await r.json();
  if (j?.[0] !== "SUCCESS") throw new Error("service");
  return (j[1]?.[0]?.[1] ?? []).filter(Boolean);
}

// ---------- l'outil ----------
export function cahier(el, ctx) {
  const pages = ctx.cahier;
  const vierge = (p = {}) => ({ id: uid(), texte: "", papier: p.papier ?? "seyes", ecriture: p.ecriture ?? "cursive", taille: p.taille ?? 1, dessin: "", encre: null, zones: [], blocs: [] });
  // Pages d'avant les blocs : la date, le titre et le texte deviennent des blocs à leur place habituelle.
  const migrer = (p) => {
    if (p.blocs) { p.blocs = p.blocs.filter((b) => (b.html ?? "").replace(/<[^>]*>|&nbsp;/g, "").trim()); return; } // les blocs restés vides disparaissent

    const html = (f) => (p.html?.[f] != null ? nettoyerHTML(p.html[f]) : esc(p[f] ?? "").replace(/\n/g, "<br>"));
    const b = []; let ligne = 0;
    if (p.avecDate && (p.date ?? "").trim()) b.push({ id: uid(), role: "date", x: 480, ligne: ligne++, w: 500, align: "right", html: html("date") });
    if ((p.titre ?? "").trim()) b.push({ id: uid(), role: "titre", x: 105, ligne: ligne++, w: 870, align: "left", html: html("titre") });
    else if (b.length || (p.texte ?? "").trim()) ligne++;
    if ((p.texte ?? "").trim()) b.push({ id: uid(), x: 75, ligne, w: 900, align: "left", html: html("texte") });
    p.blocs = b;
  };
  if (!pages.length) pages.push(vierge());
  const R = { outil: "texte", forme: "trait", couleur: COULEURS[1][0], surligneur: SURLIGNEURS[0][0], ep: 1, couleurTexte: COULEURS_TEXTE[0][0], pt: PT_BASE, surligne: SURLIGNEURS[0][0] };
  let zoom = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, +localStorage.getItem(CLE_ZOOM) || 1));
  let instruments = null, instEtat = null, calc = null, calcPos = null;
  let i = 0, timer = null, plage = null, panneau = null, derniere = null, bas = localStorage.getItem(CLE_BARRE) === "bas";
  let encre = null, manuscrit = null, ro = null, attente = null, propositions = null;
  const zonesVues = new Map(); // id -> { el, encre }
  const P = () => pages[i];
  const sauver = () => { clearTimeout(timer); timer = setTimeout(() => ctx.saveCahier(), 500); };
  const champ = (p, f) => (p.html?.[f] != null ? nettoyerHTML(p.html[f]) : esc(p[f]).replace(/\n/g, "<br>"));
  const toutesEncres = () => [encre, ...[...zonesVues.values()].map((z) => z.encre)].filter(Boolean);

  // ----- menu -----
  const bouton = (attrs, icone, libelle, extra = "") => `<button ${attrs} class="ch-b ${extra}" title="${esc(libelle)}" aria-label="${esc(libelle)}">${icone}<span>${esc(libelle)}</span></button>`;
  const ff = (k) => ECRITURES.find((p) => p[0] === k)?.[2] ?? POLICES[0][2];
  const nomEcriture = (k) => ECRITURES.find((p) => p[0] === k)?.[1] ?? "Cursive";
  const ptCourant = () => blocActif?.pt ?? (blocActif ? PT_BASE : R.pt);
  const ALIGN_IC = { left: "text-align-start", center: "text-align-center", right: "text-align-end" };
  const menuHTML = () => {
    const p = P(), texte = R.outil === "texte", encreOutil = ["stylo", "surligneur", "forme", "propre"].includes(R.outil);
    const pastille = R.outil === "surligneur" ? R.surligneur : texte ? R.couleurTexte : R.couleur;
    return `
      <div class="ch-groupe" aria-label="Outils">
        ${OUTILS.map(([k, icone, nom]) => bouton(`data-outil="${k}" ${k === "forme" ? `data-p="formes"` : ""}`, k === "forme" ? ic(FORMES.find((f) => f[0] === R.forme)[1]) : ic(icone), nom, R.outil === k ? "on" : "")).join("")}
      </div>
      <div class="ch-groupe" aria-label="Annuler">
        ${bouton(`data-a="annuler"`, ic("undo-2"), "Annuler")}
        ${bouton(`data-a="retablir"`, ic("redo-2"), "Rétablir")}
      </div>
      <div class="ch-groupe" aria-label="${texte ? "Mise en forme du texte" : "Réglages du trait"}">
        ${texte ? `
          <button data-p="ecriture" class="ch-b ch-large" title="Écriture" aria-label="Écriture"><b style="font-family:${esc(ff(p.ecriture))}">${esc(nomEcriture(p.ecriture))}</b><span>Écriture ${ic("chevron-down")}</span></button>
          <button data-p="taille" class="ch-b" title="Taille du texte" aria-label="Taille du texte"><b class="ch-pt">${ptCourant()}</b><span>Taille</span></button>
          ${bouton(`data-cmd="bold"`, ic("bold"), "Gras")}
          ${bouton(`data-cmd="underline"`, ic("underline"), "Souligner")}
          ${bouton(`data-cmd="strikeThrough"`, ic("strikethrough"), "Barrer")}
          ${bouton(`data-p="surligner"`, `<i class="ch-hl" style="--hl:${R.surligne}">${ic("highlighter")}</i>`, "Surligner")}
          ${bouton(`data-p="couleur"`, `<i class="ch-dot" style="background:${pastille}"></i>`, "Couleur")}
          ${bouton(`data-p="aligner" ${blocActif ? "" : "disabled"}`, ic(ALIGN_IC[blocActif?.align || "left"]), "Aligner")}
          ${bouton(`data-cmd="removeFormat"`, ic("remove-formatting"), "Effacer forme")}`
        : `
          ${bouton(`data-p="couleur"`, `<i class="ch-dot" style="background:${pastille}"></i>`, "Couleur")}
          ${encreOutil ? bouton(`data-p="epaisseur"`, `<i class="ch-ep" style="height:${3 + R.ep * 3}px"></i>`, "Épaisseur") : ""}`}
      </div>
      <div class="ch-groupe" aria-label="Insérer">
        ${bouton(`data-p="inserer"`, ic("square-plus"), "Insérer", calc || instruments?.actifs().length ? "on" : "")}
      </div>
      <span class="ch-grow"></span>
      <div class="ch-groupe" aria-label="Page">
        ${bouton(`data-p="papier"`, `<i class="ch-pap pap-${p.papier}"></i>`, PAPIERS.find((x) => x[0] === p.papier)?.[1] ?? "Papier")}
        <span class="ch-zoom">
          <button data-a="zoom-moins" class="ch-b ch-fl" title="Rétrécir la page" aria-label="Rétrécir la page" ${zoom <= ZOOM_MIN ? "disabled" : ""}>${ic("zoom-out")}</button>
          <button data-a="zoom-reset" class="ch-b ch-zoom-val" title="Taille réelle" aria-label="Revenir à 100 %"><b>${Math.round(zoom * 100)} %</b><span>Zoom</span></button>
          <button data-a="zoom-plus" class="ch-b ch-fl" title="Agrandir la page" aria-label="Agrandir la page" ${zoom >= ZOOM_MAX ? "disabled" : ""}>${ic("zoom-in")}</button>
        </span>
        <button data-a="prec" class="ch-b ch-fl" aria-label="Page précédente" ${i ? "" : "disabled"}>${ic("chevron-left")}</button>
        <span class="ch-num">Page<b>${i + 1} / ${pages.length}</b></span>
        <button data-a="suiv" class="ch-b ch-fl" aria-label="Page suivante" ${i < pages.length - 1 ? "" : "disabled"}>${ic("chevron-right")}</button>
        ${bouton(`data-a="nouvelle"`, ic("file-plus"), "Nouvelle page")}
        ${bouton(`data-p="page"`, ic("trash-2"), "Effacer")}
      </div>
      <button data-a="barre" class="ch-b ch-fl ch-pos" title="${bas ? "Mettre le menu en haut" : "Mettre le menu en bas"}" aria-label="${bas ? "Mettre le menu en haut" : "Mettre le menu en bas"}">${ic(bas ? "panel-top" : "panel-bottom")}</button>`;
  };
  const panneauHTML = (type) => {
    const p = P(), sel = selectionTexte();
    if (type === "formes") return `<div class="ch-p-titre">Formes</div>${FORMES.map(([k, icone, nom]) => `<button class="ch-ligne ${R.forme === k ? "on" : ""}" data-forme="${k}">${ic(icone)}${nom}</button>`).join("")}`;
    if (type === "ecriture") return `<div class="ch-p-titre">${sel ? "Écriture du texte sélectionné" : "Écriture de la page"}</div><div class="ch-col2">${ECRITURES.map(([k, nom, f]) => `<button class="ch-ligne ${!sel && p.ecriture === k ? "on" : ""}" data-ecr="${k}" style="font-family:${esc(f)}">${nom}</button>`).join("")}</div>`;
    if (type === "taille") { const cur = sel ? null : ptCourant(); return `<div class="ch-p-titre">${sel ? "Taille du texte sélectionné" : blocActif ? "Taille de ce texte" : "Taille du prochain texte"}</div><div class="ch-grille ch-pts">${POINTS.map((n) => `<button class="ch-c ${n === cur ? "on" : ""}" data-pt="${n}">${n}</button>`).join("")}</div>`; }
    if (type === "surligner") return `<div class="ch-p-titre">Surligner</div><div class="ch-grille">${SURLIGNEURS.map(([c, n]) => `<button class="ch-c ${c === R.surligne ? "on" : ""}" data-hl="${c}" aria-label="${n}" title="${n}"><i class="ch-dot" style="background:${c}"></i></button>`).join("")}</div><button class="ch-ligne" data-hl="transparent">${ic("x")}Enlever le surlignage</button>`;
    if (type === "aligner") return `<div class="ch-p-titre">Aligner ce texte</div>${[["left", "À gauche"], ["center", "Au centre"], ["right", "À droite"]].map(([k, nom]) => `<button class="ch-ligne ${(blocActif?.align || "left") === k ? "on" : ""}" data-align="${k}">${ic(ALIGN_IC[k])}${nom}</button>`).join("")}`;
    if (type === "inserer") return `<div class="ch-p-titre">Insérer</div>
      <button class="ch-ligne ${p.blocs?.some((b) => b.role === "date") ? "on" : ""}" data-ins="date">${ic("calendar")}Date</button>
      <button class="ch-ligne" data-ins="zone">${ic("image-plus")}Zone de dessin</button>
      <button class="ch-ligne ${calc ? "on" : ""}" data-ins="calc">${ic("calculator")}Calculatrice</button>
      <div class="ch-p-titre">Instruments</div>
      ${INSTRUMENTS.map(([k, icone, nom]) => `<button class="ch-ligne ${instruments?.actifs().includes(k) ? "on" : ""}" data-ins="${k}">${ic(icone)}${nom}</button>`).join("")}`;
    if (type === "couleur") {
      const hl = R.outil === "surligneur", liste = hl ? SURLIGNEURS : R.outil === "texte" ? COULEURS_TEXTE : COULEURS, cur = hl ? R.surligneur : R.outil === "texte" ? R.couleurTexte : R.couleur;
      return `<div class="ch-p-titre">${R.outil === "texte" ? (sel ? "Couleur du texte sélectionné" : "Couleur du texte") : "Couleur du trait"}</div><div class="ch-grille">${liste.map(([c, n]) => `<button class="ch-c ${c === cur ? "on" : ""}" data-c="${c}" aria-label="${n}" title="${n}"><i class="ch-dot" style="background:${c}"></i></button>`).join("")}</div>`;
    }
    if (type === "epaisseur") return `<div class="ch-p-titre">Épaisseur</div>${EPAISSEURS.map((nom, k) => `<button class="ch-ligne ${R.ep === k ? "on" : ""}" data-ep="${k}"><i class="ch-ep" style="height:${3 + k * 3}px"></i>${nom}</button>`).join("")}`;
    if (type === "papier") return `<div class="ch-p-titre">Papier</div>${PAPIERS.map(([k, nom]) => `<button class="ch-ligne ${p.papier === k ? "on" : ""}" data-pap="${k}"><i class="ch-pap pap-${k}"></i>${nom}</button>`).join("")}
      <div class="ch-p-titre">Taille des lignes</div>${TAILLES_PAGE.map(([nom], k) => `<button class="ch-ligne ${(p.taille ?? 1) === k ? "on" : ""}" data-lignes="${k}"><b style="font-size:${14 + k * 5}px">A</b>${nom}</button>`).join("")}`;
    if (type === "page") return `<div class="ch-p-titre">Effacer</div>
      <button class="ch-ligne" data-a="vider-stylo">${ic("eraser")}Tout le stylet de la page</button>
      <button class="ch-ligne" data-a="vider-zones">${ic("x")}Les zones de dessin</button>
      <button class="ch-ligne ch-danger" data-a="supprimer">${ic("file-x")}Supprimer la page</button>`;
    return "";
  };
  const fermerPanneau = () => { panneau?.remove(); panneau = null; };
  const ouvrirPanneau = (type, depuis) => {
    if (panneau?.dataset.type === type) return fermerPanneau();
    fermerPanneau();
    panneau = document.createElement("div");
    panneau.className = "ch-panneau"; panneau.dataset.type = type;
    panneau.innerHTML = panneauHTML(type);
    const menu = el.querySelector(".ch-menu"); menu.appendChild(panneau);
    const rm = menu.getBoundingClientRect(), rd = depuis.getBoundingClientRect(), z = zoomDe(menu); // écran → px CSS
    panneau.style.left = Math.max(4, Math.min((rd.left - rm.left) / z, rm.width / z - panneau.offsetWidth - 4)) + "px";
    if (bas) panneau.style.bottom = (rm.bottom - rd.top) / z + 6 + "px"; else panneau.style.top = (rd.bottom - rm.top) / z + 6 + "px";
  };
  const majMenu = () => {
    const menu = el.querySelector(".ch-menu"); if (!menu) return;
    const t = panneau?.dataset.type; fermerPanneau();
    menu.innerHTML = menuHTML();
    const a = el.querySelector("[data-a=annuler]"), r = el.querySelector("[data-a=retablir]");
    if (R.outil !== "texte") { a.disabled = !derniere?.peutAnnuler(); r.disabled = !derniere?.peutRetablir(); }
    serrer();
    if (t) { const src = menu.querySelector(`[data-p="${t}"]`); if (src) ouvrirPanneau(t, src); }
  };
  // Si le menu passe sur deux lignes, on resserre les boutons (les libellés restent).
  const serrer = () => {
    const menu = el.querySelector(".ch-menu"); if (!menu) return;
    menu.classList.remove("serre");
    const ligne = menu.firstElementChild?.offsetTop ?? 0;
    if ([...menu.children].some((g) => g.classList.contains("ch-groupe") && g.offsetTop > ligne + 10)) menu.classList.add("serre");
  };

  // ----- page -----
  const render = () => {
    finir();
    const p = P();
    p.zones ??= []; migrer(p);
    const ecr = BASE_ECR.has(p.ecriture) ? p.ecriture : "plus";
    el.innerHTML = `
      <div class="ch ${bas ? "bas" : ""}" data-outil="${R.outil}">
        <div class="ch-menu" role="toolbar" aria-label="Cahier">${menuHTML()}</div>
        <div class="ch-feuille">
          <div class="cahier pap-${p.papier} ecr-${ecr}" id="pg" style="--k:${kPage() * zoom};--z:${zoom};width:${zoom * 100}%;--ff:${esc(ff(p.ecriture))}">
            <div class="ch-blocs"></div>
            ${p.dessin ? `<img class="cahier-dessin" src="${esc(p.dessin)}" alt="">` : ""}
            <div class="cahier-encre rc-board"></div>
            <div class="ch-zones"></div>
            <div class="ch-manuscrit rc-board"></div>
          </div>
        </div>
      </div>`;
    const pg = el.querySelector("#pg");
    encre = creerEncre(pg.querySelector(".cahier-encre"), { ecouterClavier: false, onChange: () => { P().encre = encre.donnees(); sauver(); majAnnuler(); } });
    encre.charger(p.encre);
    encre.el.addEventListener("pointerdown", () => { derniere = encre; }, true);
    manuscrit = creerEncre(pg.querySelector(".ch-manuscrit"), { ecouterClavier: false, onChange: () => programmerReconnaissance() });
    manuscrit.regler({ outil: "stylo", couleur: "#7a6cf0", ep: 1 });
    derniere = encre;
    for (const z of p.zones) creerZone(z);
    for (const b of p.blocs) creerBloc(b);
    instruments = creerInstruments(pg, { u: () => pg.offsetWidth / REF, cm: () => 60 * kPage() * zoom, encre: () => encre, stylo: () => R.outil === "stylo" });
    instruments.charger(instEtat);
    if (calc) { calc = null; ouvrirCalc(); }
    ro = new ResizeObserver(() => { placerZones(); placerBlocs(); serrer(); }); ro.observe(pg);
    appliquerOutil();
  };
  const finir = () => {
    ro?.disconnect(); ro = null; clearTimeout(attente); propositions?.remove(); propositions = null;
    encre?.detruire(); manuscrit?.detruire(); encre = manuscrit = null;
    if (instruments) { instEtat = instruments.etat(); instruments.detruire(); instruments = null; }
    if (calc) { calcPos = { left: calc.el.style.left, top: calc.el.style.top }; calc.detruire(); }
    zonesVues.forEach((z) => z.encre.detruire()); zonesVues.clear();
    fermerPanneau();
  };
  const appliquerOutil = () => {
    const ch = el.querySelector(".ch"); ch.dataset.outil = R.outil;
    const encreActive = !["texte", "propre", "deplacer"].includes(R.outil);
    const reg = { outil: R.outil === "propre" ? "stylo" : R.outil, forme: R.forme, couleur: R.couleur, surligneur: R.surligneur, ep: R.ep };
    for (const e of toutesEncres()) { if (encreActive) e.regler(reg); e.activer(encreActive); }
    manuscrit.activer(R.outil === "propre");
    el.querySelectorAll("#pg [data-bloc]").forEach((n) => { n.contentEditable = R.outil === "texte" ? "true" : "false"; });
    if (R.outil !== "texte") { desactiverBloc(); if (editable(getSelection().anchorNode)) getSelection().removeAllRanges(); }
    if (R.outil !== "propre") { clearTimeout(attente); propositions?.remove(); propositions = null; }
    majMenu();
  };
  const majAnnuler = () => {
    const a = el.querySelector("[data-a=annuler]"), r = el.querySelector("[data-a=retablir]");
    if (a && R.outil !== "texte") { a.disabled = !derniere?.peutAnnuler(); r.disabled = !derniere?.peutRetablir(); }
  };

  // ----- zones de dessin -----
  const unite = () => (el.querySelector("#pg")?.getBoundingClientRect().width || REF) / REF;
  const creerZone = (z) => {
    const pg = el.querySelector("#pg"), box = document.createElement("div");
    box.className = "ch-zone"; box.dataset.id = z.id;
    box.innerHTML = `<div class="ch-zone-barre"><span class="ch-zone-poignee" title="Déplacer la zone">${ic("grip-vertical")}<span>Zone de dessin</span></span><button class="ch-zone-x" aria-label="Supprimer la zone" title="Supprimer la zone">${ic("x")}</button></div>
      <div class="ch-zone-dessin"></div><div class="ch-zone-redim" title="Agrandir ou réduire"></div>`;
    pg.querySelector(".ch-zones").appendChild(box);
    const e = creerEncre(box.querySelector(".ch-zone-dessin"), { ecouterClavier: false, onChange: () => { z.encre = e.donnees(); sauver(); majAnnuler(); } });
    e.charger(z.encre);
    e.el.addEventListener("pointerdown", () => { derniere = e; }, true);
    zonesVues.set(z.id, { el: box, encre: e, z });
    placerZone(z);
    box.querySelector(".ch-zone-x").addEventListener("click", () => {
      if (!e.vide() && !confirm("Supprimer cette zone et son dessin ?")) return;
      e.detruire(); box.remove(); zonesVues.delete(z.id); P().zones = P().zones.filter((x) => x !== z); if (derniere === e) derniere = encre; sauver(); majAnnuler();
    });
    glisserZone(box.querySelector(".ch-zone-poignee"), z, "deplacer");
    glisserZone(box, z, "deplacer", () => R.outil === "deplacer");
    glisserZone(box.querySelector(".ch-zone-redim"), z, "taille");
    return e;
  };
  const placerZone = (z) => {
    const v = zonesVues.get(z.id); if (!v) return;
    const u = unite();
    Object.assign(v.el.style, { left: z.x * u + "px", top: z.y * u + "px", width: z.w * u + "px", height: z.h * u + "px" });
  };
  const placerZones = () => P().zones?.forEach(placerZone);
  const glisserZone = (poignee, z, mode, garde) => {
    let g = null;
    poignee.addEventListener("pointerdown", (ev) => {
      if (ev.target.closest("button") || (garde && !garde())) return;
      ev.preventDefault(); ev.stopPropagation();
      try { poignee.setPointerCapture(ev.pointerId); } catch {}
      g = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, z: { ...z } };
      zonesVues.get(z.id)?.el.classList.add("bouge");
    });
    poignee.addEventListener("pointermove", (ev) => {
      if (!g || ev.pointerId !== g.id) return;
      const u = unite(), dx = (ev.clientX - g.x) / u, dy = (ev.clientY - g.y) / u;
      const hPage = (el.querySelector("#pg")?.getBoundingClientRect().height || 800) / u;
      if (mode === "deplacer") { z.x = Math.max(0, Math.min(REF - z.w, g.z.x + dx)); z.y = Math.max(0, Math.min(hPage - 40, g.z.y + dy)); }
      else { z.w = Math.max(120, Math.min(REF - z.x, g.z.w + dx)); z.h = Math.max(90, g.z.h + dy); }
      placerZone(z);
    });
    const lacher = (ev) => { if (!g || ev.pointerId !== g.id) return; g = null; zonesVues.get(z.id)?.el.classList.remove("bouge"); z.x = Math.round(z.x); z.y = Math.round(z.y); z.w = Math.round(z.w); z.h = Math.round(z.h); sauver(); };
    for (const t of ["pointerup", "pointercancel", "lostpointercapture"]) poignee.addEventListener(t, lacher);
  };
  const ajouterZone = () => {
    const f = el.querySelector(".ch-feuille"), u = unite();
    const z = { id: uid(), x: 560, y: Math.round((f.scrollTop + 80) / u), w: 380, h: 280, encre: null };
    P().zones.push(z); creerZone(z); sauver();
    if (["texte", "propre", "gomme", "deplacer"].includes(R.outil)) R.outil = "stylo";
    appliquerOutil();
  };

  // ----- texte : sélection, écriture et taille par morceau -----
  const editable = (n) => n?.nodeType === 3 ? n.parentElement?.closest("#pg [data-bloc]") : n?.closest?.("#pg [data-bloc]");
  const selectionTexte = () => plage && !plage.collapsed && editable(plage.commonAncestorContainer) ? plage : null;
  const memoSel = () => { const s = getSelection(); if (s.rangeCount && editable(s.anchorNode)) plage = s.getRangeAt(0).cloneRange(); };
  document.addEventListener("selectionchange", memoSel);
  const restaurer = () => {
    if (!plage) return null;
    const champ = editable(plage.commonAncestorContainer) ?? editable(plage.startContainer); if (!champ) return null;
    champ.focus({ preventScroll: true });
    const s = getSelection(); s.removeAllRanges(); s.addRange(plage);
    document.execCommand("styleWithCSS", false, true);
    return champ;
  };
  // Texte brut de la page (lu par le reste de l'application), dans l'ordre de lecture des blocs.
  const majTexte = () => { const p = P(); p.texte = [...p.blocs].sort((u, v) => u.ligne - v.ligne || u.x - v.x).map((x) => el.querySelector(`[data-bloc="${x.id}"]`)?.innerText ?? "").filter((t) => t.trim()).join("\n"); };
  const enregistrerChamp = (n) => {
    const p = P(), b = p.blocs.find((x) => x.id === n.dataset.bloc); if (!b) return;
    b.html = nettoyerHTML(n.innerHTML);
    majTexte(); sauver(); ajusterHauteur();
  };

  // ----- blocs de texte posés sur la page -----
  // Position : x en unités de page (largeur 1000), « ligne » = numéro de ligne du cahier (le texte reste sur les lignes).
  const kPage = () => TAILLES_PAGE[P().taille ?? 1]?.[1] ?? 1;
  const hLigne = () => 48 * kPage() * zoom;
  let blocActif = null;
  const vueBloc = (id) => el.querySelector(`.ch-bloc[data-id="${id}"]`);
  const creerBloc = (b) => {
    const box = document.createElement("div");
    box.className = `ch-bloc ${b.role ? "ch-" + b.role : ""}`; box.dataset.id = b.id;
    box.innerHTML = `<div class="ch-bloc-txt" data-bloc="${b.id}" contenteditable="${R.outil === "texte"}" spellcheck="false">${nettoyerHTML(b.html)}</div><span class="ch-bloc-larg" title="Élargir ou rétrécir"></span><button class="ch-bloc-x" data-bloc-x="${b.id}" title="Supprimer ce texte" aria-label="Supprimer ce texte">${ic("x")}</button>`;
    el.querySelector(".ch-blocs").appendChild(box);
    placerBloc(b);
    glisserBloc(box.querySelector(".ch-bloc-larg"), b, "largeur");
    glisserBloc(box, b, "deplacer", (ev) => R.outil === "deplacer" && !ev.target.closest(".ch-bloc-larg, .ch-bloc-x"));
    return box;
  };
  const placerBloc = (b) => {
    const v = vueBloc(b.id); if (!v) return;
    const u = unite(), L = hLigne(), em = (b.pt ?? PT_BASE) / PT_BASE, n = Math.max(1, Math.ceil(em / 1.6 - 0.001));
    // Aligné à gauche, le bloc s'arrête à la fin du texte : on peut toucher juste à droite pour écrire ailleurs.
    const gauche = (b.align || "left") === "left";
    // Un texte en grande taille prend plusieurs lignes du cahier ; sa ligne de base reste sur la ligne touchée
    // (dans une ligne normale, l'écriture se pose à 72 % de la hauteur).
    Object.assign(v.style, { left: b.x * u + "px", top: ((b.ligne + 1) + 0.72 - n / 2 - 0.22 * em) * L + "px", width: gauche ? "" : b.w * u + "px", maxWidth: b.w * u + "px", textAlign: b.align || "left" });
    const t = v.firstElementChild;
    if (b.pt && b.pt !== PT_BASE) t.style.setProperty("--pt", b.pt / PT_BASE); else t.style.removeProperty("--pt");
    t.style.lineHeight = t.style.minHeight = n > 1 ? `calc(var(--l) * ${n})` : "";
  };
  const placerBlocs = () => { P().blocs?.forEach(placerBloc); ajusterHauteur(); };
  // La page s'allonge si des textes ou des zones descendent plus bas que l'écran.
  const ajusterHauteur = () => {
    const pg = el.querySelector("#pg"); if (!pg) return;
    let bas = 0;
    pg.querySelectorAll(".ch-bloc, .ch-zone").forEach((n) => { bas = Math.max(bas, n.offsetTop + n.offsetHeight); });
    pg.style.minHeight = `max(100%, ${Math.round(bas + hLigne() * 3)}px)`;
  };
  const activerBloc = (b) => {
    const avant = blocActif;
    if (avant && avant.id !== b?.id) { el.querySelectorAll(".ch-bloc.actif").forEach((n) => n.classList.remove("actif")); if (!(vueBloc(avant.id)?.innerText ?? "").trim()) { blocActif = null; supprimerBloc(avant); } }
    blocActif = b; if (b) vueBloc(b.id)?.classList.add("actif");
    if (avant?.id !== b?.id) majMenu(); // taille et alignement du texte touché
  };
  const desactiverBloc = () => {
    const b = blocActif; activerBloc(null);
    // un bloc laissé vide disparaît
    if (b && !(vueBloc(b.id)?.innerText ?? "").trim()) supprimerBloc(b);
  };
  const supprimerBloc = (b) => {
    const p = P(); vueBloc(b.id)?.remove(); p.blocs = p.blocs.filter((x) => x !== b);
    if (blocActif === b) activerBloc(null);
    majTexte(); sauver(); ajusterHauteur(); majMenu();
  };
  const nouveauBloc = (x, ligne, html = "", extra = {}) => {
    const p = P(), b = { id: uid(), x: Math.round(Math.max(0, Math.min(REF - 120, x))), ligne: Math.max(0, ligne), w: 0, align: "left", html, ...(R.pt !== PT_BASE && !extra.role ? { pt: R.pt } : {}), ...extra };
    b.w = extra.w ?? Math.max(200, REF - b.x - 15);
    if (b.x + b.w > REF) b.x = REF - b.w;
    p.blocs.push(b); creerBloc(b); majTexte(); sauver(); ajusterHauteur();
    return b;
  };
  const focaliserFin = (n) => { n.focus({ preventScroll: true }); const r = document.createRange(); r.selectNodeContents(n); r.collapse(false); const s = getSelection(); s.removeAllRanges(); s.addRange(r); };
  const glisserBloc = (poignee, bRef, mode, garde) => {
    let g = null;
    poignee.addEventListener("pointerdown", (ev) => {
      const b = typeof bRef === "function" ? bRef() : bRef; if (!b || (garde && !garde(ev))) return;
      ev.preventDefault(); ev.stopPropagation();
      try { poignee.setPointerCapture(ev.pointerId); } catch {}
      g = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, b, o: { ...b } };
      vueBloc(b.id)?.classList.add("bouge");
    });
    poignee.addEventListener("pointermove", (ev) => {
      if (!g || ev.pointerId !== g.id) return;
      const u = unite(), dx = (ev.clientX - g.x) / u, b = g.b;
      if (mode === "deplacer") {
        // aligné à gauche, le bloc fait la largeur de son texte : c'est elle qui compte pour ne pas sortir de la page
        const gauche = (b.align || "left") === "left", larg = gauche ? (vueBloc(b.id)?.getBoundingClientRect().width ?? 0) / u : b.w;
        b.x = Math.round(Math.max(0, Math.min(REF - Math.min(larg, REF), g.o.x + dx)));
        if (gauche) b.w = Math.round(Math.max(120, Math.min(g.o.w, REF - b.x - 15)));
        b.ligne = Math.max(0, g.o.ligne + Math.round((ev.clientY - g.y) / hLigne()));
      }
      else b.w = Math.round(Math.max(120, Math.min(REF - b.x, g.o.w + dx)));
      placerBloc(b);
    });
    const lacher = (ev) => { if (!g || ev.pointerId !== g.id) return; vueBloc(g.b.id)?.classList.remove("bouge"); g = null; sauver(); ajusterHauteur(); };
    for (const t of ["pointerup", "pointercancel", "lostpointercapture"]) poignee.addEventListener(t, lacher);
  };
  const appliquer = (cmd, v) => {
    const champ = restaurer(); if (!champ) return;
    document.execCommand(cmd, false, v ?? null);
    enregistrerChamp(champ);
  };
  // Taille d'un morceau : le navigateur ne sait poser que des tailles fixes ; on les remplace par des em
  // pour que le texte suive la taille de la page.
  const tailleSelection = (em) => {
    const champ = restaurer(); if (!champ) return;
    document.execCommand("fontSize", false, "7");
    champ.querySelectorAll('font[size="7"]').forEach((f) => { const s = document.createElement("span"); s.style.fontSize = em; s.append(...f.childNodes); f.replaceWith(s); });
    champ.querySelectorAll("span").forEach((s) => { if (/xxx-large|-webkit-xxx-large/.test(s.style.fontSize)) s.style.fontSize = em; });
    enregistrerChamp(champ);
  };
  const ecritureSelection = (k) => {
    const champ = restaurer(); if (!champ) return;
    if (k === "capitales") { document.execCommand("insertText", false, getSelection().toString().toUpperCase()); }
    else document.execCommand("fontName", false, ff(k));
    enregistrerChamp(champ);
  };

  // ----- mettre au propre : stylet -> texte -----
  const programmerReconnaissance = () => {
    clearTimeout(attente); propositions?.remove(); propositions = null;
    if (manuscrit.vide()) return;
    attente = setTimeout(lancerReconnaissance, 1300);
  };
  const traitsManuscrit = () => {
    const u = unite();
    return manuscrit.donnees().o.filter((o) => o.k === "s" || o.k === "l").map((o) => (o.k === "s" ? o.p : [[o.p[0], o.p[1]], [o.p[2], o.p[3]]])).map((pts) => [pts.map((q) => Math.round(q[0] * u)), pts.map((q) => Math.round(q[1] * u))]);
  };
  const lancerReconnaissance = async () => {
    const traits = traitsManuscrit(); if (!traits.length) return;
    const xs = traits.flatMap((t) => t[0]), ys = traits.flatMap((t) => t[1]);
    const boite = { x1: Math.min(...xs), y1: Math.min(...ys), x2: Math.max(...xs), y2: Math.max(...ys) };
    montrerPropositions(boite, null);
    try {
      const pg = el.querySelector("#pg"), r = pg.getBoundingClientRect();
      const res = await reconnaitreEcriture(traits, r.width, r.height);
      if (manuscrit && traitsManuscrit().length === traits.length) montrerPropositions(boite, res.length ? res : []);
    } catch (err) {
      if (err.message === "accord") return montrerPropositions(boite, { accord: true });
      montrerPropositions(boite, err.message === "hors-ligne" ? "Mettre au propre a besoin d'internet sur cet ordinateur." : "La reconnaissance n'a pas répondu. Réessaie.");
    }
  };
  const montrerPropositions = (boite, res) => {
    propositions?.remove();
    const pg = el.querySelector("#pg"); if (!pg) return;
    propositions = document.createElement("div");
    propositions.className = "ch-props";
    propositions.innerHTML = res === null ? `<span class="ch-props-att">Lecture de l'écriture…</span>`
      : res.accord ? (accordEcritureGoogle() === "non"
        ? `<span class="ch-props-att">Mettre au propre est désactivé sur cet appareil (service de Google refusé).</span><button data-props="google-oui">Activer</button><button data-props="effacer" aria-label="Effacer l'écriture">${ic("x")}</button>`
        : `<span class="ch-props-att">Sur cet appareil, la lecture de l'écriture passe par un service de Google : les traits écrits lui sont envoyés.</span><button data-props="google-oui" class="on">Accepter</button><button data-props="google-non">Refuser</button>`)
      : typeof res === "string" ? `<span class="ch-props-att">${esc(res)}</span><button data-props="effacer" aria-label="Effacer l'écriture">${ic("x")}</button>`
      : res.length ? `${res.slice(0, 4).map((t, k) => `<button data-props="mot" data-t="${esc(t)}" class="${k ? "" : "on"}">${esc(t)}</button>`).join("")}<button data-props="effacer" aria-label="Effacer l'écriture" title="Effacer">${ic("x")}</button>`
      : `<span class="ch-props-att">Écriture non reconnue.</span><button data-props="effacer" aria-label="Effacer l'écriture">${ic("x")}</button>`;
    pg.appendChild(propositions);
    const top = boite.y2 + 10 + propositions.offsetHeight < pg.clientHeight ? boite.y2 + 10 : Math.max(0, boite.y1 - propositions.offsetHeight - 10);
    propositions.style.left = Math.max(4, Math.min(boite.x1, pg.clientWidth - propositions.offsetWidth - 4)) + "px";
    propositions.style.top = top + "px";
    propositions.dataset.x = boite.x1; propositions.dataset.y = (boite.y1 + boite.y2) / 2; propositions.dataset.yb = boite.y2;
  };
  // Le texte reconnu s'insère là où on a écrit (dans le titre ou le texte), sinon à la fin du texte.
  const insererReconnu = (texte, x, y, yBas) => {
    const pg = el.querySelector("#pg"), r = pg.getBoundingClientRect();
    el.querySelectorAll("#pg [data-bloc]").forEach((n) => { n.contentEditable = "true"; });
    el.querySelector(".ch").dataset.outil = "texte"; // les textes redeviennent touchables le temps de trouver l'endroit visé
    let range = document.caretRangeFromPoint?.(r.left + x, r.top + y);
    if (!range && document.caretPositionFromPoint) { const c = document.caretPositionFromPoint(r.left + x, r.top + y); if (c) { range = document.createRange(); range.setStart(c.offsetNode, c.offset); } }
    const champ = range && editable(range.startContainer);
    if (champ) {
      // écrit par-dessus un texte : on l'insère à cet endroit
      const avant = range.startContainer.nodeType === 3 ? range.startContainer.textContent.slice(0, range.startOffset) : "";
      if (avant && !/\s$/.test(avant)) texte = " " + texte;
      champ.focus({ preventScroll: true });
      const s = getSelection(); s.removeAllRanges(); s.addRange(range);
      document.execCommand("insertText", false, texte);
      enregistrerChamp(champ); s.removeAllRanges();
    } else {
      // ailleurs : un nouveau bloc, posé sur la ligne où l'on a écrit
      const L = hLigne(), ligne = Math.max(0, Math.round((yBas - 0.72 * L) / L) - 1);
      nouveauBloc(x / unite(), ligne, esc(texte));
    }
    appliquerOutil();
  };


  // La date n'est plus imposée : Insérer > Date l'ajoute (date du jour) ou la retire.
  const basculerDate = () => {
    const d = P().blocs.find((b) => b.role === "date");
    if (d) supprimerBloc(d); else { nouveauBloc(480, 0, esc(dateLongue()), { role: "date", w: 500, align: "right" }); if (R.outil !== "texte") { R.outil = "texte"; appliquerOutil(); } }
    majMenu();
  };

  // ----- calculatrice -----
  const ouvrirCalc = () => {
    const ch = el.querySelector(".ch"); if (!ch || calc) return;
    calc = creerCalculatrice(ch, { ic, fermer: () => { fermerCalc(); majMenu(); } });
    if (calcPos) Object.assign(calc.el.style, calcPos);
  };
  const fermerCalc = () => { if (!calc) return; calcPos = { left: calc.el.style.left, top: calc.el.style.top }; calc.detruire(); calc = null; };

  // ----- zoom de la page (boutons, Ctrl + molette, deux doigts) -----
  // La page entière grandit : largeur, lignes, texte, encre et instruments ensemble. Gardé sur cet appareil.
  const PALIERS = [0.5, 0.67, 0.75, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2, 2.5, 3];
  const zoomer = (z, cx, cy) => {
    z = Math.round(Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z)) * 100) / 100;
    const f = el.querySelector(".ch-feuille"), pg = el.querySelector("#pg"); if (!f || !pg || z === zoom) return;
    const rf = f.getBoundingClientRect(), zf = zoomDe(f);
    const ax = cx != null ? (cx - rf.left) / zf : f.clientWidth / 2, ay = cy != null ? (cy - rf.top) / zf : f.clientHeight / 2;
    const px = (f.scrollLeft + ax - pg.offsetLeft) / zoom, py = (f.scrollTop + ay - pg.offsetTop) / zoom; // point fixe, à zoom 1
    zoom = z; try { localStorage.setItem(CLE_ZOOM, String(z)); } catch {}
    pg.style.setProperty("--k", kPage() * zoom); pg.style.setProperty("--z", zoom); pg.style.width = zoom * 100 + "%";
    placerZones(); placerBlocs(); instruments?.maj();
    f.scrollLeft = px * zoom + pg.offsetLeft - ax; f.scrollTop = py * zoom + pg.offsetTop - ay;
    const v = el.querySelector(".ch-zoom-val b"); if (v) v.textContent = Math.round(zoom * 100) + " %";
    el.querySelector("[data-a=zoom-moins]")?.toggleAttribute("disabled", zoom <= ZOOM_MIN);
    el.querySelector("[data-a=zoom-plus]")?.toggleAttribute("disabled", zoom >= ZOOM_MAX);
  };
  let pince = null;
  el.addEventListener("touchstart", (e) => {
    if (e.touches.length !== 2 || !e.target.closest?.(".ch-feuille")) return;
    const [a, b] = e.touches;
    pince = { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1, z: zoom };
    toutesEncres().forEach((x) => x.interrompre()); manuscrit?.interrompre(); appuiPage = null; // pas de trait ni de texte
  }, { passive: true });
  el.addEventListener("touchmove", (e) => {
    if (!pince || e.touches.length !== 2) return;
    if (e.cancelable) e.preventDefault();
    const [a, b] = e.touches;
    zoomer((pince.z * Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)) / pince.d, (a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2);
  }, { passive: false });
  el.addEventListener("touchend", (e) => { if (e.touches.length < 2) pince = null; });
  el.addEventListener("wheel", (e) => {
    if (!e.ctrlKey || !e.target.closest?.(".ch-feuille")) return;
    e.preventDefault(); zoomer(zoom * Math.exp(-e.deltaY * 0.01), e.clientX, e.clientY);
  }, { passive: false });

  // ----- événements -----
  el.addEventListener("pointerdown", (e) => {
    // Les boutons du menu gardent la sélection du texte (sinon « Gras » n'aurait plus rien à mettre en gras).
    if (e.target.closest(".ch-menu button, .ch-props button")) e.preventDefault();
    if (panneau && !e.target.closest(".ch-panneau, [data-p]")) fermerPanneau();
  }, true);
  el.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b || !el.contains(b)) return;
    const d = b.dataset, p = P();
    if (d.blocX) { const x = P().blocs.find((v) => v.id === d.blocX); if (x) supprimerBloc(x); return; }
    if (d.props === "mot") { const x = +propositions.dataset.x, y = +propositions.dataset.y, yb = +propositions.dataset.yb; propositions.remove(); propositions = null; manuscrit.charger(null); insererReconnu(d.t, x, y, yb); return; }
    if (d.props === "google-oui" || d.props === "google-non") { accordEcritureGoogle(d.props === "google-oui"); propositions?.remove(); propositions = null; if (d.props === "google-oui") lancerReconnaissance(); else manuscrit.charger(null); return; }
    if (d.props === "effacer") { propositions?.remove(); propositions = null; manuscrit.charger(null); return; }
    if (!b.closest(".ch-menu")) return;
    if (d.p === "formes" && R.outil !== "forme") { R.outil = "forme"; appliquerOutil(); ouvrirPanneau("formes", el.querySelector('[data-p="formes"]')); return; }
    if (d.p) return ouvrirPanneau(d.p, b);
    if (d.outil) { R.outil = d.outil; fermerPanneau(); appliquerOutil(); return; }
    if (d.cmd) return appliquer(d.cmd, d.v);
    if (d.forme) { R.forme = d.forme; R.outil = "forme"; fermerPanneau(); appliquerOutil(); return; }
    if (d.ecr) { if (selectionTexte()) ecritureSelection(d.ecr); else { p.ecriture = d.ecr; sauver(); render(); } fermerPanneau(); return; }
    if (d.pt) {
      const n = +d.pt; fermerPanneau();
      if (selectionTexte()) tailleSelection(emDe(n));
      else if (blocActif) { if (n === PT_BASE) delete blocActif.pt; else blocActif.pt = n; placerBloc(blocActif); ajusterHauteur(); sauver(); }
      R.pt = n; majMenu(); return;
    }
    if (d.lignes) { p.taille = +d.lignes; sauver(); render(); return; }
    if (d.hl) {
      fermerPanneau();
      if (d.hl !== "transparent") R.surligne = d.hl;
      // sans sélection : tout le texte touché
      if (!selectionTexte() && blocActif) { const n = el.querySelector(`[data-bloc="${blocActif.id}"]`); if (n) { const r = document.createRange(); r.selectNodeContents(n); plage = r; } }
      appliquer("hiliteColor", d.hl); majMenu(); return;
    }
    if (d.align) { fermerPanneau(); if (blocActif) { blocActif.align = d.align; if (!blocActif.w) blocActif.w = REF - blocActif.x - 15; placerBloc(blocActif); sauver(); } majMenu(); return; }
    if (d.ins) {
      fermerPanneau();
      if (d.ins === "zone") return ajouterZone();
      if (d.ins === "date") return basculerDate();
      if (d.ins === "calc") { if (calc) fermerCalc(); else ouvrirCalc(); majMenu(); return; }
      const f = el.querySelector(".ch-feuille"), pg = el.querySelector("#pg");
      instruments.basculer(d.ins, { x: f.scrollLeft - pg.offsetLeft, y: f.scrollTop }); majMenu(); return;
    }
    if (d.c) {
      if (R.outil === "surligneur") R.surligneur = d.c;
      else if (R.outil === "texte") { R.couleurTexte = d.c; if (selectionTexte()) appliquer("foreColor", d.c); }
      else R.couleur = d.c;
      fermerPanneau(); appliquerOutil(); return;
    }
    if (d.ep) { R.ep = +d.ep; fermerPanneau(); appliquerOutil(); return; }
    if (d.pap) { p.papier = d.pap; sauver(); render(); return; }
    const a = d.a;
    if (a === "zoom-moins") return zoomer(PALIERS.slice().reverse().find((v) => v < zoom - 0.01) ?? ZOOM_MIN);
    if (a === "zoom-plus") return zoomer(PALIERS.find((v) => v > zoom + 0.01) ?? ZOOM_MAX);
    if (a === "zoom-reset") return zoomer(1);
    if (a === "prec" && i > 0) { i--; render(); }
    if (a === "suiv" && i < pages.length - 1) { i++; render(); }
    if (a === "nouvelle") { pages.push(vierge(p)); i = pages.length - 1; sauver(); render(); }
    if (a === "vider-stylo") { fermerPanneau(); if (confirm("Effacer tout ce qui est écrit au stylet sur cette page ?")) { p.dessin = ""; p.encre = null; sauver(); render(); } }
    if (a === "vider-zones") { fermerPanneau(); if (p.zones.length && confirm("Supprimer toutes les zones de dessin de cette page ?")) { p.zones = []; sauver(); render(); } }
    if (a === "supprimer") { fermerPanneau(); if (confirm("Supprimer cette page ?")) { pages.splice(i, 1); if (!pages.length) pages.push(vierge()); i = Math.min(i, pages.length - 1); sauver(); render(); } }
    if (a === "annuler") { if (R.outil === "texte") { restaurer(); document.execCommand("undo"); } else derniere?.annuler(); }
    if (a === "retablir") { if (R.outil === "texte") { restaurer(); document.execCommand("redo"); } else derniere?.retablir(); }
    if (a === "barre") { bas = !bas; localStorage.setItem(CLE_BARRE, bas ? "bas" : "haut"); el.querySelector(".ch").classList.toggle("bas", bas); majMenu(); }
  });
  el.addEventListener("input", (e) => { const n = e.target.closest?.("#pg [data-bloc]"); if (n) enregistrerChamp(n); });
  el.addEventListener("focusin", (e) => { const n = e.target.closest?.("#pg [data-bloc]"); if (n && R.outil === "texte") activerBloc(P().blocs.find((b) => b.id === n.dataset.bloc)); });
  el.addEventListener("focusout", (e) => {
    const n = e.target.closest?.("#pg [data-bloc]"); if (!n) return;
    setTimeout(() => { if (!el.contains(document.activeElement) || !document.activeElement.closest?.(`[data-bloc="${n.dataset.bloc}"]`)) { if (blocActif?.id === n.dataset.bloc) desactiverBloc(); } }, 0);
  });
  // Coller : le texte seul (pas les couleurs et polices d'une page web).
  el.addEventListener("paste", (e) => { if (!e.target.closest?.("#pg [data-bloc]")) return; e.preventDefault(); document.execCommand("insertText", false, e.clipboardData.getData("text/plain")); });
  // Toucher la page hors d'un texte pose un nouveau bloc à cet endroit, comme on écrit n'importe où sur une feuille.
  let appuiPage = null;
  el.addEventListener("pointerdown", (e) => { appuiPage = R.outil === "texte" && e.target.closest("#pg") && !e.target.closest(".ch-bloc, .ch-zone, .ch-bloc-outils, .ch-props") ? { x: e.clientX, y: e.clientY } : null; });
  el.addEventListener("pointerup", (e) => {
    if (!appuiPage || Math.hypot(e.clientX - appuiPage.x, e.clientY - appuiPage.y) > 12) { appuiPage = null; return; }
    appuiPage = null;
    if (blocActif) desactiverBloc(); // un bloc resté vide disparaît, le nouveau se pose où l'on vient de toucher
    const pg = el.querySelector("#pg"), r = pg.getBoundingClientRect(), u = unite(), L = hLigne();
    const ligne = Math.max(0, Math.floor((e.clientY - r.top) / L) - 1);
    const b = nouveauBloc((e.clientX - r.left) / u - 4, ligne);
    // tout de suite : les premières lettres tapées ne doivent pas se perdre
    const go = () => { const n = el.querySelector(`[data-bloc="${b.id}"]`); if (n && document.activeElement !== n) { focaliserFin(n); activerBloc(b); } };
    go(); requestAnimationFrame(go);
  });
  const clavier = (e) => {
    if (!el.isConnected || e.target.closest?.("[contenteditable=true], input, textarea")) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); e.shiftKey ? derniere?.retablir() : derniere?.annuler(); }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") { e.preventDefault(); derniere?.retablir(); }
  };
  document.addEventListener("keydown", clavier);

  render();
  return () => { finir(); document.removeEventListener("selectionchange", memoSel); document.removeEventListener("keydown", clavier); clearTimeout(timer); ctx.saveCahier(); };
}
