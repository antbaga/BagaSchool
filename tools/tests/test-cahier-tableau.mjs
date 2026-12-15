// Cahier au tableau (v0.253) : écrire en touchant la page (sans barre ni cadre), taille en points, écritures,
// surligneur en couleurs, zoom (boutons, Ctrl + molette, deux doigts), calculatrice, règle, compas, Déplacer.
// Serveur statique sur localhost:8765 à la racine du dépôt. Captures dans /tmp/shots.
import { createRequire } from "node:module";
const { chromium } = createRequire("/home/user/bagaschool/")("playwright");
import assert from "node:assert/strict";
const S = "/tmp/shots";
let ok = 0; const t = async (nom, f) => { await f(); ok++; console.log("ok -", nom); };
const b = await chromium.launch(); const errs = [];
const prep = async (vp, mobile) => {
  const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile });
  await ctx.route(/supabase\.co/, (r) => r.abort());
  const p = await ctx.newPage(); p.on("pageerror", (e) => errs.push(e.message)); p.on("console", (m) => { if (m.type() === "error") console.log("console:", m.text()); });
  await p.goto("http://localhost:8765/index.html#/accueil"); await p.waitForTimeout(800);
  await p.evaluate(async () => {
    localStorage.removeItem("bagaschool-cahier-zoom");
    const db = await new Promise((ok) => { const r = indexedDB.open("bagaschool", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onsuccess = () => ok(r.result); });
    const put = (k, v) => new Promise((ok) => { const tx = db.transaction("kv", "readwrite"); tx.objectStore("kv").put(v, k); tx.oncomplete = ok; });
    await put("reglages", { niveaux: ["CE1"], jours: ["Lundi", "Mardi", "Jeudi", "Vendredi"], _onboard: true, onboardingFait: true, _introVue: true });
  });
  await p.goto("http://localhost:8765/index.html#/outils/cahier"); await p.reload(); await p.waitForSelector("#pg");
  return { ctx, p };
};
const blocs = (p) => p.$$eval("#pg .ch-bloc", (l) => l.map((n) => ({ txt: n.innerText, x: n.offsetLeft, y: n.offsetTop, w: n.offsetWidth, h: n.offsetHeight, fs: getComputedStyle(n.firstElementChild).fontSize, ff: getComputedStyle(n.firstElementChild).fontFamily, sh: getComputedStyle(n).boxShadow })));
const menu = (p, sel) => p.click(`.ch-menu ${sel}`);
try {
  const { ctx, p } = await prep({ width: 1600, height: 1000 }, false);
  await t("clic n'importe où : on écrit tout de suite, sans barre ni cadre", async () => {
    await p.mouse.click(420, 420); await p.keyboard.type("Bonjour la classe");
    const l = await blocs(p);
    assert.equal(l.length, 1); assert.equal(l[0].txt, "Bonjour la classe"); assert.equal(l[0].sh, "none");
    assert.equal(await p.$$eval(".ch-bloc-outils", (x) => x.length), 0);
    assert.equal(await p.$eval(".ch-bloc-larg", (x) => getComputedStyle(x).display), "none");
    assert.ok(l[0].w < 400, "le bloc s'arrête à la fin du texte " + l[0].w);
  });
  await t("toucher à droite du texte, sur la même ligne : nouveau texte", async () => {
    const l = await blocs(p);
    const r = await p.$eval("#pg", (n) => n.getBoundingClientRect().toJSON());
    await p.mouse.click(r.left + l[0].x + l[0].w + 200, r.top + l[0].y + 20); await p.keyboard.type("Lundi");
    const l2 = await blocs(p); assert.equal(l2.length, 2); assert.equal(l2[1].y, l2[0].y, "même ligne");
  });
  await t("taille en points : 24 sur le texte touché", async () => {
    await menu(p, "[data-p=taille]"); await p.click(".ch-panneau [data-pt='24']");
    const l = await blocs(p); assert.equal(Math.round(parseFloat(l[1].fs)), Math.round(22 * 24 / 14), l[1].fs);
    assert.equal(await p.$eval(".ch-pt", (x) => x.textContent), "24");
    await p.screenshot({ path: `${S}/cahier-pc-1-texte.png` });
  });
  await t("écritures : Bâton et Times pour la page", async () => {
    await menu(p, "[data-p=ecriture]");
    const n = await p.$$eval(".ch-panneau [data-ecr]", (l) => l.length); assert.ok(n >= 15, String(n));
    await p.screenshot({ path: `${S}/cahier-pc-2-ecritures.png` });
    await p.click(".ch-panneau [data-ecr=baton]");
    const l = await blocs(p); assert.match(l[0].ff, /Marelle Baton/);
  });
  await t("surligner en vert le texte sélectionné", async () => {
    await p.click("#pg .ch-bloc .ch-bloc-txt >> nth=0", { clickCount: 3 });
    await menu(p, "[data-p=surligner]"); await p.screenshot({ path: `${S}/cahier-pc-3-surligner.png` });
    await p.click(".ch-panneau [data-hl='#7ee08a']");
    const html = await p.$eval("#pg [data-bloc]", (n) => n.innerHTML); assert.match(html, /background-color: rgb\(126, 224, 138\)/);
  });
  await t("zoom : boutons, la page et le texte grandissent ensemble", async () => {
    const avant = await p.$eval("#pg", (n) => ({ w: n.offsetWidth })); const b0 = (await blocs(p))[0];
    await menu(p, "[data-a=zoom-plus]"); await menu(p, "[data-a=zoom-plus]");
    const apres = await p.$eval("#pg", (n) => ({ w: n.offsetWidth })); const b1 = (await blocs(p))[0];
    assert.equal(await p.$eval(".ch-zoom-val b", (x) => x.textContent), "125 %");
    const f = apres.w / avant.w; assert.ok(Math.abs(f - 1.25) < 0.02, String(f));
    assert.ok(Math.abs(b1.x / b0.x - 1.25) < 0.03 && Math.abs(b1.y / b0.y - 1.25) < 0.03, JSON.stringify([b0, b1]));
    await p.screenshot({ path: `${S}/cahier-pc-4-zoom.png` });
    await p.mouse.move(800, 600); await p.keyboard.down("Control"); await p.mouse.wheel(0, 300); await p.keyboard.up("Control"); await p.waitForTimeout(100);
    const z = await p.evaluate(() => localStorage.getItem("bagaschool-cahier-zoom")); assert.ok(+z < 1.25, z);
    await menu(p, "[data-a=zoom-reset]");
  });
  await t("calculatrice : 12 + 3 × 4 = 24 ; 7 ÷ 2 = 3,5", async () => {
    await menu(p, "[data-p=inserer]"); await p.click(".ch-panneau [data-ins=calc]");
    for (const k of ["1", "2", "+", "3", "×", "4", "="]) await p.click(`.ch-calc [data-t="${k}"]`);
    assert.equal(await p.$eval(".ch-calc-res", (x) => x.textContent), "24");
    await p.keyboard.press("Escape"); for (const k of ["7", "/", "2", "Enter"]) await p.keyboard.press(k);
    assert.equal(await p.$eval(".ch-calc-res", (x) => x.textContent), "3,5");
    await p.screenshot({ path: `${S}/cahier-pc-5-calculatrice.png` });
    await p.click(".ch-calc-x"); assert.equal(await p.$$eval(".ch-calc", (x) => x.length), 0);
  });
  await t("règle : un trait au stylo le long du bord suit la règle", async () => {
    await menu(p, "[data-p=inserer]"); await p.click(".ch-panneau [data-ins=regle]");
    await menu(p, "[data-outil=stylo]");
    const r = await p.$eval(".ch-inst [data-bouge=regle]", (n) => n.getBoundingClientRect().toJSON());
    // part juste au-dessus du bord haut, finit de travers : le trait reste sur le bord
    await p.mouse.move(r.left + 100, r.top - 6); await p.mouse.down(); await p.mouse.move(r.left + 300, r.top - 30, { steps: 8 }); await p.mouse.move(r.left + 500, r.top + 10, { steps: 8 }); await p.mouse.up();
    const o = await p.evaluate(() => JSON.parse(JSON.stringify(window.__cahierEncre?.() ?? null)));
    const pages = await p.evaluate(async () => { await new Promise((r) => setTimeout(r, 1500)); const db = await new Promise((ok) => { const r = indexedDB.open("bagaschool", 1); r.onsuccess = () => ok(r.result); }); return new Promise((ok) => { const g = db.transaction("kv").objectStore("kv").get("cahier"); g.onsuccess = () => ok(g.result); }); });
    const objs = pages?.[0]?.encre?.o ?? []; const l = objs.find((x) => x.k === "l");
    assert.ok(l, JSON.stringify(objs).slice(0, 300)); assert.ok(Math.abs(l.p[1] - l.p[3]) < 1, "horizontal " + l.p);
    await p.screenshot({ path: `${S}/cahier-pc-6-regle.png` });
  });
  await t("compas : tourner la tête trace un arc", async () => {
    await menu(p, "[data-p=inserer]"); await p.click(".ch-panneau [data-ins=compas]");
    await menu(p, "[data-p=inserer]"); await p.click(".ch-panneau [data-ins=regle]"); // ranger la règle
    const c = await p.$eval(".ch-inst [data-cmp=pointe]", (n) => { const r = n.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    const h = await p.$eval(".ch-inst [data-cmp=tete]", (n) => { const r = n.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    const R = Math.hypot(h[0] - c[0], h[1] - c[1]), a0 = Math.atan2(h[1] - c[1], h[0] - c[0]);
    await p.mouse.move(...h); await p.mouse.down();
    for (let i = 1; i <= 30; i++) { const a = a0 + (i / 30) * Math.PI * 1.2; await p.mouse.move(c[0] + R * Math.cos(a), c[1] + R * Math.sin(a)); }
    await p.mouse.up(); await p.waitForTimeout(1500);
    const objs = await p.evaluate(async () => { const db = await new Promise((ok) => { const r = indexedDB.open("bagaschool", 1); r.onsuccess = () => ok(r.result); }); return new Promise((ok) => { const g = db.transaction("kv").objectStore("kv").get("cahier"); g.onsuccess = () => ok(g.result[0].encre.o); }); });
    const s = objs.find((x) => x.k === "s"); assert.ok(s && s.p.length > 20, "arc");
    await p.screenshot({ path: `${S}/cahier-pc-7-compas.png` });
  });
  await t("Déplacer : glisser un texte, le supprimer", async () => {
    await menu(p, "[data-outil=deplacer]");
    const b0 = (await blocs(p))[0]; const r = await p.$eval("#pg", (n) => n.getBoundingClientRect().toJSON());
    await p.screenshot({ path: `${S}/cahier-pc-8-deplacer.png` });
    await p.mouse.move(r.left + b0.x + 30, r.top + b0.y + 20); await p.mouse.down(); await p.mouse.move(r.left + b0.x + 130, r.top + b0.y + 140, { steps: 6 }); await p.mouse.up();
    const b1 = (await blocs(p))[0]; assert.ok(b1.x > b0.x + 80 && b1.y > b0.y + 90, JSON.stringify([b0, b1]));
    await p.click(".ch-bloc-x >> nth=1"); assert.equal((await blocs(p)).length, 1);
  });
  await t("zone de dessin : simple cadre, poignées seulement avec Déplacer", async () => {
    await menu(p, "[data-p=inserer]"); await p.click(".ch-panneau [data-ins=zone]");
    assert.equal(await p.$eval(".ch-zone-barre", (x) => getComputedStyle(x).display), "none");
    await menu(p, "[data-outil=deplacer]");
    assert.equal(await p.$eval(".ch-zone-barre", (x) => getComputedStyle(x).display), "flex");
    const z0 = await p.$eval(".ch-zone", (n) => n.getBoundingClientRect().toJSON());
    await p.mouse.move(z0.left + 100, z0.top + 150); await p.mouse.down(); await p.mouse.move(z0.left - 100, z0.top + 250, { steps: 5 }); await p.mouse.up();
    const z1 = await p.$eval(".ch-zone", (n) => n.getBoundingClientRect().toJSON());
    assert.ok(z1.left < z0.left - 150 && z1.top > z0.top + 80, JSON.stringify([z0.left, z1.left, z0.top, z1.top]));
    await p.screenshot({ path: `${S}/cahier-pc-9-zone.png` });
    await menu(p, "[data-outil=texte]");
  });
  await t("après rechargement : texte, taille et écriture gardés", async () => {
    await p.waitForTimeout(700); await p.reload(); await p.waitForSelector("#pg .ch-bloc");
    const l = await blocs(p); assert.equal(l.length, 1); assert.match(l[0].ff, /Marelle Baton/);
  });
  await ctx.close();

  const { ctx: c2, p: q } = await prep({ width: 390, height: 844 }, true);
  await t("téléphone : écrire, deux doigts pour zoomer", async () => {
    await q.screenshot({ path: `${S}/cahier-tel-1.png` });
    const r = await q.$eval("#pg", (n) => n.getBoundingClientRect().toJSON());
    await q.tap("#pg", { position: { x: 60, y: 120 } }); await q.keyboard.type("Le chat");
    const cdp = await c2.newCDPSession(q);
    const cx = r.left + r.width / 2, cy = r.top + Math.min(150, r.height / 2);
    const tp = (d) => [{ x: cx - d, y: cy, id: 1 }, { x: cx + d, y: cy, id: 2 }];
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: tp(40) });
    for (let d = 45; d <= 100; d += 5) await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: tp(d) });
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    const z = await q.evaluate(() => +localStorage.getItem("bagaschool-cahier-zoom")); assert.ok(z > 1.8, String(z));
    const l = await blocs(q); assert.equal(l.length, 1);
    await q.screenshot({ path: `${S}/cahier-tel-2-zoom.png` });
  });
  await c2.close();
  assert.deepEqual(errs, []);
  console.log(`\n${ok} vérifications OK`);
} finally { await b.close(); }
