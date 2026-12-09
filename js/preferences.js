// Préférences de l'enseignant·e (Moi › Mes préférences, v0.198). Rangées dans state.reglages.prefs, donc gardées sur
// l'appareil et comprises dans l'export. Chaque préférence est branchée sur un vrai comportement :
// - police, en-tête, impression : feuilles « À imprimer » (variables CSS sur <html>), éditeur, documents de Turing ;
// - cursive, seyès, impression : valeurs par défaut des modèles « À imprimer » (defautPref) ;
// - mise en page (sens, marges, taille, interligne) : nouveaux documents de l'éditeur ;
// - signature, adresse aux élèves, habitudes, rythme : contexte envoyé à Turing (prefsIA) ;
// - jour de préparation, durée, modèle de fiche, répartition, vue : pages Préparer.
// Un module qui n'a pas accès à state lit les préférences par pref(k) : app.js appelle lierPrefs() au démarrage.

export const POLICES_ELEVES = [
  ["ecole", "École", "'Andika', sans-serif"],
  ["lisible", "Très lisible", "'Atkinson Hyperlegible', sans-serif"],
  ["classique", "Classique", "Arial, Helvetica, sans-serif"],
  ["arrondie", "Arrondie", "'Fredoka', sans-serif"],
];

export const PREFS_DEF = {
  police: "ecole", maj: "cursives", seyes: "auto", entete: "prenom-date", encre: "couleur",
  o: "portrait", marges: "normales", taille: 14, interligne: "1.15",
  signature: "", adresse: "tu", habitudes: "",
  journees: "journal", rythmePrep: "semaine", jourPrep: "samedi", duree: "45", modeleFiche: "", repartition: "etaler",
};

let lire = () => ({});
export function lierPrefs(fn) { lire = fn; }
export const prefs = () => ({ ...PREFS_DEF, ...(lire() ?? {}) });
export const pref = (k) => prefs()[k];
export const policeEleves = (k = pref("police")) => (POLICES_ELEVES.find((p) => p[0] === k) ?? POLICES_ELEVES[0])[2];

// Interligne Seyès en mm : « auto » suit le plus petit niveau de la classe (GS 4, CP 3, sinon 2).
export function seyesMM(niveaux = []) {
  const s = pref("seyes");
  if (s !== "auto") return s;
  if (niveaux.some((n) => ["PS", "MS", "GS"].includes(n))) return "4";
  if (niveaux.includes("CP")) return "3";
  if (niveaux.includes("CE1")) return "2.5";
  return "2";
}

// Valeur par défaut d'un réglage de modèle « À imprimer », selon les préférences. undefined = garder le défaut du modèle.
export function defautPref(g, x, niveaux = []) {
  const p = prefs();
  if (x.key === "maj") return p.maj;
  if (p.encre === "nb" && (x.key === "couleurs" || x.key === "couleur") && typeof x.def === "boolean") return false;
  if (p.encre === "nb" && g.id === "papier" && x.key === "couleur") return "gris";
  if (x.key === "entete" && typeof x.def === "boolean" && p.entete === "aucun") return false;
  if (g.id === "papier" && x.key === "inter") return seyesMM(niveaux);
  if (g.id === "ecriture" && x.key === "taille") { const mm = +seyesMM(niveaux); return String(mm >= 4 ? 4 : mm >= 3 ? 3 : 2); }
  return undefined;
}

// Variables CSS lues par les feuilles À imprimer (.page) : police, en-tête, noir et blanc.
export function appliquerPrefs() {
  const p = prefs(), h = document.documentElement;
  h.style.setProperty("--ws-font", policeEleves(p.police));
  h.dataset.entete = p.entete;
  h.dataset.encre = p.encre;
}

// Ce que Turing reçoit (seulement ce qui est renseigné ou différent du défaut).
export function prefsIA() {
  const p = prefs();
  return {
    police: POLICES_ELEVES.find((x) => x[0] === p.police)?.[1] ?? "École",
    enTete: { "prenom-date": "Prénom et date", prenom: "Prénom", aucun: "aucun" }[p.entete],
    impression: p.encre === "nb" ? "noir et blanc (photocopies)" : "couleurs",
    adresseAuxEleves: p.adresse === "vous" ? "vous" : "tu",
    preparation: p.rythmePrep === "periode" ? "à la période" : "à la semaine",
    journees: p.journees === "edt" ? "dans l'emploi du temps détaillé (elle n'utilise pas le cahier journal)" : "dans le cahier journal",
    dureeSeance: `${p.duree} min`,
    ...(p.signature.trim() ? { signature: p.signature.trim().slice(0, 80) } : {}),
    ...(p.habitudes.trim() ? { habitudes: p.habitudes.trim().slice(0, 600) } : {}),
  };
}
