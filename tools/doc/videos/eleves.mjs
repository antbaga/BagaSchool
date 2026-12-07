// Vidéo « Élèves et classes » (site/aide/videos/eleves.mp4). Lancer depuis tools/doc : node videos/eleves.mjs
import { ouvrir, aller, clic, taper, doc, enregistreur, pause } from "../lib.mjs";

const { browser, page } = await ouvrir();
await aller(page, "#/classe", 1500);
const rec = await enregistreur(page, "eleves");
await rec.start();

await doc(page, "titre", { ico: "/img/ico/sec-eleves.webp", sur: "Mes élèves", h1: "Élèves et classes", p: "Une liste de prénoms, et tout le suivi." });
await pause(2400);
await doc(page, "effacer");

// Ajouter des élèves
rec.legende("Les prénoms suffisent");
await pause(900);
await clic(page, "#clAjout", { apres: 700 });
await rec.cameraSur(".modal", { marge: 1.4, min: 900 });
rec.legende("Tape ou colle ta liste");
await taper(page, ".modal textarea", "Léa\nNoah\nSami", { delai: 90 });
await pause(900);
await clic(page, ".modal button.primary", { apres: 800 });
rec.large();

// Rechercher
rec.legende("Retrouve un élève");
await taper(page, "#clCherche", "Inè", { delai: 140 });
await pause(500);
await rec.cameraSur("#app .pupils", { min: 1000 });
await doc(page, "anneau", "#app .pupils li:not([hidden]) >> nth=0");
await pause(1200);
await doc(page, "effacer");
await clic(page, "#app .pupils li:not([hidden]) a:has-text('Suivi')", { apres: 1200 });
rec.large();

// Page de l'élève
rec.legende("Ses résultats, domaine par domaine");
await rec.cameraSur("#app .graph", { min: 1000 });
rec.affiche();
await pause(2400);
rec.large(0.7);
await clic(page, "#app .tabs a:has-text('Fiche élève')", { apres: 1000 });
rec.legende("Sa fiche : dispositifs, aménagements, suivi");
await doc(page, "anneau", "#app .disp");
await pause(2300);
await doc(page, "effacer");

// Comportement
await aller(page, "#/comportement", 900);
rec.legende("Le comportement, en un geste");
await pause(600);
await clic(page, "#app .cp-plus >> nth=0", { apres: 700 });
await doc(page, "anneau", ".modal .cp-cats");
await pause(900);
await clic(page, ".modal [data-cat='Entraide']", { apres: 500 });
await doc(page, "effacer");
await pause(300);
await rec.cameraSur("#app .cp-carte >> nth=0", { min: 700 });
await doc(page, "anneau", "#app .cp-carte >> nth=0");
await pause(1800);
await doc(page, "effacer");
rec.large();

// APC
await aller(page, "#/apc", 900);
rec.legende("L'APC, séance par séance");
await doc(page, "anneau", "#gbOuvrir");
await doc(page, "etiquette", "#gbOuvrir", "D'après tes évaluations", { cote: "droite" });
await pause(3000);
await doc(page, "effacer");

rec.sansLegende();
await doc(page, "titre", { ico: "/img/ico/bienvenue.webp", h1: "La liste reste sur ton appareil.", p: "Aide BagaSchool · Élèves et classes" });
await pause(2400);
await rec.stop();
await browser.close();
