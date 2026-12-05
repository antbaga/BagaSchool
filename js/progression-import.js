// Importer une progression existante (v0.102) : un tableau collé depuis Word, Google Docs ou un tableur,
// un fichier (.docx, .pdf, .txt, .html, .csv) ou une numérisation (photo passée par « Numériser »).
// Tout est lu sur l'appareil : rien n'est envoyé à un serveur.
//
// Étapes : source → grilles (tableaux de textes) ou lignes de texte → éléments
//   { domaine, rubrique, texte, temps: { label, periode?, rel?, date?, jour? } }
// L'app (js/app.js, importerProgression) affiche ensuite les éléments pour les vérifier, puis les range
// dans les programmations (une par domaine) et place chaque séance dans sa semaine.

const norm = (t) => String(t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, " ").trim();

// Mots qui désignent une discipline ou un domaine, tels que les enseignant·es les écrivent dans leurs tableaux.
// Seules les disciplines proposées pour la classe sont cherchées (maternelle, élémentaire ou les deux).
const LEXIQUE = {
  "Langage oral et écrit": ["mobiliser le langage dans toutes ses dimensions", "developpement et structuration du langage", "langage oral et ecrit", "langage oral", "langage ecrit",
    "langage", "oral", "vocabulaire", "lexique", "phonologie", "conscience phonologique", "graphisme", "graphisme decoratif", "geste graphique", "ecriture", "pre-ecriture",
    "lecture", "lecture offerte", "albums?", "comprehension", "lettres", "principe alphabetique", "poesie", "comptines?", "dictee a l'adulte", "litterature", "ecrit",
    "phono", "phonemes?", "syllabes?", "rimes?", "syntaxe", "articuler distinctement", "articulation", "acquerir le langage oral", "acquerir le langage ecrit"],
  "Activités physiques": ["agir, s'exprimer, comprendre a travers l'activite physique", "agir, s'exprimer, comprendre a travers les activites physiques", "activites? physiques?",
    "motricite", "eps", "sport", "parcours", "jeux collectifs", "danse", "jeux d'opposition", "rondes?", "jeux danses"],
  "Activités artistiques": ["agir, s'exprimer, comprendre a travers les activites artistiques", "activites? artistiques?", "arts visuels", "arts plastiques", "arts", "musique",
    "chants?", "univers sonores", "spectacle vivant", "dessin", "peinture", "education musicale"],
  "Outils mathématiques": ["acquisition des premiers outils mathematiques", "construire les premiers outils pour structurer sa pensee", "premiers outils mathematiques",
    "outils mathematiques", "mathematiques", "maths?", "nombres?", "numeration", "formes", "grandeurs", "solides", "algorithmes?", "motifs organises", "motifs", "quantites"],
  "Se repérer dans le temps et l'espace": ["se reperer dans le temps et l'espace", "temps et espace", "espace et temps", "se reperer dans le temps", "se reperer dans l'espace",
    "se reperer", "chronologie", "calendrier", "reperage"],
  "Découvrir le monde": ["decouvrir le monde du vivant, de la matiere et des objets", "explorer le monde", "decouvrir le monde", "le vivant", "vivant", "la matiere", "matiere", "objets", "sciences"],
  "Français": ["francais", "lecture", "ecriture", "grammaire", "orthographe", "conjugaison", "vocabulaire", "etude de la langue", "production d'ecrits?", "dictee", "poesie", "litterature", "langage oral", "oral"],
  "Mathématiques": ["mathematiques", "maths?", "calcul mental", "calcul", "numeration", "nombres", "geometrie", "grandeurs et mesures", "mesures", "problemes"],
  "Questionner le monde": ["questionner le monde", "qlm", "questionner l'espace et le temps", "questionner le vivant"],
  "Sciences et technologie": ["sciences et technologie", "sciences", "technologie"],
  "Histoire-géographie": ["histoire-geographie", "histoire geographie", "histoire", "geographie", "hg"],
  "Langues vivantes": ["langues vivantes", "langue vivante", "lve?", "anglais", "espagnol", "allemand", "italien"],
  "Arts plastiques": ["arts plastiques", "arts visuels"],
  "Éducation musicale": ["education musicale", "musique", "chants?"],
  "EPS": ["eps", "education physique", "sport", "natation", "motricite"],
  "EMC": ["emc", "enseignement moral et civique", "morale"],
};
const regles = new Map();
const reglesPour = (disc) => {
  const k = disc.join("|");
  if (!regles.has(k)) {
    const r = [];
    for (const d of disc) for (const m of LEXIQUE[d] ?? [norm(d)]) r.push([d, m, new RegExp(`(^|[^a-z0-9])${m.replace(/[.()\-]/g, "\\$&").replace(/ /g, "\\s+")}($|[^a-z0-9])`)]);
    // le mot le plus long gagne (« arts plastiques » avant « arts ») ; à longueur égale, l'ordre des disciplines
    r.sort((a, b) => b[1].length - a[1].length);
    regles.set(k, r);
  }
  return regles.get(k);
};
// Discipline désignée par un intitulé court (en-tête de ligne ou de colonne, « Maths : … »). null si rien.
export function domaineDe(texte, disciplines) {
  const t = norm(texte); if (!t || t.length > 120) return null;
  for (const d of disciplines) if (norm(d) === t) return d;
  for (const [d, , re] of reglesPour(disciplines)) if (re.test(t)) return d;
  return null;
}

