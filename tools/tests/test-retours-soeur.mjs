// v0.253 (retours de la sœur de Kiara, 2026-12-14) : tableau de bord (nom, classes, documents), consignes de l'enquête
// grammaticale, phrases à transposer, révisions par matière, jauge des niveaux de voix, groupes d'après les évaluations,
// support des devoirs. Lancer un serveur sur le dossier du dépôt : python3 -m http.server 8765
import { createRequire } from "node:module";
const { chromium } = createRequire("/home/user/bagaschool/")("playwright");
import assert from "node:assert/strict";
const SHOTS = process.env.SHOTS || "/tmp/shots";
const URL0 = "http://localhost:8765/index.html";
let ok = 0; let P; const errs = [];
const t = async (nom, f) => { try { await f(); } catch (e) { console.log("ERRS", errs, P && (await P.evaluate(() => location.hash + " " + document.body.innerText.slice(0, 300)))); throw e; } ok++; console.log("ok -", nom); };

const ELEVES = [["a", "Ana", "CE1"], ["b", "Bilal", "CE1"], ["c", "Chloé", "CE1"], ["d", "Dina", "CE2"], ["e", "Enzo", "CE2"], ["f", "Fanny", "CE2"], ["g", "Gabin", "CE2"], ["h", "Hugo", "CE1"]]
  .map(([id, prenom, niveau]) => ({ id, prenom, niveau }));
// résultats : a, b très bien ; c, d moyens ; e, f fragiles ; g, h sans résultat
const RES = { a: ["D", "D"], b: ["A", "D"], c: ["A", "PA"], d: ["PA", "A"], e: ["NA", "PA"], f: ["NA", "NA"] };
const donnees = (jour) => ({
  reglages: { niveaux: ["CE1", "CE2"], jours: ["Lundi", "Mardi", "Jeudi", "Vendredi"], _onboard: true, onboardingFait: true, _introVue: true, classes: [{ id: "c1", nom: "CE1-CE2 Valrian" }, { id: "c2", nom: "CM2 jeudi" }] },
  eleves: [...ELEVES.map((e) => ({ ...e, classe: "c1" })), { id: "z", prenom: "Zoé", classe: "c2" }],
  evaluations: [{ id: "ev1", titre: "Numération", discipline: "Mathématiques", date: "2026-12-01", items: [{ texte: "Lire les nombres" }, { texte: "Écrire les nombres" }], resultats: Object.fromEntries(Object.entries(RES).map(([id, r]) => [id, { 0: r[0], 1: r[1] }])) }],
  edt: [{ id: "s1", jour: "Jeudi", debut: "08:30", fin: "09:30", discipline: "Français" }, { id: "s2", jour: "Jeudi", debut: "09:30", fin: "10:30", discipline: "Mathématiques" }],
  journal: { [jour]: { creneaux: { s2: { supports: [{ id: "u1", type: "lien", url: "https://example.org/fiche-numeration", titre: "Fiche numération" }] } }, notes: "" } },
  devoirs: {},
});

