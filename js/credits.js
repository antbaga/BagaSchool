// Page Crédits et sources (#/credits, v0.91).
// Règle (Kiara, 2026-12-04) : aucune ligne de source ou de crédit dans les outils affichés en classe, ça ne sert à rien
// au tableau. Ce qu'une licence impose (CC BY, CC BY-SA, MIT…) reste dans l'app : ici. Les références (programmes, données)
// sont listées ici aussi. Un nouvel outil qui utilise une image, une carte ou des données d'autrui ajoute sa ligne ici.
import { IMAGES_OEUVRES, IMAGES_MOTS } from "./data/decouvrir/arts-images.js";
import { OEUVRES } from "./data/decouvrir/arts-oeuvres.js";
import { VOCAB } from "./data/decouvrir/arts-vocab.js";
import { picto } from "./pictos.js";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const lien = (url, txt) => `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(txt)}</a>`;
const sur = (url) => /^https:\/\//.test(url || "") ? url : "";

// Images, cartes et textures : ce que la licence demande de créditer.
const IMAGES = [
  ["Globe, système solaire, phases de la Lune", `Textures des planètes : ${lien("https://www.solarsystemscope.com/textures/", "Solar System Scope")} (INOVE), d'après les données de la NASA. Licence ${lien("https://creativecommons.org/licenses/by/4.0/deed.fr", "CC BY 4.0")}. Réduites et réencodées pour fonctionner hors ligne.`],
  ["Planisphères, fleuves, lacs, villes", `${lien("https://www.naturalearthdata.com/", "Natural Earth")} (domaine public), via le paquet world-atlas (licence ISC). Projection Equal Earth, tracés simplifiés.`],
  ["Contours de la France, régions, départements", `IGN Admin Express, ${lien("https://www.etalab.gouv.fr/licence-ouverte-open-licence/", "Licence Ouverte Etalab")}, via france-geojson. Tracés simplifiés.`],
  ["Cartes du relief (France et monde)", "Mapzen Terrain Tiles sur AWS (SRTM, ETOPO1, GMTED…), mises en couleurs pour BagaSchool."],
  ["Illustrations 3D (jeux d'anglais, vocabulaire)", `${lien("https://github.com/microsoft/fluentui-emoji", "Microsoft Fluent Emoji")}, licence MIT.`],
  ["Illustrations des cartes d'anglais", "Créées pour BagaSchool (aucune image source)."],
  ["Petites icônes des boutons", `${lien("https://lucide.dev", "Lucide")}, licence ISC.`],
  ["Polices d'écriture", "Nunito, Andika, Atkinson Hyperlegible, Comic Neue, Delius, Fredoka, Grandstander, Lato, Lexend, OpenDyslexic, Patrick Hand, Playpen Sans, Short Stack, Marelle (Ministère de l’Éducation nationale, L. Bourcellier, J. Fabreguettes, R. Wagner), Playwrite France Traditionnelle, Quicksand : SIL Open Font License 1.1."],
  ["Polices des outils Éditer", "Caveat, Dancing Script, Anton : SIL Open Font License 1.1. Homemade Apple : licence Apache 2.0. DejaVu (PDF créés depuis un livre, du Markdown ou du HTML) : licence Bitstream Vera, libre."],
  ["Icônes des outils Éditer", "Dessinées pour BagaPDF par l’autrice de BagaSchool."],
];

// Programmes et données citées par les outils.
const DONNEES = [
  ["Histoire (frises, Remettre dans l'ordre)", "Repères des programmes d'histoire 2026, cycles 2 et 3 (BO n°22 du 28 mai 2026). Les repères « hors programme » sont des dates classiques ajoutées pour enrichir la frise."],
  ["Arts (musée de la classe, mots pour en parler, qui a fait quoi)", "Repères des programmes 2026. Textes et schémas écrits et dessinés pour BagaSchool."],
  ["Le climat change", "Émissions de la France 2025 : estimation provisoire du SDES, d'après le Citepa. Réchauffement et chaleurs extrêmes : rapports du GIEC (moyenne mondiale par rapport à 1850-1900)."],
  ["Carnet de suivi (maternelle)", `Intitulés des réussites et leur ordre d'après ${lien("https://pedagogie.ac-orleans-tours.fr/documents/pdf/dsden_41_carnet_de_suivi_2026.pdf", "« Le carnet de suivi des apprentissages à l'école maternelle »")}, proposition du groupe départemental « Maternelle » du Loir-et-Cher (DSDEN 41, académie d'Orléans-Tours), 2026. Les illustrations du document ne sont pas reprises. Synthèse des acquis de fin d'école maternelle : modèle national du ministère de l'Éducation nationale.`],
  ["Compétences et horaires", "Programmes officiels publiés sur education.gouv.fr (textes repris mot pour mot)."],
];

