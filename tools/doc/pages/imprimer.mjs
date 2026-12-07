// Captures de la page d'aide « À imprimer ». Lancer depuis tools/doc : node pages/imprimer.mjs
import { ouvrir, aller, capture, reperes, pause } from "../lib.mjs";
// Repères écartés de la cible (≈ 18 px) pour ne pas la cacher.
async function repsHTML(page, sels, { clip }) {
  const r = await reperes(page, sels, { clip });
  return r.map((p, k) => {
    if (p.introuvable) return `<!-- introuvable : ${p.sel} -->`;
    const coin = Array.isArray(sels[k]) ? sels[k][1] : "gauche";
    const dx = coin === "gauche" ? -18 : coin === "droite" ? 18 : 0;
    const x = +Math.min(97, Math.max(3, p.x + dx / clip.width * 100)).toFixed(1); // pas coupé au bord
    return `<b class="rep" style="--x:${x}%;--y:${p.y}%">${k + 1}</b>`;
  }).join("\n");
}
const { browser, page } = await ouvrir();
// Menu latéral masqué : le bord gauche des captures reste vide, les repères y tiennent.
const sansMenu = () => { const s = document.createElement("style"); s.textContent = ".sidebar{visibility:hidden}"; document.head.append(s); };
await page.addInitScript(() => document.addEventListener("DOMContentLoaded", () => { const s = document.createElement("style"); s.textContent = ".sidebar{visibility:hidden}"; document.head.append(s); }));
await page.evaluate(sansMenu);

await aller(page, "#/imprimer", 1500);
let clip = { x: 200, y: 20, width: 1290, height: 700 };
console.log("imprimer-liste\n" + await repsHTML(page, ["#outilsFav", ["#outilsCat", "haut"], "#outilsQ", ["#outilsFiltresBtn", "haut"], ["#app .tile-star >> nth=0", "droite"]], { clip }));
await capture(page, "imprimer-liste", { clip });

await page.setViewportSize({ width: 1600, height: 1120 });
await aller(page, "#/imprimer/calcul-pose", 2000);
clip = { x: 200, y: 50, width: 1240, height: 930 };
console.log("imprimer-generateur\n" + await repsHTML(page, [".gen-form", "#reroll", "#print", ["#genPdf", "droite"], ["#preview .page-wrap >> nth=0", "gauche"]], { clip }));
await capture(page, "imprimer-generateur", { clip });

// Exemples : la première page de quelques modèles (fenêtre haute pour avoir la page entière).
await page.setViewportSize({ width: 1600, height: 1500 });
for (const [id, nom] of [["labyrinthe", "ex-labyrinthe"], ["patrons", "ex-patrons"], ["etiquettes", "ex-etiquettes"], ["mat-coloriage", "ex-coloriage"], ["decoupage", "ex-decoupage"], ["mots-croises", "ex-mots-croises"], ["loto", "ex-loto"], ["numeration", "ex-numeration"]]) {
  await aller(page, "#/imprimer/" + id, 2500);
  await page.waitForTimeout(1200);
  const b = await page.locator("#preview .page-wrap").first().boundingBox();
  if (!b) { console.log("pas d'aperçu", id); continue; }
  await capture(page, nom, { clip: { x: b.x, y: b.y, width: b.width, height: Math.min(b.height, 700) } });
  // console.log(nom, Math.round(b.width), Math.round(b.height), "nom:", await page.locator(".gen-title h2").textContent());
}
await browser.close();
