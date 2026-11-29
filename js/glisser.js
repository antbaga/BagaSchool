// Glisser-déposer commun à tous les outils où l'on place des étiquettes (souris, doigt, stylet de TBI).
// Pointer events seulement : l'API HTML5 de drag and drop ne marche pas au doigt partout.
// Le « toucher l'étiquette, puis toucher la case » reste géré par chaque outil (son onclick) :
// ce module ne fait que le geste de glisser, puis appelle deposer().
//
//   const fin = glisser(el, {
//     source: ".etq",                  // éléments qu'on peut prendre
//     cible: "[data-slot],.banque",    // zones où l'on peut lâcher
//     deposer: (cle, cible, src) => {} // cible = null si lâché ailleurs ; l'outil redessine lui-même
//     cle: (src) => src.dataset.k,     // facultatif
//     actif: (src) => true,            // facultatif : refuser de prendre (mode solution…)
//     accepte: (src, cible) => true,   // facultatif : refuser une zone (pas de surbrillance, pas de dépôt)
//     appuiLong: 0,                    // ms : au doigt, il faut d'abord appuyer (pages qui défilent)
//   });
//   fin(); // au démontage de l'outil
//
// Au doigt, la page ne défile pas quand on part d'une étiquette : les sources ont touch-action:none
// (css/glisser.css). Avec appuiLong, la source garde le défilement et le geste démarre après l'appui.
import { moinsAnim, D, EASE } from "./anim.js";

const SEUIL = { mouse: 6, pen: 10, touch: 10 };
const BORD = 56; // px : près du bord de l'écran, la page défile pendant le glisser

