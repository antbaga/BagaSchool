// Outils communs aux captures de la documentation (site/aide) : ouvrir l'app avec l'exemple CM1,
// annoter, enregistrer une vidéo (screencast CDP) et la monter (compose.py).
// Prérequis : un serveur statique à la racine du dépôt, ex. `python3 -m http.server 8800 --bind 127.0.0.1`.
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const { chromium, devices } = createRequire(import.meta.url)("playwright");
const ICI = path.dirname(fileURLToPath(import.meta.url));
export const RACINE = path.resolve(ICI, "../..");
export const BASE = process.env.DOC_BASE || "http://127.0.0.1:8800/";
export const SORTIE_IMG = path.join(RACINE, "site/aide/img");
export const SORTIE_VID = path.join(RACINE, "site/aide/videos");
const OVERLAY = fs.readFileSync(path.join(ICI, "overlay.js"), "utf8");
export const pause = (ms) => new Promise((r) => setTimeout(r, ms));

// Ouvre l'app. mode "pc" (1600x900) ou "tel" (iPhone 13). L'exemple complet est chargé une fois
// puis l'état est mis en cache (storageState avec IndexedDB) pour les captures suivantes.
export async function ouvrir({ mode = "pc", theme, exemple = true, largeur = 1600, hauteur = 900, dsf = 2 } = {}) {
  const browser = await chromium.launch({ args: ["--lang=fr-FR", "--font-render-hinting=none"], env: { ...process.env, LANG: "fr_FR.UTF-8", TZ: "Europe/Paris" } });
  const etat = path.join("/tmp", `doc-etat-${mode}.json`);
  const opts = mode === "tel"
    ? { ...devices["iPhone 13"], deviceScaleFactor: 3 }
    : { viewport: { width: largeur, height: hauteur }, deviceScaleFactor: dsf };
  const ctx = await browser.newContext({ ...opts, locale: "fr-FR", timezoneId: "Europe/Paris", serviceWorkers: "block",
    ...(exemple && fs.existsSync(etat) ? { storageState: etat } : {}) });
  await ctx.route(/supabase\.co/, (r) => r.abort());
  await ctx.addInitScript(OVERLAY);
  await ctx.addInitScript(() => {
    localStorage.setItem("bagaschool-install-ferme", String(Date.now()));
    localStorage.setItem("bagaschool-mt-visite", "1");
    localStorage.setItem("bagaschool-carte-compte", "1");
  });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.warn("[pageerror]", e.message));
  await page.goto(BASE + "index.html#/accueil");
  await page.waitForSelector("#app");
  if (exemple && !fs.existsSync(etat)) {
    await page.evaluate(async () => {
      const db = await import("/js/db.js");
      const r = (await db.get("reglages")) || {};
      Object.assign(r, { _introVue: true, _demarrageMasque: true, _lastBackup: new Date().toISOString() });
      await db.set("reglages", r);
    });
    await page.goto(BASE + "index.html#/reglages"); await page.reload();
    await page.click("#demo"); await page.click("#exOk");
    await page.waitForFunction(() => location.hash === "#/accueil", null, { timeout: 30000 });
    await pause(800);
    await page.evaluate(async () => {
      const db = await import("/js/db.js");
      const r = (await db.get("reglages")) || {};
      Object.assign(r, { _introVue: true, _demarrageMasque: true, _lastBackup: new Date().toISOString() });
      await db.set("reglages", r);
    });
    await ctx.storageState({ path: etat, indexedDB: true });
  }
  if (theme) await page.evaluate((t) => localStorage.setItem("bagaschool-theme", t), theme);
  await page.addStyleTag({ content: ".backup-nag{display:none!important}" }).catch(() => {});
  return { browser, ctx, page };
}

// Va sur une page de l'app et attend que le rendu soit stable.
export async function aller(page, hash, attente = 700) {
  await page.evaluate((h) => { location.hash = h; }, hash);
  await page.waitForTimeout(attente);
  await page.evaluate(() => { scrollTo(0, 0); document.querySelector("#app")?.scrollTo?.(0, 0); });
  await page.addStyleTag({ content: ".backup-nag{display:none!important}" }).catch(() => {});
}

