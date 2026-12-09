// v0.213 : fenêtre qui propose la synchro sur un appareil connecté, et Mon compte en deux sections. Vraie app, Supabase simulé.
// Lancer depuis la racine : python3 -m http.server 8765 & node tools/tests/test-proposer-synchro.mjs
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import assert from "node:assert/strict";

const uid = "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee";
const b64u = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const exp = Math.floor(Date.now() / 1000) + 3600;
const jwt = `${b64u({ alg: "HS256", typ: "JWT" })}.${b64u({ sub: uid, session_id: "s-ici", exp, role: "authenticated", aud: "authenticated", email: "prof@test.fr" })}.c2ln`;
const sessionLS = JSON.stringify({ access_token: jwt, refresh_token: "r", expires_at: exp, expires_in: 3600, token_type: "bearer",
  user: { id: uid, aud: "authenticated", role: "authenticated", email: "prof@test.fr", app_metadata: {}, user_metadata: {} } });
const srv = { cle: null, appels: [], admin: false };

let ok = 0; const t = async (nom, f) => { await f(); ok++; console.log("ok -", nom); };
const b = await chromium.launch(); const errs = [];
try {
  const ouvrir = async (avecCle) => {
    srv.cle = avecCle ? { empreinte: "ABCD2345", kit: {}, maj_le: new Date().toISOString() } : null;
    const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
    await ctx.addInitScript((s) => { localStorage.setItem("bagaschool-auth", s); }, sessionLS);
    await ctx.route(/supabase\.co/, async (r) => {
      const u = r.request().url(), json = (x) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(x) });
      if (/rpc\/est_admin/.test(u)) return json(false);
      if (/rpc\/creer_appairage/.test(u)) return json("0123456789abcdef");
      if (/\/rest\/v1\/cles/.test(u)) return json(srv.cle ? [srv.cle] : []);
      if (/\/auth\/v1\/user/.test(u)) return json({ id: uid, email: "prof@test.fr" });
      if (/\/rest\/v1\//.test(u)) return json([]);
      return r.abort();
    });
    const p = await ctx.newPage();
    p.on("pageerror", (e) => errs.push(e.message));
    await p.goto("http://localhost:8765/index.html#/accueil"); await p.waitForTimeout(600);
    await p.evaluate(async () => { const db = await import("/js/db.js"); await db.set("reglages", { _introVue: true }); });
    await p.reload();
    return { p, ctx };
  };

  await t("Compte connecté, synchro activée ailleurs, pas de clé ici : la fenêtre propose de relier", async () => {
    const { p, ctx } = await ouvrir(true);
    await p.waitForFunction(() => /Synchroniser cet appareil/.test(document.querySelector("#modal:not([hidden])")?.textContent || ""), null, { timeout: 10000 });
    await p.waitForSelector("#mLi #liKit", { timeout: 10000 });
    await p.waitForTimeout(300); await p.screenshot({ path: "/tmp/shots/proposer-relier-pc.png" });
    await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(300); await p.screenshot({ path: "/tmp/shots/proposer-relier-tel.png" });
    await p.click("#psTard");
    assert.ok(+(await p.evaluate(() => localStorage.getItem("bagaschool-propSync-apres"))) > Date.now());
    await p.reload(); await p.waitForTimeout(4000);
    assert.equal(await p.evaluate(() => document.getElementById("modal").hidden), true, "reproposé malgré Plus tard");
    await ctx.close();
  });

  await t("Synchro jamais activée : la fenêtre propose d'activer", async () => {
    const { p, ctx } = await ouvrir(false);
    await p.waitForSelector("#psAct", { timeout: 10000 });
    assert.match(await p.textContent("#modal"), /Synchroniser tes appareils/);
    await p.waitForTimeout(300); await p.screenshot({ path: "/tmp/shots/proposer-activer-pc.png" });
    await ctx.close();
  });

  await t("Mon compte : section Synchronisation des données puis section Compte", async () => {
    const { p, ctx } = await ouvrir(true);
    await p.evaluate(() => sessionStorage.setItem("bagaschool-propSync", "1"));
    await p.goto("http://localhost:8765/index.html#/reglages");
    await p.waitForSelector("#syncBox #cQR", { timeout: 10000 });
    const titres = await p.$$eval(".sheet h2", (l) => l.map((x) => x.textContent.trim()));
    assert.ok(titres.indexOf("Synchronisation des données") >= 0 && titres.indexOf("Synchronisation des données") + 1 === titres.indexOf("Compte"), titres.join(" | "));
    assert.equal(await p.$$eval("#compteBox #cQR", (l) => l.length), 0);
    assert.equal(await p.$$eval("#compteBox #cOut", (l) => l.length), 1);
    const h = await p.$("#syncBox"); await h.scrollIntoViewIfNeeded();
    await p.screenshot({ path: "/tmp/shots/sections-pc.png" });
    await ctx.close();
  });
  assert.deepEqual(errs, []);
} finally { await b.close(); }
console.log(`${ok} tests réussis`);
