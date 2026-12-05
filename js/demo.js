// Exemple complet (v0.136) : une classe de CM1 fictive, comme celle d'une vraie enseignante, qui remplit
// toutes les pages de l'app. Prénoms inventés. Rien n'est envoyé : tout est écrit sur l'appareil par app.js.
// - Calcul pur et déterministe (même date + même zone = même exemple) : les dates partent du jour du chargement,
//   pour que l'exemple reste actuel (cahier journal depuis la rentrée, semaine prochaine préparée).
// - Les objectifs des programmations sont placés semaine par semaine (progression) et repris dans le cahier
//   journal ; ce qui est passé est coché « fait », donc le tableau des programmations se coche tout seul.
// - Compétences : identifiants du référentiel (js/competences.js), filtrés par x.existe au cas où.
// x = { uid, aujourdhui, annee, statutJour, semainesPeriode, addDays, lundiDe, jourDe, existe, couleurs }

const G = (n) => `fr-c3-cm1-grammaireetorthographegrammaticale-${n}`, L = (n) => `fr-c3-cm1-lecture-${n}`, E = (n) => `fr-c3-cm1-ecriture-${n}`;
const V = (n) => `fr-c3-cm1-vocabulaire-${n}`, O = (n) => `fr-c3-cm1-oral-${n}`, N = (n) => `ma-c3-cm1-nombres-${n}`, M = (n) => `ma-c3-cm1-grandeursetmesures-${n}`;

// Élèves : prénom, aisance (0 à 1, pilote résultats, lecture, comportement), cantine (jours où il ou elle mange).
const ELEVES = [
  ["Adam", 0.62], ["Ambre", 0.81], ["Anaïs", 0.55], ["Arthur", 0.74], ["Chloé", 0.9], ["Clément", 0.48], ["Elena", 0.68],
  ["Ethan", 0.58], ["Gabriel", 0.85], ["Hugo", 0.4], ["Inès", 0.45], ["Jade", 0.77], ["Kylian", 0.33], ["Léa", 0.7],
  ["Lina", 0.64], ["Louis", 0.52], ["Lucas", 0.38], ["Maël", 0.72], ["Manon", 0.88], ["Nathan", 0.6], ["Noé", 0.66],
  ["Rose", 0.79], ["Sacha", 0.5], ["Yasmine", 0.83], ["Zoé", 0.57],
];
const SANS_CANTINE = ["Ambre", "Clément", "Jade", "Louis", "Rose", "Sacha"];

// Fiches élèves (suivi) : quelques élèves seulement, comme dans une vraie classe.
const FICHES = {
  "Inès": { dispositifs: ["PAP"], pointsForts: "Très investie à l'oral, bonnes idées en production d'écrit, aime dessiner.", difficultes: "Dyslexie : lecture lente et coûteuse, confusions de sons (f/v, ch/j), copie longue.",
    amenagements: "Textes en police agrandie et interligne 1,5. Consignes lues à voix haute. Moins d'exercices, même objectif. Dictées à trous. Temps supplémentaire aux évaluations.",
    notes: [[-60, "Échange avec la famille", "Rencontre avec la maman : le PAP de l'an dernier est reconduit, suivi orthophonique le mardi soir."], [-25, "Progrès", "Lit son texte de lecture à voix haute devant la classe pour la première fois, avec fierté."]],
    bilans: [{ type: "Orthophonie", j: -300, qui: "Orthophoniste libérale", texte: "Dyslexie phonologique. Suivi hebdomadaire.", enCours: true, texte2: "Point avec l'orthophoniste avant les vacances d'hiver.", suite: 70 }] },
  "Lucas": { dispositifs: ["PPRE"], pointsForts: "Bon en calcul mental, rapide sur les tables de 2, 5 et 10. Toujours volontaire pour aider à ranger.", difficultes: "Numération au-delà de 10 000, sens des opérations, problèmes en deux étapes. Se décourage vite.",
    amenagements: "Matériel de numération et tableau des nombres à disposition. Problèmes découpés en étapes. Valoriser chaque réussite.",
    notes: [[-48, "Difficulté", "Évaluation diagnostique : numération et problèmes non atteints. PPRE mis en place pour la période 1 et 2."], [-12, "Progrès", "Range correctement les nombres jusqu'à 99 999 dans le tableau. À consolider."]], bilans: [] },
  "Kylian": { dispositifs: ["RASED"], pointsForts: "Très bon en EPS, fair-play, apprécié des autres.", difficultes: "Compréhension en lecture, attention en fin de matinée, travail souvent inachevé.",
    amenagements: "Placé devant, près du tableau. Consignes reformulées individuellement. Aide du maître E du RASED le jeudi matin (groupe de 4).",
    notes: [[-40, "Équipe éducative", "Demande d'aide au RASED envoyée, acceptée. Prise en charge à partir de la semaine suivante."], [-8, "Échange avec la famille", "Appel du papa : Kylian se couche tard en semaine. Proposé un rendez-vous."]], bilans: [] },
  "Noé": { dispositifs: ["PAI"], pointsForts: "Curieux, pose beaucoup de questions en sciences.", difficultes: "", amenagements: "Allergie à l'arachide : trousse d'urgence dans le placard de la classe (étagère du haut), protocole affiché. Prévenir pour les goûters et les sorties.",
    notes: [[-70, "Remarque", "PAI signé avec la famille et le médecin scolaire. Trousse vérifiée (date de péremption : juin)."]], bilans: [] },
  "Chloé": { dispositifs: [], pointsForts: "Lectrice passionnée, très à l'aise dans toutes les matières. Aide volontiers ses camarades.", difficultes: "", amenagements: "Défis et travaux d'approfondissement quand elle a fini (fichier de problèmes défis).",
    notes: [[-20, "Remarque", "Propose de présenter un exposé sur les châteaux forts. Accepté pour la semaine prochaine."]], bilans: [] },
  "Hugo": { dispositifs: [], pointsForts: "Très habile de ses mains : maquettes, arts plastiques.", difficultes: "Orthographe et soin. Oublie souvent ses affaires.", amenagements: "Liste de matériel collée dans l'agenda.",
    notes: [[-15, "Échange avec la famille", "Mot dans le cahier de liaison : cahier du jour oublié trois fois cette semaine."]], bilans: [] },
};

