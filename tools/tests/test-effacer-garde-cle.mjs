// « Tout effacer » ne doit pas emporter la clé du compte (bug v0.203-0.209 : la synchro s'arrêtait sans rien dire).
// Le bloc Synchro n'a plus son propre bouton « Relier » (doublon avec « Relier mon téléphone/ordinateur »).
// Lancer depuis la racine du dépôt : python3 -m http.server 8765 & node tools/tests/test-effacer-garde-cle.mjs
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import assert from "node:assert/strict";

const b = await chromium.launch(); let ok = 0; const errs = [];
try {
  const p = await b.newPage();
  p.on("pageerror", (e) => errs.push(e.message));
  await p.route(/supabase\.co/, (r) => r.abort());
  await p.goto("http://localhost:8765/index.html#/reglages"); await p.waitForTimeout(2000);
  await p.evaluate(async () => {
    const db = await import("/js/db.js"), C = await import("/js/chiffre.js"), cle = await import("/js/cle.js");
    await cle.garderCle("u1", await C.nouvelleCle());
    await db.set("eleves", [{ id: "e1", prenom: "Test" }]);
  });
  p.on("dialog", (d) => d.accept());
  await p.click("#wipe"); await p.waitForTimeout(800);
  const r = await p.evaluate(async () => { const db = await import("/js/db.js"), cle = await import("/js/cle.js"); return { k: !!(await cle.cleLocale("u1")), el: (await db.get("eleves")) ?? [] }; });
  assert.equal(r.k, true, "la clé a disparu"); assert.equal(r.el.length, 0, "les élèves sont restés"); ok++; console.log("ok - Tout effacer garde la clé, efface les données");

  for (const serveur of [{ empreinte: "x" }]) {
    const html = await p.evaluate(async (serveur) => {
      const cle = await import("/js/cle.js"), db = await import("/js/db.js");
      await db.set("_cleCompte", null);
      const box = document.createElement("div"); document.body.append(box);
      await cle.remplirSection(box, { compte: { utilisateur: async () => ({ id: "u1" }), cleServeur: async () => serveur } });
      return box.innerHTML;
    }, serveur);
    assert.ok(!/cQR2/.test(html) && /cKitU/.test(html)); ok++; console.log("ok - bloc Synchro sans bouton Relier en double");
  }
  assert.deepEqual(errs, []);
} finally { await b.close(); }
console.log(`${ok} tests réussis`);
