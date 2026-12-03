// « Remplir ma semaine » (v0.75) : place les séances prévues dans les progressions sur les cours de la semaine
// (même matière, même niveau), dans l'ordre des séquences et des séances. Calcul local et déterministe :
// mêmes données + même variante = même résultat. Ce qui est déjà rempli dans le cahier journal n'est jamais touché.
//
// e = { cours: [{ k, jour, groupes: [gid…], rempli }] dans l'ordre chronologique de la semaine,
//       files: { gid: [{ cle, … }] } séances de chaque programmation, dans l'ordre où elles doivent être faites,
//       verrous: { k: cle } placements gardés tels quels, vides: [k] cours que l'enseignant·e laisse vides }
// Variantes (Régénérer) : 3 dispositions × rotation de l'ordre des programmations quand deux se disputent un cours.
export const DISPOSITIONS = ["Au plus tôt dans la semaine", "Étalé sur la semaine", "Un cours par jour d'abord"];

// Choisit n cours parmi L (déjà triés), selon la disposition ; renvoie les cours choisis dans l'ordre chronologique.
function choisir(L, n, strat) {
  if (n >= L.length) return L;
  if (n <= 0) return [];
  if (strat === 1 && n > 1) { const idx = new Set(); for (let i = 0; i < n; i++) idx.add(Math.round((i * (L.length - 1)) / (n - 1))); return [...idx].map((i) => L[i]); }
  if (strat === 2) {
    const out = new Set(), jours = new Set();
    for (const c of L) if (out.size < n && !jours.has(c.jour)) { out.add(c); jours.add(c.jour); }
    for (const c of L) if (out.size < n) out.add(c);
    return L.filter((c) => out.has(c));
  }
  return L.slice(0, n);
}

export function remplirSemaine({ cours, files, verrous = {}, vides = [] }, variante = 0) {
  const pris = new Map(Object.entries(verrous).filter(([k]) => cours.some((c) => c.k === k && !c.rempli)));
  const clesPrises = new Set(pris.values()), sansCours = new Set(vides);
  const gids = Object.keys(files).filter((g) => files[g].length);
  const strat = variante % DISPOSITIONS.length, rot = gids.length ? Math.floor(variante / DISPOSITIONS.length) % gids.length : 0;
  const restantes = [];
  for (const g of [...gids.slice(rot), ...gids.slice(0, rot)]) {
    const aPlacer = files[g].filter((x) => !clesPrises.has(x.cle));
    const libres = cours.filter((c) => c.groupes.includes(g) && !c.rempli && !sansCours.has(c.k) && !pris.has(c.k));
    const choisis = choisir(libres, aPlacer.length, strat);
    choisis.forEach((c, i) => { pris.set(c.k, aPlacer[i].cle); clesPrises.add(aPlacer[i].cle); });
    restantes.push(...aPlacer.slice(choisis.length).map((x) => ({ ...x, g })));
  }
  // Cours d'une matière suivie par une progression, encore vides après placement.
  const vacants = cours.filter((c) => c.groupes.length && !c.rempli && !sansCours.has(c.k) && !pris.has(c.k));
  return { placements: Object.fromEntries(pris), restantes, vacants, disposition: DISPOSITIONS[strat] };
}
