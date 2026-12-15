// v0.262 : Turing trouve un document de Mes documents par son nom et l'affiche (Mon tableau, page d'outil).
// Vraie app, Supabase, YouTube et réponse de Turing simulés (pas de vrai Gemini).
// Lancer depuis la racine : python3 -m http.server 8765 & node tools/tests/test-turing-documents.mjs
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import assert from "node:assert/strict";
const SHOTS = process.env.SHOTS || "/tmp/shots";
const uid = "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee";
const b64u = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const exp = Math.floor(Date.now() / 1000) + 3600;
const jwt = `${b64u({ alg: "HS256", typ: "JWT" })}.${b64u({ sub: uid, session_id: "s", exp, role: "authenticated", aud: "authenticated", email: "prof@test.fr" })}.c2ln`;
const sessionLS = JSON.stringify({ access_token: jwt, refresh_token: "r", expires_at: exp, expires_in: 3600, token_type: "bearer", user: { id: uid, aud: "authenticated", role: "authenticated", email: "prof@test.fr", app_metadata: {}, user_metadata: {} } });
let ok = 0; const t = async (nom, f) => { await f(); ok++; console.log("ok -", nom); };
const b = await chromium.launch(); const errs = [];
const lireKV = (p, k) => p.evaluate(async (k) => { const db = await import("/js/db.js"); return db.get(k); }, k);
try {
  for (const [nom, vp, mobile] of [["pc", { width: 1280, height: 860 }, false], ["tel", { width: 390, height: 844 }, true]]) {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile });
    await ctx.addInitScript((s) => { localStorage.setItem("bagaschool-auth", s); localStorage.setItem("bagaschool-ia-accord", "1"); localStorage.setItem("bagaschool-vu-version", "9.999"); sessionStorage.setItem("bagaschool-propSync", "1"); localStorage.setItem("bagaschool-propSync-apres", String(Date.now() + 864e5)); }, sessionLS);
    const recus = []; let reponse = null;
    await ctx.route(/supabase\.co/, async (r) => {
      const u = r.request().url(), json = (x) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(x) });
      if (/rpc\/ia_mon_acces/.test(u)) return json(true);
      if (/rpc\//.test(u)) return json(false);
      if (/functions\/v1\/assistant/.test(u)) { const corps = r.request().postDataJSON() ?? {}; if (corps.action) return json({ credits: { restant: 100 } }); recus.push(corps); return json(reponse(corps)); }
      if (/\/auth\/v1\/user/.test(u)) return json({ id: uid, email: "prof@test.fr" });
      if (/\/rest\/v1\//.test(u)) return json([]);
      return r.abort();
    });
    await ctx.route(/youtube-nocookie\.com\/embed\//, (r) => r.fulfill({ contentType: "text/html", body: "<html><body>LECTEUR</body></html>" }));
    await ctx.route(/i\.ytimg\.com|youtube\.com/, (r) => r.abort());
    const p = await ctx.newPage(); p.on("pageerror", (e) => errs.push(nom + ": " + e.message)); p.on("dialog", (x) => x.accept());
    await p.goto("http://localhost:8765/index.html#/accueil"); await p.waitForTimeout(700);
    await p.evaluate(async () => { const db = await import("/js/db.js"), res = await import("/js/ressources.js"), { nouveauLien } = await import("/js/documents.js");
      await db.set("reglages", { _introVue: true, _demarrageMasque: true, niveaux: ["CM1"] }); await db.set("_historique", null);
      await res.enregistrer(nouveauLien({ url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", nom: "Avoir raison pour de mauvaises raisons" }, { id: "doc-yt" }));
      await res.enregistrer(nouveauLien({ url: "https://www.youtube.com/watch?v=aaaaaaaaaaa", nom: "Danse des animaux" }, { id: "doc-danse", dossier: "Pauses actives" })); });

    await t(`${nom} : Mon tableau, Turing ajoute la vidéo citée dans une zone`, async () => {
      await p.goto("http://localhost:8765/index.html#/montableau"); await p.reload(); await p.waitForTimeout(1500);
      reponse = (corps) => { const c = corps.contexte, tab = c.page.monTableau.tableauAffiche;
        const doc = c.documents.liste.map((l) => l.split("|")).find((x) => /mauvaises raisons/.test(x[1]));
        return { texte: "J'ajoute la vidéo à ton tableau.", cout: 2, appels: [{ nom: "proposer_changements", args: { message: "Vidéo ajoutée.", changements: [{ type: "tableau", action: "modifier", id: tab, zones: ["cahier", "documents"], reglages: [{ cle: "documents.document", valeur: doc[0] }] }] } }] }; };
      if (await p.locator(".vg").count()) { await p.keyboard.press("Escape"); await p.waitForTimeout(400); }
      await p.locator(".mt-turing").first().click();
      const ta = p.locator(".ia-glob textarea"); await ta.waitFor({ timeout: 10000 }); await p.waitForTimeout(800);
      await ta.fill('ajoute le doc video "avoir raison pour de mauvaises raisons"'); await p.$eval(".ia-glob form", (f) => f.requestSubmit());
      const valider = p.locator('[data-act="chg-ok"]:visible').last();
      await valider.waitFor({ timeout: 15000 }).catch(async (e) => { await p.screenshot({ path: `${SHOTS}/${nom}-doc-err.png` }); throw e; });
      const c = recus.at(-1).contexte;
      assert.match(c.documents.commentAfficher, /rien à importer/);
      assert.ok(c.documents.liste.some((l) => l.startsWith("doc-yt|Avoir raison pour de mauvaises raisons|vidéo YouTube")), c.documents.liste.join("\n"));
      assert.match(c.outilsReglables.documents, /^document = .*identifiant copié de « documents »/);
      assert.match(await p.textContent(".ia-glob .ia-carte"), /« Avoir raison pour de mauvaises raisons »/);
      await valider.click(); await p.waitForTimeout(1500);
      const conf = (await lireKV(p, "reglages")).monTableau, tb = conf.tableaux.find((x) => x.id === conf.actif);
      assert.match(JSON.stringify(tb), /"dep":\{"o":"documents","v":\{"document":"doc-yt"\}/);
      if (!mobile) { await p.locator(".ia-glob [data-act=\"fermer\"], .ia-glob .ia-x").first().click().catch(() => {}); }
      await p.waitForSelector('iframe[src*="youtube-nocookie.com/embed/dQw4w9WgXcQ"]', { timeout: 8000, state: "attached" });
      await p.screenshot({ path: `${SHOTS}/${nom}-doc-1-tableau.png` });
    });

    await t(`${nom} : ailleurs, Turing ouvre le document dans Projeter un document`, async () => {
      await p.goto("http://localhost:8765/index.html#/accueil"); await p.waitForTimeout(1200);
      reponse = () => ({ texte: "Je t'ouvre la vidéo.", cout: 1, appels: [{ nom: "proposer_ouverture", args: { adresse: "#/outils/documents", raison: "La vidéo de danse.", reglages: [{ cle: "document", valeur: "danse des animaux" }] } }] });
      if (await p.locator("#iaBulle:visible").count()) await p.locator("#iaBulle").click();
      const ta = p.locator(".ia-glob textarea"); await ta.waitFor({ timeout: 10000 });
      await p.locator('.ia-glob [data-act="nouvelle"]').click(); await p.waitForTimeout(300);
      await ta.fill("montre la danse des animaux"); await p.$eval(".ia-glob form", (f) => f.requestSubmit());
      const ouvrir = p.locator(".ia-glob .ia-ouvrir button, .ia-glob [data-act=\"ouvrir\"]").last();
      await ouvrir.waitFor({ timeout: 15000 }).catch(async (e) => { await p.screenshot({ path: `${SHOTS}/${nom}-doc-err2.png` }); throw e; });
      assert.match(await p.textContent(".ia-glob"), /Danse des animaux/);
      await ouvrir.click(); await p.waitForTimeout(1500);
      assert.match(p.url(), /#\/outils\/documents/);
      await p.waitForSelector('#tool iframe[src*="embed/aaaaaaaaaaa"]', { timeout: 8000, state: "attached" });
      await p.screenshot({ path: `${SHOTS}/${nom}-doc-2-outil.png` });
    });
    await ctx.close();
  }
} finally { await b.close(); }
console.log(`${ok} tests`, errs.length ? "\nERREURS :\n" + errs.join("\n") : "");
if (errs.length) process.exit(1);
