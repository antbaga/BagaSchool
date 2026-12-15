// Logos de l'interface (img/ico/*.webp, générés pour BagaSchool). Rendu en <img> dimensionnée
// en em : la taille suit le font-size prévu pour l'ancien emoji à cet endroit.
export const ico = (cle, alt = "") => `<img class="ico" src="img/ico/${cle}.webp" alt="${alt}" draggable="false">`;
// Générateurs « À imprimer » : même logo que l'outil équivalent, ou logo propre si l'id existe déjà côté outils.
const ICO_GEN = { droite: "droite", "mots-meles": "motsmeles", "calcul-pose": "pose", conjugaison: "gen-conjugaison", etiquettes: "gen-etiquettes", "anglais-cartes": "flashcards",
  // Maternelle : logos propres gen-<id> quand ils existent (GEN_LOGOS), sinon le logo de l'outil le plus proche.
  prenom: "ecriture", "etiquettes-mots": "mots-flash", alphabet: "sons", imagier: "vocabulaire", compter: "des", "nombres-cartes": "tables", motifs: "formes", trier: "figures", puzzle: "memory",
  // v0.97 : logo de l'outil le plus proche en attendant des logos propres.
  numeration: "numeration", fractions: "fractions", mesures: "tableau-conversion", papier: "cahier", "liste-classe": "appel", "jai-qui-a": "calcul", "carte-muette": "regions",
  // v0.124 : jeux à imprimer, logo de l'outil le plus proche en attendant des logos propres.
  labyrinthe: "geo-legende", sudoku: "tableau-nombres", dominos: "des", loto: "tables", "anglais-bingo": "flashcards", "mots-croises": "motsmeles",
  "anglais-exos": "anglais", "anglais-lexique": "vocabulaire", frise: "hist-grande-frise", "histoire-exos": "hist-ordre", "pays-capitales": "monde-pays",
  "mot-parents": "evt-parents", diplomes: "fete", calendrier: "calendrier", "etiquettes-cahiers": "cahier",
  // v0.140 : cahier de découpage, logo du graphisme en attendant un logo propre.
  decoupage: "graphisme",
  // v0.141 : patrons à monter, logo des solides en attendant un logo propre.
  patrons: "solides",
  // v0.143 : fiches d'exercices maternelle, logos des dés et des mots flash en attendant des logos propres.
  "mat-collections": "des", "mat-lettres": "mots-flash", "mat-tracer": "ecriture", "mat-ecrire-lettres": "ecriture", "mat-ecrire-nombres": "dictee-nombres",
  // v0.145 : points à relier et coloriage magique.
  "mat-points": "figures", "mat-coloriage": "arts-mots" };
const GEN_LOGOS = new Set(["prenom", "etiquettes-mots", "alphabet", "imagier", "compter", "nombres-cartes", "motifs", "trier", "puzzle",
  // v0.132 : logos propres des générateurs de v0.97 et v0.126-v0.131.
  "labyrinthe", "sudoku", "dominos", "loto", "anglais-bingo", "mots-croises", "anglais-exos", "anglais-lexique", "frise", "histoire-exos", "pays-capitales", "mot-parents", "diplomes", "calendrier", "etiquettes-cahiers", "numeration", "fractions", "mesures", "papier", "liste-classe", "jai-qui-a", "carte-muette",
  // v0.252
  "coloriages"]);
// Outils sans logo propre pour l'instant : logo de l'outil le plus proche.
const ICO_OUTIL = { "pause-active": "fete", "pause-musicale": "graphisme" }; // v0.257, en attendant des logos propres
export function appliquerIcones(outils, generateurs) {
  for (const o of outils) o.icone = ico(ICO_OUTIL[o.id] ?? o.id);
  for (const g of generateurs) g.icone = ico(GEN_LOGOS.has(g.id) ? `gen-${g.id}` : ICO_GEN[g.id] ?? g.id);
}
