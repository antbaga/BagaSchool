// Générateur « Problèmes » (À imprimer), refait en v0.100.
// Banque de modèles par type de problème (structures additives et multiplicatives, comparaison, partage et groupement,
// monnaie, durées, mesures, plusieurs étapes, proportionnalité, fractions), chacun avec plusieurs contextes.
// Les nombres dépendent du niveau (CP à CM2). Les problèmes sont des blocs non sécables, rangés sur autant de feuilles A4
// qu'il faut (paginer) : un problème n'est jamais coupé par le bas de la feuille.
// Chaque modèle : { t: type, n: [niveau min, niveau max] (0 = CP … 4 = CM2), f(c) -> { texte, calculs: [...], reponse } | null }.
// null = tirage refusé (nombres qui ne conviennent pas), on retire.

import { picto } from "./pictos.js";
import { paginer } from "./imprimer-plus.js";

const ELEM = ["CP", "CE1", "CE2", "CM1", "CM2"];
const ri = (rnd, a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = (rnd, a) => a[Math.floor(rnd() * a.length)];
const melange = (a, rnd) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export const nf = (x) => x.toLocaleString("fr-FR", { maximumFractionDigits: 2 });
// Pluriel : au singulier en dessous de 2.
const pl = (n, s, p) => `${nf(n)} ${n >= 2 ? p : s}`;
// Argent, en centimes : 12 €, 12,50 €.
export const eur = (c) => (c % 100 ? (c / 100).toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : nf(c / 100)) + " €";
const eurN = (c) => eur(c).replace(" €", ""); // sans le symbole, pour les calculs
// Heures et durées, en minutes.
const hDe = (m) => `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}`.replace(/ h 00$/, " h");
const duree = (m) => (m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}` : `${m} min`);

export const TYPES = [
  ["ajout", "Ajouter, enlever, réunir"], ["comp", "Comparer"], ["mult", "Multiplier"], ["div", "Partager, grouper"],
  ["argent", "Monnaie"], ["durees", "Durées"], ["mesures", "Longueurs, masses, contenances"], ["etapes", "Plusieurs étapes"],
  ["prop", "Proportionnalité", 3], ["frac", "Fractions", 3],
];

const PERS = [["Léo", 0], ["Inès", 1], ["Noah", 0], ["Jade", 1], ["Hugo", 0], ["Lina", 1], ["Sacha", 0], ["Zoé", 1], ["Adam", 0], ["Rose", 1],
  ["Malo", 0], ["Chloé", 1], ["Nathan", 0], ["Lou", 1], ["Yanis", 0], ["Emma", 1], ["Tom", 0], ["Alice", 1], ["Rayan", 0], ["Mila", 1],
  ["Gabriel", 0], ["Sofia", 1], ["Lucas", 0], ["Nour", 1], ["Timéo", 0], ["Anna", 1], ["Ilyes", 0], ["Léna", 1], ["Arthur", 0], ["Maëlys", 1]];
const voy = (n) => /^[aeiouyéèêâîôûœh]/i.test(n);
const perso = ([n, f]) => ({ n, f, de: (voy(n) ? "d'" : "de ") + n, que: (voy(n) ? "qu'" : "que ") + n, il: f ? "elle" : "il", Il: f ? "Elle" : "Il", ami: (f ? "son amie " : "son ami ") + n, e: f ? "e" : "" });
// Objets à collectionner : [singulier, pluriel, féminin]
const OBJ = [["bille", "billes", 1], ["image", "images", 1], ["carte", "cartes", 1], ["timbre", "timbres", 0], ["perle", "perles", 1],
  ["autocollant", "autocollants", 0], ["coquillage", "coquillages", 0], ["figurine", "figurines", 1], ["petite voiture", "petites voitures", 1], ["marron", "marrons", 0]];
const deO = (o) => (/^[aeiouéèêh]/i.test(o[1]) ? "d'" : "de ") + o[1];
const accO = (o) => (o[2] ? "es" : "s"); // accord du participe passé avec « combien de … »

// Contextes partie-tout (petits nombres) : réunion de deux collections.
const REUNIONS = [
  (a, b, P) => [`Dans le panier ${P.de}, il y a ${a} pommes et ${b} poires. Combien de fruits y a-t-il dans le panier ?`, `Il y a ${a + b} fruits dans le panier.`],
  (a, b) => [`Dans la cour, ${a} filles et ${b} garçons jouent ensemble. Combien d'enfants jouent dans la cour ?`, `${a + b} enfants jouent dans la cour.`],
  (a, b) => [`À la ferme, il y a ${a} poules et ${b} canards. Combien d'animaux y a-t-il en tout ?`, `Il y a ${a + b} animaux en tout.`],
  (a, b) => [`Dans le coin lecture, il y a ${a} albums et ${b} bandes dessinées. Combien de livres y a-t-il ?`, `Il y a ${a + b} livres.`],
  (a, b) => [`Sur le parking, il y a ${a} voitures et ${b} motos. Combien de véhicules sont garés sur le parking ?`, `${a + b} véhicules sont garés sur le parking.`],
  (a, b, P) => [`${P.n} a ${a} crayons de couleur et ${b} feutres. Combien de crayons et de feutres a-t-${P.il} en tout ?`, `${P.n} a ${a + b} crayons et feutres en tout.`],
];
// Contextes « chercher une partie » : total t, partie connue a.
// [texte, min niveau, max niveau, totaux par niveau]
const PARTIES = [
  (t, a, P) => [`Dans l'école ${P.de}, il y a ${nf(t)} élèves. ${nf(a)} sont des filles. Combien y a-t-il de garçons ?`, `Il y a ${nf(t - a)} garçons.`, 0, 2, [[30, 99], [100, 400], [150, 600], [200, 800], [200, 900]]],
  (t, a, P) => [`L'album ${P.de} peut contenir ${nf(t)} images. ${cap(P.il)} en a déjà collé ${nf(a)}. Combien d'images lui reste-t-il à coller ?`, `Il lui reste ${nf(t - a)} images à coller.`, 0, 3, [[20, 99], [100, 300], [150, 500], [200, 600], [200, 800]]],
  (t, a) => [`Une boîte contient ${nf(t)} crayons rouges et bleus. ${nf(a)} crayons sont rouges. Combien de crayons sont bleus ?`, `${nf(t - a)} crayons sont bleus.`, 0, 2, [[12, 99], [50, 300], [100, 600], [100, 900], [100, 900]]],
  (t, a, P) => [`Le livre ${P.de} a ${nf(t)} pages. ${cap(P.il)} en a déjà lu ${nf(a)}. Combien de pages lui reste-t-il à lire ?`, `Il lui reste ${nf(t - a)} pages à lire.`, 0, 4, [[20, 99], [60, 300], [100, 600], [150, 900], [200, 1000]]],
  (t, a) => [`Un stade peut accueillir ${nf(t)} spectateurs. ${nf(a)} billets ont déjà été vendus. Combien de billets peut-on encore vendre ?`, `On peut encore vendre ${nf(t - a)} billets.`, 2, 4, [[0, 0], [0, 0], [2000, 9000], [10000, 80000], [20000, 90000]]],
  (t, a) => [`Un puzzle a ${nf(t)} pièces. On en a déjà posé ${nf(a)}. Combien de pièces reste-t-il à poser ?`, `Il reste ${nf(t - a)} pièces à poser.`, 0, 3, [[20, 99], [100, 1000], [500, 3000], [1000, 5000], [1000, 5000]]],
];
// Articles avec un prix par niveau, en euros entiers [min, max] ; au CM le prix peut avoir des centimes.
const ARTICLES = [
  ["un livre", "livres", [3, 9], [5, 15], [6, 18], [6, 25]], ["un cahier", "cahiers", [1, 3], [1, 4], [2, 5], [1, 5]],
  ["un ballon", "ballons", [4, 9], [6, 15], [8, 25], [8, 30]], ["un jeu de société", "jeux de société", [10, 20], [15, 35], [18, 45], [20, 60]],
  ["une trousse", "trousses", [3, 8], [4, 12], [5, 15], [5, 18]], ["une peluche", "peluches", [5, 12], [8, 20], [10, 25], [10, 30]],
  ["une boîte de feutres", "boîtes de feutres", [2, 6], [3, 9], [4, 12], [4, 14]], ["un puzzle", "puzzles", [4, 10], [6, 15], [8, 20], [8, 25]],
  ["une bande dessinée", "bandes dessinées", [5, 10], [6, 14], [8, 16], [9, 18]], ["un sac à dos", "sacs à dos", [10, 20], [15, 30], [18, 40], [20, 55]],
];
// Prix tiré pour le niveau (en centimes). CP : nombres entiers. CM : centimes par pas de 5 une fois sur deux.
function prix(c, art, k = 1) {
  const [a, b] = art[2 + Math.min(c.L, 3)];
  let v = ri(c.rnd, a * k, b * k) * 100;
  if (c.L >= 3 && c.rnd() < 0.6) v += ri(c.rnd, 1, 19) * 5;
  return v;
}
const BILLETS = [500, 1000, 2000, 5000, 10000];

