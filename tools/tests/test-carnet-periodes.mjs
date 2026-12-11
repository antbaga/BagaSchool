// Carnet de suivi maternelle par période (v0.251) : cases P1 à P5, cycle réussi / en cours / vide, vue classe, impression.
import { createRequire } from "node:module";
const { chromium } = createRequire("/home/user/bagaschool/")("playwright");
import assert from "node:assert/strict";
const SHOTS = process.env.SHOTS || "/tmp/shots";
let ok = 0; const t = async (nom, f) => { await f(); ok++; console.log("ok -", nom); };
const b = await chromium.launch(); const errs = [];
const els = ["Aaron", "Lina", "Noé", "Inès"].map((p, i) => ({ id: "e" + i, prenom: p, niveau: "MS" }));
const lireEleves = (p) => p.evaluate(async () => { const db = await new Promise((ok) => { const r = indexedDB.open("bagaschool", 1); r.onsuccess = () => ok(r.result); }); return new Promise((ok) => { const q = db.transaction("kv").objectStore("kv").get("eleves"); q.onsuccess = () => ok(q.result); }); });
try {
  for (const [nom, vp, mobile] of [["pc", { width: 1440, height: 900 }, false], ["tel", { width: 390, height: 844 }, true]]) {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile });
    await ctx.route(/supabase\.co/, (r) => r.abort());
    const p = await ctx.newPage(); p.on("pageerror", (e) => errs.push(nom + ": " + e.message)); p.on("dialog", (d) => d.accept());
    await p.clock.setFixedTime(new Date("2026-12-11T09:00:00"));
    await p.goto("http://localhost:8765/index.html#/accueil"); await p.waitForTimeout(800);
    await p.evaluate(async (els) => {
      const db = await new Promise((ok) => { const r = indexedDB.open("bagaschool", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onsuccess = () => ok(r.result); });
      const put = (k, v) => new Promise((ok) => { const tx = db.transaction("kv", "readwrite"); tx.objectStore("kv").put(v, k); tx.oncomplete = ok; });
      els[0].carnet = { v: { "ecr-envie": { d: "2026-10-05" } } }; // réussite déjà notée en octobre : P1
      await put("reglages", { niveaux: ["MS"], zone: "B", jours: ["Lundi", "Mardi", "Jeudi", "Vendredi"], classes: [{ id: "c1", nom: "MS" }], _onboard: true, onboardingFait: true });
      await put("eleves", els);
    }, els);
    await p.evaluate(() => sessionStorage.setItem("bagaschool-carnet-sec", "ecrire"));
    await p.goto("http://localhost:8765/index.html#/classe/e0/carnet"); await p.reload();
    await t(`${nom} : colonnes P1 à P5, ancienne coche rangée en P1`, async () => {
      await p.waitForSelector(".cm-pl", { timeout: 15000 });
      assert.equal(await p.$eval('[data-kp="ecr-envie|1"]', (x) => x.className.includes("ok")), true);
      assert.equal(await p.$eval('[data-kp="ecr-envie|2"]', (x) => x.className.includes("acq")), true);
      assert.equal(await p.$eval('[data-kp="ecr-envie|3"]', (x) => x.className.includes("fut")), true);
    });
    await t(`${nom} : en cours en P1, réussi en P2`, async () => {
      await p.click('[data-kp="ecr-formes|1"]'); await p.click('[data-kp="ecr-formes|1"]'); // réussi puis en cours
      await p.click('[data-kp="ecr-formes|2"]');
      await p.click('[data-kp="ecr-combiner|2"]'); await p.click('[data-kp="ecr-combiner|2"]'); // en cours en P2
      await p.click('[data-kp="ecr-copier|2"]');
      const e = (await lireEleves(p))[0].carnet;
      assert.deepEqual(e.enc["ecr-formes"], [1]); assert.equal(e.v["ecr-formes"].d, "2026-12-11"); assert.equal(e.v["ecr-formes"].p, undefined);
      assert.deepEqual(e.enc["ecr-combiner"], [2]); assert.equal(e.v["ecr-combiner"], undefined);
      await p.click('[data-kp="ecr-combiner|2"]'); // troisième clic : vide
      assert.equal((await lireEleves(p))[0].carnet.enc["ecr-combiner"], undefined);
      await p.click('[data-kp="ecr-tenue|1"]');
      assert.equal((await lireEleves(p))[0].carnet.v["ecr-tenue"].p, 1);
      await p.screenshot({ path: `${SHOTS}/carnet-p-${nom}-1-eleve.png`, fullPage: nom === "pc" });
    });
    await t(`${nom} : vue classe, cocher pour P1`, async () => {
      await p.goto("http://localhost:8765/index.html#/carnet");
      await p.click('[data-sec="ecrire"]'); await p.waitForSelector(".cm-cl-els button");
      await p.click('[data-perc="1"]');
      await p.click('[data-el="e1"][data-ck="ecr-formes"]');
      assert.equal((await lireEleves(p))[1].carnet.v["ecr-formes"].p, 1);
      assert.match(await p.$eval('[data-el="e0"][data-ck="ecr-formes"]', (x) => x.textContent), /P2/);
      await p.screenshot({ path: `${SHOTS}/carnet-p-${nom}-2-classe.png` });
    });
    await ctx.close();
  }
  assert.deepEqual(errs, []);
  console.log(`\n${ok} vérifications OK`);
} finally { await b.close(); }
