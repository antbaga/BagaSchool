// « Projeter un document » (v0.62) : affiche au tableau un PDF ou une image de Mes documents, page par page,
// et on écrit ou dessine par-dessus (même encre que le cahier et l'ardoise, js/encre.js).
// - Seules les catégories « À projeter » et « Cours » sont proposées : un document « Privé » n'apparaît jamais ici.
// - Le PDF est dessiné par pdf.js (js/vendor/pdfjs, chargé à la première ouverture) : la page tient dans
//   la zone, quelle que soit sa taille (outil seul, zone de Mon tableau, plein écran).
// - L'encre est posée sur la page elle-même (unités de page) : elle reste à sa place si la zone change de taille.
//   Une encre par page, gardée sur l'appareil avec le fichier (ressources.js, store annotations).
// - Pages : boutons ‹ ›, flèches du clavier, Page précédente / suivante (télécommandes de présentation).
// v0.257 : les liens de Mes documents s'ouvrent aussi : vidéo YouTube (lecteur youtube-nocookie, au format 16/9)
// et site web (dans un cadre ; beaucoup de sites refusent d'y être affichés : boutons « Ouvrir le site » et « Présenter aux élèves »,
// une copie refaite par Turing pour la projection, enregistrée comme document). Outil « Pause active » : même liste, vidéos seulement.
import * as res from "./ressources.js";
import { creerEncre, barreEncre } from "./encre.js";
import { picto } from "./pictos.js";
import { lecteurVideo } from "./cinema.js";

const escD = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const uidD = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const CLE_DERNIER = "bagaschool-doc-dernier"; // { id, page } : « Reprendre » à la réouverture de l'outil
const AFFICHABLES = new Set(["pdf", "image", "video", "audio", "youtube", "site"]);

// Lecteur YouTube : domaine youtube-nocookie (pas de cookie avant la lecture). api : pilotable par postMessage
// (commandeYoutube), pour lancer la musique avec la Pause musicale.
// v0.268 : nosControles (lecteur js/cinema.js) : controls=0 (paramètre documenté), nos boutons pilotent le lecteur par l'API.
export function lecteurYoutube(f, { api = false, nosControles = false } = {}) {
  const id = res.idYoutube(f.lien), t = res.debutYoutube(f.lien);
  const q = new URLSearchParams({ rel: "0", playsinline: "1" });
  if (t) q.set("start", String(t));
  if (api || nosControles) { q.set("enablejsapi", "1"); q.set("origin", location.origin); }
  if (nosControles) { q.set("controls", "0"); q.set("fs", "0"); }
  return `<iframe class="dc-yt-cadre" src="https://www.youtube-nocookie.com/embed/${id}?${q}" title="${escD(f.nom)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
}
export const commandeYoutube = (iframe, func, args = []) => { try { iframe?.contentWindow?.postMessage(JSON.stringify({ event: "command", func, args }), "*"); } catch { /* cadre pas prêt */ } };
// Nom d'une vidéo YouTube (oEmbed), au mieux : sans réseau ou si YouTube refuse, on garde le nom par défaut.
export async function titreYoutube(url) {
  try {
    const r = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}`, { signal: AbortSignal.timeout?.(4000) });
    if (!r.ok) return "";
    return String((await r.json())?.title ?? "").trim().slice(0, 120);
  } catch { return ""; }
}
// Petite fenêtre dans l'outil pour coller un lien. youtube : refuse ce qui n'est pas une vidéo YouTube.
export function demanderLien(hote, { youtube = false, ok }) {
  hote.querySelector(".dc-lien-pop")?.remove();
  const pop = document.createElement("form");
  pop.className = "dc-lien-pop";
  pop.innerHTML = `<b>${youtube ? "Ajouter une vidéo YouTube" : "Ajouter un lien"}</b>${champsLien(youtube)}
    <span class="dc-lien-act"><button type="button" class="ghost" data-x>Annuler</button><button class="primary">Ajouter</button></span>`;
  hote.appendChild(pop);
  pop.querySelector("[name=url]").focus();
  pop.querySelector("[data-x]").onclick = () => pop.remove();
  pop.onkeydown = (e) => { if (e.key === "Escape") { e.stopPropagation(); pop.remove(); } };
  brancherLien(pop, { youtube, ok: (l) => { pop.remove(); ok(l); } });
}
export const champsLien = (youtube = false) => `
    <input name="url" type="text" inputmode="url" autocomplete="off" placeholder="${youtube ? "Colle le lien de la vidéo" : "Colle l'adresse : vidéo YouTube, site…"}" required>
    <input name="nom" type="text" maxlength="120" placeholder="Nom (facultatif)">
    <p class="err" hidden></p>`;
