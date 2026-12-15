// v0.196 : « Rédiger un document » : éditeur de texte façon traitement de texte, pour les documents à imprimer
// (paroles d'une chanson, poème, texte de lecture, affiche, règle de jeu, questionnaire, lettre…).
// - Page A4 à l'écran (portrait ou paysage, marges, police et taille par défaut, interligne), repères de page.
// - Titres, gras, italique, souligné, barré, exposant, couleur, surlignage, police et taille sur la sélection,
//   alignement, listes, retraits, interligne ; tableaux, images (Mes documents, imagier, appareil), colonnes,
//   cadres, lignes d'écriture, ligne « Prénom / Date », cases à cocher, séparateur, saut de page.
// - Historique d'annulation propre à l'éditeur (les changements de structure s'annulent aussi).
// - Coller depuis Google Docs, Word ou une page web : la mise en forme utile est gardée, le reste nettoyé.
// - Impression et PDF par la fenêtre d'impression commune (feuilles A4, aperçu fidèle) ; export Word (scan-docx.js).
// Les documents restent sur l'appareil : même base que les numérisations (numeriser.js), avec type: "redaction",
// donc ils ont dossier et catégories dans Mes documents, et s'ouvrent dans l'outil « Projeter un document ».
// Le HTML reprend les classes des numérisations (sc-encadre, sc-cols, sc-ligne, sc-saut…) pour l'export Word.
// Turing prépare un document en Markdown simple : depuisMarkdown() le transforme en document de l'éditeur.
import { picto } from "./pictos.js";
import { prefs, POLICES } from "./preferences.js";
import { lire, enregistrer, supprimer } from "./numeriser.js";
import { versDocx } from "./scan-docx.js";
import { nomPropre } from "./pdf.js";
import { IMAGIER, sansDeterminant } from "./data/imagier.js";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const MM = 96 / 25.4;
// v0.267 : modes d'affichage de l'éditeur ; diapositive = scène 1600 × 900 du diaporama (js/presenter.js), texte 52 → 18 px.
const VUES = [["impression", "file", "Impression", "Pages A4, comme à l'impression"], ["libre", "align-left", "Libre", "Une seule page continue, sans coupure de page"], ["presentation", "presentation", "Présentation", "Une diapositive à la fois, comme au tableau"]];
const DIA_W = 1600, DIA_H = 900, DIA_T = [52, 18];

// ---------- réglages du document ----------
export { POLICES }; // liste commune (js/preferences.js)
const TAILLES = [8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 32, 36, 48, 60, 72];
const MARGES = [["etroites", "Étroites", 10], ["normales", "Normales", 15], ["larges", "Larges", 22]];
const INTERLIGNES = [["1", "Simple"], ["1.15", "1,15"], ["1.5", "1,5"], ["2", "Double"]];
const COULEURS = ["#111111", "#5f6368", "#d32f2f", "#e8590c", "#f2b600", "#2e7d32", "#1565c0", "#6a1b9a", "#c2185b", "#00838f"];
const SURLIGNES = ["#fff176", "#ffd6a5", "#ffcdd2", "#c8e6c9", "#bbdefb", "#e1bee7", "#d7ccc8", "#e0e0e0"];
const STYLES = [["p", "Texte"], ["h1", "Titre"], ["h2", "Sous-titre"], ["h3", "Intertitre"]];
export const MISE_DEF = { o: "portrait", marges: "normales", police: "ecole", taille: 14, interligne: "1.15" };
const police = (k) => (POLICES.find((p) => p[0] === k) ?? POLICES[0])[2];
const margeMM = (k) => (MARGES.find((m) => m[0] === k) ?? MARGES[1])[2];
export const miseDe = (d) => ({ ...MISE_DEF, ...(d?.mise ?? {}) });
// Mise en page d'un nouveau document : Mes préférences (sens, marges, police, taille, interligne).
const miseNeuve = () => { const p = prefs(); return { ...MISE_DEF, o: p.o, marges: p.marges, police: POLICES.some((x) => x[0] === p.police) ? p.police : MISE_DEF.police, taille: +p.taille || MISE_DEF.taille, interligne: String(p.interligne) }; };
// Variables CSS de la feuille (éditeur et impression) : police, taille, interligne, marges.
export const styleFeuille = (mise) => { const m = { ...MISE_DEF, ...mise }; return `--rd-f:${police(m.police)};--rd-t:${+m.taille || 14}pt;--rd-li:${+m.interligne || 1.15};--rd-m:${margeMM(m.marges)}mm`; };

export function nouveauDoc(init = {}) {
  const maintenant = new Date().toISOString(), mise = { ...miseNeuve(), ...(init.mise ?? {}) };
  return { id: uid(), type: "redaction", titre: init.titre || "Document sans titre", html: init.html || "<p><br></p>", mise,
    police: mise.police, taille: mise.taille, pages: [], cats: init.cats ?? ["cours"], dossierId: init.dossierId || "", dossier: init.dossier || "",
    cree: maintenant, modifie: maintenant };
}
export const estRedaction = (d) => d?.type === "redaction";

