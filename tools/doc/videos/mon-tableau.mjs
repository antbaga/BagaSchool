// Vidéo « Mon tableau » (site/aide/videos/mon-tableau.mp4). Lancer depuis tools/doc : node videos/mon-tableau.mjs
// On entre par la carte de la page Outils (ouvert par l'adresse au chargement, les ronds se placent mal dans ce navigateur de test).
import { ouvrir, aller, clic, doc, enregistreur, pause } from "../lib.mjs";

const { browser, page } = await ouvrir();
await aller(page, "#/outils", 1000);
await page.click("a.mt-entree"); await pause(2500);
const rec = await enregistreur(page, "mon-tableau");
await rec.start();

// Titre
await doc(page, "titre", { ico: "/img/ico/cahier.webp", sur: "Au tableau", h1: "Mon tableau", p: "Tes outils côte à côte, à portée de doigt." });
await pause(2400);
await doc(page, "effacer");

// Vue d'ensemble
rec.legende("Plusieurs outils sur un seul écran");
await doc(page, "anneau", ".mt-zone >> nth=0", { marge: 4 });
await doc(page, "anneau", ".mt-zone >> nth=1", { marge: 4 });
await pause(2200);
await doc(page, "effacer");
rec.sansLegende();
await rec.cameraSur(".mt-ic >> nth=2", { min: 900 });
await doc(page, "etiquette", ".mt-ic >> nth=2", "Tes outils en raccourci", { cote: "haut" });
await doc(page, "anneau", ".mt-ic >> nth=2", { rayon: 30 });
await pause(2200);
await doc(page, "effacer");
rec.large(0.6);

// Diviser une zone
rec.legende("Le coin d'une zone : la couper en deux");
await rec.cameraSur(".mt-coin >> nth=1", { min: 900 });
await clic(page, ".mt-coin >> nth=1", { apres: 700 });
await doc(page, "anneau", ".mt-pop button[data-z=col]");
await pause(1400);
await doc(page, "effacer");
await clic(page, ".mt-pop button[data-z=col]", { apres: 900 });
rec.large(0.7);
await pause(800);

// Toucher un rond
rec.legende("Touche un rond : l'outil s'installe");
await doc(page, "anneau", ".mt-ic[data-k=tirage]", { rayon: 30 });
await pause(900);
await clic(page, ".mt-ic[data-k=tirage]", { apres: 1200 });
await doc(page, "effacer");
await pause(1400);

// Personnaliser
rec.legende("Choisis tes outils et la taille");
await doc(page, "anneau", "button.mt-d[data-a=perso]");
await pause(800);
await clic(page, "button.mt-d[data-a=perso]", { apres: 900 });
await doc(page, "effacer");
await pause(2600);
await clic(page, "button.mt-d[data-a=perso]", { apres: 700 });

// Mes tableaux
rec.legende("Un tableau par matière, si tu veux");
await clic(page, "button.mt-nom", { apres: 700 });
await doc(page, "anneau", ".mt-pop button[data-m=nouveau]");
await pause(1000);
await doc(page, "effacer");
await clic(page, ".mt-pop button[data-m=nouveau]", { apres: 900 });
await pause(2400);
await page.keyboard.press("Escape"); await pause(600);

// Fin
rec.sansLegende();
await doc(page, "titre", { ico: "/img/ico/bienvenue.webp", h1: "Ton tableau, à ta façon.", p: "Aide BagaSchool · Mon tableau" });
await pause(2400);
await rec.stop();
await browser.close();