// Programmations : par période, [cible, compétence (grand titre), compétences du référentiel, objectifs].
// La cible dit sur quel créneau de l'emploi du temps l'objectif est travaillé.
const PROG = {
  "Français": [
    [
      ["langue", "La phrase", [G(1), G(2)], ["Reconnaître une phrase : majuscule, point, sens", "Les types de phrases : déclarative, interrogative, injonctive", "Les formes affirmative et négative", "Transformer une phrase d'un type ou d'une forme à l'autre"]],
      ["langue", "Le verbe et son sujet", [G(3), G(4), G(5)], ["Identifier le verbe conjugué et trouver son infinitif", "Trouver le sujet du verbe avec « c'est… qui »", "Les différents sujets : pronom, groupe nominal, nom propre"]],
      ["lecture", "Lire une œuvre longue : Le Petit Nicolas", [L(6), L(12), L(15)], ["Entrer dans le livre : couverture, auteurs, illustrations", "Qui raconte ? Le narrateur et les personnages", "Comprendre l'humour : ce que Nicolas ne dit pas", "Débat : la bande de copains de Nicolas"]],
      ["lecture", "Lire à voix haute", [L(1), L(4), L(5)], ["Préparer la lecture d'un passage : pauses, liaisons", "Lire un dialogue à plusieurs voix", "Lecture offerte aux CP de l'école"]],
      ["ecrit", "Raconter un souvenir", [E(7), E(9)], ["Le récit de la rentrée : brouillon", "Améliorer son texte avec une grille de relecture", "Copier et illustrer son texte au propre"]],
    ],
    [
      ["langue", "Les classes de mots", [G(8), G(9), G(10)], ["Nom commun et nom propre", "Les déterminants : articles, possessifs, démonstratifs", "L'adjectif qualificatif", "Le groupe nominal : nom noyau, déterminant, adjectif"]],
      ["langue", "Le présent de l'indicatif", [G(23), G(24)], ["Le présent des verbes en -er", "Le présent de être, avoir, aller, faire", "Le présent des verbes en -ir comme finir"]],
      ["lecture", "Lire des textes documentaires", [L(8), L(10), L(11)], ["Lire un documentaire : titre, intertitres, légendes", "Trouver une information dans un document composite", "Le château fort : prendre des notes"]],
      ["lecture", "Lire un conte : les contes de Noël", [L(7), L(9), L(14)], ["Reconnaître un conte : formules, personnages, structure", "Comprendre les intentions des personnages", "Lecture en réseau : comparer trois contes"]],
      ["ecrit", "Écrire un texte documentaire", [E(3), E(10)], ["Écrire une fiche documentaire sur un animal", "Relire et corriger sa fiche à deux"]],
    ],
    [
      ["langue", "L'accord dans le groupe nominal", [G(18), G(19), G(20)], ["Le genre et le nombre du nom", "Accorder le déterminant et l'adjectif avec le nom", "La chaîne d'accords dans le groupe nominal"]],
      ["langue", "L'imparfait", [G(24), G(25)], ["L'imparfait des verbes en -er", "L'imparfait des verbes fréquents", "Présent ou imparfait ? Raconter au passé"]],
      ["lecture", "Lire un roman policier", [L(6), L(7), L(9)], ["Les indices et l'enquête", "Faire des hypothèses sur le coupable", "Écrire le résumé d'un chapitre"]],
      ["ecrit", "Écrire la suite d'un récit", [E(8), E(11)], ["Imaginer la suite d'une enquête", "Organiser son texte en paragraphes"]],
    ],
    [
      ["langue", "Les compléments", [G(6), G(7)], ["Le complément d'objet direct et indirect", "Les compléments circonstanciels de temps et de lieu", "Déplacer et supprimer les compléments"]],
      ["langue", "Le futur et le passé composé", [G(22), G(24), G(25)], ["Le futur des verbes fréquents", "Le passé composé avec avoir", "Le passé composé avec être : l'accord du participe"]],
      ["lecture", "Lire de la poésie", [L(4), O(6)], ["Découvrir un recueil : Jacques Prévert", "Dire un poème devant la classe", "Écrire un poème à la manière de"]],
      ["ecrit", "Écrire une lettre", [E(7), E(10)], ["Les codes de la lettre", "Écrire à nos correspondants"]],
    ],
    [
      ["langue", "Les pronoms", [G(12), G(13), G(14)], ["Pronoms sujets et pronoms compléments", "Remplacer un groupe nominal par un pronom", "Éviter les répétitions dans un texte"]],
      ["lecture", "Lire du théâtre", [L(9), O(6)], ["Les codes du texte théâtral", "Jouer une scène", "Préparer le spectacle de fin d'année"]],
      ["ecrit", "Écrire une saynète", [E(7), E(9)], ["Écrire un dialogue de théâtre", "Mettre en scène sa saynète"]],
    ],
  ],
  "Mathématiques": [
    [
      ["maths", "Les nombres jusqu'à 999 999", [N(3), N(4), N(5), N(6)], ["Lire et écrire les nombres jusqu'à 999 999", "Valeur des chiffres : le tableau de numération", "Décomposer un nombre de plusieurs façons", "Comparer, ranger, encadrer les grands nombres", "Placer des nombres sur une droite graduée"]],
      ["maths", "Addition et soustraction", [N(41), N(43), N(47)], ["Additionner des grands nombres en colonnes", "Soustraire en colonnes avec retenue", "Problèmes additifs : parties-tout et comparaison"]],
      ["maths", "Repérage et droites", [], ["Droites perpendiculaires : l'équerre", "Droites parallèles"]],
    ],
    [
      ["maths", "La multiplication", [N(37), N(38), N(44)], ["Les tables de multiplication : réviser et mémoriser", "Multiplier par 10, 100, 1 000", "La multiplication posée à un chiffre", "La multiplication posée à deux chiffres"]],
      ["maths", "Les longueurs et le périmètre", [M(1), M(2), M(7), M(8)], ["Unités de longueur : du mm au km", "Convertir avec le tableau des longueurs", "Le périmètre d'un polygone"]],
      ["maths", "Résoudre des problèmes", [N(48), N(49)], ["Problèmes en deux étapes : schématiser", "Problèmes multiplicatifs"]],
    ],
    [
      ["maths", "Les fractions", [N(14), N(15), N(17), N(20)], ["Partager l'unité : la fraction", "Lire et écrire des fractions", "Fractions et droite graduée", "Comparer des fractions simples"]],
      ["maths", "La division", [N(46), N(12)], ["Partager et grouper : le sens de la division", "La division posée à un chiffre"]],
      ["maths", "Les angles", [M(23), M(25)], ["Angle droit, aigu, obtus", "Comparer des angles"]],
    ],
    [
      ["maths", "Les nombres décimaux", [N(23), N(24), N(28)], ["Les fractions décimales", "Du dixième au centième : l'écriture à virgule", "Comparer et ranger des nombres décimaux"]],
      ["maths", "Masses et contenances", [M(10), M(11), M(16)], ["Unités de masse", "Unités de contenance", "Problèmes de mesures"]],
      ["maths", "Les figures planes", [], ["Le cercle : centre, rayon, diamètre", "Reproduire une figure sur quadrillage"]],
    ],
    [
      ["maths", "Calculer avec les décimaux", [N(43), N(45)], ["Additionner et soustraire des décimaux", "Multiplier un décimal par un entier"]],
      ["maths", "Les aires", [M(20), M(21), M(22)], ["Comparer des aires", "Mesurer une aire en carreaux, en cm²"]],
      ["maths", "Le temps et les durées", [M(26), M(28)], ["Lire l'heure et calculer une durée", "Problèmes de durées"]],
    ],
  ],
  "Histoire-géographie": [
    [
      ["histoire", "Vivre au Moyen Âge (XIe-XIIIe siècle)", [], ["Situer le Moyen Âge sur la frise (476-1492)", "Le château fort et la vie des seigneurs", "La vie des paysans au village", "L'abbaye de Cluny et la vie des moines"]],
      ["geo", "Se nourrir dans le monde", [], ["Ce que l'on mange ici et ailleurs", "D'où viennent nos aliments ?", "Manger à sa faim : des inégalités dans le monde"]],
    ],
    [
      ["histoire", "Vivre au Moyen Âge (XIe-XIIIe siècle)", [], ["Les villes se développent : métiers et marchés", "Art roman et art gothique", "Notre-Dame de Paris : une cathédrale gothique"]],
      ["geo", "Se déplacer dans le monde", [], ["Les moyens de transport ici et ailleurs", "Un grand port et un grand aéroport", "Se déplacer en ville"]],
    ],
    [
      ["histoire", "La monarchie (XVIe-XVIIe siècle)", [], ["François Ier et Léonard de Vinci", "Henri IV et l'édit de Nantes (1598)", "Louis XIV et Versailles"]],
      ["geo", "Communiquer dans le monde", [], ["Internet et les réseaux dans le monde", "Tout le monde n'est pas connecté"]],
    ],
    [
      ["histoire", "Le temps des grandes explorations", [], ["1492 : Christophe Colomb arrive en Amérique", "Le tour du monde de Magellan (1519-1522)", "Les empires coloniaux et le Code noir (1685)"]],
      ["geo", "Habiter le monde", [], ["Habiter une très grande ville", "Habiter un espace rural"]],
    ],
    [
      ["histoire", "1789 : la Révolution française", [], ["Les cahiers de doléances et les États généraux", "14 juillet 1789 : la prise de la Bastille", "La Déclaration des droits de l'homme et du citoyen"]],
      ["geo", "Les inégalités dans le monde", [], ["Comparer les modes de vie", "Des solutions pour réduire les inégalités"]],
    ],
  ],
  "Sciences et technologie": [
    [["sciences", "La matière et ses états", [], ["Les trois états de l'eau", "Fusion et solidification : expérience", "Le cycle de l'eau"]], ["sciences", "Le vivant", [], ["Classer les êtres vivants"]]],
    [["sciences", "Les mélanges", [], ["Mélanges et solutions : l'eau salée", "Séparer un mélange : filtration, décantation"]], ["sciences", "Le corps humain", [], ["La digestion : le trajet des aliments", "Une alimentation équilibrée"]]],
    [["sciences", "L'électricité", [], ["Le circuit électrique simple", "Conducteurs et isolants", "Les dangers de l'électricité"]]],
    [["sciences", "Le vivant et son environnement", [], ["Les besoins des végétaux : semis", "Les chaînes alimentaires"]]],
    [["sciences", "La Terre dans le système solaire", [], ["Le système solaire", "Le jour et la nuit", "Les saisons"]]],
  ],
  "Langues vivantes": [
    [["anglais", "Se présenter", [], ["Hello! Greetings and introductions", "My name is… I'm … years old", "Numbers 1 to 20"]], ["anglais", "L'école", [], ["Classroom objects", "Classroom instructions"]]],
    [["anglais", "La famille", [], ["My family: the family tree", "Have you got a brother?"]], ["anglais", "Noël au Royaume-Uni", [], ["Christmas traditions in the UK", "Christmas song"]]],
    [["anglais", "Les vêtements et la météo", [], ["Clothes", "What's the weather like today?"]]],
    [["anglais", "La nourriture", [], ["Food and drinks", "I like… I don't like…"]]],
    [["anglais", "Les animaux", [], ["Animals and body parts", "Can you swim?"]]],
  ],
  "EMC": [
    [["emc", "Vivre ensemble dans la classe", [], ["Les règles de la classe", "Élire les délégués", "Le conseil de classe"]]],
    [["emc", "Respecter les autres", [], ["Le harcèlement : en parler", "Les émotions : les reconnaître et les dire"]]],
    [["emc", "La République et ses symboles", [], ["Les symboles de la République", "Liberté, égalité, fraternité"]]],
    [["emc", "Les droits de l'enfant", [], ["La Convention internationale des droits de l'enfant", "Débat : les droits et les devoirs"]]],
    [["emc", "Agir pour l'environnement", [], ["Le tri des déchets à l'école", "Un projet pour la planète"]]],
  ],
};

