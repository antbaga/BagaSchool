// Captures de la page d'aide « Appel, devoirs et partage ». Lancer depuis tools/doc : node pages/appel-devoirs.mjs
import { ouvrir, aller, capture, repsHTML, pause } from "../lib.mjs";
const boite = async (page, sel, m = 16) => { const b = await page.locator(sel).first().boundingBox(); return { x: Math.max(0, b.x - m), y: Math.max(0, b.y - m), width: b.width + 2 * m, height: Math.min(900 - Math.max(0, b.y - m), b.height + 2 * m) }; };
// L'appel du matin : 2 absents, 1 retard, quelques repas à la cantine (seulement dans cette session).
async function remplirAppel(page) {
  for (const [p, n] of [["Hugo", 1], ["Léa", 1], ["Noé", 2]]) for (let i = 0; i < n; i++) { await page.click(`.appel-name:has-text('${p}')`); await pause(120); }
  for (let k = 0; k < 25; k++) if (![4, 9, 15, 21].includes(k) && k % 3) { await page.locator(".appel-cant").nth(k).click(); }
  await page.click("[data-demi=matin]"); await pause(300);
}
{
  const { browser, page } = await ouvrir();
  await aller(page, "#/appel", 1300);
  await remplirAppel(page);
  let clip = { x: 250, y: 50, width: 1240, height: 400 };
  console.log("ad-appel\n" + await repsHTML(page, ["[data-demi=matin]", ".appel-card.s-A >> nth=0", ".appel-card.s-R .appel-name", ".appel-cant.on >> nth=0", "a.pill:has-text('Bilan')"], { clip }));
  await capture(page, "ad-appel", { clip });
  await page.click("a.pill:has-text('Bilan')"); await pause(900);
  await capture(page, "ad-bilan", { clip: { x: 250, y: 50, width: 1240, height: 520 } });
  await aller(page, "#/devoirs", 1300);
  clip = { x: 250, y: 50, width: 1240, height: 720 };
  console.log("ad-devoirs\n" + await repsHTML(page, [[".dv-badge", "droite"], ".dv-item >> nth=0", ".dv-ajout >> nth=1", ["#proj", "haut"], ["[data-dvproj] >> nth=0", "haut"]], { clip }));
  await capture(page, "ad-devoirs", { clip });
  await page.locator(".dv-ajout").nth(1).click(); await pause(700);
  await capture(page, "ad-devoir", { clip: await boite(page, ".modal") });
  await page.keyboard.press("Escape"); await pause(300);
  await aller(page, "#/partager", 1300);
  await page.fill("#ptNom", "Mme Martin");
  await page.fill("#ptConsignes", "Les clés sont dans le tiroir du bureau. Sortie à 16 h 30 par le portail bleu.");
  await pause(300);
  clip = { x: 250, y: 50, width: 1240, height: 720 };
  console.log("ad-partager\n" + await repsHTML(page, ["#ptDate", ["#ptPour", "droite"], "#ptConsignes", "#ptJour"], { clip }));
  await capture(page, "ad-partager", { clip });
  // Ce que contient le lien, les élèves, la durée : on cache la liste des élèves pour tenir sur un écran.
  await page.evaluate(() => { document.querySelector("#ptEleves").style.display = "none"; const h = document.querySelector("h3:has(+ .pt-inclure)") || document.querySelector(".pt-inclure"); scrollTo(0, h.getBoundingClientRect().top + scrollY - 80); });
  await pause(300);
  const r = await page.evaluate(() => { const a = (document.querySelector("h3:has(+ .pt-inclure)") || document.querySelector(".pt-inclure")).getBoundingClientRect(), z = document.querySelector("#ptCreer").getBoundingClientRect(); return { y: a.top - 20, h: z.bottom - a.top + 40 }; });
  clip = { x: 250, y: r.y, width: 1240, height: Math.min(r.h, 900 - r.y) };
  console.log("ad-contenu\n" + await repsHTML(page, [".pt-inclure", "#ptBesoinsBox h3", "#ptDuree", ["#ptCreer", "gauche"]], { clip }));
  await capture(page, "ad-contenu", { clip });
  await page.evaluate(() => { document.querySelector("#ptEleves").style.display = ""; });
  await page.click("#ptCreer"); await pause(1500);
  // Adresse affichée comme sur le site publié (ici l'app tourne en local).
  await page.evaluate(() => { const i = document.querySelector("#ptUrl"); i.value = i.value.replace(/^https?:\/\/[^#]+/, "https://antbaga.github.io/BagaSchool/"); });
  await capture(page, "ad-lien", { clip: await boite(page, ".pt-lien") });
  await browser.close();
}
{
  const { browser, page } = await ouvrir({ mode: "tel" });
  await aller(page, "#/appel", 1300);
  await remplirAppel(page);
  await capture(page, "ad-appel-tel");
  await browser.close();
}
