// Captures de la page d'aide « Programmations et progressions ». Lancer depuis tools/doc : node pages/programmations.mjs
import { ouvrir, aller, capture, repsHTML, pause } from "../lib.mjs";
const { browser, page } = await ouvrir();
const boite = async (sel, m = 16) => { const b = await page.locator(sel).first().boundingBox(); return { x: Math.max(0, b.x - m), y: Math.max(0, b.y - m), width: b.width + 2 * m, height: b.height + 2 * m }; };

await aller(page, "#/programmations", 1500);
let clip = { x: 232, y: 45, width: 1224, height: 688 };
console.log("prog-annee\n" + await repsHTML(page, [".q-vues", "#add", ["button.q-t:has-text('Le présent de')", "droite"], ["[data-qprint] >> nth=0", "haut"]], { clip }));
await capture(page, "prog-annee", { clip });

await page.click("button.q-t:has-text('Le présent de')"); await pause(900);
clip = await boite("#qPan, .q-pan", 10);
console.log("prog-panneau", JSON.stringify(clip), "\n" + await repsHTML(page, ["#qPan select >> nth=1", ["#qPan .q-le.prevu >> nth=0", "droite"], ["#qPan [data-pfiche] >> nth=1", "haut"], "#qPan [data-padd]"], { clip }));
await capture(page, "prog-panneau", { clip });

const ids = await page.evaluate(async () => { const db = await import("/js/db.js"); return (await db.get("programmations")).map((x) => [x.id, x.discipline]); });
const maths = ids.find(([, d]) => d.startsWith("Math"))[0];
await aller(page, `#/programmations/${maths}/progression`, 1500);
clip = { x: 232, y: 40, width: 1224, height: 688 };
console.log("prog-semaines\n" + await repsHTML(page, [".prog-tray h3", "#auto", ".pweek >> nth=0 >> .pchip >> nth=0", [".pweek >> nth=0 >> a:has-text('Cahier journal')", "gauche"], ".pweek >> nth=0 >> textarea"], { clip }));
await capture(page, "prog-semaines", { clip });

await page.click("#auto"); await pause(1100);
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

await aller(page, "#/progressions", 1200);
clip = { x: 255, y: 70, width: 1200, height: 520 };
console.log("progressions\n" + await repsHTML(page, ["#pgsAuj", ["#pgsImp", "haut"], ["#app a.link.small >> nth=0", "droite"]], { clip }));
await capture(page, "progressions", { clip });
await browser.close();
