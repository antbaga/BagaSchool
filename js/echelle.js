// Taille d'affichage d'un outil (v0.82) : un curseur de 10 % à 200 % qui agrandit ou réduit l'outil seul.
// Même principe que le zoom du navigateur : textes, boutons et dessins changent de taille, l'outil se remet
// en page dans la place disponible. Les parties qui suivent déjà la taille de la zone (en cqw/cqh : cartes,
// globe, minuteur…) gardent leur place. Utilisé dans le menu d'une zone de Mon tableau et sur la page d'un outil.
import { picto } from "./pictos.js";

export const ECHELLE_MIN = 0.1, ECHELLE_MAX = 2;
const borner = (v) => Math.min(ECHELLE_MAX, Math.max(ECHELLE_MIN, Math.round(v * 20) / 20));
const pct = (v) => `${Math.round(v * 100)} %`;

export const echelleHTML = (v = 1) => `<div class="echelle" role="group" aria-label="Taille de l'outil">
    <span class="echelle-t">${picto("scaling")} Taille de l'outil</span>
    <div class="echelle-l">
      <button type="button" data-ech="-" aria-label="Plus petit" title="Plus petit">${picto("zoom-out")}</button>
      <input type="range" min="${ECHELLE_MIN * 100}" max="${ECHELLE_MAX * 100}" step="5" value="${Math.round(v * 100)}" aria-label="Taille de l'outil, en pourcentage">
      <button type="button" data-ech="+" aria-label="Plus grand" title="Plus grand">${picto("zoom-in")}</button>
      <button type="button" data-ech="0" class="echelle-v" title="Revenir à 100 %" aria-label="Revenir à 100 %">${pct(v)}</button>
    </div>
  </div>`;

// el : le bloc .echelle ; apercu(v) pendant qu'on règle ; fixer(v) quand on lâche (pour enregistrer).
export function brancherEchelle(el, { apercu, fixer }) {
  const r = el.querySelector("input"), out = el.querySelector(".echelle-v");
  const montrer = (v) => { r.value = Math.round(v * 100); out.textContent = pct(v); out.classList.toggle("on", v !== 1); };
  montrer(r.value / 100);
  r.addEventListener("input", () => { const v = borner(r.value / 100); montrer(v); apercu(v); });
  r.addEventListener("change", () => fixer(borner(r.value / 100)));
  el.addEventListener("click", (e) => {
    const b = e.target.closest("[data-ech]"); if (!b) return;
    e.stopPropagation();
    const cur = r.value / 100, s = b.dataset.ech;
    const v = s === "0" ? 1 : borner(s === "+" ? cur + 0.1 : cur - 0.1);
    montrer(v); apercu(v); fixer(v);
  });
}
