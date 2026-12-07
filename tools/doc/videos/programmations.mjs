// Vidéo « Programmations et progressions » (site/aide/videos/programmations.mp4). Lancer depuis tools/doc : node videos/programmations.mjs
import { ouvrir, aller, clic, doc, enregistreur, pause } from "../lib.mjs";

const { browser, page } = await ouvrir();
page.on("dialog", (d) => d.accept()); // « Tout remettre à répartir » demande confirmation
const ids = await page.evaluate(async () => { const db = await import("/js/db.js"); return (await db.get("programmations")).map((x) => [x.id, x.discipline]); });
const maths = ids.find(([, d]) => d.startsWith("Math"))[0];
await aller(page, "#/programmations", 1500);
const rec = await enregistreur(page, "programmations");
await rec.start();

// Titre
await doc(page, "titre", { ico: "/img/ico/programmations.webp", sur: "Préparer", h1: "Programmations", p: "De l'année à la semaine." });
await pause(2400);
await doc(page, "effacer");

// L'année
rec.legende("L'année, période par période");
await pause(800);
await doc(page, "anneau", ".q-ph.now", { couleur: "#7a6cf0" });
await doc(page, "etiquette", ".q-ph.now", "En cours", { cote: "droite", couleur: "#7a6cf0" });
await pause(1600);
await doc(page, "effacer");

// Une compétence et ses objectifs
await clic(page, "button.q-t:has-text('Le présent de')", { apres: 900 });
rec.legende("Une compétence, ses objectifs");
await rec.cameraSur("#qPan", { marge: 1.3, min: 760 });
await pause(900);
await doc(page, "anneau", "#qPan .q-etapes");
await pause(900);
await doc(page, "etiquette", "#qPan .q-le.prevu >> nth=0", "Déjà dans le cahier journal", { cote: "bas", couleur: "#7a6cf0" });
rec.affiche();
await pause(2200);
await doc(page, "effacer");
rec.large();
await clic(page, "#qPan [data-qfermer]", { apres: 500 });

// La progression : tout remettre, puis répartir automatiquement
await aller(page, `#/programmations/${maths}/progression`, 1000);
rec.legende("La progression, semaine par semaine");
await pause(1500);
await clic(page, "#vider", { apres: 900 });
rec.legende("Des objectifs à placer ?");
await doc(page, "anneau", ".prog-tray");
await pause(1500);
await doc(page, "effacer");
await clic(page, "#auto", { apres: 1100 });
rec.legende("Répartis d'après ton emploi du temps");
await pause(1200);
await doc(page, "anneau", ".modal .ae-etat", { couleur: "#2fa36b" });
await pause(1800);
await doc(page, "effacer");
await clic(page, ".modal button.primary:has-text('Appliquer')", { apres: 1200 });
rec.legende("Chaque semaine a ses objectifs");
await rec.cameraSur(".prog-weeks", { marge: 1.05, min: 1100 });
await pause(2400);
rec.large();

// Importer
await aller(page, "#/programmations", 900);
rec.legende("Ou importe ta progression Word ou PDF");
await clic(page, "#imp", { apres: 900 });
await doc(page, "anneau", "#piZone");
await pause(2400);
await page.keyboard.press("Escape");
await doc(page, "effacer");

// Fin
rec.sansLegende();
await doc(page, "titre", { ico: "/img/ico/bienvenue.webp", h1: "Ta progression remplit le cahier journal.", p: "Aide BagaSchool · Programmations et progressions" });
await pause(2400);
await rec.stop();
await browser.close();