// Vérifie l'adresse du formulaire (champs champsLien) et donne { url, nom } à ok.
export function brancherLien(form, { youtube = false, ok }) {
  const u = form.querySelector("[name=url]"), err = form.querySelector(".err");
  form.onsubmit = async (e) => {
    e.preventDefault();
    const url = res.adresseWeb(u.value);
    const dire = (t) => { err.textContent = t; err.hidden = false; u.focus(); };
    if (!url) return dire("Ce n'est pas une adresse web.");
    if (youtube && !res.idYoutube(url)) return dire("Ce n'est pas un lien de vidéo YouTube.");
    let nom = form.querySelector("[name=nom]").value.trim();
    const b = form.querySelector("button.primary"); if (b) b.disabled = true;
    if (!nom) nom = res.idYoutube(url) ? (await titreYoutube(url)) || "Vidéo YouTube" : res.nomDuSite(url);
    ok({ url, nom });
  };
}
// Document « lien » prêt à enregistrer.
export const nouveauLien = ({ url, nom }, champs = {}) => ({ id: uidD(), nom, lien: url, type: "lien", taille: 0, dossier: "", cats: ["projeter"], ajoute: new Date().toISOString(), ...champs });

let pdfjsP = null;
export const chargerPdfjs = () => (pdfjsP ??= import("./vendor/pdfjs/pdf.min.mjs").then((m) => {
  m.GlobalWorkerOptions.workerSrc = new URL("./vendor/pdfjs/pdf.worker.min.mjs", import.meta.url).href;
  return m;
}).catch((e) => { pdfjsP = null; throw e; }));

// Vignette de la première page d'un PDF (gardée pendant la session).
const vignettesPdf = new Map();
export async function vignettePdf(f) {
  if (vignettesPdf.has(f.id)) return vignettesPdf.get(f.id);
  const pdfjs = await chargerPdfjs();
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await f.blob.arrayBuffer()) }).promise;
  try {
    const page = await doc.getPage(1), v1 = page.getViewport({ scale: 1 }), s = 360 / Math.max(v1.width, v1.height);
    const vp = page.getViewport({ scale: s }), c = document.createElement("canvas");
    c.width = Math.ceil(vp.width); c.height = Math.ceil(vp.height);
    const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
    await page.render({ canvasContext: g, viewport: vp }).promise;
    const url = c.toDataURL("image/jpeg", 0.8);
    vignettesPdf.set(f.id, url);
    return url;
  } finally { doc.destroy(); }
}

