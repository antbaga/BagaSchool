// Vidéo « Calendrier » (site/aide/videos/calendrier.mp4). Lancer depuis tools/doc : node videos/calendrier.mjs
import { ouvrir, aller, clic, taper, doc, enregistreur, pause } from "../lib.mjs";

const { browser, page } = await ouvrir({ largeur: 1280, hauteur: 720 });
await aller(page, "#/calendrier", 1400);
const rec = await enregistreur(page, "calendrier");
await rec.start();

await doc(page, "titre", { ico: "/img/ico/calendrier.webp", sur: "Moi", h1: "Le calendrier", p: "Les vacances, les sorties, les réunions." });
await pause(2300);
await doc(page, "effacer");

// Un événement
rec.legende("Note une sortie, une réunion, les photos");
await doc(page, "anneau", "#evAdd");
await pause(900);
await clic(page, "#evAdd", { apres: 700 });
await doc(page, "effacer");
await rec.cameraSur(".modal", { marge: 1.25, min: 900 });
await taper(page, ".modal [name=titre]", "Musée des Beaux-Arts", { delai: 45 });
await taper(page, ".modal [name=heure]", "0930", { delai: 80 });
await pause(500);
await clic(page, ".modal button.primary", { apres: 900 });
rec.large(0.7);
await pause(600);
await doc(page, "anneau", "#app .evt-ligne:has-text('Musée')");
rec.affiche();
await pause(1600);
await doc(page, "effacer");

// Il apparaît dans le cahier journal du jour
rec.legende("Le jour venu, il s'affiche dans le cahier journal");
await aller(page, "#/journal", 900);
await rec.cameraSur("#app .banner-evt", { min: 900 });
await pause(500);
await doc(page, "anneau", "#app .banner-evt");
await pause(2200);
await doc(page, "effacer");
rec.large(0.7);

// Vacances et périodes
await aller(page, "#/calendrier", 900);
await page.locator("#app .cal-titre").evaluate((e) => scrollTo(0, e.getBoundingClientRect().top + scrollY - 70));
await pause(400);
rec.legende("Les vacances et les périodes de ta zone");
await rec.cameraSur("#app .periods-cal", { marge: 1.1 });
await pause(600);
await doc(page, "anneau", "#app .pcal.now");
await doc(page, "etiquette", "#app .pcal.now", "En ce moment", { cote: "bas" });
await pause(2400);
await doc(page, "effacer");
rec.large(0.7);

// Compétences
rec.legende("Les programmes officiels, en une recherche");
await aller(page, "#/competences", 900);
await taper(page, "#q", "fraction", { delai: 70 });
await pause(600);
await rec.cameraSur("#app .rf-liste", { marge: 1.05, min: 1000 });
await pause(2400);
rec.large(0.7);
await pause(500);

rec.sansLegende();
await doc(page, "titre", { ico: "/img/ico/bienvenue.webp", h1: "Une date, notée une fois.", p: "Aide BagaSchool · Calendrier et remplacements" });
await pause(2300);
await rec.stop();
await browser.close();