const MOIS = ["janv", "fevr", "mars", "avr", "mai", "juin", "juil", "aout", "sept", "oct", "nov", "dec"];
const MOIS_RE = "(janv|fevr?|mars|avr|mai|juin|juil|aout|sept|oct|nov|dec)[a-z]*\\.?";
const JOURS = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
const moisDe = (m) => MOIS.findIndex((x) => m.startsWith(x.slice(0, 3))) + 1;
// Moment désigné par un en-tête : période, semaine numérotée, date, jour. null si ce n'est pas un moment.
export function tempsDe(texte) {
  const label = String(texte ?? "").replace(/\s+/g, " ").trim();
  const t = norm(label); if (!t || t.length > 80) return null;
  const o = { label };
  let m;
  if ((m = t.match(/^(?:periode|per\.?|p)\s*([1-5])\b/))) o.periode = +m[1] - 1;
  if ((m = t.match(/(?:^|[^a-z])(?:semaine|sem\.?|s)\s*(?:n\s*°|no|n°)?\s*(\d{1,2})(?![\d/.])/))) o.rel = +m[1];
  if ((m = t.match(new RegExp(`(\\d{1,2})(?:er)?\\s*(?:${MOIS_RE})?\\s*(?:au|a|-|–|→|>)\\s*\\d{1,2}(?:er)?\\s+${MOIS_RE}`)))) {
    const mois = t.slice(m.index).match(new RegExp(MOIS_RE));
    o.date = { j: +m[1], m: moisDe(mois[1]) };
  } else if ((m = t.match(new RegExp(`(\\d{1,2})(?:er)?\\s+${MOIS_RE}`)))) o.date = { j: +m[1], m: moisDe(m[2]) };
  else if ((m = t.match(/(?:^|[^\d])(\d{1,2})\s*[/.]\s*(\d{1,2})(?:\s*[/.]\s*(\d{2,4}))?(?!\d)/)) && +m[2] >= 1 && +m[2] <= 12 && +m[1] >= 1 && +m[1] <= 31) {
    o.date = { j: +m[1], m: +m[2] }; if (m[3]) o.date.a = +m[3] < 100 ? 2000 + +m[3] : +m[3];
  }
  const j = JOURS.findIndex((x) => new RegExp(`(^|[^a-z])${x}($|[^a-z])`).test(t));
  if (j >= 0) o.jour = j;
  // « Semaine du 7 au 11 décembre » ; un simple nombre n'est pas un moment
  return o.periode != null || o.rel != null || o.date || o.jour != null ? o : null;
}
// Date ISO d'un moment, d'après l'année scolaire « 2026-2027 » (septembre à décembre = première année).
export function isoDe(date, annee) {
  if (!date) return null;
  const y0 = +String(annee).slice(0, 4);
  const y = date.a || (date.m >= 8 ? y0 : y0 + 1);
  return `${y}-${String(date.m).padStart(2, "0")}-${String(date.j).padStart(2, "0")}`;
}

