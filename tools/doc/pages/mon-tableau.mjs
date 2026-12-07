// Captures de la page d'aide « Mon tableau ». Lancer depuis tools/doc : node pages/mon-tableau.mjs
// On entre par la carte de la page Outils, comme une prof : ouvert directement par l'adresse au chargement,
// les ronds se plaçaient en haut de l'écran dans ce navigateur de test.
import { ouvrir, aller, capture, repsHTML, pause } from "../lib.mjs";
const { browser, page } = await ouvrir();
const bord = async (sel, m = 16) => { const b = await page.locator(sel).first().boundingBox(); return { x: Math.max(0, b.x - m), y: Math.max(0, b.y - m), width: b.width + 2 * m, height: b.height + 2 * m }; };
await aller(page, "#/outils", 1000);
await page.click("a.mt-entree"); await pause(2500);

// 1. Vue d'ensemble
console.log("mt-vue\n" + await repsHTML(page, [[".mt-zone >> nth=0", "centre"], [".mt-coin >> nth=0", "droite"], [".mt-ic >> nth=0", "haut"], [".mt-nom", "haut"], ["button.mt-d[data-a=perso]", "haut"]]));
await capture(page, "mt-vue");

// 2. Le menu du coin d'une zone
await page.click(".mt-coin >> nth=1"); await pause(700);
const pop = await bord(".mt-pop", 0);
await capture(page, "mt-coin", { clip: { x: Math.max(0, Math.min(600, pop.x - 380)), y: Math.max(0, Math.min(900 - 562, pop.y + pop.height / 2 - 281)), width: 1000, height: 562 } });
// Diviser la zone du minuteur (dessus, dessous), puis toucher un rond : l'outil va dans la zone vide
await page.click(".mt-pop button[data-z=col]"); await pause(900);
await page.click(".mt-ic[aria-label='Tirage au sort'], .mt-ic >> text=Tirage", { timeout: 3000 }).catch(async () => { await page.locator(".mt-ic").nth(4).click(); });
await pause(1200);
await capture(page, "mt-trois-zones");

// 3. Personnaliser
await page.click("button.mt-d[data-a=perso]"); await pause(900);
await capture(page, "mt-perso");
await page.click("button.mt-d[data-a=perso]").catch(() => {}); await pause(500);
await page.click(".mt-perso button:has-text('Terminé')").catch(() => {}); await pause(500);

// 4. Mes tableaux, puis Nouveau tableau (modèles)
await page.click("button.mt-nom"); await pause(600);
await page.click(".mt-pop button[data-m=nouveau]"); await pause(800);
await capture(page, "mt-nouveau", { clip: await bord(".modal", 20) });
await browser.close();
