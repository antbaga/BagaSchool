// Captures de la page d'aide « Réglages et apparence ». Lancer depuis tools/doc : node pages/reglages.mjs
import { ouvrir, aller, capture, repsHTML, pause } from "../lib.mjs";
const boite = async (page, sel, m = 16) => {
  const b = await page.locator(sel).first().evaluate((e, m) => { const r = e.getBoundingClientRect(); return { x: r.left + scrollX - m, y: r.top + scrollY - m, width: r.width + 2 * m, height: r.height + 2 * m }; }, m);
  return { x: Math.max(0, b.x), y: Math.max(0, b.y), width: b.width, height: b.height };
};
const entre = async (page, a, b, m = 14) => {
  const sheet = await boite(page, "#app .sheet", 0), A = await boite(page, a, 0), B = await boite(page, b, 0);
  return { x: sheet.x, y: A.y - m, width: sheet.width, height: B.y + B.height - A.y + 2 * m };
};
const { browser, page } = await ouvrir({ largeur: 1180, hauteur: 820 });
await aller(page, "#/reglages", 1300);
let clip = await entre(page, ".reg-renvoi", "#suggR");
clip.width = Math.round(clip.width * 0.66); // les réglages sont à gauche : on garde la partie utile, plus lisible
console.log("reglages-haut\n" + await repsHTML(page, [".reg-renvoi", "#app .theme-reg .seg", "#app .theme-teintes", "#animR", ["#ecrR + span", "droite"], "#listeEdtR", "#suggR"], { clip }));
await capture(page, "reglages-haut", { clip, plein: true });

// Moi
await aller(page, "#/moi", 1000);
clip = await boite(page, "#app", 4); clip.height = Math.min(clip.height, 420);
await capture(page, "reglages-moi", { clip, plein: true });

// Thèmes : accueil en sombre, puis en vert
await aller(page, "#/accueil", 800);
await page.evaluate(() => window.bagaTheme.ecrire({ mode: "sombre", teinte: "violet" })); await pause(800);
clip = { x: 0, y: 0, width: 1180, height: 664 };
await capture(page, "reglages-sombre", { clip });
await page.evaluate(() => window.bagaTheme.ecrire({ mode: "clair", teinte: "vert" })); await pause(800);
await capture(page, "reglages-vert", { clip });
await page.evaluate(() => window.bagaTheme.ecrire({ mode: "clair", teinte: "violet" }));
await browser.close();
