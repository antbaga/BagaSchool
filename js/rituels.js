// Rituels du matin (v0.10) : date du jour (FR / EN), nombre du jour (activités au choix),
// mot du jour, horloge (lire, placer, durées), enquête grammaticale, phrases à transposer.
// Contenus d'exemple rédigés pour l'outil (pas des textes officiels).
// Même format que outils.js : mount(el, ctx) -> cleanup.
import { enLettres } from "./imprimer.js";
import { pieceHTML } from "./monnaie.js";
import { MOTS } from "./data/mots.js";
import { glisser } from "./glisser.js";
import { picto } from "./pictos.js";

const hasard = (n) => Math.floor(Math.random() * n);
const entre = (a, b) => a + hasard(b - a + 1);
const melange = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = hasard(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const escO = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const NIVEAUX_R = ["CP", "CE1", "CE2", "CM1", "CM2"];
const MAX_NB = { CP: 100, CE1: 1000, CE2: 9999, CM1: 99999, CM2: 999999 };
const RANGS = ["unité", "dizaine", "centaine", "unité de mille", "dizaine de mille", "centaine de mille"];
const pluriel = (k, mot) => k > 1 ? mot.replace(/^(\S+)/, "$1s") : mot;
const fmtNb = (n) => n.toLocaleString("fr-FR").replace(/ | /g, " ");

// Activités du nombre du jour. Chaque carte a une clé stable : l'enseignante choisit
// celles qu'elle veut travailler (mémorisé sur l'appareil).
const CARTES_NB = [
  ["lettres", "En lettres"], ["unites", "Unités de numération"], ["decomp", "Décomposition"], ["materiel", "Avec le matériel"],
  ["combien", "Combien de… ?"], ["avantapres", "Avant, après"], ["encadrement", "Encadrement"], ["parite", "Pair ou impair ?"],
  ["multiples", "Dans quelles tables ?"], ["doublemoitie", "Double et moitié"], ["euros", "En euros"], ["droite", "Sur la droite graduée"],
];
const CARTES_NB_OFF = "bagaschool-rit-nb-off";

// Plaques (centaines), barres (dizaines) et cubes (unités), pour les nombres < 1 000.
function materielSVG(n) {
  const c = Math.floor(n / 100), d = Math.floor(n / 10) % 10, u = n % 10, s = 7;
  const grille = (w, h) => { let r = ""; for (let i = 1; i < 10; i++) { if (w > s) r += `<line x1="${i * s}" y1="0" x2="${i * s}" y2="${h}"/>`; r += `<line x1="0" y1="${i * s}" x2="${w}" y2="${i * s}"/>`; } return r; };
  const plaque = `<svg viewBox="-1 -1 ${10 * s + 2} ${10 * s + 2}" class="mt-pl"><rect width="${10 * s}" height="${10 * s}" class="mt-c"/>${grille(10 * s, 10 * s)}</svg>`;
  const barre = `<svg viewBox="-1 -1 ${s + 2} ${10 * s + 2}" class="mt-ba"><rect width="${s}" height="${10 * s}" class="mt-d"/>${grille(s, 10 * s)}</svg>`;
  const cubes = u ? `<svg viewBox="-1 -1 ${2 * s + 5} ${10 * s + 2}" class="mt-cu">${Array.from({ length: u }, (_, k) => `<rect x="${(k % 2) * (s + 3)}" y="${10 * s - s - Math.floor(k / 2) * (s + 3)}" width="${s}" height="${s}" class="mt-u"/>`).join("")}</svg>` : "";
  return `<div class="rit-materiel" role="img" aria-label="${c} centaines, ${d} dizaines, ${u} unités">${plaque.repeat(c)}${c && (d || u) ? "<i></i>" : ""}${barre.repeat(d)}${d && u ? "<i></i>" : ""}${cubes}</div>`;
}

function cartesNombre(n, niv) {
  const r = NIVEAUX_R.indexOf(niv), ch = String(n).split("").reverse().map(Number), cartes = [];
  const trad = enLettres(n, false);
  cartes.push(["lettres", "En lettres", `<p class="rit-gros">${enLettres(n)}</p>${trad !== enLettres(n) ? `<p class="muted">Orthographe traditionnelle : ${trad}</p>` : ""}`]);
  const rangs = ch.map((c, i) => [c, i]).filter(([c]) => c).reverse();
  cartes.push(["unites", "Unités de numération", `<p>${rangs.map(([c, i]) => `${c} ${pluriel(c, RANGS[i])}`).join(", ") || "0 unité"}</p>`]);
  cartes.push(["decomp", "Décomposition", `<p>${rangs.map(([c, i]) => fmtNb(c * 10 ** i)).join(" + ") || "0"}</p>${r >= 2 && rangs.length > 1 ? `<p>${rangs.map(([c, i]) => i ? `(${c} × ${fmtNb(10 ** i)})` : c).join(" + ")}</p>` : ""}`]);
  if (n > 0 && n < 1000) cartes.push(["materiel", "Avec le matériel", `${materielSVG(n)}<p class="muted">${n >= 100 ? "plaques = centaines, " : ""}barres = dizaines, cubes = unités</p>`]);
  if (r >= 1 && n >= 10) cartes.push(["combien", "Combien de… ?", `<p>${fmtNb(Math.floor(n / 10))} ${pluriel(Math.floor(n / 10), "dizaine")}${n >= 100 ? `<br>${fmtNb(Math.floor(n / 100))} ${pluriel(Math.floor(n / 100), "centaine")}` : ""}${r >= 3 && n >= 1000 ? `<br>${fmtNb(Math.floor(n / 1000))} ${pluriel(Math.floor(n / 1000), "millier")}` : ""}</p>`]);
  const pas = [1, 10, 100, 1000].slice(0, r <= 0 ? 1 : r === 1 ? 2 : r === 2 ? 3 : 4).filter((p) => p <= Math.max(1, n));
  cartes.push(["avantapres", "Avant, après", pas.map((p) => `<p>${n - p >= 0 ? fmtNb(n - p) : "—"} ← <b>${fmtNb(n)}</b> → ${fmtNb(n + p)} <span class="muted">(${p === 1 ? "de 1 en 1" : `de ${fmtNb(p)} en ${fmtNb(p)}`})</span></p>`).join("")]);
  const enc = [10, 100, 1000].slice(0, r === 0 ? 1 : r === 1 ? 2 : 3).filter((p) => n >= p / 10 && p <= n * 10);
  const nomP = { 10: "à la dizaine", 100: "à la centaine", 1000: "au millier" };
  if (enc.length) cartes.push(["encadrement", "Encadrement", enc.map((p) => { const bas = n % p ? Math.floor(n / p) * p : n - p, haut = n % p ? Math.ceil(n / p) * p : n + p; return `<p>${fmtNb(Math.max(0, bas))} &lt; ${fmtNb(n)} &lt; ${fmtNb(haut)} <span class="muted">(${nomP[p]})</span></p>`; }).join("")]);
  cartes.push(["parite", "Pair ou impair ?", `<p class="rit-gros">${n % 2 ? "Impair" : "Pair"}</p><p class="muted">Son chiffre des unités est ${ch[0]}.</p>`]);
  // Tables : CE1 2, 5, 10 ; CE2 tables de 2 à 9 ; CM : critères de divisibilité 2, 3, 5, 9, 10.
  if (r >= 1 && n > 0) {
    const ds = r === 1 ? [2, 5, 10] : r === 2 ? [2, 3, 4, 5, 6, 7, 8, 9, 10] : [2, 3, 5, 9, 10];
    const lib = r >= 3 ? "Divisible par" : "Dans la table de";
    cartes.push(["multiples", r >= 3 ? "Divisible par… ?" : "Dans quelles tables ?", `<p class="muted">${lib}</p><div class="rit-tables">${ds.map((x) => `<span class="${n % x ? "non" : "oui"}">${x} ${n % x ? "✗" : "✓"}</span>`).join("")}</div>${r >= 3 ? `<p class="muted">Somme des chiffres : ${ch.reduce((a, b) => a + b, 0)}</p>` : ""}`]);
  }
  cartes.push(["doublemoitie", "Double et moitié", `<p>Double : ${fmtNb(2 * n)}</p><p>Moitié : ${n % 2 === 0 ? fmtNb(n / 2) : r >= 3 ? (n / 2).toLocaleString("fr-FR") : "pas de moitié entière"}</p>`]);
  // Monnaie : le moins de billets et de pièces possible (euros entiers)
  let reste = n; const tas = [];
  // pas de billet de 500 € (plus émis, et absent de monnaie.js : plantait dès 500)
  for (const v of [200, 100, 50, 20, 10, 5, 2, 1]) { const k = Math.floor(reste / v); if (k) { tas.push([v, k]); reste -= k * v; } }
  cartes.push(["euros", "En euros", `<div class="rit-monnaie">${tas.map(([v, k]) => `<span class="rit-m">${k <= 4 ? Array(k).fill(pieceHTML(v * 100, 'tabindex="-1"')).join("") : pieceHTML(v * 100, 'tabindex="-1"') + `<b>× ${k}</b>`}</span>`).join("")}</div>`]);
  // Droite graduée autour du nombre
  const u = 10 ** Math.max(0, String(n).length - 2), a0 = Math.floor(n / (10 * u)) * 10 * u, W = 520;
  let svg = `<svg viewBox="-20 0 ${W + 40} 70" class="rit-droite"><line x1="0" y1="30" x2="${W}" y2="30"/>`;
  for (let k = 0; k <= 10; k++) { const x = k * W / 10; svg += `<line x1="${x}" y1="${k % 5 ? 23 : 18}" x2="${x}" y2="${k % 5 ? 37 : 42}"/>`; if (k % 5 === 0) svg += `<text x="${x}" y="60">${fmtNb(a0 + k * u)}</text>`; }
  const xn = (n - a0) / (10 * u) * W;
  svg += `<path d="M${xn} 14 l-7 -10 h14 z" class="rit-fleche"/><text x="${xn}" y="10" class="rit-n"></text></svg>`;
  cartes.push(["droite", "Sur la droite graduée", svg]);
  return cartes;
}

// Enquête grammaticale : « mot/NATURE » ; groupes = fonctions (indices de mots, ponctuation exclue).
// Natures : N nom, D déterminant, V verbe, A adjectif, P pronom, Adv adverbe, Prep préposition, C conjonction.
// Fonctions : S sujet, V verbe, CV complément du verbe (COD / COI), CP complément de phrase.
// 3e valeur facultative : niveau à partir duquel la phrase est proposée (sinon dès le CP).
const PHRASES_G = [
  ["Le/D petit/A chat/N boit/V du/D lait/N .", "S:0-2 V:3 CV:4-5:COD"],
  ["Les/D élèves/N chantent/V dans/Prep la/D cour/N .", "S:0-1 V:2 CP:3-5"],
  ["Ma/D sœur/N lit/V un/D livre/N passionnant/A .", "S:0-1 V:2 CV:3-5:COD"],
  ["Demain/Adv ,/ nous/P visiterons/V le/D musée/N .", "CP:0 S:1 V:2 CV:3-4:COD"],
  ["Le/D vent/N emporte/V les/D feuilles/N mortes/A .", "S:0-1 V:2 CV:3-5:COD"],
  ["Paul/N et/C Léa/N préparent/V un/D gâteau/N .", "S:0-2 V:3 CV:4-5:COD"],
  ["Chaque/D matin/N ,/ le/D boulanger/N cuit/V du/D pain/N frais/A .", "CP:0-1 S:2-3 V:4 CV:5-7:COD"],
  ["Elle/P regarde/V les/D étoiles/N avec/Prep ses/D jumelles/N .", "S:0 V:1 CV:2-3:COD CP:4-6"],
  ["Les/D oiseaux/N construisent/V leur/D nid/N en/Prep avril/N .", "S:0-1 V:2 CV:3-4:COD CP:5-6"],
  ["Mon/D grand/A frère/N répare/V son/D vélo/N dans/Prep le/D garage/N .", "S:0-2 V:3 CV:4-5:COD CP:6-8"],
  ["Tu/P parles/V à/Prep ta/D voisine/N .", "S:0 V:1 CV:2-4:COI"],
  ["Le/D soir/N ,/ la/D maîtresse/N corrige/V nos/D cahiers/N .", "CP:0-1 S:2-3 V:4 CV:5-6:COD"],
  ["Nous/P mangeons/V à/Prep la/D cantine/N .", "S:0 V:1 CP:2-4"],
  ["La/D petite/A fille/N caresse/V un/D chien/N noir/A .", "S:0-2 V:3 CV:4-6:COD"],
  // v0.35 : phrases simples (tous niveaux)
  ["Le/D lapin/N grignote/V une/D carotte/N .", "S:0-1 V:2 CV:3-4:COD"],
  ["Lucie/N dessine/V un/D bateau/N .", "S:0 V:1 CV:2-3:COD"],
  ["Les/D poules/N picorent/V des/D graines/N .", "S:0-1 V:2 CV:3-4:COD"],
  ["Papa/N lave/V la/D voiture/N .", "S:0 V:1 CV:2-3:COD"],
  ["Le/D bébé/N dort/V dans/Prep son/D lit/N .", "S:0-1 V:2 CP:3-5"],
  ["Mon/D chat/N attrape/V une/D souris/N .", "S:0-1 V:2 CV:3-4:COD"],
  ["Les/D enfants/N construisent/V un/D château/N de/Prep sable/N .", "S:0-1 V:2 CV:3-6:COD"],
  ["La/D maîtresse/N lit/V une/D histoire/N .", "S:0-1 V:2 CV:3-4:COD"],
  ["Tom/N pousse/V la/D brouette/N .", "S:0 V:1 CV:2-3:COD"],
  ["Le/D soleil/N brille/V .", "S:0-1 V:2"],
  ["Les/D grenouilles/N sautent/V dans/Prep la/D mare/N .", "S:0-1 V:2 CP:3-5"],
  ["Inès/N boit/V un/D verre/N de/Prep lait/N .", "S:0 V:1 CV:2-5:COD"],
  ["Le/D boulanger/N vend/V des/D croissants/N .", "S:0-1 V:2 CV:3-4:COD"],
  ["Une/D abeille/N butine/V les/D fleurs/N .", "S:0-1 V:2 CV:3-4:COD"],
  ["Grand-mère/N tricote/V une/D écharpe/N rouge/A .", "S:0 V:1 CV:2-4:COD"],
  ["Les/D élèves/N rangent/V leurs/D cahiers/N .", "S:0-1 V:2 CV:3-4:COD"],
  ["Le/D facteur/N apporte/V une/D lettre/N .", "S:0-1 V:2 CV:3-4:COD"],
  ["Hugo/N et/C Nina/N regardent/V un/D film/N .", "S:0-2 V:3 CV:4-5:COD"],
  ["Le/D cheval/N galope/V dans/Prep le/D pré/N .", "S:0-1 V:2 CP:3-5"],
  ["Le/D petit/A singe/N mange/V une/D banane/N .", "S:0-2 V:3 CV:4-5:COD"],
  // à partir du CE2 (pronoms, compléments de phrase)
  ["Ce/D matin/N ,/ Léa/N promène/V son/D chien/N .", "CP:0-1 S:2 V:3 CV:4-5:COD", "CE2"],
  ["Ils/P cueillent/V des/D pommes/N rouges/A dans/Prep le/D verger/N .", "S:0 V:1 CV:2-4:COD CP:5-7", "CE2"],
  ["Nous/P préparons/V une/D surprise/N pour/Prep maman/N .", "S:0 V:1 CV:2-3:COD CP:4-5", "CE2"],
  ["Pendant/Prep la/D nuit/N ,/ la/D chouette/N chasse/V les/D souris/N .", "CP:0-2 S:3-4 V:5 CV:6-7:COD", "CE2"],
  ["Vous/P écrivez/V une/D carte/N à/Prep vos/D grands-parents/N .", "S:0 V:1 CV:2-3:COD CV:4-6:COI", "CE2"],
  ["En/Prep hiver/N ,/ les/D ours/N dorment/V dans/Prep leur/D tanière/N .", "CP:0-1 S:2-3 V:4 CP:5-7", "CE2"],
  ["Tu/P racontes/V une/D blague/N à/Prep tes/D copains/N .", "S:0 V:1 CV:2-3:COD CV:4-6:COI", "CE2"],
  ["Les/D pompiers/N éteignent/V le/D feu/N rapidement/Adv .", "S:0-1 V:2 CV:3-4:COD CP:5", "CE2"],
  ["Mes/D cousins/N arriveront/V demain/Adv .", "S:0-1 V:2 CP:3", "CE2"],
  ["Le/D lion/N rugissait/V dans/Prep la/D savane/N .", "S:0-1 V:2 CP:3-5", "CE2"],
  ["Elles/P dansent/V sur/Prep la/D scène/N .", "S:0 V:1 CP:2-4", "CE2"],
  ["Sous/Prep la/D pluie/N ,/ les/D escargots/N sortent/V .", "CP:0-2 S:3-4 V:5", "CE2"],
  ["Le/D pâtissier/N décore/V un/D gâteau/N avec/Prep des/D fraises/N .", "S:0-1 V:2 CV:3-4:COD CP:5-7", "CE2"],
  ["Je/P regarde/V les/D nuages/N par/Prep la/D fenêtre/N .", "S:0 V:1 CV:2-3:COD CP:4-6", "CE2"],
  ["Les/D marins/N hissent/V les/D voiles/N blanches/A .", "S:0-1 V:2 CV:3-5:COD", "CE2"],
  ["Le/D train/N part/V à/Prep huit/D heures/N .", "S:0-1 V:2 CP:3-5", "CE2"],
  ["Mon/D oncle/N répare/V la/D vieille/A horloge/N .", "S:0-1 V:2 CV:3-5:COD", "CE2"],
  ["Ce/D soir/N ,/ papa/N cuisinera/V une/D omelette/N .", "CP:0-1 S:2 V:3 CV:4-5:COD", "CE2"],
  ["Le/D chat/N de/Prep ma/D voisine/N dort/V sur/Prep le/D toit/N .", "S:0-4 V:5 CP:6-8", "CE2"],
  ["Avant/Prep le/D repas/N ,/ nous/P lavons/V nos/D mains/N .", "CP:0-2 S:3 V:4 CV:5-6:COD", "CE2"],
  // à partir du CM1 (adverbes, conjonctions, COI, passé simple)
  ["Autrefois/Adv ,/ les/D paysans/N cultivaient/V le/D blé/N avec/Prep des/D bœufs/N .", "CP:0 S:1-2 V:3 CV:4-5:COD CP:6-8", "CM1"],
  ["Soudain/Adv ,/ un/D orage/N éclata/V .", "CP:0 S:1-2 V:3", "CM1"],
  ["Les/D astronautes/N observent/V la/D Terre/N depuis/Prep la/D station/N spatiale/A .", "S:0-1 V:2 CV:3-4:COD CP:5-8", "CM1"],
  ["Nous/P parlons/V souvent/Adv de/Prep nos/D vacances/N .", "S:0 V:1 CP:2 CV:3-5:COI", "CM1"],
  ["Le/D roi/N offrit/V un/D cheval/N blanc/A à/Prep sa/D fille/N .", "S:0-1 V:2 CV:3-5:COD CV:6-8:COI", "CM1"],
  ["Mon/D voisin/N ressemble/V à/Prep un/D acteur/N célèbre/A .", "S:0-1 V:2 CV:3-6:COI", "CM1"],
  ["Lentement/Adv ,/ la/D tortue/N traverse/V la/D route/N .", "CP:0 S:1-2 V:3 CV:4-5:COD", "CM1"],
  ["Mes/D parents/N et/C moi/P visiterons/V le/D château/N de/Prep Chambord/N .", "S:0-3 V:4 CV:5-8:COD", "CM1"],
  ["Pendant/Prep les/D vacances/N ,/ Lina/N écrivait/V à/Prep sa/D correspondante/N anglaise/A .", "CP:0-2 S:3 V:4 CV:5-8:COI", "CM1"],
  ["Les/D abeilles/N fabriquent/V le/D miel/N dans/Prep la/D ruche/N .", "S:0-1 V:2 CV:3-4:COD CP:5-7", "CM1"],
  ["Le/D maire/N inaugurera/V la/D nouvelle/A bibliothèque/N demain/Adv .", "S:0-1 V:2 CV:3-5:COD CP:6", "CM1"],
  ["Le/D vieux/A pêcheur/N raconte/V des/D histoires/N extraordinaires/A .", "S:0-2 V:3 CV:4-6:COD", "CM1"],
  ["Tu/P obéis/V à/Prep tes/D parents/N .", "S:0 V:1 CV:2-4:COI", "CM1"],
  ["Elle/P pense/V à/Prep son/D anniversaire/N .", "S:0 V:1 CV:2-4:COI", "CM1"],
  ["Ce/D matin/N ,/ le/D brouillard/N cachait/V les/D montagnes/N .", "CP:0-1 S:2-3 V:4 CV:5-6:COD", "CM1"],
  ["Le/D chien/N et/C le/D chat/N partagent/V une/D grande/A gamelle/N .", "S:0-4 V:5 CV:6-8:COD", "CM1"],
  ["Demain/Adv ,/ vous/P choisirez/V un/D livre/N à/Prep la/D bibliothèque/N .", "CP:0 S:1 V:2 CV:3-4:COD CP:5-7", "CM1"],
  ["Les/D Romains/N construisirent/V des/D routes/N en/Prep Gaule/N .", "S:0-1 V:2 CV:3-4:COD CP:5-6", "CM1"],
  ["La/D fusée/N décolla/V lentement/Adv vers/Prep le/D ciel/N .", "S:0-1 V:2 CP:3 CP:4-6", "CM1"],
  ["Ma/D grand-mère/N téléphone/V souvent/Adv à/Prep ses/D amies/N .", "S:0-1 V:2 CP:3 CV:4-6:COI", "CM1"],
  ["Dans/Prep la/D forêt/N ,/ un/D loup/N hurlait/V .", "CP:0-2 S:3-4 V:5", "CM1"],
];
const NATURES = { N: ["Nom", "#2f7d32"], D: ["Déterminant", "#8a6d00"], V: ["Verbe", "#d0342c"], A: ["Adjectif", "#b8457e"], P: ["Pronom", "#2448b8"], Adv: ["Adverbe", "#6a4fb3"], Prep: ["Préposition", "#00838f"], C: ["Conjonction", "#5d6b78"] };
const NAT_NIV = { CP: ["N", "V"], CE1: ["N", "V", "D", "A"], CE2: ["N", "V", "D", "A", "P"], CM1: Object.keys(NATURES), CM2: Object.keys(NATURES) };
const FONCTIONS = { S: ["Sujet", "#2448b8"], V: ["Verbe", "#d0342c"], CV: ["Complément du verbe", "#1f8a4c"], CP: ["Complément de phrase", "#8e44ad"] };
const FCT_NIV = { CP: ["V"], CE1: ["V", "S"], CE2: ["V", "S", "CV", "CP"], CM1: ["V", "S", "CV", "CP"], CM2: ["V", "S", "CV", "CP"] };
// v0.253 (retours de la sœur de Kiara, 2026-12-14) : une consigne au-dessus de la phrase, choisie par la prof ou écrite par elle.
// [id, consigne, niveau à partir duquel elle est proposée]. Choix gardé par niveau : localStorage bagaschool-rit-consignes
// = { CE1: { ids: [...] } | { texte: "une consigne par ligne" } }.
export const CONSIGNES_G = [
  ["verbe", "Souligne le verbe.", "CP"],
  ["noms", "Écris N sous les noms.", "CP"],
  ["sujet", "Entoure le sujet.", "CE1"],
  ["infinitif", "Écris l'infinitif du verbe.", "CE1"],
  ["det", "Écris D sous les déterminants.", "CE1"],
  ["adj", "Écris A sous les adjectifs.", "CE1"],
  ["pronom", "Écris P sous les pronoms.", "CE2"],
  ["temps", "Indique le temps du verbe.", "CE2"],
  ["cv", "Mets le complément du verbe entre crochets.", "CE2"],
  ["cp", "Mets le complément de phrase entre parenthèses.", "CE2"],
  ["codcoi", "Indique si le complément du verbe est un COD ou un COI.", "CM1"],
  ["nature", "Donne la nature de chaque mot.", "CM1"],
];
const CONSIGNES_DEF = { CP: ["verbe"], CE1: ["verbe", "sujet"], CE2: ["verbe", "sujet", "cv"], CM1: ["verbe", "sujet", "cv", "cp"], CM2: ["verbe", "sujet", "cv", "cp"] };
const CLE_CONS = "bagaschool-rit-consignes";
const lireCons = () => { try { return JSON.parse(localStorage.getItem(CLE_CONS) || "null") ?? {}; } catch { return {}; } };
export const consignesProposees = (niv) => CONSIGNES_G.filter(([, , n]) => NIVEAUX_R.indexOf(n) <= NIVEAUX_R.indexOf(niv));
// Les lignes de consigne affichées pour un niveau.
export function consignesNiveau(niv, tout = lireCons()) {
  const c = tout[niv];
  if (c?.texte != null) return c.texte.split("\n").map((x) => x.trim()).filter(Boolean);
  const ids = c?.ids ?? CONSIGNES_DEF[niv] ?? ["verbe"];
  return CONSIGNES_G.filter(([id]) => ids.includes(id)).map(([, t]) => t);
}
const ecrireCons = (niv, v) => { const t = lireCons(); if (v) t[niv] = v; else delete t[niv]; try { localStorage.setItem(CLE_CONS, JSON.stringify(t)); } catch { /* stockage plein */ } };
const idsCons = (niv) => { const c = lireCons()[niv]; return c?.texte != null ? [] : c?.ids ?? CONSIGNES_DEF[niv] ?? ["verbe"]; };

const parsePhrase = ([txt, grp]) => {
  const toks = txt.split(" ").map((t) => { const [m, n] = t.split("/"); return { m, n: n || "" }; });
  let w = 0; toks.forEach((t) => { if (t.n) t.w = w++; });
  const groupes = grp.split(" ").map((g) => { const [f, r, sous] = g.split(":"); const [a, b] = r.split("-").map(Number); return { f, a, b: b ?? a, sous }; });
  return { toks, groupes };
};

// Phrases à transposer : [phrase, [[consigne, réponse], …]] ; c2 = CE1-CE2, c3 = CM1-CM2.
const TRANSFOS = {
  c2: [
    ["Le chat dort sur le canapé.", [["Mets à la forme négative.", "Le chat ne dort pas sur le canapé."], ["Remplace « Le chat » par « Les chats ».", "Les chats dorment sur le canapé."], ["Écris la phrase au futur.", "Le chat dormira sur le canapé."]]],
    ["Je mange une pomme.", [["Mets à la forme négative.", "Je ne mange pas de pomme."], ["Remplace « Je » par « Nous ».", "Nous mangeons une pomme."], ["Écris la phrase à l'imparfait.", "Je mangeais une pomme."]]],
    ["Tu joues au ballon dans la cour.", [["Mets à la forme négative.", "Tu ne joues pas au ballon dans la cour."], ["Remplace « Tu » par « Vous ».", "Vous jouez au ballon dans la cour."], ["Écris la phrase au futur.", "Tu joueras au ballon dans la cour."]]],
    ["Nous allons à la piscine.", [["Mets à la forme négative.", "Nous n'allons pas à la piscine."], ["Remplace « Nous » par « Il ».", "Il va à la piscine."], ["Écris la phrase au futur.", "Nous irons à la piscine."]]],
    ["Elle a un vélo rouge.", [["Mets à la forme négative.", "Elle n'a pas de vélo rouge."], ["Remplace « Elle » par « Elles ».", "Elles ont un vélo rouge."], ["Écris la phrase à l'imparfait.", "Elle avait un vélo rouge."]]],
    ["Les enfants sont contents.", [["Mets à la forme négative.", "Les enfants ne sont pas contents."], ["Remplace « Les enfants » par « L'enfant ».", "L'enfant est content."], ["Écris la phrase au futur.", "Les enfants seront contents."]]],
    ["Il fait un dessin.", [["Mets à la forme négative.", "Il ne fait pas de dessin."], ["Remplace « Il » par « Ils ».", "Ils font un dessin."], ["Écris la phrase au futur.", "Il fera un dessin."]]],
    ["Vous chantez une chanson.", [["Mets à la forme négative.", "Vous ne chantez pas de chanson."], ["Remplace « Vous » par « Tu ».", "Tu chantes une chanson."], ["Écris la phrase à l'imparfait.", "Vous chantiez une chanson."]]],
    ["Le chien court dans le jardin.", [["Mets à la forme négative.", "Le chien ne court pas dans le jardin."], ["Remplace « Le chien » par « Les chiens ».", "Les chiens courent dans le jardin."], ["Écris la phrase à l'imparfait.", "Le chien courait dans le jardin."]]],
    ["La maîtresse ouvre la fenêtre.", [["Mets à la forme négative.", "La maîtresse n'ouvre pas la fenêtre."], ["Remplace « La maîtresse » par « Les maîtresses ».", "Les maîtresses ouvrent la fenêtre."], ["Écris la phrase au futur.", "La maîtresse ouvrira la fenêtre."]]],
    ["Nous regardons un dessin animé.", [["Mets à la forme négative.", "Nous ne regardons pas de dessin animé."], ["Remplace « Nous » par « Je ».", "Je regarde un dessin animé."], ["Écris la phrase à l'imparfait.", "Nous regardions un dessin animé."]]],
    ["Les oiseaux chantent dans l'arbre.", [["Mets à la forme négative.", "Les oiseaux ne chantent pas dans l'arbre."], ["Remplace « Les oiseaux » par « L'oiseau ».", "L'oiseau chante dans l'arbre."], ["Écris la phrase au futur.", "Les oiseaux chanteront dans l'arbre."]]],
    ["Tu finis ton dessin.", [["Mets à la forme négative.", "Tu ne finis pas ton dessin."], ["Écris la phrase au futur.", "Tu finiras ton dessin."], ["Écris la phrase à l'imparfait.", "Tu finissais ton dessin."]]],
    ["Je suis dans la cour.", [["Mets à la forme négative.", "Je ne suis pas dans la cour."], ["Remplace « Je » par « Nous ».", "Nous sommes dans la cour."], ["Écris la phrase au futur.", "Je serai dans la cour."]]],
    ["Elles ont froid.", [["Mets à la forme négative.", "Elles n'ont pas froid."], ["Remplace « Elles » par « Elle ».", "Elle a froid."], ["Écris la phrase à l'imparfait.", "Elles avaient froid."]]],
    ["Mon frère lave la vaisselle.", [["Mets à la forme négative.", "Mon frère ne lave pas la vaisselle."], ["Remplace « Mon frère » par « Mes frères ».", "Mes frères lavent la vaisselle."], ["Écris la phrase au futur.", "Mon frère lavera la vaisselle."]]],
    ["Vous allez au marché.", [["Mets à la forme négative.", "Vous n'allez pas au marché."], ["Remplace « Vous » par « Je ».", "Je vais au marché."], ["Écris la phrase au futur.", "Vous irez au marché."]]],
    ["On fait du vélo.", [["Mets à la forme négative.", "On ne fait pas de vélo."], ["Remplace « On » par « Nous ».", "Nous faisons du vélo."], ["Écris la phrase à l'imparfait.", "On faisait du vélo."]]],
    ["La neige tombe sur le village.", [["Mets à la forme négative.", "La neige ne tombe pas sur le village."], ["Écris la phrase au futur.", "La neige tombera sur le village."], ["Écris la phrase à l'imparfait.", "La neige tombait sur le village."]]],
    ["Léo et Sami dessinent un dragon.", [["Mets à la forme négative.", "Léo et Sami ne dessinent pas de dragon."], ["Remplace « Léo et Sami » par « Léo ».", "Léo dessine un dragon."], ["Écris la phrase au futur.", "Léo et Sami dessineront un dragon."]]],
    ["Je lis une bande dessinée.", [["Mets à la forme négative.", "Je ne lis pas de bande dessinée."], ["Remplace « Je » par « Elles ».", "Elles lisent une bande dessinée."], ["Écris la phrase au futur.", "Je lirai une bande dessinée."]]],
    ["Le bébé pleure.", [["Mets à la forme négative.", "Le bébé ne pleure pas."], ["Remplace « Le bébé » par « Les bébés ».", "Les bébés pleurent."], ["Écris la phrase à l'imparfait.", "Le bébé pleurait."]]],
    ["Nous avons un poisson rouge.", [["Mets à la forme négative.", "Nous n'avons pas de poisson rouge."], ["Remplace « Nous » par « Tu ».", "Tu as un poisson rouge."], ["Écris la phrase au futur.", "Nous aurons un poisson rouge."]]],
    ["Les élèves écoutent la musique.", [["Mets à la forme négative.", "Les élèves n'écoutent pas la musique."], ["Remplace « Les élèves » par « L'élève ».", "L'élève écoute la musique."], ["Écris la phrase à l'imparfait.", "Les élèves écoutaient la musique."]]],
    ["Tu viens avec moi.", [["Mets à la forme négative.", "Tu ne viens pas avec moi."], ["Remplace « Tu » par « Vous ».", "Vous venez avec moi."], ["Écris la phrase au futur.", "Tu viendras avec moi."]]],
    ["Papa coupe du pain.", [["Mets à la forme négative.", "Papa ne coupe pas de pain."], ["Écris la phrase au futur.", "Papa coupera du pain."], ["Écris la phrase à l'imparfait.", "Papa coupait du pain."]]],
    ["Le chat est sur le toit.", [["Mets à la forme négative.", "Le chat n'est pas sur le toit."], ["Remplace « Le chat » par « Les chats ».", "Les chats sont sur le toit."], ["Écris la phrase à l'imparfait.", "Le chat était sur le toit."]]],
    ["Elle choisit une glace à la fraise.", [["Mets à la forme négative.", "Elle ne choisit pas de glace à la fraise."], ["Remplace « Elle » par « Elles ».", "Elles choisissent une glace à la fraise."], ["Écris la phrase au futur.", "Elle choisira une glace à la fraise."]]],
    ["Je dis bonjour à la dame.", [["Mets à la forme négative.", "Je ne dis pas bonjour à la dame."], ["Remplace « Je » par « Vous ».", "Vous dites bonjour à la dame."], ["Écris la phrase au futur.", "Je dirai bonjour à la dame."]]],
    ["Ils peuvent jouer dehors.", [["Mets à la forme négative.", "Ils ne peuvent pas jouer dehors."], ["Remplace « Ils » par « Il ».", "Il peut jouer dehors."], ["Écris la phrase à l'imparfait.", "Ils pouvaient jouer dehors."]]],
    ["Le maçon construit un mur.", [["Mets à la forme négative.", "Le maçon ne construit pas de mur."], ["Remplace « Le maçon » par « Les maçons ».", "Les maçons construisent un mur."], ["Écris la phrase au futur.", "Le maçon construira un mur."]]],
  ],
  c3: [
    ["Le maître corrige les cahiers.", [["Écris la phrase au passé composé.", "Le maître a corrigé les cahiers."], ["Mets à la forme négative.", "Le maître ne corrige pas les cahiers."], ["Remplace « Le maître » par « Les maîtresses ».", "Les maîtresses corrigent les cahiers."]]],
    ["Nous finissons notre travail.", [["Écris la phrase au passé composé.", "Nous avons fini notre travail."], ["Écris la phrase au futur.", "Nous finirons notre travail."], ["Mets à la forme négative.", "Nous ne finissons pas notre travail."]]],
    ["Elles partent en vacances.", [["Écris la phrase au passé composé.", "Elles sont parties en vacances."], ["Écris la phrase à l'imparfait.", "Elles partaient en vacances."], ["Mets à la forme négative.", "Elles ne partent pas en vacances."]]],
    ["Je prends le bus.", [["Écris la phrase au passé composé.", "J'ai pris le bus."], ["Remplace « Je » par « Ils ».", "Ils prennent le bus."], ["Mets à la forme négative.", "Je ne prends pas le bus."]]],
    ["Tu vois la mer.", [["Écris la phrase au futur.", "Tu verras la mer."], ["Écris la phrase au passé composé.", "Tu as vu la mer."], ["Mets à la forme négative.", "Tu ne vois pas la mer."]]],
    ["Mon frère vient avec nous.", [["Écris la phrase au passé composé.", "Mon frère est venu avec nous."], ["Écris la phrase au futur.", "Mon frère viendra avec nous."], ["Mets à la forme négative.", "Mon frère ne vient pas avec nous."]]],
    ["On fait une expérience.", [["Mets à la forme négative.", "On ne fait pas d'expérience."], ["Écris la phrase au passé composé.", "On a fait une expérience."], ["Remplace « On » par « Nous ».", "Nous faisons une expérience."]]],
    ["Il pleut encore.", [["Mets à la forme négative avec « ne… plus ».", "Il ne pleut plus."], ["Écris la phrase à l'imparfait.", "Il pleuvait encore."]]],
    ["Je mange toujours à la cantine.", [["Mets à la forme négative avec « ne… jamais ».", "Je ne mange jamais à la cantine."], ["Remplace « Je » par « Vous ».", "Vous mangez toujours à la cantine."], ["Écris la phrase au futur.", "Je mangerai toujours à la cantine."]]],
    ["Les élèves écrivent une lettre.", [["Écris la phrase au passé composé.", "Les élèves ont écrit une lettre."], ["Écris la phrase à l'imparfait.", "Les élèves écrivaient une lettre."], ["Remplace « Les élèves » par « Léa ».", "Léa écrit une lettre."]]],
    ["Les enfants vont au cinéma.", [["Écris la phrase au passé composé.", "Les enfants sont allés au cinéma."], ["Écris la phrase au futur.", "Les enfants iront au cinéma."], ["Mets à la forme négative avec « ne… jamais ».", "Les enfants ne vont jamais au cinéma."]]],
    ["Ma sœur arrive à l'heure.", [["Écris la phrase au passé composé.", "Ma sœur est arrivée à l'heure."], ["Mets à la forme négative.", "Ma sœur n'arrive pas à l'heure."], ["Remplace « Ma sœur » par « Mes sœurs ».", "Mes sœurs arrivent à l'heure."]]],
    ["Nous voyons un arc-en-ciel.", [["Écris la phrase au passé composé.", "Nous avons vu un arc-en-ciel."], ["Mets à la forme négative.", "Nous ne voyons pas d'arc-en-ciel."], ["Écris la phrase à l'imparfait.", "Nous voyions un arc-en-ciel."]]],
    ["Le chevalier combat le dragon.", [["Écris la phrase au passé simple.", "Le chevalier combattit le dragon."], ["Remplace « Le chevalier » par « Les chevaliers ».", "Les chevaliers combattent le dragon."], ["Remplace « le dragon » par un pronom.", "Le chevalier le combat."]]],
    ["Vous faites vos devoirs.", [["Écris la phrase au passé composé.", "Vous avez fait vos devoirs."], ["Écris la phrase au futur.", "Vous ferez vos devoirs."], ["Mets à la forme négative.", "Vous ne faites pas vos devoirs."]]],
    ["Tu mets ton manteau.", [["Écris la phrase au passé composé.", "Tu as mis ton manteau."], ["Remplace « ton manteau » par un pronom.", "Tu le mets."], ["Mets à la forme négative.", "Tu ne mets pas ton manteau."]]],
    ["Les filles partent en classe de découverte.", [["Écris la phrase au passé composé.", "Les filles sont parties en classe de découverte."], ["Écris la phrase au futur.", "Les filles partiront en classe de découverte."], ["Mets à la forme négative.", "Les filles ne partent pas en classe de découverte."]]],
    ["Il entend un bruit.", [["Transforme en phrase interrogative avec « est-ce que ».", "Est-ce qu'il entend un bruit ?"], ["Mets à la forme négative avec « ne… rien ».", "Il n'entend rien."], ["Écris la phrase au passé composé.", "Il a entendu un bruit."]]],
    ["Je rencontre quelqu'un.", [["Mets à la forme négative avec « ne… personne ».", "Je ne rencontre personne."], ["Écris la phrase au passé composé.", "J'ai rencontré quelqu'un."], ["Écris la phrase au futur.", "Je rencontrerai quelqu'un."]]],
    ["Le roi donne un ordre.", [["Écris la phrase au passé simple.", "Le roi donna un ordre."], ["Remplace « Le roi » par « Les rois ».", "Les rois donnent un ordre."], ["Écris la phrase à l'imparfait.", "Le roi donnait un ordre."]]],
    ["Nous sommes contents.", [["Écris la phrase au passé composé.", "Nous avons été contents."], ["Écris la phrase au futur.", "Nous serons contents."], ["Mets à la forme négative.", "Nous ne sommes pas contents."]]],
    ["Elle a beaucoup de courage.", [["Écris la phrase à l'imparfait.", "Elle avait beaucoup de courage."], ["Écris la phrase au futur.", "Elle aura beaucoup de courage."], ["Mets à la forme négative.", "Elle n'a pas beaucoup de courage."]]],
    ["Les explorateurs découvrent une grotte.", [["Écris la phrase au passé composé.", "Les explorateurs ont découvert une grotte."], ["Écris la phrase au passé simple.", "Les explorateurs découvrirent une grotte."], ["Mets à la forme négative.", "Les explorateurs ne découvrent pas de grotte."]]],
    ["Tu prends le train.", [["Transforme en phrase interrogative en inversant le sujet.", "Prends-tu le train ?"], ["Écris la phrase au passé composé.", "Tu as pris le train."], ["Écris la phrase au futur.", "Tu prendras le train."]]],
    ["Mes amis viennent me voir.", [["Écris la phrase au passé composé.", "Mes amis sont venus me voir."], ["Écris la phrase au futur.", "Mes amis viendront me voir."], ["Mets à la forme négative.", "Mes amis ne viennent pas me voir."]]],
    ["On peint la clôture.", [["Écris la phrase au passé composé.", "On a peint la clôture."], ["Remplace « On » par « Nous ».", "Nous peignons la clôture."], ["Écris la phrase au futur.", "On peindra la clôture."]]],
    ["La sorcière prépare une potion.", [["Écris la phrase au passé simple.", "La sorcière prépara une potion."], ["Remplace « une potion » par un pronom.", "La sorcière en prépare une."], ["Mets à la forme négative.", "La sorcière ne prépare pas de potion."]]],
    ["Les touristes visitent le musée.", [["Remplace « le musée » par un pronom.", "Les touristes le visitent."], ["Écris la phrase au passé composé.", "Les touristes ont visité le musée."], ["Transforme en phrase interrogative avec « est-ce que ».", "Est-ce que les touristes visitent le musée ?"]]],
    ["Je réussis mon exercice.", [["Écris la phrase au passé composé.", "J'ai réussi mon exercice."], ["Écris la phrase au futur.", "Je réussirai mon exercice."], ["Mets à la forme négative.", "Je ne réussis pas mon exercice."]]],
    ["Il dit la vérité.", [["Écris la phrase au passé composé.", "Il a dit la vérité."], ["Mets à la forme négative avec « ne… jamais ».", "Il ne dit jamais la vérité."], ["Écris la phrase au futur.", "Il dira la vérité."]]],
    ["Le vent souffle encore.", [["Mets à la forme négative avec « ne… plus ».", "Le vent ne souffle plus."], ["Écris la phrase à l'imparfait.", "Le vent soufflait encore."], ["Écris la phrase au futur.", "Le vent soufflera encore."]]],
    ["Elles écrivent un poème.", [["Écris la phrase au passé composé.", "Elles ont écrit un poème."], ["Écris la phrase au passé simple.", "Elles écrivirent un poème."], ["Mets à la forme négative.", "Elles n'écrivent pas de poème."]]],
    ["Les marins aperçoivent une île.", [["Écris la phrase au passé composé.", "Les marins ont aperçu une île."], ["Écris la phrase au passé simple.", "Les marins aperçurent une île."], ["Écris la phrase à l'imparfait.", "Les marins apercevaient une île."]]],
  ],
};

// =====================================================================
// Horloge : manipuler, lire l'heure (QCM), placer les aiguilles, durées.
// Précision par défaut selon le niveau (réglable) ; heures en lettres et en anglais.
// =====================================================================
const p2 = (n) => String(n).padStart(2, "0");
const PREC = { h: [60, "Heures pile"], demi: [30, "Et demie"], quart: [15, "Quarts d'heure"], m5: [5, "5 minutes"], m1: [1, "À la minute"] };
const PREC_NIV = { CP: "h", CE1: "demi", CE2: "m5", CM1: "m1", CM2: "m1" };
const minFr = (m) => m === 1 ? "une" : enLettres(m).replace(/-et-un$/, "-et-une");
const heuresFr = (h) => h === 0 ? "zéro heure" : h === 1 ? "une heure" : enLettres(h).replace(/-et-un$/, "-et-une") + " heures";
// 3 h 45 (12 h) ou 15 h 45 (24 h)
const digHeure = (t, h24) => { const H = Math.floor(t / 60) % 24, m = t % 60; return `${h24 ? H : H % 12 || 12} h ${p2(m)}`; };
const periode = (H) => H === 0 || H === 12 ? "" : H < 12 ? " du matin" : H < 18 ? " de l'après-midi" : " du soir";
// Façon de dire : « quatre heures moins le quart », avec le moment de la journée en mode 24 h.
function heureParlee(t, h24) {
  const H = Math.floor(t / 60) % 24, m = t % 60, moins = m > 30 && m % 5 === 0;
  const h = moins ? (H + 1) % 24 : H, mm = moins ? 60 - m : m, h12 = h % 12;
  const midi = h24 ? h === 12 : false, minuit = h24 ? h === 0 : false;
  let s = minuit ? "minuit" : midi ? "midi" : h12 === 0 ? "douze heures" : h12 === 1 ? "une heure" : enLettres(h12) + " heures";
  if (mm) s += moins ? (mm === 15 ? " moins le quart" : " moins " + minFr(mm)) : mm === 15 ? " et quart" : mm === 30 ? (midi || minuit ? " et demi" : " et demie") : " " + minFr(mm);
  return "Il est " + s + (h24 ? periode(h) : "") + ".";
}
const heureOfficielle = (t) => { const H = Math.floor(t / 60) % 24, m = t % 60; return `Il est ${heuresFr(H)}${m ? " " + minFr(m) : ""}.`; };
const EN_N = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const enN = (n) => n < 20 ? EN_N[n] : ["", "", "twenty", "thirty", "forty", "fifty"][Math.floor(n / 10)] + (n % 10 ? "-" + EN_N[n % 10] : "");
function heureEn(t) {
  const H = Math.floor(t / 60) % 24, m = t % 60, h = H % 12 || 12, nx = (H + 1) % 12 || 12;
  if (m === 0) return `It's ${enN(h)} o'clock.`;
  if (m === 15) return `It's quarter past ${enN(h)}.`;
  if (m === 30) return `It's half past ${enN(h)}.`;
  if (m === 45) return `It's quarter to ${enN(nx)}.`;
  if (m % 5 === 0) return m < 30 ? `It's ${enN(m)} past ${enN(h)}.` : `It's ${enN(60 - m)} to ${enN(nx)}.`;
  return `It's ${enN(h)} ${m < 10 ? "oh " + enN(m) : enN(m)}.`;
}
const momentIcone = (t) => { const H = Math.floor(t / 60) % 24; return H < 12 ? "" + picto("sun") + " Le matin" : H < 18 ? "" + picto("cloud-sun") + " L'après-midi" : "" + picto("moon") + " Le soir"; };
const dureeTxt = (d) => { const h = Math.floor(d / 60), m = d % 60; return h ? `${h} h${m ? ` ${p2(m)} min` : ""}` : `${m} min`; };

function cadranSVG(t, { cls = "", reperes = false } = {}) {
  const ticks = Array.from({ length: 60 }, (_, i) => { const a = i * 6 * Math.PI / 180, r1 = i % 5 ? 96 : 90; return `<line x1="${Math.sin(a) * r1}" y1="${-Math.cos(a) * r1}" x2="${Math.sin(a) * 100}" y2="${-Math.cos(a) * 100}" class="${i % 5 ? "tk" : "tk5"}"/>`; }).join("");
  const nums = Array.from({ length: 12 }, (_, i) => { const a = (i + 1) * 30 * Math.PI / 180; return `<text x="${Math.sin(a) * 76}" y="${-Math.cos(a) * 76}" class="num">${i + 1}</text>`; }).join("");
  const mins = reperes ? Array.from({ length: 12 }, (_, i) => { const a = i * 30 * Math.PI / 180; return `<text x="${Math.sin(a) * 117}" y="${-Math.cos(a) * 117}" class="num-min">${p2(i * 5)}</text>`; }).join("") : "";
  return `<svg viewBox="-128 -128 256 256" class="clock ${cls}" role="img" aria-label="Horloge">
    <circle r="104" class="clock-face"/>${ticks}${nums}${mins}
    <line class="hand-h" x1="0" y1="0" x2="0" y2="-50" transform="rotate(${(t % 720) * 0.5})"/>
    <line class="hand-m" x1="0" y1="0" x2="0" y2="-80" transform="rotate(${(t % 60) * 6})"/>
    <circle r="6" class="hub"/></svg>`;
}
const aiguilles = (svg, t) => { svg.querySelector(".hand-h").setAttribute("transform", `rotate(${(t % 720) * 0.5})`); svg.querySelector(".hand-m").setAttribute("transform", `rotate(${(t % 60) * 6})`); };
// Les deux aiguilles se déplacent au doigt ou au stylet : on attrape celle qui est la plus proche.
function aiguillesMobiles(svg, get, set, pas = 1) {
  let prise = null;
  const angle = (e) => { const r = svg.getBoundingClientRect(), x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2); return (Math.atan2(x, -y) * 180 / Math.PI + 360) % 360; };
  const ecart = (a, b) => { const z = Math.abs(a - b) % 360; return Math.min(z, 360 - z); };
  const bouge = (e) => {
    if (!prise) return;
    const a = angle(e), t = get();
    let nt;
    if (prise === "m") {
      const nm = (Math.round(a / 6 / pas) * pas) % 60, old = t % 60;
      let base = t - old;
      if (old > 45 && nm < 15) base += 60; else if (old < 15 && nm > 45) base -= 60;
      nt = base + nm;
    } else {
      const m = t % 60, h = ((Math.round((a - m * 0.5) / 30) % 12) + 12) % 12;
      nt = (t >= 720 ? 720 : 0) + h * 60 + m;
    }
    set(((nt % 1440) + 1440) % 1440);
  };
  svg.onpointerdown = (e) => { const a = angle(e), t = get(); prise = ecart(a, (t % 720) * 0.5) + 8 < ecart(a, (t % 60) * 6) ? "h" : "m"; svg.setPointerCapture(e.pointerId); bouge(e); };
  svg.onpointermove = bouge;
  svg.onpointerup = svg.onpointercancel = () => { prise = null; };
}

