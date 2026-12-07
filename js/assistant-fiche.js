// v0.157 : textes proposés par l'assistant de fiche (panneau à côté de la fiche de prép).
// Règles simples, sur l'appareil : un critère de réussite et une aide par type de phase, tirés de l'objectif, de la
// séance précédente et de la compétence liée. Ce sont des points de départ courts : la prof les réécrit à sa façon.
// Pur : ne lit ni n'écrit l'état de l'app.

const minus = (t) => (t ? t[0].toLowerCase() + t.slice(1) : t);
const propre = (t) => String(t ?? "").trim().replace(/\s+/g, " ").replace(/[.;:!]+$/, "");

// « Lire et écrire des fractions » → « Je sais lire et écrire des fractions. »
// « Savoir comparer… » (compétence officielle) → « Je sais comparer… » ; un objectif sans verbe → « J'ai compris : … »
export function jeSais(texte) {
  let t = propre(texte).replace(/^(savoir|être capable de|etre capable de|je sais|je suis capable de)\s+/i, "");
  if (!t) return "";
  const v = t.split(/[\s',]/)[0].toLowerCase();
  return /(er|ir|re|oir|indre|uire)$/.test(v) && v.length > 3 ? `Je sais ${minus(t)}.` : `J'ai compris : ${minus(t)}.`;
}

const TRAVAIL = /Entraînement|Réinvestissement|Évaluation|Remédiation/;

// type = type de la phase ; c = { objectif, precedente (titre), competence (texte) }
export function critere(type = "", c = {}) {
  if (type === "Rituel") return "Je participe et je réponds sans attendre.";
  if (type === "Rappel / réactivation") return c.precedente ? `Je me souviens de la séance précédente (« ${propre(c.precedente)} »).` : "Je sais redire ce qu'on a appris la dernière fois.";
  if (type === "Mise en situation") return "Je comprends la question ou le problème posé.";
  if (type === "Découverte") return "Je repère ce qui est nouveau et je pose mes questions.";
  if (type === "Recherche") return "Je propose une solution et je la note.";
  if (type === "Expérimentation") return "Je réalise l'expérience et je note ce que j'observe.";
  if (type === "Mise en commun") return "J'explique comment j'ai trouvé.";
  if (type === "Institutionnalisation") return "Je sais dire avec mes mots ce que j'ai appris.";
  if (TRAVAIL.test(type)) return jeSais(c.objectif) || "Je réussis les exercices seul·e.";
  if (type === "Bilan") return jeSais(c.competence) || "Je sais dire ce que j'ai appris aujourd'hui.";
  return "";
}

// type = type de la phase ; c = { outil (nom de l'outil de la phase), groupe (true si un groupe de besoin la reçoit) }
export function aide(type = "", c = {}) {
  if (c.groupe) return "Groupe de besoin : consigne reformulée, matériel à manipuler, moins d'exercices, avec toi à côté.";
  if (TRAVAIL.test(type) || type === "Recherche") return "Besoin d'aide : consigne reformulée, exemple au tableau. Plus à l'aise : un défi en plus.";
  if (/Rappel|Mise en situation|Découverte|Rituel/.test(type)) return c.outil ? `Aide : garder « ${c.outil} » affiché pendant toute la phase.` : "Aide : support visuel affiché au tableau.";
  if (type === "Expérimentation") return "Rôles donnés dans chaque groupe (lecteur, manipulateur, secrétaire).";
  if (type === "Mise en commun") return "Plus à l'aise : expliquer sa démarche à la classe.";
  if (type === "Institutionnalisation") return "Trace écrite à copier ou à coller, selon les élèves.";
  if (type === "Bilan") return "Pour tous : réponse sur l'ardoise, montrée en même temps.";
  return "";
}

// Phase qui reçoit le groupe de besoin : la première phase de travail individuel, sinon la recherche.
export const phaseDuGroupe = (phases) => {
  const i = phases.findIndex((ph) => TRAVAIL.test(ph.type ?? ""));
  return i >= 0 ? i : phases.findIndex((ph) => ph.type === "Recherche");
};

// Plan de trace écrite à compléter (la prof écrit le contenu).
export const planTrace = (titre) => `${propre(titre) || "Titre"}\nCe qu'il faut retenir : \nExemple : `;
