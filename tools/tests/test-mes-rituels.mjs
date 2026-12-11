// Mes rituels (v0.251) : liste par jour dans Rituels du matin, lancement depuis Aujourd'hui, enchaînement, avent en décembre.
import { createRequire } from "node:module";
const { chromium } = createRequire("/home/user/bagaschool/")("playwright");
import assert from "node:assert/strict";
const SHOTS = process.env.SHOTS || "/tmp/shots";
let ok = 0; let P; const t = async (nom, f) => { try { await f(); } catch (e) { console.log("ERRS", errs, P && (await P.evaluate(() => location.hash + " " + document.body.innerText.slice(0, 400)))); throw e; } ok++; console.log("ok -", nom); };
const b = await chromium.launch(); const errs = [];
try {
  for (const [nom, vp, mobile] of [["pc", { width: 1600, height: 900 }, false], ["tel", { width: 390, height: 844 }, true]]) {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile });
    await ctx.route(/supabase\.co/, (r) => r.abort());
    const p = await ctx.newPage(); P = p; p.on("pageerror", (e) => errs.push(nom + ": " + e.message)); p.on("dialog", (d) => d.accept());
    await p.clock.setFixedTime(new Date("2026-12-10T08:20:00")); // un jeudi
    await p.goto("http://localhost:8765/index.html#/accueil"); await p.waitForTimeout(800);
    await p.evaluate(async () => {
      const db = await new Promise((ok) => { const r = indexedDB.open("bagaschool", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onsuccess = () => ok(r.result); });
      const put = (k, v) => new Promise((ok) => { const tx = db.transaction("kv", "readwrite"); tx.objectStore("kv").put(v, k); tx.oncomplete = ok; });
      await put("reglages", { niveaux: ["CE1"], jours: ["Lundi", "Mardi", "Jeudi", "Vendredi"], _onboard: true, onboardingFait: true, _introVue: true });
      localStorage.setItem("bagaschool-rituel-onglet", "mes");
    });
    await p.goto("http://localhost:8765/index.html#/outils/rituels"); await p.reload();
    await t(`${nom} : composer les rituels du jeudi`, async () => {
      await p.waitForSelector(".mr", { timeout: 15000 });
      assert.ok(await p.$('[data-mrj="4"].on'));
      await p.click("#mrAjout");
      await p.click('[data-mra="r|date"]'); await p.click('[data-mra="r|nombre"]'); await p.click('[data-mra="o|phrase-jour"]'); await p.click('[data-mra="o|avent"]');
      await p.click('[data-mra="p"]'); await p.fill('#mrPerso [name=titre]', "La météo"); await p.fill('#mrPerso [name=texte]', "Quel temps fait-il ? On regarde par la fenêtre."); await p.click("#mrPerso .primary");
      await p.click("#mrFermer");
      await p.click('[data-mru="4"]'); // la météo passe avant le calendrier
      assert.equal(await p.$$eval(".mr-et", (l) => l.length), 5);
      const cfg = await p.evaluate(() => JSON.parse(localStorage.getItem("bagaschool-mes-rituels")));
      assert.deepEqual(cfg.jours[4].map((e) => e.t + (e.k ?? e.id ?? e.titre)), ["rdate", "rnombre", "ophrase-jour", "pLa météo", "oavent"]);
      await p.screenshot({ path: `${SHOTS}/rituels-${nom}-1-liste.png` });
    });
    await t(`${nom} : lancer depuis Aujourd'hui et enchaîner`, async () => {
      await p.goto("http://localhost:8765/index.html#/accueil");
      await p.waitForSelector("#ritLancer"); await p.click("#ritLancer");
      await p.waitForSelector(".mr-run"); await p.waitForTimeout(400);
      assert.ok(await p.$("#ritCorps .dt-tile, #ritCorps [data-tile]"), "date affichée");
      await p.click('[data-run="next"]'); await p.waitForSelector(".rit-nb");
      await p.screenshot({ path: `${SHOTS}/rituels-${nom}-2-nombre.png` });
      await p.click('[data-run="next"]'); await p.waitForTimeout(400);
      await p.click('[data-run="next"]'); await p.waitForSelector(".mr-perso-v h3");
      await p.click('[data-run="next"]'); await p.waitForSelector(".av-cal");
      await p.screenshot({ path: `${SHOTS}/rituels-${nom}-3-avent.png` });
      await p.click('[data-run="next"]'); // Terminer
      await p.waitForSelector(".mr");
    });
    await ctx.close();
  }
  // hors décembre, le calendrier de l'avent est sauté
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } }); const p = await ctx.newPage(); p.on("pageerror", (e) => errs.push("janv: " + e.message));
  await p.clock.setFixedTime(new Date("2027-01-07T08:20:00"));
  await p.goto("http://localhost:8765/index.html#/accueil"); await p.waitForTimeout(500);
  await t("janvier : avent sauté", async () => {
    const n = await p.evaluate(async () => { const m = await import("/js/rituels.js"); return m.etapesDuJour({ jours: { 4: [{ t: "r", k: "date" }, { t: "o", id: "avent" }] } }, new Date()).length; });
    assert.equal(n, 1);
  });
  await ctx.close();
  assert.deepEqual(errs, []);
  console.log(`\n${ok} vérifications OK`);
} finally { await b.close(); }