// ---------- gestes visibles (curseur dessiné + vrai clic) ----------
export async function viser(page, sel, { dx = 0.5, dy = 0.5, ms = 650 } = {}) {
  const loc = page.locator(sel).first();
  await loc.scrollIntoViewIfNeeded();
  const b = await loc.boundingBox();
  if (!b) throw new Error("pas de boîte pour " + sel);
  const x = b.x + b.width * dx, y = b.y + b.height * dy;
  await page.evaluate(([x, y, ms]) => window.__doc.aller(x, y, ms), [x, y, ms]);
  return { x, y };
}
export async function clic(page, sel, o = {}) {
  const { x, y } = await viser(page, sel, o);
  await page.evaluate(([x, y]) => window.__doc.onde(x, y), [x, y]);
  await page.mouse.click(x, y);
  await page.waitForTimeout(o.apres ?? 450);
}
export async function taper(page, sel, texte, { delai = 55 } = {}) {
  await clic(page, sel, { apres: 150 });
  await page.keyboard.type(texte, { delay: delai });
}
export async function glisser(page, de, vers, { ms = 900 } = {}) {
  const a = await viser(page, de);
  await page.mouse.move(a.x, a.y); await page.mouse.down();
  const lb = await page.locator(vers).first().boundingBox();
  const bx = lb.x + lb.width / 2, by = lb.y + lb.height / 2;
  const n = 24;
  for (let i = 1; i <= n; i++) {
    const x = a.x + (bx - a.x) * i / n, y = a.y + (by - a.y) * i / n;
    await page.mouse.move(x, y);
    await page.evaluate(([x, y]) => { const d = window.__doc; d.monter(); document.querySelector("#__doc .cur").style.transform = `translate(${x - 5}px,${y - 3}px)`; }, [x, y]);
    await page.waitForTimeout(ms / n);
  }
  await page.mouse.up();
}
// Raccourcis vers le calque d'annotations
// Les fonctions qui visent un élément (anneau, etiquette, fleche, pastille, spot) acceptent un sélecteur Playwright
// (texte, >> nth=…) : il est résolu ici, et l'élément est amené à l'écran s'il ne l'est pas.
const VISENT = new Set(["anneau", "etiquette", "fleche", "pastille", "spot", "centre"]);
export async function doc(page, fn, ...args) {
  if (VISENT.has(fn) && typeof args[0] === "string") {
    const loc = page.locator(args[0]).first();
    await loc.scrollIntoViewIfNeeded({ timeout: 5000 });
    const el = await loc.elementHandle({ timeout: 5000 });
    return page.evaluate(([fn, el, rest]) => { window.__doc[fn](el, ...rest); }, [fn, el, args.slice(1)]);
  }
  return page.evaluate(([fn, args]) => { const r = window.__doc[fn](...args); return r instanceof Promise ? r.then(() => null) : null; }, [fn, args]);
}

// ---------- capture d'écran ----------
// Capture PNG -> WebP (qualité 82) dans site/aide/img. clip optionnel en px CSS.
export async function capture(page, nom, { clip, plein = false } = {}) {
  fs.mkdirSync(SORTIE_IMG, { recursive: true });
  const png = path.join("/tmp", nom + ".png");
  await page.screenshot({ path: png, clip, fullPage: plein, animations: "disabled", caret: "hide" });
  const out = path.join(SORTIE_IMG, nom + ".webp");
  execFileSync("python3", ["-I", path.join(ICI, "webp.py"), png, out]);
  return out;
}

