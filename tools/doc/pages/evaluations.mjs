// Captures de la page d'aide « Évaluations et résultats ». Lancer depuis tools/doc : node pages/evaluations.mjs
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
const boite = async (sel, m = 6) => { const b = await page.locator(sel).first().boundingBox(); return { x: Math.max(0, b.x - m), y: Math.max(0, b.y - m), width: b.width + 2 * m, height: Math.min(900 - Math.max(0, b.y - m), b.height + 2 * m) }; };
const ids = await page.evaluate(async () => { const db = await import("/js/db.js"); const el = await db.get("eleves"); const ev = await db.get("evaluations");
  return { ines: el.find((e) => e.prenom === "Inès")?.id, ev: ev.find((e) => e.titre === "Les classes de mots")?.id }; });

await aller(page, "#/evaluations", 1300);
let clip = { x: 200, y: 50, width: 1245, height: 560 };
console.log("eval-liste\n" + await repsHTML(page, ["#add", "#app .ev-filtres", "#app a.item >> nth=0"], { clip }));
await capture(page, "eval-liste", { clip });

await aller(page, `#/evaluations/${ids.ev}`, 1200);
await page.click("#app [data-tab=prep]"); await pause(700);
clip = { x: 200, y: 50, width: 1400, height: 700 };
console.log("eval-competences\n" + await repsHTML(page, ["#app .tabs", "#app .title-input", ["#addc", "gauche"], "#app table.items"], { clip }));
await capture(page, "eval-competences", { clip });
await page.click("#addc"); await pause(900);
await capture(page, "eval-choisir", { clip: await boite(".modal") });
await page.keyboard.press("Escape"); await pause(500);

await aller(page, `#/evaluations/${ids.ev}`, 900);
await page.click("#app [data-tab=res]"); await pause(800);
clip = { x: 200, y: 50, width: 1400, height: 760 };
console.log("eval-saisie\n" + await repsHTML(page, ["#app .gb-banniere", "#app .pinceau .seg", ["#app table.results thead th >> nth=1", "haut"], "#app table.results tbody td >> nth=0"], { clip }));
await capture(page, "eval-saisie", { clip });

await page.click("#gbOuvrir"); await pause(1000);
await capture(page, "eval-groupes", { clip: await boite(".modal") });
await page.keyboard.press("Escape"); await pause(500);

await aller(page, "#/suivi/Fran%C3%A7ais", 1200);
clip = { x: 200, y: 50, width: 1130, height: 600 };
console.log("eval-resultats\n" + await repsHTML(page, ["#app .toolbar .seg", ["#app thead th >> nth=1", "haut"], "#app td.hm-v >> nth=0"], { clip }));
await capture(page, "eval-resultats", { clip });

await aller(page, `#/classe/${ids.ines}`, 1200);
clip = { x: 200, y: 50, width: 1400, height: 760 };
console.log("eval-eleve\n" + await repsHTML(page, ["#app .stats", "#app .graph", ["#app .toolbar button:has-text('bilan'), #app .toolbar button.ghost >> nth=-1", "gauche"]], { clip }));
await capture(page, "eval-eleve", { clip });

// Lecture chronométrée : une lecture courte, pour montrer le résultat.
await aller(page, "#/outils/fluence", 1200);
clip = { x: 200, y: 50, width: 1400, height: 560 };
console.log("eval-fluence\n" + await repsHTML(page, ["#app button:has-text('Texte') >> nth=0", ["#fluTexte", "haut"], ["#fluEleve", "haut"], ["#fluHisto", "haut"]], { clip }));
await capture(page, "eval-fluence", { clip });
await page.selectOption("#fluEleve", { label: "Inès" }).catch(() => {});
await page.click("#fluGo"); await pause(600);
for (const k of [4, 9, 15]) await page.click(`#app [data-w="${k}"]`);
await pause(22000);
await page.click("#fluStop"); await pause(500);
await page.click(`#app [data-w="31"]`); await pause(300);
await page.click("#fluOk"); await pause(800);
const r = await page.locator("#app .flu-res").boundingBox();
await capture(page, "eval-fluence-resultat", { clip: { x: r.x - 20, y: r.y - 20, width: r.width + 40, height: r.height + 40 } });
await browser.close();
