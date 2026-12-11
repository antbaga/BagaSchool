// Carnet de suivi des apprentissages à l'école maternelle (v0.247).
// Source : « Le carnet de suivi des apprentissages à l'école maternelle », proposition du groupe départemental
// « Maternelle » du Loir-et-Cher (DSDEN 41, académie d'Orléans-Tours), 2026 :
// https://pedagogie.ac-orleans-tours.fr/documents/pdf/dsden_41_carnet_de_suivi_2026.pdf
// Le document n'indique aucune licence : on reprend les intitulés des réussites (« Je sais… ») et leur ordre, avec
// la source citée (page Crédits et dans le carnet), mais ni ses illustrations (générées par Canva), ni sa mise en page.
// La synthèse des acquis de fin de GS suit le modèle national (Ministère de l'Éducation nationale) reproduit aux
// pages 23 à 25 du même document.
//
// Identifiants : ne jamais en changer ni en réutiliser un (les réussites des élèves y sont rangées). Ajouter à la fin.
// Une réussite : { id, t } ; une grille : { id, t (question), cols: [...], lignes: [...] } où chaque case est validée
// (clé `${id}:${ligne}:${col}`) ; « comptine » et « lettres » ont leur propre affichage.

export const SOURCE_CARNET = {
  titre: "Le carnet de suivi des apprentissages à l'école maternelle",
  auteur: "Groupe départemental « Maternelle » du Loir-et-Cher (DSDEN 41, académie d'Orléans-Tours)",
  annee: 2026,
  url: "https://pedagogie.ac-orleans-tours.fr/documents/pdf/dsden_41_carnet_de_suivi_2026.pdf",
};

