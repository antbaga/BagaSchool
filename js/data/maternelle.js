// École maternelle (cycle 1) : domaines du programme, repères de fréquence et modèles d'emploi du temps.
//
// Programme : « Programme d'enseignement - École maternelle », d'après le BO n° 41 du 31 octobre 2024
// et le BO n° 19 du 7 mai 2026 (version consolidée Eduscol), en vigueur à la rentrée 2026.
// Les titres des domaines, des parties et des sous-parties sont recopiés mot pour mot de la table des matières
// et des intertitres du texte (lus le 3 décembre 2026). Le texte détaillé des objectifs n'a PAS pu être recopié
// (le PDF n'était lisible qu'en partie depuis l'environnement de développement) : il n'est donc pas intégré,
// pour ne rien inventer. L'enseignante peut ajouter les objectifs détaillés (Compétences > ajouter depuis le programme).
// Le programme ne parle pas de PS, MS, GS mais de repères d'âge : « À aborder avant 4 ans »,
// « À partir de 4 ans… », « À partir de 5 ans… ». Les intitulés ci-dessous valent pour les trois sections.

import { OBJECTIFS_MAT } from "./maternelle-objectifs.js";

export const SOURCE_MATERNELLE = {
  label: "Programme de l'école maternelle (cycle 1), en vigueur à la rentrée 2026",
  ref: "BO n° 41 du 31 octobre 2024 et BO n° 19 du 7 mai 2026",
  url: "https://eduscol.education.gouv.fr/sites/default/files/document/programme-cycle-1-consolide-127565.pdf",
};

export const NIVEAUX_MAT = ["PS", "MS", "GS"];

// court : nom utilisé comme « discipline » dans l'app (fiches, emploi du temps, compétences).
// parties : [titre, page, sous-parties[]] ; une partie sans sous-partie sert elle-même de repère.
export const DOMAINES_MAT = [
  { court: "Langage oral et écrit", nom: "Le développement et la structuration du langage oral et écrit", page: 6, couleur: "#f2678e", fond: "#ffe0ea",
    parties: [
      ["Acquérir le langage oral", 7, ["Enrichir son vocabulaire", "Développer sa syntaxe", "Articuler distinctement", "Produire des discours variés"]],
      ["Passer de l'oral à l'écrit : se préparer à apprendre à lire", 12, ["Acquérir les habiletés phonologiques et le principe alphabétique",
        "Écouter, identifier, discriminer et reproduire des sons", "Manipuler des syllabes orales puis des phonèmes", "Connaitre le nom des lettres",
        "Connaitre le son des lettres", "S'éveiller à la diversité linguistique", "Écouter et comprendre différentes formes d'écrits",
        "Initier un parcours de lecteur et une première culture littéraire"]],
      ["Passer de l'oral à l'écrit : se préparer à apprendre à écrire", 17, ["Apprendre le geste d'écriture", "Produire de premiers écrits"]],
    ] },
  { court: "Activités physiques", nom: "Agir, s'exprimer, comprendre à travers les activités physiques", page: 21, couleur: "#ec8a2e", fond: "#ffe9d2",
    parties: [["Se déplacer", 21], ["Construire des équilibres", 22], ["S'exprimer avec son corps", 23], ["Coopérer et s'opposer", 24]] },
  { court: "Activités artistiques", nom: "Agir, s'exprimer, comprendre à travers les activités artistiques", page: 26, couleur: "#b06ae0", fond: "#f1e3fb",
    parties: [["Arts visuels", 26], ["Les univers sonores", 30], ["Le spectacle vivant", 33]] },
  { court: "Outils mathématiques", nom: "L'acquisition des premiers outils mathématiques", page: 35, couleur: "#4f8fe8", fond: "#dfeaff",
    parties: [["Découvrir les nombres", 36], ["Utiliser les nombres pour résoudre des problèmes", 43], ["Explorer les solides et les formes planes", 46],
      ["Explorer des grandeurs : la longueur, la masse", 47], ["Se familiariser avec les motifs organisés", 49]] },
  { court: "Se repérer dans le temps et l'espace", nom: "Se repérer dans le temps et l'espace", page: 52, couleur: "#2aa8a8", fond: "#d9f2f2",
    parties: [["Se repérer dans le temps", 52], ["Se repérer dans l'espace", 54]] },
  { court: "Découvrir le monde", nom: "Découvrir le monde du vivant, de la matière et des objets", page: 58, couleur: "#3aa86a", fond: "#dcf3e2",
    parties: [["Découvrir le monde du vivant", 58], ["Découvrir le monde de la matière et des objets", 60]] },
];
export const DISCIPLINES_MAT = DOMAINES_MAT.map((d) => d.court);
export const domaineMat = (court) => DOMAINES_MAT.find((d) => d.court === court);
// Sous-parties officielles d'une partie (3e niveau des programmations, facultatif) : celles de la table des matières
// ci-dessus, sinon les intertitres des tableaux d'objectifs recopiés du programme (js/data/maternelle-objectifs.js).
const apos = (t) => t.replace(/\u2019/g, "'");
export const sousPartiesMat = (court, partie) => {
  const P = domaineMat(court)?.parties.find(([t]) => t === partie); if (!P) return [];
  if (P[2]?.length) return P[2];
  return [...new Set(OBJECTIFS_MAT.filter((o) => o[1] === court && apos(o[2]) === partie && o[3]).map((o) => apos(o[3]).split(" · ")[0]))];
};

