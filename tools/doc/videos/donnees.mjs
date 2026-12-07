// Vidéo « Tes données et la sauvegarde » (site/aide/videos/donnees.mp4). Lancer depuis tools/doc : node videos/donnees.mjs
// Contexte Playwright jetable : l'export et l'import ne touchent que cette copie de l'exemple.
import fs from "node:fs";
import { ouvrir, aller, clic, taper, doc, enregistreur, pause } from "../lib.mjs";

const { browser, page } = await ouvrir({ largeur: 1280, hauteur: 720 });
await aller(page, "#/reglages", 1400);
await page.locator("#app h2:has-text('Sauvegarde et transfert')").evaluate((e) => scrollTo(0, e.getBoundingClientRect().top + scrollY - 90));
await pause(400);
const rec = await enregistreur(page, "donnees");
await rec.start();

await doc(page, "titre", { ico: "/img/ico/pret.webp", sur: "Moi", h1: "Tes données", p: "Sur ton appareil. Sauvegardées dans un fichier." });
await pause(2400);
await doc(page, "effacer");

// Sur cet appareil
rec.legende("Tes données restent sur cet appareil");
await rec.cameraSur("#app h2:has-text('Sauvegarde et transfert') + p", { min: 900 });
await pause(600);
await doc(page, "anneau", "#app h2:has-text('Sauvegarde et transfert') + p strong", { couleur: "#7a6cf0" });
await pause(2200);
await doc(page, "effacer");
rec.large();

// Exporter avec un mot de passe
rec.legende("Exporter : un fichier avec tout");
await doc(page, "anneau", "#exp");
await pause(900);
await clic(page, "#exp", { apres: 700 });
await doc(page, "effacer");
rec.legende("Un mot de passe le protège");
await rec.cameraSur(".modal", { marge: 1.3, min: 900 });
await taper(page, ".modal [name=m1]", "classe2026", { delai: 45 });
await taper(page, ".modal [name=m2]", "classe2026", { delai: 45 });
rec.affiche();
await pause(500);
const dl = page.waitForEvent("download");
await clic(page, ".modal button.primary", { apres: 300 });
const fichier = fs.readFileSync(await (await dl).path());
rec.large(0.6);
rec.legende("Le fichier est téléchargé");
await pause(1600);

// Importer sur l'autre appareil
rec.legende("Sur l'autre appareil : Importer");
await doc(page, "anneau", "#app label.btn:has(#imp)");
await pause(900);
await doc(page, "effacer");
const choix = page.waitForEvent("filechooser");
await clic(page, "#app label.btn:has(#imp)", { apres: 100 });
await (await choix).setFiles({ name: "bagaschool-sauvegarde.json", mimeType: "application/json", buffer: fichier });
await pause(700);
await rec.cameraSur(".modal", { marge: 1.4, min: 900 });
await taper(page, ".modal [name=m]", "classe2026", { delai: 45 });
await clic(page, ".modal button.primary", { apres: 1400 });
rec.legende("Remplacer, ou ajouter");
await rec.cameraSur(".modal", { marge: 1.2, min: 1000 });
await pause(500);
await doc(page, "anneau", "#iRem", { couleur: "#ffc94d" });
await doc(page, "etiquette", "#iRem", "Comme le fichier", { cote: "bas", n: 1 });
await pause(1300);
await doc(page, "anneau", "#iAjo", { couleur: "#ffc94d" });
await doc(page, "etiquette", "#iAjo", "Les deux ensemble", { cote: "bas", n: 2 });
await pause(2200);
await doc(page, "effacer");
await page.keyboard.press("Escape");
rec.large(0.6);
await pause(500);

// Revenir en arrière
rec.legende("Un doute ? Reviens en arrière");
await rec.cameraSur("#impAnnul", { min: 800 });
await pause(500);
await doc(page, "anneau", "#impAnnul");
await pause(2000);
await doc(page, "effacer");

// Sauvegarde automatique
rec.legende("Sur ordinateur : une copie automatique");
await rec.cameraSur("#bpick", { min: 900 });
await pause(500);
await doc(page, "anneau", "#bpick");
await pause(2000);
await doc(page, "effacer");
rec.large(0.6);
await pause(500);

rec.sansLegende();
await doc(page, "titre", { ico: "/img/ico/bienvenue.webp", h1: "Exporte de temps en temps.", p: "Aide BagaSchool · Tes données et la sauvegarde" });
await pause(2400);
await rec.stop();
await browser.close();