const LOGICIELS = [
  ["pdf.js (afficher les PDF)", "Apache 2.0"],
  ["Tesseract.js (lire le texte d'une numérisation)", "Apache 2.0"],
  ["jsQR (lire un QR code)", "Apache 2.0"],
  ["QR Code Generator, Kazuhiko Arase (afficher un QR code)", "MIT"],
  ["html-to-image (images des fiches)", "MIT"],
  ["supabase-js (compte)", "MIT"],
  // Mes documents > Éditer (editer/, outils repris de BagaPDF) : licences complètes dans editer/vendor/licences.
  ["pdf-lib, version Cantoo (outils Éditer : PDF)", "MIT"],
  ["JSZip (outils Éditer : fichiers .zip)", "MIT"],
  ["SheetJS Community Edition (outils Éditer : tableaux)", "Apache 2.0"],
  ["docx (outils Éditer : PDF en Word)", "MIT"],
  ["PptxGenJS (outils Éditer : PDF en PowerPoint)", "MIT"],
  ["fontkit, version Cantoo (outils Éditer : polices des PDF)", "MIT"],
  ["marked (outils Éditer : Markdown)", "MIT"],
  ["gifenc (outils Éditer : GIF animés)", "MIT"],
  ["Mediabunny, Vanilagy (outils Éditer : vidéo et son, avec WebCodecs)", "MPL 2.0"],
  ["SVGO (outils Éditer : optimiser un SVG)", "MIT"],
  ["MediaPipe Tasks Vision, Google, et ses modèles BlazeFace et Selfie segmenter (outils Éditer : flouter les visages, détourer)", "Apache 2.0"],
];

function lignesPhotos() {
  const titres = { ...Object.fromEntries(OEUVRES.map((o) => [o.id, o.titre])) };
  const mots = Object.fromEntries(VOCAB.map((v) => [v.id, v.mot]));
  const ligne = (nom, im) => {
    const pd = /domaine public|public domain|^pd|cc0/i.test(im.licence || "");
    const lic = im.licenceUrl && sur(im.licenceUrl) ? lien(im.licenceUrl, im.licence) : esc(im.licence || "licence sur Commons");
    return `<li><b>${esc(nom)}</b> : ${pd ? "" : `photo ${esc(im.photo || "voir Commons")}, `}${lic}${sur(im.page) ? ` · ${lien(im.page, "Wikimedia Commons")}` : ""}</li>`;
  };
  return [
    ...Object.entries(IMAGES_OEUVRES).map(([id, im]) => ligne(titres[id] || im.article || id, im)),
    ...Object.entries(IMAGES_MOTS).map(([id, im]) => ligne(mots[id] ? `${mots[id]} (exemple)` : im.article || id, im)),
  ].join("");
}

export function viewCredits(app) {
  const tableau = (l) => `<dl class="cr-liste">${l.map(([q, t]) => `<dt>${esc(q)}</dt><dd>${t}</dd>`).join("")}</dl>`;
  app.innerHTML = `<div class="sheet credits-page">
    <h2>${picto("info")} Crédits et sources</h2>
    <p class="hint">Les outils affichés au tableau n'indiquent pas leurs sources, pour rester lisibles. Tout est crédité ici.</p>
    <h3>${picto("image")} Images, cartes et textures</h3>
    ${tableau(IMAGES)}
    <h3>${picto("book-open")} Programmes et données</h3>
    ${tableau(DONNEES)}
    <h3>${picto("laptop")} Logiciels libres inclus</h3>
    ${tableau(LOGICIELS.map(([q, t]) => [q, `Licence ${esc(t)}`]))}
    <h3>${picto("palette")} Photos des œuvres d'art</h3>
    <p class="hint">Photos de Wikimedia Commons (image principale des articles de Wikipédia). Une œuvre dont la photo n'est pas incluse dans l'app est chargée depuis Wikipédia : son auteur et sa licence sont sur sa page Commons.</p>
    <ul class="cr-photos">${lignesPhotos()}</ul>
  </div>`;
}
