// Visite guidée : voile sombre, un trou de lumière sur l'élément expliqué, une bulle et une grosse flèche
// qui va de la bulle à l'élément. Générique : lancerVisite(etapes, options) renvoie une fonction d'arrêt.
// Étape : { cible: () => Element|null (absente = bulle au centre), titre, texte, icone (HTML) }.
// Une étape dont la cible n'existe pas (ou est invisible) est sautée.
// Clavier : Entrée ou flèche droite = suivant, flèche gauche = précédent, Échap = fermer.
import { picto } from "./pictos.js";
import { FX, moinsAnim } from "./anim.js";

const MARGE = 10; // lumière autour de la cible
const ECART = 96; // place laissée à la flèche entre la bulle et la cible
const BORD = 12; // la bulle ne touche jamais le bord de l'écran

const visible = (el) => { if (!el?.isConnected) return null; const r = el.getBoundingClientRect(); return r.width > 2 && r.height > 2 ? r : null; };

export function lancerVisite(etapes, { fin, libelleFin = "C'est parti" } = {}) {
  const voile = document.createElement("div");
  voile.className = "vg";
  voile.setAttribute("role", "dialog");
  voile.setAttribute("aria-modal", "true");
  voile.innerHTML = `
    <div class="vg-lumiere"></div>
    <svg class="vg-fleche" aria-hidden="true"><g class="vg-f-g"><path class="vg-f-trait"/><path class="vg-f-tete"/></g></svg>
    <div class="vg-bulle" tabindex="-1">
      <div class="vg-tete"><span class="vg-ic"></span><h3 class="vg-titre"></h3></div>
      <p class="vg-texte"></p>
      <div class="vg-pied">
        <span class="vg-points"></span>
        <button type="button" class="vg-btn vg-passer" data-v="passer">Passer</button>
        <button type="button" class="vg-btn" data-v="prec" aria-label="Précédent">${picto("chevron-left")}</button>
        <button type="button" class="vg-btn primaire" data-v="suiv"></button>
      </div>
    </div>`;
  document.body.append(voile);
  const lum = voile.querySelector(".vg-lumiere"), bulle = voile.querySelector(".vg-bulle"), svg = voile.querySelector(".vg-fleche");
  const trait = svg.querySelector(".vg-f-trait"), tete = svg.querySelector(".vg-f-tete"), groupe = svg.querySelector(".vg-f-g");
  let i = -1, fini = false;
  const dispo = () => etapes.map((e, k) => (!e.cible || visible(e.cible()) ? k : -1)).filter((k) => k >= 0);

  const placer = () => {
    const e = etapes[i], el = e.cible?.(), r = visible(el);
    const W = innerWidth, H = innerHeight, bw = bulle.offsetWidth, bh = bulle.offsetHeight;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    if (!r) { // pas de cible : bulle au centre, voile plein
      Object.assign(lum.style, { left: `${W / 2}px`, top: `${H / 2}px`, width: "0px", height: "0px" });
      Object.assign(bulle.style, { left: `${(W - bw) / 2}px`, top: `${(H - bh) / 2}px` });
      svg.classList.remove("on");
      return;
    }
    const L = { x: r.left - MARGE, y: r.top - MARGE, w: r.width + 2 * MARGE, h: r.height + 2 * MARGE };
    Object.assign(lum.style, { left: `${L.x}px`, top: `${L.y}px`, width: `${L.w}px`, height: `${L.h}px` });
    // côté qui laisse le plus de place à la bulle + la flèche
    const place = { bas: H - (L.y + L.h), haut: L.y, droite: W - (L.x + L.w), gauche: L.x };
    const tient = { bas: place.bas >= bh + ECART, haut: place.haut >= bh + ECART, droite: place.droite >= bw + ECART, gauche: place.gauche >= bw + ECART };
    const cote = ["haut", "bas", "droite", "gauche"].filter((c) => tient[c]).sort((a, b) => place[b] - place[a])[0];
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const borne = (v, max) => Math.max(BORD, Math.min(max - BORD, v));
    let bx, by;
    if (!cote) { // cible trop grande (une zone) : bulle au milieu de la cible, pas de flèche
      bx = borne(cx - bw / 2, W - bw); by = borne(cy - bh / 2, H - bh);
      Object.assign(bulle.style, { left: `${bx}px`, top: `${by}px` });
      svg.classList.remove("on");
      return;
    }
    // la bulle est décalée sur le côté (pas pile en face) pour que la flèche fasse une jolie courbe
    const decal = (W > 700 ? 0.18 : 0) * (cx < W / 2 ? 1 : -1);
    if (cote === "bas" || cote === "haut") { bx = borne(cx - bw / 2 + decal * bw, W - bw); by = cote === "bas" ? L.y + L.h + ECART : L.y - ECART - bh; }
    else { by = borne(cy - bh / 2, H - bh); bx = cote === "droite" ? L.x + L.w + ECART : L.x - ECART - bw; }
    Object.assign(bulle.style, { left: `${bx}px`, top: `${by}px` });
    // flèche : du bord de la bulle vers le bord de la lumière
    const p = cote === "bas" ? [bx + bw / 2, by - 6] : cote === "haut" ? [bx + bw / 2, by + bh + 6] : cote === "droite" ? [bx - 6, by + bh / 2] : [bx + bw + 6, by + bh / 2];
    const q = [Math.max(L.x, Math.min(L.x + L.w, p[0])), Math.max(L.y, Math.min(L.y + L.h, p[1]))];
    if (cote === "bas") q[1] = L.y + L.h + 4; if (cote === "haut") q[1] = L.y - 4;
    if (cote === "droite") q[0] = L.x + L.w + 4; if (cote === "gauche") q[0] = L.x - 4;
    if (cote === "bas" || cote === "haut") q[0] = Math.max(L.x + 12, Math.min(L.x + L.w - 12, cx + (p[0] - cx) * 0.25));
    else q[1] = Math.max(L.y + 12, Math.min(L.y + L.h - 12, cy));
    const dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy) || 1;
    const nx = -dy / d, ny = dx / d, k = d * 0.28 * (dx * dy >= 0 ? 1 : -1);
    const c = [(p[0] + q[0]) / 2 + nx * k, (p[1] + q[1]) / 2 + ny * k];
    // tangente en fin de courbe = direction c -> q ; la tête est un chevron épais
    const tx = q[0] - c[0], ty = q[1] - c[1], td = Math.hypot(tx, ty) || 1, ux = tx / td, uy = ty / td, s = 22;
    const fin = [q[0] - ux * 4, q[1] - uy * 4];
    trait.setAttribute("d", `M${p[0]},${p[1]} Q${c[0]},${c[1]} ${fin[0]},${fin[1]}`);
    tete.setAttribute("d", `M${fin[0] - ux * s + uy * s * 0.75},${fin[1] - uy * s - ux * s * 0.75} L${fin[0]},${fin[1]} L${fin[0] - ux * s - uy * s * 0.75},${fin[1] - uy * s + ux * s * 0.75}`);
    groupe.style.setProperty("--vx", `${ux * -10}px`); groupe.style.setProperty("--vy", `${uy * -10}px`);
    const long = trait.getTotalLength?.() ?? d;
    trait.style.setProperty("--long", long);
    svg.classList.remove("on"); void svg.getBoundingClientRect(); svg.classList.add("on");
  };

  const aller = (k) => {
    const ks = dispo(); if (!ks.length) return fermer();
    if (k < 0) k = 0;
    const j = ks.indexOf(k) >= 0 ? k : ks.find((x) => x > k) ?? ks[ks.length - 1];
    i = j;
    const e = etapes[i], pos = ks.indexOf(i);
    voile.querySelector(".vg-ic").innerHTML = e.icone ?? "";
    voile.querySelector(".vg-titre").textContent = e.titre;
    voile.querySelector(".vg-texte").textContent = e.texte;
    voile.querySelector(".vg-points").textContent = `${pos + 1} / ${ks.length}`;
    voile.querySelector("[data-v=prec]").hidden = pos === 0;
    const dernier = pos === ks.length - 1;
    voile.querySelector(".vg-passer").hidden = dernier;
    voile.querySelector("[data-v=suiv]").innerHTML = dernier ? `${picto("check")} ${libelleFin}` : `Suivant ${picto("chevron-right")}`;
    placer();
    FX.entre(bulle);
    bulle.focus({ preventScroll: true });
  };
  const suivant = () => { const ks = dispo(), pos = ks.indexOf(i); if (pos >= ks.length - 1) fermer(true); else aller(ks[pos + 1]); };
  const precedent = () => { const ks = dispo(), pos = ks.indexOf(i); if (pos > 0) aller(ks[pos - 1]); };
  const fermer = (complet = false) => {
    if (fini) return; fini = true;
    removeEventListener("resize", placer); document.removeEventListener("keydown", clavier, true);
    const partir = () => voile.remove();
    if (moinsAnim() || !voile.animate) partir(); else voile.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220 }).onfinish = partir;
    fin?.(complet);
  };
  const clavier = (e) => {
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); fermer(); }
    else if (e.key === "ArrowRight" || (e.key === "Enter" && !e.target.closest?.("button"))) { e.preventDefault(); suivant(); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); precedent(); }
  };
  voile.addEventListener("click", (e) => {
    const v = e.target.closest("[data-v]")?.dataset.v;
    if (v === "suiv") suivant(); else if (v === "prec") precedent(); else if (v === "passer") fermer();
  });
  // le voile avale tous les gestes : on ne déclenche rien dessous par erreur pendant la visite
  for (const t of ["pointerdown", "pointerup", "touchstart", "wheel", "contextmenu"]) voile.addEventListener(t, (e) => e.stopPropagation(), { passive: t !== "contextmenu" });
  addEventListener("resize", placer);
  document.addEventListener("keydown", clavier, true);
  aller(0);
  return () => fermer();
}
