// Captures de la page d'aide « Téléphone et télécommande ». Lancer depuis tools/doc : node pages/telecommande.mjs
// La télécommande est filmée avec deux pages reliées par un faux transport (relais-telecommande.mjs).
import { ouvrir, aller, capture, repsHTML, pause } from "../lib.mjs";
import { relier } from "../relais-telecommande.mjs";
const boite = async (page, sel, m = 16) => { const b = await page.locator(sel).first().boundingBox(); return { x: Math.max(0, b.x - m), y: Math.max(0, b.y - m), width: b.width + 2 * m, height: Math.min(900 - Math.max(0, b.y - m), b.height + 2 * m) }; };

const A = await ouvrir(), B = await ouvrir({ mode: "tel" });
// Lier un appareil (sans compte connecté ici : l'écran attend qu'un appareil connecté scanne son code)
await aller(A.page, "#/lier", 1500);
let clip = await boite(A.page, ".li-page");
console.log("tc-lier\n" + await repsHTML(A.page, ["#liQR", ".li-txt p >> nth=0", "#liScan"], { clip }));
await capture(A.page, "tc-lier", { clip });
await aller(B.page, "#/lier", 1500);
await capture(B.page, "tc-lier-tel");
// Télécommande
await aller(A.page, "#/outils", 1000); await aller(B.page, "#/accueil", 800);
await relier(A.page, B.page);
await aller(B.page, "#/telecommande", 1200);
await capture(B.page, "tc-outils-tel");
await B.page.click(".rc-tiles [data-open]:has-text('Minuteur')"); await pause(1500);
console.log("tc-minuteur-tel\n" + await repsHTML(B.page, [".rc-stat", ".rc-apercu", ".rc-group >> nth=0", ["#rcQuit", "gauche"]]));
await capture(B.page, "tc-minuteur-tel");
await B.page.click(".rc-btn:has-text('Démarrer')"); await pause(2500);
await capture(A.page, "tc-tableau");
await A.browser.close(); await B.browser.close();
