// Mon tableau (prototype v0.50) : un espace de projection complet, que chaque prof compose.
// - Des zones qui remplissent l'écran, chacune avec un outil. On les divise et on les fusionne comme les
//   « areas » de Blender : on attrape le coin d'une zone et on glisse vers l'intérieur (diviser) ou vers la
//   zone voisine (fusionner). Un appui simple sur le coin ouvre le menu de la zone.
// - Les outils choisis sont des ronds flottants, aimantés aux bords de l'écran, seuls ou en petits blocs
//   (comme des widgets). Toucher = afficher dans la zone active ; glisser sur une zone = l'y mettre ;
//   glisser sur le bord d'une zone = la diviser en deux avec cet outil de ce côté. En « Personnaliser »,
//   on déplace les ronds et les blocs le long des bords, on les regroupe, on en ajoute, on en retire.
// - Plusieurs tableaux nommés (reglages.monTableau), des modèles (base, maths, français, sciences), et on
//   change de tableau pendant la projection.
//
// Arbre des zones : feuille { id, o } (o = id d'outil ou null) ; coupe { id, d, r, a, b }
// (d = "row" côte à côte, "col" l'une sur l'autre ; r = part de a, entre 0 et 1).
// Ronds et blocs : groupes [{ id, bord: "bas"|"haut"|"gauche"|"droite", pos (0-1 le long du bord),
//   outils: [ids] }] ; deux groupes système (type "nav" : quitter + tableaux ; type "act" : boutons).
import { picto } from "./pictos.js";
import { ico } from "./icones.js";
import { lancerVisite } from "./visite.js";
import { ajusterZone } from "./ajuster.js";
import { echelleHTML, brancherEchelle } from "./echelle.js";

const uid = () => Math.random().toString(36).slice(2, 9);
const F = (o = null) => ({ id: uid(), o });
const C = (d, r, a, b) => ({ id: uid(), d, r, a, b });
const MIN = 0.12; // une zone ne descend pas sous 12 % de sa coupe

export const MODELES = [
  { id: "base", nom: "Tableau de base", desc: "Cahier au tableau et minuteur", dock: ["cahier", "ardoise", "date", "minuteur", "tirage", "groupes", "voix", "horloge", "des", "globe"],
    racine: () => C("row", 0.72, F("cahier"), F("minuteur")) },
  { id: "maths", nom: "Maths", desc: "Ardoise et droite graduée", dock: ["ardoise", "pose", "calcul", "droite", "cadre", "fractions", "geometrie", "horloge", "des", "minuteur"],
    racine: () => C("row", 0.5, F("ardoise"), F("droite")) },
  { id: "francais", nom: "Français", desc: "Cahier et mots baladeurs", dock: ["cahier", "etiquettes", "conjugaison", "homophones", "sons", "vocabulaire", "fluence", "pendu", "minuteur"],
    racine: () => C("row", 0.55, F("cahier"), F("etiquettes")) },
  { id: "sciences", nom: "Sciences et monde", desc: "Ardoise et globe", dock: ["ardoise", "globe", "systeme-solaire", "lune", "cycle-eau", "etats-eau", "regions", "minuteur"],
    racine: () => C("row", 0.45, F("ardoise"), F("globe")) },
];

const VERTICAL = (b) => b === "gauche" || b === "droite";
let echelleUI = 1; // taille de l'interface (ronds, boutons, coins), réglée par tableau
const GOUT = 58; // bande minimale le long d'un bord qui porte des ronds (le contenu n'est jamais caché), à l'échelle 1
const gouttiere = () => Math.round(GOUT * echelleUI);
const marge = () => Math.round(5 * echelleUI); // espace entre un bloc et le bord de l'écran, et entre le bloc et les zones
// Bande réelle de chaque bord : mesurée sur le bloc le plus épais posé sur ce bord, pour que les blocs restent
// toujours entièrement dans la bande, quelle que soit la taille de l'interface, la police ou le navigateur.
let bandes = {};
const bande = (bord) => bandes[bord] ?? gouttiere();
// Affichage par tableau : taille de l'interface, taille du contenu des zones, police du contenu.
const TAILLES_UI = [[0.85, "S"], [1, "M"], [1.2, "L"], [1.4, "XL"]];
const TAILLES_TEXTE = [[0.85, "85 %"], [1, "100 %"], [1.15, "115 %"], [1.3, "130 %"], [1.5, "150 %"]];
// [famille, libellé] : polices hébergées avec l'app (css/polices.css) ou police du système
const POLICES = [
  ["", "Nunito (par défaut)"],
  ["Andika", "Andika (écriture scolaire)"],
  ["Atkinson Hyperlegible", "Atkinson Hyperlegible (très lisible)"],
  ["Lexend", "Lexend (lecture fluide)"],
  ["Comic Neue", "Comic Neue"],
  ["Fredoka", "Fredoka (ronde)"],
  ["Quicksand", "Quicksand (fine et ronde)"],
  ["Lato", "Lato (sobre)"],
  ["Marelle", "Cursive (Marelle)"],
  ["Arial", "Arial (système)"],
  ["Verdana", "Verdana (système, large)"],
];
// au départ : un rond par outil, côte à côte au milieu du bas (on les regroupe ensuite si on veut)
const groupesDepuis = (dock) => [
  { id: uid(), type: "nav", bord: "bas", pos: 0, outils: [] },
  ...dock.map((o, i) => ({ id: uid(), bord: "bas", pos: Math.min(1, Math.max(0, 0.5 + ((i - (dock.length - 1) / 2) * 56) / Math.max(800, innerWidth))), outils: [o] })),
  { id: uid(), type: "act", bord: "bas", pos: 1, outils: [] },
];
// v0.183 : un tableau construit depuis une liste d'outils (Turing). 1 à 4 zones : côte à côte, puis la colonne de droite coupée
// en deux, puis deux colonnes de deux. La première zone est la principale (la plus large à deux ou trois zones).
export const arbreZones = (ids) => {
  const z = ids.slice(0, 4).map((o) => F(o));
  if (z.length <= 1) return z[0] ?? F();
  if (z.length === 2) return C("row", 0.62, z[0], z[1]);
  if (z.length === 3) return C("row", 0.6, z[0], C("col", 0.5, z[1], z[2]));
  return C("row", 0.5, C("col", 0.5, z[0], z[2]), C("col", 0.5, z[1], z[3]));
};
export const nouveauTableau = (nom, zones, raccourcis) => ({ id: uid(), nom, groupes: groupesDepuis(raccourcis), racine: arbreZones(zones) });
export const rondsTableau = (raccourcis) => groupesDepuis(raccourcis);
// v0.231 : une zone peut garder les réglages de départ de son outil (posés par Turing) : f.dep = { o: outil, v: valeurs, dit: résumé },
// passés à l'outil quand il se monte (ctx.depart), ignorés dès que la zone montre un autre outil.
const depDe = (f) => (f?.dep && f.dep.o === f.o ? f.dep : null);
export const feuillesTableau = (t) => feuilles(t.racine);
export const resumeTableau = (t) => { const F2 = feuilles(t.racine), R = Object.fromEntries(F2.filter(depDe).map((f) => [f.o, f.dep.dit]));
  return { zones: F2.map((f) => f.o).filter(Boolean), raccourcis: (t.groupes ?? []).flatMap((g) => g.outils ?? []), ...(Object.keys(R).length ? { reglages: R } : {}) }; };
const copieArbre = (n) => (n.d ? C(n.d, n.r, copieArbre(n.a), copieArbre(n.b)) : { ...F(n.o), ...(depDe(n) ? { dep: structuredClone(n.dep) } : {}) });
const feuilles = (n) => (n.d ? [...feuilles(n.a), ...feuilles(n.b)] : [n]);
// parent et côté d'un nœud
const trouver = (n, id, parent = null) => {
  if (n.id === id) return { n, parent };
  if (!n.d) return null;
  return trouver(n.a, id, n) || trouver(n.b, id, n);
};

