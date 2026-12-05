// Français : « Sons et lettres » (v0.44). Remplace l'onglet « Sons et lettres » de Vocabulaire, qui se
// résumait à ranger des mots écrits selon des lettres visibles : rien n'obligeait à écouter ni à raisonner.
// Ici, on suit la démarche des guides Eduscol (voir js/data/sons.js) :
//   CP  : Lire (graphème du jour, tableau de syllabes, fusion, mots 100 % déchiffrables avec les sons
//         cochés, mots inventés) · J'entends (repérer et localiser un son à l'oral) · Dictée (syllabes,
//         mots, mots inventés, avec correction découpée) · Lettres muettes (par la famille du mot).
//   CE1 : Lire (révision des graphèmes complexes) · Quelle écriture ? (mot entendu, on choisit
//         l'écriture puis on justifie) · La lettre d'à côté (c/ç, g/ge, g/gu, s/ss, m devant m b p).
//   CE2-CM2 : Quelle écriture ? · La lettre d'à côté (CE2) · Lettres muettes.
// Le mot à écrire n'est jamais affiché avant la correction : on l'entend (synthèse vocale ou voix de
// l'enseignante, qui peut le voir discrètement), on l'écrit sur l'ardoise, puis on corrige ensemble.
import { niveauJeux, segNiveau, surNiveau, rang } from "./niveau.js";
import { aide } from "./aide.js";
import { moinsAnim } from "./anim.js";
import { picto } from "./pictos.js";
import { CGP, ETUDIES_DEFAUT, FAMILLES_SON, MOTS, GRAPHIES, VOISINES, DIRE_VOISINES, MUETTES } from "./data/sons.js";

const hasard = (n) => Math.floor(Math.random() * n);
const melange = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = hasard(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const dans = (niv, plage) => { const [a, b = a] = plage.split("-"); return rang(niv) >= rang(a) && rang(niv) <= rang(b); };
const PAR_ID = Object.fromEntries(CGP.map((c) => [c.id, c]));

// ---------- Lecture de la notation des mots ----------
// Renvoie { txt, syl: [[{ l, id, muet }]] }. Une consonne doublée « (mm) » compte comme « m ».
export function lire(n) {
  const syl = [[]];
  for (let i = 0; i < n.length; i++) {
    const ch = n[i];
    if (ch === "-") { syl.push([]); continue; }
    const fin = { "(": ")", "[": "]", "{": "}" }[ch];
    if (fin) {
      const j = n.indexOf(fin, i); const inner = n.slice(i + 1, j); i = j;
      if (ch === "(") syl.at(-1).push({ l: inner, id: /^([bcdfglmnprst])\1$/.test(inner) ? inner[0] : inner });
      else if (ch === "[") syl.at(-1).push({ l: inner, id: inner, muet: true });
      else { const [l, id] = inner.split(":"); syl.at(-1).push({ l, id }); }
    } else syl.at(-1).push({ l: ch, id: ch });
  }
  return { n, txt: syl.flat().map((g) => g.l).join(""), syl };
}
const MOTS_LUS = MOTS.map(lire);
const REELS = new Set(MOTS_LUS.map((m) => m.txt));
// Sons nécessaires pour lire le mot (le e final muet demande le e ; le h demande h ; les autres lettres muettes, « muet »).
const besoins = (m) => m.syl.flat().map((g) => g.muet ? (g.l === "e" ? "e" : g.l === "h" ? "h" : "muet") : g.id);
const dechiffrable = (m, connus) => besoins(m).every((id) => connus.has(id));
const contient = (m, id) => m.syl.flat().some((g) => !g.muet && g.id === id);
const famille = (g) => g.muet ? "" : (PAR_ID[g.id]?.ph ?? "");
const entend = (m, ph) => m.syl.flat().some((g) => famille(g) === ph);
const voyelle = (g) => !g.muet && (PAR_ID[g.id]?.t === "v" || ["e_è"].includes(g.id));
// Syllabes orales : une syllabe écrite sans voyelle prononcée (« ne » de lune) se fond dans la précédente.
const sylOrales = (m) => { const o = []; m.syl.forEach((s) => { if (o.length && !s.some(voyelle)) o.at(-1).push(...s); else o.push([...s]); }); return o; };

// Affichage d'un mot découpé : arcs sous les syllabes, son travaillé en couleur, lettres muettes grisées.
function motHTML(m, { cible = null, ph = null, arcs = true, muettes = true, cls = "" } = {}) {
  const gr = (g) => {
    const on = (cible && !g.muet && g.id === cible) || (ph && famille(g) === ph);
    return `<span class="sl-g ${g.l.length > 1 && !g.muet ? "multi" : ""} ${on ? "cible" : ""} ${g.muet && muettes ? "muet" : ""}">${esc(g.l)}</span>`;
  };
  return `<span class="sl-mot ${arcs ? "arcs" : ""} ${cls}">${m.syl.map((s) => `<span class="sl-syl">${s.map(gr).join("")}</span>`).join("")}</span>`;
}
// Mot simple avec des parties entre parenthèses surlignées (données « Quelle écriture ? »).
const surligne = (s, cls = "cible") => esc(s).replace(/\(([^)]*)\)/g, `<span class="sl-g ${cls}">$1</span>`);
const sansParen = (s) => s.replace(/[()]/g, "");

// ---------- Synthèse vocale ----------
// Qualité vérifiée seulement sur des mots et des phrases ; jamais sur des sons isolés ni des mots inventés.
let voixFr = null;
const choisirVoix = () => { const v = speechSynthesis.getVoices(); voixFr = v.find((x) => x.lang === "fr-FR") || v.find((x) => /^fr/i.test(x.lang)) || null; };
if (typeof speechSynthesis !== "undefined") { choisirVoix(); speechSynthesis.addEventListener?.("voiceschanged", choisirVoix); }
const dire = (txt) => {
  if (typeof speechSynthesis === "undefined" || !txt) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(txt); u.lang = "fr-FR"; if (voixFr) u.voice = voixFr; u.rate = 0.8;
  speechSynthesis.speak(u);
};
const couper = () => { if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel(); };

