// Vidéo « Les outils de classe » (site/aide/videos/outils.mp4). Lancer depuis tools/doc : node videos/outils.mjs
import { ouvrir, aller, clic, taper, viser, doc, enregistreur, pause } from "../lib.mjs";

const { browser, page } = await ouvrir();
await aller(page, "#/outils", 1500);
const rec = await enregistreur(page, "outils");
// Trait à main levée : la souris dessine, le curseur dessiné la suit.
const dessiner = async (pts) => {
  await viser(page, "body", { dx: pts[0][0] / 1600, dy: pts[0][1] / 900, ms: 500 });
  await page.mouse.move(...pts[0]); await page.mouse.down();
  for (const [x, y] of pts.slice(1)) {
    await page.mouse.move(x, y, { steps: 4 });
    await page.evaluate(([x, y]) => { window.__doc.monter(); document.querySelector("#__doc .cur").style.transform = `translate(${x - 5}px,${y - 3}px)`; }, [x, y]);
  }
  await page.mouse.up();
};
await rec.start();

// Titre
await doc(page, "titre", { ico: "/img/ico/minuteur.webp", sur: "Au tableau", h1: "Les outils de classe", p: "Prêts à projeter, au doigt ou à la souris." });
await pause(2400);
await doc(page, "effacer");

// Chercher un outil
rec.legende("Un outil ? Tape son nom");
await rec.cameraSur(".outils-barre", { min: 1000 });
await pause(500);
await taper(page, "#outilsQ", "calcul posé", { delai: 70 });
await pause(700);
await doc(page, "anneau", "#outilsListe a.tile[href='#/outils/pose']");
await pause(1200);
rec.large();
await clic(page, "#outilsListe a.tile[href='#/outils/pose']", { apres: 1300 });
await doc(page, "effacer");

// Un minuteur par-dessus
rec.legende("Un minuteur par-dessus");
await clic(page, ".board-head .qt-lanceur", { apres: 600 });
await clic(page, ".qt-menu button[data-o=minuteur]", { apres: 700 });
await doc(page, "anneau", ".qt-win");
await doc(page, "etiquette", ".qt-win", "Il reste ouvert", { cote: "gauche" });
await pause(1800);
await clic(page, ".qt-win .qt-go", { apres: 900 });
await doc(page, "effacer");

// Écrire par-dessus
rec.legende("Écris par-dessus l'outil");
await clic(page, "#annotBtn", { apres: 600 });
rec.affiche();
await dessiner([[590, 520], [640, 470], [700, 455], [760, 470], [800, 520], [760, 570], [700, 585], [640, 570], [592, 522]]);
await dessiner([[830, 470], [880, 430], [940, 418]]);
await pause(1400);
await clic(page, "#annotBtn", { apres: 500 });

// Plein écran
rec.legende("En plein écran, il se lit du fond de la classe");
await clic(page, "#fs", { apres: 400 });
await doc(page, "cacherCurseur");
await pause(2800);
await page.evaluate(() => document.exitFullscreen?.());
await pause(800);

// Favoris
await aller(page, "#/outils", 600);
await page.fill("#outilsQ", "");
await page.dispatchEvent("#outilsQ", "input");
await page.waitForTimeout(400);
rec.legende("Une étoile, et il t'attend sur l'accueil");
await rec.cameraSur("#outilsListe .tile-wrap >> nth=0", { min: 800 });
await pause(600);
await clic(page, ".tile-star[data-fav=minuteur]", { apres: 500 });
await doc(page, "anneau", ".tile-star[data-fav=minuteur]", { rayon: 20 });
await pause(1600);
await doc(page, "effacer");
rec.large(0.6);
await pause(600);

// Fin
rec.sansLegende();
await doc(page, "titre", { ico: "/img/ico/bienvenue.webp", h1: "Au tableau, en un geste.", p: "Aide BagaSchool · Les outils de classe" });
await pause(2400);
await rec.stop();
await browser.close();
