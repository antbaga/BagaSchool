// v0.259 : liens dans Mes documents (YouTube, site), outils Pause active et Pause musicale active, Version tableau d'un site.
// Serveur statique sur localhost:8765 à la racine du dépôt. YouTube, le site et la fonction preparer-site sont simulés
// (routes Playwright) : ni la vraie lecture YouTube ni la vraie fonction (Gemini) ne sont testées ici. Captures dans /tmp/shots.
import { createRequire } from "node:module";
const { chromium } = createRequire("/home/user/bagaschool/")("playwright");
import assert from "node:assert/strict";
import fs from "node:fs";
const S = "/tmp/shots"; fs.mkdirSync(S, { recursive: true });
let ok = 0; const t = async (nom, f) => { await f(); ok++; console.log("ok -", nom); };
const b = await chromium.launch(); const errs = [];
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAEAAAAAoCAIAAADBrGu+AAAAS0lEQVR4nO3PQQ3AIADAQEANcpCNrIngcVnSU9DOe/b4s6UDXjWgNaA1oDWgNaA1oDWgNaA1oDWgNaA1oDWgNaA1oDWgNaA1oDWgfYb+AZD+QWAKAAAAAElFTkSuQmCC", "base64");
const commandes = [], corpsRecus = [];
const prep = async (vp, mobile = false) => {
  const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile });
  await ctx.route(/supabase\.co\/auth/, (r) => r.abort());
  await ctx.route(/supabase\.co\/rest/, (r) => r.fulfill({ json: /rpc\/ia_mon_acces/.test(r.request().url()) ? true : [] }));
  await ctx.route(/supabase\.co\/functions\/v1\/preparer-site/, async (r) => {
    const corps = r.request().postDataJSON();
    assert.equal(corps.url, "https://exemple-classe.fr/volcans");
    corpsRecus.push(corps);
    if (corps.mode === "copie") return r.fulfill({ json: { titre: "Les volcans", texte: "# Les volcans\n\nUn volcan est une montagne.\n\n[photo 1 : Coupe d'un volcan]\n\n## Les parties\n\n- le cratère\n- la cheminée", photos: [{ n: 1, type: "image/png", alt: "Coupe", data: PNG.toString("base64") }], source: corps.url } });
    const contenu = corps.sortie === "fiche" ? "" : "# Les volcans\n\n[photo 2]\n\n[saut]\n\n## Qu'est-ce qu'un volcan ?\n\nUn volcan est une **montagne** qui crache de la lave.\n\n[saut]\n\n## Les parties\n\n- le cratère\n- la cheminée\n- la chambre magmatique\n\n[saut]\n\n## À retenir\n\n- La lave sort par le cratère.";
    const fiche = corps.sortie === "tableau" ? "" : "[prenom]\n\n# Les volcans\n\n## Qu'est-ce qu'un volcan ?\n\n**Complète.**\n\nUn volcan est une ………… qui crache de la …………\n\n## Les parties\n\n[photo 3]\n\n**Vrai ou faux ?**\n\n[ ] Vrai [ ] Faux : la lave sort par le cratère.\n\n**Pourquoi un volcan est-il dangereux ?**\n\n[lignes 2]";
    const corrige = corps.options?.corrige ? "# Les volcans (corrigé)\n\nUn volcan est une **montagne** qui crache de la **lave**.\n\n[x] Vrai [ ] Faux : la lave sort par le cratère." : "";
    await r.fulfill({ json: { titre: "Les volcans", contenu, fiche, corrige, niveau: corps.niveau, sortie: corps.sortie, photos: [{ n: 2, type: "image/png", alt: "volcan", data: PNG.toString("base64") }, { n: 3, type: "image/svg+xml", alt: "schéma", data: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 200" width="300" height="200"><polygon points="10,190 290,190 10,10" fill="none" stroke="red"/></svg>').toString("base64") }], source: corps.url, cout: 2, credits: { restant: 98 } } });
  });
  await ctx.route(/youtube-nocookie\.com\/embed\//, (r) => r.fulfill({ contentType: "text/html", body: `<html><body style="margin:0;background:#200;color:#fff;font:20px sans-serif;display:grid;place-items:center;height:100vh">LECTEUR ${new URL(r.request().url()).pathname.split("/").pop()}<script>addEventListener("message",(e)=>{parent.postMessage(JSON.stringify({echo:e.data}),"*")})</script></body></html>` }));
  await ctx.route(/i\.ytimg\.com/, (r) => r.fulfill({ contentType: "image/png", body: PNG }));
  await ctx.route(/www\.youtube\.com\/oembed/, (r) => r.fulfill({ json: { title: "Danse des animaux" }, headers: { "access-control-allow-origin": "*" } }));
  await ctx.route(/exemple-classe\.fr/, (r) => r.fulfill({ contentType: "text/html", body: "<h1>Site de classe</h1><p>Les volcans</p>" }));
  const p = await ctx.newPage(); p.on("pageerror", (e) => errs.push(e.message)); p.on("console", (m) => { if (m.type() === "error" && !/ERR_FAILED|net::|WebSocket/.test(m.text())) console.log("console:", m.text()); });
  await p.exposeFunction("noterCommande", (c) => commandes.push(c));
  await p.addInitScript(() => addEventListener("message", (e) => { try { const d = JSON.parse(e.data); if (d.echo) window.noterCommande(d.echo); } catch {} }));
  await p.goto("http://localhost:8765/index.html#/accueil"); await p.waitForTimeout(800);
  await p.evaluate(async () => {
    const db = await new Promise((ok) => { const r = indexedDB.open("bagaschool", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onsuccess = () => ok(r.result); });
    const put = (k, v) => new Promise((ok) => { const tx = db.transaction("kv", "readwrite"); tx.objectStore("kv").put(v, k); tx.oncomplete = ok; });
    await put("reglages", { niveaux: ["CE1"], jours: ["Lundi", "Mardi", "Jeudi", "Vendredi"], _onboard: true, onboardingFait: true, _introVue: true });
    localStorage.setItem("bagaschool-vu-version", "9.999");
    // Session et accès à Turing simulés (rien ne part vers Supabase : les routes répondent à sa place).
    localStorage.setItem("bagaschool-ia-acces", "1"); localStorage.setItem("bagaschool-ia-accord", "1");
    const exp = Math.floor(Date.now() / 1000) + 36000;
    localStorage.setItem("bagaschool-auth", JSON.stringify({ access_token: "x.eyJzdWIiOiJ1In0.x", token_type: "bearer", expires_in: 36000, expires_at: exp, refresh_token: "r", user: { id: "u", email: "prof@test.fr", aud: "authenticated", role: "authenticated" } }));
  });
  await p.reload(); await p.waitForTimeout(600);
  return { ctx, p };
};
try {
  const { ctx, p } = await prep({ width: 1600, height: 1000 });
  await t("unités : idYoutube, debutYoutube, adresseWeb, genre", async () => {
    const r = await p.evaluate(async () => {
      const res = await import("./js/ressources.js");
      return {
        ids: ["https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=1m30s", "https://youtu.be/dQw4w9WgXcQ?t=42", "https://youtube.com/shorts/abcDEF12345", "https://m.youtube.com/embed/dQw4w9WgXcQ", "https://vimeo.com/123", "pas une adresse"].map(res.idYoutube),
        debuts: ["https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=1m30s", "https://youtu.be/dQw4w9WgXcQ?t=42", "https://youtu.be/dQw4w9WgXcQ"].map(res.debutYoutube),
        adresses: ["youtube.com/watch?v=dQw4w9WgXcQ", " https://lumni.fr/video/x ", "Regarde https://exemple.fr/a?b=1 ici", "bonjour", "javascript:alert(1)", "ftp://x.fr"].map(res.adresseWeb),
        genres: [{ lien: "https://youtu.be/dQw4w9WgXcQ" }, { lien: "https://lumni.fr" }, { type: "video/mp4", nom: "a.mp4" }].map(res.genre),
      };
    });
    assert.deepEqual(r.ids, ["dQw4w9WgXcQ", "dQw4w9WgXcQ", "abcDEF12345", "dQw4w9WgXcQ", "", ""]);
    assert.deepEqual(r.debuts, [90, 42, 0]);
    assert.deepEqual(r.adresses, ["https://youtube.com/watch?v=dQw4w9WgXcQ", "https://lumni.fr/video/x", "https://exemple.fr/a?b=1", "", "", ""]);
    assert.deepEqual(r.genres, ["youtube", "site", "video"]);
  });
  await t("Mes documents : Ajouter un lien YouTube (nom trouvé) et un site, vignette et ligne", async () => {
    await p.goto("http://localhost:8765/index.html#/ressources"); await p.waitForSelector("#rsLien");
    await p.click("#rsLien"); await p.fill("#rsLienForm [name=url]", "pas une adresse"); await p.click("#rsLienForm .primary");
    assert.equal(await p.textContent("#rsLienForm .err"), "Ce n'est pas une adresse web.");
    await p.fill("#rsLienForm [name=url]", "https://www.youtube.com/watch?v=dQw4w9WgXcQ"); await p.click("#rsLienForm .primary");
    await p.waitForSelector(".rs-carte .rs-vig-yt");
    await p.click("#rsLien"); await p.fill("#rsLienForm [name=url]", "exemple-classe.fr/volcans"); await p.click("#rsLienForm .primary");
    await p.waitForFunction(() => document.querySelectorAll(".rs-carte[data-id]").length === 2);
    const cartes = await p.$$eval(".rs-carte[data-id]", (l) => l.map((n) => n.innerText.replace(/\s+/g, " ").trim()));
    assert.ok(cartes.some((c) => c.includes("Danse des animaux") && c.includes("YouTube")), cartes.join(" / "));
    assert.ok(cartes.some((c) => c.includes("exemple-classe.fr")), cartes.join(" / "));
    // v0.264 : le site est copié tout de suite (préférence « Sites disponibles hors ligne » = oui par défaut).
    await p.waitForFunction(async () => (await (await import("./js/ressources.js")).lister()).some((f) => f.copie?.html), null, { timeout: 8000 });
    assert.equal(corpsRecus.filter((c) => c.mode === "copie").length, 1);
    await p.screenshot({ path: `${S}/liens-mes-documents.png` });
  });
  await t("v0.269 documentDepuisSite : [saut] collés, entités, titre pris dans le document", async () => {
    const r = await p.evaluate(async () => { const m = await import("./js/redaction.js");
      return m.documentDepuisSite({ titre: "The Pythagorean Theorem", contenu: "# Le th&eacute;or&egrave;me de Pythagore[saut]## Les côtés[saut]- c est le plus grand côté." }, {}); });
    assert.equal(r.titre, "Le théorème de Pythagore");
    assert.equal((r.html.match(/sc-saut/g) ?? []).length, 1, r.html);
    assert.match(r.html, /<h2[^>]*>Les côtés<\/h2>/); assert.doesNotMatch(r.html, /\[saut\]|##|&amp;eacute/);
  });
  await t("coller une adresse sur la page l'ajoute", async () => {
    await p.evaluate(() => { const dt = new DataTransfer(); dt.setData("text/plain", "https://youtu.be/abcDEF12345"); document.querySelector("#app").dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true })); });
    await p.waitForFunction(() => document.querySelectorAll(".rs-carte[data-id]").length === 3);
  });
  await t("ouvrir le lien YouTube : lecteur youtube-nocookie en 16/9", async () => {
    await p.locator(".rs-carte:has-text('Danse des animaux') a.rs-nom").nth(1).click(); await p.waitForSelector(".dc-yt-cadre");
    const src = await p.getAttribute(".dc-yt-cadre", "src");
    assert.match(src, /^https:\/\/www\.youtube-nocookie\.com\/embed\/dQw4w9WgXcQ\?/);
    const r = await p.$eval(".cn-cadre", (n) => n.getBoundingClientRect());
    assert.ok(Math.abs(r.width / r.height - 16 / 9) < 0.02, `${r.width}x${r.height}`);
    assert.ok(r.width > 900, "le lecteur occupe la largeur : " + r.width);
    await p.screenshot({ path: `${S}/lien-youtube.png` });
  });
  await t("ouvrir le site, Présenter aux élèves (Turing simulé) : niveau, présentation en diaporama + fiche élève", async () => {
    await p.goto("http://localhost:8765/index.html#/ressources"); await p.waitForSelector(".rs-carte");
    await p.click(".rs-carte:has-text('exemple-classe.fr') a.rs-nom"); await p.waitForSelector("iframe.dc-site");
    assert.equal(await p.getAttribute("iframe.dc-site", "src"), "https://exemple-classe.fr/volcans");
    assert.equal(await p.frameLocator("iframe.dc-site").locator("h1").textContent(), "Site de classe");
    await p.waitForTimeout(900); await p.screenshot({ path: `${S}/lien-site.png` });
    if (!(await p.$("[data-a=preparer]"))) { console.log("  (Présenter aux élèves désactivé : VERSION_TABLEAU = false)"); return; }
    assert.match(await p.textContent("[data-a=preparer]"), /Présenter aux élèves/);
    await p.click("[data-a=preparer]"); await p.waitForSelector(".pe-form");
    await p.click(".pe-niv [data-niv=CE1]"); await p.click(".pe-sortie [data-sortie=deux]");
    await p.screenshot({ path: `${S}/presenter-fenetre.png` });
    // Étape 2 : réglages de la présentation, de la fiche et du rangement.
    await p.click("[data-suivant]"); await p.waitForSelector(".pe-bloc");
    await p.click('[data-o="ecrans"] [data-v="5"]');
    await p.click('[data-exo="choix"]');
    await p.click('label:has(input[data-o="corrige"])');
    assert.ok(await p.isChecked('input[data-o="corrige"]'));
    assert.ok(await p.isVisible("[data-nom]"));
    await p.fill("[data-nom]", "Volcans CE1");
    await p.screenshot({ path: `${S}/presenter-reglages.png` });
    await p.click("[data-preparer]");
    await p.waitForSelector(".pe-doc", { timeout: 8000 }).catch(async () => assert.fail(await p.evaluate(() => document.querySelector(".pe-err:not([hidden])")?.textContent ?? document.querySelector(".sc-toast")?.textContent)));
    const env = corpsRecus.at(-1);
    assert.deepEqual({ niveau: env.niveau, sortie: env.sortie }, { niveau: "CE1", sortie: "deux" });
    assert.equal(env.options.ecrans, 5); assert.equal(env.options.corrige, true); assert.ok(env.options.exercices.includes("choix"));
    assert.equal(env.options.dossier, undefined, "le dossier reste dans l'app"); assert.equal(env.options.nomDossier, undefined);
    assert.equal(await p.locator(".pe-doc").count(), 3);
    assert.match(await p.textContent(".pe-doc .pe-ou"), /Mes documents › Volcans CE1/);
    await p.waitForTimeout(300); await p.screenshot({ path: `${S}/presenter-pret.png` });
    const dossiers = await p.evaluate(async () => (await import("./js/ressources.js")).listerDossiers());
    const dos = dossiers.find((d) => d.nom === "Volcans CE1"); assert.ok(dos, "dossier créé");
    // Présenter depuis l'écran « C'est prêt ».
    await p.click("[data-presenter]");
    await p.waitForSelector(".pr-diapo", { timeout: 8000 });
    await p.waitForTimeout(600);
    // Diaporama en place : 4 diapositives, la première = titre + photo, flèches, le texte tient dans la diapositive.
    assert.equal(await p.textContent(".dc-num"), "1 / 4");
    assert.ok(await p.$(".pr-diapo img"));
    const cadre = await p.$eval(".pr-cadre", (n) => n.getBoundingClientRect());
    assert.ok(cadre.width > 900 && Math.abs(cadre.width / cadre.height - 16 / 9) < 0.02, `${cadre.width}x${cadre.height}`);
    await p.screenshot({ path: `${S}/presenter-diapo1.png` });
    await p.keyboard.press("ArrowRight");
    assert.equal(await p.textContent(".dc-num"), "2 / 4");
    assert.match(await p.textContent(".pr-diapo h2"), /volcan/);
    const deb = await p.$eval(".pr-diapo", (n) => n.scrollHeight - n.clientHeight);
    assert.ok(deb <= 1, "la diapositive déborde de " + deb);
    await p.screenshot({ path: `${S}/presenter-diapo2.png` });
    const docs = await p.evaluate(async () => { const n = await import("./js/numeriser.js"); return (await n.lister()).filter((x) => x.type === "redaction"); });
    const pr = docs.find((x) => x.presentation), fi = docs.find((x) => / \(fiche élève\)$/.test(x.titre)), co = docs.find((x) => / \(corrigé\)$/.test(x.titre));
    assert.equal(pr.titre, "Les volcans"); assert.equal(pr.mise.o, "paysage"); assert.deepEqual(pr.cats, ["projeter"]); assert.equal(pr.niveau, "CE1");
    assert.match(pr.html, /<img src="data:image\/jpeg;base64,/); assert.match(pr.html, /sc-saut/); assert.match(pr.html, /<b>montagne<\/b>/);
    assert.equal(fi.titre, "Les volcans (fiche élève)"); assert.equal(fi.mise.o, "portrait"); assert.equal(fi.mise.taille, 16); assert.deepEqual(fi.cats, []);
    assert.match(fi.html, /<img src="data:image\/jpeg;base64,/, "schéma SVG converti en image");
    assert.match(fi.html, /Prénom/); assert.match(fi.html, /☐ Vrai ☐ Faux/); assert.match(fi.html, /sc-ligne/);
    assert.ok(co, "corrigé créé"); assert.deepEqual(co.cats, ["prive"]); assert.match(co.html, /☒ Vrai|☑ Vrai/);
    for (const x of [pr, fi, co]) assert.equal(x.dossierId, dos.id, x.titre + " rangé dans le dossier");
    const lien = await p.evaluate(async (id) => (await import("./js/ressources.js")).lire(id), pr.lienId);
    assert.equal(lien.prepare, pr.id); assert.equal(lien.fiche, fi.id); assert.equal(lien.corrige, co.id); assert.equal(lien.niveauPrepare, "CE1");
    // « Le site » revient au site ; un second clic propose ce qui est déjà préparé.
    await p.click("[data-a=site]"); await p.waitForSelector("iframe.dc-site");
    await p.click("[data-a=preparer]"); await p.waitForSelector(".pe-deja");
    assert.equal(await p.getAttribute(".pe-niv .on", "data-niv"), "CE1");
    assert.equal(await p.locator(".pe-deja [data-ouvrir]").count(), 3);
    await p.screenshot({ path: `${S}/presenter-deja.png` });
    await p.click(`.pe-deja [data-ouvrir="${fi.id}"]`);
    await p.waitForFunction((id) => location.hash === `#/rediger/${id}`, fi.id);
    await p.waitForSelector(".rd-texte"); await p.waitForTimeout(500);
    assert.ok(await p.isHidden(".rd-presenter"), "pas de bouton Présenter sur une fiche"); // v0.267 : bouton caché hors Présentation
    await p.screenshot({ path: `${S}/presenter-fiche.png` });
    // L'éditeur de la présentation a « Présenter » : diaporama plein écran, Échap le ferme.
    await p.goto(`http://localhost:8765/index.html#/rediger/${pr.id}`); await p.waitForSelector(".rd-presenter");
    await p.click(".rd-presenter"); await p.waitForSelector(".pr-plein .pr-diapo");
    await p.waitForTimeout(400); await p.screenshot({ path: `${S}/presenter-plein.png` });
    await p.keyboard.press("Escape"); await p.waitForFunction(() => !document.querySelector(".pr-plein"));
  });
  await t("v0.264 copie hors ligne : bouton Copie hors ligne / Site en direct, affichée seule sans internet", async () => {
    await p.goto("http://localhost:8765/index.html#/ressources"); await p.waitForSelector(".rs-carte");
    await p.click(".rs-carte:has-text('exemple-classe.fr') a.rs-nom"); await p.waitForSelector("iframe.dc-site");
    await p.waitForSelector(".dc-copie-btn:not([hidden])");
    assert.match(await p.textContent(".dc-copie-btn"), /Copie hors ligne/);
    await p.click(".dc-copie-btn"); await p.waitForSelector(".dc-copie-doc h1");
    assert.equal(await p.$("iframe.dc-site"), null);
    assert.match(await p.textContent(".dc-copie-doc"), /cheminée/); assert.ok(await p.$(".dc-copie-doc figure img[src^='data:image/jpeg']"));
    assert.match(await p.textContent(".dc-copie-btn"), /Site en direct/);
    await p.screenshot({ path: `${S}/site-copie.png` });
    await p.click(".dc-copie-btn"); await p.waitForSelector("iframe.dc-site");
    // Sans internet : la copie s'affiche directement.
    await p.context().setOffline(true);
    const ici = await p.evaluate(() => location.hash);
    await p.evaluate(() => { location.hash = "#/ressources"; }); await p.waitForSelector(".rs-carte");
    await p.evaluate((h) => { location.hash = h; }, ici); await p.waitForSelector(".dc-copie-doc h1", { timeout: 8000 });
    assert.equal(await p.$("iframe.dc-site"), null);
    await p.context().setOffline(false);
    // Préférence « Non » : pas de copie automatique, le bouton propose « Garder hors ligne ».
    const avant = corpsRecus.filter((c) => c.mode === "copie").length;
    await p.goto("http://localhost:8765/index.html#/preferences"); await p.waitForSelector('[data-pref="siteHorsLigne"]');
    await p.click('[data-pref="siteHorsLigne"] [data-v="non"]'); await p.waitForTimeout(400);
    await p.goto("http://localhost:8765/index.html#/ressources"); await p.waitForSelector("#rsLien");
    await p.click("#rsLien"); await p.fill("#rsLienForm [name=url]", "https://exemple-classe.fr/volcans?b"); await p.click("#rsLienForm .primary");
    await p.waitForTimeout(800);
    assert.equal(corpsRecus.filter((c) => c.mode === "copie").length, avant, "pas de copie automatique");
  });
  await t("Projeter un document : la présentation s'ouvre en diaporama", async () => {
    await p.goto("http://localhost:8765/index.html#/outils/documents"); await p.waitForSelector(".dc-grille");
    if (!(await p.$(".dc-carte:has-text('Les volcans')"))) return;
    await p.click(".dc-carte:has-text('Les volcans'):not(:has-text('fiche'))"); await p.waitForSelector(".pr-diapo");
    assert.equal(await p.textContent(".dc-num"), "1 / 4");
    await p.screenshot({ path: `${S}/presenter-outil.png` });
    await p.click("[data-a=liste]"); await p.waitForSelector(".dc-grille");
  });
  await t("Projeter un document : liens dans la liste, Lien ajoute, présentation listée", async () => {
    await p.goto("http://localhost:8765/index.html#/outils/documents"); await p.waitForSelector(".dc-grille");
    const genres = await p.$$eval(".dc-vig", (l) => l.map((n) => n.dataset.genre));
    assert.ok(genres.includes("youtube") && genres.includes("site"), genres.join());
    if (await p.evaluate(() => import("./js/numeriser.js").then(async (n) => (await n.lister()).length))) assert.ok(await p.$(".dc-carte:has-text('Les volcans')"));
    await p.click("[data-lien]"); await p.waitForSelector(".dc-lien-pop");
    await p.screenshot({ path: `${S}/projeter-lien.png` });
    await p.click(".dc-lien-pop [data-x]");
  });
  await t("Pause active : seulement les vidéos, Lien YouTube refuse un site, Au hasard ouvre une vidéo", async () => {
    await p.goto("http://localhost:8765/index.html#/outils/pause-active"); await p.waitForSelector(".dc-pause");
    const genres = await p.$$eval(".dc-vig", (l) => l.map((n) => n.dataset.genre));
    assert.deepEqual([...new Set(genres)], ["youtube"]);
    await p.click("[data-lien]"); await p.fill(".dc-lien-pop [name=url]", "https://exemple-classe.fr"); await p.click(".dc-lien-pop .primary");
    assert.equal(await p.textContent(".dc-lien-pop .err"), "Ce n'est pas un lien de vidéo YouTube.");
    await p.fill(".dc-lien-pop [name=url]", "https://www.youtube.com/watch?v=PauseVid123"); await p.fill(".dc-lien-pop [name=nom]", "Gym du matin"); await p.click(".dc-lien-pop .primary");
    await p.waitForSelector(".dc-yt-cadre");
    const f = await p.evaluate(async () => (await (await import("./js/ressources.js")).lister()).find((x) => x.nom === "Gym du matin"));
    assert.equal(f.dossier, "Pauses actives");
    await p.click("[data-a=liste]"); await p.waitForSelector("[data-hasard]");
    await p.screenshot({ path: `${S}/pause-active-liste.png` });
    await p.click("[data-hasard]"); await p.waitForSelector(".dc-yt-cadre");
    await p.click("#fs"); await p.waitForTimeout(700);
    await p.screenshot({ path: `${S}/pause-active-plein-ecran.png` });
    await p.evaluate(() => document.exitFullscreen?.()); await p.waitForTimeout(300);
  });
  await t("Pause musicale : point qui avance, forme suivante, musique YouTube pilotée (playVideo / pauseVideo)", async () => {
    await p.goto("http://localhost:8765/index.html#/outils/pause-musicale"); await p.waitForSelector(".pm-svg");
    const nom1 = await p.textContent(".pm-nom");
    await p.click("[data-choisir]"); await p.waitForSelector(".pm-choix");
    await p.screenshot({ path: `${S}/pause-musicale-choix.png` });
    await p.locator(".pm-choix [data-mus]:has-text('Danse des animaux')").first().click();
    await p.waitForSelector(".pm-lecteur iframe"); await p.waitForTimeout(700);
    assert.match(await p.getAttribute(".pm-lecteur iframe", "src"), /enablejsapi=1/);
    const pos0 = await p.$eval(".pm-point", (c) => [c.getAttribute("cx"), c.getAttribute("cy")].join());
    await p.click("[data-jouer]"); await p.waitForTimeout(900);
    const pos1 = await p.$eval(".pm-point", (c) => [c.getAttribute("cx"), c.getAttribute("cy")].join());
    assert.notEqual(pos0, pos1, "le point avance");
    assert.match(await p.textContent("[data-jouer]"), /Pause/);
    await p.screenshot({ path: `${S}/pause-musicale.png` });
    await p.click("[data-jouer]"); await p.waitForTimeout(400);
    assert.ok(commandes.some((c) => /playVideo/.test(c)), commandes.join(" | ")); assert.ok(commandes.some((c) => /pauseVideo/.test(c)));
    await p.click("[data-suivante]");
    assert.notEqual(await p.textContent(".pm-nom"), nom1);
    // Le lecteur YouTube annonce « en lecture » : les formes repartent.
    await p.evaluate(() => { const f = document.querySelector(".pm-lecteur iframe"); window.dispatchEvent(new MessageEvent("message", { data: JSON.stringify({ event: "onStateChange", info: 1 }), source: f.contentWindow })); });
    assert.match(await p.textContent("[data-jouer]"), /Pause/);
    await p.click("#fs"); await p.waitForTimeout(800);
    await p.screenshot({ path: `${S}/pause-musicale-plein-ecran.png` });
    await p.evaluate(() => document.exitFullscreen?.());
  });
  await t("toutes les formes ont une longueur et tiennent dans le cadre", async () => {
    const r = await p.evaluate(async () => {
      const { FORMES } = await import("./js/pause-musicale.js");
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"); document.body.append(svg);
      return FORMES.map((f) => { const pa = document.createElementNS("http://www.w3.org/2000/svg", "path"); pa.setAttribute("d", f.d); svg.append(pa); const bb = pa.getBBox(); return { id: f.id, L: pa.getTotalLength(), x0: bb.x, y0: bb.y, x1: bb.x + bb.width, y1: bb.y + bb.height }; });
    });
    for (const f of r) { assert.ok(f.L > 300, f.id); assert.ok(f.x0 >= 20 && f.y0 >= 20 && f.x1 <= 980 && f.y1 <= 580, JSON.stringify(f)); }
    // planche des formes, pour relecture
    await p.evaluate(async () => {
      const { FORMES } = await import("./js/pause-musicale.js");
      document.body.innerHTML = `<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;padding:10px;background:#fff">${FORMES.map((f) => `<div style="text-align:center;font:700 18px sans-serif"><svg viewBox="0 0 1000 600" style="width:100%;background:#f3f0ff;border-radius:10px"><path d="${f.d}" fill="none" stroke="#7a6cf0" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/></svg>${f.nom}</div>`).join("")}</div>`;
    });
    await p.screenshot({ path: `${S}/pause-musicale-formes.png`, fullPage: true });
  });
  await ctx.close();
  // Téléphone
  const tel = await prep({ width: 390, height: 844 }, true);
  await t("téléphone : Mes documents (bouton Lien) et Pause musicale", async () => {
    await tel.p.goto("http://localhost:8765/index.html#/ressources"); await tel.p.waitForSelector("#rsLien");
    await tel.p.screenshot({ path: `${S}/tel-mes-documents.png` });
    await tel.p.goto("http://localhost:8765/index.html#/outils/pause-musicale"); await tel.p.waitForSelector(".pm-svg");
    await tel.p.screenshot({ path: `${S}/tel-pause-musicale.png` });
    const larg = await tel.p.evaluate(() => document.documentElement.scrollWidth);
    assert.ok(larg <= 392, "pas de débordement horizontal " + larg);
  });
  await tel.ctx.close();
  assert.deepEqual(errs, []);
  console.log(`\n${ok} tests ok`);
} finally { await b.close(); }
