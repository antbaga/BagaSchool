// Captures de la page d'aide « Synchro entre tes appareils ». Lancer depuis tools/doc : node pages/synchro.mjs
// Faux compte (lib.mjs fauxCompte) : rien ne part sur le vrai serveur.
import crypto from "node:crypto";
import { ouvrir, aller, capture, pause, fauxCompte, UID } from "../lib.mjs";
// Zone d'un élément à l'écran (amené dans la vue), avec une marge.
export const zone = async (page, sel, m = 16) => {
  const loc = page.locator(sel).first(); await loc.scrollIntoViewIfNeeded(); await pause(200);
  const b = await loc.boundingBox(), vp = page.viewportSize();
  const x = Math.max(0, b.x - m), y = Math.max(0, b.y - m);
  return { x, y, width: Math.min(vp.width - x, b.width + 2 * m), height: Math.min(vp.height - y, b.height + 2 * m) };
};

// 1. Pas encore de synchro : la partie de Mon compte, puis la vidéo et le kit de secours
{
  const { browser, page } = await ouvrir();
  await fauxCompte(page, { cle: null });
  await page.reload(); await pause(1500);
  await aller(page, "#/reglages", 2500);
  await page.locator("#cAct").waitFor();
  await page.addStyleTag({ content: "#iaBulle{display:none!important}" });
  await capture(page, "sync-activer", { clip: await zone(page, "#chiffreBox", 14) });
  await page.click("#cAct"); await pause(900);
  await page.click("#cGo"); await pause(900);
  await capture(page, "sync-kit", { clip: await zone(page, ".modal", 18) });
  await browser.close();
}

// 2. Synchro activée : la clé est sur cet appareil et sur le serveur (même repère)
{
  const { browser, page } = await ouvrir();
  const emp = await page.evaluate(async (uid) => {
    const C = await import("/js/chiffre.js"), K = await import("/js/cle.js");
    const cle = await C.nouvelleCle(); await K.garderCle(uid, cle); return C.empreinte(cle);
  }, UID);
  await fauxCompte(page, { cle: { empreinte: emp, kit: "ferme", maj_le: "2026-12-01T10:00:00Z" } });
  await page.reload(); await pause(1500);
  await aller(page, "#/reglages", 2500);
  await page.locator("#cKit").waitFor();
  await page.addStyleTag({ content: "#iaBulle{display:none!important}" });
  // Le faux serveur n'a pas de canal temps réel : on retire la ligne « Hors ligne » qui en découle.
  await page.evaluate(() => { const ote = () => document.querySelectorAll("#chiffreBox p.hint").forEach((p) => { if (/Hors ligne|Connexion/.test(p.textContent)) p.remove(); }); ote(); new MutationObserver(ote).observe(document.body, { childList: true, subtree: true }); });
  await pause(800);
  const clip = await page.evaluate(() => {
    const h = [...document.querySelectorAll("#app h2")].find((x) => x.textContent.trim() === "Mon compte");
    scrollTo(0, h.getBoundingClientRect().top + scrollY - 30);
    const fin = document.querySelector("#cOut").closest(".row, div"), A = h.getBoundingClientRect(), B = fin.getBoundingClientRect(), S = document.querySelector("#app .sheet").getBoundingClientRect();
    return { x: S.left + 6, y: A.top - 14, width: S.width - 12, height: B.bottom - A.top + 28 };
  });
  await capture(page, "reglages-compte", { clip });
  await browser.close();
}

// 3. Relier : un appareil a scanné le QR code, le même code de 4 caractères s'affiche ici
{
  const { publicKey } = crypto.generateKeyPairSync("ec", { namedCurve: "P-256" });
  const j = publicKey.export({ format: "jwk" });
  const brut = Buffer.concat([Buffer.from([4]), Buffer.from(j.x, "base64url"), Buffer.from(j.y, "base64url")]).toString("base64url");
  const { browser, page } = await ouvrir();
  const emp = await page.evaluate(async (uid) => {
    const C = await import("/js/chiffre.js"), K = await import("/js/cle.js");
    const cle = await C.nouvelleCle(); await K.garderCle(uid, cle); return C.empreinte(cle);
  }, UID);
  await fauxCompte(page, { cle: { empreinte: emp, kit: "ferme" }, rpc: { etat_appairage: { utilise: false, demande: true, appareil: "iPhone", cle: brut } } });
  await page.reload(); await pause(1500);
  await aller(page, "#/lier", 1500);
  await page.locator("#liAutoriser").waitFor({ timeout: 15000 });
  await page.addStyleTag({ content: "#iaBulle{display:none!important}" });
  await pause(400);
  await capture(page, "sync-code", { clip: await zone(page, "#app .sheet, #app .li-carte, #app > *", 0) });
  await browser.close();
}