// ---------- grilles ----------
// Une grille = lignes de cellules { t: texte (sauts de ligne gardés), dup: cellule fusionnée recopiée }.
// Marque d'une ligne entièrement en gras (titre de séquence dans une case : « Étudier les RIMES »).
const GRAS = "\u0001";
const BLOCS = "p, div, li, h1, h2, h3, h4, h5, h6";
// Gras d'un nœud texte : le style explicite le plus proche décide (Google Docs entoure tout d'un <b style="font-weight:normal">).
function enGras(n, el) {
  for (let e = n.parentElement; e; e = e.parentElement) {
    const fw = e.style?.fontWeight;
    if (fw) return fw === "bold" || fw === "bolder" || +fw >= 600;
    if (/^(B|STRONG|H[1-6]|TH)$/.test(e.tagName)) return true;
    if (e === el) break;
  }
  return false;
}
const texteCellule = (el) => {
  const c = el.cloneNode(true);
  // blocs dont tout le texte est en gras (et seulement les plus profonds, pour ne pas marquer un conteneur)
  [...c.querySelectorAll(BLOCS)].filter((b) => !b.querySelector(BLOCS)).forEach((b) => {
    const w = c.ownerDocument.createTreeWalker(b, NodeFilter.SHOW_TEXT), t = [];
    for (let n; (n = w.nextNode());) if (n.nodeValue.replace(/[\s•◦·*–-]/g, "")) t.push(n);
    if (t.length && t.every((n) => enGras(n, c))) b.prepend(GRAS);
  });
  c.querySelectorAll("br").forEach((b) => b.replaceWith("\n"));
  c.querySelectorAll("p, div, li, h1, h2, h3, h4, tr").forEach((b) => b.append("\n"));
  c.querySelectorAll("li").forEach((b) => b.prepend("- "));
  return c.textContent.replace(/\u00a0/g, " ").replace(/\u0001\s+/g, GRAS).replace(/[ \t]+/g, " ").replace(/ *\n */g, "\n").replace(/\n{2,}/g, "\n").trim();
};
export function grillesDeHTML(html) {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const tables = [...doc.querySelectorAll("table")].filter((t) => !t.parentElement.closest("table"));
  const grilles = tables.map((tb) => {
    const g = [];
    [...tb.rows].forEach((tr, r) => {
      g[r] ??= [];
      let c = 0;
      for (const td of tr.cells) {
        while (g[r][c]) c++;
        const t = texteCellule(td), cs = Math.min(+td.colSpan || 1, 30), rs = Math.min(+td.rowSpan || 1, 60);
        for (let i = 0; i < rs; i++) for (let k = 0; k < cs; k++) { g[r + i] ??= []; g[r + i][c + k] = { t, dup: i > 0 || k > 0 }; }
        c += cs;
      }
    });
    const w = Math.max(0, ...g.map((l) => l.length));
    return g.map((l) => Array.from({ length: w }, (_, i) => l?.[i] ?? { t: "" }));
  }).filter((g) => g.length > 1 || g[0]?.length > 1);
  tables.forEach((t) => t.remove());
  return { grilles, texte: texteCellule(doc.body) };
}
// Texte avec tabulations (copié d'un tableur, ou PDF en colonnes) → grille.
export function grilleDeTSV(texte) {
  const l = texte.split(/\r?\n/).filter((x) => x.trim());
  if (l.filter((x) => x.includes("\t")).length < 2) return null;
  const sep = l.map((x) => x.split("\t").map((t) => ({ t: t.replace(/^"|"$/g, "").trim() })));
  const w = Math.max(...sep.map((x) => x.length));
  return sep.map((x) => Array.from({ length: w }, (_, i) => x[i] ?? { t: "" }));
}

