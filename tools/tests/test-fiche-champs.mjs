// v0.253 : en-tête officiel de la fiche de prép (domaine d'apprentissage > sous-domaine > objectif du programme (BO) >
// objectif spécifique > critères de réussite). Serveur : python3 -m http.server 8765 --bind 127.0.0.1 à la racine.
import { createRequire } from "node:module";
const { chromium } = createRequire("/home/user/bagaschool/")("playwright");
import assert from "node:assert/strict";
const SHOTS = process.env.SHOTS || "/tmp/shots";
let ok = 0; const t = async (nom, f) => { await f(); ok++; console.log("ok -", nom); };
const b = await chromium.launch(); const errs = [];
const fiches = [
  { id: "fm", titre: "Combien de jetons ?", discipline: "Outils mathématiques", domaine: "", niveau: "GS", date: "2026-12-15", duree: "30 min", periode: "P2", annee: "2026-2027",
    objectif: "dénombrer une collection jusqu'à 10", competences: ["c1o-239"], materiel: "Jetons", criteresReussite: "Je donne le bon nombre de jetons.", criteresRealisation: "Je touche chaque jeton une fois.",
    phases: [{ type: "Découverte", titre: "", duree: "10 min", modalite: "Collectif", deroulement: "Montrer une boîte." }], traceEcrite: "", bilan: "" },
  { id: "fe", titre: "Les compléments à 10", discipline: "Mathématiques", domaine: "Nombres et calcul", niveau: "CE1", date: "2026-12-15", duree: "45 min", periode: "P2", annee: "2026-2027",
    objectif: "", competences: [], materiel: "", phases: [{ type: "Entraînement", titre: "", duree: "15 min", modalite: "Individuel", deroulement: "" }], traceEcrite: "", bilan: "" },
];
const lire = (p, k) => p.evaluate(async (k) => { const db = await new Promise((ok) => { const r = indexedDB.open("bagaschool", 1); r.onsuccess = () => ok(r.result); }); return new Promise((ok) => { const q = db.transaction("kv").objectStore("kv").get(k); q.onsuccess = () => ok(q.result); }); }, k);
try {
  for (const [nom, vp, mobile] of [["pc", { width: 1280, height: 900 }, false], ["tel", { width: 390, height: 844 }, true]]) {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile, serviceWorkers: "block" });
    await ctx.route(/supabase\.co/, (r) => r.abort());
    const p = await ctx.newPage(); p.on("pageerror", (e) => errs.push(nom + ": " + e.message)); p.on("dialog", (d) => d.accept());
    await p.goto("http://localhost:8765/index.html#/accueil"); await p.waitForTimeout(800);
    await p.evaluate(async (fiches) => {
      const db = await new Promise((ok) => { const r = indexedDB.open("bagaschool", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onsuccess = () => ok(r.result); });
      const put = (k, v) => new Promise((ok) => { const tx = db.transaction("kv", "readwrite"); tx.objectStore("kv").put(v, k); tx.oncomplete = ok; });
      await put("reglages", { niveaux: ["GS", "CE1"], jours: ["Lundi", "Mardi", "Jeudi", "Vendredi"], classes: [{ id: "c1", nom: "GS-CE1" }], _onboard: true, onboardingFait: true, _introVue: true, _demarrageMasque: true });
      await put("fiches", fiches);
    }, fiches);
    await p.goto("http://localhost:8765/index.html#/fiches/fm"); await p.reload();
    await t(`${nom} : maternelle, en-tête dans l'ordre officiel`, async () => {
      await p.waitForSelector("#f", { timeout: 15000 });
      const labels = await p.$$eval("#f label, #f .label-row > span", (l) => l.map((x) => x.childNodes[0]?.textContent?.trim() || x.textContent.trim().split("\n")[0]));
      const ordre = ["Domaine d'apprentissage", "Sous-domaine", "Objectif d'apprentissage du programme (BO)", "Objectif spécifique de la séance", "Critères de réussite"].map((x) => labels.findIndex((l) => l.includes(x)));
      assert.ok(ordre.every((k, i) => k >= 0 && (i === 0 || k > ordre[i - 1])), "ordre " + JSON.stringify(ordre) + " " + JSON.stringify(labels));
      assert.equal(await p.$eval('select[name="discipline"]', (s) => s.selectedOptions[0].textContent), "L'acquisition des premiers outils mathématiques");
      assert.equal(await p.$eval('select[name="discipline"]', (s) => s.value), "Outils mathématiques");
      assert.ok((await p.$$eval("#doms option", (l) => l.map((o) => o.value))).includes("Découvrir les nombres"));
      assert.equal(await p.$eval('textarea[name="criteresReussite"]', (x) => x.value), "Je donne le bon nombre de jetons.");
      assert.equal(await p.$eval('textarea[name="objectif"]', (x) => x.placeholder), "L'élève doit être capable de…");
      // l'ancien critère de réalisation reste dans « Pour toute la séance », le critère de réussite n'y est plus en double
      assert.equal(await p.$$eval('textarea[name="criteresReussite"]', (l) => l.length), 1);
      assert.ok(await p.$('textarea[name="criteresRealisation"]'));
      assert.ok((await p.textContent(".chips")).includes("quantité d’objets"));
      await p.screenshot({ path: `${SHOTS}/${nom}-1-maternelle.png`, fullPage: true });
    });
    await t(`${nom} : sous-domaine et critères enregistrés`, async () => {
      await p.fill('input[name="domaine"]', "Découvrir les nombres");
      await p.fill('textarea[name="criteresReussite"]', "Je dis combien il y a de jetons.");
      await p.waitForTimeout(400);
      const f = (await lire(p, "fiches")).find((x) => x.id === "fm");
      assert.equal(f.domaine, "Découvrir les nombres"); assert.equal(f.criteresReussite, "Je dis combien il y a de jetons.");
    });
    await t(`${nom} : impression avec les nouveaux intitulés`, async () => {
      await p.click("#imp"); await p.waitForSelector(".imp-apercu .fp-infos", { timeout: 10000 });
      const th = await p.$$eval(".imp-apercu .fp-infos th", (l) => l.map((x) => x.textContent.trim()));
      assert.deepEqual(th, ["Domaine d'apprentissage", "Sous-domaine", "Objectif du programme (BO)", "Objectif spécifique", "Critères de réussite", "Matériel"]);
      const txt = await p.textContent(".imp-apercu");
      assert.ok(txt.includes("L'acquisition des premiers outils mathématiques"));
      assert.ok(txt.includes("Je touche chaque jeton une fois") && !txt.includes("Critères de réussite (toute la séance)"));
      await p.screenshot({ path: `${SHOTS}/${nom}-2-impression.png` });
      await p.click(".modal [data-close], [data-close]");
    });
    await t(`${nom} : élémentaire, Discipline / Domaine`, async () => {
      await p.goto("http://localhost:8765/index.html#/fiches/fe"); await p.waitForSelector("#f");
      const t1 = await p.$eval('select[name="discipline"]', (s) => s.closest("label").childNodes[0].textContent.trim());
      const t2 = await p.$eval('input[name="domaine"]', (s) => s.closest("label").childNodes[0].textContent.trim());
      assert.equal(t1, "Discipline"); assert.equal(t2, "Domaine");
      assert.equal(await p.$eval('select[name="discipline"]', (s) => s.value), "Mathématiques");
      await p.screenshot({ path: `${SHOTS}/${nom}-3-elementaire.png`, fullPage: true });
    });
    await ctx.close();
  }
} finally { await b.close(); }
assert.deepEqual(errs, []);
console.log(`${ok} tests ok`);