// Emploi du temps (4 jours). [début, fin, discipline, libellé, cible]
const MATIN = [
  ["08:30", "08:45", "Mathématiques", "Calcul mental", "calcul"],
  ["08:45", "09:30", "Français", "Étude de la langue", "langue"],
  ["09:30", "10:15", "Français", "Lecture et compréhension", "lecture"],
  ["10:15", "10:30", "Récréation", "", ""],
  ["10:30", "11:30", "Mathématiques", "", "maths"],
];
const APREM = {
  Lundi: [["13:30", "14:15", "Français", "Production d'écrit", "ecrit"], ["14:15", "15:00", "Histoire-géographie", "Histoire", "histoire"], ["15:00", "15:15", "Récréation", "", ""], ["15:15", "16:30", "EPS", "", "eps"]],
  Mardi: [["13:30", "14:15", "Langues vivantes", "Anglais", "anglais"], ["14:15", "15:00", "Sciences et technologie", "", "sciences"], ["15:00", "15:15", "Récréation", "", ""], ["15:15", "16:30", "Arts plastiques", "", "arts"]],
  Jeudi: [["13:30", "14:15", "EMC", "", "emc"], ["14:15", "15:00", "Histoire-géographie", "Géographie", "geo"], ["15:00", "15:15", "Récréation", "", ""], ["15:15", "16:30", "EPS", "", "eps"]],
  Vendredi: [["13:30", "14:15", "Langues vivantes", "Anglais", "anglais"], ["14:15", "15:00", "Sciences et technologie", "", "sciences"], ["15:00", "15:15", "Récréation", "", ""], ["15:15", "16:00", "Éducation musicale", "Chorale", "musique"], ["16:00", "16:30", "Français", "Lecture offerte", "offerte"]],
};
const COUL = { "Français": 5, "Mathématiques": 0, "Récréation": 7, "Histoire-géographie": 4, "EMC": 4, "Sciences et technologie": 2, "Langues vivantes": 3, "EPS": 1, "Arts plastiques": 6, "Éducation musicale": 6 };

// Contenus des créneaux sans objectif de programmation (par cible), par période quand c'est utile.
const BANQUE = {
  calcul: ["Tables de 6 et 7 au furet", "Ajouter 9, 19, 29", "Doubles et moitiés", "Multiplier par 10 et par 100", "Compléments à 100", "Problèmes oraux en une étape", "Tables de 8 et 9 sur l'ardoise", "Multiplier par 5", "Soustraire 9, 19, 29", "Ordre de grandeur d'un résultat", "Le compte est bon", "Tables mélangées : défi chronométré"],
  eps: [["Athlétisme : courses de vitesse et relais", "Jeux collectifs : la balle au capitaine", "Athlétisme : sauts en longueur"], ["Gymnastique : roulades et équilibres", "Jeux d'opposition : la lutte", "Gymnastique : enchaînement de trois éléments"], ["Danse : créer une phrase dansée", "Jeux collectifs : le handball"], ["Course d'orientation dans l'école", "Jeux de raquettes : le badminton"], ["Athlétisme : le lancer", "Jeux traditionnels", "Rencontre sportive inter-écoles"]],
  arts: [["Autoportrait aux crayons de couleur", "Les couleurs primaires et secondaires", "Lettrine enluminée à la manière des moines copistes"], ["Vitrail en papier à la manière de Chartres", "Blason du chevalier", "Cartes de vœux"], ["Portrait à la manière d'Arcimboldo"], ["Paysage à la manière des impressionnistes"], ["Land art dans la cour", "Décors du spectacle"]],
  musique: [["Chant : apprendre le refrain", "Écoute : musique du Moyen Âge"], ["Chorale : chants de fin d'année", "Écoute : Casse-Noisette de Tchaïkovski"], ["Chant en canon", "Écoute : Le Carnaval des animaux"], ["Rythmes avec les percussions corporelles"], ["Répétition du spectacle"]],
  offerte: ["Lecture offerte : Les Contes du chat perché", "Lecture offerte : Charlie et la chocolaterie", "Lecture offerte : Le Petit Prince", "Lecture offerte : Matilda", "Lecture offerte : L'Œil du loup", "Lecture offerte et bilan de la semaine"],
  langue: ["Dictée flash et révisions", "Jogging d'écriture", "Révisions de la période"],
  lecture: ["Lecture silencieuse : livres de la bibliothèque", "Rallye lecture", "Fluence : lecture répétée en binômes"],
  ecrit: ["Jogging d'écriture", "Atelier d'écriture : une image, une histoire"],
  maths: ["Révisions et problèmes du jour", "Ateliers de calcul : jeux de cartes", "Fichier de problèmes"],
  histoire: ["Frise chronologique : révisions", "Exposés des élèves"], geo: ["Lecture de cartes", "Révisions avec le globe"],
  sciences: ["Le cahier d'expériences : relecture", "Visionnage d'une vidéo documentaire et débat"],
  anglais: ["Songs and games", "Révision du vocabulaire avec les flashcards"], emc: ["Conseil de classe", "Débat philo : qu'est-ce qu'un ami ?"],
};
const SUITES = ["", " : entraînement", " : entraînement différencié", " : réinvestissement", " : évaluation flash"];
const DIFF = {
  langue: "Inès : texte agrandi et consignes lues, exercices 1 et 2 seulement. Chloé et Manon : exercice défi.",
  maths: "Lucas et Kylian : avec le matériel de numération, en petit groupe avec moi. Les autres en autonomie sur la fiche.",
  lecture: "Inès et Hugo : texte lu une première fois avec moi. Questions à l'oral pour Kylian.",
};

