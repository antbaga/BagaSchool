// v0.153 : outils à projeter et feuilles à imprimer proposés pour une séance (assistant « Préparer ma semaine »).
// Règles simples, calculées sur l'appareil : mots de l'objectif (table MOTS ci-dessous, puis mots du nom des outils),
// matière de la séance (un outil de maths n'est pas proposé en français) et niveau (champ niveaux des outils).
// Pur : ne lit ni n'écrit l'état de l'app. Un identifiant absent de la liste des outils est simplement ignoré.
const sansAcc = (s) => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// [motif sur le texte sans accents, références "o:" (au tableau) et "g:" (à imprimer), dans l'ordre de préférence]
const MOTS = [
  [/fraction/, ["o:fractions", "o:fractions-img", "g:fractions"]],
  [/\bheure|horloge|duree|minute/, ["o:horloge", "g:heure", "o:conversions"]],
  [/conjug|present|passe compose|imparfait|futur|passe simple|verbe|infinitif/, ["o:conjugaison", "o:conj-tableau", "g:conjugaison"]],
  [/homophone|\ba\/a\b|et\/est/, ["o:homophones"]],
  [/accord|pluriel|feminin|genre et nombre|genre du nom|nombre du nom|groupe nominal|determinant|adjectif/, ["o:accords", "o:etiquettes"]],
  [/phrase|sujet|complement|classe(s)? de mots|nature|grammaire|ponctuation/, ["o:phrase-jour", "o:etiquettes"]],
  [/vocabulaire|famille(s)? de mots|synonyme|antonyme|prefixe|suffixe|dictionnaire/, ["o:vocabulaire", "g:mots-croises"]],
  [/fluence|lire a voix haute|lecture (a voix|orale)/, ["o:fluence"]],
  [/lecture|lire|texte|roman|conte|album|poesie|comprehension/, ["o:documents", "g:fiche-lecture"]],
  [/ecrire|recit|production|redaction|enquete|suite d/, ["o:cahier", "o:etiquettes"]],
  [/\bsons?\b|syllabe|phonolog|lettre|grapheme|phoneme|alphabet/, ["o:sons", "g:alphabet"]],
  [/dictee|orthograph|mots invariables/, ["o:mots-flash", "o:cahier"]],
  [/ecriture|graphisme|tracer|cursive/, ["g:ecriture", "g:graphisme"]],
  [/grands nombres|million|milliard|numeration|unites? de mille|centaine|dizaine|nombres? jusqu/, ["o:numeration", "o:tableau-nombres", "g:numeration", "g:dictee-nombres"]],
  [/droite graduee|ranger|encadrer|comparer des nombres|intercaler|ordre croissant|ordre decroissant/, ["o:droite", "g:droite"]],
  [/decimal/, ["o:droite", "o:numeration", "g:numeration"]],
  [/calcul mental|doubles?\b|moitie|complement a/, ["o:calcul", "o:nombre-cible", "g:calcul-ligne"]],
  [/addition|soustraction|calcul pose|operation|retenue/, ["o:pose", "g:calcul-pose"]],
  [/table(s)? de|multiplication|multiplier/, ["o:tables", "o:pythagore", "o:pose"]],
  [/division|diviser|quotient|partages? equitables?/, ["o:pose", "g:calcul-pose"]],
  [/probleme/, ["o:probleme-jour", "o:schemas-barres", "g:problemes"]],
  [/proportionnal|pourcentage|echelle/, ["o:proportionnalite"]],
  [/monnaie|euro|prix|payer|rendre/, ["o:monnaie"]],
  [/masse|peser|balance|gramme/, ["o:balance", "o:conversions", "g:mesures"]],
  [/longueur|metre|mesur|contenance|litre|conversion|unites? de mesure/, ["o:tableau-conversion", "o:conversions", "o:quelle-unite", "g:mesures"]],
  [/\baires?\b|perimetre/, ["o:quadrillage", "o:geometrie", "g:papier"]],
  [/symetri|quadrillage|reperage|programm|deplacement|reproduire|coder/, ["o:quadrillage", "g:papier"]],
  [/solide|cube|pave|prisme|pyramide|cylindre|patron/, ["o:solides", "g:patrons"]],
  [/polygone|triangle|carre|rectangle|losange|cercle|figure|angle|parallel|perpendic|geometri|equerre|compas/, ["o:geometrie", "o:figures", "o:formes", "o:geo-legende"]],
  [/graphique|diagramme|tableau de donnees|donnees/, ["o:graphiques"]],
  [/\beau\b|glace|vapeur|etats? de la matiere|fusion|evaporation/, ["o:etats-eau", "o:cycle-eau"]],
  [/\blune\b/, ["o:lune"]],
  [/planete|systeme solaire|soleil|jour et (la )?nuit|saisons?|rotation de la terre/, ["o:systeme-solaire", "o:globe"]],
  [/electri|circuit|ampoule|\bpile\b|conducteur|isolant/, ["o:elec-circuits", "o:elec-conducteurs", "o:elec-symboles"]],
  [/climat|rechauffement|effet de serre/, ["o:climat"]],
  [/region|departement|france/, ["o:regions", "o:geo-departements", "g:carte-muette"]],
  [/fleuve|relief|montagne/, ["o:geo-fleuves", "o:geo-relief", "g:carte-muette"]],
  [/continent|ocean|monde|pays|capitale|planisphere/, ["o:globe", "o:monde-continents", "o:monde-pays", "g:pays-capitales"]],
  [/histoire|siecle|\broi\b|revolution|moyen age|antiquit|prehistoire|guerre|empire|republique|monarchie|frise|epoque/, ["o:hist-grande-frise", "o:hist-frise-periode", "g:frise", "g:histoire-exos"]],
  [/english|anglais|vocabulary|clothes|colou?rs|animals|family|christmas|numbers|food|weather|body|days of the week/, ["o:flashcards", "o:anglais", "g:anglais-bingo", "g:anglais-exos"]],
];
// Catégorie de chaque matière (catégories des outils « Au tableau ») : un outil d'une autre matière n'est pas proposé.
const CAT_MATIERE = { "Français": "francais", "Mathématiques": "maths", "Langues vivantes": "anglais", "Questionner le monde": "decouvrir", "Sciences et technologie": "decouvrir", "Histoire-géographie": "decouvrir", "EMC": "decouvrir" };
const PARTOUT = new Set(["gestion", "rituels", "jeux", "autres", ""]);
const mots = (s) => sansAcc(s).split(/[^a-z0-9]+/).filter((m) => m.length >= 5);

