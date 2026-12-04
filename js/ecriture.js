// Écrire au stylo (TBI, stylet, doigt ou souris) dans les cases des outils : on reconnaît ce qui est écrit
// et on le met dans la case. Tout se passe sur l'appareil (js/chiffres.js), rien n'est envoyé.
//
// ecritureCases(racine, opts) -> fonction de nettoyage
//   cible     : sélecteur des cases où l'on peut écrire (dans racine)
//   zone      : facultatif, sélecteur de la surface où un trait peut commencer (au TBI on écrit grand et on
//               déborde de la case) ; un trait n'y commence que près d'une case (moins d'une hauteur de case)
//   mode      : "chiffre" (un chiffre par case) ou "nombre" (plusieurs chiffres à la suite)
//   virgule   : en mode nombre, reconnaître une virgule (petit trait bas entre deux chiffres)
//   ecrire(case, texte, info) : met le résultat dans la case (texte "" = effacer)
//   barrer(case)  : facultatif, trait droit penché sur une case remplie
//   pleine(case)  : la case contient-elle déjà quelque chose ? (par défaut : texte visible, hors solution)
//   couleur()     : couleur de l'encre pendant l'écriture
//
// Un simple appui reste un clic (sélection de la case, clavier de l'outil). Écrire par-dessus remplace,
// un gribouillis efface. L'encre est dessinée sur un calque fixe hors de l'outil : la taille d'affichage
// de l'outil (zoom 10 à 200 %) ne change rien aux coordonnées.
import { analyser, lireNombre, gribouillis, boite } from "./chiffres.js";

const CLE = "bagaschool-ecriture";
export const ecritureActive = () => localStorage.getItem(CLE) !== "non";
export const setEcritureActive = (v) => { if (v) localStorage.removeItem(CLE); else localStorage.setItem(CLE, "non"); };

const SEUIL = 8; // px avant qu'un appui devienne un trait
const LARGEUR_DOIGT = 700; // en dessous (téléphone), le doigt fait défiler au lieu d'écrire
let nZones = 0;

