// Annoter par-dessus n'importe quel outil « En classe » (TBI, stylet, doigt ou souris) +
// clics fiables au stylet de TBI.
//
// Les stylets de TBI se comportent souvent comme un doigt : un tout petit glissement pendant l'appui
// annule le « clic » du navigateur, et le bouton touché (une couleur, « Suivant »…) ne réagit pas.
// tapFiable() rattrape ces appuis : si on lève le stylet sur le bouton où on l'a posé, on déclenche le clic.
import { creerEncre, barreEncre } from "./encre.js";
import { picto } from "./pictos.js";

export function tapFiable(zone) {
  let appui = null, ignorerJusqua = 0;
  const cible = (e) => e.target.closest?.("button, [role=button], .tile, a.btn");
  const down = (e) => { if (e.pointerType === "mouse") return; appui = { el: cible(e), x: e.clientX, y: e.clientY }; };
  const up = (e) => {
    if (!appui?.el) { appui = null; return; }
    const el = cible(e) || document.elementFromPoint(e.clientX, e.clientY)?.closest?.("button, [role=button], .tile, a.btn");
    const loin = Math.hypot(e.clientX - appui.x, e.clientY - appui.y) > 40;
    if (el === appui.el && !loin && !el.disabled) {
      // laisse le navigateur faire son clic ; s'il ne vient pas, on le fait nous-mêmes
      const t0 = performance.now(); let fait = false;
      const obs = () => { fait = true; };
      el.addEventListener("click", obs, { once: true, capture: true });
      setTimeout(() => { el.removeEventListener("click", obs, { capture: true }); if (!fait && performance.now() - t0 < 600 && el.isConnected) { ignorerJusqua = performance.now() + 400; el.click(); } }, 60);
    }
    appui = null;
  };
  const cancel = () => { appui = null; };
  const clic = (e) => { if (e.isTrusted && performance.now() < ignorerJusqua) { e.stopPropagation(); e.preventDefault(); ignorerJusqua = 0; } };
  zone.addEventListener("click", clic, true);
  zone.addEventListener("pointerdown", down, true);
  zone.addEventListener("pointerup", up, true);
  zone.addEventListener("pointercancel", cancel, true);
  return () => { zone.removeEventListener("click", clic, true); zone.removeEventListener("pointerdown", down, true); zone.removeEventListener("pointerup", up, true); zone.removeEventListener("pointercancel", cancel, true); };
}

// opts { corps, tete } : pour un espace sans .board-body / .board-head (Mon tableau).
export function installerAnnotation(board, { corps = board.querySelector(".board-body"), tete = board.querySelector(".board-head") } = {}) {
  const btn = document.createElement("button");
  btn.className = "round-btn"; btn.id = "annotBtn"; btn.title = "Écrire par-dessus l'outil"; btn.setAttribute("aria-label", "Annoter"); btn.innerHTML = picto("pencil");
  tete.insertBefore(btn, tete.querySelector("#fs"));
  let calque = null, encre = null, barre = null, ro = null;

  const ouvrir = () => {
    calque = document.createElement("div");
    calque.className = "annot";
    board.appendChild(calque); // à côté de la zone de l'outil (que l'outil redessine), pas dedans
    encre = creerEncre(calque);
    barre = barreEncre(encre, { vertical: true, extra: `<button data-a="fermer" aria-label="Fermer l'annotation" title="Fermer">✕</button><button data-a="main" aria-label="Utiliser l'outil sans effacer les annotations" title="Utiliser l'outil dessous (les annotations restent)">${picto("hand")}</button><span class="encre-sep"></span>` });
    calque.appendChild(barre);
    barre.addEventListener("pointerdown", (e) => {
      const a = e.target.closest("button")?.dataset.a;
      if (a === "fermer") fermer();
      if (a === "main") { const m = !calque.classList.contains("main"); calque.classList.toggle("main", m); encre.activer(!m); }
      else if (e.target.closest("[data-o]") && calque.classList.contains("main")) { calque.classList.remove("main"); encre.activer(true); }
    });
    ro = new ResizeObserver(adapter); ro.observe(corps); adapter();
    btn.classList.add("on");
  };
  const fermer = () => { ro?.disconnect(); barre?.detruire(); encre?.detruire(); calque?.remove(); calque = encre = barre = null; btn.classList.remove("on"); };
  const adapter = () => Object.assign(calque.style, { top: corps.offsetTop + "px", left: corps.offsetLeft + "px", width: corps.offsetWidth + "px", height: corps.offsetHeight + "px" });
  btn.onclick = () => (calque ? fermer() : ouvrir());
  return fermer;
}
