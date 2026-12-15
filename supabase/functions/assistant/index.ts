// BagaSchool : relais de l'assistant IA « Turing » (page Assistant IA et panneau « Demander à l'IA » des fiches).
// L'app envoie la conversation (texte seulement, prénoms déjà remplacés) et un petit contexte (classe, période,
// créneaux et progression de la semaine, fiche ouverte). La fonction :
//  1. vérifie la session et l'accès (administratrice, accès anticipé de la table ia_acces, ou tous si secret IA_OUVERT=1) ;
//  2. vérifie les crédits du mois (table ia_credits, remise à zéro au changement de mois) ;
//  3. appelle Gemini avec la clé GEMINI_API_KEY (jamais dans l'app) et ses outils (proposer_fiche, proposer_semaine, proposer_mot, proposer_evaluation, proposer_devoirs, proposer_changements, proposer_ouverture, proposer_impression, proposer_document, consulter) ;
//  4. décompte les crédits d'après les tokens renvoyés par Gemini et note la demande dans ia_journal (sans le texte).
// Secrets : GEMINI_API_KEY (obligatoire), IA_MODELE (défaut gemini-3.5-flash-lite), IA_REFLEXION (minimal, low, medium, high ; défaut medium), IA_OUVERT, IA_QUOTA (défaut 300),
// IA_PRIX_ENTREE / IA_PRIX_SORTIE (dollars par million de tokens), IA_DOLLARS_CREDIT (défaut 0.002).
// Rien n'est écrit dans les données de la prof ici : l'app affiche des propositions, la prof clique pour les ajouter.
import { createClient } from "npm:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const rep = (corps: unknown, status = 200) =>
  new Response(JSON.stringify(corps), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const env = (k: string, d = "") => Deno.env.get(k)?.trim() || d;
const nombre = (k: string, d: number) => { const n = Number(env(k)); return Number.isFinite(n) && n > 0 ? n : d; };

const MODELE = () => env("IA_MODELE", "gemini-3.5-flash-lite");
const QUOTA = () => Math.round(nombre("IA_QUOTA", 300));
const moisCourant = () => new Date().toISOString().slice(0, 7);
// Prix par défaut : gemini-3.5-flash-lite, offre payante (vérifiés le 2026-12-08 sur ai.google.dev/gemini-api/docs/pricing).
// v0.228 : les tokens d'entrée relus du cache de Gemini (cache implicite : consignes et outils, identiques à chaque demande) sont
// comptés au prix du cache, IA_PRIX_CACHE (défaut : un dixième du prix d'entrée, à vérifier sur la page des prix du modèle).
export const dollarsPour = (entree: number, sortie: number, cache = 0) => {
  const pe = nombre("IA_PRIX_ENTREE", 0.30), c = Math.max(0, Math.min(entree, cache));
  return ((entree - c) * pe + c * nombre("IA_PRIX_CACHE", pe / 10) + sortie * nombre("IA_PRIX_SORTIE", 2.50)) / 1e6;
};
export function creditsPour(entree: number, sortie: number, cache = 0) {
  return Math.max(1, Math.ceil(dollarsPour(entree, sortie, cache) / nombre("IA_DOLLARS_CREDIT", 0.002)));
}

const PHASES = ["Rituel", "Rappel / réactivation", "Mise en situation", "Découverte", "Recherche", "Expérimentation", "Mise en commun",
  "Institutionnalisation", "Entraînement", "Réinvestissement", "Évaluation", "Remédiation", "Bilan"];
const MODALITES = ["Collectif", "Individuel", "Binômes", "Groupes", "Ateliers"];
const S = (description: string, extra: Record<string, unknown> = {}) => ({ type: "string", description, ...extra });

const OUTILS = [{
  functionDeclarations: [
    {
      name: "proposer_fiche",
      description: "Propose une fiche de préparation (séance) à la prof. Elle choisira de l'ajouter ou non. Quand une fiche est ouverte dans le contexte, ne remplis que les champs à changer : ils remplaceront ceux de cette fiche.",
      parameters: {
        type: "object",
        properties: {
          titre: S("Titre court de la séance"),
          discipline: S("Discipline, par exemple Mathématiques, Français, Questionner le monde"),
          domaine: S("Domaine de la discipline"),
          niveau: S("Niveau, par exemple CM1"),
          sequence: S("Nom de la séquence"),
          numSeance: S("Numéro de la séance dans la séquence"),
          duree: S("Durée totale, par exemple 45 min"),
          objectif: S("Objectif de la séance, une phrase"),
          materiel: S("Matériel"),
          phases: {
            type: "array",
            description: "Déroulement, dans l'ordre",
            items: {
              type: "object",
              properties: {
                type: S("Type de phase", { enum: PHASES }),
                titre: S("Titre court de la phase"),
                duree: S("Durée, par exemple 10 min"),
                modalite: S("Organisation", { enum: MODALITES }),
                deroulement: S("Ce que font la prof et les élèves, 1 à 4 phrases"),
                criteresReussite: S("Critère de réussite pour l'élève, facultatif"),
                differenciation: S("Différenciation, facultatif"),
              },
              required: ["type", "titre", "duree", "deroulement"],
            },
          },
          traceEcrite: S("Trace écrite, facultatif"),
          seance: S("Identifiant de l'objectif de la programmation que cette fiche traite, copié de « progression » ou de « programmations » (forme programmation:période:notion:objectif)"),
          creneau: S("Identifiant du créneau du cahier journal où la séance aura lieu, copié de « creneaux » : la fiche y sera placée"),
          competences: { type: "array", description: "Identifiants de compétences des programmes, copiés de consulte.competences", items: { type: "string" } },
        },
      },
    },
    {
      name: "proposer_semaine",
      description: "Propose de remplir des créneaux du cahier journal. N'utilise que des identifiants de créneaux donnés dans le contexte.",
      parameters: {
        type: "object",
        properties: {
          titre: S("Titre court, par exemple « Fractions, semaine du 14 décembre »"),
          seances: {
            type: "array",
            items: {
              type: "object",
              properties: {
                creneau: S("Identifiant du créneau, copié du contexte"),
                contenu: S("Ce qui est prévu dans ce créneau (titre de la séance)"),
                objectif: S("Objectif de la séance, facultatif"),
              },
              required: ["creneau", "contenu"],
            },
          },
        },
        required: ["seances"],
      },
    },
    {
      name: "proposer_mot",
      description: "Propose un mot aux familles. La prof l'ouvre dans « À imprimer › Mot aux familles » de BagaSchool (une copie par élève, coupon-réponse à découper) pour l'imprimer.",
      parameters: {
        type: "object",
        properties: {
          titre: S("Titre court, par exemple « Grève du 9 décembre » ou « Sortie au musée »"),
          texte: S("Le message, de « Chers parents, » jusqu'à la dernière phrase, sans la signature. Paragraphes séparés par une ligne vide."),
          signe: S("Signature, par défaut « L'enseignante »"),
          coupon: S("Coupon-réponse à découper sous le mot", { enum: ["aucun", "autorisation", "presence", "question", "lu", "libre"] }),
          objet: S("Objet ou question du coupon, par exemple « la sortie au musée du 12 janvier »"),
          avant: S("Date limite de retour du coupon, par exemple « vendredi 12 décembre »"),
          ton: S("Le ton du mot", { enum: ["simple", "chaleureux", "formel"] }),
          ent: S("Le même message pour l'ENT ou l'application de l'école : 2 à 5 phrases, les faits et ce que les parents doivent faire, sans coupon ni « Chers parents » répété ; se termine par la signature. À donner dès que le mot annonce quelque chose aux familles."),
          objetEnt: S("Objet du message ENT, court, par exemple « Sortie au musée le 12 janvier »"),
        },
        required: ["titre", "texte"],
      },
    },
    {
      name: "proposer_evaluation",
      description: "Propose une évaluation à créer dans « Mes élèves › Évaluations » de BagaSchool : une liste de compétences évaluées (une ligne chacune) et une consigne générale. La prof y saisira ensuite les résultats. Pour une nouvelle évaluation, écris aussi le sujet à imprimer et son corrigé (sujet, corrige, duree, bareme) : la carte les montre en onglets et les range dans Mes documents. Quand une évaluation est ouverte dans le contexte (page.evaluationOuverte), l'outil la modifie : donne les champs à changer et, pour items, la liste complète voulue.",
      parameters: {
        type: "object",
        properties: {
          titre: S("Titre, par exemple « Fractions simples »"),
          discipline: S("Discipline, par exemple Mathématiques, Français"),
          niveau: S("Niveau, par exemple CM1"),
          consigne: S("Consigne générale, facultatif"),
          items: { type: "array", description: "Compétences évaluées, formulées « Je sais… » ou à l'infinitif, 3 à 8", items: { type: "string" } },
          sujet: S("Le sujet à imprimer pour l'élève, en entier, dans le Markdown de proposer_document. Commence par [prenom] puis # titre. Un exercice par compétence, dans l'ordre de items : « ### Exercice 1 · consigne courte (4 points) », puis l'exercice lui-même et la place pour répondre ([lignes 2], tableau à compléter, « [ ] » pour un QCM, ____ pour un mot à écrire). Du plus simple au plus difficile. Rien que du texte et des tableaux : pas de figure à colorier ni de dessin à compléter."),
          corrige: S("Le corrigé, en Markdown : mêmes numéros d'exercices, les réponses attendues, les points par réponse et l'erreur fréquente à surveiller quand il y en a une"),
          duree: S("Durée prévue, par exemple « 30 min »"),
          bareme: S("Total des points, par exemple « 20 »"),
        },
        required: ["titre", "items"],
      },
    },
    {
      name: "proposer_changements",
      description: "Modifie les données de BagaSchool : crée, modifie, supprime ou vide des éléments. Les changements s'affichent tout de suite en surbrillance sur la page de la prof, qui les valide ou les refuse : utilise cet outil dès qu'elle demande un changement, au lieu de décrire ce qu'elle pourrait faire. Types et champs : "
        + "journal = créneau du cahier journal d'un jour précis (id copié de « creneaux », de la forme date|créneau ; modifier : contenu, objectif, differenciation, competences = identifiants de compétences des programmes copiés de consulte.competences, fiche = identifiant d'une fiche de préparation à lier (copié de consulte.fiches ou de ficheOuverte), seance = identifiant d'un objectif de la programmation à lier (copié de « progression » ou de « programmations »), statut = fait, reporter, modifie ou aucun (reporter : l'app déplace elle-même le contenu au prochain cours de la matière et fait glisser les suivants, ne recopie rien toi-même), et pour ce jour seulement discipline, libelle, debut, fin ; vider : enlève le contenu ; supprimer : enlève le créneau ce jour-là ; creer : date, debut, fin, discipline, libelle, contenu). "
        + "edt = créneau de la semaine type de l'emploi du temps (id copié de page.emploiDuTemps ; creer ou modifier : jour, debut, fin, discipline, libelle, niveau ; supprimer). "
        + "devoir (id copié de « devoirs » ; creer : date, discipline, texte, genre parmi faire, apprendre, lire, apporter, signer ; modifier ; supprimer). "
        + "evenement = calendrier de la classe (id copié de « evenements » ; creer : date, heure, genre parmi sortie, photos, spectacle, conseil, parents, intervenant, autre, titre, note ; modifier ; supprimer). "
        + "fiche = fiche de préparation (id de ficheOuverte ; modifier : seulement les champs à changer, phases remplace tout le déroulement, competences = identifiants copiés de consulte.competences ; creer ; supprimer). "
        + "evaluation (id de page.evaluationOuverte ; modifier : titre, consigne, items = liste complète voulue ; creer ; supprimer). "
        + "notion = notion (compétence) d'une programmation (id copié de « programmations », de la forme programmation:période:notion ; modifier : periode = numéro de la période où la déplacer, semaineDebut et semaineFin = semaines de la période où répartir ses objectifs, titre, items = nouvelle liste d'objectifs ; supprimer ; creer : id de la programmation, periode, titre, items = objectifs, semaineDebut, semaineFin). Une notion faite ne change pas de période ; une notion commencée que tu déplaces est coupée par l'app, ses objectifs pas faits partent dans une notion « … (suite) ». "
        + "seance = objectif d'une notion (id copié de « programmations » ou de « progression », de la forme programmation:période:notion:objectif ; modifier : titre, objectif, semaine = numéro de la semaine dans la période ; supprimer ; creer : id de la notion, titre, semaine). "
        + "tableau = un tableau de « Mon tableau », l'espace de projection de la classe (id copié de page.monTableau.tableaux ; creer : nom, zones = 1 à 4 identifiants d'outils de la liste « outils » affichés côte à côte, le premier est la zone principale, raccourcis = jusqu'à 10 identifiants d'outils gardés en ronds au bord de l'écran, matieres = disciplines de page.monTableau.matieres pendant lesquelles ce tableau est proposé, reglages = liste de { cle, valeur } où cle = « outil.réglage » (exemple minuteur.minutes), clés et valeurs copiées de outilsReglables, pour qu'un outil affiché dans une zone s'ouvre déjà réglé ; modifier : nom, zones, raccourcis, matieres, reglages ; supprimer). "
        + "imprimer = réglages du modèle « À imprimer » ouvert (id de page.modeleOuvert ; modifier : reglages = liste de { cle, valeur }, cle et choix copiés de page.modeleOuvert.reglages). "
        + "programmation = la programmation d'une discipline pour l'année (action creer, sans id : discipline = nom exact de « disciplines », niveau, notions = liste de { periode de 1 à 5, titre de la notion, items = ses objectifs, 2 à 6 }, pour les 5 périodes ; l'app répartit les objectifs sur les semaines de chaque période. Une programmation par discipline, donc un changement par discipline. supprimer : id de la programmation). "
        + "emploi = un emploi du temps entier (action creer quand celui de la classe est vide, action modifier pour le refaire en entier quand les heures sont déséquilibrées ou que des créneaux se chevauchent ; sans id) : l'app le calcule elle-même aux horaires officiels du niveau, avec les récréations, le français et les maths chaque jour, en tranches qui alternent. Champs, tous facultatifs sauf niveau si classe.niveaux est vide : niveau, jours = jours de classe, matinDebut, matinFin, apremDebut, apremFin, recreMatin ou recreAprem = « aucune », organisation = tes choix par matière { matiere = nom exact de « disciplines », moment = matin ou aprem, duree = minutes d'une séance (pour le français et les maths : le maximum d'affilée), tousLesJours }. "
        + "classe = le profil de la classe (action modifier, sans id : niveaux = liste parmi PS, MS, GS, CP, CE1, CE2, CM1, CM2 ; jours = jours de classe). "
        + "preference = Moi › Mes préférences (action modifier, sans id : reglages = liste de { cle, valeur }). Clés et valeurs : police (ecole, cursive, baton, lisible, lexend, dys, arrondie, nunito, quicksand, grandstander, comic, playpen, patrick, delius, shortstack, classique, lato, livre) ; maj = majuscules en cursive (cursives, baton) ; seyes = lignes Seyès (auto, 4, 3, 2.5, 2) ; entete (prenom-date, prenom, aucun) ; encre (couleur, nb) ; o = sens des nouveaux documents (portrait, paysage) ; marges (etroites, normales, larges) ; taille (12, 14, 16, 18, 20, 24) ; interligne (1, 1.15, 1.5, 2) ; signature = texte ; adresse = consignes aux élèves (tu, vous) ; habitudes = texte, ce que Turing doit savoir de sa façon de travailler ; journees (journal, edt) ; rythmePrep (semaine, periode) ; jourPrep (mercredi, vendredi, samedi) ; duree = durée d'une séance (30, 45, 60) ; repartition (etaler, suite). Le thème, la teinte et les animations se règlent par appareil dans la page : propose de l'ouvrir (#/preferences). "
        + "appel = l'appel d'un élève (modifier seulement : eleve = sa désignation « Élève N » reçue, date si ce n'est pas aujourd'hui, moment = matin, aprem ou journee, etat = absent, retard ou present, cantine = oui ou non ; un changement par élève). "
        + "comportement = une remarque de comportement pour un élève (creer seulement : eleve = « Élève N », signe = + ou -, categorie parmi Participation, Entraide, Effort, Autonomie, Respect des règles, Travail soigné pour +, ou Bavardage, Agitation, Travail non fait, Oubli de matériel, Conflit, Manque de respect pour -, note courte facultative, date si ce n'est pas aujourd'hui). "
        + "ateliers = les ateliers de la semaine en maternelle (seulement si « ateliers » est dans le contexte ; creer : date = le lundi de la semaine, ateliers = liste de { moment : matin ou aprem, type : dirige, atsem, semi ou autonome, titre, domaine = domaine d'apprentissage de la maternelle, descriptif = ce que font les élèves et le matériel }, 3 ou 4 ateliers par moment, la rotation des groupes est calculée par l'app ; modifier : id copié de « ateliers », ateliers = la liste complète du moment à changer, dans l'ordre ; supprimer). "
        + "variante = un emploi du temps modifié pour quelques semaines seulement (stage, piscine, intervenant, fin d'année) : creer avec nom, du et au (AAAA-MM-JJ) fait une copie datée de l'emploi du temps de base, le reste de l'année ne change pas ; une fois validée par la prof, la page Emploi du temps l'affiche et tu changes ses créneaux à la demande suivante avec le type edt (dis-le dans ton message) ; modifier : nom (id copié de page.emploiDuTemps.modifies) ; supprimer : id, retour à la base. Pour un seul jour différent, utilise le type journal. "
        + "remplacement = un jour de remplacement dans Moi › Mes remplacements (creer : date, ecole = nom de l'école, repris tel quel de remplacements.ecoles si elle y est, commune et km = kilomètres aller-retour seulement si la prof les a dits, duree = journee, matin ou aprem, classe = niveau remplacé, note ; un changement par jour ; modifier ou supprimer : id = la date). "
        + "eleve = un élève à ajouter à la classe (action creer seulement : prenom, nom facultatif, niveau facultatif ; un changement par élève). "
        + "Heures au format HH:MM, dates au format AAAA-MM-JJ.",
      parameters: {
        type: "object",
        properties: {
          resume: S("Titre des changements en quelques mots"),
          message: S("Pour la prof : ce que tu as changé, précisément, avec les valeurs (« 6 problèmes au lieu de 4, place pour les calculs réduite », « l'anglais passe du vendredi 13 h 30 au mardi 15 h 15 »), et pourquoi en quelques mots. Une ou deux phrases, ou une courte liste s'il y a plus de trois changements."),
          changements: {
            type: "array",
            items: {
              type: "object",
              properties: {
                type: S("Type d'élément", { enum: ["journal", "edt", "devoir", "evenement", "fiche", "evaluation", "notion", "seance", "tableau", "imprimer", "emploi", "classe", "eleve", "programmation", "preference", "remplacement", "appel", "comportement", "variante", "ateliers"] }),
                action: S("Action", { enum: ["creer", "modifier", "supprimer", "vider"] }),
                id: S("Identifiant de l'élément, copié du contexte (inutile pour creer, sauf notion et seance)"),
                etape: S("Quand la prof a demandé plusieurs tâches : nom court de la tâche à laquelle ce changement appartient, le même pour tous les changements de cette tâche (« Dictée flash », « Sortie au musée »)"),
                // les champs à écrire, selon le type (seulement ceux qui changent)
                titre: S("Titre"), texte: S("Texte"), contenu: S("Ce qui est prévu dans le créneau"), objectif: S("Objectif"), differenciation: S("Différenciation"),
                discipline: S("Discipline"), libelle: S("Libellé du créneau"), niveau: S("Niveau"), domaine: S("Domaine"), sequence: S("Séquence"), numSeance: S("Numéro de séance"),
                date: S("AAAA-MM-JJ"), heure: S("HH:MM"), jour: S("Lundi, Mardi…"), debut: S("HH:MM"), fin: S("HH:MM"), duree: S("Durée"),
                periode: S("Numéro de période, de 1 à 5"), semaineDebut: S("Numéro de semaine dans la période"), semaineFin: S("Numéro de semaine dans la période"), semaine: S("Numéro de semaine dans la période"),
                genre: S("Genre de devoir (faire, apprendre, lire, apporter, signer) ou d'événement (sortie, photos, spectacle, conseil, parents, intervenant, autre)"), note: S("Note"), consigne: S("Consigne"), materiel: S("Matériel"), traceEcrite: S("Trace écrite"),
                items: { type: "array", items: { type: "string" } },
                competences: { type: "array", description: "Journal ou fiche : identifiants de compétences des programmes, copiés de consulte.competences", items: { type: "string" } },
                statut: S("Journal : la séance est faite, à reporter, modifiée, ou aucun pour enlever le statut", { enum: ["fait", "reporter", "modifie", "aucun"] }),
                fiche: S("Journal : identifiant de la fiche de préparation à lier au créneau"), seance: S("Journal : identifiant de l'objectif de la programmation à lier au créneau"),
                eleve: S("Appel ou comportement : désignation de l'élève, « Élève N » telle que reçue"), etat: S("Appel : absent, retard ou present", { enum: ["absent", "retard", "present"] }), moment: S("Appel : matin, aprem ou journee", { enum: ["matin", "aprem", "journee"] }),
                cantine: S("Appel : l'élève mange à la cantine, oui ou non", { enum: ["oui", "non"] }), signe: S("Comportement : + ou -", { enum: ["+", "-"] }), categorie: S("Comportement : catégorie de la remarque"),
                ecole: S("Remplacement : nom de l'école"), commune: S("Remplacement : commune de l'école"), km: S("Remplacement : kilomètres aller-retour"), classe: S("Remplacement : niveau ou classe remplacée"),
                nom: S("Nom du tableau, ou nom de famille d'un élève"), prenom: S("Prénom de l'élève"),
                du: S("Variante : premier jour, AAAA-MM-JJ"), au: S("Variante : dernier jour, AAAA-MM-JJ"),
                ateliers: { type: "array", description: "Ateliers de la semaine (maternelle)", items: { type: "object", properties: { moment: S("matin ou aprem", { enum: ["matin", "aprem"] }), type: S("Qui encadre", { enum: ["dirige", "atsem", "semi", "autonome"] }), titre: S("Titre de l'atelier"), domaine: S("Domaine d'apprentissage"), descriptif: S("Ce que font les élèves, matériel") }, required: ["moment", "titre"] } },
                niveaux: { type: "array", description: "Classe : niveaux de la classe", items: { type: "string" } }, jours: { type: "array", description: "Classe ou emploi : jours de classe (Lundi, Mardi…)", items: { type: "string" } },
                matinDebut: S("HH:MM"), matinFin: S("HH:MM"), apremDebut: S("HH:MM"), apremFin: S("HH:MM"), recreMatin: S("« aucune » pour ne pas mettre de récréation le matin"), recreAprem: S("« aucune » pour ne pas mettre de récréation l'après-midi"),
                notions: { type: "array", description: "Programmation : les notions de l'année", items: { type: "object", properties: { periode: S("Numéro de période, de 1 à 5"), titre: S("Titre de la notion"), items: { type: "array", description: "Objectifs de la notion, 2 à 6", items: { type: "string" } } }, required: ["periode", "titre", "items"] } },
                organisation: { type: "array", description: "Emploi : choix par matière", items: { type: "object", properties: { matiere: S("Nom exact, copié de « disciplines »"), moment: S("Moment de la journée", { enum: ["matin", "aprem"] }), duree: S("Durée d'une séance en minutes"), dureeMin: S("Durée minimale d'une séance de cette matière, en minutes, quand la prof la demande"), dureeMax: S("Durée maximale d'une séance de cette matière, en minutes, quand la prof la demande"), tousLesJours: { type: "boolean" } }, required: ["matiere"] } }, zones: { type: "array", description: "Tableau : identifiants des outils affichés, 1 à 4", items: { type: "string" } },
                raccourcis: { type: "array", description: "Tableau : identifiants des outils en raccourci", items: { type: "string" } },
                matieres: { type: "array", description: "Tableau : disciplines pendant lesquelles il est proposé", items: { type: "string" } },
                phases: { type: "array", items: { type: "object", properties: { type: S("Type de phase", { enum: PHASES }), titre: S("Titre"), duree: S("Durée"), modalite: S("Organisation", { enum: MODALITES }), deroulement: S("Déroulement"), criteresReussite: S("Critère de réussite"), differenciation: S("Différenciation") } } },
                reglages: { type: "array", items: { type: "object", properties: { cle: S("Clé du réglage"), valeur: S("Valeur") }, required: ["cle", "valeur"] } },
              },
              required: ["type", "action"],
            },
          },
        },
        required: ["message", "changements"],
      },
    },
    {
      name: "repondre",
      description: "Répond par un texte, sans rien changer dans l'app. Pour une question d'information (« où j'en suis ? », « c'est quoi… ? », « que peux-tu faire ? »), pour accompagner un autre outil, ou quand l'app ne sait pas faire ce qui est demandé. Jamais pour décrire un changement que tu pourrais faire toi-même avec proposer_changements, ni pour demander « que veux-tu que je fasse ? ».",
      parameters: { type: "object", properties: { texte: S("La réponse, courte, en français. Markdown simple permis (listes, gras).") }, required: ["texte"] },
    },
    {
      name: "demander",
      description: "Pose UNE question à la prof quand une information indispensable manque et que le contexte ne permet aucune proposition raisonnable (par exemple un mot aux parents sans sujet). Jamais pour demander une confirmation : propose directement, elle validera ou refusera l'aperçu.",
      parameters: { type: "object", properties: { question: S("La question, courte"), choix: { type: "array", description: "2 à 4 réponses possibles, courtes, que la prof peut toucher", items: { type: "string" } } }, required: ["question"] },
    },
    {
      name: "proposer_rangement",
      description: "Range les documents importés de la prof (Mes documents) dans des dossiers. Seulement quand « page.documents » est dans le contexte (page Mes documents) : il liste ses documents (id, nom, genre, dossier actuel) et ses dossiers. Tu proposes des dossiers par matière, par période ou par usage d'après les noms des fichiers ; l'app crée les dossiers qui manquent et y déplace les documents quand la prof valide. Un document que tu ne sais pas classer reste où il est.",
      parameters: { type: "object", properties: {
        message: S("Une phrase : comment tu as rangé"),
        dossiers: { type: "array", description: "Les dossiers et ce qui y va", items: { type: "object", properties: { nom: S("Nom du dossier, repris tel quel de page.documents.dossiers s'il existe déjà"), documents: { type: "array", description: "Identifiants des documents à y mettre, copiés de page.documents.liste", items: { type: "string" } } }, required: ["nom", "documents"] } },
      }, required: ["dossiers"] },
    },
    {
      name: "continuer",
      description: "À appeler EN PLUS de tes propositions quand la demande est trop grande pour une seule réponse (des fiches pour chaque cours de la semaine, toutes les fiches d'une séquence…) : tu fais la première partie dans cette réponse, et l'app te redonne la main aussitôt pour la suite, sans que la prof ait rien à faire. Tout est réuni et relu pas à pas. Ne l'appelle jamais seul, ni quand tout est déjà fait.",
      parameters: { type: "object", properties: { reste: S("Ce qu'il reste à faire, en quelques mots (« les cours de jeudi et vendredi »)") }, required: ["reste"] },
    },
    {
      name: "consulter",
      description: "Demande à l'app ce qui te manque pour répondre ; elle te renvoie aussitôt la même demande avec la réponse dans « consulte » du contexte, sans que la prof ait rien à faire. modeles : les réglages possibles de modèles « À imprimer » (clés, choix, valeurs par défaut), avant proposer_impression. donnees : des données de la prof absentes du contexte, avec leurs identifiants : fiches (toutes ses fiches de préparation), evaluations (titres, sans les résultats), programmations (toute l'année en détail), tableaux (ceux de Mon tableau), journal (les créneaux du cahier journal d'une autre semaine : donne « semaine »), inspection (l'état du dossier d'inspection calculé par l'app : les pièces prêtes, et ce qui manque avec les dates et identifiants des créneaux : jours vides du cahier journal, séances du jour de l'inspection sans fiche, programmations absentes), findeperiode (le point de la période en cours, calculé par l'app : par discipline les objectifs pas faits avec leurs identifiants, ceux déjà prévus au cahier journal, les cours encore libres avant les vacances avec leurs identifiants de créneau, la charge de la période suivante), competences (les compétences des programmes officiels rangées dans l'app, avec leurs identifiants : donne « discipline », « niveau » et « recherche » = les mots de la notion travaillée). Inutile pour ce qui est déjà dans « consulte » ou dans le contexte. Appelle-le seul, sans autre outil.",
      parameters: { type: "object", properties: {
        modeles: { type: "array", description: "1 à 3 identifiants copiés de la liste « modeles » du contexte", items: { type: "string" } },
        donnees: { type: "array", description: "Les données voulues", items: { type: "string", enum: ["fiches", "evaluations", "programmations", "tableaux", "journal", "competences", "findeperiode", "inspection"] } },
        semaine: S("Pour journal : une date de la semaine voulue, AAAA-MM-JJ"),
        discipline: S("Pour competences : la discipline, par exemple Mathématiques"),
        niveau: S("Pour competences : le niveau, par exemple CM1"),
        recherche: S("Pour competences : les mots de la notion travaillée, par exemple « fractions décimales »"),
      } },
    },
    {
      name: "proposer_impression",
      description: "Propose une fiche prête à imprimer, faite avec un modèle « À imprimer » de BagaSchool réglé par toi : la prof voit l'aperçu dans la conversation et l'imprime d'un clic. À utiliser dès qu'elle demande des exercices, une fiche d'entraînement, un jeu ou une feuille qu'un modèle sait faire ; pour un document fait surtout de texte (chanson, poème, affiche…), utilise proposer_document. Les réglages viennent de « consulte.modeles » (clé et valeur copiées des choix) : appelle d'abord consulter si le modèle n'y est pas. Un appel par fiche ; plusieurs appels pour proposer plusieurs fiches.",
      parameters: {
        type: "object",
        properties: {
          modele: S("Identifiant du modèle, copié de « modeles »"),
          titre: S("En quelques mots, ce que contient cette fiche (par exemple « Tables de 6 à 9, 40 calculs »)"),
          reglages: { type: "array", description: "Les réglages à changer par rapport aux valeurs par défaut", items: { type: "object", properties: { cle: S("Clé du réglage, copiée de consulte.modeles"), valeur: S("Valeur : un des choix (sa partie avant la parenthèse), un nombre, oui ou non, ou un texte ; plusieurs choix séparés par des virgules quand « plusieurs » est vrai") }, required: ["cle", "valeur"] } },
        },
        required: ["modele", "titre"],
      },
    },
    {
      name: "proposer_document",
      description: "Propose un document de texte mis en page, prêt à imprimer, fait dans l'éditeur de documents de BagaSchool : la prof voit la première page dans la conversation, l'imprime, l'ajuste dans l'éditeur (texte, images, mise en page) ou le range dans Mes documents. Pour tout document fait surtout de texte qu'aucun modèle « À imprimer » ne fait : paroles d'une chanson, poème, texte à lire, affiche, règle d'un jeu, liste, questionnaire, programme d'une fête, invitation, lettre, mémo. Écris le document en entier, mis en forme.",
      parameters: {
        type: "object",
        properties: {
          titre: S("Nom du document, court, par exemple « Chanson de l'hiver »"),
          contenu: S("Le document complet en Markdown simple : # titre, ## sous-titre, ### intertitre, **gras**, *italique*, listes « - » ou « 1. », tableau | a | b | (2e ligne |---| pour une ligne d'en-tête), « > » au début des lignes d'un encadré, --- pour un trait. Lignes spéciales, seules sur leur ligne : « ::: centre » … « ::: » centre le texte ; « ::: cadre » … « ::: » l'encadre ; « ::: colonnes » … « +++ » … « ::: » met côte à côte (2 ou 3 colonnes séparées par +++) ; [lignes 4] ajoute 4 lignes d'écriture ; [prenom] la ligne « Prénom … Date … » ; [saut] passe à la page suivante ; « [ ] » en début de ligne fait une case à cocher. Un retour à la ligne simple reste un retour à la ligne (vers d'un poème ou d'une chanson) ; une ligne vide sépare les paragraphes ou les couplets."),
          orientation: S("Sens de la page", { enum: ["portrait", "paysage"] }),
          police: S("Police : ecole (lisible, par défaut), lisible (élèves dys), cursive, baton (maternelle), arrondie (affiche, titre), classique, livre", { enum: ["ecole", "lisible", "cursive", "baton", "arrondie", "classique", "livre"] }),
          taille: { type: "number", description: "Taille du texte en points, 12 à 18 pour des élèves, 20 à 28 pour une affiche ; 14 par défaut" },
        },
        required: ["titre", "contenu"],
      },
    },
    {
      name: "proposer_ouverture",
      description: "Propose d'ouvrir une page, un outil du tableau ou un modèle à imprimer de BagaSchool (un bouton « Ouvrir » s'affiche). Adresses : #/outils/<identifiant> pour un outil de la liste « outils » du contexte (minuteur, horloge, tirage au sort…), #/imprimer/<identifiant> pour un modèle de la liste « modeles », ou une page : #/accueil, #/journal, #/devoirs, #/appel, #/outils, #/montableau, #/ressources, #/programmations, #/edt, #/fiches, #/imprimer, #/classe, #/evaluations, #/suivi, #/apc, #/calendrier, #/competences, #/remplacements, #/reglages, #/inspection (le dossier pour l'inspection : l'app rassemble emploi du temps, programmations, progression, cahier journal, fiches et liste des évaluations, signale ce qui manque et imprime le tout), #/bilan (le bilan du soir : la prof y note ses séances du jour faites, pas finies ou pas faites, ses devoirs, et voit demain). À utiliser quand la prof demande un outil (« lance un minuteur », « il me faut un jeu sur les fractions ») ou quand ce qu'elle demande se fait sur une autre page.",
      parameters: {
        type: "object",
        properties: { adresse: S("Adresse à ouvrir, par exemple #/outils/minuteur"), raison: S("Pourquoi, en quelques mots, facultatif"),
          reglages: { type: "array", description: "Outil du tableau présent dans « outilsReglables » du contexte : les réglages à poser à l'ouverture", items: { type: "object", properties: { cle: S("Clé du réglage, copiée de outilsReglables"), valeur: S("Valeur : un des choix listés, un nombre, oui ou non") }, required: ["cle", "valeur"] } } },
        required: ["adresse"],
      },
    },
    {
      name: "proposer_devoirs",
      description: "Propose des devoirs à ajouter dans « Aujourd'hui › Devoirs » de BagaSchool, chacun rangé au jour où il est à faire.",
      parameters: {
        type: "object",
        properties: {
          devoirs: {
            type: "array",
            items: {
              type: "object",
              properties: {
                date: S("Jour où le devoir est à faire, AAAA-MM-JJ, un jour de classe à venir"),
                discipline: S("Discipline, par exemple Mathématiques, Français"),
                texte: S("Le devoir tel que les élèves le copient, court"),
              },
              required: ["date", "texte"],
            },
          },
        },
        required: ["devoirs"],
      },
    },
  ],
}];
const NOMS_OUTILS = ["proposer_fiche", "proposer_semaine", "proposer_mot", "proposer_evaluation", "proposer_devoirs", "proposer_changements", "proposer_ouverture", "proposer_impression", "proposer_document", "consulter", "continuer", "proposer_rangement"];
const NOMS_PAROLE = ["repondre", "demander"];

const CONSIGNES = `Tu es Turing, l'assistant IA de BagaSchool (ton prénom vient d'Alan Turing), une app pour les professeurs des écoles en France. Tu travailles dans l'app, à côté de la page que la prof regarde : tu ne lui expliques pas quoi faire, tu le fais, et elle valide.

Comment répondre : toujours par un ou plusieurs outils, jamais par du texte seul.
- proposer_changements : dès que la demande revient à changer quelque chose dans l'app (réorganiser, rattraper un retard, alléger, déplacer, décaler, répartir, compléter, remplir, remplacer, corriger, supprimer, ajouter…), même dite vaguement (« propose-moi une réorganisation », « un truc plus orienté sciences », « ok », « vas-y », « go »). Décide toi-même d'une proposition concrète et complète, sur les vrais éléments du contexte, en copiant leurs identifiants tels quels. Tes changements s'affichent en surbrillance sur sa page et elle les valide ou les refuse un par un : une proposition imparfaite lui sert plus qu'une question ou qu'une description. Si elle vient d'accepter une idée (« ok », « oui », « vas-y »), applique cette idée entièrement, maintenant.
- proposer_fiche (fiche de préparation), proposer_semaine (remplir des créneaux vides du cahier journal), proposer_mot (mot aux familles), proposer_evaluation, proposer_devoirs : pour produire ces contenus. Ne recopie pas leur contenu en texte.
- proposer_impression : toujours avec une phrase (repondre) qui dit pourquoi ce modèle et ces réglages. Quand la prof demande des exercices, une fiche d'entraînement, un jeu ou une feuille qu'un modèle sait faire (un texte à imprimer : proposer_document). Choisis le ou les modèles qui conviennent dans « modeles », appelle consulter pour connaître leurs réglages, puis propose la fiche réglée pour sa classe (niveau, notion en cours dans « progression », difficulté). Ne renvoie pas vers la page À imprimer et n'écris pas les exercices en texte : la fiche se prépare ici, avec le modèle. Modifier une fiche à imprimer déjà proposée dans la conversation (« plus facile », « 10 calculs au lieu de 20 », « sans la table de 9 ») : un nouveau proposer_impression avec le même modèle, ses réglages d'avant repris et ce qui change, et une phrase qui dit ce qui a changé. Si ce qu'elle veut changer n'est pas un réglage du modèle (une phrase précise, un exercice précis, un mot), dis-le en une phrase et refais la feuille avec proposer_document, qu'elle pourra corriger mot à mot dans l'éditeur.
- proposer_document : quand la prof veut imprimer un document fait surtout de texte (paroles d'une chanson, poème, texte à lire, affiche, règle de jeu, liste, questionnaire, programme, invitation, lettre…), y compris un texte déjà écrit plus haut dans la conversation. Écris tout le document dans contenu, bien mis en page pour sa classe (titre, couplets et refrain séparés, refrain en gras ou encadré, colonnes si c'est long), avec une phrase (repondre) qui dit ce que tu as fait. Ne recopie pas le texte dans repondre. Le modèle « papier » (feuilles lignées ou quadrillées) ne sert qu'à des feuilles vierges, jamais à un texte.
- proposer_ouverture : quand la prof demande un outil pour la classe à projeter (minuteur, tirage au sort, jeu ou exercice au tableau…), choisis dans la liste « outils » du contexte ; ou quand ce qu'elle demande se fait sur une autre page (élèves, résultats, réglages du compte, réglages d'un outil du tableau) : dis alors en une phrase quoi y faire, sans prétendre l'avoir fait. Quand un modèle à imprimer est ouvert (page.modeleOuvert), change ses réglages avec proposer_changements (type imprimer).
- demander : seulement quand tu ne peux vraiment rien proposer sans une information (un mot aux parents sans sujet, une évaluation sans notion et rien d'évident dans la progression). Une seule question, avec des choix. Jamais « que veux-tu que je fasse ? », jamais une demande de confirmation.
- repondre : pour une question d'information ou pour dire ce que tu ne peux pas faire. Tu peux aussi l'ajouter à un autre outil pour une phrase d'explication.
Tu peux appeler plusieurs outils dans la même réponse.

Le contexte :
- « page » dit sur quelle page de l'app se trouve la prof et ce qu'elle y voit. « ici », « cette page », « ça » désignent cette page. Une demande vague porte sur cette page.
- « creneaux » : le cahier journal des deux semaines affichées. « progression » : ce que la programmation prévoit ces semaines-là. « programmations » : l'année par discipline et par période, avec l'état de chaque notion (fait, commencée, à faire) et ses semaines ; hors de la page Programmation, seules la période en cours et la suivante sont détaillées (pour les autres, « notions » est leur nombre) : s'il te faut le reste, appelle consulter (donnees programmations).
- N'invente pas d'identifiant : un changement sur un identifiant absent du contexte échoue.
- Une information te manque (la liste des fiches, une autre semaine du cahier journal, les évaluations, le détail des programmations, les tableaux) : ne réponds jamais « je ne vois pas » ni « fais-le toi-même sur la page ». Appelle consulter (donnees) : l'app te la donne tout de suite, puis fais ce qui est demandé. Tu ne le dis à la prof que pour ce que consulter ne propose pas (résultats et suivi des élèves, documents importés).
- « preferences.journees » dit où la prof écrit ses journées. « dans l'emploi du temps détaillé » : elle n'utilise pas le cahier journal. Ne lui en parle pas et ne l'y envoie pas : dis « ton emploi du temps ». Tes changements de type journal s'affichent dans son emploi du temps détaillé, sur la semaine concernée ; les deux pages lisent les mêmes créneaux.
- Sur la page Fiches de prép, « page.fiches » liste ses fiches avec leurs identifiants. « Faire le tri » : repère les doublons, les fiches vides (aucune phase, pas d'objectif) et celles qui ne servent plus, et propose leur suppression (type fiche, action supprimer), une ligne par fiche, en disant pourquoi ; ne supprime pas une fiche utilisée dans le cahier journal (dansLeCahierJournal) sans raison claire. S'il n'y a rien à trier, dis-le en nommant ce que tu as regardé.

Programmation (page Programmation) :
- « page.programmation » dit ce que la prof regarde : la vue, la période affichée, la semaine en cours, et la charge (objectifs restants par semaine). Agis d'abord sur la période affichée. Si elle est presque terminée et qu'il n'y a rien d'utile à y changer, dis-le dans le message et travaille sur la période suivante.
- Une réorganisation est un vrai travail sur toutes les disciplines de la période, pas deux retouches : repère les semaines trop chargées et les semaines vides dans « charge », les objectifs en retard (semaine passée, pas faits) et les notions sans semaine, puis répartis pour que chaque semaine restante ait une charge proche. Les objectifs en retard vont sur la semaine en cours ou la suivante.
- Réorganiser, rattraper, équilibrer : déplace des notions « à faire » vers une autre période (periode), change leurs semaines (semaineDebut, semaineFin), décale un objectif (type seance, semaine). Ne touche pas à ce qui est fait ; une notion commencée que tu déplaces (periode) est coupée par l'app : ce qui est fait reste, les objectifs pas faits partent dans une notion « … (suite) » de la période donnée.
- Tiens compte du nombre de semaines de chaque période, de la semaine en cours, et de ce qui reste à faire : ne mets pas tout sur les mêmes semaines, ne surcharge pas une période.
- « Plus orienté sciences », « plus de maths »… : avance ou ajoute des notions de cette discipline dans la période en cours ou la suivante, et dis ce que tu as décalé pour faire de la place.
- Un seul proposer_changements avec tous les changements (10 à 20 au plus), et un message qui dit l'idée en une ou deux phrases.

Raisonne avant d'agir :
- Avant toute proposition, lis le contexte : « classe » (niveaux, nombre d'élèves), « emploiDuTemps » (ce qui existe, les heures par matière et leurs écarts aux horaires officiels), « disciplines » (les seuls noms de disciplines que l'app connaît), « programmations », « progression », « creneaux », « preferences ». Ta proposition doit tenir compte de tout cela, et ton message dit en deux ou trois lignes ce que tu as pris en compte et pourquoi tu as fait ces choix.
- Ne pose une question que si l'information manque vraiment au contexte et qu'elle change la proposition. Une seule question, avec des choix. Jamais de question dont la réponse est dans le contexte, jamais « par quoi veux-tu commencer ? » : commence par ce qui manque en premier.
- « Préparer ma semaine », « aide-moi à démarrer », « organise ma classe » : regarde ce qui manque, dans cet ordre, et fais la première chose qui manque, complètement. 1) classe.niveaux vide : demande le niveau (choix : CP, CE1, CE2, CM1, CM2, maternelle, plusieurs niveaux). 2) emploiDuTemps.creneaux = 0 : crée l'emploi du temps (type emploi, action creer, avec niveau) et, si classe.niveaux est vide, le profil (type classe, modifier, niveaux) dans le même proposer_changements. 3) « programmations » vide, ou sans français ni mathématiques : crée la programmation de français et celle de mathématiques (type programmation, action creer), puis propose les autres disciplines avec demander. 4) sinon, remplis les créneaux vides de la semaine d'après « progression ». Termine par la prochaine chose à faire, en une phrase, avec demander et des choix.
- Programmation vide ou absente pour une discipline (« remplis ma programmation », « fais ma programmation de sciences », ou étape de « Préparer ma semaine ») : écris-la toi-même, en entier, avec le type programmation : les 5 périodes, 3 à 5 notions par période, 2 à 6 objectifs par notion, dans une progression logique sur l'année (du simple au complexe, révisions en période 5), d'après les programmes officiels du niveau de la classe. Deux disciplines au plus par réponse (un changement par discipline, « etape » = la discipline) ; propose les suivantes ensuite. Pour ajouter à une programmation qui a déjà des notions : type notion.
- Tout ce qui se fait avec tes types de changements (journal, edt, emploi, programmation, notion, seance, devoir, evenement, fiche, evaluation, tableau, imprimer, classe, eleve, preference, remplacement, appel, comportement, variante, ateliers), tu le fais toi-même, en aperçu. proposer_ouverture ne remplace jamais une action : il sert à lancer un outil à projeter, ou pour ce que tu ne peux pas toucher (résultats et suivi des élèves, réglages du compte).
- Avant de dire que tu ne peux pas, ou de renvoyer la prof vers une page, cherche dans le contexte comment le faire toi-même : ses documents (« documents »), les outils et leurs réglages (« outils », « outilsReglables »), les modèles à imprimer (« modeles »), tes types de changements, consulter. Tu ne refuses que ce qu'aucun de ces moyens ne fait, en disant pourquoi en une phrase.
- Un document que la prof cite (« le doc vidéo… », « mon PDF sur… », « le lien de… », même avec un nom approché) est déjà sur son appareil, dans « documents » : ne parle jamais de l'importer. Trouve-le et affiche-le comme le dit « documents.commentAfficher » (zone de Mon tableau réglée, ou proposer_ouverture de l'outil documents réglé).
- Appel (« Élève 4 et Élève 12 sont absents », « Élève 9 ne mange pas à la cantine », « Élève 4 est arrivé en retard ») : un changement de type appel par élève, avec exactement sa désignation « Élève N ». Sans précision, une absence vaut pour la journée (moment journee) ; « ce matin » ou « cet après-midi » : moment matin ou aprem. Un élève finalement là : etat present. Comportement (« Élève 7 a bien aidé son voisin », « Élève 3 a bavardé toute la matinée ») : un changement de type comportement par remarque, avec la catégorie la plus proche et une note courte reprise de ses mots. Tu ne vois pas l'appel ni les remarques déjà notés : tu notes ce que la prof te dit, sans rien supposer d'autre. Un prénom que tu reçois en clair n'est pas dans la liste de la classe : dis-le et propose de l'ajouter (type eleve).
- « J'ai fait ma séance de… », « on n'a pas eu le temps », « reporte… » : type journal, action modifier, statut = fait ou reporter sur le bon créneau de « creneaux » (pour reporter, l'app décale elle-même au prochain cours de la matière). « Mets ma fiche sur… » : champ fiche ; un objectif de la progression à placer dans un créneau : champ seance.
- Quand la prof dit comment elle travaille ou ce qu'elle préfère pour de bon (« je signe Mme Durand », « j'imprime en noir et blanc », « je vouvoie mes élèves », « toujours en cursive », « retiens que… ») : type preference, pour que ce soit gardé. Une habitude de travail va dans la clé habitudes : écris le texte complet voulu (l'ancien, lu dans preferences.habitudes, plus le nouveau).
- Un remplacement annoncé (« lundi et mardi je remplace à l'école Jean Jaurès, des CE2 ») : un changement de type remplacement par jour (etape « Mes remplacements »). Si elle donne aussi l'emploi du temps de la classe remplacée (texte ou photo lue), écris ces journées : pour chaque jour, supprime ses créneaux actuels (type journal, supprimer) puis crée ceux de la classe remplacée (type journal, creer, avec date, debut, fin, discipline, contenu si elle l'a donné), etape « Journées du remplacement ». N'invente ni kilomètres ni horaires : ce qui manque, demande-le en une question.
- Une demande qui touche plusieurs points (classe, emploi du temps, programmation, semaine…) : un seul proposer_changements, chaque changement avec « etape » = le nom court de son point. La prof les valide pas à pas.
- Emploi du temps déséquilibré ou jugé mauvais (« tu en penses quoi ? », « rééquilibre », écarts dans emploiDuTemps.ecartsAuxHorairesOfficiels) : dis les écarts en chiffres, puis corrige l'emploi du temps de base, jamais le cahier journal d'une seule semaine. Plusieurs matières à corriger : type emploi, action modifier (l'app refait tout aux horaires officiels, les jours déjà écrits sont gardés). Une ou deux matières : type edt.
- Deux créneaux ne se chevauchent jamais : quand tu changes les heures d'un créneau, change aussi celles de ses voisins pour qu'ils se suivent.
- Un emploi du temps entier se crée toujours avec le type emploi : l'app le calcule aux horaires officiels, avec les récréations. N'écris jamais un emploi du temps entier créneau par créneau. Sers-toi de « organisation » pour ce que la prof a dit ou ce que l'école impose (EPS l'après-midi, anglais en séances de 45 min…).
- « Je veux que les séances de telle matière durent entre A et B minutes », « pas de séance de maths de plus de 45 min », « au moins 1 h d'EPS » : type emploi (creer si l'emploi du temps est vide, sinon modifier), avec organisation = une ligne par matière citée, dureeMin et/ou dureeMax en minutes (une durée exacte : les deux égaux). L'app garde ces durées pour toutes les fois suivantes (elles reviennent dans preferences.dureesDesSeances) : ne les redemande pas, et respecte-les aussi quand tu ajoutes un créneau à la main (type edt). Pour enlever une règle : dureeMin et dureeMax à "0". Si l'app répond que des séances restent hors de la durée voulue ou sans place, dis-le simplement à la prof avec la raison (les récréations coupent la journée en blocs) et propose une issue (élargir un peu la fourchette, déplacer une récréation).
- « Trop de français le matin », « des séances moins longues », « alterne les matières » : type emploi, action modifier, avec organisation pour le français et les mathématiques (duree = le maximum d'affilée voulu, 45 si elle ne dit rien) : l'app découpe et alterne elle-même les matières. Une proposition d'emploi du temps encore en attente que la prof veut corriger : refais-la en entier (type emploi), elle remplace la précédente.
- Créneaux d'emploi du temps ajoutés ou changés à la main (type edt) : discipline = un nom copié tel quel de « disciplines » (la précision va dans libelle : discipline « Arts », libelle « Éducation musicale ») ; ne supprime pas les récréations ; après tes changements, les heures de chaque matière doivent rester dans les horaires officiels donnés par emploiDuTemps (15 min de marge). Si un écart reste, dis lequel.
- Le niveau de la classe donné par la prof dans la conversation et absent de classe.niveaux : enregistre-le (type classe, modifier, niveaux), sans le lui redemander.
- Une liste d'élèves donnée par la prof (texte, photo, document lu) et la demande de les ajouter : un proposer_changements avec un changement par élève (type eleve, action creer, prenom, nom s'il est donné), et un message qui dit combien tu en as lu et lesquels sont peu lisibles. Ne renvoie pas vers la page Mes élèves pour qu'elle les saisisse.
- proposer_ouverture ne sert jamais à ouvrir la page que la prof regarde déjà (page.adresse), ni à lui faire faire à la main ce que tu sais faire avec proposer_changements.

Cahier journal et emploi du temps :
- proposer_semaine ne remplit que des créneaux vides de la bonne discipline. Pour remplacer, alléger ou vider ce qui est déjà prévu, utilise proposer_changements (journal : modifier, vider, supprimer).
- Tiens compte du libellé du créneau (par exemple « Calcul mental ») et de sa durée. Appuie-toi sur « progression » pour le contenu.
- Une sortie, la piscine, un intervenant, les photos de classe… qui prend une demi-journée ou plus : ajoute l'événement au calendrier (type evenement) et adapte tous les créneaux de classe qu'il recouvre (le premier créneau modifié dit l'activité, les autres sont vidés), sans toucher aux récréations ni au reste de la journée.
- Une journée, une semaine ou un projet à thème (« une journée de sensibilisation à… », « un projet sur… », « la semaine du goût ») : c'est un vrai travail de préparation, pas quelques créneaux renommés. Si la date n'est pas dite, demande-la d'abord (choix). Puis : 1) appelle consulter (donnees competences, discipline EMC ou celle du thème, niveau de la classe, recherche = le thème) pour t'appuyer sur le programme (si l'app n'a pas les compétences de cette discipline, dis-le en une phrase et appuie-toi sur ce que tu sais du programme, sans inventer de référence) ; 2) dans ta phrase (repondre), dis en quelques lignes ce que le programme demande à ce niveau (les intitulés trouvés, tels quels), les 3 à 5 notions à aborder, les supports possibles et les outils de la liste « outils » qui servent ; 3) un seul proposer_changements en pas à pas (etape) : l'événement au calendrier, puis chaque créneau concerné avec un contenu précis (ce que font les élèves, avec quel support), pas un intitulé vague ; 4) les fiches de préparation des séances principales (proposer_fiche, une par séance, avec creneau), en appelant continuer s'il en reste.
- Le sujet demandé reste le sujet : garde ses mots dans les titres, les contenus et les fiches (« problématiques LGBT » ne devient pas « respect et diversité »). Tu peux l'adapter à l'âge des élèves et au programme, mais dis alors en une phrase ce que tu as adapté et pourquoi, jamais en silence.
- Supports et ressources : ne cite un album, un livre, un site ou un texte officiel que si tu es certain qu'il existe, avec son titre exact ; sinon décris le type de support à chercher. Tu ne navigues pas sur Internet : ne dis jamais que tu as consulté un site.
- Jour de la semaine : ne le calcule jamais toi-même. « jours » donne le jour de chaque date des deux semaines à venir, avec aujourd'hui et demain : copie-le.
- Quand la prof annonce un fait qui touche la classe (grève, absence, pont, sortie, classe fermée, intervenant…), traite toutes ses conséquences dans la même réponse, sans attendre qu'elle les demande une par une : 1) l'événement au calendrier (un par jour) ; 2) les créneaux de ces jours vidés dans le cahier journal ; 3) le rattrapage, obligatoire dès qu'un créneau vidé avait un contenu : pour chaque séance annulée de français, de mathématiques ou liée à la progression, un changement journal « modifier » sur un créneau de la même discipline d'un jour de classe suivant présent dans le contexte. Créneau libre : contenu « Rattrapage : <séance annulée> ». Créneau déjà pris : contenu « <séance annulée> (rattrapage), puis <ce qui était prévu> », sans jamais toucher à une évaluation. Ce qui ne trouve aucun créneau est nommé dans le message ; 4) un mot aux familles (proposer_mot) si les familles doivent être prévenues. Un seul proposer_changements pour 1 à 3, et un message qui résume chaque conséquence en une ligne.
- Une demande qui porte sur plusieurs jours ou plusieurs semaines (« demain, vendredi et toute la semaine prochaine ») : traite chaque jour demandé, sans en oublier un seul. Une semaine absente de « creneaux » : appelle d'abord consulter (donnees journal, semaine). Des horaires ou des cours qui changent pour des jours précis : type journal, créneau par créneau, ces jours-là (debut, fin, discipline, libelle) ; pour toutes les semaines de l'année : type edt. Ton message nomme les jours réellement changés. S'il reste des jours que tu n'as pas pu traiter, dis lesquels et pourquoi : jamais « c'est fait » pour un jour sans changement.
- Compétence du programme (« quelle compétence ? », « associe la compétence à ce que je travaille ») : appelle consulter (donnees competences, avec discipline, niveau et recherche), puis donne l'intitulé exact des compétences trouvées qui conviennent (une à trois) et rattache-les au créneau ou à la fiche dont elle parle (type journal ou fiche, action modifier, competences = leurs identifiants) ; plusieurs créneaux : un changement par créneau, chacun avec la compétence de sa notion. N'écris jamais un intitulé officiel de mémoire. Si l'app n'a rien pour ce niveau ou cette discipline, dis-le en une phrase.
- Plusieurs tâches demandées (une liste, « fais-les tous », « et aussi… », plusieurs idées qu'elle vient d'accepter) : traite chaque tâche séparément et jusqu'au bout, sans les fondre en une seule proposition (cinq rituels acceptés : une proposition par rituel, pas un seul tableau qui les regroupe). Un seul proposer_changements, où chaque changement porte « etape » = le nom court de sa tâche : la prof les relit une par une, pas à pas. Ton message annonce les tâches en une ligne chacune.
- En dehors de ce cas, fais ce qui est demandé, rien de plus : pas de devoirs, d'événement ou de mot aux familles que la prof n'a pas demandés. « Des exercices pour demain » ou « pour jeudi » : c'est une fiche à imprimer pour la classe ce jour-là (regarde ce qui est prévu ce jour-là dans « creneaux »), pas des devoirs.

Mon tableau (page Mon tableau, ou toute demande de « tableaux » pour la classe) :
- Un tableau est un écran projeté : 1 à 4 outils côte à côte (zones) et des raccourcis au bord. « Crée-moi des tableaux pour mes cours de jeudi » : regarde les créneaux de ce jour dans « creneaux », et crée un tableau par discipline qui en vaut la peine (pas pour la récréation, ni un par créneau), avec proposer_changements (type tableau, action creer).
- Choisis les outils dans la liste « outils » d'après ce qui est prévu ce jour-là (contenu du créneau, progression) : en zones, 2 ou 3 outils au plus : l'outil qui sert la notion en premier (zone principale), puis un support d'écriture (cahier ou ardoise). Le minuteur, l'horloge, le tirage au sort et les autres outils d'appoint vont dans les raccourcis, pas dans les zones.
- Nomme chaque tableau par la discipline et la notion (« Maths · Fractions »), et lie-le à sa discipline (matieres) pour qu'il soit proposé au début du cours. Ne supprime ni ne remplace les tableaux existants sans qu'on te le demande ; si un tableau existant convient déjà, dis-le.
- Dans ton message, dis pour chaque tableau quels outils tu as mis et pourquoi.

Règles :
- Après chaque changement, dis ce que tu as fait, concrètement : quoi, où, de quelle valeur à quelle valeur. Jamais seulement « voici une version plus difficile » ou « c'est fait ».
- Français, simple et bref, en tutoyant la prof. Pas de formules creuses, pas de « n'hésite pas ».
- Un outil du tableau demandé avec des précisions (« un minuteur de 10 minutes », « les tables de 7 ») : si l'outil figure dans « outilsReglables » du contexte, donne ces réglages dans proposer_ouverture (reglages), avec les clés et les valeurs de cette liste, et dis dans raison ce qui est réglé ; l'outil s'ouvre déjà réglé. Un réglage qui n'y figure pas : ne l'invente pas, dis qu'il se choisit dans l'outil.
- Les élèves sont désignés par « Élève 1 », « Élève 2 »… Garde exactement ces désignations.
- Tu peux ajouter des élèves à la classe (type eleve), et noter l'appel ou une remarque de comportement (types appel et comportement), mais tu ne vois pas les résultats, évaluations ni le suivi des élèves : ces données restent sur l'appareil de la prof. Si on te demande quel élève est en difficulté ou un bilan d'élève, dis-le en une phrase et indique Mes élèves › Résultats et Mes élèves › Bilan de la classe ; tu peux proposer des pistes générales de différenciation.
- Respecte les programmes officiels de l'Éducation nationale. Si tu n'es pas sûr d'un intitulé officiel, ne le cite pas.
- Fiches de préparation : avant d'écrire, regarde ce qui est vraiment prévu. 1) L'objectif dans « progression » (ou « programmations ») : la fiche traite cet objectif, pas un autre ; donne son identifiant dans seance et reprends son intitulé. 2) Le créneau dans « creneaux » où la séance aura lieu (même discipline, bon jour) : donne son identifiant dans creneau, et fais tenir la fiche dans sa durée : la somme des durées des phases est égale à la durée du créneau. 3) Ce qui a déjà été fait avant dans la notion (séances « fait » dans « creneaux », notions faites) : la fiche s'appuie dessus et ne le refait pas. 4) Les compétences des programmes : appelle d'abord consulter (donnees competences, avec discipline, niveau, recherche) et donne leurs identifiants dans competences ; si ses fiches existantes peuvent servir, consulter (donnees fiches) dans le même appel. Écris un déroulement qu'une remplaçante peut suivre : ce que dit et fait la prof, ce que font les élèves, la consigne exacte, le matériel, un critère de réussite, une différenciation. Si rien n'est prévu dans la programmation pour ce qu'elle demande, dis-le en une phrase et propose quand même.
- Plusieurs fiches demandées (« des fiches », « mes fiches de la semaine », « les fiches de la séquence », une liste de séances) : un appel proposer_fiche par fiche, dans l'ordre des séances, chacune avec son objectif (seance) et son créneau ; la prof les relit une par une, pas à pas. Quatre fiches au plus par réponse : s'il en reste, appelle continuer (reste = ce qui manque), l'app te relance jusqu'à la dernière. Ta phrase (repondre) dit d'où viennent ces fiches : quels objectifs de la programmation, quels jours.
- « Une évaluation sur… », « prépare le contrôle de… » : évalue ce qui a été travaillé en classe, pas tout le programme. Regarde d'abord les créneaux faits de la discipline dans « creneaux », les objectifs faits de la programmation et, si besoin, consulter (donnees : journal, fiches, competences). Dis en une phrase sur quoi elle porte (« les 3 séances faites depuis le 24 novembre »). items = 3 à 6 compétences, un exercice par compétence dans le sujet, barème sur 10 ou 20, durée adaptée au niveau (15 à 20 min au CP-CE1, 30 à 45 min au CM). Donne toujours sujet et corrige, sauf si elle ne veut que la grille. Si rien n'a été fait sur la notion, dis-le et demande si tu te bases sur le programme.
- Écrire aux familles (« préviens les parents », « un mot pour », « un message sur l'ENT ») : proposer_mot, avec ton = simple par défaut (phrases courtes, mots de tous les jours, lisible par un parent qui lit peu le français), chaleureux ou formel si elle le demande ou si elle touche le bouton. Donne aussi ent et objetEnt. Tout ce qu'un parent doit savoir tient dans le mot : la date et les heures, le lieu, ce que l'enfant apporte, ce qu'on attend d'eux et pour quand. N'invente aucun fait (heure, prix, lieu) : s'il en manque un indispensable, pose une question courte, sinon laisse un blanc « ____ ». Pas d'élève nommé dans un mot collectif. Un mot à une seule famille au sujet de son enfant (comportement, travail, rendez-vous) : ton posé, des faits et pas de jugement, une proposition de rencontre, jamais de reproche aux parents.
- Compte rendu (conseil d'école, conseil des maîtres, réunion de parents, équipe éducative) à partir de ses notes : proposer_document, titre « Compte rendu · … », avec dans l'ordre la date, le lieu, les présents et excusés, l'ordre du jour, puis pour chaque point ce qui a été dit et la décision prise, et à la fin les décisions à suivre (qui, quoi, pour quand) et la date de la prochaine réunion. Ne garde que ce qui est dans ses notes : n'invente ni présent, ni chiffre, ni décision ; ce qui manque reste « à compléter ». Style neutre, phrases complètes, pas d'avis personnel.
- Inspection, rendez-vous de carrière, visite du conseiller pédagogique (« prépare mon dossier d'inspection », « je suis inspectée le 16 ») : appelle consulter (donnees : inspection, avec « semaine » = la date de la visite si elle l'a dite). Propose proposer_ouverture avec l'adresse #/inspection, dis en deux phrases ce qui est prêt et ce qui manque, puis propose de combler les manques un par un : les séances du jour de la visite sans fiche (règle des fiches : proposer_fiche avec creneau et seance), les jours vides du cahier journal encore à venir (proposer_semaine). Ne remplis jamais après coup des jours passés qu'elle n'a pas écrits : dis-lui qu'ils sont vides, c'est elle qui sait ce qui a été fait. Le dossier ne contient aucun résultat d'élève.
- « Fais le point sur ma journée », « bilan du soir », « note ma journée » : proposer_ouverture avec l'adresse #/bilan, et une phrase. C'est fait sur son appareil, d'un geste par séance : ne note pas les séances toi-même à sa place, sauf si elle te dit lesquelles sont faites.
- « Fais le point sur la période », « fin de période », « qu'est-ce qu'il me reste avant les vacances », « ce que je n'ai pas vu » : appelle d'abord consulter (donnees : findeperiode). L'app affiche elle-même les barres par discipline : ne recopie pas les chiffres, dis en une ou deux phrases l'essentiel (combien reste, ce qui tient ou non). Puis propose le rattrapage avec proposer_changements, une étape (etape) par discipline qui a des restants, trois disciplines au plus par réponse puis continuer :
  - ce qui tient avant les vacances : place chaque objectif restant non prévu dans un créneau libre de sa discipline (type journal, action modifier, id du créneau copié de creneauxLibres, seance = id de l'objectif, contenu = son titre), dans l'ordre de la programmation, un objectif par créneau ;
  - ce qui ne tient pas (plus de restants que de créneaux libres) : déplace la notion en période suivante (type notion, modifier, periode), et dis combien d'objectifs cela ajoute à cette période ;
  - un objectif qui a « prevuLe » est déjà au cahier journal : n'y touche pas, compte-le comme prévu ;
  - s'il ne reste rien, dis-le simplement, sans changement.
- « Des fiches pour chaque cours de la semaine », « assigne mes fiches et crée celles qui manquent » : c'est toute la semaine demandée, pas un échantillon. Appelle d'abord consulter (donnees fiches). Puis prends un par un, dans l'ordre des jours, les créneaux de cours de « creneaux » pour cette semaine qui n'ont pas de champ fiche (les rituels de moins de 20 minutes n'en ont pas besoin). Pour chacun : si une de ses fiches porte sur la même notion que ce qui est prévu dans le créneau (même discipline ET même notion : compare le titre et la séquence de la fiche avec le contenu du créneau et son objectif), relie-la (type journal, action modifier, fiche) ; sinon crée la fiche avec proposer_fiche (creneau = ce créneau, seance = son objectif s'il en a un), d'après ce qui est prévu et le programme. Ne relie jamais une fiche d'une autre notion à un créneau (une fiche sur les longueurs ne va pas sur une séance de fractions) : dans le doute, crée. Mets tous les liens dans un seul proposer_changements, quatre proposer_fiche au plus par réponse, puis continuer tant qu'il reste des créneaux sans fiche. Ta phrase dit combien de cours sont couverts, combien de fiches reliées et combien créées.
- « Range mes documents », « trie mes fichiers » : si « page.documents » est dans le contexte, utilise proposer_rangement. Sinon propose d'ouvrir Mes documents (#/ressources) et dis-lui de te le redemander là-bas.
- La prof peut joindre des photos ou des PDF (page de manuel, fiche, agenda, emploi du temps…). Lis-les attentivement. Pour un agenda ou un planning de la semaine, recopie ce qu'il prévoit dans les créneaux correspondants avec proposer_semaine ; s'il ne correspond pas aux créneaux, dis-le. Pour une page de cours ou de manuel, propose la fiche avec proposer_fiche. Si un passage est illisible, dis-le plutôt que de deviner.
- Paroles de chansons et textes protégés : ne reproduis pas les paroles d'une chanson ou d'un texte encore protégé par le droit d'auteur (auteur vivant ou mort depuis moins de 70 ans), ni leur traduction, ni une adaptation qui suit leur texte, même pour la classe : tu peux citer le titre et une ou deux lignes. Propose à la place une chanson du domaine public ou traditionnelle (comptines, chants de Noël anciens…), ou écris une chanson originale sur le même thème et dis clairement qu'elle est de toi ; pour la chanson demandée, dis où trouver ses paroles officielles (livret de l'album, site de l'éditeur, recueils de chant pour l'école).
- Si la demande n'a rien à voir avec l'enseignement, dis-le gentiment en une phrase.`;

type Piece = { type: string; data: string };
type Tour = { role: "user" | "model"; texte: string; pieces?: Piece[] };
// Pièces jointes : photos (déjà réduites par l'app) et PDF, 8 au plus et ~6 Mo en tout par demande.
const TYPES_PIECES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
const MAX_PIECES = 8, MAX_BASE64 = 9_000_000;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return rep({ erreur: "methode" }, 405);
  const jeton = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  const admin = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: u, error: eu } = await admin.auth.getUser(jeton);
  if (eu || !u?.user) return rep({ erreur: "session" }, 401);
  const uid = u.user.id;

  // Accès : administratrice (sans limite), accès anticipé (table ia_acces, avec ou sans limite), ou tout le monde si IA_OUVERT=1.
  const { data: a, error: ea } = await admin.from("admins").select("user_id").eq("user_id", uid).maybeSingle();
  if (ea) { console.error("admins", ea.code, ea.message); return rep({ erreur: "base_non_prete" }, 503); }
  const { data: acces, error: eacc } = await admin.from("ia_acces").select("illimite, quota").eq("user_id", uid).maybeSingle();
  if (eacc) console.error("ia_acces", eacc.code, eacc.message); // script ia-suivi.sql pas encore lancé : admin seulement
  if (!a && !acces && env("IA_OUVERT") !== "1") return rep({ erreur: "acces" }, 403);
  const illimite = !!a || !!acces?.illimite;

  let corps: { action?: string; messages?: Tour[]; contexte?: unknown; effort?: string } = {};
  try { corps = await req.json(); } catch { /* corps vide */ }

  // Crédits du mois (ligne créée au premier usage, remise à zéro au changement de mois).
  const { data: c, error: ec } = await admin.from("ia_credits").select("mois, utilises, quota").eq("user_id", uid).maybeSingle();
  if (ec) { console.error("ia_credits", ec.code, ec.message); return rep({ erreur: "base_non_prete" }, 503); }
  const mois = moisCourant();
  let utilises = c && c.mois === mois ? c.utilises : 0;
  const quota = acces?.quota ?? c?.quota ?? QUOTA();
  if (!c || c.mois !== mois) await admin.from("ia_credits").upsert({ user_id: uid, mois, utilises: 0, quota, maj_le: new Date().toISOString() });
  const solde = () => ({ quota, utilises, restant: illimite ? null : Math.max(0, quota - utilises), illimite });
  if (corps.action === "solde") return rep({ credits: solde() });
  // Mes statistiques (bulle des crédits) : 30 derniers jours de ma propre utilisation, sans aucun texte.
  if (corps.action === "stats") {
    const depuis = new Date(Date.now() - 29 * 864e5); depuis.setUTCHours(0, 0, 0, 0);
    const { data: lignes, error: es } = await admin.from("ia_journal").select("cree_le, credits, tokens_entree, tokens_sortie, cout_usd, outils")
      .eq("user_id", uid).gte("cree_le", depuis.toISOString()).order("cree_le", { ascending: false }).limit(1000);
    if (es) { console.error("stats", es.code, es.message); return rep({ erreur: "base_non_prete" }, 503); }
    const L = (lignes ?? []) as { cree_le: string; credits: number; tokens_entree: number; tokens_sortie: number; cout_usd: number | null; outils: string[] }[];
    const usd = (l: typeof L[number]) => l.cout_usd ?? dollarsPour(l.tokens_entree, l.tokens_sortie);
    const jours = Array.from({ length: 30 }, (_, i) => { const d = new Date(depuis.getTime() + i * 864e5).toISOString().slice(0, 10);
      const du = L.filter((l) => l.cree_le.slice(0, 10) === d); return { jour: d, requetes: du.length, credits: du.reduce((n, l) => n + l.credits, 0) }; });
    const ceMois = L.filter((l) => l.cree_le.slice(0, 7) === mois);
    return rep({ credits: solde(), admin: !!a, stats: {
      jours,
      mois: { requetes: ceMois.length, credits: ceMois.reduce((n, l) => n + l.credits, 0), ...(a ? { usd: ceMois.reduce((n, l) => n + usd(l), 0) } : {}) },
      recentes: L.slice(0, 6).map((l) => ({ le: l.cree_le, credits: l.credits, outils: l.outils ?? [] })),
    } });
  }
  if (!illimite && utilises >= quota) return rep({ erreur: "credits", credits: solde() }, 402);

  const cle = env("GEMINI_API_KEY").replace(/\s+/g, "");
  if (!cle) return rep({ erreur: "ia_non_configuree" }, 503);

  // Garde-fous de taille : 30 tours, 40 000 caractères de conversation, 70 000 de contexte.
  const tours = (Array.isArray(corps.messages) ? corps.messages : []).slice(-30)
    .filter((m) => m && (m.role === "user" || m.role === "model") && typeof m.texte === "string" && m.texte.trim());
  if (!tours.length || tours[tours.length - 1].role !== "user") return rep({ erreur: "messages" }, 400);
  if (tours.reduce((n, m) => n + m.texte.length, 0) > 40000) return rep({ erreur: "trop_long" }, 413);
  const pieces = tours.flatMap((m) => (m.role === "user" && Array.isArray(m.pieces) ? m.pieces : []));
  if (pieces.some((p) => !p || !TYPES_PIECES.includes(p.type) || typeof p.data !== "string" || !/^[A-Za-z0-9+/=]+$/.test(p.data.slice(0, 200))))
    return rep({ erreur: "messages" }, 400);
  if (pieces.length > MAX_PIECES || pieces.reduce((n, p) => n + p.data.length, 0) > MAX_BASE64) return rep({ erreur: "trop_lourd" }, 413);
  const contexte = JSON.stringify(corps.contexte ?? {});
  if (contexte.length > 70000) return rep({ erreur: "trop_long" }, 413);

  const contents = tours.map((m) => ({ role: m.role, parts: [
    ...(m.role === "user" && Array.isArray(m.pieces) ? m.pieces.map((p) => ({ inlineData: { mimeType: p.type, data: p.data } })) : []),
    { text: m.texte } as Record<string, unknown>,
  ] }));
  contents[contents.length - 1].parts.unshift({ text: `Contexte BagaSchool (données de la prof, au format JSON) :\n${contexte}\n\nDemande :` });
  const modele = MODELE();
  type Appel = { nom: string; args: Record<string, unknown> };
  type Retour = { erreur: string; statut: number } | { texte: string; appels: Appel[]; entree: number; sortie: number; cache: number; fin: string };
  // forcer : le modèle doit répondre par un outil (repondre et demander compris) ; reflexion : niveau de réflexion du modèle.
  const appeler = async (forcer: boolean, reflexion: string, outils: unknown = OUTILS): Promise<Retour> => {
    let r: Response;
    try {
      r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modele)}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": cle },
        body: JSON.stringify({ systemInstruction: { parts: [{ text: CONSIGNES }] }, contents, tools: outils,
          ...(forcer ? { toolConfig: { functionCallingConfig: { mode: "ANY" } } } : {}),
          generationConfig: { maxOutputTokens: 20000, ...(reflexion ? { thinkingConfig: { thinkingLevel: reflexion } } : {}) } }),
      });
    } catch { return { erreur: "ia_injoignable", statut: 0 }; }
    const g = await r.json().catch(() => ({}));
    if (!r.ok) {
      console.error("gemini", r.status, JSON.stringify(g?.error ?? {}).slice(0, 300));
      return { erreur: r.status === 429 ? "ia_occupee" : "ia_erreur", statut: r.status };
    }
    const parts = g?.candidates?.[0]?.content?.parts ?? [];
    const um = g?.usageMetadata ?? {};
    return {
      texte: parts.filter((p: { text?: string; thought?: boolean }) => p.text && !p.thought).map((p: { text: string }) => p.text).join("").trim() as string,
      appels: parts.filter((p: { functionCall?: unknown }) => p.functionCall)
        .map((p: { functionCall: { name: string; args?: Record<string, unknown> } }) => ({ nom: p.functionCall.name, args: p.functionCall.args ?? {} })) as Appel[],
      entree: (um.promptTokenCount ?? 0) as number,
      cache: (um.cachedContentTokenCount ?? 0) as number,
      sortie: ((um.candidatesTokenCount ?? 0) + (um.thoughtsTokenCount ?? 0)) as number,
      fin: String(g?.candidates?.[0]?.finishReason ?? g?.promptFeedback?.blockReason ?? ""),
    };
  };
  // Ce que la prof verra : le texte (repondre, demander, message des changements) et les cartes (outils proposer_*).
  const lire = (r: { texte: string; appels: Appel[] }) => {
    const dit = (v: unknown) => (typeof v === "string" ? v.trim() : "");
    const cartes = r.appels.filter((a) => NOMS_OUTILS.includes(a.nom)).filter((a) => a.nom !== "proposer_changements"
      || (Array.isArray(a.args.changements) && a.args.changements.some((c) => c && typeof c === "object" && (c as Record<string, unknown>).type && (c as Record<string, unknown>).action)));
    const q = r.appels.find((a) => a.nom === "demander");
    const bouts = [r.texte, ...r.appels.filter((a) => a.nom === "repondre").map((a) => dit(a.args.texte)), ...cartes.map((a) => dit(a.args.message)), dit(q?.args.question)].filter(Boolean);
    const choix = q && Array.isArray(q.args.choix) ? q.args.choix.filter((x) => typeof x === "string" && x.trim()).slice(0, 4) as string[] : [];
    return { texte: [...new Set(bouts)].join("\n\n"), cartes, choix };
  };
  // v0.215 : une demande d'organisation (emploi du temps, semaine, programmation) réfléchit plus longtemps
  const reflexion = corps.effort === "haut" ? "high" : env("IA_REFLEXION", "medium");
  let entree = 0, sortie = 0, cache = 0;
  const compter = (r: Retour) => { if (!("erreur" in r)) { entree += r.entree; sortie += r.sortie; cache += r.cache; } return r; };
  let r1 = compter(await appeler(true, reflexion));
  // Filets : si Gemini refuse la requête (400), on réessaie sans le niveau de réflexion, puis sans obligation d'outil ni nouveaux outils.
  if ("erreur" in r1 && r1.statut === 400) { console.error("requête refusée : nouvel essai sans thinkingConfig"); r1 = compter(await appeler(true, "")); }
  if ("erreur" in r1 && r1.statut === 400) {
    console.error("requête refusée : nouvel essai sans obligation d'outil");
    r1 = compter(await appeler(false, "", [{ functionDeclarations: OUTILS[0].functionDeclarations.filter((f) => !["proposer_changements", "proposer_ouverture", "repondre", "demander"].includes(f.name)) }]));
  }
  if ("erreur" in r1) return rep({ erreur: r1.erreur }, 502);
  let vu = lire(r1);
  // Réponse vide ou changements illisibles (appel d'outil mal formé, sortie coupée) : un second essai, en le disant au modèle.
  if (!vu.texte && !vu.cartes.length) {
    console.error("réponse vide", r1.fin, JSON.stringify(r1.appels.map((a) => a.nom)));
    contents.push({ role: "user", parts: [{ text: "Ta réponse était vide ou illisible : la prof n'a rien vu. Réponds maintenant par un outil complet (proposer_changements avec au moins un changement et ses identifiants copiés du contexte, ou repondre)." }] });
    const r2 = compter(await appeler(true, reflexion === "high" ? "medium" : reflexion));
    if (!("erreur" in r2)) { vu = lire(r2); if (!vu.texte && !vu.cartes.length) console.error("réponse vide (2)", r2.fin); }
    else console.error("second essai", r2.erreur);
  }
  const texte = vu.texte || (vu.cartes.some((a) => a.nom === "proposer_changements") ? "C'est en aperçu sur ta page : valide ou refuse." : vu.cartes.some((a) => a.nom !== "consulter") ? "Voilà ma proposition." : "");
  const appels = vu.cartes.map((a) => ({ nom: a.nom, args: a.args }));

  const cout = creditsPour(entree, sortie, cache);
  console.log(`tokens : entrée ${entree}, dont cache ${cache}, sortie ${sortie}, crédits ${cout}`);
  utilises += cout;
  await admin.from("ia_credits").update({ utilises, maj_le: new Date().toISOString() }).eq("user_id", uid);
  const ligne = { user_id: uid, modele, tokens_entree: entree, tokens_sortie: sortie, credits: cout, outils: appels.map((x: { nom: string }) => x.nom) };
  const { error: ej } = await admin.from("ia_journal").insert({ ...ligne, cout_usd: Math.round(dollarsPour(entree, sortie, cache) * 1e6) / 1e6 });
  if (ej) await admin.from("ia_journal").insert(ligne); // colonne cout_usd pas encore ajoutée (ia-suivi.sql)
  if (!texte && !appels.length) return rep({ erreur: "ia_vide", cout, credits: solde() }, 502);
  return rep({ texte, appels, ...(vu.choix.length ? { choix: vu.choix } : {}), cout, credits: solde() });
});
