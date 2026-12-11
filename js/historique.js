// v0.248 : retour en arrière dans toute l'app (Ctrl+Z / Ctrl+Y, boutons de la barre du haut).
//
// Chaque enregistrement d'une collection (save() de app.js) est comparé à la dernière version connue, élément par
// élément : une liste d'objets avec un id (fiches, élèves…) par id, un objet (cahier journal, réglages…) par clé.
// Seuls les éléments changés sont gardés, en texte JSON, avant et après : un retour coûte peu de mémoire.
// Les enregistrements rapprochés (frappe au clavier, une action qui touche deux collections) font un seul retour.
// Les documents (Mes documents, numérisations, rédaction) sont suivis à part : l'objet entier avant / après.
// Un retour fait depuis une conversation Turing est marqué : « Défaire tout ce que Turing a fait ici » les reprend
// tous, sans toucher ce que la prof a changé ensuite sur les mêmes éléments (ces éléments-là sont laissés et comptés).
// L'historique est gardé sur l'appareil (clé « _historique », hors export et hors synchro) si la préférence le dit.

const PAUSE = 600, MAX_ATTENTE = 3000;
// Réglages qui ne sont pas du contenu : filtres, onglets ouverts, dates techniques. Jamais dans l'historique.
const REG_IGNORE = new Set(["imprimer", "fichesTri", "edtActif"]);
const ignoree = (c, k) => c === "reglages" && (k.startsWith("_") || REG_IGNORE.has(k));

const NOMS = {
  fiches: ["Fiche", "fiches", 1], evaluations: ["Évaluation", "évaluations", 1], eleves: ["Élève", "élèves", 0],
  journal: ["Cahier journal", "cahier journal", 0], edt: ["Emploi du temps", "emploi du temps", 0],
  programmations: ["Programmation", "programmations", 1], devoirs: ["Devoirs", "devoirs", 0], appel: ["Appel", "appel", 0],
  reglages: ["Réglages", "réglages", 0], modeles: ["Modèle", "modèles", 0], decks: ["Diaporama", "diaporamas", 0],
  cahier: ["Cahier", "cahier", 0], remplacements: ["Remplacements", "remplacements", 0], fluence: ["Fluence", "fluence", 1],
  apc: ["APC", "APC", 0], comportement: ["Comportement", "comportement", 0],
};
const NOMS_DOC = { res: ["Document", "documents", 0], num: ["Document", "documents", 0], dos: ["Dossier", "dossiers", 0] };
const NOMS_REG = { classes: "Classes", evenements: "Calendrier", monTableau: "Mon tableau", prefs: "Mes préférences", carnetMat: "Carnet de suivi", plans: "Plan de classe", edts: "Emploi du temps", niveaux: "Profil de la classe", jours: "Profil de la classe", zone: "Profil de la classe", compPerso: "Compétences", favOutils: "Outils favoris", favImprimer: "Favoris à imprimer", echelles: "Échelles d'évaluation", inspection: "Dossier d'inspection" };
const MOIS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const dateCourte = (k) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(k); return m ? `${+m[3]} ${MOIS[+m[2] - 1]}` : k; };

// Photo d'une valeur : { genre, m: Map clé -> JSON, ordre }.
function photo(c, v) {
  if (Array.isArray(v)) {
    const ids = v.map((x) => (x && typeof x === "object" ? x.id : undefined));
    if (ids.every((id) => id != null) && new Set(ids).size === ids.length) return { genre: "liste", m: new Map(v.map((x) => [String(x.id), JSON.stringify(x)])), ordre: ids.map(String) };
    return { genre: "tout", m: new Map([["*", JSON.stringify(v)]]) };
  }
  if (v && typeof v === "object") { const m = new Map(); for (const k of Object.keys(v)) if (!ignoree(c, k) && v[k] !== undefined) m.set(k, JSON.stringify(v[k])); return { genre: "objet", m }; }
  return { genre: "tout", m: new Map([["*", JSON.stringify(v ?? null)]]) };
}
const memeOrdre = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