// Problèmes de durées : situations de la vie de classe, plages réalistes (minutes depuis minuit).
const SITUATIONS = [
  ["La récréation", 1, [600, 630], [15, 30]], ["Le film", 0, [840, 960], [75, 150]], ["Le match de football", 0, [840, 1020], [90, 120]],
  ["La séance de piscine", 1, [540, 660], [40, 60]], ["Le trajet en car", 0, [480, 570], [20, 150]], ["La cuisson du gâteau", 1, [900, 1020], [25, 50]],
  ["Le spectacle", 0, [1080, 1230], [60, 150]], ["Le pique-nique", 0, [720, 750], [30, 90]], ["La randonnée", 1, [540, 600], [120, 240]],
  ["Le repas à la cantine", 0, [690, 735], [45, 60]], ["La visite du musée", 1, [570, 840], [60, 120]], ["La répétition de la chorale", 1, [810, 900], [30, 60]],
];
function problemeDuree(niv) {
  const pas = niv === "CP" || niv === "CE1" ? 30 : niv === "CM2" ? 1 : 5, r = NIVEAUX_R.indexOf(niv);
  const cap = r <= 2 ? 120 : 240; // CE1-CE2 : jusqu'à 2 h ; CM : jusqu'à 4 h
  const ok = SITUATIONS.filter(([, , , [a, b]]) => Math.floor(Math.min(b, cap) / pas) * pas >= Math.max(pas, a));
  const [quoi, fem, [d0, d1], [a, b0]] = ok[hasard(ok.length)], b = Math.min(b0, cap);
  const arr = (x, p) => Math.round(x / p) * p;
  const debut = arr(entre(d0, d1), pas === 30 ? 30 : pas);
  const duree = Math.max(pas, arr(entre(Math.max(a, pas), b), pas));
  const types = r <= 1 ? ["fin"] : r === 2 ? ["fin", "duree"] : ["fin", "duree", "debut"];
  return { quoi, fem, debut, duree, fin: debut + duree, q: types[hasard(types.length)] };
}
function enonceDuree(p) {
  const il = p.fem ? "elle" : "il", d = (t) => digHeure(t, true);
  if (p.q === "fin") return `${p.quoi} commence à ${d(p.debut)} et dure ${dureeTxt(p.duree)}. À quelle heure se termine-t-${il} ?`;
  if (p.q === "duree") return `${p.quoi} commence à ${d(p.debut)} et se termine à ${d(p.fin)}. Combien de temps dure-t-${il} ?`;
  return `${p.quoi} se termine à ${d(p.fin)}. ${il === "il" ? "Il" : "Elle"} a duré ${dureeTxt(p.duree)}. À quelle heure a-t-${il} commencé ?`;
}
// Frise « par bonds » : début → heure pile → … → fin.
function friseBonds(a, b) {
  const pts = [a], h1 = Math.ceil(a / 60) * 60, hn = Math.floor(b / 60) * 60;
  if (h1 > a && h1 < b) pts.push(h1);
  if (hn > pts[pts.length - 1] && hn < b) pts.push(hn);
  pts.push(b);
  let html = `<span class="fb-t">${digHeure(pts[0], true)}</span>`;
  for (let i = 1; i < pts.length; i++) html += `<span class="fb-j">+ ${dureeTxt(pts[i] - pts[i - 1])}</span><span class="fb-t">${digHeure(pts[i], true)}</span>`;
  return `<div class="frise-bonds">${html}</div>`;
}

