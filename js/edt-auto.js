// Assistant d'emploi du temps (v0.72) : l'enseignant·e donne ses matières et le temps voulu par semaine,
// l'app propose plusieurs emplois du temps. Calcul local et déterministe (règles, pas de serveur ni de modèle).
//
// p = { jours: ["Lundi", …], demiJours: ["Mercredi"] (matin seulement),
//       matin: { debut, fin }, aprem: { debut, fin }, recreMatin: { debut, fin } | null, recreAprem: { debut, fin } | null,
//       matieres: [{ nom, precision, minutes, rythme: "jour" | "seance", duree, moment: "matin" | "aprem" | "" }] }
// Règles :
// - « chaque jour » (français, maths…) : la matière est répartie sur tous les jours, dans le temps laissé libre par les séances ;
// - « en séances » : n séances de la durée choisie, au plus une par jour si possible, jours équilibrés ;
// - une séance ne traverse jamais une récréation ; « matin » / « après-midi » est une préférence forte ;
// - si les matières demandent plus que le temps de classe (cas des horaires officiels, qui comptent les récréations),
//   chaque matière est réduite dans la même proportion.
const PAS = 5, MINI = 20;
const hm = (t) => { const [h, m] = String(t).split(":").map(Number); return h * 60 + (m || 0); };
const txt = (n) => `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;
const arr = (n) => Math.round(n / PAS) * PAS;

// Petit générateur pseudo-aléatoire à graine : mêmes données, mêmes propositions.
function graine(s) { return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }

// Demi-journées coupées par la récréation : les « blocs » où l'on place les cours.
export function blocs(p) {
  const out = [];
  for (const jour of p.jours) {
    const parts = [["matin", p.matin, p.recreMatin]];
    if (!p.demiJours?.includes(jour)) parts.push(["aprem", p.aprem, p.recreAprem]);
    for (const [moment, dj, r] of parts) {
      const a = hm(dj.debut), b = hm(dj.fin);
      if (!(b > a)) continue;
      const ra = r ? hm(r.debut) : 0, rb = r ? hm(r.fin) : 0;
      const coupe = r && ra > a && rb < b && rb > ra;
      const morceaux = coupe ? [[a, ra], [rb, b]] : [[a, b]];
      morceaux.forEach(([x, y], i) => out.push({ jour, moment, i, debut: x, fin: y, cap: y - x }));
    }
  }
  return out;
}
export const tempsDisponible = (p) => blocs(p).reduce((t, b) => t + b.cap, 0);

const STRATEGIES = [
  { id: "matin", titre: "Français et maths le matin", resume: "Les matinées pour les fondamentaux, les autres matières l'après-midi.", poidsMoment: 60, ordre: 1, graine: 7 },
  { id: "melange", titre: "Matières mélangées", resume: "Des séances aussi après la récréation du matin, pour varier la journée.", poidsMoment: 12, ordre: -1, graine: 11, apresRecre: true },
  { id: "jours", titre: "Autre répartition des jours", resume: "Mêmes principes que la première, avec les séances placées sur d'autres jours.", poidsMoment: 60, ordre: -1, graine: 23, melangeJours: true },
];

function proposer(p, strat, mat, B) {
  const alea = graine(strat.graine);
  const jours = p.jours.filter((j) => B.some((b) => b.jour === j));
  const capJour = Object.fromEntries(jours.map((j) => [j, B.filter((b) => b.jour === j).reduce((t, b) => t + b.cap, 0)]));
  const capTot = Object.values(capJour).reduce((t, c) => t + c, 0);
  const quotidiennes = mat.filter((m) => m.rythme === "jour" && m.minutes > 0);
  const seances = [];
  for (const m of mat.filter((x) => x.rythme !== "jour" && x.minutes > 0)) {
    const d = Math.max(PAS, m.duree || 45), n = Math.max(1, Math.round(m.minutes / d));
    let reste = m.minutes;
    for (let k = 0; k < n; k++) { const l = k === n - 1 ? reste : Math.max(PAS, arr(m.minutes / n)); seances.push({ m, l }); reste -= l; }
  }
  // Les plus contraintes d'abord : longues, puis avec un moment préféré.
  seances.sort((a, b) => b.l - a.l || (b.m.moment ? 1 : 0) - (a.m.moment ? 1 : 0) || a.m.ordre - b.m.ordre);
  const totSeances = seances.reduce((t, s) => t + s.l, 0);
  // Chaque jour garde un peu de temps pour chaque matière quotidienne.
  const reserve = Object.fromEntries(jours.map((j) => [j, quotidiennes.reduce((t, m) => t + Math.min(30, arr((m.minutes * capJour[j]) / capTot)), 0)]));
  const used = B.map(() => 0), place = B.map(() => []), chargeJour = Object.fromEntries(jours.map((j) => [j, 0]));
  const ordreJour = Object.fromEntries(jours.map((j, k) => [j, strat.melangeJours ? alea() * 10 : k * 0.01]));
  const manques = [];
  for (const s of seances) {
    let best = null, bestScore = Infinity;
    for (const relache of [false, true]) {
      B.forEach((b, k) => {
        if (b.cap - used[k] < s.l) return;
        if (!relache && chargeJour[b.jour] + s.l > capJour[b.jour] - reserve[b.jour]) return;
        let sc = 0;
        const trou = b.cap - used[k] - s.l;
        if (trou > 0 && trou < MINI) sc += 40; // un bout de bloc trop court pour une autre matière
        const pref = s.m.moment || (strat.apresRecre ? "" : "aprem");
        if (pref && b.moment !== pref) sc += s.m.moment ? strat.poidsMoment : 8;
        if (strat.apresRecre && !s.m.moment && b.moment === "matin" && b.i === 0) sc += 6; // le début de matinée reste au français et aux maths
        const memeJour = place.some((l, kk) => B[kk].jour === b.jour && l.some((x) => x.m === s.m));
        if (memeJour) sc += 100;
        const ji = jours.indexOf(b.jour);
        if (place.some((l, kk) => Math.abs(jours.indexOf(B[kk].jour) - ji) === 1 && l.some((x) => x.m === s.m))) sc += 6;
        const ideal = (totSeances * capJour[b.jour]) / capTot;
        sc += Math.max(0, chargeJour[b.jour] + s.l - ideal) / 6;
        sc += ordreJour[b.jour] + alea() * 0.5 + b.i * 0.1;
        if (sc < bestScore) { bestScore = sc; best = k; }
      });
      if (best !== null) break;
    }
    if (best === null) { manques.push({ nom: s.m.nom, minutes: s.l }); continue; }
    used[best] += s.l; chargeJour[B[best].jour] += s.l; place[best].push({ m: s.m, l: s.l });
  }
  // Matières quotidiennes : réparties par jour au prorata du temps libre, puis versées dans les blocs (matin d'abord).
  const libreJour = Object.fromEntries(jours.map((j) => [j, B.reduce((t, b, k) => t + (b.jour === j ? b.cap - used[k] : 0), 0)]));
  const ordreQ = [...quotidiennes].sort((a, b) => (strat.ordre > 0 ? a.ordre - b.ordre : b.ordre - a.ordre));
  const resteQ = new Map(quotidiennes.map((m) => [m, m.minutes]));
  let libreRestant = Object.values(libreJour).reduce((t, l) => t + l, 0);
  jours.forEach((j) => {
    const lj = libreJour[j];
    const parts = new Map(ordreQ.map((m) => [m, libreRestant ? Math.floor((resteQ.get(m) * lj) / libreRestant / PAS) * PAS : 0]));
    let somme = [...parts.values()].reduce((t, v) => t + v, 0);
    const cible = Math.min(lj, [...resteQ.values()].reduce((t, v) => t + v, 0));
    // Arrondi : on complète par pas de 5 min la matière la plus en retard sur sa part.
    while (somme < cible) {
      const m = ordreQ.filter((x) => resteQ.get(x) - parts.get(x) >= PAS).sort((a, b) => (resteQ.get(b) - parts.get(b)) - (resteQ.get(a) - parts.get(a)))[0];
      if (!m) break;
      parts.set(m, parts.get(m) + PAS); somme += PAS;
    }
    for (const [m, v] of parts) resteQ.set(m, resteQ.get(m) - v);
    libreRestant -= lj;
    // Versement : chaque bloc libre reçoit la matière qui préfère ce moment et à qui il reste le plus.
    // Pas de miettes : un morceau de moins de MINI minutes est évité, l'écart est reporté sur les jours suivants.
    const dernier = j === jours[jours.length - 1];
    B.forEach((b, k) => {
      if (b.jour !== j) return;
      let libre = b.cap - used[k];
      while (libre > 0) {
        let cands = ordreQ.filter((m) => parts.get(m) > 0);
        if (!dernier && cands.some((m) => parts.get(m) >= MINI)) cands = cands.filter((m) => parts.get(m) >= MINI);
        if (!cands.length) cands = dernier ? [] : ordreQ.filter((m) => resteQ.get(m) + parts.get(m) > 0);
        if (!cands.length) break;
        const prefere = cands.filter((m) => !m.moment || m.moment === b.moment);
        const m = (prefere.length ? prefere : cands).reduce((x, y) => (parts.get(y) > parts.get(x) ? y : x));
        let l = Math.min(libre, Math.max(parts.get(m), dernier ? 0 : MINI));
        if (l <= 0) break;
        if (libre - l > 0 && libre - l < MINI) l = libre; // le bout de bloc restant irait seul : la matière le prend
        else if (!dernier && parts.get(m) - l > 0 && parts.get(m) - l < MINI) { // garde un reste utilisable, sans laisser de miette dans le bloc
          const l2 = l - (MINI - (parts.get(m) - l));
          if (l2 >= MINI && libre - l2 >= MINI) l = l2;
        }
        place[k].push({ m, l, q: true }); parts.set(m, parts.get(m) - l); used[k] += l; libre -= l;
      }
    });
    for (const [m, v] of parts) resteQ.set(m, resteQ.get(m) + v); // report (positif ou négatif) sur les jours suivants
  });
  for (const [m, r] of resteQ) if (r >= 15) manques.push({ nom: m.nom, minutes: r });
  // Créneaux : dans un bloc du matin, les matières quotidiennes d'abord ; l'après-midi, les séances d'abord.
  const slots = [];
  let libres = 0;
  B.forEach((b, k) => {
    const L = [...place[k]].sort((x, y) => (b.moment === "matin" ? (y.q ? 1 : 0) - (x.q ? 1 : 0) : (x.q ? 1 : 0) - (y.q ? 1 : 0)));
    // Une miette de matière quotidienne restée seule rejoint le cours voisin du même bloc.
    for (let i = 0; i < L.length && L.length > 1; i++) {
      if (!L[i].q || L[i].l >= MINI) continue;
      const v = i > 0 ? i - 1 : 1;
      L[v] = { ...L[v], l: L[v].l + L[i].l }; L.splice(i, 1); i--;
    }
    let t = b.debut;
    for (const x of L) {
      const der = slots[slots.length - 1];
      if (der && der.jour === b.jour && der.fin === txt(t) && der.m === x.m) der.fin = txt(t + x.l);
      else slots.push({ jour: b.jour, debut: txt(t), fin: txt(t + x.l), discipline: x.m.nom, libelle: x.m.precision || "", m: x.m });
      t += x.l;
    }
    if (t < b.fin) { libres += b.fin - t; slots.push({ jour: b.jour, debut: txt(t), fin: txt(b.fin), discipline: "À choisir", libelle: "", libre: true }); }
  });
  for (const jour of jours) {
    for (const [r, moment] of [[p.recreMatin, "matin"], [p.recreAprem, "aprem"]]) {
      if (r && B.some((b) => b.jour === jour && b.moment === moment && b.i === 1)) slots.push({ jour, debut: r.debut, fin: r.fin, discipline: "Récréation", libelle: "", pause: true });
    }
    if (!p.demiJours?.includes(jour) && hm(p.aprem.debut) > hm(p.matin.fin)) slots.push({ jour, debut: p.matin.fin, fin: p.aprem.debut, discipline: "Pause méridienne", libelle: "", pause: true });
  }
  slots.sort((a, b) => jours.indexOf(a.jour) - jours.indexOf(b.jour) || a.debut.localeCompare(b.debut));
  return { id: strat.id, titre: strat.titre, resume: strat.resume, slots: slots.map(({ m, ...s }) => s), manques, libres };
}

// Jusqu'à trois propositions différentes. reduction : coefficient appliqué quand les matières dépassent le temps de classe.
export function proposerEmploisDuTemps(p) {
  const B = blocs(p), dispo = B.reduce((t, b) => t + b.cap, 0);
  let mat = p.matieres.filter((m) => m.nom?.trim() && m.minutes > 0).map((m, ordre) => ({ ...m, nom: m.nom.trim(), ordre }));
  const demande = mat.reduce((t, m) => t + m.minutes, 0);
  let reduction = 1;
  if (demande > dispo && dispo > 0) {
    reduction = dispo / demande;
    mat = mat.map((m) => ({ ...m, minutes: Math.max(PAS, Math.floor((m.minutes * reduction) / PAS) * PAS) }));
    // Les minutes perdues à l'arrondi vont aux matières quotidiennes, à tour de rôle.
    const q = mat.filter((m) => m.rythme === "jour");
    let surplus = dispo - mat.reduce((t, m) => t + m.minutes, 0);
    for (let k = 0; q.length && surplus >= PAS; k++, surplus -= PAS) q[k % q.length].minutes += PAS;
  }
  const vues = new Set(), propositions = [];
  for (const s of STRATEGIES) {
    const r = proposer(p, s, mat, B);
    const cle = r.slots.map((x) => `${x.jour}${x.debut}${x.discipline}`).join("|");
    if (vues.has(cle)) continue;
    vues.add(cle); propositions.push(r);
  }
  return { propositions, dispo, demande, reduction };
}

// Matières de départ d'après la grille officielle d'un niveau (js/data/horaires.js) : français et maths chaque jour
// le matin, le reste en séances. Les arts sont partagés à parts égales entre arts plastiques et musique (choix de l'app).
export function matieresDepuisGrille(grille) {
  const out = [];
  const seance = (nom, minutes, duree, moment = "aprem", precision = "") => out.push({ nom, precision, minutes, rythme: "seance", duree, moment });
  for (const r of grille ?? []) {
    if (r.nom === "Français" || r.nom === "Mathématiques") out.push({ nom: r.nom, precision: "", minutes: r.min, rythme: "jour", duree: 0, moment: "matin" });
    else if (r.nom === "Langues vivantes") seance("Langues vivantes", r.min, 45, "");
    else if (r.nom === "EPS") seance("EPS", r.min, 60);
    else if (r.nom === "Enseignements artistiques") { seance("Arts plastiques", r.min / 2, 60); seance("Éducation musicale", r.min / 2, 60); }
    else if (r.nom === "Sciences et technologie") seance("Sciences et technologie", r.min, r.min <= 90 ? r.min : 60);
    else if (r.nom.startsWith("Histoire-géographie")) {
      if (r.note && r.min > 60) { seance("Histoire-géographie", r.min - 60, 45); seance("EMC", 60, 30, ""); } // C3 : dont EMC 1 h par semaine
      else seance("Histoire-géographie", r.min, 40, "aprem", "et EMC");
    } else if (r.nom.startsWith("Questionner le monde")) seance("Questionner le monde", r.min, 50);
  }
  return out;
}
