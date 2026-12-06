// À imprimer : fiches d'exercices de maternelle (v0.143), sur le modèle des fiches que les enseignantes utilisent déjà :
// en-tête Prénom / Date, titre, consigne, puis un tableau de lignes. Pleine page ou deux demi-fiches à couper.
// - « Construire des collections » (maths) : colorier, entourer, barrer, compléter, dessiner, comparer (plus, moins, autant).
// - « Lettres et mots » (français) : première lettre, lettre manquante, initiale à entourer, relier image et mot,
//   relier deux écritures, mot identique, écrire le mot.
// Images : illustrations de l'imagier (img/anglais/ia) ; pour colorier, leur version au trait (img/anglais/trait,
// tirée des mêmes illustrations par tools/illus-trait.py). Écritures : capitales et script en Andika, cursive en Marelle Bâton
// (majuscules bâton en maternelle, règles du modèle Dumont, voir imprimer-mat.js).
// Dimensions en millimètres : page A4, zone utile 182 × 273 mm. Même contrat que les autres générateurs (voir imprimer.js).
import { IMAGIER, sansDeterminant } from "./data/imagier.js";
import { nombreSVG, typoCursive } from "./imprimer-mat.js";
import { picto } from "./pictos.js";

const W = 182, HP = 273, COUPE = 7; // largeur utile, hauteur utile, bande de coupe entre deux demi-fiches
const ENCRE = "#2b2b45", LIGNE = "#3b3355", DOUX = "#b9b2cc";
const ri = (rnd, a, b) => a + Math.floor(rnd() * (b - a + 1));
const melange = (a, rnd) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const f2 = (v) => +(+v).toFixed(2);
const trait = (f) => `img/anglais/trait/${f}.webp`;
const couleur = (f) => `img/anglais/ia/${f}.webp`;
const fichier = (src) => src.replace(/^.*\/([^/]+)\.webp$/, "$1");
const img = (src, x, y, t, h = t) => `<image href="${src}" x="${f2(x)}" y="${f2(y)}" width="${f2(t)}" height="${f2(h)}" preserveAspectRatio="xMidYMid meet"/>`;
// extra remplace les attributs par défaut du même nom (un attribut en double serait ignoré).
const cadre = (x, y, w, h, extra = "") => { const a = { rx: Math.min(2.5, w / 5, h / 5), fill: "none", stroke: LIGNE, "stroke-width": 0.4 };
  for (const [, k, v] of extra.matchAll(/([a-z-]+)="([^"]*)"/g)) a[k] = v;
  return `<rect x="${f2(x)}" y="${f2(y)}" width="${f2(w)}" height="${f2(h)}" ${Object.entries(a).map(([k, v]) => `${k}="${v}"`).join(" ")}/>`; };
const point = (x, y) => `<circle cx="${f2(x)}" cy="${f2(y)}" r="1.5" fill="${LIGNE}"/>`;

// ---------- Écritures ----------
const POLICE = { capitales: "'Andika','Nunito',sans-serif", script: "'Andika','Nunito',sans-serif", cursive: "'Marelle Baton',cursive" };
// x = hauteur de référence en em (capitale, ou minuscule sans hampe) ; mesures de imprimer-mat.js.
const XH = { capitales: 0.72, script: 0.5, cursive: 0.49 };
const graphie = (t, e) => (e === "capitales" ? String(t).toLocaleUpperCase("fr-FR") : e === "cursive" ? typoCursive(t) : String(t));
let ctxMesure = null;
function largeurEm(t, e) {
  try {
    ctxMesure ??= document.createElement("canvas").getContext("2d");
    ctxMesure.font = `${e === "capitales" ? 700 : 400} 100px ${POLICE[e]}`;
    return ctxMesure.measureText(t).width / 100 + (e === "capitales" ? [...t].length * 0.04 : 0);
  } catch { return [...t].length * 0.66; }
}
// Taille de police (mm) pour que le texte ait une hauteur de référence h et tienne dans la largeur w.
// boite : hauteur de la case ; en cursive, hampes (1,46 em) et jambages (0,97 em) doivent y tenir.
const taille = (t, e, h, w, boite = 0) => Math.min(h / XH[e], w / Math.max(0.3, largeurEm(t, e)), e === "cursive" && boite ? boite / 2.55 : Infinity);
// Texte SVG (déjà en graphie e). ancre : start | middle | end. y = ligne de base.
const texte = (t, e, x, y, fs, esc, ancre = "start", fill = ENCRE) =>
  `<text x="${f2(x)}" y="${f2(y)}" text-anchor="${ancre}" font-family="${POLICE[e]}" font-weight="${e === "capitales" ? 700 : 400}" font-size="${f2(fs)}" fill="${fill}"${e === "capitales" ? ` letter-spacing="${f2(fs * 0.04)}"` : ""}>${esc(t)}</text>`;
// Ligne de base d'un texte centré verticalement dans une bande [y, y + h] (tracé de x en haut, jambages cursifs en bas).
const baseCentre = (e, y, h, fs) => (e === "cursive" ? y + h / 2 + fs * 0.245 : y + h / 2 + fs * XH[e] / 2);

