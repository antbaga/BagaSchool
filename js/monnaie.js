// Maths « La monnaie » (CP à CM2) : pièces et billets en euros à manipuler au tableau.
// Modes : payer un prix, rendre la monnaie (avec la méthode du commerçant), compter une somme, manipuler librement.
// Remplace l'ancien jeu « La monnaie » de jeux.js (même id, donc mêmes favoris et même logo).
// Les pièces et billets sont dessinés en CSS (css/monnaie.css) : reconnaissables, sans reproduire les vrais.
// Tailles proportionnelles aux vraies (diamètres des pièces, formats des billets), en unité --mo-u = 1 mm.
// Tous les montants sont des entiers en centimes.
import { niveauJeux, segNiveau, surNiveau } from "./niveau.js";
import { picto } from "./pictos.js";
import { illu, aIllu } from "./illus.js";
import { glisser } from "./glisser.js";

// ---------- pièces et billets ----------
const DIAM = { 1: 16.25, 2: 18.75, 5: 21.25, 10: 19.75, 20: 22.25, 50: 24.25, 100: 23.25, 200: 25.75 }; // mm
const BILLETS = { 500: [120, 62], 1000: [127, 67], 2000: [133, 72], 5000: [140, 77], 10000: [147, 77], 20000: [153, 77] }; // mm
const NB = " ";
export const euro = (c) => {
  const e = Math.floor(c / 100), r = c % 100;
  const ent = String(e).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return r ? `${ent},${String(r).padStart(2, "0")}${NB}€` : `${ent}${NB}€`;
};
const nomValeur = (v) => (v >= 100 ? `${v / 100}${NB}€` : `${v}${NB}c`);
// Une pièce ou un billet. attrs : attributs en plus (data-…). Garde les classes piece / billet (rituels.js les met à l'échelle).
export function pieceHTML(v, attrs = "") {
  if (v >= 500) {
    const [w, h] = BILLETS[v];
    return `<button type="button" class="billet mo-m b${v / 100}" style="--w:${w};--h:${h}" aria-label="Billet de ${v / 100} euros" ${attrs}>`
      + `<span class="mo-bv">${v / 100}</span><span class="mo-arc"></span><span class="mo-etoiles"></span><span class="mo-holo"></span><span class="mo-be">EURO</span><span class="mo-bv2">${v / 100}</span></button>`;
  }
  const metal = v >= 100 ? "bi" : v >= 10 ? "or" : "cu";
  return `<button type="button" class="piece mo-m ${metal} p${v}" style="--d:${DIAM[v]}" aria-label="Pièce de ${v >= 100 ? v / 100 + " euro" + (v > 100 ? "s" : "") : v + " centime" + (v > 1 ? "s" : "")}" ${attrs}>`
    + `<span class="mo-face"><b>${v >= 100 ? v / 100 : v}</b><small>${v >= 100 ? "EURO" : "CENT"}</small></span></button>`;
}

