// v0.211 : Mes appareils (liste + déconnexion à distance) et messages de liaison quand aucun appareil n'a la clé.
// Vraie app, Supabase simulé (page.route). Lancer depuis la racine : python3 -m http.server 8765 & node tools/tests/test-appareils.mjs
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import assert from "node:assert/strict";

const uid = "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee";
const b64u = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const exp = Math.floor(Date.now() / 1000) + 3600;
const jwt = `${b64u({ alg: "HS256", typ: "JWT" })}.${b64u({ sub: uid, session_id: "s-ici", exp, role: "authenticated", aud: "authenticated", email: "prof@test.fr" })}.c2ln`;
const sessionLS = JSON.stringify({ access_token: jwt, refresh_token: "r", expires_at: exp, expires_in: 3600, token_type: "bearer",
  user: { id: uid, aud: "authenticated", role: "authenticated", email: "prof@test.fr", app_metadata: {}, user_metadata: {} } });
const UA_PC = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
const UA_TEL = "Mozilla/5.0 (Linux; Android 14; SM-S911B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36";
const srv = { appareils: [
  { id: "s-ici", cree_le: new Date().toISOString(), vu_le: new Date().toISOString(), agent: UA_PC, ici: true },
  { id: "s-tel", cree_le: new Date().toISOString(), vu_le: new Date(Date.now() - 3 * 864e5).toISOString(), agent: UA_TEL, ici: false },
], fermees: [], cle: null };

let ok = 0; const t = async (nom, f) => { await f(); ok++; console.log("ok -", nom); };
const b = await chromium.launch(); const errs = [];
try {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.addInitScript((s) => { if (!sessionStorage.getItem("init")) { localStorage.setItem("bagaschool-auth", s); sessionStorage.setItem("init", "1"); } }, sessionLS);
  await ctx.route(/supabase\.co/, async (r) => {
    const u = r.request().url(), json = (x) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(x) });
    if (/rpc\/mes_appareils/.test(u)) return json(srv.appareils.filter((a) => !srv.fermees.includes(a.id)));
    if (/rpc\/deconnecter_appareil/.test(u)) { srv.fermees.push(JSON.parse(r.request().postData()).p_id); return json(true); }
    if (/rpc\/est_admin/.test(u)) return json(false);
    if (/\/rest\/v1\/cles/.test(u)) return json(srv.cle ? [srv.cle] : []);
    if (/\/auth\/v1\/user/.test(u)) return json({ id: uid, aud: "authenticated", role: "authenticated", email: "prof@test.fr" });
    if (/\/auth\/v1\/logout/.test(u)) return r.fulfill({ status: 204, body: "" });
    if (/\/rest\/v1\//.test(u)) return json([]);
    return r.abort();
  });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errs.push(e.message));
  p.on("dialog", (d) => d.accept());
  await p.goto("http://localhost:8765/index.html#/reglages");

  await t("Mes appareils : liste, cet appareil repéré, noms lisibles", async () => {
    await p.waitForSelector(".ap-liste li", { timeout: 15000 });
    const lignes = await p.$$eval(".ap-liste li", (l) => l.map((x) => x.innerText.replace(/\s+/g, " ").trim()));
    assert.equal(lignes.length, 2);
    assert.match(lignes[0], /Ordinateur Windows · Chrome.*cet appareil.*actif aujourd'hui/);
    assert.match(lignes[1], /Téléphone Android · Chrome.*actif le/);
    assert.equal(await p.$$eval("[data-sortie]", (l) => l.length), 1);
    assert.equal(await p.$$eval("#cScan", (l) => l.length), 0, "bouton Scanner en double");
    await p.screenshot({ path: "/tmp/shots/appareils-pc.png", fullPage: false });
  });

  await t("Déconnecter un autre appareil : session fermée, liste à jour", async () => {
    await p.click("[data-sortie]");
    await p.waitForSelector("#s1");
    await p.screenshot({ path: "/tmp/shots/appareils-confirmer-pc.png" });
    await p.click("#s1");
    await p.waitForFunction(() => document.querySelectorAll(".ap-liste li").length === 1, null, { timeout: 5000 });
    assert.deepEqual(srv.fermees, ["s-tel"]);
  });

  await t("Relier sans clé alors que le compte en a une : consigne claire + bouton kit", async () => {
    srv.cle = { empreinte: "ABCD2345", kit: {}, maj_le: new Date().toISOString() };
    await p.goto("http://localhost:8765/index.html#/lier");
    await p.waitForSelector("#cGo", { timeout: 15000 }); await p.click("#cGo"); // l'explication passe d'abord (v0.213)
    await p.waitForSelector("#liKit", { timeout: 15000 });
    assert.match(await p.textContent("#liConsigne"), /pas encore tes données/);
    await p.screenshot({ path: "/tmp/shots/relier-sans-cle-pc.png" });
  });

  await t("Scanner le code d'un appareil sans clé depuis un appareil sans clé : message kit", async () => {
    const lien = await p.evaluate(async () => { const C = await import("/js/chiffre.js"); const e = await C.ephemere(); return `r${"0".repeat(36)}.${e.pub}`; });
    await p.goto(`http://localhost:8765/index.html#/lier/${lien}`);
    await p.waitForSelector("#liOui", { timeout: 15000 }); await p.click("#liOui");
    await p.waitForFunction(() => /Aucun des deux/.test(document.getElementById("liR")?.textContent || ""), null, { timeout: 5000 });
  });

  await t("Déconnexion reçue d'un autre appareil : clé et données effacées, session locale retirée", async () => {
    await p.goto("http://localhost:8765/index.html#/accueil"); await p.waitForTimeout(1200);
    await p.evaluate(async (uid) => {
      const db = await import("/js/db.js"), C = await import("/js/chiffre.js"), cle = await import("/js/cle.js");
      await cle.garderCle(uid, await C.nouvelleCle()); await db.set("eleves", [{ id: "e1", prenom: "Test" }]);
    }, uid);
    // une session différente : ignorée
    await p.evaluate(async () => (await import("/js/sync.js")).sync.hooks.rc({ cmd: "sortie", sid: "autre", effacer: true }));
    await p.waitForTimeout(300);
    assert.ok(await p.evaluate(() => !!localStorage.getItem("bagaschool-auth")));
    await p.evaluate(async () => (await import("/js/sync.js")).sync.hooks.rc({ cmd: "sortie", sid: "s-ici", effacer: true }));
    await p.waitForFunction(() => !localStorage.getItem("bagaschool-auth"), null, { timeout: 5000 });
    await p.waitForTimeout(300);
    const r = await p.evaluate(async (uid) => { const db = await import("/js/db.js"), cle = await import("/js/cle.js"); return { k: await cle.cleLocale(uid), el: (await db.get("eleves")) ?? [] }; }, uid);
    assert.equal(r.k, null); assert.equal(r.el.length, 0);
  });
  assert.deepEqual(errs, []);
} finally { await b.close(); }
console.log(`${ok} tests réussis`);