// Lignes d'une cellule ou d'un texte : puces enlevées, une ligne qui commence par une minuscule continue la précédente.
// Une ligne qui finit par « : » suivie de sous-puces (autre puce) les reprend : « Comprendre des mots : École et classe, Automne ».
// Les lignes en gras gardent la marque GRAS au début.
function lignesDe(t) {
  const out = [];
  for (const brut0 of String(t).split(/\n/)) {
    const gras = brut0.includes(GRAS), brut = brut0.replaceAll(GRAS, "");
    const puce = brut.match(/^\s*([-–•·*▪◦>]|\d{1,2}[.)])/)?.[1].replace(/\d+/, "1") ?? "";
    const l = brut.replace(/^\s*(?:[-–•·*▪◦>]|\d{1,2}[.)])\s*/, "").trim();
    if (!l) continue;
    const der = out.at(-1);
    if (der?.sous && puce && puce !== der.puce && !gras) { der.l += (der.l.endsWith(":") ? " " : ", ") + l; continue; }
    if (der && /^[a-zà-ÿ(]/.test(l) && !/[.:;!?]$/.test(der.l) && !puce && gras === der.gras) { der.l += " " + l; continue; }
    out.push({ l, puce, gras, sous: /:$/.test(l) && !gras });
    if (der) der.sous = false;
  }
  return out.map((x) => (x.gras ? GRAS : "") + x.l);
}
const sansGras = (l) => l.replaceAll(GRAS, "");
// « Graphisme : les ponts » → { rubrique: "Graphisme", domaine, reste }
function prefixe(l, disciplines) {
  const m = l.match(/^([^:–\-]{2,40}?)\s*(?::|\s[–-]\s)\s*(.*)$/);
  if (!m) return null;
  const d = domaineDe(m[1], disciplines);
  return d ? { rubrique: m[1].trim(), domaine: d, reste: m[2].trim() } : null;
}

// Intitulé qui ne fait que nommer le domaine (« Maths », « Motricité ») : pas une rubrique à garder comme séquence.
const GENERIQUES = new Set(["maths", "math", "mathematiques", "outils mathematiques", "langage", "langage oral et ecrit", "francais", "eps", "motricite", "activites physiques",
  "activite physique", "arts", "langage oral", "langage ecrit", "oral", "ecrit", "mobiliser le langage", "mobiliser le langage dans toutes ses dimensions",
  "construire les premiers outils pour structurer sa pensee", "premiers outils mathematiques", "acquisition des premiers outils mathematiques",
  "agir, s'exprimer, comprendre a travers l'activite physique", "agir, s'exprimer, comprendre a travers les activites physiques",
  "agir, s'exprimer, comprendre a travers les activites artistiques", "developpement et structuration du langage oral et ecrit", "le developpement et la structuration du langage oral et ecrit",
  "decouvrir le monde du vivant, de la matiere et des objets", "se reperer dans le temps et l'espace", "temps et espace", "activites artistiques", "explorer le monde", "decouvrir le monde", "sciences", "qlm", "questionner le monde", "histoire-geographie", "anglais", "langues vivantes", "emc"]);