// ---------- nettoyage du HTML (documents enregistrés, collages, documents de Turing) ----------
const GARDES = new Set("P H1 H2 H3 UL OL LI TABLE THEAD TBODY TFOOT TR TD TH DIV FIGURE IMG HR BR B STRONG I EM U S SUB SUP SPAN".split(" "));
const JETES = new Set("SCRIPT STYLE META LINK TITLE IFRAME OBJECT EMBED SVG MATH NOSCRIPT TEMPLATE BUTTON INPUT SELECT TEXTAREA FORM HEAD VIDEO AUDIO CANVAS".split(" "));
const CLASSE_OK = /^(sc-(encadre|pointille|ligne|cols|col|deux|droite|gauche|saut|table|grille)|rd-(trait|fond|sep|fig|sans-bord|entete|champ))$/;
const PROPS = ["text-align", "color", "background-color", "font-size", "font-family", "width", "margin-left", "line-height", "font-weight", "font-style", "text-decoration-line"];
const noir = (v) => /^(#000(000)?|black|rgb\(0,\s*0,\s*0\)|windowtext)$/i.test(v.trim());
const transparent = (v) => /^(transparent|rgba\(\d+,\s*\d+,\s*\d+,\s*0\)|initial|inherit)$/i.test(v.trim());
export function nettoyer(html, { colle = false } = {}) {
  const d = new DOMParser().parseFromString(`<!doctype html><body>${html ?? ""}</body>`, "text/html");
  const parcourir = (el) => {
    for (const n of [...el.childNodes]) {
      if (n.nodeType === 3) continue;
      if (n.nodeType !== 1) { n.remove(); continue; }
      let t = n.tagName.toUpperCase();
      if (JETES.has(t) || n.namespaceURI !== "http://www.w3.org/1999/xhtml") { n.remove(); continue; }
      parcourir(n);
      // Google Docs enveloppe tout le collage dans <b style="font-weight:normal">
      if ((t === "B" || t === "STRONG") && /font-weight:\s*(normal|[1-4]00)/.test(n.getAttribute("style") || "")) { n.replaceWith(...n.childNodes); continue; }
      if (t === "BLOCKQUOTE") { const x = d.createElement("div"); x.className = "sc-encadre"; x.append(...n.childNodes); n.replaceWith(x); parcourirAttrs(x, "DIV"); continue; }
      if (t === "H4" || t === "H5" || t === "H6") { const x = d.createElement("h3"); x.append(...n.childNodes); n.replaceWith(x); continue; }
      if (t === "FONT") {
        const x = d.createElement("span");
        if (n.getAttribute("color")) x.style.color = n.getAttribute("color");
        x.append(...n.childNodes); n.replaceWith(x); parcourirAttrs(x, "SPAN"); continue;
      }
      if (t === "STRIKE" || t === "DEL") { const x = d.createElement("s"); x.append(...n.childNodes); n.replaceWith(x); continue; }
      if (t === "IMG" && !/^(data:image\/(png|jpe?g|gif|webp);base64,|img\/)/.test(n.getAttribute("src") || "")) { n.remove(); continue; }
      if (t === "DIV" && !colle && n.classList.length === 0 && !n.querySelector("p,h1,h2,h3,ul,ol,table,div,figure,hr")) t = "P_DE_DIV";
      if (t === "DIV" && colle && ![...n.classList].some((c) => CLASSE_OK.test(c))) {
        if (n.querySelector("p,h1,h2,h3,ul,ol,table,div,figure,hr")) { n.replaceWith(...n.childNodes); continue; }
        t = "P_DE_DIV";
      }
      if (t === "P_DE_DIV") { const x = d.createElement("p"); for (const a of n.attributes) x.setAttribute(a.name, a.value); x.append(...n.childNodes); n.replaceWith(x); parcourirAttrs(x, "P"); continue; }
      if (!GARDES.has(t)) { n.replaceWith(...n.childNodes); continue; }
      parcourirAttrs(n, t);
      if (t === "SPAN" && !n.attributes.length) n.replaceWith(...n.childNodes);
    }
  };
  const parcourirAttrs = (n, t) => {
    const st = n.style, garde = [];
    const align = n.getAttribute("align");
    for (const p of PROPS) {
      let v = st.getPropertyValue(p); if (p === "text-align" && !v && align) v = align;
      if (!v) continue;
      if (colle && ["font-family", "font-size", "line-height", "margin-left", "width"].includes(p) && t !== "FIGURE") continue;
      if (p === "color" && (noir(v) || colle && /^rgb\(\d+,\s*\d+,\s*\d+\)$/.test(v) && v.replace(/\D+/g, " ").trim().split(" ").every((x) => +x < 60))) continue;
      if (p === "background-color" && transparent(v)) continue;
      if (p === "font-weight" && !/^(bold|[6-9]00)$/.test(v)) continue;
      if (p === "font-style" && v !== "italic") continue;
      if (p === "text-decoration-line" && !/underline|line-through/.test(v)) continue;
      if (p === "text-align" && !/^(left|center|right|justify)$/.test(v)) continue;
      if (/url\(|expression|javascript:/i.test(v)) continue;
      garde.push(`${p}:${v}`);
    }
    const n2 = n.style.getPropertyValue("--n");
    if (n2 && /^\d$/.test(n2.trim())) garde.push(`--n:${n2.trim()}`);
    const classes = [...n.classList].filter((c) => CLASSE_OK.test(c));
    const garder = { colspan: t === "TD" || t === "TH", rowspan: t === "TD" || t === "TH", start: t === "OL", type: t === "OL", src: t === "IMG", alt: t === "IMG" };
    for (const a of [...n.attributes]) if (!garder[a.name]) n.removeAttribute(a.name);
    if (garde.length) n.setAttribute("style", garde.join(";"));
    if (classes.length) n.className = classes.join(" ");
    // Images et traits : un seul bloc, non modifiable au clavier (on les sélectionne d'un clic).
    if (t === "FIGURE" || t === "HR") n.setAttribute("contenteditable", "false");
  };
  parcourir(d.body);
  return d.body.innerHTML;
}

// Le document n'a que des blocs au premier niveau (texte isolé → paragraphe) et n'est jamais vide.
const EN_LIGNE = (n) => n.nodeType === 3 || (n.nodeType === 1 && !/^(P|H1|H2|H3|UL|OL|TABLE|DIV|FIGURE|HR)$/.test(n.tagName));
function normaliser(ed) {
  // Chrome crée parfois une liste ou un tableau dans un paragraphe vide (<p><ul>…</ul></p>) : le paragraphe est défait.
  for (const x of ed.querySelectorAll("p, h1, h2, h3")) if (x.querySelector(":scope > :is(ul, ol, table, div, p, h1, h2, h3, figure, hr)")) x.replaceWith(...x.childNodes);
  let p = null;
  for (const n of [...ed.childNodes]) {
    if (EN_LIGNE(n)) {
      if (n.nodeType === 3 && !n.nodeValue.trim() && !p) { n.remove(); continue; }
      if (!p) { p = document.createElement("p"); n.before(p); }
      p.append(n);
    } else p = null;
  }
  // Une image ou un trait en dernier : un paragraphe vide après, pour pouvoir écrire dessous.
  const der = ed.lastElementChild;
  if (!der || /^(FIGURE|HR|TABLE)$/.test(der.tagName) || der.classList.contains("sc-cols") || der.classList.contains("sc-encadre")) ed.insertAdjacentHTML("beforeend", "<p><br></p>");
  ed.querySelectorAll("figure:not([contenteditable]), hr:not([contenteditable])").forEach((x) => x.setAttribute("contenteditable", "false"));
  ed.querySelectorAll(".sc-col").forEach((c) => { if (!c.firstElementChild) c.innerHTML = "<p><br></p>"; });
}

// ---------- Markdown simple (Turing) → HTML de l'éditeur ----------
// # Titre, ## Sous-titre, ### Intertitre ; **gras**, *italique*, __souligné__, ~~barré~~, ^exposant^ ;
// listes « - » ou « 1. » (deux espaces = sous-liste) ; tableaux | a | b | (2e ligne |---| = ligne d'en-tête) ;
// « > » encadré ; --- trait ; [saut] nouvelle page ; [lignes 3] lignes d'écriture ; [prenom] ligne Prénom / Date ;
// [ ] case à cocher ; [image chat] image de l'imagier ; blocs « ::: colonnes » (colonnes séparées par « +++ »),
// « ::: centre », « ::: droite », « ::: cadre », fermés par « ::: ». Un retour à la ligne simple reste un retour à la ligne.
const enLigne = (s) => esc(s)
  .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
  .replace(/__(.+?)__/g, "<u>$1</u>")
  .replace(/(^|[^*\w])\*(?!\s)([^*]+?)\*(?!\*)/g, "$1<i>$2</i>")
  .replace(/(^|[\s(])_(?!\s)([^_]+?)_(?=[\s.,;:!?)]|$)/g, "$1<i>$2</i>")
  .replace(/~~(.+?)~~/g, "<s>$1</s>")
  .replace(/\^([^\s^]+)\^/g, "<sup>$1</sup>")
  .replace(/(^|\s)\[ \]\s*/g, "$1☐ ").replace(/(^|\s)\[x\]\s*/gi, "$1☒ ")
  .replace(/ ([!?;:»])/g, "\u202f$1").replace(/« /g, "«\u202f"); // espaces fines insécables du français
function imageImagier(mot) {
  const cle = sansDeterminant(String(mot).trim().toLowerCase());
  for (const th of Object.values(IMAGIER)) for (const it of th.items) if (sansDeterminant(it.mot.toLowerCase()) === cle) return it;
  return null;
}
export function depuisMarkdown(md) {
  const L = String(md ?? "").replace(/\r/g, "").replace(/\t/g, "  ").split("\n");
  return blocsMd(L);
}
function blocsMd(L) {
  let out = "", par = [];
  const finPar = () => { if (par.length) { out += `<p>${par.map(enLigne).join("<br>")}</p>`; par = []; } };
  for (let i = 0; i < L.length; i++) {
    const ligne = L[i], t = ligne.trim();
    if (!t) { finPar(); continue; }
    // Bloc ::: … ::: (imbrications comptées)
    const ouv = /^:::\s*(colonnes|centre|centré|droite|cadre|encadré)\s*(\d)?\s*$/i.exec(t);
    if (ouv) {
      finPar();
      let prof = 1, j = i + 1;
      for (; j < L.length; j++) { const u = L[j].trim(); if (/^:::\s*\S/.test(u)) prof++; else if (/^:::\s*$/.test(u) && !--prof) break; }
      const dedans = L.slice(i + 1, j), genre = ouv[1].toLowerCase();
      if (genre === "colonnes") {
        const cols = [[]]; let p2 = 0;
        for (const u of dedans) { const v = u.trim(); if (/^:::\s*\S/.test(v)) p2++; if (/^:::\s*$/.test(v)) p2--; if (!p2 && /^\+\+\+$/.test(v)) cols.push([]); else cols.at(-1).push(u); }
        const n = Math.min(3, Math.max(+ouv[2] || cols.length, 2));
        while (cols.length < n) cols.push([]);
        out += `<div class="sc-cols" style="--n:${n}">${cols.slice(0, 3).map((c) => `<div class="sc-col">${blocsMd(c) || "<p><br></p>"}</div>`).join("")}</div>`;
      } else if (genre === "cadre" || genre === "encadré") out += `<div class="sc-encadre">${blocsMd(dedans)}</div>`;
      else {
        const align = genre === "droite" ? "right" : "center", tmp = document.createElement("div"); tmp.innerHTML = blocsMd(dedans);
        for (const b of tmp.children) if (/^(P|H1|H2|H3|UL|OL)$/.test(b.tagName)) b.style.textAlign = align; else if (b.tagName === "FIGURE") b.style.marginLeft = b.style.marginRight = "auto";
        out += tmp.innerHTML;
      }
      i = j; continue;
    }
    const h = /^(#{1,6})\s+(.*)$/.exec(t);
    if (h) { finPar(); const n = Math.min(3, h[1].length); out += `<h${n}>${enLigne(h[2])}</h${n}>`; continue; }
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(t)) { finPar(); out += `<hr class="rd-trait">`; continue; }
    if (/^\[saut\]$/i.test(t)) { finPar(); out += `<hr class="sc-saut">`; continue; }
    const lg = /^\[lignes?\s*(\d+)?\]$/i.exec(t);
    if (lg) { finPar(); out += `<p class="sc-ligne"><br></p>`.repeat(Math.min(30, Math.max(1, +lg[1] || 3))); continue; }
    if (/^\[pr[ée]nom\]$/i.test(t)) { finPar(); out += `<p class="sc-deux"><span class="rd-champ">Prénom : ………………………………</span><span class="rd-champ">Date : ……………………</span></p>`; continue; }
    const im = /^\[image\s+([^\]]+)\]$/i.exec(t);
    if (im) { finPar(); const it = imageImagier(im[1]); if (it) out += `<figure style="width:28%"><img src="${esc(it.img)}" alt="${esc(it.mot)}"></figure>`; continue; }
    if (t.startsWith(">")) {
      finPar(); const bloc = [];
      for (; i < L.length && L[i].trim().startsWith(">"); i++) bloc.push(L[i].trim().replace(/^>\s?/, ""));
      i--; out += `<div class="sc-encadre">${blocsMd(bloc)}</div>`; continue;
    }
    if (/^\|.*\|$/.test(t)) {
      finPar(); const rangs = [];
      for (; i < L.length && /^\|.*\|$/.test(L[i].trim()); i++) rangs.push(L[i].trim());
      i--;
      const cell = (r) => r.slice(1, -1).split("|").map((c) => c.trim());
      const sep = rangs[1] && /^\|[\s:|-]+\|$/.test(rangs[1]);
      const tete = sep ? cell(rangs[0]) : null, corps = (sep ? rangs.slice(2) : rangs).map(cell);
      const nc = Math.max(tete?.length ?? 0, ...corps.map((r) => r.length));
      const ligne = (r, th) => `<tr>${Array.from({ length: nc }, (_, k) => `<${th ? "th" : "td"}>${r[k] ? enLigne(r[k]) : "<br>"}</${th ? "th" : "td"}>`).join("")}</tr>`;
      out += `<table class="sc-table">${tete ? `<thead>${ligne(tete, true)}</thead>` : ""}<tbody>${corps.map((r) => ligne(r, false)).join("")}</tbody></table>`;
      continue;
    }
    const li = /^(\s*)([-*•]|\d+[.)])\s+(.*)$/.exec(ligne);
    if (li && !/^\[ \]/.test(t)) {
      finPar();
      // liste (un niveau de sous-liste)
      const ord = /\d/.test(li[2]), items = [];
      for (; i < L.length; i++) {
        const m = /^(\s*)([-*•]|\d+[.)])\s+(.*)$/.exec(L[i]);
        if (!m) { if (L[i].trim() && /^\s{2,}/.test(L[i]) && items.length) { items.at(-1).t += "<br>" + enLigne(L[i].trim()); continue; } break; }
        if (m[1].length >= 2 && items.length) (items.at(-1).sous ??= { ord: /\d/.test(m[2]), l: [] }).l.push(enLigne(m[3]));
        else items.push({ t: enLigne(m[3]) });
      }
      i--;
      const tag = ord ? "ol" : "ul";
      out += `<${tag}>${items.map((x) => `<li>${x.t}${x.sous ? `<${x.sous.ord ? "ol" : "ul"}>${x.sous.l.map((s) => `<li>${s}</li>`).join("")}</${x.sous.ord ? "ol" : "ul"}>` : ""}</li>`).join("")}</${tag}>`;
      continue;
    }
    par.push(t);
  }
  finPar();
  return out;
}
// Document complet préparé par Turing : { titre, contenu (Markdown), orientation, police, taille }.
export function documentDepuisIA(a = {}) {
  const titre = String(a.titre ?? "").trim().slice(0, 120) || "Document";
  let html = depuisMarkdown(String(a.contenu ?? "").slice(0, 40000));
  if (!/<h[12]/.test(html)) html = `<h1 style="text-align:center">${esc(titre)}</h1>` + html;
  const mise = miseNeuve();
  if (/paysage/i.test(a.orientation ?? "")) mise.o = "paysage"; else if (/portrait/i.test(a.orientation ?? "")) mise.o = "portrait";
  if (POLICES.some((p) => p[0] === a.police)) mise.police = a.police;
  const t = Math.round(+a.taille); if (t >= 9 && t <= 36) mise.taille = t;
  return { titre, html: nettoyer(html), mise };
}

// v0.257 : « Version tableau » d'un site (fonction preparer-site) : paysage, gros texte, [photo N] = images renvoyées
// par la fonction (déjà réduites par l'app, en data:), une partie par page ([saut]).
// v0.263 : « Présenter aux élèves ». a = réponse de preparer-site ; cle = "contenu" (présentation, diapositives séparées
// par [saut]) ou "fiche" (fiche élève, A4 portrait) ; niveau : taille du texte de la fiche. presentation = vrai : le
// document s'ouvre en diaporama (js/presenter.js) dans Projeter un document et depuis le lien.
const TAILLE_FICHE = { PS: 18, MS: 18, GS: 18, CP: 16, CE1: 16, CE2: 14, CM1: 14, CM2: 13 };
export function documentDepuisSite(a = {}, photos = {}, { cle = "contenu", niveau = "" } = {}) {
  const fiche = cle !== "contenu"; // fiche élève ou corrigé : A4 portrait
  // v0.269 : entités HTML décodées (« th&eacute;or&egrave;me » vu dans un vrai test) ; « [saut] » collé au texte remis
  // sur sa ligne ; le titre du document = le titre « # » du document (en français), sinon celui renvoyé par Turing.
  const decoder = (t) => { const x = document.createElement("textarea"); x.innerHTML = String(t ?? ""); return x.value; };
  // Texte sur une seule ligne où « [saut] » sert de retour à la ligne : retours à la ligne, et un écran par titre « ## ».
  let brut = decoder(String(a[cle] ?? "").slice(0, 40000));
  if (!brut.includes("\n") && /\[saut\]/.test(brut)) brut = brut.replace(/[ \t]*\[saut\][ \t]*/g, "\n\n").replace(/\n\n(?=## )/g, "\n\n[saut]\n\n");
  brut = brut.replace(/[ \t]*\[saut\][ \t]*/g, "\n\n[saut]\n\n");
  const titre = (/^#[ \t]+(.+)$/m.exec(brut)?.[1].replace(/^Corrigé\s*:\s*|\s*\(corrigé\)$/gi, "") || decoder(a.titre)).replace(/[*_]/g, "").replace(/\s+/g, " ").trim().slice(0, 120) || "Site";
  // v0.267 : un repère [photo N] mis dans une liste (« - [photo 5] ») ou avec sa légende devient un bloc à part ;
  // un repère resté au milieu d'une phrase, ou dont la photo n'a pas pu être récupérée, disparaît.
  const md = brut
    .replace(/^[ \t]*(?:[-*+•][ \t]+|\d+[.)][ \t]+)?\[photo (\d+)[^\]\n]*\][ \t]*$/gm, "\n@@PHOTO$1@@\n")
    .replace(/[ \t]*\[photo \d+[^\]\n]*\]/g, "")
    .replace(/^[ \t]*(?:[-*+•]|\d+[.)])[ \t]*$/gm, "");
  let html = depuisMarkdown(md);
  if (!/<h[12]/.test(html)) html = `<h1 style="text-align:center">${esc(titre)}</h1>` + html;
  html = html.replace(/<p>@@PHOTO(\d+)@@<\/p>/g, (_, n) => (/^data:image\/(png|jpe?g|gif|webp);base64,[A-Za-z0-9+/=]+$/.test(photos[n] ?? "") ? `<figure style="width:${fiche ? 45 : 35}%"><img src="${photos[n]}" alt=""></figure>` : ""))
    .replace(/@@PHOTO\d+@@/g, "");
  // v0.267 : titre seul sur la première diapositive et photo en tête de la suivante : la photo rejoint le titre
  // (couverture), au lieu d'une première page presque vide.
  if (!fiche) {
    const d = document.createElement("div"); d.innerHTML = html;
    const [t, hr, fig] = d.children;
    if (t?.matches("h1") && hr?.matches("hr.sc-saut") && fig?.matches("figure")) {
      hr.remove();
      if (fig.nextElementSibling && !fig.nextElementSibling.matches("hr.sc-saut")) fig.after(Object.assign(document.createElement("hr"), { className: "sc-saut" }));
      html = d.innerHTML;
    }
  }
  const mise = fiche ? { ...miseNeuve(), o: "portrait", taille: TAILLE_FICHE[niveau] ?? 14, interligne: "1.5" } : { ...miseNeuve(), o: "paysage", taille: 20, interligne: "1.15" };
  return { titre: cle === "corrige" ? `${titre} (corrigé)` : fiche ? `${titre} (fiche élève)` : titre, html: nettoyer(html), mise, presentation: !fiche };
}

