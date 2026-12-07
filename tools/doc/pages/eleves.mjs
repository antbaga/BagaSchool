// Captures de la page d'aide « Élèves et classes ». Lancer depuis tools/doc : node pages/eleves.mjs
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
const boite = async (sel, m = 6) => { const b = await page.locator(sel).first().boundingBox(); return { x: Math.max(0, b.x - m), y: Math.max(0, b.y - m), width: b.width + 2 * m, height: b.height + 2 * m }; };
const ids = await page.evaluate(async () => { const db = await import("/js/db.js"); const el = await db.get("eleves"); return { ines: el.find((e) => e.prenom === "Inès")?.id }; });

// La liste
await aller(page, "#/classe", 1500);
let clip = { x: 200, y: 40, width: 1365, height: 600 };
console.log("eleves-liste\n" + await repsHTML(page, [["#clAdd", "droite"], [".profil-ligne .colle", "droite"], "#clCherche", "#clAjout", ["#app a:has-text('Suivi') >> nth=0", "gauche"]], { clip }));
await capture(page, "eleves-liste", { clip });

// Ajouter des prénoms (popup)
await page.click("#clAjout"); await pause(600);
await page.fill(".modal textarea", "Léa\nNoah\nInès"); await pause(200);
await capture(page, "eleves-ajouter", { clip: await boite(".modal") });
await page.keyboard.press("Escape"); await pause(300);

// Profil de classe
await page.click("#pfEdit"); await pause(600);
await capture(page, "eleves-profil", { clip: await boite(".modal") });
await page.keyboard.press("Escape"); await pause(300);

// Plusieurs classes : on crée une 2e classe le temps de la capture (l'état n'est pas gardé).
await page.click("#clAdd"); await pause(500);
await page.fill(".modal input[name=nom]", "CM2"); await page.click(".modal button.primary"); await pause(900);
await aller(page, "#/classe", 800);
await page.click("#app .classes-bar .seg button >> nth=0"); await pause(800);
clip = { x: 200, y: 50, width: 1245, height: 170 };
console.log("eleves-classes\n" + await repsHTML(page, ["#app .classes-bar .seg"], { clip }));
await capture(page, "eleves-classes", { clip });

// Fiche élève
await aller(page, `#/classe/${ids.ines}/fiche`, 1200);
clip = { x: 200, y: 50, width: 1245, height: 760 };
console.log("eleves-fiche\n" + await repsHTML(page, ["#app .tabs", "#app .disp", "#app textarea[data-f=pointsForts]", "#addNote"], { clip }));
await capture(page, "eleves-fiche", { clip });

// Comportement
await aller(page, "#/comportement", 1200);
clip = { x: 200, y: 50, width: 1245, height: 560 };
console.log("eleves-comportement\n" + await repsHTML(page, ["#app .toolbar .seg", ["#app .cp-btns >> nth=0", "droite"]], { clip }));
await capture(page, "eleves-comportement", { clip });
await page.click("#app .cp-plus >> nth=1"); await pause(600);
await capture(page, "eleves-comportement-noter", { clip: await boite(".modal") });
await page.keyboard.press("Escape"); await pause(300);

// APC
await aller(page, "#/apc", 1200);
clip = { x: 200, y: 50, width: 1245, height: 560 };
console.log("eleves-apc\n" + await repsHTML(page, ["#add", "#gbOuvrir", "#app a.item >> nth=0"], { clip }));
await capture(page, "eleves-apc", { clip });
await browser.close();