// dom : nom court du domaine (js/data/maternelle.js DOMAINES_MAT), null = Apprendre ensemble et vivre ensemble.
export const CARNET_MAT = [
  { id: "parler", t: "Je parle et je comprends", dom: "Langage oral et écrit", groupes: [
    { items: [
      { id: "parler-comprendre", t: "Je sais me faire comprendre…", cols: ["dans les situations de tous les jours", "dans les activités de classe", "quand je parle d'un événement vécu inconnu des autres ou passé"], lignes: ["Je me fais comprendre", "Avec des mots appris", "En faisant des phrases simples ou complexes"] },
      { id: "parler-comptines", t: "Je dis des comptines." },
    ] },
  ] },
  { id: "histoires", t: "Je comprends des histoires", dom: "Langage oral et écrit", groupes: [
    { items: [
      { id: "hist-livres", t: "Je m'intéresse aux livres et aux histoires." },
      { id: "hist-comprends", t: "Je comprends une histoire…", cols: [""], lignes: ["lue par l'adulte", "entendue"] },
      { id: "hist-exprimer", t: "Je sais m'exprimer librement sur une histoire." },
      { id: "hist-questions", t: "Je peux répondre à des questions sur une histoire (personnage, lieu, action)." },
      { id: "hist-episode", t: "Je peux ajouter un épisode ou inventer une fin cohérente." },
    ] },
  ] },
  { id: "lire", t: "Je me prépare à lire et à écrire", dom: "Langage oral et écrit", groupes: [
    { t: "Mon prénom", items: [
      { id: "lire-prenom-reconnaitre", t: "Je sais reconnaître mon prénom…", cols: [""], lignes: ["en capitales", "en script"] },
      { id: "lire-prenom-ecrire", t: "Je sais écrire mon prénom en capitales." },
    ] },
    { t: "Les lettres", items: [
      { id: "lire-lettres", type: "lettres", t: "Les lettres que je sais nommer et dont je connais le son" },
      { id: "lire-lettres-capitales", t: "Je sais nommer des lettres capitales." },
      { id: "lire-lettres-3", t: "Je sais nommer des lettres dans les trois écritures." },
      { id: "lire-lettres-son", t: "Je connais le son des lettres." },
    ] },
    { t: "Les syllabes et les sons", items: [
      { id: "lire-syl-frapper", t: "Je sais frapper les syllabes d'un mot." },
      { id: "lire-syl-reperer", t: "Je sais repérer une syllabe dans un mot." },
      { id: "lire-syl-manipuler", t: "Je sais manipuler des syllabes dans un mot." },
      { id: "lire-son-reperer", t: "Je sais repérer un son dans un mot." },
    ] },
  ] },
  { id: "ecrire", t: "Je trace, je copie, j'écris", dom: "Langage oral et écrit", groupes: [
    { t: "Je trace", items: [
      { id: "ecr-formes", t: "Je sais tracer des formes de base." },
      { id: "ecr-combiner", t: "Je sais combiner des tracés de base." },
      { id: "ecr-formes-cursive", t: "Je sais tracer des formes pour préparer l'écriture cursive." },
      { id: "ecr-combiner-cursive", t: "Je sais combiner des tracés pour préparer l'écriture cursive." },
    ] },
    { t: "Je me tiens correctement", items: [
      { id: "ecr-tenue", t: "Je sais me tenir correctement pour écrire." },
      { id: "ecr-crayon", t: "Je sais bien tenir mon crayon pour écrire." },
    ] },
    { t: "Je copie", items: [
      { id: "ecr-copier", t: "Je sais copier des mots en capitales." },
    ] },
    { t: "J'écris (encoder)", items: [
      { id: "ecr-envie", t: "J'ai envie d'écrire." },
      { id: "ecr-dicter", t: "Je sais dicter une phrase à l'adulte." },
      { id: "ecr-mots", t: "Je sais écrire des mots transparents." },
      { id: "ecr-phrase", t: "Je sais écrire une phrase." },
    ] },
  ] },
  { id: "nombres", t: "Je découvre les nombres", dom: "Outils mathématiques", groupes: [
    { items: [
      { id: "nb-comptine", type: "comptine", t: "Je sais réciter la comptine des nombres jusqu'à…", max: 30 },
      { id: "nb-collections", t: "Je manipule des collections.", cols: ["Jusqu'à 3", "Jusqu'à 6", "Jusqu'à 10"], lignes: ["Dénombrer", "Composer / décomposer", "Reconnaître"] },
      { id: "nb-jouant", t: "Je m'intéresse aux nombres en jouant." },
      { id: "nb-rang", t: "Je sais exprimer un rang, une position…", cols: ["jusqu'au 3e", "jusqu'au 6e", "jusqu'au 10e"], lignes: [""] },
    ] },
  ] },
  { id: "problemes", t: "J'utilise les nombres pour résoudre des problèmes", dom: "Outils mathématiques", groupes: [
    { items: [
      { id: "pb-grille", t: "Je résous des problèmes", cols: ["J'ajoute, je retire", "Je compare", "Je distribue, je partage", "Je joue sur une piste de jeu"], lignes: ["Je manipule et je verbalise", "Je dessine et je verbalise", "Je schématise et je verbalise", "Je résous mentalement et je verbalise"] },
    ] },
    { t: "Je découvre les motifs organisés (avec des objets, des gestes, en musique…)", items: [
      { id: "motifs", t: "Les motifs", cols: ["Je reproduis", "Je prolonge", "Je décris et je crée"], lignes: ["Motifs répétitifs (ABAB)", "Motifs évolutifs (ABAABBAAABBB)"] },
    ] },
  ] },
  { id: "objets", t: "J'observe et je manipule les objets", dom: "Outils mathématiques", groupes: [
    { t: "Les formes et les solides", items: [
      { id: "obj-nommer", t: "Je sais nommer quelques formes planes et quelques solides." },
      { id: "obj-reproduire", t: "Je sais reproduire un modèle avec des formes ou des solides." },
      { id: "obj-decrire", t: "Je sais décrire une forme ou un solide avec des mots simples." },
    ] },
    { t: "Les grandeurs", items: [
      { id: "obj-comparer", t: "Je sais comparer deux objets selon leurs longueurs et leurs masses." },
      { id: "obj-ordonner", t: "Je sais ordonner des objets du plus petit au plus grand ou du plus léger au plus lourd." },
    ] },
  ] },
  { id: "deplace", t: "Je me déplace", dom: "Activités physiques", groupes: [
    { t: "Lancer", items: [{ id: "dep-lancer-loin", t: "Je sais lancer loin." }, { id: "dep-lancer-cible", t: "Je sais lancer vers une cible." }] },
    { t: "Sauter", items: [{ id: "dep-sauter-joints", t: "Je sais sauter à pieds joints." }, { id: "dep-sauter-pied", t: "Je sais sauter sur un pied." }] },
    { t: "Courir", items: [
      { id: "dep-courir-pied", t: "Je sais courir en déroulant mon pied." }, { id: "dep-courir-vite", t: "Je sais courir vite." },
      { id: "dep-courir-longtemps", t: "Je sais courir longtemps." }, { id: "dep-obstacle", t: "Je sais franchir un obstacle." },
    ] },
    { t: "Se déplacer avec des objets variés", items: [
      { id: "dep-draisienne", t: "Avec une draisienne." }, { id: "dep-trottinette", t: "Avec une trottinette." }, { id: "dep-velo", t: "Avec un vélo (sans stabilisateurs)." },
    ] },
    { t: "Se déplacer dans l'eau", items: [{ id: "dep-eau-entrer", t: "Entrer, sortir." }, { id: "dep-eau-immerger", t: "S'immerger." }, { id: "dep-eau-deplacer", t: "Se déplacer." }] },
    { t: "Équilibre", items: [{ id: "dep-equilibre", t: "Je m'équilibre." }] },
  ] },
  { id: "cooperer", t: "Je coopère et je m'engage dans le jeu", dom: "Activités physiques", groupes: [
    { items: [
      { id: "coop-equipe", t: "Je sais jouer en équipe." },
      { id: "coop-oppose", t: "Je m'oppose." },
      { id: "coop-roles", t: "Je sais jouer différents rôles dans un jeu." },
      { id: "coop-strategie", t: "Je sais mettre en place une stratégie individuelle ou collective pour gagner." },
    ] },
  ] },
  { id: "arts", t: "Je m'exprime par les arts plastiques, la musique et le corps", dom: "Activités artistiques", groupes: [
    { t: "Je crée avec le dessin et le volume", items: [
      { id: "arts-outils", t: "Je sais utiliser différents outils." },
      { id: "arts-modeler", t: "Je sais modeler, déchirer, découper." },
      { id: "arts-representer", t: "Je sais représenter un personnage ou un événement." },
      { id: "arts-images", t: "Je sais créer des images en assemblant, découpant ou collant des éléments." },
    ] },
    { t: "Je chante", items: [
      { id: "arts-voix", t: "Je sais explorer et varier ma voix." },
      { id: "arts-chanter", t: "Je sais chanter avec mes camarades…", cols: [""], lignes: ["avec des gestes", "avec ma voix", "en tenant compte du groupe"] },
    ] },
    { t: "J'écoute", items: [
      { id: "arts-ecouter", t: "Je sais écouter des sons et de la musique." },
      { id: "arts-identifier", t: "Je sais identifier des instruments et des sons entendus." },
    ] },
    { t: "Je danse", items: [
      { id: "arts-bouger", t: "Je sais bouger avec de la musique." },
      { id: "arts-danser", t: "Je sais danser seul ou à plusieurs." },
    ] },
    { t: "Je participe à un spectacle", items: [
      { id: "arts-emotions", t: "Je sais explorer les émotions par le corps et les mimiques." },
      { id: "arts-spectacle", t: "Je sais participer à un spectacle." },
      { id: "arts-regarder", t: "Je sais regarder un spectacle." },
    ] },
  ] },
  { id: "reperer", t: "Je me repère dans le temps et dans l'espace", dom: "Se repérer dans le temps et l'espace", groupes: [
    { t: "Dans le temps", items: [
      { id: "tps-moments", t: "Je sais reconnaître les moments de la journée (matin, midi, après-midi, soir, nuit)." },
      { id: "tps-jour", t: "Je sais dire quel est le jour d'aujourd'hui." },
      { id: "tps-date", t: "Je sais dire la date avec les outils de la classe." },
      { id: "tps-avant-apres", t: "Je sais dire quelle activité vient avant ou après." },
      { id: "tps-hier", t: "Je sais dire aujourd'hui, hier et demain." },
      { id: "tps-mots", t: "Je sais utiliser les mots : d'abord, ensuite, à la fin." },
      { id: "tps-duree", t: "Je sais utiliser des mots comme court, long…" },
    ] },
    { t: "Dans l'espace", items: [
      { id: "esp-classe", t: "Je sais reconnaître et nommer des lieux de la classe." },
      { id: "esp-ecole", t: "Je sais reconnaître et nommer des lieux de l'école." },
      { id: "esp-autour", t: "Je sais décrire ce que je vois autour de l'école." },
      { id: "esp-quartier", t: "Je sais reconnaître des lieux du quartier ou du village." },
      { id: "esp-moi", t: "Je sais situer des objets par rapport à moi." },
      { id: "esp-mots", t: "Je sais utiliser des mots pour dire où sont les objets : dedans, dehors, dessus, dessous, à côté." },
    ] },
  ] },
  { id: "monde", t: "Je découvre le monde du vivant, de la matière et des objets", dom: "Découvrir le monde", groupes: [
    { items: [
      { id: "monde-vivant", t: "Le vivant : je sais expliquer les besoins essentiels (alimentation, eau, habitat) et observer les étapes du cycle de la vie." },
      { id: "monde-hygiene", t: "Le corps humain et la santé : je sais expliquer les gestes d'hygiène quotidiens et les règles simples de propreté." },
      { id: "monde-matieres", t: "Les objets et les matériaux : je sais reconnaître des matières et dire ce que je ressens." },
      { id: "monde-construire", t: "Les objets et les matériaux : je sais décrire des constructions ou fabriquer." },
      { id: "monde-transfo", t: "Les états de la matière et les mélanges : je sais expliquer des transformations." },
      { id: "monde-vocabulaire", t: "Je sais utiliser le vocabulaire spécifique appris en classe." },
    ] },
  ] },
  { id: "eleve", t: "Je deviens élève", dom: null, groupes: [
    { items: [
      { id: "el-ecouter", t: "Je sais écouter une consigne." },
      { id: "el-simple", t: "Je sais comprendre et agir en fonction d'une consigne simple." },
      { id: "el-complexe", t: "Je sais comprendre et agir en fonction d'une consigne complexe (3 éléments)." },
      { id: "el-autres", t: "Je sais travailler avec les autres et les écouter." },
      { id: "el-securite", t: "Je sais respecter les règles de sécurité." },
      { id: "el-decrire", t: "Je sais décrire ce que je fais." },
      { id: "el-apprends", t: "Je sais dire ce que j'apprends." },
      { id: "el-reussi", t: "Je sais dire comment j'ai réussi." },
      { id: "el-organiser", t: "Je sais m'organiser dans mon travail." },
    ] },
  ] },
];