// ---------- Sons étudiés (CP) ----------
const CLE = "bagaschool-sons";
const lireReg = () => { try { return JSON.parse(localStorage.getItem(CLE)) || {}; } catch { return {}; } };
const ecrireReg = (r) => localStorage.setItem(CLE, JSON.stringify(r));

// ---------- Fabriques ----------
const compatible = (c, v) => {
  const doux = /^[eéèêiy]/.test(PAR_ID[v]?.g ?? v);
  if (["c", "g", "ç", "ge"].includes(c)) return !doux;
  if (c === "gu") return doux;
  return true;
};
const lettre = (id) => PAR_ID[id]?.g.split(" ")[0] ?? id;
const CONS_OK = (connus) => CGP.filter((c) => c.t === "c" && connus.has(c.id)).map((c) => c.id);
const VOY_OK = (connus) => CGP.filter((c) => c.t === "v" && connus.has(c.id) && !["er", "ez", "et"].includes(c.id)).map((c) => c.id);
const DEUXIEMES = ["r", "l"];
const PREMIERES_CCV = ["p", "b", "t", "d", "c", "g", "f", "v"];

// Syllabes du tableau : lignes (consonnes ou groupes) × colonnes (voyelles), centrées sur le son du jour.
const SIMPLES_C = ["l", "r", "m", "s", "f", "ch", "v", "j", "n", "p", "t", "d", "b"], SIMPLES_V = ["a", "i", "o", "u", "é", "ou", "on", "an"];
function tableau(connus, cible, type, toutConnu = false) {
  let cons = CONS_OK(connus), voy = VOY_OK(connus);
  // CE1 (tout est connu) : le son du jour croisé avec des sons simples, pas avec d'autres graphèmes complexes.
  if (toutConnu) { cons = cons.filter((c) => SIMPLES_C.includes(c) || c === cible); voy = voy.filter((v) => SIMPLES_V.includes(v) || v === cible); }
  const garder = (L, n) => { const sans = L.filter((x) => x !== cible); const r = sans.slice(-n + (L.includes(cible) ? 1 : 0)); return L.includes(cible) ? [cible, ...r] : r; };
  voy = garder(voy, 7);
  if (type === "CCV") {
    const deux = DEUXIEMES.filter((x) => connus.has(x));
    cons = PREMIERES_CCV.filter((p) => connus.has(p)).flatMap((p) => deux.filter((d) => !(d === "l" && ["t", "d", "v"].includes(p))).map((d) => p + d));
    cons = cons.slice(0, 7);
  } else cons = garder(cons, 6);
  const cell = (c, v) => {
    const c1 = type === "CCV" ? c[0] : c;
    if (!compatible(c1, v)) return null;
    const lc = type === "CCV" ? c : lettre(c), lv = lettre(v);
    return type === "VC" ? { a: lv, b: lc, t: lv + lc } : { a: lc, b: lv, t: lc + lv };
  };
  return { cons, voy, cell };
}

// Mots inventés de 2 syllabes avec les sons connus (jamais un vrai mot de la banque).
function inventes(connus, cible, n = 12) {
  const cons = CONS_OK(connus), voy = VOY_OK(connus).filter((v) => v !== "e");
  if (!cons.length || !voy.length) return [];
  const pick = (L) => L[hasard(L.length)];
  const out = new Map();
  for (let essai = 0; essai < 400 && out.size < n; essai++) {
    const parts = [];
    for (let k = 0; k < 2; k++) {
      let c = pick(cons), v = pick(voy);
      if (k === hasard(2) && PAR_ID[cible]) { if (PAR_ID[cible].t === "c") c = cible; else if (PAR_ID[cible].t === "v" && cible !== "e") v = cible; }
      if (!compatible(c, v)) continue;
      parts.push([{ l: lettre(c), id: c }, { l: lettre(v), id: v }]);
    }
    if (parts.length < 2) continue;
    if (cons.includes("r") && hasard(4) === 0) parts[1].push({ l: "r", id: "r" });
    const m = { syl: parts, txt: parts.flat().map((g) => g.l).join("") };
    m.n = m.txt;
    if (!REELS.has(m.txt) && !out.has(m.txt)) out.set(m.txt, m);
  }
  return [...out.values()];
}

const ONGLETS = [
  { id: "lire", nom: "Lire", niv: "CP-CE1" },
  { id: "entendre", nom: "J'entends", niv: "CP" },
  { id: "dictee", nom: "Dictée", niv: "CP" },
  { id: "graphies", nom: "Quelle écriture ?", niv: "CE1-CM2" },
  { id: "voisines", nom: "La lettre d'à côté", niv: "CE1-CE2" },
  { id: "muettes", nom: "Lettres muettes", niv: "CP-CM2" },
];
const PERIODES = { 1: "Période 1", 2: "Période 2", 3: "Période 3", 4: "Périodes 4 et 5" };

