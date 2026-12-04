// Boîte à outils partagée des activités « À découvrir » (géographie, histoire, sciences, arts).
// Chaque activité : { id, nom, icone, couleur, desc, niveaux:["CE2","CM1"], theme, mount(el, ctx) -> cleanup? }
// Aucun module ne doit toucher au DOM hors de `el` (sauf le fantôme de glisser-déposer, retiré au cleanup).

import { fete } from "../anim.js";
import { picto } from "../pictos.js";

export const NIVEAUX = ["CP", "CE1", "CE2", "CM1", "CM2"];
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const rad = (d) => (d * Math.PI) / 180;

// "CE2 → CM2" pour une liste de niveaux.
export function plageNiveaux(niv) {
  const idx = niv.map((n) => NIVEAUX.indexOf(n)).filter((i) => i >= 0).sort((a, b) => a - b);
  if (!idx.length) return "";
  return idx.length === 1 ? NIVEAUX[idx[0]] : `${NIVEAUX[idx[0]]} → ${NIVEAUX[idx[idx.length - 1]]}`;
}

// Sélecteur de niveau (boutons segmentés). `dispo` = niveaux proposés, `cur` = niveau actif.
// Clic : bouton [data-niv]. Le module écoute lui-même et appelle setNiveau.
export function niveauxHTML(dispo, cur) {
  return `<div class="seg dk-niv" role="group" aria-label="Niveau">${dispo.map((n) => `<button data-niv="${n}" class="${n === cur ? "on" : ""}">${n}</button>`).join("")}</div>`;
}
// Mémorise le dernier niveau choisi pour une activité (localStorage, pas de données élèves).
export function niveauMemo(id, dispo, defaut) {
  const k = `bagaschool-dk-niv-${id}`;
  let v = localStorage.getItem(k);
  if (!dispo.includes(v)) v = defaut ?? dispo[0];
  return { get: () => v, set: (n) => { v = n; localStorage.setItem(k, n); } };
}

export const scoreHTML = (ok, total) => `<p class="score">Score : <b>${ok}</b> / ${total}</p>`;

// Petite fête à l'écran quand tout est juste (confettis discrets, respecte le réglage des animations).
export function bravo(el, texte = "Bravo !") {
  fete();
  const b = document.createElement("div");
  b.className = "dk-bravo"; b.innerHTML = `${picto("party-popper")} ${texte}`;
  el.appendChild(b);
  setTimeout(() => b.remove(), 1800);
}

