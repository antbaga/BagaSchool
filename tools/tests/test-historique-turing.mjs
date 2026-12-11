// v0.248 : « Tout défaire » dans une conversation Turing. Vraie app, Supabase et réponse de Turing simulés (pas de vrai Gemini).
// Lancer depuis la racine : python3 -m http.server 8765 & node tools/tests/test-historique-turing.mjs
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import assert from "node:assert/strict";
const SHOTS = process.env.SHOTS || "/tmp/shots";
const uid = "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee";
const b64u = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const exp = Math.floor(Date.now() / 1000) + 3600;
const jwt = `${b64u({ alg: "HS256", typ: "JWT" })}.${b64u({ sub: uid, session_id: "s", exp, role: "authenticated", aud: "authenticated", email: "prof@test.fr" })}.c2ln`;
const sessionLS = JSON.stringify({ access_token: jwt, refresh_token: "r", expires_at: exp, expires_in: 3600, token_type: "bearer", user: { id: uid, aud: "authenticated", role: "authenticated", email: "prof@test.fr", app_metadata: {}, user_metadata: {} } });
const d = new Date(Date.now() + 2 * 864e5), jour = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const REPONSE = { texte: "J'ajoute deux devoirs.", cout: 1, appels: [{ nom: "proposer_devoirs", args: { devoirs: [{ date: jour, texte: "Revoir la table de 7", discipline: "Mathématiques" }, { date: jour, texte: "Lire la page 12", discipline: "Français" }] } }] };
let ok = 0; const t = async (nom, f) => { await f(); ok++; console.log("ok -", nom); };
const b = await chromium.launch(); const errs = [];
const lireKV = (p, k) => p.evaluate(async (k) => { const db = await import("/js/db.js"); return db.get(k); }, k);
try {
  for (const [nom, vp, mobile] of [["pc", { width: 1280, height: 860 }, false], ["tel", { width: 390, height: 844 }, true]]) {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 2, isMobile: mobile, hasTouch: mobile });
    await ctx.addInitScript((s) => { localStorage.setItem("bagaschool-auth", s); localStorage.setItem("bagaschool-ia-accord", "1"); sessionStorage.setItem("bagaschool-propSync", "1"); localStorage.setItem("bagaschool-propSync-apres", String(Date.now() + 864e5)); }, sessionLS);
    await ctx.route(/supabase\.co/, async (r) => {
      const u = r.request().url(), json = (x) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(x) });
      if (/rpc\/ia_mon_acces/.test(u)) return json(true);
      if (/rpc\//.test(u)) return json(false);
      if (/functions\/v1\/assistant/.test(u)) { const corps = r.request().postDataJSON() ?? {}; return json(corps.action ? { credits: { restant: 100 } } : REPONSE); }
      if (/\/auth\/v1\/user/.test(u)) return json({ id: uid, email: "prof@test.fr" });
      if (/\/rest\/v1\//.test(u)) return json([]);
      return r.abort();
    });
    const p = await ctx.newPage(); p.on("pageerror", (e) => errs.push(nom + ": " + e.message)); p.on("dialog", (x) => x.accept());
    await p.goto("http://localhost:8765/index.html#/accueil"); await p.waitForTimeout(700);
    await p.evaluate(async () => { const db = await import("/js/db.js"); await db.set("reglages", { _introVue: true, _demarrageMasque: true, niveaux: ["CM1"] }); await db.set("devoirs", {}); await db.set("_historique", null); });
    await p.goto("http://localhost:8765/index.html#/assistant"); await p.reload();
    await t(`${nom} : Turing propose, on valide`, async () => {
      await p.waitForSelector("#iaConv textarea", { timeout: 15000 });
      await p.waitForTimeout(1500); await p.fill("#iaConv textarea", "Ajoute des devoirs"); await p.$eval("#iaConv form", (f) => f.requestSubmit());
      const valider = p.locator('#iaConv [data-act="chg-ok"]:visible').last();
      await valider.waitFor({ timeout: 15000 }).catch(async (e) => { await p.screenshot({ path: `${SHOTS}/${nom}-turing-err.png` }); throw e; }); await valider.click();
      await p.waitForTimeout(1200);
      const dv = await lireKV(p, "devoirs"); assert.equal(dv[jour]?.length, 2);
      await p.waitForSelector("#iaConv .ia-defaire", { timeout: 5000 });
      assert.match(await p.textContent("#iaConv .ia-defaire"), /Turing a changé/);
      await p.screenshot({ path: `${SHOTS}/${nom}-turing-1-defaire.png` });
    });
    await t(`${nom} : on quitte Turing, on revient, Tout défaire, puis Ctrl+Z`, async () => {
      // retouche par la prof : on passe par la page Devoirs (clic hors de Turing)
      await p.goto(`http://localhost:8765/index.html#/devoirs/${jour}`); await p.waitForTimeout(800);
      await p.dispatchEvent("#app", "pointerdown"); // geste hors Turing
      await p.goto("http://localhost:8765/index.html#/assistant"); await p.waitForSelector("#iaConv");
      // la conversation en cours est rouverte depuis l'historique des conversations
      if (await p.$("#modal:not([hidden])")) { console.log("   fenêtre ouverte :", (await p.textContent("#modal")).trim().slice(0, 80)); await p.evaluate(() => document.querySelector("#modal [data-close]")?.click()); await p.waitForTimeout(300); }
      await p.click('#iaConv [data-act="hist"]'); await p.click("#iaConv [data-conv]");
      await p.waitForSelector("#iaConv .ia-defaire button", { timeout: 5000 });
      await p.click('#iaConv [data-act="defaire"]'); await p.waitForTimeout(800);
      const dv = await lireKV(p, "devoirs"); assert.ok(!dv[jour]?.length, JSON.stringify(dv));
      assert.equal(await p.$("#iaConv .ia-defaire"), null);
      await p.screenshot({ path: `${SHOTS}/${nom}-turing-2-defait.png` });
      if (mobile) { await p.goto(`http://localhost:8765/index.html#/devoirs/${jour}`); await p.waitForSelector("#histAv:not([disabled])"); await p.tap("#histAv"); }
      else { await p.click("main", { position: { x: 5, y: 5 } }).catch(() => {}); await p.keyboard.press("Control+z"); }
      await p.waitForTimeout(600);
      assert.equal((await lireKV(p, "devoirs"))[jour]?.length, 2);
    });
    await ctx.close();
  }
} finally { await b.close(); }
console.log(`${ok} tests`, errs.length ? "\nERREURS :\n" + errs.join("\n") : "");
if (errs.length) process.exit(1);