function sons(el) {
  const reg = lireReg();
  let niv = niveauJeux();
  let onglet = reg.onglet || "lire";
  let etudies = new Set(Array.isArray(reg.etudies) ? reg.etudies : ETUDIES_DEFAUT);
  let jour = reg.jour || "";
  let reglages = false;               // panneau « sons étudiés » ouvert
  let aides = { arcs: reg.arcs !== false, muettes: reg.muettes !== false, cases: reg.cases !== false };
  let L = {};                         // état de l'onglet courant
  let peekTimer = null;

  const sauver = () => ecrireReg({ onglet, etudies: [...etudies], jour, arcs: aides.arcs, muettes: aides.muettes, cases: aides.cases, serie: reg.serie, regle: reg.regle, act: reg.act, typeD: reg.typeD, syl: reg.syl });
  const cp = () => niv === "CP";
  const connus = () => cp() ? etudies : new Set(CGP.map((c) => c.id));
  const ongletsDu = () => ONGLETS.filter((o) => dans(niv, o.niv));
  // Son du jour : choisi parmi les sons étudiés (CP) ou les graphèmes complexes (CE1).
  const sonsDuJour = () => CGP.filter((c) => c.id !== "muet" && c.id !== "h" && (cp() ? etudies.has(c.id) : c.per >= 2 && c.id.length > 1 || ["c_s", "g_j", "s_z", "e_è", "ç"].includes(c.id)));
  const leJour = () => { const L2 = sonsDuJour(); return L2.find((c) => c.id === jour) || L2.at(-1) || CGP[0]; };

  // ---------- préparer chaque onglet ----------
  const preparer = () => {
    if (!ongletsDu().some((o) => o.id === onglet)) onglet = ongletsDu()[0].id;
    const j = leJour();
    if (onglet === "lire") {
      const act = reg.act || "syllabes";
      const mots = MOTS_LUS.filter((m) => dechiffrable(m, connus()));
      const avec = melange(mots.filter((m) => contient(m, j.id))), sans = melange(mots.filter((m) => !contient(m, j.id)));
      L = { act, type: reg.syl || "CV", zoom: null, colle: false, i: 0, vue: "un", mots: [...avec, ...sans], nAvec: avec.length, inv: inventes(connus(), j.id, 16) };
    } else if (onglet === "entendre") {
      const ph = j.ph || "a";
      const oui = melange(MOTS_LUS.filter((m) => entend(m, ph))).slice(0, 5);
      const non = melange(MOTS_LUS.filter((m) => !entend(m, ph))).slice(0, 3);
      L = { ph, items: melange([...oui, ...non]), i: 0, rep: null, syl: null, fini: false, score: 0 };
    } else if (onglet === "dictee") {
      const type = reg.typeD || "mots";
      let items;
      if (type === "mots") {
        const mots = MOTS_LUS.filter((m) => dechiffrable(m, connus()));
        const avec = melange(mots.filter((m) => contient(m, j.id))), autres = melange(mots.filter((m) => !contient(m, j.id)));
        items = [...avec.slice(0, 3), ...autres].slice(0, 5);
        items = melange(items.length >= 5 ? items : [...items, ...avec.slice(3)].slice(0, 5));
      } else if (type === "inventes") items = inventes(connus(), j.id, 5);
      else {
        const t = tableau(connus(), j.id, hasard(3) ? "CV" : "CCV", !cp());
        const toutes = t.cons.flatMap((c) => t.voy.map((v) => t.cell(c, v))).filter(Boolean);
        const pref = toutes.filter((s) => s.t.includes(lettre(j.id)));
        items = melange([...melange(pref).slice(0, 3), ...melange(toutes)]).filter((s, k, a) => a.findIndex((x) => x.t === s.t) === k).slice(0, 5)
          .map((s) => ({ txt: s.t, n: s.t, syl: [[{ l: s.a, id: "" }, { l: s.b, id: "" }]], syllabe: true }));
      }
      L = { type, items, i: 0, montre: false, fini: false };
    } else if (onglet === "graphies") {
      const series = GRAPHIES.filter((s) => dans(niv, s.niv));
      const s = series.find((x) => x.id === reg.serie) || series[0];
      const pool = s.cols.flatMap((c, ci) => c.mots.map((m) => { const [mot, phrase = ""] = m.split("|"); const [w, aide = ""] = mot.split(">"); return { w: w.trim(), aide: aide.trim(), phrase, ci }; }));
      // Au moins un mot de chaque écriture, puis au hasard : 8 mots.
      const base = s.cols.map((_, ci) => melange(pool.filter((p) => p.ci === ci))[0]);
      const reste = melange(pool.filter((p) => !base.includes(p)));
      L = { s, items: melange([...base, ...reste].slice(0, Math.max(8, s.cols.length))), i: 0, rep: null, fini: false, score: 0, toutes: false };
    } else if (onglet === "voisines") {
      const regles = VOISINES.filter((r) => dans(niv, r.niv));
      const r = regles.find((x) => x.id === reg.regle) || regles[0];
      L = { r, items: melange(r.items).slice(0, 8), i: 0, rep: null, fini: false, score: 0 };
    } else if (onglet === "muettes") {
      const pool = MUETTES.filter((m) => dans(niv, m.niv));
      L = { items: melange(pool).slice(0, 8), i: 0, aide: false, rep: null, fini: false, score: 0 };
    }
  };

  // ---------- morceaux d'interface ----------
  const btn = (id, label, cls = "pill", attrs = "") => `<button class="${cls}" id="${id}" ${attrs}>${label}</button>`;
  const ecouter = (label = "Écouter") => btn("dire", `${picto("volume-2")} ${label}`, "big-btn sl-ecoute");
  const peek = () => `<button class="pill sl-peek-b" id="peek" title="Affiche le mot en petit 3 secondes, pour le dicter soi-même">${picto("eye")} Voir le mot (enseignant)</button><span class="sl-peek" id="peekTxt" aria-live="polite"></span>`;
  const progres = (n, i) => `<div class="vo-prog">${Array.from({ length: n }, (_, k) => `<span class="${k < i ? "fait" : k === i ? "cour" : ""}"></span>`).join("")}</div>`;
  const toggle = (id, on, label) => `<button class="pill ${on ? "on" : ""}" id="${id}">${on ? "✓ " : ""}${label}</button>`;

  const panneauEtudies = () => {
    if (!cp()) return "";
    const nb = [...etudies].filter((id) => PAR_ID[id]).length;
    const resume = `<div class="sl-etudies-bar"><span><b>${nb}</b> sons étudiés${aide("Coche les sons déjà étudiés en classe : l'outil ne proposera que des syllabes et des mots que les élèves peuvent déchiffrer. L'ordre affiché est une proposition (aucun ordre officiel) : suis celui de ton manuel.")}</span>${btn("ouvrirEtudies", reglages ? "Fermer" : "Modifier", "pill")}</div>`;
    if (!reglages) return "";
    const groupes = Object.entries(PERIODES).map(([p, nom]) => `<div class="sl-per"><b>${nom}</b><div class="sl-chips">${CGP.filter((c) => c.per === +p).map((c) => `<button class="sl-chip ${etudies.has(c.id) ? "on" : ""}" data-cgp="${c.id}">${esc(c.g)}</button>`).join("")}</div></div>`).join("");
    return `<div class="sl-etudies">
      ${groupes}
      <div class="pills">${btn("etTous", "Tout cocher")}${btn("etAucun", "Tout décocher")}${btn("etDefaut", "Fin de période 1")}</div></div>`;
  };
  const choixJour = () => {
    const L2 = sonsDuJour(); const j = leJour();
    if (!L2.length) return `<div class="sl-jourbar"><span class="hint">Coche au moins un son étudié.</span>${cp() ? btn("ouvrirEtudies", reglages ? "Fermer" : "Sons étudiés", "pill") : ""}</div>`;
    const nb = [...etudies].filter((id) => PAR_ID[id]).length;
    return `<div class="sl-jourbar"><span class="sl-lbl">Son du jour</span><div class="sl-jour-choix" role="group" aria-label="Son du jour">${L2.map((c) => `<button class="sl-chip ${c.id === j.id ? "on" : ""}" data-jour="${c.id}">${esc(c.g)}</button>`).join("")}</div>${cp() ? `<span class="sl-etudies-bar"><span><b>${nb}</b> sons étudiés</span>${btn("ouvrirEtudies", reglages ? "Fermer" : "Modifier", "pill")}</span>` : ""}</div>`;
  };
  const carteJour = () => {
    const j = leJour(); const rep = lire(j.rep);
    return `<div class="sl-carte">
      <div class="sl-graph"><span class="sl-script">${esc(lettre(j.id))}</span><span class="sl-cursive">${esc(lettre(j.id))}</span></div>
      <div class="sl-rep"><small>${esc(FAMILLES_SON[j.ph] || "")}${j.id === "muet" ? "" : " · mot-repère"}</small>${motHTML(rep, { cible: j.id, arcs: false })}<button class="pill" id="direRep">${picto("volume-2")} Écouter</button></div>
    </div>`;
  };

  // ---------- LIRE ----------
  const vueLire = () => {
    const j = leJour();
    const acts = `<div class="seg sl-acts" role="group">${[["syllabes", "Tableau de syllabes"], ["mots", "Mots"], ["inventes", "Mots inventés"]].map(([id, n]) => `<button data-act="${id}" class="${L.act === id ? "on" : ""}">${n}</button>`).join("")}</div>`;
    let corps = "", typesHTML = "";
    if (L.act === "syllabes") {
      const ccv = ["r", "l"].some((x) => connus().has(x)) && PREMIERES_CCV.some((x) => connus().has(x));
      const types = [["CV", "consonne + voyelle"], ["VC", "voyelle + consonne"], ...(ccv ? [["CCV", "deux consonnes + voyelle"]] : [])];
      const t = tableau(connus(), j.id, L.type, !cp());
      if (!L.zoom) typesHTML = `<div class="seg sl-types" role="group" aria-label="Sorte de syllabes">${types.map(([id, n]) => `<button data-type="${id}" class="${L.type === id ? "on" : ""}" title="${n}">${id}</button>`).join("")}</div>`;
      if (L.zoom) {
        const z = L.zoom;
        corps = `<div class="sl-fusion ${L.colle ? "colle" : ""}" id="fusion"><span class="sl-fa">${esc(z.a)}</span><span class="sl-fb">${esc(z.b)}</span></div>
          <p class="hint aide-outil">On fait glisser le premier son jusqu'au second : « ${esc(z.a)} » et « ${esc(z.b)} » font « ${esc(z.t)} ».</p>
          <div class="pills rc-keep">${btn("refus", "Refaire glisser")}${btn("hasardSyl", "Une autre au hasard")}${btn("retourTab", "Revenir au tableau")}</div>`;
      } else if (!t.cons.length || !t.voy.length) corps = `<p class="hint">Il faut au moins une consonne et une voyelle étudiées pour fabriquer des syllabes.</p>`;
      else corps = `<div class="sl-tab rc-board" style="--nc:${t.voy.length}">
          <span></span>${t.voy.map((v) => `<b class="sl-th ${v === j.id ? "cible" : ""}">${esc(lettre(v))}</b>`).join("")}
          ${t.cons.map((c) => `<b class="sl-th ${c === j.id ? "cible" : ""}">${esc(L.type === "CCV" ? c : lettre(c))}</b>${t.voy.map((v) => { const s = t.cell(c, v); return s ? `<button class="sl-cell ${c === j.id || v === j.id ? "cible" : ""} ${L.pointe === s.t ? "pointe" : ""}" data-a="${esc(s.a)}" data-b="${esc(s.b)}">${esc(s.t)}</button>` : `<span class="sl-cell vide"></span>`; }).join("")}`).join("")}
        </div>
        <p class="hint aide-outil">Touchez une syllabe pour la faire glisser en grand. « Au hasard » montre une syllabe à lire.</p>
        <div class="pills rc-keep">${btn("pointer", "Au hasard")}</div>`;
    } else {
      const liste = L.act === "mots" ? L.mots : L.inv;
      if (!liste.length) corps = `<p class="hint">${L.act === "mots" ? "Aucun mot de la banque n'est encore déchiffrable avec les sons cochés : essaie les syllabes ou les mots inventés." : "Il faut au moins une consonne et une voyelle étudiées."}</p>`;
      else if (L.vue === "liste") corps = `<div class="sl-liste">${liste.map((m, k) => `<button class="sl-li" data-i="${k}">${motHTML(m, { cible: j.id, arcs: aides.arcs, muettes: aides.muettes })}</button>`).join("")}</div>`;
      else {
        const m = liste[L.i % liste.length];
        corps = `<p class="sl-compte">${L.act === "mots" ? `${liste.length} mots déchiffrables avec les sons étudiés${L.nAvec ? `, dont ${L.nAvec} avec « ${esc(lettre(j.id))} »` : ""}` : "Mots inventés : on ne peut pas les deviner, il faut les déchiffrer."} · ${L.i % liste.length + 1} / ${liste.length}</p>
          <div class="sl-grand">${motHTML(m, { cible: j.id, arcs: aides.arcs, muettes: aides.muettes })}</div>
          <div class="pills rc-keep">${btn("prec", "←")}${L.act === "mots" ? btn("direMot", `${picto("volume-2")} Vérifier en écoutant`) : ""}${btn("suiv", "Mot suivant →", "big-btn")}</div>`;
      }
      if (liste.length) corps += `<div class="pills sl-aides">${toggle("vueListe", L.vue === "liste", "Tous les mots")}${toggle("aArcs", aides.arcs, "Arcs sous les syllabes")}${toggle("aMuettes", aides.muettes, "Lettres muettes grisées")}</div>`;
    }
    return `${choixJour()}${panneauEtudies()}<div class="sl-haut">${carteJour()}<div class="sl-haut-d">${acts}${typesHTML}</div></div>${corps}`;
  };

  // ---------- J'ENTENDS ----------
  const vueEntendre = () => {
    const j = leJour();
    const nomSon = FAMILLES_SON[L.ph] || `le son « ${lettre(j.id)} »`;
    if (L.fini) return `${choixJour()}<div class="vo-fin"><div class="vo-score-big">${L.score} / ${L.items.length}</div><p>bonnes réponses à « J'entends / je n'entends pas ».</p></div><div class="pills rc-keep">${btn("nouv", "Nouvelle série", "big-btn")}</div>`;
    const m = L.items[L.i]; const oui = entend(m, L.ph); const orales = sylOrales(m);
    const bonneSyl = orales.findIndex((s) => s.some((g) => famille(g) === L.ph));
    let corps = `<p class="vo-consigne">Écoute le mot. Est-ce que tu entends ${esc(nomSon)} ?</p>
      <div class="pills rc-keep">${ecouter("Écouter le mot")}${peek()}</div>`;
    if (L.rep == null) corps += `<div class="sl-oui-non rc-board">${btn("oui", "J'entends", "sl-on oui")}${btn("non", "Je n'entends pas", "sl-on non")}</div>`;
    else {
      const juste = L.rep === oui;
      corps += `<div class="banner ${juste ? "ok" : "ko"}">${oui ? `Oui, on entend ${esc(nomSon)}.` : `Non, on n'entend pas ${esc(nomSon)}.`}</div>`;
      if (oui) {
        corps += `<p class="vo-consigne">Dans quelle syllabe ? Montre la bonne case.</p>
          <div class="sl-cases rc-board">${orales.map((s, k) => `<button class="sl-case ${L.syl != null ? (k === bonneSyl ? "good" : k === L.syl ? "bad" : "") : ""}" data-syl="${k}">${L.syl != null ? s.map((g) => `<span class="sl-g ${famille(g) === L.ph ? "cible" : ""} ${g.muet ? "muet" : ""}">${esc(g.l)}</span>`).join("") : ""}</button>`).join("")}</div>`;
      }
      if (!oui || L.syl != null) corps += `<div class="sl-grand petit">${motHTML(m, { ph: L.ph, arcs: aides.arcs })}</div><div class="pills rc-keep">${btn("suivE", L.i < L.items.length - 1 ? "Mot suivant →" : "Voir le score", "big-btn")}</div>`;
    }
    return `${choixJour()}${progres(L.items.length, L.i)}${corps}`;
  };

  // ---------- DICTÉE ----------
  const vueDictee = () => {
    const types = `<div class="seg sl-acts" role="group">${[["syllabes", "Syllabes"], ["mots", "Mots"], ["inventes", "Mots inventés"]].map(([id, n]) => `<button data-typed="${id}" class="${L.type === id ? "on" : ""}">${n}</button>`).join("")}</div>`;
    const j = leJour();
    if (!L.items.length) return `${choixJour()}${panneauEtudies()}${types}<p class="hint">Pas assez de sons étudiés pour cette dictée : coche d'autres sons ou choisis « Syllabes ».</p>`;
    if (L.fini) return `${choixJour()}${panneauEtudies()}${types}<p class="vo-consigne">Correction de toute la série</p>
      <div class="sl-liste">${L.items.map((m) => `<div class="sl-li">${motHTML(m, { cible: j.id, arcs: aides.arcs, muettes: aides.muettes })}</div>`).join("")}</div>
      <div class="pills rc-keep">${btn("nouv", "Nouvelle dictée", "big-btn")}</div>`;
    const m = L.items[L.i]; const orales = L.type === "mots" ? sylOrales(m) : m.syl;
    const parole = L.type === "mots";
    let corps = `<p class="vo-consigne">${L.type === "syllabes" ? "Syllabe" : "Mot"} ${L.i + 1} sur ${L.items.length} : ${parole ? "écoute, répète, puis écris-le sur l'ardoise." : L.type === "syllabes" ? "l'enseignant·e la dit, on la répète, puis on l'écrit." : "l'enseignant·e le dit, on le répète, puis on l'écrit."}</p>
      <div class="pills rc-keep">${parole ? ecouter() : ""}${peek()}</div>`;
    if (aides.cases && L.type !== "syllabes") corps += `<div class="sl-cases">${orales.map((s) => `<span class="sl-case">${L.montre ? s.map((g) => `<span class="sl-g ${g.muet ? "muet" : ""} ${g.id === j.id ? "cible" : ""}">${esc(g.l)}</span>`).join("") : ""}</span>`).join("")}</div>`;
    if (L.montre) corps += `<div class="sl-grand">${motHTML(m, { cible: j.id, arcs: aides.arcs && !m.syllabe, muettes: aides.muettes })}</div>
      ${L.type === "mots" ? `<p class="hint">Pour corriger : on redit le mot syllabe par syllabe, on écrit chaque son, puis on relit le mot entier.</p>` : ""}
      <div class="pills rc-keep">${btn("suivD", L.i < L.items.length - 1 ? "Suivant →" : "Voir toute la série", "big-btn")}</div>`;
    else corps += `<div class="pills rc-keep">${btn("montrer", "Corriger", "big-btn")}</div>`;
    corps += `<div class="pills sl-aides">${L.type !== "syllabes" ? toggle("aCases", aides.cases, "Cases des syllabes") : ""}${toggle("aArcs", aides.arcs, "Arcs")}</div>`;
    return `${choixJour()}${panneauEtudies()}${types}${progres(L.items.length, L.i)}${corps}`;
  };

  // ---------- QUELLE ÉCRITURE ? ----------
  const etiquette = (c) => c.g.replace(/ \(.+\)$/, "");
  const precision = (c) => (c.g.match(/\((.+)\)$/) || [])[1] || "";
  const vueGraphies = () => {
    const series = GRAPHIES.filter((s) => dans(niv, s.niv));
    const segS = `<div class="seg sl-acts" role="group" aria-label="Son">${series.map((s) => `<button data-serie="${s.id}" class="${s.id === L.s.id ? "on" : ""}">${esc(s.nom)}</button>`).join("")}</div>`;
    if (L.fini) {
      const vus = L.s.cols.map((c, ci) => ({ c, mots: (L.toutes ? c.mots.map((m) => m.split("|")[0].split(">")[0].trim()) : L.items.filter((it) => it.ci === ci).map((it) => it.w)) }));
      return `${segS}<div class="vo-fin"><div class="vo-score-big">${L.score} / ${L.items.length}</div></div>
        <p class="vo-consigne">${L.toutes ? "Toutes les listes de mots" : "Nos listes de mots"} : on range par écriture et on cherche ensemble d'autres mots qui s'écrivent pareil.</p>
        <div class="vo-cols n${Math.min(L.s.cols.length, 6)}">${vus.map((v, ci) => `<div class="vo-col" style="--c:${PALETTE[ci % PALETTE.length]}"><div class="vo-col-t"><b>${esc(etiquette(v.c))}</b>${precision(v.c) ? `<small>${esc(precision(v.c))}</small>` : ""}</div><div class="sl-col-mots">${v.mots.map((w) => `<span>${surligne(w)}</span>`).join("")}</div><small class="sl-astuce">${esc(v.c.astuce)}</small></div>`).join("")}</div>
        ${L.s.regle ? `<div class="vo-aide"><p>${esc(L.s.regle)}</p></div>` : ""}
        <div class="pills rc-keep">${toggle("toutes", L.toutes, "Afficher toutes les listes")}${btn("nouv", "Nouvelle série", "big-btn")}</div>`;
    }
    const it = L.items[L.i]; const c = L.s.cols[it.ci];
    let corps = `<p class="vo-consigne">Écoute le mot et écris-le sur l'ardoise. Comment s'écrit ${esc(L.s.nom)} dans ce mot ?</p>
      <div class="pills rc-keep">${ecouter()}${peek()}</div>
      <div class="sl-choix rc-board">${L.s.cols.map((cc, ci) => `<button class="sl-ch ${L.rep != null ? (ci === it.ci ? "good" : ci === L.rep ? "bad" : "") : ""}" data-g="${ci}" style="--c:${PALETTE[ci % PALETTE.length]}">${esc(etiquette(cc))}${precision(cc) ? `<small>${esc(precision(cc))}</small>` : ""}</button>`).join("")}</div>`;
    if (L.rep != null) {
      corps += `<div class="banner ${L.rep === it.ci ? "ok" : L.rep === -1 ? "" : "ko"}">${L.rep === it.ci ? "Oui !" : `${L.rep === -1 ? "Ici" : "Non : ici"}, on écrit « ${esc(etiquette(c))} »${precision(c) ? ` (${esc(precision(c))})` : ""}.`}</div>
        <div class="sl-grand">${surligne(it.w)}</div>
        <div class="vo-aide"><p><b>Pourquoi ?</b> ${esc(c.astuce)}</p>${it.aide ? `<p>Mot de la même famille : <b>${esc(it.aide)}</b>.</p>` : ""}</div>
        <div class="pills rc-keep">${btn("suivG", L.i < L.items.length - 1 ? "Mot suivant →" : "Voir nos listes", "big-btn")}</div>`;
    } else corps += `<div class="pills rc-keep">${btn("montrerG", "Corriger sans choisir")}</div>`;
    return `${segS}${progres(L.items.length, L.i)}${corps}`;
  };

  // ---------- LA LETTRE D'À CÔTÉ ----------
  const vueVoisines = () => {
    const regles = VOISINES.filter((r) => dans(niv, r.niv));
    const segR = `<div class="seg sl-acts" role="group">${regles.map((r) => `<button data-regle="${r.id}" class="${r.id === L.r.id ? "on" : ""}">${esc(r.nom)}</button>`).join("")}</div>`;
    if (L.fini) return `${segR}<div class="vo-fin"><div class="vo-score-big">${L.score} / ${L.items.length}</div></div><div class="vo-aide"><p>${esc(L.r.regle)}</p></div><div class="pills rc-keep">${btn("nouv", "Nouvelle série", "big-btn")}</div>`;
    const it = L.items[L.i]; const [avant, apres] = it.m.split("_");
    const montre = L.rep != null;
    const trou = montre ? `<span class="sl-g cible">${esc(it.rep)}</span>` : `<span class="sl-trou">?</span>`;
    const suite = montre && apres ? `<span class="sl-g voisine">${esc(apres[0])}</span>${esc(apres.slice(1))}` : esc(apres);
    let corps = `<p class="vo-consigne">${L.r.id === "ss" ? "Écoute bien le mot, puis choisis." : "Regarde la lettre qui suit, puis choisis."}</p>
      <div class="sl-grand">${esc(avant)}${trou}${suite}</div>
      <div class="pills rc-keep">${btn("direV", `${picto("volume-2")} Écouter`)}</div>
      <div class="sl-choix rc-board">${it.choix.map((ch) => `<button class="sl-ch ${montre ? (ch === it.rep ? "good" : ch === L.rep ? "bad" : "") : ""}" data-v="${esc(ch)}">${esc(ch)}</button>`).join("")}</div>`;
    if (montre) corps += `<div class="banner ${L.rep === it.rep ? "ok" : "ko"}">${L.rep === it.rep ? "Bravo !" : `Non, c'est « ${esc(it.rep)} ».`}</div>
      <div class="vo-aide"><p>${it.piege ? "C'est un piège : « bonbon » s'écrit avec un n devant le b. C'est une exception à retenir (avec bonbonne et néanmoins)." : esc(L.r.regle)}</p></div>
      <div class="pills rc-keep">${btn("suivV", L.i < L.items.length - 1 ? "Suivant →" : "Voir le score", "big-btn")}</div>`;
    return `${segR}${progres(L.items.length, L.i)}${corps}`;
  };

  // ---------- LETTRES MUETTES ----------
  const vueMuettes = () => {
    if (!L.items.length) return `<p class="hint">Pas de mots pour ce niveau.</p>`;
    if (L.fini) return `<div class="vo-fin"><div class="vo-score-big">${L.score} / ${L.items.length}</div></div>
      <div class="sl-liste">${L.items.map((m) => `<div class="sl-li sl-paire">${esc(m.mot.slice(0, -1))}<span class="sl-g muet-v">${esc(m.mot.at(-1))}</span> <small>→ ${esc(m.aide.slice(0, m.mot.length - 1))}<span class="sl-g cible">${esc(m.aide[m.mot.length - 1])}</span>${esc(m.aide.slice(m.mot.length))}</small></div>`).join("")}</div>
      <div class="pills rc-keep">${btn("nouv", "Nouvelle série", "big-btn")}</div>`;
    const it = L.items[L.i]; const k = it.mot.length - 1;
    const montre = L.rep != null;
    const LETTRES = [...new Set(["d", "t", "s", "p", "g", "c", it.mot.at(-1)])].slice(0, 7);
    let corps = `<p class="vo-consigne">Ce mot se termine par une lettre muette : on ne l'entend pas. Comment la trouver ?</p>
      <div class="sl-grand">${esc(it.mot.slice(0, -1))}${montre ? `<span class="sl-g cible">${esc(it.mot.at(-1))}</span>` : `<span class="sl-trou">?</span>`}</div>
      <div class="pills rc-keep">${btn("direM", `${picto("volume-2")} Écouter`)}</div>`;
    if (!L.aide && !montre) corps += `<p class="hint">Cherchez ensemble le féminin ou un mot de la même famille : la lettre muette s'y fait entendre.</p><div class="pills rc-keep">${btn("aideM", "Montrer le mot qui aide", "big-btn")}</div>`;
    if (L.aide || montre) corps += `<div class="sl-aide-mot"><small>Mot qui aide</small><span>${esc(it.aide.slice(0, k))}<span class="sl-g cible">${esc(it.aide[k])}</span>${esc(it.aide.slice(k + 1))}</span><button class="pill" id="direAide">${picto("volume-2")}</button></div>`;
    corps += `<div class="sl-choix rc-board">${LETTRES.map((l) => `<button class="sl-ch ${montre ? (l === it.mot.at(-1) ? "good" : l === L.rep ? "bad" : "") : ""}" data-m="${l}">${l}</button>`).join("")}</div>`;
    if (montre) corps += `<div class="banner ${L.rep === it.mot.at(-1) ? "ok" : "ko"}">${esc(it.mot)} → ${esc(it.aide)} : on entend le « ${esc(it.mot.at(-1))} » dans ${esc(it.aide)}.</div>
      <div class="pills rc-keep">${btn("suivM", L.i < L.items.length - 1 ? "Mot suivant →" : "Voir le score", "big-btn")}</div>`;
    return `${progres(L.items.length, L.i)}${corps}`;
  };

  const render = () => {
    const corps = { lire: vueLire, entendre: vueEntendre, dictee: vueDictee, graphies: vueGraphies, voisines: vueVoisines, muettes: vueMuettes }[onglet]();
    el.innerHTML = `
      <div class="tool-top wrap">${segNiveau(niv)}</div>
      <div class="tool-top wrap"><div class="seg vo-jeux sl-onglets" role="group" aria-label="Activité">${ongletsDu().map((o) => `<button data-onglet="${o.id}" class="${o.id === onglet ? "on" : ""}">${esc(o.nom)}</button>`).join("")}</div></div>
      <div class="vo-board sl-board sl-${onglet}">${corps}</div>`;
    if (onglet === "lire" && L.zoom && !L.colle) {
      if (moinsAnim()) { L.colle = true; el.querySelector("#fusion")?.classList.add("colle"); }
      else setTimeout(() => { L.colle = true; el.querySelector("#fusion")?.classList.add("colle"); }, 700);
    }
  };

  // Mot à dire pour l'item courant.
  const motCourant = () => {
    if (onglet === "entendre") return L.items[L.i]?.txt;
    if (onglet === "dictee") return L.items[L.i]?.txt;
    if (onglet === "graphies") { const it = L.items[L.i]; return it ? sansParen(it.w) + (it.phrase ? `. ${it.phrase}` : "") : ""; }
    if (onglet === "voisines") { const it = L.items[L.i]; return it ? DIRE_VOISINES[`${it.m}|${it.rep}`] || it.m.replace("_", it.rep) : ""; }
    if (onglet === "muettes") return L.items[L.i]?.mot;
    return "";
  };
  const fini = () => { if (L.i < L.items.length - 1) { L.i++; L.rep = null; L.syl = null; L.montre = false; L.aide = false; } else L.fini = true; };

  el.onclick = (e) => {
    if (surNiveau(e, (n) => { niv = n; couper(); preparer(); render(); })) return;
    const t = e.target.closest("button"); if (!t || !el.contains(t)) return;
    const d = t.dataset;
    if (d.onglet) { onglet = d.onglet; couper(); preparer(); sauver(); return render(); }
    if (d.cgp) { etudies.has(d.cgp) ? etudies.delete(d.cgp) : etudies.add(d.cgp); sauver(); preparer(); return render(); }
    if (d.jour) { jour = d.jour; sauver(); preparer(); return render(); }
    if (d.act) { reg.act = d.act; sauver(); preparer(); return render(); }
    if (d.type) { reg.syl = d.type; L.type = d.type; L.zoom = null; sauver(); return render(); }
    if (d.typed) { reg.typeD = d.typed; sauver(); preparer(); return render(); }
    if (d.serie) { reg.serie = d.serie; sauver(); preparer(); return render(); }
    if (d.regle) { reg.regle = d.regle; sauver(); preparer(); return render(); }
    if (d.a != null && d.b != null) { L.zoom = { a: d.a, b: d.b, t: d.a + d.b }; L.colle = false; return render(); }
    if (d.i != null && onglet === "lire") { L.i = +d.i; L.vue = "un"; return render(); }
    if (d.syl != null && onglet === "entendre" && L.syl == null) { L.syl = +d.syl; return render(); }
    if (d.g != null && L.rep == null) { L.rep = +d.g; if (L.rep === L.items[L.i].ci) L.score++; return render(); }
    if (d.v != null && L.rep == null) { L.rep = d.v; if (L.rep === L.items[L.i].rep) L.score++; return render(); }
    if (d.m != null && onglet === "muettes" && L.rep == null) { L.rep = d.m; if (L.rep === L.items[L.i].mot.at(-1)) L.score++; return render(); }
    switch (t.id) {
      case "ouvrirEtudies": reglages = !reglages; break;
      case "etTous": etudies = new Set(CGP.map((c) => c.id)); sauver(); preparer(); break;
      case "etAucun": etudies = new Set(); sauver(); preparer(); break;
      case "etDefaut": etudies = new Set(ETUDIES_DEFAUT); sauver(); preparer(); break;
      case "direRep": return dire(lire(leJour().rep).txt);
      case "dire": case "direV": case "direM": return dire(motCourant());
      case "direAide": return dire(L.items[L.i]?.aide);
      case "direMot": return dire(L.mots[L.i % L.mots.length]?.txt);
      case "peek": {
        const p = el.querySelector("#peekTxt"); if (!p) return;
        p.textContent = motCourant().split(". ")[0]; clearTimeout(peekTimer); peekTimer = setTimeout(() => { p.textContent = ""; }, 3000); return;
      }
      case "suiv": L.i++; break;
      case "prec": L.i = Math.max(0, L.i - 1); break;
      case "vueListe": L.vue = L.vue === "liste" ? "un" : "liste"; break;
      case "aArcs": aides.arcs = !aides.arcs; sauver(); break;
      case "aMuettes": aides.muettes = !aides.muettes; sauver(); break;
      case "aCases": aides.cases = !aides.cases; sauver(); break;
      case "pointer": {
        const tb = tableau(connus(), leJour().id, L.type, !cp()); const toutes = tb.cons.flatMap((c) => tb.voy.map((v) => tb.cell(c, v))).filter(Boolean);
        if (toutes.length) L.pointe = toutes[hasard(toutes.length)].t; break;
      }
      case "hasardSyl": {
        const tb = tableau(connus(), leJour().id, L.type, !cp()); const toutes = tb.cons.flatMap((c) => tb.voy.map((v) => tb.cell(c, v))).filter(Boolean);
        if (toutes.length) { L.zoom = toutes[hasard(toutes.length)]; L.colle = false; } break;
      }
      case "refus": L.colle = false; break;
      case "retourTab": L.zoom = null; break;
      case "oui": case "non": L.rep = t.id === "oui"; if (L.rep === entend(L.items[L.i], L.ph)) L.score++; break;
      case "suivE": case "suivG": case "suivV": case "suivM": fini(); break;
      case "montrer": L.montre = true; break;
      case "suivD": fini(); break;
      case "montrerG": L.rep = -1; break;
      case "aideM": L.aide = true; break;
      case "toutes": L.toutes = !L.toutes; break;
      case "nouv": preparer(); break;
      default: return;
    }
    render();
  };
  preparer(); render();
  return () => { couper(); clearTimeout(peekTimer); el.onclick = null; };
}
const PALETTE = ["#cfe8ff", "#ffe3a3", "#d6f2dc", "#ffd6e2", "#e4dcff", "#ffe0c7"];

export const SONS_LETTRES = [
  { id: "sons", nom: "Sons et lettres", icone: "", couleur: "#ffe3a3", desc: "Lire, entendre et écrire les sons : syllabes, dictée, quelle écriture choisir", mount: sons },
];
export const _sons = { lire, MOTS_LUS, besoins, dechiffrable, sylOrales, inventes, tableau };