export const rubriqueUtile = (t, d) => (t && norm(t) !== norm(d) && !GENERIQUES.has(norm(t)) ? t.trim() : "");
const transposer = (g) => g[0].map((_, c) => g.map((l) => l[c]));
// Repère l'en-tête des moments (une ligne) et la colonne des domaines dans une grille.
function reperer(g, disciplines) {
  let hr = -1, hc = -1;
  for (let r = 0; r < Math.min(3, g.length) && hr < 0; r++) {
    const cells = g[r].slice(1).filter((x) => x.t);
    const n = cells.filter((x) => tempsDe(x.t)).length;
    if (n >= 1 && n >= cells.length / 2) hr = r;
  }
  for (let c = 0; c < Math.min(2, g[0].length) && hc < 0; c++) {
    if (hr >= 0 && tempsDe(g[hr][c].t)) continue; // une colonne de moment (« Période 2 ») n'est pas la colonne des domaines
    const cells = g.slice(hr + 1).map((l) => l[c]).filter((x) => x?.t);
    const n = cells.filter((x) => domaineDe(sansGras(x.t.split("\n")[0]), disciplines)).length;
    if (n >= 1 && n >= cells.length * 0.4) hc = c;
  }
  // en-têtes de lignes qui ne nomment pas un domaine (« Enrichir son vocabulaire », « Articuler distinctement ») :
  // la première colonne, si sa case d'en-tête n'est pas un moment et que ses cases ne sont pas des moments
  if (hc < 0 && hr >= 0 && g[0].length > 2 && !tempsDe(g[hr][0].t)) {
    const cells = g.slice(hr + 1).map((l) => l[0]);
    if (cells.filter((x) => x.t && !x.dup).length >= Math.max(1, cells.length / 2) && !cells.some((x) => x.t && tempsDe(x.t.split("\n")[0]))) hc = 0;
  }
  return { hr, hc, score: (hr >= 0 ? 2 : 0) + (hc >= 0 ? 1 : 0) };
}
// Domaine d'un titre (« Vers la phono GS », « Développement et structuration du langage oral et écrit ») : le premier trouvé.
export function domaineDuTitre(texte, disciplines) {
  for (const l of sansGras(texte).split(/\n/).map((x) => x.trim()).filter(Boolean).slice(0, 6)) { const d = domaineDe(l, disciplines); if (d) return d; }
  return null;
}
// defaut : domaine des lignes qui n'en nomment aucun (titre du document au-dessus du tableau).
export function lireGrille(g0, disciplines, defaut = null) {
  const a = reperer(g0, disciplines), tg = transposer(g0), b = reperer(tg, disciplines);
  const [g, { hr, hc }] = b.score > a.score ? [tg, b] : [g0, a];
  // titre dans le tableau lui-même (ligne fusionnée au-dessus des moments)
  for (let r = 0; r < hr && !defaut; r++) defaut = domaineDuTitre(g[r].find((x) => x.t)?.t ?? "", disciplines);
  const items = [];
  for (let r = hr + 1; r < g.length; r++) {
    const tete = hc >= 0 ? sansGras(g[r][hc].t).split("\n")[0].trim() : "";
    const domTete = hc >= 0 ? domaineDe(tete, disciplines) : null, dom = domTete ?? defaut;
    // une ligne entière fusionnée (« Semaine 2 », « Période 3 ») change le moment des lignes suivantes : rare, ignorée ici
    for (let c = 0; c < g[r].length; c++) {
      if (c === hc || c < hc) continue;
      // une cellule fusionnée sur plusieurs semaines vaut pour chacune d'elles
      const cell = g[r][c]; if (!cell.t || (cell.dup && !(c - 1 > hc && g[r][c - 1]?.t === cell.t))) continue;
      const temps = hr >= 0 ? tempsDe(g[hr][c].t) ?? { label: g[hr][c].t } : null;
      if (hr >= 0 && !g[hr][c].t) continue;
      const lignes = lignesDe(cell.t);
      // titres en gras dans la case (« Étudier les RIMES ») : séquence des lignes qui suivent, si la case mêle gras et normal
      const titres = lignes.some((l) => l.startsWith(GRAS)) && lignes.some((l) => !l.startsWith(GRAS));
      const rubTete = tete && (domTete ? rubriqueUtile(tete, domTete) : tete);
      let rubCase = "", domCase = null;
      lignes.forEach((l0, i) => {
        const l = sansGras(l0);
        if (titres && l0.startsWith(GRAS) && i < lignes.length - 1) { rubCase = l.replace(/\s*:$/, ""); domCase = domaineDe(rubCase, disciplines) ?? domCase; return; }
        const p = prefixe(l, disciplines);
        if (p && !p.reste) return;
        const d = p?.domaine ?? domCase ?? dom;
        items.push({ domaine: d, rubrique: p ? rubriqueUtile(p.rubrique, p.domaine) : (domCase ? rubriqueUtile(rubCase, domCase) : rubCase) || rubTete || "", texte: p ? p.reste : l, temps });
      });
    }
  }
  return items;
}

