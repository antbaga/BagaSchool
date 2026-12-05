// Boutons collés qui passent à la ligne (v0.112).
// Un groupe collé (.colle ou .pills collé automatiquement, voir css/app.css) aplatit les coins intérieurs.
// Quand le groupe est trop large (téléphone), il passe sur plusieurs rangées et les bouts de rangée
// restaient carrés. Ici : on repère le premier et le dernier bouton de chaque rangée et on leur rend
// l'arrondi du premier bouton (style en ligne !important, qui passe devant les !important de la feuille).
const COINS = {
  deb: ["border-top-left-radius", "border-bottom-left-radius"],
  fin: ["border-top-right-radius", "border-bottom-right-radius"],
};
const TOUS = [...COINS.deb, ...COINS.fin];
const GROUPES = ".colle:not(.v), .pills";

function nettoyer(b) {
  if (!b.dataset.coin) return;
  TOUS.forEach((p) => b.style.removeProperty(p));
  delete b.dataset.coin;
}

function traiterGroupe(g) {
  const kids = [...g.children];
  kids.forEach(nettoyer);
  const vis = kids.filter((k) => k.offsetParent && k.getClientRects().length);
  if (vis.length < 2) return;
  // Groupe collé ? Le premier bouton a son coin droit aplati.
  const cs0 = getComputedStyle(vis[0]);
  if (cs0.borderTopRightRadius !== "0px" || cs0.borderTopLeftRadius === "0px") return;
  const tops = vis.map((k) => Math.round(k.getBoundingClientRect().top));
  if (new Set(tops).size < 2) return;
  const r = cs0.borderTopLeftRadius;
  vis.forEach((k, i) => {
    const debut = i > 0 && Math.abs(tops[i] - tops[i - 1]) > 2;
    const fin = i < vis.length - 1 && Math.abs(tops[i + 1] - tops[i]) > 2;
    if (!debut && !fin) return;
    if (debut) COINS.deb.forEach((p) => k.style.setProperty(p, r, "important"));
    if (fin) COINS.fin.forEach((p) => k.style.setProperty(p, r, "important"));
    k.dataset.coin = "1";
  });
}

let prevu = false;
function planifier() {
  if (prevu) return;
  prevu = true;
  requestAnimationFrame(() => {
    prevu = false;
    // Mon tableau n'est jamais retouché (règle de Kiara : « Touche pas à mon tableau »).
    if (document.body.classList.contains("mt-on")) return;
    document.querySelectorAll(GROUPES).forEach(traiterGroupe);
  });
}

export function coinsColles() {
  if (!("MutationObserver" in window)) return;
  new MutationObserver((muts) => {
    // Nos propres retouches de style ne relancent rien (attributs non observés).
    if (muts.some((m) => m.type === "childList")) planifier();
  }).observe(document.body, { childList: true, subtree: true });
  addEventListener("resize", planifier);
  document.fonts?.ready.then(planifier);
  planifier();
}