// v0.264 : copie hors ligne d'un site (preparer-site, mode "copie") : texte de la page (titres #, listes -, repères
// [photo N : légende]) → HTML propre, images en data: (déjà réduites par l'app) avec leur légende.
export function htmlCopieSite(a = {}, photos = {}) {
  const leg = {};
  const md = String(a.texte ?? "").slice(0, 200000).replace(/^[ \t]*\[photo (\d+)(?: : ([^\]]*))?\][ \t]*$/gm, (_, n, l) => { leg[n] = l ?? ""; return `@@PHOTO${n}@@`; });
  let html = depuisMarkdown(md);
  html = html.replace(/<p>@@PHOTO(\d+)@@<\/p>/g, (_, n) => (/^data:image\/(png|jpe?g|gif|webp);base64,[A-Za-z0-9+/=]+$/.test(photos[n] ?? "") ? `<figure style="width:50%"><img src="${photos[n]}" alt="${esc(leg[n])}"></figure>${leg[n] ? `<p style="text-align:center"><i>${esc(leg[n])}</i></p>` : ""}` : ""))
    .replace(/@@PHOTO\d+@@/g, "");
  return nettoyer(html);
}

// ---------- impression : blocs pour la fenêtre d'impression commune ----------
// Chaque bloc de premier niveau devient un bloc de feuille ; listes et cadres peuvent être coupés entre deux feuilles
// (ep-coupe), les tableaux aussi (gérés par la fenêtre) ; un saut de page fait commencer le bloc suivant sur une feuille neuve.
export function blocsImpression(html) {
  const d = document.createElement("div"); d.innerHTML = propre(html);
  const out = []; let saut = false;
  for (const b of [...d.children]) {
    if (b.matches("hr.sc-saut")) { saut = true; continue; }
    if (b.matches("ul,ol,.sc-encadre")) b.classList.add("ep-coupe");
    if (saut) { b.classList.add("ep-saut"); saut = false; }
    out.push(b.outerHTML);
  }
  return out;
}
// Copie sans les marques de l'éditeur (sélection d'image, attributs d'édition).
export function propre(html) {
  const d = document.createElement("div"); d.innerHTML = html ?? "";
  d.querySelectorAll(".rd-sel").forEach((x) => x.classList.remove("rd-sel"));
  d.querySelectorAll("[contenteditable]").forEach((x) => x.removeAttribute("contenteditable"));
  d.querySelectorAll("[class=''], [style='']").forEach((x) => { if (x.getAttribute("class") === "") x.removeAttribute("class"); if (x.getAttribute("style") === "") x.removeAttribute("style"); });
  return d.innerHTML;
}
// Aperçu d'une feuille (cartes de Turing) : première page du document, à l'échelle donnée.
export function apercuFeuille(doc, echelle = 0.3) {
  const m = miseDe(doc), pays = m.o === "paysage", w = pays ? 297 : 210, h = pays ? 210 : 297;
  return `<div class="rd-mini" style="width:${(w * MM * echelle).toFixed(1)}px;height:${(h * MM * echelle).toFixed(1)}px"><div class="rd-mini-in rd-doc" style="${styleFeuille(m)};width:${w}mm;height:${h}mm;transform:scale(${echelle})">${propre(doc.html)}</div></div>`;
}
export const texteDe = (html) => { const d = document.createElement("div"); d.innerHTML = propre(html); d.querySelectorAll("br").forEach((b) => b.replaceWith("\n")); d.querySelectorAll("p,h1,h2,h3,li,tr").forEach((b) => b.append("\n")); return d.textContent.replace(/\n{3,}/g, "\n\n").trim(); };

// ---------- images ----------
// Image réduite (1600 px au plus) en data: URL : JPEG, sauf si elle a de la transparence (PNG). Le document reste un seul objet.
export async function imageEnData(src) {
  const im = new Image(); im.decoding = "async";
  await new Promise((ok, ko) => { im.onload = ok; im.onerror = () => ko(new Error("Image illisible")); im.src = src; });
  const k = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight));
  const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
  const g = c.getContext("2d"); g.drawImage(im, 0, 0, c.width, c.height);
  let alpha = false;
  try { const px = g.getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < px.length; i += 16) if (px[i] < 250) { alpha = true; break; } } catch {}
  if (alpha) return c.toDataURL("image/png");
  const c2 = document.createElement("canvas"); c2.width = c.width; c2.height = c.height;
  const g2 = c2.getContext("2d"); g2.fillStyle = "#fff"; g2.fillRect(0, 0, c2.width, c2.height); g2.drawImage(c, 0, 0);
  return c2.toDataURL("image/jpeg", 0.88);
}

// ---------- page « Rédiger » ----------
// ctx : { openModal, closeModal, toast, imprimer(doc), images() → [{ id, nom, blob }], dupliquer?(doc) }
export function viewRediger(el, id, ctx) {
  let fin = null, fini = false;
  el.innerHTML = `<p class="hint">Ouverture du document…</p>`;
  (async () => {
    const doc = await lire(id).catch(() => null);
    if (fini) return;
    if (!doc) { el.innerHTML = `<div class="sheet"><p>Ce document n'existe plus sur cet appareil. <a href="#/ressources">Retour à Mes documents</a></p></div>`; return; }
    fin = monterEditeur(el, doc, {
      ...ctx,
      retour: `<a class="btn ghost small ico-tel" href="#/ressources" title="Mes documents">${picto("arrow-left")} Mes documents</a>`,
      sauver: (d) => enregistrer(d),
      supprimer: async (d) => { await supprimer(d.id); location.hash = "#/ressources"; },
    });
  })();
  return () => { fini = true; fin?.(); document.querySelector(".pr-plein")?.remove(); };
}
// Diaporama plein écran par-dessus la page ; Échap ou la croix le ferme.
async function diaporama(doc, page = 1) {
  const { presenter } = await import("./presenter.js");
  document.querySelector(".pr-plein")?.remove();
  const o = document.createElement("div"); o.className = "pr-plein"; document.body.append(o);
  let finP = null;
  const fermer = () => { finP?.(); o.remove(); document.removeEventListener("keydown", esc2); if (document.fullscreenElement) document.exitFullscreen?.().catch?.(() => {}); };
  const esc2 = (e) => { if (e.key === "Escape") fermer(); };
  finP = presenter(o, doc, { page, fin: `<button type="button" class="dc-btn" data-a="fermer" aria-label="Fermer" title="Fermer (Échap)">${picto("x")}</button>` });
  o.querySelector('[data-a="fermer"]').onclick = fermer;
  document.addEventListener("keydown", esc2);
  try { await o.requestFullscreen?.(); } catch {}
  o.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement && o.isConnected) fermer(); });
}

