// Démarrage de la page Éditer : PDF.js 4 (module, déjà embarqué par l'app) puis les scripts de BagaPDF, dans l'ordre.
// Les fichiers de BagaPDF sont des scripts classiques qui attendent window.pdfjsLib et window.PDFLib.
const pdfjs = await import("../js/vendor/pdfjs/pdf.min.mjs");
pdfjs.GlobalWorkerOptions.workerSrc = new URL("../js/vendor/pdfjs/pdf.worker.min.mjs", import.meta.url).href;
window.pdfjsLib = pdfjs;
const charger = (src) => new Promise((ok, ko) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => ko(new Error(src)); document.head.append(s); });
try {
  for (const f of ["vendor/pdf-lib.min.js", "vendor/jszip.min.js", "app.js", "pdfedit.js", "tools.js", "images.js", "media.js", "data.js", "svg.js", "ebook.js", "bagaschool.js", "ui.js"]) await charger(f);
} catch (e) {
  document.querySelector("#app").innerHTML = `<main class="band"><div class="wrap"><p class="msg err">Les outils n’ont pas pu se charger (${String(e.message || e).replace(/[<>&]/g, "")}). Recharge la page.</p></div></main>`;
}