// Repères pour le référentiel de compétences : un par sous-partie (ou par partie), pour chaque section.
// [niveau, discipline (domaine court), domaine (partie), sousDomaine, texte]
export const REPERES_MAT = NIVEAUX_MAT.flatMap((niv) => DOMAINES_MAT.flatMap((d) => d.parties.flatMap(([partie, , sous]) =>
  (sous?.length ? sous : [partie]).map((t) => [niv, d.court, sous?.length ? partie : d.nom, "", t]))));

// Ce que le programme demande de faire régulièrement (citations courtes, pages imprimées du programme).
// motif : mots repérés dans les créneaux de l'emploi du temps pour cocher le repère ; niv : sections concernées.
export const FREQUENCES_MAT = [
  { id: "eps", quand: "jour", titre: "Activité physique, 30 à 45 min effectives", cite: "l'éducation physique est quotidienne, d'une durée effective de trente à quarante-cinq minutes", page: 21,
    motif: /motricit|activit[ée]s? physique|eps\b|sport|parcours|danse|jeux? collectif|athl[ée]tisme|piscine|natation|gym|cirque|acrosport|jeux? d'opposition|jeux? traditionnel/i },
  { id: "histoire", quand: "jour", titre: "Une histoire ou un documentaire lu", cite: "Au moins une fois par jour, le professeur lit une histoire et/ou un texte documentaire aux élèves", page: 15,
    motif: /histoire|album|conte|lecture offerte|documentaire|compr[ée]hension de l'[ée]crit|lecture/i },
  { id: "plaisir", quand: "jour", titre: "Un temps de lecture pour le plaisir", cite: "Quotidiennement, le professeur offre à ses élèves un temps de lecture, sans questionnement", page: 15,
    motif: /plaisir|lecture offerte|sans questionnement|coin (lecture|biblioth)|biblioth[eè]que/i },
  { id: "langage", quand: "jour", titre: "Langage oral, vocabulaire", cite: "", page: 7,
    motif: /langage|vocabulaire|oral|mots? du jour|phonolog|lexique|comptine|chant|virelangue|regroupement/i },
  { id: "maths", quand: "jour", titre: "Mathématiques", cite: "", page: 35,
    motif: /math|nombre|num[ée]ration|quantit|probl[eè]me|forme|solide|grandeur|motif|comptage|outils math/i },
  { id: "geste", quand: "jour", titre: "Geste graphique et d'écriture", cite: "", page: 17,
    motif: /graphisme|graphique|[ée]criture|geste|encodage|tracer|dessin/i },
  { id: "dictee", quand: "semaine", titre: "Dictée à l'adulte, en petits groupes", cite: "Les élèves les pratiquent toutes les semaines.", page: 18,
    motif: /dict[ée]e [àa] l'adulte|dict[ée]e/i },
  { id: "memoriser", quand: "semaine", niv: ["MS", "GS"], titre: "Un texte à mémoriser", cite: "En moyenne et en grande section, les élèves mémorisent un texte par semaine.", page: 11,
    motif: /m[ée]moris|po[ée]sie|po[eè]me|comptine/i },
];
export const AUTRES_REPERES_MAT = [
  ["Un échange avec chaque élève", "des interactions entre le professeur et chacun des élèves doivent avoir lieu chaque jour", 9],
  ["Corpus de mots : deux par période en PS et MS, trois en GS", "enseigne, en petite et en moyenne sections, deux corpus de mots par période puis trois corpus en grande section", 7],
];

// Moments d'une journée de maternelle, proposés pour nommer les créneaux (saisie libre).
export const MOMENTS_MAT = ["Accueil", "Regroupement", "Rituels", "Ateliers", "Langage", "Phonologie", "Motricité", "Récréation", "Pause méridienne",
  "Sieste", "Temps calme", "Retour au calme", "Histoire", "Lecture pour le plaisir", "Comptine ou poème", "Arts visuels", "Univers sonores",
  "Explorer le monde", "Jeux libres", "Bilan de la journée", "Sortie"];

// Organisation d'un créneau en maternelle.
export const ORGANISATIONS = [["classe", "Classe entière"], ["demi", "Demi-groupe"], ["groupes", "Petits groupes"], ["ateliers", "Ateliers tournants"], ["individuel", "Individuel"]];

// Types d'ateliers (fiche « Ateliers de la semaine »). code : abréviation numérotée sur la fiche (AD1, AA1…).
export const TYPES_ATELIER = [
  { id: "dirige", nom: "Atelier dirigé", court: "Dirigé", code: "AD", qui: "avec l'enseignant·e", couleur: "#5b50d6", fond: "#e9e6ff" },
  { id: "atsem", nom: "Atelier avec l'ATSEM", court: "ATSEM", code: "AT", qui: "avec l'ATSEM", couleur: "#2a9696", fond: "#d9f2f2" },
  { id: "semi", nom: "Atelier semi-dirigé", court: "Semi-dirigé", code: "SD", qui: "l'adulte passe régulièrement", couleur: "#cc6a22", fond: "#fde3cf" },
  { id: "autonome", nom: "Atelier en autonomie", court: "Autonomie", code: "AA", qui: "sans adulte", couleur: "#3c9a55", fond: "#dcf3e2" },
];
export const COULEURS_GROUPES = [["Rouges", "#f28b82"], ["Bleus", "#7fb2f0"], ["Verts", "#8fd19e"], ["Jaunes", "#f7d154"], ["Violets", "#c39bea"], ["Oranges", "#f6ad6b"]];

// Modèles d'emploi du temps (semaine de 4 jours, 6 h par jour), à adapter. Inspirés des repères du programme
// (activité physique et histoire chaque jour, ateliers en petits groupes, sieste en PS).
// [début, fin, nom, précision, couleur (indice dans COULEURS), organisation, atsem, { jour: précision ou [nom, précision] propres à ce jour }]
const G = 7, B = 0, J = 4, V = 2, R = 5, P = 3; // gris, bleu, jaune, vert, rose, violet
export const MODELES_EDT_MAT = {
  PS: [
    ["08:30", "08:50", "Accueil", "jeux calmes, livres, puzzles", G, "classe", true],
    ["08:50", "09:10", "Regroupement", "rituels : moments de la journée, comptines, jeux de sons", B, "classe"],
    ["09:10", "10:00", "Ateliers", "un groupe avec l'enseignant·e (langage, nombres, graphisme), les autres avec l'ATSEM ou en espaces jeux", J, "ateliers", true],
    ["10:00", "10:30", "Récréation", "toilettes, habillage", G],
    ["10:30", "11:10", "Motricité", "30 à 45 min effectives", V, "classe"],
    ["11:10", "11:30", "Histoire", "lecture et compréhension", R, "classe"],
    ["11:30", "13:30", "Pause méridienne", "", G],
    ["13:30", "15:00", "Sieste", "un adulte reste auprès des enfants", G, "", true],
    ["15:00", "15:50", "Réveil échelonné", "jeux calmes, chacun à son rythme", G, "individuel", true],
    ["15:50", "16:10", "Regroupement", "bilan ; chants et comptines", B, "classe", false, { Mardi: "bilan ; rondes et jeux chantés", Jeudi: "bilan ; écoute des sons de l'école", Vendredi: "bilan ; petits instruments" }],
    ["16:10", "16:30", "Lecture pour le plaisir", "sans questionnement", R, "classe"],
  ],
  MS: [
    ["08:30", "08:45", "Accueil", "étiquettes-prénoms, jeux calmes", G, "classe", true],
    ["08:45", "09:05", "Regroupement", "rituel de la semaine (hier, aujourd'hui, demain), mots du jour", B, "classe"],
    ["09:05", "09:20", "Langage", "vocabulaire, jeux de sons", B, "classe"],
    ["09:20", "10:05", "Ateliers", "nombres, graphisme, essais d'écriture ; un groupe avec l'enseignant·e", J, "ateliers", true],
    ["10:05", "10:35", "Récréation", "toilettes, habillage", G],
    ["10:35", "11:15", "Motricité", "30 à 45 min effectives", V, "classe"],
    ["11:15", "11:30", "Histoire", "lecture et compréhension", R, "classe"],
    ["11:30", "13:30", "Pause méridienne", "", G],
    ["13:30", "13:45", "Retour au calme", "écoute", G, "classe"],
    ["13:45", "14:00", "Comptine ou poème", "le texte de la semaine, à mémoriser", B, "classe"],
    ["14:00", "14:50", "Ateliers", "problèmes ; un petit groupe avec l'enseignant·e, les autres en espaces jeux", J, "ateliers", true, { Mardi: "dictée à l'adulte ; un petit groupe avec l'enseignant·e, les autres en espaces jeux", Vendredi: "dictée à l'adulte ; un petit groupe avec l'enseignant·e, les autres en espaces jeux" }],
    ["14:50", "15:20", "Récréation", "", G],
    ["15:20", "16:00", "Arts visuels", "dessin, graphisme, compositions", P, "groupes", true, { Mardi: ["Le vivant", "animaux, plantes, corps humain"], Jeudi: ["Univers sonores", "chant, écoute, instruments"], Vendredi: ["Objets et matière", "objets, matière, espace"] }],
    ["16:00", "16:15", "Bilan de la journée", "", B, "classe"],
    ["16:15", "16:30", "Lecture pour le plaisir", "sans questionnement", R, "classe"],
  ],
  GS: [
    ["08:30", "08:45", "Accueil", "étiquettes-prénoms, jeux calmes", G, "classe", true],
    ["08:45", "09:05", "Regroupement", "rituels : appel, date, mots du jour", B, "classe"],
    ["09:05", "09:20", "Phonologie", "sons, syllabes, lettres", B, "classe"],
    ["09:20", "10:05", "Ateliers", "écriture, encodage, nombres ; un groupe avec l'enseignant·e", J, "ateliers", true],
    ["10:05", "10:35", "Récréation", "", G],
    ["10:35", "11:15", "Motricité", "30 à 45 min effectives", V, "classe"],
    ["11:15", "11:30", "Histoire", "lecture et compréhension", R, "classe"],
    ["11:30", "13:30", "Pause méridienne", "", G],
    ["13:30", "13:45", "Retour au calme", "écoute, relaxation", G, "classe"],
    ["13:45", "14:00", "Comptine ou poème", "le texte de la semaine, à mémoriser", B, "classe"],
    ["14:00", "14:50", "Ateliers", "problèmes ; en petits groupes avec l'enseignant·e, les autres en espaces jeux", J, "ateliers", true, { Mardi: "dictée à l'adulte ; en petits groupes avec l'enseignant·e", Vendredi: "dictée à l'adulte ; en petits groupes avec l'enseignant·e" }],
    ["14:50", "15:20", "Récréation", "", G],
    ["15:20", "16:00", "Arts visuels", "dessin, graphisme, compositions", P, "groupes", true, { Mardi: ["Le vivant", "animaux, plantes, corps humain"], Jeudi: ["Univers sonores", "chant, écoute, instruments"], Vendredi: ["Objets et matière", "objets, matière, espace"] }],
    ["16:00", "16:15", "Bilan de la journée", "", B, "classe"],
    ["16:15", "16:30", "Lecture pour le plaisir", "sans questionnement", R, "classe"],
  ],
};