// ---------- l'éditeur ----------
// opts : ctx de la page + { retour (HTML), fin (HTML ajouté à droite de l'en-tête), sauver(doc) → Promise, supprimer?(doc), surChange?(doc) }
export function monterEditeur(el, doc, opts) {
  doc.mise = miseDe(doc);
  let minuterie = null, fini = false, figSel = null, plage = null, pop = null, nomChoisi = !!doc.nomChoisi || !/^Document sans titre$/.test(doc.titre);
  const nettoyages = [];
  el.innerHTML = `
    <div class="rd-ed">
      <div class="rd-tete">
        ${opts.retour ?? ""}
        <input class="title-input rd-titre" value="${esc(doc.titre)}" aria-label="Nom du document" maxlength="120">
        <span class="rd-etat hint pc-seul" aria-live="polite"></span>
        <div class="seg rd-vues" role="group" aria-label="Affichage du document">${VUES.map(([k, ic, l, t]) => `<button type="button" data-vue="${k}" title="${l} : ${t}" aria-label="${l}">${picto(ic)}</button>`).join("")}</div>
        <span class="colle rd-tete-act">
          <button type="button" class="primary small ico-tel" data-a="imprimer" title="Imprimer ou enregistrer en PDF (Ctrl+P)">${picto("printer")} Imprimer</button>
          <button type="button" class="ghost small ico-tel" data-a="mise" title="Mise en page : sens, marges, police et taille du texte">${picto("file-text")} Mise en page</button>
          <button type="button" class="ghost small" data-a="plus" title="Word, copier, dupliquer, supprimer" aria-label="Plus d'actions" aria-haspopup="menu">${picto("ellipsis-vertical")}</button>
        </span>
        <button type="button" class="primary small ico-tel rd-presenter" data-a="presenter" title="Montrer au tableau en plein écran, une diapositive par écran" hidden>${picto("presentation")} Présenter</button>
        ${opts.fin ?? ""}
      </div>
      <div class="rd-barre" role="toolbar" aria-label="Mise en forme">
        <span class="colle"><button type="button" data-a="annuler" title="Annuler (Ctrl+Z)" aria-label="Annuler">${picto("undo-2")}</button><button type="button" data-a="retablir" title="Rétablir (Ctrl+Y)" aria-label="Rétablir">${picto("redo-2")}</button></span>
        <select data-s="style" aria-label="Style du paragraphe" title="Style du paragraphe">${STYLES.map(([v, l]) => `<option value="${v}">${l}</option>`).join("")}</select>
        <span class="colle"><select data-s="police" aria-label="Police" title="Police de la sélection">${POLICES.map(([k, n]) => `<option value="${k}">${n}</option>`).join("")}</select><select data-s="taille" aria-label="Taille du texte" title="Taille de la sélection">${TAILLES.map((t) => `<option value="${t}">${t}</option>`).join("")}</select></span>
        <span class="colle"><button type="button" data-c="bold" title="Gras (Ctrl+B)" aria-label="Gras">${picto("bold")}</button><button type="button" data-c="italic" title="Italique (Ctrl+I)" aria-label="Italique">${picto("italic")}</button><button type="button" data-c="underline" title="Souligné (Ctrl+U)" aria-label="Souligné">${picto("underline")}</button><button type="button" data-c="strikeThrough" title="Barré" aria-label="Barré">${picto("strikethrough")}</button><button type="button" data-c="superscript" title="Exposant (1er, XIXe)" aria-label="Exposant">${picto("superscript")}</button></span>
        <span class="colle"><button type="button" data-a="couleur" class="rd-coul" title="Couleur du texte" aria-label="Couleur du texte" aria-haspopup="true">${picto("baseline")}<i class="rd-coul-barre"></i></button><button type="button" data-a="surligner" class="rd-surl" title="Surligner" aria-label="Surligner" aria-haspopup="true">${picto("highlighter")}<i class="rd-coul-barre"></i></button></span>
        <span class="colle"><button type="button" data-c="justifyLeft" title="Aligner à gauche" aria-label="Aligner à gauche">${picto("align-left")}</button><button type="button" data-c="justifyCenter" title="Centrer" aria-label="Centrer">${picto("align-center")}</button><button type="button" data-c="justifyRight" title="Aligner à droite" aria-label="Aligner à droite">${picto("align-right")}</button><button type="button" data-c="justifyFull" title="Justifier" aria-label="Justifier">${picto("align-justify")}</button></span>
        <span class="colle"><button type="button" data-c="insertUnorderedList" title="Liste à puces" aria-label="Liste à puces">${picto("list")}</button><button type="button" data-c="insertOrderedList" title="Liste numérotée" aria-label="Liste numérotée">${picto("list-ordered")}</button><button type="button" data-a="moins" title="Diminuer le retrait" aria-label="Diminuer le retrait">${picto("indent-decrease")}</button><button type="button" data-a="retrait" title="Augmenter le retrait" aria-label="Augmenter le retrait">${picto("indent-increase")}</button><button type="button" data-a="interligne" title="Interligne" aria-label="Interligne" aria-haspopup="true">${picto("move-vertical")}</button></span>
        <span class="colle"><button type="button" data-a="image" title="Insérer une image : Mes documents, imagier ou appareil" aria-label="Insérer une image">${picto("image-plus")}</button><button type="button" data-a="tableau" title="Insérer un tableau" aria-label="Insérer un tableau" aria-haspopup="true">${picto("table")}</button><button type="button" data-a="colonnes" title="Mettre en colonnes" aria-label="Colonnes" aria-haspopup="true">${picto("columns-2")}</button><button type="button" data-a="inserer" title="Insérer : cadre, lignes d'écriture, Prénom et date, case à cocher, trait, saut de page" aria-haspopup="menu">${picto("plus")}<span class="pc-seul"> Insérer</span></button></span>
        <button type="button" data-a="effacer" title="Effacer la mise en forme de la sélection" aria-label="Effacer la mise en forme">${picto("remove-formatting")}</button>
      </div>
      <div class="rd-ctx" hidden></div>
      <style class="rd-vue-css"></style>
      <div class="rd-zone"><div class="rd-diapos" hidden aria-label="Diapositives"></div><div class="rd-feuille" style="${styleFeuille(doc.mise)}"><div class="rd-doc rd-texte" contenteditable="true" spellcheck="true" lang="fr" aria-label="Texte du document">${nettoyer(doc.html)}</div><div class="rd-sauts" aria-hidden="true"></div></div></div>
      <div class="rd-pied"><span class="rd-compte hint"></span></div>
      <div class="rd-pop" hidden></div>
    </div>`;
  const $ = (s) => el.querySelector(s), ed = $(".rd-texte"), feuille = $(".rd-feuille"), zone = $(".rd-zone"), popEl = $(".rd-pop"), rail = $(".rd-diapos");
  // v0.267 : affichage Impression (pages A4), Libre (une page continue) ou Présentation (une diapositive à la fois).
  let vue = VUES.some(([k]) => k === doc.vue) ? doc.vue : doc.presentation ? "presentation" : "impression";
  try { document.execCommand("defaultParagraphSeparator", false, "p"); } catch {}
  normaliser(ed);

  // ----- enregistrement -----
  const etat = (t) => { const e = $(".rd-etat"); if (e) e.textContent = t; };
  const sauver = (tout = false) => {
    clearTimeout(minuterie);
    minuterie = setTimeout(async () => {
      if (fini && !tout) return;
      doc.html = propre(ed.innerHTML); doc.modifie = new Date().toISOString();
      // Sans nom choisi, le document prend celui de son premier titre.
      if (!nomChoisi) { const t = ed.querySelector("h1, h2")?.textContent.trim().slice(0, 120); if (t && t !== doc.titre) { doc.titre = t; const i = $(".rd-titre"); if (i && document.activeElement !== i) i.value = t; } }
      doc.police = doc.mise.police; doc.taille = doc.mise.taille;
      try { await opts.sauver(doc); etat("Enregistré"); opts.surChange?.(doc); } catch (e) { etat(`Non enregistré : ${/quota/i.test(`${e?.name}${e?.message}`) ? "plus de place sur l'appareil" : e?.message || e}`); }
    }, tout ? 0 : 600);
  };

  // ----- historique (annuler / rétablir) : instantanés du document et du curseur -----
  const hist = { pile: [], i: -1 }; let attente = null;
  const chemin = (n, off) => { const p = []; while (n && n !== ed) { const par = n.parentNode; if (!par) return null; p.unshift([...par.childNodes].indexOf(n)); n = par; } return n === ed ? { p, off } : null; };
  const noeud = (c) => { let n = ed; for (const i of c.p) { n = n.childNodes[i]; if (!n) return null; } return n; };
  const selActuelle = () => { const s = getSelection(); if (!s.rangeCount || !ed.contains(s.anchorNode)) return null; return { a: chemin(s.anchorNode, s.anchorOffset), f: chemin(s.focusNode, s.focusOffset) }; };
  const poserSel = (x) => {
    if (!x?.a) return;
    try { const a = noeud(x.a), f = noeud(x.f ?? x.a); if (!a) return; const s = getSelection(); s.setBaseAndExtent(a, Math.min(x.a.off, a.length ?? a.childNodes.length), f ?? a, Math.min((x.f ?? x.a).off, (f ?? a).length ?? (f ?? a).childNodes.length)); } catch {}
  };
  const memo = () => {
    clearTimeout(attente); attente = null;
    const html = ed.innerHTML;
    if (hist.pile[hist.i]?.html === html) { hist.pile[hist.i].sel = selActuelle(); return; }
    hist.pile = hist.pile.slice(0, hist.i + 1);
    hist.pile.push({ html, sel: selActuelle() });
    const max = html.length > 1.5e6 ? 12 : 80;
    while (hist.pile.length > max) hist.pile.shift();
    hist.i = hist.pile.length - 1;
  };
  const memoPlusTard = () => { clearTimeout(attente); attente = setTimeout(memo, 450); };
  const revenir = (pas) => {
    if (attente) memo();
    const j = hist.i + pas; if (j < 0 || j >= hist.pile.length) return;
    hist.i = j; ed.innerHTML = hist.pile[j].html; ed.focus(); poserSel(hist.pile[j].sel);
    figSel = null; apresChangement(false);
  };
  // Après un changement : document propre, historique, enregistrement, état de la barre, repères de page.
  const apresChangement = (memoriser = true) => { normaliser(ed); if (memoriser) memo(); sauver(); majBarre(); majSautsPlusTard(); majCompte(); majDiapoPlusTard(); };
  // v0.267 : en Présentation, la taille du texte et les vignettes suivent ce qu'on écrit.
  const majDiapoPlusTard = () => { if (vue !== "presentation") return; clearTimeout(minTexte); minTexte = setTimeout(ajusterTexte, 150); clearTimeout(minRail); minRail = setTimeout(majRail, 500); };

  // ----- sélection gardée (les listes déroulantes prennent le focus) -----
  const garderSel = () => { const s = getSelection(); if (s.rangeCount && ed.contains(s.anchorNode)) plage = s.getRangeAt(0).cloneRange(); };
  const rendreSel = () => { ed.focus({ preventScroll: true }); if (plage && ed.contains(plage.startContainer)) { const s = getSelection(); s.removeAllRanges(); s.addRange(plage); } };
  const blocDe = (n) => { n = n?.nodeType === 1 ? n : n?.parentElement; return n?.closest?.("p,h1,h2,h3,li,td,th") ?? null; };
  const blocsSel = () => {
    const s = getSelection(); if (!s.rangeCount) return [];
    const r = s.getRangeAt(0); if (!ed.contains(r.commonAncestorContainer)) return [];
    const liste = [...ed.querySelectorAll("p,h1,h2,h3,li")].filter((b) => r.intersectsNode(b) && !b.querySelector("p,h1,h2,h3,li"));
    const b = blocDe(r.startContainer); return liste.length ? liste : b ? [b] : [];
  };
  const exec = (cmd, val = null, css = false) => {
    rendreSel();
    try { document.execCommand("styleWithCSS", false, css); document.execCommand(cmd, false, val); } finally { try { document.execCommand("styleWithCSS", false, false); } catch {} }
    apresChangement();
  };
  // Police ou taille sur la sélection (caret seul : tout le paragraphe) : <span style> propres, sans <font>.
  const styleSel = (prop, val) => {
    rendreSel();
    const s = getSelection(); if (!s.rangeCount) return;
    if (s.isCollapsed) { const b = blocDe(s.anchorNode); if (!b) return; const r = document.createRange(); r.selectNodeContents(b); s.removeAllRanges(); s.addRange(r); }
    document.execCommand("styleWithCSS", false, false);
    document.execCommand("fontName", false, "rd-marque");
    const neufs = [...ed.querySelectorAll('font[face="rd-marque"]')];
    neufs.forEach((f) => {
      f.querySelectorAll("span").forEach((x) => { x.style.removeProperty(prop); if (!x.getAttribute("style")) x.replaceWith(...x.childNodes); });
      const sp = document.createElement("span"); sp.style.setProperty(prop, val); sp.append(...f.childNodes); f.replaceWith(sp);
    });
    // Les spans sans effet (même valeur que la page) sont retirés.
    ed.querySelectorAll('span[style=""]').forEach((x) => x.replaceWith(...x.childNodes));
    const spans = [...ed.querySelectorAll("span")].filter((x) => x.style.getPropertyValue(prop) === val);
    if (neufs.length && spans.length) { const r = document.createRange(); r.setStartBefore(spans[0]); r.setEndAfter(spans.at(-1)); s.removeAllRanges(); s.addRange(r); garderSel(); }
    apresChangement();
  };
  const ancre = () => { const s = getSelection(); return s.rangeCount && ed.contains(s.anchorNode) ? (s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentElement) : null; };

  // ----- barre : état selon le curseur -----
  const majBarre = () => {
    if (fini) return;
    const n = ancre();
    if (n) {
      const b = n.closest("h1,h2,h3,p,li,td,th"), st = $('[data-s="style"]');
      st.value = b && /^H[123]$/.test(b.tagName) ? b.tagName.toLowerCase() : "p";
      const cs = getComputedStyle(n), pt = Math.round(parseFloat(cs.fontSize) * 72 / 96);
      const t = $('[data-s="taille"]'); if (![...t.options].some((o) => +o.value === pt)) t.insertAdjacentHTML("beforeend", `<option value="${pt}" data-auto>${pt}</option>`); t.value = pt;
      const fam = cs.fontFamily.split(",")[0].replace(/["']/g, "").trim().toLowerCase();
      $('[data-s="police"]').value = (POLICES.find((p) => p[2].split(",")[0].replace(/["']/g, "").trim().toLowerCase() === fam) ?? POLICES.find((p) => p[0] === doc.mise.police))[0];
      el.querySelectorAll(".rd-barre [data-c]").forEach((x) => { try { x.classList.toggle("on", document.queryCommandState(x.dataset.c)); } catch {} });
    }
    else { $('[data-s="police"]').value = doc.mise.police; $('[data-s="taille"]').value = String(doc.mise.taille); $('[data-s="style"]').value = "p"; }
    majCtx(n);
  };
  const ctxEl = $(".rd-ctx");
  const majCtx = (n) => {
    let html = "";
    if (figSel && ed.contains(figSel)) {
      const w = parseFloat(figSel.style.width) || 50, pos = figSel.classList.contains("sc-gauche") ? "g" : figSel.classList.contains("sc-droite") ? "d" : "c";
      html = `<span class="rd-ctx-t">${picto("image")} Image</span>
        <div class="seg rd-seg" data-g="taille">${[25, 33, 50, 75, 100].map((v) => `<button type="button" data-v="${v}" class="${Math.round(w) === v ? "on" : ""}">${v} %</button>`).join("")}</div>
        <div class="seg rd-seg" data-g="pos"><button type="button" data-v="g" class="${pos === "g" ? "on" : ""}" title="À gauche, le texte autour">${picto("align-left")}<span class="pc-seul"> À gauche</span></button><button type="button" data-v="c" class="${pos === "c" ? "on" : ""}" title="Centrée, seule sur sa ligne">${picto("align-center")}<span class="pc-seul"> Centrée</span></button><button type="button" data-v="d" class="${pos === "d" ? "on" : ""}" title="À droite, le texte autour">${picto("align-right")}<span class="pc-seul"> À droite</span></button></div>
        <button type="button" class="ghost small" data-x="suppr-fig" title="Supprimer l'image" aria-label="Supprimer l'image">${picto("trash-2")}</button>`;
    } else if (n) {
      const cel = n.closest("td,th"), cols = n.closest(".sc-cols"), cadre = n.closest(".sc-encadre");
      if (cel) {
        const t = cel.closest("table"), tete = !!t.tHead || t.rows[0]?.cells[0]?.tagName === "TH";
        html = `<span class="rd-ctx-t">${picto("table")} Tableau</span>
          <span class="colle"><button type="button" data-x="l+" title="Ajouter une ligne dessous">${picto("plus")} Ligne</button><button type="button" data-x="c+" title="Ajouter une colonne à droite">${picto("plus")} Colonne</button></span>
          <span class="colle"><button type="button" data-x="l-" title="Supprimer la ligne">${picto("minus")} Ligne</button><button type="button" data-x="c-" title="Supprimer la colonne">${picto("minus")} Colonne</button></span>
          <span class="colle"><button type="button" data-x="tete" class="${tete ? "on" : ""}" aria-pressed="${tete}" title="Première ligne en en-tête (en gras, répétée sur chaque page)">${picto("panel-top")}<span class="pc-seul"> En-tête</span></button><button type="button" data-x="bords" class="${t.classList.contains("rd-sans-bord") ? "" : "on"}" title="Bordures du tableau">${picto("grid-3x3")}<span class="pc-seul"> Bordures</span></button></span>
          <button type="button" class="ghost small" data-x="suppr-tab" title="Supprimer le tableau" aria-label="Supprimer le tableau">${picto("trash-2")}</button>`;
      } else if (cols) {
        const k = cols.querySelectorAll(":scope > .sc-col").length;
        html = `<span class="rd-ctx-t">${picto("columns-2")} Colonnes</span>
          <div class="seg rd-seg" data-g="ncols">${[2, 3].map((v) => `<button type="button" data-v="${v}" class="${k === v ? "on" : ""}">${v}</button>`).join("")}</div>
          <button type="button" data-x="sep" class="${cols.classList.contains("rd-sep") ? "on" : ""}" title="Trait entre les colonnes">${picto("separator-horizontal")}<span class="pc-seul"> Trait</span></button>
          <button type="button" class="ghost small" data-x="sans-cols" title="Remettre le texte sur une seule colonne">${picto("x")}<span class="pc-seul"> Retirer les colonnes</span></button>`;
      } else if (cadre) {
        const poin = cadre.classList.contains("sc-pointille");
        html = `<span class="rd-ctx-t">${picto("square")} Cadre</span>
          <div class="seg rd-seg" data-g="trait"><button type="button" data-v="plein" class="${poin ? "" : "on"}">Trait plein</button><button type="button" data-v="poin" class="${poin ? "on" : ""}">Pointillés</button></div>
          <button type="button" data-x="fond" class="${cadre.classList.contains("rd-fond") ? "on" : ""}" title="Fond coloré">${picto("palette")}<span class="pc-seul"> Fond</span></button>
          <button type="button" class="ghost small" data-x="sans-cadre" title="Retirer le cadre (le texte reste)">${picto("x")}<span class="pc-seul"> Retirer le cadre</span></button>`;
      }
    }
    if (ctxEl.dataset.h !== html) { ctxEl.innerHTML = html; ctxEl.dataset.h = html; }
    ctxEl.hidden = !html;
  };

  // ----- repères de page et compte -----
  let minSauts = null;
  const majSautsPlusTard = () => { clearTimeout(minSauts); minSauts = setTimeout(majSauts, 250); };
  // Même logique que la fenêtre d'impression : un bloc qui dépasse passe à la page suivante, sauf les tableaux,
  // listes et cadres, coupés entre leurs lignes ; un bloc seul plus grand qu'une page est réduit à l'impression.
  const majSauts = () => {
    if (fini || !ed.isConnected) return;
    if (vue !== "impression") { $(".rd-sauts").innerHTML = ""; feuille.style.minHeight = ""; return majCompte(); }
    const m = doc.mise, pays = m.o === "paysage", W = (pays ? 297 : 210) * MM, Hp = (pays ? 210 : 297) * MM, mg = margeMM(m.marges) * MM, H = Hp - 2 * mg;
    const R = ed.getBoundingClientRect(); if (!R.width) return;
    const z = R.width / W, y = (e) => (e.getBoundingClientRect().top - R.top) / z - mg, bas = (e) => (e.getBoundingClientRect().bottom - R.top) / z - mg;
    const sauts = []; let debut = 0;
    const kids = [...ed.children];
    for (let i = 0; i < kids.length; i++) {
      const c = kids[i];
      if (c.matches("hr.sc-saut")) { sauts.push(bas(c)); debut = bas(c); continue; }
      if (bas(c) - debut <= H + 1) continue;
      const zoneC = c.matches("table") ? c.tBodies[0] ?? c : c.matches("ul,ol,.sc-encadre") ? c : null;
      if (zoneC && zoneC.children.length > 1) {
        for (const r of zoneC.children) if (bas(r) - debut > H + 1) { const t = y(r); if (t - debut < 1) { debut = bas(r); continue; } sauts.push(t); debut = t; }
        continue;
      }
      if (y(c) - debut < 2) { debut = bas(c); continue; } // seul sur sa page : réduit à l'impression
      sauts.push(y(c)); debut = y(c);
      if (bas(c) - debut > H + 1) debut = bas(c);
    }
    const s = $(".rd-sauts");
    s.innerHTML = sauts.map((v, k) => `<div class="rd-saut" style="top:${(v + mg).toFixed(1)}px"><span>Page ${k + 2}</span></div>`).join("");
    const n = sauts.length + 1;
    feuille.style.minHeight = `${Hp}px`;
    majCompte(n);
  };
  let nPages = 1;
  const majCompte = (n = nPages) => {
    nPages = n;
    const mots = (ed.innerText.match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) ?? []).length;
    const nd = segs.length;
    $(".rd-compte").textContent = `${vue === "libre" ? "" : vue === "presentation" ? `${nd} diapositive${nd > 1 ? "s" : ""} · ` : `${n} page${n > 1 ? "s" : ""} · `}${mots} mot${mots > 1 ? "s" : ""}`;
  };
  // Feuille à la largeur de l'écran (téléphone) : zoom, la page garde ses vraies dimensions.
  const ajusterZoom = () => {
    if (fini) return;
    if (vue === "libre") { feuille.style.width = ""; feuille.style.zoom = ""; return majSautsPlusTard(); }
    if (vue === "presentation") {
      const tel = zone.clientWidth < 640, dispo = zone.clientWidth - (tel ? 0 : rail.offsetWidth + 14) - 2;
      feuille.style.width = `${DIA_W}px`;
      feuille.style.zoom = String(Math.max(0.1, Math.min(1, dispo / DIA_W, (innerHeight - (tel ? 260 : 190)) / DIA_H)));
      return majSautsPlusTard();
    }
    const pays = doc.mise.o === "paysage", W = (pays ? 297 : 210) * MM, dispo = zone.clientWidth - 2;
    feuille.style.width = `${W}px`;
    feuille.style.zoom = String(Math.min(1, dispo / W));
    majSautsPlusTard();
  };
  // ----- v0.267 : diapositives (affichage Présentation) -----
  // Le document reste un seul texte : une diapositive = les blocs entre deux sauts de page (sans saut : une par titre
  // « ## », comme le diaporama). Seuls les blocs de la diapositive en cours sont affichés (règle CSS par position,
  // rien n'est écrit dans le document) ; les vignettes à gauche (en bas sur téléphone) permettent d'en changer.
  let segs = [{ a: 0, b: 0 }], cur = 0, minRail = null, minTexte = null;
  const avecSauts = () => !!ed.querySelector(":scope > hr.sc-saut");
  const decouper = () => {
    const k = [...ed.children], out = []; let a = 0;
    if (avecSauts()) k.forEach((c, i) => { if (c.matches("hr.sc-saut")) { out.push({ a, b: i }); a = i + 1; } });
    else k.forEach((c, i) => { if (c.matches("h2") && i > a) { out.push({ a, b: i }); a = i; } });
    out.push({ a, b: k.length });
    return out;
  };
  const videSeg = (sg) => !ed.children[sg.a] || [...ed.children].slice(sg.a, sg.b).every((c) => !c.textContent.trim() && !c.querySelector("img,table") && !c.matches("figure,table"));
  const haut = (n) => { while (n && n.parentElement !== ed) n = n.parentElement; return n; };
  const majVue = () => {
    segs = decouper();
    if (vue !== "presentation") { $(".rd-vue-css").textContent = ""; return; }
    const t = haut(ancre());
    if (t) { const i = [...ed.children].indexOf(t), j = segs.findIndex((x) => i >= x.a && i < x.b); if (j >= 0) cur = j; }
    cur = Math.max(0, Math.min(cur, segs.length - 1));
    const { a, b } = segs[cur];
    $(".rd-vue-css").textContent = `.rd-v-presentation .rd-texte>:nth-child(-n+${a}),.rd-v-presentation .rd-texte>:nth-child(n+${b + 1}){display:none!important}`;
    ed.classList.toggle("rd-couverture", cur === 0 && !!ed.children[a]?.matches("h1"));
    rail.querySelectorAll(".rd-vign").forEach((v) => v.classList.toggle("on", +v.dataset.diapo === cur));
    clearTimeout(minTexte); minTexte = setTimeout(ajusterTexte, 120);
    clearTimeout(minRail); minRail = setTimeout(majRail, 400);
  };
  // Texte le plus grand possible sans dépasser la diapositive (même règle que le diaporama).
  const retrecir = (x, h = DIA_H) => { let t = DIA_T[0]; x.style.setProperty("--pr-t", `${t}px`); while (t > DIA_T[1] && x.scrollHeight > h + 1) { t -= 2; x.style.setProperty("--pr-t", `${t}px`); } };
  const ajusterTexte = () => { if (!fini && vue === "presentation") retrecir(ed); };
  const majRail = () => {
    if (fini) return;
    if (vue !== "presentation") { rail.hidden = true; rail.innerHTML = ""; return; }
    rail.hidden = false;
    const k = [...ed.children], seul = segs.length < 2;
    rail.innerHTML = segs.map((sg, i) => `<div class="rd-vign${i === cur ? " on" : ""}" data-diapo="${i}">
        <button type="button" class="rd-vign-b" data-r="aller" aria-label="Diapositive ${i + 1}"><span class="rd-vign-n">${i + 1}</span><span class="rd-vign-cadre"><span class="rd-vign-in rd-doc${i === 0 && k[sg.a]?.matches("h1") ? " rd-couverture" : ""}" style="${styleFeuille(doc.mise)}">${propre(k.slice(sg.a, sg.b).map((x) => x.outerHTML).join(""))}</span></span></button>
        <span class="colle rd-vign-act"><button type="button" data-r="haut" title="Monter" aria-label="Monter la diapositive" ${i ? "" : "disabled"}>${picto("chevron-up")}</button><button type="button" data-r="bas" title="Descendre" aria-label="Descendre la diapositive" ${i < segs.length - 1 ? "" : "disabled"}>${picto("chevron-down")}</button><button type="button" data-r="suppr" title="Supprimer la diapositive" aria-label="Supprimer la diapositive" ${seul ? "disabled" : ""}>${picto("trash-2")}</button></span>
      </div>`).join("") + `<button type="button" class="ghost rd-vign-plus" data-r="plus" title="Nouvelle diapositive après celle-ci">${picto("plus")}<span> Diapositive</span></button>`;
    rail.querySelectorAll(".rd-vign-in").forEach((x) => retrecir(x));
    rail.querySelector(".rd-vign.on")?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  };
  const debutDe = (n) => { const r = document.createRange(); r.selectNodeContents(n); r.collapse(true); const s = getSelection(); s.removeAllRanges(); s.addRange(r); garderSel(); };
  const allerDiapo = (i) => {
    cur = Math.max(0, Math.min(i, segs.length - 1));
    let sg = segs[cur];
    if (sg.a === sg.b) { // diapositive vide : un paragraphe pour pouvoir écrire
      const p = document.createElement("p"); p.innerHTML = "<br>";
      const apres = ed.children[sg.a]; apres ? apres.before(p) : ed.append(p);
      segs = decouper(); sg = segs[cur];
    }
    const premier = ed.children[sg.a];
    ed.focus({ preventScroll: true }); if (premier) debutDe(premier);
    majVue();
  };
  // Réécrit le document à partir de la liste des diapositives (listes de blocs), séparées par des sauts de page.
  const recomposer = (L, sauts) => {
    ed.replaceChildren(...L.flatMap((x, i) => (i && sauts ? [Object.assign(document.createElement("hr"), { className: "sc-saut" }), ...x] : x)));
  };
  const listes = () => { const k = [...ed.children]; return segs.map((sg) => k.slice(sg.a, sg.b)); };
  const opDiapo = (op, i) => {
    memo();
    const L = listes();
    if (op === "plus") {
      const h = document.createElement("h2"); h.textContent = "Nouvelle diapositive";
      L.splice(i + 1, 0, [h]); recomposer(L, avecSauts() || segs.length < 2);
      cur = i + 1; segs = decouper();
      const r = document.createRange(); r.selectNodeContents(h); ed.focus({ preventScroll: true }); const s = getSelection(); s.removeAllRanges(); s.addRange(r); garderSel();
    } else if (op === "suppr") {
      if (L.length < 2) return;
      L.splice(i, 1); recomposer(L, avecSauts()); cur = Math.min(i, L.length - 1); segs = decouper(); allerDiapo(cur);
    } else {
      const j = i + (op === "haut" ? -1 : 1); if (j < 0 || j >= L.length) return;
      [L[i], L[j]] = [L[j], L[i]]; recomposer(L, true); segs = decouper(); allerDiapo(j);
    }
    majVue(); apresChangement(); majRail();
  };
  rail.addEventListener("click", (e) => {
    const b = e.target.closest("[data-r]"); if (!b || b.disabled) return;
    const i = +(b.closest("[data-diapo]")?.dataset.diapo ?? cur);
    if (b.dataset.r === "aller") return allerDiapo(i);
    opDiapo(b.dataset.r, i);
  });
  new MutationObserver(() => { if (!fini) majVue(); }).observe(ed, { childList: true });
  const surSelDiapo = () => { if (fini || vue !== "presentation") return; const t = haut(ancre()); if (!t) return; const i = [...ed.children].indexOf(t); if (!(i >= segs[cur].a && i < segs[cur].b)) majVue(); };
  document.addEventListener("selectionchange", surSelDiapo);
  nettoyages.push(() => document.removeEventListener("selectionchange", surSelDiapo));
  // Au bord d'une diapositive, Retour arrière / Suppr ne mangent pas la diapositive voisine (cachée).
  const auBord = (bloc, debut) => {
    const s = getSelection(); if (!s.rangeCount || !s.isCollapsed || !bloc.contains(s.anchorNode)) return false;
    const r = document.createRange(); r.selectNodeContents(bloc);
    if (debut) r.setEnd(s.anchorNode, s.anchorOffset); else r.setStart(s.anchorNode, s.anchorOffset);
    return !r.toString() && !r.cloneContents().querySelector("img");
  };
  const toucheDiapo = (e) => {
    if (vue !== "presentation") return false;
    const k = [...ed.children], { a, b } = segs[cur];
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "a") {
      e.preventDefault(); if (b > a) { const r = document.createRange(); r.setStartBefore(k[a]); r.setEndAfter(k[b - 1]); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
      return true;
    }
    if (e.key === "Backspace" && a > 0 && k[a] && auBord(k[a], true)) { e.preventDefault(); return true; }
    if (e.key === "Delete" && b < k.length && k[b - 1] && auBord(k[b - 1], false)) { e.preventDefault(); return true; }
    return false;
  };
  const poserVue = (v, garder = true) => {
    vue = v; if (garder) doc.vue = v;
    feuille.classList.toggle("rd-v-libre", v === "libre"); feuille.classList.toggle("rd-v-presentation", v === "presentation");
    zone.classList.toggle("rd-z-pres", v === "presentation");
    el.querySelectorAll("[data-vue]").forEach((b) => { b.classList.toggle("on", b.dataset.vue === v); b.setAttribute("aria-pressed", String(b.dataset.vue === v)); });
    $(".rd-presenter").hidden = v !== "presentation" && !doc.presentation;
    if (v !== "presentation") { ed.style.removeProperty("--pr-t"); ed.classList.remove("rd-couverture"); }
    majVue(); majRail(); ajusterZoom(); majCompte();
    if (v === "presentation") ajusterTexte();
    if (garder) sauver();
  };
  el.querySelector(".rd-vues").addEventListener("click", (e) => { const b = e.target.closest("[data-vue]"); if (b && b.dataset.vue !== vue) poserVue(b.dataset.vue); });

  const ro = new ResizeObserver(ajusterZoom); ro.observe(zone);
  nettoyages.push(() => ro.disconnect());

  // ----- popovers et menus -----
  const fermerPop = () => { popEl.hidden = true; popEl.innerHTML = ""; pop = null; el.querySelectorAll("[aria-expanded=true]").forEach((b) => b.setAttribute("aria-expanded", "false")); };
  const ouvrirPop = (bouton, nom, html) => {
    if (pop === nom) return fermerPop();
    garderSel(); pop = nom;
    popEl.innerHTML = html; popEl.hidden = false; popEl.dataset.nom = nom;
    bouton.setAttribute("aria-expanded", "true");
    const r = bouton.getBoundingClientRect(), base = el.querySelector(".rd-ed").getBoundingClientRect();
    popEl.style.left = "0px"; popEl.style.top = `${r.bottom - base.top + 6}px`;
    const w = popEl.offsetWidth, maxL = base.width - w - 4;
    popEl.style.left = `${Math.max(4, Math.min(r.left - base.left, maxL))}px`;
  };
  const surDehors = (e) => { if (pop && !e.target.closest(".rd-pop") && !e.target.closest("[aria-expanded=true]")) fermerPop(); };
  document.addEventListener("pointerdown", surDehors, true);
  nettoyages.push(() => document.removeEventListener("pointerdown", surDehors, true));

  const nuancier = (liste, aucun) => `<div class="rd-nuances">${liste.map((c) => `<button type="button" data-coul="${c}" style="--c:${c}" title="${c}" aria-label="Couleur ${c}"></button>`).join("")}</div><button type="button" class="ghost small rd-aucune" data-coul="">${picto("x")} ${aucun}</button>`;
  const MENU_INSERER = [
    ["cadre", "square", "Cadre", "Encadre le paragraphe (règle, consigne, refrain)"],
    ["lignes", "minus", "Lignes d'écriture", "Lignes pour répondre"],
    ["prenom", "pen-line", "Prénom et date", "Ligne « Prénom … Date … »"],
    ["case", "square-check", "Case à cocher", "☐ en début de ligne"],
    ["trait", "separator-horizontal", "Trait de séparation", ""],
    ["saut", "between-horizontal-start", "Saut de page", "La suite commence sur une nouvelle page"],
  ];
  const MENU_PLUS = () => [
    ["renommer", "pencil", "Renommer"],
    ["word", "download", "Télécharger en Word (.docx)"],
    ["copier", "copy", "Copier (pour Google Docs, Word ou un mail)"],
    ...(opts.dupliquer ? [["dupliquer", "copy", "Dupliquer le document"]] : []),
    ...(opts.supprimer ? [["supprimer", "trash-2", "Supprimer le document"]] : []),
  ];

  // ----- insertions -----
  // Insertion à la main (pas insertHTML : Chrome y recopie les styles calculés sur chaque morceau de texte).
  // Des blocs au milieu d'un paragraphe le coupent en deux ; du texte seul entre au curseur.
  const BLOC = /^(P|H1|H2|H3|UL|OL|TABLE|DIV|FIGURE|HR)$/;
  const insererHTML = (html) => {
    rendreSel();
    const s = getSelection(); if (!s.rangeCount || !ed.contains(s.anchorNode)) { ed.insertAdjacentHTML("beforeend", html); return; }
    const r = s.getRangeAt(0); r.deleteContents();
    const tpl = document.createElement("template"); tpl.innerHTML = html;
    const noeuds = [...tpl.content.childNodes]; if (!noeuds.length) return;
    const blocs = noeuds.some((n) => n.nodeType === 1 && BLOC.test(n.tagName));
    let bloc = blocDe(r.startContainer);
    if (bloc && !/^(P|H1|H2|H3)$/.test(bloc.tagName)) bloc = null; // dans une liste ou un tableau : on insère tel quel
    if (!blocs || !bloc) r.insertNode(tpl.content);
    else {
      const fin = document.createRange(); fin.setStart(r.startContainer, r.startOffset); fin.setEndAfter(bloc);
      const reste = fin.extractContents(); // la fin du paragraphe (copie du paragraphe avec le texte après le curseur)
      bloc.after(tpl.content);
      const queue = reste.firstElementChild;
      if (queue && (queue.textContent.trim() || queue.querySelector("img"))) noeuds.at(-1).after(queue);
      if (!bloc.textContent.trim() && !bloc.querySelector("img")) bloc.remove();
    }
    const der = noeuds.at(-1), apres = der.nodeType === 1 && BLOC.test(der.tagName) ? der.nextElementSibling : null;
    const r2 = document.createRange();
    if (apres) { r2.selectNodeContents(apres); r2.collapse(true); } else if (der.isConnected) { r2.setStartAfter(der); r2.collapse(true); }
    s.removeAllRanges(); s.addRange(r2); garderSel();
  };
  const inserer = (html) => { insererHTML(html); apresChangement(); };
  const blocCourant = () => { const n = ancre(); let b = n?.closest?.("p,h1,h2,h3,ul,ol,table,figure,.sc-encadre,.sc-cols,hr"); while (b && b.parentElement !== ed && !b.parentElement?.classList.contains("sc-col") && !b.parentElement?.classList.contains("sc-encadre")) b = b.parentElement; return b && ed.contains(b) ? b : null; };
  const blocsHaut = () => {
    const s = getSelection(); if (!s.rangeCount) return [];
    const r = s.getRangeAt(0), b = blocCourant();
    if (s.isCollapsed) return b ? [b] : [];
    const parent = b?.parentElement ?? ed;
    return [...parent.children].filter((c) => r.intersectsNode(c));
  };
  const cadre = () => {
    rendreSel();
    const n = ancre(), dedans = n?.closest(".sc-encadre");
    if (dedans) { dedans.replaceWith(...dedans.childNodes); return apresChangement(); }
    const bl = blocsHaut().filter((x) => !x.matches(".sc-cols")); if (!bl.length) return;
    const d = document.createElement("div"); d.className = "sc-encadre"; bl[0].before(d); d.append(...bl);
    apresChangement();
  };
  const colonnes = (k) => {
    rendreSel();
    const n = ancre(), deja = n?.closest(".sc-cols");
    if (deja) return changerNbCols(deja, k);
    const s = getSelection(), bl = s.rangeCount && !s.isCollapsed ? blocsHaut().filter((x) => x.parentElement === ed && !x.matches(".sc-cols,hr.sc-saut")) : [];
    const d = document.createElement("div"); d.className = "sc-cols"; d.style.setProperty("--n", k);
    const cols = Array.from({ length: k }, () => { const c = document.createElement("div"); c.className = "sc-col"; d.append(c); return c; });
    if (bl.length) {
      // le texte choisi est réparti dans les colonnes, à peu près la même hauteur dans chacune
      const hs = bl.map((b) => b.offsetHeight + 8), tot = hs.reduce((a, b) => a + b, 0);
      bl[0].before(d); let cum = 0;
      bl.forEach((b, i) => { const ci = Math.min(k - 1, Math.floor((cum + hs[i] / 2) / (tot / k))); cols[ci].append(b); cum += hs[i]; });
    } else {
      const b = blocCourant(), vide = b && b.parentElement === ed && b.matches("p") && !b.textContent.trim();
      if (b && b.parentElement === ed) b.after(d); else ed.append(d);
      if (vide) b.remove();
      if (b && !vide && b.parentElement === ed && !b.textContent.trim()) b.remove();
    }
    cols.forEach((c) => { if (!c.firstElementChild) c.innerHTML = "<p><br></p>"; });
    apresChangement();
    const p = cols[0].querySelector("p,h1,h2,h3,li"); if (p && !bl.length) { const r = document.createRange(); r.selectNodeContents(p); r.collapse(true); const s2 = getSelection(); s2.removeAllRanges(); s2.addRange(r); }
  };
  const changerNbCols = (cols, k) => {
    const c = [...cols.querySelectorAll(":scope > .sc-col")];
    if (k > c.length) for (let i = c.length; i < k; i++) cols.insertAdjacentHTML("beforeend", `<div class="sc-col"><p><br></p></div>`);
    else for (let i = c.length - 1; i >= k; i--) { c[k - 1].append(...c[i].childNodes); c[i].remove(); }
    cols.style.setProperty("--n", k); apresChangement();
  };
  const insererImage = (src, alt = "") => inserer(`<figure contenteditable="false" style="width:50%"><img src="${esc(src)}" alt="${esc(alt)}"></figure><p><br></p>`);
  const choisirImage = async () => {
    garderSel();
    let docs = [];
    try { docs = (await opts.images?.()) ?? []; } catch {}
    const urls = docs.map((f) => URL.createObjectURL(f.blob));
    const themes = Object.entries(IMAGIER);
    const ferme = () => urls.forEach((u) => URL.revokeObjectURL(u));
    opts.openModal(`<h2>${picto("image-plus")} Insérer une image</h2>
      <div class="seg rd-img-onglets" data-g="src"><button type="button" data-v="docs" class="on">${picto("folder-open")} Mes documents</button><button type="button" data-v="imagier">${picto("book-open")} Imagier</button></div>
      <div class="rd-img-liste" data-l="docs">${docs.length ? docs.map((f, i) => `<button type="button" class="rd-img-c" data-doc="${i}" title="${esc(f.nom)}"><img src="${urls[i]}" alt="" loading="lazy"><span>${esc(f.nom)}</span></button>`).join("") : `<p class="hint">Aucune image dans Mes documents. Importe une image de l'appareil.</p>`}</div>
      <div class="rd-img-liste" data-l="imagier" hidden><div class="rd-img-themes">${themes.map(([k, th], i) => `<button type="button" class="${i ? "" : "on"}" data-th="${k}">${esc(th.nom)}</button>`).join("")}</div><div class="rd-img-grille"></div></div>
      <div class="actions"><label class="btn ghost">${picto("upload")} Importer de l'appareil<input type="file" accept="image/*" hidden data-fichier></label><span class="grow"></span><button type="button" class="ghost" data-close>Annuler</button></div>`, (m) => {
      m.classList.add("modal-large");
      const grille = (k) => { m.querySelector(".rd-img-grille").innerHTML = IMAGIER[k].items.map((it) => `<button type="button" class="rd-img-c" data-src="${esc(it.img)}" data-alt="${esc(sansDeterminant(it.mot))}"><img src="${esc(it.img)}" alt="" loading="lazy"><span>${esc(it.mot)}</span></button>`).join(""); };
      grille(themes[0][0]);
      const prendre = async (src, alt) => {
        try { const data = src.startsWith("img/") ? await imageEnData(src) : await imageEnData(src); opts.closeModal(true); ferme(); insererImage(data, alt); }
        catch (e) { opts.toast?.(`Image impossible à ajouter (${e.message || e}).`); }
      };
      m.onclick = (e) => {
        const o = e.target.closest("[data-g=src] [data-v]");
        if (o) { m.querySelectorAll("[data-g=src] button").forEach((b) => b.classList.toggle("on", b === o)); m.querySelectorAll("[data-l]").forEach((l) => (l.hidden = l.dataset.l !== o.dataset.v)); return; }
        const th = e.target.closest("[data-th]");
        if (th) { m.querySelectorAll("[data-th]").forEach((b) => b.classList.toggle("on", b === th)); return grille(th.dataset.th); }
        const d = e.target.closest("[data-doc]"); if (d) return prendre(urls[+d.dataset.doc], docs[+d.dataset.doc].nom.replace(/\.[a-z0-9]+$/i, ""));
        const s = e.target.closest("[data-src]"); if (s) return prendre(s.dataset.src, s.dataset.alt);
      };
      m.querySelector("[data-fichier]").onchange = (e) => { const f = e.target.files[0]; if (!f) return; const u = URL.createObjectURL(f); prendre(u, f.name.replace(/\.[a-z0-9]+$/i, "")).finally(() => URL.revokeObjectURL(u)); };
    }, ferme);
  };
  const tableau = (l, c) => {
    const avant = new Set(ed.querySelectorAll("table"));
    inserer(`<table class="sc-table"><tbody>${`<tr>${"<td><br></td>".repeat(c)}</tr>`.repeat(l)}</tbody></table><p><br></p>`);
    // le curseur va dans la première case du nouveau tableau
    const t = [...ed.querySelectorAll("table")].find((x) => !avant.has(x)), td = t?.querySelector("td");
    if (td) { const r = document.createRange(); r.selectNodeContents(td); r.collapse(true); const s = getSelection(); s.removeAllRanges(); s.addRange(r); garderSel(); majBarre(); }
  };
  const opTableau = (op) => {
    const n = ancre(), cel = n?.closest("td,th"); if (!cel) return;
    const tr = cel.parentElement, t = cel.closest("table"), idx = [...tr.children].indexOf(cel);
    if (op === "l+") { const nv = document.createElement("tr"); [...tr.children].forEach((x) => { const td = document.createElement("td"); td.innerHTML = "<br>"; if (x.colSpan > 1) td.colSpan = x.colSpan; nv.append(td); }); (tr.parentElement.tagName === "THEAD" ? (t.tBodies[0] ?? t.createTBody()).prepend(nv) : tr.after(nv)); }
    if (op === "l-") { if (t.rows.length > 1) tr.remove(); else { t.remove(); } }
    if (op === "c+") for (const r of t.rows) { const x = r.children[Math.min(idx, r.children.length - 1)]; const td = document.createElement(x?.tagName === "TH" ? "th" : "td"); td.innerHTML = "<br>"; x ? x.after(td) : r.append(td); }
    if (op === "c-") { if (t.rows[0].children.length <= 1) t.remove(); else for (const r of t.rows) r.children[Math.min(idx, r.children.length - 1)]?.remove(); }
    if (op === "tete") {
      const tete = t.tHead;
      if (tete) { const tb = t.tBodies[0] ?? t.createTBody(); [...tete.rows].reverse().forEach((r) => { [...r.children].forEach((x) => { const td = document.createElement("td"); td.append(...x.childNodes); if (x.colSpan > 1) td.colSpan = x.colSpan; x.replaceWith(td); }); tb.prepend(r); }); tete.remove(); }
      else { const r = t.rows[0]; if (r) { const th = t.createTHead(); [...r.children].forEach((x) => { const h = document.createElement("th"); h.append(...x.childNodes); if (x.colSpan > 1) h.colSpan = x.colSpan; x.replaceWith(h); }); th.append(r); } }
    }
    if (op === "bords") t.classList.toggle("rd-sans-bord");
    if (op === "suppr-tab") t.remove();
    apresChangement();
  };
  const retrait = (sens) => {
    rendreSel();
    const bl = blocsSel();
    if (bl.length && bl.every((b) => b.tagName === "LI")) { document.execCommand(sens > 0 ? "indent" : "outdent"); return apresChangement(); }
    for (const b of bl) { if (b.tagName === "LI" || b.closest("td,th")) continue; const v = Math.max(0, Math.min(5, Math.round((parseFloat(b.style.marginLeft) || 0) / 1.25) + sens)); b.style.marginLeft = v ? `${v * 1.25}cm` : ""; if (!b.getAttribute("style")) b.removeAttribute("style"); }
    apresChangement();
  };

  // ----- impression, Word, copie -----
  const copieRacine = () => { const d = document.createElement("div"); d.innerHTML = propre(ed.innerHTML); return d; };
  const imprimer = () => { doc.html = propre(ed.innerHTML); sauver(true); opts.imprimer(doc); };
  const versWord = async () => {
    try {
      etat("Création du fichier Word…");
      const blob = await versDocx(copieRacine(), { titre: doc.titre, police: doc.mise.police, taille: doc.mise.taille });
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `${nomPropre(doc.titre)}.docx`;
      document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); etat("");
    } catch (e) { etat(`Word impossible : ${e?.message || e}`); }
  };
  const copier = async () => {
    const d = copieRacine(), html = `<div style="font-family:${police(doc.mise.police)};font-size:${doc.mise.taille}pt">${d.innerHTML}</div>`, texte = texteDe(d.innerHTML);
    try { await navigator.clipboard.write([new ClipboardItem({ "text/html": new Blob([html], { type: "text/html" }), "text/plain": new Blob([texte], { type: "text/plain" }) })]); opts.toast?.("Copié. Colle-le dans Google Docs, Word ou un mail."); }
    catch { try { await navigator.clipboard.writeText(texte); opts.toast?.("Texte copié (sans la mise en forme)."); } catch { opts.toast?.("La copie n'a pas marché sur ce navigateur."); } }
  };
  const miseEnPage = () => {
    const m = doc.mise;
    const seg = (k, l) => `<div class="seg wrap" data-m="${k}">${l.map(([v, t]) => `<button type="button" data-v="${v}" class="${String(m[k]) === String(v) ? "on" : ""}">${t}</button>`).join("")}</div>`;
    opts.openModal(`<h2>${picto("file-text")} Mise en page</h2>
      <div class="field"><span class="field-label">Sens de la page</span>${seg("o", [["portrait", `<i class="imp-page"></i>Portrait`], ["paysage", `<i class="imp-page large"></i>Paysage`]])}</div>
      <div class="field"><span class="field-label">Marges</span>${seg("marges", MARGES.map(([k, n, v]) => [k, `${n} <small>${v} mm</small>`]))}</div>
      <div class="field"><span class="field-label">Police du document</span><select data-mp="police">${POLICES.map(([k, n, f]) => `<option value="${k}" ${m.police === k ? "selected" : ""} style="font-family:${f}">${n}</option>`).join("")}</select></div>
      <div class="field"><span class="field-label">Taille du texte</span><select data-mp="taille">${TAILLES.filter((t) => t <= 36).map((t) => `<option value="${t}" ${+m.taille === t ? "selected" : ""}>${t} pt</option>`).join("")}</select></div>
      <div class="field"><span class="field-label">Interligne</span>${seg("interligne", INTERLIGNES)}</div>
      <p class="hint">Le texte mis en forme à part (une police ou une taille choisie sur une sélection) garde sa mise en forme.</p>
      <div class="actions"><button type="button" class="primary" data-close>${picto("check")} Terminé</button></div>`, (mo) => {
      const appliquer = () => { feuille.setAttribute("style", styleFeuille(m)); ajusterZoom(); sauver(); majBarre(); };
      mo.onclick = (e) => { const b = e.target.closest("[data-m] [data-v]"); if (!b) return; const k = b.parentElement.dataset.m; m[k] = b.dataset.v; b.parentElement.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b)); appliquer(); };
      mo.onchange = (e) => { const s = e.target.closest("[data-mp]"); if (!s) return; m[s.dataset.mp] = s.dataset.mp === "taille" ? +s.value : s.value; appliquer(); };
    });
  };

  // ----- événements -----
  const barre = $(".rd-barre");
  // Les boutons ne prennent pas le focus : la sélection reste dans le texte.
  el.querySelector(".rd-ed").addEventListener("mousedown", (e) => { if (e.target.closest(".rd-barre button, .rd-ctx button, .rd-pop button")) e.preventDefault(); });
  barre.addEventListener("pointerdown", (e) => { if (e.target.closest("select")) garderSel(); });
  barre.addEventListener("focusin", (e) => { if (e.target.matches("select")) garderSel(); });
  barre.addEventListener("change", (e) => {
    const s = e.target.closest("[data-s]"); if (!s) return;
    if (s.dataset.s === "style") exec("formatBlock", s.value);
    if (s.dataset.s === "police") styleSel("font-family", police(s.value));
    if (s.dataset.s === "taille") styleSel("font-size", `${s.value}pt`);
  });
  el.addEventListener("click", async (e) => {
    const b = e.target.closest("button"); if (!b || !el.contains(b)) return;
    // menus ouverts
    if (b.closest(".rd-pop")) {
      const nom = pop;
      if (b.dataset.coul != null) {
        fermerPop(); rendreSel();
        if (nom === "couleur") exec("foreColor", b.dataset.coul || "#111111", true);
        else exec("hiliteColor", b.dataset.coul || "transparent", true);
        el.querySelector(nom === "couleur" ? ".rd-coul" : ".rd-surl")?.style.setProperty("--c", b.dataset.coul || "");
        return;
      }
      if (b.dataset.li) { fermerPop(); rendreSel(); blocsSel().forEach((x) => { x.style.lineHeight = b.dataset.li === "def" ? "" : b.dataset.li; if (!x.getAttribute("style")) x.removeAttribute("style"); }); return apresChangement(); }
      if (b.dataset.tab) { const [l, c] = b.dataset.tab.split("x").map(Number); fermerPop(); return tableau(l, c); }
      if (b.dataset.ncol) { fermerPop(); return colonnes(+b.dataset.ncol); }
      if (b.dataset.lignes) { fermerPop(); return inserer(`<p class="sc-ligne"><br></p>`.repeat(+b.dataset.lignes)); }
      if (b.dataset.ins) {
        const k = b.dataset.ins;
        if (k === "lignes") return ouvrirPop(el.querySelector('[data-a="inserer"]'), "lignes2", `<div class="rd-menu"><p class="rd-menu-t">Combien de lignes ?</p><div class="seg">${[1, 2, 3, 5, 8, 10].map((n) => `<button type="button" data-lignes="${n}">${n}</button>`).join("")}</div></div>`);
        fermerPop();
        if (k === "cadre") return cadre();
        if (k === "prenom") return inserer(`<p class="sc-deux"><span class="rd-champ">Prénom : ………………………………</span><span class="rd-champ">Date : ……………………</span></p><p><br></p>`);
        if (k === "case") { rendreSel(); document.execCommand("insertText", false, "☐ "); return apresChangement(); }
        if (k === "trait") return inserer(`<hr class="rd-trait" contenteditable="false"><p><br></p>`);
        if (k === "saut") return inserer(`<hr class="sc-saut" contenteditable="false"><p><br></p>`);
      }
      if (b.dataset.plus) {
        fermerPop(); const k = b.dataset.plus;
        if (k === "word") return versWord();
        if (k === "renommer") { const n = prompt("Nom du document :", doc.titre); if (n?.trim()) { doc.titre = n.trim().slice(0, 120); nomChoisi = doc.nomChoisi = true; $(".rd-titre").value = doc.titre; sauver(); } return; }
        if (k === "copier") return copier();
        if (k === "dupliquer") { doc.html = propre(ed.innerHTML); return opts.dupliquer(doc); }
        if (k === "supprimer") { if (confirm(`Supprimer « ${doc.titre} » de cet appareil ?`)) { fini = true; clearTimeout(minuterie); return opts.supprimer(doc); } }
      }
      return;
    }
    if (b.closest(".rd-ctx")) {
      const g = b.closest("[data-g]");
      if (g && b.dataset.v) {
        if (g.dataset.g === "taille" && figSel) { figSel.style.width = `${b.dataset.v}%`; }
        if (g.dataset.g === "pos" && figSel) { figSel.classList.remove("sc-gauche", "sc-droite"); if (b.dataset.v === "g") figSel.classList.add("sc-gauche"); if (b.dataset.v === "d") figSel.classList.add("sc-droite"); }
        if (g.dataset.g === "ncols") { const c = ancre()?.closest(".sc-cols"); if (c) return changerNbCols(c, +b.dataset.v); }
        if (g.dataset.g === "trait") { const c = ancre()?.closest(".sc-encadre"); c?.classList.toggle("sc-pointille", b.dataset.v === "poin"); }
        return apresChangement();
      }
      const x = b.dataset.x;
      if (x === "suppr-fig" && figSel) { figSel.remove(); figSel = null; return apresChangement(); }
      if (["l+", "l-", "c+", "c-", "tete", "bords", "suppr-tab"].includes(x)) return opTableau(x);
      if (x === "sep") { ancre()?.closest(".sc-cols")?.classList.toggle("rd-sep"); return apresChangement(); }
      if (x === "sans-cols") { const c = ancre()?.closest(".sc-cols"); if (c) { const parts = [...c.querySelectorAll(":scope > .sc-col")].flatMap((k) => [...k.childNodes]); c.replaceWith(...parts); } return apresChangement(); }
      if (x === "fond") { ancre()?.closest(".sc-encadre")?.classList.toggle("rd-fond"); return apresChangement(); }
      if (x === "sans-cadre") { const c = ancre()?.closest(".sc-encadre"); if (c) c.replaceWith(...c.childNodes); return apresChangement(); }
      return;
    }
    if (b.dataset.c) return exec(b.dataset.c);
    const a = b.dataset.a; if (!a) return;
    if (a === "annuler") return revenir(-1);
    if (a === "retablir") return revenir(1);
    if (a === "imprimer") return imprimer();
    if (a === "presenter") { doc.html = propre(ed.innerHTML); const p = segs.slice(0, vue === "presentation" ? cur : 0).filter((x) => !videSeg(x)).length + 1; return diaporama(doc, p); }
    if (a === "mise") return miseEnPage();
    if (a === "plus") return ouvrirPop(b, "plus", `<div class="rd-menu" role="menu">${MENU_PLUS().map(([k, ic, l]) => `<button type="button" role="menuitem" data-plus="${k}">${picto(ic)} ${l}</button>`).join("")}</div>`);
    if (a === "couleur") return ouvrirPop(b, "couleur", nuancier(COULEURS, "Couleur normale"));
    if (a === "surligner") return ouvrirPop(b, "surligner", nuancier(SURLIGNES, "Sans surlignage"));
    if (a === "interligne") return ouvrirPop(b, "interligne", `<div class="rd-menu" role="menu">${INTERLIGNES.map(([v, l]) => `<button type="button" role="menuitem" data-li="${v}">${l}</button>`).join("")}<button type="button" role="menuitem" data-li="def">Celui du document</button></div>`);
    if (a === "tableau") return ouvrirPop(b, "tableau", `<div class="rd-grille-tab" aria-label="Taille du tableau">${Array.from({ length: 8 }, (_, l) => Array.from({ length: 8 }, (_, c) => `<button type="button" data-tab="${l + 1}x${c + 1}" style="grid-area:${l + 1}/${c + 1}" aria-label="${l + 1} lignes, ${c + 1} colonnes"></button>`).join("")).join("")}</div><p class="rd-tab-t hint">Choisis la taille</p>`);
    if (a === "colonnes") return ouvrirPop(b, "colonnes", `<div class="rd-menu" role="menu"><p class="rd-menu-t">Le texte choisi, ou un nouvel emplacement, en colonnes</p><button type="button" role="menuitem" data-ncol="2">${picto("columns-2")} 2 colonnes</button><button type="button" role="menuitem" data-ncol="3">${picto("columns-3")} 3 colonnes</button></div>`);
    if (a === "inserer") return ouvrirPop(b, "inserer", `<div class="rd-menu" role="menu">${MENU_INSERER.map(([k, ic, l, t]) => `<button type="button" role="menuitem" data-ins="${k}" title="${esc(t)}">${picto(ic)} ${l}</button>`).join("")}</div>`);
    if (a === "image") return choisirImage();
    if (a === "retrait") return retrait(1);
    if (a === "moins") return retrait(-1);
    if (a === "effacer") { rendreSel(); document.execCommand("removeFormat"); blocsSel().forEach((x) => { x.removeAttribute("style"); }); return apresChangement(); }
  });
  // survol de la grille des tableaux : taille affichée
  popEl.addEventListener("pointerover", (e) => {
    const t = e.target.closest("[data-tab]"); if (!t) return;
    const [l, c] = t.dataset.tab.split("x").map(Number);
    popEl.querySelectorAll("[data-tab]").forEach((x) => { const [a, b] = x.dataset.tab.split("x").map(Number); x.classList.toggle("on", a <= l && b <= c); });
    const h = popEl.querySelector(".rd-tab-t"); if (h) h.textContent = `${l} × ${c}`;
  });

  // images : un clic sélectionne l'image (outils de taille et de position au-dessus du texte)
  ed.addEventListener("click", (e) => {
    const f = e.target.closest("figure");
    ed.querySelectorAll("figure.rd-sel").forEach((x) => x !== f && x.classList.remove("rd-sel"));
    figSel = f && ed.contains(f) ? f : null;
    figSel?.classList.add("rd-sel");
    majBarre();
  });
  ed.addEventListener("keydown", (e) => {
    const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
    if (mod && !e.altKey && (k === "z" || k === "y")) { e.preventDefault(); return revenir(k === "y" || e.shiftKey ? 1 : -1); }
    if (mod && k === "s") { e.preventDefault(); return sauver(true); }
    if (figSel && (e.key === "Delete" || e.key === "Backspace")) { e.preventDefault(); figSel.remove(); figSel = null; return apresChangement(); }
    if (toucheDiapo(e)) return;
    if (figSel && !mod && e.key.length === 1) { figSel.classList.remove("rd-sel"); figSel = null; majCtx(ancre()); }
    // Tab : cellule suivante dans un tableau, sinon retrait de liste
    if (e.key === "Tab") {
      const cel = ancre()?.closest("td,th");
      if (cel) { e.preventDefault(); const cs = [...cel.closest("table").querySelectorAll("td,th")], i = cs.indexOf(cel), nx = cs[i + (e.shiftKey ? -1 : 1)]; if (nx) { const r = document.createRange(); r.selectNodeContents(nx); getSelection().removeAllRanges(); getSelection().addRange(r); } else if (!e.shiftKey) { opTableau("l+"); } return; }
      if (ancre()?.closest("li")) { e.preventDefault(); document.execCommand(e.shiftKey ? "outdent" : "indent"); return apresChangement(); }
    }
  });
  const surTouche = (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "p" && el.isConnected && document.getElementById("modal")?.hidden !== false) { e.preventDefault(); imprimer(); } };
  document.addEventListener("keydown", surTouche);
  nettoyages.push(() => document.removeEventListener("keydown", surTouche));
  ed.addEventListener("beforeinput", (e) => { if (e.inputType === "historyUndo" || e.inputType === "historyRedo") { e.preventDefault(); revenir(e.inputType === "historyUndo" ? -1 : 1); } });
  ed.addEventListener("input", () => { normaliser(ed); memoPlusTard(); sauver(); majSautsPlusTard(); majCompte(); majDiapoPlusTard(); });
  // Coller : la mise en forme utile est gardée (titres, gras, listes, tableaux, images incluses), le reste nettoyé.
  ed.addEventListener("paste", async (e) => {
    const cd = e.clipboardData; if (!cd) return;
    const fichier = [...cd.files].find((f) => f.type.startsWith("image/"));
    e.preventDefault();
    if (fichier) { const u = URL.createObjectURL(fichier); try { insererImage(await imageEnData(u), ""); } finally { URL.revokeObjectURL(u); } return; }
    const html = cd.getData("text/html");
    if (html) {
      const propreH = nettoyer(html.replace(/^[\s\S]*<!--StartFragment-->|<!--EndFragment-->[\s\S]*$/g, ""), { colle: true });
      if (propreH.replace(/<[^>]+>/g, "").trim() || /<img|<table/.test(propreH)) { garderSel(); return inserer(propreH.replace(/<li>\s*<p>([\s\S]*?)<\/p>\s*<\/li>/g, "<li>$1</li>")); }
    }
    const t = cd.getData("text/plain");
    if (t) { document.execCommand("insertText", false, t); apresChangement(); }
  });
  // On ne dépose dans le texte que des images (pas de liens ni de fichiers d'ailleurs).
  ed.addEventListener("drop", async (e) => {
    const f = [...(e.dataTransfer?.files ?? [])].find((x) => x.type.startsWith("image/"));
    if (!f) { if (e.dataTransfer?.files?.length) e.preventDefault(); return; }
    e.preventDefault();
    const pos = document.caretRangeFromPoint?.(e.clientX, e.clientY); if (pos) { getSelection().removeAllRanges(); getSelection().addRange(pos); garderSel(); }
    const u = URL.createObjectURL(f); try { insererImage(await imageEnData(u), f.name.replace(/\.[a-z0-9]+$/i, "")); } finally { URL.revokeObjectURL(u); }
  });
  const surSel = () => { if (fini || !el.isConnected) return; const s = getSelection(); if (s.rangeCount && ed.contains(s.anchorNode)) { garderSel(); majBarre(); } };
  document.addEventListener("selectionchange", surSel);
  nettoyages.push(() => document.removeEventListener("selectionchange", surSel));
  $(".rd-titre").addEventListener("input", (e) => { doc.titre = e.target.value.trim() || "Document sans titre"; nomChoisi = doc.nomChoisi = !!e.target.value.trim(); sauver(); });
  ed.querySelectorAll("img").forEach((i) => i.addEventListener("load", () => { majSautsPlusTard(); ajusterTexte(); }, { once: true }));
  document.fonts?.ready?.then(() => { majSautsPlusTard(); ajusterTexte(); });

  memo(); poserVue(vue, false); majCompte(); majBarre();
  if (!ed.textContent.trim() && !ed.querySelector("img,table")) { ed.focus(); }
  return () => {
    if (fini) return;
    fini = true; clearTimeout(minSauts); clearTimeout(attente); clearTimeout(minRail); clearTimeout(minTexte);
    if (minuterie) { clearTimeout(minuterie); doc.html = propre(ed.innerHTML); doc.modifie = new Date().toISOString(); opts.sauver(doc)?.catch?.(() => {}); opts.surChange?.(doc); }
    nettoyages.forEach((f) => f());
  };
}
