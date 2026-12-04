// Maths : Graphiques et tableaux (organisation et gestion de données), du CP au CM2.
// La maîtresse saisit des données de la classe (ou fait un sondage à main levée) : l'outil construit le tableau et le
// diagramme (barres, pictogramme, courbe, diagramme circulaire). Activités : Créer, Sondage, Construire, Lire.
// Les données restent sur l'appareil (localStorage « bagaschool-graphiques »), comme les autres données de la classe.
// Même format que les autres outils : { id, nom, icone, couleur, desc, mount(el, ctx) -> cleanup }.
import { niveauJeux, segNiveau, surNiveau, rang } from "./niveau.js";
import { picto } from "./pictos.js";

const CLE = "bagaschool-graphiques";
const COULEURS = ["#4d8ef0", "#ef6461", "#f5c542", "#4cbb6c", "#a77bdb", "#f59a4d", "#f799bd", "#8ad4f2", "#a8754f", "#7c8698"];
const ENCRE = "#3b3355";
const W = 820, H = 500; // repère du dessin (viewBox)

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const hasard = (n) => Math.floor(Math.random() * n);
const choix = (a) => a[hasard(a.length)];
const melange = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = hasard(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const des = (niv, min) => rang(niv) >= rang(min);
const nb = (v) => (Math.round(v * 100) / 100).toLocaleString("fr-FR");
const uid = () => Date.now().toString(36) + hasard(1e6).toString(36);
// « de élèves » → « d'élèves »
const de = (mot) => (/^[aeiouyéèêàâîôûh]/i.test(mot) ? `d'${mot}` : `de ${mot}`);

// =====================================================================
// 1. RÉGLAGES (à relire)
// =====================================================================
// Types de graphiques proposés à partir de quel niveau.
const TYPES = [
  { id: "barres", nom: "Diagramme en barres", ico: "chart-column", des: "CP" },
  { id: "pictos", nom: "Pictogramme", ico: "layout-grid", des: "CP" },
  { id: "courbe", nom: "Courbe", ico: "chart-line", des: "CM1" },
  { id: "circulaire", nom: "Diagramme circulaire", ico: "chart-pie", des: "CM1" },
];
// Exemples prêts à l'emploi (valeurs inventées, à remplacer par celles de la classe).
const EXEMPLES = [
  { titre: "Nos animaux de compagnie", unite: "élèves", type: "barres", lignes: [["Chat", 7], ["Chien", 9], ["Poisson", 3], ["Lapin", 2], ["Aucun", 5]] },
  { titre: "Notre fruit préféré", unite: "élèves", type: "pictos", lignes: [["Pomme", 6], ["Banane", 8], ["Fraise", 9], ["Orange", 3]] },
  { titre: "Comment venons-nous à l'école ?", unite: "élèves", type: "barres", lignes: [["À pied", 10], ["En voiture", 8], ["À vélo", 3], ["En bus", 4]] },
  { titre: "Le temps de la semaine", unite: "jours", type: "barres", lignes: [["Soleil", 2], ["Nuages", 1], ["Pluie", 2]] },
  { titre: "Températures de la semaine", unite: "degrés", type: "courbe", niv: "CM1", lignes: [["Lundi", 8], ["Mardi", 10], ["Mercredi", 9], ["Jeudi", 12], ["Vendredi", 14]] },
  { titre: "Livres empruntés à la BCD", unite: "livres", type: "barres", niv: "CE2", lignes: [["Albums", 21], ["BD", 52], ["Romans", 34], ["Documentaires", 18], ["Poésie", 6]] },
  { titre: "Les sports pratiqués dans la classe", unite: "élèves", type: "circulaire", niv: "CM1", lignes: [["Football", 8], ["Danse", 5], ["Natation", 4], ["Judo", 3], ["Aucun", 4]] },
];
// Pictogramme : valeur d'un symbole proposée par niveau.
const UNITES_PICTO = { CP: [1], CE1: [1, 2], CE2: [1, 2, 5], CM1: [1, 2, 5, 10], CM2: [1, 2, 5, 10] };

// =====================================================================
// 2. CALCULS (sans affichage, testables)
// =====================================================================
// Graduation « ronde » : 1, 2, 5, 10, 20, 50… pour avoir 5 à 10 graduations.
function graduation(min, max) {
  const etendue = Math.max(1, max - min);
  for (const p of [1, 10, 100, 1000, 10000]) for (const m of [1, 2, 5]) { const pas = m * p; if (etendue / pas <= 10) return pas; }
  return 10000;
}
// Bornes de l'axe : de 0 (ou en dessous si valeurs négatives) jusqu'à la graduation au-dessus du maximum.
function bornes(vals, pasImpose = 0) {
  const mx = Math.max(0, ...vals), mn = Math.min(0, ...vals);
  const pas = pasImpose || graduation(mn, mx || 1);
  // une graduation de plus au-dessus du maximum : la valeur écrite au-dessus de la plus haute barre reste lisible
  return { pas, bas: Math.floor(mn / pas) * pas, haut: Math.max(pas, Math.ceil(mx / pas) * pas + (mx % pas === 0 ? pas : 0)) };
}
// Questions de lecture, du plus simple (lire une valeur) au plus difficile (écart, total).
function questions(d, niv) {
  const L = d.lignes.filter((l) => l.n.trim()), u = d.unite?.trim() || "élèves", out = [];
  if (L.length < 2) return out;
  const vals = L.map((l) => l.v);
  const numeriques = (bon) => { const s = new Set([bon]); for (const x of melange([bon + 1, bon - 1, bon + 2, bon - 2, ...vals, bon + 10, bon - 10])) if (s.size < 4 && x >= Math.min(0, ...vals) && !s.has(x)) s.add(x); return melange([...s]).map(nb); };
  for (const l of L) out.push({ q: `Combien ${de(u)} pour « ${l.n} » ?`, rep: nb(l.v), choix: numeriques(l.v), niv: "CP" });
  const mx = Math.max(...vals), mn = Math.min(...vals);
  if (vals.filter((v) => v === mx).length === 1) out.push({ q: `Où y a-t-il le plus ${de(u)} ?`, rep: L.find((l) => l.v === mx).n, choix: melange(L.map((l) => l.n)).slice(0, 4), niv: "CP" });
  if (vals.filter((v) => v === mn).length === 1) out.push({ q: `Où y a-t-il le moins ${de(u)} ?`, rep: L.find((l) => l.v === mn).n, choix: melange(L.map((l) => l.n)).slice(0, 4), niv: "CP" });
  for (let i = 0; i < 4; i++) { const [a, b] = melange(L); if (a.v > b.v) out.push({ q: `Combien ${de(u)} de plus pour « ${a.n} » que pour « ${b.n} » ?`, rep: nb(a.v - b.v), choix: numeriques(a.v - b.v), niv: "CE1" }); }
  const tot = vals.reduce((s, v) => s + v, 0);
  if (vals.every((v) => v >= 0)) out.push({ q: `Combien ${de(u)} en tout ?`, rep: nb(tot), choix: numeriques(tot), niv: "CE1" });
  // une bonne réponse qui ne serait pas dans les choix (catégories > 4)
  for (const q of out) if (!q.choix.includes(q.rep)) q.choix[hasard(q.choix.length)] = q.rep;
  return out.filter((q) => des(niv, q.niv));
}
const jeuDepuis = (ex) => ({ id: uid(), titre: ex.titre, unite: ex.unite, type: ex.type, lignes: ex.lignes.map(([n, v]) => ({ n, v })) });

// =====================================================================
// 3. DESSIN DES GRAPHIQUES
// =====================================================================
// Libellé sur deux lignes au plus (coupé à l'espace le plus proche du milieu).
function libelle(t, x, y, cls = "gr-lib") {
  t = String(t); if (t.length <= 10 || !t.includes(" ")) return `<text x="${x}" y="${y}" class="${cls}">${esc(t)}</text>`;
  const m = t.length / 2; let k = -1; for (let i = 0; i < t.length; i++) if (t[i] === " " && (k < 0 || Math.abs(i - m) < Math.abs(k - m))) k = i;
  return `<text x="${x}" y="${y}" class="${cls}"><tspan x="${x}">${esc(t.slice(0, k))}</tspan><tspan x="${x}" dy="1.1em">${esc(t.slice(k + 1))}</tspan></text>`;
}
const coul = (i) => COULEURS[i % COULEURS.length];
// Mélange d'une couleur avec du blanc (t > 0) ou du noir (t < 0), calculé ici : pas de color-mix() dans les attributs SVG.
const teinte = (hex, t) => { const n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255].map((x) => Math.round(t > 0 ? x + (255 - x) * t : x * (1 + t))); return "#" + c.map((x) => x.toString(16).padStart(2, "0")).join(""); };
const bord = (i) => teinte(coul(i), -0.3);
const DEFS = `<defs>${COULEURS.map((c, i) => `<linearGradient id="grC${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${teinte(c, 0.22)}"/><stop offset="1" stop-color="${c}"/></linearGradient>`).join("")}</defs>`;
const grad = (i) => `url(#grC${i % COULEURS.length})`;