// ---------------------------------------------------------------------
// Modèles
// ---------------------------------------------------------------------
const M = [
  // ===== Ajouter, enlever, réunir =====
  { t: "ajout", n: [0, 2], f(c) {
    const { P, O } = c, a = c.R([[5, 40], [40, 400], [150, 900]]), b = c.R([[3, 30], [20, 300], [60, 800]]);
    if (c.L === 0 && a + b > 99) return null;
    const v = c.pick([`À la récréation, ${P.il} en gagne ${nf(b)}`, `Sa grand-mère lui en offre ${nf(b)}`, `${cap(P.il)} en achète ${nf(b)} de plus`, `${cap(P.il)} en trouve ${nf(b)} dans le grenier`]);
    return { texte: `${P.n} a ${pl(a, O[0], O[1])}. ${v}. Combien ${deO(O)} ${P.n} a-t-${P.il} maintenant ?`, calculs: [`${nf(a)} + ${nf(b)} = ${nf(a + b)}`], reponse: `${P.n} a maintenant ${pl(a + b, O[0], O[1])}.` }; } },
  { t: "ajout", n: [0, 2], f(c) {
    const { P, Q, O } = c, a = c.R([[10, 60], [60, 500], [200, 950]]), b = c.R([[2, 40], [15, 300], [50, 700]]);
    if (b >= a) return null;
    const v = c.pick([`${cap(P.il)} en donne ${nf(b)} à ${Q.ami}`, `${cap(P.il)} en perd ${nf(b)} pendant la récréation`, `${cap(P.il)} en offre ${nf(b)} à sa cousine`]);
    return { texte: `${P.n} a ${pl(a, O[0], O[1])}. ${v}. Combien ${deO(O)} lui reste-t-il ?`, calculs: [`${nf(a)} − ${nf(b)} = ${nf(a - b)}`], reponse: `Il lui reste ${pl(a - b, O[0], O[1])}.` }; } },
  { t: "ajout", n: [0, 1], f(c) {
    const a = c.R([[4, 45], [20, 250]]), b = c.R([[3, 45], [20, 250]]);
    if (c.L === 0 && a + b > 99) return null;
    const [texte, reponse] = c.pick(REUNIONS)(a, b, c.P);
    return { texte, calculs: [`${a} + ${b} = ${a + b}`], reponse }; } },
  { t: "ajout", n: [0, 4], f(c) {
    const ctx = c.pick(PARTIES.filter((x) => { const r = x(10, 1, c.P); return c.L >= r[2] && c.L <= r[3]; }));
    const t = c.R(ctx(10, 1, c.P)[4]), a = ri(c.rnd, Math.ceil(t * 0.2), Math.floor(t * 0.8));
    const [texte, reponse] = ctx(t, a, c.P);
    return { texte, calculs: [`${nf(t)} − ${nf(a)} = ${nf(t - a)}`], reponse }; } },
  { t: "ajout", n: [1, 4], f(c) {
    const { P, O } = c, b = c.R([[0, 0], [8, 60], [20, 300], [30, 600], [50, 900]]), r = c.R([[0, 0], [10, 300], [100, 900], [200, 1500], [300, 2000]]);
    if (c.rnd() < 0.5) return { texte: `${P.n} a gagné ${pl(b, O[0], O[1])} ce matin. Maintenant, ${P.il} en a ${nf(r + b)}. Combien ${deO(O)} avait-${P.il} avant ?`, calculs: [`${nf(r + b)} − ${nf(b)} = ${nf(r)}`], reponse: `Avant, ${P.n} avait ${pl(r, O[0], O[1])}.` };
    return { texte: `${P.n} a perdu ${pl(b, O[0], O[1])} cette semaine. Il lui en reste ${nf(r)}. Combien ${deO(O)} avait-${P.il} au début de la semaine ?`, calculs: [`${nf(r)} + ${nf(b)} = ${nf(r + b)}`], reponse: `Au début de la semaine, ${P.n} avait ${pl(r + b, O[0], O[1])}.` }; } },
  { t: "ajout", n: [1, 4], f(c) {
    const { P, O } = c, a = c.R([[0, 0], [10, 400], [100, 900], [200, 1500], [300, 2000]]), d = c.R([[0, 0], [5, 90], [20, 400], [30, 600], [50, 900]]);
    if (c.rnd() < 0.5) return { texte: `Ce matin, ${P.n} avait ${pl(a, O[0], O[1])}. Ce soir, ${P.il} en a ${nf(a + d)}. Combien ${deO(O)} a-t-${P.il} gagné${accO(O)} dans la journée ?`, calculs: [`${nf(a + d)} − ${nf(a)} = ${nf(d)}`], reponse: `${P.n} a gagné ${pl(d, O[0], O[1])}.` };
    if (d >= a) return null;
    return { texte: `Ce matin, ${P.n} avait ${pl(a, O[0], O[1])}. Ce soir, il ne lui en reste que ${nf(a - d)}. Combien ${deO(O)} a-t-${P.il} perdu${accO(O)} ?`, calculs: [`${nf(a)} − ${nf(a - d)} = ${nf(d)}`], reponse: `${P.n} a perdu ${pl(d, O[0], O[1])}.` }; } },
  { t: "ajout", n: [2, 4], f(c) {
    const a = c.R([[0, 0], [0, 0], [1000, 4500], [10000, 400000], [100000, 900000]]), b = c.R([[0, 0], [0, 0], [1000, 4500], [10000, 400000], [100000, 900000]]);
    const ctx = c.pick([
      [`En juillet, un musée a reçu ${nf(a)} visiteurs. En août, il en a reçu ${nf(b)}. Combien de visiteurs le musée a-t-il reçus pendant ces deux mois ?`, `Le musée a reçu ${nf(a + b)} visiteurs.`],
      [`Une ville compte ${nf(a)} habitants. La ville voisine en compte ${nf(b)}. Combien d'habitants y a-t-il en tout dans les deux villes ?`, `Il y a ${nf(a + b)} habitants en tout.`],
      [`Un festival a accueilli ${nf(a)} spectateurs le samedi et ${nf(b)} le dimanche. Combien de spectateurs sont venus pendant le week-end ?`, `${nf(a + b)} spectateurs sont venus pendant le week-end.`],
    ]);
    return { texte: ctx[0], calculs: [`${nf(a)} + ${nf(b)} = ${nf(a + b)}`], reponse: ctx[1] }; } },

  // ===== Comparer =====
  { t: "comp", n: [0, 2], f(c) {
    const { P, Q, O } = c, a = c.R([[5, 50], [30, 500], [100, 900]]), b = c.R([[2, 30], [10, 300], [50, 800]]);
    if (c.L === 0 && a + b > 99) return null;
    return { texte: `${P.n} a ${pl(a, O[0], O[1])}. ${Q.n} en a ${nf(b)} de plus. Combien ${deO(O)} ${Q.n} a-t-${Q.il} ?`, calculs: [`${nf(a)} + ${nf(b)} = ${nf(a + b)}`], reponse: `${Q.n} a ${pl(a + b, O[0], O[1])}.` }; } },
  { t: "comp", n: [0, 2], f(c) {
    const { P, Q, O } = c, a = c.R([[10, 60], [60, 600], [200, 950]]), b = c.R([[2, 30], [10, 300], [50, 800]]);
    if (b >= a) return null;
    return { texte: `${P.n} a ${pl(a, O[0], O[1])}. ${Q.n} en a ${nf(b)} de moins. Combien ${deO(O)} ${Q.n} a-t-${Q.il} ?`, calculs: [`${nf(a)} − ${nf(b)} = ${nf(a - b)}`], reponse: `${Q.n} a ${pl(a - b, O[0], O[1])}.` }; } },
  { t: "comp", n: [0, 2], f(c) {
    const { P, Q, O } = c, a = c.R([[5, 50], [20, 500], [100, 900]]), b = c.R([[10, 60], [50, 600], [200, 950]]);
    if (b <= a) return null;
    return { texte: `${P.n} a ${pl(a, O[0], O[1])} et ${Q.n} en a ${nf(b)}. Combien ${deO(O)} ${Q.n} a-t-${Q.il} de plus ${P.que} ?`, calculs: [`${nf(b)} − ${nf(a)} = ${nf(b - a)}`], reponse: `${Q.n} a ${pl(b - a, O[0], O[1])} de plus ${P.que}.` }; } },
  { t: "comp", n: [1, 4], f(c) {
    const { P, Q } = c, a = ri(c.rnd, 112, 152), d = ri(c.rnd, 3, 18), plus = c.rnd() < 0.5;
    const b = plus ? a + d : a - d;
    return { texte: `${P.n} mesure ${a} cm. ${Q.n} mesure ${d} cm de ${plus ? "plus" : "moins"} que ${P.il === "il" ? "lui" : "elle"}. Combien mesure ${Q.n} ?`, calculs: [`${a} ${plus ? "+" : "−"} ${d} = ${b}`], reponse: `${Q.n} mesure ${b} cm.` }; } },
  { t: "comp", n: [2, 4], f(c) {
    const { P, Q, O } = c, b = c.R([[0, 0], [0, 0], [40, 900], [200, 1500], [300, 2000]]), d = c.R([[0, 0], [0, 0], [8, 300], [30, 600], [50, 900]]);
    if (d >= b) return null;
    if (c.rnd() < 0.5) return { texte: `${Q.n} a ${pl(b, O[0], O[1])}. C'est ${nf(d)} de plus ${P.que}. Combien ${deO(O)} ${P.n} a-t-${P.il} ?`, calculs: [`${nf(b)} − ${nf(d)} = ${nf(b - d)}`], reponse: `${P.n} a ${pl(b - d, O[0], O[1])}.` };
    return { texte: `${Q.n} a ${pl(b, O[0], O[1])}. C'est ${nf(d)} de moins ${P.que}. Combien ${deO(O)} ${P.n} a-t-${P.il} ?`, calculs: [`${nf(b)} + ${nf(d)} = ${nf(b + d)}`], reponse: `${P.n} a ${pl(b + d, O[0], O[1])}.` }; } },
  { t: "comp", n: [2, 4], f(c) {
    if (c.rnd() < 0.4) {
      const y1 = ri(c.rnd, 1100, 1800), y2 = y1 + ri(c.rnd, 35, 400);
      return { texte: `Un château a été construit en ${y1}. Le pont du village a été construit en ${y2}. Combien d'années séparent ces deux constructions ?`, calculs: [`${y2} − ${y1} = ${y2 - y1}`], reponse: `${y2 - y1} ans séparent ces deux constructions.` };
    }
    const a = c.R([[0, 0], [0, 0], [1000, 5000], [5000, 90000], [20000, 900000]]), b = c.R([[0, 0], [0, 0], [1000, 9000], [5000, 90000], [20000, 900000]]);
    if (Math.abs(a - b) < 50) return null;
    const [g, p] = a > b ? [a, b] : [b, a];
    return c.pick([
      { texte: `La ville de Montbrun compte ${nf(a)} habitants et la ville de Valfleur ${nf(b)}. Combien d'habitants la plus grande ville a-t-elle de plus que l'autre ?`, calculs: [`${nf(g)} − ${nf(p)} = ${nf(g - p)}`], reponse: `${a > b ? "Montbrun a" : "Valfleur a"} ${nf(g - p)} habitants de plus ${a > b ? "que Valfleur" : "que Montbrun"}.` },
      { texte: `Un avion vole à ${nf(g)} m d'altitude. Un autre avion vole à ${nf(p)} m d'altitude. Quelle est la différence d'altitude entre les deux avions ?`, calculs: [`${nf(g)} − ${nf(p)} = ${nf(g - p)}`], reponse: `La différence d'altitude est de ${nf(g - p)} m.` },
    ]); } },
  { t: "comp", n: [1, 3], f(c) {
    const { P } = c, a = ri(c.rnd, 6, 11), d = ri(c.rnd, 22, 38), qui = c.pick([["Sa mère", "sa mère"], ["Son père", "son père"], ["Sa tante", "sa tante"], ["Son oncle", "son oncle"]]);
    if (c.rnd() < 0.5) return { texte: `${P.n} a ${a} ans. ${qui[0]} a ${d} ans de plus que ${P.il === "il" ? "lui" : "elle"}. Quel âge a ${qui[1]} ?`, calculs: [`${a} + ${d} = ${a + d}`], reponse: `${cap(qui[1])} a ${a + d} ans.` };
    return { texte: `${P.n} a ${a} ans et ${qui[1]} a ${a + d} ans. Quelle est leur différence d'âge ?`, calculs: [`${a + d} − ${a} = ${d}`], reponse: `Leur différence d'âge est de ${d} ans.` }; } },

  // ===== Multiplier =====
  { t: "mult", n: [0, 4], f(c) {
    const ctx = c.pick([
      ["Une boîte contient {k} œufs.", "œufs", "boîte", "boîtes", [6, 10, 12], 0],
      ["Un paquet contient {k} crayons.", "crayons", "paquet", "paquets", [5, 10, 12], 0],
      ["Une voiture a 4 roues.", "roues", "voiture", "voitures", [4], 0],
      ["Un tricycle a 3 roues.", "roues", "tricycle", "tricycles", [3], 0],
      ["Une araignée a 8 pattes.", "pattes", "araignée", "araignées", [8], 1],
      ["Une semaine compte 7 jours.", "jours", "semaine", "semaines", [7], 1],
      ["Un carnet contient {k} timbres.", "timbres", "carnet", "carnets", [10, 12, 20, 25], 2],
      ["Un sachet contient {k} bonbons.", "bonbons", "sachet", "sachets", [5, 10, 15, 20, 25], 1],
      ["Un carton contient {k} bouteilles.", "bouteilles", "carton", "cartons", [6, 12, 24], 2],
    ].filter((x) => x[5] <= c.L));
    const k = c.pick(ctx[4].filter((x) => c.L > 0 || x <= 10)), n = c.R([[2, 5], [2, 9], [3, 30], [12, 150], [25, 400]]);
    if (c.L === 0 && n * k > 60) return null;
    const qu = /^[aeiouéœ]/i.test(ctx[1]) ? "d'" : "de ", ont = /voitures|tricycles|araignées/.test(ctx[3]);
    const q = ont ? `Combien ${qu}${ctx[1]} ont ${nf(n)} ${ctx[3]} ?` : `Combien ${qu}${ctx[1]} y a-t-il dans ${nf(n)} ${ctx[3]} ?`;
    return { texte: `${ctx[0].replace("{k}", k)} ${q}`, calculs: c.L === 0 ? [`${Array(n).fill(k).join(" + ")} = ${n * k}`] : [`${nf(n)} × ${k} = ${nf(n * k)}`],
      reponse: ont ? `${nf(n)} ${ctx[3]} ont ${nf(n * k)} ${ctx[1]}.` : `Il y a ${nf(n * k)} ${ctx[1]} dans ${nf(n)} ${ctx[3]}.` }; } },
  { t: "mult", n: [1, 4], f(c) {
    const r = c.R([[0, 0], [2, 9], [4, 12], [12, 35], [15, 60]]), s = c.R([[0, 0], [3, 9], [6, 15], [12, 40], [15, 50]]);
    const ctx = c.pick([
      [`Dans la salle de spectacle, il y a ${r} rangées de ${s} fauteuils. Combien de fauteuils y a-t-il dans la salle ?`, `Il y a ${nf(r * s)} fauteuils dans la salle.`],
      [`Le jardinier plante ${r} rangées de ${s} salades. Combien de salades plante-t-il ?`, `Il plante ${nf(r * s)} salades.`],
      [`Un mur est fait de ${r} rangées de ${s} briques. Combien de briques faut-il pour construire ce mur ?`, `Il faut ${nf(r * s)} briques.`],
      [`Pour la photo de classe, les élèves se placent en ${r} rangées de ${s} enfants. Combien d'enfants y a-t-il sur la photo ?`, `Il y a ${nf(r * s)} enfants sur la photo.`],
    ].slice(0, r * s > 40 ? 3 : 4));
    return { texte: ctx[0], calculs: [`${r} × ${s} = ${nf(r * s)}`], reponse: ctx[1] }; } },
  { t: "mult", n: [2, 4], f(c) {
    const { P, Q, O } = c, a = c.R([[0, 0], [0, 0], [4, 30], [12, 250], [25, 900]]), k = ri(c.rnd, 2, c.L >= 3 ? 9 : 5);
    if (c.rnd() < 0.5) return { texte: `${P.n} a ${pl(a, O[0], O[1])}. ${Q.n} en a ${k} fois plus. Combien ${deO(O)} ${Q.n} a-t-${Q.il} ?`, calculs: [`${nf(a)} × ${k} = ${nf(a * k)}`], reponse: `${Q.n} a ${pl(a * k, O[0], O[1])}.` };
    const v = c.R([[0, 0], [0, 0], [60, 300], [150, 900], [200, 1500]]);
    return { texte: `Un vélo coûte ${nf(v)} €. Un scooter coûte ${k} fois plus cher. Combien coûte le scooter ?`, calculs: [`${nf(v)} × ${k} = ${nf(v * k)}`], reponse: `Le scooter coûte ${nf(v * k)} €.` }; } },
  { t: "mult", n: [1, 4], f(c) {
    const art = c.pick(ARTICLES), p = prix(c, art), n = c.R([[0, 0], [2, 5], [3, 9], [4, 25], [6, 40]]);
    if (c.L <= 2 && p * n > [0, 10000, 100000][c.L] * 1) return null;
    return { texte: `${cap(art[0])} coûte ${eur(p)}. Combien coûtent ${n} ${art[1]} ?`, calculs: [`${n} × ${eurN(p)} = ${eurN(p * n)}`], reponse: `${n} ${art[1]} coûtent ${eur(p * n)}.` }; } },
  { t: "mult", n: [2, 4], f(c) {
    const { P } = c, a = ri(c.rnd, 2, 6), b = ri(c.rnd, 2, 6);
    return c.pick([
      { texte: `${P.n} a ${a} pantalons et ${b} tee-shirts. ${P.Il} met toujours un pantalon et un tee-shirt. Combien de tenues différentes peut-${P.il} composer ?`, calculs: [`${a} × ${b} = ${a * b}`], reponse: `${P.n} peut composer ${a * b} tenues différentes.` },
      { texte: `À la cantine, on peut choisir entre ${a} entrées et ${b} desserts. Un menu comprend une entrée et un dessert. Combien de menus différents peut-on composer ?`, calculs: [`${a} × ${b} = ${a * b}`], reponse: `On peut composer ${a * b} menus différents.` },
      { texte: `Pour décorer une glace, on choisit un parfum parmi ${a} et un coulis parmi ${b}. Combien de glaces différentes peut-on obtenir ?`, calculs: [`${a} × ${b} = ${a * b}`], reponse: `On peut obtenir ${a * b} glaces différentes.` },
    ]); } },
  { t: "mult", n: [2, 4], f(c) {
    const d = c.R([[0, 0], [0, 0], [12, 60], [25, 180], [40, 350]]), n = c.R([[0, 0], [0, 0], [3, 9], [5, 24], [10, 30]]);
    return c.pick([
      { texte: `Un bus scolaire parcourt ${d} km chaque jour. Combien de kilomètres parcourt-il en ${n} jours ?`, calculs: [`${d} × ${n} = ${nf(d * n)}`], reponse: `Il parcourt ${nf(d * n)} km en ${n} jours.` },
      { texte: `Un camion de livraison fait ${d} km par tournée. Il fait ${n} tournées. Combien de kilomètres parcourt-il en tout ?`, calculs: [`${d} × ${n} = ${nf(d * n)}`], reponse: `Il parcourt ${nf(d * n)} km en tout.` },
    ]); } },

  // ===== Partager, grouper =====
  { t: "div", n: [0, 1], f(c) {
    const { P, Q } = c, h = ri(c.rnd, 3, c.L ? 40 : 20), O = c.O;
    if (c.rnd() < 0.5) return { texte: `${P.n} partage ${nf(2 * h)} ${O[1]} avec ${Q.n} en deux parts égales. Combien ${deO(O)} chacun reçoit-il ?`, calculs: [`${h} + ${h} = ${2 * h}`], reponse: `Chacun reçoit ${pl(h, O[0], O[1])}.` };
    const k = c.pick([2, 5, 10]), q = ri(c.rnd, 2, c.L ? 9 : 6);
    return { texte: `${q * k} enfants font des équipes de ${k}. Combien d'équipes peuvent-ils former ?`, calculs: [`${q} × ${k} = ${q * k}`], reponse: `Ils peuvent former ${q} équipes.` }; } },
  { t: "div", n: [1, 4], f(c) {
    const { P } = c, n = c.R([[0, 0], [2, 5], [2, 9], [3, 12], [4, 25]]), q = c.R([[0, 0], [2, 10], [3, 25], [8, 150], [12, 400]]), T = n * q;
    return c.pick([
      { texte: `${P.n} partage ${nf(T)} bonbons entre ${n} amis. Chacun reçoit le même nombre de bonbons. Combien de bonbons chaque ami reçoit-il ?`, calculs: [`${nf(T)} : ${n} = ${q}`], reponse: `Chaque ami reçoit ${pl(q, "bonbon", "bonbons")}.` },
      { texte: `La maîtresse distribue ${nf(T)} feuilles à ${n} groupes. Chaque groupe reçoit autant de feuilles. Combien de feuilles reçoit chaque groupe ?`, calculs: [`${nf(T)} : ${n} = ${q}`], reponse: `Chaque groupe reçoit ${pl(q, "feuille", "feuilles")}.` },
      { texte: `${n} amis gagnent ${nf(T)} € à un concours. Ils se partagent cette somme en parts égales. Combien d'argent chacun reçoit-il ?`, calculs: [`${nf(T)} : ${n} = ${q}`], reponse: `Chacun reçoit ${nf(q)} €.` },
    ]); } },
  { t: "div", n: [1, 4], f(c) {
    const ctx = c.pick([["élèves", "équipes", [3, 4, 5, 6], "Ils forment des équipes de {k}. Combien d'équipes peuvent-ils former ?", "Ils peuvent former {q} équipes."],
      ["œufs", "boîtes", [6, 12], "On les range dans des boîtes de {k}. Combien de boîtes peut-on remplir ?", "On peut remplir {q} boîtes."],
      ["photos", "pages", [4, 6, 8], "On colle {k} photos par page dans un album. Combien de pages faut-il ?", "Il faut {q} pages."],
      ["fleurs", "bouquets", [5, 10, 12], "Le fleuriste fait des bouquets de {k} fleurs. Combien de bouquets peut-il faire ?", "Il peut faire {q} bouquets."]]);
    const k = c.pick(ctx[2]), q = c.R([[0, 0], [2, 10], [3, 20], [8, 90], [12, 250]]), T = q * k;
    const intro = { élèves: `${nf(T)} élèves participent au cross.`, œufs: `Une poule pond beaucoup : la ferme a ramassé ${nf(T)} œufs.`, photos: `${c.P.n} veut ranger ${nf(T)} photos.`, fleurs: `Un fleuriste a ${nf(T)} fleurs.` }[ctx[0]];
    return { texte: `${intro} ${ctx[3].replace("{k}", k)}`, calculs: [`${nf(T)} : ${k} = ${q}`], reponse: ctx[4].replace("{q}", nf(q)) }; } },
  { t: "div", n: [2, 4], f(c) {
    const n = c.pick([3, 4, 5, 6, 8, 10, 12]), q = c.R([[0, 0], [0, 0], [3, 25], [10, 90], [12, 150]]), r = ri(c.rnd, 1, n - 1), T = n * q + r;
    return c.pick([
      { texte: `Le maître range ${nf(T)} livres sur des étagères. Il met ${n} livres par étagère. Combien d'étagères peut-il remplir ? Combien de livres restera-t-il ?`, calculs: [`${nf(T)} = (${n} × ${q}) + ${r}`], reponse: `Il remplit ${pl(q, "étagère", "étagères")} et il reste ${pl(r, "livre", "livres")}.` },
      { texte: `On met ${nf(T)} bonbons dans des sachets de ${n}. Combien de sachets peut-on remplir ? Combien de bonbons restera-t-il ?`, calculs: [`${nf(T)} = (${n} × ${q}) + ${r}`], reponse: `On remplit ${pl(q, "sachet", "sachets")} et il reste ${pl(r, "bonbon", "bonbons")}.` },
    ]); } },
  { t: "div", n: [3, 4], f(c) {
    const k = c.pick([8, 9, 12, 15, 20, 50]), q = ri(c.rnd, 2, c.L === 3 ? 12 : 30), r = ri(c.rnd, 1, k - 1), T = k * q + r;
    const ctx = c.pick([[`${nf(T)} personnes partent en voyage. Un car peut transporter ${k} personnes. Combien de cars faut-il au minimum ?`, "cars", "car"],
      [`Il faut ranger ${nf(T)} livres dans des cartons. Un carton peut contenir ${k} livres. Combien de cartons faut-il au minimum ?`, "cartons", "carton"]]);
    return { texte: ctx[0], calculs: [`${nf(T)} = (${k} × ${q}) + ${r}`, `${q} + 1 = ${q + 1}`], reponse: `Il faut ${q + 1} ${ctx[1]} (${q} ${q > 1 ? ctx[1] + " pleins" : ctx[2] + " plein"} et un autre pour les ${r} qui restent).` }; } },
  { t: "div", n: [3, 4], f(c) {
    const k = ri(c.rnd, 2, 6), t = ri(c.rnd, 20, c.L === 3 ? 150 : 400), p = t * k;
    return c.pick([
      { texte: `Un ordinateur coûte ${nf(p)} €. Une tablette coûte ${k} fois moins cher. Combien coûte la tablette ?`, calculs: [`${nf(p)} : ${k} = ${nf(t)}`], reponse: `La tablette coûte ${nf(t)} €.` },
      { texte: `Un camion parcourt ${nf(p)} km dans la semaine. Une camionnette parcourt ${k} fois moins de kilomètres. Combien de kilomètres parcourt la camionnette ?`, calculs: [`${nf(p)} : ${k} = ${nf(t)}`], reponse: `La camionnette parcourt ${nf(t)} km.` },
    ]); } },

  // ===== Monnaie =====
  { t: "argent", n: [0, 4], f(c) {
    const { P } = c, [a1, a2] = melange(ARTICLES, c.rnd), p1 = prix(c, a1), p2 = prix(c, a2);
    if (c.L === 0 && p1 + p2 > 9900) return null;
    return { texte: `${P.n} achète ${a1[0]} à ${eur(p1)} et ${a2[0]} à ${eur(p2)}. Combien dépense-t-${P.il} ?`, calculs: [`${eurN(p1)} + ${eurN(p2)} = ${eurN(p1 + p2)}`], reponse: `${P.n} dépense ${eur(p1 + p2)}.` }; } },
  { t: "argent", n: [0, 4], f(c) {
    const { P } = c, art = c.pick(ARTICLES), p = prix(c, art, 2), a = ri(c.rnd, Math.floor(p * 0.3 / 100), Math.floor(p * 0.9 / 100)) * 100;
    if (a <= 0 || a >= p) return null;
    return { texte: `${P.n} a ${eur(a)} dans sa tirelire. ${P.Il} veut acheter ${art[0]} qui coûte ${eur(p)}. Combien d'argent lui manque-t-il ?`, calculs: [`${eurN(p)} − ${eurN(a)} = ${eurN(p - a)}`], reponse: `Il lui manque ${eur(p - a)}.` }; } },
  { t: "argent", n: [1, 4], f(c) {
    const { P } = c, art = c.pick(ARTICLES), p = prix(c, art), B = BILLETS.find((b) => b > p);
    if (!B) return null;
    return { texte: `${P.n} achète ${art[0]} à ${eur(p)}. ${P.Il} paie avec un billet de ${eur(B)}. Combien d'argent lui rend-on ?`, calculs: [`${eurN(B)} − ${eurN(p)} = ${eurN(B - p)}`], reponse: `On lui rend ${eur(B - p)}.` }; } },
  { t: "argent", n: [0, 3], f(c) {
    const { P } = c, b = c.pick(c.L === 0 ? [10] : [5, 10, 20]), pc = c.pick(c.L === 0 ? [1] : [1, 2]), nb = ri(c.rnd, 2, c.L === 0 ? 6 : 8), np = ri(c.rnd, 2, 9);
    const texte = `Dans son porte-monnaie, ${P.n} a ${nb} billets de ${b} € et ${np} pièces de ${pc} €. Combien d'argent a-t-${P.il} ?`, tot = nb * b + np * pc;
    if (c.L === 0) return { texte, calculs: [`${nb * b} + ${np} = ${tot}`], reponse: `${P.n} a ${tot} €.` };
    return { texte, calculs: [`${nb} × ${b} = ${nb * b}`, `${np} × ${pc} = ${np * pc}`, `${nb * b} + ${np * pc} = ${tot}`], reponse: `${P.n} a ${tot} €.` }; } },
  { t: "argent", n: [2, 4], f(c) {
    const { P } = c, s = c.L >= 3 && c.rnd() < 0.5 ? ri(c.rnd, 5, 30) * 50 : ri(c.rnd, 2, 15) * 100, n = ri(c.rnd, 3, c.L >= 3 ? 20 : 9);
    if (c.L >= 3 && c.rnd() < 0.5) return { texte: `${P.n} économise ${eur(s)} chaque semaine. ${P.Il} veut acheter un jeu qui coûte ${eur(s * n)}. Combien de semaines doit-${P.il} économiser ?`, calculs: [`${eurN(s * n)} : ${eurN(s)} = ${n}`], reponse: `${P.Il} doit économiser pendant ${n} semaines.` };
    return { texte: `${P.n} met ${eur(s)} dans sa tirelire chaque semaine. Combien d'argent aura-t-${P.il} économisé en ${n} semaines ?`, calculs: [`${n} × ${eurN(s)} = ${eurN(s * n)}`], reponse: `${P.n} aura économisé ${eur(s * n)}.` }; } },
  { t: "argent", n: [4, 4], f(c) {
    const n = ri(c.rnd, 2, 6), u = ri(c.rnd, 30, 90) * 5, f = c.pick([["kg de pommes", "1 kg de pommes"], ["kg de tomates", "1 kg de tomates"], ["baguettes", "une baguette"], ["cahiers", "un cahier"]]);
    return { texte: `${n} ${f[0]} coûtent ${eur(n * u)}. Combien coûte ${f[1]} ?`, calculs: [`${eurN(n * u)} : ${n} = ${eurN(u)}`], reponse: `${cap(f[1])} coûte ${eur(u)}.` }; } },

  // ===== Durées =====
  { t: "durees", n: [1, 4], f(c) {
    const d0 = c.L === 1 ? ri(c.rnd, 16, 34) * 30 : ri(c.rnd, 96, 204) * 5, d = c.L === 1 ? c.pick([30, 60, 90, 120]) : c.L === 2 ? c.pick([15, 20, 30, 45, 60, 75, 90, 105, 120]) : ri(c.rnd, 5, 40) * 5;
    const fin = d0 + d;
    if (fin >= 22 * 60) return null;
    const ctx = c.pick([["Le film commence", "Il dure", "À quelle heure se termine-t-il ?", "Le film se termine"],
      ["Le match de football commence", "Il dure", "À quelle heure se termine-t-il ?", "Le match se termine"],
      ["Le train part", "Le trajet dure", "À quelle heure arrive-t-il ?", "Le train arrive"],
      ["La visite du zoo commence", "Elle dure", "À quelle heure se termine-t-elle ?", "La visite se termine"],
      ["Le gâteau est mis au four", "Il doit cuire", "À quelle heure faut-il le sortir ?", "Il faut sortir le gâteau"]]);
    return { texte: `${ctx[0]} à ${hDe(d0)}. ${ctx[1]} ${duree(d)}. ${ctx[2]}`, calculs: [`${hDe(d0)} + ${duree(d)} = ${hDe(fin)}`], reponse: `${ctx[3]} à ${hDe(fin)}.` }; } },
  { t: "durees", n: [2, 4], f(c) {
    const d0 = ri(c.rnd, 84, 200) * 5, d = c.L === 2 ? ri(c.rnd, 2, 12) * 15 : ri(c.rnd, 4, 60) * 5, fin = d0 + d;
    if (fin >= 22 * 60) return null;
    const ctx = c.pick([["Le train part à", "et arrive à", "Combien de temps dure le trajet ?", "Le trajet dure"],
      ["Le spectacle commence à", "et se termine à", "Combien de temps dure le spectacle ?", "Le spectacle dure"],
      ["La randonnée commence à", "et se termine à", "Combien de temps dure la randonnée ?", "La randonnée dure"]]);
    return { texte: `${ctx[0]} ${hDe(d0)} ${ctx[1]} ${hDe(fin)}. ${ctx[2]}`, calculs: [`${hDe(fin)} − ${hDe(d0)} = ${duree(d)}`], reponse: `${ctx[3]} ${duree(d)}.` }; } },
  { t: "durees", n: [1, 4], f(c) {
    const { P } = c, s = ri(c.rnd, 1, c.L === 1 ? 2 : 6), j = ri(c.rnd, 1, 6);
    if (c.L >= 3 && c.rnd() < 0.5) { const T = s * 7 + j; return { texte: `${P.n} part en colonie de vacances pendant ${T} jours. Combien de semaines et de jours cela fait-il ?`, calculs: [`${T} = (7 × ${s}) + ${j}`], reponse: `Cela fait ${pl(s, "semaine", "semaines")} et ${pl(j, "jour", "jours")}.` }; }
    return { texte: `Les vacances ${P.de} durent ${pl(s, "semaine", "semaines")} et ${pl(j, "jour", "jours")}. Combien de jours de vacances a-t-${P.il} ?`, calculs: s > 1 ? [`${s} × 7 = ${s * 7}`, `${s * 7} + ${j} = ${s * 7 + j}`] : [`7 + ${j} = ${7 + j}`], reponse: `${P.n} a ${s * 7 + j} jours de vacances.` }; } },
  { t: "durees", n: [3, 4], f(c) {
    const { P } = c, h = ri(c.rnd, 90, 106) * 5, d = ri(c.rnd, 2, 10) * 5, dep = h - d;
    return { texte: `${P.n} doit arriver à l'école à ${hDe(h)}. Le trajet dure ${d} min. À quelle heure doit-${P.il} partir de chez ${P.il === "il" ? "lui" : "elle"} au plus tard ?`, calculs: [`${hDe(h)} − ${d} min = ${hDe(dep)}`], reponse: `${P.Il} doit partir au plus tard à ${hDe(dep)}.` }; } },
  { t: "durees", n: [3, 4], f(c) {
    const { P, Q } = c, a = ri(c.rnd, 65, 115), b = a + c.pick([-1, 1]) * ri(c.rnd, 3, 20);
    const ma = `${Math.floor(a / 60)} min ${a % 60} s`;
    if (a % 60 === 0 || b === a) return null;
    const rap = a < b ? P.n : Q.n;
    return { texte: `Pour faire un tour de piste, ${P.n} met ${ma}. ${Q.n} met ${b} s. Qui va le plus vite ? Avec combien de secondes d'avance ?`, calculs: [`${ma} = ${a} s`, `${Math.max(a, b)} − ${Math.min(a, b)} = ${Math.abs(a - b)}`], reponse: `${rap} est ${(rap === P.n ? P : Q).f ? "la plus rapide" : "le plus rapide"}, avec ${Math.abs(a - b)} s d'avance.` }; } },

  // ===== Longueurs, masses, contenances =====
  { t: "mesures", n: [1, 3], f(c) {
    const { P } = c;
    if (c.L === 1) { const a = ri(c.rnd, 30, 99), b = ri(c.rnd, 5, a - 10); return { texte: `${P.n} a un ruban de ${a} cm. ${P.Il} en coupe un morceau de ${b} cm. Quelle longueur de ruban lui reste-t-il ?`, calculs: [`${a} − ${b} = ${a - b}`], reponse: `Il lui reste ${a - b} cm de ruban.` }; }
    const a = ri(c.rnd, 15, 90), b = ri(c.rnd, 3, a - 5);
    return { texte: `Une corde mesure ${a} m. On en coupe ${b} m pour la balançoire. Quelle longueur de corde reste-t-il ?`, calculs: [`${a} − ${b} = ${a - b}`], reponse: `Il reste ${a - b} m de corde.` }; } },
  { t: "mesures", n: [1, 3], f(c) {
    const a = c.R([[0, 0], [5, 40], [12, 450], [120, 900]]), b = c.R([[0, 0], [5, 40], [12, 450], [120, 900]]);
    return c.pick([
      { texte: `Une camionnette transporte une caisse de ${a} kg et une caisse de ${b} kg. Quelle est la masse totale des deux caisses ?`, calculs: [`${a} + ${b} = ${a + b}`], reponse: `Les deux caisses pèsent ${nf(a + b)} kg.` },
      { texte: `Pour le goûter, on utilise ${a * 10} g de farine et ${b * 5} g de sucre. Quelle masse de farine et de sucre utilise-t-on en tout ?`, calculs: [`${nf(a * 10)} + ${nf(b * 5)} = ${nf(a * 10 + b * 5)}`], reponse: `On utilise ${nf(a * 10 + b * 5)} g de farine et de sucre.` },
    ]); } },
  { t: "mesures", n: [3, 4], f(c) {
    const v = c.pick([150, 200, 250]), q = ri(c.rnd, 3, 8), p = ri(c.rnd, 4, 12) * 50;
    return { texte: `Un panier vide pèse ${p} g. On y met ${q} pommes de ${v} g chacune. Combien pèse le panier plein ?`, calculs: [`${q} × ${v} = ${nf(q * v)}`, `${nf(q * v)} + ${p} = ${nf(q * v + p)}`], reponse: `Le panier plein pèse ${nf(q * v + p)} g${q * v + p >= 1000 ? ` (soit ${nf((q * v + p) / 1000)} kg)` : ""}.` }; } },
  { t: "mesures", n: [1, 4], f(c) {
    if (c.L <= 2) { const a = ri(c.rnd, 5, c.L === 1 ? 20 : 80), b = ri(c.rnd, 2, a - 1); return { texte: `Un arrosoir contient ${a} litres d'eau. Le jardinier en utilise ${b} litres pour les tomates. Combien de litres d'eau reste-t-il dans l'arrosoir ?`, calculs: [`${a} − ${b} = ${a - b}`], reponse: `Il reste ${pl(a - b, "litre", "litres")} d'eau dans l'arrosoir.` }; }
    const n = ri(c.rnd, 2, 6), v = c.pick([20, 25, 50]), t = n * 100;
    return { texte: `Pour la fête de l'école, on a ${n} bouteilles de jus de fruits de 1 L. On remplit des verres de ${v} cL. Combien de verres peut-on remplir ?`, calculs: [`${n} L = ${t} cL`, `${t} : ${v} = ${t / v}`], reponse: `On peut remplir ${t / v} verres.` }; } },
  { t: "mesures", n: [3, 4], f(c) {
    if (c.rnd() < 0.3) { const s = ri(c.rnd, 6, 60); return { texte: `Un champ carré mesure ${s} m de côté. Quelle longueur de clôture faut-il pour en faire le tour ?`, calculs: [`${s} × 4 = ${s * 4}`], reponse: `Il faut ${s * 4} m de clôture.` }; }
    const L = ri(c.rnd, 8, 60), l = ri(c.rnd, 4, L - 2);
    return { texte: `Un jardin rectangulaire mesure ${L} m de long et ${l} m de large. Quelle longueur de grillage faut-il pour en faire le tour ?`, calculs: [`${L} + ${l} = ${L + l}`, `${L + l} × 2 = ${(L + l) * 2}`], reponse: `Il faut ${(L + l) * 2} m de grillage.` }; } },
  { t: "mesures", n: [2, 4], f(c) {
    const { P } = c, a = ri(c.rnd, 115, 165), b = ri(c.rnd, 80, a - 5);
    return { texte: `${P.n} mesure 1 m ${a - 100} cm. Son petit frère mesure ${b} cm. Combien de centimètres ${P.n} mesure-t-${P.il} de plus que son frère ?`, calculs: [`1 m ${a - 100} cm = ${a} cm`, `${a} − ${b} = ${a - b}`], reponse: `${P.n} mesure ${a - b} cm de plus que son frère.` }; } },
  { t: "mesures", n: [2, 4], f(c) {
    const { P } = c, d = ri(c.rnd, 15, 95) * 10, n = ri(c.rnd, 1, 2);
    const tot = d * 2 * n;
    return { texte: `La maison ${P.de} est à ${d} m de l'école. ${P.Il} fait l'aller et le retour ${n === 1 ? "une fois" : "deux fois"} par jour. Combien de mètres parcourt-${P.il} chaque jour ?`, calculs: n === 1 ? [`${d} × 2 = ${nf(d * 2)}`] : [`${d} × 2 = ${nf(d * 2)}`, `${nf(d * 2)} × 2 = ${nf(tot)}`], reponse: `${P.n} parcourt ${nf(tot)} m chaque jour${tot >= 1000 ? ` (soit ${nf(tot / 1000)} km)` : ""}.` }; } },
  { t: "mesures", n: [4, 4], f(c) {
    const { P } = c, a = ri(c.rnd, 8, 60) * 25, b = ri(c.rnd, 8, 60) * 25; // en centièmes de km
    return { texte: `${P.n} court ${nf(a / 100)} km lundi et ${nf(b / 100)} km mercredi. Quelle distance a-t-${P.il} parcourue en tout ?`, calculs: [`${nf(a / 100)} + ${nf(b / 100)} = ${nf((a + b) / 100)}`], reponse: `${P.n} a parcouru ${nf((a + b) / 100)} km en tout.` }; } },

  // ===== Plusieurs étapes =====
  { t: "etapes", n: [1, 4], f(c) {
    const { P, O } = c, a = c.R([[0, 0], [10, 60], [30, 300], [100, 900], [200, 1500]]), b = c.R([[0, 0], [5, 30], [10, 150], [30, 500], [50, 600]]), d = ri(c.rnd, 3, a + b - 2);
    return { texte: `${P.n} a ${pl(a, O[0], O[1])}. Le matin, ${P.il} en gagne ${nf(b)}. L'après-midi, ${P.il} en perd ${nf(d)}. Combien ${deO(O)} ${P.n} a-t-${P.il} le soir ?`, calculs: [`${nf(a)} + ${nf(b)} = ${nf(a + b)}`, `${nf(a + b)} − ${nf(d)} = ${nf(a + b - d)}`], reponse: `Le soir, ${P.n} a ${pl(a + b - d, O[0], O[1])}.` }; } },
  { t: "etapes", n: [1, 3], f(c) {
    const a = ri(c.rnd, 8, c.L === 1 ? 40 : 60), m = ri(c.rnd, 3, 20), d = ri(c.rnd, 2, a + m - 2);
    return { texte: `Au départ, il y a ${a} passagers dans le bus. Au premier arrêt, ${m} passagers montent. Au deuxième arrêt, ${d} passagers descendent. Combien de passagers y a-t-il maintenant dans le bus ?`, calculs: [`${a} + ${m} = ${a + m}`, `${a + m} − ${d} = ${a + m - d}`], reponse: `Il y a maintenant ${pl(a + m - d, "passager", "passagers")} dans le bus.` }; } },
  { t: "etapes", n: [2, 4], f(c) {
    const { P } = c, art = c.pick(ARTICLES), n = ri(c.rnd, 2, c.L >= 3 ? 6 : 4), p = prix(c, art), B = BILLETS.find((b) => b > n * p);
    if (!B) return null;
    return { texte: `${P.n} achète ${n} ${art[1]} à ${eur(p)} l'unité. ${P.Il} paie avec un billet de ${eur(B)}. Combien d'argent lui rend-on ?`, calculs: [`${n} × ${eurN(p)} = ${eurN(n * p)}`, `${eurN(B)} − ${eurN(n * p)} = ${eurN(B - n * p)}`], reponse: `On lui rend ${eur(B - n * p)}.` }; } },
  { t: "etapes", n: [2, 4], f(c) {
    const cl = ri(c.rnd, 3, c.L >= 3 ? 14 : 8), e = ri(c.rnd, 18, 28), a = ri(c.rnd, 2, 15);
    return { texte: `Une école a ${cl} classes de ${e} élèves. Aujourd'hui, ${a} élèves sont absents. Combien d'élèves sont présents ?`, calculs: [`${cl} × ${e} = ${nf(cl * e)}`, `${nf(cl * e)} − ${a} = ${nf(cl * e - a)}`], reponse: `${nf(cl * e - a)} élèves sont présents.` }; } },
  { t: "etapes", n: [2, 4], f(c) {
    const r = ri(c.rnd, 8, c.L >= 3 ? 30 : 12), s = ri(c.rnd, 10, c.L >= 3 ? 25 : 12), o = ri(c.rnd, 5, r * s - 5);
    return { texte: `Un cinéma a ${r} rangées de ${s} sièges. ${nf(o)} places sont occupées. Combien de places sont libres ?`, calculs: [`${r} × ${s} = ${nf(r * s)}`, `${nf(r * s)} − ${nf(o)} = ${nf(r * s - o)}`], reponse: `${nf(r * s - o)} places sont libres.` }; } },
  { t: "etapes", n: [2, 4], f(c) {
    const { P } = c, a = ri(c.rnd, 15, 45), b = ri(c.rnd, 15, 45), d = ri(c.rnd, 15, 45), t = a + b + d + ri(c.rnd, 20, c.L >= 3 ? 250 : 80);
    return { texte: `Le livre ${P.de} a ${t} pages. ${P.Il} lit ${a} pages lundi, ${b} pages mardi et ${d} pages mercredi. Combien de pages lui reste-t-il à lire ?`, calculs: [`${a} + ${b} + ${d} = ${a + b + d}`, `${t} − ${a + b + d} = ${t - a - b - d}`], reponse: `Il lui reste ${t - a - b - d} pages à lire.` }; } },
  { t: "etapes", n: [3, 4], f(c) {
    const n = ri(c.rnd, 4, 12), k = c.pick([6, 8, 10, 12, 20, 25]), u = ri(c.rnd, 10, n * k - 5);
    return { texte: `Pour la kermesse, l'école achète ${n} paquets de ${k} gobelets. On en utilise ${u}. Combien de gobelets reste-t-il ?`, calculs: [`${n} × ${k} = ${n * k}`, `${n * k} − ${u} = ${n * k - u}`], reponse: `Il reste ${pl(n * k - u, "gobelet", "gobelets")}.` }; } },
  { t: "etapes", n: [3, 4], f(c) {
    const e = ri(c.rnd, 20, 28), pr = ri(c.rnd, 4, 9), d = ri(c.rnd, 2, 4), bus = ri(c.rnd, 15, 40) * 10;
    return { texte: `Une classe de ${e} élèves part en sortie. L'entrée du musée coûte ${pr} € par élève et le bus coûte ${bus} €. La coopérative scolaire donne ${d * 50} €. Combien reste-t-il à payer ?`, calculs: [`${e} × ${pr} = ${e * pr}`, `${e * pr} + ${bus} = ${e * pr + bus}`, `${e * pr + bus} − ${d * 50} = ${e * pr + bus - d * 50}`], reponse: `Il reste ${e * pr + bus - d * 50} € à payer.` }; } },
  { t: "etapes", n: [3, 4], f(c) {
    const e = ri(c.rnd, 20, 30), k = c.pick([2, 3, 4]), paq = c.pick([10, 12, 15]), tot = e * k, q = Math.ceil(tot / paq);
    if (tot % paq === 0) return null;
    return { texte: `Dans une classe de ${e} élèves, chaque élève a besoin de ${k} cahiers. Les cahiers sont vendus par paquets de ${paq}. Combien de paquets faut-il acheter ?`, calculs: [`${e} × ${k} = ${tot}`, `${tot} = (${paq} × ${q - 1}) + ${tot - paq * (q - 1)}`, `${q - 1} + 1 = ${q}`], reponse: `Il faut acheter ${q} paquets.` }; } },
  { t: "etapes", n: [3, 4], f(c) {
    const ad = ri(c.rnd, 2, 30), en = ri(c.rnd, 5, 60), pa = c.L >= 4 && c.rnd() < 0.5 ? ri(c.rnd, 12, 30) * 50 : ri(c.rnd, 6, 15) * 100, pe = ri(c.rnd, 4, pa / 100 - 1) * 100;
    return { texte: `Pour le spectacle de fin d'année, ${ad} adultes et ${en} enfants achètent un billet. Un billet adulte coûte ${eur(pa)} et un billet enfant ${eur(pe)}. Quelle somme a été payée en tout ?`, calculs: [`${ad} × ${eurN(pa)} = ${eurN(ad * pa)}`, `${en} × ${eurN(pe)} = ${eurN(en * pe)}`, `${eurN(ad * pa)} + ${eurN(en * pe)} = ${eurN(ad * pa + en * pe)}`], reponse: `${eur(ad * pa + en * pe)} ont été payés en tout.` }; } },
  { t: "etapes", n: [3, 4], f(c) {
    const n = ri(c.rnd, 3, 5), q = ri(c.rnd, 4, 12), pz = ri(c.rnd, 9, n * q - 2), bo = n * q - pz;
    return { texte: `${n} amis achètent une pizza à ${pz} € et des boissons à ${bo} €. Ils partagent la dépense en parts égales. Combien chacun doit-il payer ?`, calculs: [`${pz} + ${bo} = ${n * q}`, `${n * q} : ${n} = ${q}`], reponse: `Chacun doit payer ${q} €.` }; } },
  { t: "etapes", n: [2, 4], f(c) {
    const s = ri(c.rnd, 5, 20), k = c.pick([4, 5, 6]), j = c.pick([3, 5, 7]);
    return { texte: `Une ferme a ${s} poules. Chaque poule pond ${k} œufs par semaine. Combien d'œufs ramasse-t-on en ${j} semaines ?`, calculs: [`${s} × ${k} = ${s * k}`, `${s * k} × ${j} = ${s * k * j}`], reponse: `On ramasse ${s * k * j} œufs en ${j} semaines.` }; } },

  // ===== Proportionnalité (CM) =====
  { t: "prop", n: [3, 4], f(c) {
    const art = c.pick(ARTICLES.filter((a) => a[3][1] <= 15)), n = ri(c.rnd, 2, 5), k = ri(c.rnd, 2, 5), p = prix({ ...c, L: 2 }, art) * n;
    return { texte: `${n} ${art[1]} coûtent ${eur(p)}. Combien coûtent ${n * k} ${art[1]} ?`, calculs: [`${n * k} = ${n} × ${k}`, `${eurN(p)} × ${k} = ${eurN(p * k)}`], reponse: `${n * k} ${art[1]} coûtent ${eur(p * k)}.` }; } },
  { t: "prop", n: [3, 4], f(c) {
    const pers = c.pick([2, 4, 5, 6]), cible = c.pick([2, 3, 4, 6, 8, 10, 12].filter((x) => x !== pers)), ing = c.pick([["farine", "g", [40, 50, 60, 75]], ["sucre", "g", [25, 30, 40, 50]], ["beurre", "g", [20, 25, 30, 40]], ["lait", "cL", [10, 15, 20]], ["chocolat", "g", [25, 30, 40, 50]]]), u = c.pick(ing[2]);
    return { texte: `Pour faire un gâteau pour ${pers} personnes, il faut ${pers * u} ${ing[1]} de ${ing[0]}. Quelle quantité de ${ing[0]} faut-il pour ${cible} personnes ?`, calculs: [`${pers * u} : ${pers} = ${u}`, `${u} × ${cible} = ${u * cible}`], reponse: `Il faut ${u * cible} ${ing[1]} de ${ing[0]} pour ${cible} personnes.` }; } },
  { t: "prop", n: [3, 4], f(c) {
    const t = c.pick([2, 3, 4, 5]), k = ri(c.rnd, 2, 6), v = ri(c.rnd, 6, 30) * t;
    return c.pick([
      { texte: `En ${t} minutes, une imprimante imprime ${v} pages. Combien de pages imprime-t-elle en ${t * k} minutes ?`, calculs: [`${t * k} = ${t} × ${k}`, `${v} × ${k} = ${nf(v * k)}`], reponse: `Elle imprime ${nf(v * k)} pages en ${t * k} minutes.` },
      { texte: `Un robinet qui fuit perd ${v} litres d'eau en ${t} jours. Combien de litres perd-il en ${t * k} jours ?`, calculs: [`${t * k} = ${t} × ${k}`, `${v} × ${k} = ${nf(v * k)}`], reponse: `Il perd ${nf(v * k)} litres en ${t * k} jours.` },
    ]); } },
  { t: "prop", n: [4, 4], f(c) {
    const v = ri(c.rnd, 6, 15) * 10, h = ri(c.rnd, 1, 4);
    return { texte: `Un train roule toujours à la même vitesse. Il parcourt ${v} km en 1 h. Quelle distance parcourt-il en ${h} h 30 min ?`, calculs: [`${v} × ${h} = ${v * h}`, `${v} : 2 = ${v / 2}`, `${v * h} + ${v / 2} = ${v * h + v / 2}`], reponse: `Il parcourt ${v * h + v / 2} km en ${h} h 30 min.` }; } },
  { t: "prop", n: [3, 4], f(c) {
    const a = ri(c.rnd, 2, 5), b = ri(c.rnd, 2, 6), u = ri(c.rnd, 4, 30) * 10;
    if (a === b) return null;
    const f = c.pick(["croissants", "pains au chocolat", "cahiers", "stylos"]);
    return { texte: `${a} ${f} coûtent ${eur(a * u)} et ${b} ${f} coûtent ${eur(b * u)}. Sans chercher le prix d'un seul, trouve combien coûtent ${a + b} ${f}.`, calculs: [`${a} + ${b} = ${a + b}`, `${eurN(a * u)} + ${eurN(b * u)} = ${eurN((a + b) * u)}`], reponse: `${a + b} ${f} coûtent ${eur((a + b) * u)}.` }; } },

  // ===== Fractions (CM) =====
  { t: "frac", n: [3, 4], f(c) {
    const [mot, d] = c.pick([["La moitié", 2], ["Le tiers", 3], ["Le quart", 4]]), t = ri(c.rnd, Math.ceil(90 / d), Math.floor(480 / d)) * d;
    return { texte: `Une école compte ${t} élèves. ${mot} des élèves mange à la cantine. Combien d'élèves mangent à la cantine ?`, calculs: [`${t} : ${d} = ${t / d}`], reponse: `${t / d} élèves mangent à la cantine.` }; } },
  { t: "frac", n: [3, 4], f(c) {
    const { P } = c, [mot, n, d] = c.pick([["les trois quarts", 3, 4], ["les deux tiers", 2, 3], ["la moitié", 1, 2], ["les trois cinquièmes", 3, 5], ["les deux cinquièmes", 2, 5]]), t = ri(c.rnd, 6, 40) * d;
    return { texte: `Le livre ${P.de} a ${t} pages. ${P.Il} en a lu ${mot}. Combien de pages a-t-${P.il} lues ?`, calculs: n === 1 ? [`${t} : ${d} = ${t / d}`] : [`${t} : ${d} = ${t / d}`, `${t / d} × ${n} = ${(t / d) * n}`], reponse: `${P.n} a lu ${(t / d) * n} pages.` }; } },
  { t: "frac", n: [3, 4], f(c) {
    const { P } = c, d = c.pick([4, 6, 8, 10, 12]), m = ri(c.rnd, 1, d - 1);
    return { texte: `Un gâteau est coupé en ${d} parts égales. ${P.n} et ses amis en mangent ${m}. Quelle fraction du gâteau reste-t-il ?`, calculs: [`${d} − ${m} = ${d - m}`], reponse: `Il reste ${d - m}/${d} du gâteau.` }; } },
  { t: "frac", n: [4, 4], f(c) {
    const { P } = c, [mot, d] = c.pick([["la moitié", 2], ["le tiers", 3], ["le quart", 4], ["le cinquième", 5]]), t = ri(c.rnd, 4, 30) * d;
    return { texte: `${P.n} a ${t} € dans sa tirelire. ${P.Il} dépense ${mot} de son argent. Combien d'argent lui reste-t-il ?`, calculs: [`${t} : ${d} = ${t / d}`, `${t} − ${t / d} = ${t - t / d}`], reponse: `Il lui reste ${t - t / d} €.` }; } },
];
export const MODELES = M;

