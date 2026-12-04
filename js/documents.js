// « Projeter un document » (v0.62) : affiche au tableau un PDF ou une image de Mes documents, page par page,
// et on écrit ou dessine par-dessus (même encre que le cahier et l'ardoise, js/encre.js).
// - Seules les catégories « À projeter » et « Cours » sont proposées : un document « Privé » n'apparaît jamais ici.
// - Le PDF est dessiné par pdf.js (js/vendor/pdfjs, chargé à la première ouverture) : la page tient dans
//   la zone, quelle que soit sa taille (outil seul, zone de Mon tableau, plein écran).
// - L'encre est posée sur la page elle-même (unités de page) : elle reste à sa place si la zone change de taille.
//   Une encre par page, gardée sur l'appareil avec le fichier (ressources.js, store annotations).
// - Pages : boutons ‹ ›, flèches du clavier, Page précédente / suivante (télécommandes de présentation).
import * as res from "./ressources.js";
import { creerEncre, barreEncre } from "./encre.js";
import { picto } from "./pictos.js";

const escD = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const uidD = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const CLE_DERNIER = "bagaschool-doc-dernier"; // { id, page } : « Reprendre » à la réouverture de l'outil
const AFFICHABLES = new Set(["pdf", "image", "video", "audio"]);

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
export function visionneuse(hote, f, { retour = null, page: page0 = 1, surPage = null } = {}) {
  const g = res.genre(f), encrable = g === "pdf" || g === "image";
  let fini = false, pdf = null, nb = 1, page = page0, url = null, encre = null, barre = null, ecrire = true;
  let annot = {}, minuterieSauve = 0, minuterieRendu = 0, rendu = null, natW = 0, natH = 0;
  hote.innerHTML = `
    <div class="dc">
      <div class="dc-haut">
        ${retour ? `<button class="dc-btn" data-a="liste" title="Choisir un autre document">${picto("folder-open")}<span>Documents</span></button>` : ""}
        <b class="dc-nom" title="${escD(f.nom)}">${escD(f.nom)}</b>
        <span class="dc-pages" hidden><button class="dc-btn" data-a="prec" aria-label="Page précédente" title="Page précédente">${picto("chevron-left")}</button><span class="dc-num"></span><button class="dc-btn" data-a="suiv" aria-label="Page suivante" title="Page suivante">${picto("chevron-right")}</button></span>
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
    } else if (g === "video" || g === "audio") {
      url = URL.createObjectURL(f.blob);
      feuille.remove(); message("");
      scene.insertAdjacentHTML("afterbegin", g === "video" ? `<video class="dc-video" src="${url}" controls playsinline></video>` : `<div class="dc-audio"><span class="rs-ico big">${picto("music")}</span><audio src="${url}" controls></audio></div>`);
    } else message("Ce type de fichier ne s'affiche pas au tableau. Enregistre-le en PDF pour le projeter.");
  })();

  return () => {
    fini = true;
    if (encre) { const d = encre.donnees(); if (d.o.length) annot[page] = d; else delete annot[page]; clearTimeout(minuterieSauve); res.ecrireAnnotations(f.id, annot).catch(() => {}); }
    clearTimeout(minuterieRendu); ro.disconnect(); document.removeEventListener("keydown", clavier);
    rendu?.cancel?.(); barre?.detruire(); encre?.detruire(); pdf?.destroy();
    if (url) setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
}

// ---------- l'outil : choisir un document, puis le projeter ----------
export function projeterDocument(el) {
  let fin = null, onglet = "projeter", urls = [], fini = false;
  const liberer = () => { fin?.(); fin = null; urls.forEach((u) => URL.revokeObjectURL(u)); urls = []; };

  // v0.84 : une numérisation (document refait) s'affiche en lecture, comme une feuille.
  const ouvrirNum = async (id) => {
    const num = await import("./numeriser.js");
    const d = await num.lire(id).catch(() => null);
    if (fini) return;
    if (!d || !res.projetable(d)) return liste();
    liberer();
    el.innerHTML = `<div class="dc-num"><div class="dc-num-tete"><button type="button" class="ghost" data-retour aria-label="Retour à la liste">${picto("arrow-left")}</button><b>${escD(d.titre || "Sans titre")}</b></div>
      <div class="dc-num-corps"><div class="sc-feuille"><div class="sc-doc" style="${num.styleDoc(d)}">${d.html || ""}</div></div></div></div>`;
    el.querySelector("[data-retour]").onclick = () => liste();
  };
  const ouvrir = async (id, page = 1) => {
    const f = await res.lire(id).catch(() => null);
    if (!f && !fini) return ouvrirNum(id);
    if (fini) return;
    if (!f || !res.projetable(f)) { localStorage.removeItem(CLE_DERNIER); return liste(); }
    liberer();
    localStorage.setItem(CLE_DERNIER, JSON.stringify({ id, page }));
    fin = visionneuse(el, f, { retour: liste, page, surPage: (p) => localStorage.setItem(CLE_DERNIER, JSON.stringify({ id, page: p })) });
  };

  const liste = async () => {
    liberer();
    let tous = [];
    try {
      tous = (await res.lister()).filter((f) => res.projetable(f) && AFFICHABLES.has(res.genre(f)));
      const nums = await (await import("./numeriser.js")).lister().catch(() => []);
      tous = [...tous, ...nums.filter(res.projetable).map((n) => ({ ...n, _num: true, nom: n.titre || "Sans titre" }))];
    }
    catch (e) { el.innerHTML = `<p class="err">Impossible d'ouvrir le stockage des fichiers sur ce navigateur (${escD(e?.message || e)}).</p>`; return; }
    if (fini) return;
    const par = (k) => tous.filter((f) => res.dans(f, k));
    if (!par(onglet).length && par(onglet === "projeter" ? "cours" : "projeter").length) onglet = onglet === "projeter" ? "cours" : "projeter";
    const vus = par(onglet);
    let dernier = null;
    try { dernier = JSON.parse(localStorage.getItem(CLE_DERNIER) || "null"); } catch {}
    const reprendre = dernier && tous.find((f) => f.id === dernier.id);
    const vignette = (f) => {
      const g = res.genre(f);
      if (g === "image") { const u = URL.createObjectURL(f.blob); urls.push(u); return `<img src="${u}" alt="" loading="lazy" draggable="false">`; }
      if (f._num) return f.vignette ? `<img src="${f.vignette}" alt="" draggable="false">` : `<span class="rs-ico">${picto("scan-text")}</span>`;
      if (g === "pdf" && vignettesPdf.has(f.id)) return `<img src="${vignettesPdf.get(f.id)}" alt="" draggable="false">`;
      return `<span class="rs-ico">${res.ICONES[g]}</span>`;
    };
    el.innerHTML = `
      <div class="dc-liste">
        <div class="dc-tete">
          <div class="seg">${res.RANGEMENTS.filter(([k]) => k !== "prive").map(([k, nom, ic]) => `<button data-onglet="${k}" class="${onglet === k ? "on" : ""}">${ic} ${nom}</button>`).join("")}</div>
          <span class="grow"></span>
          ${reprendre ? `<button class="ghost" data-reprendre title="Reprendre « ${escD(reprendre.nom)} »">${picto("rotate-ccw")} Reprendre</button>` : ""}
          <label class="btn primary dc-import">${picto("upload")} Importer<input type="file" multiple hidden accept=".pdf,image/*,video/*,audio/*"></label>
        </div>
        ${vus.length ? `<div class="dc-grille">${vus.map((f) => `
          <button class="dc-carte" data-id="${f.id}" title="${escD(f.nom)}"><span class="dc-vig" data-genre="${res.genre(f)}">${vignette(f)}</span><span class="dc-titre">${escD(f.nom)}</span></button>`).join("")}</div>`
        : `<div class="empty"><span>${picto("presentation")}</span><p>Aucun document à afficher</p></div>`}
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

  el.addEventListener("click", (e) => {
    if (!el.querySelector(".dc-liste")) return;
    const t = e.target.closest("button"); if (!t) return;
    if (t.dataset.onglet) { onglet = t.dataset.onglet; liste(); }
    if (t.dataset.id) ouvrir(t.dataset.id);
    if (t.hasAttribute("data-reprendre")) { try { const d = JSON.parse(localStorage.getItem(CLE_DERNIER)); ouvrir(d.id, d.page || 1); } catch {} }
  });
  el.addEventListener("change", async (e) => {
    const input = e.target.closest(".dc-import input"); if (!input) return;
    const files = [...input.files]; let premier = null;
    for (const file of files) {
      const f = { id: uidD(), nom: file.name, type: file.type, taille: file.size, dossier: "", cats: [onglet], ajoute: new Date().toISOString(), blob: file };
      try { await res.enregistrer(f); premier ??= f.id; }
      catch (err) { alert(`« ${file.name} » n'a pas pu être enregistré (${/quota/i.test(err?.name + err?.message) ? "plus assez de place sur l'appareil" : err?.message || err}).`); }
    }
    if (fini) return;
    // Un seul fichier : on l'ouvre tout de suite ; plusieurs : on revient à la liste.
    if (files.length === 1 && premier) ouvrir(premier); else liste();
  });

  liste();
  return () => { fini = true; liberer(); };
}
