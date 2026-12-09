// Rend scene.html image par image en MP4 (site/aide/videos/synchro-chiffree.mp4) + affiche WebP.
// Lancer depuis la racine du dépôt : python3 -m http.server 8800 --bind 127.0.0.1, puis
// node tools/doc/videos/synchro-chiffree/rendre.mjs [début fin] (secondes, pour un aperçu partiel)
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
const ici = path.dirname(fileURLToPath(import.meta.url)), racine = path.resolve(ici, "../../../..");
const FPS = 30, [deb, finArg] = process.argv.slice(2).map(Number);
const sortie = path.join(racine, "site/aide/videos/synchro-chiffree.mp4");
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
await page.goto("http://127.0.0.1:8800/tools/doc/videos/synchro-chiffree/scene.html");
await page.evaluate(() => document.fonts.ready);
const duree = await page.evaluate(() => window.DUREE), t0 = deb || 0, t1 = finArg || duree;
const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(FPS), "-i", "-",
  "-c:v", "libx264", "-preset", "slow", "-crf", "26", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an",
  deb !== undefined ? "/tmp/synchro-apercu.mp4" : sortie], { stdio: ["pipe", "inherit", "inherit"] });
for (let f = Math.round(t0 * FPS); f < t1 * FPS; f++) {
  await page.evaluate((t) => window.render(t), f / FPS);
  ff.stdin.write(await page.screenshot({ type: "png" }));
}
ff.stdin.end();
await new Promise((r) => ff.on("close", r));
if (deb === undefined) {
  await page.evaluate(() => window.render(26.5));
  await page.screenshot({ path: "/tmp/synchro-affiche.png" });
  spawn("python3", [path.join(racine, "tools/doc/webp.py"), "/tmp/synchro-affiche.png", sortie.replace(/\.mp4$/, ".webp")], { stdio: "inherit" });
}
await browser.close();