// Contexte d'un tirage (personnages, objet, hasard) : aussi utilisé par l'outil « Problème du jour ».
export function contexte(rnd, L) {
  const ps = melange(PERS, rnd);
  return { rnd, L, P: perso(ps[0]), Q: perso(ps[1]), O: pick(rnd, OBJ), pick: (a) => pick(rnd, a), R: (rs) => { const [a, b] = rs[L]; return ri(rnd, a, b); } };
}

// Tire une série : on alterne les types choisis, sans reprendre un modèle tant qu'il en reste d'autres du même type.
export function tirer(rnd, L, types, n) {
  const dispo = TYPES.filter(([k, , min]) => types.includes(k) && L >= (min ?? 0)).map(([k]) => k)
    .map((k) => [k, M.filter((m) => m.t === k && L >= m.n[0] && L <= m.n[1])]).filter(([, l]) => l.length);
  if (!dispo.length) return [];
  const ordre = melange(dispo, rnd), vus = new Set(), items = [];
  for (let i = 0, essai = 0; items.length < n && essai < 400; essai++) {
    const [, pool] = ordre[i % ordre.length];
    const libres = pool.filter((m) => !vus.has(m));
    const m = pick(rnd, libres.length ? libres : pool);
    const r = m.f(contexte(rnd, L));
    if (!r) continue;
    vus.add(m); items.push(r); i++;
  }
  return melange(items, rnd);
}

