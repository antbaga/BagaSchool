// Répartition automatique d'une période de progression (v0.75).
// Calcul local et déterministe : mêmes données = même résultat. Pas de serveur ni de modèle.
//
// semaines : [{ cap }]  nombre de cours de la matière cette semaine (jours fériés et ponts déjà retirés)
// items    : [{ id, seq, fixe }]  dans l'ordre de la programmation (séquence 1 séance 1, séance 2…, séquence 2…) ;
//            fixe = indice de semaine d'une séance verrouillée (placée à la main), sinon null
// o        : { rythme: "etaler" | "suite", marge: nombre de semaines laissées libres à la fin }
//
// Règles :
// - les séances verrouillées ne bougent pas et occupent un cours de leur semaine ;
// - les autres gardent l'ordre de la programmation : chaque séquence reste d'un bloc, sans se mélanger aux autres ;
// - une semaine ne reçoit jamais plus de séances qu'elle n'a de cours (une semaine avec un férié en reçoit moins) ;
// - « etaler » : les séances sont espacées régulièrement sur les cours disponibles ;
//   « suite » : un cours = une séance, au plus tôt, la marge reste à la fin ;
// - les séances verrouillées servent de repères : celles qui les précèdent dans la programmation se placent avant,
//   celles qui les suivent après (un repère qui contredit l'ordre d'un repère précédent est ignoré) ;
// - ce qui ne rentre pas reste « à répartir » (les dernières séances de la programmation).
export function repartir(semaines, items, o = {}) {
  const r1 = placer(semaines, items, o, true);
  if (!r1.reste.length) return r1;
  // Un repère a trop serré les séances qui le suivent : on refait sans repères (seuls les verrous de la même séquence bornent).
  const r2 = placer(semaines, items, o, false);
  return r2.reste.length < r1.reste.length ? r2 : r1;
}
function placer(semaines, items, o, avecReperes) {
  const W = semaines.length;
  const marge = Math.max(0, Math.min(W - 1, o.marge | 0));
  const fin = W - 1 - marge;
  const capTotale = semaines.reduce((t, s) => t + Math.max(0, s.cap | 0), 0);
  const libre = semaines.map((s, w) => (w > fin ? 0 : Math.max(0, s.cap | 0)));
  for (const it of items) if (Number.isInteger(it.fixe) && it.fixe < W) libre[it.fixe] = Math.max(0, libre[it.fixe] - 1);
  const libres = libre.reduce((t, n) => t + n, 0);
  const place = {}, reste = [];
  const fixe = (it) => Number.isInteger(it.fixe);

  // Segments : les séances libres entre deux repères (séances verrouillées dans l'ordre des semaines).
  const segments = [];
  let cur = { de: 0, items: [] }, dernier = 0;
  for (const it of items) {
    if (!fixe(it)) { cur.items.push(it); continue; }
    if (!avecReperes || it.fixe < dernier) continue; // repère à contre-sens : il garde sa place mais ne borne rien
    cur.a = it.fixe; segments.push(cur); cur = { de: it.fixe, items: [] }; dernier = it.fixe;
  }
  cur.a = fin; segments.push(cur);

  // Sans repères : une séance reste au moins après la séance verrouillée qui la précède dans sa séquence.
  const plancher = new Map();
  items.forEach((it, i) => { if (fixe(it)) return; for (let j = i - 1; j >= 0 && items[j].seq === it.seq; j--) if (fixe(items[j])) { plancher.set(it, items[j].fixe); break; } });
  let prec = 0;
  for (const sg of segments) {
    const n = sg.items.length; if (!n) continue;
    const de = Math.max(sg.de, prec), a = Math.max(de, Math.min(sg.a, W - 1));
    // Cours libres du segment, à la file : position visée de chaque séance, puis la semaine correspondante.
    const cumul = []; let F = 0;
    for (let w = de; w <= a; w++) { F += libre[w]; cumul.push([w, F]); }
    const semaineDe = (pos) => (cumul.find(([, c]) => c > pos) ?? [a])[0];
    const etaler = o.rythme !== "suite" && n <= F;
    sg.items.forEach((it, i) => {
      const depart = Math.max(prec, de, plancher.get(it) ?? 0, F ? semaineDe(etaler ? Math.floor(((i + 0.5) * F) / n) : Math.min(i, F - 1)) : a);
      let w = -1;
      for (let k = depart; k <= fin && w < 0; k++) if (libre[k] > 0) w = k; // plus de place avant le repère : on va plus loin
      if (w < 0) { reste.push(it.id); return; }
      libre[w]--; place[it.id] = w; prec = w;
    });
  }
  return { place, reste, capTotale, libres };
}

// Nombre de cours d'une matière dans une liste de créneaux d'un jour.
// Deux créneaux de la même matière qui se suivent sans coupure comptent pour un seul cours.
export function compterCours(slots, estMatiere) {
  let n = 0, dernier = null;
  for (const s of [...slots].sort((a, b) => a.debut.localeCompare(b.debut))) {
    const ok = estMatiere(s);
    if (ok && !(dernier && dernier.fin === s.debut && (dernier.discipline || "") === (s.discipline || ""))) n++;
    dernier = ok ? s : null;
  }
  return n;
}
