// v0.267 : modes d'affichage de l'éditeur (Impression, Libre, Présentation) et repères [photo N] de Présenter aux élèves.
// Serveur statique sur localhost:8765 à la racine du dépôt. Captures dans /tmp/shots.
import { createRequire } from "node:module";
const { chromium } = createRequire("/home/user/bagaschool/")("playwright");
import assert from "node:assert/strict";
import fs from "node:fs";
const S = "/tmp/shots"; fs.mkdirSync(S, { recursive: true });
let ok = 0; const t = async (nom, f) => { await f(); ok++; console.log("ok -", nom); };
const b = await chromium.launch(); const errs = [];
const PNG = "iVBORw0KGgoAAAANSUhEUgAAAEAAAAAoCAIAAADBrGu+AAAAS0lEQVR4nO3PQQ3AIADAQEANcpCNrIngcVnSU9DOe/b4s6UDXjWgNaA1oDWgNaA1oDWgNaA1oDWgNaA1oDWgNaA1oDWgNaA1oDWgfYb+AZD+QWAKAAAAAElFTkSuQmCC";
const DARK = process.env.SOMBRE === "1";
const prep = async (vp, mobile = false) => {
  const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: +(process.env.DSF || 1), isMobile: mobile, hasTouch: mobile });
  await ctx.route(/supabase\.co/, (r) => r.abort());
  const p = await ctx.newPage(); p.on("pageerror", (e) => errs.push(e.message));
  await p.goto("http://localhost:8765/index.html#/accueil"); await p.waitForTimeout(600);
  await p.evaluate(async (dark) => {
    const db = await new Promise((ok) => { const r = indexedDB.open("bagaschool", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onsuccess = () => ok(r.result); });
    const put = (k, v) => new Promise((ok) => { const tx = db.transaction("kv", "readwrite"); tx.objectStore("kv").put(v, k); tx.oncomplete = ok; });
    await put("reglages", { niveaux: ["CM1"], jours: ["Lundi", "Mardi", "Jeudi", "Vendredi"], _onboard: true, onboardingFait: true, _introVue: true, ...(dark ? { theme: "sombre" } : {}) });
    localStorage.setItem("bagaschool-vu-version", "9.999");
  }, DARK);
  return p;
};
// Document comme Présenter aux élèves le fabrique (réponse de Turing avec un [photo 5] dans une liste).
const creer = (p, md, photos) => p.evaluate(async ([md, photos]) => {
  const R = await import("/js/redaction.js"), N = await import("/js/numeriser.js");
  const d = R.documentDepuisSite({ titre: "Alan Turing", contenu: md }, photos, { cle: "contenu" });
  const x = R.nouveauDoc({ titre: d.titre, html: d.html, mise: d.mise, cats: ["projeter"] }); x.presentation = true;
  await N.enregistrer(x); return { id: x.id, html: d.html };
}, [md, photos]);
const MD = "# Alan Turing\n\n[saut]\n\n[photo 1]\n\n## Qui était Alan Turing ?\n\n- Né en **1912** à Londres.\n- Un grand **mathématicien**.\n- [photo 5]\n\n[saut]\n\n## Enigma\n\nPendant la guerre, il casse le code **Enigma**.\n\n[photo 2 : la machine]\n\n[saut]\n\n## À retenir\n\n- Le père de l'informatique [photo 9].\n- La machine de Turing.";

