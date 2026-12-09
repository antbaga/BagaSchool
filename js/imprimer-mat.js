// Modèles « À imprimer » pour la maternelle (PS, MS, GS), rangés avec les autres dans GENERATEURS (imprimer.js).
// Même contrat que les autres générateurs : { id, nom, couleur, desc, cat, niveaux, params, render(p, ctx) -> [pages] }.
// Repères : programme du cycle 1, BO n°41 du 31/10/2024 consolidé (BO n°19 du 7/05/2026), titres repris dans js/data/maternelle.js.
// Dimensions en millimètres (page A4, zone utile 182 × 273 mm).

import { IMAGIER, sansDeterminant } from "./data/imagier.js";
import { paginer } from "./imprimer-plus.js";
import { lire as lireDoc } from "./ressources.js";

const MAT = ["PS", "MS", "GS"];
const MAT_CP = ["PS", "MS", "GS", "CP"];
const ri = (rnd, a, b) => a + Math.floor(rnd() * (b - a + 1));
const melange = (a, rnd) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// Mélange qui évite de redonner l'ordre de départ (sinon il n'y a rien à reconstituer).
const melangeVrai = (a, rnd) => { let r = a; for (let k = 0; k < 8; k++) { r = melange(a, rnd); if (r.some((x, i) => x !== a[i])) break; } return r; };
const page = (inner, cls = "") => `<div class="page mat ${cls}">${inner}</div>`;
const lignes = (t) => String(t ?? "").split("\n").map((s) => s.trim()).filter(Boolean);
// En-tête maternelle : prénom, titre, consigne (lue par l'adulte).
const entete = (p, esc, titre = p.titre, consigne = p.consigne) => `
  <div class="ws-head"><span>Prénom : <i class="ws-dots"></i></span><span>Date : <i class="ws-dots short"></i></span></div>
  <h1 class="ws-title">${esc(titre)}</h1>${consigne ? `<p class="ws-consigne"><b class="ws-num">1</b> ${esc(consigne)}</p>` : ""}`;

