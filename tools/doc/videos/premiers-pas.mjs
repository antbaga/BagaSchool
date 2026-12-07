// Vidéo « Premiers pas » (site/aide/videos/premiers-pas.mp4). Lancer depuis tools/doc : node videos/premiers-pas.mjs
// Appareil neuf : accueil guidé, profil de classe, exemple complet, puis tour des sections.
import { ouvrir, aller, clic, doc, enregistreur, pause } from "../lib.mjs";

const { browser, page } = await ouvrir({ exemple: false });
await aller(page, "#/bienvenue", 1500);
const rec = await enregistreur(page, "premiers-pas");
await rec.start();

await doc(page, "titre", { ico: "/img/ico/bienvenue.webp", sur: "Bien démarrer", h1: "Premiers pas", p: "Ta classe prête en deux minutes." });
await pause(2400);
await doc(page, "effacer");

// Accueil guidé
rec.legende("Un accueil guidé à la première ouverture");
await rec.cameraSur(".sheet.bv", { marge: 1.15, min: 900 });
await pause(1800);
await clic(page, "[data-bv=suiv]", { apres: 700 });
rec.legende("Le compte est facultatif");
await doc(page, "anneau", "[data-bv=passer]");
await pause(1600);
await clic(page, "[data-bv=passer]", { apres: 700 });
await doc(page, "effacer");
while (await page.locator(".sheet.bv h2:has-text('Ta classe')").count() === 0) await clic(page, "[data-bv=passer], [data-bv=suiv]", { apres: 600 });

// Profil de classe
rec.legende("Tes niveaux, tes jours, ta zone");
await rec.cameraSur(".sheet.bv", { marge: 1.12, min: 900 });
await pause(600);
await clic(page, ".niv-pick label:has(input[value=CM1])");
await clic(page, "#bvZone [data-zone=C]");
await pause(500);
rec.legende("Ou une classe d'exemple, pour tout découvrir");
await clic(page, "label:has(#bvDemo)", { dx: 0.04 });
await doc(page, "anneau", "label:has(#bvDemo)");
rec.affiche();
await pause(1800);
await doc(page, "effacer");
await clic(page, "[data-bv=suiv]", { apres: 2500 });
rec.legende("C'est prêt");
await pause(1500);
await clic(page, "[data-bv=fin]", { apres: 1200 });
rec.large();
rec.legende("Une carte t'aide à démarrer");
await doc(page, "anneau", "#app section.demarrage");
await pause(1800);
await doc(page, "effacer");

// Se repérer
rec.legende("Six sections, toujours au même endroit");
await doc(page, "anneau", "#sidebar");
await pause(1600);
await doc(page, "effacer");
rec.legende("Au tableau : les outils à projeter");
await clic(page, "#sidebar a:has-text('Au tableau')", { apres: 1300 });
await pause(1300);
rec.legende("Préparer : de l'année à la séance");
await clic(page, "#sidebar a:has-text('Préparer')", { apres: 1300 });
await pause(1300);
rec.legende("Moi : réglages, compte, aide");
await clic(page, "#sidebar a:has-text('Moi')", { apres: 1200 });
await doc(page, "anneau", "#app .big-card:has-text('Réglages')");
await pause(1800);

rec.sansLegende();
await doc(page, "effacer");
await doc(page, "titre", { ico: "/img/ico/bienvenue.webp", h1: "À toi de jouer.", p: "Aide BagaSchool · Premiers pas" });
await pause(2400);
await rec.stop();
await browser.close();
