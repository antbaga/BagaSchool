// Suggestions de compétences des programmes officiels (v0.47).
// Tout est calculé sur l'appareil, à partir du référentiel (js/competences.js + compétences ajoutées) :
// même discipline et même niveau d'abord, puis le domaine, les mots du titre ou de l'objectif,
// et la « suite logique » (objectifs qui suivent, dans l'ordre du programme, ceux déjà travaillés).
// Aucune compétence n'est ajoutée sans clic : ce module ne fait que classer.

import { NIVEAUX, SOURCES } from "./competences.js";

const VIDES = new Set(("les des une pour avec dans sur par aux est sont qui que quoi dont ses son leur leurs "
  + "cette ces cet plus moins tout tous toute toutes faire etre avoir entre vers sans sous chez elle elles "
  + "ils nous vous lui mais donc car seance seances sequence lecon cours travail activite exercice exercices "
  + "eleves eleve classe jour semaine periode bilan evaluation revision revisions decouverte suite partie").split(" "));

const plat = (s) => String(s ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
// Mots utiles réduits à une racine courte : « fractions », « fraction » → « fract » ; « calculer », « calcul » → « calcu ».
export function racines(s) {
  const out = new Set();
  for (const m of plat(s).split(/[^a-z0-9]+/)) {
    if (m.length < 3 || VIDES.has(m)) continue;
    out.add(m.length > 5 ? m.slice(0, 5) : m.replace(/[sx]$/, ""));
  }
  return out;
}

// "CE1-CE2", "cm1", "CE1 / CE2" → ["CE1", "CE2"]
export function niveauxDe(txt) {
  const t = String(txt ?? "").toUpperCase();
  return NIVEAUX.filter((n) => new RegExp(`(^|[^A-Z0-9])${n}([^A-Z0-9]|$)`).test(t));
}

// Une source peut préciser les années scolaires où elle s'applique, par niveau :
// SOURCES[k].annees = { CP: ["2026-2027"], CE1: ["2027-2028"] } (début, fin exclue facultative).
// Sans précision : toujours proposée.
export function enVigueur(c, annee) {
  const a = SOURCES[c.source]?.annees?.[c.niveau];
  if (!a || !annee) return true;
  const [debut, fin] = a;
  return (!debut || annee >= debut) && (!fin || annee < fin);
}

const compte = (a, b) => { let n = 0; for (const x of a) if (b.has(x)) n++; return n; };

// ref : liste du référentiel (dans l'ordre du programme).
// ctx : { discipline, niveaux: [], domaine, texte, exclus: ids, recents: ids (du plus récent au plus ancien), annee }
// Renvoie au plus n compétences, les plus pertinentes d'abord. Liste vide si rien n'est assez sûr.
export function suggerer(ref, ctx, n = 4) {
  const disc = ctx.discipline;
  if (!disc) return [];
  const niv = ctx.niveaux?.length ? new Set(ctx.niveaux) : null;
  const exclus = new Set(ctx.exclus ?? []);
  const base = ref.filter((c) => c.discipline === disc && (!niv || niv.has(c.niveau)) && enVigueur(c, ctx.annee));
  if (!base.length) return [];
  const index = new Map(base.map((c, i) => [c.id, i]));
  const rDom = racines(ctx.domaine), rTxt = racines(ctx.texte);
  // suite logique : pour chaque objectif récent, l'objectif suivant du même sous-domaine et du même niveau
  const recents = new Set(ctx.recents ?? []);
  const suite = new Map(), voisins = new Set();
  (ctx.recents ?? []).slice(0, 12).forEach((id, rang) => {
    const i = index.get(id); if (i == null) return;
    const c = base[i];
    voisins.add(`${c.niveau}|${c.sousDomaine}`);
    let j = i + 1;
    while (base[j] && recents.has(base[j].id)) j++;
    const nx = base[j];
    if (nx && nx.sousDomaine === c.sousDomaine && nx.niveau === c.niveau && !suite.has(nx.id)) suite.set(nx.id, 1.5 - Math.min(rang, 6) * 0.1);
  });
  const R = new Map(base.map((c) => [c.id, [racines(c.texte), racines(`${c.domaine} ${c.sousDomaine}`)]]));
  // Un domaine qui couvre presque tout (« Lecture » au CP) ne départage rien : il ne compte presque plus.
  // Seuls les objectifs qui correspondent le mieux au domaine comptent (« calcul mental » ne doit pas tirer
  // tout « Nombres, calcul et résolution de problèmes »).
  const kDom = (c) => compte(rDom, R.get(c.id)[1]);
  const kMax = rDom.size ? Math.max(0, ...base.map(kDom)) : 0;
  const domLarge = kMax > 0 && base.filter((c) => kDom(c) === kMax).length > base.length * 0.4;
  const notes = [];
  for (const c of base) {
    if (exclus.has(c.id)) continue;
    const [rc, rs] = R.get(c.id);
    let s = 0;
    if (kMax) { const k = kDom(c); if (k) s += k === kMax && !domLarge ? 2 + Math.min(k, 3) + compte(rDom, rc) * 0.5 : 0.3; }
    if (rTxt.size) s += compte(rTxt, rc) * 2 + compte(rTxt, rs);
    s += suite.get(c.id) ?? 0;
    if (s && voisins.has(`${c.niveau}|${c.sousDomaine}`)) s += 0.5;
    if (recents.has(c.id)) s -= 1.5; // déjà travaillé récemment : reste possible, mais après
    if (s > 0.9) notes.push([s, index.get(c.id), c]);
  }
  notes.sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  return notes.slice(0, n).map((x) => x[2]);
}

// Domaines du référentiel pour une discipline et des niveaux (ordre du programme, sans doublon).
export function domainesRef(ref, discipline, niveaux = []) {
  const niv = niveaux.length ? new Set(niveaux) : null;
  return [...new Set(ref.filter((c) => c.discipline === discipline && (!niv || niv.has(c.niveau))).map((c) => c.domaine).filter(Boolean))];
}