// ---------- En-tête, consigne, demi-fiches ----------
const HAUT_TETE = 31; // Prénom/Date 8 + 2, titre 10 + 2, consigne 8 + 1
function tete(titre, consigne, ico, esc) {
  return `<div class="xm-tete"><span class="xm-champ">Prénom :<i></i></span><span class="xm-champ date">Date :<i></i></span></div>
    <h1 class="xm-titre"><span>${esc(titre)}</span></h1>
    <p class="xm-consigne"><b>${picto(ico)}</b><span>${esc(consigne)}</span></p>`;
}
// Une fiche (pleine page) ou deux demi-fiches. corps(h) rend le contenu sous l'en-tête dans une hauteur h.
function feuille(fiches, demi, esc) {
  if (!demi) { const f = fiches[0]; return `<div class="page xm-page">${tete(f.titre, f.consigne, f.ico, esc)}${f.corps(HP - HAUT_TETE)}</div>`; }
  const hDemi = (HP - COUPE) / 2;
  const moitie = (f) => `<div class="xm-demi">${tete(f.titre, f.consigne, f.ico, esc)}${f.corps(hDemi - HAUT_TETE)}</div>`;
  return `<div class="page xm-page">${moitie(fiches[0])}<div class="xm-coupe" aria-hidden="true"></div>${moitie(fiches[1] ?? fiches[0])}</div>`;
}
const svg = (h, inner) => `<svg class="xm-svg" viewBox="0 0 ${W} ${f2(h)}" width="${W}mm" height="${f2(h)}mm">${inner}</svg>`;
// (Le modèle est encadré d'un trait violet épais : les illustrations ont un fond blanc, un fond teinté ferait des carrés.)
// Tableau de n lignes : contour arrondi, traits entre lignes, colonne à gauche (largeur g, 0 = aucune).
function tableau(n, h, g, ligne) {
  const hr = h / n; let s = "";
  for (let i = 0; i < n; i++) s += ligne(i, i * hr, hr);
  for (let i = 1; i < n; i++) s += `<line x1="0.3" x2="${W - 0.3}" y1="${f2(i * hr)}" y2="${f2(i * hr)}" stroke="${LIGNE}" stroke-width="0.4"/>`;
  if (g) s += `<line x1="${f2(g)}" x2="${f2(g)}" y1="0.3" y2="${f2(h - 0.3)}" stroke="${LIGNE}" stroke-width="0.4"/>`;
  return s + `<rect x="0.3" y="0.3" width="${W - 0.6}" height="${f2(h - 0.6)}" rx="3" fill="none" stroke="${LIGNE}" stroke-width="0.6"/>`;
}

// ---------- Collections ----------
// n images dans un cadre w × h : rangées (une ou deux rangées) ou en vrac (grille clairsemée, cases tirées, léger décalage).
function placer(n, x, y, w, h, vrac, rnd, gauche = false) {
  if (!n) return { t: 0, pts: [] };
  if (!vrac) {
    let best = null;
    for (let r = 1; r <= 2; r++) {
      const c = Math.ceil(n / r), t = Math.min((h / r) * 0.9, (w / c) * 0.9);
      if (!best || t > best.t * 1.15) best = { r, c, t };
    }
    const { c } = best, t = Math.min(best.t, 24), pas = Math.min(w / c, t * 1.6), pts = [];
    for (let i = 0; i < n; i++) {
      const rr = Math.floor(i / c), k = i % c, dansRang = Math.min(c, n - rr * c);
      const x0 = x + (gauche ? 0 : (w - pas * dansRang) / 2) + pas * (k + 0.5) - t / 2;
      const y0 = y + (h - best.r * t * 1.08) / 2 + rr * t * 1.08 + t * 0.04;
      pts.push([x0, y0]);
    }
    return { t, pts };
  }
  let best = null;
  for (let r = 1; r <= 3; r++) {
    const c = Math.max(Math.ceil(n / r), Math.ceil((n * 1.5) / r)), t = Math.min(h / r, w / c, h * 0.82) * 0.92;
    if (r * c >= n && (!best || t > best.t)) best = { r, c, t };
  }
  const { r, c } = best, t = Math.min(best.t, 24), cw = w / c, ch = h / r;
  const cases = melange(Array.from({ length: r * c }, (_, i) => i), rnd).slice(0, n);
  return { t, pts: cases.map((i) => [x + (i % c) * cw + (cw - t) * rnd(), y + Math.floor(i / c) * ch + (ch - t) * rnd()]) };
}
const collection = (src, n, x, y, w, h, vrac, rnd, gauche) => { const { t, pts } = placer(n, x, y, w, h, vrac, rnd, gauche); return pts.map(([a, b]) => img(src, a, b, t)).join(""); };

