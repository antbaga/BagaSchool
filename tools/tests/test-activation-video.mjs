// Première activation de la synchro (js/cle.js) : vidéo d'explication, puis kit de secours. Faux compte, vrai navigateur.
// Lancer depuis la racine du dépôt : python3 -m http.server 8765 & node tools/tests/test-activation-video.mjs [dossier captures]
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import assert from "node:assert/strict";

const captures = process.argv[2];
let ok = 0; const t = async (nom, f) => { await f(); ok++; console.log("ok -", nom); };
const browser = await chromium.launch();
try {
  for (const [mode, vue] of [["pc", { width: 1280, height: 800 }], ["tel", { width: 390, height: 844 }]]) {
    const page = await browser.newPage({ viewport: vue, deviceScaleFactor: 2 });
    const erreurs = []; page.on("pageerror", (e) => erreurs.push(e.message));
    await page.goto("http://localhost:8765/tools/tests/page.html");
    await page.evaluate(async () => {
      document.head.insertAdjacentHTML("afterbegin", `<base href="/">`); // comme index.html, à la racine
      document.body.insertAdjacentHTML("beforeend", `<div class="modal-backdrop" id="modal" hidden><div class="modal" role="dialog"></div></div>`);
      const m = document.getElementById("modal");
      const cle = await import("/js/cle.js");
      window.__kit = null;
      const compte = {
        utilisateur: async () => ({ id: "u1", email: "prof@test.fr" }),
        cleServeur: async () => window.__kit,
        enregistrerKit: async (empreinte, kit) => { window.__kit = { empreinte, kit }; },
        messageErreur: (e) => String(e?.message || e),
      };
      const ctx = { compte, esc: (s) => s, afficherQR() {}, relancer() {},
        openModal: (html, mount) => { m.firstElementChild.innerHTML = html; m.hidden = false; mount?.(m.firstElementChild); },
        closeModal: () => { m.hidden = true; m.firstElementChild.innerHTML = ""; } };
      m.addEventListener("click", (e) => { if (e.target.closest("[data-close]")) ctx.closeModal(); });
      document.getElementById("app").innerHTML = `<div id="chiffreBox" class="cle-bloc"></div>`;
      window.__remplir = () => cle.remplirSection(document.getElementById("chiffreBox"), ctx);
      await cle.oublierCle();
      await window.__remplir();
    });
    await t(`${mode} : section sans jargon`, async () => {
      const txt = await page.locator("#chiffreBox").innerText();
      assert.match(txt, /Activer la synchro/);
      assert.doesNotMatch(txt, /chiffr|empreinte/i);
    });
    await t(`${mode} : Activer ouvre la vidéo, qui se lance`, async () => {
      await page.click("#cAct");
      const v = page.locator("#modal video.cle-video");
      await v.waitFor();
      await page.waitForFunction(() => document.querySelector("#modal video").currentTime > 1, null, { timeout: 15000 });
      assert.equal(await v.evaluate((x) => x.muted), true);
      if (captures) { await page.evaluate(() => { const x = document.querySelector("#modal video"); x.pause(); x.currentTime = 26.5; }); await page.waitForTimeout(400); await page.screenshot({ path: `${captures}/${mode}-1-video.png` }); }
    });
    await t(`${mode} : C'est parti mène au kit de secours, rien n'est enregistré avant`, async () => {
      await page.click("#cGo");
      await page.locator("#modal #kF").waitFor();
      assert.match(await page.locator("#modal h2").innerText(), /kit de secours/);
      assert.equal(await page.evaluate(() => window.__kit), null);
      if (captures) await page.screenshot({ path: `${captures}/${mode}-2-kit.png` });
    });
    await t(`${mode} : 4 derniers caractères, kit enregistré, synchro activée`, async () => {
      const code = (await page.locator("#modal .cle-code").getAttribute("aria-label")).replace(/[^0-9A-Z]/g, "");
      await page.fill("#modal [name=fin]", code.slice(-4));
      await page.click("#modal button.primary");
      await page.waitForFunction(() => document.getElementById("modal").hidden);
      await page.evaluate(() => window.__remplir());
      const txt = await page.locator("#chiffreBox").innerText();
      assert.match(txt, /Synchro activée/);
      assert.ok(await page.evaluate(() => !!window.__kit));
      if (captures) await page.screenshot({ path: `${captures}/${mode}-3-active.png` });
    });
    await t(`${mode} : Comment ça marche rouvre la vidéo sans relancer l'activation`, async () => {
      await page.click("#cVid");
      await page.locator("#modal video").waitFor();
      assert.equal(await page.locator("#cGo").count(), 0);
    });
    assert.deepEqual(erreurs, []);
    await page.close();
  }
  console.log(`${ok} tests ok`);
} finally { await browser.close(); }