export function glisser(el, { source, cible, deposer, cle = (b) => b.dataset.k, actif = () => true, accepte = () => true, appuiLong = 0 }) {
  let g = null; // geste en cours
  let survole = null, rafDefil = 0;

  const marquer = (c) => {
    if (c === survole) return;
    survole?.classList.remove("survol");
    survole = c; c?.classList.add("survol");
  };
  const cibleSous = (x, y) => {
    const c = document.elementFromPoint(x, y)?.closest(cible);
    return c && el.contains(c) && accepte(g.src, c) ? c : null;
  };
  const conteneurDefilant = () => {
    for (let n = el; n && n !== document.body; n = n.parentElement) {
      const o = getComputedStyle(n).overflowY;
      if ((o === "auto" || o === "scroll") && n.scrollHeight > n.clientHeight) return n;
    }
    return null;
  };
  const defiler = () => {
    rafDefil = 0;
    if (!g?.fant) return;
    const y = g.y, h = window.innerHeight;
    const v = y < BORD ? -(BORD - y) / 3 : y > h - BORD ? (y - (h - BORD)) / 3 : 0;
    if (!v) return;
    if (g.boite) g.boite.scrollTop += v; else window.scrollBy(0, v);
    marquer(cibleSous(g.x, g.y));
    rafDefil = requestAnimationFrame(defiler);
  };

  const demarrer = () => {
    const r = g.src.getBoundingClientRect(), f = g.src.cloneNode(true);
    f.classList.remove("on", "sel", "survol");
    f.classList.add("glisse-fantome");
    f.removeAttribute("id"); f.setAttribute("aria-hidden", "true"); f.setAttribute("data-mv-ignore", "");
    f.style.width = r.width + "px"; f.style.height = r.height + "px";
    g.ox = g.x0 - r.left; g.oy = g.y0 - r.top; g.r = r;
    document.body.appendChild(f); g.fant = f;
    g.src.classList.add("glisse-parti");
    document.documentElement.classList.add("glisse-actif");
    getSelection?.()?.removeAllRanges();
    g.boite = conteneurDefilant();
  };
  const placerFantome = () => { g.fant.style.transform = `translate(${g.x - g.ox}px, ${g.y - g.oy}px) rotate(-3deg) scale(1.06)`; };

  const bouge = (e) => {
    if (!g || e.pointerId !== g.id) return;
    g.x = e.clientX; g.y = e.clientY;
    if (!g.fant) {
      const loin = Math.hypot(g.x - g.x0, g.y - g.y0) > (SEUIL[e.pointerType] ?? 8);
      if (!loin) return;
      if (g.attente) { abandon(); return; } // a bougé avant la fin de l'appui long : c'est un défilement
      demarrer();
    }
    e.preventDefault();
    placerFantome();
    marquer(cibleSous(g.x, g.y));
    if (!rafDefil) rafDefil = requestAnimationFrame(defiler);
  };
  // Le « click » qui suit un lâcher (souris surtout) ne doit pas être pris pour un toucher-toucher.
  const avaleClic = () => {
    const stop = (e) => { e.stopPropagation(); e.preventDefault(); };
    window.addEventListener("click", stop, true);
    setTimeout(() => window.removeEventListener("click", stop, true), 150); // couvre aussi le clic de secours de tapFiable (60 ms)
  };
  const lache = (e) => {
    if (!g || e.pointerId !== g.id) return;
    const d = g;
    if (!d.fant) { nettoyer(); return; } // simple toucher : le onclick de l'outil s'en charge
    const c = cibleSous(e.clientX, e.clientY);
    const f = d.fant; d.fant = null;
    nettoyer();
    avaleClic();
    finFantome(f, c, d);
    deposer(cle(d.src), c, d.src);
  };
  // Le fantôme se pose dans la case, ou revient à sa place si on l'a lâché ailleurs.
  const finFantome = (f, c, d) => {
    if (moinsAnim() || !f.animate) { f.remove(); return; }
    const de = f.style.transform;
    let vers;
    if (c) { const r = c.getBoundingClientRect(); vers = `translate(${r.left + r.width / 2 - d.r.width / 2}px, ${r.top + r.height / 2 - d.r.height / 2}px) scale(.9)`; }
    else vers = `translate(${d.r.left}px, ${d.r.top}px)`;
    const a = f.animate([{ transform: de, opacity: 1 }, { transform: vers, opacity: c ? 0 : .6 }], { duration: c ? D.rapide : D.normal, easing: EASE.sortie, fill: "forwards" });
    a.onfinish = a.oncancel = () => f.remove();
  };
  const abandon = () => { g?.fant?.remove(); nettoyer(); };
  const touche = (e) => { if (g && (g.fant || !g.attente)) e.preventDefault(); }; // bloque le défilement pendant le glisser
  const echap = (e) => { if (e.key === "Escape" && g) abandon(); };
  const nettoyer = () => {
    if (g) {
      clearTimeout(g.minuteur);
      g.src.classList.remove("glisse-parti", "glisse-pret");
      g.fant?.remove();
    }
    g = null; marquer(null);
    cancelAnimationFrame(rafDefil); rafDefil = 0;
    document.documentElement.classList.remove("glisse-actif");
    window.removeEventListener("pointermove", bouge);
    window.removeEventListener("pointerup", lache);
    window.removeEventListener("pointercancel", abandon);
    window.removeEventListener("keydown", echap);
  };

  const appui = (e) => {
    if (g || !e.isPrimary || e.button > 0) return;
    const src = e.target.closest(source);
    if (!src || !el.contains(src) || !actif(src)) return;
    g = { id: e.pointerId, src, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, fant: null, attente: false };
    if (appuiLong && e.pointerType === "touch") {
      g.attente = true;
      g.minuteur = setTimeout(() => { if (!g) return; g.attente = false; src.classList.add("glisse-pret"); navigator.vibrate?.(15); }, appuiLong);
    }
    window.addEventListener("pointermove", bouge, { passive: false });
    window.addEventListener("pointerup", lache);
    window.addEventListener("pointercancel", abandon);
    window.addEventListener("keydown", echap);
  };
  // Pas de glisser natif (images, liens, draggable) en concurrence avec le nôtre.
  const natif = (e) => { if (e.target.closest?.(source)) e.preventDefault(); };
  // Appui long au doigt : pas de menu contextuel pendant qu'on prend l'étiquette.
  const menu = (e) => { if (g || e.target.closest?.(source)) e.preventDefault(); };

  el.addEventListener("pointerdown", appui);
  el.addEventListener("dragstart", natif);
  // Branché d'avance : le navigateur doit savoir dès le toucher qu'il peut devoir laisser le défilement.
  if (appuiLong) { el.addEventListener("contextmenu", menu); el.addEventListener("touchmove", touche, { passive: false }); }
  return () => {
    abandon();
    el.removeEventListener("pointerdown", appui);
    el.removeEventListener("dragstart", natif);
    el.removeEventListener("contextmenu", menu);
    el.removeEventListener("touchmove", touche);
  };
}