// Texte libre : un en-tête de moment (« Semaine 1 », « Lundi 7 décembre ») ou de domaine (« Mathématiques »)
// vaut pour les lignes qui suivent ; « Phonologie : les rimes » = domaine + séance.
export function lireTexte(texte, disciplines) {
  const items = [];
  let temps = null, dom = null, rub = "";
  const L = lignesDe(texte), titres = L.some((l) => l.startsWith(GRAS)) && L.some((l) => !l.startsWith(GRAS));
  for (const l0 of L) {
    const l = sansGras(l0);
    const tp = l.length <= 60 ? tempsDe(l) : null;
    const p = prefixe(l, disciplines);
    if (tp && !p && (tp.periode != null || tp.rel != null || /^(semaine|sem|periode|du|lundi|mardi|mercredi|jeudi|vendredi|\d)/.test(norm(l)))) { temps = tp; continue; }
    if (p) { dom = p.domaine; rub = rubriqueUtile(p.rubrique, p.domaine); if (p.reste) items.push({ domaine: dom, rubrique: rub, texte: p.reste, temps }); continue; }
    const d = l.length <= 50 ? domaineDe(l, disciplines) : null;
    if (d && !/[.!?]$/.test(l)) { dom = d; rub = rubriqueUtile(l, d); continue; }
    if (titres && l0.startsWith(GRAS) && l.length <= 80) { rub = l.replace(/\s*:$/, ""); continue; }
    items.push({ domaine: dom, rubrique: rub, texte: l, temps });
  }
  return items;
}

// HTML (collé, numérisation, .docx converti) → éléments. Les tableaux d'abord ; sinon le texte.
export function lireHTML(html, disciplines) {
  const { grilles, texte } = grillesDeHTML(html);
  const defaut = domaineDuTitre(texte, disciplines);
  const items = grilles.flatMap((g) => lireGrille(g, disciplines, defaut));
  // titre du document (au-dessus du tableau) : l'app y cherche le sous-domaine de maternelle
  const titreDoc = sansGras(texte).split(/\n/).map((x) => x.trim()).filter(Boolean).slice(0, 4).join(" · ");
  if (items.length) return items.map((i) => ({ ...i, titreDoc }));
  return lireDuTexte(texte, disciplines);
}
export function lireDuTexte(texte, disciplines) {
  const g = grilleDeTSV(texte);
  if (g) { const it = lireGrille(g, disciplines); if (it.length) return it; }
  return lireTexte(texte, disciplines);
}

