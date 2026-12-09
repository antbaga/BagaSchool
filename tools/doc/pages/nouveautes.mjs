// Captures des pages ajoutées en décembre 2026 : bilan de la classe, ateliers de la semaine, Mes préférences,
// éditeur de documents, Support et Inviter des collègues. Lancer depuis tools/doc : node pages/nouveautes.mjs [nom…]
import { ouvrir, aller, capture, repsHTML, pause, fauxCompte } from "../lib.mjs";
const voulu = process.argv.slice(2);
const faire = (k) => !voulu.length || voulu.includes(k);
const boite = async (page, sel, m = 16) => { const b = await page.locator(sel).first().boundingBox(); return { x: Math.max(0, b.x - m), y: Math.max(0, b.y - m), width: b.width + 2 * m, height: b.height + 2 * m }; };

// Bilan de la classe (Mes élèves)
if (faire("bilan")) {
  const { browser, page } = await ouvrir();
  await aller(page, "#/classe", 1500);
  await page.click("#clBilan"); await pause(1500);
  await capture(page, "eleves-bilan", { clip: await boite(page, ".modal", 0) });
  await browser.close();
}

// Ateliers de la semaine (fiche de prép, maternelle)
if (faire("ateliers")) {
  const { browser, page } = await ouvrir({ hauteur: 1500 });
  await aller(page, "#/fiches/ateliers", 1800);
  const ateliers = [["Le jeu du marchand", "math"], ["Pâte à modeler : les lettres de mon prénom", "langage"], ["Puzzle des formes", "math"], ["Coin bibliothèque", "langage"]];
  const temps = page.locator(".at-temps").first();
  for (let i = 0; i < ateliers.length; i++) {
    await temps.locator("input.at-titre").nth(i).fill(ateliers[i][0]);
    const s = temps.locator("select[data-f='domaine']").nth(i);
    const opt = await s.locator("option").evaluateAll((os, d) => (os.find((o) => o.textContent.toLowerCase().includes(d)) ?? os[1])?.value ?? os[1].textContent, ateliers[i][1]);
    await s.selectOption(opt).catch(() => {});
    await temps.locator("textarea[data-f='descriptif']").nth(i).fill(["Jouer à la marchande avec des jetons : rendre la monnaie jusqu'à 5. Jetons, étiquettes prix.", "Former les lettres de son prénom avec la pâte, en suivant le modèle. Étiquettes prénoms.", "Reconstituer des formes simples : carré, rond, triangle. Puzzles en bois.", "Feuilleter les albums de l'imagier de Noël, raconter à un camarade."][i]);
    await pause(150);
  }
  await page.locator(".at-temps").first().locator("[data-tourner]").click(); await pause(900);
  await page.locator(".at-temps").first().scrollIntoViewIfNeeded(); await pause(400);
  const b = await page.locator(".at-temps").first().boundingBox();
  await capture(page, "fiche-ateliers", { clip: { x: b.x - 10, y: Math.max(0, b.y - 10), width: b.width + 20, height: Math.min(b.height + 20, 1500 - Math.max(0, b.y - 10)) } });
  await browser.close();
}

// Mes préférences : feuilles pour les élèves + aperçu
if (faire("preferences")) {
  const { browser, page } = await ouvrir();
  await aller(page, "#/preferences", 1800);
  const clip = { x: 232, y: 50, width: 1368, height: 520 };
  console.log("pref-feuilles\n" + await repsHTML(page, [["#prefPolice", "gauche"], ["[data-pref='maj']", "gauche"], ["[data-pref='seyes']", "gauche"], ["[data-pref='entete']", "gauche"], ["[data-pref='encre']", "gauche"], [".pref-apercu", "haut"]], { clip }));
  await capture(page, "pref-feuilles", { clip });
  await browser.close();
}

// Éditeur de documents
if (faire("rediger")) {
  const { browser, page } = await ouvrir();
  await aller(page, "#/ressources", 1500);
  await page.click("#rsRediger"); await pause(1800);
  await page.fill(".rd-titre", "Poésie : Le Hérisson");
  await page.evaluate(async () => {
    const R = await import("/js/redaction.js");
    const md = "::: centre\n# Le Hérisson\n:::\n\nSous les feuilles du jardin,\nun petit dos tout en épines\nroule, roule le matin\nvers la haie de la voisine.\n\nIl ne pique que les curieux,\nles chats et les fourmis pressées,\net s'endort, fermant les yeux,\nquand l'automne est terminé.\n\n::: cadre\n**Illustre la poésie.**\n:::\n\n[lignes 4]";
    const ed = document.querySelector("[contenteditable='true']");
    ed.innerHTML = R.depuisMarkdown(md);
    ed.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await pause(1200);
  const clip = { x: 232, y: 50, width: 1368, height: 770 };
  console.log("rd-editeur\n" + await repsHTML(page, [".rd-titre", [".rd-barre select[data-s='style']", "bas"], ["[data-a='inserer']", "bas"], ["[data-a='imprimer']", "bas"]], { clip }));
  await capture(page, "rd-editeur", { clip });
  await browser.close();
}

// Support et Inviter des collègues (compte simulé)
if (faire("compte")) {
  const { browser, page } = await ouvrir();
  const il = (j) => new Date(Date.now() - j * 86400000).toISOString();
  await fauxCompte(page, {
    messages: [
      { id: 1, user_id: "u", de_admin: false, texte: "Bonjour ! Dans le cahier journal, est-ce qu'on peut garder la même fiche pour deux créneaux ?", page: "#/journal", version_app: "0.205", cree_le: il(2) },
      { id: 2, user_id: "u", de_admin: true, texte: "Bonjour ! Oui : choisis la même fiche dans le menu « Fiche » des deux créneaux. Elle reste liée aux deux.", page: null, version_app: null, cree_le: il(1.9) },
      { id: 3, user_id: "u", de_admin: false, texte: "Super, merci !", page: "#/journal", version_app: "0.205", cree_le: il(1.8) },
    ],
    invitations: [
      { code: "K7M2-PQ4X", note: "Julie", cree_le: il(3), expire_le: new Date(Date.now() + 27 * 86400000).toISOString(), utilise: false, revoquee: false },
      { code: "R8T5-WD3N", note: "Karim", cree_le: il(10), expire_le: new Date(Date.now() + 20 * 86400000).toISOString(), utilise: true, revoquee: false },
    ],
  });
  await page.reload(); await pause(1500);
  await aller(page, "#/messages", 2200);
  await page.addStyleTag({ content: "#iaBulle{display:none!important}" });
  await capture(page, "reglages-support", { clip: await boite(page, "#app .sheet", 8) });
  await aller(page, "#/inviter", 2000);
  await capture(page, "reglages-inviter", { clip: await boite(page, "#app .sheet", 8) });
  await browser.close();
}
