// Bilan de la classe (v0.161) : règles simples, calculées sur l'appareil, sans serveur ni IA.
// app.js rassemble les données (évaluations, appel, comportement, lecture, progressions) ; ce module décide
// seulement ce qui mérite l'attention de la prof, pour que les règles restent lisibles et testables à part.
import { REPERES } from "./data/fluence-textes.js";

// Seuils des signaux « élève à suivre ». Ils sont repris tels quels dans les explications affichées.
export const SEUILS = {
  acquis: 50,        // % de compétences atteintes ou dépassées en dessous duquel on signale
  acquisBas: 35,     // en dessous : signal fort
  minResultats: 5,   // pas de signal d'acquis sur moins de résultats
  baisse: 20,        // points de % perdus entre les deux dernières évaluations et les précédentes
  absences: 6,       // demi-journées d'absence sur la période
  absPart: 0.15,     // ou part des demi-journées d'appel
  negatifs: 3,       // remarques négatives au cahier de comportement sur la période (et plus que de positives)
  lecture: 0.8,      // lecture sous 80 % du repère attendu à cette date
};

const moy = (l) => l.reduce((t, x) => t + x, 0) / l.length;

// Évolution d'un élève : moyenne des deux dernières évaluations comparée aux précédentes (au moins 3 évaluations).
// scores : % d'acquis par évaluation (app.js passe l'écart à la moyenne de la classe), dans l'ordre chronologique.
export function tendance(scores) {
  if (scores.length < 3) return null;
  return Math.round(moy(scores.slice(-2)) - moy(scores.slice(0, -2)));
}

// Repère de lecture attendu à une date (mots correctement lus par minute) : de la valeur de début d'année
// (mi-septembre) à celle de fin d'année (mi-juin), en ligne droite. null si le niveau n'a pas de repère.
export function repereLecture(niveau, date = new Date()) {
  const r = REPERES[niveau]; if (!r) return null;
  const y = date.getMonth() >= 7 ? date.getFullYear() : date.getFullYear() - 1;
  const t0 = new Date(y, 8, 15), t1 = new Date(y + 1, 5, 15);
  const f = Math.max(0, Math.min(1, (date - t0) / (t1 - t0)));
  const debut = r.debut ?? r.fin * 0.5; // CP : pas de repère de début
  return Math.round(debut + (r.fin - debut) * f);
}

// Signaux d'un élève. e : { pct, nbRes, tend, abs, demis, neg, pos, mclm, repere }
// Renvoie [{ k, txt, fort }] ; fort = signal qui suffit seul à mettre l'élève « à surveiller ».
export function signauxEleve(e, S = SEUILS) {
  const L = [];
  if (e.nbRes >= S.minResultats && e.pct != null && e.pct < S.acquis) L.push({ k: "acquis", txt: `${e.pct} % d'acquis`, fort: e.pct < S.acquisBas });
  if (e.tend != null && e.tend <= -S.baisse) L.push({ k: "baisse", txt: "En baisse aux 2 dernières évaluations", fort: false });
  if (e.abs >= S.absences || (e.demis >= 10 && e.abs / e.demis >= S.absPart)) L.push({ k: "abs", txt: `${e.abs} demi-journée${e.abs > 1 ? "s" : ""} d'absence`, fort: e.abs >= 2 * S.absences });
  if (e.neg >= S.negatifs && e.neg > e.pos) L.push({ k: "compo", txt: `${e.neg} remarques au comportement`, fort: false });
  if (e.mclm != null && e.repere && e.mclm < e.repere * S.lecture) L.push({ k: "lecture", txt: `Lecture : ${e.mclm} mots/min (repère ${e.repere})`, fort: false });
  return L;
}

// Niveau d'attention : 2 = à surveiller (risque de décrochage), 1 = à suivre, 0 = rien à signaler.
export const attention = (signaux) => (signaux.some((s) => s.fort) || signaux.length >= 2 ? 2 : signaux.length ? 1 : 0);

// Avance ou retard sur les progressions. objectifs : [{ du, fait, avance }] (du = sa semaine prévue est passée,
// avance = fait alors que sa semaine n'est pas encore arrivée).
export function etatProgression(objectifs) {
  const dus = objectifs.filter((o) => o.du), faits = dus.filter((o) => o.fait).length;
  const retard = dus.length - faits, avance = objectifs.filter((o) => o.avance).length;
  return { dus: dus.length, faits, retard, avance, ecart: avance - retard, pct: dus.length ? Math.round((100 * faits) / dus.length) : null };
}