// Objets à compter (pluriel pour la consigne, illustration). Tous existent au trait.
const OBJETS = [
  ["pommes", "food-apple"], ["poires", "food-pear"], ["fraises", "food-strawberry"], ["bananes", "food-banana"], ["carottes", "food-carrot"],
  ["gâteaux", "food-cake"], ["glaces", "food-ice-cream"], ["ballons", "toys-ball"], ["nounours", "toys-teddy-bear"], ["cerfs-volants", "toys-kite"],
  ["robots", "toys-robot"], ["tambours", "toys-drum"], ["poissons", "animals-fish"], ["papillons", "animals-butterfly"], ["oiseaux", "animals-bird"],
  ["abeilles", "animals-bee"], ["tortues", "animals-tortoise"], ["canards", "animals-duck"], ["grenouilles", "animals-frog"], ["souris", "animals-mouse"],
  ["lapins", "animals-rabbit"], ["poules", "animals-chicken"], ["chats", "animals-cat"], ["escargots", ""], ["étoiles", "christmas-star"],
  ["cadeaux", "christmas-present"], ["cloches", "christmas-bell"], ["bonshommes de neige", "christmas-snowman"], ["flocons", "christmas-snowflake"],
  ["chaussettes de Noël", "christmas-stocking"], ["citrouilles", "halloween-pumpkin"], ["fantômes", "halloween-ghost"], ["chauves-souris", "halloween-bat"],
  ["chapeaux", "clothes-hat"], ["écharpes", "clothes-scarf"], ["tee-shirts", "clothes-t-shirt"], ["robes", "clothes-dress"], ["voitures", "transport-car"],
  ["bateaux", "transport-boat"], ["avions", "transport-plane"], ["fusées", "transport-rocket"], ["vélos", "transport-bike"], ["maisons", "house-house"],
  ["clés", "house-key"], ["ampoules", "house-light"], ["crayons", "school-pencil"], ["ciseaux", "school-scissors"], ["cartables", "school-schoolbag"],
  ["livres", "school-book"], ["pinceaux", "school-paintbrush"],
].filter((o) => o[1]);
const objet = (k) => OBJETS.find((o) => o[1] === k) ?? OBJETS[0];

const PLAGES = { "2": [1, 2], "3": [1, 3], "5": [1, 5], "6": [1, 6], "10": [1, 10] };
const SUIVANTE = { "2": "3", "3": "5", "5": "6", "6": "10", "10": "10" };
const EX_COLL = [
  ["colorier", "Colorier le nombre demandé", "Construire des collections", "palette"],
  ["entourer", "Entourer le nombre demandé", "Construire des collections", "circle"],
  ["barrer", "Barrer ce qui est en trop", "Construire des collections", "x"],
  ["completer", "Compléter la collection", "Compléter une collection", "pencil"],
  ["dessiner", "Dessiner autant", "Construire des collections", "pencil"],
  ["plus", "Où y en a-t-il le plus ?", "Comparer des collections", "circle"],
  ["moins", "Où y en a-t-il le moins ?", "Comparer des collections", "circle"],
  ["autant", "Autant que le modèle (jusqu’à 6)", "Comparer des collections", "palette"],
];
const de_ = (o) => (/^[aeiouyéèêh]/i.test(o) ? `d’${o}` : `de ${o}`);
function consigneColl(ex, o) {
  return {
    colorier: `Colorie le nombre ${de_(o)} demandé.`,
    entourer: `Entoure le nombre ${de_(o)} demandé.`,
    barrer: `Barre les ${o} en trop pour garder le nombre demandé.`,
    completer: "Dessine des ronds pour avoir le nombre demandé.",
    dessiner: `Dessine autant de ronds que ${de_(o)}.`,
    plus: `Entoure la boîte où il y a le plus ${de_(o)}.`,
    moins: `Entoure la boîte où il y a le moins ${de_(o)}.`,
    autant: `Colorie la boîte où il y a autant ${de_(o)} que dans le modèle.`,
  }[ex];
}
// Tirage de n nombres dans [a, b], sans répéter deux fois de suite quand c'est possible.
function nombres(n, a, b, rnd) {
  const l = [];
  for (let i = 0; i < n; i++) { let x, k = 0; do x = ri(rnd, a, b); while (b > a && x === l[i - 1] && ++k < 9); l.push(x); }
  return l;
}