// ---------- la visionneuse : un document, page par page, avec l'encre ----------
// hote : élément vide qui reçoit tout. opts.retour : bouton « Documents » (outil) ; opts.page : page de départ.
// Renvoie une fonction de nettoyage.
// opts.preparer(f) (site web) : « Présenter aux élèves » (v0.263, avant « Version tableau ») : Turing reprend le site
// au niveau des élèves, en présentation pour le tableau et/ou en fiche élève.
// opts.copier(f, forcer) (site web, v0.264) : copie hors ligne de la page (texte et images) → Promise<{ html, titre, le, poids } | null>.
export function visionneuse(hote, f, { retour = null, page: page0 = 1, surPage = null, preparer = null, copier = null } = {}) {
  const g = res.genre(f), encrable = g === "pdf" || g === "image";
  let fini = false, pdf = null, nb = 1, page = page0, url = null, encre = null, barre = null, ecrire = true;
  let annot = {}, minuterieSauve = 0, minuterieRendu = 0, rendu = null, natW = 0, natH = 0;
  let finLecteur = null; // vidéo (fichier ou YouTube) : js/cinema.js
  let surCopie = false, copieEnCours = false; // site : copie hors ligne affichée, copie en cours
  hote.innerHTML = `
    <div class="dc">
      <div class="dc-haut">
        ${retour ? `<button class="dc-btn" data-a="liste" title="Choisir un autre document">${picto("folder-open")}<span>Documents</span></button>` : ""}
        <b class="dc-nom" title="${escD(f.nom)}">${escD(f.nom)}</b>
        <span class="dc-pages" hidden><button class="dc-btn" data-a="prec" aria-label="Page précédente" title="Page précédente">${picto("chevron-left")}</button><span class="dc-num"></span><button class="dc-btn" data-a="suiv" aria-label="Page suivante" title="Page suivante">${picto("chevron-right")}</button></span>
        ${g === "site" ? `<a class="dc-btn" href="${escD(f.lien)}" target="_blank" rel="noopener noreferrer" title="Ouvrir le site dans un nouvel onglet">${picto("external-link")}<span>Ouvrir le site</span></a>` : ""}
        ${g === "site" && copier ? `<button class="dc-btn dc-copie-btn" data-a="copie" hidden></button>` : ""}
        ${g === "site" && preparer ? `<button class="dc-btn dc-preparer" data-a="preparer" title="Turing reprend la page au niveau de tes élèves : présentation pour le tableau, fiche à imprimer, ou les deux">${picto("presentation")}<span>Présenter aux élèves</span></button>` : ""}
        ${encrable ? `<button class="dc-btn dc-ecrire on" data-a="ecrire" aria-label="Écrire sur le document" title="Écrire et dessiner sur le document">${picto("pencil")}<span>Écrire</span></button>` : ""}
      </div>
      <div class="dc-outils"></div>
      <div class="dc-scene rc-board"><div class="dc-page"></div><p class="dc-msg hint">Chargement…</p></div>
    </div>`;
  const $ = (s) => hote.querySelector(s);
  const scene = $(".dc-scene"), feuille = $(".dc-page"), msg = $(".dc-msg");
  const message = (t) => { msg.hidden = !t; msg.innerHTML = t || ""; };

  // Taille de la page : la plus grande qui tient dans la scène, proportions gardées.
  const placer = () => {
    if (!natW || fini) return;
    const W = scene.clientWidth - 16, H = scene.clientHeight - 16;
    if (W < 20 || H < 20) return;
    const s = Math.min(W / natW, H / natH);
    feuille.style.width = Math.floor(natW * s) + "px"; feuille.style.height = Math.floor(natH * s) + "px";
    if (pdf) { clearTimeout(minuterieRendu); minuterieRendu = setTimeout(dessinerPdf, 120); }
  };
  const ro = new ResizeObserver(placer); ro.observe(scene);

  // Rendu net : la page est redessinée à la taille affichée (× densité de l'écran), pas étirée.
  let canvas = null;
  const dessinerPdf = async () => {
    if (!pdf || fini) return;
    const n = page, p = await pdf.getPage(n);
    if (fini || n !== page) return;
    const w = feuille.clientWidth || 600, v1 = p.getViewport({ scale: 1 });
    const dpr = Math.min(devicePixelRatio || 1, 3), s = Math.min((w * dpr) / v1.width, 4096 / Math.max(v1.width, v1.height));
    const vp = p.getViewport({ scale: s });
    const c = document.createElement("canvas"); c.className = "dc-rendu"; c.width = Math.ceil(vp.width); c.height = Math.ceil(vp.height);
    const ctx = c.getContext("2d"); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
    rendu?.cancel?.();
    rendu = p.render({ canvasContext: ctx, viewport: vp });
    try { await rendu.promise; } catch { return; } // annulé par un rendu plus récent
    if (fini || n !== page) return;
    canvas ? canvas.replaceWith(c) : feuille.prepend(c);
    canvas = c;
  };

  const sauver = () => {
    if (!encre) return;
    const d = encre.donnees();
    if (d.o.length) annot[page] = d; else delete annot[page];
    clearTimeout(minuterieSauve);
    minuterieSauve = setTimeout(() => res.ecrireAnnotations(f.id, annot).catch(() => {}), 400);
  };

  const majPages = () => {
    $(".dc-pages").hidden = nb < 2;
    $(".dc-num").textContent = `${page} / ${nb}`;
    $("[data-a=prec]").disabled = page <= 1; $("[data-a=suiv]").disabled = page >= nb;
  };
  const allerA = async (n) => {
    n = Math.max(1, Math.min(nb, n));
    if (n === page && canvas) return;
    if (encre) { sauver(); }
    page = n; majPages(); surPage?.(page);
    if (pdf) {
      const v = (await pdf.getPage(n)).getViewport({ scale: 1 });
      if (fini || n !== page) return;
      natW = v.width; natH = v.height; placer(); clearTimeout(minuterieRendu); dessinerPdf();
    }
    encre?.charger(annot[page] ?? null);
  };

  const majEcrire = () => {
    if (!encre) return;
    encre.activer(ecrire);
    $("[data-a=ecrire]")?.classList.toggle("on", ecrire);
    $(".dc-outils").hidden = !ecrire;
    requestAnimationFrame(placer);
  };
  const installerEncre = () => {
    encre = creerEncre(feuille, { onChange: sauver });
    encre.charger(annot[page] ?? null);
    barre = barreEncre(encre);
    $(".dc-outils").appendChild(barre);
    majEcrire();
  };

  // Clavier et télécommandes de présentation (qui envoient Page suivante / précédente).
  const clavier = (e) => {
    if (fini || !hote.isConnected || nb < 2) return;
    if (e.target.closest?.("input, textarea, select, [contenteditable=true], .encre-texte")) return;
    if (["ArrowRight", "PageDown"].includes(e.key) || (e.key === " " && !ecrire)) { e.preventDefault(); allerA(page + 1); }
    if (["ArrowLeft", "PageUp"].includes(e.key)) { e.preventDefault(); allerA(page - 1); }
  };
  document.addEventListener("keydown", clavier);

  hote.querySelector(".dc-haut").addEventListener("click", (e) => {
    const a = e.target.closest("button")?.dataset.a;
    if (a === "prec") allerA(page - 1);
    if (a === "suiv") allerA(page + 1);
    if (a === "ecrire") { ecrire = !ecrire; majEcrire(); }
    if (a === "liste") retour?.();
    if (a === "preparer") preparer?.(f, e.target.closest("button"));
    if (a === "copie") basculerCopie();
  });

  (async () => {
    if (encrable) annot = await res.lireAnnotations(f.id);
    if (fini) return;
    if (g === "image") {
      url = URL.createObjectURL(f.blob);
      const img = new Image(); img.className = "dc-rendu"; img.alt = f.nom; img.draggable = false;
      img.onload = () => { if (fini) return; natW = img.naturalWidth; natH = img.naturalHeight; message(""); feuille.prepend(img); placer(); installerEncre(); };
      img.onerror = () => message("Cette image ne s'ouvre pas sur ce navigateur.");
      img.src = url;
    } else if (g === "pdf") {
      try {
        const pdfjs = await chargerPdfjs();
        pdf = await pdfjs.getDocument({ data: new Uint8Array(await f.blob.arrayBuffer()) }).promise;
      } catch (e) {
        if (fini) return;
        console.warn("PDF", e);
        // Secours : le lecteur PDF du navigateur (sans encre attachée aux pages).
        url = URL.createObjectURL(f.blob);
        feuille.remove(); $(".dc-ecrire")?.remove();
        scene.insertAdjacentHTML("afterbegin", `<iframe class="dc-iframe" src="${url}#view=Fit" title="${escD(f.nom)}"></iframe>`);
        message(/password/i.test(e?.name + e?.message) ? "Ce PDF est protégé par un mot de passe." : "");
        return;
      }
      if (fini) { pdf.destroy(); return; }
      nb = pdf.numPages; message("");
      page = Math.max(1, Math.min(nb, page0));
      const v = (await pdf.getPage(page)).getViewport({ scale: 1 });
      if (fini) return;
      natW = v.width; natH = v.height; majPages(); placer(); dessinerPdf(); installerEncre();
    } else if (g === "video") {
      // v0.268 : lecteur maison (js/cinema.js) : plein écran avec Écrire et les outils de classe.
      url = URL.createObjectURL(f.blob);
      feuille.remove(); message(""); scene.classList.add("dc-cine");
      finLecteur = lecteurVideo(scene, { url, nom: f.nom });
    } else if (g === "audio") {
      url = URL.createObjectURL(f.blob);
      feuille.remove(); message("");
      scene.insertAdjacentHTML("afterbegin", `<div class="dc-audio"><span class="rs-ico big">${picto("music")}</span><audio src="${url}" controls></audio></div>`);
    } else if (g === "youtube") {
      feuille.remove(); scene.classList.add("dc-cine");
      finLecteur = lecteurVideo(scene, { youtube: lecteurYoutube(f, { nosControles: true }) });
      message(navigator.onLine ? "" : "Pas de connexion internet : la vidéo ne peut pas se charger.");
    } else if (g === "site") {
      feuille.remove();
      // v0.264 : sans connexion, la copie hors ligne s'affiche à la place du site.
      if (!navigator.onLine && f.copie?.html) return montrerSite(true);
      montrerSite(false);
      if (copier && !f.copie?.html && navigator.onLine) copier(f, false).then((c) => { if (c && !fini) { f.copie = c; majCopie(); } });
    } else message("Ce type de fichier ne s'affiche pas au tableau. Enregistre-le en PDF pour le projeter.");
  })();

  // ----- site : la page en direct (cadre) ou sa copie hors ligne (v0.264) -----
  function montrerSite(copie) {
    surCopie = copie;
    scene.querySelector(".dc-site, .dc-copie")?.remove();
    if (copie) {
      message("");
      scene.insertAdjacentHTML("afterbegin", `<div class="dc-copie"><article class="dc-copie-doc">${f.copie.html}</article></div>`);
    } else {
      message(navigator.onLine ? "" : `Pas de connexion internet : le site ne peut pas se charger.${copier ? " Il n'a pas de copie hors ligne sur cet appareil." : ""}`);
      // Bac à sable : le site ne peut pas toucher à BagaSchool (autre origine) ni naviguer la page de l'app.
      scene.insertAdjacentHTML("afterbegin", `<iframe class="dc-site" src="${escD(f.lien)}" title="${escD(f.nom)}" sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-presentation" referrerpolicy="no-referrer" allow="fullscreen; autoplay"></iframe>`);
    }
    majCopie();
  }
  function majCopie() {
    const b = $(".dc-copie-btn"); if (!b) return;
    const a = f.copie?.html;
    b.hidden = !a && !navigator.onLine;
    b.disabled = copieEnCours; b.classList.toggle("dc-attente", copieEnCours);
    const le = a ? new Date(f.copie.le).toLocaleDateString("fr-FR", { day: "numeric", month: "long" }) : "";
    b.innerHTML = copieEnCours ? `${picto("download")}<span>Copie…</span>`
      : surCopie ? `${picto("globe")}<span>Site en direct</span>`
      : a ? `${picto("archive")}<span>Copie hors ligne</span>` : `${picto("download")}<span>Garder hors ligne</span>`;
    b.title = surCopie ? "Revenir au site en direct" : a ? `Afficher la copie gardée sur l'appareil (${le}), même sans internet` : "Garder une copie de la page (texte et images) sur l'appareil, pour l'afficher sans internet";
  }
  async function basculerCopie() {
    if (surCopie) return montrerSite(false);
    if (f.copie?.html) return montrerSite(true);
    copieEnCours = true; majCopie();
    const c = await copier(f, true).catch(() => null);
    copieEnCours = false;
    if (fini) return;
    if (c) { f.copie = c; montrerSite(true); } else majCopie();
  }

  return () => {
    fini = true;
    if (encre) { const d = encre.donnees(); if (d.o.length) annot[page] = d; else delete annot[page]; clearTimeout(minuterieSauve); res.ecrireAnnotations(f.id, annot).catch(() => {}); }
    clearTimeout(minuterieRendu); ro.disconnect(); document.removeEventListener("keydown", clavier);
    rendu?.cancel?.(); barre?.detruire(); encre?.detruire(); pdf?.destroy(); finLecteur?.();
    if (url) setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
}

// ---------- l'outil : choisir un document, puis le projeter ----------
// opts.mode "pause" (outil Pause active, v0.257) : seulement les vidéos (fichiers et liens YouTube), toutes catégories
// sauf Privé ; ce qu'on ajoute d'ici va dans le dossier « Pauses actives » de Mes documents.
// ctx.preparerSite (app.js) : « Présenter aux élèves » d'un site.
export const projeterDocument = (el, ctx) => monterDocuments(el, ctx, {});
export const pauseActive = (el, ctx) => monterDocuments(el, ctx, { mode: "pause" });
const VIDEOS = new Set(["video", "youtube"]);
function monterDocuments(el, ctx = {}, { mode = "" } = {}) {
  const pause = mode === "pause", cleDernier = pause ? CLE_DERNIER + "-pause" : CLE_DERNIER;
  let fin = null, onglet = "projeter", urls = [], fini = false;
  // v0.264 : dans Mon tableau, le document ouvert est gardé avec le tableau (ctx.retenir) et rouvert avec lui.
  let retenu = ctx?.depart?.document ? JSON.stringify(ctx.depart) : "";
  const retenir = (v, dit) => { const k = v ? JSON.stringify(v) : ""; if (fini || k === retenu) return; retenu = k; ctx?.retenir?.(v, dit); };
  const liberer = () => { fin?.(); fin = null; urls.forEach((u) => URL.revokeObjectURL(u)); urls = []; };
  const garde = (f) => res.projetable(f) && (pause ? VIDEOS.has(res.genre(f)) : AFFICHABLES.has(res.genre(f)));

  // v0.84 : une numérisation (document refait) s'affiche en lecture, comme une feuille.
  const ouvrirNum = async (id) => {
    const num = await import("./numeriser.js");
    const d = await num.lire(id).catch(() => null);
    if (fini) return;
    if (!d || !res.projetable(d)) return liste();
    liberer();
    retenir({ document: id }, `Document « ${d.titre || "Sans titre"} »`);
    // v0.263 : une présentation préparée par Turing s'affiche en diaporama.
    if (d.presentation) { const { presenter } = await import("./presenter.js"); if (fini) return; fin = presenter(el, d, { retour: liste }); return; }
    el.innerHTML = `<div class="dc-num"><div class="dc-num-tete"><button type="button" class="ghost" data-retour aria-label="Retour à la liste">${picto("arrow-left")}</button><b>${escD(d.titre || "Sans titre")}</b></div>
      <div class="dc-num-corps"><div class="sc-feuille"><div class="sc-doc" style="${num.styleDoc(d)}">${d.html || ""}</div></div></div></div>`;
    el.querySelector("[data-retour]").onclick = () => liste();
  };
  const ouvrir = async (id, page = 1) => {
    const f = await res.lire(id).catch(() => null);
    if (!f && !fini && !pause) return ouvrirNum(id);
    if (fini) return;
    if (!f || !garde(f)) { localStorage.removeItem(cleDernier); return liste(); }
    liberer();
    localStorage.setItem(cleDernier, JSON.stringify({ id, page }));
    const dit = `Document « ${f.nom} »`;
    retenir({ document: id, ...(page > 1 ? { page } : {}) }, dit);
    fin = visionneuse(el, f, { retour: liste, page, surPage: (p) => { localStorage.setItem(cleDernier, JSON.stringify({ id, page: p })); retenir({ document: id, ...(p > 1 ? { page: p } : {}) }, dit); },
      preparer: ctx?.preparerSite ? (doc, bouton) => ctx.preparerSite(doc, bouton, (idNum) => ouvrirNum(idNum)) : null, copier: ctx?.copierSite ?? null });
  };

  const liste = async () => {
    liberer();
    retenir(null);
    let tous = [];
    try {
      tous = (await res.lister()).filter(garde);
      if (!pause) {
        const nums = await (await import("./numeriser.js")).lister().catch(() => []);
        tous = [...tous, ...nums.filter(res.projetable).map((n) => ({ ...n, _num: true, nom: n.titre || "Sans titre" }))];
      }
    }
    catch (e) { el.innerHTML = `<p class="err">Impossible d'ouvrir le stockage des fichiers sur ce navigateur (${escD(e?.message || e)}).</p>`; return; }
    if (fini) return;
    const par = (k) => tous.filter((f) => res.dans(f, k));
    if (!pause && !par(onglet).length && par(onglet === "projeter" ? "cours" : "projeter").length) onglet = onglet === "projeter" ? "cours" : "projeter";
    const vus = pause ? tous : par(onglet);
    let dernier = null;
    try { dernier = JSON.parse(localStorage.getItem(cleDernier) || "null"); } catch {}
    const reprendre = dernier && tous.find((f) => f.id === dernier.id);
    const vignette = (f) => {
      const g = res.genre(f);
      if (g === "image") { const u = URL.createObjectURL(f.blob); urls.push(u); return `<img src="${u}" alt="" loading="lazy" draggable="false">`; }
      if (g === "youtube") return `<img src="${res.vignetteYoutube(f)}" alt="" loading="lazy" draggable="false">`;
      if (f._num) return f.vignette ? `<img src="${f.vignette}" alt="" draggable="false">` : `<span class="rs-ico">${picto("scan-text")}</span>`;
      if (g === "pdf" && vignettesPdf.has(f.id)) return `<img src="${vignettesPdf.get(f.id)}" alt="" draggable="false">`;
      return `<span class="rs-ico">${res.ICONES[g]}</span>`;
    };
    const ajout = pause
      ? `<span class="colle"><button type="button" class="btn primary" data-lien title="Ajouter une vidéo YouTube">${picto("monitor-play")} Lien YouTube</button><label class="btn primary dc-import" title="Ajouter une vidéo de cet appareil">${picto("upload")} Vidéo<input type="file" multiple hidden accept="video/*"></label></span>`
      : `<span class="colle"><label class="btn primary dc-import">${picto("upload")} Importer<input type="file" multiple hidden accept=".pdf,image/*,video/*,audio/*"></label><button type="button" class="btn primary" data-lien title="Ajouter un lien : vidéo YouTube, site web">${picto("link")} Lien</button></span>`;
    el.innerHTML = `
      <div class="dc-liste${pause ? " dc-pause" : ""}">
        <div class="dc-tete">
          ${pause ? "" : `<div class="seg">${res.RANGEMENTS.filter(([k]) => k !== "prive").map(([k, nom, ic]) => `<button data-onglet="${k}" class="${onglet === k ? "on" : ""}">${ic} ${nom}</button>`).join("")}</div>`}
          <span class="grow"></span>
          ${reprendre ? `<button class="ghost" data-reprendre title="Reprendre « ${escD(reprendre.nom)} »">${picto("rotate-ccw")} Reprendre</button>` : ""}
          ${pause && vus.length > 1 ? `<button class="ghost" data-hasard title="Une vidéo au hasard">${picto("shuffle")} Au hasard</button>` : ""}
          ${ajout}
        </div>
        ${vus.length ? `<div class="dc-grille">${vus.map((f) => `
          <button class="dc-carte" data-id="${f.id}" title="${escD(f.nom)}"><span class="dc-vig" data-genre="${res.genre(f)}">${vignette(f)}</span><span class="dc-titre">${escD(f.nom)}</span></button>`).join("")}</div>`
        : `<div class="empty"><span>${picto(pause ? "monitor-play" : "presentation")}</span><p>${pause ? "Ajoute une vidéo de pause active : un lien YouTube ou une vidéo de cet appareil." : "Aucun document à afficher"}</p></div>`}
      </div>`;
    // Vignettes des PDF, une par une, sans bloquer l'affichage.
    (async () => {
      for (const f of vus.filter((x) => res.genre(x) === "pdf" && !vignettesPdf.has(x.id))) {
        if (fini || !el.isConnected) return;
        try {
          const u = await vignettePdf(f);
          const span = el.querySelector(`.dc-carte[data-id="${f.id}"] .dc-vig`);
          if (span) span.innerHTML = `<img src="${u}" alt="" draggable="false">`;
        } catch { /* reste l'icône */ }
      }
    })();
  };
  const dest = () => (pause ? { dossier: "Pauses actives", cats: ["projeter"] } : { cats: [onglet] });

  el.addEventListener("click", (e) => {
    if (!el.querySelector(".dc-liste")) return;
    const t = e.target.closest("button"); if (!t || t.closest(".dc-lien-pop")) return;
    if (t.dataset.onglet) { onglet = t.dataset.onglet; liste(); }
    if (t.dataset.id) ouvrir(t.dataset.id);
    if (t.hasAttribute("data-reprendre")) { try { const d = JSON.parse(localStorage.getItem(cleDernier)); ouvrir(d.id, d.page || 1); } catch {} }
    if (t.hasAttribute("data-hasard")) { const c = [...el.querySelectorAll(".dc-carte")]; if (c.length) ouvrir(c[Math.floor(Math.random() * c.length)].dataset.id); }
    if (t.hasAttribute("data-lien")) demanderLien(el.querySelector(".dc-liste"), { youtube: pause, ok: async (l) => {
      const f = nouveauLien(l, dest());
      try { await res.enregistrer(f); } catch (err) { alert(`Le lien n'a pas pu être enregistré (${err?.message || err}).`); return; }
      if (!fini) ouvrir(f.id);
    } });
  });
  el.addEventListener("change", async (e) => {
    const input = e.target.closest(".dc-import input"); if (!input) return;
    const files = [...input.files]; let premier = null;
    for (const file of files) {
      const f = { id: uidD(), nom: file.name, type: file.type, taille: file.size, dossier: "", ajoute: new Date().toISOString(), blob: file, ...dest() };
      try { await res.enregistrer(f); premier ??= f.id; }
      catch (err) { alert(`« ${file.name} » n'a pas pu être enregistré (${/quota/i.test(err?.name + err?.message) ? "plus assez de place sur l'appareil" : err?.message || err}).`); }
    }
    if (fini) return;
    // Un seul fichier : on l'ouvre tout de suite ; plusieurs : on revient à la liste.
    if (files.length === 1 && premier) ouvrir(premier); else liste();
  });

  // v0.262 : ouvert par Turing (ou un tableau réglé) sur un document précis
  if (ctx?.depart?.document) ouvrir(String(ctx.depart.document), Number(ctx.depart.page) || 1); else liste();
  return () => { fini = true; liberer(); };
}