// Glisser-déposer d'étiquettes vers des cibles, au doigt ou à la souris (pointer events).
// - étiquettes : éléments [data-etq] dans `root` (n'importe quel élément HTML, ex. <button class="etq">)
// - cibles : éléments [data-cible] (HTML ou SVG) ; on dépose sur la cible sous le doigt,
//   ou sur la cible la plus proche dans un rayon `aimant` px (utile pour les petits points d'une carte).
// - le toucher-toucher reste possible : onTap(etqEl) puis clic sur une cible (le module gère).
// Retourne une fonction de nettoyage.
export function dragEtiquettes(root, { onPose, aimant = 0, cibles = "[data-cible]" }) {
  let drag = null;
  const plusProche = (x, y) => {
    const sous = document.elementFromPoint(x, y)?.closest?.(cibles);
    if (sous && root.contains(sous)) return sous;
    if (!aimant) return null;
    let best = null, bd = aimant;
    root.querySelectorAll(cibles).forEach((c) => {
      const r = c.getBoundingClientRect(); if (!r.width && !r.height) return;
      const d = Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2));
      if (d < bd) { bd = d; best = c; }
    });
    return best;
  };
  let survol = null;
  const marquer = (c) => { if (survol === c) return; survol?.classList.remove("dk-survol"); survol = c; c?.classList.add("dk-survol"); };
  const down = (e) => {
    const b = e.target.closest?.("[data-etq]"); if (!b || !root.contains(b) || b.disabled) return;
    drag = { el: b, x: e.clientX, y: e.clientY, ghost: null };
  };
  const move = (e) => {
    if (!drag) return;
    if (!drag.ghost && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 8) {
      drag.ghost = drag.el.cloneNode(true);
      drag.ghost.classList.add("dk-ghost"); drag.ghost.removeAttribute("data-etq");
      // même taille à l'écran que l'étiquette prise (sa police vient de la fiche, et l'outil peut être zoomé)
      const cs = getComputedStyle(drag.el), r = drag.el.getBoundingClientRect(), z = drag.el.offsetWidth ? r.width / drag.el.offsetWidth : 1;
      Object.assign(drag.ghost.style, { fontSize: parseFloat(cs.fontSize) * z + "px", padding: cs.padding.split(" ").map((v) => parseFloat(v) * z + "px").join(" "), borderRadius: parseFloat(cs.borderTopLeftRadius) * z + "px" });
      document.body.appendChild(drag.ghost); drag.el.classList.add("dk-pris");
    }
    if (drag.ghost) {
      e.preventDefault();
      drag.ghost.style.left = e.clientX + "px"; drag.ghost.style.top = e.clientY + "px";
      drag.ghost.style.visibility = "hidden"; marquer(plusProche(e.clientX, e.clientY)); drag.ghost.style.visibility = "";
    }
  };
  const up = (e) => {
    if (!drag) return;
    const d = drag; drag = null; marquer(null);
    if (!d.ghost) return;
    d.ghost.remove(); d.el.classList.remove("dk-pris");
    const c = plusProche(e.clientX, e.clientY);
    root._dkDragFini = true; setTimeout(() => { root._dkDragFini = false; }, 0);
    if (c) onPose(d.el, c, e);
  };
  root.addEventListener("pointerdown", down);
  window.addEventListener("pointermove", move, { passive: false });
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", up);
  return () => {
    root.removeEventListener("pointerdown", down);
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", up);
    drag?.ghost?.remove();
  };
}
// À appeler au début d'un gestionnaire onclick : vrai si ce clic suit un glisser-déposer (à ignorer).
export const clicApresDrag = (root) => { if (root._dkDragFini) { root._dkDragFini = false; return true; } return false; };

