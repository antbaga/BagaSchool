// Calendrier de l'avent (v0.251) : règles d'ouverture, contenu complet, ouverture d'une case, PC et téléphone.
// Serveur statique sur localhost:8765 à la racine du dépôt. SHOTS=dossier des captures.
import { createRequire } from "node:module";
const { chromium } = createRequire("/home/user/bagaschool/")("playwright");
import assert from "node:assert/strict";
const SHOTS = process.env.SHOTS || "/tmp/shots";
let ok = 0; const t = async (nom, f) => { await f(); ok++; console.log("ok -", nom); };
const b = await chromium.launch(); const errs = [];
async function prep(p) {
  await p.goto("http://localhost:8765/index.html#/accueil");
  await p.waitForTimeout(800);
  await p.evaluate(async () => {
    const db = await new Promise((ok) => { const r = indexedDB.open("bagaschool", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onsuccess = () => ok(r.result); });
    const put = (k, v) => new Promise((ok) => { const tx = db.transaction("kv", "readwrite"); tx.objectStore("kv").put(v, k); tx.oncomplete = ok; });
    await put("reglages", { niveaux: ["CE1"], jours: ["Lundi", "Mardi", "Jeudi", "Vendredi"], _onboard: true, onboardingFait: true });
  });
}
try {
  const ctx0 = await b.newContext(); const p0 = await ctx0.newPage();
  await p0.goto("http://localhost:8765/index.html#/accueil");
  await t("règles d'ouverture et contenu", async () => {
    const r = await p0.evaluate(async () => {
      const m = await import("/js/avent.js"), d = await import("/js/data/avent.js");
      const e = (s) => m.etatAvent(new Date(s + "T09:00:00"));
      const tailles = Object.fromEntries(Object.entries(d.ACTIVITES_AVENT).map(([k, l]) => [k, l.length]));
      const champs = Object.values(d.ACTIVITES_AVENT).flat().every((a) => a.d && a.t && a.e && (!a.v || a.v.every(([im, n]) => im && n > 0)));
      const imgs = [...new Set([...d.IMAGES_AVENT, ...Object.values(d.ACTIVITES_AVENT).flat().flatMap((a) => (a.v ?? []).map(([im]) => im))])];
      const manquantes = [];
      for (const im of imgs) { const rep = await fetch(`/img/anglais/ia/${im}.webp`); if (!rep.ok) manquantes.push(im); }
      return { dernier: m.dernierJourClasse(2026), d11: e("2026-12-11"), d18: e("2026-12-18"), d17: e("2026-12-17"), nov: e("2026-11-20"), ordre: [...m.ORDRE_AVENT].sort((a, b) => a - b).join(), tailles, champs, manquantes, nImg: d.IMAGES_AVENT.length };
    });
    assert.equal(r.dernier, "2026-12-18");
    assert.deepEqual(r.d11, { annee: 2026, jour: 11, tout: false });
    assert.equal(r.d17.tout, false); assert.equal(r.d18.tout, true); assert.equal(r.nov.tout, true);
    assert.equal(r.ordre, Array.from({ length: 24 }, (_, i) => i + 1).join());
    assert.deepEqual(Object.values(r.tailles), [24, 24, 24, 24, 24, 24]);
    assert.ok(r.champs); assert.deepEqual(r.manquantes, []); assert.equal(r.nImg, 24);
  });
  await ctx0.close();

  for (const [nom, vp, mobile] of [["pc", { width: 1600, height: 900 }, false], ["tel", { width: 390, height: 844 }, true]]) {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile });
    await ctx.route(/supabase\.co/, (r) => r.abort());
    const p = await ctx.newPage(); p.on("pageerror", (e) => errs.push(nom + ": " + e.message)); p.on("dialog", (d) => d.accept());
    await p.clock.setFixedTime(new Date("2026-12-11T09:00:00"));
    await prep(p);
    await p.goto("http://localhost:8765/index.html#/outils/avent"); await p.reload();
    await t(`${nom} : calendrier du 11 décembre`, async () => {
      await p.waitForSelector(".av-cal .av-porte", { timeout: 15000 });
      assert.equal(await p.$$eval(".av-porte", (l) => l.length), 24);
      assert.equal(await p.$eval(".av-auj", (x) => x.dataset.n), "11");
      assert.equal(await p.$$eval(".av-plus-tard", (l) => l.length), 13);
      await p.screenshot({ path: `${SHOTS}/avent-${nom}-1-calendrier.png` });
    });
    await t(`${nom} : une case future ne s'ouvre pas`, async () => {
      await p.click('.av-porte[data-n="15"]'); await p.waitForTimeout(500);
      assert.equal(await p.$(".av-fen"), null);
    });
    await t(`${nom} : ouvrir la case du jour, indice, réponse`, async () => {
      await p.click('.av-porte[data-n="11"]');
      await p.waitForSelector(".av-fen");
      await p.waitForTimeout(700);
      await p.screenshot({ path: `${SHOTS}/avent-${nom}-2-case.png` });
      if (await p.$('[data-a="rep"]')) { await p.click('[data-a="rep"]'); await p.waitForSelector(".av-rep"); }
      await p.click('.av-fermer');
      assert.equal(await p.$(".av-fen"), null);
      assert.ok(await p.$('.av-porte.av-ouv[data-n="11"]'));
    });
    await t(`${nom} : niveaux et images de chaque niveau`, async () => {
      for (const [k] of [["psms"], ["gs"], ["cp"], ["ce1"], ["ce2"], ["cm"]]) {
        await p.click(`[data-niv="${k}"]`);
        for (const n of [2, 4, 12, 15, 21]) {
          if (!(await p.$('[data-a="libre"].on'))) await p.click('[data-a="libre"]');
          await p.click(`.av-porte[data-n="${n}"]`); await p.waitForSelector(".av-fen");
          const deborde = await p.$eval(".av-fen", (f) => f.scrollHeight > f.clientHeight + 2);
          if (deborde) console.log("  (défilement)", nom, k, n);
          if (k === "psms" && n === 15) await p.screenshot({ path: `${SHOTS}/avent-${nom}-3-psms-ours.png` });
          if (k === "cm" && n === 2) await p.screenshot({ path: `${SHOTS}/avent-${nom}-4-cm.png` });
          await p.keyboard.press("Escape");
        }
      }
      // remettre les cases à l'état du 11 (refermer)
      await p.click('[data-a="refermer"]');
      assert.equal(await p.$$eval(".av-ouv", (l) => l.length), 0);
    });
    await ctx.close();
  }
  // 18 décembre : toutes les cases s'ouvrent
  const ctx = await b.newContext({ viewport: { width: 1600, height: 900 } }); const p = await ctx.newPage(); p.on("pageerror", (e) => errs.push("18: " + e.message));
  await p.clock.setFixedTime(new Date("2026-12-18T09:00:00"));
  await prep(p); await p.goto("http://localhost:8765/index.html#/outils/avent"); await p.reload();
  await t("18 décembre : plus aucune case verrouillée", async () => {
    await p.waitForSelector(".av-porte");
    assert.equal(await p.$$eval(".av-plus-tard", (l) => l.length), 0);
    await p.click('.av-porte[data-n="24"]'); await p.waitForSelector(".av-fen");
  });
  await ctx.close();
  assert.deepEqual(errs, []);
  console.log(`\n${ok} vérifications OK`);
} finally { await b.close(); }
