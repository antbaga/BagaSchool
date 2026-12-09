// v0.212 : kit perdu (prof) et « Réinitialiser la synchro » (administration). Vraie app, Supabase simulé.
// Lancer depuis la racine : python3 -m http.server 8765 & node tools/tests/test-kit-perdu.mjs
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
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.addInitScript((s) => { if (!sessionStorage.getItem("init")) { localStorage.setItem("bagaschool-auth", s); sessionStorage.setItem("init", "1"); } }, sessionLS);
  await ctx.route(/supabase\.co/, async (r) => {
    const u = r.request().url(), m = r.request().method(), json = (x) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(x) });
    const rpc = (u.match(/rpc\/([a-z_]+)/) || [])[1];
    if (rpc) srv.appels.push(rpc);
    if (rpc === "reinitialiser_ma_synchro") { srv.cle = null; return json(null); }
    if (rpc === "admin_reinitialiser_synchro") return json(null);
    if (rpc === "est_admin") return json(srv.admin);
    if (rpc === "admin_comptes") return json([{ user_id: "u2", email: "collegue@test.fr", cree_le: new Date().toISOString(), derniere_connexion: null, appareils: 1 }]);
    if (/\/rest\/v1\/cles/.test(u)) {
      if (m === "POST") { srv.cle = { ...JSON.parse(r.request().postData()), maj_le: new Date().toISOString() }; return r.fulfill({ status: 201, body: "" }); }
      return json(srv.cle ? [srv.cle] : []);
    }
    if (rpc && /ia_/.test(rpc)) return json(null);
    if (/\/auth\/v1\/user/.test(u)) return json({ id: uid, email: "prof@test.fr" });
    if (/\/rest\/v1\//.test(u)) return json([]);
    return r.abort();
  });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errs.push(e.message));
  p.on("dialog", (d) => d.accept());

  await t("Kit perdu, aucun appareil avec la clé : repartir de cet appareil avec un nouveau kit", async () => {
    srv.cle = { empreinte: "ABCD2345", kit: {}, maj_le: new Date().toISOString() };
    await p.goto("http://localhost:8765/index.html#/reglages");
    await p.waitForSelector("#cPerdu", { timeout: 15000 });
    await p.click("#cPerdu"); await p.waitForSelector("#pOk"); await p.waitForTimeout(500);
    await p.screenshot({ path: "/tmp/shots/kit-perdu-pc.png" });
    await p.click("#pOk");
    await p.waitForFunction(() => /kit de secours/i.test(document.querySelector("#modal")?.textContent || ""), null, { timeout: 5000 });
    assert.ok(srv.appels.includes("reinitialiser_ma_synchro"));
    assert.equal(srv.cle, null, "la copie serveur n'a pas été effacée");
    // kit rangé → proposition de relier tout de suite les autres appareils (v0.213)
    const code = (await p.textContent(".cle-code")).replace(/[^0-9A-Z]/g, "");
    await p.fill("#kF input[name=fin]", code.slice(-4)); await p.click("#kF button.primary");
    await p.waitForFunction(() => /Relie tes autres appareils/.test(document.querySelector("#modal")?.textContent || ""), null, { timeout: 5000 });
    assert.ok(srv.cle?.empreinte, "nouvelle clé pas enregistrée");
    await p.waitForSelector("#mLi .li-qr svg, #mLi .li-qr img", { timeout: 5000 });
  });

  await t("Synchro réinitialisée alors que cet appareil a la clé : bouton Relancer", async () => {
    await p.evaluate(async (uid) => { const C = await import("/js/chiffre.js"), cle = await import("/js/cle.js"); await cle.garderCle(uid, await C.nouvelleCle()); }, uid);
    srv.cle = null;
    await p.goto("http://localhost:8765/index.html#/accueil"); await p.goto("http://localhost:8765/index.html#/reglages");
    await p.waitForSelector("#cReact", { timeout: 15000 });
    assert.match(await p.textContent("#chiffreBox"), /réinitialisée/);
  });

  await t("Administration : Réinitialiser la synchro d'un compte, avec l'e-mail à taper", async () => {
    srv.admin = true;
    await p.goto("http://localhost:8765/index.html#/admin"); await p.reload();
    await p.waitForSelector('[data-compte="u2"]', { timeout: 15000 });
    await p.click('[data-compte="u2"]'); await p.waitForSelector("#admSync");
    await p.click("#admSync"); await p.waitForSelector("#admSyncF");
    await p.fill("#admSyncF input[name=e]", "mauvaise@test.fr"); await p.click("#admSyncF button.danger");
    assert.match(await p.textContent("#admSyncErr"), /ne correspond pas/);
    assert.ok(!srv.appels.includes("admin_reinitialiser_synchro"));
    await p.fill("#admSyncF input[name=e]", "collegue@test.fr");
    await p.screenshot({ path: "/tmp/shots/admin-reinit-pc.png" });
    await p.click("#admSyncF button.danger");
    await p.waitForFunction(() => true); await p.waitForTimeout(500);
    assert.ok(srv.appels.includes("admin_reinitialiser_synchro"));
  });
  assert.deepEqual(errs, []);
} finally { await b.close(); }
console.log(`${ok} tests réussis`);