// Zoom et déplacement d'un <svg> (molette, pincement à deux doigts, boutons + / − / vue entière).
// Le viewBox initial est la vue « tout ». Un glisser à un doigt sur le fond déplace la carte
// seulement quand on est zoomé (sinon le doigt reste libre pour toucher les zones).
// libre() (option) : la partie du <svg> que rien ne couvre, en px relatifs au <svg> → {x, y, w, h}. La vue y est
// cadrée ; le reste du <svg> montre la carte qui continue sous la barre et la fiche (plein cadre, v0.86).
// Retourne { cleanup, reset, boutonsHTML, lier(conteneur), aller(cadre), vue(), maj(), panFini() }.
export function zoomSVG(svg, { max = 8, onChange, libre } = {}) {
  const vb0 = svg.viewBox.baseVal; const base = [vb0.x, vb0.y, vb0.width, vb0.height];
  let v = [...base];
  // vue v (unités de la carte) → viewBox du <svg> entier : v tient dans la zone libre, centrée, proportions gardées
  let m = { s: 1, ox: 0, oy: 0 };
  const appliquer = () => {
    const r = svg.getBoundingClientRect();
    if (!r.width || !r.height) { svg.setAttribute("viewBox", v.map((n) => n.toFixed(2)).join(" ")); onChange?.(); return; }
    const L = libre?.() ?? { x: 0, y: 0, w: r.width, h: r.height };
    const fw = Math.max(40, L.w), fh = Math.max(40, L.h);
    const s = Math.max(v[2] / fw, v[3] / fh);
    const ox = v[0] - (L.x + (fw - v[2] / s) / 2) * s, oy = v[1] - (L.y + (fh - v[3] / s) / 2) * s;
    m = { s, ox, oy };
    svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
    svg.setAttribute("viewBox", [ox, oy, r.width * s, r.height * s].map((n) => n.toFixed(2)).join(" "));
    onChange?.();
  };
  const borner = () => {
    v[2] = Math.min(base[2], Math.max(base[2] / max, v[2])); v[3] = v[2] * (base[3] / base[2]);
    v[0] = Math.min(base[0] + base[2] - v[2], Math.max(base[0], v[0]));
    v[1] = Math.min(base[1] + base[3] - v[3], Math.max(base[1], v[1]));
  };
  const versSVG = (cx, cy) => { const r = svg.getBoundingClientRect(); return [m.ox + (cx - r.left) * m.s, m.oy + (cy - r.top) * m.s]; };
  const zoomer = (k, cx, cy) => {
    const [px, py] = cx == null ? [v[0] + v[2] / 2, v[1] + v[3] / 2] : versSVG(cx, cy);
    const w = v[2] / k; const kk = v[2] / Math.min(base[2], Math.max(base[2] / max, w));
    v[0] = px - (px - v[0]) / kk; v[1] = py - (py - v[1]) / kk; v[2] /= kk; v[3] = v[2] * (base[3] / base[2]);
    borner(); appliquer();
  };
  const wheel = (e) => { e.preventDefault(); zoomer(e.deltaY < 0 ? 1.2 : 1 / 1.2, e.clientX, e.clientY); };
  const pts = new Map(); let pan = null, pinch = null;
  const down = (e) => {
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]) }; pan = null; }
    else if (pts.size === 1 && v[2] < base[2] - 0.01 && !e.target.closest("[data-etq]")) pan = { x: e.clientX, y: e.clientY, v: [...v], moved: false };
  };
  const move = (e) => {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pinch && pts.size === 2) {
      const [a, b] = [...pts.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (d > 0 && pinch.d > 0) zoomer(d / pinch.d, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); pinch.d = d; e.preventDefault();
    } else if (pan) {
      const dx = e.clientX - pan.x, dy = e.clientY - pan.y;
      if (Math.hypot(dx, dy) > 6) pan.moved = true;
      if (pan.moved) { v[0] = pan.v[0] - dx * m.s; v[1] = pan.v[1] - dy * m.s; borner(); appliquer(); }
    }
  };
  const up = (e) => {
    pts.delete(e.pointerId);
    if (pan?.moved) { svg._dkPanFini = true; setTimeout(() => { svg._dkPanFini = false; }, 0); }
    if (pts.size < 2) pinch = null; if (!pts.size) pan = null;
  };
  svg.addEventListener("wheel", wheel, { passive: false });
  svg.addEventListener("pointerdown", down); svg.addEventListener("pointermove", move);
  svg.addEventListener("pointerup", up); svg.addEventListener("pointercancel", up);
  svg.style.touchAction = "none";
  // la taille du <svg> ou la place libre change (fenêtre, fiche repliée, zone de Mon tableau) : on recadre
  const ro = new ResizeObserver(() => appliquer()); ro.observe(svg);
  const reset = () => { v = [...base]; appliquer(); };
  const boutonsHTML = `<div class="dk-zoom"><button data-zoom="in" aria-label="Zoomer" title="Zoomer">${picto("plus")}</button><button data-zoom="out" aria-label="Dézoomer" title="Dézoomer">${picto("minus")}</button><button data-zoom="reset" aria-label="Vue entière" title="Vue entière">${picto("rotate-ccw")}</button></div>`;
  const clic = (e) => { const b = e.target.closest?.("[data-zoom]"); if (!b) return; e.stopPropagation(); b.dataset.zoom === "in" ? zoomer(1.5) : b.dataset.zoom === "out" ? zoomer(1 / 1.5) : reset(); };
  let hote = null;
  appliquer();
  return {
    reset, boutonsHTML, maj: appliquer,
    lier(conteneur) { hote = conteneur; conteneur.addEventListener("click", clic, true); },
    // vrai si le clic qui arrive termine un déplacement de la carte (à ignorer)
    panFini: () => !!svg._dkPanFini,
    vue: () => [...v],
    // cadre [x, y, largeur, hauteur] (coordonnées de la carte), en gardant les proportions de la carte
    aller(c) {
      if (!c) return reset();
      const k = base[3] / base[2]; let [x, y, w, h] = c;
      if (h > w * k) { const w2 = h / k; x -= (w2 - w) / 2; w = w2; } else { const h2 = w * k; y -= (h2 - h) / 2; h = h2; }
      v = [x, y, w, h]; borner(); appliquer();
    },
    cleanup() { ro.disconnect(); svg.removeEventListener("wheel", wheel); hote?.removeEventListener("click", clic, true); },
  };
}

