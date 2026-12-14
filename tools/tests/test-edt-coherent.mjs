// v0.253 : emploi du temps cohérent (type -> semaines à venir, Détaillé modifiable, ateliers par créneau, zoom). Serveur local sur :8765.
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

    await t(`${nom} : changer le type atteint le jeudi adapté et la semaine modifiée`, async () => {
      // Écriture du jeudi : on la modifie dans le type (Simplifié).
      await p.click('.eg-b[data-id="Jecr"]'); await p.click('.eg-b[data-id="Jecr"]');
      await p.waitForSelector("#f [name=libelle]");
      await p.fill("#f [name=libelle]", "Graphisme"); await p.fill("#f [name=fin]", "11:20");
      await p.click("#f button.primary"); await p.waitForTimeout(300);
      const jr = await idb(p, "journal"), e = await idb(p, "edt");
      const s17 = jr["2026-12-17"].slots.find((x) => x.id === "Jecr");
      assert.equal(s17.libelle, "Graphisme"); assert.equal(s17.fin, "11:20");
      const v = e.find((x) => x.id === "vJecr"); assert.equal(v.libelle, "Graphisme"); assert.equal(v.fin, "11:20");
      // Un créneau ajouté au type arrive aussi le jeudi adapté.
      await p.evaluate(() => document.querySelector('.eg-b[data-id="Jecr"]').scrollIntoView());
      await p.click('[data-add="Jeudi"]'); await p.waitForSelector("#f [name=discipline]");
      await p.fill("#f [name=debut]", "14:10"); await p.fill("#f [name=fin]", "14:40"); await p.fill("#f [name=discipline]", "Motricité");
      await p.click("#f button.primary"); await p.waitForTimeout(300);
      const jr2 = await idb(p, "journal"); assert.ok(jr2["2026-12-17"].slots.some((x) => x.discipline === "Motricité"));
      assert.ok((await idb(p, "edt")).some((x) => x.edt === "var" && x.discipline === "Motricité" && x.src));
      await p.screenshot({ path: `${SHOTS}/edt-${nom}-1-simplifie.png` });
    });

    await t(`${nom} : Détaillé montre la même chose, ateliers par créneau`, async () => {
      await p.click('[data-edtmode="1"]'); await p.waitForSelector(".eg-lecture");
      const txt = (id) => p.$eval(`.eg-b[data-id="${id}"]`, (e) => e.innerText);
      assert.match(await txt("2026-12-17|Jecr"), /Graphisme/);
      assert.ok(await p.$('.eg-b[data-id^="2026-12-17|"]:has-text("Motricité")'));
      const l1 = await txt("2026-12-14|Lat1"), l2 = await txt("2026-12-14|Lat2"), l3 = await txt("2026-12-14|Lat3");
      assert.match(l1, /Perles/); assert.doesNotMatch(l1, /Puzzle|Ancien/); assert.match(l2, /Puzzle/); assert.doesNotMatch(l2, /Perles/);
      assert.doesNotMatch(l3, /Perles|Puzzle/);
      const j2 = await txt("2026-12-17|Jat2"), j3 = await txt("2026-12-17|Jat3");
      assert.doesNotMatch(j2, /Puzzle/); assert.match(j3, /Puzzle/);
      await p.screenshot({ path: `${SHOTS}/edt-${nom}-2-detaille.png`, fullPage: true });
    });

    await t(`${nom} : glisser une séance sur une autre les échange (cette semaine seulement)`, async () => {
      const a = await p.$('.eg-b[data-id="2026-12-14|Lecr"]'), c = await p.$('.eg-b[data-id="2026-12-14|Lacc"]');
      await a.evaluate((e) => e.scrollIntoView({ block: "center" })); await p.waitForTimeout(200);
      const ra = await a.boundingBox(), rc = await c.boundingBox();
      if (mobile) {
        await p.evaluate(() => window.__dbg = 1);
        // au doigt : appui long puis glisser (événements pointeur)
        const s = await p.evaluateHandle(() => document.querySelector('.eg-b[data-id="2026-12-14|Lecr"]'));
        const x0 = ra.x + ra.width / 2, y0 = ra.y + ra.height / 2, x1 = rc.x + rc.width / 2, y1 = rc.y + rc.height / 2;
        await p.evaluate(({ x0, y0 }) => { const el = document.elementFromPoint(x0, y0); el.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 1, pointerType: "touch", isPrimary: true, clientX: x0, clientY: y0 })); }, { x0, y0 });
        await p.waitForTimeout(450);
        for (let k = 1; k <= 8; k++) await p.evaluate(({ x, y }) => window.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerId: 1, pointerType: "touch", isPrimary: true, clientX: x, clientY: y })), { x: x0 + (x1 - x0) * k / 8, y: y0 + (y1 - y0) * k / 8 });
        await p.waitForTimeout(100);
        await p.evaluate(({ x, y }) => window.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 1, pointerType: "touch", isPrimary: true, clientX: x, clientY: y })), { x: x1, y: y1 });
      } else {
        await p.mouse.move(ra.x + ra.width / 2, ra.y + ra.height / 2); await p.mouse.down();
        await p.mouse.move(rc.x + rc.width / 2, rc.y + rc.height / 2, { steps: 12 }); await p.waitForTimeout(100); await p.mouse.up();
      }
      await p.waitForTimeout(700);
      const jr = await idb(p, "journal"), L = jr["2026-12-14"].slots;
      assert.equal(L.find((x) => x.id === "Lecr").debut, "08:30"); assert.equal(L.find((x) => x.id === "Lacc").debut, "10:40");
      assert.ok(await p.$('.eg-annul:has-text("cette semaine seulement")'));
      const e = await idb(p, "edt"); assert.equal(e.find((x) => x.id === "Lecr").debut, "10:40", "le type ne bouge pas");
      await p.screenshot({ path: `${SHOTS}/edt-${nom}-3-echange.png` });
    });

    await t(`${nom} : horaires d'un créneau pour ce jour, depuis le Détaillé`, async () => {
      await p.click('.eg-b[data-id="2026-12-15|Mecr"]'); await p.waitForSelector("#cjHor");
      await p.click("#cjHor"); await p.waitForSelector("#f [name=fin]");
      await p.fill("#f [name=fin]", "11:30"); console.log("fin=", await p.$eval("#f [name=fin]", (e) => e.value), await p.$eval(".modal", (e) => e.innerText.slice(0, 200))); await p.screenshot({ path: `${SHOTS}/edt-${nom}-hor.png` }); await p.click("#f button.primary"); await p.waitForTimeout(300);
      const jr = await idb(p, "journal"); assert.equal(jr["2026-12-15"].slots.find((x) => x.id === "Mecr").fin, "11:30");
      assert.match(await p.$eval('.eg-b[data-id="2026-12-15|Mecr"]', (e) => e.innerText), /11:30/);
    });

    await t(`${nom} : zoom de la grille`, async () => {
      await p.click('[data-egzoom="+"]'); await p.click('[data-egzoom="+"]');
      assert.equal(await p.$eval(".eg", (e) => e.style.getPropertyValue("--zoom")), "1.5");
      await p.screenshot({ path: `${SHOTS}/edt-${nom}-4-zoom.png` });
      await p.click('[data-egzoom="-"]'); await p.click('[data-egzoom="-"]');
    });
    await t(`${nom} : fiche d'ateliers, place matin / après-midi par passage`, async () => {
      await p.goto("http://localhost:8765/index.html#/fiches/cur"); await p.waitForSelector(".at-place");
      const b = await p.$('[data-tplace="tcur|Lundi#2"]'); await b.scrollIntoViewIfNeeded(); await b.click(); await p.waitForTimeout(200);
      const f = (await idb(p, "fiches")).find((x) => x.id === "cur");
      assert.equal(f.temps[0].places["Lundi#2"], "aprem");
      await (await p.$('.at-rot')).screenshot({ path: `${SHOTS}/edt-${nom}-5-ateliers.png` });
    });
    await ctx.close();
  }
  // Recopier les ateliers : la rotation continue quand il y a moins de passages que d'ateliers.
  const ctx = await b.newContext(); const p = await ctx.newPage();
  await p.goto("http://localhost:8765/index.html#/accueil"); await p.waitForTimeout(400);
  await t("rotation continue d'une semaine à l'autre", async () => {
    const r = await p.evaluate(async () => { const m = await import("/js/ateliers.js");
      const t = { ateliers: ["a", "b", "c", "d"].map((id) => ({ id })), jours: ["Lundi"], passages: 2, rotation: { Lundi: { g: "a" }, "Lundi#2": { g: "b" } } };
      m.continuerRotation(t, ["Lundi", "Mardi"], 1); return t.rotation; });
    assert.deepEqual(r, { Lundi: { g: "c" }, "Lundi#2": { g: "d" } });
  });
  await ctx.close();
  assert.deepEqual(errs, []);
  console.log(`\n${ok} vérifications OK`);
} finally { await b.close(); }