// seance = { texte, secours, discipline, niveau } : texte = objectif et compétence, secours = libellé du cours dans
// l'emploi du temps (« Lecture et compréhension »), lu seulement si le texte ne suffit pas (le libellé est souvent large) ; outils / generateurs = listes de l'app ; catOutil(o) = catégorie d'un outil.
// Renvoie { projeter: [{ ref, nom, icone }], imprimer: [...] }, au plus 3 et 2, du plus pertinent au moins pertinent.
export function proposerOutils(seance, { outils, generateurs, catOutil }) {
  const t = sansAcc(seance.texte), cat = CAT_MATIERE[seance.discipline] ?? "", niv = seance.niveau || "";
  const parRef = new Map([...outils.map((o) => [`o:${o.id}`, { o, cat: catOutil(o) }]), ...generateurs.map((g) => [`g:${g.id}`, { o: g, cat: g.cat ?? "" }])]);
  const score = new Map();
  const ajouter = (ref, pts) => score.set(ref, (score.get(ref) ?? 0) + pts);
  for (const [re, refs] of MOTS) if (re.test(t)) refs.forEach((ref, i) => ajouter(ref, 10 - i));
  const ts = sansAcc(seance.secours);
  if (!score.size && ts) for (const [re, refs] of MOTS) if (re.test(ts)) refs.forEach((ref, i) => ajouter(ref, 10 - i));
  // Sans règle reconnue : mots de l'objectif présents dans le nom d'un outil (« Les régions » → Régions de France).
  // Seulement en secours, car un mot commun rapproche des outils sans rapport (« symboles » de la République / électriques).
  if (!score.size) {
    const mt = new Set(mots(t).map((m) => m.slice(0, 6)));
    for (const [ref, { o }] of parRef) if (mots(o.nom).some((m) => mt.has(m.slice(0, 6)))) ajouter(ref, 4);
  }
  const ok = (ref) => {
    const x = parRef.get(ref); if (!x) return false;
    if (cat && !PARTOUT.has(x.cat) && x.cat !== cat) return false;
    if (niv && Array.isArray(x.o.niveaux) && x.o.niveaux.length && !x.o.niveaux.includes(niv)) return false;
    return true;
  };
  const tri = [...score].filter(([ref]) => ok(ref)).sort((a, b) => b[1] - a[1]).map(([ref]) => ({ ref, nom: parRef.get(ref).o.nom, icone: parRef.get(ref).o.icone }));
  return { projeter: tri.filter((x) => x.ref.startsWith("o:")).slice(0, 3), imprimer: tri.filter((x) => x.ref.startsWith("g:")).slice(0, 2) };
}

// Modèle de fiche le plus probable pour une séance : évaluation, investigation en sciences, découverte pour le premier
// objectif d'une compétence, entraînement sinon. Renvoie le nom d'un modèle de MODELES_BASE (js/app.js).
export function modeleProbable({ texte, discipline, premier, calculMental }) {
  const t = sansAcc(texte);
  if (calculMental || /calcul mental/.test(t)) return "Calcul mental";
  if (/evaluation|evaluer|bilan|controle/.test(t)) return "Séance d'évaluation";
  if (/reinvesti|tache complexe|projet/.test(t)) return "Séance de réinvestissement";
  if (/Sciences|Questionner/.test(discipline ?? "") && !/vocabulaire|lecon|trace/.test(t)) return "Démarche d'investigation (sciences)";
  return premier ? "Séance de découverte" : "Séance d'entraînement";
}