function ficheCollections(p, plageKey, rnd) {
  const ex = EX_COLL.find((e) => e[0] === p.exercice) ?? EX_COLL[0];
  let [a, b] = PLAGES[plageKey] ?? PLAGES["5"];
  if (ex[0] === "completer") a = Math.max(2, a), b = Math.max(b, 3);
  const n = +p.lignes || 6, nbs = nombres(n, a, b, rnd);
  const varie = p.objet === "melange";
  const objs = varie ? melange(OBJETS, rnd) : [objet(p.objet)];
  const src = (i) => { const f = objs[i % objs.length][1]; return p.images === "couleur" ? couleur(f) : trait(f); };
  const nom = varie ? "images" : objs[0][0];
  const vrac = p.disposition === "vrac";
  const corps = (h) => {
    const hr = h / n, deux = p.rep === "les2", c = Math.min(hr * 0.84, 22), num = deux ? c * (b > 6 ? 3.3 : 2.2) + 3 : Math.min(26, Math.max(16, hr * 1.15));
    // Le chiffre et, pour « les deux », le dé à sa droite (deux dés au-delà de 6).
    const nombre = (k, y) => deux
      ? nombreSVG(k, "chiffre", 1.5, y + (hr - c) / 2, c) + nombreSVG(k, "de", 1.5 + c, y + (hr - (k > 6 ? num - c - 3 : c)) / 2, k > 6 ? num - c - 3 : c * 0.9)
      : nombreSVG(k, p.rep, (num - Math.min(num, hr) * 0.84) / 2, y + hr * 0.08, Math.min(num, hr) * 0.84);
    const pad = Math.min(2, hr * 0.12);
    let s;
    if (ex[0] === "colorier") {
      const m = Math.min(10, Math.max(b + 3, 6));
      s = tableau(n, h, num, (i, y) => {
        const zone = W - num - 4, pas = zone / m, t = Math.min(hr - pad * 2, pas * 0.9);
        let r = nombre(nbs[i], y);
        for (let j = 0; j < m; j++) r += img(src(i), num + 2 + pas * j + (pas - t) / 2, y + (hr - t) / 2, t);
        return r;
      });
    } else if (ex[0] === "entourer" || ex[0] === "barrer") {
      s = tableau(n, h, num, (i, y) => {
        const k = nbs[i], tot = ex[0] === "barrer" ? Math.min(10, k + ri(rnd, 1, 3)) : Math.min(12, Math.max(k + 2, Math.min(b + 3, k + ri(rnd, 2, 5))));
        return nombre(k, y) + collection(src(i), tot, num + 3, y + pad, W - num - 6, hr - pad * 2, vrac, rnd);
      });
    } else if (ex[0] === "completer") {
      s = tableau(n, h, num, (i, y) => {
        const k = nbs[i], deja = ri(rnd, 1, k - 1), zone = (W - num) * 0.55;
        return nombre(k, y) + collection(src(i), deja, num + 3, y + pad, zone - 6, hr - pad * 2, vrac, rnd, true)
          + cadre(num + zone, y + pad + 0.5, W - num - zone - 3, hr - pad * 2 - 1, `stroke-dasharray="1.6 1.2" stroke="${DOUX}"`);
      });
    } else if (ex[0] === "dessiner") {
      const g = W * 0.52;
      s = tableau(n, h, g, (i, y) => collection(src(i), nbs[i], 3, y + pad, g - 6, hr - pad * 2, vrac, rnd));
    } else if (ex[0] === "plus" || ex[0] === "moins") {
      s = tableau(n, h, 0, (i, y) => {
        let x1 = nbs[i], x2; do x2 = ri(rnd, a, Math.max(b, a + 1)); while (x2 === x1);
        const bw = (W - 12) / 2;
        return [x1, x2].map((k, j) => cadre(3 + j * (bw + 6), y + pad, bw, hr - pad * 2) + collection(src(i), k, 5 + j * (bw + 6), y + pad + 1, bw - 4, hr - pad * 2 - 2, vrac, rnd)).join("");
      });
    } else {
      // autant : modèle à gauche (encadré), trois boîtes dont une seule a autant d'objets.
      const g = 50;
      s = tableau(n, h, g, (i, y) => {
        const k = Math.min(nbs[i], 6), props = new Set([k]);
        for (let tour = 0; props.size < 3 && tour < 40; tour++) { const d = k + (rnd() < 0.5 ? -1 : 1) * ri(rnd, 1, 2); if (d >= 1 && d <= Math.min(Math.max(b + 1, 3), 7)) props.add(d); }
        const bw = (W - g - 10) / 3;
        let r = `<rect x="1.5" y="${f2(y + 1.5)}" width="${g - 3}" height="${f2(hr - 3)}" rx="2" fill="none" stroke="#8e7cc3" stroke-width="0.9"/>` + collection(src(i), k, 3, y + pad + 0.5, g - 6, hr - pad * 2 - 1, false, rnd);
        melange([...props], rnd).forEach((d, j) => { const x = g + 2.5 + j * (bw + 2.5); r += cadre(x, y + pad, bw, hr - pad * 2) + collection(src(i), d, x + 1.5, y + pad + 1, bw - 3, hr - pad * 2 - 2, true, rnd); });
        return r;
      });
    }
    return svg(h, s);
  };
  return { titre: p.titre?.trim() || ex[2], consigne: consigneColl(ex[0], nom), ico: ex[3], corps };
}

// ---------- Lettres et mots ----------
const THEMES_MOTS = ["animaux", "aliments", "vetements", "corps", "jouets", "transports", "ecole", "maison", "noel", "halloween", "meteo", "famille", "metiers"];
const LETTRES = /^[a-zàâçéèêëîïôûùü]+$/;
const LONGUEUR = { MS: [3, 6], GS: [3, 8], CP: [3, 10] };
// Mots simples d'un thème (un seul mot, lettres courantes), avec leur illustration.
function motsTheme(k, niv) {
  const [lo, hi] = LONGUEUR[niv] ?? LONGUEUR.GS;
  return (IMAGIER[k]?.items ?? []).map((it) => ({ mot: sansDeterminant(it.mot), f: fichier(it.img) }))
    .filter((m) => LETTRES.test(m.mot) && m.mot.length >= lo && m.mot.length <= hi && !m.f.startsWith("family-tree")); // arbres généalogiques : illisibles sans le reste de l'arbre
}
function tirerMots(p, n, rnd) {
  const ok = (m) => p.images !== "trait" || TRAIT.has(m.f);
  const premiers = p.theme === "melange" ? [] : melange(motsTheme(p.theme, p.niveau).filter(ok), rnd);
  const autres = melange(THEMES_MOTS.flatMap((k) => (k === p.theme ? [] : motsTheme(k, p.niveau))).filter(ok), rnd);
  const vus = new Set(), l = [];
  for (const m of [...premiers, ...autres]) { if (l.length >= n) break; if (!vus.has(m.mot)) { vus.add(m.mot); l.push(m); } }
  return l;
}
// Illustrations disponibles au trait (img/anglais/trait) : thèmes d'objets et d'animaux.
const TRAIT = new Set(["animals", "body", "christmas", "clothes", "food", "halloween", "house", "school", "toys", "transport"].flatMap((c) =>
  Object.values(IMAGIER).flatMap((t) => t.items.map((it) => fichier(it.img)).filter((f) => f.startsWith(c + "-")))));