export const LETTRES = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

// Synthèse des acquis scolaires à l'issue de la dernière année d'école maternelle (modèle national).
export const NIVEAUX_SYNTHESE = [
  { v: 1, t: "Ne réussit pas encore" },
  { v: 2, t: "Est en voie de réussite" },
  { v: 3, t: "Réussit souvent" },
];
export const SYNTHESE_MAT = [
  { id: "langage", t: "Développement et structuration du langage oral et écrit", dom: "Langage oral et écrit", parties: [
    ["Acquérir le langage oral", [
      ["s-voc", "Enrichir son vocabulaire : mémoriser et réemployer les mots des corpus étudiés"],
      ["s-syntaxe", "Développer sa syntaxe et articuler distinctement : s'exprimer clairement dans un langage structuré"],
      ["s-discours", "Produire des discours variés : raconter ou expliquer des situations de manière compréhensible"],
    ]],
    ["Passer de l'oral à l'écrit : se préparer à apprendre à lire", [
      ["s-phono", "Acquérir les habiletés phonologiques et le principe alphabétique : manipuler des syllabes orales puis des phonèmes, connaître le nom des lettres, connaître le son des lettres, commencer à faire le lien entre les lettres et les sons"],
      ["s-diversite", "S'éveiller à la diversité linguistique : écouter, identifier, discriminer et reproduire des sons"],
      ["s-ecrits", "Écouter et comprendre différentes formes d'écrits : comprendre des textes lus par le professeur"],
    ]],
    ["Passer de l'oral à l'écrit : se préparer à apprendre à écrire", [
      ["s-geste", "Apprendre le geste d'écriture : tracer des lettres en écriture cursive et les enchaîner"],
      ["s-premiers", "Produire de premiers écrits : comprendre le lien entre l'oral et l'écrit et commencer à écrire seul des mots transparents"],
    ]],
  ] },
  { id: "physique", t: "Agir, s'exprimer, comprendre à travers l'activité physique", dom: "Activités physiques", parties: [
    ["", [["s-aisance", "S'engager avec aisance dans les actions ou déplacements"], ["s-cooperer", "Coopérer. Interagir. Respecter les rôles de chacun."]]],
  ] },
  { id: "artistique", t: "Agir, s'exprimer, comprendre à travers les activités artistiques", dom: "Activités artistiques", parties: [
    ["", [["s-arts", "S'engager dans les activités. Réaliser des productions personnelles : dessin, compositions graphiques, compositions plastiques, voix, chant, pratiques rythmiques et corporelles."]]],
  ] },
  { id: "maths", t: "Acquisition des premiers outils mathématiques", dom: "Outils mathématiques", parties: [
    ["Découvrir les nombres : exprimer une quantité par un nombre", [
      ["s-denombrer", "Dénombrer une collection d'objets (jusqu'à dix, voire au-delà)."],
      ["s-constituer", "Constituer une collection d'un cardinal donné (jusqu'à dix, voire au-delà)."],
      ["s-comparer", "Comparer des quantités."],
      ["s-composer", "Composer et décomposer des nombres inférieurs ou égaux à dix."],
      ["s-associer", "Associer une quantité, le nom d'un nombre et une écriture chiffrée."],
      ["s-ecrire", "Écrire en chiffres les nombres de un à dix."],
      ["s-comptine", "Connaître et utiliser la comptine numérique jusqu'à trente."],
    ]],
    ["Découvrir les nombres : exprimer un rang ou une position par un nombre", [
      ["s-rang", "Repérer le rang d'un objet dans une suite ordonnée."],
      ["s-rang-dire", "Communiquer oralement ou par écrit le rang d'un objet dans une suite ordonnée."],
      ["s-bande", "Compléter une bande numérique lacunaire (jusqu'à dix)."],
    ]],
    ["Utiliser les nombres pour résoudre des problèmes", [
      ["s-parties", "Déterminer le tout ou une partie dans un problème de parties-tout (deux parties et le tout restant inférieur ou égal à dix)."],
      ["s-piste", "Déterminer la position finale (respectivement initiale) à partir de la position initiale (respectivement finale) et d'un déplacement sur une piste du type du jeu de l'oie ou sur la bande numérique."],
      ["s-ecart", "Déterminer le cardinal d'une collection à partir de celui d'une autre collection et de l'écart entre les deux."],
    ]],
    ["Explorer les solides et les formes planes", [["s-solides", "Reconnaître, décrire et nommer quelques solides simples et quelques figures géométriques simples."]]],
    ["Explorer des grandeurs : la longueur, la masse", [
      ["s-long-comparer", "Comparer indirectement des longueurs d'objets rectilignes."],
      ["s-long-ordonner", "Ordonner des objets rectilignes selon leur longueur (au maximum cinq)."],
      ["s-masses", "Ordonner les masses de trois objets."],
      ["s-masses-egal", "Reconnaître l'égalité de deux masses."],
    ]],
    ["Se familiariser avec les motifs organisés", [["s-motifs", "Identifier la structure d'un motif répétitif ou évolutif (simple) indépendamment des éléments physiques qui le composent."]]],
  ] },
  { id: "monde", t: "Explorer le monde", dom: "Découvrir le monde", parties: [
    ["", [
      ["s-temps", "Le temps : repérer. Situer. Ordonner. Représenter."],
      ["s-espace", "L'espace : repérer. Situer. Orienter. Représenter."],
      ["s-vivant", "Le vivant : identifier. Catégoriser. Adopter une attitude respectueuse des lieux et du vivant."],
      ["s-matiere", "La matière : utiliser. Classer. Fabriquer."],
      ["s-objets", "Les objets : utiliser. Fabriquer. Construire."],
      ["s-securite", "Les règles de sécurité et d'hygiène : comprendre et avoir conscience des risques liés à l'usage des objets. Appliquer des règles d'hygiène."],
      ["s-numerique", "Les outils numériques : les utiliser de manière adaptée."],
    ]],
  ] },
  { id: "ensemble", t: "Apprendre ensemble et vivre ensemble", dom: null, observations: true, parties: [
    ["", [
      ["s-effort", "S'engager dans l'effort. Persévérer."],
      ["s-consignes", "Prendre en compte les consignes collectives."],
      ["s-projets", "Participer aux activités, à la réalisation de projets communs. Coopérer. Prendre des initiatives, des responsabilités au sein d'un groupe."],
      ["s-societe", "Connaître et appliquer les principes premiers de la vie en société. S'appuyer sur ses premières expériences morales."],
    ]],
  ] },
];