export function horloge(el, opts = {}) {
  const CLE = "bagaschool-horloge";
  const cfg = Object.assign({ mode: "manip", h24: false, reperes: false, lettres: true, en: false, prec: {}, niv: "CE1" }, JSON.parse(localStorage.getItem(CLE) || "{}"));
  const sauver = () => localStorage.setItem(CLE, JSON.stringify(cfg));
  const niv = () => opts.niv || cfg.niv;
  const prec = () => cfg.prec[niv()] || PREC_NIV[niv()] || "m5";
  const pas = () => PREC[prec()][0];
  const tirer = () => { const p = pas(), n = cfg.h24 ? 1440 : 720; let t = hasard(n / p) * p; return t; };
  const maintenant = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
  // états par mode
  let t = maintenant(), voirDig = true;
  let lire = null, score = { ok: 0, tot: 0 };
  let cible = 0, place = 0, verdict = null;
  let pb = null, voirRep = false;
  const fmt = (x) => digHeure(x, cfg.h24);
  const nouvelleLecture = () => {
    const v = tirer(), m = v % 60, h = Math.floor(v / 60) % 12, demi = v >= 720 ? 720 : 0;
    const cands = [];
    if (m % 5 === 0) cands.push(demi + ((m / 5) % 12) * 60 + (h * 5) % 60); // aiguilles inversées
    cands.push(demi + (((m >= 30 ? h + 1 : h + 11) % 12) * 60) + m); // erreur d'une heure
    if (m % 5 === 0 && m) cands.push(demi + h * 60 + m / 5); // minutes lues sur le chiffre
    if (cfg.h24) cands.push((v + 720) % 1440); // matin / après-midi
    for (let k = 0; k < 20; k++) cands.push(tirer());
    const vus = new Set([fmt(v)]), choix = [v];
    for (const c of cands) { const s = fmt(c); if (!vus.has(s)) { vus.add(s); choix.push(c); } if (choix.length === 4) break; }
    lire = { v, choix: melange(choix), pris: null, voir: false };
  };
  const nouvelleCible = () => { cible = tirer(); place = cible >= 720 ? 720 : 0; verdict = null; };
  const phrases = (x, toujours) => `${cfg.lettres || toujours ? `<p class="clk-phrase">${heureParlee(x, cfg.h24)}</p>${cfg.h24 ? `<p class="muted">${heureOfficielle(x)}</p>` : ""}` : ""}${cfg.en ? `<p class="clk-en">${picto("flag")} ${heureEn(x)}</p>` : ""}`;

  const render = () => {
    const pasDrag = pas() >= 5 ? 5 : 1;
    let corps = "";
    if (cfg.mode === "manip") corps = `<div class="clock-wrap">${cadranSVG(t, { reperes: cfg.reperes, cls: "mobile" })}
      <div class="clock-side">
        ${cfg.h24 ? `<p class="clk-moment">${momentIcone(t)}</p>` : ""}
        <div class="clock-digital">${voirDig ? fmt(t) : "? h ??"}</div>
        ${voirDig ? phrases(t) : ""}
        <p class="muted aide-outil">Fais glisser la grande ou la petite aiguille.</p>
        <div class="pills colle"><button class="pill" data-a="-60">− 1 h</button><button class="pill" data-a="-5">− 5 min</button><button class="pill" data-a="-1">− 1 min</button><button class="pill" data-a="1">+ 1 min</button><button class="pill" data-a="5">+ 5 min</button><button class="pill" data-a="60">+ 1 h</button></div>
        <div class="pills colle"><button class="pill" id="ckNow">Heure actuelle</button><button class="pill" id="ckRand">${picto("dices")} Au hasard</button><button class="pill" id="ckDig">${voirDig ? "" + picto("eye-off") + " Masquer l'heure" : "" + picto("eye") + " Afficher l'heure"}</button></div>
      </div></div>`;
    if (cfg.mode === "lire") {
      if (!lire) nouvelleLecture();
      const fini = lire.pris != null || lire.voir;
      corps = `<div class="clock-wrap">${cadranSVG(lire.v, { reperes: cfg.reperes })}
        <div class="clock-side">
          ${cfg.h24 ? `<p class="clk-moment">${momentIcone(lire.v)}</p>` : ""}
          <h3 class="clk-q">Quelle heure est-il ?</h3>
          <div class="clk-choix">${lire.choix.map((c, k) => `<button class="clk-c ${fini && c === lire.v ? "good" : ""} ${lire.pris === k && c !== lire.v ? "bad" : ""}" data-choix="${k}" ${fini ? "disabled" : ""}>${fmt(c)}</button>`).join("")}</div>
          ${fini ? `<div class="clk-rep">${lire.pris != null ? (lire.choix[lire.pris] === lire.v ? "<b>" + picto("circle-check") + " Bravo !</b>" : "<b>Pas tout à fait…</b>") : ""}${phrases(lire.v, true)}</div>` : ""}
          <div class="pills colle">${fini ? "" : `<button class="big-btn soft" id="ckVoir">${picto("eye")} Réponse</button>`}<button class="big-btn" id="ckAutre">Autre heure ${picto("arrow-right")}</button></div>
          ${score.tot ? `<p class="muted">Bonnes réponses : ${score.ok} / ${score.tot}</p>` : ""}
        </div></div>`;
    }
    if (cfg.mode === "placer") corps = `<div class="clock-wrap">${cadranSVG(place, { reperes: cfg.reperes, cls: "mobile" })}
      <div class="clock-side">
        <p class="muted">Place les aiguilles sur :</p>
        <div class="clock-digital">${fmt(cible)}</div>
        ${cfg.lettres ? `<p class="clk-phrase">${heureParlee(cible, cfg.h24)}</p>` : ""}${cfg.en ? `<p class="clk-en">${picto("flag")} ${heureEn(cible)}</p>` : ""}
        ${verdict === true ? `<p class="clk-ok">${picto("circle-check")} Bravo, c'est juste !</p>` : verdict === false ? `<p class="clk-ko">Pas encore : ${(place % 60) !== (cible % 60) ? "regarde la grande aiguille (les minutes)." : "regarde la petite aiguille (les heures)."}</p>` : verdict === "sol" ? `<p class="clk-ok">Voilà la solution.</p>` : ""}
        <div class="pills colle"><button class="big-btn" id="ckVerif">${picto("check")} Vérifier</button><button class="big-btn soft" id="ckSol">${picto("eye")} Solution</button></div>
        <div class="pills"><span class="colle"><button class="pill" data-p="-60">− 1 h</button><button class="pill" data-p="-5">− 5 min</button><button class="pill" data-p="5">+ 5 min</button><button class="pill" data-p="60">+ 1 h</button></span><button class="pill" id="ckCible">Autre heure ${picto("arrow-right")}</button></div>
      </div></div>`;
    if (cfg.mode === "duree") {
      if (!pb) pb = problemeDuree(niv());
      const cache = (k) => !voirRep && pb.q === k;
      corps = `<div class="clk-duree">
        <p class="clk-enonce">${enonceDuree(pb)}</p>
        <div class="clk-deux">
          <div class="clk-une"><b>Début</b>${cache("debut") ? `<div class="clk-mystere">?</div>` : cadranSVG(pb.debut, { cls: "sm", reperes: cfg.reperes })}<span class="clk-d">${cache("debut") ? "? h ??" : digHeure(pb.debut, true)}</span></div>
          <div class="clk-fl">${picto("arrow-right")}<span>${cache("duree") ? "?" : dureeTxt(pb.duree)}</span></div>
          <div class="clk-une"><b>Fin</b>${cache("fin") ? `<div class="clk-mystere">?</div>` : cadranSVG(pb.fin, { cls: "sm", reperes: cfg.reperes })}<span class="clk-d">${cache("fin") ? "? h ??" : digHeure(pb.fin, true)}</span></div>
        </div>
        ${voirRep ? `<div class="clk-rep"><b>Réponse : ${pb.q === "fin" ? digHeure(pb.fin, true) : pb.q === "debut" ? digHeure(pb.debut, true) : dureeTxt(pb.duree)}</b>${friseBonds(pb.debut, pb.fin)}</div>` : ""}
        <div class="pills colle">${voirRep ? "" : `<button class="big-btn soft" id="ckRepD">${picto("eye")} Réponse</button>`}<button class="big-btn" id="ckPb">Autre problème ${picto("arrow-right")}</button></div>
      </div>`;
    }
    el.innerHTML = `
      <div class="tool-top wrap">
        <div class="seg">${[["manip", "" + picto("hand") + " Manipuler"], ["lire", "" + picto("eye") + " Lire l'heure"], ["placer", "" + picto("target") + " Placer les aiguilles"], ["duree", "" + picto("timer") + " Durées"]].map(([k, v]) => `<button data-mode="${k}" class="${cfg.mode === k ? "on" : ""}">${v}</button>`).join("")}</div>
      </div>
      <div class="tool-top wrap">
        ${opts.niv ? "" : `<div class="seg">${NIVEAUX_R.map((x) => `<button data-niv="${x}" class="${niv() === x ? "on" : ""}">${x}</button>`).join("")}</div>`}
        ${cfg.mode === "duree" ? "" : `<div class="tables"><span class="colle">${Object.entries(PREC).map(([k, [, l]]) => `<button class="mini ${prec() === k ? "on" : ""}" data-prec="${k}">${l}</button>`).join("")}</span></div>`}
        <span class="colle">${cfg.mode === "duree" ? "" : `<button class="pill ${cfg.h24 ? "on" : ""}" id="ck24">${cfg.h24 ? "✓ " : ""}Sur 24 h</button>
        <button class="pill ${cfg.lettres ? "on" : ""}" id="ckLet">${cfg.lettres ? "✓ " : ""}En lettres</button>`}
        <button class="pill ${cfg.reperes ? "on" : ""}" id="ckRep">${cfg.reperes ? "✓ " : ""}Repères minutes</button>
        ${cfg.mode === "duree" ? "" : `<button class="pill ${cfg.en ? "on" : ""}" id="ckEn">${cfg.en ? "✓ " : ""}English</button>`}</span>
      </div>
      ${corps}`;
    const svg = el.querySelector("svg.mobile");
    if (svg && cfg.mode === "manip") aiguillesMobiles(svg, () => t, (v) => { t = v; aiguilles(svg, t); majTexte(); }, 1);
    if (svg && cfg.mode === "placer") aiguillesMobiles(svg, () => place, (v) => { place = v; verdict = null; aiguilles(svg, place); const f = el.querySelector(".clk-ok,.clk-ko"); if (f) f.remove(); }, pasDrag);
  };
  // Pendant le glissement, on ne met à jour que le texte (pas tout l'outil).
  const majTexte = () => {
    const side = el.querySelector(".clock-side"); if (!side) return;
    const dg = side.querySelector(".clock-digital"); if (dg) dg.textContent = voirDig ? fmt(t) : "? h ??";
    const old = side.querySelectorAll(".clk-phrase,.clk-en,.clock-side > p.muted:not(:last-of-type)");
    const mo = side.querySelector(".clk-moment"); if (mo) mo.textContent = momentIcone(t);
    if (voirDig) { old.forEach((n) => n.remove()); dg.insertAdjacentHTML("afterend", phrases(t)); }
  };
  render();
  el.onclick = (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.mode) { cfg.mode = b.dataset.mode; sauver(); }
    if (b.dataset.niv) { cfg.niv = b.dataset.niv; sauver(); lire = null; pb = null; nouvelleCible(); voirRep = false; }
    if (b.dataset.prec) { cfg.prec[niv()] = b.dataset.prec; sauver(); lire = null; nouvelleCible(); }
    if (b.id === "ck24") { cfg.h24 = !cfg.h24; sauver(); lire = null; nouvelleCible(); }
    if (b.id === "ckLet") { cfg.lettres = !cfg.lettres; sauver(); }
    if (b.id === "ckRep") { cfg.reperes = !cfg.reperes; sauver(); }
    if (b.id === "ckEn") { cfg.en = !cfg.en; sauver(); }
    if (b.dataset.a) t = ((t + +b.dataset.a) % 1440 + 1440) % 1440;
    if (b.id === "ckNow") t = maintenant();
    if (b.id === "ckRand") t = tirer();
    if (b.id === "ckDig") voirDig = !voirDig;
    if (b.dataset.choix != null && lire.pris == null) { lire.pris = +b.dataset.choix; score.tot++; if (lire.choix[lire.pris] === lire.v) score.ok++; }
    if (b.id === "ckVoir") lire.voir = true;
    if (b.id === "ckAutre") nouvelleLecture();
    if (b.dataset.p) { place = ((place + +b.dataset.p) % 1440 + 1440) % 1440; verdict = null; }
    if (b.id === "ckVerif") verdict = place % 720 === cible % 720;
    if (b.id === "ckSol") { place = cible; verdict = "sol"; }
    if (b.id === "ckCible") nouvelleCible();
    if (b.id === "ckRepD") voirRep = true;
    if (b.id === "ckPb") { pb = problemeDuree(niv()); voirRep = false; }
    render();
  };
  nouvelleCible();
  render();
}

// =====================================================================
// Date du jour : jour, numéro, mois, année, en français et/ou en anglais.
// « À compléter » (par défaut) : quatre cases vides, toutes les étiquettes en dessous ;
// les élèves touchent ou glissent l'étiquette dans sa case, puis on vérifie.
// « Afficher » : la date du jour (toucher une case la cache). L'année est facultative.
// =====================================================================
const JOURS_FR = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];
const JOURS_EN = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const MOIS_FR = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const MOIS_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const ordEn = (n) => n + (n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th");
const numFr = (n) => n === 1 ? "1er" : String(n);
const jourIdx = (d) => (d.getDay() + 6) % 7;
function saison(d) {
  const k = (d.getMonth() + 1) * 100 + d.getDate();
  return k < 320 || k >= 1221 ? ["l'hiver", "winter", picto("snowflake")] : k < 621 ? ["le printemps", "spring", picto("flower-2")] : k < 922 ? ["l'été", "summer", picto("sun")] : ["l'automne", "autumn", picto("leaf")];
}
const CASES_DATE = [["jour", "Jour", "Day"], ["num", "Date", "Date"], ["mois", "Mois", "Month"], ["annee", "Année", "Year"]];

export function dateDuJour(el) {
  const CLE = "bagaschool-date";
  const cfg = Object.assign({ langue: "fr", mode: "construire", annee: true }, JSON.parse(localStorage.getItem(CLE) || "{}"));
  const sauver = () => localStorage.setItem(CLE, JSON.stringify(cfg));
  let decal = 0, caches = new Set(), choix = {}, verifie = false;
  const fr = () => cfg.langue !== "en", en = () => cfg.langue !== "fr";
  const cases = () => CASES_DATE.filter(([k]) => cfg.annee || k !== "annee");
  const jourJ = () => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + decal); return d; };
  const valeurs = (d) => ({ jour: jourIdx(d), num: d.getDate(), mois: d.getMonth(), annee: d.getFullYear() });
  const libelle = (k, v) => {
    if (v == null) return ["", ""];
    if (k === "jour") return [JOURS_FR[v], JOURS_EN[v]];
    if (k === "num") return [numFr(v), ordEn(v)];
    if (k === "mois") return [MOIS_FR[v], MOIS_EN[v]];
    return [String(v), String(v)];
  };
  const double = ([f, e]) => cfg.langue === "both" && f !== e ? `${escO(f)}<small>${escO(e)}</small>` : escO(fr() ? f : e);
  const titre = (lf, le) => cfg.langue === "both" && lf !== le ? `${lf} · ${le}` : fr() ? lf : le;
  const phrasesDate = (d) => {
    const hier = new Date(d); hier.setDate(d.getDate() - 1);
    const dem = new Date(d); dem.setDate(d.getDate() + 1);
    const v = valeurs(d), s = saison(d), out = [], an = cfg.annee ? ` ${v.annee}` : "";
    const ajd = decal === 0;
    if (fr()) out.push(`<p class="dt-phrase">${ajd ? "Aujourd'hui, nous sommes" : "Ce jour-là, nous sommes"} <b>${JOURS_FR[v.jour]} ${numFr(v.num)} ${MOIS_FR[v.mois]}${an}</b>.</p>
      <p class="dt-sous">Hier, c'était ${JOURS_FR[jourIdx(hier)]} ${numFr(hier.getDate())} ${MOIS_FR[hier.getMonth()]}. Demain, ce sera ${JOURS_FR[jourIdx(dem)]} ${numFr(dem.getDate())} ${MOIS_FR[dem.getMonth()]}.</p>`);
    if (en()) out.push(`<p class="dt-phrase en">${picto("flag")} ${ajd ? "Today is" : "It is"} <b>${JOURS_EN[v.jour]} ${ordEn(v.num)} ${MOIS_EN[v.mois]}${an}</b>.</p>
      <p class="dt-sous en">Yesterday was ${JOURS_EN[jourIdx(hier)]}. Tomorrow will be ${JOURS_EN[jourIdx(dem)]}.</p>`);
    // Les textes sont échappés un à un ; l'icône de saison (SVG) reste du HTML.
    const extras = [escO(`${p2(v.num)}/${p2(v.mois + 1)}${cfg.annee ? "/" + v.annee : ""}`)];
    if (fr()) extras.push(`${s[2]} ${escO(`Saison : ${s[0]}`)}`);
    if (en()) extras.push(`${fr() ? "" : s[2] + " "}${escO(`Season: ${s[1]}`)}`);
    if (fr()) extras.push(escO(`En lettres : le ${v.num === 1 ? "premier" : enLettres(v.num)} ${MOIS_FR[v.mois]}${cfg.annee ? " " + enLettres(v.annee) : ""}`));
    return out.join("") + `<p class="dt-extra">${extras.join(" · ")}</p>`;
  };
  // Toutes les étiquettes, rangée par rangée (une rangée par case).
  const banque = (d) => {
    const v = valeurs(d);
    const rangs = {
      jour: JOURS_FR.map((_, i) => [i, libelle("jour", i)]),
      num: Array.from({ length: 31 }, (_, i) => [i + 1, [String(i + 1), String(i + 1)]]),
      mois: MOIS_FR.map((_, i) => [i, libelle("mois", i)]),
      annee: [v.annee - 1, v.annee, v.annee + 1].map((y) => [y, [String(y), String(y)]]),
    };
    return `<div class="dt-banque">${cases().map(([k, lf, le]) => `<div class="dt-rang"><span class="dt-rang-lab">${titre(lf, le)}</span>
      <div class="dt-picker dt-p-${k}">${rangs[k].map(([val, lab]) => `<button class="dt-opt t-${k} ${choix[k] === val ? "on" : ""}" data-k="${k}" data-opt="${val}">${double(lab)}</button>`).join("")}</div></div>`).join("")}</div>`;
  };
  const render = () => {
    const d = jourJ(), v = valeurs(d), construire = cfg.mode === "construire";
    const juste = construire && cases().every(([k]) => choix[k] === v[k]);
    el.innerHTML = `
      <div class="tool-top wrap">
        <div class="seg">${[["fr", "" + picto("flag") + " Français"], ["en", "" + picto("flag") + " English"], ["both", "FR + EN"]].map(([k, l]) => `<button data-lang="${k}" class="${cfg.langue === k ? "on" : ""}">${l}</button>`).join("")}</div>
        <div class="seg">${[["construire", "" + picto("puzzle") + " À compléter"], ["voir", "" + picto("eye") + " Afficher"]].map(([k, l]) => `<button data-dmode="${k}" class="${cfg.mode === k ? "on" : ""}">${l}</button>`).join("")}</div>
        <button class="pill ${cfg.annee ? "on" : ""}" id="dtAn">${cfg.annee ? "✓ " : ""}Avec l'année</button>
        <div class="pills colle"><button class="pill" data-dec="-1" aria-label="Jour précédent">${picto("chevron-left")}</button><button class="pill ${decal ? "" : "on"}" id="dtAuj">Aujourd'hui</button><button class="pill" data-dec="1" aria-label="Jour suivant">${picto("chevron-right")}</button></div>
      </div>
      <div class="dt-board">
        <div class="dt-tiles n${cases().length}">${cases().map(([k, lf, le]) => {
          const val = construire ? choix[k] : v[k], cache = !construire && caches.has(k);
          const etat = construire && verifie ? (choix[k] == null ? "vide" : choix[k] === v[k] ? "ok" : "ko") : "";
          return `<button class="dt-tile t-${k} ${construire && val == null ? "attente" : ""} ${etat}" data-tile="${k}" aria-label="${titre(lf, le)}"><span class="dt-lab">${titre(lf, le)}</span><span class="dt-val">${cache ? "?" : val == null ? "" : double(libelle(k, val))}</span></button>`;
        }).join("")}</div>
        ${construire ? `<p class="muted center aide-outil">Touche ou fais glisser une étiquette dans sa case. Touche une case pour la vider.</p>${banque(d)}
          <div class="pills colle"><button class="big-btn" id="dtVerif">${picto("check")} Vérifier</button><button class="big-btn soft" id="dtEff">${picto("rotate-ccw")} Tout effacer</button></div>` : `<p class="muted center aide-outil">Touche une case pour la cacher ou la montrer.</p>`}
        ${construire && verifie ? (juste ? `<p class="dt-bravo">${picto("party-popper")} Bravo, la date est juste !</p>` : `<p class="dt-encore">${cases().some(([k]) => choix[k] == null) ? "Il manque des étiquettes. " : ""}${cases().some(([k]) => choix[k] != null && choix[k] !== v[k]) ? "Les cases rouges sont à corriger." : ""}</p>`) : ""}
        <div class="dt-phrases">${!construire || juste ? phrasesDate(d) : ""}</div>
        <div class="dt-heure" id="dtH">${p2(new Date().getHours())}:${p2(new Date().getMinutes())}</div>
      </div>`;
  };
  const poser = (k, val) => { choix[k] = val; verifie = false; };
  el.onclick = (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.lang) { cfg.langue = b.dataset.lang; sauver(); }
    if (b.dataset.dmode) { cfg.mode = b.dataset.dmode; sauver(); verifie = false; }
    if (b.id === "dtAn") { cfg.annee = !cfg.annee; sauver(); verifie = false; }
    if (b.dataset.dec) { decal += +b.dataset.dec; choix = {}; verifie = false; }
    if (b.id === "dtAuj") { decal = 0; choix = {}; verifie = false; }
    if (b.dataset.tile) { const k = b.dataset.tile; if (cfg.mode === "construire") { delete choix[k]; verifie = false; } else caches.has(k) ? caches.delete(k) : caches.add(k); }
    if (b.dataset.opt != null) poser(b.dataset.k, +b.dataset.opt);
    if (b.id === "dtVerif") verifie = true;
    if (b.id === "dtEff") { choix = {}; verifie = false; }
    render();
  };
  // Glisser une étiquette (doigt, stylet de TBI ou souris) jusqu'à sa case : seule sa propre case l'accepte.
  const finGlisse = glisser(el, {
    source: ".dt-opt", cible: ".dt-tile", accepte: (b, c) => c.dataset.tile === b.dataset.k,
    deposer: (k, c, b) => { if (c) poser(k, +b.dataset.opt); render(); },
  });
  render();
  const tm = setInterval(() => { const h = el.querySelector("#dtH"); if (h) h.textContent = `${p2(new Date().getHours())}:${p2(new Date().getMinutes())}`; }, 15000);
  return () => { clearInterval(tm); finGlisse(); };
}

