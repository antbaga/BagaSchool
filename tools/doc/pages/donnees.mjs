// Captures de la page d'aide « Tes données et la sauvegarde ». Lancer depuis tools/doc : node pages/donnees.mjs
// Tout se passe dans un contexte Playwright jetable : rien n'est effacé ailleurs.
import { ouvrir, aller, capture, repsHTML, pause } from "../lib.mjs";
const boite = async (page, sel, m = 16) => {
  const b = await page.locator(sel).first().evaluate((e, m) => { const r = e.getBoundingClientRect(); return { x: r.left + scrollX - m, y: r.top + scrollY - m, width: r.width + 2 * m, height: r.height + 2 * m }; }, m);
  return { x: Math.max(0, b.x), y: Math.max(0, b.y), width: b.width, height: b.height };
};
// Zone entre deux éléments (du haut du premier au bas du second), sur la largeur de la feuille.
const entre = async (page, a, b, m = 14) => {
  const sheet = await boite(page, "#app .sheet", 0), A = await boite(page, a, 0), B = await boite(page, b, 0);
  return { x: sheet.x, y: A.y - m, width: sheet.width, height: B.y + B.height - A.y + 2 * m };
};
const { browser, page } = await ouvrir({ largeur: 1180, hauteur: 900 });
await aller(page, "#/reglages", 1300);

let clip = await entre(page, "#app h2:has-text('Sauvegarde et transfert')", "#app h3:has-text('Sauvegarde automatique') + *");
console.log("donnees-sauvegarde\n" + await repsHTML(page, ["#app h2:has-text('Sauvegarde et transfert') + p", "#exp", "#app label.btn:has(#imp)", "#impAnnul", "#bpick"], { clip }));
await capture(page, "donnees-sauvegarde", { clip, plein: true });

clip = await entre(page, "#app h2:has-text('Mon compte')", "#compteBox");
await capture(page, "donnees-compte", { clip, plein: true });

// Exporter : la fenêtre « Protéger le fichier ? »
await page.click("#exp"); await pause(600);
await page.fill(".modal [name=m1]", "classe2026"); await page.fill(".modal [name=m2]", "classe2026");
clip = await boite(page, ".modal", 20);
await capture(page, "donnees-proteger", { clip, plein: true });
const dl = page.waitForEvent("download");
await page.click(".modal button.primary"); const fichier = await (await dl).path();
await pause(600);

// Importer ce fichier : mot de passe, puis Remplacer ou Ajouter
await page.setInputFiles("#imp", { name: "bagaschool-sauvegarde.json", mimeType: "application/json", buffer: (await import("node:fs")).readFileSync(fichier) });
await pause(600);
await page.fill(".modal [name=m]", "classe2026");
clip = await boite(page, ".modal", 20);
await capture(page, "donnees-protege", { clip, plein: true });
await page.click(".modal button.primary"); await pause(1500);
clip = await boite(page, ".modal", 20);
console.log("donnees-importer\n" + await repsHTML(page, ["#iRem", "#iAjo"], { clip }));
await capture(page, "donnees-importer", { clip, plein: true });
await page.keyboard.press("Escape"); await pause(300);

// Charger l'exemple (fenêtre seulement)
await page.click("#demo"); await pause(600);
clip = await boite(page, ".modal", 20);
await capture(page, "donnees-exemple", { clip, plein: true });
await page.keyboard.press("Escape"); await pause(300);
await browser.close();
