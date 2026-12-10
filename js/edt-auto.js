// Assistant d'emploi du temps (v0.72, revu en v0.73) : l'enseignant·e donne ses matières et le temps voulu par semaine,
// l'app propose UNE répartition, avec des suggestions applicables d'un clic pour faire rentrer ce qui ne passe pas.
// Des créneaux peuvent être verrouillés : « Régénérer » refait le reste sans y toucher.
// Calcul local et déterministe (règles, pas de serveur ni de modèle) : mêmes données + même variante = même résultat.
//
// p = { jours: ["Lundi", …], demiJours: ["Mercredi"] (matin seulement),
//       matin: { debut, fin }, aprem: { debut, fin }, recreMatin: { debut, fin } | null, recreAprem: { debut, fin } | null,
//       matieres: [{ nom, precision, minutes, rythme: "jour" | "seance", duree, moment: "matin" | "aprem" | "" }],
//       dureeMin: bool (la durée d'une séance est un minimum : séances plus longues pour éviter les trous),
//       verrous: [{ jour, debut, fin, discipline, libelle }] }
//       alterner: bool (v0.240 : les matières quotidiennes alternent dans un bloc, et la journée ne commence pas par la même
//       que la veille) ; matieres[].dureeMax : une matière quotidienne n'est jamais donnée plus de dureeMax minutes d'affilée
//       matieres[].min / .max (v0.242) : durée d'une séance de cette matière, en minutes. La règle de la prof passe avant le
//       volume de la semaine : une matière « en séances » peut donc recevoir un peu plus ou un peu moins que demandé.
//       Pour une matière « chaque jour », max vaut dureeMax et min est la plus petite tranche.
// Règles :
// - « chaque jour » (français, maths…) : la matière est répartie sur tous les jours, dans le temps laissé libre par les séances ;
// - « en séances » : n séances de la durée choisie, au plus une par jour si possible, jours équilibrés ;
// - une séance ne traverse jamais une récréation ni un créneau verrouillé ; « matin » / « après-midi » est une préférence forte ;
// - si les matières demandent plus que le temps de classe (cas des horaires officiels, qui comptent les récréations),
//   chaque matière est réduite dans la même proportion.
const PAS = 5, MINI = 20;
const hm = (t) => { const [h, m] = String(t).split(":").map(Number); return h * 60 + (m || 0); };
const txt = (n) => `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;
const arr = (n) => Math.round(n / PAS) * PAS;
export const duree = (m) => { m = Math.round(m); const h = Math.floor(m / 60), r = m % 60; return h ? `${h} h${r ? String(r).padStart(2, "0") : ""}` : `${r} min`; };

// v0.242 : longueur d'une tranche bornée [lo, hi] dans un bloc où il reste `libre` minutes : la plus proche de `voulu` qui
// ne laisse ni miette ni bout trop court pour la matière suivante. Si rien ne tient, tout le reste du bloc (au mieux).
function tranche(libre, lo, hi, voulu, decoupable) {
  let best = 0;
  for (let l = Math.min(hi, libre); l >= lo; l -= PAS) {
    if (l !== libre && !decoupable(libre - l)) continue;
    if (!best || Math.abs(l - voulu) < Math.abs(best - voulu)) best = l;
  }
  if (best) return best;
  for (let l = Math.min(hi, libre); l >= lo; l -= PAS) if (libre - l === 0 || libre - l >= MINI) return l;
  return libre;
}

// Petit générateur pseudo-aléatoire à graine.
function graine(s) { return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }

// Demi-journées coupées par la récréation (et par les créneaux verrouillés) : les « blocs » où l'on place les cours.
export function blocs(p, avecVerrous = true) {
  const out = [];
  for (const jour of p.jours) {
    const parts = [["matin", p.matin, p.recreMatin]];
    if (!p.demiJours?.includes(jour)) parts.push(["aprem", p.aprem, p.recreAprem]);
    const v = avecVerrous ? (p.verrous ?? []).filter((x) => x.jour === jour).map((x) => [hm(x.debut), hm(x.fin)]).sort((a, b) => a[0] - b[0]) : [];
    for (const [moment, dj, r] of parts) {
      const a = hm(dj.debut), b = hm(dj.fin);
      if (!(b > a)) continue;
      const ra = r ? hm(r.debut) : 0, rb = r ? hm(r.fin) : 0;
      const coupe = r && ra > a && rb < b && rb > ra;
      (coupe ? [[a, ra], [rb, b]] : [[a, b]]).forEach(([x, y], i) => {
        let t = x;
        for (const [va, vb] of v) {
          if (vb <= t || va >= y) continue;
          if (va - t >= PAS) out.push({ jour, moment, i, debut: t, fin: va, cap: va - t });
          t = Math.max(t, vb);
        }
        if (y - t >= PAS) out.push({ jour, moment, i, debut: t, fin: y, cap: y - t });
      });
    }
  }
  return out;
}
export const tempsDisponible = (p) => blocs(p, false).reduce((t, b) => t + b.cap, 0);

const STRATEGIES = [
  { poidsMoment: 60, ordre: 1, graine: 7 },
  { poidsMoment: 12, ordre: -1, graine: 11, apresRecre: true },
  { poidsMoment: 60, ordre: -1, graine: 23, melangeJours: true },
];
const strategie = (v) => { const s = STRATEGIES[v % STRATEGIES.length]; return { ...s, graine: s.graine + v * 101, melangeJours: s.melangeJours || v >= STRATEGIES.length }; };

function placer(p, strat, mat, B, verrous) {
  const alea = graine(strat.graine);
  const jours = p.jours.filter((j) => B.some((b) => b.jour === j));
  const capJour = Object.fromEntries(jours.map((j) => [j, B.filter((b) => b.jour === j).reduce((t, b) => t + b.cap, 0)]));
  const capTot = Object.values(capJour).reduce((t, c) => t + c, 0) || 1;
  const quotidiennes = mat.filter((m) => m.rythme === "jour" && m.minutes > 0);
  const seances = [];
  for (const m of mat.filter((x) => x.rythme !== "jour" && x.minutes > 0)) {
    const d = Math.max(PAS, m.duree || 45);
    if (m.min || m.max) { // v0.242 : durée de séance bornée par la prof
      const lo = m.min || PAS, hi = Math.max(lo, m.max || 600), dd = Math.min(hi, Math.max(lo, d));
      // le nombre de séances qui approche le mieux le volume de la semaine, chacune dans [lo, hi]
      const borne = (n) => Math.min(hi, Math.max(lo, arr(m.minutes / n))), n0 = Math.max(1, Math.round(m.minutes / dd));
      const n = [n0, n0 + 1, n0 - 1, n0 + 2].filter((x) => x >= 1).reduce((a, b) => (Math.abs(b * borne(b) - m.minutes) < Math.abs(a * borne(a) - m.minutes) ? b : a));
      let reste = m.minutes;
      for (let k = 0; k < n; k++) { const l = Math.min(hi, Math.max(lo, k === n - 1 ? arr(reste) : borne(n))); seances.push({ m, l }); reste -= l; }
      continue;
    }
    // Durée normale = au plus d (on arrondit le nombre de séances vers le haut) ; durée minimale = au moins d.
    const n = Math.max(1, p.dureeMin ? Math.floor(m.minutes / d) : Math.ceil(m.minutes / d - 0.15));
    let reste = m.minutes;
    for (let k = 0; k < n; k++) { const l = k === n - 1 ? reste : Math.max(PAS, arr(m.minutes / n)); seances.push({ m, l }); reste -= l; }
  }
  // Les plus contraintes d'abord : longues, puis avec un moment préféré.
  seances.sort((a, b) => b.l - a.l || (b.m.moment ? 1 : 0) - (a.m.moment ? 1 : 0) || a.m.ordre - b.m.ordre);
  const totSeances = seances.reduce((t, s) => t + s.l, 0);
  // Chaque jour garde un peu de temps pour chaque matière quotidienne.
  const reserve = Object.fromEntries(jours.map((j) => [j, quotidiennes.reduce((t, m) => t + Math.min(30, arr((m.minutes * capJour[j]) / capTot)), 0)]));
  // v0.242 : quand la prof a borné une matière quotidienne, un temps libre est « découpable » s'il se partage en tranches
  // qui respectent toutes une matière quotidienne. Les séances sont alors placées de façon à laisser des restes découpables.
  const borneQ = quotidiennes.some((m) => m.min || m.max);
  const BQ = quotidiennes.map((m) => [Math.max(MINI, Math.min(m.min || 0, m.dureeMax || 600)), m.dureeMax || 600]);
  // « avant » : la matière quotidienne qui précède (une matière bornée en maximum ne se suit pas elle-même).
  const memo = new Map();
  const decoupable = (F, avant = null) => {
    if (F === 0) return true; if (F < 0) return false;
    const i0 = quotidiennes.indexOf(avant), cle = F * 32 + i0 + 1; if (memo.has(cle)) return memo.get(cle);
    let ok = false;
    for (let i = 0; i < BQ.length && !ok; i++) { if (i === i0 && quotidiennes[i].max) continue; const [lo, hi] = BQ[i]; for (let l = lo; l <= Math.min(hi, F) && !ok; l += PAS) ok = decoupable(F - l, quotidiennes[i]); }
    memo.set(cle, ok); return ok;
  };
  // Une séance sans règle s'ajuste un peu (−15 à +20 min) pour que le reste du bloc soit découpable ; l'écart est repris sur la
  // séance suivante de la même matière. Une séance avec règle reste dans ses bornes.
  const dette = new Map();
  const ajuste = (s, R) => {
    if (!borneQ) return R >= s.l ? s.l : null;
    const lo = s.m.min || Math.max(MINI, s.l - 15), hi = s.m.max || s.l + 20, vise = Math.min(hi, Math.max(lo, s.l + (dette.get(s.m) ?? 0)));
    let best = null;
    for (let l = lo; l <= Math.min(hi, R); l += PAS) if (decoupable(R - l) && (best === null || Math.abs(l - vise) < Math.abs(best - vise))) best = l;
    return best ?? (R >= s.l ? s.l : null);
  };
  const ecart = (s, la) => Math.abs(la - (s.l + (dette.get(s.m) ?? 0)));
  const used = B.map(() => 0), place = B.map(() => []), chargeJour = Object.fromEntries(jours.map((j) => [j, 0]));
  const ordreJour = Object.fromEntries(jours.map((j, k) => [j, strat.melangeJours ? alea() * 10 : k * 0.01]));
  const verrouJour = (nom, jour) => verrous.some((v) => v.jour === jour && v.discipline === nom);
  const manques = new Map();
  const manque = (nom, l) => manques.set(nom, (manques.get(nom) ?? 0) + l);
  for (let si = 0; si < seances.length; si++) {
    const s = seances[si];
    let best = null, bestScore = Infinity, bestL = s.l;
    for (const relache of [false, true]) {
      B.forEach((b, k) => {
        const la = ajuste(s, b.cap - used[k]); if (la === null) return;
        if (!relache && chargeJour[b.jour] + la > capJour[b.jour] - reserve[b.jour]) return;
        let sc = borneQ ? (ecart(s, la) / PAS) * 8 : 0;
        const trou = b.cap - used[k] - la;
        if (trou > 0 && trou < MINI) sc += 40; // un bout de bloc trop court pour une autre matière
        if (borneQ) { if (!decoupable(trou)) sc += 30; else if (!decoupable(b.cap - used[k])) sc -= 60; }
        const pref = s.m.moment || (strat.apresRecre ? "" : "aprem");
        if (pref && b.moment !== pref) sc += s.m.moment ? strat.poidsMoment : 8;
        if (strat.apresRecre && !s.m.moment && b.moment === "matin" && b.i === 0) sc += 6; // le début de matinée reste au français et aux maths
        if (verrouJour(s.m.nom, b.jour) || place.some((l, kk) => B[kk].jour === b.jour && l.some((x) => x.m === s.m))) sc += 100;
        const ji = jours.indexOf(b.jour);
        if (place.some((l, kk) => Math.abs(jours.indexOf(B[kk].jour) - ji) === 1 && l.some((x) => x.m === s.m))) sc += 6;
        const ideal = (totSeances * capJour[b.jour]) / capTot;
        sc += Math.max(0, chargeJour[b.jour] + s.l - ideal) / 6;
        sc += ordreJour[b.jour] + alea() * 0.5 + b.i * 0.1;
        if (sc < bestScore) { bestScore = sc; best = k; bestL = la; }
      });
      if (best !== null) break;
    }
    if (best === null && s.l > 60 && !s.coupe && !(s.m.min && s.l / 2 < s.m.min)) { // trop longue pour tous les blocs libres : coupée en deux
      const a = arr(s.l / 2);
      seances.splice(si + 1, 0, { m: s.m, l: a, coupe: true }, { m: s.m, l: s.l - a, coupe: true });
      continue;
    }
    if (best === null) { manque(s.m.nom, s.l); continue; }
    if (bestL !== s.l) dette.set(s.m, (dette.get(s.m) ?? 0) + s.l - bestL);
    used[best] += bestL; chargeJour[B[best].jour] += bestL; place[best].push({ m: s.m, l: bestL });
  }
  // Matières quotidiennes : réparties par jour au prorata du temps libre, puis versées dans les blocs (matin d'abord).
  const libreJour = Object.fromEntries(jours.map((j) => [j, B.reduce((t, b, k) => t + (b.jour === j ? b.cap - used[k] : 0), 0)]));
  const ordreQ = [...quotidiennes].sort((a, b) => (strat.ordre > 0 ? a.ordre - b.ordre : b.ordre - a.ordre));
  const resteQ = new Map(quotidiennes.map((m) => [m, m.minutes]));
  let libreRestant = Object.values(libreJour).reduce((t, l) => t + l, 0);
  let premierVeille = null;
  jours.forEach((j) => {
    let premierJour = null;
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
      let libre = b.cap - used[k], prec = null;
      while (libre > 0) {
        let cands = ordreQ.filter((m) => parts.get(m) > 0);
        if (!dernier && cands.some((m) => parts.get(m) >= MINI)) cands = cands.filter((m) => parts.get(m) >= MINI);
        // alterner : si seule la matière d'avant a encore du temps aujourd'hui, une autre prend sur ses jours suivants
        if (p.alterner && prec && !dernier && cands.length && cands.every((m) => m === prec)) { const a = ordreQ.filter((m) => m !== prec && resteQ.get(m) + parts.get(m) >= MINI); if (a.length) cands = a; }
        if (!cands.length) cands = dernier ? [] : ordreQ.filter((m) => resteQ.get(m) + parts.get(m) > 0);
        // v0.242 : une matière bornée par la prof évite de se suivre elle-même (sinon ses deux séances restent deux créneaux)
        // et ne prend pas un bout de bloc plus court que son minimum, tant qu'une autre matière peut le prendre
        { const a = cands.filter((m) => !(m === prec && m.max)); if (a.length) cands = a; }
        const suiteOK = (m, l) => l === libre || decoupable(libre - l, m);
        const tient = (m) => { const lo = Math.max(MINI, Math.min(m.min || 0, m.dureeMax || 600)); for (let l = lo; l <= Math.min(m.dureeMax || 600, libre); l += PAS) if (suiteOK(m, l)) return true; return false; };
        if (borneQ) {
          let a = cands.filter(tient);
          if (!a.length) a = ordreQ.filter((m) => !(m === prec && m.max) && resteQ.get(m) + parts.get(m) >= MINI && tient(m)); // une autre matière prend sur ses jours suivants
          if (a.length) cands = a;
        }
        if (!cands.length) break;
        const prefere = cands.filter((m) => !m.moment || m.moment === b.moment);
        let choix = prefere.length ? prefere : cands;
        if (p.alterner) {
          const a = choix.filter((m) => m !== prec && (premierJour || m !== premierVeille)), a2 = choix.filter((m) => m !== prec);
          if (a.length) choix = a; else if (a2.length) choix = a2;
        }
        const m = choix.reduce((x, y) => (parts.get(y) > parts.get(x) ? y : x));
        const mini = Math.max(MINI, Math.min(m.min || 0, m.dureeMax || 600));
        let l = Math.min(libre, Math.max(parts.get(m), dernier && !m.min ? 0 : mini));
        if (m.dureeMax && libre > m.dureeMax) { // tranches égales dans le bloc, d'au plus dureeMax
          const t = Math.max(mini, Math.floor(libre / Math.ceil(libre / m.dureeMax) / PAS) * PAS);
          l = Math.min(Math.max(l, p.alterner ? t : 0), t);
        } else if (m.dureeMax) l = Math.min(Math.max(l, p.alterner ? libre : 0), libre);
        if (l <= 0) break;
        premierJour ??= m; prec = m;
        const borne = borneQ ? tranche(libre, mini, m.dureeMax || 600, m === prec ? Math.min(m.dureeMax || 600, libre) : l, (r) => decoupable(r, m)) : 0;
        if (borne) l = borne;
        else if (libre - l > 0 && libre - l < MINI) l = libre; // le bout de bloc restant irait seul : la matière le prend
        else if (!dernier && parts.get(m) - l > 0 && parts.get(m) - l < MINI) { // garde un reste utilisable, sans laisser de miette dans le bloc
          const l2 = l - (MINI - (parts.get(m) - l));
          if (l2 >= MINI && libre - l2 >= MINI) l = l2;
        }
        place[k].push({ m, l, q: true }); parts.set(m, parts.get(m) - l); used[k] += l; libre -= l;
      }
    });
    for (const [m, v] of parts) resteQ.set(m, resteQ.get(m) + v); // report (positif ou négatif) sur les jours suivants
    premierVeille = premierJour ?? premierVeille;
  });
  for (const [m, r] of resteQ) if (r >= 15) manque(m.nom, r);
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
    // Durées minimales : un trou d'au plus 45 min allonge la dernière séance du bloc.
    let trou = b.cap - L.reduce((t, x) => t + x.l, 0);
    const der = [...L].reverse().find((x) => !x.q);
    if (p.dureeMin && trou > 0 && trou <= 45 && der && !(der.m.max && der.l + trou > der.m.max)) { L[L.indexOf(der)] = { ...der, l: der.l + trou }; trou = 0; }
    // Un petit bout libre en fin de bloc rejoint le cours d'avant (pas d'« À choisir » de 5 min).
    if (trou > 0 && trou < MINI && L.length) { // v0.242 : de préférence à un cours qui reste sous son maximum
      const max = (x) => x.m.max || x.m.dureeMax || 600, i = L.findLastIndex((x) => x.l + trou <= max(x)), k = i < 0 ? L.length - 1 : i;
      L[k] = { ...L[k], l: L[k].l + trou }; trou = 0;
    }
    let t = b.debut;
    for (const x of L) {
      const d = slots[slots.length - 1];
      if (d && !d.verrou && d.jour === b.jour && d.fin === txt(t) && d.m === x.m && !(x.m.max && hm(d.fin) - hm(d.debut) + x.l > x.m.max)) d.fin = txt(t + x.l);
      else slots.push({ jour: b.jour, debut: txt(t), fin: txt(t + x.l), discipline: x.m.nom, libelle: x.m.precision || "", m: x.m });
      t += x.l;
    }
    if (t < b.fin) { libres += b.fin - t; slots.push({ jour: b.jour, debut: txt(t), fin: txt(b.fin), discipline: "À choisir", libelle: "", libre: true }); }
  });
  for (const v of verrous) if (jours.includes(v.jour) || p.jours.includes(v.jour)) slots.push({ jour: v.jour, debut: v.debut, fin: v.fin, discipline: v.discipline, libelle: v.libelle ?? "", verrou: true });
  for (const jour of p.jours) {
    for (const [r, moment] of [[p.recreMatin, "matin"], [p.recreAprem, "aprem"]]) {
      const dj = moment === "matin" ? p.matin : p.aprem;
      if (!r || (moment === "aprem" && p.demiJours?.includes(jour))) continue;
      if (hm(r.debut) > hm(dj.debut) && hm(r.fin) < hm(dj.fin)) slots.push({ jour, debut: r.debut, fin: r.fin, discipline: "Récréation", libelle: "", pause: true });
    }
    if (!p.demiJours?.includes(jour) && hm(p.aprem.debut) > hm(p.matin.fin)) slots.push({ jour, debut: p.matin.fin, fin: p.aprem.debut, discipline: "Pause méridienne", libelle: "", pause: true });
  }
  slots.sort((a, b) => p.jours.indexOf(a.jour) - p.jours.indexOf(b.jour) || a.debut.localeCompare(b.debut));
  // v0.242 : séances qui sortent de la durée voulue par la prof (quand les blocs de la journée ne permettent pas mieux)
  const hors = new Map();
  for (const s of slots) { const x = s.m; if (!x || s.verrou || !(x.min || x.max)) continue; const dd = hm(s.fin) - hm(s.debut); if ((x.min && dd < x.min) || (x.max && dd > x.max)) hors.set(x.nom, (hors.get(x.nom) ?? 0) + 1); }
  return { slots: slots.map(({ m, ...s }) => s), manques: [...manques].map(([nom, minutes]) => ({ nom, minutes })), libres, horsRegles: [...hors].map(([nom, n]) => ({ nom, n })) };
}

// Une répartition. variante : 0, 1, 2… (« Régénérer » passe à la suivante) ; les créneaux verrouillés ne bougent pas.
function generer(p, variante = 0) {
  const verrous = (p.verrous ?? []).filter((v) => p.jours.includes(v.jour));
  const B = blocs({ ...p, verrous }), dispo = B.reduce((t, b) => t + b.cap, 0);
  const pris = {}; for (const v of verrous) pris[v.discipline] = (pris[v.discipline] ?? 0) + hm(v.fin) - hm(v.debut);
  let mat = p.matieres.filter((m) => m.nom?.trim() && m.minutes > 0)
    .map((m, ordre) => ({ ...m, ...(m.rythme === "jour" && m.max ? { dureeMax: m.max } : {}), nom: m.nom.trim(), ordre, minutes: Math.max(0, m.minutes - (pris[m.nom.trim()] ?? 0)) }))
    .filter((m) => m.minutes >= PAS);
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
  return { ...placer(p, strategie(variante), mat, B, verrous), reduction, dispo, demande };
}
export const cout = (r) => r.manques.reduce((t, m) => t + m.minutes, 0) + r.libres;

// Suggestions : des changements de réglages, chacun essayé pour de vrai ; on garde ceux qui font mieux.
function suggerer(p, variante, r) {
  const cands = [];
  const essai = (texte, f) => { const q = structuredClone(p); f(q); cands.push({ texte, p: q }); };
  const trouve = (q, nom) => q.matieres.find((m) => m.nom.trim() === nom);
  for (const { nom, minutes } of r.manques) {
    const m = trouve(p, nom); if (!m) continue;
    if (m.rythme !== "jour") {
      for (const d of [30, 45, 60, 90]) if (d !== m.duree && d <= m.minutes && d >= (m.min || 0) && d <= (m.max || 600)) essai(`Séances de ${duree(d)} en ${nom}`, (q) => { trouve(q, nom).duree = d; });
      if (m.moment) essai(`${nom} aussi ${m.moment === "aprem" ? "le matin" : "l'après-midi"}`, (q) => { trouve(q, nom).moment = ""; });
    }
    const garde = Math.max(0, arr(m.minutes - minutes / (r.reduction || 1)));
    if (garde >= PAS && garde < m.minutes) essai(`${nom} : ${duree(garde)} par semaine au lieu de ${duree(m.minutes)}`, (q) => { trouve(q, nom).minutes = garde; });
  }
  if (r.libres >= 15) {
    if (!p.dureeMin && p.matieres.some((m) => m.rythme !== "jour")) essai("Allonger les séances pour boucher les trous (durées minimales)", (q) => { q.dureeMin = true; });
    for (const m of p.matieres.filter((x) => x.nom.trim() && x.rythme === "jour")) essai(`Donner les ${duree(r.libres)} libres à ${m.nom.trim()}`, (q) => { trouve(q, m.nom.trim()).minutes += r.libres; });
    if (!p.matieres.some((x) => x.rythme === "jour")) {
      const m = [...p.matieres].filter((x) => x.nom.trim()).sort((a, b) => b.minutes - a.minutes)[0];
      if (m) essai(`Mettre ${m.nom.trim()} chaque jour, pour remplir le temps libre`, (q) => { const x = trouve(q, m.nom.trim()); x.rythme = "jour"; x.minutes += r.libres; });
    }
  }
  const base = cout(r), vus = new Set();
  return cands.map((c) => ({ ...c, r: generer(c.p, variante) })).map((c) => ({ ...c, cout: cout(c.r) }))
    .filter((c) => c.cout < base && !vus.has(c.texte) && vus.add(c.texte))
    .sort((a, b) => a.cout - b.cout).slice(0, 4)
    .map(({ texte, p: q, cout: k }) => ({ texte, p: q, effet: k === 0 ? "Tout rentre" : `Il resterait ${duree(k)} à placer` }));
}

export function proposerEmploiDuTemps(p, variante = 0) {
  const r = generer(p, variante);
  return { ...r, suggestions: cout(r) ? suggerer(p, variante, r) : [] };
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
