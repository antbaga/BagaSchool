// Captures de la page d'aide « Turing ». Lancer depuis tools/doc : node pages/turing.mjs
// Turing répond par un faux serveur (fauxCompte) : les réponses sont écrites ici, à partir du contexte que l'app envoie.
// Le jour est fixé au mardi 8 décembre 2026 (exemple CM1), pour que « jeudi et vendredi » tombent dans la semaine.
process.env.DOC_JOUR ??= "2026-12-08";
import { ouvrir, aller, capture, repsHTML, pause, fauxCompte } from "../lib.mjs";
import { repondre } from "../turing-faux.mjs";

const { browser, page } = await ouvrir();
await fauxCompte(page, { assistant: repondre });
await page.reload(); await pause(1500);
await aller(page, "#/journal", 1800);
await page.click("#iaBulle"); await pause(1000);

async function demander(texte, attente = 2500) {
  const champ = page.locator(".ia-champ textarea").first();
  await champ.fill(texte); await champ.press("Enter"); await pause(900);
  if (await page.locator(".modal input[type=checkbox]").count()) { await page.check(".modal input[type=checkbox]"); await page.click(".modal button:has-text('Activer')"); }
  await pause(attente);
}

// 1. La fenêtre, une question, sa réponse
await demander("Qu'est-ce que je fais jeudi en maths ?");
const clip = { x: 232, y: 0, width: 1368, height: 900 };
console.log("turing-panneau\n" + await repsHTML(page, [["[title='Nouvelle conversation']", "bas"], ".ia-champ textarea", ["[title='Réglages de la conversation']", "bas"]], { clip }));
await capture(page, "turing-panneau", { clip });

// 2. Une proposition : aperçu sur la page + carte
await page.click("[title='Nouvelle conversation']"); await pause(600);
await aller(page, "#/journal/2026-12-10", 1500).catch(() => {});
await demander("Ajoute une dictée flash au début du français jeudi et vendredi", 3000);
await page.locator(".ia-apercu").first().scrollIntoViewIfNeeded().catch(() => {});
await pause(600);
console.log("turing-apercu\n" + await repsHTML(page, [[".ia-apercu >> nth=0", "haut"], [".ia-chg .ia-chg-l >> nth=-1", "gauche"], [".ia-chg [data-act='chg-ok']:has-text('Valider') >> nth=-1", "bas"]], { clip }));
await capture(page, "turing-apercu", { clip });
await page.click(".ia-chg button:has-text('Refuser') >> nth=-1").catch(() => {});
await pause(600);

// 3. Plusieurs conséquences : le plan, puis la fenêtre pas à pas
await page.click("[title='Nouvelle conversation']"); await pause(600);
await demander("Jeudi et vendredi y a grève", 3500);
await page.click("[data-act='pas'] >> nth=-1"); await pause(1500);
await page.click("[data-pas='valider']"); await pause(1200);
await capture(page, "turing-pas", { clip: { x: 0, y: 0, width: 1600, height: 900 } });
await browser.close();
