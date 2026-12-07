// Captures de la page d'aide « Calendrier et remplacements ». Lancer depuis tools/doc : node pages/calendrier.mjs
import { ouvrir, aller, capture, repsHTML, pause } from "../lib.mjs";
// Zone d'un élément en coordonnées de la page (capture pleine page), repères calculés sur la même zone.
const boite = async (page, sel, m = 16) => {
  const b = await page.locator(sel).first().evaluate((e, m) => { const r = e.getBoundingClientRect(); return { x: r.left + scrollX - m, y: r.top + scrollY - m, width: r.width + 2 * m, height: r.height + 2 * m }; }, m);
  return { x: Math.max(0, b.x), y: Math.max(0, b.y), width: b.width, height: b.height };
};
const vue = async (page) => { await page.evaluate(() => scrollTo(0, 0)); await pause(150); };
const { browser, page } = await ouvrir({ largeur: 1180, hauteur: 820 });

// Calendrier : événements, puis vacances et périodes
await aller(page, "#/calendrier", 1300);
let clip = await boite(page, "#app .evts");
console.log("cal-evenements\n" + await repsHTML(page, ["#evAdd", "#app .evt-ligne >> nth=0", "#app .evt-passes summary"], { clip }));
await capture(page, "cal-evenements", { clip, plein: true });
const p = await boite(page, "#app .periods-cal"), t = await boite(page, "#app .cal-titre", 0);
clip = { x: p.x, y: t.y - 12, width: p.width, height: p.y + p.height - t.y + 12 };
console.log("cal-periodes\n" + await repsHTML(page, ["#app [data-zone].on", "#app .pcal.now", "#app .vcal >> nth=1"], { clip }));
await capture(page, "cal-periodes", { clip, plein: true });
await page.click("#evAdd"); await pause(700);
clip = await boite(page, ".modal", 20);
await capture(page, "cal-evenement", { clip, plein: true });
await page.keyboard.press("Escape"); await pause(300);

// Mes remplacements : l'exemple n'en a pas, on pose quelques écoles fictives dans ce contexte jetable.
const mois = new Date().toISOString().slice(0, 7);
await page.evaluate(async (mois) => {
  const db = await import("/js/db.js");
  const j = (d) => `${mois}-${String(d).padStart(2, "0")}`;
  const ecoles = [
    { id: "e1", nom: "École des Tilleuls", commune: "Saint-Rémy", km: 12.4, couleur: "#ffd0dc" },
    { id: "e2", nom: "École du Moulin", commune: "Bellerive", km: 27, couleur: "#cfe6ff" },
    { id: "e3", nom: "École Jules-Verne", commune: "Ville-Haute", km: 6.2, couleur: "#c9ecd4" },
  ];
  const jours = {};
  for (const d of [1, 2, 3, 4]) jours[j(d)] = { e: "e1", d: "j" };
  for (const d of [8, 10]) jours[j(d)] = { e: "e3", d: "j" };
  jours[j(9)] = { e: "e3", d: "m" };
  for (const d of [14, 15, 16, 17, 18]) jours[j(d)] = { e: "e2", d: "j" };
  await db.set("remplacements", { rattachement: "École Pasteur", rattAdr: { label: "École Pasteur, Ville-Basse" }, ecoles, jours });
}, mois);
await page.reload(); await aller(page, "#/remplacements", 1500);
clip = await boite(page, "#app .rp-ecoles");
console.log("rempl-ecoles\n" + await repsHTML(page, ["#rpRatt", "#app .rp-ecole >> nth=0", "#app .rp-calc >> nth=0", "#rpAdd"], { clip }));
await capture(page, "rempl-ecoles", { clip, plein: true });
clip = await boite(page, "#app .rp-cal");
console.log("rempl-calendrier\n" + await repsHTML(page, ["#rpPerGo", "#app .rp-jour.rp-pris >> nth=0"], { clip }));
await capture(page, "rempl-calendrier", { clip, plein: true });
clip = await boite(page, "#app .rp-recap");
await capture(page, "rempl-recap", { clip, plein: true });

// Compétences
await aller(page, "#/competences", 1300);
{ const a = await boite(page, "#app", 6); clip = { x: a.x, y: a.y, width: a.width, height: Math.min(a.height, 640) }; }
console.log("competences\n" + await repsHTML(page, ["#q", "#addc", "#fn", "#app .rf-liste details >> nth=0, #app .rf-liste .rf-dom >> nth=0", "#rfSom"], { clip }));
await capture(page, "competences", { clip, plein: true });
await page.fill("#q", "fraction"); await pause(700);
await capture(page, "competences-recherche", { clip, plein: true });
await page.click("#addc"); await pause(700);
clip = await boite(page, ".modal", 20);
await capture(page, "competences-ajouter", { clip, plein: true });
await browser.close();