await t("documentDepuisSite : [photo N] dans une liste ou avec légende, photo absente retirée, titre + photo réunis", async () => {
  const p = await prep({ width: 1280, height: 820 });
  const { html } = await creer(p, MD, { 1: `data:image/png;base64,${PNG}`, 2: `data:image/png;base64,${PNG}` });
  assert.doesNotMatch(html, /\[photo|@@PHOTO/);
  assert.equal((html.match(/<figure/g) ?? []).length, 2);
  assert.match(html, /^<h1[^>]*>Alan Turing<\/h1><figure/); // plus de première diapositive avec le titre seul
  assert.match(html, /<\/figure><hr class="sc-saut"[^>]*><h2>Qui était/);
  assert.match(html, /<li>Un grand <b>mathématicien<\/b>\.<\/li><\/ul>/);
  assert.match(html, /Le père de l'informatique\.<\/li>/);
  await p.context().close();
});

let id;
await t("PC : un document Présenter aux élèves s'ouvre en Présentation, une diapositive à la fois, vignettes", async () => {
  const p = await prep({ width: 1280, height: 820 });
  ({ id } = await creer(p, MD, { 1: `data:image/png;base64,${PNG}`, 2: `data:image/png;base64,${PNG}` }));
  await p.goto(`http://localhost:8765/index.html#/rediger/${id}`); await p.waitForSelector(".rd-vign"); await p.waitForTimeout(700);
  assert.equal(await p.getAttribute('[data-vue="presentation"]', "aria-pressed"), "true");
  assert.equal(await p.locator(".rd-vign").count(), 4);
  assert.match(await p.textContent(".rd-compte"), /4 diapositives/);
  const visibles = () => p.$$eval(".rd-texte > *", (L) => L.filter((x) => getComputedStyle(x).display !== "none").map((x) => x.tagName + ":" + x.textContent.slice(0, 20)));
  assert.deepEqual(await visibles(), ["H1:Alan Turing", "FIGURE:"]);
  assert.ok(!(await p.isHidden(".rd-presenter")));
  await p.screenshot({ path: `${S}/vues-pres-pc-1.png` });
  await p.click('.rd-vign[data-diapo="2"] .rd-vign-b'); await p.waitForTimeout(300);
  assert.deepEqual((await visibles())[0], "H2:Enigma");
  // on écrit dans la diapositive : le texte reste dans le document, la vignette suit
  await p.keyboard.press("End"); await p.keyboard.type(" Génial !"); await p.waitForTimeout(900);
  assert.match(await p.textContent('.rd-vign[data-diapo="2"]'), /Enigma Génial/);
  // Retour arrière au début de la diapositive : la précédente (cachée) n'est pas touchée
  await p.keyboard.press("Home"); await p.keyboard.press("Backspace"); await p.waitForTimeout(200);
  assert.equal(await p.locator(".rd-texte > hr.sc-saut").count(), 3);
  // Ctrl+A ne prend que la diapositive
  await p.keyboard.press("Control+a"); assert.doesNotMatch(await p.evaluate(() => getSelection().toString()), /Alan Turing|retenir/);
  await p.click('.rd-vign[data-diapo="2"] [data-r="haut"]'); await p.waitForTimeout(500);
  assert.match(await p.textContent('.rd-vign[data-diapo="1"]'), /Enigma/);
  await p.click('.rd-vign-plus'); await p.waitForTimeout(500);
  assert.equal(await p.locator(".rd-vign").count(), 5);
  await p.keyboard.type("Quiz"); await p.waitForTimeout(900);
  assert.match(await p.textContent('.rd-vign[data-diapo="2"]'), /Quiz/);
  await p.screenshot({ path: `${S}/vues-pres-pc-2.png` });
  await p.click('.rd-vign[data-diapo="2"] [data-r="suppr"]'); await p.waitForTimeout(500);
  assert.equal(await p.locator(".rd-vign").count(), 4);
  await p.keyboard.press("Control+z"); await p.waitForTimeout(500);
  assert.equal(await p.locator(".rd-vign").count(), 5);
  // Présenter part de la diapositive en cours
  await p.click('.rd-vign[data-diapo="1"] .rd-vign-b'); await p.waitForTimeout(200);
  await p.click(".rd-presenter"); await p.waitForSelector(".pr-plein .pr-diapo"); await p.waitForTimeout(300);
  assert.match(await p.textContent(".pr-plein .dc-num"), /^2 \//); assert.match(await p.textContent(".pr-plein .pr-diapo"), /Enigma/);
  await p.keyboard.press("Escape"); await p.waitForTimeout(300);
  // Libre : tout le texte, pas de repères de page
  await p.click('[data-vue="libre"]'); await p.waitForTimeout(500);
  assert.equal((await visibles()).length, await p.locator(".rd-texte > *").count());
  assert.equal(await p.locator(".rd-saut").count(), 0); assert.ok(await p.isHidden(".rd-diapos"));
  await p.screenshot({ path: `${S}/vues-libre-pc.png` });
  // Impression : pages A4 et repères
  await p.click('[data-vue="impression"]'); await p.waitForTimeout(700);
  assert.ok((await p.locator(".rd-saut").count()) >= 3);
  await p.screenshot({ path: `${S}/vues-impression-pc.png` });
  // le mode choisi est gardé avec le document
  await p.waitForTimeout(800); await p.reload(); await p.waitForSelector(".rd-texte"); await p.waitForTimeout(500);
  assert.equal(await p.getAttribute('[data-vue="impression"]', "aria-pressed"), "true");
  await p.context().close();
});

await t("téléphone : Présentation, vignettes en bas, icônes seules", async () => {
  const p = await prep({ width: 390, height: 844 }, true);
  const { id: id2 } = await creer(p, MD, { 1: `data:image/png;base64,${PNG}`, 2: `data:image/png;base64,${PNG}` });
  await p.goto(`http://localhost:8765/index.html#/rediger/${id2}`); await p.waitForSelector(".rd-vign"); await p.waitForTimeout(700);
  const r = await p.$eval(".rd-feuille", (x) => x.getBoundingClientRect().toJSON()), v = await p.$eval(".rd-diapos", (x) => x.getBoundingClientRect().toJSON());
  assert.ok(v.top > r.top, "vignettes sous la diapositive"); assert.ok(r.right <= 391, "diapositive dans l'écran");
  await p.screenshot({ path: `${S}/vues-pres-tel.png` });
  await p.click('[data-vue="libre"]'); await p.waitForTimeout(500);
  await p.screenshot({ path: `${S}/vues-libre-tel.png` });
  await p.context().close();
});

await b.close();
assert.deepEqual(errs, []);
console.log(`${ok} tests ok`);