const b = await chromium.launch();
try {
  for (const [nom, vp, mobile] of [["pc", { width: 1600, height: 900 }, false], ["tel", { width: 390, height: 844 }, true]]) {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile });
    await ctx.route(/supabase\.co/, (r) => r.abort());
    const p = await ctx.newPage(); P = p; p.on("pageerror", (e) => errs.push(nom + ": " + e.message)); p.on("dialog", (d) => d.accept());
    await p.clock.setFixedTime(new Date("2026-12-17T08:40:00")); // un jeudi
    await p.goto(URL0 + "#/accueil"); await p.waitForTimeout(800);
    await p.evaluate(async (D) => {
      const db = await new Promise((ok) => { const r = indexedDB.open("bagaschool", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onsuccess = () => ok(r.result); });
      const put = (k, v) => new Promise((ok) => { const tx = db.transaction("kv", "readwrite"); tx.objectStore("kv").put(v, k); tx.oncomplete = ok; });
      for (const [k, v] of Object.entries(D)) await put(k, v);
      localStorage.setItem("bagaschool-classe", "c1"); localStorage.setItem("bagaschool-mt-visite", "1");
    }, donnees("2026-12-17"));
    await p.goto(URL0 + "#/accueil"); await p.reload(); await p.waitForTimeout(900);

    await t(`${nom} : tableau de bord, classes et documents du jour`, async () => {
      await p.waitForSelector(".tb-classes");
      assert.equal(await p.$$eval(".tb-classes [data-tbcl]", (l) => l.length), 2);
      const titre = await p.evaluate(() => document.title + " " + (document.querySelector("#title, .top h1, header h1")?.textContent ?? ""));
      assert.match(titre, /Tableau de bord/);
      await p.waitForSelector("#tbDocs .tb-doc");
      assert.match(await p.textContent("#tbDocs"), /Fiche numération/);
      await p.screenshot({ path: `${SHOTS}/soeur-${nom}-1-tableau-de-bord.png` });
      await p.click('[data-tbcl="c2"]'); await p.waitForTimeout(400);
      assert.equal(await p.evaluate(() => localStorage.getItem("bagaschool-classe")), "c2");
      assert.ok(await p.$('[data-tbcl="c2"].on'));
      await p.click('[data-tbcl="c1"]'); await p.waitForTimeout(400);
    });

    await t(`${nom} : enquête grammaticale avec consigne modifiable`, async () => {
      await p.evaluate(() => { localStorage.setItem("bagaschool-rituel-onglet", "grammaire"); localStorage.setItem("bagaschool-rituel-niv", "CE1"); });
      await p.goto(URL0 + "#/outils/rituels"); await p.waitForSelector(".rit-consigne");
      assert.deepEqual(await p.$$eval(".rit-consigne li", (l) => l.map((x) => x.textContent)), ["Souligne le verbe.", "Entoure le sujet."]);
      assert.match(await p.textContent("#ritTete"), /Phrases à transposer/);
      await p.click("#gcons"); await p.waitForSelector(".rit-cons-choix");
      await p.click('[data-gc="infinitif"]');
      assert.deepEqual(await p.$$eval(".rit-consigne li", (l) => l.map((x) => x.textContent)), ["Souligne le verbe.", "Entoure le sujet.", "Écris l'infinitif du verbe."]);
      await p.screenshot({ path: `${SHOTS}/soeur-${nom}-2-consignes.png` });
      await p.fill("#gconsTxt", "Souligne le verbe en rouge.\nEntoure le sujet en bleu."); await p.dispatchEvent("#gconsTxt", "change");
      assert.deepEqual(await p.$$eval(".rit-consigne li", (l) => l.map((x) => x.textContent)), ["Souligne le verbe en rouge.", "Entoure le sujet en bleu."]);
      await p.click("#gconsDef");
      assert.equal(await p.$$eval(".rit-consigne li", (l) => l.length), 2);
      await p.click("#gconsOk");
      await p.click('[data-niv="CM2"]'); await p.waitForTimeout(200);
      assert.equal(await p.$$eval(".rit-consigne li", (l) => l.length), 4);
    });

    await t(`${nom} : niveaux de voix en jauge`, async () => {
      await p.goto(URL0 + "#/outils/voix"); await p.waitForSelector('[data-vue="jauge"]');
      await p.click('[data-vue="jauge"]'); await p.waitForSelector(".jauge");
      await p.click('.voice-item[data-i="3"]'); await p.waitForTimeout(800);
      const r = await p.$eval(".jauge-aig", (g) => g.style.transform); assert.equal(r, "rotate(126deg)");
      assert.ok(await p.$('.jauge-s.on[data-i="3"]'));
      await p.screenshot({ path: `${SHOTS}/soeur-${nom}-3-jauge.png` });
      await p.click('[data-vue="niveaux"]'); await p.waitForSelector(".voice-big");
    });

    await t(`${nom} : groupes d'après les évaluations`, async () => {
      await p.goto(URL0 + "#/outils/groupes"); await p.waitForSelector('[data-sorte="hetero"]');
      assert.ok(await p.$('[data-sorte="niveau"]'), "par niveau proposé (CE1 et CE2)");
      await p.click('[data-sorte="homo"]'); await p.waitForTimeout(200);
      // 2 groupes de 4 : les plus fragiles d'abord
      await p.evaluate(() => { const s = document.querySelector(".stepper span"); return s.textContent; });
      while (+(await p.textContent(".stepper span")) > 2) await p.click('[data-d="-1"]');
      const g = await p.$$eval(".group", (l) => l.map((x) => [...x.querySelectorAll("div")].map((d) => d.textContent)));
      assert.equal(g.length, 2);
      assert.ok(g[0].includes("Fanny") && g[0].includes("Enzo"), "les plus fragiles ensemble");
      assert.ok(g[1].includes("Ana") && g[1].includes("Bilal"), "les plus solides ensemble");
      await p.click('[data-sorte="hetero"]'); await p.waitForTimeout(200);
      const h = await p.$$eval(".group", (l) => l.map((x) => [...x.querySelectorAll("div")].map((d) => d.textContent)));
      assert.ok(!(h[0].includes("Ana") && h[0].includes("Bilal")), "pas les deux meilleurs ensemble");
      assert.match(await p.textContent(".gr-note"), /2 élèves sans résultat/);
      await p.screenshot({ path: `${SHOTS}/soeur-${nom}-4-groupes.png` });
      await p.click('[data-sorte="niveau"]'); await p.waitForTimeout(200);
      assert.deepEqual(await p.$$eval(".group h3", (l) => l.map((x) => x.textContent)), ["CE1", "CE2"]);
      await p.click('[data-sorte="hasard"]');
    });

    await t(`${nom} : révisions rangées par matière`, async () => {
      await p.goto(URL0 + "#/outils/revisions"); await p.waitForSelector(".rv-listes h4");
      const h = await p.$$eval(".rv-listes h4", (l) => l.map((x) => x.textContent.trim()));
      assert.deepEqual(h.slice(0, 3), ["Français", "Mathématiques", "Questionner le monde"]);
      await p.screenshot({ path: `${SHOTS}/soeur-${nom}-5-revisions.png`, fullPage: true });
    });

    await t(`${nom} : devoir avec cahier rouge`, async () => {
      await p.goto(URL0 + "#/devoirs/2026-12-14"); await p.waitForSelector("[data-dvadd]");
      await p.click('[data-dvadd="2026-12-18"]'); await p.waitForSelector("#fdv");
      await p.fill("#fdv textarea", "Apprendre la leçon de numération");
      await p.selectOption("#fdv [name=disc]", "Mathématiques");
      await p.click('[data-dvs="cahier"]'); await p.click('[data-dvc="rouge"]');
      await p.screenshot({ path: `${SHOTS}/soeur-${nom}-6-devoir-form.png` });
      await p.click("#fdv .primary"); await p.waitForSelector(".dv-sup");
      assert.match(await p.textContent(".dv-sup"), /Cahier rouge/);
      const d = await p.evaluate(async () => { const db = await new Promise((ok) => { const r = indexedDB.open("bagaschool", 1); r.onsuccess = () => ok(r.result); }); return new Promise((ok) => { const q = db.transaction("kv").objectStore("kv").get("devoirs"); q.onsuccess = () => ok(q.result); }); });
      assert.equal(d["2026-12-18"][0].support, "cahier"); assert.equal(d["2026-12-18"][0].couleur, "rouge");
      await p.screenshot({ path: `${SHOTS}/soeur-${nom}-7-devoirs.png` });
      // le prochain devoir de maths reprend le cahier rouge
      await p.click('[data-dvadd="2026-12-17"]'); await p.waitForSelector("#fdv");
      await p.selectOption("#fdv [name=disc]", "Mathématiques");
      assert.ok(await p.$('[data-dvs="cahier"].on')); assert.ok(await p.$('[data-dvc="rouge"].on'));
      await p.click("#fdv [data-close]");
    });
    await ctx.close();
  }
  assert.deepEqual(errs, []);
  console.log(`\n${ok} tests ok`);
} finally { await b.close(); }
