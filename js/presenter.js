// BagaSchool v0.263 : un document rédigé montré en diaporama au tableau (« Présenter aux élèves »).
// Une diapositive par partie : les parties sont séparées par un saut de page ([saut]) ; sans saut, une par titre « ## ».
// La diapositive est composée sur une scène fixe de 1600 × 900, agrandie pour remplir le tableau ; le texte rapetisse
// tout seul quand une diapositive est trop longue. Flèches, clavier (← → espace, Page préc./suiv.) et glisser au doigt.
import { picto } from "./pictos.js";
import { styleFeuille, propre } from "./redaction.js";

const W = 1600, H = 900, MARGE = 70, T_MAX = 52, T_MIN = 18;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// Découpe le HTML du document en diapositives (tableaux de HTML de blocs).
export function diapositives(html) {
  const d = document.createElement("div"); d.innerHTML = propre(html);
  const blocs = [...d.children];
  const vide = (L) => !L.some((h) => /<img|<table/.test(h) || h.replace(/<[^>]+>/g, "").trim());
  let out = [[]];
  for (const b of blocs) { if (b.matches("hr.sc-saut")) out.push([]); else out.at(-1).push(b.outerHTML); }
  out = out.filter((L) => !vide(L));
  if (out.length === 1) {
    const L = out[0], parts = [[]];
    for (const h of L) { if (/^<h2/.test(h) && parts.at(-1).length) parts.push([]); parts.at(-1).push(h); }
    out = parts.filter((x) => !vide(x));
  }
  return out.length ? out : [["<p></p>"]];
}

// hote : élément vide. opts.retour() : bouton « Documents » ; opts.page : diapositive de départ ; opts.surPage(n).
// opts.fin : HTML ajouté à droite de la barre (boutons de l'appelant). Renvoie une fonction de nettoyage.
export function presenter(hote, doc, { retour = null, page: page0 = 1, surPage = null, fin = "" } = {}) {
  const diapos = diapositives(doc.html);
  let page = Math.min(Math.max(1, page0 | 0), diapos.length), fini = false;
  hote.innerHTML = `
    <div class="dc pr">
      <div class="dc-haut">
        ${retour ? `<button class="dc-btn" data-a="liste" title="Choisir un autre document">${picto("folder-open")}<span>Documents</span></button>` : ""}
        <b class="dc-nom" title="${esc(doc.titre)}">${esc(doc.titre || "Présentation")}</b>
        <span class="dc-pages"${diapos.length > 1 ? "" : " hidden"}><button class="dc-btn" data-a="prec" aria-label="Diapositive précédente" title="Diapositive précédente (←)">${picto("chevron-left")}</button><span class="dc-num"></span><button class="dc-btn" data-a="suiv" aria-label="Diapositive suivante" title="Diapositive suivante (→)">${picto("chevron-right")}</button></span>
        ${fin}
      </div>
      <div class="dc-scene pr-scene"><div class="pr-cadre"><div class="pr-diapo rd-doc" style="${styleFeuille(doc.mise ?? {})}"></div></div>
        <button class="pr-cote pr-g" data-a="prec" aria-label="Diapositive précédente">${picto("chevron-left")}</button><button class="pr-cote pr-d" data-a="suiv" aria-label="Diapositive suivante">${picto("chevron-right")}</button></div>
    </div>`;
  const $ = (s) => hote.querySelector(s);
  const scene = $(".pr-scene"), cadre = $(".pr-cadre"), diapo = $(".pr-diapo");

  // Cadre 16:9 le plus grand qui tient dans la scène ; la diapositive (1600 × 900) y est mise à l'échelle.
  const placer = () => {
    if (fini) return;
    const w = scene.clientWidth - 16, h = scene.clientHeight - 16;
    if (w < 20 || h < 20) return;
    const k = Math.min(w / W, h / H);
    cadre.style.width = Math.floor(W * k) + "px"; cadre.style.height = Math.floor(H * k) + "px";
    diapo.style.transform = `scale(${k})`;
  };
  // Texte le plus grand possible sans dépasser : on part de T_MAX et on descend.
  const ajuster = () => {
    let t = T_MAX;
    diapo.style.setProperty("--pr-t", `${t}px`);
    while (t > T_MIN && diapo.scrollHeight > H + 1) { t -= 2; diapo.style.setProperty("--pr-t", `${t}px`); }
  };
  const montrer = () => {
    diapo.innerHTML = diapos[page - 1].join("");
    diapo.classList.toggle("pr-titre", page === 1 && /^<h1/.test(diapos[0][0] ?? ""));
    $(".dc-num").textContent = `${page} / ${diapos.length}`;
    hote.querySelectorAll('[data-a="prec"]').forEach((b) => { b.disabled = page <= 1; });
    hote.querySelectorAll('[data-a="suiv"]').forEach((b) => { b.disabled = page >= diapos.length; });
    ajuster();
    // Les images arrivent après : on réajuste quand elles sont chargées.
    diapo.querySelectorAll("img").forEach((im) => { if (!im.complete) im.addEventListener("load", ajuster, { once: true }); });
    surPage?.(page);
  };
  const aller = (n) => { const p = Math.min(Math.max(1, n), diapos.length); if (p !== page) { page = p; montrer(); } };

  hote.querySelector(".pr").addEventListener("click", (e) => {
    const b = e.target.closest("[data-a]"); if (!b || b.disabled) return;
    if (b.dataset.a === "prec") aller(page - 1);
    else if (b.dataset.a === "suiv") aller(page + 1);
    else if (b.dataset.a === "liste") retour?.();
  });
  const clavier = (e) => {
    if (!hote.isConnected || e.target.closest?.("input,textarea,select,[contenteditable]")) return;
    if (["ArrowRight", "PageDown", " "].includes(e.key)) { e.preventDefault(); aller(page + 1); }
    else if (["ArrowLeft", "PageUp"].includes(e.key)) { e.preventDefault(); aller(page - 1); }
    else if (e.key === "Home") aller(1);
    else if (e.key === "End") aller(diapos.length);
  };
  document.addEventListener("keydown", clavier);
  // Glisser au doigt sur la diapositive.
  let x0 = null;
  cadre.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") x0 = e.clientX; });
  cadre.addEventListener("pointerup", (e) => { if (x0 == null) return; const dx = e.clientX - x0; x0 = null; if (Math.abs(dx) > 60) aller(page + (dx < 0 ? 1 : -1)); });
  const ro = new ResizeObserver(placer); ro.observe(scene);
  placer(); montrer();
  return () => { fini = true; ro.disconnect(); document.removeEventListener("keydown", clavier); };
}
