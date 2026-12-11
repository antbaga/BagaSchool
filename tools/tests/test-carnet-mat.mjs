import { createRequire } from "node:module";
const { chromium } = createRequire("/home/user/bagaschool/")("playwright");
import assert from "node:assert/strict";
const SHOTS = process.env.SHOTS || "/tmp/shots";
let ok = 0; const t = async (nom, f) => { await f(); ok++; console.log("ok -", nom); };
const b = await chromium.launch(); const errs = [];
const els = ["Léa","Noah","Inès","Adam","Jade","Lucas","Zoé","Malo"].map((p,i)=>({ id:"e"+i, prenom:p, niveau:"GS" }));
async function prep(p) {
  await p.goto("http://localhost:8765/index.html#/accueil");
  await p.waitForTimeout(800);
  await p.evaluate(async (els) => {
    const db = await new Promise((ok) => { const r = indexedDB.open("bagaschool", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onsuccess = () => ok(r.result); });
    const put = (k, v) => new Promise((ok) => { const tx = db.transaction("kv", "readwrite"); tx.objectStore("kv").put(v, k); tx.oncomplete = ok; });
    await put("reglages", { niveaux: ["GS"], jours: ["Lundi","Mardi","Jeudi","Vendredi"], classes: [{ id: "c1", nom: "GS" }], _onboard: true, onboardingFait: true });
    await put("eleves", els);
  }, els);
}
try {
  for (const [nom, vp, mobile] of [["pc", { width: 1280, height: 860 }, false], ["tel", { width: 390, height: 844 }, true]]) {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 2, isMobile: mobile, hasTouch: mobile });
    await ctx.route(/supabase\.co/, (r) => r.abort());
    const p = await ctx.newPage(); p.on("pageerror", (e) => errs.push(nom + ": " + e.message)); p.on("dialog", (d) => d.accept());
    await prep(p);
    await p.goto("http://localhost:8765/index.html#/classe/e0/carnet"); await p.reload();
    await t(`${nom} : onglet Carnet, partie Parler`, async () => {
      await p.waitForSelector(".cm-page .cm-it", { timeout: 15000 });
      assert.ok(await p.$('.tabs a[href="#/classe/e0/carnet"].on'));
      await p.click('[data-k="parler-comprendre:0:0"]'); await p.click('[data-k="parler-comprendre:1:0"]'); await p.click('[data-k="parler-comprendre:0:1"]');
      await p.click('[data-k="parler-comptines"]');
      assert.equal(await p.$$eval(".cm-cel.on, .cm-it.on", (l) => l.length), 4);
      const e = await p.evaluate(async () => { const db = await new Promise((ok) => { const r = indexedDB.open("bagaschool", 1); r.onsuccess = () => ok(r.result); }); return new Promise((ok) => { const q = db.transaction("kv").objectStore("kv").get("eleves"); q.onsuccess = () => ok(q.result); }); });
      assert.ok(e[0].carnet.v["parler-comptines"].d);
      await p.screenshot({ path: `${SHOTS}/${nom}-1-parler.png`, fullPage: nom === "pc" });
    });
    await t(`${nom} : remarque sur une réussite`, async () => {
      await p.click('[data-k="parler-comptines"]');
      await p.fill("#cmF textarea", "Toute la comptine des lapins, seule.");
      await p.click("#cmF .primary");
      await p.waitForSelector('[data-k="parler-comptines"] .cm-d .pi');
    });
    await t(`${nom} : nombres (comptine, collections) et lettres`, async () => {
      await p.click('[data-sec="nombres"]');
      await p.click('[data-comptine="12"]');
      for (const k of ["nb-collections:0:0","nb-collections:0:1","nb-collections:2:0","nb-rang:0:0"]) await p.click(`[data-k="${k}"]`);
      await p.screenshot({ path: `${SHOTS}/${nom}-2-nombres.png`, fullPage: nom === "pc" });
      await p.click('[data-sec="lire"]');
      for (const L of "LEAOI") await p.click(`[data-k="lettre:${L}:nom"]`);
      await p.click(`[data-k="lettre:A:son"]`); await p.click('[data-k="lire-prenom-reconnaitre:0:0"]'); await p.click('[data-k="lire-prenom-ecrire"]');
      await p.screenshot({ path: `${SHOTS}/${nom}-3-lire.png`, fullPage: nom === "pc" });
    });
    await t(`${nom} : Je sais… propre à l'élève + trace`, async () => {
      await p.click('[data-sec="deplace"]');
      await p.click('[data-perso="deplace"]');
      await p.fill("#cmP input", "Je sais attraper un ballon à deux mains.");
      await p.click("#cmP .primary");
      await p.waitForSelector(".cm-perso .cm-it.on");
      await p.click('[data-trace=""]');
      await p.fill("#cmT textarea", "Parcours de motricité : a franchi la poutre sans aide.");
      await p.setInputFiles("#cmT input[type=file]", "/home/user/bagaschool/img/anglais/ia/actions-run.webp");
      await p.click("#cmT .primary");
      await p.waitForSelector(".cm-trace img[src^=blob]", { timeout: 8000 });
      await p.evaluate(() => document.querySelector(".cm-traces-g").scrollIntoView({ block: "end" })); await p.screenshot({ path: `${SHOTS}/${nom}-4-deplace.png` });
    });
    await t(`${nom} : synthèse de fin de GS`, async () => {
      await p.click('[data-sec="synthese"]');
      await p.click('[data-sv="s-voc|3"]'); await p.click('[data-sv="s-syntaxe|2"]'); await p.click('[data-sv="s-phono|1"]');
      await p.fill('[data-obs="langage"]', "Raconte avec plaisir, vocabulaire riche.");
      assert.equal(await p.$$eval(".cm-sv.on", (l) => l.length), 3);
      await p.screenshot({ path: `${SHOTS}/${nom}-5-synthese.png`, fullPage: false });
    });
    await t(`${nom} : vue classe, cocher des prénoms`, async () => {
      await p.goto("http://localhost:8765/index.html#/carnet");
      await p.click('[data-sec="parler"]');
      await p.waitForSelector(".cm-cl-els button");
      await p.click('[data-el="e1"][data-ck="parler-comptines"]'); await p.click('[data-el="e3"][data-ck="parler-comptines"]');
      assert.equal(await p.$$eval('[data-ck="parler-comptines"].on', (l) => l.length), 3);
      await p.screenshot({ path: `${SHOTS}/${nom}-6-classe.png`, fullPage: false });
    });
    await t(`${nom} : modifier le carnet de la classe`, async () => {
      await p.click("#cmEdit");
      await p.fill('[data-txt="parler-comptines"]', "Je dis des comptines et des poésies.");
      await p.dispatchEvent('[data-txt="parler-comptines"]', "change");
      await p.click('[data-cache="parler-comprendre"]');
      await p.click('[data-ajout="0"]');
      await p.fill('[data-txt^="a-"]', "Je sais raconter ce que j'ai fait le week-end.");
      await p.dispatchEvent('[data-txt^="a-"]', "change");
      await p.screenshot({ path: `${SHOTS}/${nom}-7-modifier.png`, fullPage: false });
      await p.click("#cmEdit");
      const txt = await p.$eval(".cm-classe", (e) => e.innerText);
      assert.match(txt, /comptines et des poésies/); assert.match(txt, /week-end/); assert.doesNotMatch(txt, /situations de tous les jours/);
    });
    if (nom === "pc") await t("pc : impression avec photo et synthèse", async () => {
      await p.goto("http://localhost:8765/index.html#/classe/e0/carnet");
      await p.waitForSelector("#cmImp"); await p.click("#cmImp");
      await p.waitForSelector(".imp-apercu .page", { timeout: 10000 });
      await p.waitForTimeout(800);
      const n = await p.$$eval(".imp-apercu .page", (l) => l.length);
      assert.ok(n >= 3, "pages " + n);
      assert.ok(await p.$(".imp-apercu .cm-itr img[src^='data:']"));
      assert.match(await p.$eval(".imp-apercu", (e) => e.innerText), /poésies/);
      await p.screenshot({ path: `${SHOTS}/${nom}-8-imprimer.png` });
      await p.click(".modal [data-close]");
    });
    if (nom === "pc") await t("pc : menu Mes élèves a Carnet de suivi, crédits", async () => {
      await p.goto("http://localhost:8765/index.html#/credits");
      await p.waitForSelector(".credits-page");
      assert.match(await p.$eval(".credits-page", (e) => e.innerText), /Loir-et-Cher/);
      await p.goto("http://localhost:8765/index.html#/classe"); await p.waitForSelector(".pupils"); assert.ok(await p.$(`a[href="#/carnet"]`));
    });
    await ctx.close();
  }
  // classe élémentaire : pas d'onglet ni de page
  await t("classe CM1 : pas de carnet", async () => {
    const ctx = await b.newContext(); await ctx.route(/supabase\.co/, (r) => r.abort());
    const p = await ctx.newPage(); p.on("pageerror", (e) => errs.push("cm1: " + e.message));
    await p.goto("http://localhost:8765/index.html#/accueil"); await p.waitForTimeout(800);
    await p.evaluate(async () => { const db = await new Promise((ok) => { const r = indexedDB.open("bagaschool", 1); r.onsuccess = () => ok(r.result); });
      const put = (k, v) => new Promise((ok) => { const tx = db.transaction("kv", "readwrite"); tx.objectStore("kv").put(v, k); tx.oncomplete = ok; });
      await put("reglages", { niveaux: ["CM1"], classes: [{ id: "c1", nom: "CM1" }] }); await put("eleves", [{ id: "x", prenom: "Tom" }]); });
    await p.goto("http://localhost:8765/index.html#/classe/x"); await p.reload(); await p.waitForSelector(".tabs");
    assert.equal(await p.$('a[href="#/classe/x/carnet"]'), null);
    assert.equal(await p.$('a[href="#/carnet"]'), null);
    await ctx.close();
  });
} finally { await b.close(); }
console.log(errs.length ? "ERREURS:\n" + errs.join("\n") : "pas d'erreur JS"); console.log(ok, "tests ok");
if (errs.length) process.exit(1);
