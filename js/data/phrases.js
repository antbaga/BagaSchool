// Banque de l'outil « Phrase du jour » (js/phrase.js) : phrases analysées à la main, par niveau.
// Notation : mot/classe, séparés par des espaces ; un groupe = [FONCTION mots…].
//   Classes : N nom, NP nom propre, D déterminant, A adjectif, V verbe (auxiliaire compris), Pr pronom,
//             Adv adverbe, P préposition, C conjonction de coordination, CS conjonction de subordination.
//             Ponctuation : « ./ », « ,/ »… (sans classe).
//   Fonctions : S sujet, COD, COI, CCT / CCL / CCC compléments circonstanciels de temps, de lieu, de cause,
//               CC complément circonstanciel sans type, ATT attribut du sujet.
//   L'outil n'affiche que ce qui est au programme du niveau choisi (programmes 2025 du cycle 3,
//   repères Éduscol pour le cycle 2) : le reste apparaît en gris, sans étiquette.
// inf / t : infinitif et temps de chaque verbe conjugué, dans l'ordre de la phrase.
// tr : transformations [consigne, phrase transformée].
// Évite exprès : « au, du, aux » (prépositions contractées), déterminants numéraux, locutions (« à cause de »),
// subordonnées, compléments de lieu essentiels (« aller à la piscine ») : leur analyse prête à discussion.

