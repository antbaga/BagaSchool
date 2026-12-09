// Captures de la page d'aide « Programmations et progressions ». Lancer depuis tools/doc : node pages/programmations.mjs
import { ouvrir, aller, capture, repsHTML, pause } from "../lib.mjs";
const { browser, page } = await ouvrir();
const boite = async (sel, m = 16) => { const b = await page.locator(sel).first().boundingBox(); return { x: Math.max(0, b.x - m), y: Math.max(0, b.y - m), width: b.width + 2 * m, height: b.height + 2 * m }; };

await aller(page, "#/programmations", 1500);
let clip = { x: 232, y: 45, width: 1224, height: 688 };
console.log("prog-annee\n" + await repsHTML(page, ["#add", ["button.q-t:has-text('Le présent de')", "droite"], ["[data-qprint] >> nth=0", "haut"], ["#imp", "bas"]], { clip }));
await capture(page, "prog-annee", { clip });

await page.click("button.q-t:has-text('Le présent de')"); await pause(900);
clip = await boite("#qPan, .q-pan", 10);
console.log("prog-panneau", JSON.stringify(clip), "\n" + await repsHTML(page, ["#qPan select >> nth=1", ["#qPan .q-le.prevu >> nth=0", "droite"], ["#qPan [data-pfiche] >> nth=1", "haut"], "#qPan [data-padd]"], { clip }));
await capture(page, "prog-panneau", { clip });
await page.click("#qPan [data-qfermer]"); await pause(500);

await aller(page, "#/progression", 1500);
await page.click("#app button:has-text('Semaine par semaine')"); await pause(1200);
clip = { x: 232, y: 50, width: 1368, height: 770 };
console.log("prog-semaines\n" + await repsHTML(page, ["#app .qs-tray, #app :text('À répartir') >> nth=0", "#qRep", ".qs-chip >> nth=0", [".qs-cj >> nth=0", "gauche"], ".qs-note >> nth=0"], { clip }));
await capture(page, "prog-semaines", { clip });

await page.click("#qRep"); await pause(900);
if (await page.locator(".modal [data-rp]").count()) { await page.click(".modal [data-rp]:has-text('Math')"); await pause(1100); }
clip = await boite(".modal", 0);
await capture(page, "prog-repartir", { clip });
console.log("prog-repartir", JSON.stringify(clip));
await page.keyboard.press("Escape"); await pause(400);

await aller(page, "#/programmations", 1000);
await page.click("#imp"); await pause(900);
clip = await boite(".modal", 0);
await capture(page, "prog-importer", { clip });
console.log("prog-importer", JSON.stringify(clip));
await page.keyboard.press("Escape"); await pause(400);

await aller(page, "#/progression", 1200);
await page.click("#app button:has-text('Cette semaine')"); await pause(1000);
clip = { x: 232, y: 50, width: 1368, height: 400 };
await capture(page, "progressions", { clip });
await browser.close();