const entete = (p, esc) => `
  <div class="ws-head"><span>Prénom : <i class="ws-dots"></i></span><span>Date : <i class="ws-dots short"></i></span></div>
  <h1 class="ws-title">${esc(p.titre)}${p.corrige ? ` <small class="ws-key">Corrigé</small>` : ""}</h1>
  ${p.consigne ? `<p class="ws-consigne"><b class="ws-num">1</b> ${esc(p.consigne)}</p>` : ""}`;

export const GEN_PB = {
  id: "problemes", cat: "maths", niveaux: ELEM, nom: "Problèmes", icone: picto("puzzle"), couleur: "#ffd7bf", desc: "Problèmes à une ou plusieurs étapes, par type", aleatoire: true,
  params: [
    { key: "titre", label: "Titre", type: "text", def: "Résoudre des problèmes" },
    { key: "consigne", label: "Consigne", type: "text", def: "Lis chaque problème, écris ton calcul puis une phrase réponse." },
    { key: "niv", label: "Niveau", type: "seg", options: ELEM.map((x) => [x, x]), def: "CE1" },
    { key: "types", label: "Types de problèmes", type: "multi", options: (p) => TYPES.filter(([, , min]) => ELEM.indexOf(p.niv) >= (min ?? 0)).map(([k, l]) => [k, l]), def: TYPES.map(([k]) => k), toutRien: true },
    { key: "n", label: "Nombre de problèmes", type: "seg", options: [["4", "4"], ["6", "6"], ["8", "8"], ["10", "10"], ["12", "12"]], def: "6" },
    { key: "zone", label: "Place pour les calculs", type: "seg", options: [["petite", "Petite"], ["moyenne", "Moyenne"], ["grande", "Grande"]], def: "moyenne" },
    { key: "corrige", label: "Afficher le corrigé", type: "toggle", def: false },
  ],
  render(p, { rnd, esc }) {
    const L = Math.max(0, ELEM.indexOf(p.niv));
    const items = tirer(rnd, L, p.types ?? [], +p.n);
    if (!items.length) return [`<div class="page"><div class="ws-empty">Choisis au moins un type de problème.</div></div>`];
    const blocs = items.map((it, k) => `
      <div class="ws-pb"><p class="ws-pb-text"><b class="ws-pb-n">${k + 1}</b> ${esc(it.texte)}</p>
        <div class="ws-pb-zone z-${p.zone || "moyenne"}"><span class="ws-pb-lab">Mes calculs</span>${p.corrige ? `<div class="ws-pb-key">${it.calculs.map(esc).join("<br>")}</div>` : ""}</div>
        <div class="ws-pb-rep"><span>Réponse :</span><i class="ws-dots">${p.corrige ? `<span class="ws-pb-key">${esc(it.reponse)}</span>` : ""}</i></div></div>`);
    return paginer(blocs, { cls: "pbs", debut: entete(p, esc), suite: `<div class="wx-suite-tete">${esc(p.titre)} (suite)</div>` });
  },
};
