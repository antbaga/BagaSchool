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
  const used = B.map(() => 0), place = B.map(() => []), chargeJour = Object.fromEntries(jours.map((j) => [j, 0]));
  const ordreJour = Object.fromEntries(jours.map((j, k) => [j, strat.melangeJours ? alea() * 10 : k * 0.01]));
  const verrouJour = (nom, jour) => verrous.some((v) => v.jour === jour && v.discipline === nom);
  const manques = new Map();
  const manque = (nom, l) => manques.set(nom, (manques.get(nom) ?? 0) + l);
  for (let si = 0; si < seances.length; si++) {
    const s = seances[si];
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
        if (verrouJour(s.m.nom, b.jour) || place.some((l, kk) => B[kk].jour === b.jour && l.some((x) => x.m === s.m))) sc += 100;
        const ji = jours.indexOf(b.jour);
        if (place.some((l, kk) => Math.abs(jours.indexOf(B[kk].jour) - ji) === 1 && l.some((x) => x.m === s.m))) sc += 6;
        const ideal = (totSeances * capJour[b.jour]) / capTot;
        sc += Math.max(0, chargeJour[b.jour] + s.l - ideal) / 6;
        sc += ordreJour[b.jour] + alea() * 0.5 + b.i * 0.1;
        if (sc < bestScore) { bestScore = sc; best = k; }
      });
      if (best !== null) break;
    }
    if (best === null && s.l > 60 && !s.coupe) { // trop longue pour tous les blocs libres : coupée en deux
      const a = arr(s.l / 2);
      seances.splice(si + 1, 0, { m: s.m, l: a, coupe: true }, { m: s.m, l: s.l - a, coupe: true });
      continue;
    }
    if (best === null) { manque(s.m.nom, s.l); continue; }
    used[best] += s.l; chargeJour[B[best].jour] += s.l; place[best].push({ m: s.m, l: s.l });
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
        if (!cands.length) break;
        const prefere = cands.filter((m) => !m.moment || m.moment === b.moment);
        let choix = prefere.length ? prefere : cands;
        if (p.alterner) {
          const a = choix.filter((m) => m !== prec && (premierJour || m !== premierVeille)), a2 = choix.filter((m) => m !== prec);
          if (a.length) choix = a; else if (a2.length) choix = a2;
        }
        const m = choix.reduce((x, y) => (parts.get(y) > parts.get(x) ? y : x));
        let l = Math.min(libre, Math.max(parts.get(m), dernier ? 0 : MINI));
        if (m.dureeMax && libre > m.dureeMax) { // tranches égales dans le bloc, d'au plus dureeMax
          const t = Math.max(MINI, Math.floor(libre / Math.ceil(libre / m.dureeMax) / PAS) * PAS);
          l = Math.min(Math.max(l, p.alterner ? t : 0), t);
        } else if (m.dureeMax) l = Math.min(Math.max(l, p.alterner ? libre : 0), libre);
        if (l <= 0) break;
        premierJour ??= m; prec = m;
        if (libre - l > 0 && libre - l < MINI) l = libre; // le bout de bloc restant irait seul : la matière le prend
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
    if (p.dureeMin && trou > 0 && trou <= 45 && der) { L[L.indexOf(der)] = { ...der, l: der.l + trou }; trou = 0; }
    // Un petit bout libre en fin de bloc rejoint le cours d'avant (pas d'« À choisir » de 5 min).
    if (trou > 0 && trou < MINI && L.length) { L[L.length - 1] = { ...L[L.length - 1], l: L[L.length - 1].l + trou }; trou = 0; }
    let t = b.debut;
    for (const x of L) {
      const d = slots[slots.length - 1];
      if (d && !d.verrou && d.jour === b.jour && d.fin === txt(t) && d.m === x.m) d.fin = txt(t + x.l);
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
  return { slots: slots.map(({ m, ...s }) => s), manques: [...manques].map(([nom, minutes]) => ({ nom, minutes })), libres };
}

// Une répartition. variante : 0, 1, 2… (« Régénérer » passe à la suivante) ; les créneaux verrouillés ne bougent pas.
function generer(p, variante = 0) {
  const verrous = (p.verrous ?? []).filter((v) => p.jours.includes(v.jour));
  const B = blocs({ ...p, verrous }), dispo = B.reduce((t, b) => t + b.cap, 0);
  const pris = {}; for (const v of verrous) pris[v.discipline] = (pris[v.discipline] ?? 0) + hm(v.fin) - hm(v.debut);
  let mat = p.matieres.filter((m) => m.nom?.trim() && m.minutes > 0)
    .map((m, ordre) => ({ ...m, nom: m.nom.trim(), ordre, minutes: Math.max(0, m.minutes - (pris[m.nom.trim()] ?? 0)) }))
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
      for (const d of [30, 45, 60, 90]) if (d !== m.duree && d <= m.minutes) essai(`Séances de ${duree(d)} en ${nom}`, (q) => { trouve(q, nom).duree = d; });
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