const srcMot = (m, p) => (p.images === "trait" && TRAIT.has(m.f) ? trait(m.f) : couleur(m.f));
const ALPHA = "abcdefghijklmnopqrstuvwxyz";
const sansAccent = (c) => c.normalize("NFD").replace(/[̀-ͯ]/g, "");

const EX_MOTS = [
  ["premiere", "Écrire la première lettre", "Écris la première lettre de chaque mot.", "pencil"],
  ["manquante", "Écrire la lettre qui manque", "Écris la lettre qui manque. Aide-toi du modèle.", "pencil"],
  ["initiale", "Entourer la première lettre", "Entoure la première lettre du mot.", "circle"],
  ["relier", "Relier l'image et le mot", "Relie chaque image à son mot.", "spline"],
  ["ecritures", "Relier deux écritures", "Relie les mots qui sont pareils.", "spline"],
  ["identique", "Retrouver le mot identique", "Entoure le mot pareil au modèle.", "circle"],
  ["ecrire", "Écrire le mot", "Écris le mot comme le modèle.", "pencil"],
];
// Trois mots qui ressemblent au modèle (lettres échangées, une lettre changée, une lettre en moins ou en plus), tous différents.
function leurres(mot, rnd) {
  const l = [...mot], res = new Set(), essais = [
    () => { if (l.length < 3) return null; const i = ri(rnd, 0, l.length - 2), c = [...l]; [c[i], c[i + 1]] = [c[i + 1], c[i]]; return c.join(""); },
    () => { const i = ri(rnd, 0, l.length - 1), c = [...l]; c[i] = ALPHA[ri(rnd, 0, 25)]; return c.join(""); },
    () => { if (l.length < 4) return null; const c = [...l]; c.splice(ri(rnd, 1, l.length - 1), 1); return c.join(""); },
    () => { const c = [...l]; c.splice(ri(rnd, 1, l.length), 0, c[ri(rnd, 0, c.length - 1)]); return c.join(""); },
    () => [...l].reverse().join(""),
  ];
  for (let k = 0; res.size < 3 && k < 80; k++) { const m = essais[k % essais.length](); if (m && m !== mot) res.add(m); }
  return [...res];
}