// =====================================================================
// Mot du jour : un mot par jour d'école (du lundi au vendredi), par niveau.
// =====================================================================
const REF_MOT = Date.UTC(2026, 8, 1); // rentrée 2026 : premier mot
function joursEcole(d) {
  const t = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  const jours = Math.floor((t - REF_MOT) / 864e5), sem = Math.floor(jours / 7), r = ((jours % 7) + 7) % 7;
  const dow0 = new Date(REF_MOT).getUTCDay(); // jour de la semaine de la référence
  let ouvres = 0;
  for (let k = 0; k < r; k++) { const w = (dow0 + k) % 7; if (w !== 0 && w !== 6) ouvres++; }
  return sem * 5 + ouvres;
}
const reMot = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const surligne = (phrase, mot) => {
  const racine = mot.length > 5 ? mot.slice(0, mot.length - 2) : mot;
  try { return escO(phrase).replace(new RegExp(`(\\p{L}*${reMot(escO(racine))}\\p{L}*)`, "iu"), "<mark>$1</mark>"); } catch { return escO(phrase); }
};
function direFr(txt) {
  if (typeof speechSynthesis === "undefined") return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(txt); u.lang = "fr-FR"; u.rate = 0.85;
  const v = speechSynthesis.getVoices().find((x) => /^fr/i.test(x.lang)); if (v) u.voice = v;
  speechSynthesis.speak(u);
}

