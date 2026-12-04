// Ajuster un outil à sa zone de Mon tableau (v0.61).
// Les outils sont faits pour une page : textes et boutons en px, contenu centré ou collé en haut. Dans une
// grande zone ils restaient petits, avec la moitié de la zone vide ; dans une petite, il fallait faire défiler.
// Ici, on cherche le plus grand zoom (--mt-fit sur .mt-corps) avec lequel l'outil tient sans défiler :
// tout grandit ensemble et reste lisible du fond de la classe. Les parties en cqw/cqh (cartes, globe,
// minuteur…) suivent déjà la zone et ne bougent pas avec ce zoom.
// Un outil qui remplit déjà sa zone (ardoise, cahier, cartes, 3D) garde son zoom : on ne grossit pas ses boutons.
// Une zone couchée (bien plus large que haute) ne prend pas les mises en page « téléphone » des outils
// (@container outil (max-width…)) : elles empilent tout en colonne, ce qui ne tient pas en hauteur.

const MIN = 0.8, MAX_ZONE = 2.2; // plein écran : max 3, et au moins 1100 px CSS de large (js/app.js modePlein)
const PAS = 0.06; // on ne change pas le zoom pour moins de 6 % : rien ne saute pendant l'activité

const deborde = (c) => c.scrollHeight > c.clientHeight + 2 || c.scrollWidth > c.clientWidth + 2;

// Part de la hauteur de la zone occupée par ce qui se voit (texte, images, boutons, fonds, cadres).
function etendue(c) {
  const zr = c.getBoundingClientRect();
  if (!zr.height) return 1;
  let haut = Infinity, bas = -Infinity;
  const w = document.createTreeWalker(c, NodeFilter.SHOW_ELEMENT, {
    acceptNode: (el) => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return NodeFilter.FILTER_REJECT;
      if (el instanceof SVGElement && el.tagName !== "svg") return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    },
  });
  for (let el = w.nextNode(); el; el = w.nextNode()) {
    const visible = ["svg", "CANVAS", "IMG", "VIDEO", "BUTTON", "INPUT", "SELECT", "TEXTAREA", "IFRAME"].includes(el.tagName)
      || [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())
      || (() => { const cs = getComputedStyle(el); return cs.backgroundColor !== "rgba(0, 0, 0, 0)" || cs.backgroundImage !== "none" || cs.borderTopWidth !== "0px"; })();
    if (!visible) continue;
    const r = el.getBoundingClientRect();
    haut = Math.min(haut, r.top); bas = Math.max(bas, r.bottom);
  }
  if (bas < haut) return 0;
  return (Math.min(bas, zr.bottom) - Math.max(haut, zr.top)) / zr.height;
}