// ---------- niveaux ----------
// valeurs : pièces et billets disponibles ; prix : [min, max] en euros ; pas : arrondi des prix en centimes.
const NIV = {
  CP: { valeurs: [100, 200, 500, 1000, 2000], prix: [1, 19], pas: 100, compter: [3, 20] },
  CE1: { valeurs: [100, 200, 500, 1000, 2000, 5000], prix: [2, 99], pas: 100, compter: [5, 100] },
  CE2: { valeurs: [5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000], prix: [0.5, 99], pas: 10, compter: [2, 100] },
  CM1: { valeurs: [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000], prix: [0.2, 300], pas: 1, compter: [1, 300] },
  CM2: { valeurs: [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000], prix: [0.1, 500], pas: 1, compter: [1, 500] },
};
// Articles à acheter : illustration, nom, fourchette de prix réaliste en euros.
const ARTICLES = [
  ["🍎", "une pomme", 0.3, 1.5], ["🍌", "des bananes", 1, 3], ["🍓", "des fraises", 2, 6], ["🥖", "une baguette", 0.9, 1.6],
  ["🍫", "du chocolat", 1, 4], ["✏️", "un crayon", 0.5, 2.5], ["📓", "un cahier", 1, 5], ["📕", "un livre", 5, 25],
  ["🧸", "une peluche", 8, 35], ["🎈", "des ballons", 1, 5], ["🪁", "un cerf-volant", 10, 40], ["🥾", "des bottes", 15, 60],
  ["👗", "une robe", 15, 80], ["🧦", "des chaussettes", 3, 12], ["🚲", "un vélo", 80, 450], ["📷", "un appareil photo", 40, 300],
  ["📺", "une télévision", 150, 500], ["🎂", "un gâteau", 8, 35], ["🍿", "du pop-corn", 2, 7], ["🎨", "de la peinture", 5, 20],
  ["🎩", "un chapeau", 10, 45], ["🧶", "de la laine", 2, 9], ["🧃", "un jus de fruits", 0.8, 3], ["🥛", "du lait", 0.9, 2],
  ["📱", "un téléphone", 90, 480], ["🎁", "un cadeau", 5, 60], ["🥕", "des carottes", 1, 3], ["🍒", "des cerises", 2, 8],
];

