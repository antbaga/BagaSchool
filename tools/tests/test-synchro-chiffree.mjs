// Test de la synchro chiffrée et de la liaison QR dans un vrai navigateur (Playwright, faux serveur en mémoire).
// Lancer depuis la racine du dépôt : python3 -m http.server 8765 & node tools/tests/test-synchro-chiffree.mjs
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import assert from "node:assert/strict";

const URL = "http://localhost:8765/tools/tests/page.html";
const uid = "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee";
let ok = 0; const t = async (nom, f) => { await f(); ok++; console.log("ok -", nom); };

// ---------- faux serveur ----------
const srv = { rows: {}, codes: {}, cles: null, pages: [] };
function ecrire(coll, base, data) {
  const cur = srv.rows[coll];
  if (!cur) { if (base) return { ok: false, v: 0, data: null }; srv.rows[coll] = { v: 1, data }; return { ok: true, v: 1 }; }
  if (cur.v !== base) return { ok: false, v: cur.v, data: cur.data };
  srv.rows[coll] = { v: cur.v + 1, data }; return { ok: true, v: cur.v + 1 };
}
async function appel(qui, m, a) {
  switch (m) {
    case "versions": return Object.fromEntries(Object.entries(srv.rows).map(([c, r]) => [c, r.v]));
    case "lire": return Object.fromEntries(a.colls.filter((c) => srv.rows[c]).map((c) => [c, srv.rows[c]]));
    case "ecrire": return ecrire(a.coll, a.base, a.data);
    case "diffuser": for (const p of srv.pages) if (p.qui !== qui) await p.page.evaluate((x) => window.__recu?.(x), a.payload); return true;
    case "creerCode": { const c = Math.random().toString(16).slice(2).padEnd(16, "0"); srv.codes[c] = { type: "d" }; return c; }
    case "etat": { const x = srv.codes[a.code] || {}; return { utilise: !!x.utilise, demande: !!x.demandeur && !x.approuve, appareil: "Test", cle: x.cle_s || null }; }
    case "repondre": { const x = srv.codes[a.code]; if (!a.ok) { x.refuse = true; return true; } x.approuve = true; x.enveloppe = a.enveloppe; return true; }
    case "approuver": srv.codes[a.code] = { type: "r", approuve: true, enveloppe: a.enveloppe, cle_a: a.cle }; return true;
    case "utiliser": {
      const x = srv.codes[a.code]; if (!x) return { attente: true };
      if (x.type === "d" && !x.demandeur) { x.demandeur = a.demandeur; x.cle_s = a.cle; return { attente: true, confirmation: true }; }
      if (!x.approuve) return { attente: true, confirmation: true };
      x.utilise = true; return { ok: true, enveloppe: x.enveloppe, cle_a: x.cle_a || null, uid };
    }
    case "cles": return srv.cles;
  }
}

// ---------- dans la page : faux compte + faux transport ----------
async function nouvellePage(browser, qui, { connecte }) {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log(qui, "erreur page :", e.message));
  await page.exposeFunction("__srv", (m, a) => appel(qui, m, a));
  await page.goto(URL);
  await page.evaluate(async ({ uid, connecte }) => {
    const C = await import("/js/chiffre.js"), cle = await import("/js/cle.js"), liaison = await import("/js/liaison.js");
    let connectee = connecte; const recues = new Map();
    const compte = {
      configure: () => true,
      utilisateur: async () => (connectee ? { id: uid, email: "prof@test.fr" } : null),
      creerCodeLiaison: () => __srv("creerCode", {}),
      etatCodeLiaison: (code) => __srv("etat", { code }),
      repondreCodeLiaison: (code, ok, enveloppe) => __srv("repondre", { code, ok, enveloppe }),
      approuverCodeLiaison: (code, enveloppe, c) => __srv("approuver", { code, enveloppe, cle: c }),
      codeLiaisonUtilise: async () => false,
      nouveauCodeLocal: () => [...crypto.getRandomValues(new Uint8Array(18))].map((b) => b.toString(16).padStart(2, "0")).join(""),
      utiliserCodeLiaison: async (code, c) => { const r = await __srv("utiliser", { code, demandeur: "d".repeat(16), cle: c }); if (r.attente) return r.confirmation ? "confirmation" : "attente"; recues.set(code, r); connectee = true; return "ok"; },
      liaisonRecue: (code) => recues.get(code) ?? null,
      deconnecter: async () => { connectee = false; },
      messageErreur: (e) => String(e?.message || e),
      cleServeur: () => __srv("cles", {}),
    };
    const qrs = [];
    const ctxL = { compte, qrcode: () => ({ addData: (x) => qrs.push(x), make() {}, createSvgTag: () => "<svg></svg>" }), openModal() {}, closeModal() {},
      esc: (s) => String(s), lancerSync: async () => {}, cleLocale: cle.cleLocale, garderCle: cle.garderCle, introVue: () => true };
    Object.assign(window, { C, cle, liaison, compte, ctxL, qrs });
  }, { uid, connecte });
  srv.pages.push({ qui, page });
  return page;
}