export const PHRASES = {
  CE1: [
    { p: "[S Le/D petit/A chat/N] dort/V [CCL sur/P le/D canapé/N] ./", inf: ["dormir"], t: ["présent"], tr: [["Au futur", "Le petit chat dormira sur le canapé."], ["Commence par « Les petits chats »", "Les petits chats dorment sur le canapé."]] },
    { p: "[S Ma/D grande/A sœur/N] lit/V [COD une/D histoire/N] ./", inf: ["lire"], t: ["présent"], tr: [["Au futur", "Ma grande sœur lira une histoire."], ["Commence par « Mes grandes sœurs »", "Mes grandes sœurs lisent une histoire."]] },
    { p: "[S Les/D enfants/N] jouaient/V [CCL dans/P la/D cour/N] ./", inf: ["jouer"], t: ["imparfait"], tr: [["Au présent", "Les enfants jouent dans la cour."], ["Commence par « Nous »", "Nous jouions dans la cour."]] },
    { p: "[S Nous/Pr] mangerons/V [COD une/D tarte/N délicieuse/A] ./", inf: ["manger"], t: ["futur"], tr: [["Au présent", "Nous mangeons une tarte délicieuse."], ["Commence par « Je »", "Je mangerai une tarte délicieuse."]] },
    { p: "[S Le/D vent/N froid/A] souffle/V [CCT ce/D matin/N] ./", inf: ["souffler"], t: ["présent"], tr: [["À l'imparfait", "Le vent froid soufflait ce matin."], ["Commence par « Les vents froids »", "Les vents froids soufflent ce matin."]] },
    { p: "[S Tu/Pr] ranges/V [COD ton/D cartable/N] ./", inf: ["ranger"], t: ["présent"], tr: [["Au futur", "Tu rangeras ton cartable."], ["Commence par « Vous »", "Vous rangez votre cartable."]] },
    { p: "[S Le/D boulanger/N] préparait/V [COD des/D croissants/N chauds/A] ./", inf: ["préparer"], t: ["imparfait"], tr: [["Au présent", "Le boulanger prépare des croissants chauds."], ["Au futur", "Le boulanger préparera des croissants chauds."]] },
    { p: "[S Les/D oiseaux/N] chanteront/V [CCL dans/P le/D jardin/N] ./", inf: ["chanter"], t: ["futur"], tr: [["Au présent", "Les oiseaux chantent dans le jardin."], ["Commence par « L'oiseau »", "L'oiseau chantera dans le jardin."]] },
    { p: "[S Mon/D gros/A chien/N] creuse/V [COD un/D trou/N] [CCL dans/P le/D jardin/N] ./", inf: ["creuser"], t: ["présent"], tr: [["À l'imparfait", "Mon gros chien creusait un trou dans le jardin."], ["Commence par « Mes gros chiens »", "Mes gros chiens creusent un trou dans le jardin."]] },
    { p: "[S Vous/Pr] chantiez/V [COD une/D chanson/N] ./", inf: ["chanter"], t: ["imparfait"], tr: [["Au présent", "Vous chantez une chanson."], ["Commence par « Il »", "Il chantait une chanson."]] },
    { p: "[S Léa/NP] cueille/V [COD des/D fleurs/N jaunes/A] ./", inf: ["cueillir"], t: ["présent"], tr: [["Au futur", "Léa cueillera des fleurs jaunes."], ["Commence par « Léa et Tom »", "Léa et Tom cueillent des fleurs jaunes."]] },
    { p: "[S La/D maîtresse/N] écrira/V [COD la/D date/N] ./", inf: ["écrire"], t: ["futur"], tr: [["Au présent", "La maîtresse écrit la date."], ["À l'imparfait", "La maîtresse écrivait la date."]] },
    { p: "[S Je/Pr] finis/V [COD mon/D dessin/N] ./", inf: ["finir"], t: ["présent"], tr: [["Au futur", "Je finirai mon dessin."], ["Commence par « Nous »", "Nous finissons notre dessin."]] },
    { p: "[S Les/D poules/N] picoraient/V [COD le/D grain/N] ./", inf: ["picorer"], t: ["imparfait"], tr: [["Au présent", "Les poules picorent le grain."], ["Commence par « La poule »", "La poule picorait le grain."]] },
    { p: "[S Il/Pr] fera/V [COD un/D grand/A château/N] ./", inf: ["faire"], t: ["futur"], tr: [["Au présent", "Il fait un grand château."], ["Commence par « Elles »", "Elles feront un grand château."]] },
  ],
  CE2: [
    { p: "[CCT Ce/D matin/N] ,/ [S les/D élèves/N] ont/V visité/V [COD un/D musée/N] ./", inf: ["visiter"], t: ["passé composé"], tr: [["Au futur", "Ce matin, les élèves visiteront un musée."], ["Commence par « l'élève »", "Ce matin, l'élève a visité un musée."]] },
    { p: "[S Le/D chat/N] attrape/V [COD une/D souris/N grise/A] ./", inf: ["attraper"], t: ["présent"], tr: [["Au passé composé", "Le chat a attrapé une souris grise."], ["À l'imparfait", "Le chat attrapait une souris grise."]] },
    { p: "[CCT Demain/Adv] ,/ [S nous/Pr] ferons/V [COD une/D promenade/N] [CCL dans/P les/D bois/N] ./", inf: ["faire"], t: ["futur"], tr: [["Au passé composé, avec « Hier »", "Hier, nous avons fait une promenade dans les bois."], ["Commence par « je »", "Demain, je ferai une promenade dans les bois."]] },
    { p: "[S Ma/D tante/N] téléphone/V [COI à/P sa/D voisine/N] ./", inf: ["téléphoner"], t: ["présent"], tr: [["Au passé composé", "Ma tante a téléphoné à sa voisine."], ["Au futur", "Ma tante téléphonera à sa voisine."]] },
    { p: "[S Les/D enfants/N] construisaient/V [COD une/D cabane/N] [CCL dans/P la/D forêt/N] ./", inf: ["construire"], t: ["imparfait"], tr: [["Au présent", "Les enfants construisent une cabane dans la forêt."], ["Au passé composé", "Les enfants ont construit une cabane dans la forêt."]] },
    { p: "[S Elle/Pr] a/V mangé/V [COD une/D très/Adv grosse/A pomme/N] ./", inf: ["manger"], t: ["passé composé"], tr: [["Au présent", "Elle mange une très grosse pomme."], ["Commence par « Elles »", "Elles ont mangé une très grosse pomme."]] },
    { p: "[S Le/D facteur/N] apporte/V [COD une/D lettre/N] [COI à/P mon/D père/N] ./", inf: ["apporter"], t: ["présent"], tr: [["À l'imparfait", "Le facteur apportait une lettre à mon père."], ["Au passé composé", "Le facteur a apporté une lettre à mon père."]] },
    { p: "[CCT Hier/Adv] ,/ [S tu/Pr] as/V oublié/V [COD ton/D écharpe/N] ./", inf: ["oublier"], t: ["passé composé"], tr: [["Commence par « vous »", "Hier, vous avez oublié votre écharpe."], ["Commence par « elle »", "Hier, elle a oublié son écharpe."]] },
    { p: "[S Les/D grenouilles/N vertes/A] sautent/V [CCL dans/P la/D mare/N] ./", inf: ["sauter"], t: ["présent"], tr: [["À l'imparfait", "Les grenouilles vertes sautaient dans la mare."], ["Au futur", "Les grenouilles vertes sauteront dans la mare."]] },
    { p: "[CCL Dans/P le/D ciel/N] ,/ [S les/D nuages/N gris/A] avancent/V ./", inf: ["avancer"], t: ["présent"], tr: [["Au futur", "Dans le ciel, les nuages gris avanceront."], ["Commence par « le nuage gris »", "Dans le ciel, le nuage gris avance."]] },
    { p: "[S Nous/Pr] regardions/V [COD les/D étoiles/N] [CCT chaque/D soir/N] ./", inf: ["regarder"], t: ["imparfait"], tr: [["Au présent", "Nous regardons les étoiles chaque soir."], ["Commence par « Je »", "Je regardais les étoiles chaque soir."]] },
    { p: "[S Mon/D frère/N] n'/Adv aime/V pas/Adv [COD les/D épinards/N] ./", inf: ["aimer"], t: ["présent"], tr: [["À la forme affirmative", "Mon frère aime les épinards."], ["À l'imparfait", "Mon frère n'aimait pas les épinards."]] },
    { p: "[S Les/D pompiers/N courageux/A] ont/V éteint/V [COD l'/D incendie/N] ./", inf: ["éteindre"], t: ["passé composé"], tr: [["Au présent", "Les pompiers courageux éteignent l'incendie."], ["Au futur", "Les pompiers courageux éteindront l'incendie."]] },
    { p: "[S Vous/Pr] parlerez/V [COI à/P la/D directrice/N] ./", inf: ["parler"], t: ["futur"], tr: [["Au passé composé", "Vous avez parlé à la directrice."], ["Commence par « Tu »", "Tu parleras à la directrice."]] },
    { p: "[CCT En/P hiver/N] ,/ [S les/D ours/N] dorment/V [CCL dans/P leur/D grotte/N] ./", inf: ["dormir"], t: ["présent"], tr: [["À l'imparfait", "En hiver, les ours dormaient dans leur grotte."], ["Commence par « l'ours »", "En hiver, l'ours dort dans sa grotte."]] },
  ],
  CM1: [
    { p: "[S Le/D jardinier/N] arrose/V [COD les/D tomates/N et/C les/D salades/N] ./", inf: ["arroser"], t: ["présent"], tr: [["À l'imparfait", "Le jardinier arrosait les tomates et les salades."], ["Au passé composé", "Le jardinier a arrosé les tomates et les salades."]] },
    { p: "[CCT Pendant/P les/D vacances/N] ,/ [S ma/D cousine/N] a/V écrit/V [COI à/P ses/D amis/N] ./", inf: ["écrire"], t: ["passé composé"], tr: [["Au futur", "Pendant les vacances, ma cousine écrira à ses amis."], ["Commence par « mes cousines »", "Pendant les vacances, mes cousines ont écrit à leurs amis."]] },
    { p: "[S Ces/D randonneurs/N] traversent/V [COD la/D montagne/N] [CCT chaque/D été/N] ./", inf: ["traverser"], t: ["présent"], tr: [["À l'imparfait", "Ces randonneurs traversaient la montagne chaque été."], ["Commence par « Ce randonneur »", "Ce randonneur traverse la montagne chaque été."]] },
    { p: "[S Il/Pr] [COD la/Pr] regarde/V ./", inf: ["regarder"], t: ["présent"], tr: [["Remplace « la » par « la lune »", "Il regarde la lune."], ["À l'imparfait", "Il la regardait."]] },
    { p: "[S Mes/D parents/N] achèteront/V [COD une/D nouvelle/A voiture/N] [CCT l'/D année/N prochaine/A] ./", inf: ["acheter"], t: ["futur"], tr: [["Au passé composé, avec « l'année dernière »", "Mes parents ont acheté une nouvelle voiture l'année dernière."], ["Commence par « Mon oncle »", "Mon oncle achètera une nouvelle voiture l'année prochaine."]] },
    { p: "[S Le/D chevalier/N courageux/A] combattait/V [COD un/D terrible/A dragon/N] ./", inf: ["combattre"], t: ["imparfait"], tr: [["Au présent", "Le chevalier courageux combat un terrible dragon."], ["Au passé composé", "Le chevalier courageux a combattu un terrible dragon."]] },
    { p: "[S Nous/Pr] avons/V parlé/V [COI de/P nos/D projets/N] ./", inf: ["parler"], t: ["passé composé"], tr: [["Au présent", "Nous parlons de nos projets."], ["Commence par « Je »", "J'ai parlé de mes projets."]] },
    { p: "[CCL Sur/P la/D plage/N] ,/ [S Inès/NP] ramasse/V [COD des/D coquillages/N] ./", inf: ["ramasser"], t: ["présent"], tr: [["À l'imparfait", "Sur la plage, Inès ramassait des coquillages."], ["Au futur", "Sur la plage, Inès ramassera des coquillages."]] },
    { p: "[S Les/D abeilles/N] fabriquent/V [COD le/D miel/N] [CCL dans/P la/D ruche/N] ./", inf: ["fabriquer"], t: ["présent"], tr: [["Commence par « L'abeille »", "L'abeille fabrique le miel dans la ruche."], ["Au passé composé", "Les abeilles ont fabriqué le miel dans la ruche."]] },
    { p: "[S Tu/Pr] ne/Adv joues/V jamais/Adv [CCL dans/P la/D rue/N] ./", inf: ["jouer"], t: ["présent"], tr: [["Au futur", "Tu ne joueras jamais dans la rue."], ["Commence par « Vous »", "Vous ne jouez jamais dans la rue."]] },
    { p: "[S Le/D renard/N et/C le/D loup/N] chassaient/V [CCT la/D nuit/N] ./", inf: ["chasser"], t: ["imparfait"], tr: [["Au présent", "Le renard et le loup chassent la nuit."], ["Garde seulement « Le renard »", "Le renard chassait la nuit."]] },
    { p: "[S Elle/Pr] offrira/V [COD ce/D livre/N] [COI à/P son/D frère/N] ./", inf: ["offrir"], t: ["futur"], tr: [["Au passé composé", "Elle a offert ce livre à son frère."], ["Remplace « à son frère » par un pronom", "Elle lui offrira ce livre."]] },
    { p: "[S Le/D maître/N] explique/V [COD la/D règle/N] [COI à/P ses/D élèves/N] ./", inf: ["expliquer"], t: ["présent"], tr: [["À l'imparfait", "Le maître expliquait la règle à ses élèves."], ["Au passé composé", "Le maître a expliqué la règle à ses élèves."]] },
    { p: "[CCT Autrefois/Adv] ,/ [S les/D gens/N] lavaient/V [COD leur/D linge/N] [CCL à/P la/D rivière/N] ./", inf: ["laver"], t: ["imparfait"], tr: [["Commence par « ma grand-mère »", "Autrefois, ma grand-mère lavait son linge à la rivière."], ["Commence par « nous »", "Autrefois, nous lavions notre linge à la rivière."]] },
    { p: "[CCT Ce/D soir/N] ,/ [S vous/Pr] regarderez/V [COD un/D film/N] ./", inf: ["regarder"], t: ["futur"], tr: [["Au passé composé", "Ce soir, vous avez regardé un film."], ["Commence par « tu »", "Ce soir, tu regarderas un film."]] },
  ],
  CM2: [
    { p: "[CCT Soudain/Adv] ,/ [S le/D loup/N] sortit/V [CCL de/P la/D forêt/N] ./", inf: ["sortir"], t: ["passé simple"], tr: [["Au passé composé", "Soudain, le loup est sorti de la forêt."], ["Commence par « les loups »", "Soudain, les loups sortirent de la forêt."]] },
    { p: "[S Le/D ciel/N] devenait/V [ATT très/Adv sombre/A] ./", inf: ["devenir"], t: ["imparfait"], tr: [["Au présent", "Le ciel devient très sombre."], ["Au passé simple", "Le ciel devint très sombre."]] },
    { p: "[S Les/D enfants/N] tremblaient/V [CCC de/P froid/N] ./", inf: ["trembler"], t: ["imparfait"], tr: [["Au passé simple", "Les enfants tremblèrent de froid."], ["Commence par « L'enfant »", "L'enfant tremblait de froid."]] },
    { p: "[CCC Par/P prudence/N] ,/ [S le/D capitaine/N] a/V ralenti/V [COD son/D navire/N] ./", inf: ["ralentir"], t: ["passé composé"], tr: [["Au plus-que-parfait", "Par prudence, le capitaine avait ralenti son navire."], ["Au futur", "Par prudence, le capitaine ralentira son navire."]] },
    { p: "[S Les/D explorateurs/N] avaient/V découvert/V [COD une/D île/N mystérieuse/A] ./", inf: ["découvrir"], t: ["plus-que-parfait"], tr: [["Au passé composé", "Les explorateurs ont découvert une île mystérieuse."], ["Commence par « L'explorateur »", "L'explorateur avait découvert une île mystérieuse."]] },
    { p: "[CCT Le/D lendemain/N] ,/ [S la/D princesse/N] écrivit/V [COD une/D lettre/N] [COI à/P son/D père/N] ./", inf: ["écrire"], t: ["passé simple"], tr: [["Au passé composé", "Le lendemain, la princesse a écrit une lettre à son père."], ["Commence par « les princesses »", "Le lendemain, les princesses écrivirent une lettre à leur père."]] },
    { p: "[S Ce/D vieux/A château/N] semble/V [ATT abandonné/A] ./", inf: ["sembler"], t: ["présent"], tr: [["À l'imparfait", "Ce vieux château semblait abandonné."], ["Commence par « Ces vieux châteaux »", "Ces vieux châteaux semblent abandonnés."]] },
    { p: "[CCL Dans/P le/D grenier/N] ,/ [S Zoé/NP] trouva/V [COD un/D coffre/N en/P bois/N] ./", inf: ["trouver"], t: ["passé simple"], tr: [["Au passé composé", "Dans le grenier, Zoé a trouvé un coffre en bois."], ["Au plus-que-parfait", "Dans le grenier, Zoé avait trouvé un coffre en bois."]] },
    { p: "[S Nous/Pr] [COI lui/Pr] parlerons/V [CCT demain/Adv] ./", inf: ["parler"], t: ["futur"], tr: [["Remplace « lui » par « à la directrice »", "Nous parlerons à la directrice demain."], ["Au passé composé, avec « hier »", "Nous lui avons parlé hier."]] },
    { p: "[S Les/D marins/N] hissèrent/V [COD les/D voiles/N] car/C [S le/D vent/N] se/Pr levait/V ./", inf: ["hisser", "se lever"], t: ["passé simple", "imparfait"], tr: [["Au présent", "Les marins hissent les voiles car le vent se lève."], ["Commence par « Le marin »", "Le marin hissa les voiles car le vent se levait."]] },
    { p: "[CCT Chaque/D matin/N] ,/ [S mon/D grand-père/N] lit/V [COD le/D journal/N] ./", inf: ["lire"], t: ["présent"], tr: [["À l'imparfait", "Chaque matin, mon grand-père lisait le journal."], ["Commence par « mes grands-parents »", "Chaque matin, mes grands-parents lisent le journal."]] },
    { p: "[S La/D tempête/N] a/V déraciné/V [COD plusieurs/D arbres/N] [CCT cette/D nuit/N] ./", inf: ["déraciner"], t: ["passé composé"], tr: [["Au passé simple", "La tempête déracina plusieurs arbres cette nuit."], ["Commence par « Les tempêtes »", "Les tempêtes ont déraciné plusieurs arbres cette nuit."]] },
    { p: "[S Léo/NP] ouvrit/V [COD la/D porte/N] et/C [S il/Pr] entra/V [CCL dans/P la/D cuisine/N] ./", inf: ["ouvrir", "entrer"], t: ["passé simple", "passé simple"], tr: [["Au présent", "Léo ouvre la porte et il entre dans la cuisine."], ["Au passé composé", "Léo a ouvert la porte et il est entré dans la cuisine."]] },
    { p: "[S Ma/D sœur/N] est/V [ATT malade/A] [CCT depuis/P lundi/N] ./", inf: ["être"], t: ["présent"], tr: [["À l'imparfait", "Ma sœur était malade depuis lundi."], ["Commence par « Mon frère »", "Mon frère est malade depuis lundi."]] },
    { p: "[S Le/D peintre/N] avait/V terminé/V [COD son/D tableau/N] [CCT avant/P la/D nuit/N] ./", inf: ["terminer"], t: ["plus-que-parfait"], tr: [["Au passé simple", "Le peintre termina son tableau avant la nuit."], ["Commence par « Les peintres »", "Les peintres avaient terminé leurs tableaux avant la nuit."]] },
  ],
};

// Mots fréquents reconnus d'office dans « Ma phrase » (la prof corrige si besoin).
export const DEVINE = {
  D: "le la les l' un une des mon ma mes ton ta tes son sa ses notre nos votre vos leur leurs ce cet cette ces chaque plusieurs",
  Pr: "je j' tu il elle on nous vous ils elles me m' te t' se s' lui eux",
  P: "à de dans sur sous avec pour par chez vers entre pendant depuis avant après sans contre en",
  C: "mais ou et donc or ni car",
  CS: "quand lorsque puisque comme si",
  Adv: "ne n' pas jamais plus très trop bien mal vite souvent toujours hier demain aujourd'hui ici là beaucoup peu encore déjà aussi soudain autrefois",
};
