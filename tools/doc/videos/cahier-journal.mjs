// Vidéo « Le cahier journal » (site/aide/videos/cahier-journal.mp4). Lancer depuis tools/doc : node videos/cahier-journal.mjs
import { ouvrir, aller, clic, doc, enregistreur, pause } from "../lib.mjs";

const { browser, page } = await ouvrir();
await aller(page, "#/accueil", 1500);
const rec = await enregistreur(page, "cahier-journal");
await rec.start();

// Titre
await doc(page, "titre", { ico: "/img/ico/journal.webp", sur: "Aujourd'hui", h1: "Le cahier journal", p: "Ta journée, déjà prête." });
await pause(2400);
await doc(page, "effacer");

// Ma journée
rec.legende("Ta journée, créneau par créneau");
await rec.cameraSur("#app .now", { min: 900 });
await pause(700);
await doc(page, "anneau", "#app .now");
await doc(page, "etiquette", "#app .now", "En cours", { cote: "droite" });
await pause(2000);
await doc(page, "effacer");
rec.large();
await clic(page, "#app a:has-text('Cahier journal') >> nth=-1");
await pause(1200);

// Le journal prérempli
rec.legende("Rempli par ton emploi du temps et tes progressions");
await rec.cameraSur("#app tbody tr >> nth=0", { min: 1100 });
await pause(800);
await doc(page, "anneau", "#app textarea >> nth=0", { couleur: "#7a6cf0" });
rec.affiche();
await pause(1800);
await doc(page, "effacer");

// Bilan
await rec.cameraSur("#app .jt-statut >> nth=0", { min: 760 });
await pause(600);
rec.legende("Le bilan : faite, à reporter, modifiée");
await doc(page, "anneau", "#app .jt-statut >> nth=0");
await pause(700);
await clic(page, "#app .jt-statut >> nth=0 >> button[data-st=fait]");
await pause(1400);
await doc(page, "effacer");
rec.large();

// Remplir ma semaine
await aller(page, "#/journal/2027-01-04", 900);
rec.legende("Une semaine encore vide ?");
await pause(1200);
await doc(page, "anneau", "#jtRemplir");
await pause(500);
await clic(page, "#jtRemplir", { apres: 900 });
await doc(page, "effacer");
rec.legende("Les séances de tes progressions, placées sur les cours libres");
await pause(2600);
await doc(page, "anneau", ".modal button.primary:has-text('Remplir')");
await pause(600);
await clic(page, ".modal button.primary:has-text('Remplir')", { apres: 1200 });
await doc(page, "effacer");
rec.legende("Ta semaine est prête");
await pause(2000);
await doc(page, "effacer");

// Imprévu
await aller(page, "#/journal", 900);
rec.legende("Un imprévu ? La journée s'adapte");
await clic(page, "#imprevu", { apres: 900 });
await clic(page, ".modal label:has-text('Sortie'), .modal button:has-text('Sortie')", { apres: 600 });
await rec.cameraSur(".modal", { marge: 1.25, min: 900 });
await pause(2200);
await page.keyboard.press("Escape");
rec.large(0.6);
await doc(page, "effacer");

// Fin
rec.sansLegende();
await doc(page, "titre", { ico: "/img/ico/bienvenue.webp", h1: "Tout s'enregistre tout seul.", p: "Aide BagaSchool · Ma journée et le cahier journal" });
await pause(2400);
await rec.stop();
await browser.close();