export function motDuJour(el, { niv }) {
  const liste = MOTS[niv] || MOTS.CE1, n = liste.length;
  const base = joursEcole(new Date());
  let i = ((base % n) + n) % n, vus = new Set(), syll = niv === "CP" || niv === "CE1";
  const aToi = (m) => niv === "CP" || niv === "CE1" ? `Dessine « ${escO(m.mot)} », puis dis une phrase avec ce mot.` : niv === "CE2" ? `Invente une phrase avec « ${escO(m.mot)} ».` : `Invente une phrase avec « ${escO(m.mot)} », puis cherche-le dans le dictionnaire.`;
  const cartes = (m) => [
    ["def", "Ce que ça veut dire", `<p>${escO(m.def)}</p>`],
    ["ex", "Dans une phrase", `<p>${surligne(m.ex, m.mot)}</p>`],
    m.syn?.length && ["syn", "Synonymes", `<p>${m.syn.map(escO).join(", ")}</p>`],
    m.ctr?.length && ["ctr", "Contraires", `<p>${m.ctr.map(escO).join(", ")}</p>`],
    m.fam?.length && ["fam", "Famille de mots", `<p>${m.fam.map(escO).join(", ")}</p>`],
    ["atoi", "À toi !", `<p>${aToi(m)}</p>`],
  ].filter(Boolean);
  const motHTML = (m) => syll && m.syll ? m.syll.split("-").map((s, k) => `<span class="sy${k % 2}">${escO(s)}</span>`).join("") : escO(m.mot);
  const render = () => {
    const m = liste[i], cs = cartes(m), dec = i - (((base % n) + n) % n);
    const prec = [1, 2, 3, 4, 5].map((k) => (((i - k) % n) + n) % n);
    el.innerHTML = `
      <div class="tool-top wrap center-row">
        <span class="colle"><button class="pill" id="mjPrev">${picto("chevron-left")} Mot précédent</button>
        <button class="pill ${dec ? "" : "on"}" id="mjAuj">${picto("calendar")} Mot du jour</button>
        <button class="pill" id="mjNext">Mot suivant ${picto("chevron-right")}</button>
        <button class="pill" id="mjHas" aria-label="Mot au hasard" title="Mot au hasard">${picto("dices")}</button></span>
        <span class="colle"><button class="pill" id="mjDire">${picto("volume-2")} Écouter</button>${m.syll ? `<button class="pill ${syll ? "on" : ""}" id="mjSyl">${syll ? "✓ " : ""}Syllabes</button>` : ""}<button class="pill" id="mjTout">${vus.size === cs.length ? "Tout cacher" : "Tout montrer"}</button></span>
      </div>
      <div class="mdj-tete">
        <div class="mdj-mot">${motHTML(m)}</div>
        <div class="mdj-info"><span class="mdj-nat">${escO(m.nat)}</span>${m.theme ? `<span class="mdj-theme">${escO(m.theme)}</span>` : ""}</div>
      </div>
      <div class="rit-cartes">${cs.map(([k, titre, corps]) => `<button class="rit-carte ${vus.has(k) ? "vu" : ""}" data-mc="${k}" aria-label="${vus.has(k) ? "Cacher" : "Montrer"} : ${titre}"><span class="rit-titre">${titre}</span><span class="rit-corps">${vus.has(k) ? corps : picto("circle-help")}</span></button>`).join("")}</div>
      <div class="mdj-revis"><span class="muted">Pour réviser :</span>${prec.map((k) => `<button class="mini" data-mi="${k}">${escO(liste[k].mot)}</button>`).join("")}</div>`;
  };
  el.onclick = (e) => {
    const b = e.target.closest("button"); if (!b) return;
    const go = (k) => { i = ((k % n) + n) % n; vus.clear(); };
    if (b.id === "mjPrev") go(i - 1);
    if (b.id === "mjNext") go(i + 1);
    if (b.id === "mjAuj") go(base);
    if (b.id === "mjHas") go(hasard(n));
    if (b.dataset.mi != null) go(+b.dataset.mi);
    if (b.id === "mjSyl") syll = !syll;
    if (b.id === "mjDire") { const m = liste[i]; direFr(`${m.mot}. ${vus.has("ex") ? m.ex : ""}`); return; }
    if (b.dataset.mc) { const k = b.dataset.mc; vus.has(k) ? vus.delete(k) : vus.add(k); }
    if (b.id === "mjTout") { const cs = cartes(liste[i]); vus = vus.size === cs.length ? new Set() : new Set(cs.map(([k]) => k)); }
    render();
  };
  render();
}