export function creerHistorique(d) {
  // d : { collections, valeur(c), appliquer(c, v), ecrireDoc(store, id, obj|null), reglage() -> { max, garder }, stock: { get, set }, change() }
  let pile = [], refaire = [], snaps = {}, sales = new Set(), docs = [], origine = null, minuteur = 0, debut = 0, enPause = 0, garderMinuteur = 0;
  const reg = () => ({ max: 100, garder: true, ...(d.reglage?.() ?? {}) });

  function connaitre(c, v = d.valeur(c)) { snaps[c] = photo(c, v); }
  function init(sauve) {
    for (const c of d.collections) connaitre(c);
    if (sauve && Array.isArray(sauve.pile)) { pile = sauve.pile; refaire = Array.isArray(sauve.refaire) ? sauve.refaire : []; }
    couper();
  }
  function couper() { const { max } = reg(); if (pile.length > max) pile.splice(0, pile.length - max); if (refaire.length > max) refaire.splice(0, refaire.length - max); }
  function garder() {
    clearTimeout(garderMinuteur);
    garderMinuteur = setTimeout(() => { const { garder: g } = reg(); d.stock.set("_historique", g ? { pile, refaire } : null).catch(() => {}); }, 800);
  }
  const prevenir = () => { garder(); d.change?.(); };

  // ----- noter -----
  function planifier() {
    const now = Date.now(); if (!debut) debut = now;
    clearTimeout(minuteur);
    minuteur = setTimeout(vider, now - debut > MAX_ATTENTE ? 0 : PAUSE);
  }
  function noter(c) {
    if (enPause || !snaps[c]) { if (enPause && snaps[c]) sales.add(c); return; }
    sales.add(c); if (origine && Date.now() - origine.t < 15000) origineEnCours ??= origine;
    planifier();
  }
  let origineEnCours = null;
  function noterDoc(store, id, av, ap) {
    if (enPause) return;
    // un même document écrit plusieurs fois dans le même retour : on garde le tout premier « avant »
    const deja = docs.find((x) => x.doc === store && x.id === id);
    if (deja) deja.ap = ap ?? null; else docs.push({ doc: store, id, av: av ?? null, ap: ap ?? null });
    if (origine && Date.now() - origine.t < 15000) origineEnCours ??= origine;
    planifier();
  }
  // Fin d'une rafale d'enregistrements : un retour avec tout ce qui a changé.
  function vider() {
    clearTimeout(minuteur); minuteur = 0; debut = 0;
    const ops = [];
    for (const c of sales) {
      const a = snaps[c], b = photo(c, d.valeur(c)); snaps[c] = b;
      if (!a) continue;
      if (a.genre !== b.genre) { ops.push({ c, tout: true, av: { "*": JSON.stringify(depuisPhoto(a)) }, ap: { "*": JSON.stringify(depuisPhoto(b)) }, ga: a.genre, gb: b.genre }); continue; }
      const av = {}, ap = {}; let n = 0;
      for (const k of new Set([...a.m.keys(), ...b.m.keys()])) {
        const x = a.m.get(k) ?? null, y = b.m.get(k) ?? null;
        if (x !== y) { av[k] = x; ap[k] = y; n++; }
      }
      const op = { c, genre: a.genre, av, ap };
      if (a.genre === "liste" && !memeOrdre(a.ordre, b.ordre)) { op.oav = a.ordre; op.oap = b.ordre; n++; }
      if (n) ops.push(op);
    }
    sales.clear();
    ops.push(...docs.filter((x) => !(x.av === null && x.ap === null))); docs = [];
    const ia = origineEnCours; origineEnCours = null;
    if (!ops.length) return;
    // Une suite de retouches du même élément (frappe en plusieurs fois, document qui s'enregistre tout seul) :
    // on prolonge le dernier retour au lieu d'en ajouter un.
    const der = pile[pile.length - 1], sig = signature(ops);
    if (sig && der && !refaire.length && Date.now() - der.t < 30000 && signature(der.ops) === sig && (der.ia?.conv ?? null) === (ia?.conv ?? null)) {
      ops.forEach((op, i) => { if (op.doc) der.ops[i].ap = op.ap; else Object.assign(der.ops[i].ap, op.ap); });
      der.t = Date.now(); prevenir(); return;
    }
    const e = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), t: Date.now(), ops };
    if (ia) e.ia = { conv: ia.conv, titre: ia.titre || "" };
    e.label = libelle(e);
    pile.push(e); refaire = []; couper(); prevenir();
  }
  // Signature d'un retour qui ne fait que modifier des éléments existants (rien d'ajouté, de supprimé ni de déplacé).
  function signature(ops) {
    const s = [];
    for (const op of ops) {
      if (op.doc) { if (op.av == null || op.ap == null) return ""; s.push(`d:${op.doc}:${op.id}`); continue; }
      if (op.tout || op.oav) return "";
      const ks = Object.keys(op.av); if (ks.some((k) => op.av[k] == null || op.ap[k] == null)) return "";
      s.push(`${op.c}:${ks.sort().join(",")}`);
    }
    return s.join("|");
  }
  function depuisPhoto(p) {
    if (p.genre === "liste") return p.ordre.map((id) => JSON.parse(p.m.get(id)));
    if (p.genre === "objet") return Object.fromEntries([...p.m].map(([k, v]) => [k, JSON.parse(v)]));
    return JSON.parse(p.m.get("*"));
  }

  // ----- libellés -----
  function nomElement(op, k, json) {
    if (op.c === "journal" || op.c === "appel" || op.c === "devoirs" || op.c === "comportement") return /^\d{4}-/.test(k) ? `du ${dateCourte(k)}` : "";
    if (op.c === "reglages") return "";
    try { const x = JSON.parse(json); const t = x?.titre || x?.nom && (x.prenom ? `${x.prenom} ${x.nom}` : x.nom) || x?.prenom || x?.objectif || ""; return t ? `« ${String(t).slice(0, 40)} »` : ""; } catch { return ""; }
  }
  function libelle(e) {
    const pre = e.ia ? "Turing : " : "";
    const lignes = [];
    for (const op of e.ops) {
      if (op.doc) { const [n, , f] = NOMS_DOC[op.doc]; const nom = (op.ap ?? op.av)?.titre || (op.ap ?? op.av)?.nom || ""; lignes.push({ n, f, quoi: op.av == null ? "ajouté" : op.ap == null ? "supprimé" : "modifié", qui: nom ? `« ${String(nom).slice(0, 40)} »` : "", nb: 1, coll: "documents" }); continue; }
      const [n, pl, f] = NOMS[op.c] ?? [op.c, op.c, 0];
      const ks = Object.keys(op.av ?? {});
      if (op.c === "reglages") { const r = [...new Set(ks.map((k) => NOMS_REG[k] ?? "Réglages"))]; r.forEach((x) => lignes.push({ n: x, f: 0, quoi: "modifié", qui: "", nb: 1, coll: x })); continue; }
      if (op.tout || op.genre === "tout") { lignes.push({ n, f, quoi: "modifié", qui: "", nb: 1, coll: pl }); continue; }
      if (!ks.length) { lignes.push({ n: `Ordre : ${pl}`, f: 0, quoi: "changé", qui: "", nb: 1, coll: pl }); continue; }
      const aj = ks.filter((k) => op.av[k] == null), su = ks.filter((k) => op.ap[k] == null), mo = ks.filter((k) => op.av[k] != null && op.ap[k] != null);
      for (const [L, quoi, src] of [[aj, "ajouté", "ap"], [su, "supprimé", "av"], [mo, "modifié", "ap"]]) {
        if (!L.length) continue;
        lignes.push({ n, f, quoi, qui: L.length === 1 ? nomElement(op, L[0], op[src][L[0]]) : "", nb: L.length, coll: pl });
      }
    }
    if (lignes.length === 1) {
      const l = lignes[0], acc = l.f ? "e" : "";
      if (l.nb > 1) return `${pre}${l.nb} ${NOMS[Object.keys(NOMS).find((c) => NOMS[c][0] === l.n)]?.[1] ?? l.n.toLowerCase()} ${l.quoi}${acc}s`;
      return `${pre}${l.n}${l.qui ? " " + l.qui : ""} ${l.quoi}${acc}`;
    }
    const colls = [...new Set(lignes.map((l) => l.coll))];
    return `${pre}${lignes.reduce((s, l) => s + l.nb, 0)} changements (${colls.slice(0, 3).join(", ")}${colls.length > 3 ? "…" : ""})`;
  }

  // ----- appliquer un retour (sens "av" = annuler, "ap" = rétablir) -----
  // seulSi : ne remettre un élément que s'il n'a pas bougé depuis (pour défaire Turing sans écraser la prof).
  async function appliquer(e, sens, seulSi = false) {
    const autre = sens === "av" ? "ap" : "av";
    let conflits = 0;
    const ops = sens === "av" ? [...e.ops].reverse() : e.ops;
    const touchees = new Set();
    enPause++;
    try {
      for (const op of ops) {
        if (op.doc) {
          if (seulSi) { const cur = await d.lireDoc(op.doc, op.id).catch(() => null); if (JSON.stringify(sansBlob(cur ?? null)) !== JSON.stringify(sansBlob(op[autre] ?? null))) { conflits++; continue; } }
          await d.ecrireDoc(op.doc, op.id, op[sens] ?? null);
          continue;
        }
        const c = op.c, cur = d.valeur(c);
        if (op.tout) { d.appliquer(c, JSON.parse(op[sens]["*"])); touchees.add(c); continue; }
        if (op.genre === "tout") {
          if (seulSi && JSON.stringify(cur) !== op[autre]["*"]) { conflits++; continue; }
          d.appliquer(c, JSON.parse(op[sens]["*"])); touchees.add(c); continue;
        }
        const p = photo(c, cur);
        const cles = Object.keys(op[sens]).filter((k) => {
          if (!seulSi) return true;
          const ok = (p.m.get(k) ?? null) === op[autre][k]; if (!ok) conflits++; return ok;
        });
        if (op.genre === "liste") {
          const m = new Map((Array.isArray(cur) ? cur : []).map((x) => [String(x.id), x]));
          for (const k of cles) { const v = op[sens][k]; if (v == null) m.delete(k); else m.set(k, JSON.parse(v)); }
          const ordre = op["o" + sens] ?? (Array.isArray(cur) ? cur.map((x) => String(x.id)) : []);
          const out = [], vus = new Set();
          for (const id of ordre) if (m.has(id) && !vus.has(id)) { out.push(m.get(id)); vus.add(id); }
          for (const [id, x] of m) if (!vus.has(id)) out.push(x);
          d.appliquer(c, out);
        } else {
          const o = { ...(cur ?? {}) };
          for (const k of cles) { const v = op[sens][k]; if (v == null) delete o[k]; else o[k] = JSON.parse(v); }
          d.appliquer(c, o);
        }
        touchees.add(c);
      }
    } finally {
      enPause--;
      for (const c of touchees) connaitre(c);
      sales.forEach((c) => touchees.has(c) && sales.delete(c));
    }
    return conflits;
  }
  const sansBlob = (o) => (o && typeof o === "object" ? Object.fromEntries(Object.entries(o).filter(([, v]) => !(v instanceof Blob))) : o);

  async function annuler(n = 1) {
    if (minuteur) vider();
    let fait = null;
    for (let i = 0; i < n && pile.length; i++) { const e = pile.pop(); await appliquer(e, "av"); refaire.push(e); fait = e; }
    if (fait) prevenir();
    return fait;
  }
  async function retablir() {
    if (minuteur) vider();
    const e = refaire.pop(); if (!e) return null;
    await appliquer(e, "ap"); pile.push(e); prevenir();
    return e;
  }
  // Tout ce que Turing a fait dans une conversation, du plus récent au plus ancien.
  const deIA = (conv) => pile.filter((e) => e.ia?.conv === conv);
  // Avant de défaire : combien d'éléments touchés par Turing ont été retouchés depuis (ils resteront tels quels).
  async function conflitsIA(conv) {
    if (minuteur) vider();
    const dernier = new Map(); // élément -> sa version après le dernier changement de Turing
    for (const e of deIA(conv)) for (const op of e.ops) {
      if (op.doc) dernier.set(`d|${op.doc}|${op.id}`, op);
      else for (const k of Object.keys(op.ap)) dernier.set(`${op.c}|${k}`, { c: op.c, k, v: op.ap[k], tout: op.tout || op.genre === "tout" });
    }
    let n = 0;
    for (const x of dernier.values()) {
      if (x.doc) { const cur = await d.lireDoc(x.doc, x.id).catch(() => null); if (JSON.stringify(sansBlob(cur ?? null)) !== JSON.stringify(sansBlob(x.ap ?? null))) n++; continue; }
      const cur = x.tout ? JSON.stringify(d.valeur(x.c)) : photo(x.c, d.valeur(x.c)).m.get(x.k) ?? null;
      if (cur !== x.v) n++;
    }
    return n;
  }
  async function annulerIA(conv) {
    if (minuteur) vider();
    const L = deIA(conv); if (!L.length) return { n: 0, conflits: 0 };
    // un seul retour qui défait tout : Ctrl+Z juste après remet les changements de Turing
    const avant = {}; for (const c of d.collections) avant[c] = snaps[c];
    let conflits = 0;
    const docsAvant = [];
    for (const e of [...L].reverse()) {
      for (const op of e.ops) if (op.doc) docsAvant.push({ doc: op.doc, id: op.id, av: await d.lireDoc(op.doc, op.id).catch(() => null) });
      conflits += await appliquer(e, "av", true);
    }
    // Le retour « Changements de Turing défaits » : différence entre avant et maintenant
    const ops = [];
    for (const c of d.collections) {
      const a = avant[c], b = snaps[c]; if (!a || !b || a === b) continue;
      if (a.genre !== b.genre) continue;
      const av = {}, ap = {}; let n = 0;
      for (const k of new Set([...a.m.keys(), ...b.m.keys()])) { const x = a.m.get(k) ?? null, y = b.m.get(k) ?? null; if (x !== y) { av[k] = x; ap[k] = y; n++; } }
      const op = { c, genre: a.genre, av, ap };
      if (a.genre === "liste" && !memeOrdre(a.ordre, b.ordre)) { op.oav = a.ordre; op.oap = b.ordre; n++; }
      if (n) ops.push(op);
    }
    for (const x of docsAvant) { const ap = await d.lireDoc(x.doc, x.id).catch(() => null); if (x.av || ap) ops.push({ doc: x.doc, id: x.id, av: x.av, ap }); }
    pile = pile.filter((e) => e.ia?.conv !== conv);
    if (ops.length) pile.push({ id: Date.now().toString(36), t: Date.now(), ops, label: `Changements de Turing défaits (${L[0].ia.titre || "conversation"})` });
    refaire = []; couper(); prevenir();
    return { n: L.length, conflits };
  }

  function taille() {
    let o = 0;
    const compte = (v) => { if (v == null) return; if (typeof v === "string") o += v.length * 2; else if (v instanceof Blob) o += v.size; else if (typeof v === "object") for (const x of Object.values(v)) compte(x); };
    for (const e of [...pile, ...refaire]) for (const op of e.ops) { compte(op.av); compte(op.ap); if (op.oav) o += (op.oav.length + op.oap.length) * 12; }
    return o;
  }

  return {
    init, noter, noterDoc, connaitre, vider, annuler, retablir, annulerIA, conflitsIA,
    // origine : appelée à chaque geste dans le panneau de Turing (conversation en cours), null ailleurs.
    origine: (o) => { origine = o ? { ...o, t: Date.now() } : null; },
    pause: async (fn) => { if (minuteur) vider(); enPause++; try { return await fn(); } finally { enPause--; for (const c of sales) connaitre(c); sales.clear(); } },
    effacer: () => { pile = []; refaire = []; for (const c of d.collections) connaitre(c); prevenir(); },
    liste: () => [...pile].reverse(), aRefaire: () => refaire.length, nbIA: (conv) => deIA(conv).length,
    taille, reglageChange: () => { couper(); prevenir(); },
  };
}