// Repère commun (barres, courbe) : axes, graduations, quadrillage horizontal, titre de l'axe.
function repere(d, b, n) {
  const g = { x0: 86, x1: W - 24, y0: 52, y1: H - 78 };
  g.y = (v) => g.y1 - ((v - b.bas) / (b.haut - b.bas)) * (g.y1 - g.y0);
  g.colW = (g.x1 - g.x0) / Math.max(1, n);
  g.cx = (i) => g.x0 + g.colW * (i + 0.5);
  let h = "";
  for (let v = b.bas; v <= b.haut + 1e-9; v += b.pas) h += `<line x1="${g.x0}" y1="${g.y(v)}" x2="${g.x1}" y2="${g.y(v)}" class="gr-grille${v === 0 ? " zero" : ""}"/><text x="${g.x0 - 12}" y="${g.y(v) + 7}" class="gr-grad">${nb(v)}</text>`;
  h += `<line x1="${g.x0}" y1="${g.y0 - 16}" x2="${g.x0}" y2="${g.y1}" class="gr-axe"/><line x1="${g.x0}" y1="${g.y(Math.max(0, b.bas))}" x2="${g.x1 + 8}" y2="${g.y(Math.max(0, b.bas))}" class="gr-axe"/>`;
  h += `<text x="${g.x0 - 6}" y="${g.y0 - 26}" class="gr-unite">${esc(d.unite || "")}</text>`;
  return { g, h };
}
// opts : { vals (valeurs affichées, par défaut celles des données), valeurs (étiquettes), poignees (construire), avant (valeurs
// précédentes, pour faire pousser les barres), verif ([true/false] par ligne), cible (fantômes de la solution), unitePicto }
function graphique(d, opts = {}) {
  const L = d.lignes, vals = opts.vals ?? L.map((l) => l.v), n = L.length;
  if (!n) return `<svg class="gr-svg" viewBox="0 0 ${W} ${H}" style="--r:${W / H}"></svg>`;
  const ref = opts.poignees ? L.map((l) => l.v) : [...L.map((l) => l.v), ...vals]; // construire : l'axe ne bouge pas pendant qu'on fait glisser
  let h = "";
  if (d.type === "circulaire") h = circulaire(d, vals, opts);
  else if (d.type === "pictos") h = pictogramme(d, vals, opts);
  else {
    const b = bornes(ref, opts.pas), { g, h: rep } = repere(d, b, n);
    h += rep;
    if (d.type === "courbe") {
      const pts = vals.map((v, i) => [g.cx(i), g.y(v)]);
      if (!opts.poignees || vals.some((v) => v !== null)) h += `<polyline points="${pts.map((p) => p.join(",")).join(" ")}" class="gr-ligne"/>`;
      pts.forEach(([x, y], i) => {
        if (opts.cible) h += `<circle cx="${x}" cy="${g.y(opts.cible[i])}" r="11" class="gr-fantome-pt"/>`;
        const etat = opts.verif ? (opts.verif[i] ? " ok" : " ko") : "";
        h += `<circle cx="${x}" cy="${y}" r="${opts.poignees ? 13 : 10}" fill="${coul(0)}" class="gr-point${etat}${opts.poignees ? " gr-poignee" : ""}" data-i="${i}"/>`;
        if (opts.valeurs) h += `<text x="${x}" y="${y - 20}" class="gr-val">${nb(vals[i])}</text>`;
      });
    } else {
      const bw = Math.min(110, g.colW * 0.62);
      vals.forEach((v, i) => {
        const x = g.cx(i) - bw / 2, y = g.y(Math.max(0, v)), y0 = g.y(Math.min(0, v)), hh = Math.max(0, y0 - y);
        if (opts.cible) { const yc = g.y(Math.max(0, opts.cible[i])); h += `<rect x="${x - 4}" y="${yc}" width="${bw + 8}" height="${Math.max(0, g.y(0) - yc)}" rx="10" class="gr-fantome"/>`; }
        const etat = opts.verif ? (opts.verif[i] ? " ok" : " ko") : "";
        const avant = opts.avant?.[i], pousse = avant != null && avant !== v && v > 0 ? ` gr-pousse" style="--de:${Math.max(0, Math.min(1, (Math.max(0, avant)) / v)).toFixed(3)}` : "";
        h += `<g class="gr-barre${etat}${pousse}" data-i="${i}"><rect x="${x}" y="${y}" width="${bw}" height="${hh}" rx="9" fill="${grad(i)}" stroke="${bord(i)}" stroke-width="1.5"/>${hh > 16 ? `<rect x="${x + 7}" y="${y + 6}" width="${Math.min(14, bw / 5)}" height="${Math.max(0, hh - 14)}" rx="6" fill="#fff" opacity=".28"/>` : ""}</g>`;
        if (opts.poignees) h += `<g class="gr-poignee" data-i="${i}"><rect x="${x - 6}" y="${y - 14}" width="${bw + 12}" height="28" rx="14" class="gr-poignee-fond"/><path d="M${g.cx(i) - 12},${y + 4} l12,-9 l12,9" class="gr-poignee-fl"/></g>`;
        if (opts.valeurs || opts.poignees) h += `<text x="${g.cx(i)}" y="${y - (opts.poignees ? 22 : 10)}" class="gr-val">${nb(v)}</text>`;
      });
    }
    L.forEach((l, i) => { h += libelle(l.n, g.cx(i), H - 46); });
    if (opts.zone) h += `<rect x="${g.x0}" y="${g.y0 - 30}" width="${g.x1 - g.x0}" height="${g.y1 - g.y0 + 30}" fill="transparent" class="gr-zone"/>`;
    opts.geo?.(g, b);
  }
  return `<svg class="gr-svg" viewBox="0 0 ${W} ${H}" style="--r:${W / H}" role="img" aria-label="${esc(d.titre || "Graphique")}" ${opts.inter ? `data-inter="${opts.inter}"` : ""}>${DEFS}${h}</svg>`;
}
// Pictogramme : une ligne par catégorie, un symbole par « unitePicto ».
function pictogramme(d, vals, opts) {
  const u = opts.unitePicto || 1, L = d.lignes, n = L.length;
  const max = Math.max(1, ...vals.map((v) => Math.ceil(Math.max(0, v) / u)), ...(opts.cible || []).map((v) => Math.ceil(v / u)));
  const x0 = 190, haut = Math.min(78, (H - 110) / n), taille = Math.min(haut - 12, (W - x0 - (opts.valeurs ? 80 : 30)) / Math.max(max, 6) - 6), pasX = taille + 6;
  let h = "";
  L.forEach((l, i) => {
    const y = 26 + i * haut, cy = y + haut / 2;
    h += `<rect x="12" y="${y + 3}" width="${W - 24}" height="${haut - 6}" rx="14" class="gr-picto-ligne${i % 2 ? " b" : ""}${opts.verif ? (opts.verif[i] ? " ok" : " ko") : ""}" data-i="${i}"/>`;
    h += libelle(l.n, 100, cy + 7, "gr-lib gr-lib-g");
    const v = Math.max(0, vals[i]), entiers = Math.floor(v / u), reste = (v - entiers * u) / u;
    if (opts.cible) for (let k = 0; k < Math.ceil(opts.cible[i] / u); k++) h += `<rect x="${x0 + k * pasX}" y="${cy - taille / 2}" width="${taille}" height="${taille}" rx="${taille / 4}" class="gr-fantome"/>`;
    for (let k = 0; k < entiers + (reste > 0 ? 1 : 0); k++) {
      const part = k < entiers ? 1 : reste, x = x0 + k * pasX, yy = cy - taille / 2;
      h += `<g class="gr-symbole" data-i="${i}" data-k="${k}"><clipPath id="grClip${i}_${k}"><rect x="${x}" y="${yy}" width="${taille * part}" height="${taille}"/></clipPath><g clip-path="url(#grClip${i}_${k})"><rect x="${x}" y="${yy}" width="${taille}" height="${taille}" rx="${taille / 4}" fill="${grad(i)}" stroke="${bord(i)}" stroke-width="1.5"/><circle cx="${x + taille / 2}" cy="${yy + taille / 2}" r="${taille * 0.2}" fill="#fff" opacity=".55"/></g>${part < 1 ? `<rect x="${x}" y="${yy}" width="${taille}" height="${taille}" rx="${taille / 4}" fill="none" stroke="#c9c1dd" stroke-dasharray="4 4"/>` : ""}</g>`;
    }
    if (opts.valeurs) h += `<text x="${W - 30}" y="${cy + 8}" class="gr-val gr-val-d">${nb(vals[i])}</text>`;
  });
  const yl = 26 + n * haut + 30, t = 30;
  h += `<rect x="${x0}" y="${yl - t + 6}" width="${t}" height="${t}" rx="8" fill="${grad(0)}"/><text x="${x0 + t + 12}" y="${yl + 2}" class="gr-legende">= ${u} ${esc(u > 1 ? d.unite || "" : (d.unite || "").replace(/s$/, ""))}</text>`;
  return h;
}
// Diagramme circulaire : parts proportionnelles, légende avec les valeurs et les pourcentages.
function circulaire(d, vals, opts) {
  const tot = vals.reduce((s, v) => s + Math.max(0, v), 0), cx = 250, cy = H / 2 + 6, r = 190;
  let h = "", a = -Math.PI / 2;
  if (!tot) return `<circle cx="${cx}" cy="${cy}" r="${r}" class="gr-fantome"/>`;
  vals.forEach((v, i) => {
    const part = Math.max(0, v) / tot; if (!part) return;
    const b = a + part * 2 * Math.PI, grand = part > 0.5 ? 1 : 0;
    const p = (t) => `${(cx + r * Math.cos(t)).toFixed(1)},${(cy + r * Math.sin(t)).toFixed(1)}`;
    h += part >= 0.9999 ? `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${coul(i)}" class="gr-part"/>` : `<path d="M${cx},${cy} L${p(a)} A${r},${r} 0 ${grand} 1 ${p(b)} Z" fill="${coul(i)}" class="gr-part"/>`;
    const m = (a + b) / 2;
    if (part > 0.06) h += `<text x="${cx + r * 0.62 * Math.cos(m)}" y="${cy + r * 0.62 * Math.sin(m) + 8}" class="gr-part-txt">${Math.round(part * 100)} %</text>`;
    a = b;
  });
  h += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#grReflet)" pointer-events="none"/><defs><radialGradient id="grReflet" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>`;
  const n = d.lignes.length, pas = Math.min(56, (H - 60) / n);
  d.lignes.forEach((l, i) => {
    const y = H / 2 - (n * pas) / 2 + i * pas + pas / 2;
    h += `<rect x="490" y="${y - 15}" width="30" height="30" rx="8" fill="${coul(i)}"/><text x="532" y="${y + 8}" class="gr-legende">${esc(l.n)}${opts.valeurs ? ` : ${nb(vals[i])}` : ""}</text>`;
  });
  return h;
}
// Tableau à deux lignes (catégories / valeurs), comme dans le cahier.
const tableauHTML = (d, cacher = false) => `<div class="gr-tab-box"><table class="gr-tab"><tr><th>${esc(d.titreCol || "")}</th>${d.lignes.map((l) => `<td>${esc(l.n)}</td>`).join("")}</tr><tr><th>${esc(d.unite ? d.unite[0].toUpperCase() + d.unite.slice(1) : "Nombre")}</th>${d.lignes.map((l) => `<td class="gr-tab-v">${cacher ? "" : nb(l.v)}</td>`).join("")}</tr></table></div>`;

