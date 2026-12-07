// Vidéo « Appel, devoirs et partage » (site/aide/videos/appel-devoirs.mp4). Lancer depuis tools/doc : node videos/appel-devoirs.mjs
import { ouvrir, aller, clic, taper, doc, enregistreur, pause } from "../lib.mjs";

const { browser, page } = await ouvrir();
await aller(page, "#/appel", 1500);
const rec = await enregistreur(page, "appel-devoirs");
await rec.start();

await doc(page, "titre", { ico: "/img/ico/appel.webp", sur: "Aujourd'hui", h1: "Appel, devoirs et partage", p: "L'essentiel du matin, en quelques gestes." });
await pause(2400);
await doc(page, "effacer");

// Appel
rec.legende("Touche un prénom : absent, puis en retard");
await rec.cameraSur(".appel-grid", { marge: 1.1, min: 1000 });
await pause(800);
await clic(page, ".appel-name:has-text('Hugo')", { apres: 700 });
await clic(page, ".appel-name:has-text('Noé')", { apres: 400 });
await clic(page, ".appel-name:has-text('Noé')", { apres: 900 });
rec.legende("Et les repas à la cantine");
for (const p of ["Ambre", "Anaïs", "Ethan", "Gabriel"]) await clic(page, `.appel-card:has-text('${p}') .appel-cant`, { apres: 250, ms: 420 });
await pause(400);
await rec.cameraSur(".appel-sum", { marge: 1.4, min: 800 });
await doc(page, "anneau", ".appel-sum");
rec.affiche();
await pause(1800);
await doc(page, "effacer");
rec.large();

// Devoirs
await aller(page, "#/devoirs", 900);
rec.legende("Les devoirs, rangés par jour");
await pause(1200);
await clic(page, ".dv-day.prochain .dv-ajout", { apres: 800 });
rec.legende("Des idées pour aller vite");
await clic(page, ".modal [data-idee]:has-text('Réciter la poésie')", { apres: 500 });
await page.selectOption(".modal select[name=disc]", { label: "Français" }).catch(() => {});
await pause(600);
await clic(page, ".modal button.primary", { apres: 900 });
await doc(page, "anneau", ".dv-day.prochain");
await pause(1300);
await doc(page, "effacer");
rec.legende("À projeter au tableau, ou à imprimer en étiquettes");
await doc(page, "anneau", "#app .toolbar .colle");
await pause(2000);
await doc(page, "effacer");

// Partager ma journée
await aller(page, "#/partager", 900);
rec.legende("Un lien pour ton ou ta remplaçante");
await doc(page, "anneau", "#ptPour");
await pause(1200);
await taper(page, "#ptNom", "Mme Martin", { delai: 45 });
await pause(500);
await doc(page, "effacer");
await clic(page, "#ptCreer", { apres: 1400 });
await page.evaluate(() => { const i = document.querySelector("#ptUrl"); if (i) i.value = i.value.replace(/^https?:\/\/[^#]+/, "https://antbaga.github.io/BagaSchool/"); });
rec.legende("Prénoms seulement, et le lien s'arrête tout seul");
await doc(page, "anneau", ".pt-lien p >> nth=0");
await pause(2400);

rec.sansLegende();
await doc(page, "effacer");
await doc(page, "titre", { ico: "/img/ico/bienvenue.webp", h1: "Tout reste sur ton appareil.", p: "Aide BagaSchool · Appel, devoirs et partage" });
await pause(2400);
await rec.stop();
await browser.close();