// Fiches de préparation (rattachées à un objectif : [discipline, titre de l'objectif]).
const FICHES_PREP = [
  { lien: ["Français", "Trouver le sujet du verbe avec « c'est… qui »"], titre: "Le sujet du verbe", domaine: "Grammaire et orthographe grammaticale", duree: "45 min", sequence: "Le verbe et son sujet", numSeance: "2", typeSeance: "Découverte",
    objectif: "Identifier le sujet d'un verbe conjugué en utilisant la manipulation « c'est… qui ».", competences: [G(4), G(21)], materiel: "Phrases sur bandes, étiquettes, affiche « Le sujet », cahier de règles",
    phases: [["Rappel / réactivation", "Le verbe conjugué", "5 min", "Collectif", "Oral", "Retrouver les verbes de trois phrases au tableau, donner leur infinitif.", "", "", ""],
      ["Découverte", "Qui fait l'action ?", "10 min", "Binômes", "Oral", "Phrases sur bandes : pour chacune, on cherche qui fait l'action. Mise en évidence avec « c'est… qui ».", "J'encadre le sujet, je souligne le verbe.", "Le sujet est trouvé dans 4 phrases sur 5.", "Inès : phrases lues par son binôme."],
      ["Mise en commun", "", "10 min", "Collectif", "Oral", "Comparaison des réponses ; cas du sujet placé après le verbe (« Dans la forêt vivent des loups. »).", "", "", ""],
      ["Institutionnalisation", "Trace écrite", "5 min", "Collectif", "Écrit", "Construction de la règle avec les élèves.", "", "", ""],
      ["Entraînement", "", "15 min", "Individuel", "Écrit", "Exercices 1 à 4 de la fiche.", "", "", "Défi : écrire trois phrases avec le sujet après le verbe."]],
    traceEcrite: "Le sujet est le mot ou le groupe de mots qui fait l'action du verbe. Pour le trouver, je pose la question « Qui est-ce qui… ? » ou j'encadre avec « C'est… qui ». Le sujet peut être un pronom, un nom propre ou un groupe nominal.",
    bilan: "Bonne séance. La manipulation « c'est… qui » a bien fonctionné. Reprendre le sujet inversé avec Lucas, Hugo et Kylian." },
  { lien: ["Mathématiques", "Valeur des chiffres : le tableau de numération"], titre: "Le tableau de numération", domaine: "Nombres, calcul et résolution de problèmes", duree: "60 min", sequence: "Les nombres jusqu'à 999 999", numSeance: "2", typeSeance: "Découverte",
    objectif: "Connaître la valeur de chaque chiffre selon sa position dans un nombre jusqu'à 999 999.", competences: [N(5), N(3)], materiel: "Tableau de numération affiché, étiquettes-nombres, ardoises", outil: "tableau-nombres",
    phases: [["Rituel", "Dictée de nombres", "5 min", "Individuel", "Écrit", "Cinq nombres dictés sur l'ardoise.", "", "", ""],
      ["Mise en situation", "Le nombre mystère", "10 min", "Collectif", "Oral", "« J'ai 4 centaines de mille, 0 dizaine de mille… » : trouver le nombre.", "", "", ""],
      ["Recherche", "", "15 min", "Groupes", "Écrit", "Chaque groupe place ses étiquettes dans le tableau et écrit le nombre en chiffres et en lettres.", "Je place chaque chiffre dans la bonne colonne.", "", "Lucas : avec le matériel de numération."],
      ["Mise en commun", "", "10 min", "Collectif", "Oral", "Le rôle du zéro ; classe des mille et classe des unités simples.", "", "", ""],
      ["Entraînement", "", "20 min", "Individuel", "Écrit", "Fiche d'exercices : chiffre des… / nombre de…", "", "8 réponses justes sur 10.", ""]],
    traceEcrite: "Dans un nombre, la valeur d'un chiffre dépend de sa place. Le chiffre des centaines de 348 512 est 5 ; le nombre de centaines est 3 485.", bilan: "Confusion entre « chiffre des » et « nombre de » pour un tiers de la classe : à reprendre en calcul mental." },
  { lien: ["Histoire-géographie", "Le château fort et la vie des seigneurs"], titre: "Le château fort", domaine: "Histoire", duree: "45 min", sequence: "Vivre au Moyen Âge", numSeance: "2", typeSeance: "Découverte",
    objectif: "Décrire un château fort et comprendre le rôle du seigneur.", competences: [], materiel: "Image de la cité de Carcassonne (Mes documents), schéma légendé, documentaire",
    phases: [["Mise en situation", "Observer", "10 min", "Collectif", "Oral", "Projection de la cité de Carcassonne : qu'observez-vous ? À quoi servent ces murs ?", "", "", ""],
      ["Recherche", "Légender", "15 min", "Binômes", "Écrit", "Légender le schéma du château avec le texte documentaire : donjon, courtine, douves, pont-levis, chemin de ronde.", "", "", ""],
      ["Mise en commun", "", "10 min", "Collectif", "Oral", "Correction au TBI. Pourquoi le château est-il construit en hauteur ?", "", "", ""],
      ["Institutionnalisation", "", "10 min", "Collectif", "Écrit", "Lecture et copie de la trace écrite.", "", "", ""]],
    traceEcrite: "Au Moyen Âge, le seigneur vit dans un château fort. Il protège les paysans de sa seigneurie, qui lui doivent en échange des impôts et des corvées. Le château est construit pour se défendre : donjon, murailles, douves, pont-levis.", bilan: "Très bonne participation. Exposé de Chloé la semaine prochaine." },
  { lien: ["Sciences et technologie", "Fusion et solidification : expérience"], titre: "Fusion et solidification", domaine: "La matière", duree: "45 min", sequence: "La matière et ses états", numSeance: "2", typeSeance: "Investigation (sciences)",
    objectif: "Observer le passage de l'état solide à l'état liquide et inversement ; mesurer la température de fusion de la glace.", competences: [], materiel: "Glaçons, thermomètres, gobelets, congélateur de la salle des maîtres, cahier d'expériences", outil: "etats-eau",
    phases: [["Mise en situation", "Question de départ", "5 min", "Collectif", "Oral", "Que se passe-t-il quand on sort un glaçon du congélateur ?", "", "", ""],
      ["Recherche", "Hypothèses", "10 min", "Groupes", "Écrit", "Chaque groupe écrit ses hypothèses et propose une expérience.", "", "", ""],
      ["Expérimentation", "", "15 min", "Groupes", "", "Relevé de la température toutes les 3 minutes ; dessin d'observation.", "Je note mes mesures dans le tableau.", "", ""],
      ["Mise en commun", "Résultats", "10 min", "Collectif", "Oral", "La glace fond à 0 °C ; la température reste stable pendant la fusion.", "", "", ""],
      ["Institutionnalisation", "", "5 min", "Collectif", "Écrit", "Schéma des changements d'état.", "", "", ""]],
    traceEcrite: "L'eau peut être solide (glace), liquide ou gazeuse (vapeur d'eau). La glace fond à 0 °C : c'est la fusion. L'eau liquide devient solide à 0 °C : c'est la solidification.", bilan: "Un groupe a renversé son gobelet : prévoir des plateaux." },
  { lien: ["Mathématiques", "La multiplication posée à deux chiffres"], titre: "Multiplication posée à deux chiffres", domaine: "Nombres, calcul et résolution de problèmes", duree: "60 min", sequence: "La multiplication", numSeance: "4", typeSeance: "Découverte",
    objectif: "Poser et effectuer une multiplication par un nombre à deux chiffres.", competences: [N(44)], materiel: "Affiche de la technique, ardoises, fiche d'exercices", outil: "pose",
    phases: [["Rappel / réactivation", "", "10 min", "Collectif", "Oral", "Multiplier par 10, par 20, par 30 en calcul mental.", "", "", ""],
      ["Recherche", "", "15 min", "Binômes", "Écrit", "Calculer 34 × 26 avec la méthode de son choix (décomposition, tableau).", "", "", ""],
      ["Mise en commun", "", "10 min", "Collectif", "Oral", "Du calcul en ligne à la technique posée : le décalage du zéro.", "", "", ""],
      ["Entraînement", "", "25 min", "Individuel", "Écrit", "Cinq multiplications posées, de difficulté croissante.", "", "4 sur 5 justes.", "Lucas et Kylian : tables à disposition, deux opérations seulement."]],
    traceEcrite: "Pour multiplier par 26, je multiplie par 6, puis par 20 (je mets un zéro et je multiplie par 2), puis j'additionne les deux résultats.", bilan: "" },
  { lien: ["Français", "Les déterminants : articles, possessifs, démonstratifs"], titre: "Les déterminants", domaine: "Grammaire et orthographe grammaticale", duree: "45 min", sequence: "Les classes de mots", numSeance: "2", typeSeance: "Découverte",
    objectif: "Identifier et nommer les articles, les déterminants possessifs et démonstratifs.", competences: [G(10), G(17)], materiel: "Texte du jour, étiquettes-mots, affiche des déterminants",
    phases: [["Rappel / réactivation", "", "5 min", "Collectif", "Oral", "Qu'est-ce qu'un nom ? Retrouver les noms du texte.", "", "", ""],
      ["Recherche", "Trier les petits mots", "15 min", "Groupes", "Écrit", "Trier les étiquettes des mots placés devant les noms et nommer chaque groupe.", "", "", ""],
      ["Mise en commun", "", "10 min", "Collectif", "Oral", "Articles définis et indéfinis, possessifs, démonstratifs.", "", "", ""],
      ["Entraînement", "", "15 min", "Individuel", "Écrit", "Souligner et classer les déterminants d'un texte court.", "", "", "Inès : texte agrandi, déterminants déjà soulignés à classer."]],
    traceEcrite: "Le déterminant est placé devant le nom. Il indique son genre et son nombre. Articles : le, la, les, un, une, des. Possessifs : mon, ton, son, notre… Démonstratifs : ce, cet, cette, ces.", bilan: "" },
];