// =====================================================================
// Rituels du matin : date, nombre du jour, mot du jour, horloge,
// enquête grammaticale, phrases à transposer.
// =====================================================================
// ---------- Mes rituels (v0.251) : la liste de la prof pour chaque jour, lancée d'un clic et enchaînée avec « Suivant » ----------
// localStorage bagaschool-mes-rituels = { meme: bool, tous: [étape], jours: { 1: [étape] … 5 } } (1 = lundi).
// Étape : { t: "r", k: onglet de cet outil } | { t: "o", id: outil du tableau } | { t: "p", titre, texte } (rituel écrit par la prof).
// Le calendrier de l'avent ne se lance qu'en décembre.
const CLE_MES = "bagaschool-mes-rituels";
const JOURS_MES = [[1, "Lundi"], [2, "Mardi"], [3, "Mercredi"], [4, "Jeudi"], [5, "Vendredi"]];
const OUTILS_DU_JOUR = ["phrase-jour", "probleme-jour", "calcul", "fluence", "avent"];
export const lireMesRituels = () => { try { return JSON.parse(localStorage.getItem(CLE_MES) || "null") ?? {}; } catch { return {}; } };
const ecrireMes = (v) => { try { localStorage.setItem(CLE_MES, JSON.stringify(v)); } catch { /* stockage plein */ } };
export const listeMes = (cfg, j) => (cfg.meme ? cfg.tous : cfg.jours?.[j]) ?? [];
export const etapesDuJour = (cfg = lireMesRituels(), d = new Date()) => listeMes(cfg, d.getDay()).filter((e) => !(e.t === "o" && e.id === "avent" && d.getMonth() !== 11));
const jourDefaut = () => { const j = new Date().getDay(); return j >= 1 && j <= 5 ? j : 1; };