// ---------- Plein cadre (v0.86) ----------
// Règle de Kiara (2026-12-04) : une carte ou une scène qui a besoin de place remplit tout l'outil ; la barre
// d'outils, la fiche, le zoom, la légende et le crédit flottent par-dessus, comme les boutons + / −.
// HTML attendu (styles : css/decouvrir.css « Plein cadre ») :
//   <div class="cadre"> <div class="tool-top">…</div>
//     <div class="explore"><div class="explore-main"><svg|canvas class="cadre-fond">…</svg> légende, zoom…</div>
//       <aside class="explore-card">…</aside></div> </div>
// Pas de crédit à l'écran (Kiara, 2026-12-04 : inutile sur ce qu'on projette en classe) : les crédits sont sur la page Crédits.
// cadreFiche(el, id) : bouton qui replie / déplie la fiche (choix mémorisé par outil).
// À rappeler après chaque innerHTML qui recrée le cadre. Retourne le nettoyage.
const CLE_REPLIE = "bagaschool-cadre-replie-";
export function cadreFiche(el, id, onChange) {
  const cadre = el.querySelector(".cadre"); if (!cadre) return () => {};
  const fiche = cadre.querySelector(".explore-card");
  let b = cadre.querySelector(":scope>.cadre-plier");
  if (!b && fiche) { b = document.createElement("button"); b.type = "button"; b.className = "cadre-plier"; cadre.appendChild(b); }
  const maj = () => {
    const rep = localStorage.getItem(CLE_REPLIE + id) === "1";
    cadre.classList.toggle("replie", rep);
    if (b) {
      b.setAttribute("aria-expanded", String(!rep));
      b.title = rep ? "Afficher la fiche" : "Replier la fiche";
      b.setAttribute("aria-label", b.title);
      b.innerHTML = rep ? `${picto("info")}<span>Fiche</span>` : `${picto("chevron-right")}`;
    }
  };
  const clic = (e) => {
    if (e.target.closest(".cadre-plier") === b && b) {
      localStorage.setItem(CLE_REPLIE + id, cadre.classList.contains("replie") ? "0" : "1");
      maj(); onChange?.(); return;
    }
  };
  cadre.addEventListener("click", clic);
  maj();
  return () => cadre.removeEventListener("click", clic);
}
// Partie du fond que rien ne couvre (barre en haut, fiche sur le côté ou en bas),
// en px relatifs au fond. Les cartes et les scènes s'y cadrent ; elles continuent dessous.
export function libre(fond) {
  const cadre = fond.closest(".cadre"), r = fond.getBoundingClientRect();
  const z = { x: 0, y: 0, w: r.width, h: r.height };
  if (!cadre || !r.width) return z;
  const marge = 8;
  let x0 = r.left + marge, x1 = r.right - marge, y0 = r.top + marge, y1 = r.bottom - marge;
  const vis = (n) => { if (!n) return null; const q = n.getBoundingClientRect(); return q.width && q.height ? q : null; };
  const haut = vis(cadre.querySelector(":scope>.tool-top"));
  const fiche = cadre.classList.contains("replie") ? null : vis(cadre.querySelector(".explore-card"));
  const plier = vis(cadre.querySelector(":scope>.cadre-plier"));
  if (haut) y0 = Math.max(y0, haut.bottom + marge);
  const cote = fiche || plier;
  if (cote) {
    // fiche à droite (large) ou en tiroir en bas (étroit)
    if (cote.left > r.left + r.width * 0.45) x1 = Math.min(x1, cote.left - marge);
    else if (fiche) y1 = Math.min(y1, fiche.top - marge);
  }
  if (x1 - x0 < 80) { x0 = r.left; x1 = r.right; }
  if (y1 - y0 < 80) { y0 = r.top; y1 = r.bottom; }
  return { x: x0 - r.left, y: y0 - r.top, w: x1 - x0, h: y1 - y0 };
}

// Chemin SVG d'un ensemble d'anneaux [[lon,lat],...] avec une projection (lon,lat) -> [x,y].
export const cheminAnneaux = (rings, P) => rings.map((r) => "M" + r.map((p) => P(p[0], p[1]).map((n) => n.toFixed(1)).join(",")).join("L") + "Z").join("");
export const cheminLignes = (lines, P) => lines.map((l) => "M" + l.map((p) => P(p[0], p[1]).map((n) => n.toFixed(1)).join(",")).join("L")).join("");
