// Vidéo « Turing » (site/aide/videos/turing.mp4). Lancer depuis tools/doc : node videos/turing.mjs
// Turing répond par le faux serveur de turing-faux.mjs (exemple CM1, mardi 8 décembre 2026).
process.env.DOC_JOUR ??= "2026-12-08";
import { ouvrir, aller, clic, taper, doc, enregistreur, pause, fauxCompte } from "../lib.mjs";
import { repondre } from "../turing-faux.mjs";

const { browser, page } = await ouvrir();
await fauxCompte(page, { assistant: repondre });
await page.evaluate(() => localStorage.setItem("bagaschool-ia-accord", "1"));
await page.reload(); await pause(1500);
await aller(page, "#/journal", 1800);
const rec = await enregistreur(page, "turing");
await rec.start();

await doc(page, "titre", { ico: "/site/aide/img/turing.svg", sur: "Bien démarrer", h1: "Turing", p: "Demande, Turing prépare. Tu valides." });
await pause(2400);
await doc(page, "effacer");

// Ouvrir et demander
rec.legende("Touche la bulle de Turing");
await clic(page, "#iaBulle", { apres: 1100 });
rec.legende("Demande comme à un collègue");
await taper(page, ".ia-champ textarea", "Qu'est-ce que je fais jeudi en maths ?", { delai: 40 });
await page.keyboard.press("Enter");
await pause(3200);

// Une proposition
await clic(page, "[title='Nouvelle conversation']", { apres: 600 });
await aller(page, "#/journal/2026-12-10", 1200);
rec.legende("Il propose, tu vois le changement sur la page");
await taper(page, ".ia-champ textarea", "Ajoute une dictée flash au début du français jeudi et vendredi", { delai: 32 });
await page.keyboard.press("Enter");
await pause(2200);
await page.locator(".ia-apercu").first().scrollIntoViewIfNeeded().catch(() => {});
await rec.cameraSur(".ia-apercu >> nth=0", { min: 1000 });
await doc(page, "anneau", ".ia-apercu >> nth=0");
await pause(2000);
await doc(page, "effacer");
rec.large(0.7);
rec.legende("Valider enregistre, Refuser ne change rien");
await clic(page, ".ia-chg [data-act='chg-ok']:has-text('Valider') >> nth=-1", { apres: 1800 });

// Plusieurs conséquences : pas à pas
await clic(page, "[title='Nouvelle conversation']", { apres: 600 });
rec.legende("Plusieurs choses à changer ? Pas à pas");
await taper(page, ".ia-champ textarea", "Jeudi et vendredi y a grève", { delai: 45 });
await page.keyboard.press("Enter");
await pause(3000);
rec.affiche();
await clic(page, "[data-act='pas'] >> nth=-1", { apres: 900 });
rec.legende("Une étape à la fois : tu gardes, ou tu enlèves");
for (let i = 0; i < 3; i++) { await pause(1700); await clic(page, "[data-pas='valider']", { apres: 300 }); }
await pause(1500);
rec.legende("Et le mot aux parents, prêt à imprimer");
await clic(page, "[data-pas='valider']", { apres: 300 });
await pause(3000);
rec.sansLegende();
await rec.stop();
await browser.close();