// ---------- fichiers ----------
// .docx : archive zip lue avec DecompressionStream, document.xml converti en HTML simple (paragraphes et tableaux).
async function entreeZip(buf, nom) {
  const v = new DataView(buf), u8 = new Uint8Array(buf);
  let e = -1;
  for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 66000); i--) if (v.getUint32(i, true) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error("fichier .docx illisible");
  let p = v.getUint32(e + 16, true);
  const n = v.getUint16(e + 10, true), dec = new TextDecoder();
  for (let k = 0; k < n; k++) {
    const meth = v.getUint16(p + 10, true), taille = v.getUint32(p + 20, true), ln = v.getUint16(p + 28, true), lx = v.getUint16(p + 30, true), lc = v.getUint16(p + 32, true), off = v.getUint32(p + 42, true);
    const name = dec.decode(u8.subarray(p + 46, p + 46 + ln));
    if (name === nom) {
      const debut = off + 30 + v.getUint16(off + 26, true) + v.getUint16(off + 28, true);
      const data = u8.subarray(debut, debut + taille);
      if (meth === 0) return dec.decode(data);
      const s = new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
      return await new Response(s).text();
    }
    p += 46 + ln + lx + lc;
  }
  throw new Error("fichier .docx sans document");
}
const W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
function docxVersHTML(xml) {
  const d = new DOMParser().parseFromString(xml, "application/xml");
  const esc = (s) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
  const texteP = (p) => {
    let s = "";
    const walk = (n) => { for (const c of n.childNodes) {
      if (c.namespaceURI !== W) continue;
      if (c.localName === "t") s += c.textContent; else if (c.localName === "tab") s += " "; else if (c.localName === "br" || c.localName === "cr") s += "\n";
      else if (c.localName !== "tbl") walk(c);
    } };
    walk(p); return s;
  };
  const bloc = (n) => {
    let h = "";
    for (const c of n.childNodes) {
      if (c.namespaceURI !== W) continue;
      if (c.localName === "p") {
        // puces Word (numérotation) : niveau 0 « • », sous-niveaux « ◦ » ; paragraphe tout en gras : <b>
        const kid = (n, nom) => n && [...n.childNodes].find((x) => x.localName === nom && x.namespaceURI === W);
        const pPr = kid(c, "pPr"), style = kid(pPr, "pStyle")?.getAttributeNS(W, "val") || "";
        // puce directe (numPr) ou style de liste (« ListBullet2 », « Listepuces2 »)
        const sty = !kid(pPr, "numPr") && /list|liste|puce/i.test(style) && !/paragraph|paragraphe/i.test(style);
        const num = kid(pPr, "numPr") || sty, niv = sty ? +(style.match(/(\d)$/)?.[1] > 1) : +(kid(kid(pPr, "numPr"), "ilvl")?.getAttributeNS(W, "val") || 0);
        const oui = (n) => n && !/^(0|false|off)$/.test(n.getAttributeNS(W, "val") || "");
        const runs = [...c.getElementsByTagNameNS(W, "r")].filter((r) => [...r.childNodes].some((x) => x.localName === "t" && x.textContent.trim()));
        const gras = runs.length && runs.every((r) => oui(kid(kid(r, "rPr"), "b")));
        const t = esc(texteP(c)).replace(/\n/g, "<br>");
        h += `<p>${num ? (niv ? "◦ " : "• ") : ""}${gras ? `<b>${t}</b>` : t}</p>`;
      }
      else if (c.localName === "tbl") {
        // fusion verticale (vMerge) : la cellule de départ reçoit rowspan
        const rows = [...c.childNodes].filter((x) => x.localName === "tr").map((tr) => [...tr.childNodes].filter((x) => x.localName === "tc").map((tc) => {
          const pr = [...tc.childNodes].find((x) => x.localName === "tcPr");
          const span = pr && [...pr.childNodes].find((x) => x.localName === "gridSpan");
          const vm = pr && [...pr.childNodes].find((x) => x.localName === "vMerge");
          return { tc, cs: +(span?.getAttributeNS(W, "val") || 1), vm: vm ? (vm.getAttributeNS(W, "val") === "restart" ? "debut" : "suite") : null, rs: 1 };
        }));
        // colonnes de grille pour retrouver la cellule du dessus
        const pos = rows.map((l) => { let x = 0; return l.map((cell) => { const p0 = x; x += cell.cs; return p0; }); });
        rows.forEach((l, r) => l.forEach((cell, i) => {
          if (cell.vm !== "suite") return;
          for (let rr = r - 1; rr >= 0; rr--) { const j = pos[rr].indexOf(pos[r][i]); const up = rows[rr][j]; if (!up) break; if (up.vm !== "suite") { up.rs++; break; } }
        }));
        h += `<table>${rows.map((l) => `<tr>${l.filter((cell) => cell.vm !== "suite").map((cell) => `<td colspan="${cell.cs}" rowspan="${cell.rs}">${bloc(cell.tc)}</td>`).join("")}</tr>`).join("")}</table>`;
      } else if (c.localName === "sdt" || c.localName === "sdtContent" || c.localName === "body") h += bloc(c);
    }
    return h;
  };
  const body = d.getElementsByTagNameNS(W, "body")[0];
  return body ? bloc(body) : "";
}
// PDF avec du texte (pas une photo) : lignes reconstruites par position, une tabulation là où il y a un grand blanc.
async function pdfVersTexte(buf, chargerPdfjs) {
  const pdfjs = await chargerPdfjs();
  const doc = await pdfjs.getDocument({ data: new Uint8Array(buf) }).promise;
  const out = [];
  for (let n = 1; n <= Math.min(doc.numPages, 20); n++) {
    const page = await doc.getPage(n);
    const { items } = await page.getTextContent();
    const lignes = [];
    for (const it of items) {
      if (!it.str.trim()) continue;
      const y = it.transform[5], x = it.transform[4], h = Math.abs(it.transform[3]) || 10;
      let l = lignes.find((q) => Math.abs(q.y - y) < h * 0.5);
      if (!l) lignes.push((l = { y, h, morceaux: [] }));
      l.morceaux.push({ x, fin: x + it.width, s: it.str });
    }
    lignes.sort((a, b) => b.y - a.y);
    for (const l of lignes) {
      l.morceaux.sort((a, b) => a.x - b.x);
      let s = "", fin = null;
      for (const m of l.morceaux) { s += fin == null ? m.s : m.x - fin > l.h * 0.9 ? "\t" + m.s : (m.x - fin > l.h * 0.2 ? " " : "") + m.s; fin = m.fin; }
      out.push(s);
    }
  }
  return out.join("\n");
}
// Fichier → { html } ou { texte }. Les images passent par « Numériser » (OCR sur l'appareil), pas ici.
export async function lireFichier(file, { chargerPdfjs } = {}) {
  const nom = file.name.toLowerCase();
  if (nom.endsWith(".docx")) return { html: docxVersHTML(await entreeZip(await file.arrayBuffer(), "word/document.xml")) };
  if (nom.endsWith(".odt")) {
    const xml = await entreeZip(await file.arrayBuffer(), "content.xml");
    const html = xml.replace(/<table:table-cell[^>]*?table:number-columns-spanned="(\d+)"[^>]*>/g, '<td colspan="$1">').replace(/<table:table-cell[^>]*>/g, "<td>").replace(/<\/table:table-cell>/g, "</td>")
      .replace(/<table:table-row[^>]*>/g, "<tr>").replace(/<\/table:table-row>/g, "</tr>").replace(/<table:table [^>]*>/g, "<table>").replace(/<\/table:table>/g, "</table>")
      .replace(/<text:line-break\/>/g, "<br>").replace(/<text:(p|h)[^>]*>/g, "<p>").replace(/<\/text:(p|h)>/g, "</p>").replace(/<text:tab\/>/g, " ").replace(/<(?!\/?(td|tr|table|p|br)\b)[^>]+>/g, "");
    return { html };
  }
  if (nom.endsWith(".pdf") || file.type === "application/pdf") return { texte: await pdfVersTexte(await file.arrayBuffer(), chargerPdfjs) };
  if (/\.html?$/.test(nom)) return { html: await file.text() };
  if (nom.endsWith(".csv")) { const t = await file.text(); const sep = (t.split("\n")[0].match(/;/g) || []).length > (t.split("\n")[0].match(/,/g) || []).length ? ";" : ","; return { texte: t.split(/\r?\n/).map((l) => l.split(sep).join("\t")).join("\n") }; }
  if (/\.(txt|md|tsv)$/.test(nom) || file.type.startsWith("text/")) return { texte: await file.text() };
  throw new Error("format non reconnu");
}