// Évaluations : jours d'école avant aujourd'hui, discipline, items [compétence ou [texte, domaine]], difficulté.
const EVALS = [
  { j: "rentree+3", titre: "Évaluation diagnostique de rentrée : français", discipline: "Français", items: [L(1), L(7), G(3), G(4), V(7)], diff: 0.05, consigne: "Lecture d'un texte court, questions de compréhension, repérage du verbe et du sujet, dictée de mots." },
  { j: "rentree+4", titre: "Évaluation diagnostique de rentrée : mathématiques", discipline: "Mathématiques", items: [N(4), N(8), N(43), N(30), N(47)], diff: 0.05, consigne: "Numération, comparaison, additions et soustractions posées, tables, problèmes simples." },
  { lien: ["Français", "Transformer une phrase d'un type ou d'une forme à l'autre"], titre: "La phrase : types et formes", discipline: "Français", items: [G(1), G(2)], diff: -0.05 },
  { lien: ["Mathématiques", "Placer des nombres sur une droite graduée"], titre: "Les nombres jusqu'à 999 999", discipline: "Mathématiques", items: [N(4), N(5), N(8), N(10)], diff: 0 },
  { lien: ["Français", "Les différents sujets : pronom, groupe nominal, nom propre"], titre: "Le verbe et son sujet", discipline: "Français", items: [G(3), G(4), G(5)], diff: 0.02 },
  { lien: ["Histoire-géographie", "L'abbaye de Cluny et la vie des moines"], titre: "Vivre au Moyen Âge", discipline: "Histoire-géographie", items: [["Situer le Moyen Âge sur une frise chronologique", "Histoire"], ["Décrire un château fort avec le vocabulaire appris", "Histoire"], ["Expliquer le rôle du seigneur, des paysans et des moines", "Histoire"]], diff: -0.08 },
  { lien: ["Mathématiques", "Problèmes additifs : parties-tout et comparaison"], titre: "Addition, soustraction et problèmes", discipline: "Mathématiques", items: [N(43), N(47), N(48)], diff: 0.08 },
  { lien: ["Sciences et technologie", "Le cycle de l'eau"], titre: "Les états de l'eau", discipline: "Sciences et technologie", items: [["Nommer les trois états de l'eau", "La matière"], ["Connaître la température de fusion de la glace", "La matière"], ["Expliquer le cycle de l'eau avec un schéma", "La matière"]], diff: -0.05 },
  { lien: ["Français", "Le groupe nominal : nom noyau, déterminant, adjectif"], titre: "Les classes de mots", discipline: "Français", items: [G(9), G(10), G(15), G(16)], diff: 0.05 },
  { lien: ["Mathématiques", "La multiplication posée à un chiffre"], titre: "Multiplier", discipline: "Mathématiques", items: [N(30), N(33), N(44)], diff: 0.04 },
  { lien: ["Mathématiques", "Le périmètre d'un polygone"], titre: "Longueurs et périmètre", discipline: "Mathématiques", items: [M(1), M(2), M(8)], diff: 0, avenir: true },
];

const APC = [
  ["Fluence : lecture répétée d'un texte court", [L(1), L(3)], ["Inès", "Hugo", "Kylian", "Clément"], "Progrès nets pour Clément et Hugo (+10 mots par minute). Inès : continuer avec des textes agrandis."],
  ["Numération : le tableau jusqu'à 999 999", [N(5)], ["Lucas", "Kylian", "Sacha", "Anaïs"], "Le matériel aide beaucoup. Sacha et Anaïs n'ont plus besoin de l'APC sur ce point."],
  ["Compréhension : trouver les informations implicites", [L(7)], ["Kylian", "Louis", "Zoé", "Inès"], "Travail sur les inférences avec des devinettes. Kylian reste en difficulté à l'écrit, mieux à l'oral."],
  ["Tables de multiplication : jeux et stratégies", [N(30)], ["Lucas", "Hugo", "Ethan", "Sacha", "Clément"], "Jeu du « Mistigri des tables » apprécié. Tables de 7 et 8 encore fragiles."],
  ["Problèmes en deux étapes : schématiser", [N(48)], ["Lucas", "Anaïs", "Louis", "Kylian"], "Le schéma en barres commence à être utilisé seul par Anaïs et Louis."],
  ["Orthographe : les mots invariables", [V(7)], ["Hugo", "Inès", "Clément", "Zoé"], "Petites dictées de mots : progrès réguliers."],
];

const DEVOIRS = [
  ["apprendre", "Français", "Apprendre la leçon sur le sujet du verbe"], ["apprendre", "Mathématiques", "Revoir la table de 7"], ["lire", "Français", "Lire le chapitre suivant du Petit Nicolas"],
  ["faire", "Mathématiques", "Exercices 3 et 4 page 28"], ["apprendre", "Français", "Revoir les mots de la dictée"], ["apprendre", "Français", "Réciter la poésie (2 strophes)"],
  ["apprendre", "Histoire-géographie", "Apprendre la leçon sur le château fort"], ["apporter", "Arts plastiques", "Apporter une boîte à chaussures vide"], ["signer", "", "Faire signer le cahier de liaison"],
  ["apprendre", "Langues vivantes", "Revoir le vocabulaire de la famille"], ["faire", "Français", "Copier proprement le résumé dans le cahier de leçons"], ["apprendre", "Mathématiques", "Revoir la table de 8"],
  ["faire", "Sciences et technologie", "Finir le schéma du cycle de l'eau"], ["apporter", "EPS", "Apporter une tenue de sport et une bouteille d'eau"], ["lire", "Français", "Lire 15 minutes un livre de la bibliothèque"],
];