const hasard = (n) => Math.floor(Math.random() * n);
const entre = (a, b) => a + hasard(b - a + 1);
const choisir = (a) => a[hasard(a.length)];
const melange = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = hasard(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const somme = (l) => l.reduce((a, b) => a + b, 0);
const trier = (l) => [...l].sort((a, b) => b - a);

// Le moins de pièces et billets possible (le système euro est « canonique » : l'algorithme glouton est optimal).
export function decomposer(c, valeurs) {
  const r = [];
  for (const v of trier(valeurs)) while (c >= v) { r.push(v); c -= v; }
  return c === 0 ? r : null;
}
// Méthode du commerçant : on part du prix et on avance jusqu'à la somme donnée, d'abord au rond suivant.
// Renvoie les étapes [{ de, a, pieces }].
export function etapesCommercant(prix, donne, valeurs) {
  const ronds = [10, 50, 100, 500, 1000, 5000, 10000, 50000];
  const etapes = [];
  let c = prix, garde = 0;
  while (c < donne && garde++ < 20) {
    let suivant = donne;
    for (const m of ronds) {
      if (c % m === 0) continue;
      suivant = Math.min(Math.ceil(c / m) * m, donne);
      if (decomposer(suivant - c, valeurs)) break;
      suivant = donne;
    }
    const pieces = decomposer(suivant - c, valeurs) ?? [];
    etapes.push({ de: c, a: suivant, pieces });
    c = suivant;
  }
  return etapes;
}
function tirerPrix(niv) {
  const N = NIV[niv], [pmin, pmax] = N.prix;
  const ok = ARTICLES.filter(([e, , a, b]) => aIllu(e) && a <= pmax && b >= pmin);
  const [e, nom, a, b] = choisir(ok);
  const lo = Math.max(a, pmin), hi = Math.min(b, pmax);
  let c = Math.round((lo + Math.random() * (hi - lo)) * 100 / N.pas) * N.pas;
  c = Math.max(N.pas, Math.min(c, Math.floor(pmax * 100 / N.pas) * N.pas));
  return { e, nom, prix: c };
}
// Le client paie avec le plus petit billet (ou la plus petite pièce) qui dépasse le prix, sinon avec plusieurs grands billets.
function tirerDonne(prix, valeurs) {
  const plus = valeurs.filter((v) => v > prix);
  if (plus.length) return [plus[0]];
  const grand = valeurs[valeurs.length - 1];
  const n = Math.ceil((prix + 1) / grand);
  return Array(n).fill(grand);
}
function tirerTas(niv) {
  const N = NIV[niv], [a, b] = N.compter;
  const cible = Math.max(N.valeurs[0], Math.round(entre(a * 100, b * 100) / Math.max(N.valeurs[0], N.pas)) * Math.max(N.valeurs[0], N.pas));
  // Décomposition au hasard (pas forcément la plus courte), au plus 12 éléments.
  for (let essai = 0; essai < 30; essai++) {
    let reste = cible; const tas = [];
    while (reste > 0 && tas.length < 14) {
      const ok = N.valeurs.filter((v) => v <= reste);
      const v = ok[Math.max(0, ok.length - 1 - hasard(Math.min(3, ok.length)))];
      tas.push(v); reste -= v;
    }
    if (reste === 0 && tas.length <= 12) return melange(tas);
  }
  return melange(decomposer(cible, N.valeurs));
}

const MODES = [
  ["payer", picto("shopping-cart"), "Payer"],
  ["rendre", picto("hand-coins"), "Rendre"],
  ["compter", picto("hash"), "Compter"],
  ["libre", picto("hand"), "Libre"],
];

function monnaie(el) {
  let niv = niveauJeux(), mode = "payer";
  let art = null, donne = [], tas = [], verdict = null, solution = false, voirTotal = true, moins = false;
  let libre = []; // mode libre : conservé quand on change de mode
  const N = () => NIV[niv];

  const nouveau = () => {
    verdict = null; solution = false; tas = [];
    if (mode === "payer" || mode === "rendre") art = tirerPrix(niv);
    if (mode === "rendre") {
      let essai = 0;
      while (N().valeurs.every((v) => v <= art.prix) && essai++ < 20) art = tirerPrix(niv);
      donne = tirerDonne(art.prix, N().valeurs);
    }
    if (mode === "compter") tas = tirerTas(niv);
  };
  const cible = () => (mode === "payer" ? art.prix : mode === "rendre" ? somme(donne) - art.prix : somme(tas));
  // Le plateau (ce que l'on manipule) selon le mode.
  const plateau = () => (mode === "libre" ? libre : tas);

  const ticket = () => {
    if (mode === "payer") return `<div class="mo-ticket"><span class="mo-art">${illu(art.e)}</span><span class="mo-tk"><small>${art.nom}</small><b>${euro(art.prix)}</b></span></div>`;
    if (mode === "rendre") return `<div class="mo-tickets"><div class="mo-ticket"><span class="mo-art">${illu(art.e)}</span><span class="mo-tk"><small>${art.nom}</small><b>${euro(art.prix)}</b></span></div>
      <div class="mo-ticket mo-donne"><span class="mo-tk"><small>Le client donne</small><b>${euro(somme(donne))}</b></span><span class="mo-donne-m">${donne.map((v) => pieceHTML(v, 'tabindex="-1" disabled')).join("")}</span></div></div>`;
    return "";
  };
  const consigne = () => ({
    payer: moins ? "Paie le prix avec le moins de pièces et de billets possible." : "Glisse ou touche les pièces et les billets pour payer le prix.",
    rendre: "Combien le marchand doit-il rendre ? Pose la monnaie à rendre.",
    compter: "Combien d'argent y a-t-il ?",
    libre: "Pose des pièces et des billets. Touche une pièce posée pour la retirer.",
  })[mode];
  const titrePlateau = () => ({ payer: "Je paie", rendre: "Je rends", compter: "", libre: "" })[mode];

  const solutionHTML = () => {
    if (!solution) return "";
    if (mode === "rendre") {
      const et = etapesCommercant(art.prix, somme(donne), N().valeurs);
      return `<div class="mo-sol"><p class="mo-sol-t">${picto("lightbulb")} On compte en avançant depuis le prix :</p>
        <div class="mo-pas">${et.map((s, i) => `${i === 0 ? `<span class="mo-jalon">${euro(s.de)}</span>` : ""}<span class="mo-saut">${s.pieces.map((v) => pieceHTML(v, 'tabindex="-1" disabled')).join("")}<small>+${NB}${euro(s.a - s.de)}</small></span><span class="mo-jalon">${euro(s.a)}</span>`).join("")}</div>
        <p class="mo-sol-r">On rend <b>${euro(cible())}</b>.</p></div>`;
    }
    const d = decomposer(cible(), N().valeurs) ?? [];
    return `<div class="mo-sol"><p class="mo-sol-t">${picto("lightbulb")} ${mode === "compter" ? `Il y a <b>${euro(cible())}</b>.` : `Avec le moins de pièces et billets (${d.length}) :`}</p>
      ${mode === "compter" ? "" : `<div class="mo-sol-m">${d.map((v) => pieceHTML(v, 'tabindex="-1" disabled')).join("")}</div>`}</div>`;
  };
  const verdictHTML = () => {
    if (!verdict) return "";
    const t = { ok: `C'est juste ! ${picto("party-popper")}`, plus: "Il manque de l'argent.", trop: "C'est trop !", moins: `C'est juste, mais on peut utiliser moins de pièces et de billets.` }[verdict];
    return `<div class="banner ${verdict === "ok" ? "ok" : "ko"} mo-verdict" ${verdict === "ok" ? "data-fete" : ""}>${t}</div>`;
  };
  const totalHTML = () => {
    const t = somme(plateau());
    const cache = mode === "compter" ? !solution : !voirTotal;
    // En compter, le total est la réponse (bouton Réponse) ; ailleurs, toucher le total le cache ou le montre.
    if (mode === "compter") return `<span class="mo-total ${cache ? "cache" : ""}">${cache ? "Total : ?" : `Total : <b>${euro(t)}</b>`}</span>`;
    return `<button type="button" class="mo-total ${cache ? "cache" : ""}" id="moVt" aria-pressed="${!cache}" title="Afficher ou cacher le total">${picto(cache ? "eye-off" : "eye")} ${cache ? "Total : ?" : `Total : <b>${euro(t)}</b>`}</button>`;
  };
  const plateauHTML = () => {
    const l = plateau();
    const vide = { payer: "Glisse ici les pièces et les billets.", rendre: "Glisse ici la monnaie à rendre.", libre: "Glisse ici des pièces et des billets.", compter: "" }[mode];
    // Billets puis pièces, du plus grand au plus petit (en compter : dans le désordre, sauf si on trie).
    const idx = l.map((v, i) => [v, i]);
    const ordre = mode === "compter" ? idx : idx.sort((a, b) => b[0] - a[0]);
    return `<div class="mo-plateau ${mode === "compter" ? "mo-tas" : ""}" aria-label="${titrePlateau() || "Plateau"}">
      ${titrePlateau() ? `<span class="mo-pt">${titrePlateau()}</span>` : ""}
      ${l.length ? ordre.map(([v, i]) => pieceHTML(v, `data-k="t:${i}"`)).join("") : `<span class="mo-vide">${vide}</span>`}
    </div>`;
  };
  const banqueHTML = () => {
    if (mode === "compter") return "";
    const vs = trier(N().valeurs);
    return `<div class="mo-banque bank" aria-label="Caisse"><div class="mo-b-billets">${vs.filter((v) => v >= 500).map((v) => pieceHTML(v, `data-k="b:${v}" title="${nomValeur(v)}"`)).join("")}</div>
      <div class="mo-b-pieces">${vs.filter((v) => v < 500).map((v) => pieceHTML(v, `data-k="b:${v}" title="${nomValeur(v)}"`)).join("")}</div></div>`;
  };
  const actionsHTML = () => {
    if (mode === "libre") return `<div class="pills colle plein-tel mo-actions"><button type="button" class="big-btn soft" id="moTrier">${picto("list-ordered")} Ranger</button><button type="button" class="big-btn soft" id="moVider">${picto("eraser")} Vider</button></div>`;
    if (mode === "compter") return `<div class="pills colle plein-tel mo-actions"><button type="button" class="big-btn soft" id="moTrier">${picto("list-ordered")} Trier</button><button type="button" class="big-btn soft" id="moSol">${picto("eye")} Réponse</button><button type="button" class="big-btn" id="moNx">Suivant ${picto("arrow-right")}</button></div>`;
    return `<div class="pills colle plein-tel mo-actions"><button type="button" class="big-btn soft" id="moChk">${picto("check")} Vérifier</button><button type="button" class="big-btn soft" id="moSol">${picto("lightbulb")} Solution</button><button type="button" class="big-btn" id="moNx">Suivant ${picto("arrow-right")}</button></div>`;
  };
  const render = () => {
    el.innerHTML = `<div class="mo-board">
      <div class="tool-top wrap">${segNiveau(niv)}
        <div class="seg mo-modes" role="group" aria-label="Activité">${MODES.map(([m, i, l]) => `<button type="button" data-mode="${m}" class="${m === mode ? "on" : ""}"><span class="pc-seul">${i}</span> ${l}</button>`).join("")}</div>
      </div>
      <p class="mo-consigne">${consigne()}</p>
      <div class="mo-scene rc-board">
        ${ticket()}
        <div class="mo-zone">${plateauHTML()}${totalHTML()}</div>
        ${verdictHTML()}${solutionHTML()}
      </div>
      <div class="mo-bas">${mode === "payer" ? `<button type="button" class="pill ${moins ? "on" : ""}" id="moMoins" aria-pressed="${moins}" title="Exiger le moins de pièces et de billets possible">${picto("coins")} Moins de pièces</button>` : ""}${actionsHTML()}</div>
      ${banqueHTML()}
    </div>`;
  };
  // Mise à jour légère du plateau (pas de re-rendu complet : la caisse ne clignote pas pendant qu'on joue).
  const majPlateau = () => {
    verdict = null;
    const z = el.querySelector(".mo-zone");
    if (!z) return render();
    el.querySelector(".mo-verdict")?.remove();
    z.innerHTML = plateauHTML() + totalHTML();
  };
  const ajouter = (v) => { plateau().push(v); majPlateau(); };
  const retirer = (i) => { plateau().splice(i, 1); majPlateau(); };

  el.onclick = (e) => {
    if (surNiveau(e, (n) => { niv = n; libre = libre.filter((v) => NIV[n].valeurs.includes(v)); nouveau(); render(); })) return;
    const t = e.target.closest("button"); if (!t || t.disabled) return;
    const k = t.dataset.k;
    if (k?.startsWith("b:")) return ajouter(+k.slice(2));
    if (k?.startsWith("t:")) { if (mode !== "compter") retirer(+k.slice(2)); return; }
    if (t.dataset.mode) { mode = t.dataset.mode; nouveau(); }
    else if (t.id === "moVt") voirTotal = !voirTotal;
    else if (t.id === "moMoins") { moins = !moins; verdict = null; }
    else if (t.id === "moNx") nouveau();
    else if (t.id === "moSol") solution = !solution;
    else if (t.id === "moVider") libre.length = 0;
    else if (t.id === "moTrier") { const l = plateau(); const s = trier(l); l.length = 0; l.push(...s); if (mode === "compter") { tas = s; } }
    else if (t.id === "moChk") {
      const tot = somme(tas), c = cible();
      verdict = tot < c ? "plus" : tot > c ? "trop" : moins && mode === "payer" && tas.length > (decomposer(c, N().valeurs) ?? []).length ? "moins" : "ok";
    } else return;
    render();
  };
  // Glisser : de la caisse vers le plateau, du plateau vers la caisse (ou ailleurs) pour retirer.
  const fin = glisser(el, {
    source: ".mo-banque .mo-m, .mo-plateau:not(.mo-tas) .mo-m",
    cible: ".mo-plateau, .mo-banque",
    accepte: (src, c) => (src.closest(".mo-banque") ? c.classList.contains("mo-plateau") : true),
    deposer: (k, c) => {
      if (k.startsWith("b:") && c?.classList.contains("mo-plateau")) ajouter(+k.slice(2));
      else if (k.startsWith("t:") && !c?.classList.contains("mo-plateau")) retirer(+k.slice(2));
    },
  });
  nouveau(); render();
  return fin;
}

export const MONNAIE = { id: "monnaie", nom: "La monnaie", icone: picto("euro"), couleur: "#ffe3a3", desc: "Pièces et billets : payer, rendre la monnaie, compter", mount: monnaie };
