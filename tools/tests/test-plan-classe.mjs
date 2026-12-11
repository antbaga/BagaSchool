// v0.249 : plan de classe (salle : tableau et chaises, élèves, appel, groupes, tirage). Serveur : python3 -m http.server 8765 à la racine.
import { createRequire } from "node:module";
const { chromium } = createRequire("/home/user/bagaschool/")("playwright");
import assert from "node:assert/strict";
const SHOTS = process.env.SHOTS || "/tmp/shots";
let ok = 0; const t = async (nom, f) => { await f(); ok++; console.log("ok -", nom); };
const b = await chromium.launch(); const errs = [];
const N = ["Léa", "Noah", "Inès", "Adam", "Jade", "Malo", "Lina", "Sacha", "Zoé", "Timéo", "Rose", "Nathan", "Alba", "Yanis", "Chloé", "Elio", "Mia", "Hugo", "Lou", "Rayan", "Emma", "Gabin", "Maximilien", "Liam"];
const kv = (p, k) => p.evaluate(async (k) => { const db = await import("/js/db.js"); return db.get(k); }, k);
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
try {
  for (const [nom, vp, mobile] of [["pc", { width: 1280, height: 860 }, false], ["tel", { width: 390, height: 844 }, true]]) {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 2, isMobile: mobile, hasTouch: mobile });
    await ctx.route(/supabase\.co/, (r) => r.abort());
    const p = await ctx.newPage(); p.on("pageerror", (e) => errs.push(nom + ": " + e.message)); p.on("dialog", (d) => d.accept());
    await p.goto("http://localhost:8765/index.html#/accueil"); await p.waitForTimeout(700);
    await p.evaluate(async (N) => { const db = await import("/js/db.js"); await db.set("reglages", { _introVue: true, _demarrageMasque: true, niveaux: ["CE2"] }); await db.set("eleves", N.map((x, i) => ({ id: "e" + i, prenom: x, niveau: "CE2" }))); await db.set("appel", {}); await db.set("_historique", null); }, N);
    await p.goto("http://localhost:8765/index.html#/plan"); await p.reload();
    const tap = (sel, o) => (mobile ? p.tap(sel, o) : p.click(sel, o));
    await t(`${nom} : salle de départ`, async () => {
      await p.waitForSelector(".pl-bases");
      assert.equal(await p.inputValue("#plN"), "24");
      await tap('[data-base="ilots"]');
      await p.screenshot({ path: `${SHOTS}/${nom}-plan-0-depart.png` });
      await tap('[data-act="commencer"]');
      await p.waitForSelector(".pl-salle.m-eleves");
      const plan = (await kv(p, "reglages")).plans.defaut;
      assert.equal(plan.places.length, 24); assert.equal(plan.places.filter((x) => x.e).length, 24); assert.equal(plan.tableaux.length, 1);
      await p.screenshot({ path: `${SHOTS}/${nom}-plan-1-eleves.png` });
    });
    await t(`${nom} : Salle : poser une chaise d'un geste, la déplacer, tourner le tableau`, async () => {
      await tap('[data-mode="salle"]'); await p.waitForSelector(".pl-salle.m-salle");
      const r = await p.$eval(".pl-salle", (x) => { const b = x.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; });
      await p.mouse.click(r.x + r.w * 0.93, r.y + r.h * 0.5); if (mobile) await p.waitForTimeout(100);
      await p.waitForTimeout(300);
      let plan = (await kv(p, "reglages")).plans.defaut; assert.equal(plan.places.length, 25);
      const neuve = plan.places.find((x) => !x.e);
      // glisser la nouvelle chaise vers la gauche
      const el = await p.$(`[data-place="${neuve.id}"]`), bb = await el.boundingBox();
      await p.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await p.mouse.down();
      await p.mouse.move(bb.x + bb.width / 2 - r.w / 14, bb.y + bb.height / 2 + r.h / 10, { steps: 6 }); await p.mouse.up();
      await p.waitForTimeout(300);
      plan = (await kv(p, "reglages")).plans.defaut; const apres = plan.places.find((x) => x.id === neuve.id);
      assert.ok(Math.abs(apres.x - (neuve.x - 1)) < 0.01 && Math.abs(apres.y - (neuve.y + 1)) < 0.01, JSON.stringify([neuve, apres]));
      await p.waitForSelector(".pl-mini");
      await p.screenshot({ path: `${SHOTS}/${nom}-plan-2-salle.png` });
      await tap('[data-tableau]'); 
      await tap('.pl-mini [data-act="tourner"]');
      plan = (await kv(p, "reglages")).plans.defaut; assert.equal(plan.tableaux[0].v, true);
      await tap('.pl-mini [data-act="tourner"]');
      await tap(`[data-place="${neuve.id}"]`); await tap('.pl-mini [data-act="retirer"]');
      plan = (await kv(p, "reglages")).plans.defaut; assert.equal(plan.places.length, 24);
    });
    await t(`${nom} : Élèves : échanger deux élèves, retirer, replacer`, async () => {
      await tap('[data-mode="eleves"]');
      let plan = (await kv(p, "reglages")).plans.defaut; const [a, c] = plan.places;
      await tap(`[data-place="${a.id}"]`); await tap(`[data-place="${c.id}"]`);
      plan = (await kv(p, "reglages")).plans.defaut; assert.equal(plan.places[0].e, c.e); assert.equal(plan.places[1].e, a.e);
      await tap('[data-act="vider"]'); await p.waitForSelector("[data-nom]");
      assert.equal(await p.$$eval("[data-nom]", (l) => l.length), 24);
      await tap('[data-nom="e22"]'); await tap(`[data-place="${a.id}"]`);
      plan = (await kv(p, "reglages")).plans.defaut; assert.equal(plan.places[0].e, "e22");
      await tap('[data-act="hasard"]');
      plan = (await kv(p, "reglages")).plans.defaut; assert.equal(plan.places.filter((x) => x.e).length, 24);
    });
    await t(`${nom} : Appel sur le plan, écrit dans l'appel du jour`, async () => {
      await tap('[data-mode="appel"]'); await p.waitForSelector(".pl-salle.m-appel");
      const plan = (await kv(p, "reglages")).plans.defaut;
      const pa = plan.places.find((x) => x.e === "e5"), pb = plan.places.find((x) => x.e === "e10");
      await tap(`[data-place="${pa.id}"]`); await tap(`[data-place="${pb.id}"]`); await tap(`[data-place="${pb.id}"]`);
      const ap = (await kv(p, "appel"))[today()]; const demi = new Date().getHours() >= 12 ? "aprem" : "matin";
      assert.equal(ap[demi].e5, "A"); assert.equal(ap[demi].e10, "R");
      assert.match(await p.textContent(".pl-aide"), /23 présents/);
      await p.screenshot({ path: `${SHOTS}/${nom}-plan-3-appel.png` });
    });
    await t(`${nom} : Groupes et tirage au sort`, async () => {
      await tap('[data-mode="groupes"]'); await p.waitForSelector(".pl-place.groupe");
      const couleurs = await p.$$eval(".pl-place.groupe", (l) => new Set(l.map((x) => x.style.getPropertyValue("--g"))).size);
      assert.equal(couleurs, 6, "23 présents par 4 = 6 groupes");
      const tailles = await p.$$eval(".pl-place.groupe", (l) => { const m = {}; l.forEach((x) => { const g = x.style.getPropertyValue("--g"); m[g] = (m[g] || 0) + 1; }); return Object.values(m).sort(); });
      assert.deepEqual(tailles, [3, 4, 4, 4, 4, 4]);
      assert.match(await p.textContent(".pl-grp"), /par 4.*6 groupes \(4 ou 3\)/);
      // les prénoms ne se chevauchent pas
      const chev = await p.$$eval(".pl-nom", (l) => { const r = l.map((x) => x.getBoundingClientRect()); let n = 0; for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) if (r[i].left < r[j].right - 1 && r[j].left < r[i].right - 1 && r[i].top < r[j].bottom - 1 && r[j].top < r[i].bottom - 1) n++; return n; });
      assert.equal(chev, 0, "prénoms qui se chevauchent");
      await tap('[data-nb="1"]');
      assert.equal(await p.$$eval(".pl-place.groupe", (l) => new Set(l.map((x) => x.style.getPropertyValue("--g"))).size), 5, "par 5 = 5 groupes");
      await tap('[data-nb="-1"]');
      await p.screenshot({ path: `${SHOTS}/${nom}-plan-4-groupes.png` });
      await tap('[data-grp="hasard"]'); await tap('[data-nb="-1"]');
      assert.equal(await p.$$eval(".pl-place.groupe", (l) => new Set(l.map((x) => x.style.getPropertyValue("--g"))).size), 8, "par 3 = 8 groupes");
      await tap('[data-act="tirer"]'); await p.waitForTimeout(2500);
      const ch = await p.$$eval(".pl-place.choisi", (l) => l.map((x) => x.classList.contains("absent")));
      assert.deepEqual(ch, [false]);
      await p.screenshot({ path: `${SHOTS}/${nom}-plan-5-tirage.png` });
    });
    await t(`${nom} : Ctrl+Z / bouton annuler défait le dernier changement du plan`, async () => {
      await p.goto("http://localhost:8765/index.html#/plan/salle"); await p.waitForSelector(".pl-salle.m-salle");
      const r = await p.$eval(".pl-salle", (x) => { const b = x.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; });
      await p.mouse.click(r.x + r.w * 0.97, r.y + r.h * 0.95); await p.waitForTimeout(900);
      assert.equal((await kv(p, "reglages")).plans.defaut.places.length, 25);
      await tap("#histAv"); await p.waitForTimeout(500);
      assert.equal((await kv(p, "reglages")).plans.defaut.places.length, 24);
    });
    await t(`${nom} : impression`, async () => {
      await tap('[data-act="imprimer"]'); await p.waitForTimeout(1500);
      await p.screenshot({ path: `${SHOTS}/${nom}-plan-6-imprimer.png` });
      assert.ok(await p.$(".ep-plan .pl-salle"));
    });
    await ctx.close();
  }
} finally { await b.close(); }
console.log(`${ok} tests`, errs.length ? "\nERREURS :\n" + errs.join("\n") : "");
if (errs.length) process.exit(1);
