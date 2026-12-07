// Vidéo « Évaluations et résultats » (site/aide/videos/evaluations.mp4). Lancer depuis tools/doc : node videos/evaluations.mjs
import { ouvrir, aller, clic, viser, doc, enregistreur, pause } from "../lib.mjs";

const { browser, page } = await ouvrir();
const ids = await page.evaluate(async () => { const db = await import("/js/db.js"); const el = await db.get("eleves"); const ev = await db.get("evaluations");
  return { ines: el.find((e) => e.prenom === "Inès")?.id, ev: ev.find((e) => e.titre === "Les classes de mots")?.id }; });
await aller(page, "#/evaluations", 1500);
const rec = await enregistreur(page, "evaluations");
await rec.start();

await doc(page, "titre", { ico: "/img/ico/evaluations.webp", sur: "Mes élèves", h1: "Évaluations et résultats", p: "Par compétences, sans tableur." });
await pause(2400);
await doc(page, "effacer");

// Ouvrir une évaluation
rec.legende("Tes évaluations, par matière");
await pause(1200);
await clic(page, "#app a.item:has-text('Les classes de mots')", { apres: 1000 });
await clic(page, "#app [data-tab=prep]", { apres: 900 });
rec.legende("Les compétences, tirées des programmes");
await rec.cameraSur("#app table.items", { min: 1100 });
await doc(page, "anneau", "#app table.items");
await pause(2000);
await doc(page, "effacer");
rec.large(0.7);
await clic(page, "#app [data-tab=res]", { apres: 900 });

// Saisie
rec.legende("Touche une case : NA, PA, A, D");
const cell = "#app table.results tbody tr >> nth=1 >> td >> nth=0";
await rec.cameraSur(cell, { min: 760 });
await pause(700);
for (let k = 0; k < 4; k++) await clic(page, cell + " >> button", { apres: 450, ms: k ? 250 : 650 });
await pause(600);
rec.affiche();
rec.legende("Ou choisis un code, et pose-le partout");
await clic(page, "#app .pinceau button[data-p=A]", { apres: 500 });
await doc(page, "anneau", "#app .pinceau .seg");
await clic(page, "#app table.results tbody tr >> nth=2 >> td >> nth=1 >> button", { apres: 400 });
await clic(page, "#app table.results tbody tr >> nth=3 >> td >> nth=1 >> button", { apres: 400, ms: 300 });
await pause(800);
await clic(page, "#app .pinceau button[data-p='']", { apres: 300 });
await doc(page, "effacer");
rec.large();

// Groupes de besoin
rec.legende("Des groupes de besoin, prêts pour l'APC");
await doc(page, "anneau", "#gbOuvrir");
await pause(700);
await clic(page, "#gbOuvrir", { apres: 1200 });
await doc(page, "effacer");
await rec.cameraSur(".modal .gb-carte >> nth=0", { min: 900 });
await doc(page, "anneau", ".modal .gb-carte >> nth=0");
await pause(2400);
await doc(page, "effacer");
await page.keyboard.press("Escape");
rec.large(0.6);
await pause(400);

// Résultats de la classe
await aller(page, "#/suivi/Fran%C3%A7ais", 900);
rec.legende("Où en est chaque élève, domaine par domaine");
await pause(2600);

// Bilan d'un élève
await aller(page, `#/classe/${ids.ines}`, 1000);
rec.legende("Le bilan de chaque élève");
await rec.cameraSur("#app .graph", { min: 1000 });
await pause(2400);
rec.large();
await doc(page, "anneau", "#app .toolbar button.ghost >> nth=-1");
await doc(page, "etiquette", "#app .toolbar button.ghost >> nth=-1", "À imprimer", { cote: "bas" });
await pause(1800);
await doc(page, "effacer");

rec.sansLegende();
await doc(page, "titre", { ico: "/img/ico/bienvenue.webp", h1: "Tout est calculé sur ton appareil.", p: "Aide BagaSchool · Évaluations et résultats" });
await pause(2400);
await rec.stop();
await browser.close();