function ficheMots(p, rnd, esc) {
  const ex = EX_MOTS.find((e) => e[0] === p.exercice) ?? EX_MOTS[0];
  const e = ["capitales", "script", "cursive"].includes(p.ecriture) ? p.ecriture : "capitales";
  const n = +p.lignes || 6, mots = tirerMots(p, n, rnd), nl = mots.length;
  const G = (t) => graphie(t, e);
  const consigne = ex[0] === "ecritures" ? "Relie les mots qui sont pareils." : ex[2];
  const corps = (h) => {
    if (!nl) return `<p class="ws-empty">Pas assez de mots pour ce thème.</p>`;
    let haut = 0, bandeau = "";
    if (ex[0] === "premiere" && p.utiles) {
      // « Lettres utiles » : les premières lettres de la fiche, mélangées.
      const ls = melange([...new Set(mots.map((m) => sansAccent(m.mot[0])))], rnd), bh = 14, c = 11;
      haut = bh + 3;
      let r = `<rect x="0.3" y="0.3" width="${W - 0.6}" height="${bh}" rx="3" fill="none" stroke="${LIGNE}" stroke-width="0.5"/>
        <rect x="2" y="2" width="36" height="${bh - 3.4}" rx="${(bh - 3.4) / 2}" fill="#ece6f7"/>${texte("Lettres utiles", "script", 20, bh / 2 + 1.8, 4.6, esc, "middle", "#3b3355")}`;
      const x0 = 42, pas = Math.min(c + 3, (W - x0 - 2) / ls.length);
      ls.forEach((l, i) => { const x = x0 + i * pas; r += cadre(x, (bh - c) / 2 + 0.3, c, c) + texte(graphie(l, p.ecriture === "cursive" ? "script" : p.ecriture), p.ecriture === "cursive" ? "script" : p.ecriture, x + c / 2, baseCentre("capitales", (bh - c) / 2 + 0.3, c, 7), 7, esc, "middle"); });
      bandeau = r;
    }
    const ht = h - haut, hr = ht / nl, pad = Math.min(2.2, hr * 0.12);
    let s;
    if (ex[0] === "premiere" || ex[0] === "manquante" || ex[0] === "ecrire" || ex[0] === "initiale") {
      const gi = Math.min(48, hr * 1.5);
      s = tableau(nl, ht, gi, (i, y) => {
        const m = mots[i], t = hr - pad * 2;
        let r = img(srcMot(m, p), (gi - Math.min(gi - 4, t * 1.4)) / 2, y + pad, Math.min(gi - 4, t * 1.4), t);
        const x0 = gi + 5, wDispo = W - x0 - 4, box = Math.min(hr * 0.66, 15), mot = m.mot;
        const yb = y + (hr - box) / 2, boite = (x) => cadre(x, yb, box, box, `stroke-width="0.5"`);
        if (ex[0] === "premiere") {
          const reste = G(mot.slice(1)), fs = taille(reste, e, box * 0.62, wDispo - box - 4, hr - 2);
          r += boite(x0) + texte(reste, e, x0 + box + 2.5, baseCentre(e, yb, box, fs), fs, esc);
        } else if (ex[0] === "manquante") {
          const ls = [...G(mot)], pos = p.position === "debut" ? 0 : p.position === "fin" ? ls.length - 1 : ri(rnd, 0, ls.length - 1);
          // Modèle en haut, plus petit ; le mot à compléter dessous, une case à la place de la lettre.
          const fsM = taille(G(mot), e, Math.min(hr * 0.2, 5), wDispo * 0.8, hr * 0.32);
          r += texte(G(mot), e, x0, y + pad + fsM * (e === "cursive" ? 1.5 : 0.85), fsM, esc, "start", "#6b6585");
          const yb2 = y + hr * 0.38, b2 = Math.min(hr * 0.52, 13), fs = taille(G(mot), e, b2 * 0.6, wDispo - b2 * 1.4, hr * 0.6);
          const avant = ls.slice(0, pos).join(""), apres = ls.slice(pos + 1).join("");
          let x = x0;
          if (avant) { r += texte(avant, e, x, baseCentre(e, yb2, b2, fs), fs, esc); x += largeurEm(avant, e) * fs + 1.5; }
          r += cadre(x, yb2, b2 * 0.82, b2, `stroke-width="0.5"`); x += b2 * 0.82 + 1.5;
          if (apres) r += texte(apres, e, x, baseCentre(e, yb2, b2, fs), fs, esc);
        } else if (ex[0] === "initiale") {
          const bonne = sansAccent(mot[0]), props = new Set([bonne]);
          while (props.size < 3) props.add(ALPHA[ri(rnd, 0, 25)]);
          const bx = Math.min(hr * 0.66, 16), pas = Math.min(bx * 2.2, wDispo / 3);
          melange([...props], rnd).forEach((l, j) => {
            const x = x0 + pas * j + (pas - bx) / 2, fs = Math.min(bx * 0.62 / XH[e], bx * 0.8);
            r += `<circle cx="${f2(x + bx / 2)}" cy="${f2(y + hr / 2)}" r="${f2(bx / 2)}" fill="none" stroke="${DOUX}" stroke-width="0.4"/>` + texte(graphie(l, e), e, x + bx / 2, baseCentre(e, y + hr / 2 - bx / 2, bx, fs), fs, esc, "middle");
          });
        } else {
          // écrire : le modèle (une lettre par case en capitales, sinon le mot), puis la même place vide.
          const ls = [...G(mot)];
          if (e === "capitales") {
            const c = Math.min((hr - pad * 3) / 2, wDispo / ls.length, 15), y1 = y + hr / 2 - c - pad / 2, y2 = y + hr / 2 + pad / 2;
            ls.forEach((l, j) => { const x = x0 + j * c; r += cadre(x, y1, c, c, `rx="1" stroke-width="0.35"`) + texte(l, e, x + c / 2, baseCentre(e, y1, c, c * 0.62 / XH[e]), c * 0.62 / XH[e], esc, "middle") + cadre(x, y2, c, c, `rx="1" stroke-width="0.35"`); });
          } else {
            // Deux bandes égales : le modèle, puis une ligne d'écriture (ligne de base, hauteur des minuscules, et des hampes en cursive).
            const hz = (hr - pad * 2) / 2, fs = Math.min(taille(G(mot), e, hz, wDispo), hz / (e === "cursive" ? 2.5 : 1.35));
            const yb1 = baseCentre(e, y + pad, hz, fs), yb2 = baseCentre(e, y + pad + hz, hz, fs);
            const guide = (yy, c, w, d = "") => `<line x1="${x0}" x2="${W - 4}" y1="${f2(yy)}" y2="${f2(yy)}" stroke="${c}" stroke-width="${w}"${d}/>`;
            r += texte(G(mot), e, x0, yb1, fs, esc) + guide(yb2, "#7b8fd6", 0.35) + guide(yb2 - fs * XH[e], "#c9d3f2", 0.25, ' stroke-dasharray="1 1"');
            if (e === "cursive") r += guide(yb2 - fs * XH[e] * 3, "#e3e8f7", 0.2, ' stroke-dasharray="1 1"');
          }
        }
        return r;
      });
    } else if (ex[0] === "relier" || ex[0] === "ecritures") {
      // Deux colonnes sans tableau : à gauche l'image (ou le mot en capitales), à droite les mots mélangés.
      const ordre = melange(mots.map((_, i) => i), rnd), bw = 64;
      const e2 = ex[0] === "ecritures" ? (p.ecriture2 === "cursive" ? "cursive" : "script") : e;
      // Une seule taille par colonne (la plus petite qui fait tenir le mot le plus long).
      const t0 = hr - pad * 2, ti0 = Math.min(t0 - 2, 20);
      const fsC = Math.min(...mots.map((m) => taille(graphie(m.mot, "capitales"), "capitales", Math.min(t0 * 0.4, 7), bw - ti0 - 8)));
      const fsD = Math.min(...mots.map((m) => taille(graphie(m.mot, e2), e2, Math.min(t0 * (e2 === "cursive" ? 0.3 : 0.4), 7), bw - 8, t0 - 2)));
      s = "";
      mots.forEach((m, i) => {
        const y = i * hr, t = hr - pad * 2, cy = y + hr / 2;
        s += cadre(0.5, y + pad, bw, t);
        if (ex[0] === "relier") s += img(srcMot(m, p), 0.5 + (bw - t * 1.6) / 2, y + pad + 0.5, t * 1.6, t - 1);
        else {
          const ti = ti0, w1 = graphie(m.mot, "capitales"), fs = fsC;
          s += img(srcMot(m, p), 2.5, y + pad + (t - ti) / 2, ti) + texte(w1, "capitales", ti + 5, baseCentre("capitales", y + pad, t, fs), fs, esc);
        }
        s += point(bw + 4, cy);
        const k = ordre[i], w2 = graphie(mots[k].mot, e2), x2 = W - bw - 0.5, fs2 = fsD;
        s += point(x2 - 3.5, cy) + cadre(x2, y + pad, bw, t) + texte(w2, e2, x2 + bw / 2, baseCentre(e2, y + pad, t, fs2), fs2, esc, "middle");
      });
    } else {
      // identique : modèle (image + mot, encadré) puis quatre mots dont un seul pareil.
      const g = 56, t0 = hr - pad * 2, h0 = Math.min(t0 * (e === "cursive" ? 0.26 : 0.36), 6.5);
      const series = mots.map((m) => melange([m.mot, ...leurres(m.mot, rnd)], rnd));
      // Même taille pour tous les mots proposés de la fiche, et pour tous les modèles.
      const fs = Math.min(...series.flat().map((w) => taille(G(w), e, h0, (W - g - 8) / 4 - 4, hr - 2)));
      const fsM = Math.min(...mots.map((m) => taille(G(m.mot), e, h0, g - Math.min(t0, 22) - 11, hr - 2)));
      s = tableau(nl, ht, g, (i, y) => {
        const m = mots[i], ti = Math.min(t0, 22), mot = G(m.mot);
        let r = `<rect x="1.5" y="${f2(y + 1.5)}" width="${g - 3}" height="${f2(hr - 3)}" rx="2" fill="none" stroke="#8e7cc3" stroke-width="0.9"/>` + img(srcMot(m, p), 2.5, y + (hr - ti) / 2, ti);
        r += texte(mot, e, ti + 4.5, baseCentre(e, y, hr, fsM), fsM, esc);
        const props = series[i], bw = (W - g - 4) / 4;
        props.forEach((w, j) => { r += texte(G(w), e, g + 2 + bw * (j + 0.5), baseCentre(e, y, hr, fs), fs, esc, "middle"); });
        return r;
      });
    }
    return svg(h, (bandeau ? bandeau : "") + `<g transform="translate(0 ${haut})">${s}</g>`);
  };
  return { titre: p.titre?.trim() || ex[1], consigne, ico: ex[3], corps };
}