const COMPO_NOTES = { Participation: ["Belles idées en histoire", "Lève la main à chaque question", ""], Entraide: ["A aidé un camarade en maths", "A expliqué la consigne à son voisin"], Effort: ["S'est accroché sur les problèmes", "Copie très soignée aujourd'hui"], Autonomie: ["A fini seul sa fiche et pris un défi", ""], "Respect des règles": [""], "Travail soigné": ["Cahier du jour impeccable"],
  Bavardage: ["Pendant la lecture offerte", "Pendant la leçon"], Agitation: ["Fin de matinée difficile", ""], "Travail non fait": ["Exercices du soir non faits"], "Oubli de matériel": ["Pas de cahier du jour", "Pas de tenue de sport"], Conflit: ["Dispute à la récréation, réglée en conseil"], "Manque de respect": [""] };

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export function exempleComplet(x) {
  const { uid, aujourdhui, annee, addDays, lundiDe, jourDe } = x;
  const hasard = rng(+aujourdhui.replaceAll("-", "") || 1);
  const pick = (L) => L[Math.floor(hasard() * L.length)];
  const comps = (L) => L.filter((id) => x.existe(id));
  const JOURS = ["Lundi", "Mardi", "Jeudi", "Vendredi"];
  const classe = "cm1-exemple";

  // ---- élèves ----
  const eleves = ELEVES.map(([prenom]) => ({ id: uid(), prenom, classe })).sort((a, b) => a.prenom.localeCompare(b.prenom, "fr"));
  const parNom = Object.fromEntries(eleves.map((e) => [e.prenom, e]));
  const aisance = Object.fromEntries(ELEVES.map(([p, a]) => [parNom[p].id, a]));

  // ---- jours de classe ----
  const estClasse = (d) => JOURS.includes(jourDe(d)) && !x.statutJour(d);
  const semaines = []; // [{ pi, wi, lundi, du, au }]
  for (let pi = 0; pi < 5; pi++) { const { dates, liste } = x.semainesPeriode(annee, pi); if (dates) liste.forEach((w, wi) => semaines.push({ pi, wi, ...w })); }
  const rentree = semaines[0]?.du ?? addDays(lundiDe(aujourdhui), -70);
  const joursEntre = (du, au) => { const L = []; for (let d = du; d <= au && L.length < 400; d = addDays(d, 1)) if (estClasse(d)) L.push(d); return L; };
  const passes = joursEntre(rentree, addDays(aujourdhui, -1));
  const ilYa = (n) => passes[Math.max(0, passes.length - n)] ?? rentree; // n-ième jour de classe avant aujourd'hui
  const semaineDe = (d) => semaines.find((w) => d >= w.lundi && d <= addDays(w.lundi, 6));
  const finSemProchaine = addDays(lundiDe(aujourdhui), 11);

  // ---- emploi du temps + semaine modifiée (cycle piscine) ----
  const coul = (d) => x.couleurs[COUL[d] ?? 7];
  const cible = {}; // id de créneau -> cible
  const edt = [];
  for (const jour of JOURS) for (const [debut, fin, discipline, libelle, c] of [...MATIN, ...APREM[jour]]) {
    const s = { id: uid(), jour, debut, fin, discipline, libelle, couleur: coul(discipline), edt: "principal" }; edt.push(s); cible[s.id] = c;
  }
  const lundiProchain = addDays(lundiDe(aujourdhui), 7);
  const variante = { id: "piscine-exemple", nom: "Cycle piscine", base: "principal", du: lundiProchain, au: addDays(lundiProchain, 25), niveaux: ["CM1"] };
  for (const s of edt.filter((s) => s.edt === "principal")) {
    const v = { ...s, id: uid(), edt: variante.id, src: s.id };
    if (s.jour === "Jeudi" && s.debut === "13:30") Object.assign(v, { fin: "15:00", discipline: "EPS", libelle: "Natation (piscine municipale)", couleur: coul("EPS") });
    else if (s.jour === "Jeudi" && s.debut === "14:15") continue;
    else if (s.jour === "Jeudi" && s.debut === "15:15") Object.assign(v, { fin: "16:00", discipline: "Histoire-géographie", libelle: "Géographie", couleur: coul("Histoire-géographie") });
    cible[v.id] = cible[s.id] === "eps" && s.jour === "Jeudi" ? "geo" : v.libelle === "Natation (piscine municipale)" ? "piscine" : cible[s.id];
    edt.push(v);
    if (s.jour === "Jeudi" && s.debut === "15:15") { const e = { ...v, id: uid(), debut: "16:00", fin: "16:30", discipline: "EMC", libelle: "", couleur: coul("EMC"), src: undefined }; delete e.src; edt.push(e); cible[e.id] = "emc"; }
  }
  const slotsDu = (d) => edt.filter((s) => s.edt === (d >= variante.du && d <= variante.au ? variante.id : "principal") && s.jour === jourDe(d)).sort((a, b) => a.debut.localeCompare(b.debut));

  // ---- programmations, objectifs placés par semaine ----
  const programmations = [], parTitre = {}, place = {}; // place["pi:wi:cible"] = [{ cle, se, s }]
  for (const [discipline, periodes] of Object.entries(PROG)) {
    const p = { id: uid(), discipline, niveau: "CM1", annee, periodes: [] };
    periodes.forEach((seqs, pi) => {
      const W = semaines.filter((w) => w.pi === pi).length || 7;
      const parCible = {};
      const S = seqs.map(([c, titre, cs, objectifs], si) => {
        const s = { id: uid(), titre, competences: comps(cs), seances: objectifs.map((t) => ({ id: uid(), titre: t })) };
        s.seances.forEach((se, k) => { (parCible[c] ??= []).push({ se, s, cle: `${p.id}:${pi}:${si}:${k}` }); parTitre[`${discipline}|${t(se)}`] = { p, s, se, pi }; });
        return s;
      });
      for (const [c, L] of Object.entries(parCible)) L.forEach((it, k) => { it.se.semaine = Math.min(W - 1, Math.floor((k * W) / L.length)); it.se.auto = true; (place[`${pi}:${it.se.semaine}:${c}`] ??= []).push(it); });
      p.periodes.push(S);
    });
    p.repartition = { rythme: "etaler", marge: false };
    programmations.push(p);
  }
  function t(se) { return se.titre; }

  // ---- fiches de prép ----
  const fiches = [], ficheDe = {};
  for (const f0 of FICHES_PREP) {
    const lien = parTitre[f0.lien.join("|")];
    const f = { id: uid(), titre: f0.titre, discipline: f0.lien[0], domaine: f0.domaine, niveau: "CM1", date: "", duree: f0.duree, periode: lien ? `P${lien.pi + 1}` : "", annee, sequence: f0.sequence, numSeance: f0.numSeance, typeSeance: f0.typeSeance,
      objectif: f0.objectif, competences: comps(f0.competences), materiel: f0.materiel,
      phases: f0.phases.map(([type, titre, duree, modalite, forme, deroulement, criteresRealisation, criteresReussite, differenciation], i) => ({ type, titre, duree, modalite, forme, deroulement,
        ...(criteresRealisation ? { criteresRealisation } : {}), ...(criteresReussite ? { criteresReussite } : {}), ...(differenciation ? { differenciation } : {}), ...(i === 0 && f0.outil ? { outil: f0.outil } : {}) })),
      traceEcrite: f0.traceEcrite, bilan: f0.bilan };
    if (lien) { lien.se.ficheId = f.id; ficheDe[lien.se.id] = f; }
    fiches.push(f);
  }

  // ---- cahier journal ----
  const journal = {}, datesObjectif = {}; // id d'objectif -> première date travaillée
  const tous = joursEntre(rentree, finSemProchaine);
  const sortie = ilYa(14);
  const vus = {}, reste = {}; // reste[cible] : objectifs pas encore travaillés (semaine sans cours, sortie), repris ensuite
  for (const sem of semaines) {
    const jours = tous.filter((d) => d >= sem.du && d <= sem.au);
    if (!jours.length) continue;
    const parCible = {};
    for (const d of jours) for (const s of slotsDu(d)) if (cible[s.id]) (parCible[cible[s.id]] ??= []).push([d, s]);
    // Objectifs d'une semaine sans cours de cette matière (rentrée un mardi, jour férié) : repris la semaine suivante.
    for (const k of Object.keys(place)) { const [pi, wi, c] = k.split(":"); if (+pi === sem.pi && +wi === sem.wi && !parCible[c]) reste[c] = [...(reste[c] ?? []), ...place[k]]; }
    for (const [c, cours] of Object.entries(parCible)) {
      const items = [...(reste[c] ?? []), ...(place[`${sem.pi}:${sem.wi}:${c}`] ?? [])];
      const libres = cours.filter(([d, s]) => !(d === sortie && s.debut >= "13:30"));
      reste[c] = items.slice(libres.length);
      const pris = items.slice(0, libres.length);
      for (const [d] of cours) journal[d] ??= { creneaux: {}, notes: "" };
      libres.forEach(([d, s], j) => {
        const J = journal[d];
        const C = (J.creneaux[s.id] = {});
        const it = pris.length ? pris[Math.floor((j * pris.length) / libres.length)] : null;
        if (it) {
          const n = (vus[it.cle] = (vus[it.cle] ?? -1) + 1);
          Object.assign(C, { seance: it.cle, notes: it.se.titre + (SUITES[Math.min(n, SUITES.length - 1)]) });
          if (n === 0) { if (it.s.competences.length) C.competences = [...it.s.competences]; datesObjectif[it.se.id] = d; const f = ficheDe[it.se.id]; if (f) { C.ficheId = f.id; f.date = d; } }
          if (DIFF[c] && hasard() < 0.25) C.differenciation = DIFF[c];
        } else {
          const b = BANQUE[c] ?? [];
          C.notes = c === "piscine" ? "Natation : séance à la piscine municipale (départ 13 h 20)" : Array.isArray(b[0]) ? pick(b[Math.min(sem.pi, b.length - 1)]) : b.length ? pick(b) : "";
        }
        if (d < aujourdhui) { C.statut = "fait"; C.fait = true; }
      });
    }
  }
  // Exceptions réalistes : une séance à reporter, une modifiée, une sortie, des notes du jour.
  const derniers = passes.slice(-8);
  const jr = derniers[2], jm = derniers[5];
  if (jr && journal[jr]) { const s = slotsDu(jr).find((y) => cible[y.id] === "sciences" || cible[y.id] === "histoire" || cible[y.id] === "geo"); const C = s && journal[jr].creneaux[s.id]; if (C) { C.statut = "reporter"; C.fait = false; } }
  if (jm && journal[jm]) { const s = slotsDu(jm).find((y) => cible[y.id] === "lecture"); const C = s && journal[jm].creneaux[s.id]; if (C) { C.statut = "modifie"; C.notes += "\nTexte trop long : fini à l'oral, questions 4 et 5 à faire demain."; } }
  if (journal[sortie]) journal[sortie].imprevu = { type: "sortie", libelle: "Sortie à la médiathèque", journee: false, debut: "12:00", fin: "23:59", quand: "aprem" };
  const noteJour = (d, txt) => { if (journal[d]) journal[d].notes = txt; };
  noteJour(ilYa(3), "Réunion de cycle à 16 h 45 (programmation commune des évaluations).");
  noteJour(ilYa(9), "Inès part à 15 h (orthophoniste). Photocopier la fiche de numération pour demain.");
  noteJour(ilYa(22), "Exercice incendie à 10 h : évacuation en 2 min 10, très calme.");
  // Supports : un lien sur quelques séances d'histoire et de sciences.
  for (const [d, J] of Object.entries(journal)) for (const s of slotsDu(d)) {
    const C = J.creneaux[s.id]; if (!C?.seance) continue;
    if (/château fort/i.test(C.notes) && !C.supports) C.supports = [{ id: uid(), type: "lien", url: "https://www.lumni.fr/", titre: "Vidéo Lumni : le château fort" }];
    if (/cycle de l'eau/i.test(C.notes) && !C.supports) C.supports = [{ id: uid(), type: "lien", url: "https://www.lumni.fr/", titre: "Vidéo Lumni : le cycle de l'eau" }];
  }
  // Ce qui a été travaillé (créneau « fait ») est coché tout seul sur le tableau des programmations.

  // ---- appel (depuis la rentrée) ----
  const appel = {};
  const malade = { el: parNom["Ethan"].id, du: ilYa(18), au: ilYa(16) };
  for (const d of passes) {
    const a = { matin: {}, aprem: {}, cantine: {} };
    for (const e of eleves) {
      if (d >= malade.du && d <= malade.au && e.id === malade.el) { a.matin[e.id] = a.aprem[e.id] = "A"; continue; }
      const r = hasard();
      if (r < 0.012) a.matin[e.id] = a.aprem[e.id] = "A";
      else if (r < 0.016) a.aprem[e.id] = "A";
      else if (r < 0.03 + (aisance[e.id] < 0.45 ? 0.03 : 0)) a.matin[e.id] = "R";
      if (!SANS_CANTINE.includes(e.prenom) && a.matin[e.id] !== "A" && !(jourDe(d) === "Vendredi" && e.prenom === "Lina")) a.cantine[e.id] = true;
    }
    if (d === ilYa(9)) a.aprem[parNom["Inès"].id] = "A";
    appel[d] = a;
  }

  // ---- évaluations ----
  const code = (v) => (v < 0.27 ? "NA" : v < 0.46 ? "PA" : v < 0.86 ? "A" : "D");
  const evaluations = EVALS.map((e0) => {
    let date;
    if (e0.j) date = joursEntre(rentree, addDays(rentree, 20))[+e0.j.split("+")[1]] ?? rentree;
    else { const se = parTitre[e0.lien.join("|")]?.se; const d0 = se && datesObjectif[se.id];
      // le deuxième cours de la matière après l'objectif travaillé
      date = d0 ? joursEntre(addDays(d0, 1), addDays(d0, 28)).filter((d) => slotsDu(d).some((y) => y.discipline === e0.discipline))[1] ?? d0 : ""; }
    if (e0.avenir) date = joursEntre(addDays(aujourdhui, 2), addDays(aujourdhui, 30))[3] ?? addDays(aujourdhui, 7);
    const items = e0.items.map((it) => (Array.isArray(it) ? { compId: "", texte: it[0], domaine: it[1] } : { compId: it, texte: "" })).filter((it) => !it.compId || x.existe(it.compId));
    const resultats = {};
    if (date && date < aujourdhui && !e0.avenir) for (const el of eleves) {
      if (appel[date]?.matin[el.id] === "A") continue;
      const r = {}; items.forEach((_, i) => { r[i] = code(aisance[el.id] - e0.diff + (hasard() - 0.5) * 0.36); }); resultats[el.id] = r;
    }
    return { id: uid(), titre: e0.titre, discipline: e0.discipline, niveau: "CM1", date: date || "", consigne: e0.consigne ?? "", items, resultats };
  }).filter((e) => e.date).sort((a, b) => b.date.localeCompare(a.date));

  // ---- APC (le mardi, 30 min) ----
  const mardis = passes.filter((d) => jourDe(d) === "Mardi" && d >= addDays(rentree, 14));
  const apc = APC.map(([objectif, cs, noms, bilan], i) => ({ id: uid(), date: mardis[Math.max(0, mardis.length - APC.length + i)] ?? rentree, duree: 30, eleves: noms.map((n) => parNom[n].id), objectif, compIds: comps(cs), competence: "", supports: [], bilan }))
    .concat([{ id: uid(), date: joursEntre(aujourdhui, addDays(aujourdhui, 14)).find((d) => jourDe(d) === "Mardi") ?? addDays(aujourdhui, 3), duree: 30, eleves: ["Lucas", "Kylian", "Hugo", "Ethan"].map((n) => parNom[n].id), objectif: "Multiplication posée : reprendre la technique", compIds: comps([N(44)]), competence: "", supports: [], bilan: "" }])
    .sort((a, b) => b.date.localeCompare(a.date));

  // ---- comportement (6 dernières semaines) ----
  const comportement = [];
  for (const d of passes.slice(-24)) {
    for (let k = 0; k < 2; k++) {
      const e = pick(eleves), pos = hasard() < 0.45 + aisance[e.id] * 0.45, signe = pos ? "+" : "-";
      const cats = Object.keys(COMPO_NOTES).slice(pos ? 0 : 6, pos ? 6 : 12), cat = pick(cats);
      comportement.push({ id: uid(), date: d, el: e.id, signe, cat, note: pick(COMPO_NOTES[cat]) });
    }
  }

  // ---- devoirs (des jours passés récents à la semaine prochaine) ----
  const devoirs = {};
  for (const d of joursEntre(addDays(aujourdhui, -10), finSemProchaine)) {
    const n = jourDe(d) === "Vendredi" ? 1 : 2;
    const L = []; for (let k = 0; k < n; k++) { const [type, discipline, texte] = pick(DEVOIRS); if (!L.some((y) => y.texte === texte)) L.push({ id: uid(), type, discipline, texte }); }
    devoirs[d] = L;
  }

  // ---- lecture chronométrée (septembre, puis novembre) ----
  const fluence = [];
  const lectures = [[joursEntre(rentree, addDays(rentree, 30))[8], "cm1-refuge", "Une nuit au refuge", 0], [ilYa(12), "cm1-abeilles", "La vie des abeilles", 12]];
  for (const [d, texteId, titre, gain] of lectures) if (d && d < aujourdhui) for (const e of eleves) {
    if (appel[d]?.matin[e.id] === "A") continue;
    const mclm = Math.round(55 + aisance[e.id] * 80 + gain + (hasard() - 0.5) * 14), erreurs = Math.max(0, Math.round((1 - aisance[e.id]) * 8 + (hasard() - 0.5) * 3));
    fluence.push({ id: uid(), eleveId: e.id, date: `${d}T10:00:00.000Z`, niveau: "CM1", texteId, titre, secondes: 60, lus: mclm + erreurs, erreurs, mclm });
  }

  // ---- fiches élèves ----
  for (const [prenom, f] of Object.entries(FICHES)) {
    const e = parNom[prenom];
    e.fiche = { dispositifs: f.dispositifs, dispositifAutre: "", pointsForts: f.pointsForts, difficultes: f.difficultes, amenagements: f.amenagements,
      notes: f.notes.map(([j, type, texte]) => ({ id: uid(), date: j < 0 ? ilYa(-j) : aujourdhui, type, texte })),
      bilans: f.bilans.map((b) => ({ id: uid(), type: b.type, date: addDays(aujourdhui, b.j), qui: b.qui, texte: b.texte + (b.texte2 ? " " + b.texte2 : ""), enCours: b.enCours, suite: addDays(aujourdhui, b.suite) })) };
  }

  // ---- calendrier ----
  const futurs = joursEntre(aujourdhui, addDays(aujourdhui, 60));
  const ev = (date, type, titre, heure = "", note = "") => (date ? { id: uid(), date, type, titre, ...(heure ? { heure } : {}), ...(note ? { note } : {}) } : null);
  const evenements = [
    ev(joursEntre(rentree, addDays(rentree, 20))[6], "parents", "Réunion de rentrée", "17:30", "Présentation de l'année, élection des représentants."),
    ev(joursEntre(rentree, addDays(rentree, 40))[14], "photos", "Photos de classe", "09:00"),
    ev(sortie, "sortie", "Sortie à la médiathèque", "13:45", "Prévoir deux accompagnateurs. Retour 16 h."),
    ev(ilYa(6), "conseil", "Conseil d'école", "18:00"),
    ev(futurs[2], "intervenant", "Intervention prévention routière", "10:30", "Gendarmerie : permis piéton."),
    ev(futurs[6], "spectacle", "Spectacle de la chorale", "18:00", "Salle polyvalente. Répétition générale le matin."),
    ev(futurs[12], "sortie", "Sortie au château de la région", "08:45", "Pique-nique, autorisations à rendre une semaine avant."),
    ev(futurs[18], "parents", "Remise des livrets aux familles", "16:45"),
  ].filter(Boolean);

  // ---- jeu de cartes et modèle de fiche ----
  const decks = [{ id: uid(), nom: "Le vocabulaire du Moyen Âge", cartes: [["le seigneur", "noble qui possède une terre et un château"], ["le donjon", "la plus haute tour du château"], ["les douves", "fossé rempli d'eau autour du château"], ["le pont-levis", "pont qu'on peut relever"], ["la corvée", "travail gratuit dû au seigneur"], ["le moine", "religieux qui vit dans une abbaye"], ["le chevalier", "guerrier à cheval au service d'un seigneur"], ["l'adoubement", "cérémonie où l'on devient chevalier"], ["le serf", "paysan qui n'est pas libre"], ["la cathédrale", "grande église où siège l'évêque"]].map(([recto, verso]) => ({ recto, verso })) }];
  const modeles = [{ id: uid(), titre: "Ma dictée du jeudi", typeSeance: "Entraînement", discipline: "Français", domaine: "Vocabulaire", duree: "30 min",
    phases: [{ type: "Rappel / réactivation", titre: "Les mots de la semaine", duree: "5 min", modalite: "Collectif", forme: "Oral", deroulement: "Relecture des mots, épellation." },
      { type: "Évaluation", titre: "Dictée", duree: "15 min", modalite: "Individuel", forme: "Écrit", deroulement: "Dictée de phrases. Inès : dictée à trous." },
      { type: "Mise en commun", titre: "Correction", duree: "10 min", modalite: "Collectif", forme: "Oral", deroulement: "Correction au tableau, chaque élève corrige au vert." }] }];

  const reglages = { niveaux: ["CM1"], jours: JOURS, classes: [{ id: classe, nom: "CM1" }], edts: [{ id: "principal", nom: "Emploi du temps CM1", niveaux: ["CM1"] }, variante], edtActif: "principal", evenements, remplacant: false };

  return { eleves, edt, programmations, fiches, evaluations, journal, appel, apc, comportement, devoirs, fluence, decks, modeles, reglages,
    cahier: [], remplacements: {} };
}

// Documents de l'exemple (images déjà dans l'app), rangés dans Mes documents.
export const DOCUMENTS_EXEMPLE = [
  { src: "img/arts/carcassonne.webp", nom: "La cité de Carcassonne.webp", dossier: "Histoire", cats: ["projeter", "cours"] },
  { src: "img/arts/cluny.webp", nom: "L'abbaye de Cluny.webp", dossier: "Histoire", cats: ["projeter", "cours"] },
  { src: "img/arts/chartres.webp", nom: "La cathédrale de Chartres.webp", dossier: "Histoire", cats: ["projeter"] },
  { src: "img/arts/bayeux.webp", nom: "La tapisserie de Bayeux.webp", dossier: "Histoire", cats: ["projeter"] },
  { src: "img/decouvrir/relief-monde.webp", nom: "Planisphère en relief.webp", dossier: "Géographie", cats: ["projeter", "cours"] },
  { src: "img/decouvrir/relief-france.webp", nom: "Carte de France en relief.webp", dossier: "Géographie", cats: ["projeter"] },
];