export function ecritureCases(racine, { cible, zone = null, mode = "chiffre", virgule = false, ecrire, barrer = null, pleine = null, couleur = () => "#1d3a8a", delai = null } = {}) {
  const id = `ecr-${++nZones}`;
  racine.classList.add(id);
  const style = document.createElement("style");
  // Sur un petit écran (téléphone), le doigt garde le défilement : on y écrit au stylet ou à la souris seulement.
  style.textContent = `.${id} :is(${zone ? `${cible},${zone}` : cible}){user-select:none;-webkit-user-select:none}@media (min-width:${LARGEUR_DOIGT}px){.${id} :is(${zone ? `${cible},${zone}` : cible}){touch-action:none!important}}`;
  document.head.append(style);
  const attente = delai ?? (mode === "nombre" ? 1000 : 650);
  const estPleine = pleine || ((c) => !!c.textContent.trim() && !c.classList.contains("solution") && !/^[?…]$/.test(c.textContent.trim()));

  let trait = null;   // { id, pts, actif, debut }
  let groupe = null;  // { traits, debut, timer }
  let calque = null, ctx = null, avaler = 0;

  const ouvrirCalque = () => {
    if (calque) return;
    const r = devicePixelRatio || 1;
    calque = document.createElement("canvas");
    calque.className = "ecr-calque";
    calque.width = Math.round(innerWidth * r); calque.height = Math.round(innerHeight * r);
    calque.style.width = `${innerWidth}px`; calque.style.height = `${innerHeight}px`;
    document.body.append(calque);
    ctx = calque.getContext("2d");
    ctx.scale(r, r); ctx.lineCap = ctx.lineJoin = "round";
  };
  const fermerCalque = () => {
    const c = calque; calque = ctx = null;
    if (!c) return;
    c.classList.add("fin");
    setTimeout(() => c.remove(), 220);
  };
  const dessiner = (a, b) => {
    if (!ctx) return;
    ctx.strokeStyle = couleur(); ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
  };
  const caseSous = (x, y) => {
    const n = document.elementFromPoint(x, y)?.closest?.(cible);
    return n && racine.contains(n) ? n : null;
  };
  const casePres = (x, y) => { // la case la plus proche si on commence à côté (moins d'une hauteur de case)
    let best = null, dmin = Infinity;
    for (const n of racine.querySelectorAll(cible)) {
      const r = n.getBoundingClientRect(), dx = Math.max(r.left - x, 0, x - r.right), dy = Math.max(r.top - y, 0, y - r.bottom), d = Math.hypot(dx, dy);
      if (d < dmin && d < Math.max(r.height, 24)) { dmin = d; best = n; }
    }
    return best;
  };
  const pres = (x, y) => { // le trait commence-t-il près de ce qu'on est en train d'écrire ?
    if (!groupe) return false;
    const B = boite(groupe.traits), m = Math.max(B.w, B.h, 30) * 0.6;
    return x > B.x0 - m && x < B.x1 + m && y > B.y0 - m && y < B.y1 + m;
  };

  const terminer = () => {
    const g = groupe; groupe = null;
    if (!g) return;
    clearTimeout(g.timer);
    fermerCalque();
    const B = boite(g.traits);
    const c = caseSous((B.x0 + B.x1) / 2, (B.y0 + B.y1) / 2) || (g.debut.isConnected ? g.debut : caseSous(g.traits[0][0][0], g.traits[0][0][1]));
    if (!c) return;
    // trop petit par rapport à la case : on ne devine rien (un stylet de TBI qui glisse un peu en touchant)
    const hc = c.getBoundingClientRect().height || 40;
    if (Math.max(B.w, B.h) < Math.max(10, hc * 0.22)) return;
    if (mode === "nombre") {
      if (gribouillis(g.traits)) return ecrire(c, "", { geste: "efface" });
      const s = lireNombre(g.traits, { virgule });
      if (s) ecrire(c, s, {});
      return;
    }
    const r = analyser(g.traits, { pleine: estPleine(c), gestes: true });
    if (r.type === "chiffre") ecrire(c, r.v, r);
    else if (r.type === "efface") ecrire(c, "", { geste: "efface" });
    else if (r.type === "barre") { if (barrer) barrer(c); }
  };

  const down = (e) => {
    if (!ecritureActive() || trait || (e.pointerType === "mouse" && e.button !== 0)) return;
    if (e.pointerType === "touch" && innerWidth < LARGEUR_DOIGT) return;
    let c = e.target.closest?.(cible);
    if (!c && zone && e.target.closest?.(zone)) c = casePres(e.clientX, e.clientY);
    const dansCase = c && racine.contains(c);
    if (groupe && !pres(e.clientX, e.clientY)) terminer();
    if (!dansCase && !groupe) return;
    trait = { id: e.pointerId, pts: [[e.clientX, e.clientY]], actif: false, debut: c };
    if (groupe) { clearTimeout(groupe.timer); groupe.timer = null; }
    if (e.pointerType === "mouse") e.preventDefault(); // pas de sélection de texte en glissant
  };
  const move = (e) => {
    if (!trait || e.pointerId !== trait.id) return;
    const evs = e.getCoalescedEvents?.() || [e];
    for (const ev of evs.length ? evs : [e]) {
      const p = [ev.clientX, ev.clientY], q = trait.pts[trait.pts.length - 1];
      if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 1) continue;
      trait.pts.push(p);
      if (!trait.actif && Math.hypot(p[0] - trait.pts[0][0], p[1] - trait.pts[0][1]) > SEUIL) {
        trait.actif = true;
        try { racine.setPointerCapture(trait.id); } catch { /* pointeur déjà relâché */ }
        ouvrirCalque();
        for (let i = 1; i < trait.pts.length; i++) dessiner(trait.pts[i - 1], trait.pts[i]);
      } else if (trait.actif) dessiner(q, p);
    }
    if (trait.actif) e.preventDefault();
  };
  const up = (e) => {
    if (!trait || e.pointerId !== trait.id) return;
    const t = trait; trait = null;
    if (!t.actif) { // simple appui : c'est un clic (on termine d'abord ce qui était en cours d'écriture)
      if (groupe) terminer();
      return;
    }
    try { racine.releasePointerCapture(t.id); } catch { /* déjà relâché */ }
    avaler = performance.now() + 400;
    if (!groupe) groupe = { traits: [], debut: t.debut, timer: null };
    groupe.traits.push(t.pts);
    groupe.timer = setTimeout(terminer, attente);
  };
  const cancel = (e) => {
    if (!trait || e.pointerId !== trait.id) return;
    trait = null;
    if (groupe) groupe.timer = setTimeout(terminer, attente); else fermerCalque();
  };
  const clic = (e) => { if (performance.now() < avaler) { e.stopPropagation(); e.preventDefault(); avaler = 0; } };

  racine.addEventListener("pointerdown", down, true);
  racine.addEventListener("pointermove", move, true);
  racine.addEventListener("pointerup", up, true);
  racine.addEventListener("pointercancel", cancel, true);
  racine.addEventListener("click", clic, true);
  return () => {
    racine.removeEventListener("pointerdown", down, true);
    racine.removeEventListener("pointermove", move, true);
    racine.removeEventListener("pointerup", up, true);
    racine.removeEventListener("pointercancel", cancel, true);
    racine.removeEventListener("click", clic, true);
    if (groupe) clearTimeout(groupe.timer);
    groupe = null; fermerCalque(); style.remove(); racine.classList.remove(id);
  };
}