// ---------- enregistrement vidéo ----------
// Enregistre le screencast CDP. Les caméras (zooms) sont notées avec leur instant et appliquées au montage.
export async function enregistreur(page, nom) {
  const dir = path.join("/tmp", "doc-rec-" + nom);
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const cdp = await page.context().newCDPSession(page);
  const vp = page.viewportSize();
  const frames = []; let t0 = null, n = 0;
  cdp.on("Page.screencastFrame", async (f) => {
    const t = f.metadata.timestamp; if (t0 === null) t0 = t;
    const file = path.join(dir, String(n++).padStart(5, "0") + ".jpg");
    fs.writeFileSync(file, Buffer.from(f.data, "base64"));
    frames.push({ t: t - t0, file });
    cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {});
  });
  const cams = [], legendes = []; let debut = 0, affT = null;
  const maintenant = () => Date.now() / 1000 - debut;
  const api = {
    async start() {
      await cdp.send("Page.startScreencast", { format: "jpeg", quality: 88, maxWidth: vp.width * 2, maxHeight: vp.height * 2, everyNthFrame: 1 });
      debut = Date.now() / 1000; await pause(300);
    },
    // Zoom de caméra vers (cx, cy) en px CSS, largeur visible w (w = largeur d'écran : plan large).
    camera(cx, cy, w, dur = 0.9) { cams.push({ t: Date.now() / 1000 - debut, cx, cy, w, dur }); },
    async cameraSur(sel, { marge = 1.6, min = 700, dur = 0.9 } = {}) {
      const b = await page.locator(sel).first().boundingBox();
      const w = Math.min(vp.width, Math.max(min, b.width * marge, b.height * marge * vp.width / vp.height));
      api.camera(b.x + b.width / 2, b.y + b.height / 2, w, dur);
    },
    large(dur = 0.9) { api.camera(vp.width / 2, vp.height / 2, vp.width, dur); },
    // Légende en bas de la vidéo, posée au montage (toujours lisible, même pendant un zoom).
    // Une nouvelle légende remplace la précédente ; sansLegende() la retire.
    legende(texte, { etape } = {}) { legendes.push({ t: maintenant(), texte, etape }); },
    sansLegende() { legendes.push({ t: maintenant(), texte: null }); },
    // Instant de l'image d'affiche (poster) de la vidéo.
    affiche() { affT = maintenant() + 0.9; },
    async stop({ cadre = "pc", fin = 0.6 } = {}) {
      await pause(fin * 1000);
      await cdp.send("Page.stopScreencast");
      await pause(300);
      fs.mkdirSync(SORTIE_VID, { recursive: true });
      // Rendu des légendes en PNG transparents (même police que l'app), à la taille de la vidéo (1600 px).
      const leg = [];
      if (legendes.length) {
        const p2 = await page.context().browser().newPage({ viewport: { width: 1600, height: 200 }, deviceScaleFactor: 1 });
        await p2.goto(BASE + "index.html#/vide").catch(() => {});
        for (const [k, l] of legendes.entries()) {
          if (!l.texte) { leg.push({ t: l.t, file: null }); continue; }
          const f = path.join(dir, `leg-${k}.png`);
          await p2.setContent(`<html><head><link rel="stylesheet" href="${BASE}css/polices.css"></head><body style="margin:0;background:transparent">
            <div id="l" style="display:inline-flex;gap:14px;align-items:center;font:800 34px Nunito,system-ui,sans-serif;color:#fff;background:#231d38f0;padding:16px 32px;border-radius:999px;box-shadow:0 10px 30px #0004;margin:20px;white-space:nowrap">
            ${l.etape ? `<b style="background:#7a6cf0;border-radius:999px;padding:2px 14px;font-size:26px">${l.etape}</b>` : ""}${l.texte}</div></body></html>`);
          await p2.evaluate(() => document.fonts.ready);
          await p2.locator("#l").screenshot({ path: f, omitBackground: true });
          leg.push({ t: l.t, file: f });
        }
        await p2.close();
      }
      const job = path.join(dir, "job.json");
      fs.writeFileSync(job, JSON.stringify({ frames, cams, leg, vp, cadre, ...(affT !== null ? { poster_t: affT } : {}), out: path.join(SORTIE_VID, nom + ".mp4"), poster: path.join(SORTIE_VID, nom + ".webp") }));
      execFileSync("python3", ["-I", path.join(ICI, "compose.py"), job], { stdio: "inherit" });
      return path.join(SORTIE_VID, nom + ".mp4");
    },
  };
  return api;
}

// Positions des repères numérotés (en % de la capture) pour des sélecteurs, à recopier dans le HTML :
// <b class="rep" style="--x:12.3%;--y:45.6%">1</b>. clip = la même zone que capture() (px CSS), sinon tout l'écran.
// coin : "gauche" (par défaut : sur le bord gauche, à mi-hauteur, pour ne pas cacher la cible) | "droite" | "haut" | "centre".
// Un sélecteur peut être un tableau [sélecteur, coin] pour changer de coin au cas par cas.
export async function reperes(page, sels, { clip, coin: coinDef = "gauche" } = {}) {
  const vp = page.viewportSize();
  const z = clip || { x: 0, y: 0, width: vp.width, height: vp.height };
  const out = [];
  for (let s of sels) {
    let coin = coinDef; if (Array.isArray(s)) [s, coin] = s;
    const b = await page.locator(s).first().boundingBox({ timeout: 2000 }).catch(() => null);
    if (!b) { out.push({ sel: s, introuvable: true }); continue; }
    const x = coin === "gauche" ? b.x - 4 : coin === "droite" ? b.x + b.width + 4 : b.x + b.width / 2;
    const y = coin === "haut" ? b.y - 4 : b.y + b.height / 2;
    out.push({ sel: s, x: +((x - z.x) / z.width * 100).toFixed(1), y: +((y - z.y) / z.height * 100).toFixed(1) });
  }
  return out;
}

// Même chose, mais renvoie directement le HTML des repères (null = introuvable, signalé).
export async function repsHTML(page, sels, o = {}) {
  const r = await reperes(page, sels, o);
  return r.map((p, k) => p.introuvable ? `<!-- introuvable : ${p.sel} -->` : `<b class="rep" style="--x:${p.x}%;--y:${p.y}%">${k + 1}</b>`).join("\n");
}