const ONGLETS_R = [["mes", "" + picto("list-checks") + " Mes rituels"], ["date", "" + picto("calendar") + " Date"], ["nombre", "" + picto("hash") + " Nombre du jour"], ["mot", "" + picto("message-circle") + " Mot du jour"], ["horloge", "" + picto("clock-3") + " Horloge"], ["grammaire", "" + picto("search") + " Enquête grammaticale"], ["transfo", "" + picto("repeat") + " Phrases à transposer"]];

export function rituels(el, ctx = {}) {
  const outils = ctx.outils ?? [];
  const outil = (id) => outils.find((o) => o.id === id);
  const nomEtape = (e) => (e.t === "r" ? (ONGLETS_R.find(([k]) => k === e.k)?.[1].replace(/<svg[\s\S]*?<\/svg>\s*/, "") ?? e.k) : e.t === "o" ? outil(e.id)?.nom ?? e.id : e.titre || "Mon rituel");
  const iconeEtape = (e) => (e.t === "r" ? ONGLETS_R.find(([k]) => k === e.k)?.[1].match(/<svg[\s\S]*?<\/svg>/)?.[0] ?? "" : e.t === "o" ? outil(e.id)?.icone ?? picto("layout-grid") : picto("pencil"));
  let mes = lireMesRituels(), jourMes = jourDefaut(), ajout = false, perso = false;
  let run = null; // { etapes, i } quand les rituels sont lancés
  let niv = localStorage.getItem("bagaschool-rituel-niv") || "CE1";
  if (!NIVEAUX_R.includes(niv)) niv = "CE1";
  let onglet = localStorage.getItem("bagaschool-rituel-onglet") || "date";
  if (!ONGLETS_R.some(([k]) => k === onglet)) onglet = "date";
  let n = 0, vus = new Set(), cacheNb = false, reglerNb = false;
  let off = new Set(JSON.parse(localStorage.getItem(CARTES_NB_OFF) || "[]"));
  let gi = 0, montreF = new Set(), montreN = new Set(), marques = {}, phrasePerso = "", reglerCons = false;
  let ti = 0, montreT = new Set();
  const tirerNb = () => { const m = MAX_NB[niv]; n = entre(niv === "CP" ? 1 : Math.ceil(m / 20), m); vus.clear(); };
  const phrasesNiv = () => melange(PHRASES_G.map((_, k) => k).filter((k) => NIVEAUX_R.indexOf(PHRASES_G[k][2] || "CP") <= NIVEAUX_R.indexOf(niv)));
  let ordreG = phrasesNiv();
  const listeT = () => TRANSFOS[["CM1", "CM2"].includes(niv) ? "c3" : "c2"];
  const cartesVisibles = () => cartesNombre(n, niv).filter(([k]) => !off.has(k));
  tirerNb(); ti = hasard(listeT().length);
  if (sessionStorage.getItem("bagaschool-rituels-lancer")) { sessionStorage.removeItem("bagaschool-rituels-lancer"); const et = etapesDuJour(mes); if (et.length) run = { etapes: et, i: 0 }; }

  el.innerHTML = `<div class="tool-top wrap" id="ritTete"></div><div class="rituel" id="ritCorps"></div>`;
  const tete = el.querySelector("#ritTete"), corps = el.querySelector("#ritCorps");
  let finSous = null;

  const vueNombre = () => {
    const cartes = cartesVisibles();
    return `<div class="tool-top wrap center-row">
        <label class="inline">Nombre <input type="number" id="nb" min="0" max="${MAX_NB[niv]}" value="${n}" class="rit-input"></label>
        <span class="colle"><button class="pill" id="hasard">${picto("dices")} Au hasard</button><button class="pill" id="toutvoir">${cartes.length && cartes.every(([k]) => vus.has(k)) ? "Tout cacher" : "Tout montrer"}</button><button class="pill ${cacheNb ? "on" : ""}" id="cachenb">${cacheNb ? "Montrer" : "Cacher"} le nombre</button></span>
        <button class="pill ${reglerNb ? "on" : ""}" id="reglernb">${picto("settings")} Choisir les activités</button></div>
      ${reglerNb ? `<div class="rit-choix"><p class="muted">Touchez une activité pour l'ajouter ou l'enlever (le choix est gardé sur cet appareil). Certaines n'apparaissent qu'à partir d'un niveau.</p>
        <div class="tables">${CARTES_NB.map(([k, l]) => `<button class="mini ${off.has(k) ? "" : "on"}" data-nbk="${k}">${l}</button>`).join("")}</div>
        <div class="pills colle"><button class="pill" id="nbTous">Tout cocher</button><button class="pill" id="reglernbOk">Fermer</button></div></div>` : ""}
      <div class="rit-nb">${cacheNb ? "?" : fmtNb(n)}</div>
      <div class="rit-cartes">${cartes.map(([k, titre, contenu]) => `<button class="rit-carte ${vus.has(k) ? "vu" : ""}" data-carte="${k}" aria-label="${vus.has(k) ? "Cacher" : "Montrer"} : ${titre}"><span class="rit-titre">${titre}</span><span class="rit-corps">${vus.has(k) ? contenu : picto("circle-help")}</span></button>`).join("") || `<p class="muted">Aucune activité choisie pour ce niveau : touchez « Choisir les activités ».</p>`}</div>`;
  };
  const vueGrammaire = () => {
    const perso = phrasePerso.trim();
    const ph = perso ? { toks: perso.split(/\s+/).map((m, w) => ({ m, n: "?", w })), groupes: [] } : parsePhrase(PHRASES_G[ordreG[gi % ordreG.length]]);
    const natOk = NAT_NIV[niv], fctOk = FCT_NIV[niv];
    const mot = (t) => {
      if (!t.n) return `<span class="gw-pt">${escO(t.m)}</span>`;
      const nat = !perso && montreN.has(t.n) && NATURES[t.n];
      return `<span class="gw ${marques[t.w] ? "m" + marques[t.w] : ""}" data-w="${t.w}" ${nat ? `style="--nc:${nat[1]}"` : ""}><span class="gw-m">${escO(t.m)}</span>${nat ? `<span class="gw-tag">${nat[0].toLowerCase()}</span>` : ""}</span>`;
    };
    let html = "", k = 0;
    while (k < ph.toks.length) {
      const t = ph.toks[k], g = t.n && ph.groupes.find((g) => g.a === t.w && montreF.has(g.f));
      if (g) {
        let inner = ""; while (k < ph.toks.length) { const tk = ph.toks[k]; inner += mot(tk) + " "; k++; if (tk.n && tk.w === g.b) break; }
        const [lib, col] = FONCTIONS[g.f];
        html += `<span class="gg" style="--fc:${col}">${inner}<span class="gg-tag">${lib}${g.sous && ["CM1", "CM2"].includes(niv) ? ` (${g.sous})` : ""}</span></span> `;
      } else { html += mot(t) + " "; k++; }
    }
    return `<div class="tool-top wrap center-row">
        ${perso ? "" : `<button class="pill" id="gsuiv">Phrase suivante ›</button>`}
        <div class="seg">${fctOk.map((f) => `<button data-fct="${f}" class="${montreF.has(f) ? "on" : ""}" ${perso ? "disabled" : ""}><span class="dot" style="background:${FONCTIONS[f][1]}"></span>${FONCTIONS[f][0]}</button>`).join("")}</div>
        <div class="seg">${natOk.map((x) => `<button data-nat="${x}" class="${montreN.has(x) ? "on" : ""}" ${perso ? "disabled" : ""}>${NATURES[x][0]}</button>`).join("")}</div>
        <button class="pill" id="gefface">Tout cacher</button></div>
      ${(() => { const L = consignesNiveau(niv), ids = idsCons(niv), perso = lireCons()[niv]?.texte != null;
        return `<div class="rit-consigne${L.length ? "" : " vide"}">${L.length ? `<ol>${L.map((x) => `<li>${escO(x)}</li>`).join("")}</ol>` : `<span class="muted">Pas de consigne</span>`}
          <button type="button" class="pill${reglerCons ? " on" : ""}" id="gcons" title="Choisir ou écrire la consigne" aria-label="Choisir ou écrire la consigne">${picto("pencil")}</button></div>
        ${reglerCons ? `<div class="rit-choix rit-cons-choix"><p class="muted">Touche une consigne pour l'ajouter ou l'enlever (gardé pour le ${niv}, sur cet appareil).</p>
          <div class="tables">${consignesProposees(niv).map(([id, t]) => `<button type="button" class="mini ${ids.includes(id) ? "on" : ""}" data-gc="${id}">${escO(t)}</button>`).join("")}</div>
          <label class="rit-cons-perso">Ou écris ta consigne (une par ligne)<textarea id="gconsTxt" rows="3" placeholder="Souligne le verbe en rouge.">${escO(L.join("\n"))}</textarea></label>
          <div class="pills colle">${perso || lireCons()[niv] ? `<button type="button" class="pill" id="gconsDef">${picto("rotate-ccw")} Consigne proposée</button>` : ""}<button type="button" class="pill" id="gconsOk">${picto("check")} Fermer</button></div></div>` : ""}`; })()}
      <div class="rit-phrase rc-board">${html}</div>
      <div class="tool-top wrap center-row"><label class="inline grow">Ou écris ta phrase <input id="gperso" value="${escO(phrasePerso)}" placeholder="Ta phrase (on souligne à la main)"></label>${perso ? `<button class="pill" id="gcorpus">Revenir aux phrases prêtes</button>` : ""}</div>
      <p class="muted center aide-outil">Touche un mot pour le colorier (rouge, bleu, vert, puis rien). Les boutons montrent la correction.</p>`;
  };
  const vueTransfo = () => {
    const [p, cons] = listeT()[ti % listeT().length];
    return `<div class="tool-top wrap center-row"><span class="colle"><button class="pill" id="tsuiv">Phrase suivante ›</button><button class="pill" id="ttout">${montreT.size === cons.length ? "Tout cacher" : "Tout montrer"}</button></span></div>
      <div class="rit-phrase">${escO(p)}</div>
      <div class="rit-transfos">${cons.map(([c, rep], k) => `<div class="rit-tr"><p class="rit-cons">${escO(c)}</p><button class="rit-rep ${montreT.has(k) ? "vu" : ""}" data-tr="${k}" aria-label="${montreT.has(k) ? "Cacher" : "Montrer"} la réponse : ${escO(c)}">${montreT.has(k) ? escO(rep) : "Montrer la réponse"}</button></div>`).join("")}</div>`;
  };
  const vueMes = () => {
    const L = listeMes(mes, jourMes), nomJour = mes.meme ? "" : JOURS_MES.find(([j]) => j === jourMes)[1].toLowerCase();
    const choixOutils = outils.filter((o) => o.id !== "rituels" && !OUTILS_DU_JOUR.includes(o.id)).sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
    return `<div class="mr">
      <div class="mr-tete">${mes.meme ? `<b class="mr-tous">Tous les jours</b>` : `<span class="colle">${JOURS_MES.map(([j, n]) => `<button type="button" class="pill${j === jourMes ? " on" : ""}" data-mrj="${j}">${n}</button>`).join("")}</span>`}
        <label class="mr-meme"><input type="checkbox" id="mrMeme"${mes.meme ? " checked" : ""}> Pareil tous les jours</label></div>
      <ol class="mr-liste">${L.map((e, i) => `<li class="mr-et"><span class="mr-num">${i + 1}</span><span class="mr-ic">${iconeEtape(e)}</span><span class="mr-nom">${escO(nomEtape(e))}${e.t === "p" && e.texte ? `<small>${escO(e.texte)}</small>` : e.t === "o" && e.id === "avent" ? `<small>Seulement en décembre</small>` : ""}</span>
        <span class="colle mr-act"><button type="button" class="pill" data-mru="${i}" aria-label="Monter" title="Monter"${i ? "" : " disabled"}>${picto("chevron-up")}</button><button type="button" class="pill" data-mrd="${i}" aria-label="Descendre" title="Descendre"${i < L.length - 1 ? "" : " disabled"}>${picto("chevron-down")}</button><button type="button" class="pill" data-mrx="${i}" aria-label="Retirer" title="Retirer">${picto("x")}</button></span></li>`).join("")}</ol>
      ${ajout ? `<div class="mr-choix">
        <div class="mr-g"><b>Rituels du matin</b><div class="mr-els">${ONGLETS_R.filter(([k]) => k !== "mes").map(([k]) => `<button type="button" data-mra="r|${k}">${escO(nomEtape({ t: "r", k }))}</button>`).join("")}</div></div>
        <div class="mr-g"><b>Outils du jour</b><div class="mr-els">${OUTILS_DU_JOUR.filter(outil).map((id) => `<button type="button" data-mra="o|${id}">${escO(outil(id).nom)}</button>`).join("")}</div></div>
        <div class="mr-g"><b>Autre</b><div class="mr-els"><select id="mrOutil" aria-label="Un autre outil"><option value="">Un autre outil…</option>${choixOutils.map((o) => `<option value="${o.id}">${escO(o.nom)}</option>`).join("")}</select><button type="button" data-mra="p" class="${perso ? "on" : ""}">${picto("pencil")} Un rituel écrit par moi</button></div></div>
        ${perso ? `<form class="mr-perso-f" id="mrPerso"><input name="titre" placeholder="Titre (ex. La météo)" required maxlength="60" autocomplete="off"><input name="texte" placeholder="Consigne affichée (facultatif)" maxlength="200" autocomplete="off"><button class="primary">Ajouter</button></form>` : ""}
        <button type="button" class="pill mr-fermer" id="mrFermer">${picto("check")} Fermer</button></div>`
      : `<button type="button" class="mr-ajout" id="mrAjout">${picto("plus")} Ajouter un rituel</button>`}
      ${L.length ? `<button type="button" class="primary mr-lancer" id="mrLancer">${picto("play")} Lancer les rituels${nomJour ? ` du ${nomJour}` : ""}</button>` : ""}
    </div>`;
  };
  const sauverMes = () => ecrireMes(mes);
  const clicMes = (e) => {
    const t = e.target.closest("button"); if (!t) return;
    const L = () => { if (mes.meme) return (mes.tous ??= []); mes.jours ??= {}; return (mes.jours[jourMes] ??= []); };
    if (t.dataset.mrj) { jourMes = +t.dataset.mrj; }
    else if (t.id === "mrAjout") { ajout = true; }
    else if (t.id === "mrFermer") { ajout = false; perso = false; }
    else if (t.dataset.mra) { const [k, v] = t.dataset.mra.split("|"); if (k === "p") perso = !perso; else { L().push(k === "r" ? { t: "r", k: v } : { t: "o", id: v }); sauverMes(); } }
    else if (t.dataset.mru) { const i = +t.dataset.mru, l = L(); [l[i - 1], l[i]] = [l[i], l[i - 1]]; sauverMes(); }
    else if (t.dataset.mrd) { const i = +t.dataset.mrd, l = L(); [l[i + 1], l[i]] = [l[i], l[i + 1]]; sauverMes(); }
    else if (t.dataset.mrx) { L().splice(+t.dataset.mrx, 1); sauverMes(); }
    else if (t.id === "mrLancer") { const et = listeMes(mes, mes.meme ? new Date().getDay() : jourMes).filter((x) => !(x.t === "o" && x.id === "avent" && new Date().getMonth() !== 11)); if (!et.length) return; run = { etapes: et, i: 0 }; return monter(); }
    else return;
    corps.innerHTML = vueMes();
  };
  const changeMes = (e) => {
    if (e.target.id === "mrMeme") { mes.meme = e.target.checked; if (mes.meme && !mes.tous?.length) mes.tous = [...(mes.jours?.[jourMes] ?? [])]; sauverMes(); corps.innerHTML = vueMes(); }
    if (e.target.id === "mrOutil" && e.target.value) { (mes.meme ? (mes.tous ??= []) : ((mes.jours ??= {})[jourMes] ??= [])).push({ t: "o", id: e.target.value }); sauverMes(); corps.innerHTML = vueMes(); }
  };
  const soumettreMes = (e) => {
    if (e.target.id !== "mrPerso") return; e.preventDefault();
    const f = e.target, titre = f.titre.value.trim(), texte = f.texte.value.trim(); if (!titre) return;
    (mes.meme ? (mes.tous ??= []) : ((mes.jours ??= {})[jourMes] ??= [])).push({ t: "p", titre, ...(texte ? { texte } : {}) });
    sauverMes(); perso = false; corps.innerHTML = vueMes();
  };
  const filHTML = () => {
    const n = run.etapes.length, der = run.i === n - 1;
    return `<button type="button" class="pill" data-run="quit" aria-label="Arrêter les rituels" title="Arrêter les rituels">${picto("x")}</button>
      <span class="colle mr-fil">${run.etapes.map((e, i) => `<button type="button" class="pill${i === run.i ? " on" : i < run.i ? " fait" : ""}" data-run="${i}">${i < run.i ? picto("check") : `${i + 1} ·`} ${escO(nomEtape(e))}</button>`).join("")}</span>
      <span class="grow"></span>
      <span class="colle"><button type="button" class="pill" data-run="prev" aria-label="Rituel précédent"${run.i ? "" : " disabled"}>${picto("chevron-left")}</button><button type="button" class="pill on" data-run="next">${der ? `${picto("check")} Terminer` : `Suivant ${picto("chevron-right")}`}</button></span>`;
  };
  const dessinerTete = () => {
    if (run) { tete.innerHTML = filHTML(); tete.classList.add("mr-run"); return; }
    tete.classList.remove("mr-run");
    tete.innerHTML = `<div class="seg">${ONGLETS_R.map(([k, v]) => `<button data-ong="${k}" class="${onglet === k ? "on" : ""}">${v}</button>`).join("")}</div>
      <span class="grow"></span>
      ${onglet === "date" || onglet === "mes" ? "" : `<div class="seg">${NIVEAUX_R.map((x) => `<button data-niv="${x}" class="${niv === x ? "on" : ""}">${x}</button>`).join("")}</div>`}`;
  };
  const dessinerClassique = () => { corps.innerHTML = onglet === "nombre" ? vueNombre() : onglet === "grammaire" ? vueGrammaire() : vueTransfo(); };
  const monter = () => {
    if (typeof finSous === "function") finSous();
    finSous = null; corps.onclick = corps.onchange = corps.onsubmit = null; corps.innerHTML = "";
    dessinerTete();
    if (run) {
      const e = run.etapes[run.i];
      if (e.t === "o") { const o = outil(e.id); if (o) finSous = o.mount(corps, ctx) || null; else corps.innerHTML = `<p class="notice">Cet outil n'existe plus.</p>`; return; }
      if (e.t === "p") { corps.innerHTML = `<div class="mr-perso-v"><h3>${escO(e.titre)}</h3>${e.texte ? `<p>${escO(e.texte)}</p>` : ""}</div>`; return; }
      onglet = e.k; monterOnglet(); return; // onglet remis à « Mes rituels » à la fin
    }
    if (onglet === "mes") { corps.onclick = clicMes; corps.onchange = changeMes; corps.onsubmit = soumettreMes; corps.innerHTML = vueMes(); return; }
    monterOnglet();
  };
  const monterOnglet = () => {
    if (onglet === "date") finSous = dateDuJour(corps);
    else if (onglet === "horloge") finSous = horloge(corps, { niv });
    else if (onglet === "mot") finSous = motDuJour(corps, { niv });
    else { corps.onclick = clicClassique; corps.onchange = changeClassique; dessinerClassique(); }
  };
  tete.onclick = (e) => {
    const t = e.target.closest("button"); if (!t) return;
    if (t.dataset.run) {
      const r = t.dataset.run;
      if (r === "quit" || (r === "next" && run.i === run.etapes.length - 1)) { run = null; onglet = "mes"; }
      else if (r === "prev") run.i = Math.max(0, run.i - 1);
      else if (r === "next") run.i++;
      else run.i = +r;
      return monter();
    }
    if (t.dataset.ong) { onglet = t.dataset.ong; localStorage.setItem("bagaschool-rituel-onglet", onglet); }
    if (t.dataset.niv) { niv = t.dataset.niv; localStorage.setItem("bagaschool-rituel-niv", niv); tirerNb(); montreF.clear(); montreN.clear(); ordreG = phrasesNiv(); gi = 0; marques = {}; ti = hasard(listeT().length); montreT.clear(); }
    if (t.dataset.ong || t.dataset.niv) monter();
  };
  const clicClassique = (e) => {
    const w = e.target.closest("[data-w]");
    if (w) { const k = +w.dataset.w; marques[k] = ((marques[k] || 0) + 1) % 4; return dessinerClassique(); }
    const t = e.target.closest("button"); if (!t) return;
    if (t.dataset.carte != null) { const k = t.dataset.carte; vus.has(k) ? vus.delete(k) : vus.add(k); }
    if (t.id === "hasard") tirerNb();
    if (t.id === "toutvoir") { const cs = cartesVisibles(); vus = cs.every(([k]) => vus.has(k)) ? new Set() : new Set(cs.map(([k]) => k)); }
    if (t.id === "cachenb") cacheNb = !cacheNb;
    if (t.id === "reglernb") reglerNb = !reglerNb;
    if (t.id === "reglernbOk") reglerNb = false;
    if (t.dataset.nbk) { const k = t.dataset.nbk; if (off.has(k)) off.delete(k); else if (off.size < CARTES_NB.length - 1) off.add(k); localStorage.setItem(CARTES_NB_OFF, JSON.stringify([...off])); }
    if (t.id === "nbTous") { off.clear(); localStorage.setItem(CARTES_NB_OFF, "[]"); }
    if (t.id === "gsuiv") { gi++; montreF.clear(); montreN.clear(); marques = {}; }
    if (t.dataset.fct) montreF.has(t.dataset.fct) ? montreF.delete(t.dataset.fct) : montreF.add(t.dataset.fct);
    if (t.dataset.nat) montreN.has(t.dataset.nat) ? montreN.delete(t.dataset.nat) : montreN.add(t.dataset.nat);
    if (t.id === "gefface") { montreF.clear(); montreN.clear(); marques = {}; }
    if (t.id === "gcorpus") { phrasePerso = ""; marques = {}; }
    if (t.id === "gcons") reglerCons = !reglerCons;
    if (t.id === "gconsOk") reglerCons = false;
    if (t.id === "gconsDef") ecrireCons(niv, null);
    if (t.dataset.gc) { const ids = idsCons(niv), k = t.dataset.gc; ecrireCons(niv, { ids: ids.includes(k) ? ids.filter((x) => x !== k) : CONSIGNES_G.map(([id]) => id).filter((id) => id === k || ids.includes(id)) }); }
    if (t.id === "tsuiv") { ti++; montreT.clear(); }
    if (t.dataset.tr != null) { const k = +t.dataset.tr; montreT.has(k) ? montreT.delete(k) : montreT.add(k); }
    if (t.id === "ttout") { const nc = listeT()[ti % listeT().length][1].length; montreT = montreT.size === nc ? new Set() : new Set(Array.from({ length: nc }, (_, k) => k)); }
    dessinerClassique();
  };
  const changeClassique = (e) => {
    if (e.target.id === "nb") { n = Math.max(0, Math.min(MAX_NB[niv], Math.floor(+e.target.value || 0))); vus.clear(); dessinerClassique(); }
    if (e.target.id === "gconsTxt") { const v = e.target.value.replace(/\r/g, ""); const prop = consignesNiveau(niv, {}); ecrireCons(niv, v.trim() === prop.join("\n") ? null : { texte: v }); dessinerClassique(); }
    if (e.target.id === "gperso") { phrasePerso = e.target.value; marques = {}; dessinerClassique(); }
  };
  monter();
  return () => { if (typeof finSous === "function") finSous(); };
}

export { cartesNombre as _cartesNombre };