// ctx : { outils, reglages(), save(), monter(el, outil) → fin, openModal, closeModal, esc, catOutil, cats,
//         installerBarre, installerAnnotation, tapFiable, ctxBarre, quitter(), matieres() → [[clé, libellé]], aide(texte) }
// tableau.matieres = [clés de matière], tableau.quand = "proposer" (défaut) | "ouvrir" : voir rendreSeances.
const MINI_L = 1280, MINI_H = 720; // v0.189 : taille de référence du tableau réduit sur petit écran
export function viewMonTableau(app, ctx) {
  const { esc } = ctx;
  const outil = (id) => ctx.outils.find((o) => o.id === id);
  const garder = (ids) => ids.filter((id) => outil(id));
  const depuisModele = (m, nom = m.nom) => {
    const r = copieArbre(m.racine());
    for (const f of feuilles(r)) if (!outil(f.o)) f.o = null;
    return { id: uid(), nom, groupes: groupesDepuis(garder(m.dock)), racine: r };
  };
  // v0.50 avait un dock (liste) : on le transforme en ronds en bas de l'écran
  const migrer = (t) => {
    if (!t.groupes) { t.groupes = groupesDepuis(garder(t.dock ?? [])); delete t.dock; }
    for (const ty of ["nav", "act"]) if (!t.groupes.some((g) => g.type === ty)) t.groupes.push({ id: uid(), type: ty, bord: "bas", pos: ty === "nav" ? 0 : 1, outils: [] });
    return t;
  };
  const outilsDu = (t) => t.groupes.flatMap((g) => g.outils);
  const conf = () => {
    const r = ctx.reglages();
    r.monTableau ??= { tableaux: [], actif: null };
    const c = r.monTableau;
    if (!c.tableaux.length) { const t = depuisModele(MODELES[0]); c.tableaux.push(t); c.actif = t.id; ctx.save(); }
    if (!c.tableaux.some((t) => t.id === c.actif)) c.actif = c.tableaux[0].id;
    return c;
  };
  const tab = () => { const c = conf(); return migrer(c.tableaux.find((t) => t.id === c.actif)); };

  document.body.classList.add("mt-on");
  app.innerHTML = `
    <p class="mt-mini-aide">${picto("rotate-cw")} Tourne le téléphone pour agrandir le tableau</p>
    <section class="mt" id="mt">
      <div class="mt-zones" id="mtZones"></div>
      <div class="mt-perso" id="mtPerso" hidden role="dialog" aria-label="Personnaliser le tableau">
        <div class="mt-perso-tete">
          <span class="mt-perso-poignee" title="Déplacer cette fenêtre">${picto("grip")}</span>
          <b>Personnaliser le tableau</b>
          <button type="button" class="mt-btn" data-a="noms" title="Afficher le nom des outils">${picto("tag")} Noms</button>
          <input type="search" class="mt-perso-q" placeholder="Chercher un outil" autocomplete="off">
          <button type="button" class="mt-btn primaire" data-a="perso">${picto("check")} Terminé</button>
        </div>
        <div class="mt-aff" id="mtAff"></div>
        <div class="mt-lib" id="mtLib"></div>
        <p class="mt-perso-aide">Glisse un outil sur une zone, sur le bord d'une zone pour la diviser, sur un bord de l'écran pour en faire un rond, ou sur un rond pour faire un bloc. Toucher un outil l'ajoute en bas.</p>
      </div>
      <div class="mt-flot" id="mtFlot">
        <div class="mt-grp mt-sys" data-type="nav">
          <button type="button" class="mt-d" data-a="quitter" title="Quitter Mon tableau" aria-label="Quitter Mon tableau">${picto("arrow-left")}</button>
          <button type="button" class="mt-nom" data-a="tableaux" title="Changer de tableau" aria-haspopup="menu">${picto("layout-dashboard")}<b id="mtNom"></b></button>
        </div>
        <div class="mt-grp mt-sys" data-type="act" id="mtActions">
          <button type="button" class="mt-d" data-a="perso" title="Personnaliser les ronds et les zones" aria-label="Personnaliser">${picto("settings")}</button>
          <button type="button" class="mt-d" data-a="diviser" title="Diviser en deux : l'outil passe à droite, une place libre à gauche" aria-label="Diviser en deux">${picto("columns-2")}</button>
          ${ctx.turing ? `<button type="button" class="mt-d mt-turing" data-a="turing" title="Hey Turing ! L'assistant IA crée et règle tes tableaux" aria-label="Hey Turing, l'assistant IA">${picto("sparkles")}</button>` : ""}
          ${ctx.boutonVoix?.("mt-d") ?? ""}
          <button type="button" class="mt-d" data-a="aide" title="Visite guidée de Mon tableau" aria-label="Visite guidée">${picto("circle-help")}</button>
          <button type="button" class="mt-d" id="fs" data-a="plein" title="Plein écran" aria-label="Plein écran">${picto("maximize")}</button>
        </div>
      </div>
      <div class="mt-pop" id="mtPop" hidden role="menu"></div>
      <svg class="mt-filtres" aria-hidden="true" width="0" height="0"><filter id="mtGamma" color-interpolation-filters="sRGB"><feComponentTransfer>
        <feFuncR type="gamma" exponent="1.9"/><feFuncG type="gamma" exponent="1.9"/><feFuncB type="gamma" exponent="1.9"/></feComponentTransfer></filter></svg>
    </section>`;
  const root = app.querySelector("#mt"), zonesEl = root.querySelector("#mtZones"), pop = root.querySelector("#mtPop");
  const actions = root.querySelector("#mtActions"), flot = root.querySelector("#mtFlot");

  // Zones montées, gardées d'un rendu à l'autre (un outil n'est pas remonté quand on divise une autre zone).
  const zones = new Map(); // id → { el, corps, coin, o, fin }
  let actif = null, plein = null, perso = false;

  const demonter = (z) => { try { z.fin?.(); } catch {} z.fin = null; z.finAjuste?.(); z.finAjuste = null; };
  const viderCorps = (z) => {
    const o = outil(z.o);
    z.el.style.setProperty("--tile", o?.couleur ?? "#f4f1fb");
    z.coin.innerHTML = o ? o.icone : picto("grip");
    z.coin.title = `${o ? o.nom + " : " : ""}appuie pour le menu, glisse vers l'intérieur pour diviser, vers la zone voisine pour fusionner`;
    z.corps.innerHTML = "";
    z.corps.className = "board-body mt-corps";
  };
  const monter = (z) => {
    demonter(z); viderCorps(z);
    const o = outil(z.o);
    if (!o) { z.corps.classList.add("mt-vide"); z.corps.innerHTML = choixVide(); return; }
    try { z.fin = ctx.monter(z.corps, o, z.dep?.v, (v, dit) => retenir(z, v, dit)) || null; }
    catch (e) { console.warn(e); z.corps.innerHTML = `<p class="hint">Cet outil ne s'ouvre pas dans une zone pour l'instant (${esc(e.message)}).</p>`; }
    z.finAjuste = ajusterZone(z.el, z.corps);
  };
  // v0.264 : l'outil retient ce qu'il montre (ex. le document ouvert) dans le tableau, rouvert avec lui.
  // La zone n'est pas remontée : on met sa clé à jour en même temps que f.dep.
  const retenir = (z, v, dit) => {
    const id = [...zones].find(([, x]) => x === z)?.[0], f = id && trouver(tab().racine, id)?.n;
    if (!f || f.o !== z.o) return;
    if (v) f.dep = { o: f.o, v, dit: dit || "" }; else delete f.dep;
    z.dep = depDe(f); z.cleDep = z.dep ? JSON.stringify(z.dep.v) : "";
    sauver();
  };
  // Taille de l'outil de cette zone (v0.82) : f.e, de 0,1 à 2 ; absent = 100 %.
  const poserEchelle = (z, e) => { if (e && e !== 1) z.corps.style.setProperty("--mt-echelle", e); else z.corps.style.removeProperty("--mt-echelle"); };
  const choixVide = () => `<div class="mt-choix"><button type="button" class="mt-plus-zone" data-a="autre" aria-label="Choisir un outil">${picto("plus")}</button>
    <p>Glisse un outil ici, ou touche +</p></div>`;
  const zone = (f) => {
    let z = zones.get(f.id);
    if (!z) {
      const el = document.createElement("div");
      el.className = "board mt-zone"; el.dataset.z = f.id;
      el.innerHTML = `<div class="board-body mt-corps"></div><button type="button" class="mt-coin" aria-label="Zone : menu, diviser, fusionner"></button>`;
      z = { el, corps: el.firstElementChild, coin: el.lastElementChild, o: undefined, fin: null };
      zones.set(f.id, z);
      brancherCoin(z, f.id);
    }
    const dep = depDe(f), cleDep = dep ? JSON.stringify(dep.v) : "";
    if (z.o !== f.o || (z.cleDep ?? "") !== cleDep) { z.o = f.o; z.dep = dep; z.cleDep = cleDep; monter(z); }
    poserEchelle(z, f.e);
    return z.el;
  };
  const construire = (n) => {
    if (!n.d) return zone(n);
    const el = document.createElement("div");
    el.className = `mt-split mt-${n.d}`; el.dataset.s = n.id;
    const a = construire(n.a), b = construire(n.b);
    a.style.flex = `${n.r} 1 0`; b.style.flex = `${1 - n.r} 1 0`;
    const sep = document.createElement("div");
    sep.className = "mt-sep"; sep.dataset.s = n.id; sep.title = "Glisser pour redimensionner (double appui : moitié-moitié)";
    el.append(a, sep, b);
    return el;
  };
  const rendre = () => {
    const t = tab();
    if (plein && !trouver(t.racine, plein)) plein = null;
    const ids = new Set(feuilles(t.racine).map((f) => f.id));
    for (const [id, z] of zones) if (!ids.has(id)) { demonter(z); z.el.remove(); zones.delete(id); }
    zonesEl.replaceChildren();
    if (plein) { const el = zone(trouver(t.racine, plein).n); el.style.flex = "1 1 0"; zonesEl.append(el); }
    // la racine prend tout : une zone qui était une moitié garde sinon son flex (0.5…) et laisse un vide après une fusion
    else { const el = construire(t.racine); el.style.flex = "1 1 0"; zonesEl.append(el); }
    if (!ids.has(actif)) actif = feuilles(t.racine)[0].id;
    majActif();
    root.querySelector("#mtNom").textContent = t.nom;
    appliquerAffichage(t);
    rendreDock();
    zonesEl.classList.toggle("mt-une", ids.size === 1 || !!plein);
    // les outils qui se calent sur la fenêtre (canvas, cartes) se redimensionnent
    requestAnimationFrame(() => dispatchEvent(new Event("resize")));
  };
  const majActif = () => { for (const [id, z] of zones) z.el.classList.toggle("actif", id === actif); };
  const sauver = () => ctx.save();

  // ---------- ronds flottants et blocs ----------
  // Les groupes système (nav, act) sont créés une fois (la barre d'outils de classe et l'annotation y
  // ajoutent leurs boutons) ; les groupes d'outils sont redessinés.
  const grpSys = (ty) => flot.querySelector(`.mt-sys[data-type=${ty}]`);
  const rendreDock = () => {
    const t = tab(), affiches = new Set(feuilles(t.racine).map((f) => f.o));
    // On garde l'élément de chaque groupe d'un rendu à l'autre : il glisse vers sa nouvelle place au lieu
    // d'être recréé (un élément neuf partait du coin de l'écran, tous les ronds semblaient se recharger).
    const avant = new Map([...flot.querySelectorAll(".mt-grp:not(.mt-sys)")].map((x) => [x.dataset.g, x]));
    const neufs = [];
    for (const g of t.groupes) {
      let el;
      if (g.type) { el = grpSys(g.type); el.dataset.g = g.id; }
      else {
        const ids = garder(g.outils);
        if (!ids.length) continue;
        el = avant.get(g.id); avant.delete(g.id);
        if (!el) { el = document.createElement("div"); el.className = "mt-grp"; el.dataset.g = g.id; el.dataset.mvIgnore = ""; flot.appendChild(el); neufs.push(el); }
        const cle = ids.join(",") + "|" + ids.filter((i) => affiches.has(i)).join(",") + "|" + perso;
        if (el.dataset.cle !== cle) {
          el.dataset.cle = cle;
          el.querySelectorAll(":scope>.mt-ic").forEach((x) => x.remove());
          el.insertAdjacentHTML("beforeend", ids.map(outil).map((o) => `<button type="button" class="mt-ic ${affiches.has(o.id) ? "ouvert" : ""}" data-k="${o.id}" title="${esc(o.nom)}" aria-label="${esc(o.nom)}" data-mv-ignore>${o.icone}${perso ? `<span class="mt-ic-x" data-retirer="${o.id}" aria-label="Retirer">${picto("x")}</span>` : ""}</button>`).join(""));
        }
      }
      el.dataset.bord = g.bord;
      el.classList.toggle("mt-v", VERTICAL(g.bord));
      el.classList.toggle("mt-bloc", !!g.type || garder(g.outils).length > 1);
      let poignee = el.querySelector(":scope>.mt-grip");
      const avecPoignee = perso && (!!g.type || garder(g.outils).length > 1); // un rond seul se prend directement
      if (avecPoignee && !poignee) { poignee = document.createElement("span"); poignee.className = "mt-grip"; poignee.title = "Déplacer ce bloc"; poignee.innerHTML = picto("grip"); el.prepend(poignee); }
      if (!avecPoignee) poignee?.remove();
    }
    root.classList.toggle("mt-edition", perso);
    persoEl.hidden = !perso;
    root.querySelector(".mt-d[data-a=perso]").classList.toggle("on", perso);
    // gouttières : un bord qui porte des ronds garde une bande libre, le contenu n'est jamais dessous
    const occupes = new Set(t.groupes.filter((g) => g.type || garder(g.outils).length).map((g) => g.bord));
    bandes = {};
    for (const el of flot.querySelectorAll(":scope>.mt-grp[data-bord]:not(.mt-aimant)")) {
      const b = el.dataset.bord, ep = VERTICAL(b) ? el.offsetWidth : el.offsetHeight;
      if (ep) bandes[b] = Math.max(bandes[b] ?? 0, ep + 2 * marge());
    }
    zonesEl.style.padding = ["haut", "droite", "bas", "gauche"].map((b) => (occupes.has(b) ? bande(b) : 4) + "px").join(" ");
    if (!posPerso) Object.assign(persoEl.style, { top: (occupes.has("haut") ? bande("haut") + 8 : 12) + "px", left: "", transform: "" });
    rendreLib();
    for (const x of avant.values()) x.remove();
    // un groupe neuf apparaît directement à sa place, sans traverser l'écran
    for (const x of neufs) x.style.transition = "none";
    positionner();
    if (neufs.length) { void flot.offsetWidth; for (const x of neufs) x.style.transition = ""; }
  };
  // place chaque groupe le long de son bord, sans déborder de l'écran ni chevaucher son voisin
  const positionner = () => {
    const W = root.clientWidth, H = root.clientHeight, m = 6, ecart = 6;
    const parBord = {};
    for (const g of tab().groupes) {
      const el = flot.querySelector(`.mt-grp[data-g="${g.id}"]`); if (!el || el.classList.contains("mt-bouge")) continue;
      const L = VERTICAL(g.bord) ? H : W, taille = VERTICAL(g.bord) ? el.offsetHeight : el.offsetWidth;
      (parBord[g.bord] ??= []).push({ g, el, L, taille, debut: Math.min(L - m - taille, Math.max(m, g.pos * L - taille / 2)) });
    }
    for (const liste of Object.values(parBord)) {
      liste.sort((a, b) => a.debut - b.debut);
      for (let i = 1; i < liste.length; i++) liste[i].debut = Math.max(liste[i].debut, liste[i - 1].debut + liste[i - 1].taille + ecart);
      const L = liste[0].L, trop = liste.at(-1).debut + liste.at(-1).taille - (L - m);
      if (trop > 0) for (let i = liste.length - 1; i >= 0; i--) { const lim = i === liste.length - 1 ? L - m - liste[i].taille : liste[i + 1].debut - ecart - liste[i].taille; liste[i].debut = Math.max(m, Math.min(liste[i].debut, lim)); }
      for (const x of liste) placerGroupe(x.el, x.g.bord, (x.debut + x.taille / 2) / L, W, H, m);
    }
  };
  const placerGroupe = (el, bord, pos, W = root.clientWidth, H = root.clientHeight, m = 6) => {
    // centré dans la bande de son bord (la bande est mesurée sur le bloc le plus épais, donc jamais trop étroite)
    const w = el.offsetWidth, h = el.offsetHeight, ep = Math.max(2, Math.round((bande(bord) - (VERTICAL(bord) ? w : h)) / 2));
    const borne = (v, max) => Math.round(Math.min(max - m, Math.max(m, v)));
    let x, y;
    if (VERTICAL(bord)) { y = borne(pos * H - h / 2, H - h); x = bord === "gauche" ? ep : W - w - ep; }
    else { x = borne(pos * W - w / 2, W - w); y = bord === "haut" ? ep : H - h - ep; }
    el.style.transform = `translate(${x}px, ${y}px)`;
  };
  // bord le plus proche d'un point, et position le long de ce bord
  const aimanter = (x, y) => {
    const r = root.getBoundingClientRect(), px = x - r.left, py = y - r.top;
    const d = { gauche: px, droite: r.width - px, haut: py, bas: r.height - py };
    const bord = Object.keys(d).reduce((a, b) => (d[b] < d[a] ? b : a));
    const pos = Math.min(1, Math.max(0, VERTICAL(bord) ? py / r.height : px / r.width));
    return { bord, pos, dist: d[bord] };
  };
  // depuis le dock (sans zone précise) : si l'outil est déjà affiché, on le montre au lieu de le doubler
  const placer = (id, zid) => {
    const t = tab(), deja = feuilles(t.racine).find((f) => f.o === id);
    if (!zid && deja && !plein) { if (deja.id !== actif) { actif = deja.id; majActif(); } coucou(deja.id); return; }
    zid ??= actif;
    const f = trouver(t.racine, zid)?.n; if (!f || f.d) return;
    if (f.o !== id) delete f.e;
    f.o = id; actif = f.id; sauver(); rendre();
  };
  const coucou = (zid) => { const el = zones.get(zid)?.el; if (!el) return; el.classList.remove("coucou"); void el.offsetWidth; el.classList.add("coucou"); };

  // ---------- affichage du tableau (taille de l'interface, du contenu, police) ----------
  const appliquerAffichage = (t) => {
    const a = t.affichage ?? {};
    echelleUI = a.ui ?? 1;
    root.style.setProperty("--mt-ui", echelleUI);
    root.style.setProperty("--mt-texte", a.texte ?? 1);
    const p = POLICES.find(([f]) => f === (a.police ?? "")) ?? POLICES[0];
    root.classList.toggle("mt-police", !!p[0]);
    if (p[0]) root.style.setProperty("--mt-police", `"${p[0]}", "Nunito", system-ui, sans-serif`);
    appliquerContraste(niveauContraste(t));
  };
  // Contraste (vidéoprojecteur pâle) : 0 = normal, 1 = maximum. Avant la v0.60 c'était un oui/non.
  const niveauContraste = (t) => (t.contraste === true ? 0.6 : Math.min(1, Math.max(0, Number(t.contraste) || 0)));
  const appliquerContraste = (k) => {
    root.classList.toggle("mt-contraste", k > 0);
    // gamma > 1 : le blanc reste blanc, le noir reste noir, les pastels et les traits gris foncent
    const g = (1 + k * 1.5).toFixed(2);
    root.querySelectorAll("#mtGamma feComponentTransfer > *").forEach((f) => f.setAttribute("exponent", g));
    root.style.setProperty("--mt-sat", (1 + k * 0.8).toFixed(2));
  };
  const rendreAffichage = () => {
    const a = tab().affichage ?? {};
    const seg = (cle, liste, val) => `<div class="seg" role="group">${liste.map(([v, l]) => `<button type="button" data-aff="${cle}" data-v="${v}" class="${v === val ? "on" : ""}">${l}</button>`).join("")}</div>`;
    root.querySelector("#mtAff").innerHTML = `
      <label><span>Interface</span>${seg("ui", TAILLES_UI, a.ui ?? 1)}</label>
      <label><span>Contenu</span>${seg("texte", TAILLES_TEXTE, a.texte ?? 1)}</label>
      <label><span>Police</span><select data-aff="police">${POLICES.map(([f, l]) => `<option value="${esc(f)}" ${f === (a.police ?? "") ? "selected" : ""} style="font-family:${f ? `'${f}'` : "inherit"}">${esc(l)}</option>`).join("")}</select></label>
      <label class="mt-aff-contraste" title="Pour un vidéoprojecteur pâle : les couleurs et les traits fins ressortent mieux"><span>Contraste</span><input type="range" min="0" max="100" step="5" data-aff="contraste" value="${Math.round(niveauContraste(tab()) * 100)}" aria-label="Contraste"><output>${niveauContraste(tab()) ? `+${Math.round(niveauContraste(tab()) * 100)} %` : "Normal"}</output></label>
      ${rendreSeances()}`;
  };
  // v0.151 : matières liées. Quand une séance d'une de ces matières commence (cahier journal du jour), l'app
  // propose d'ouvrir ce tableau (js/app.js, propositionTableau). Les matières viennent de l'emploi du temps.
  const rendreSeances = () => {
    const t = tab(), liste = ctx.matieres?.() ?? [], choisies = new Set(t.matieres ?? []);
    for (const m of choisies) if (!liste.some(([k]) => k === m)) liste.push([m, m]); // matière qui n'est plus dans l'emploi du temps
    if (!liste.length) return "";
    const autres = new Map(conf().tableaux.filter((x) => x.id !== t.id).flatMap((x) => (x.matieres ?? []).map((m) => [m, x.nom])));
    return `<div class="mt-aff-seances"><span>Proposer pendant ${ctx.aide?.("Quand une séance de ces matières commence (d'après ton cahier journal du jour), l'app propose d'ouvrir ce tableau. Une matière ne va qu'avec un seul tableau.") ?? ""}</span>
      <div class="mt-mat colle">${liste.map(([k, l]) => `<button type="button" data-mat="${esc(k)}" class="${choisies.has(k) ? "on" : ""}" ${autres.has(k) && !choisies.has(k) ? `title="Déjà lié au tableau « ${esc(autres.get(k))} »"` : ""}>${choisies.has(k) ? picto("check") : ""}${esc(l)}${autres.has(k) && !choisies.has(k) ? ` <small>${esc(autres.get(k))}</small>` : ""}</button>`).join("")}</div>
      ${choisies.size ? `<div class="seg" role="group" aria-label="Si Mon tableau est déjà ouvert">${[["proposer", "Me demander"], ["ouvrir", "Changer tout seul"]].map(([v, l]) => `<button type="button" data-quand="${v}" class="${(t.quand ?? "proposer") === v ? "on" : ""}">${l}</button>`).join("")}</div>${ctx.aide?.("Me demander : une petite carte propose le tableau. Changer tout seul : si Mon tableau est déjà ouvert, il passe directement à ce tableau (une carte permet de revenir). Ailleurs dans l'app, on te le propose toujours, sans quitter ta page.") ?? ""}` : ""}
    </div>`;
  };
  root.querySelector("#mtAff").addEventListener("click", (e) => {
    const m = e.target.closest("button[data-mat]"), q = e.target.closest("button[data-quand]");
    if (!m && !q) return;
    const t = tab();
    if (q) t.quand = q.dataset.quand;
    if (m) {
      const k = m.dataset.mat, l = new Set(t.matieres ?? []);
      if (l.has(k)) l.delete(k);
      else { l.add(k); for (const x of conf().tableaux) if (x !== t && x.matieres?.includes(k)) x.matieres = x.matieres.filter((y) => y !== k); }
      t.matieres = [...l];
      if (!t.matieres.length) delete t.matieres;
    }
    sauver(); rendreAffichage();
  });
  const changerAffichage = (cle, v) => {
    const t = tab(); t.affichage = { ...t.affichage, [cle]: v };
    sauver(); appliquerAffichage(t); rendreAffichage(); rendreDock();
    requestAnimationFrame(() => dispatchEvent(new Event("resize")));
  };
  root.querySelector("#mtAff").addEventListener("click", (e) => { const b = e.target.closest("button[data-aff]"); if (b) changerAffichage(b.dataset.aff, Number(b.dataset.v)); });
  root.querySelector("#mtAff").addEventListener("change", (e) => {
    if (e.target.dataset.aff === "police") changerAffichage("police", e.target.value);
    if (e.target.dataset.aff === "contraste") { tab().contraste = Number(e.target.value) / 100; sauver(); }
  });
  // le curseur agit en direct, on enregistre au lâcher (change)
  root.querySelector("#mtAff").addEventListener("input", (e) => {
    if (e.target.dataset.aff !== "contraste") return;
    const k = Number(e.target.value) / 100;
    appliquerContraste(k);
    e.target.nextElementSibling.textContent = k ? `+${Math.round(k * 100)} %` : "Normal";
  });

  // ---------- bibliothèque (fenêtre Personnaliser le tableau) ----------
  const persoEl = root.querySelector("#mtPerso"), lib = root.querySelector("#mtLib"), libQ = root.querySelector(".mt-perso-q");
  const CLE_NOMS = "bagaschool-mt-noms";
  const sansAcc = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const rendreLib = () => {
    if (!perso) return;
    if (!root.querySelector("#mtAff").childElementCount) rendreAffichage();
    const noms = localStorage.getItem(CLE_NOMS) === "1", dans = new Set(outilsDu(tab())), q = sansAcc(libQ.value.trim());
    persoEl.classList.toggle("mt-noms", noms);
    persoEl.querySelector("[data-a=noms]").classList.toggle("on", noms);
    const btn = (o) => `<button type="button" class="mt-ic mt-lib-ic ${dans.has(o.id) ? "dans" : ""}" data-k="${o.id}" title="${esc(o.nom)}" aria-label="${esc(o.nom)}" data-mv-ignore>${o.icone}<span class="mt-lib-nom">${esc(o.nom)}</span></button>`;
    if (q) {
      const r = ctx.outils.filter((o) => sansAcc(`${o.nom} ${o.desc ?? ""}`).includes(q));
      lib.innerHTML = r.length ? `<div class="mt-lib-g">${r.map(btn).join("")}</div>` : `<p class="hint">Aucun outil trouvé.</p>`;
      return;
    }
    lib.innerHTML = ctx.cats.map(([c, ic, nom]) => { const l = ctx.outils.filter((o) => ctx.catOutil(o) === c); return l.length ? `<h4>${ic} ${nom}</h4><div class="mt-lib-g">${l.map(btn).join("")}</div>` : ""; }).join("");
  };
  libQ.addEventListener("input", rendreLib);
  const ajouterOutil = (id) => {
    const t = tab();
    if (outilsDu(t).includes(id)) { const el = flot.querySelector(`.mt-grp .mt-ic[data-k="${id}"]`); el?.classList.remove("coucou"); void el?.offsetWidth; el?.classList.add("coucou"); return; }
    t.groupes.push({ id: uid(), bord: "bas", pos: 0.5, outils: [id] });
    sauver(); rendreDock();
  };
  // la fenêtre se déplace par sa poignée
  let posPerso = null;
  persoEl.querySelector(".mt-perso-poignee").addEventListener("pointerdown", (e) => {
    e.preventDefault();
    const h = e.currentTarget; h.setPointerCapture(e.pointerId);
    const r = persoEl.getBoundingClientRect(), R = root.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
    const bouge = (ev) => {
      const k = R.width / (root.offsetWidth || R.width) || 1; // miniature (v0.189) : les px écran sont réduits
      posPerso = { x: Math.min(R.width - 80 * k, Math.max(-r.width + 120 * k, ev.clientX - R.left - dx)) / k, y: Math.min(R.height - 50 * k, Math.max(0, ev.clientY - R.top - dy)) / k };
      Object.assign(persoEl.style, { left: posPerso.x + "px", top: posPerso.y + "px", transform: "none" });
    };
    const fin = () => { h.removeEventListener("pointermove", bouge); h.removeEventListener("pointerup", fin); h.removeEventListener("pointercancel", fin); };
    h.addEventListener("pointermove", bouge); h.addEventListener("pointerup", fin); h.addEventListener("pointercancel", fin);
  });

  // ---------- opérations sur les zones ----------
  const diviser = (zid, d, r = 0.5, nouvelleAvant = false) => {
    const t = tab(), { n, parent } = trouver(t.racine, zid) ?? {};
    if (!n) return;
    const neuve = F(null), c = C(d, r, nouvelleAvant ? neuve : n, nouvelleAvant ? n : neuve);
    if (!parent) t.racine = c; else parent[parent.a === n ? "a" : "b"] = c;
    plein = null; actif = neuve.id; sauver(); rendre();
  };
  // outil lâché sur le bord d'une zone : la zone se divise, l'outil arrive de ce côté
  const insererACote = (zid, id, cote) => {
    const t = tab(), { n, parent } = trouver(t.racine, zid) ?? {};
    if (!n) return;
    const neuve = F(id), avant = cote === "gauche" || cote === "haut";
    const c = C(VERTICAL(cote) ? "row" : "col", 0.5, avant ? neuve : n, avant ? n : neuve);
    if (!parent) t.racine = c; else parent[parent.a === n ? "a" : "b"] = c;
    plein = null; actif = neuve.id; sauver(); rendre();
  };
  // Fusion à la Blender : deux zones fusionnent dès qu'elles partagent un bord entier (même hauteur côte à
  // côte, ou même largeur l'une sur l'autre), même si elles ne viennent pas de la même division. On calcule
  // le rectangle de chaque zone, on remplace les deux par leur union, puis on reconstruit l'arbre des coupes.
  const proche = (a, b) => Math.abs(a - b) < 1e-4;
  const rectangles = (n, x = 0, y = 0, w = 1, h = 1, out = new Map()) => {
    if (!n.d) { out.set(n.id, { f: n, x, y, w, h }); return out; }
    if (n.d === "row") { rectangles(n.a, x, y, w * n.r, h, out); rectangles(n.b, x + w * n.r, y, w * (1 - n.r), h, out); }
    else { rectangles(n.a, x, y, w, h * n.r, out); rectangles(n.b, x, y + h * n.r, w, h * (1 - n.r), out); }
    return out;
  };
  const bordCommun = (A, B) =>
    (proche(A.y, B.y) && proche(A.h, B.h) && (proche(A.x + A.w, B.x) || proche(B.x + B.w, A.x))) ||
    (proche(A.x, B.x) && proche(A.w, B.w) && (proche(A.y + A.h, B.y) || proche(B.y + B.h, A.y)));
  const voisines = (zid) => {
    const R = rectangles(tab().racine), A = R.get(zid);
    return A ? [...R.values()].filter((r) => r.f.id !== zid && bordCommun(A, r)).map((r) => r.f) : [];
  };
  // arbre de coupes à partir de rectangles qui pavent la région (null si aucune coupe droite n'est possible)
  const reconstruire = (liste, x, y, w, h) => {
    if (liste.length === 1) return liste[0].f;
    for (const d of ["row", "col"]) {
      const debut = d === "row" ? x : y, fin = d === "row" ? x + w : y + h;
      const fins = [...new Set(liste.map((r) => (d === "row" ? r.x + r.w : r.y + r.h)))].filter((c) => c > debut + 1e-4 && c < fin - 1e-4);
      for (const c of fins) {
        const a = liste.filter((r) => (d === "row" ? r.x + r.w : r.y + r.h) <= c + 1e-4), b = liste.filter((r) => (d === "row" ? r.x : r.y) >= c - 1e-4);
        if (a.length + b.length !== liste.length) continue;
        const A = d === "row" ? reconstruire(a, x, y, c - x, h) : reconstruire(a, x, y, w, c - y);
        const B = d === "row" ? reconstruire(b, c, y, x + w - c, h) : reconstruire(b, x, c, w, y + h - c);
        if (A && B) return C(d, (c - debut) / (fin - debut), A, B);
      }
    }
    return null;
  };
  // zid absorbe bid (la zone qu'on tire garde son outil, comme dans Blender)
  const fusionner = (zid, bid = voisines(zid)[0]?.id) => {
    const t = tab(), R = rectangles(t.racine), A = R.get(zid), B = R.get(bid);
    if (!A || !B || !bordCommun(A, B)) return false;
    const x = Math.min(A.x, B.x), y = Math.min(A.y, B.y);
    R.delete(bid);
    R.set(zid, { f: A.f, x, y, w: Math.max(A.x + A.w, B.x + B.w) - x, h: Math.max(A.y + A.h, B.y + B.h) - y });
    const r = reconstruire([...R.values()], 0, 0, 1, 1);
    if (!r) return false;
    t.racine = r; plein = null; actif = zid; sauver(); rendre(); return true;
  };

  // Coin de zone : appui = menu ; glisser dedans = diviser ; glisser dans la voisine = fusionner.
  const brancherCoin = (z, zid) => {
    z.coin.addEventListener("pointerdown", (e) => {
      if (e.button > 0) return;
      e.preventDefault(); e.stopPropagation();
      z.coin.setPointerCapture(e.pointerId);
      const x0 = e.clientX, y0 = e.clientY, r = z.el.getBoundingClientRect();
      let geste = null, guide = null, cibleF = null;
      const nettoyer = () => { guide?.remove(); guide = null; zonesEl.querySelectorAll(".mt-absorbe,.mt-refus").forEach((x) => x.classList.remove("mt-absorbe", "mt-refus")); };
      const bouge = (ev) => {
        const x = ev.clientX, y = ev.clientY;
        if (!geste && Math.hypot(x - x0, y - y0) < 14) return;
        nettoyer(); geste = null; cibleF = null;
        const dedans = x > r.left && x < r.right && y > r.top && y < r.bottom;
        if (dedans) {
          const d = Math.abs(x - x0) >= Math.abs(y - y0) ? "row" : "col";
          const ratio = d === "row" ? (x - r.left) / r.width : (y - r.top) / r.height;
          geste = { type: "diviser", d, r: Math.min(1 - MIN, Math.max(MIN, ratio)) };
          guide = document.createElement("div");
          guide.className = `mt-guide mt-guide-${d}`;
          guide.style.setProperty("--p", geste.r * 100 + "%");
          z.el.appendChild(guide);
        } else {
          const sous = document.elementFromPoint(x, y)?.closest(".mt-zone");
          if (!sous || sous === z.el) return;
          geste = { type: voisines(zid).some((v) => v.id === sous.dataset.z) ? "fusion" : "refus", cible: sous.dataset.z };
          sous.classList.add(geste.type === "fusion" ? "mt-absorbe" : "mt-refus");
          cibleF = sous;
        }
      };
      const fin = (ev) => {
        z.coin.removeEventListener("pointermove", bouge);
        z.coin.removeEventListener("pointerup", fin);
        z.coin.removeEventListener("pointercancel", fin);
        nettoyer();
        if (ev.type === "pointercancel") return;
        if (!geste) { actif = zid; majActif(); menuZone(zid, z.coin); return; }
        if (geste.type === "diviser") diviser(zid, geste.d, geste.r, true);
        else if (geste.type === "fusion") fusionner(zid, geste.cible);
        else if (cibleF) message("Pour fusionner, les deux zones doivent partager un bord entier : même hauteur côte à côte, ou même largeur l'une sur l'autre.");
      };
      z.coin.addEventListener("pointermove", bouge);
      z.coin.addEventListener("pointerup", fin);
      z.coin.addEventListener("pointercancel", fin);
    });
  };

  // ---------- menus (au-dessus du dock ou à côté d'un coin) ----------
  const fermerPop = () => { pop.hidden = true; pop.innerHTML = ""; pop.onclick = null; };
  const ouvrirPop = (html, depuis, onclick) => {
    pop.innerHTML = html; pop.hidden = false; pop.onclick = onclick;
    const r = depuis.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight;
    const bord = depuis.closest(".mt-grp")?.dataset.bord;
    const bx = (v) => Math.round(Math.min(innerWidth - w - 8, Math.max(8, v))), by = (v) => Math.round(Math.min(innerHeight - h - 8, Math.max(8, v)));
    let x = r.left, y = r.top > innerHeight / 2 ? r.top - h - 8 : r.bottom + 6; // coin de zone
    if (bord === "gauche") { x = r.right + 8; y = r.top; }
    if (bord === "droite") { x = r.left - w - 8; y = r.top; }
    if (bord === "haut") y = r.bottom + 8;
    if (bord === "bas") y = r.top - h - 8;
    pop.style.left = bx(x) + "px"; pop.style.top = by(y) + "px";
  };
  const message = (txt) => {
    const m = document.createElement("div");
    m.className = "mt-msg"; m.textContent = txt; root.appendChild(m);
    setTimeout(() => m.remove(), 3800);
  };
  const menuZone = (zid, depuis) => {
    const f = trouver(tab().racine, zid).n, o = outil(f.o), v = voisines(zid).length > 0, seule = !trouver(tab().racine, zid).parent;
    ouvrirPop(`<div class="mt-pop-t">${o ? `${o.icone} ${esc(o.nom)}` : "Zone vide"}</div>
      <button data-z="outil">${picto("search")} ${o ? "Changer d'outil" : "Choisir un outil"}</button>
      <button data-z="row">${picto("columns-2")} Diviser : côte à côte</button>
      <button data-z="col">${picto("rows-2")} Diviser : dessus, dessous</button>
      <button data-z="fusion" ${v ? "" : "disabled"}>${picto("merge")} Fusionner avec la voisine</button>
      ${seule ? "" : `<button data-z="plein">${plein ? `${picto("minimize-2")} Revenir aux zones` : `${picto("maximize-2")} Agrandir cette zone`}</button>`}
      ${o ? `<button data-z="vider">${picto("x")} Retirer l'outil</button>` : ""}
      ${seule ? "" : `<button data-z="fermer">${picto("trash-2")} Supprimer la zone</button>`}
      ${v || seule ? "" : `<p class="mt-pop-h">Aucune zone ne partage un bord entier avec celle-ci.</p>`}
      ${o ? `<span class="mt-pop-sep"></span>${echelleHTML(f.e ?? 1)}` : ""}`,
    depuis, (e) => {
      const a = e.target.closest("button")?.dataset.z; if (!a) return;
      fermerPop();
      if (a === "outil") choisirOutil(o ? "Changer d'outil" : "Choisir un outil", (id) => placer(id, zid));
      if (a === "row" || a === "col") diviser(zid, a);
      if (a === "fusion") fusionner(zid);
      if (a === "plein") { plein = plein ? null : zid; rendre(); }
      if (a === "vider") { f.o = null; delete f.e; sauver(); rendre(); }
      if (a === "fermer") { const w = voisines(zid)[0]; const { parent } = trouver(tab().racine, zid); const autre = parent.a.id === zid ? parent.b : parent.a; if (!(w && fusionner(w.id, zid))) supprimerSousArbre(parent, autre); }
    });
    const ech = pop.querySelector(".echelle");
    if (ech) brancherEchelle(ech, {
      apercu: (e) => { const z = zones.get(zid); if (z) poserEchelle(z, e); },
      fixer: (e) => { if (e === 1) delete f.e; else f.e = e; sauver(); },
    });
  };
  // supprimer une zone dont la voisine est elle-même divisée : la voisine (sous-arbre) prend toute la place
  const supprimerSousArbre = (parent, autre) => {
    const t = tab(), gp = trouver(t.racine, parent.id).parent;
    if (!gp) t.racine = autre; else gp[gp.a === parent ? "a" : "b"] = autre;
    sauver(); rendre();
  };

  const menuTableaux = (depuis) => {
    const c = conf();
    ouvrirPop(`<div class="mt-pop-t">Mes tableaux</div>
      ${c.tableaux.map((t) => `<button data-t="${t.id}" class="${t.id === c.actif ? "on" : ""}">${t.id === c.actif ? picto("check") : picto("layout-dashboard")} ${esc(t.nom)}</button>`).join("")}
      <span class="mt-pop-sep"></span>
      <button data-m="nouveau">${picto("plus")} Nouveau tableau</button>
      <button data-m="renommer">${picto("pencil")} Renommer</button>
      <button data-m="dupliquer">${picto("copy")} Dupliquer</button>
      <button data-m="supprimer" ${c.tableaux.length > 1 ? "" : "disabled"}>${picto("trash-2")} Supprimer ce tableau</button>`,
    depuis, (e) => {
      const b = e.target.closest("button"); if (!b) return;
      fermerPop();
      if (b.dataset.t) { if (b.dataset.t !== c.actif) changerTableau(b.dataset.t); return; }
      const m = b.dataset.m, t = tab();
      if (m === "nouveau") nouveauTableau();
      if (m === "renommer") nommer("Renommer le tableau", t.nom, (nom) => { t.nom = nom; sauver(); rendre(); });
      if (m === "dupliquer") { const d = { ...structuredClone(t), id: uid(), nom: `${t.nom} (copie)` }; d.racine = copieArbre(t.racine); c.tableaux.push(d); changerTableau(d.id); }
      if (m === "supprimer" && confirm(`Supprimer le tableau « ${t.nom} » ?`)) { c.tableaux = c.tableaux.filter((x) => x !== t); c.actif = c.tableaux[0].id; changerTableau(c.actif); }
    });
  };
  const changerTableau = (id) => {
    for (const z of zones.values()) { demonter(z); z.el.remove(); }
    zones.clear(); plein = null; actif = null;
    conf().actif = id; sauver(); rendre();
  };
  const nommer = (titre, val, ok) => {
    ctx.openModal(`<form class="mt-form"><h3>${esc(titre)}</h3><label>Nom<input name="nom" value="${esc(val)}" maxlength="40" required></label>
      <div class="actions"><button type="button" class="ghost" data-close>Annuler</button><button class="primary">Enregistrer</button></div></form>`, (m) => {
      m.querySelector("form").onsubmit = (e) => { e.preventDefault(); const v = e.target.nom.value.trim(); if (!v) return; ctx.closeModal(true); ok(v); };
    });
  };
  const nouveauTableau = () => {
    ctx.openModal(`<form class="mt-form"><h3>Nouveau tableau</h3>
      <label>Nom<input name="nom" placeholder="Par exemple : Maths CM1, Anglais…" maxlength="40"></label>
      <p class="field-label">Pour commencer</p>
      <div class="mt-modeles">${MODELES.map((m, k) => `<label><input type="radio" name="m" value="${m.id}" ${k ? "" : "checked"}><span><b>${esc(m.nom)}</b><small>${esc(m.desc)}</small></span></label>`).join("")}
        <label><input type="radio" name="m" value="vide"><span><b>Vide</b><small>Une seule zone, les mêmes outils que ce tableau</small></span></label></div>
      <div class="actions"><button type="button" class="ghost" data-close>Annuler</button><button class="primary">Créer</button></div></form>`, (m) => {
      m.querySelector("form").onsubmit = (e) => {
        e.preventDefault();
        const choix = e.target.m.value, md = MODELES.find((x) => x.id === choix), nom = e.target.nom.value.trim();
        const t = md ? depuisModele(md, nom || md.nom) : { id: uid(), nom: nom || "Mon tableau", groupes: structuredClone(tab().groupes), racine: F(null) };
        ctx.closeModal(true);
        conf().tableaux.push(t); changerTableau(t.id);
      };
    });
  };

  // Sélecteur d'outil (modale) : recherche + catégories.
  const choisirOutil = (titre, ok) => {
    const sans = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
    ctx.openModal(`<div class="mt-picker"><h3>${esc(titre)}</h3>
      <input type="search" class="mt-q" placeholder="Chercher : minuteur, carte, conjugaison…" autocomplete="off">
      <div class="mt-liste"></div>
      <div class="actions"><button type="button" class="ghost" data-close>Fermer</button></div></div>`, (m) => {
      const liste = m.querySelector(".mt-liste"), q = m.querySelector(".mt-q");
      const btn = (o) => `<button type="button" data-o="${o.id}"><span>${o.icone}</span>${esc(o.nom)}</button>`;
      const dessiner = () => {
        const s = sans(q.value.trim());
        if (s) { const r = ctx.outils.filter((o) => sans(`${o.nom} ${o.desc ?? ""}`).includes(s)); liste.innerHTML = r.length ? `<div class="mt-g">${r.map(btn).join("")}</div>` : `<p class="hint">Aucun outil trouvé.</p>`; return; }
        liste.innerHTML = ctx.cats.map(([c, ic, nom]) => { const l = ctx.outils.filter((o) => ctx.catOutil(o) === c); return l.length ? `<h4>${ic} ${nom}</h4><div class="mt-g">${l.map(btn).join("")}</div>` : ""; }).join("");
      };
      q.oninput = dessiner; dessiner();
      liste.onclick = (e) => { const b = e.target.closest("[data-o]"); if (!b) return; ctx.closeModal(true); ok(b.dataset.o); };
    });
  };
  const retirerOutil = (id) => {
    const t = tab();
    for (const g of t.groupes) g.outils = g.outils.filter((x) => x !== id);
    t.groupes = t.groupes.filter((g) => g.type || g.outils.length);
  };

  // ---------- événements ----------
  root.addEventListener("pointerdown", (e) => {
    const z = e.target.closest(".mt-zone");
    if (z && z.dataset.z !== actif) { actif = z.dataset.z; majActif(); }
    if (!pop.hidden && !pop.contains(e.target) && !e.target.closest("[data-a=tableaux],.mt-coin")) fermerPop();
  }, true);
  root.addEventListener("click", (e) => {
    const x = e.target.closest("[data-retirer]");
    if (x) { e.stopPropagation(); retirerOutil(x.dataset.retirer); sauver(); rendreDock(); return; }
    if (performance.now() < sansClicJusqua) return; // clic qui suit un glisser
    const li = e.target.closest(".mt-lib-ic");
    if (li) { ajouterOutil(li.dataset.k); return; }
    const ic = e.target.closest(".mt-ic");
    if (ic) { if (!perso) placer(ic.dataset.k); return; }
    const a = e.target.closest("[data-a]")?.dataset.a;
    if (!a) return;
    if (a === "autre") { const zid = e.target.closest(".mt-zone").dataset.z; choisirOutil("Choisir un outil", (id) => placer(id, zid)); }
    if (a === "quitter") ctx.quitter();
    if (a === "tableaux") { if (pop.hidden) menuTableaux(e.target.closest("[data-a]")); else fermerPop(); }
    if (a === "perso") { perso = !perso; if (!perso) libQ.value = ""; else rendreAffichage(); rendreDock(); }
    if (a === "noms") { localStorage.setItem(CLE_NOMS, localStorage.getItem(CLE_NOMS) === "1" ? "0" : "1"); rendreLib(); }
    if (a === "diviser") diviser(actif, "row", 0.5, true);
    if (a === "aide") visite();
    if (a === "turing") ctx.turing?.();
    if (a === "plein") {
      if (document.fullscreenElement) document.exitFullscreen?.();
      else { try { document.documentElement.requestFullscreen?.()?.catch?.(() => {}); } catch {} }
    }
  });
  // Séparateurs : glisser pour redimensionner, double appui pour revenir à moitié-moitié.
  let dernierSep = 0;
  zonesEl.addEventListener("pointerdown", (e) => {
    const sep = e.target.closest(".mt-sep"); if (!sep) return;
    e.preventDefault();
    const n = trouver(tab().racine, sep.dataset.s)?.n, split = sep.parentElement; if (!n) return;
    const [a, , b] = split.children;
    if (performance.now() - dernierSep < 350) { n.r = 0.5; a.style.flex = "0.5 1 0"; b.style.flex = "0.5 1 0"; sauver(); dispatchEvent(new Event("resize")); return; }
    dernierSep = performance.now();
    sep.setPointerCapture(e.pointerId); sep.classList.add("tire");
    const r = split.getBoundingClientRect();
    const bouge = (ev) => {
      const p = n.d === "row" ? (ev.clientX - r.left) / r.width : (ev.clientY - r.top) / r.height;
      n.r = Math.min(1 - MIN, Math.max(MIN, p));
      a.style.flex = `${n.r} 1 0`; b.style.flex = `${1 - n.r} 1 0`;
    };
    const fin = () => { sep.removeEventListener("pointermove", bouge); sep.removeEventListener("pointerup", fin); sep.removeEventListener("pointercancel", fin); sep.classList.remove("tire"); sauver(); dispatchEvent(new Event("resize")); };
    sep.addEventListener("pointermove", bouge); sep.addEventListener("pointerup", fin); sep.addEventListener("pointercancel", fin);
  });
  // Glisser un rond ou un bloc (pointer events : souris, doigt, stylet de TBI).
  // - un rond sur une zone : l'outil s'y affiche ; sur le bord d'une zone : la zone se divise ;
  // - en personnalisation, un rond près d'un bord de l'écran : nouveau rond à cet endroit ; sur un autre rond
  //   ou un bloc : il rejoint ce bloc ; une poignée de bloc : le bloc entier glisse le long des bords.
  let geste = null, sansClicJusqua = 0;
  const BANDE = 0.25; // quart de la zone près d'un bord = diviser
  const nettoyerApercu = () => {
    root.querySelectorAll(".mt-apercu,.mt-aimant").forEach((x) => x.remove());
    root.querySelectorAll(".mt-grp.survol").forEach((x) => x.classList.remove("survol"));
  };
  const cibleSous = (x, y) => {
    const t = tab();
    const sous = document.elementFromPoint(x, y);
    if (perso) {
      const grp = sous?.closest(".mt-grp:not(.mt-sys)");
      if (grp && grp.dataset.g !== geste.gid) return { type: "bloc", gid: grp.dataset.g, el: grp, avant: sous.closest(".mt-ic")?.dataset.k };
      if (grp && geste.gid && grp.dataset.g === geste.gid && garder(t.groupes.find((g) => g.id === geste.gid).outils).length > 1) return { type: "bloc", gid: grp.dataset.g, el: grp, avant: sous.closest(".mt-ic")?.dataset.k };
      const a = aimanter(x, y);
      if (a.dist < Math.max(bande(a.bord), gouttiere()) + 10) return { type: "bord", ...a };
    }
    const z = sous?.closest(".mt-zone");
    if (!z) return null;
    const r = z.getBoundingClientRect(), rx = (x - r.left) / r.width, ry = (y - r.top) / r.height;
    const d = { gauche: rx, droite: 1 - rx, haut: ry, bas: 1 - ry };
    const cote = Object.keys(d).reduce((p, q) => (d[q] < d[p] ? q : p));
    return { type: "zone", zid: z.dataset.z, el: z, cote: d[cote] < BANDE ? cote : null };
  };
  const apercu = (c) => {
    nettoyerApercu();
    if (!c) return;
    if (c.type === "zone") {
      const a = document.createElement("div");
      a.className = `mt-apercu ${c.cote ? "mt-ap-" + c.cote : ""}`;
      a.innerHTML = `<span>${c.cote ? "Diviser : l'outil ici" : "Afficher ici"}</span>`;
      c.el.appendChild(a);
    } else if (c.type === "bloc") c.el.classList.add("survol");
    else if (c.type === "bord") {
      const m = document.createElement("div");
      m.className = "mt-aimant mt-grp"; m.dataset.bord = c.bord;
      m.innerHTML = `<span class="mt-ic"></span>`;
      flot.appendChild(m); placerGroupe(m, c.bord, c.pos);
    }
  };
  root.addEventListener("pointerdown", (e) => {
    if (e.button > 0) return;
    const grip = perso && e.target.closest(".mt-grip"), ic = !grip && e.target.closest(".mt-ic[data-k]");
    if (!grip && !ic) return;
    if (e.target.closest("[data-retirer]")) return;
    const grp = (grip || ic).closest(".mt-grp"); // null pour un outil de la bibliothèque
    if (!grp && !ic.closest(".mt-lib")) return;
    geste = { id: e.pointerId, x0: e.clientX, y0: e.clientY, src: grip ? grp : ic, grp, gid: grp?.dataset.g ?? null, k: ic ? ic.dataset.k : null, bloc: !!grip, parti: false, lib: !grp };
    if (grip) e.preventDefault();
  });
  root.addEventListener("pointermove", (e) => {
    const g = geste; if (!g || e.pointerId !== g.id) return;
    if (!g.parti) {
      if (Math.hypot(e.clientX - g.x0, e.clientY - g.y0) < (e.pointerType === "mouse" ? 6 : 10)) return;
      g.parti = true;
      try { g.src.setPointerCapture(e.pointerId); } catch {}
      const r = g.src.getBoundingClientRect();
      g.ox = g.x0 - r.left; g.oy = g.y0 - r.top;
      if (!g.bloc) {
        g.fant = g.src.cloneNode(true); g.fant.querySelector(".mt-ic-x")?.remove(); g.fant.querySelector(".mt-lib-nom")?.remove();
        if (g.lib) { g.ox = g.oy = 24; g.fant.classList.remove("mt-lib-ic"); g.fant.style.width = g.fant.style.height = "48px"; } // un rond sous le doigt
        g.fant.classList.add("mt-fantome"); if (!g.lib) { g.fant.style.width = r.width + "px"; g.fant.style.height = r.height + "px"; }
        document.body.appendChild(g.fant); g.src.classList.add("mt-parti");
      } else g.grp.classList.add("mt-bouge");
      document.documentElement.classList.add("glisse-actif");
      fermerPop();
    }
    e.preventDefault();
    if (g.bloc) { const a = aimanter(e.clientX, e.clientY); g.cible = a; g.grp.dataset.bord = a.bord; g.grp.classList.toggle("mt-v", VERTICAL(a.bord)); placerGroupe(g.grp, a.bord, a.pos); return; }
    g.fant.style.transform = `translate(${e.clientX - g.ox}px, ${e.clientY - g.oy}px) scale(1.08)`;
    g.cible = cibleSous(e.clientX, e.clientY);
    apercu(g.cible);
  });
  const finGeste = (e) => {
    const g = geste; if (!g || e.pointerId !== g.id) return;
    geste = null;
    if (!g.parti) return; // simple appui : le clic fait le reste
    sansClicJusqua = performance.now() + 300;
    nettoyerApercu(); g.fant?.remove(); g.src.classList.remove("mt-parti"); g.grp?.classList.remove("mt-bouge");
    document.documentElement.classList.remove("glisse-actif");
    if (e.type === "pointercancel") { rendreDock(); return; }
    const t = tab(), c = g.cible;
    if (g.bloc) { const gr = t.groupes.find((x) => x.id === g.gid); if (c && gr) { gr.bord = c.bord; gr.pos = c.pos; } sauver(); rendreDock(); return; }
    if (!c) return;
    if (c.type === "zone") { if (c.cote) insererACote(c.zid, g.k, c.cote); else placer(g.k, c.zid); return; }
    // personnalisation : déplacer le rond
    retirerOutil(g.k);
    if (c.type === "bloc") {
      const cible = t.groupes.find((x) => x.id === c.gid) ?? (t.groupes.push({ id: c.gid, bord: "bas", pos: 0.5, outils: [] }), t.groupes.at(-1));
      const i = c.avant && c.avant !== g.k ? cible.outils.indexOf(c.avant) : -1;
      cible.outils.splice(i < 0 ? cible.outils.length : i, 0, g.k);
    } else t.groupes.push({ id: uid(), bord: c.bord, pos: c.pos, outils: [g.k] });
    sauver(); rendreDock();
  };
  root.addEventListener("pointerup", finGeste);
  root.addEventListener("pointercancel", finGeste);
  // ---------- visite guidée (première ouverture, puis bouton ?) ----------
  const CLE_VISITE = "bagaschool-mt-visite";
  let finVisite = null;
  const q = (sel) => () => root.querySelector(sel);
  const ETAPES = [
    { icone: ico("sec-tableau"), titre: "Bienvenue dans Mon tableau", texte: "Ton espace pour projeter : plusieurs outils à l'écran en même temps, rangés comme tu veux. Petit tour en une minute." },
    { cible: q(".mt-zone"), icone: picto("layout-dashboard"), titre: "Les zones", texte: "Chaque zone affiche un outil. L'écran peut en avoir une seule ou plusieurs, côte à côte ou l'une sur l'autre." },
    { cible: q(".mt-grp:not(.mt-sys)"), icone: picto("pointer"), titre: "Tes outils", texte: "Touche un rond pour l'ouvrir dans la zone active. Glisse-le sur une zone pour l'y mettre, ou sur le bord d'une zone pour la couper en deux." },
    { cible: () => zones.get(actif)?.el.querySelector(".mt-coin") ?? root.querySelector(".mt-coin"), icone: picto("columns-2"), titre: "Le coin d'une zone", texte: "Touche-le pour le menu de la zone. Glisse-le vers l'intérieur pour diviser la zone, ou vers la zone d'à côté pour les fusionner." },
    { cible: q(".mt-sep"), icone: picto("arrow-left-right"), titre: "Changer la taille", texte: "Glisse la barre entre deux zones pour agrandir l'une ou l'autre. Deux appuis rapides : moitié-moitié." },
    { cible: q("[data-a=diviser]"), icone: picto("columns-2"), titre: "Diviser en deux", texte: "L'outil ouvert passe à droite, une place libre apparaît à gauche." },
    { cible: q(".mt-sys [data-a=perso]"), icone: picto("settings"), titre: "Personnaliser", texte: "La bibliothèque de tous les outils, à glisser où tu veux. Tu y règles aussi la taille de l'interface, du texte, la police et le contraste." },
    { cible: q("[data-a=tableaux]"), icone: picto("layout-dashboard"), titre: "Tes tableaux", texte: "Un tableau par matière ou par moment de la journée. Tu en changes ici, même pendant la projection." },
    { cible: q("[data-a=plein]"), icone: picto("maximize"), titre: "Plein écran", texte: "Pour projeter sans rien autour." },
    { cible: q("[data-a=aide]"), icone: picto("circle-help"), titre: "Revoir la visite", texte: "Ce bouton relance ce petit tour quand tu veux." },
  ];
  const visite = () => {
    finVisite?.(); fermerPop();
    if (perso) { perso = false; libQ.value = ""; rendreDock(); }
    finVisite = lancerVisite(ETAPES, { fin: () => { localStorage.setItem(CLE_VISITE, "1"); finVisite = null; } });
  };
  const premiereVisite = localStorage.getItem(CLE_VISITE) ? 0 : setTimeout(() => { if (root.isConnected) visite(); }, 700);

  // v0.189 (Kiara 2026-12-09) : sur un petit écran, le tableau garde la mise en page d'un TBI (1280 × 720) et il est réduit
  // d'un bloc, comme une miniature du vrai tableau. La barre du bas de l'app reste visible en dessous.
  let miniAvant = false;
  const miniature = () => {
    const mini = innerWidth < 900 || innerHeight < 500, de = document.documentElement;
    document.body.classList.toggle("mt-mini-on", mini);
    if (!mini) { for (const k of ["width", "height", "transform", "left", "top", "right", "bottom"]) root.style[k] = ""; de.style.removeProperty("--mt-h"); de.style.removeProperty("--mt-s"); de.style.removeProperty("--mt-top"); }
    if (mini !== miniAvant) { miniAvant = mini; dispatchEvent(new Event("mt-mini")); } // la bulle Turing de l'app revient en miniature
    if (!mini) return;
    const haut = document.querySelector(".topbar")?.offsetHeight || 0; // v0.191 : en portrait, la barre du haut (bouton menu) reste au-dessus
    const s = Math.min(innerWidth / MINI_L, (innerHeight - haut - 4) / MINI_H);
    de.style.setProperty("--mt-top", haut + "px");
    Object.assign(root.style, { width: MINI_L + "px", height: MINI_H + "px", right: "auto", bottom: "auto", top: haut + "px",
      left: Math.max(0, (innerWidth - MINI_L * s) / 2) + "px", transform: `scale(${s})` });
    de.style.setProperty("--mt-h", Math.round(MINI_H * s) + "px"); de.style.setProperty("--mt-s", String(s));
  };
  const surResize = () => { miniature(); positionner(); };
  addEventListener("resize", surResize);
  const echap = (e) => { if (e.key === "Escape" && !pop.hidden) fermerPop(); };
  document.addEventListener("keydown", echap);
  // v0.151 : l'app demande de changer de tableau (séance qui commence) sans remonter toute la page
  const surChanger = (e) => { if (conf().tableaux.some((t) => t.id === e.detail) && e.detail !== conf().actif) changerTableau(e.detail); };
  addEventListener("mt-changer", surChanger);
  // v0.183 : Turing a créé, changé ou retiré un tableau (aperçu, validation, refus) : on redessine, sur le tableau demandé s'il existe
  const surRafraichir = (e) => {
    const c = conf(), veut = e.detail && c.tableaux.some((t) => t.id === e.detail) ? e.detail : c.actif;
    for (const z of zones.values()) { demonter(z); z.el.remove(); }
    zones.clear(); plein = null; actif = null; c.actif = veut; fermerPop(); rendre();
  };
  addEventListener("mt-rafraichir", surRafraichir);

  miniature();
  rendre();
  const finTap = ctx.tapFiable(root);
  const finBarre = ctx.installerBarre(root, ctx.ctxBarre, actions);
  const finAnnot = ctx.installerAnnotation(root, { corps: zonesEl, tete: actions, bulle: true });

  return () => {
    clearTimeout(premiereVisite); finVisite?.();
    finAnnot(); finBarre(); finTap();
    removeEventListener("resize", surResize);
    removeEventListener("mt-changer", surChanger);
    removeEventListener("mt-rafraichir", surRafraichir);
    document.removeEventListener("keydown", echap);
    for (const z of zones.values()) demonter(z);
    zones.clear();
    document.body.classList.remove("mt-on", "mt-mini-on");
    document.documentElement.style.removeProperty("--mt-h"); document.documentElement.style.removeProperty("--mt-s");
    if (document.fullscreenElement) document.exitFullscreen?.().catch?.(() => {});
  };
}
