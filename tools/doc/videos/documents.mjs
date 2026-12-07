// Vidéo « Mes documents » (site/aide/videos/documents.mp4). Lancer depuis tools/doc : node videos/documents.mjs
import { ouvrir, aller, clic, viser, doc, enregistreur, pause } from "../lib.mjs";
import { reparerDocuments } from "../reparer-documents.mjs";

const { browser, page } = await ouvrir();
await reparerDocuments(page);
await aller(page, "#/ressources", 2000);
const rec = await enregistreur(page, "documents");
// Trait à main levée : la souris dessine, le curseur dessiné la suit.
const dessiner = async (pts) => {
  await viser(page, "body", { dx: pts[0][0] / 1600, dy: pts[0][1] / 900, ms: 500 });
  await page.mouse.move(...pts[0]); await page.mouse.down();
  for (const [x, y] of pts.slice(1)) {
    await page.mouse.move(x, y, { steps: 3 });
    await page.evaluate(([x, y]) => { window.__doc.monter(); document.querySelector("#__doc .cur").style.transform = `translate(${x - 5}px,${y - 3}px)`; }, [x, y]);
  }
  await page.mouse.up();
};
await rec.start();

// Titre
await doc(page, "titre", { ico: "/img/ico/documents.webp", sur: "Préparer", h1: "Mes documents", p: "Tes fichiers rangés, prêts à projeter." });
await pause(2400);
await doc(page, "effacer");

// Les dossiers
rec.legende("Tes fichiers, rangés en dossiers");
await rec.cameraSur(".rs-ajout", { min: 1000 });
await doc(page, "anneau", ".rs-ajout");
await doc(page, "etiquette", ".rs-ajout", "Ajouter des fichiers", { cote: "droite" });
await pause(1800);
await doc(page, "effacer");
await doc(page, "anneau", "button.rs-dos-ouvrir:has-text('Histoire')");
await pause(700);
await clic(page, "button.rs-dos-ouvrir:has-text('Histoire')", { apres: 1200 });
await doc(page, "effacer");

// Les catégories
rec.legende("Une pastille pour retrouver vite");
await rec.cameraSur(".rs-cat-projeter >> nth=0", { min: 900 });
await doc(page, "anneau", ".rs-cat-projeter >> nth=0", { rayon: 18 });
await pause(800);
await clic(page, ".rs-cat-projeter >> nth=0", { apres: 900 });
await doc(page, "effacer");
await pause(900);
rec.large(0.6);

// Ouvrir et écrire dessus
rec.legende("Ouvre-le et écris dessus");
await clic(page, "a.rs-nom >> nth=0", { apres: 1800 });
const ecrire = page.locator("button.dc-ecrire");
await doc(page, "anneau", "button.dc-ecrire");
await pause(700);
if (!(await ecrire.getAttribute("class")).includes("on")) await clic(page, "button.dc-ecrire", { apres: 500 });
await doc(page, "effacer");
await rec.cameraSur(".dc-page canvas, .dc-page img, #app canvas", { min: 760 });
await pause(500);
const b = await page.locator(".dc-page canvas, .dc-page img, #app canvas").first().boundingBox();
const cx = b.x + b.width * 0.42, cy = b.y + b.height * 0.11;
const pts = []; for (let a = 0; a <= 6.4; a += 0.3) pts.push([cx + Math.cos(a + Math.PI) * b.width * 0.3, cy + Math.sin(a + Math.PI) * b.height * 0.09]);
await dessiner(pts);
await pause(1800);

// Au tableau
rec.legende("Au tableau : Projeter un document");
rec.large(0.5);
await aller(page, "#/outils/documents", 2000);
await pause(1800);

// Numériser
rec.legende("Une feuille photographiée devient du texte");
await aller(page, "#/numeriser", 1600);
await rec.cameraSur(".sc-sources", { min: 1000 });
await doc(page, "anneau", ".sc-sources", { marge: 6 });
await pause(2200);
await doc(page, "effacer");

// Fin
rec.sansLegende();
await doc(page, "titre", { ico: "/img/ico/bienvenue.webp", h1: "Tout est là, sur ton appareil.", p: "Aide BagaSchool · Mes documents" });
await pause(2400);
await rec.stop();
await browser.close();
