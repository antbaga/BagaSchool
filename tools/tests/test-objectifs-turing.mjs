// v0.257 : cahier journal, objectif et compétences trouvés par Turing (séance, journée) + réflexion haute.
// Vraie app, Supabase et réponse de Turing simulés (pas de vrai Gemini).
// Lancer depuis la racine : python3 -m http.server 8765 & node tools/tests/test-objectifs-turing.mjs
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import assert from "node:assert/strict";
const SHOTS = process.env.SHOTS || "/tmp/shots";
const uid = "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee";
const b64u = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const exp = Math.floor(Date.now() / 1000) + 3600;
const jwt = `${b64u({ alg: "HS256", typ: "JWT" })}.${b64u({ sub: uid, session_id: "s", exp, role: "authenticated", aud: "authenticated", email: "prof@test.fr" })}.c2ln`;
const sessionLS = JSON.stringify({ access_token: jwt, refresh_token: "r", expires_at: exp, expires_in: 3600, token_type: "bearer", user: { id: uid, aud: "authenticated", role: "authenticated", email: "prof@test.fr", app_metadata: {}, user_metadata: {} } });
// un jour de classe à venir (pas mercredi ni week-end)
let d = new Date(Date.now() + 2 * 864e5); while ([0, 3, 6].includes(d.getDay())) d = new Date(d.getTime() + 864e5);
const jour = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const JOURS = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];
let ok = 0; const t = async (nom, f) => { await f(); ok++; console.log("ok -", nom); };
const b = await chromium.launch(); const errs = [];
const lireKV = (p, k) => p.evaluate(async (k) => { const db = await import("/js/db.js"); return db.get(k); }, k);
try {
  for (const [nom, vp, mobile] of [["pc", { width: 1280, height: 860 }, false], ["tel", { width: 390, height: 844 }, true]]) {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile });
    await ctx.addInitScript((s) => { localStorage.setItem("bagaschool-auth", s); localStorage.setItem("bagaschool-ia-accord", "1"); sessionStorage.setItem("bagaschool-propSync", "1"); localStorage.setItem("bagaschool-propSync-apres", String(Date.now() + 864e5)); }, sessionLS);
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
    const p = await ctx.newPage(); p.on("pageerror", (e) => errs.push(nom + ": " + e.message)); p.on("dialog", (x) => x.accept());
    await p.goto("http://localhost:8765/index.html#/accueil"); await p.waitForTimeout(700);
    await p.evaluate(async ({ jour, j }) => { const db = await import("/js/db.js");
      await db.set("reglages", { _introVue: true, _demarrageMasque: true, niveaux: ["CM1"] });
      await db.set("journal", { [jour]: { notes: "Sortie bibliothèque reportée.", slots: [
        { id: "s1", jour: j, debut: "09:00", fin: "10:00", discipline: "Mathématiques", couleur: "#3b82f6" },
        { id: "s2", jour: j, debut: "10:30", fin: "11:30", discipline: "Français", couleur: "#ef4444" },
        { id: "s3", jour: j, debut: "14:00", fin: "15:00", discipline: "Arts plastiques", couleur: "#22c55e" }],
        creneaux: { s1: { notes: "Fractions : partager une bande en parts égales, écrire 1/2, 1/4, 3/4. Exercices p. 45." }, s2: { notes: "Lecture compréhension : le portrait du personnage, relever les adjectifs." } } } });
      await db.set("_historique", null); }, { jour, j: JOURS[d.getDay()] });
    await p.goto(`http://localhost:8765/index.html#/journal/${jour}`); await p.reload(); await p.waitForTimeout(1500);

    await t(`${nom} : boutons présents (séance écrite seulement, journée)`, async () => {
      await p.waitForSelector("#jtObjIA", { timeout: 10000 });
      assert.equal(await p.locator('tr[data-s="s1"] [data-objia]').count(), 1);
      assert.equal(await p.locator('tr[data-s="s3"] [data-objia]').count(), 0, "créneau vide : pas de bouton");
      await p.evaluate(() => document.querySelector('tr[data-s="s1"] details.jt-peda').open = true);
      await p.locator('tr[data-s="s1"] [data-objia]').scrollIntoViewIfNeeded();
      await p.screenshot({ path: `${SHOTS}/${nom}-obj-1-bouton.png` });
    });

    await t(`${nom} : une séance, Turing propose objectif + compétence, on valide`, async () => {
      let choisie = null;
      reponse = (corps) => { const txt = corps.messages.at(-1).texte; choisie = txt.match(/^\s+(\S+) = CM1 · /m)?.[1];
        return { texte: "Voici l'objectif et la compétence.", cout: 2, appels: [{ nom: "proposer_changements", args: { message: "Objectif et compétence.", changements: [{ type: "journal", action: "modifier", id: `${jour}|s1`, objectif: "Représenter une fraction simple en partageant une bande en parts égales.", competences: [choisie] }] } }] }; };
      await p.locator('tr[data-s="s1"] [data-objia]').click();
      const valider = p.locator('[data-act="chg-ok"]:visible').last();
      await valider.waitFor({ timeout: 15000 }).catch(async (e) => { await p.screenshot({ path: `${SHOTS}/${nom}-obj-err.png` }); throw e; });
      const c = recus.at(-1), txt = c.messages.at(-1).texte;
      assert.equal(c.effort, "haut");
      assert.match(txt, new RegExp(`Créneau ${jour}\\|s1 : Mathématiques`));
      assert.match(txt, /Fractions : partager une bande/);
      assert.ok(!/s2/.test(txt.split("Créneau")[1] ?? ""), "seulement la séance demandée");
      assert.ok(choisie, "des compétences candidates sont jointes");
      assert.match(await p.textContent(".ia-glob .ia-moi"), /Objectif et compétences de la séance de Mathématiques/);
      await p.screenshot({ path: `${SHOTS}/${nom}-obj-2-apercu.png` });
      await valider.click(); await p.waitForTimeout(1000);
      const J = (await lireKV(p, "journal"))[jour].creneaux.s1;
      assert.match(J.objectif, /^Représenter une fraction/);
      assert.deepEqual(J.competences, [choisie]);
      assert.match(J.notes, /^Fractions/, "contenu gardé");
      await p.screenshot({ path: `${SHOTS}/${nom}-obj-3-valide.png` });
    });

    await t(`${nom} : toute la journée = les séances écrites`, async () => {
      reponse = () => ({ texte: "Rien.", cout: 1, appels: [] });
      const avant = recus.length;
      await p.locator("#jtObjIA").click();
      await p.waitForTimeout(2500);
      const txt = recus.at(-1).messages.at(-1).texte;
      assert.ok(recus.length > avant);
      assert.match(txt, /\|s1 : Mathématiques/); assert.match(txt, /\|s2 : Français/); assert.doesNotMatch(txt, /\|s3/);
      assert.match(txt, /Compétences déjà rattachées/); assert.match(txt, /Objectif déjà écrit/); assert.match(txt, /Remarques du jour/);
      assert.ok(txt.length < 20000, `taille ${txt.length}`);
    });

    await t(`${nom} : un simple merci garde la réflexion moyenne`, async () => {
      const ta = p.locator(".ia-glob textarea"); await ta.fill("merci"); await p.$eval(".ia-glob form", (f) => f.requestSubmit()); await p.waitForTimeout(1500);
      assert.equal(recus.at(-1).effort, undefined);
      await ta.fill("ajoute une séance de calcul mental"); await p.$eval(".ia-glob form", (f) => f.requestSubmit()); await p.waitForTimeout(1500);
      assert.equal(recus.at(-1).effort, "haut");
    });
    await ctx.close();
  }
} finally { await b.close(); }
console.log(`${ok} tests`, errs.length ? "\nERREURS :\n" + errs.join("\n") : "");
if (errs.length) process.exit(1);
