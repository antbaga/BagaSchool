// Captures de la page d'aide « Fiches de prép ». Lancer depuis tools/doc : node pages/fiches.mjs
import { ouvrir, aller, capture, repsHTML, pause } from "../lib.mjs";
const { browser, page } = await ouvrir();
const boite = async (sel, m = 16) => { const b = await page.locator(sel).first().boundingBox(); return { x: Math.max(0, b.x - m), y: Math.max(0, b.y - m), width: b.width + 2 * m, height: b.height + 2 * m }; };

await aller(page, "#/fiches", 1300);
let clip = { x: 232, y: 60, width: 1224, height: 560 };
console.log("fiches-liste\n" + await repsHTML(page, ["#app .seg:has(button:has-text('Modèles'))", ["#add", "gauche"], "#q", ["#tri", "haut"], "a.fitem >> nth=0"], { clip }));
await capture(page, "fiches-liste", { clip });

await page.click("#add"); await pause(900);
clip = await boite(".modal", 0);
await capture(page, "fiches-nouvelle", { clip });
console.log("fiches-nouvelle", JSON.stringify(clip));
await page.keyboard.press("Escape"); await pause(400);

// Une fiche ouverte : le haut
await page.click("a.fitem >> nth=0"); await pause(1300);
clip = { x: 232, y: 60, width: 1224, height: 688 };
console.log("fiche-haut\n" + await repsHTML(page, [["#mod", "gauche"], ["#app select >> nth=0", "gauche"], "#app textarea[name=objectif]", ["#addc", "gauche"]], { clip }));
await capture(page, "fiche-haut", { clip });

// Une phase avec un outil lié (ajouté pour la capture)
const ph = page.locator(".fphase").nth(2);
await ph.locator("button:has-text('Outil à ouvrir')").click(); await pause(800);
const m = await boite(".modal", 0); m.height = Math.min(m.height, 640);
await capture(page, "fiche-choisir-outil", { clip: m });
console.log("fiche-choisir-outil", JSON.stringify(m));
await page.fill("#oq", "numération"); await pause(400);
await page.locator(".modal [data-ref]").first().click(); await pause(900);
await ph.scrollIntoViewIfNeeded(); await pause(300);
await page.evaluate(() => { const el = document.querySelectorAll(".fphase")[2]; scrollTo(0, scrollY + el.getBoundingClientRect().top - 70); }); await pause(400);
clip = await boite(".fphase >> nth=2", 10);
console.log("fiche-phase", JSON.stringify(clip), "\n" + await repsHTML(page, [".fphase >> nth=2 >> select", ".fphase >> nth=2 >> .fphase-mod", ".fphase >> nth=2 >> label.fphase-x >> nth=0", ".fphase >> nth=2 >> .fphase-outil a", ".fphase >> nth=2 >> .fphase-add"], { clip }));
await capture(page, "fiche-phase", { clip });

await page.click("#imp"); await pause(1100);
clip = await boite(".modal", 0);
await capture(page, "fiche-imprimer", { clip });
console.log("fiche-imprimer", JSON.stringify(clip));
await browser.close();
