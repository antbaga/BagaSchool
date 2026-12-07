// Vidéo « À imprimer » (site/aide/videos/imprimer.mp4). Lancer depuis tools/doc : node videos/imprimer.mjs
import { ouvrir, aller, clic, taper, doc, enregistreur, pause } from "../lib.mjs";

const { browser, page } = await ouvrir();
await aller(page, "#/imprimer", 1500);
const rec = await enregistreur(page, "imprimer");
await rec.start();

await doc(page, "titre", { ico: "/img/ico/imprimer.webp", sur: "Préparer", h1: "À imprimer", p: "Des fiches prêtes à distribuer." });
await pause(2400);
await doc(page, "effacer");

// La liste et la recherche
rec.legende("Une cinquantaine de modèles");
await pause(1500);
rec.legende("Cherche ce qu'il te faut");
await taper(page, "#outilsQ", "calcul po", { delai: 120 });
await pause(600);
await doc(page, "anneau", "#app a.tile[href$='calcul-pose']");
await pause(900);
await doc(page, "effacer");
await clic(page, "#app a.tile[href$='calcul-pose']", { apres: 1500 });

// Réglages et aperçu
rec.legende("Règle deux ou trois options");
await rec.cameraSur("#fields", { min: 1000 });
await clic(page, "#fields button:has-text('Soustraction')", { apres: 700 });
await clic(page, "#fields button[data-k]:text-is('4')", { apres: 700 });
rec.large();
rec.legende("L'aperçu suit tes réglages");
await doc(page, "anneau", "#preview .page-wrap >> nth=0", { couleur: "#7a6cf0" });
rec.affiche();
await pause(2000);
await doc(page, "effacer");
rec.legende("Une autre série, en un clic");
await clic(page, "#reroll", { apres: 900 });
await clic(page, "#reroll", { apres: 1100, ms: 300 });
rec.legende("Imprime, ou télécharge le PDF");
await doc(page, "anneau", ".gen-actions .colle");
await pause(2400);
await doc(page, "effacer");

// Quelques autres modèles
rec.legende("Pour la maternelle aussi");
await aller(page, "#/imprimer/mat-coloriage", 2200);
await pause(1600);
rec.legende("Et des jeux à découper");
await aller(page, "#/imprimer/patrons", 2200);
await pause(1800);

rec.sansLegende();
rec.large();
await doc(page, "titre", { ico: "/img/ico/bienvenue.webp", h1: "Tes réglages sont gardés.", p: "Aide BagaSchool · À imprimer" });
await pause(2400);
await rec.stop();
await browser.close();
