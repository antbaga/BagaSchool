// v0.248 : retour en arrière (Ctrl+Z / Ctrl+Y, boutons, liste, préférences). Serveur : python3 -m http.server 8765 à la racine.
import { createRequire } from "node:module";
const { chromium } = createRequire("/home/user/bagaschool/")("playwright");
import assert from "node:assert/strict";
const SHOTS = process.env.SHOTS || "/tmp/shots";
let ok = 0; const t = async (nom, f) => { await f(); ok++; console.log("ok -", nom); };
const b = await chromium.launch(); const errs = [];
const lireKV = (p, k) => p.evaluate(async (k) => { const db = await new Promise((ok) => { const r = indexedDB.open("bagaschool", 1); r.onsuccess = () => ok(r.result); }); return new Promise((ok) => { const q = db.transaction("kv").objectStore("kv").get(k); q.onsuccess = () => ok(q.result); }); }, k);
async function prep(p) {
  await p.goto("http://localhost:8765/index.html#/accueil");
  await p.waitForTimeout(800);
  await p.evaluate(async () => {
    const db = await new Promise((ok) => { const r = indexedDB.open("bagaschool", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onsuccess = () => ok(r.result); });
    const put = (k, v) => new Promise((ok) => { const tx = db.transaction("kv", "readwrite"); tx.objectStore("kv").put(v, k); tx.oncomplete = ok; });
    await put("reglages", { niveaux: ["CM1"], jours: ["Lundi", "Mardi", "Jeudi", "Vendredi"], _introVue: true, _demarrageMasque: true });
    await put("eleves", ["Léa", "Noah", "Inès"].map((p, i) => ({ id: "e" + i, prenom: p, niveau: "CM1" })));
    await put("fiches", [{ id: "fa", titre: "Les angles", discipline: "Mathématiques", phases: [], competences: [] }, { id: "fb", titre: "Fractions", discipline: "Mathématiques", phases: [], competences: [] }]);
    await put("_historique", null);
  });
}
try {
  for (const [nom, vp, mobile] of [["pc", { width: 1280, height: 860 }, false], ["tel", { width: 390, height: 844 }, true]]) {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 2, isMobile: mobile, hasTouch: mobile });
    await ctx.route(/supabase\.co/, (r) => r.abort());
    const p = await ctx.newPage(); p.on("pageerror", (e) => errs.push(nom + ": " + e.message)); p.on("dialog", (d) => d.accept());
    await prep(p);
    await p.goto("http://localhost:8765/index.html#/fiches/fa"); await p.reload();
    await t(`${nom} : boutons présents, rien à annuler au départ`, async () => {
      await p.waitForSelector("#histAv");
      assert.ok(await p.$eval("#histAv", (x) => x.disabled));
      await p.screenshot({ path: `${SHOTS}/${nom}-hist-0-barre.png` });
    });
    await t(`${nom} : titre modifié puis fiche supprimée`, async () => {
      await p.fill('input[name="titre"]', "Les angles droits"); await p.press('input[name="titre"]', "Tab");
      await p.waitForTimeout(900);
      assert.ok(!(await p.$eval("#histAv", (x) => x.disabled)));
      await p.click("#del"); await p.waitForTimeout(900);
      assert.deepEqual((await lireKV(p, "fiches")).map((f) => f.id), ["fb"]);
    });
    await t(`${nom} : annuler remet la fiche (bouton), puis l'ancien titre`, async () => {
      if (mobile) await p.tap("#histAv"); else { await p.click("body", { position: { x: 600, y: 700 } }).catch(() => {}); await p.keyboard.press("Control+z"); }
      await p.waitForTimeout(400);
      const f = await lireKV(p, "fiches"); assert.equal(f.find((x) => x.id === "fa")?.titre, "Les angles droits");
      if (mobile) await p.tap("#histAv"); else await p.click("#histAv");
      await p.waitForTimeout(400);
      assert.equal((await lireKV(p, "fiches")).find((x) => x.id === "fa").titre, "Les angles");
      await p.screenshot({ path: `${SHOTS}/${nom}-hist-1-annule.png` });
    });
    await t(`${nom} : rétablir`, async () => {
      if (mobile) await p.tap("#histAp"); else await p.keyboard.press("Control+y");
      await p.waitForTimeout(400);
      assert.equal((await lireKV(p, "fiches")).find((x) => x.id === "fa").titre, "Les angles droits");
    });
    await t(`${nom} : Ctrl+Z dans un champ reste celui du champ`, async () => {
      if (mobile) return;
      await p.goto("http://localhost:8765/index.html#/fiches/fb"); await p.waitForSelector('input[name="titre"]');
      await p.click('input[name="titre"]'); await p.keyboard.type(" CM1"); await p.keyboard.press("Control+z");
      await p.waitForTimeout(300);
      assert.equal((await lireKV(p, "fiches")).find((x) => x.id === "fa").titre, "Les angles droits");
      await p.keyboard.press("Tab"); await p.waitForTimeout(800);
    });
    await t(`${nom} : après rechargement, la liste (appui long) et revenir plus loin`, async () => {
      await p.waitForTimeout(1000); await p.reload(); await p.waitForSelector("#histAv:not([disabled])");
      if (mobile) { const r = await p.$eval("#histAv", (x) => { const b = x.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; }); await p.dispatchEvent("#histAv", "pointerdown"); await p.waitForTimeout(700); await p.dispatchEvent("#histAv", "pointerup"); }
      else await p.click("#histAv", { button: "right" });
      await p.waitForSelector(".hist-pop [data-n]");
      const L = await p.$$eval(".hist-pop [data-n] span", (l) => l.map((x) => x.textContent));
      console.log("   liste :", L.join(" | "));
      assert.ok(L.length >= 1);
      await p.screenshot({ path: `${SHOTS}/${nom}-hist-2-liste.png` });
      await p.click(`.hist-pop [data-n="${L.length}"]`); await p.waitForTimeout(500);
      const f = await lireKV(p, "fiches"); assert.equal(f.find((x) => x.id === "fa").titre, "Les angles");
    });
    await t(`${nom} : préférences`, async () => {
      await p.goto("http://localhost:8765/index.html#/preferences"); await p.waitForSelector("#histTaille");
      await p.click('[data-pref="retours"] [data-v="20"]'); await p.waitForTimeout(1100);
      assert.equal((await lireKV(p, "reglages")).prefs.retours, 20);
      assert.match(await p.textContent("#histTaille"), /retour/);
      const s = await p.$("#histTaille"); await s.scrollIntoViewIfNeeded();
      await p.screenshot({ path: `${SHOTS}/${nom}-hist-3-prefs.png` });
      await p.click('[data-pref="garderRetours"] [data-v="non"]'); await p.waitForTimeout(2200);
      assert.equal(await lireKV(p, "_historique"), null);
    });
    await ctx.close();
  }
} finally { await b.close(); }
console.log(`${ok} tests`, errs.length ? "\nERREURS :\n" + errs.join("\n") : "");
if (errs.length) process.exit(1);