// ---------- Écritures ----------
// capitales et script : Andika (police dessinée pour l'apprentissage de la lecture) ; cursive : Marelle Bâton.
// Référence cursive (Kiara, 2026-12-04) : modèle « Cursive Dumont maternelle » (legestedecriture.fr), police payante qu'on ne
// peut pas héberger. On utilise Marelle (DNE, SIL OFL 1.1, fonts/LICENSE-Marelle.txt), même modèle scolaire, liaisons par
// variantes contextuelles, proportions Seyès (hampes à 3 interlignes, t et d à 2, jambages à 2). En maternelle, comme Dumont
// maternelle : majuscules bâton (Marelle Bâton). Apostrophe typographique, guillemets français, aucun interlettrage.
// Kiara (2026-12-09) : une majuscule cursive se lie à la lettre qui suit (« Éva ») ; Mon prénom et Étiquettes de mots prennent
// par défaut Marelle (majuscules cursives liées, sauf P, F, O, V, W, B dans la police), Bâton reste au choix (réglage maj).
// corps = hauteur des majuscules (capitales) ou des minuscules sans hampe (script, cursive), en mm.
export const POLICE = { capitales: "'Andika','Nunito',sans-serif", script: "'Andika','Nunito',sans-serif", cursive: "'Marelle Baton',cursive" };
// Métriques mesurées des polices, en em (Chromium, canvas measureText) : x = hauteur de référence (capitale ou minuscule sans hampe),
// haut = plus haut tracé (hampes 1,45 ; capitale bâton accentuée 1,30), bas = plus bas jambage. La cursive prend le x mesuré au chargement (xr).
const METRIQUE = { capitales: { x: 0.72, haut: 1.0, bas: 0.1 }, script: { x: 0.5, haut: 1.0, bas: 0.24 }, cursive: { x: 0.49, haut: 1.46, bas: 0.97 } };
const LETTRE_ACCENT = /[ÀÂÄÇÉÈÊËÎÏÔÖÙÛÜŸ]/;
// Majuscules cursives (Marelle) : même tracé de minuscules que Marelle Bâton ; capitale 1,45 em, capitale accentuée 1,78 em.
const CURSIVE_LIEE = "'Marelle',cursive", HAUT_ACCENT_LIEE = 1.78;
export const MAJ = { key: "maj", label: "Majuscules en cursive", type: "seg", options: [["cursives", "Cursives (liées)"], ["baton", "Bâton"]], def: "cursives" };
const lie = (e, maj) => e === "cursive" && maj === "cursives";
export const policeDe = (e, maj) => (lie(e, maj) ? CURSIVE_LIEE : POLICE[e]);
const xDe = (e, xr) => (e === "cursive" ? xr || METRIQUE.cursive.x : METRIQUE[e].x);
// Typographie du modèle Dumont : apostrophe typographique, guillemets français.
// Entre deux nombres : - devient le signe moins, * le signe fois (comme la police Dumont).
export const typoCursive = (t) => String(t).replace(/'/g, "’").replace(/"([^"]*)"/g, "« $1 »")
  .replace(/([\d)]\s*)([-*])(?=\s*[\d(])/g, (m, a, op) => a + (op === "-" ? "−" : "×"));
export const enGraphie = (t, e) => (e === "capitales" ? String(t).toLocaleUpperCase("fr-FR") : e === "cursive" ? typoCursive(t) : String(t));
export const taillePolice = (e, corps, xr) => corps / xDe(e, xr);
// Zone d'une ligne, en multiples du corps : au-dessus et au-dessous de la ligne de base (marge de 0,12 corps).
// Avec les majuscules cursives liées, une capitale accentuée (É, À…) monte à 1,78 em : la zone grandit si un des textes en a une.
export const zoneLigne = (e, xr, textes = [], maj) => {
  const m = METRIQUE[e], x = xDe(e, xr), accent = lie(e, maj) && textes.some((t) => LETTRE_ACCENT.test(t ?? ""));
  return { haut: (accent ? HAUT_ACCENT_LIEE : m.haut) / x + 0.12, bas: m.bas / x + 0.12 };
};
// Largeur d'un texte en em, mesurée sur la vraie police (les polices sont chargées avant le rendu).
let ctxMesure = null;
function largeurEm(texte, e, maj) {
  try {
    ctxMesure ??= document.createElement("canvas").getContext("2d");
    ctxMesure.font = `${e === "capitales" ? 700 : 400} 100px ${policeDe(e, maj)}`;
    return ctxMesure.measureText(texte).width / 100;
  } catch { return String(texte).length * (e === "cursive" ? 0.7 : 0.62); }
}
export const ECRITURES = [["capitales", "Capitales"], ["script", "Script"], ["cursive", "Cursive"]];
const NOM_ECR = { capitales: "capitales", script: "script", cursive: "cursive" };
// Texte HTML dans une écriture (étiquettes, cartes) : taille en pt.
// maj "cursives" : majuscules cursives liées (classe liee, police Marelle).
export const txt = (t, e, pt, esc, cls = "", maj) => `<span class="mt-ecr ${e}${lie(e, maj) ? ` liee${LETTRE_ACCENT.test(t) ? " acc" : ""}` : ""} ${cls}" style="font-size:${pt}pt">${esc(enGraphie(t, e))}</span>`;

// Une ligne d'écriture en SVG, avec ses lignes guides. ton : "modele" (foncé), "repasser" (gris clair), "vide" (lignes seules).
// La zone contient les hampes, les accents des capitales et les jambages ; guides cursive à 1, 2 et 3 corps (comme le Seyès).
// textes : tous les textes qui partagent ces lignes (même hauteur de zone pour le modèle, les lignes à repasser et les vides).
export function ligneSVG(texte, e, { corps, xr, ton = "modele", W = 182, esc, maj, textes = [texte] }) {
  const caps = e === "capitales", z = zoneLigne(e, xr, textes, maj);
  const haut = corps * z.haut, bas = corps * z.bas, H = haut + bas;
  let s = `<svg class="mt-ligne" viewBox="0 0 ${W} ${H.toFixed(2)}" width="${W}mm" height="${H.toFixed(2)}mm">`;
  const y0 = haut, ligne = (y, c, w, d = "") => `<line x1="0" x2="${W}" y1="${y.toFixed(2)}" y2="${y.toFixed(2)}" stroke="${c}" stroke-width="${w}"${d}/>`;
  s += ligne(y0, "#7b8fd6", 0.35) + ligne(y0 - corps, "#c9d3f2", 0.25);
  if (!caps) s += ligne(y0 - corps * 2, "#e3e8f7", 0.2, ' stroke-dasharray="1 1"');
  if (e === "cursive") s += ligne(y0 - corps * 3, "#e3e8f7", 0.2, ' stroke-dasharray="1 1"');
  if (ton !== "vide" && texte) {
    const fill = ton === "modele" ? "#2b2b55" : "#c3c7de";
    const fs = taillePolice(e, corps, xr), t = enGraphie(texte, e);
    s += `<text x="4" y="${y0.toFixed(2)}" font-family="${policeDe(e, maj)}" font-size="${fs.toFixed(2)}" fill="${fill}"${caps ? ' letter-spacing="1.5"' : ""}>${esc(t)}</text>`;
  }
  return s + "</svg>";
}
// Corps maximal pour qu'un texte tienne sur une ligne de largeur W (départ à 4 mm, marge de 4 mm à droite).
export function corpsPourLargeur(texte, e, W, xr, maj) {
  const t = enGraphie(texte, e), place = W - 8 - (e === "capitales" ? 1.5 * [...t].length : 0);
  return (Math.max(10, place) / Math.max(0.1, largeurEm(t, e, maj))) * xDe(e, xr);
}
// Hauteur d'une ligne d'écriture de ligneSVG, en multiples du corps.
export const hauteurLigne = (e, xr) => { const z = zoneLigne(e, xr); return z.haut + z.bas; };
// Prénom en capitales dans des cases (une lettre par case) ; vide = cases à remplir. Les cases rétrécissent si le prénom est long.
function casesSVG(texte, { corps, ton = "modele", esc, W = 182 }) {
  const lettres = [...enGraphie(texte, "capitales")].filter((c) => c.trim());
  const gap = 1.2, c = Math.min(corps * 1.5, (W - 1) / Math.max(1, lettres.length) - gap), larg = lettres.length * (c + gap), H = c + 1;
  const capH = c * 0.6, fs = capH / METRIQUE.capitales.x; // capitale = 60 % de la case : l'accent tient dedans
  let s = `<svg class="mt-ligne" viewBox="0 0 ${larg.toFixed(2)} ${H.toFixed(2)}" width="${larg.toFixed(2)}mm" height="${H.toFixed(2)}mm">`;
  lettres.forEach((l, i) => {
    const x = i * (c + gap), h = LETTRE_ACCENT.test(l) ? capH * 1.39 : capH; // hauteur réelle du tracé, centrée dans la case
    s += `<rect x="${(x + 0.3).toFixed(2)}" y="0.3" width="${c.toFixed(2)}" height="${c.toFixed(2)}" rx="1.5" fill="#fff" stroke="#9aa3c9" stroke-width="0.4"/>`;
    if (ton !== "vide") s += `<text x="${(x + 0.3 + c / 2).toFixed(2)}" y="${(0.3 + c / 2 + h / 2).toFixed(2)}" text-anchor="middle" font-family="${POLICE.capitales}" font-weight="700" font-size="${fs.toFixed(2)}" fill="${ton === "modele" ? "#2b2b55" : "#c3c7de"}">${esc(l)}</text>`;
  });
  return s + "</svg>";
}

// ---------- Petits dessins (formes, dé) ----------
const COULEURS = { rouge: "#e53935", bleu: "#1e63d6", jaune: "#ffd23f", vert: "#2e9d4a", orange: "#ff8a1f", violet: "#8e44ad", rose: "#ff8fc7", marron: "#8d5a2b", noir: "#222222", blanc: "#ffffff", gris: "#9aa0a6" };
const FORMES = { rond: "Rond", carre: "Carré", triangle: "Triangle", rectangle: "Rectangle", etoile: "Étoile", coeur: "Cœur" };
// Forme centrée en (cx, cy), de taille t (mm). fill "none" = à colorier.
function forme(k, cx, cy, t, fill = "none", stroke = "#3b3355", sw = 0.6) {
  const r = t / 2, a = `fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"`;
  if (k === "rond") return `<circle cx="${cx}" cy="${cy}" r="${r}" ${a}/>`;
  if (k === "carre") return `<rect x="${cx - r * 0.88}" y="${cy - r * 0.88}" width="${r * 1.76}" height="${r * 1.76}" ${a}/>`;
  if (k === "rectangle") return `<rect x="${cx - r}" y="${cy - r * 0.55}" width="${r * 2}" height="${r * 1.1}" ${a}/>`;
  if (k === "triangle") return `<polygon points="${cx},${cy - r} ${cx + r * 1.05},${cy + r * 0.8} ${cx - r * 1.05},${cy + r * 0.8}" ${a}/>`;
  if (k === "etoile") return `<polygon points="${Array.from({ length: 10 }, (_, i) => { const an = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r; return `${(cx + rr * Math.cos(an)).toFixed(2)},${(cy + rr * Math.sin(an)).toFixed(2)}`; }).join(" ")}" ${a}/>`;
  if (k === "coeur") return `<path d="M${cx},${cy + r * 0.85} C${cx - r * 1.4},${cy - r * 0.1} ${cx - r * 0.75},${cy - r * 1.2} ${cx},${cy - r * 0.45} C${cx + r * 0.75},${cy - r * 1.2} ${cx + r * 1.4},${cy - r * 0.1} ${cx},${cy + r * 0.85} Z" ${a}/>`;
  return "";
}
// Constellation du dé (1 à 6) ; de 7 à 10 : deux dés (5 + le reste).
const PIPS = { 1: [[1, 1]], 2: [[0, 0], [2, 2]], 3: [[0, 0], [1, 1], [2, 2]], 4: [[0, 0], [2, 0], [0, 2], [2, 2]], 5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]], 6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]] };
function de(n, x, y, t) {
  const un = (k, dx) => {
    let s = `<rect x="${dx}" y="${y}" width="${t}" height="${t}" rx="${t * 0.18}" fill="#fff" stroke="#3b3355" stroke-width="0.5"/>`;
    for (const [i, j] of PIPS[k] ?? []) s += `<circle cx="${dx + t * (0.22 + i * 0.28)}" cy="${y + t * (0.22 + j * 0.28)}" r="${t * 0.09}" fill="#3b3355"/>`;
    return s;
  };
  if (n <= 6) return n > 0 ? un(n, x) : `<rect x="${x}" y="${y}" width="${t}" height="${t}" rx="${t * 0.18}" fill="#fff" stroke="#3b3355" stroke-width="0.5"/>`;
  return un(5, x) + un(n - 5, x + t * 1.12);
}
const largeurDe = (n, t) => (n > 6 ? t * 2.12 : t);
// Ronds rangés par 5 (comme une boîte de 10), pour les collections organisées.
function ronds(n, x, y, t, plein = true) {
  let s = "";
  for (let i = 0; i < n; i++) s += `<circle cx="${x + (i % 5) * t * 1.15 + t / 2}" cy="${y + Math.floor(i / 5) * t * 1.15 + t / 2}" r="${t * 0.42}" fill="${plein ? "#3b3355" : "none"}" stroke="#3b3355" stroke-width="0.5"/>`;
  return s;
}
const MOTS_NOMBRES = ["zéro", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix", "onze", "douze", "treize", "quatorze", "quinze", "seize", "dix-sept", "dix-huit", "dix-neuf", "vingt"];

// Petits objets à compter : illustrations de l'imagier.
const OBJETS = { pommes: "food-apple", fraises: "food-strawberry", ballons: "toys-ball", poissons: "animals-fish", etoiles: "christmas-star", voitures: "transport-car", papillons: "animals-butterfly", oursons: "toys-teddy-bear", cadeaux: "christmas-present", citrouilles: "halloween-pumpkin" };
const NOM_OBJETS = { pommes: "Pommes", fraises: "Fraises", ballons: "Ballons", poissons: "Poissons", etoiles: "Étoiles", voitures: "Voitures", papillons: "Papillons", oursons: "Oursons", cadeaux: "Cadeaux", citrouilles: "Citrouilles" };
const imgObjet = (k) => `img/anglais/ia/${OBJETS[k] ?? OBJETS.pommes}.webp`;
const imgSVG = (src, x, y, t) => `<image href="${src}" x="${x}" y="${y}" width="${t}" height="${t}" preserveAspectRatio="xMidYMid meet"/>`;
// n positions sans chevauchement dans un cadre w × h (cases de taille t), rangées ou en vrac.
function positions(n, w, h, t, vrac, rnd) {
  const cols = Math.max(1, Math.floor(w / (t * 1.1))), rows = Math.max(1, Math.floor(h / (t * 1.1)));
  if (!vrac) {
    const parLigne = n <= 5 ? n : Math.ceil(n / 2), out = [];
    const lw = parLigne * t * 1.1, nl = Math.ceil(n / parLigne), lh = nl * t * 1.1;
    for (let i = 0; i < n; i++) out.push([(w - lw) / 2 + (i % parLigne) * t * 1.1, (h - lh) / 2 + Math.floor(i / parLigne) * t * 1.1]);
    return out;
  }
  const cells = melange(Array.from({ length: cols * rows }, (_, i) => i), rnd).slice(0, n);
  const cw = w / cols, ch = h / rows;
  return cells.map((c) => [(c % cols) * cw + (cw - t) * rnd(), Math.floor(c / cols) * ch + (ch - t) * rnd()]);
}
const plage = (v) => ({ "3": [1, 3], "5": [1, 5], "6": [1, 6], "10": [1, 10] }[v] ?? [1, 5]);

// Représentation d'un nombre (chiffre, dé, les deux) dans un carré de t mm en (x, y).
export function nombreSVG(n, rep, x, y, t) {
  const chiffre = (cx, cy, fs) => `<text x="${cx}" y="${cy}" text-anchor="middle" dominant-baseline="central" font-family="${POLICE.script}" font-weight="700" font-size="${fs}" fill="#2b2b55">${n}</text>`;
  if (rep === "de") { const d = Math.min(t, t * 2 / largeurDe(n, 1) * 0.5) * 0.9; return de(n, x + (t - largeurDe(n, d)) / 2, y + (t - d) / 2, d); }
  if (rep === "les2") { const d = t * 0.42; return chiffre(x + t / 2, y + t * 0.28, t * 0.5) + de(n, x + (t - largeurDe(n, d)) / 2, y + t * 0.55, d); }
  return chiffre(x + t / 2, y + t / 2, t * 0.8);
}

// ---------- Thèmes de l'imagier ----------
const optsThemes = Object.entries(IMAGIER).map(([k, v]) => [k, v.nom]);
const theme = (p) => IMAGIER[p.theme] ?? IMAGIER.animaux;
const changeTheme = (p, k) => {
  if (!IMAGIER[p.theme]) p.theme = "animaux";
  const ws = theme(p).items.map((x) => x.mot);
  if (k === "theme" || !Array.isArray(p.mots) || !p.mots.some((m) => ws.includes(m))) { p.mots = ws.slice(0, 12); return true; }
  if (!k) p.mots = p.mots.filter((m) => ws.includes(m));
  return false;
};
const motAffiche = (mot, p) => (p.determinant ? mot : sansDeterminant(mot));
const imgHTML = (it, esc) => `<img class="mt-img" src="${it.img}" alt="${esc(it.mot)}" decoding="async" draggable="false">`;

export const GEN_MAT = [
  // ---------- Mon prénom ----------
  {
    id: "prenom", nom: "Mon prénom", couleur: "#ffd0dc", cat: "francais", niveaux: MAT_CP, cursive: true, aleatoire: false,
    desc: "Le prénom de chaque élève : modèle, à repasser, à écrire", motsCles: "maternelle écrire prénom capitales cursive lettres mobiles",
    change: (p, k) => k === "mobiles", // affiche ou masque le choix ordre / mélange
    params: [
      { key: "source", label: "Prénoms", type: "seg", options: [["classe", "Mes élèves"], ["liste", "Liste ci-dessous"]], def: "classe" },
      { key: "liste", label: "Liste (un prénom par ligne)", type: "textarea", def: "" },
      { key: "ecriture", label: "Écriture", type: "seg", options: ECRITURES, def: "capitales" },
      { ...MAJ, si: (p) => p.ecriture === "cursive" },
      { key: "repasser", label: "Lignes à repasser", type: "seg", options: [["0", "0"], ["1", "1"], ["2", "2"], ["3", "3"]], def: "2" },
      { key: "ecrire", label: "Lignes pour écrire seul", type: "seg", options: [["0", "0"], ["1", "1"], ["2", "2"], ["3", "3"]], def: "2" },
      { key: "cases", label: "Capitales : une case par lettre", type: "toggle", def: true },
      { key: "mobiles", label: "Lettres à découper pour reconstituer le prénom", type: "toggle", def: false },
      { key: "mobOrdre", label: "Lettres à découper", type: "seg", options: [["melange", "Mélangées"], ["ordre", "Dans l'ordre"]], def: "melange", si: (p) => p.mobiles },
      { key: "parPage", label: "Élèves par page", type: "seg", options: [["1", "1 (très grand)"], ["2", "2"], ["3", "3"]], def: "2" },
    ],
    render(p, { esc, eleves, xRatio }) {
      const noms = p.source === "classe" ? eleves.map((e) => e.prenom) : lignes(p.liste);
      if (!noms.length) return [page(`<div class="ws-empty">Aucun prénom. Ajoute tes élèves dans « Mes élèves » ou choisis « Liste ci-dessous ».</div>`)];
      const e = p.ecriture, n = +p.parPage, cases = e === "capitales" && p.cases;
      const nbL = 1 + +p.repasser + +p.ecrire;
      // Largeur utile du cadre : 182 mm de page moins le padding (2 × 4 mm) et la bordure.
      const W = 172;
      // Lettres à découper : cases de 15 à 17 mm de large, sur une ou plusieurs rangées.
      const rangeesMobiles = (nom) => Math.ceil([...enGraphie(nom, e)].filter((c) => c.trim()).length / Math.floor(W / 17.5));
      const mobMax = p.mobiles ? Math.max(...noms.map(rangeesMobiles)) : 0;
      // Hauteur d'un cadre : page utile 273 mm, écart 4 mm, en-tête, bordure et padding 15,5 mm, rangées de lettres 17,3 mm + 2 mm.
      const hauteurBloc = (273 - 4 * (n - 1)) / n - (mobMax ? mobMax * 17.3 + 2 : 0) - 15.5;
      const maj = p.maj, z = zoneLigne(e, xRatio, noms, maj), facteur = cases ? 1.5 : z.haut + z.bas;
      const place = hauteurBloc - 1.5 * (nbL - 1) - (cases ? nbL + 1.5 : 0);
      const corpsMax = Math.max(1.5, Math.min(e === "capitales" ? 26 : 13, place / (nbL * facteur)));
      const bloc = (nom) => {
        // Prénom long : on réduit le corps de ce prénom pour qu'il tienne en largeur (les cases rétrécissent d'elles-mêmes).
        const corps = cases ? corpsMax : Math.min(corpsMax, corpsPourLargeur(nom, e, W, xRatio, maj));
        const L = (ton) => (cases ? casesSVG(nom, { corps, ton, esc, W }) : ligneSVG(nom, e, { corps, xr: xRatio, ton, esc, W, maj, textes: [nom] }));
        const rows = [L("modele"), ...Array.from({ length: +p.repasser }, () => L("repasser")), ...Array.from({ length: +p.ecrire }, () => L("vide"))];
        const mob = p.mobiles ? `<div class="mt-mobiles${e === "cursive" ? " cursive" : ""}">${(p.mobOrdre === "ordre" ? (a) => a : (a) => melangeVrai(a, seedRnd(nom)))([...enGraphie(nom, e)].filter((c) => c.trim())).map((l) => `<span>${txt(l, e, e === "cursive" ? 16 : 26, esc, "", maj)}</span>`).join("")}</div>` : "";
        return `<div class="mt-prenom n${n}"><div class="mt-prenom-tete"><b>${esc(nom)}</b><span>Écriture ${NOM_ECR[e]}</span></div><div class="mt-rows">${rows.join("")}</div>${mob}</div>`;
      };
      const pages = [];
      for (let i = 0; i < noms.length; i += n) pages.push(page(`<div class="mt-prenoms">${noms.slice(i, i + n).map(bloc).join("")}</div>`, "prenoms"));
      return pages;
    },
  },
  // ---------- Étiquettes de mots ----------
  {
    id: "etiquettes-mots", nom: "Étiquettes de mots", couleur: "#ffe3a3", cat: "francais", niveaux: MAT_CP, cursive: true, aleatoire: true,
    desc: "Jours, mois, couleurs, titres d'albums ; phrases à reconstituer", motsCles: "maternelle étiquettes jours semaine mois saisons couleurs titre album phrase reconstituer",
    params: [
      { key: "liste", label: "Mots", type: "seg", options: [["jours", "Jours"], ["mois", "Mois"], ["saisons", "Saisons"], ["couleurs", "Couleurs"], ["libre", "Mes mots"]], def: "jours" },
      { key: "texte", label: "Mes mots : un mot, un titre ou une phrase par ligne", type: "textarea", def: "Roule galette\nLa moufle\nPetit ours brun" },
      { key: "ecritures", label: "Écritures sur chaque étiquette", type: "multi", options: ECRITURES, def: ["capitales", "script", "cursive"] },
      { ...MAJ, si: (p) => (p.ecritures ?? []).includes("cursive") },
      { key: "mode", label: "Présentation", type: "seg", options: [["etiquettes", "Étiquettes"], ["reconstituer", "Modèle et cases à découper"]], def: "etiquettes" },
      { key: "decoupe", label: "Une case par", type: "seg", options: [["mots", "Mot entier"], ["lettres", "Lettre"]], def: "mots", si: (p) => p.mode === "reconstituer" },
      { key: "ordre", label: "Cases à découper", type: "seg", options: [["melange", "Mélangées"], ["ordre", "Dans l'ordre"]], def: "melange", si: (p) => p.mode === "reconstituer" },
      { key: "taille", label: "Taille", type: "seg", options: [["1", "Bandes (1 par ligne)"], ["2", "Grandes (2 par ligne)"], ["3", "Petites (3 par ligne)"]], def: "2", si: (p) => p.mode !== "reconstituer" },
    ],
    render(p, { esc, rnd }) {
      const PRESETS = { jours: "lundi\nmardi\nmercredi\njeudi\nvendredi\nsamedi\ndimanche", mois: "janvier\nfévrier\nmars\navril\nmai\njuin\njuillet\naoût\nseptembre\noctobre\nnovembre\ndécembre", saisons: "le printemps\nl'été\nl'automne\nl'hiver", couleurs: "rouge\nbleu\njaune\nvert\norange\nviolet\nrose\nmarron\nnoir\nblanc\ngris" };
      const mots = lignes(p.liste === "libre" ? p.texte : PRESETS[p.liste]);
      const ecr = ECRITURES.map(([k]) => k).filter((k) => (p.ecritures ?? []).includes(k));
      if (!mots.length || !ecr.length) return [page(`<div class="ws-empty">${mots.length ? "Choisis au moins une écriture." : "Écris tes mots dans « Mes mots », un par ligne."}</div>`)];
      const pal = ["#ffb3c1", "#ffd6a5", "#fdffb6", "#caffbf", "#9bf6ff", "#bdb2ff", "#ffc6ff"];
      const pages = [];
      if (p.mode === "reconstituer") {
        // Pour chaque titre ou phrase : le modèle, une bande pour coller, puis les cases à découper (première écriture choisie).
        // Une case par mot entier (reformer une phrase) ou une case par lettre (reformer un mot) ; dans l'ordre ou mélangées.
        // Largeur utile d'un bloc : 182 mm de page moins padding et bordure du bloc (≈ 9 mm). Rien ne doit dépasser.
        const e = ecr[0], W = 172, lettres = p.decoupe === "lettres", ordre = p.ordre === "ordre", mm = 25.4 / 72;
        const largeur = (t, pt) => (largeurEm(enGraphie(t, e), e, p.maj) + (e === "capitales" ? 0.04 * [...t].length : 0)) * pt * mm; // + interlettrage des capitales (CSS)
        // Lettres : l'apostrophe reste collée à la lettre qui la précède (l', j'), les espaces séparent les mots.
        const decoupeLettres = (w) => w.match(/[^\s'’]['’]?|['’]/gu) ?? [];
        const ptL = e === "cursive" ? 18 : 26, caseL = 15.3, hautL = e === "cursive" ? 17 : 15;
        const blocs = mots.map((m) => {
          const ws = m.split(/\s+/).filter(Boolean);
          // Corps : la phrase sur une ligne si possible ; une longue phrase garde au moins 18 pt et passe à la ligne.
          const pt = Math.max(18, Math.min(34, (W - 2) / Math.max(0.1, largeur(m, 1))));
          let cases, colle;
          if (lettres) {
            const groupes = ordre ? ws.map(decoupeLettres) : [melangeVrai(ws.flatMap(decoupeLettres), rnd)];
            cases = groupes.map((g) => `<div class="mt-recon-mots lettres${e === "cursive" ? " cursive" : ""}">${g.map((l) => `<span>${txt(l, e, ptL, esc, "", p.maj)}</span>`).join("")}</div>`).join("");
            const n = ws.reduce((a, w) => a + decoupeLettres(w).length, 0) + ws.length - 1;
            colle = Math.ceil((n * caseL) / W) * (hautL + 1);
          } else {
            // Un mot entier par case ; un mot trop long pour la largeur réduit son corps.
            const ptW = (w) => Math.min(pt, (W - 10) / Math.max(0.1, largeur(w, 1)));
            const ordreMots = ordre ? ws : melangeVrai(ws, rnd);
            cases = `<div class="mt-recon-mots">${ordreMots.map((w) => `<span>${txt(w, e, ptW(w), esc, "", p.maj)}</span>`).join("")}</div>`;
            const total = ws.reduce((a, w) => a + largeur(w, ptW(w)) + 8.6, 0);
            colle = Math.ceil(total / W) * (pt * mm * (e === "cursive" ? 1.6 : 1.15) + 5);
          }
          return `<div class="mt-recon"><div class="mt-recon-modele">${txt(m, e, pt, esc, "", p.maj)}</div><div class="mt-recon-colle" style="height:${Math.max(16, colle).toFixed(1)}mm"></div><div class="mt-recon-cases">${cases}</div></div>`;
        });
        const consigne = lettres ? "Découpe les lettres et colle-les dans l'ordre, sous le modèle." : "Découpe les mots et colle-les dans l'ordre, sous le modèle.";
        return paginer(blocs, { cls: "mat", debut: entete({ titre: "Je reconstitue", consigne }, esc), suite: "" });
      }
      const cols = +p.taille, haut = { 1: 34, 2: 40, 3: 32 }[cols] * (0.55 + 0.25 * ecr.length) / 1.3;
      const per = cols * Math.max(1, Math.floor(273 / (haut + 4)));
      const pt = { 1: 30, 2: 24, 3: 17 }[cols] * (ecr.length > 2 ? 0.85 : 1);
      for (let i = 0; i < mots.length; i += per) {
        pages.push(page(`<div class="mt-etiq cols${cols}">${mots.slice(i, i + per).map((m, k) => {
          const coul = p.liste === "couleurs" ? COULEURS[m] : null;
          return `<div class="mt-etiq-c" style="--lc:${coul ? (m === "blanc" ? "#d6d6dc" : coul) : pal[(i + k) % pal.length]};min-height:${haut}mm">${coul ? `<span class="mt-pastille" style="background:${coul}"></span>` : ""}<div>${ecr.map((e) => `<div>${txt(m, e, e === "cursive" ? pt * 0.95 : pt, esc, "", p.maj)}</div>`).join("")}</div></div>`;
        }).join("")}</div>`, "etiquettes"));
      }
      return pages;
    },
  },
  // ---------- Alphabet ----------
  {
    id: "alphabet", nom: "Alphabet", couleur: "#d7ccff", cat: "francais", niveaux: MAT_CP, cursive: true, aleatoire: false,
    desc: "Cartes lettres et frise de table dans les trois écritures", motsCles: "maternelle lettres alphabet abécédaire capitales script cursive frise",
    params: [
      { key: "format", label: "Format", type: "seg", options: [["cartes", "Cartes lettres"], ["frise", "Frise de table"], ["tableau", "Tableau des trois écritures"]], def: "cartes" },
      { key: "ecritures", label: "Écritures", type: "multi", options: ECRITURES, def: ["capitales", "script", "cursive"] },
      { key: "lettres", label: "Lettres", type: "seg", options: [["toutes", "Toutes"], ["voyelles", "Voyelles"], ["choix", "Mes lettres"]], def: "toutes" },
      { key: "choix", label: "Mes lettres (ex. : LEA, ou les lettres d'un prénom)", type: "text", def: "" },
      { key: "taille", label: "Cartes par page", type: "seg", options: [["4", "4"], ["9", "9"], ["16", "16"]], def: "9" },
      { key: "coupe", label: "Pointillés pour découper", type: "toggle", def: true },
    ],
    render(p, { esc }) {
      const ALPHA = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
      const sansAcc = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase();
      let L = p.lettres === "voyelles" ? ["A", "E", "I", "O", "U", "Y"] : p.lettres === "choix" ? [...new Set([...sansAcc(p.choix)].filter((c) => ALPHA.includes(c)))] : ALPHA;
      const ecr = ECRITURES.map(([k]) => k).filter((k) => (p.ecritures ?? []).includes(k));
      if (!L.length || !ecr.length) return [page(`<div class="ws-empty">${L.length ? "Choisis au moins une écriture." : "Écris les lettres voulues dans « Mes lettres »."}</div>`)];
      const forme = (l, e) => (e === "capitales" ? l : l.toLowerCase());
      if (p.format === "tableau") {
        const per = 13, pages = [];
        for (let i = 0; i < L.length; i += per) pages.push(page(`<h1 class="ws-title">L'alphabet</h1><table class="mt-alpha-t"><thead><tr>${ecr.map((e) => `<th>${NOM_ECR[e]}</th>`).join("")}</tr></thead><tbody>${L.slice(i, i + per).map((l) => `<tr>${ecr.map((e) => `<td>${txt(forme(l, e), e, e === "cursive" ? 18 : 30, esc)}</td>`).join("")}</tr>`).join("")}</tbody></table>`));
        return pages;
      }
      if (p.format === "frise") {
        // Bandes de 9 lettres à coller bout à bout sur la table.
        const bandes = [];
        for (let i = 0; i < L.length; i += 9) bandes.push(L.slice(i, i + 9));
        const pages = [];
        for (let i = 0; i < bandes.length; i += 4) pages.push(page(`<p class="mt-note">Découpe les bandes et colle-les bout à bout.</p>${bandes.slice(i, i + 4).map((b) => `<div class="mt-frise">${b.map((l) => `<div>${ecr.map((e) => txt(forme(l, e), e, e === "cursive" ? 20 : e === "capitales" ? 26 : 22, esc)).join("")}</div>`).join("")}</div>`).join("")}`));
        return pages;
      }
      // Taille de lettre d'après la place sur la carte (1 pt ≈ 0,35 mm).
      const n = +p.taille, side = Math.sqrt(n), hLigne = Math.min((273 / side) * 0.85 / ecr.length, (182 / side) * 0.8), pt = hLigne * 2.1;
      const pages = [];
      for (let i = 0; i < L.length; i += n) {
        pages.push(page(`<div class="mt-grille ${p.coupe ? "coupe" : ""}" style="--c:${side};--r:${side}">${L.slice(i, i + n).map((l) => `<div class="mt-carte">${ecr.map((e) => txt(forme(l, e), e, e === "cursive" ? pt * 0.72 : pt, esc)).join("")}</div>`).join("")}</div>`, "cartes"));
      }
      return pages;
    },
  },
  // ---------- Imagier, loto, memory ----------
  {
    id: "imagier", nom: "Imagier", couleur: "#c9ecd4", cat: "francais", niveaux: MAT_CP, cursive: true, aleatoire: true,
    desc: "Cartes images et mots, loto et memory par thème", motsCles: "maternelle vocabulaire imagier loto memory images mots animaux",
    params: [
      { key: "theme", label: "Thème", type: "select", options: optsThemes, def: "animaux" },
      { key: "mots", label: "Mots", type: "multi", options: (p) => theme(p).items.map((x) => [x.mot, sansDeterminant(x.mot)]), def: [], toutRien: true },
      { key: "format", label: "Format", type: "seg", options: [["imagier", "Imagier"], ["loto", "Loto"], ["memory", "Memory"]], def: "imagier" },
      { key: "ecriture", label: "Le mot", type: "seg", options: [...ECRITURES, ["sans", "Sans le mot"]], def: "capitales" },
      { key: "determinant", label: "Avec le déterminant (le, la, l'…)", type: "toggle", def: true },
      { key: "taille", label: "Imagier et memory : cartes par page", type: "seg", options: [["4", "4"], ["6", "6"], ["9", "9"], ["12", "12"]], def: "6" },
      { key: "planches", label: "Loto : planches", type: "seg", options: [["4", "4"], ["6", "6"], ["8", "8"]], def: "4" },
      { key: "cases", label: "Loto : images par planche", type: "seg", options: [["4", "4"], ["6", "6"], ["9", "9"]], def: "6" },
      { key: "paires", label: "Memory", type: "seg", options: [["images", "Deux images pareilles"], ["mot", "Une image et son mot"]], def: "images" },
      { key: "coupe", label: "Pointillés pour découper", type: "toggle", def: true },
    ],
    change: changeTheme,
    render(p, { esc, rnd }) {
      const its = theme(p).items.filter((x) => p.mots.includes(x.mot));
      if (!its.length) return [page(`<div class="ws-empty">Aucun mot choisi. Touche les mots à imprimer, ou « Tous ».</div>`)];
      const avecMot = p.ecriture !== "sans";
      const dims = { 4: [2, 2], 6: [2, 3], 9: [3, 3], 12: [3, 4] };
      const ptMot = { 4: 26, 6: 22, 9: 16, 12: 14 };
      const carte = (it, n, quoi = "les2") => `<div class="mt-carte ${quoi === "mot" ? "" : "img"}">${quoi !== "mot" ? `<div class="mt-img-box">${imgHTML(it, esc)}</div>` : ""}${(quoi === "mot" || (quoi === "les2" && avecMot)) ? `<div class="mt-mot">${txt(motAffiche(it.mot, p), p.ecriture === "sans" ? "capitales" : p.ecriture, quoi === "mot" ? ptMot[n] * 1.3 : ptMot[n], esc)}</div>` : ""}</div>`;
      const grilles = (cartes, n, cls = "") => {
        const [c, r] = dims[n], pages = [];
        for (let i = 0; i < cartes.length; i += n) pages.push(page(`<div class="mt-grille ${p.coupe ? "coupe" : ""} ${cls}" style="--c:${c};--r:${r}">${cartes.slice(i, i + n).join("")}</div>`, "cartes"));
        return pages;
      };
      if (p.format === "memory") {
        const n = +p.taille;
        const cartes = its.flatMap((it) => [carte(it, n, "image"), carte(it, n, p.paires === "mot" ? "mot" : "image")]);
        return grilles(cartes, n);
      }
      if (p.format === "loto") {
        const k = +p.cases, [c, r] = { 4: [2, 2], 6: [3, 2], 9: [3, 3] }[k], nb = +p.planches;
        if (its.length < k) return [page(`<div class="ws-empty">Il faut au moins ${k} mots pour des planches de ${k} images (${its.length} choisis).</div>`)];
        const planches = Array.from({ length: nb }, (_, i) => melange(its, rnd).slice(0, k));
        const pages = [];
        for (let i = 0; i < nb; i += 2) {
          pages.push(page(planches.slice(i, i + 2).map((pl, j) => `<div class="mt-loto"><div class="mt-loto-tete">Planche ${i + j + 1}</div><div class="mt-loto-g" style="--c:${c};--r:${r}">${pl.map((it) => `<div>${imgHTML(it, esc)}${avecMot ? `<span>${txt(motAffiche(it.mot, p), p.ecriture, k > 6 ? 13 : 16, esc)}</span>` : ""}</div>`).join("")}</div></div>`).join(""), "loto"));
        }
        // Cartes à tirer : chaque mot une fois.
        return [...pages, ...grilles(its.map((it) => carte(it, 12)), 12)];
      }
      return grilles(its.map((it) => carte(it, +p.taille)), +p.taille);
    },
  },
  // ---------- Compter ----------
  {
    id: "compter", nom: "Compter", couleur: "#cfe6ff", cat: "maths", niveaux: MAT, aleatoire: true,
    desc: "Colorier, entourer, écrire ou relier selon la quantité", motsCles: "maternelle nombres quantités dénombrer collections dé constellation",
    params: [
      { key: "exercice", label: "Exercice", type: "seg", options: [["colorier", "Colorie autant que le nombre"], ["entourer", "Compte et entoure le bon nombre"], ["ecrire", "Compte et écris"], ["relier", "Relie au bon nombre"]], def: "colorier" },
      { key: "plage", label: "Nombres", type: "seg", options: [["3", "1 à 3"], ["5", "1 à 5"], ["6", "1 à 6"], ["10", "1 à 10"]], def: "5" },
      { key: "rep", label: "Le nombre est donné", type: "seg", options: [["chiffre", "En chiffre"], ["de", "Avec le dé"], ["les2", "Les deux"]], def: "les2" },
      { key: "objets", label: "Objets à compter", type: "select", options: Object.entries(NOM_OBJETS), def: "pommes" },
      { key: "colorier", label: "À colorier", type: "select", options: [["rond", "Ronds"], ["etoile", "Étoiles"], ["coeur", "Cœurs"], ["carre", "Carrés"]], def: "rond" },
      { key: "vrac", label: "Objets en vrac (sinon rangés)", type: "toggle", def: false },
      { key: "n", label: "Lignes", type: "seg", options: [["4", "4"], ["5", "5"], ["6", "6"]], def: "5" },
    ],
    render(p, { esc, rnd }) {
      const [a, b] = plage(p.plage), n = +p.n, W = 182;
      const tirage = () => { const l = []; for (let i = 0; i < n; i++) { let x; do x = ri(rnd, a, b); while (b - a >= n && l.includes(x)); l.push(x); } return l; };
      const nbs = tirage(), hRow = Math.min(44, 225 / n), src = imgObjet(p.objets);
      const titres = { colorier: ["Je colorie", "Colorie autant de formes que le nombre."], entourer: ["Je compte", "Compte les objets et entoure le bon nombre."], ecrire: ["Je compte", "Compte les objets et écris le nombre dans la case."], relier: ["Je relie", "Relie chaque collection au bon nombre."] };
      const [titre, consigne] = titres[p.exercice];
      let svg = "";
      if (p.exercice === "relier") {
        const H = n * hRow, ordre = melange(nbs, rnd);
        svg = `<svg viewBox="0 0 ${W} ${H}" width="${W}mm" height="${H}mm">`;
        nbs.forEach((k, i) => {
          const y = i * hRow + 2, t = Math.min(16, (hRow - 6) / (k > 5 ? 2.3 : 1.25));
          svg += `<rect x="0" y="${y}" width="84" height="${hRow - 4}" rx="3" fill="none" stroke="#e0dcef" stroke-width="0.4"/>`;
          positions(k, 78, hRow - 6, t, p.vrac, rnd).forEach(([x, yy]) => { svg += imgSVG(src, 3 + x, y + 1 + yy, t); });
          svg += `<circle cx="89" cy="${y + (hRow - 4) / 2}" r="1.6" fill="#3b3355"/>`;
          const m = ordre[i], s = hRow - 6, x0 = W - s - 0.5;
          svg += `<circle cx="${x0 - 6}" cy="${y + (hRow - 4) / 2}" r="1.6" fill="#3b3355"/><rect x="${x0}" y="${y + 1}" width="${s}" height="${s}" rx="3" fill="none" stroke="#e0dcef" stroke-width="0.4"/>${nombreSVG(m, p.rep, x0, y + 1, s)}`;
        });
        svg += "</svg>";
      } else {
        const H = n * hRow;
        svg = `<svg viewBox="0 0 ${W} ${H}" width="${W}mm" height="${H}mm">`;
        nbs.forEach((k, i) => {
          const y = i * hRow + 1.5, h = hRow - 3;
          svg += `<rect x="0" y="${y}" width="${W}" height="${h}" rx="3" fill="none" stroke="#e0dcef" stroke-width="0.4"/>`;
          if (p.exercice === "colorier") {
            svg += nombreSVG(k, p.rep, 3, y + 2, h - 4);
            svg += `<line x1="${h + 2}" x2="${h + 2}" y1="${y + 3}" y2="${y + h - 3}" stroke="#e0dcef" stroke-width="0.4"/>`;
            const tot = b, zone = W - h - 8, t = Math.min(h * 0.7, (zone / tot) * 0.82);
            for (let j = 0; j < tot; j++) svg += forme(p.colorier, h + 6 + (zone / tot) * (j + 0.5), y + h / 2, t);
          } else {
            const zone = p.exercice === "entourer" ? 104 : 140, t = Math.min(k > 5 ? h * 0.43 : h * 0.7, 18);
            positions(k, zone - 6, h - 4, t, p.vrac, rnd).forEach(([x, yy]) => { svg += imgSVG(src, 3 + x, y + 2 + yy, t); });
            svg += `<line x1="${zone}" x2="${zone}" y1="${y + 3}" y2="${y + h - 3}" stroke="#e0dcef" stroke-width="0.4"/>`;
            if (p.exercice === "ecrire") svg += `<rect x="${zone + (W - zone - (h - 8)) / 2}" y="${y + 4}" width="${h - 8}" height="${h - 8}" rx="3" fill="#fff" stroke="#9aa3c9" stroke-width="0.6"/>`;
            else {
              // Trois propositions, dont la bonne.
              const props = new Set([k]); while (props.size < Math.min(3, b - a + 1)) props.add(ri(rnd, a, b));
              const s = Math.min(h - 6, (W - zone - 8) / 3 - 2);
              melange([...props], rnd).forEach((m, j) => { svg += nombreSVG(m, p.rep, zone + 4 + j * (s + 2), y + (h - s) / 2, s); });
            }
          }
        });
        svg += "</svg>";
      }
      return [page(entete({ titre, consigne }, esc) + svg)];
    },
  },
  // ---------- Cartes nombres et bande numérique ----------
  {
    id: "nombres-cartes", nom: "Cartes nombres", couleur: "#ffd7bf", cat: "maths", niveaux: MAT_CP, aleatoire: false,
    desc: "Chiffres, dés, collections, mots ; bande numérique de table", motsCles: "maternelle nombres cartes bande numérique dé constellation doigts affichage",
    params: [
      { key: "format", label: "Format", type: "seg", options: [["cartes", "Cartes"], ["bande", "Bande numérique"]], def: "cartes" },
      { key: "plage", label: "Nombres", type: "seg", options: [["5", "1 à 5"], ["6", "1 à 6"], ["10", "1 à 10"], ["0-10", "0 à 10"], ["20", "1 à 20"], ["31", "1 à 31"]], def: "10" },
      { key: "faces", label: "Cartes : représentations", type: "multi", options: [["chiffre", "Chiffre"], ["de", "Dé"], ["ronds", "Collection"], ["mot", "Mot"]], def: ["chiffre", "de", "ronds"] },
      { key: "dispo", label: "Cartes", type: "seg", options: [["ensemble", "Tout sur une carte (affichage)"], ["separees", "Une carte par représentation (jeux d'association)"]], def: "ensemble" },
      { key: "taille", label: "Cartes par page", type: "seg", options: [["4", "4"], ["6", "6"], ["9", "9"], ["12", "12"]], def: "6" },
      { key: "points", label: "Bande : collection sous chaque nombre", type: "toggle", def: true },
      { key: "coupe", label: "Pointillés pour découper", type: "toggle", def: true },
    ],
    render(p, { esc }) {
      const [a, b] = p.plage === "0-10" ? [0, 10] : [1, +p.plage];
      const nbs = Array.from({ length: b - a + 1 }, (_, i) => a + i);
      if (p.format === "bande") {
        // Bandes de 10 cases (15 mm) à coller bout à bout.
        const bandes = []; for (let i = 0; i < nbs.length; i += 10) bandes.push(nbs.slice(i, i + 10));
        const c = 17.6, h = p.points ? 30 : 20;
        const bande = (l) => `<svg class="mt-bande" viewBox="0 0 ${l.length * c + 0.6} ${h + 0.6}" width="${l.length * c + 0.6}mm" height="${h + 0.6}mm">${l.map((k, i) => `<rect x="${0.3 + i * c}" y="0.3" width="${c}" height="${h}" fill="${k % 2 ? "#fff" : "#f3f1fb"}" stroke="#3b3355" stroke-width="0.4"/><text x="${0.3 + i * c + c / 2}" y="${p.points ? 11 : 13}" text-anchor="middle" font-family="${POLICE.script}" font-weight="700" font-size="11" fill="#2b2b55">${k}</text>${p.points && k && k <= 10 ? ronds(k, 0.3 + i * c + 0.6, 16, 3.1) : ""}`).join("")}</svg>`;
        const pages = [];
        for (let i = 0; i < bandes.length; i += 6) pages.push(page(`<p class="mt-note">Bande numérique de ${a} à ${b}${bandes.length > 1 ? " : découpe les bandes et colle-les bout à bout" : ""}.</p><div class="mt-bandes">${bandes.slice(i, i + 6).map(bande).join("")}</div>`));
        if (p.points && b > 10) pages[0] = pages[0].replace("</p>", " Les collections sont dessinées jusqu'à 10.</p>");
        return pages;
      }
      const faces = ["chiffre", "de", "ronds", "mot"].filter((f) => (p.faces ?? []).includes(f));
      if (!faces.length) return [page(`<div class="ws-empty">Choisis au moins une représentation.</div>`)];
      const n = +p.taille, [cc, rr] = { 4: [2, 2], 6: [2, 3], 9: [3, 3], 12: [3, 4] }[n];
      const face = (k, f, t, seule) => {
        if (f === "chiffre") return `<div class="mt-n-chiffre" style="font-size:${seule ? t * 0.55 : t * 0.3}mm">${k}</div>`;
        if (f === "mot") return `<div class="mt-n-mot" style="font-size:${seule ? t * 0.16 : t * 0.1}mm">${MOTS_NOMBRES[k] ?? k}</div>`;
        if (f === "de") { if (k > 10) return ""; const d = seule ? t * 0.42 : t * 0.26, w = largeurDe(k, d); return `<svg viewBox="0 0 ${w + 1} ${d + 1}" width="${w + 1}mm" height="${d + 1}mm">${de(k, 0.5, 0.5, d)}</svg>`; }
        const tt = seule ? t * 0.13 : t * 0.085, rows = Math.ceil(Math.max(k, 1) / 5), w = tt * (Math.min(Math.max(k, 1), 5) * 1.15 - 0.15);
        return `<svg viewBox="0 0 ${w} ${tt * 1.15 * rows}" width="${w}mm" height="${tt * 1.15 * rows}mm">${ronds(k, 0, 0, tt)}</svg>`;
      };
      const t = 182 / cc;
      const cartes = p.dispo === "separees"
        ? faces.flatMap((f) => nbs.filter((k) => !(f === "de" && k > 10)).map((k) => `<div class="mt-carte n">${face(k, f, t, true)}</div>`))
        : nbs.map((k) => `<div class="mt-carte n">${faces.map((f) => face(k, f, t, false)).join("")}</div>`);
      const pages = [];
      for (let i = 0; i < cartes.length; i += n) pages.push(page(`<div class="mt-grille ${p.coupe ? "coupe" : ""}" style="--c:${cc};--r:${rr}">${cartes.slice(i, i + n).join("")}</div>`, "cartes"));
      return pages;
    },
  },
  // ---------- Motifs organisés (algorithmes) ----------
  {
    id: "motifs", nom: "Motifs organisés", couleur: "#ffd0dc", cat: "maths", niveaux: MAT_CP, aleatoire: true,
    desc: "Algorithmes à continuer : formes, couleurs, images", motsCles: "maternelle algorithmes suites motifs organisés rythmes formes couleurs",
    params: [
      { key: "types", label: "Rythmes", type: "multi", options: [["AB", "AB"], ["AAB", "AAB"], ["ABB", "ABB"], ["ABC", "ABC"], ["AABB", "AABB"]], def: ["AB", "AAB", "ABB"] },
      { key: "elements", label: "Éléments", type: "seg", options: [["couleurs", "Couleurs (une forme)"], ["formes", "Formes à colorier"], ["images", "Images"]], def: "couleurs" },
      { key: "suite", label: "L'élève", type: "seg", options: [["dessine", "Continue sur la fiche"], ["colle", "Découpe et colle (pièces en bas)"]], def: "dessine" },
      { key: "n", label: "Lignes", type: "seg", options: [["4", "4"], ["5", "5"], ["6", "6"]], def: "5" },
    ],
    render(p, { esc, rnd }) {
      const types = (p.types ?? []).length ? p.types : ["AB"], n = +p.n, W = 182, cases = 10;
      const colle = p.suite === "colle";
      const hRow = Math.min(30, (colle ? 150 : 215) / n), t = Math.min(hRow - 6, (W - 4) / cases - 3.2), pas = (W - 4) / cases;
      const coulKeys = ["rouge", "bleu", "jaune", "vert", "violet", "orange"], formeKeys = ["rond", "carre", "triangle", "etoile", "coeur"];
      const imgKeys = Object.keys(OBJETS);
      const dessin = (el, cx, cy) => p.elements === "couleurs" ? forme("rond", cx, cy, t, COULEURS[el]) : p.elements === "formes" ? forme(el, cx, cy, t) : imgSVG(imgObjet(el), cx - t / 2, cy - t / 2, t);
      const pieces = [];
      let svg = `<svg viewBox="0 0 ${W} ${n * hRow}" width="${W}mm" height="${n * hRow}mm">`;
      for (let i = 0; i < n; i++) {
        const ty = types[i % types.length], lettres = [...new Set(ty)];
        const pool = melange(p.elements === "couleurs" ? coulKeys : p.elements === "formes" ? formeKeys : imgKeys, rnd).slice(0, lettres.length);
        const el = (j) => pool[lettres.indexOf(ty[j % ty.length])];
        const montre = Math.max(ty.length * 2, 4), y = i * hRow + 1.5, cy = y + (hRow - 3) / 2;
        svg += `<rect x="0" y="${y}" width="${W}" height="${hRow - 3}" rx="3" fill="none" stroke="#e0dcef" stroke-width="0.4"/>`;
        for (let j = 0; j < cases; j++) {
          const cx = 2 + pas * (j + 0.5);
          if (j < montre) svg += dessin(el(j), cx, cy);
          else if (!colle && p.elements === "couleurs") svg += forme("rond", cx, cy, t); // rond vide à colorier
          else { svg += `<rect x="${cx - t / 2 - 1}" y="${cy - t / 2 - 1}" width="${t + 2}" height="${t + 2}" rx="2" fill="none" stroke="#b8b2cc" stroke-width="0.4" stroke-dasharray="1.2 1"/>`; if (colle) pieces.push(el(j)); }
        }
      }
      svg += "</svg>";
      let bas = "";
      if (colle) {
        const ps = melange(pieces, rnd), c = t + 4, parL = Math.floor(W / c), rows = Math.ceil(ps.length / parL), H = rows * c;
        bas = `<p class="mt-note">Pièces à découper :</p><svg viewBox="0 0 ${W} ${H + 1}" width="${W}mm" height="${H + 1}mm">${ps.map((el, k) => { const x = (k % parL) * c, y = Math.floor(k / parL) * c; return `<rect x="${x + 0.3}" y="${y + 0.3}" width="${c}" height="${c}" fill="none" stroke="#9a94ad" stroke-width="0.3" stroke-dasharray="1.5 1"/>${p.elements === "couleurs" ? forme("rond", x + c / 2, y + c / 2, t, COULEURS[el]) : p.elements === "formes" ? forme(el, x + c / 2, y + c / 2, t) : imgSVG(imgObjet(el), x + 2, y + 2, t)}`; }).join("")}</svg>`;
      }
      const consigne = colle ? "Découpe les pièces du bas et colle-les pour continuer chaque suite." : p.elements === "formes" ? "Colorie les formes, puis dessine la suite dans les cases." : p.elements === "couleurs" ? "Continue la suite : colorie les ronds des cases vides." : "Continue la suite : dessine dans les cases vides.";
      return [page(entete({ titre: "Je continue la suite", consigne }, esc) + svg + bas)];
    },
  },
  // ---------- Trier et ranger ----------
  {
    id: "trier", nom: "Trier et ranger", couleur: "#c9ecd4", cat: "maths", niveaux: MAT, aleatoire: true,
    desc: "Formes, couleurs, tailles à découper et classer", motsCles: "maternelle tri classement formes couleurs grandeurs ranger du plus petit au plus grand",
    params: [
      { key: "critere", label: "Trier par", type: "seg", options: [["formes", "Forme"], ["couleurs", "Couleur"], ["taille", "Taille (grand, petit)"], ["ranger", "Ranger du plus petit au plus grand"]], def: "formes" },
      { key: "groupes", label: "Catégories", type: "seg", options: [["2", "2"], ["3", "3"], ["4", "4"]], def: "3" },
      { key: "n", label: "Pièces à découper", type: "seg", options: [["8", "8"], ["12", "12"], ["16", "16"]], def: "12" },
      { key: "objet", label: "Ranger : image", type: "select", options: Object.entries(NOM_OBJETS), def: "oursons" },
    ],
    render(p, { esc, rnd }) {
      const W = 182;
      if (p.critere === "ranger") {
        // 5 tailles de la même image, mélangées, à coller dans l'ordre.
        const tailles = [12, 17, 22, 28, 34], src = imgObjet(p.objet), lignes2 = 2;
        let s = `<svg viewBox="0 0 ${W} 60" width="${W}mm" height="60mm"><rect x="0.3" y="0.3" width="${W - 0.6}" height="44" rx="3" fill="none" stroke="#3b3355" stroke-width="0.4"/>`;
        for (let i = 0; i < 5; i++) s += `<line x1="${(W / 5) * (i + 1)}" x2="${(W / 5) * (i + 1)}" y1="0.3" y2="44.3" stroke="#d6d2e6" stroke-width="0.3"/>`;
        s += `<path d="M10,52 L${W - 10},52" stroke="#3b3355" stroke-width="0.6"/><path d="M${W - 14},49 L${W - 10},52 L${W - 14},55" fill="none" stroke="#3b3355" stroke-width="0.6"/><text x="10" y="58.5" font-size="4" font-family="${POLICE.script}" fill="#55506b">le plus petit</text><text x="${W - 10}" y="58.5" text-anchor="end" font-size="4" font-family="${POLICE.script}" fill="#55506b">le plus grand</text></svg>`;
        const bloc = () => { const o = melange(tailles, rnd); return `<svg viewBox="0 0 ${W} 40" width="${W}mm" height="40mm">${o.map((t, i) => `<rect x="${i * (W / 5) + 0.3}" y="0.3" width="${W / 5 - 0.6}" height="38" fill="none" stroke="#9a94ad" stroke-width="0.3" stroke-dasharray="1.5 1"/>${imgSVG(src, i * (W / 5) + (W / 5 - t) / 2, 0.3 + (38 - t) / 2, t)}`).join("")}</svg>`; };
        return [page(entete({ titre: "Je range", consigne: "Découpe les images et colle-les de la plus petite à la plus grande." }, esc) + Array.from({ length: lignes2 }, () => s).join('<div style="height:6mm"></div>') + `<p class="mt-note">Pièces à découper :</p>` + Array.from({ length: lignes2 }, bloc).join(""))];
      }
      const g = +p.groupes, n = +p.n;
      const FK = ["rond", "carre", "triangle", "rectangle"], CK = ["rouge", "bleu", "jaune", "vert"];
      const cats = p.critere === "taille" ? ["grand", "petit"] : (p.critere === "formes" ? FK : CK).slice(0, g);
      const nomCat = (c) => ({ grand: "Grand", petit: "Petit", ...FORMES, rouge: "Rouge", bleu: "Bleu", jaune: "Jaune", vert: "Vert" })[c];
      // Pièces : chaque catégorie au moins une fois ; les autres attributs varient pour qu'on trie vraiment sur le critère choisi.
      const pieces = Array.from({ length: n }, (_, i) => {
        const c = i < cats.length ? cats[i] : cats[ri(rnd, 0, cats.length - 1)];
        const f = p.critere === "formes" ? c : FK[ri(rnd, 0, g - 1)], col = p.critere === "couleurs" ? c : CK[ri(rnd, 0, 3)];
        const big = p.critere === "taille" ? c === "grand" : rnd() < 0.5;
        return { f, col, big };
      });
      const hCat = 95, wc = W / cats.length;
      let haut = `<svg viewBox="0 0 ${W} ${hCat}" width="${W}mm" height="${hCat}mm">`;
      cats.forEach((c, i) => {
        const x = i * wc;
        haut += `<rect x="${x + 1}" y="0.3" width="${wc - 2}" height="${hCat - 0.6}" rx="3" fill="none" stroke="#3b3355" stroke-width="0.4"/><line x1="${x + 1}" x2="${x + wc - 1}" y1="28" y2="28" stroke="#3b3355" stroke-width="0.4"/>`;
        const cx = x + wc / 2, sym = p.critere === "formes" ? forme(c, cx, 10.5, 13) : p.critere === "couleurs" ? forme("rond", cx, 10.5, 13, COULEURS[c]) : forme("rond", cx, 10.5, c === "grand" ? 15 : 7);
        const nom = nomCat(c).toLocaleUpperCase("fr-FR"), fs = Math.min(6.5, (wc - 6) / (nom.length * 0.72));
        haut += `${sym}<text x="${cx}" y="24.5" text-anchor="middle" font-family="${POLICE.capitales}" font-weight="700" font-size="${fs.toFixed(2)}" fill="#2b2b55">${esc(nom)}</text>`;
      });
      haut += "</svg>";
      const parL = 8, c = W / parL, rows = Math.ceil(n / parL);
      let bas = `<svg viewBox="0 0 ${W} ${rows * c + 1}" width="${W}mm" height="${rows * c + 1}mm">`;
      pieces.forEach((pc, k) => {
        const x = (k % parL) * c, y = Math.floor(k / parL) * c, t = pc.big ? c * 0.78 : c * 0.4;
        bas += `<rect x="${x + 0.3}" y="${y + 0.3}" width="${c}" height="${c}" fill="none" stroke="#9a94ad" stroke-width="0.3" stroke-dasharray="1.5 1"/>${forme(pc.f, x + c / 2 + 0.3, y + c / 2 + 0.3, t, COULEURS[pc.col])}`;
      });
      bas += "</svg>";
      const crit = { formes: "selon leur forme", couleurs: "selon leur couleur", taille: "selon leur taille" }[p.critere];
      return [page(entete({ titre: "Je trie", consigne: `Découpe les pièces et colle-les dans la bonne colonne, ${crit}.` }, esc) + haut + `<p class="mt-note">Pièces à découper :</p>` + bas)];
    },
  },
  // ---------- Puzzle ----------
  // Les images de l'imagier sont des dessins sur fond blanc : découpées telles quelles, la moitié des pièces étaient blanches.
  // preparerPuzzle (plus bas) recadre sur le sujet, adapte la forme du cadre au sujet et, avec « Fond coloré », remplace le blanc
  // du fond par un dégradé et une bordure : chaque pièce porte une couleur à raccorder, les bords et les coins se repèrent.
  // La grille suit la forme du cadre (pièces les plus carrées possible ; bandes coupées dans la longueur du sujet).
  {
    id: "puzzle", nom: "Puzzle", couleur: "#ffe3a3", cat: "jeux", niveaux: MAT, aleatoire: true,
    desc: "Une image de l'imagier ou la tienne, en 2 à 12 pièces, avec son support", motsCles: "maternelle puzzle espace découper reconstituer image photo",
    params: [
      { key: "source", label: "Image", type: "seg", options: [["imagier", "Imagier"], ["perso", "Mon image"]], def: "imagier" },
      { key: "theme", label: "Thème", type: "select", options: optsThemes, def: "animaux", si: (p) => p.source !== "perso" },
      { key: "image", label: "Image de l'imagier", type: "select", options: (p) => theme(p).items.map((x) => [x.mot, sansDeterminant(x.mot)]), def: "", si: (p) => p.source !== "perso" },
      { key: "doc", label: "Fichier", type: "image", dossier: "Puzzles", def: "", si: (p) => p.source === "perso" },
      { key: "pieces", label: "Pièces", type: "seg", options: [["2", "2 bandes"], ["3", "3 bandes"], ["4", "4"], ["6", "6"], ["9", "9"], ["12", "12"]], def: "4" },
      { key: "fond", label: "Fond", type: "seg", options: [["couleur", "Fond coloré"], ["blanc", "Fond blanc"]], def: "couleur" },
      { key: "support", label: "Support", type: "seg", options: [["modele", "Avec le modèle en petit"], ["grille", "Cases tracées"], ["vide", "Cadre vide"]], def: "grille" },
    ],
    change(p, k) {
      if (!IMAGIER[p.theme]) p.theme = "animaux";
      const ws = theme(p).items.map((x) => x.mot);
      if (k === "theme" || !ws.includes(p.image)) { p.image = ws[0]; return true; }
      return k === "source";
    },
    async prepare(p) {
      if (p.source === "perso") {
        if (!p.doc) return { vide: true };
        const f = await lireDoc(p.doc).catch(() => null);
        if (!f?.blob) return { erreur: "Cette image n'est plus dans Mes documents. Choisis-en une autre." };
        return preparerPuzzle(`doc:${p.doc}:${f.taille || f.blob.size}`, f.blob, p.fond, f.nom, false);
      }
      const it = theme(p).items.find((x) => x.mot === p.image) ?? theme(p).items[0];
      return preparerPuzzle(it.img, it.img, p.fond, sansDeterminant(it.mot), true);
    },
    render(p, { esc, rnd, prep }) {
      const titre = entete({ titre: "Mon puzzle", consigne: "Colle les pièces sur le cadre pour reconstituer l'image." }, esc);
      if (!prep || prep.vide || prep.erreur) {
        const msg = prep?.erreur || (prep?.vide ? "Choisis une image dans Mes documents ou importe-la depuis l'appareil." : "Préparation de l'image…");
        return [page(titre + `<p class="mt-puz-msg">${esc(msg)}</p>`)];
      }
      const n = +p.pieces || 4, A = prep.ratio;
      // Grille : parmi les découpes possibles de n pièces, celle qui donne les pièces les plus proches du carré.
      const choix = { 2: [[2, 1], [1, 2]], 3: [[3, 1], [1, 3]], 4: [[2, 2]], 6: [[3, 2], [2, 3]], 9: [[3, 3]], 12: [[4, 3], [3, 4]] }[n] ?? [[2, 2]];
      const [c, r] = choix.reduce((m, g) => (Math.abs(Math.log(A * g[1] / g[0])) < Math.abs(Math.log(A * m[1] / m[0])) ? g : m));
      // Cadre : 170 mm de large au plus ; en hauteur, la place sous l'en-tête (moins celle du modèle en petit).
      const Hmax = p.support === "modele" ? 182 : 215, W = Math.min(170, Hmax * A), H = W / A, pw = W / c, ph = H / r;
      let sup = `<div class="mt-puz-sup" style="width:${W.toFixed(2)}mm;height:${H.toFixed(2)}mm">`;
      if (p.support === "grille") for (let i = 0; i < c * r; i++) sup += `<i style="left:${((i % c) * pw).toFixed(2)}mm;top:${(Math.floor(i / c) * ph).toFixed(2)}mm;width:${pw.toFixed(2)}mm;height:${ph.toFixed(2)}mm"></i>`;
      sup += "</div>";
      const modele = p.support === "modele" ? `<div class="mt-puz-mini"><img src="${prep.src}" alt=""></div>` : "";
      const ordre = melangeVrai(Array.from({ length: c * r }, (_, i) => i), rnd);
      // Pièces en vraie grandeur si elles tiennent sur la page (grille de c colonnes), sinon réduites ensemble.
      const gap = 5, k = Math.min(1, (180 - gap * (c - 1) - c * 0.6) / W, (258 - gap * (r - 1) - r * 0.6) / H);
      const pieces = ordre.map((i) => { const x = i % c, y = Math.floor(i / c); return `<div class="mt-puz-p" style="width:${(pw * k).toFixed(2)}mm;height:${(ph * k).toFixed(2)}mm"><img src="${prep.src}" alt="" style="width:${(W * k).toFixed(2)}mm;height:${(H * k).toFixed(2)}mm;left:${(-x * pw * k).toFixed(2)}mm;top:${(-y * ph * k).toFixed(2)}mm"></div>`; }).join("");
      return [
        page(titre + `<div class="mt-puz-zone">${sup}${modele}</div>`),
        page(`<p class="mt-note">Pièces à découper (${esc(prep.nom)}) :</p><div class="mt-puz-pieces" style="gap:${gap}mm;grid-template-columns:repeat(${c},auto)">${pieces}</div>`),
      ];
    },
  },
];

// Graine fixe à partir d'un texte (lettres mobiles : même ordre à chaque impression).
function seedRnd(s) { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.codePointAt(0), 16777619); let a = h >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---------- Image du puzzle ----------
// Fond détecté = pixels presque blancs (ou transparents) reliés au bord de l'image, par remplissage depuis les bords :
// les blancs à l'intérieur du dessin (yeux, reflets) restent. Une photo n'a presque pas de fond : elle est seulement
// recadrée au centre si elle est trop allongée pour la feuille.
// Rendu : une image PNG (URL blob, gardée en cache) déjà recadrée et au bon rapport largeur / hauteur (prep.ratio).
const cachePuzzle = new Map();
const RATIO_MIN = 0.62, RATIO_MAX = 1.6;
export function preparerPuzzle(cle, source, fond, nom, banque) {
  const k = `${cle}|${fond}`;
  if (!cachePuzzle.has(k)) {
    cachePuzzle.set(k, traiterImage(source, fond, banque).then((r) => ({ ...r, nom }), (err) => { cachePuzzle.delete(k); return { erreur: err.message || String(err) }; }));
    if (cachePuzzle.size > 8) { const [vieux, pr] = cachePuzzle.entries().next().value; cachePuzzle.delete(vieux); pr.then((r) => r.src && URL.revokeObjectURL(r.src)); }
  }
  return cachePuzzle.get(k);
}
function chargerImage(source) {
  return new Promise((ok, ko) => {
    const img = new Image(), url = typeof source === "string" ? source : URL.createObjectURL(source);
    img.onload = () => { if (typeof source !== "string") URL.revokeObjectURL(url); ok(img); };
    img.onerror = () => { if (typeof source !== "string") URL.revokeObjectURL(url); ko(new Error("Cette image ne peut pas être lue ici. Enregistre-la en JPEG ou PNG puis importe-la à nouveau.")); };
    img.src = url;
  });
}
async function traiterImage(source, fond, banque) {
  const img = await chargerImage(source);
  // Grandes photos réduites à 2400 px (assez pour 170 mm à ~350 points par pouce).
  const e0 = Math.min(1, 2400 / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * e0)), h = Math.max(1, Math.round(img.naturalHeight * e0));
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  const cx = cv.getContext("2d", { willReadFrequently: true });
  cx.drawImage(img, 0, 0, w, h);
  const data = cx.getImageData(0, 0, w, h), d = data.data;
  const clair = (i) => d[i + 3] < 24 || (Math.min(d[i], d[i + 1], d[i + 2]) >= 232 && Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]) <= 20);
  // Remplissage depuis les bords.
  const bg = new Uint8Array(w * h), file = new Int32Array(w * h); let fin = 0;
  const pousser = (q) => { if (!bg[q] && clair(q * 4)) { bg[q] = 1; file[fin++] = q; } };
  for (let x = 0; x < w; x++) { pousser(x); pousser((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { pousser(y * w); pousser(y * w + w - 1); }
  for (let t = 0; t < fin; t++) {
    const q = file[t], x = q % w;
    if (x > 0) pousser(q - 1); if (x < w - 1) pousser(q + 1);
    if (q >= w) pousser(q - w); if (q < w * (h - 1)) pousser(q + w);
  }
  const partFond = fin / (w * h);
  // Cadre du sujet : lignes et colonnes avec assez de pixels du dessin (on ignore les poussières).
  const lig = new Int32Array(h), col = new Int32Array(w);
  let sx = 0, sy = 0, nsat = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const q = y * w + x; if (bg[q]) continue;
    lig[y]++; col[x]++;
    const i = q * 4, r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    if (mx - mn > 0.25) { // teinte moyenne du sujet (moyenne circulaire), pour choisir un fond qui s'en distingue
      const hh = mx === r ? ((g - b) / (mx - mn)) % 6 : mx === g ? (b - r) / (mx - mn) + 2 : (r - g) / (mx - mn) + 4;
      sx += Math.cos(hh * Math.PI / 3); sy += Math.sin(hh * Math.PI / 3); nsat++;
    }
  }
  const borne = (arr, n, seuil) => { let a = 0, b = n - 1; while (a < n && arr[a] < seuil) a++; while (b > a && arr[b] < seuil) b--; return a < n ? [a, b + 1] : [0, n]; };
  let [x0, x1] = borne(col, w, Math.max(2, h * 0.004)), [y0, y1] = borne(lig, h, Math.max(2, w * 0.004));
  // Dessin (fond uni autour, à recadrer et colorer) ou photo ? L'imagier : toujours des dessins, certains en scène ronde
  // qui ne laisse que les coins blancs (2 % de l'image). Image de la prof : fond uni sur 8 % de l'image ou la moitié du bord.
  let bord = 0; for (let x = 0; x < w; x++) bord += bg[x] + bg[(h - 1) * w + x]; for (let y = 0; y < h; y++) bord += bg[y * w] + bg[y * w + w - 1];
  const partBord = bord / (2 * (w + h));
  const dessin = banque ? partFond > 0.005 : partFond > 0.08 || partBord > 0.5;
  if (!dessin) { x0 = 0; x1 = w; y0 = 0; y1 = h; }
  // Marge autour du sujet, puis rapport du cadre ramené entre RATIO_MIN et RATIO_MAX.
  const m = dessin ? 0.07 * Math.max(x1 - x0, y1 - y0) : 0;
  let cw = x1 - x0 + 2 * m, ch = y1 - y0 + 2 * m, ccx = (x0 + x1) / 2, ccy = (y0 + y1) / 2;
  const ratio = Math.min(RATIO_MAX, Math.max(RATIO_MIN, cw / ch));
  if (dessin) { if (cw / ch < ratio) cw = ch * ratio; else ch = cw / ratio; } // dessin : on élargit avec du fond
  else { if (cw / ch > ratio) cw = ch * ratio; else ch = cw / ratio; } // photo : on rogne au centre
  // Sortie : au moins 1400 px dans la longueur (les dessins de 512 px sont agrandis, lissés).
  const e = Math.max(1, 1400 / Math.max(cw, ch)), ow = Math.round(cw * e), oh = Math.round(ch * e);
  const out = document.createElement("canvas"); out.width = ow; out.height = oh;
  const o = out.getContext("2d"); o.imageSmoothingQuality = "high";
  const ox = (ccx - cw / 2), oy = (ccy - ch / 2);
  if (fond === "couleur" && dessin) {
    // Fond : dégradé en diagonale dans des teintes éloignées du sujet, bordure arrondie pour repérer bords et coins.
    const hs = nsat > 50 ? (Math.atan2(sy, sx) * 180 / Math.PI + 360) % 360 : 30;
    const h1 = (hs + 150) % 360, h2 = (hs + 215) % 360;
    const gr = o.createLinearGradient(0, 0, ow, oh);
    gr.addColorStop(0, `hsl(${h1} 75% 86%)`); gr.addColorStop(1, `hsl(${h2} 70% 74%)`);
    o.fillStyle = gr; o.fillRect(0, 0, ow, oh);
    // Le sujet seul (fond rendu transparent, liseré clair adouci contre la couleur).
    const sj = document.createElement("canvas"); sj.width = w; sj.height = h;
    const sd = new ImageData(new Uint8ClampedArray(d), w, h), s = sd.data;
    for (let q = 0; q < w * h; q++) {
      const i = q * 4;
      if (bg[q]) { s[i + 3] = 0; continue; }
      const x = q % w, voisin = (x > 0 && bg[q - 1]) || (x < w - 1 && bg[q + 1]) || (q >= w && bg[q - w]) || (q < w * (h - 1) && bg[q + w]);
      if (voisin) { const mn = Math.min(s[i], s[i + 1], s[i + 2]); if (mn > 190) s[i + 3] = Math.round(255 * (1 - (mn - 190) / 65)); }
    }
    sj.getContext("2d").putImageData(sd, 0, 0);
    o.drawImage(sj, -ox * e, -oy * e, w * e, h * e);
    const ep = Math.max(ow, oh) * 0.022, ins = ep * 1.2, rr = ep * 3;
    o.strokeStyle = `hsl(${h1} 55% 52%)`; o.lineWidth = ep;
    o.beginPath(); o.roundRect(ins, ins, ow - 2 * ins, oh - 2 * ins, rr); o.stroke();
  } else {
    o.fillStyle = "#fff"; o.fillRect(0, 0, ow, oh);
    o.drawImage(cv, -ox * e, -oy * e, w * e, h * e);
  }
  const blob = await new Promise((ok) => out.toBlob(ok, "image/png"));
  return { src: URL.createObjectURL(blob), ratio: ow / oh, dessin };
}
