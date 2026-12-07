// Vidéo « Emploi du temps » (site/aide/videos/emploi-du-temps.mp4). Lancer depuis tools/doc : node videos/emploi-du-temps.mjs
import { ouvrir, aller, clic, doc, enregistreur, pause } from "../lib.mjs";

const { browser, page } = await ouvrir();
await aller(page, "#/edt", 1500);
const rec = await enregistreur(page, "emploi-du-temps");
await rec.start();

// Titre
await doc(page, "titre", { ico: "/img/ico/edt.webp", sur: "Préparer", h1: "Emploi du temps", p: "Ta semaine type, réglée une fois." });
await pause(2400);
await doc(page, "effacer");

// La semaine type
rec.legende("Ta semaine type");
await pause(1000);
await doc(page, "anneau", ".eg-b >> nth=2");
await pause(1200);
await doc(page, "effacer");

// Modifier un créneau
await clic(page, ".eg-b >> nth=2", { apres: 700 });
rec.legende("Touche un créneau pour le modifier");
await clic(page, "button:has-text('Modifier') >> visible=true", { apres: 900 });
await rec.cameraSur(".modal", { marge: 1.25, min: 700 });
await pause(2200);
rec.large();
await page.keyboard.press("Escape");
await pause(500);

// Heures par matière
await page.locator("#volEquil").scrollIntoViewIfNeeded();
await pause(600);
rec.legende("Les heures par matière, d'après les programmes");
await doc(page, "anneau", "#volEquil");
await doc(page, "etiquette", "#volEquil", "Équilibrer", { cote: "gauche" });
await pause(2200);
await doc(page, "effacer");

// Générer
rec.legende("Ou laisse BagaSchool proposer une semaine");
await aller(page, "#/edt", 800);
await clic(page, "#edtAuto", { apres: 1000 });
await pause(1200);
await clic(page, ".modal button.primary:has-text('Proposer')", { apres: 1500 });
await doc(page, "anneau", ".ae-cote", { couleur: "#2fa36b" });
rec.affiche();
await pause(1800);
await doc(page, "effacer");
rec.legende("Bloque un cours, relance le reste");
await clic(page, ".ae-cours >> nth=3", { apres: 700 });
await clic(page, "#aeRegen", { apres: 1300 });
await doc(page, "anneau", "#aeValider");
await pause(1600);
await doc(page, "effacer");
await page.keyboard.press("Escape");
await pause(500);

// Vue détaillée
await aller(page, "#/edt", 700);
await clic(page, "button:has-text('Détaillé')", { apres: 1200 });
rec.legende("La vue détaillée, semaine par semaine");
await doc(page, "anneau", "#app button:has-text('Remplir ma semaine')");
await pause(2200);
await doc(page, "effacer");

// Fin
rec.sansLegende();
await doc(page, "titre", { ico: "/img/ico/bienvenue.webp", h1: "Ton emploi du temps guide toute l'année.", p: "Aide BagaSchool · Emploi du temps" });
await pause(2400);
await rec.stop();
await browser.close();
