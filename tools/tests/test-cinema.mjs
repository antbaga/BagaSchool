// v0.268 : lecteur vidéo js/cinema.js (fichier et YouTube), plein écran avec barre, Écrire et outils de classe.
// Serveur statique sur localhost:8765 à la racine du dépôt. Le lecteur YouTube est SIMULÉ (route Playwright) : une page
// qui répond au protocole de messages de l'API (listening → onReady / infoDelivery, commandes playVideo, seekTo…).
// La vraie lecture YouTube n'est pas testée ici. Vidéo fichier : /tmp/test.webm (ffmpeg testsrc). Captures dans /tmp/shots.
import { createRequire } from "node:module";
const { chromium } = createRequire("/home/user/bagaschool/")("playwright");
import assert from "node:assert/strict";
import fs from "node:fs";
const S = "/tmp/shots"; fs.mkdirSync(S, { recursive: true });
const VIDEO = fs.readFileSync("/tmp/test.webm").toString("base64");
let ok = 0; const t = async (nom, f) => { await f(); ok++; console.log("ok -", nom); };
const b = await chromium.launch(); const errs = [];
const FAUX_YT = `<html><body style="margin:0;background:#300;color:#fff;font:40px sans-serif;display:grid;place-items:center;height:100vh"><div id=t>YOUTUBE</div><script>
let st = { currentTime: 0, duration: 300, playerState: 5, volume: 100, muted: false }, timer = null;
const dire = (d) => parent.postMessage(JSON.stringify(d), "*");
addEventListener("message", (e) => { let d; try { d = JSON.parse(e.data); } catch { return; }
  parent.postMessage(JSON.stringify({ echo: d }), "*");
  if (d.event === "listening") { dire({ event: "onReady", id: 1, channel: "widget" }); dire({ event: "infoDelivery", id: 1, info: st }); }
  if (d.event === "command") {
    if (d.func === "playVideo") { st.playerState = 1; clearInterval(timer); timer = setInterval(() => { st.currentTime += 0.5; dire({ event: "infoDelivery", info: { currentTime: st.currentTime } }); }, 500); }
    if (d.func === "pauseVideo") { st.playerState = 2; clearInterval(timer); }
    if (d.func === "seekTo") st.currentTime = d.args[0];
    if (d.func === "mute") st.muted = true; if (d.func === "unMute") st.muted = false;
    if (d.func === "setVolume") st.volume = d.args[0];
    dire({ event: "infoDelivery", info: st }); document.getElementById("t").textContent = "YOUTUBE " + st.currentTime.toFixed(1);
  } });
</script></body></html>`;
const commandes = [];
const prep = async (vp, mobile = false) => {
  const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile });
  await ctx.route(/supabase\.co/, (r) => r.abort());
  await ctx.route(/youtube-nocookie\.com\/embed\//, (r) => r.fulfill({ contentType: "text/html", body: FAUX_YT }));
  await ctx.route(/i\.ytimg\.com|www\.youtube\.com/, (r) => r.abort());
  const p = await ctx.newPage(); p.on("pageerror", (e) => errs.push(e.message));
  await p.exposeFunction("noterCommande", (c) => commandes.push(c));
  await p.addInitScript(() => addEventListener("message", (e) => { try { const d = JSON.parse(e.data); if (d.echo) window.noterCommande(d.echo); } catch {} }));
  await p.goto("http://localhost:8765/index.html#/accueil"); await p.waitForTimeout(800);
  await p.evaluate(async (v64) => {
    const db = await new Promise((ok) => { const r = indexedDB.open("bagaschool", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onsuccess = () => ok(r.result); });
    const put = (k, v) => new Promise((ok) => { const tx = db.transaction("kv", "readwrite"); tx.objectStore("kv").put(v, k); tx.oncomplete = ok; });
    await put("reglages", { niveaux: ["CE1"], jours: ["Lundi", "Mardi", "Jeudi", "Vendredi"], _onboard: true, onboardingFait: true, _introVue: true });
    localStorage.setItem("bagaschool-vu-version", "9.999");
    const res = await import("./js/ressources.js");
    const now = new Date().toISOString();
    await res.enregistrer({ id: "yt1", nom: "Ep32 - Avoir raison", type: "lien", lien: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", cats: ["projeter"], ajoute: now });
    const bin = Uint8Array.from(atob(v64), (c) => c.charCodeAt(0));
    await res.enregistrer({ id: "vid1", nom: "Les volcans.webm", type: "video/webm", blob: new Blob([bin], { type: "video/webm" }), taille: bin.length, cats: ["projeter"], ajoute: now });
  }, VIDEO);
  await p.reload(); await p.waitForTimeout(500);
  return { ctx, p };
};
const rect = (p, s) => p.$eval(s, (n) => { const r = n.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; });
const chevauche = (a, c) => a.l < c.r - 1 && c.l < a.r - 1 && a.t < c.b - 1 && c.t < a.b - 1;
try {
  const { p } = await prep({ width: 1600, height: 900 });
  await t("YouTube : nos boutons (controls=0, API), lecture, avancer, son", async () => {
    await p.goto("http://localhost:8765/index.html#/ressources/yt1"); await p.waitForSelector(".cn-yt iframe");
    const src = await p.getAttribute(".cn-yt iframe", "src");
    assert.match(src, /controls=0/); assert.match(src, /enablejsapi=1/);
    await p.waitForFunction(() => document.querySelector(".cn-t-fin")?.textContent === "5:00", null, { timeout: 5000 });
    await p.click(".cn-barre [data-a=lire]"); await p.waitForTimeout(1300);
    assert.ok(commandes.some((c) => c.func === "playVideo"));
    assert.equal(await p.getAttribute(".cn-barre [data-a=lire]", "aria-label"), "Pause");
    await p.click(".cn-barre [data-a=plus]"); await p.waitForTimeout(200);
    const seek = commandes.filter((c) => c.func === "seekTo").pop(); assert.ok(seek.args[0] >= 10, JSON.stringify(seek));
    await p.click(".cn-barre [data-a=son]"); await p.waitForTimeout(200);
    assert.ok(commandes.some((c) => c.func === "mute"));
    const cadre = await rect(p, ".cn-cadre"); assert.ok(Math.abs(cadre.w / cadre.h - 16 / 9) < 0.02, JSON.stringify(cadre));
    const barre = await rect(p, ".cn-barre"); assert.ok(!chevauche(cadre, barre), "barre sous la vidéo");
    assert.ok(await p.$eval(".cn-outils", (n) => n.hidden), "vignette outils cachée hors plein écran (déjà en haut)");
    await p.screenshot({ path: `${S}/cinema-yt-page.png` });
  });
  await t("YouTube plein écran : tout le lecteur, outils dans la colonne à côté, jamais sur la vidéo", async () => {
    await p.click(".cn-barre [data-a=plein]"); await p.waitForTimeout(600);
    assert.ok(await p.evaluate(() => document.fullscreenElement?.classList.contains("cn")), "élément plein écran = le lecteur");
    await p.click(".cn-barre [data-a=outils]"); await p.waitForSelector(".qt-menu.ouvert");
    assert.ok(await p.evaluate(() => !!document.querySelector(".cn-plein .qt-menu.ouvert")), "menu dans le lecteur");
    await p.click(".qt-menu [data-o=chrono]"); await p.waitForTimeout(400);
    await p.click(".cn-barre [data-a=outils]"); await p.click(".qt-menu [data-o=minuteur]"); await p.waitForTimeout(500);
    assert.ok(!(await p.$eval(".cn-cote", (n) => n.hidden)), "colonne ouverte");
    const ecran = await rect(p, ".cn-cadre");
    for (const s of [".qt-win[data-id=chrono]", ".qt-win[data-id=minuteur]"]) { const w = await rect(p, s); assert.ok(!chevauche(ecran, w), `${s} sur la vidéo ${JSON.stringify([ecran, w])}`); }
    await p.screenshot({ path: `${S}/cinema-yt-plein-outils.png` });
    // on essaie de glisser une fenêtre sur la vidéo : elle reste dans la colonne
    const h = await rect(p, ".qt-win[data-id=chrono] .qt-tete");
    await p.mouse.move(h.l + 30, h.t + 10); await p.mouse.down(); await p.mouse.move(300, 300, { steps: 5 }); await p.mouse.up();
    const w2 = await rect(p, ".qt-win[data-id=chrono]"); assert.ok(!chevauche(await rect(p, ".cn-cadre"), w2), "glissée, toujours hors vidéo");
  });
  await t("YouTube : Écrire ouvre une page à côté et on y dessine", async () => {
    await p.click(".cn-barre [data-a=ecrire]"); await p.waitForSelector(".cn-page .encre");
    const pg = await rect(p, ".cn-page"), ecran = await rect(p, ".cn-cadre");
    assert.ok(!chevauche(pg, ecran));
    await p.mouse.move(pg.l + 60, pg.t + 200); await p.mouse.down(); await p.mouse.move(pg.l + 200, pg.t + 260, { steps: 8 }); await p.mouse.up();
    await p.waitForTimeout(200);
    await p.screenshot({ path: `${S}/cinema-yt-plein-ecrire.png` });
    await p.keyboard.press("Escape"); await p.waitForTimeout(500);
    assert.ok(!(await p.evaluate(() => !!document.fullscreenElement)), "Échap quitte le plein écran");
    assert.ok(!(await p.$(".cn-plein")), "lecteur revenu dans la page");
    // les fenêtres reviennent sur la page (calque rattaché au tableau)
    assert.ok(await p.evaluate(() => !!document.querySelector("#board > .qt-calque .qt-win")));
    await p.evaluate(() => document.querySelectorAll(".qt-x").forEach((x) => x.click()));
  });
  await t("fichier vidéo : lecture, plein écran, barre flottante qui se cache, Écrire par-dessus l'image", async () => {
    await p.goto("http://localhost:8765/index.html#/ressources/vid1"); await p.waitForSelector(".cn-fichier video");
    await p.waitForFunction(() => document.querySelector(".cn-t-fin")?.textContent === "0:20", null, { timeout: 5000 });
    const cadre = await rect(p, ".cn-cadre"); assert.ok(Math.abs(cadre.w / cadre.h - 16 / 9) < 0.02, JSON.stringify(cadre));
    await p.click(".cn-barre [data-a=plein]"); await p.waitForTimeout(500);
    await p.click(".cn-barre [data-a=lire]"); await p.waitForTimeout(800);
    assert.ok(await p.$eval("video", (v) => !v.paused));
    await p.mouse.move(800, 300); await p.waitForTimeout(3300);
    assert.ok(await p.$eval(".cn", (n) => n.classList.contains("cache")), "barre cachée pendant la lecture");
    await p.screenshot({ path: `${S}/cinema-fichier-plein-lecture.png` });
    await p.mouse.move(820, 320); await p.waitForTimeout(150);
    assert.ok(!(await p.$eval(".cn", (n) => n.classList.contains("cache"))), "un geste la ramène");
    await p.click(".cn-barre [data-a=ecrire]"); await p.waitForTimeout(300);
    assert.ok(await p.$eval("video", (v) => v.paused), "pause pour écrire");
    const c = await rect(p, ".cn-cadre");
    await p.mouse.move(c.l + 500, c.t + 300); await p.mouse.down(); await p.mouse.move(c.l + 900, c.t + 500, { steps: 10 }); await p.mouse.up();
    await p.waitForTimeout(200);
    await p.click(".cn-barre [data-a=outils]"); await p.click(".qt-menu [data-o=chrono]"); await p.waitForTimeout(400);
    await p.screenshot({ path: `${S}/cinema-fichier-plein-ecrire.png` });
    await p.keyboard.press("Escape"); await p.waitForTimeout(400);
    await p.evaluate(() => document.querySelectorAll(".qt-x").forEach((x) => x.click()));
  });
  await t("Projeter un document : la vidéo s'ouvre dans le même lecteur", async () => {
    await p.goto("http://localhost:8765/index.html#/outils/documents"); await p.waitForSelector(".dc-grille");
    const carte = p.locator(".dc-carte:has-text('Les volcans')"); await carte.first().click();
    await p.waitForSelector(".cn-fichier video");
    await p.screenshot({ path: `${S}/cinema-outil.png` });
  });
  const { p: tel } = await prep({ width: 390, height: 844 }, true);
  await t("téléphone : barre de lecture lisible", async () => {
    await tel.goto("http://localhost:8765/index.html#/ressources/yt1"); await tel.waitForSelector(".cn-yt iframe"); await tel.waitForTimeout(600);
    const br = await rect(tel, ".cn-barre"); assert.ok(br.r <= 391, JSON.stringify(br));
    await tel.screenshot({ path: `${S}/cinema-tel.png` });
  });
  assert.deepEqual(errs, []);
  console.log(`\n${ok} tests ok`);
} finally { await b.close(); }
