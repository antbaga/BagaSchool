// v0.258 : jamais deux fois la même activité dans la semaine (ateliers), bulle qui ne reste plus collée à la souris. Serveur local sur :8765.
import { createRequire } from "node:module";
const { chromium } = createRequire("/home/user/bagaschool/")("playwright");
import assert from "node:assert/strict";
const SHOTS = "/tmp/shots";
let ok = 0; let P; const errs = [];
const t = async (nom, f) => { try { await f(); } catch (e) { console.log("ERRS", errs, P && (await P.evaluate(() => location.hash + " " + document.body.innerText.slice(0, 300)))); throw e; } ok++; console.log("ok -", nom); };
const J = { L: "Lundi", M: "Mardi", J: "Jeudi", V: "Vendredi" };
const base = Object.entries(J).flatMap(([k, jour]) => [
  { id: k + "acc", edt: "val", jour, debut: "08:30", fin: "09:00", discipline: "Accueil", couleur: "#cfe3f5" },
  { id: k + "at1", edt: "val", jour, debut: "09:00", fin: "09:40", discipline: "Ateliers", organisation: "ateliers", couleur: "#f9d9c4" },
  { id: k + "rec", edt: "val", jour, debut: "09:40", fin: "10:00", discipline: "Récréation", couleur: "#e5e5e5" },
  { id: k + "at2", edt: "val", jour, debut: "10:00", fin: "10:40", discipline: "Ateliers", organisation: "ateliers", couleur: "#f9d9c4" },
  { id: k + "ecr", edt: "val", jour, debut: "10:40", fin: "11:10", discipline: "Écriture", couleur: "#d6efd2" },
  { id: k + "at3", edt: "val", jour, debut: "13:30", fin: "14:10", discipline: "Ateliers", organisation: "ateliers", couleur: "#f9d9c4" },
]);
const variante = base.map((s) => ({ ...s, id: "v" + s.id, edt: "var", src: s.id }));
const at = (id, titre) => ({ id, type: "autonome", titre, domaine: "", prerequis: "", competences: [], comp: "", descriptif: "" });
const groupes = [{ id: "g1", nom: "Rouges", couleur: "#e55", eleves: [] }, { id: "g2", nom: "Bleus", couleur: "#55e", eleves: [] }];
const fiche = (id, semaine, titres) => ({ id, genre: "ateliers", titre: "Ateliers de la semaine", semaine, date: semaine, niveau: "MS", notes: "", phases: [], competences: [], groupes,
  temps: [{ id: "t" + id, nom: "Ateliers du matin", moment: "matin", domaines: "", passages: 2, places: { "Jeudi#2": "aprem" },
    ateliers: titres.map((x, i) => at(id + "a" + i, x)),
    rotation: Object.fromEntries(Object.values(J).flatMap((j) => [[j, { g1: id + "a0", g2: id + "a1" }], [j + "#2", { g1: id + "a1", g2: id + "a2" }]])) }] });
