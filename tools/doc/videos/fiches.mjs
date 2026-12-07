// Vidéo « Fiches de prép » (site/aide/videos/fiches.mp4). Lancer depuis tools/doc : node videos/fiches.mjs
import { ouvrir, aller, clic, taper, doc, enregistreur, pause } from "../lib.mjs";

const { browser, page } = await ouvrir();
await aller(page, "#/fiches", 1300);
const rec = await enregistreur(page, "fiches");
await rec.start();

// Titre
await doc(page, "titre", { ico: "/img/ico/fiches.webp", sur: "Préparer", h1: "Fiches de prép", p: "Tes séances, phase par phase." });
await pause(2400);
await doc(page, "effacer");

// La liste
rec.legende("Toutes tes fiches, rangées par période");
await pause(1000);
await doc(page, "anneau", "#tri");
await pause(1400);
await doc(page, "effacer");

// Nouvelle fiche : les modèles
await clic(page, "#add", { apres: 900 });
rec.legende("Pars d'une fiche vierge, d'une ancienne ou d'un modèle");
await rec.cameraSur(".modal", { marge: 1.2, min: 700 });
await pause(2600);
rec.large();
await page.keyboard.press("Escape");
await pause(500);

// Une fiche
await clic(page, "a.fitem >> nth=0", { apres: 1300 });
rec.legende("Objectif, compétences, matériel");
await pause(2000);

// Les phases
await page.evaluate(() => { const el = document.querySelectorAll(".fphase")[2]; scrollTo({ top: scrollY + el.getBoundingClientRect().top - 90, behavior: "smooth" }); });
await pause(900);
rec.legende("Le déroulé, phase par phase");
await doc(page, "anneau", ".fphase >> nth=2");
await pause(1600);
await doc(page, "effacer");

// Lier un outil
rec.legende("Lie un outil à ouvrir pendant la séance");
await clic(page, ".fphase >> nth=2 >> button:has-text('Outil à ouvrir')", { apres: 900 });
await taper(page, "#oq", "numération");
await pause(600);
await clic(page, ".modal [data-ref] >> nth=0", { apres: 1000 });
await doc(page, "anneau", ".fphase >> nth=2 >> .fphase-outil a");
await doc(page, "etiquette", ".fphase >> nth=2 >> .fphase-outil a", "Un clic en classe", { cote: "droite" });
rec.affiche();
await pause(2200);
await doc(page, "effacer");

// Imprimer
await clic(page, "#imp", { apres: 1200 });
rec.legende("Imprime-la ou garde-la en PDF");
await pause(2400);
await page.keyboard.press("Escape");
await pause(400);

// Fin
rec.sansLegende();
await doc(page, "titre", { ico: "/img/ico/bienvenue.webp", h1: "Ta fiche est prête pour la classe.", p: "Aide BagaSchool · Fiches de prép" });
await pause(2400);
await rec.stop();
await browser.close();
