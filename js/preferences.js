// Préférences de l'enseignant·e (Moi › Mes préférences, v0.198). Rangées dans state.reglages.prefs, donc gardées sur
// l'appareil et comprises dans l'export. Chaque préférence est branchée sur un vrai comportement :
// - police, en-tête, impression : feuilles « À imprimer » (variables CSS sur <html>), éditeur, documents de Turing ;
// - cursive, seyès, impression : valeurs par défaut des modèles « À imprimer » (defautPref) ;
// - mise en page (sens, marges, taille, interligne) : nouveaux documents de l'éditeur ;
// - signature, adresse aux élèves, habitudes, rythme : contexte envoyé à Turing (prefsIA) ;
// - jour de préparation, durée, modèle de fiche, répartition, vue : pages Préparer.
// Un module qui n'a pas accès à state lit les préférences par pref(k) : app.js appelle lierPrefs() au démarrage.

// Toutes les polices proposées (fiches, éditeur, Turing) : [clé, nom, famille CSS, groupe]. Fichiers dans fonts/,
// déclarés dans css/polices.css (SIL OFL 1.1 ; Arial et Georgia viennent de l'appareil).
export const POLICES = [
  ["ecole", "École (Andika)", "'Andika', sans-serif", "Pour apprendre à lire"],
  ["cursive", "Cursive (Marelle)", "'Marelle', cursive", "Pour apprendre à lire"],
  ["baton", "Cursive, majuscules bâton", "'Marelle Baton', cursive", "Pour apprendre à lire"],
  ["lisible", "Très lisible (Atkinson)", "'Atkinson Hyperlegible', sans-serif", "Lisibilité, élèves dys"],
  ["lexend", "Lexend", "'Lexend', sans-serif", "Lisibilité, élèves dys"],
  ["dys", "OpenDyslexic", "'OpenDyslexic', sans-serif", "Lisibilité, élèves dys"],
  ["arrondie", "Arrondie (Fredoka)", "'Fredoka', sans-serif", "Rondes"],
  ["nunito", "BagaSchool (Nunito)", "'Nunito', sans-serif", "Rondes"],
  ["quicksand", "Quicksand", "'Quicksand', sans-serif", "Rondes"],
  ["grandstander", "Grandstander", "'Grandstander', sans-serif", "Rondes"],
  ["comic", "Comic Neue", "'Comic Neue', sans-serif", "Comme écrites à la main"],
  ["playpen", "Playpen Sans", "'Playpen Sans', sans-serif", "Comme écrites à la main"],
  ["patrick", "Patrick Hand", "'Patrick Hand', sans-serif", "Comme écrites à la main"],
  ["delius", "Delius", "'Delius', sans-serif", "Comme écrites à la main"],
  ["shortstack", "Short Stack", "'Short Stack', sans-serif", "Comme écrites à la main"],
  ["classique", "Classique (Arial)", "Arial, Helvetica, sans-serif", "Classiques"],
  ["lato", "Lato", "'Lato', sans-serif", "Classiques"],
  ["livre", "Livre (Georgia)", "Georgia, 'Times New Roman', serif", "Classiques"],
];
export const POLICES_ELEVES = POLICES;
export const nomPolice = (k) => (POLICES.find((p) => p[0] === k) ?? POLICES[0])[1];

export const PREFS_DEF = {
  police: "ecole", maj: "cursives", seyes: "auto", entete: "prenom-date", encre: "couleur",
  o: "portrait", marges: "normales", taille: 14, interligne: "1.15",
  signature: "", adresse: "tu", habitudes: "",
  journees: "journal", rythmePrep: "semaine", jourPrep: "samedi", duree: "45", modeleFiche: "", repartition: "etaler",
  retours: 100, garderRetours: "oui", // v0.248 : retour en arrière (js/historique.js)
  siteHorsLigne: "oui", // v0.264 : copie hors ligne d'un site ajouté à Mes documents
};

// v0.220 : ce que Turing peut régler (type « preference ») : clé -> [nom affiché, choix [valeur, nom] ou null = texte libre, longueur max].
export const PREFS_CHOIX = {
  police: ["Police", POLICES.map((p) => [p[0], p[1]])],
  maj: ["Majuscules en cursive", [["cursives", "Liées"], ["baton", "Bâton"]]],
  seyes: ["Lignes Seyès", [["auto", "Selon la classe"], ["4", "4 mm"], ["3", "3 mm"], ["2.5", "2,5 mm"], ["2", "2 mm"]]],
  entete: ["En-tête", [["prenom-date", "Prénom et date"], ["prenom", "Prénom"], ["aucun", "Aucun"]]],
  encre: ["Impression", [["couleur", "Couleurs"], ["nb", "Noir et blanc"]]],
  o: ["Sens de la page", [["portrait", "Portrait"], ["paysage", "Paysage"]]],
  marges: ["Marges", [["etroites", "Étroites"], ["normales", "Normales"], ["larges", "Larges"]]],
  taille: ["Taille du texte", [12, 14, 16, 18, 20, 24].map((t) => [t, `${t} pt`])],
  interligne: ["Interligne", [["1", "Simple"], ["1.15", "1,15"], ["1.5", "1,5"], ["2", "Double"]]],
  signature: ["Je signe", null, 80],
  adresse: ["Consignes aux élèves", [["tu", "Tu"], ["vous", "Vous"]]],
  habitudes: ["Ce que Turing doit savoir", null, 600],
  journees: ["J'écris mes journées", [["journal", "Cahier journal"], ["edt", "Emploi du temps détaillé"]]],
  rythmePrep: ["Je prépare", [["semaine", "À la semaine"], ["periode", "À la période"]]],
  jourPrep: ["Semaine suivante dès le", [["mercredi", "Mercredi"], ["vendredi", "Vendredi"], ["samedi", "Samedi"]]],
  duree: ["Durée d'une séance", [["30", "30 min"], ["45", "45 min"], ["60", "1 h"]]],
  repartition: ["Répartir les objectifs", [["etaler", "Étaler"], ["suite", "Au fil des cours"]]],
  siteHorsLigne: ["Sites disponibles hors ligne", [["oui", "Oui"], ["non", "Non"]]],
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
    police: nomPolice(p.police),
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