const journal = {
  "2026-12-17": { creneaux: { Jacc: { notes: "Comptine" } }, notes: "", slots: base.filter((s) => s.jour === "Jeudi").map((s) => ({ ...s })) },
  "2026-12-14": { creneaux: { Lat1: { ficheId: "old" } }, notes: "" },
};
const b = await chromium.launch();
const idb = (p, k) => p.evaluate((k) => new Promise((ok) => { const r = indexedDB.open("bagaschool", 1); r.onsuccess = () => { const q = r.result.transaction("kv").objectStore("kv").get(k); q.onsuccess = () => ok(q.result); }; }), k);
try {
  for (const [nom, vp, mobile] of [["pc", { width: 1600, height: 1000 }, false], ["tel", { width: 390, height: 844 }, true]]) {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile });
    await ctx.route(/supabase\.co/, (r) => r.abort());
    const p = await ctx.newPage(); P = p; p.on("pageerror", (e) => errs.push(nom + ": " + e.message)); p.on("dialog", (d) => d.accept());
    await p.clock.setFixedTime(new Date("2026-12-14T07:30:00"));
    await p.goto("http://localhost:8765/index.html#/accueil"); await p.waitForTimeout(800);
    await p.evaluate(async (d) => {
      const db = await new Promise((ok) => { const r = indexedDB.open("bagaschool", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onsuccess = () => ok(r.result); });
      const put = (k, v) => new Promise((ok) => { const tx = db.transaction("kv", "readwrite"); tx.objectStore("kv").put(v, k); tx.oncomplete = ok; });
      await put("reglages", { niveaux: ["MS"], jours: ["Lundi", "Mardi", "Jeudi", "Vendredi"], zone: "B", _onboard: true, onboardingFait: true, _introVue: true,
        edts: [{ id: "val", nom: "Valrian", niveaux: ["MS"] }, { id: "var", nom: "Semaines modifiées", base: "val", du: "2027-01-04", au: "2027-01-08", niveaux: ["MS"] }], edtActif: "val" });
      await put("edt", d.edt); await put("journal", d.journal); await put("fiches", d.fiches);
      localStorage.setItem("bagaschool-edt-detail", "0");
    }, { edt: [...base, ...variante], journal, fiches: [fiche("cur", "2026-12-14", ["Perles", "Pâte à sel", "Puzzle"]), fiche("old", "2026-12-07", ["Ancien A", "Ancien B", "Ancien C"])] });
    await p.goto("http://localhost:8765/index.html#/edt"); await p.reload();
    await p.waitForSelector(".eg-b");

    await p.click('.eg-b[data-id="Lecr"]'); await p.waitForTimeout(200);
    if (!mobile) await t("pc : un lâcher perdu pose la bulle au lieu de la laisser suivre la souris", async () => {
      const r = await p.locator('.eg-b[data-id="Lecr"]').boundingBox();
      await p.mouse.move(r.x + 20, r.y + 10); await p.mouse.down();
      await p.mouse.move(r.x + 20, r.y + 60, { steps: 5 }); await p.mouse.move(r.x + 20, r.y + 110, { steps: 5 });
      await p.waitForTimeout(100);
      assert.equal(await p.locator(".eg-fantome").count(), 1);
      // le navigateur ne voit pas le relâchement : le mouvement suivant arrive sans bouton appuyé
      await p.evaluate(({ x, y }) => window.dispatchEvent(new PointerEvent("pointermove", { pointerId: 1, pointerType: "mouse", isPrimary: true, buttons: 0, clientX: x, clientY: y, bubbles: true })), { x: r.x + 300, y: r.y + 400 });
      await p.waitForTimeout(600);
      assert.equal(await p.locator(".eg-fantome").count(), 0);
      const e = await idb(p, "edt"); const s = e.find((x) => x.id === "Lecr");
      assert.equal(s.jour, "Lundi"); assert.ok(s.debut > "10:40", "posée plus bas, là où elle était : " + s.debut);
      await p.mouse.up();
    });
    if (!mobile) await t("pc : Dupliquer pose la copie juste après", async () => {
      await p.reload(); await p.waitForSelector(".eg-b");
      await p.click('.eg-b[data-id="Lacc"]'); await p.click('.eg-b.sel [data-egact="dupliquer"]'); await p.waitForTimeout(300);
      const e = await idb(p, "edt"); const c = e.filter((x) => x.edt === "val" && x.jour === "Lundi" && x.discipline === "Accueil");
      assert.equal(c.length, 2); assert.ok(c.some((x) => x.debut === "09:00")); assert.equal(await p.locator(".eg-fantome").count(), 0);
    });
    await t(`${nom} : rotation automatique sans activité refaite`, async () => {
      const r = await p.evaluate(async () => {
        const m = await import("/js/ateliers.js");
        const at = (id, titre) => ({ id, titre, type: "autonome" });
        const G = [{ id: "a" }, { id: "b" }, { id: "c" }];
        const js = ["Lundi", "Mardi", "Jeudi", "Vendredi"];
        // 4 jours x 2 passages = 8 colonnes, 4 ateliers dont un dupliqué (même titre), plus le moment de l'après-midi qui reprend « Perles »
        const t1 = { id: "t1", moment: "matin", passages: 2, ateliers: [at("p", "Perles"), at("s", "Pâte à sel"), at("z", "Puzzle"), at("z2", "Puzzle")] };
        const t2 = { id: "t2", moment: "aprem", ateliers: [at("p2", "perles "), at("d", "Dessin"), at("l", "Lego")] };
        const f = { groupes: G, temps: [t1, t2] };
        const deja = {};
        for (const t of f.temps) m.fairTourner(t, G, m.colonnes(t, js).map((c) => c.cle), deja);
        const parG = {};
        for (const t of f.temps) for (const r of Object.values(t.rotation)) for (const [g, aid] of Object.entries(r)) (parG[g] ??= []).push(m.cleActivite(t.ateliers.find((x) => x.id === aid)));
        // sans doublon, rotation classique inchangée quand il y a assez d'ateliers
        const t3 = { id: "t3", ateliers: [at("1", "A"), at("2", "B"), at("3", "C"), at("4", "D")] };
        m.fairTourner(t3, G, ["Lundi", "Mardi", "Jeudi", "Vendredi"]);
        return { parG, dbl: m.doublons(f, js).size, t3: t3.rotation, t1: t1.rotation };
      });
      for (const [g, l] of Object.entries(r.parG)) assert.equal(new Set(l).size, l.length, g + " : " + l.join(","));
      assert.equal(r.dbl, 0);
      assert.deepEqual(r.t3.Lundi, { a: "1", b: "2", c: "3" }); assert.deepEqual(r.t3.Mardi, { a: "2", b: "3", c: "4" });
      assert.ok(Object.keys(r.t1["Lundi#2"]).length > 0);
    });
    await t(`${nom} : fiche : doublon en rouge, choisir une activité la retire de l'autre case`, async () => {
      // fiche « cur » : 3 ateliers, 8 passages, rotation d'avant qui refait Perles/Pâte à sel/Puzzle
      await p.goto("http://localhost:8765/index.html#/fiches/cur"); await p.waitForSelector(".at-rot select");
      assert.ok(await p.locator(".at-rot td.at-double").count() > 0);
      await p.click("[data-tourner]"); await p.waitForTimeout(300);
      assert.equal(await p.locator(".at-rot td.at-double").count(), 0);
      const f = (await idb(p, "fiches")).find((x) => x.id === "cur"), r = f.temps[0].rotation;
      const g1 = Object.values(r).map((x) => x.g1).filter(Boolean); assert.equal(new Set(g1).size, g1.length); assert.equal(g1.length, 3);
      // choisir à la main une activité déjà faite ailleurs : elle quitte l'autre case
      const sel = p.locator('select[data-rot="tcur|Vendredi#2|g1"]');
      const txt = await sel.locator("option").allTextContents(); assert.ok(txt.some((x) => /déjà/.test(x)), txt.join(" / "));
      await sel.selectOption("cura0"); await p.waitForTimeout(300);
      const r2 = (await idb(p, "fiches")).find((x) => x.id === "cur").temps[0].rotation;
      const l = Object.entries(r2).filter(([, x]) => x.g1 === "cura0"); assert.equal(l.length, 1); assert.equal(l[0][0], "Vendredi#2");
      assert.equal(await p.locator(".at-rot td.at-double").count(), 0);
      await p.screenshot({ path: `${SHOTS}/at-doublons-${nom}.png`, fullPage: false });
    });
    await ctx.close();
  }
} finally { await b.close(); }
console.log(`${ok} ok`, errs.length ? errs : "");
if (errs.length) process.exit(1);
