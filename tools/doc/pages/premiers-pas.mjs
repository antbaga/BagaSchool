// Captures de la page d'aide « Premiers pas ». Lancer depuis tools/doc : node pages/premiers-pas.mjs
import { ouvrir, aller, capture, repsHTML, pause } from "../lib.mjs";
const boite = async (page, sel, m = 16) => { const b = await page.locator(sel).first().boundingBox(); return { x: Math.max(0, b.x - m), y: Math.max(0, b.y - m), width: b.width + 2 * m, height: Math.min(900 - Math.max(0, b.y - m), b.height + 2 * m) }; };

// Appareil neuf : accueil guidé et proposition de l'exemple
{
  const { browser, page } = await ouvrir({ exemple: false });
  await aller(page, "#/bienvenue", 1500);
  await capture(page, "pp-bienvenue", { clip: await boite(page, ".sheet.bv") });
  await page.click("[data-bv=suiv]"); await pause(500);
  await page.click("[data-bv=passer]"); await pause(500);
  while (await page.locator(".sheet.bv h2:has-text('Ta classe')").count() === 0) { await page.click("[data-bv=passer], [data-bv=suiv]"); await pause(500); }
  await page.locator(".niv-pick label:has(input[value=CM1])").click();
  await page.click("#bvZone [data-zone=C]");
  await page.locator("label:has(#bvDemo)").click();
  await pause(300);
  const clip = await boite(page, ".sheet.bv");
  console.log("pp-classe\n" + await repsHTML(page, [".niv-pick >> nth=1", ".jours-pick", "#bvZone", "#bvDemo"], { clip }));
  await capture(page, "pp-classe", { clip });
  await aller(page, "#/reglages", 1200);
  await page.locator("#demo").scrollIntoViewIfNeeded();
  await page.click("#demo"); await pause(700);
  await capture(page, "pp-exemple", { clip: await boite(page, ".modal") });
  await browser.close();
}
// Avec l'exemple : se repérer
{
  const { browser, page } = await ouvrir();
  await aller(page, "#/accueil", 1500);
  console.log("pp-sections\n" + await repsHTML(page, ["#sidebar > a >> nth=0", "#sidebar > a >> nth=1", "#sidebar > a >> nth=2", "#sidebar > a >> nth=3", "#sidebar > a >> nth=4", "#sidebar > a >> nth=5"], { clip: { x: 0, y: 0, width: 1600, height: 900 }, coin: "droite" }));
  await capture(page, "pp-sections");
  await aller(page, "#/classe", 1200);
  await page.click("#pfEdit"); await pause(700);
  await capture(page, "pp-profil", { clip: await boite(page, ".modal") });
  await page.keyboard.press("Escape"); await pause(300);
  await aller(page, "#/moi", 1000);
  await capture(page, "pp-moi", { clip: { x: 250, y: 50, width: 1220, height: 290 } });
  await browser.close();
}
{
  const { browser, page } = await ouvrir({ mode: "tel" });
  await aller(page, "#/accueil", 1500);
  console.log("pp-tel\n" + await repsHTML(page, ["#tabbar"], { coin: "haut" }));
  await capture(page, "pp-tel");
  await browser.close();
}