// ---------- Générateurs ----------
const FORMAT = { key: "format", label: "Mise en page", type: "seg", options: [["demi", "2 demi-fiches à couper"], ["pleine", "Pleine page"]], def: "demi" };
const PAGES = { key: "pages", label: "Nombre de feuilles (tirages différents)", type: "seg", options: [["1", "1"], ["2", "2"], ["3", "3"], ["4", "4"]], def: "1" };
const LIGNES = (def) => ({ key: "lignes", label: "Lignes", type: "seg", options: [["3", "3"], ["4", "4"], ["5", "5"], ["6", "6"], ["8", "8"]], def });
// Demi-fiche : 6 lignes au plus (4 pour écrire le mot, qui a deux rangées de cases par ligne).
const lignesOk = (p) => { const max = p.format === "demi" ? (p.exercice === "ecrire" ? 4 : 6) : 8; if (+p.lignes > max) p.lignes = String(max); };

export const GEN_EXOS_MAT = [
  {
    id: "mat-collections", nom: "Construire des collections", couleur: "#d9ecff", cat: "maths", niveaux: ["PS", "MS", "GS"], aleatoire: true,
    desc: "Colorier, entourer ou barrer le nombre demandé, compléter, comparer : fiches en tableau, images à colorier",
    motsCles: "maternelle nombres quantités collections dénombrer colorier entourer barrer compléter comparer plus moins autant constellation dé fiche exercice",
    params: [
      { key: "niveau", label: "Niveau", type: "seg", options: [["PS", "PS"], ["MS", "MS"], ["GS", "GS"]], def: "MS" },
      { key: "exercice", label: "Exercice", type: "select", options: EX_COLL.map(([k, l]) => [k, l]), def: "colorier" },
      { key: "plage", label: "Nombres", type: "seg", options: [["2", "1 à 2"], ["3", "1 à 3"], ["5", "1 à 5"], ["6", "1 à 6"], ["10", "1 à 10"]], def: "5" },
      { key: "rep", label: "Le nombre est donné", type: "seg", options: [["chiffre", "En chiffre"], ["de", "Avec le dé"], ["les2", "Les deux"]], def: "chiffre", si: (p) => !["dessiner", "plus", "moins", "autant"].includes(p.exercice) },
      { key: "objet", label: "Images", type: "select", options: [["melange", "Une image différente par ligne"], ...OBJETS.map(([n, f]) => [f, n[0].toUpperCase() + n.slice(1)])], def: "food-apple" },
      { key: "images", label: "Style des images", type: "seg", options: [["trait", "Au trait, à colorier"], ["couleur", "En couleur"]], def: "trait" },
      { key: "disposition", label: "Disposition", type: "seg", options: [["range", "Rangées"], ["vrac", "En vrac"]], def: "range", si: (p) => ["entourer", "barrer", "completer", "dessiner", "plus", "moins"].includes(p.exercice) },
      FORMAT,
      { key: "difficile", label: "Demi-fiche du bas avec de plus grands nombres", type: "toggle", def: true, si: (p) => p.format === "demi" && p.plage !== "10" },
      LIGNES("6"), PAGES,
      { key: "titre", label: "Titre (vide = titre de l'exercice)", type: "text", def: "" },
    ],
    // Le niveau propose une plage de nombres et une représentation (on peut ensuite tout changer).
    change(p, k) {
      lignesOk(p);
      if (k === "niveau") { p.plage = { PS: "3", MS: "5", GS: "10" }[p.niveau]; p.rep = p.niveau === "PS" ? "les2" : "chiffre"; return true; }
      return k === "format" || k === "exercice";
    },
    render(p, { esc, rnd }) {
      lignesOk(p);
      const pages = [];
      for (let k = 0; k < (+p.pages || 1); k++) {
        const haut = ficheCollections(p, p.plage, rnd);
        const bas = p.format === "demi" ? ficheCollections(p, p.difficile ? SUIVANTE[p.plage] : p.plage, rnd) : null;
        pages.push(feuille(bas ? [haut, bas] : [haut], p.format === "demi", esc));
      }
      return pages;
    },
  },
  {
    id: "mat-lettres", nom: "Lettres et mots", couleur: "#ffe3ec", cat: "francais", niveaux: ["MS", "GS", "CP"], aleatoire: true, cursive: true,
    desc: "Première lettre, lettre qui manque, relier image et mot ou deux écritures, mot identique, écrire le mot",
    motsCles: "maternelle lettres mots première lettre initiale lettre manquante relier image mot capitales script cursive identique écrire copier imagier fiche exercice",
    params: [
      { key: "niveau", label: "Niveau", type: "seg", options: [["MS", "MS"], ["GS", "GS"], ["CP", "CP"]], def: "GS" },
      { key: "exercice", label: "Exercice", type: "select", options: EX_MOTS.map(([k, l]) => [k, l]), def: "premiere" },
      { key: "theme", label: "Mots", type: "select", options: [["melange", "Tous les thèmes"], ...THEMES_MOTS.map((k) => [k, IMAGIER[k].nom])], def: "animaux" },
      { key: "ecriture", label: "Écriture", type: "seg", options: [["capitales", "Capitales"], ["script", "Script"], ["cursive", "Cursive"]], def: "capitales", si: (p) => p.exercice !== "ecritures" },
      { key: "ecriture2", label: "Relier les capitales au", type: "seg", options: [["script", "Script"], ["cursive", "Cursive"]], def: "script", si: (p) => p.exercice === "ecritures" },
      { key: "position", label: "Lettre qui manque", type: "seg", options: [["debut", "Au début"], ["fin", "À la fin"], ["hasard", "N'importe où"]], def: "hasard", si: (p) => p.exercice === "manquante" },
      { key: "utiles", label: "Bande « Lettres utiles »", type: "toggle", def: true, si: (p) => p.exercice === "premiere" },
      { key: "images", label: "Style des images", type: "seg", options: [["couleur", "En couleur"], ["trait", "Au trait, à colorier"]], def: "couleur" },
      { ...FORMAT, def: "pleine" },
      LIGNES("6"), PAGES,
      { key: "titre", label: "Titre (vide = titre de l'exercice)", type: "text", def: "" },
    ],
    change(p, k) {
      lignesOk(p);
      if (k === "niveau") { p.ecriture = p.niveau === "CP" ? "cursive" : "capitales"; return true; }
      return k === "format" || k === "exercice";
    },
    render(p, { esc, rnd }) {
      lignesOk(p);
      const pages = [];
      for (let k = 0; k < (+p.pages || 1); k++) {
        const fs = [ficheMots(p, rnd, esc)];
        if (p.format === "demi") fs.push(ficheMots(p, rnd, esc));
        pages.push(feuille(fs, p.format === "demi", esc));
      }
      return pages;
    },
  },
];