// zoneEl : la zone (pas zoomée, observée pour sa taille) ; corps : .mt-corps où l'outil est monté.
// Sert aussi au plein écran d'un outil ouvert seul (v0.91) : zoneEl = #board, corps = #tool, echelle = "--echelle".
export function ajusterZone(zoneEl, corps, { echelle: varEchelle = "--mt-echelle", max = MAX_ZONE } = {}) {
  // max : nombre, ou fonction (plein écran : dépend de la largeur, pour que l'outil garde sa mise en page large).
  const plafond = () => Math.max(1, typeof max === "function" ? max() : max);
  let fit = 1, minuterie = 0, appui = false, fini = false;
  const poser = (z) => { fit = z; corps.style.setProperty("--mt-fit", z.toFixed(3)); };

  const orienter = () => {
    const r = zoneEl.getBoundingClientRect();
    corps.classList.toggle("mt-couche", r.height < r.width * 0.75);
  };

  // La taille choisie à la main (--mt-echelle, menu de la zone) s'ajoute au zoom trouvé ici : on mesure sans elle,
  // sinon l'ajustement la défait (200 % déborde → on réduirait ; 10 % laisse de la place → on grossirait).
  const sansEchelle = (fn) => () => {
    const e = corps.style.getPropertyValue(varEchelle);
    if (e) corps.style.removeProperty(varEchelle);
    // .aj-mesure : on mesure sans les marges automatiques qui collent les boutons de la prof en haut (css/app.css v0.95),
    // sinon l'outil paraîtrait remplir toute la hauteur et ne grandirait pas.
    const deja = corps.classList.contains("aj-mesure"); corps.classList.add("aj-mesure");
    try { fn(); } finally { if (e) corps.style.setProperty(varEchelle, e); if (!deja) corps.classList.remove("aj-mesure"); }
  };

  // Recherche complète : à l'ouverture et quand la zone change de taille.
  const calculer = sansEchelle(() => {
    if (fini || !corps.isConnected || !corps.clientHeight) return;
    orienter();
    const avant = fit;
    poser(1);
    let bon = 1;
    if (deborde(corps)) {
      let lo = MIN, hi = 1;
      poser(MIN);
      if (deborde(corps)) bon = MIN;
      else { for (let i = 0; i < 6; i++) { const m = (lo + hi) / 2; poser(m); if (deborde(corps)) hi = m; else lo = m; } bon = lo; }
    } else if (etendue(corps) < 0.95) {
      const MAX = plafond();
      let lo = 1, hi = MAX;
      poser(MAX);
      if (!deborde(corps)) bon = MAX;
      else { for (let i = 0; i < 7; i++) { const m = (lo + hi) / 2; poser(m); if (deborde(corps)) hi = m; else lo = m; } bon = lo; }
    }
    poser(Math.abs(bon - avant) / avant < PAS && !(avant > bon && deborde(corps)) ? avant : bon);
    if (deborde(corps) && fit > bon) poser(bon);
  });

  // Le contenu change (réponse affichée, étiquette rangée…) : on ne fait que réduire si ça déborde,
  // pour que l'outil ne grossisse pas et ne rapetisse pas à chaque geste. Un changement d'écran
  // (nouvelle étape, autre activité) relance la recherche complète.
  const surContenu = (gros) => {
    if (fini || appui) return;
    if (gros) return calculer();
    sansEchelle(() => {
      // Nouvel écran plus petit (étape quiz, résultat…) : s'il tiendrait 15 % plus grand, recherche complète,
      // sinon il resterait petit en haut (Kiara, 2026-12-04, quiz du climat en plein écran).
      if (!deborde(corps)) {
        const MAX = plafond();
        if (fit >= MAX - 0.01 || etendue(corps) >= 0.95) return;
        const avant = fit; poser(Math.min(MAX, fit * 1.15)); const tient = !deborde(corps); poser(avant);
        if (tient) calculer();
        return;
      }
      let lo = MIN, hi = fit;
      for (let i = 0; i < 6; i++) { const m = (lo + hi) / 2; poser(m); if (deborde(corps)) hi = m; else lo = m; }
      poser(lo);
    })();
  };

  // Stabilité (v0.95, Kiara : frise qui « vibre » en plein écran). Un changement de zoom fait réagir l'outil (ResizeObserver
  // de l'outil qui redessine, images rechargées, barre de défilement qui apparaît) : ces réactions ne doivent pas relancer
  // l'ajustement, sinon zoom → redessin → zoom… en boucle. On les ignore pendant 700 ms après chaque zoom posé, et au-delà
  // de 4 ajustements automatiques en 4 s on s'arrête jusqu'au prochain geste ou changement de taille de la zone.
  let gros = false, calme = 0, coups = [];
  const apresZoom = () => { calme = performance.now() + 700; };
  const freine = () => { const t = performance.now(); coups = coups.filter((x) => t - x < 4000); coups.push(t); return coups.length > 4; };
  const planifier = (g = false) => {
    if (g !== "tout" && performance.now() < calme) return;
    gros ||= g; clearTimeout(minuterie);
    minuterie = setTimeout(() => {
      const g2 = gros; gros = false;
      if (g2 !== "zone" && freine()) return;
      const avant = fit;
      g2 === "tout" || g2 === "zone" ? calculer() : surContenu(g2);
      if (fit !== avant) apresZoom();
    }, 220);
  };
  let tailleZone = "";
  const ro = new ResizeObserver(() => {
    const r = zoneEl.getBoundingClientRect(), t = `${Math.round(r.width)}x${Math.round(r.height)}`;
    if (t === tailleZone) return; // pas de vrai changement de taille de la zone
    tailleZone = t; coups = []; planifier("zone");
  });
  ro.observe(zoneEl);
  const mo = new MutationObserver((liste) => {
    const aire = corps.clientWidth * corps.clientHeight;
    let utile = false, g = false;
    for (const m of liste) for (const n of [...m.addedNodes, ...m.removedNodes]) {
      if (n.nodeType !== 1) continue;
      utile = true;
      if (!g && n.isConnected) { const r = n.getBoundingClientRect(), z = fit; if (r.width * r.height / (z * z) > aire * 0.35) g = true; }
    }
    if (utile) planifier(g);
  });
  mo.observe(corps, { childList: true, subtree: true });
  // Pas de nouvel ajustement pendant qu'on glisse une étiquette ou qu'on dessine.
  const bas = () => { appui = true; coups = []; }, haut = () => { appui = false; planifier(); };
  corps.addEventListener("pointerdown", bas);
  addEventListener("pointerup", haut); addEventListener("pointercancel", haut);
  // Images et polices arrivent après le montage.
  const charge = () => { if (performance.now() >= calme) planifier("tout"); };
  corps.addEventListener("load", charge, true);
  document.fonts?.ready.then(charge);
  requestAnimationFrame(calculer);

  return () => {
    fini = true; clearTimeout(minuterie); ro.disconnect(); mo.disconnect();
    corps.removeEventListener("pointerdown", bas); corps.removeEventListener("load", charge, true);
    removeEventListener("pointerup", haut); removeEventListener("pointercancel", haut);
    corps.style.removeProperty("--mt-fit"); corps.classList.remove("mt-couche");
  };
}
