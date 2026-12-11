// Coloriages (v0.252) : données complètes, chaque SVG lisible, fiche De saison, choix d'un dessin, 2 par page, Simples.
// Serveur statique sur localhost:8765 à la racine du dépôt. SHOTS=dossier des captures.
import { createRequire } from "node:module";
const { chromium } = createRequire("/home/user/bagaschool/")("playwright");
import assert from "node:assert/strict";
const SHOTS = process.env.SHOTS || "/tmp/shots";
let ok = 0; const t = async (nom, f) => { await f(); ok++; console.log("ok -", nom); };
const b = await chromium.launch(); const errs = [];
try {
  for (const [nom, vp, mobile] of [["pc", { width: 1600, height: 1000 }, false], ["tel", { width: 390, height: 844 }, true]]) {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile });
    await ctx.route(/supabase\.co/, (r) => r.abort());
    const p = await ctx.newPage(); p.on("pageerror", (e) => errs.push(nom + ": " + e.message));
    await p.clock.setFixedTime(new Date("2026-12-11T10:00:00"));
    await p.goto("http://localhost:8765/index.html#/accueil"); await p.waitForTimeout(800);
    await p.evaluate(async () => {
      const db = await new Promise((ok) => { const r = indexedDB.open("bagaschool", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onsuccess = () => ok(r.result); });
      const put = (k, v) => new Promise((ok) => { const tx = db.transaction("kv", "readwrite"); tx.objectStore("kv").put(v, k); tx.oncomplete = ok; });
      await put("reglages", { niveaux: ["MS"], jours: ["Lundi", "Mardi", "Jeudi", "Vendredi"], _onboard: true, onboardingFait: true, _introVue: true });
    });
    if (nom === "pc") await t("15 thèmes, 150 dessins, tous lisibles", async () => {
      const r = await p.evaluate(async () => {
        const { THEMES_COL, NIVEAU_COL } = await import("/js/data/coloriages.js");
        const ids = THEMES_COL.flatMap((t) => t[2].map((d) => d[0])), mauvais = [];
        await Promise.all(ids.map(async (k) => { const s = await (await fetch(`/img/coloriages/${k}.svg`)).text(); if (!/viewBox="0 0 \d+ \d+"/.test(s) || !/ d="M/.test(s) || !NIVEAU_COL[k]) mauvais.push(k); }));
        return { th: THEMES_COL.length, n: ids.length, uniques: new Set(ids).size, mauvais, niv: [1, 2, 3].map((v) => ids.filter((k) => NIVEAU_COL[k] === v).length) };
      });
      assert.equal(r.th, 15); assert.equal(r.n, 150); assert.equal(r.uniques, 150); assert.deepEqual(r.mauvais, []);
      assert.ok(r.niv.every((x) => x >= 40), "trois niveaux équilibrés " + r.niv);
    });
    await t(`${nom} : De saison en décembre = Noël`, async () => {
      await p.goto("http://localhost:8765/index.html#/imprimer/coloriages"); await p.reload();
      await p.waitForSelector(".xm-page .xm-svg path", { timeout: 15000 });
      const titre = await p.$eval(".xm-titre span", (e) => e.textContent);
      const noel = await p.evaluate(async () => (await import("/js/data/coloriages.js")).THEMES_COL.find((t) => t[0] === "noel")[2].map((d) => d[1].toLowerCase()));
      assert.ok(noel.includes(titre.toLowerCase()), titre);
      await p.screenshot({ path: `${SHOTS}/coloriages-${nom}-1.png` });
    });
    await t(`${nom} : choisir un dessin, 2 par page, 2 feuilles`, async () => {
      await p.selectOption('select[data-k="theme"]', "ferme"); await p.waitForTimeout(300);
      await p.selectOption('select[data-k="dessin"]', "vache"); await p.waitForTimeout(300);
      await p.click('[data-k="format"][data-v="demi"]'); await p.click('[data-k="pages"][data-v="2"]');
      await p.waitForFunction(() => document.querySelectorAll(".xm-page").length === 2 && document.querySelectorAll(".xm-demi .xm-svg path").length === 4, null, { timeout: 15000 });
      assert.deepEqual(await p.$$eval(".xm-titre span", (l) => [...new Set(l.map((e) => e.textContent))]), ["La vache"]);
      await p.screenshot({ path: `${SHOTS}/coloriages-${nom}-2.png` });
    });
    await t(`${nom} : Au hasard + Simples = grandes zones, sans répétition`, async () => {
      await p.selectOption('select[data-k="theme"]', "tout"); await p.waitForTimeout(300);
      await p.click('[data-k="niveau"][data-v="simple"]'); await p.click('[data-k="pages"][data-v="3"]'); await p.waitForTimeout(1200);
      const titres = await p.$$eval(".xm-titre span", (l) => l.map((e) => e.textContent));
      assert.equal(titres.length, 6); assert.equal(new Set(titres).size, 6);
      const r = await p.evaluate(async (ts) => { const { THEMES_COL, NIVEAU_COL } = await import("/js/data/coloriages.js"); const tous = THEMES_COL.flatMap((t) => t[2]); return ts.map((x) => NIVEAU_COL[tous.find((d) => d[1].toLowerCase() === x.toLowerCase())[0]]); }, titres);
      assert.ok(r.every((v) => v === 1), String(r));
    });
    await ctx.close();
  }
  assert.deepEqual(errs, []);
  console.log(`\n${ok} vérifications OK`);
} finally { await b.close(); }
