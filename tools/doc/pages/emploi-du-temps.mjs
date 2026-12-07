// Captures de la page d'aide « Emploi du temps ». Lancer depuis tools/doc : node pages/emploi-du-temps.mjs
import { ouvrir, aller, capture, repsHTML, pause } from "../lib.mjs";
const { browser, page } = await ouvrir();
const boite = async (sel, m = 16) => { const b = await page.locator(sel).first().boundingBox(); return { x: Math.max(0, b.x - m), y: Math.max(0, b.y - m), width: b.width + 2 * m, height: b.height + 2 * m }; };

await aller(page, "#/edt", 1500);
let clip = { x: 232, y: 60, width: 1224, height: 688 };
console.log("edt-semaine\n" + await repsHTML(page, ["#edtListe", [".seg:has(button:has-text('Détaillé'))", "gauche"], "#app label:has(input[value='Lundi'])", "#edtAuto", [".eg-plus >> nth=3", "haut"], [".eg-b >> nth=1", "droite"]], { clip }));
await capture(page, "edt-semaine", { clip });

// Un créneau : le petit menu, puis la fenêtre Modifier
await page.locator(".eg-b").nth(2).click(); await pause(700);
await page.click("button:has-text('Modifier') >> visible=true"); await pause(900);
clip = await boite(".modal", 0);
await capture(page, "edt-creneau", { clip });
console.log("edt-creneau", JSON.stringify(clip));
await page.keyboard.press("Escape"); await pause(400);

// Heures par matière
await aller(page, "#/edt", 1000);
await page.locator("#volEquil").scrollIntoViewIfNeeded(); await pause(500);
const vol = await page.locator("#volEquil").evaluate((b) => { const r = b.closest(".card, section, .panel, div.vol, .volumes")?.getBoundingClientRect(); return r && { x: r.x, y: r.y, width: r.width, height: r.height }; });
clip = { x: vol.x - 10, y: vol.y - 10, width: vol.width + 20, height: Math.min(vol.height + 20, 890 - vol.y) };
console.log("edt-heures", JSON.stringify(clip), "\n" + await repsHTML(page, ["#volEquil"], { clip }));
await capture(page, "edt-heures", { clip });

// Assistant : la proposition
await aller(page, "#/edt", 800);
await page.click("#edtAuto"); await pause(1000);
clip = await boite(".modal", 0);
clip.height = Math.min(clip.height, 600);
await capture(page, "edt-assistant-matieres", { clip });
await page.click(".modal button.primary:has-text('Proposer')"); await pause(1500);
clip = await boite(".modal", 0);
console.log("edt-assistant", JSON.stringify(clip), "\n" + await repsHTML(page, [".ae-cours >> nth=3", [".ae-cote", "haut"], ["#aeRegen", "haut"], ["#aeValider", "haut"]], { clip }));
await capture(page, "edt-assistant", { clip });
await page.keyboard.press("Escape"); await pause(400);

// Vue détaillée
await aller(page, "#/edt", 800);
await page.click("button:has-text('Détaillé')"); await pause(1300);
clip = { x: 255, y: 60, width: 1200, height: 675 };
console.log("edt-detaille\n" + await repsHTML(page, [["#app button:has-text('Remplir ma semaine')", "haut"], ["#edtModif, #app button:has-text('Modifier cette semaine')", "haut"], ".eg-b >> nth=1"], { clip }));
await capture(page, "edt-detaille", { clip });
await page.click("button:has-text('Simplifié')"); await pause(700);

// Liste des emplois du temps
await page.click("#edtListe"); await pause(700);
const pop = await boite(".edt-pop-edts", 12);
const btn = await page.locator("#edtListe").boundingBox();
clip = { x: btn.x - 14, y: btn.y - 14, width: Math.max(pop.width, 420), height: pop.y + pop.height - btn.y + 14 };
await capture(page, "edt-liste", { clip });
console.log("edt-liste", JSON.stringify(clip));
await page.keyboard.press("Escape"); await page.mouse.click(1500, 880); await pause(400);

// Impression
await aller(page, "#/edt", 800);
await page.click("#edtImp"); await pause(1100);
clip = await boite(".modal", 0);
await capture(page, "edt-imprimer", { clip });
console.log("edt-imprimer", JSON.stringify(clip));
await browser.close();
