// v0.264 : Mon tableau garde le document ouvert dans chaque zone (Projeter un document) et le rouvre avec le tableau.
// Serveur statique sur localhost:8765 à la racine du dépôt. Lecteur YouTube simulé. Captures dans /tmp/shots.
import { createRequire } from "node:module";
const { chromium } = createRequire("/home/user/bagaschool/")("playwright");
import assert from "node:assert/strict";
import fs from "node:fs";
const S = "/tmp/shots"; fs.mkdirSync(S, { recursive: true });
let ok = 0; const t = async (nom, f) => { await f(); ok++; console.log("ok -", nom); };
const b = await chromium.launch(); const errs = [];
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAEAAAAAoCAIAAADBrGu+AAAAS0lEQVR4nO3PQQ3AIADAQEANcpCNrIngcVnSU9DOe/b4s6UDXjWgNaA1oDWgNaA1oDWgNaA1oDWgNaA1oDWgNaA1oDWgNaA1oDWgfYb+AZD+QWAKAAAAAElFTkSuQmCC", "base64");
const ctx = await b.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
await ctx.route(/supabase\.co/, (r) => r.abort());
await ctx.route(/youtube-nocookie\.com\/embed\//, (r) => r.fulfill({ contentType: "text/html", body: "<html><body>LECTEUR</body></html>" }));
await ctx.route(/i\.ytimg\.com/, (r) => r.fulfill({ contentType: "image/png", body: PNG }));
const p = await ctx.newPage(); p.on("pageerror", (e) => errs.push(e.message));
const U = "http://localhost:8765/index.html";
const reglages = () => p.evaluate(async () => {
  const db = await new Promise((ok) => { const r = indexedDB.open("bagaschool", 1); r.onsuccess = () => ok(r.result); });
  return new Promise((ok) => { const g = db.transaction("kv").objectStore("kv").get("reglages"); g.onsuccess = () => ok(g.result); });
});
const feuillesDe = (r) => { const t = r.monTableau.tableaux.find((x) => x.id === r.monTableau.actif); const f = (n) => (n.d ? [...f(n.a), ...f(n.b)] : [n]); return f(t.racine); };
try {
  await p.goto(U + "#/accueil"); await p.waitForTimeout(800);
  await p.evaluate(async (png) => {
    const db = await new Promise((ok) => { const r = indexedDB.open("bagaschool", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onsuccess = () => ok(r.result); });
    const put = (k, v) => new Promise((ok) => { const tx = db.transaction("kv", "readwrite"); tx.objectStore("kv").put(v, k); tx.oncomplete = ok; });
    await put("reglages", { niveaux: ["CE1"], jours: ["Lundi", "Mardi", "Jeudi", "Vendredi"], _onboard: true, onboardingFait: true, _introVue: true,
      monTableau: { actif: "t1", tableaux: [{ id: "t1", nom: "Histoire", racine: { id: "s", d: "row", r: 0.5, a: { id: "za", o: "documents" }, b: { id: "zb", o: "documents" } } }] } });
    localStorage.setItem("bagaschool-vu-version", "9.999"); localStorage.setItem("bagaschool-mt-visite", "1");
    const res = await import("./js/ressources.js");
    const blob = new Blob([Uint8Array.from(atob(png), (c) => c.charCodeAt(0))], { type: "image/png" });
    await res.enregistrer({ id: "img1", nom: "Carte de France", type: "image/png", taille: blob.size, dossier: "", ajoute: new Date().toISOString(), blob, cats: ["projeter"] });
    await res.enregistrer({ id: "yt1", nom: "Avoir raison", lien: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", type: "lien", dossier: "", ajoute: new Date().toISOString(), cats: ["projeter"] });
  }, PNG.toString("base64"));
  await p.goto(U + "#/montableau"); await p.reload(); await p.waitForSelector(".mt-zone[data-z=za] .dc-carte");
  await t("ouvrir un document par zone le garde dans le tableau", async () => {
    await p.click(".mt-zone[data-z=za] .dc-carte[data-id=img1]");
    await p.click(".mt-zone[data-z=zb] .dc-carte[data-id=yt1]");
    await p.waitForSelector(".mt-zone[data-z=zb] .dc-nom"); await p.waitForTimeout(700);
    const f = feuillesDe(await reglages());
    assert.deepEqual(f.map((x) => x.dep?.v), [{ document: "img1" }, { document: "yt1" }]);
    assert.equal(f[1].dep.dit, "Document « Avoir raison »");
    // la zone n'a pas été remontée : le document est toujours affiché
    assert.equal(await p.textContent(".mt-zone[data-z=za] .dc-nom"), "Carte de France");
  });
  await t("rouvrir le tableau (rechargement) rouvre les deux documents", async () => {
    await p.goto(U + "#/accueil"); await p.waitForTimeout(400); await p.goto(U + "#/montableau"); await p.reload();
    await p.waitForSelector(".mt-zone[data-z=zb] .dc-nom");
    assert.equal(await p.textContent(".mt-zone[data-z=za] .dc-nom"), "Carte de France");
    assert.equal(await p.textContent(".mt-zone[data-z=zb] .dc-nom"), "Avoir raison");
    await p.screenshot({ path: `${S}/tableau-documents-rouvert.png` });
  });
  await t("revenir à la liste oublie le document de cette zone seulement", async () => {
    await p.click(".mt-zone[data-z=za] [data-a=liste]"); await p.waitForSelector(".mt-zone[data-z=za] .dc-carte"); await p.waitForTimeout(700);
    const f = feuillesDe(await reglages());
    assert.equal(f[0].dep, undefined); assert.deepEqual(f[1].dep.v, { document: "yt1" });
    await p.reload(); await p.waitForSelector(".mt-zone[data-z=zb] .dc-nom");
    assert.ok(await p.$(".mt-zone[data-z=za] .dc-carte"));
  });
  await t("document supprimé : la zone revient à la liste et l'oublie", async () => {
    await p.evaluate(async () => { const res = await import("./js/ressources.js"); await res.supprimer?.("yt1"); });
    await p.reload(); await p.waitForSelector(".mt-zone[data-z=zb] .dc-liste"); await p.waitForTimeout(700);
    assert.equal(feuillesDe(await reglages())[1].dep, undefined);
  });
  assert.deepEqual(errs, []);
  console.log(`\n${ok} tests ok`);
} finally { await b.close(); }