// =====================================================================
// 4. L'OUTIL
// =====================================================================
const MODES = [["creer", "table", "Créer"], ["sondage", "vote", "Sondage"], ["construire", "pencil", "Construire"], ["lire", "eye", "Lire"]];
const lire = () => { try { const s = JSON.parse(localStorage.getItem(CLE)); if (s && Array.isArray(s.jeux)) return s; } catch {} return null; };

function graphiques(el, ctx) {
  let niv = niveauJeux();
  let st = lire() || { jeux: [jeuDepuis(EXEMPLES[0])], actif: null, mode: "creer" };
  if (!st.jeux.length) st.jeux.push(jeuDepuis(EXEMPLES[0]));
  if (!st.jeux.some((j) => j.id === st.actif)) st.actif = st.jeux[0].id;
  let mode = MODES.some((m) => m[0] === st.mode) ? st.mode : "creer";
  let valeurs = true, unitePicto = 1, pasImpose = 0;
  let avant = null; // valeurs avant le dernier changement (barres qui poussent)
  let cons = null; // construire : { vals, verif, sol }
  let lec = null; // lire : { liste, i, rep, score, total }
  let drag = null;
  const jeu = () => st.jeux.find((j) => j.id === st.actif);
  const sauver = () => { try { localStorage.setItem(CLE, JSON.stringify({ ...st, mode })); } catch {} };
  const typesNiv = () => TYPES.filter((t) => des(niv, t.des));
  const typeEff = () => { const d = jeu(); return typesNiv().some((t) => t.id === d.type) ? d.type : "barres"; };
  const dEff = () => ({ ...jeu(), type: typeEff() });
  const unitesPicto = () => UNITES_PICTO[niv];

  const nouveauCons = () => { const d = jeu(); cons = { vals: d.lignes.map(() => 0), verif: null, sol: false }; };
  const nouvelleLec = () => { lec = { liste: melange(questions(jeu(), niv)), i: 0, rep: null, score: lec?.score ?? 0, total: lec?.total ?? 0 }; };
  const preparer = () => { avant = null; if (mode === "construire") nouveauCons(); if (mode === "lire") { lec = null; nouvelleLec(); } };

  // ---------- éléments communs ----------
  const choixJeu = () => {
    const ex = EXEMPLES.filter((e) => !e.niv || des(niv, e.niv));
    return `<select data-sel="jeu" aria-label="Données"><optgroup label="Mes données">${st.jeux.map((j) => `<option value="${j.id}" ${j.id === st.actif ? "selected" : ""}>${esc(j.titre || "Sans titre")}</option>`).join("")}</optgroup>
      <optgroup label="Ajouter un exemple">${ex.map((e) => `<option value="ex:${EXEMPLES.indexOf(e)}">${esc(e.titre)}</option>`).join("")}</optgroup></select>`;
  };
  const choixType = () => `<div class="seg" role="group" aria-label="Type de graphique">${typesNiv().map((t) => `<button data-type="${t.id}" class="${typeEff() === t.id ? "on" : ""}" title="${t.nom}">${picto(t.ico)} <span class="gr-type-nom">${t.nom}</span></button>`).join("")}</div>`;
  const choixUnitePicto = () => (typeEff() === "pictos" && unitesPicto().length > 1 ? `<label class="gr-mini">1 symbole = <select data-sel="upicto">${unitesPicto().map((u) => `<option value="${u}" ${u === unitePicto ? "selected" : ""}>${u}</option>`).join("")}</select></label>` : "");
  const choixPas = () => (["barres", "courbe"].includes(typeEff()) ? `<label class="gr-mini">Graduation <select data-sel="pas"><option value="0">auto</option>${[1, 2, 5, 10, 20, 50, 100].map((p) => `<option value="${p}" ${p === pasImpose ? "selected" : ""}>de ${p} en ${p}</option>`).join("")}</select></label>` : "");
  const titre = (d) => `<h3 class="gr-titre">${esc(d.titre || "")}</h3>`;
  const opts = (x = {}) => ({ valeurs, unitePicto, pas: pasImpose, ...x });

  // ---------- vues ----------
  const vueCreer = () => {
    const d = jeu();
    const lignes = d.lignes.map((l, i) => `<div class="gr-ligne-ed" data-i="${i}"><span class="gr-pastille" style="--c:${coul(i)}"></span>
      <input data-champ="n" data-i="${i}" value="${esc(l.n)}" placeholder="Catégorie" maxlength="24" aria-label="Catégorie ${i + 1}">
      <span class="stepper gr-stepper"><button data-moins="${i}" aria-label="Moins">−</button><input data-champ="v" data-i="${i}" type="number" inputmode="decimal" step="any" value="${l.v}" aria-label="Valeur ${i + 1}"><button data-plus="${i}" aria-label="Plus">+</button></span>
      <button class="gr-suppr" data-suppr="${i}" aria-label="Retirer la ligne" title="Retirer la ligne">${picto("x")}</button></div>`).join("");
    return `<div class="gr-corps"><div class="gr-cote gr-editeur">
        <label class="gr-champ">Titre <input data-champ="titre" value="${esc(d.titre)}" maxlength="60"></label>
        <label class="gr-champ">On compte des… <input data-champ="unite" value="${esc(d.unite)}" maxlength="24" placeholder="élèves"></label>
        <div class="gr-lignes">${lignes}</div>
        <div class="tool-top"><button class="pill" data-act="ajouter" ${d.lignes.length >= 10 ? "disabled" : ""}>${picto("plus")} Ajouter une ligne</button></div>
        <div class="tool-top"><span class="colle"><button class="pill" data-act="nouveau">${picto("file-text")} Nouveau tableau</button><button class="pill" data-act="supprimer">${picto("trash-2")} Supprimer</button></span></div>
      </div>
      <div class="gr-vue">${titre(d)}${graphique(dEff(), opts({ avant }))}${tableauHTML(d)}</div></div>`;
  };
  const vueSondage = () => {
    const d = jeu(), tot = d.lignes.reduce((s, l) => s + (+l.v || 0), 0), eleves = ctx?.eleves?.length || 0;
    return `<div class="gr-corps"><div class="gr-vue">${titre(d)}${graphique(dEff(), opts({ avant }))}</div>
      <div class="gr-cote gr-votes">${d.lignes.map((l, i) => `<div class="gr-vote"><button class="gr-vote-b" data-vote="${i}" style="--c:${coul(i)}"><span>${esc(l.n)}</span><b>${nb(l.v)}</b></button><button class="gr-vote-m" data-moins="${i}" aria-label="Retirer une voix pour ${esc(l.n)}">−</button></div>`).join("")}
        <p class="gr-total">Total : <b>${nb(tot)}</b>${eleves ? ` <span class="muted">sur ${eleves} élèves</span>` : ""}</p>
        <div class="tool-top"><button class="pill" data-act="zero">${picto("rotate-ccw")} Tout remettre à zéro</button></div></div></div>`;
  };
  const vueConstruire = () => {
    const d = dEff();
    if (d.type === "circulaire") return `<div class="gr-vue"><p class="geo-msg">Le diagramme circulaire ne se construit pas ici : choisis le diagramme en barres, le pictogramme ou la courbe.</p></div>`;
    const ok = cons.verif && cons.verif.every(Boolean);
    const consigne = d.type === "pictos" ? `Touche une ligne pour ajouter un symbole (1 symbole = ${unitePicto}), touche le dernier symbole pour l'enlever.` : d.type === "courbe" ? "Fais glisser chaque point à la bonne hauteur." : "Fais glisser le haut de chaque barre jusqu'à la bonne valeur.";
    return `<div class="gr-vue gr-vue-large">${titre(d)}${tableauHTML(d)}<p class="geo-q gr-consigne">${consigne}</p>
      ${graphique(d, opts({ vals: cons.vals, poignees: d.type !== "pictos", valeurs: d.type === "pictos" ? false : true, verif: cons.verif, cible: cons.sol ? d.lignes.map((l) => l.v) : null, inter: "cons", zone: d.type !== "pictos" }))}
      <div class="tool-top"><span class="colle"><button class="pill" data-act="verifier">${picto("check")} Vérifier</button><button class="pill ${cons.sol ? "on" : ""}" data-act="solution">${picto("lightbulb")} Solution</button><button class="pill" data-act="recommencer">${picto("rotate-ccw")} Recommencer</button></span></div>
      <div class="geo-msg">${cons.verif ? (ok ? `<span class="banner ok">Bravo, le graphique est juste !</span>` : `<span class="banner ko">${cons.verif.filter((x) => !x).length} erreur${cons.verif.filter((x) => !x).length > 1 ? "s" : ""} (en rouge)</span>`) : ""}</div></div>`;
  };
  const vueLire = () => {
    const d = dEff(), q = lec.liste[lec.i];
    const panneau = !q ? `<p class="geo-msg">Il faut au moins deux lignes avec un nom pour poser des questions.</p>`
      : `<p class="geo-q gr-question">${esc(q.q)}</p>
        <div class="gr-choix">${q.choix.map((c) => `<button class="geo-tb gr-choix-b ${lec.rep ? (c === q.rep ? "good" : c === lec.rep ? "bad" : "") : ""}" data-rep="${esc(c)}" ${lec.rep ? "disabled" : ""}>${esc(c)}</button>`).join("")}</div>
        <div class="geo-msg">${lec.rep ? (lec.rep === q.rep ? `<span class="banner ok">Oui, c'est ${esc(q.rep)} !</span>` : `<span class="banner ko">Non, c'est ${esc(q.rep)}.</span>`) : ""}</div>
        ${lec.rep ? `<button class="pill primaire" data-act="suivante">${picto("arrow-right")} Question suivante</button>` : ""}`;
    return `<div class="gr-corps"><div class="gr-vue">${titre(d)}${graphique(d, opts({ valeurs: false }))}</div>
      <div class="gr-cote gr-lire">${lec.total ? `<span class="gr-score"><b>${lec.score}</b> / ${lec.total}</span>` : ""}${panneau}</div></div>`;
  };
  const render = () => {
    const haut = `<div class="tool-top">${segNiveau(niv)}<div class="seg" role="group" aria-label="Activité">${MODES.map(([k, p, t]) => `<button data-mode="${k}" class="${mode === k ? "on" : ""}">${picto(p)} ${t}</button>`).join("")}</div></div>
      <div class="tool-top">${choixJeu()}${choixType()}${choixUnitePicto()}${choixPas()}${mode === "creer" || mode === "sondage" ? `<button class="pill ${valeurs ? "on" : ""}" data-act="valeurs">${picto("hash")} Valeurs</button>` : ""}${ctx?.imprimerDocument ? `<button class="pill" data-act="imprimer">${picto("printer")} Imprimer</button>` : ""}</div>`;
    const corps = mode === "creer" ? vueCreer() : mode === "sondage" ? vueSondage() : mode === "construire" ? vueConstruire() : vueLire();
    el.innerHTML = `<div class="gr gr-${mode}">${haut}${corps}</div>`;
    avant = null;
  };
  // Mise à jour du graphique seul (saisie dans le tableau : le champ garde le focus).
  const majVue = () => {
    const v = el.querySelector(".gr-vue"); if (!v) return render();
    const d = jeu();
    v.innerHTML = titre(d) + graphique(dEff(), opts({ avant })) + (mode === "creer" ? tableauHTML(d) : "");
    avant = null;
  };

  // ---------- construire : glisser les barres ou les points ----------
  const geoCons = () => { let geo = null; graphique(dEff(), opts({ vals: cons.vals, poignees: true, geo: (g, b) => { geo = { g, b }; } })); return geo; };
  const valeurA = (svg, e, geo) => {
    const m = svg.getScreenCTM(); if (!m) return 0;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    const { g, b } = geo, v = b.bas + ((g.y1 - p.y) / (g.y1 - g.y0)) * (b.haut - b.bas);
    return Math.max(b.bas, Math.min(b.haut, Math.round(v)));
  };
  const colonneA = (svg, e, geo) => { const m = svg.getScreenCTM(); const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()); const i = Math.floor((p.x - geo.g.x0) / geo.g.colW); return i >= 0 && i < cons.vals.length ? i : -1; };
  const majCons = () => {
    const svg = el.querySelector("svg[data-inter=cons]"); if (!svg) return;
    const d = dEff();
    svg.outerHTML = graphique(d, opts({ vals: cons.vals, poignees: d.type !== "pictos", valeurs: d.type !== "pictos", verif: cons.verif, cible: cons.sol ? d.lignes.map((l) => l.v) : null, inter: "cons", zone: d.type !== "pictos" }));
    const m = el.querySelector(".gr-construire .geo-msg"); if (m && !cons.verif) m.innerHTML = "";
  };
  el.onpointerdown = (e) => {
    const svg = e.target.closest("svg[data-inter=cons]"); if (!svg || mode !== "construire") return;
    const d = dEff(); e.preventDefault();
    if (d.type === "pictos") {
      const ligne = e.target.closest("[data-i]"); if (!ligne) return;
      const i = +ligne.dataset.i, sym = e.target.closest(".gr-symbole");
      const n = Math.ceil(cons.vals[i] / unitePicto);
      if (sym && +sym.dataset.k === n - 1) cons.vals[i] = Math.max(0, (n - 1) * unitePicto); else cons.vals[i] = Math.min(unitePicto * 20, cons.vals[i] + unitePicto);
      cons.verif = null; majCons(); return;
    }
    const geo = geoCons(), i = colonneA(svg, e, geo); if (i < 0) return;
    try { svg.setPointerCapture(e.pointerId); } catch {}
    drag = { i, geo };
    cons.vals[i] = valeurA(svg, e, geo); cons.verif = null; majCons();
  };
  el.onpointermove = (e) => {
    if (!drag) return;
    const svg = el.querySelector("svg[data-inter=cons]"); if (!svg) return;
    const v = valeurA(svg, e, drag.geo); if (v === cons.vals[drag.i]) return;
    cons.vals[drag.i] = v; majCons();
  };
  el.onpointerup = el.onpointercancel = () => { drag = null; };

  // ---------- impression ----------
  const imprimer = () => {
    const d = dEff(), qs = questions(jeu(), niv).slice(0, 4);
    const vide = d.type === "circulaire" ? null : graphique(d, { vals: d.lignes.map(() => 0), unitePicto, pas: pasImpose, valeurs: false });
    ctx.imprimerDocument({
      kind: "graphique", titre: "Imprimer le graphique", doc: d.titre || "Graphique", sous: "", sens: true, force: { o: "portrait" },
      defauts: { nom: true, tableau: true, graphique: true, vide: false, questions: false },
      champs: [{ t: "bascules", label: "Afficher", items: [["nom", "Ligne prénom et date"], ["tableau", "Le tableau"], ["graphique", "Le graphique"], ...(vide ? [["vide", "Un graphique vide à compléter"]] : []), ["questions", "Des questions de lecture"]] }],
      classe: "ep-gr",
      blocs: (c) => [c.nom && `<p class="ep-nom"><span>Prénom :</span><span>Date :</span></p>`,
        c.tableau && tableauHTML(d),
        c.graphique && `<div class="gr-pr">${graphique(d, { valeurs: false, unitePicto, pas: pasImpose })}</div>`,
        c.vide && vide && `<p class="gr-pr-q">Complète le graphique avec les nombres du tableau.</p><div class="gr-pr">${vide}</div>`,
        c.questions && qs.length && `<ol class="gr-pr-qs">${qs.map((q) => `<li>${esc(q.q)}<span class="gr-pr-rep"></span></li>`).join("")}</ol>`],
    });
  };

  // ---------- boutons et champs ----------
  const changerValeur = (i, v) => { const d = jeu(); avant = d.lignes.map((l) => l.v); d.lignes[i].v = Math.max(d.type === "courbe" ? -999 : 0, Math.round((v + Number.EPSILON) * 100) / 100); sauver(); };
  el.onclick = (e) => {
    if (surNiveau(e, (n) => { niv = n; if (!unitesPicto().includes(unitePicto)) unitePicto = 1; preparer(); render(); })) return;
    const t = e.target.closest("button"); if (!t || t.disabled) return;
    const d = t.dataset, j = jeu();
    if (d.mode) { if (d.mode === mode) return; mode = d.mode; sauver(); preparer(); }
    else if (d.type) { j.type = d.type; sauver(); if (mode === "construire") nouveauCons(); }
    else if (d.plus != null) { changerValeur(+d.plus, (+j.lignes[+d.plus].v || 0) + 1); }
    else if (d.moins != null) { changerValeur(+d.moins, (+j.lignes[+d.moins].v || 0) - 1); }
    else if (d.vote != null) { changerValeur(+d.vote, (+j.lignes[+d.vote].v || 0) + 1); }
    else if (d.suppr != null) { j.lignes.splice(+d.suppr, 1); sauver(); }
    else if (d.rep != null) { const q = lec.liste[lec.i]; if (lec.rep) return; lec.rep = d.rep; lec.total++; if (d.rep === q.rep) lec.score++; }
    else if (d.act === "ajouter") { if (j.lignes.length < 10) j.lignes.push({ n: "", v: 0 }); sauver(); render(); el.querySelector(`.gr-ligne-ed:last-child input`)?.focus(); return; }
    else if (d.act === "nouveau") { const n = { id: uid(), titre: "Mon tableau", unite: "élèves", type: "barres", lignes: [{ n: "", v: 0 }, { n: "", v: 0 }, { n: "", v: 0 }] }; st.jeux.push(n); st.actif = n.id; sauver(); preparer(); render(); el.querySelector(".gr-ligne-ed input")?.focus(); return; }
    else if (d.act === "supprimer") {
      if (!confirm(`Supprimer « ${j.titre || "ce tableau"} » de cet appareil ?`)) return;
      st.jeux = st.jeux.filter((x) => x.id !== j.id); if (!st.jeux.length) st.jeux.push(jeuDepuis(EXEMPLES[0])); st.actif = st.jeux[0].id; sauver(); preparer();
    }
    else if (d.act === "zero") { if (!j.lignes.some((l) => l.v)) return; if (!confirm("Remettre toutes les valeurs à zéro ?")) return; j.lignes.forEach((l) => { l.v = 0; }); sauver(); }
    else if (d.act === "valeurs") valeurs = !valeurs;
    else if (d.act === "verifier") { const L = jeu().lignes; cons.verif = cons.vals.map((v, i) => Math.abs(v - L[i].v) < 1e-9); cons.sol = false; }
    else if (d.act === "solution") cons.sol = !cons.sol;
    else if (d.act === "recommencer") nouveauCons();
    else if (d.act === "suivante") { lec.i++; lec.rep = null; if (lec.i >= lec.liste.length) nouvelleLec(); }
    else if (d.act === "imprimer") { imprimer(); return; }
    else return;
    render();
  };
  el.oninput = (e) => {
    const c = e.target.dataset?.champ; if (!c) return;
    const j = jeu();
    if (c === "titre") j.titre = e.target.value;
    else if (c === "unite") j.unite = e.target.value;
    else if (c === "n") j.lignes[+e.target.dataset.i].n = e.target.value;
    else if (c === "v") { const v = parseFloat(e.target.value.replace(",", ".")); if (Number.isNaN(v)) return; avant = j.lignes.map((l) => l.v); j.lignes[+e.target.dataset.i].v = Math.max(j.type === "courbe" ? -999 : 0, v); }
    sauver(); majVue();
    if (c === "titre") { const o = el.querySelector(`[data-sel=jeu] option[value="${j.id}"]`); if (o) o.textContent = j.titre || "Sans titre"; }
  };
  el.onchange = (e) => {
    const s = e.target.dataset?.sel; if (!s) return;
    if (s === "jeu") {
      const v = e.target.value;
      if (v.startsWith("ex:")) { const n = jeuDepuis(EXEMPLES[+v.slice(3)]); st.jeux.push(n); st.actif = n.id; }
      else st.actif = v;
      sauver(); preparer();
    } else if (s === "upicto") { unitePicto = +e.target.value; if (mode === "construire") nouveauCons(); }
    else if (s === "pas") pasImpose = +e.target.value;
    render();
  };

  preparer();
  render();
  return () => { drag = null; };
}

// Fonctions exposées pour les tests.
export const _graphiques = { graduation, bornes, questions, jeuDepuis, EXEMPLES, graphique };

export const GRAPHIQUES = [
  { id: "graphiques", nom: "Graphiques et tableaux", icone: picto("chart-column"), couleur: "#ffe3c4", desc: "Les données de la classe en tableau et en diagramme : sondage, construire, lire", motsCles: "diagramme barres pictogramme courbe circulaire sondage données statistiques organisation gestion de données tableau", mount: graphiques },
];
