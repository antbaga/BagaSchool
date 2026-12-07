// Captures de la page d'aide « Les outils de classe ». Lancer depuis tools/doc : node pages/outils.mjs
import { ouvrir, aller, capture, pause } from "../lib.mjs";
import { repsHTML2 as repsHTML } from "../reperes-plus.mjs";
const { browser, page } = await ouvrir();
const bord = async (sel, m = 16) => { const b = await page.locator(sel).first().boundingBox(); return { x: b.x - m, y: b.y - m, width: b.width + 2 * m, height: b.height + 2 * m }; };

// 1. La barre : étoile, catégorie, recherche, filtres (panneau ouvert)
await aller(page, "#/outils", 1500);
await page.click("#outilsFiltresBtn"); await pause(500);
let clip = { x: 235, y: 45, width: 1220, height: 430 };
console.log("outils-barre\n" + await repsHTML(page, ["#outilsFav", ["#outilsCat", "droite", -50], ["#outilsQ", "centre"], ["#outilsFiltresBtn", "bas", 0, -2], ["#outilsNiv", "bas", 0, -4]], { clip }));
await capture(page, "outils-barre", { clip });
await page.click("#outilsFiltresBtn"); await pause(300);

// 2. Favoris : l'étoile d'une tuile
await page.click(".tile-star[data-fav=minuteur]"); await pause(400);
await page.click(".tile-star[data-fav=tirage]"); await pause(400);
await page.click("#outilsFav"); await pause(700);
clip = { x: 235, y: 45, width: 1220, height: 460 };
console.log("outils-favoris\n" + await repsHTML(page, [["#outilsFav", "gauche"], [".tile-star[data-fav=minuteur]", "gauche"]], { clip }));
await capture(page, "outils-favoris", { clip });
await page.click("#outilsFav"); await pause(300);

// 3. Un outil ouvert : la barre de titre
await aller(page, "#/outils/pose", 1500);
clip = { x: 255, y: 55, width: 1200, height: 560 };
console.log("outil-entete\n" + await repsHTML(page, [[".board-head a.round-btn", "bas"], [".board-head .qt-lanceur", "bas"], ["#annotBtn", "bas"], ["#ech", "bas"], ["#fs", "bas"]], { clip }));
await capture(page, "outil-entete", { clip });

// 4. Les petits outils flottants
await page.click(".board-head .qt-lanceur"); await pause(500);
await page.click(".qt-menu button[data-o=minuteur]"); await pause(500);
await page.click(".board-head .qt-lanceur"); await pause(300);
await page.click(".qt-menu button[data-o=feu]"); await pause(600);
// écarter les deux fenêtres : on les tire par leur barre de titre
const tirer = async (n, x, y) => { const b = await page.locator(".qt-fen .qt-tete, .qt-tete").nth(n).boundingBox(); await page.mouse.move(b.x + 30, b.y + b.height / 2); await page.mouse.down(); await page.mouse.move(x, y, { steps: 12 }); await page.mouse.up(); };
await tirer(1, 860, 300); await pause(200);
await tirer(0, 1110, 300); await pause(400);
await capture(page, "outil-flottants", { clip: { x: 255, y: 55, width: 1220, height: 686 } });
const fermerFenetres = async () => { for (let k = 0; k < 6 && await page.locator(".qt-x").count(); k++) await page.locator(".qt-x").first().click({ force: true }).catch(() => {}); await pause(300); };
await fermerFenetres();

// 5. Annoter
await aller(page, "#/outils/pose", 1200);
await page.click("#annotBtn"); await pause(600);
const trait = async (pts) => { await page.mouse.move(...pts[0]); await page.mouse.down(); for (const p of pts.slice(1)) await page.mouse.move(...p, { steps: 6 }); await page.mouse.up(); };
await trait([[590, 520], [640, 470], [700, 455], [760, 470], [800, 520], [760, 570], [700, 585], [640, 570], [590, 520]]);
await trait([[830, 470], [900, 420], [960, 410]]);
await pause(400);
await capture(page, "outil-annoter", { clip: { x: 255, y: 55, width: 1220, height: 686 } });
await page.click("#annotBtn").catch(() => {}); await pause(300);

// 6. Plein écran (vrai plein écran du navigateur)
await aller(page, "#/outils/minuteur", 1200);
await page.click("#fs"); await pause(2200);
await capture(page, "outil-plein-ecran");
await page.evaluate(() => document.exitFullscreen?.()); await pause(600);

// 7. Quelques outils, en exemple
for (const [id, nom, att] of [["tirage", "ex-tirage", 1500], ["horloge", "ex-horloge", 1500], ["globe", "ex-globe", 4500], ["systeme-solaire", "ex-systeme-solaire", 5000]]) {
  await aller(page, "#/outils/" + id, att);
  if (id === "tirage") { await page.click("#app button:has-text('Tirer au sort')"); await pause(3500); }
  await capture(page, nom, { clip: await bord("#board", 0) });
}
await browser.close();
