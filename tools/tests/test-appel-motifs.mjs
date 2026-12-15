// v0.253 : appel matin/après-midi, motif d'absence + justifiée, décharges, bilan du mois (demi-journées, retards, décharges, sans cantine).
// Serveur : python3 -m http.server 8765 à la racine.
import { createRequire } from "node:module";
const { chromium } = createRequire("/home/user/bagaschool/")("playwright");
import assert from "node:assert/strict";
const SHOTS = process.env.SHOTS || "/tmp/shots";
let ok = 0; const t = async (nom, f) => { await f(); ok++; console.log("ok -", nom); };
const b = await chromium.launch(); const errs = [];
const N = ["Léa", "Noah", "Inès", "Adam", "Jade", "Malo", "Lina", "Sacha", "Zoé", "Timéo", "Rose", "Nathan"];
const kv = (p, k) => p.evaluate(async (k) => { const db = await import("/js/db.js"); return db.get(k); }, k);
const D = "2026-12-08", D2 = "2026-12-09";
try {
  for (const [nom, vp, mobile, sombre] of [["pc", { width: 1280, height: 860 }, false, false], ["tel", { width: 390, height: 844 }, true, false], ["pc-sombre", { width: 1280, height: 860 }, false, true]]) {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 2, isMobile: mobile, hasTouch: mobile, colorScheme: sombre ? "dark" : "light" });
    await ctx.route(/supabase\.co/, (r) => r.abort());
    const p = await ctx.newPage(); p.on("pageerror", (e) => errs.push(nom + ": " + e.message)); p.on("dialog", (d) => d.accept());
    await p.goto("http://localhost:8765/index.html#/accueil"); await p.waitForTimeout(700);
    await p.evaluate(async ([N, D2, sombre]) => { const db = await import("/js/db.js"); await db.set("reglages", { _introVue: true, _demarrageMasque: true, niveaux: ["CE2"], ...(sombre ? { theme: "sombre" } : {}) }); await db.set("eleves", N.map((x, i) => ({ id: "e" + i, prenom: x, niveau: "CE2" })));
      // un jour déjà saisi « à l'ancienne » (sans motifs ni décharges) : doit continuer à compter
      await db.set("appel", { [D2]: { matin: { e0: "A", e2: "R" }, aprem: { e0: "A" }, cantine: { e1: true } } }); await db.set("_historique", null); }, [N, D2, sombre]);
    await p.goto(`http://localhost:8765/index.html#/appel/${D}`); await p.reload();
    const tap = (sel, o) => (mobile ? p.tap(sel, o) : p.click(sel, o));
    await t(`${nom} : appel du matin et de l'après-midi séparés`, async () => {
      await p.waitForSelector(".appel-grid");
      await tap('[data-demi="matin"]');
      await tap('[data-e="e0"]'); // Léa absente le matin
      await tap('[data-e="e1"]'); await tap('[data-e="e1"]'); // Noah en retard le matin
      await tap('[data-demi="aprem"]');
      await tap('[data-e="e0"]'); // Léa absente l'après-midi
      const a = (await kv(p, "appel"))[D];
      assert.deepEqual(a.matin, { e0: "A", e1: "R" }); assert.deepEqual(a.aprem, { e0: "A" });
      assert.equal(await p.$$eval(".appel-motifs .appel-ligne", (l) => l.length), 2);
      assert.match(await p.$eval(".appel-motifs", (e) => e.innerText), /absent toute la journée/);
    });
    await t(`${nom} : motif + justifiée`, async () => {
      await tap('[data-mo="e0"]'); await p.waitForSelector("#fmo");
      await tap('#moSeg [data-m="Maladie"]'); await tap('#moJ [data-j="1"]');
      await p.fill('#fmo [name="note"]', "certificat médical");
      await p.screenshot({ path: `${SHOTS}/${nom}-appel-motif.png` });
      await tap("#fmo .primary");
      await p.waitForSelector(".appel-motif.j");
      assert.deepEqual((await kv(p, "appel"))[D].motifs.e0, { motif: "Maladie", note: "certificat médical", justifie: true });
      await tap('[data-mo="e1"]'); await tap('#moSeg [data-m="Autre"]'); await tap("#fmo .primary");
      assert.deepEqual((await kv(p, "appel"))[D].motifs.e1, { motif: "Autre" });
    });
    await t(`${nom} : décharge`, async () => {
      await tap('.toolbar [data-dch=""]'); await p.waitForSelector("#fdch");
      await p.selectOption('#fdch [name="eleve"]', "e3"); await p.fill('#fdch [name="heure"]', "14:30");
      await p.fill('#fdch [name="par"]', "sa mère");
      await p.screenshot({ path: `${SHOTS}/${nom}-appel-decharge.png` });
      await tap("#fdch .primary");
      await p.waitForSelector('.appel-motifs [data-dch]');
      const dch = (await kv(p, "appel"))[D].decharges; assert.equal(dch.length, 1);
      assert.equal(dch[0].eleve, "e3"); assert.equal(dch[0].heure, "14:30"); assert.equal(dch[0].par, "sa mère"); assert.ok(!("motif" in dch[0]));
      await p.screenshot({ path: `${SHOTS}/${nom}-appel-jour.png`, fullPage: true });
      // modifier puis supprimer une deuxième
      await tap('.toolbar [data-dch=""]'); await p.selectOption('#fdch [name="eleve"]', "e4"); await p.fill('#fdch [name="par"]', "son père"); await tap("#fdch .primary");
      assert.equal((await kv(p, "appel"))[D].decharges.length, 2);
      const id2 = (await kv(p, "appel"))[D].decharges[1].id;
      await tap(`.appel-motifs [data-dch="${id2}"]`); await tap("#dchSup");
      assert.equal((await kv(p, "appel"))[D].decharges.length, 1);
    });
    await t(`${nom} : bilan du mois`, async () => {
      await p.evaluate(() => (location.hash = "#/appel/bilan")); await p.waitForSelector("#mo");
      await p.fill("#mo", "2026-12"); await p.$eval("#mo", (e) => e.dispatchEvent(new Event("change")));
      const head = await p.$$eval(".sheet thead th", (l) => l.map((x) => x.innerText));
      assert.deepEqual(head, ["Élève", "Demi-journées d'absence", "Dont justifiées", "Retards", "Décharges"]);
      const row = async (i) => p.$$eval(`.sheet tbody tr:nth-child(${i}) td`, (l) => l.map((x) => x.innerText));
      assert.deepEqual(await row(1), ["Léa", "4", "2", "0", ""]); // 2 justifiées le 8, 2 sans motif le 9
      assert.deepEqual(await row(2), ["Noah", "0", "", "1", ""]); // cantine non comptée
      assert.deepEqual(await row(3), ["Inès", "0", "", "1", ""]);
      assert.deepEqual(await row(4), ["Adam", "0", "", "0", "1"]);
      const det = await p.$eval(".appel-detail", (e) => e.innerText);
      assert.match(det, /Maladie : certificat médical \(justifié\)/); assert.match(det, /motif non noté/); assert.match(det, /récupéré\(e\) à 14:30 par sa mère/);
      assert.doesNotMatch(await p.$eval(".sheet", (e) => e.innerText), /cantine/i);
      await p.screenshot({ path: `${SHOTS}/${nom}-appel-bilan.png`, fullPage: true });
    });
    if (nom === "pc") await t(`${nom} : impression du bilan`, async () => {
      await tap('[data-imprimer="appelBilan"]');
      await p.waitForSelector(".imp-apercu .page", { timeout: 10000 });
      const txt = await p.$eval(".imp-apercu", (e) => e.innerText);
      assert.match(txt, /Dont justifiées/); assert.match(txt, /Décharges/); assert.doesNotMatch(txt, /cantine/i); assert.match(txt, /sa mère/);
      await p.screenshot({ path: `${SHOTS}/${nom}-appel-bilan-impression.png` });
    });
    await ctx.close();
  }
  assert.deepEqual(errs, []);
  console.log(`${ok} tests ok`);
} finally { await b.close(); }