const browser = await chromium.launch();
try {
  const A = await nouvellePage(browser, "A", { connecte: true });
  const B = await nouvellePage(browser, "B", { connecte: false });
  const R = await nouvellePage(browser, "R", { connecte: false });

  await t("A crée la clé du compte", async () => {
    const e = await A.evaluate(async (uid) => { const k = await C.nouvelleCle(); return cle.garderCle(uid, k); }, uid);
    assert.match(e, /^[0-9A-Z]{8}$/);
  });

  await t("liaison dans le sens « l'ordinateur affiche, le téléphone scanne » : même code, clé transmise", async () => {
    await A.evaluate(() => liaison.panneauLiaison(document.getElementById("app"), ctxL, { connecte: true }));
    await A.waitForFunction(() => qrs.length > 0);
    const lien = await A.evaluate(() => qrs.at(-1));
    assert.match(lien, /#\/lier\/d[a-f0-9]{16,}\.[A-Za-z0-9_-]{86,88}$/, lien);
    const arg = lien.split("#/lier/")[1];
    const fin = B.evaluate((arg) => liaison.viewLier(document.getElementById("app"), ctxL, arg), arg);
    await A.waitForSelector("#liAutoriser", { timeout: 15000 });
    const codeA = await A.textContent(".li-code");
    await B.waitForSelector(".li-code", { timeout: 15000 });
    const codeB = await B.textContent(".li-code");
    assert.equal(codeA, codeB); assert.match(codeA, /^[0-9A-Z]{4}$/);
    if (process.env.CAPTURES) { await A.screenshot({ path: `${process.env.CAPTURES}/liaison-pc-autoriser.png` }); await B.screenshot({ path: `${process.env.CAPTURES}/liaison-tel-code.png` }); }
    await A.click("#liAutoriser");
    await fin;
    await B.waitForFunction(() => /relié/.test(document.getElementById("app").textContent), null, { timeout: 15000 });
    const [eA, eB] = [await A.evaluate((u) => cle.cleLocale(u).then((k) => k.empreinte), uid), await B.evaluate((u) => cle.cleLocale(u).then((k) => k?.empreinte), uid)];
    assert.equal(eA, eB);
  });

  await t("liaison dans l'autre sens (l'appareil non connecté affiche) : clé gardée seulement après « Oui, le même »", async () => {
    await R.evaluate(() => liaison.panneauLiaison(document.getElementById("app"), ctxL, { connecte: false }));
    await R.waitForFunction(() => qrs.length > 0);
    const arg = (await R.evaluate(() => qrs.at(-1))).split("#/lier/")[1];
    assert.match(arg, /^r[a-f0-9]+\.[A-Za-z0-9_-]{86,88}$/);
    await A.evaluate((arg) => liaison.viewLier(document.getElementById("app"), ctxL, arg), arg);
    await A.click("#liOui");
    await A.waitForSelector("#liR .li-code");
    const codeA = await A.textContent("#liR .li-code");
    await R.waitForSelector("#liMeme", { timeout: 15000 });
    assert.equal(await R.textContent(".li-code"), codeA);
    assert.equal(await R.evaluate((u) => cle.cleLocale(u), uid), null, "clé gardée avant confirmation");
    await R.click("#liMeme");
    await R.waitForFunction((u) => cle.cleLocale(u).then((k) => !!k), uid, { timeout: 10000 });
    assert.equal(await R.evaluate((u) => cle.cleLocale(u).then((k) => k.empreinte), uid), await A.evaluate((u) => cle.cleLocale(u).then((k) => k.empreinte), uid));
  });

  await t("un intermédiaire qui remplace la clé publique : codes différents", async () => {
    await A.evaluate(() => liaison.panneauLiaison(document.getElementById("app"), ctxL, { connecte: true }));
    await A.waitForFunction(() => qrs.length > 1);
    const arg = (await A.evaluate(() => qrs.at(-1))).split("#/lier/")[1];
    const code = arg.slice(1).split(".")[0];
    // le « serveur » remplace la clé publique de B par la sienne
    const pubM = await R.evaluate(async () => (await C.ephemere()).pub);
    const p = B.evaluate(async (arg) => { await compte.deconnecter(); return liaison.viewLier(document.getElementById("app"), ctxL, arg); }, arg);
    await new Promise((r) => setTimeout(r, 2500));
    srv.codes[code].cle_s = pubM;
    await A.waitForSelector("#liAutoriser", { timeout: 15000 });
    await B.waitForSelector(".li-code", { timeout: 15000 });
    assert.notEqual(await A.textContent(".li-code"), await B.textContent(".li-code"));
    await A.click("#liRefuser"); p.catch(() => {});
  });

  await t("appareil déjà connecté mais sans la clé : il affiche un code pour la recevoir", async () => {
    srv.cles = { empreinte: await A.evaluate((u) => cle.cleLocale(u).then((k) => k.empreinte), uid), kit: {} };
    const P = await nouvellePage(browser, "P", { connecte: true });
    await P.evaluate(() => liaison.panneauLiaison(document.getElementById("app"), ctxL, { connecte: true }));
    await P.waitForFunction(() => qrs.length > 0);
    const arg = (await P.evaluate(() => qrs.at(-1))).split("#/lier/")[1];
    assert.match(arg, /^r[a-f0-9]+\.[A-Za-z0-9_-]{86,88}$/, arg);
    assert.match(await P.textContent("#liConsigne"), /pas encore tes données/);
    await A.evaluate((arg) => liaison.viewLier(document.getElementById("app"), ctxL, arg), arg);
    await A.click("#liOui");
    await A.waitForSelector("#liR .li-code");
    await P.waitForSelector("#liMeme", { timeout: 15000 });
    assert.equal(await P.textContent(".li-code"), await A.textContent("#liR .li-code"));
    await P.click("#liMeme");
    await P.waitForFunction((u) => cle.cleLocale(u).then((k) => !!k), uid, { timeout: 10000 });
  });

  await t("appareil déjà connecté sans la clé qui scanne le code de l'appareil qui l'a", async () => {
    const Q = await nouvellePage(browser, "Q", { connecte: true });
    await A.evaluate(() => liaison.panneauLiaison(document.getElementById("app"), ctxL, { connecte: true }));
    await A.waitForFunction((n) => qrs.length > n, await A.evaluate(() => qrs.length - 1));
    const arg = (await A.evaluate(() => qrs.at(-1))).split("#/lier/")[1];
    assert.match(arg, /^d/);
    const fin = Q.evaluate((arg) => liaison.viewLier(document.getElementById("app"), ctxL, arg), arg);
    await A.waitForSelector("#liAutoriser", { timeout: 15000 });
    await Q.waitForSelector(".li-code", { timeout: 15000 });
    assert.equal(await A.textContent(".li-code"), await Q.textContent(".li-code"));
    await A.click("#liAutoriser"); await fin;
    await Q.waitForFunction((u) => cle.cleLocale(u).then((k) => !!k), uid, { timeout: 15000 });
  });

  // ---------- synchro chiffrée entre A et B (même clé) ----------
  for (const P of [A, B]) await P.evaluate(async (uid) => {
    const db = await import("/js/db.js"), S = await import("/js/sync.js");
    const k = await cle.cleLocale(uid);
    window.etatLocal = { eleves: [], appel: {} };
    window.rcRecus = [];
    S.initSync({ lire: (c) => etatLocal[c] ?? (db.OBJETS.includes(c) ? {} : []), ecrire: async (c, v) => { etatLocal[c] = v; }, rc: (m) => rcRecus.push(m) });
    const fauxT = { uid,
      versions: () => __srv("versions", {}), lire: (colls) => __srv("lire", { colls }), ecrire: (coll, base, data) => __srv("ecrire", { coll, base, data }),
      async canal({ message, statut }) { window.__recu = (p) => message(p); setTimeout(() => statut("ok"), 10); return { envoyer: (payload) => __srv("diffuser", { payload }), fermer() {} }; } };
    S.collectionsSynchronisees(db.COLLECTIONS);
    window.S = S; window.tc = C.transportChiffre(fauxT, k.cle, k.empreinte);
    await S.demarrer(tc);
  }, uid);

  await t("les élèves de A arrivent chez B ; le serveur ne voit que du chiffré", async () => {
    await A.evaluate(() => { etatLocal.eleves = [{ id: "e1", prenom: "Zoé Martin" }, { id: "e2", prenom: "Ilyes" }]; S.marquer("eleves"); });
    await B.waitForFunction(() => etatLocal.eleves.length === 2, null, { timeout: 10000 });
    assert.equal(await B.evaluate(() => etatLocal.eleves[0].prenom), "Zoé Martin");
    const brut = JSON.stringify(srv.rows);
    assert.ok(!/Zoé|Martin|Ilyes|prenom/.test(brut), "texte en clair sur le serveur");
    assert.deepEqual(Object.keys(srv.rows.eleves.data).sort(), ["ct", "f", "iv"]);
  });

  await t("modification des deux côtés : fusion", async () => {
    await A.evaluate(() => { etatLocal.eleves = [...etatLocal.eleves, { id: "e3", prenom: "Nour" }]; S.marquer("eleves"); });
    await B.evaluate(() => { etatLocal.eleves = [...etatLocal.eleves, { id: "e4", prenom: "Léo" }]; S.marquer("eleves"); });
    await A.waitForFunction(() => etatLocal.eleves.length === 4, null, { timeout: 15000 });
    await B.waitForFunction(() => etatLocal.eleves.length === 4, null, { timeout: 15000 });
  });

  await t("télécommande : message chiffré reçu, message en clair ignoré", async () => {
    await A.evaluate(() => S.envoyerRc({ cmd: "open", outil: "minuteur" }));
    await B.waitForFunction(() => rcRecus.length === 1, null, { timeout: 5000 });
    assert.equal(await B.evaluate(() => rcRecus[0].outil), "minuteur");
    await B.evaluate(() => window.__recu({ t: "rc", msg: { cmd: "open", outil: "piege" }, from: "x" }));
    await new Promise((r) => setTimeout(r, 300));
    assert.equal(await B.evaluate(() => rcRecus.length), 1);
  });

  await t("retour en arrière par le serveur : refusé, rien n'est écrasé", async () => {
    const avant = srv.rows.eleves; // version actuelle
    // ancien bloc remis avec un numéro de version plus grand
    const ancien = { v: avant.v + 5, data: JSON.parse(JSON.stringify(srv.rows.eleves.data)) };
    srv.rows.eleves = ancien;
    const r = await B.evaluate(() => tc.lire(["eleves"]).then(() => "lu", (e) => e.message));
    assert.equal(r, "CHIFFRE_ILLISIBLE");
    assert.equal(await B.evaluate(() => etatLocal.eleves.length), 4);
    srv.rows.eleves = avant;
  });
} finally { await browser.close(); }
console.log(`${ok} tests réussis`);
