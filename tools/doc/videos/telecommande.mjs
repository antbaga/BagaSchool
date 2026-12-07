// Vidéo « Téléphone et télécommande » (site/aide/videos/telecommande.mp4). Lancer depuis tools/doc : node videos/telecommande.mjs
// Deux appareils filmés en même temps (ordinateur 1600x900, iPhone 13), reliés par un faux transport
// (relais-telecommande.mjs) : c'est le vrai code de la télécommande qui tourne. Montage : compose-duo.py.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { ouvrir, aller, pause, BASE, SORTIE_VID } from "../lib.mjs";
import { relier } from "../relais-telecommande.mjs";

const DIR = "/tmp/doc-rec-telecommande";
fs.rmSync(DIR, { recursive: true, force: true }); fs.mkdirSync(DIR, { recursive: true });
const A = await ouvrir(), B = await ouvrir({ mode: "tel" });
const pc = A.page, tel = B.page;

async function screencast(page, nom, maxW, maxH) {
  const cdp = await page.context().newCDPSession(page);
  const frames = []; let n = 0;
  cdp.on("Page.screencastFrame", (f) => {
    const file = path.join(DIR, `${nom}-${String(n++).padStart(5, "0")}.jpg`);
    fs.writeFileSync(file, Buffer.from(f.data, "base64"));
    frames.push({ t: f.metadata.timestamp, file });
    cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {});
  });
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 85, maxWidth: maxW, maxHeight: maxH });
  return { frames, stop: () => cdp.send("Page.stopScreencast") };
}
// Toucher sur le téléphone : une onde, pas de curseur.
async function toucher(sel, apres = 700) {
  const b = await tel.locator(sel).first().boundingBox();
  const x = b.x + b.width / 2, y = b.y + b.height / 2;
  await tel.evaluate(([x, y]) => window.__doc.onde(x, y), [x, y]);
  await tel.mouse.click(x, y);
  await pause(apres);
}
const legendes = []; const leg = (texte) => legendes.push({ t: Date.now() / 1000, texte });

await aller(pc, "#/lier", 1200); await aller(tel, "#/lier", 1200);
const sp = await screencast(pc, "pc", 2200, 1240), st = await screencast(tel, "tel", 780, 1688);
await pause(400);
const debut = Date.now() / 1000;
leg("Relie-les une fois, avec un QR code");
await pause(4200);

// Les deux appareils sont reliés (même compte) : l'ordinateur sur les outils, le téléphone sur la télécommande.
await aller(pc, "#/outils", 600); await aller(tel, "#/accueil", 300);
await relier(pc, tel);
await aller(tel, "#/telecommande", 900);
leg("Sur ton téléphone : la télécommande");
await pause(2600);
leg("Touche un outil : il s'ouvre au tableau");
await toucher(".rc-tiles [data-open]:has-text('Minuteur')", 2200);
leg("Ses boutons passent sur ton téléphone");
await toucher(".rc-btn:has-text('3 min')", 1500);
const posterT = Date.now() / 1000;
await toucher(".rc-btn:has-text('Démarrer')", 3400);
leg("Le tableau reste dégagé");
await toucher("#rcBack", 900);
await toucher(".rc-tiles [data-open]:has-text('Tirage au sort')", 1500);
await toucher(".rc-btn:has-text('Tirer au sort')", 3200);
leg("Fin de la projection : l'ordinateur reprend la main");
await toucher("#rcQuit", 2800);
const fin = Date.now() / 1000;
await sp.stop(); await st.stop(); await pause(300);

// Légendes et cartes de titre rendues en PNG (police de l'app).
const p2 = await A.browser.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
await p2.goto(BASE + "index.html#/vide").catch(() => {});
const legOut = [];
for (const [k, l] of legendes.entries()) {
  const f = path.join(DIR, `leg-${k}.png`);
  await p2.setContent(`<html><head><link rel="stylesheet" href="${BASE}css/polices.css"></head><body style="margin:0;background:transparent">
    <div id="l" style="display:inline-flex;align-items:center;font:800 32px Nunito,system-ui,sans-serif;color:#fff;background:#231d38f0;padding:14px 30px;border-radius:999px;box-shadow:0 10px 30px #0004;margin:20px;white-space:nowrap">${l.texte}</div></body></html>`);
  await p2.evaluate(() => document.fonts.ready);
  await p2.locator("#l").screenshot({ path: f, omitBackground: true });
  legOut.push({ t: l.t, file: f });
}
const titres = [];
for (const [k, t] of [[0, { ico: "telecommande", sur: "Au tableau", h1: "Téléphone et télécommande", p: "Pilote le tableau depuis ta poche." }], [1, { ico: "bienvenue", h1: "Un compte, un QR code, c'est relié.", p: "Aide BagaSchool · Téléphone et télécommande" }]]) {
  const f = path.join(DIR, `titre-${k}.png`);
  await p2.setContent(`<html><head><link rel="stylesheet" href="${BASE}css/polices.css"></head><body style="margin:0;width:1600px;height:900px;display:grid;place-items:center;font-family:Nunito,system-ui,sans-serif;color:#231d38;background:radial-gradient(ellipse at 50% 120%,#ffd6e1 0,transparent 60%),radial-gradient(ellipse at 50% -20%,#e6e2ff 0,transparent 55%),#fff7ef">
    <div style="text-align:center"><img src="${BASE}img/ico/${t.ico}.webp" style="width:120px;height:120px;display:block;margin:0 auto 26px">${t.sur ? `<div style="font-weight:800;font-size:28px;color:#7a6cf0;margin-bottom:10px">${t.sur}</div>` : ""}
    <div style="font-size:84px;font-weight:900;letter-spacing:-.02em;line-height:1.05">${t.h1}</div><div style="font-size:32px;font-weight:700;color:#8a829c;margin-top:18px">${t.p}</div></div></body></html>`);
  await p2.evaluate(() => document.fonts.ready); await pause(300);
  await p2.screenshot({ path: f });
  titres.push(f);
}
await A.browser.close(); await B.browser.close();
const job = path.join(DIR, "job.json");
fs.writeFileSync(job, JSON.stringify({ pc: sp.frames, tel: st.frames, leg: legOut, titres, debut, fin, poster_t: posterT,
  out: path.join(SORTIE_VID, "telecommande.mp4"), poster: path.join(SORTIE_VID, "telecommande.webp") }));
execFileSync("python3", ["-I", path.join(path.dirname(new URL(import.meta.url).pathname), "../compose-duo.py"), job], { stdio: "inherit" });
