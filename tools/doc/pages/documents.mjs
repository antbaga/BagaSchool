// Captures de la page d'aide « Mes documents ». Lancer depuis tools/doc : node pages/documents.mjs
import { ouvrir, aller, capture, pause } from "../lib.mjs";
import { repsHTML2 as repsHTML } from "../reperes-plus.mjs";
import { reparerDocuments } from "../reparer-documents.mjs";
const { browser, page } = await ouvrir();
await reparerDocuments(page);
const bord = async (sel, m = 16) => { const b = await page.locator(sel).first().boundingBox(); return { x: Math.max(0, b.x - m), y: Math.max(0, b.y - m), width: b.width + 2 * m, height: b.height + 2 * m }; };

// 1. La page : barre, dossiers, catégories
await aller(page, "#/ressources", 2000);
let clip = { x: 235, y: 50, width: 1220, height: 300 };
console.log("docs-accueil\n" + await repsHTML(page, [["#rsRediger", "bas"], [".rs-ajout", "bas"], ["#rsNum", "bas"], ["#rsNouveau", "bas"], ["#app .seg button:has-text('À projeter')", "bas"], ".rs-dos-ouvrir >> nth=0"], { clip }));
await capture(page, "docs-accueil", { clip });

// 2. Un dossier ouvert : vignettes et catégories
await page.click("button.rs-dos-ouvrir:has-text('Histoire')"); await pause(1500);
clip = { x: 235, y: 50, width: 1020, height: 300 };
console.log("docs-dossier\n" + await repsHTML(page, [".rs-fil-el >> nth=0", [".rs-cat-prive >> nth=0", "droite", 12], [".rs-menu-btn >> nth=0", "haut", 0, -6]], { clip }));
await capture(page, "docs-dossier", { clip });

// 3. Le menu « … » d'un document
await page.click(".rs-menu-btn >> nth=0"); await pause(600);
await capture(page, "docs-menu", { clip: { x: 255, y: 50, width: 800, height: 450 } });
await page.keyboard.press("Escape"); await page.mouse.click(1300, 700); await pause(400);

// 4. Un document ouvert, avec de l'encre dessus
await page.click("a.rs-nom >> nth=0"); await pause(1800);
const btnEcrire = page.locator("button.dc-ecrire");
if (!(await btnEcrire.getAttribute("class")).includes("on")) await btnEcrire.click();
await pause(400);
const img = await bord(".dc-page canvas, .dc-page img, #app canvas", 0).catch(() => ({ x: 700, y: 300, width: 500, height: 300 }));
const cx = img.x + img.width * 0.42, cy = img.y + img.height * 0.11; // autour des lettres brodées, sur le fond clair
await page.mouse.move(cx - 110, cy); await page.mouse.down();
for (let a = 0; a <= 6.4; a += 0.25) await page.mouse.move(cx + Math.cos(a + Math.PI) * 110, cy + Math.sin(a + Math.PI) * 26, { steps: 2 });
await page.mouse.up(); await pause(500);
console.log("docs-ouvert\n" + await repsHTML(page, [[".board-head .rs-cat-projeter, .rs-cats .rs-cat-projeter >> nth=0", "bas"], ["button.dc-ecrire", "droite", 12], [".board-head a.round-btn >> nth=1", "bas"], ["#fs", "bas"]], { clip: { x: 255, y: 55, width: 1220, height: 686 } }));
await capture(page, "docs-ouvert", { clip: { x: 255, y: 55, width: 1220, height: 686 } });

// 5. L'outil Projeter un document
await aller(page, "#/outils/documents", 2200);
await capture(page, "docs-projeter", { clip: { x: 255, y: 55, width: 1220, height: 560 } });

// 6. Numériser
await aller(page, "#/numeriser", 1800);
await capture(page, "docs-numeriser", { clip: { x: 255, y: 50, width: 1220, height: 300 } });

// 7. Éditer
await aller(page, "#/editer", 3500);
await capture(page, "docs-editer", { clip: { x: 255, y: 50, width: 1220, height: 686 } });
await browser.close();

// 8. Sur le téléphone
const t = await ouvrir({ mode: "tel" });
await reparerDocuments(t.page);
await aller(t.page, "#/ressources", 1800);
await t.page.click("button.rs-dos-ouvrir:has-text('Histoire')"); await pause(1500);
await capture(t.page, "docs-tel");
await t.browser.close();
