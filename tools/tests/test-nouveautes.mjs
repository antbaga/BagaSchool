// v0.256 : nouveautés depuis la dernière visite, en bas du tableau de bord.
// Lancer un serveur sur le dossier du dépôt : python3 -m http.server 8765
import { createRequire } from "node:module";
const { chromium } = createRequire("/home/user/bagaschool/")("playwright");
import assert from "node:assert/strict";
const SHOTS = process.env.SHOTS || "/tmp/shots";
const URL0 = "http://localhost:8765/index.html";
let ok = 0; const errs = [];
const t = async (nom, f) => { await f(); ok++; console.log("ok -", nom); };
const DONNEES = { reglages: { niveaux: ["CE1"], jours: ["Lundi", "Mardi", "Jeudi", "Vendredi"], _onboard: true, onboardingFait: true, _introVue: true },
  edt: [{ id: "s1", jour: "Jeudi", debut: "08:30", fin: "09:30", discipline: "Français" }] };

const b = await chromium.launch();
try {
  for (const [nom, vp, mobile] of [["pc", { width: 1600, height: 1000 }, false], ["tel", { width: 390, height: 844 }, true]]) {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile });
    await ctx.route(/supabase\.co/, (r) => r.abort());
    const p = await ctx.newPage(); p.on("pageerror", (e) => errs.push(nom + ": " + e.message));
    await p.clock.setFixedTime(new Date("2026-12-17T08:40:00"));
    const remplir = (D) => p.evaluate(async (D) => {
      const db = await new Promise((ok) => { const r = indexedDB.open("bagaschool", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onsuccess = () => ok(r.result); });
      const put = (k, v) => new Promise((ok) => { const tx = db.transaction("kv", "readwrite"); tx.objectStore("kv").put(v, k); tx.oncomplete = ok; });
      for (const [k, v] of Object.entries(D)) await put(k, v);
      localStorage.setItem("bagaschool-mt-visite", "1");
    }, D);
    const version = await (async () => { await p.goto(URL0 + "#/accueil"); await p.waitForTimeout(900); return p.evaluate(() => import("./js/app.js").then((m) => m.VERSION)); })();

    await t(`${nom} : installation neuve, rien n'est montré`, async () => {
      assert.equal(await p.evaluate(() => localStorage.getItem("bagaschool-version-vue")), version);
      assert.equal(await p.$(".tb-nouveautes"), null);
    });

    await t(`${nom} : appareil déjà utilisé, nouveautés depuis la v0.247`, async () => {
      await remplir(DONNEES); await p.evaluate(() => { localStorage.removeItem("bagaschool-version-vue"); localStorage.removeItem("bagaschool-nouveautes-depuis"); });
      await p.goto(URL0 + "#/accueil"); await p.reload();
      await p.waitForSelector(".tb-nouveautes");
      assert.equal(await p.evaluate(() => localStorage.getItem("bagaschool-version-vue")), "0.247");
      const n = await p.$$eval(".tb-nv", (l) => l.length), visibles = await p.$$eval(".tb-nv", (l) => l.filter((x) => x.offsetParent).length);
      assert.ok(n >= 10, "au moins 10 nouveautés"); assert.equal(visibles, 6);
      assert.match(await p.textContent(".tb-nouveautes"), /Cahier au tableau/);
      // la carte est en bas : après la grille
      assert.ok(await p.evaluate(() => document.querySelector(".home-grid").compareDocumentPosition(document.querySelector(".tb-nouveautes")) & Node.DOCUMENT_POSITION_FOLLOWING));
      assert.equal(await p.$$eval(".tb-nouveautes svg", (l) => l.length >= 5), true);
      assert.doesNotMatch(await p.textContent(".tb-nouveautes"), /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u, "pas d'emoji");
      await p.screenshot({ path: `${SHOTS}/nouveautes-${nom}-1.png`, fullPage: true });
      await p.click("#nvTout");
      assert.equal(await p.$$eval(".tb-nv", (l) => l.filter((x) => x.offsetParent).length), n);
      await p.locator(".tb-nouveautes").screenshot({ path: `${SHOTS}/nouveautes-${nom}-2-tout.png` });
    });

    await t(`${nom} : un lien ouvre la page`, async () => {
      await p.click('.tb-nv[href="#/plan"]'); await p.waitForTimeout(400);
      assert.equal(await p.evaluate(() => location.hash), "#/plan");
      await p.goto(URL0 + "#/accueil"); await p.waitForSelector(".tb-nouveautes");
    });

    await t(`${nom} : Vu masque et retient la version`, async () => {
      await p.click("#nvVu");
      assert.equal(await p.$(".tb-nouveautes"), null);
      assert.equal(await p.evaluate(() => localStorage.getItem("bagaschool-version-vue")), version);
      await p.reload(); await p.waitForTimeout(900);
      assert.equal(await p.$(".tb-nouveautes"), null);
    });

    await t(`${nom} : seulement ce qui est plus récent que la version vue`, async () => {
      await p.evaluate(() => localStorage.setItem("bagaschool-version-vue", "0.254"));
      await p.reload(); await p.waitForSelector(".tb-nouveautes");
      const txt = await p.textContent(".tb-nouveautes");
      assert.match(txt, /Cahier au tableau/); assert.doesNotMatch(txt, /Plan de classe|Ateliers : un seul passage/);
      assert.equal(await p.$("#nvTout"), null);
    });

    await t(`${nom} : disparaît seule après 14 jours`, async () => {
      await p.evaluate(() => localStorage.setItem("bagaschool-nouveautes-depuis", "2026-12-02"));
      await p.reload(); await p.waitForTimeout(900);
      assert.equal(await p.$(".tb-nouveautes"), null);
      assert.equal(await p.evaluate(() => localStorage.getItem("bagaschool-version-vue")), version);
    });
    await ctx.close();
  }
  assert.deepEqual(errs, []);
  console.log(`\n${ok} tests ok`);
} finally { await b.close(); }
