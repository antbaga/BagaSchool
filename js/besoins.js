// Groupes de besoin pour l'APC : calcul local et déterministe, sans serveur ni IA.
// Entrée : des compétences avec, pour chaque élève, son code (NA, PA, A, D).
// Sortie : des groupes d'élèves qui n'ont pas atteint une compétence, prêts à devenir une séance d'APC.
//
// Règles :
// - Besoin = « Non atteint » (NA), et « Partiellement atteint » (PA) si avecPA.
// - Deux compétences de la même matière dont les élèves en besoin sont presque les mêmes (indice de Jaccard
//   >= SEUIL_FUSION) donnent un seul groupe : une séance pour les deux.
// - Un groupe plus grand que tailleMax est coupé en groupes équilibrés, les NA d'abord (ils restent ensemble).
// - Si plus de la moitié de la classe est en besoin, le groupe est marqué « classeEntiere » : mieux vaut
//   reprendre en classe, mais la prof peut quand même créer la séance.
// - Ordre : groupes « classe entière » à la fin ; sinon le plus de NA d'abord, puis le plus grand groupe, puis l'ordre des compétences reçues.

export const SEUIL_FUSION = 0.7;
const RANG = { NA: 0, PA: 1 };

const jaccard = (a, b) => {
  let inter = 0;
  for (const x of a) if (b.has(x)) inter++;
  const union = a.size + b.size - inter;
  return union ? inter / union : 0;
};

// comps : [{ key, compId?, texte, discipline, res: { eleveId: "NA"|"PA"|"A"|"D" } }] (ordre conservé)
// eleves : [{ id, prenom }] de la classe active (l'ordre sert à départager)
// o : { tailleMax = 6, avecPA = true }
export function proposerGroupes(comps, eleves, o = {}) {
  const tailleMax = Math.max(2, o.tailleMax ?? 6), avecPA = o.avecPA ?? true;
  const ordre = new Map(eleves.map((e, i) => [e.id, i]));
  const nbClasse = eleves.length;
  const besoin = (c) => c === "NA" || (avecPA && c === "PA");

  // 1. Élèves en besoin par compétence
  const parComp = [];
  comps.forEach((c, i) => {
    const codes = {};
    for (const [id, code] of Object.entries(c.res || {})) if (ordre.has(id) && besoin(code)) codes[id] = code;
    if (Object.keys(codes).length) parComp.push({ i, c, codes, ens: new Set(Object.keys(codes)) });
  });

  // 2. Fusion des compétences proches (même matière, mêmes élèves ou presque), dans l'ordre reçu
  const paquets = [];
  for (const x of parComp) {
    const p = paquets.find((g) => g.discipline === x.c.discipline && jaccard(g.ens, x.ens) >= SEUIL_FUSION);
    if (p) {
      p.comps.push(x.c);
      for (const [id, code] of Object.entries(x.codes)) {
        // Le code le plus faible l'emporte pour l'ordre des élèves (NA avant PA).
        if (!(id in p.codes) || RANG[code] < RANG[p.codes[id]]) p.codes[id] = code;
        p.ens.add(id);
      }
    } else paquets.push({ i: x.i, discipline: x.c.discipline, comps: [x.c], codes: { ...x.codes }, ens: new Set(x.ens) });
  }

  // 3. Découpage des grands groupes, NA d'abord
  const groupes = [];
  for (const p of paquets) {
    const liste = [...p.ens].sort((a, b) => RANG[p.codes[a]] - RANG[p.codes[b]] || ordre.get(a) - ordre.get(b))
      .map((id) => ({ id, code: p.codes[id] }));
    const totNA = liste.filter((e) => e.code === "NA").length;
    const classeEntiere = nbClasse >= 4 && liste.length > nbClasse / 2;
    const parts = classeEntiere ? 1 : Math.ceil(liste.length / tailleMax);
    const base = Math.floor(liste.length / parts), reste = liste.length % parts;
    let k = 0;
    for (let n = 0; n < parts; n++) {
      const taille = base + (n < reste ? 1 : 0);
      const els = liste.slice(k, k + taille); k += taille;
      groupes.push({
        id: `${p.comps.map((c) => c.key).join("+")}#${n}`,
        discipline: p.discipline,
        comps: p.comps.map((c) => ({ key: c.key, compId: c.compId ?? null, texte: c.texte })),
        eleves: els,
        nbNA: els.filter((e) => e.code === "NA").length,
        part: n + 1, parts, classeEntiere, i: p.i, totNA, tot: liste.length,
      });
    }
  }
  // Tri par paquet entier (les parties d'un même groupe restent côte à côte), puis par partie.
  groupes.sort((a, b) => a.classeEntiere - b.classeEntiere || b.totNA - a.totNA || b.tot - a.tot || a.i - b.i || a.part - b.part);
  return groupes;
}

// Séances d'APC déjà faites par un élève sur une de ces compétences, à partir d'une date (incluse).
// apcs : collection « apc » ; comps : [{ compId, texte }]
export function dejaEnApc(apcs, comps, depuis = "") {
  const ids = new Set(comps.map((c) => c.compId).filter(Boolean));
  const textes = new Set(comps.filter((c) => !c.compId).map((c) => norm(c.texte)));
  const out = {};
  for (const a of apcs) {
    if (depuis && (a.date || "") < depuis) continue;
    const touche = (a.compIds || []).some((x) => ids.has(x)) || (a.competence || "").split(" ; ").some((t) => textes.has(norm(t)));
    if (!touche) continue;
    for (const el of a.eleves || []) if (!out[el] || (a.date || "") > out[el]) out[el] = a.date || "";
  }
  return out;
}
const norm = (s) => (s || "").trim().toLowerCase();
