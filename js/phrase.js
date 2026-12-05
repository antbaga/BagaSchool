// Français « Phrase du jour » (CE1 à CM2) : le rituel d'étude de la phrase, projeté au tableau.
// Une phrase, cinq ou six étapes que la classe fait ensemble : lire, trouver le verbe (infinitif, temps),
// trouver le sujet (« C'est … qui »), donner la classe des mots, les groupes (CE2 et après), transformer.
// Les élèves viennent toucher les mots au TBI ; un mauvais choix secoue le mot, le bon se colore.
// Banque de phrases analysées par niveau (js/data/phrases.js) + « Mes phrases » de la prof, gardées sur l'appareil.
// Ce qui n'est pas au programme du niveau reste gris, sans étiquette (ex. préposition avant le CM2).
import { niveauJeux, choisirNiveau } from "./niveau.js";
import { picto } from "./pictos.js";
import { aide } from "./aide.js";
import { FX, fete } from "./anim.js";
import { PHRASES, DEVINE } from "./data/phrases.js";

const NIVS = ["CE1", "CE2", "CM1", "CM2"];
const CLE = "bagaschool-phrase-jour";
// Typographie française : espace fine insécable avant ? ! ; : et à l'intérieur des guillemets (texte affiché seulement).
const typo = (h) => h.replace(/ ([?!;:»])/g, "\u202F$1").replace(/« /g, "«\u202F");
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const lire = () => { try { return JSON.parse(localStorage.getItem(CLE) || "null") ?? {}; } catch { return {}; } };
const ecrire = (v) => { try { localStorage.setItem(CLE, JSON.stringify(v)); } catch { /* stockage plein */ } };

// Classes de mots : [nom, nom court (étiquette), couleur]. NP (nom propre) compte comme un nom.
export const CLASSES = {
  N: ["nom", "nom", "#2f6fd6"], D: ["déterminant", "dét.", "#1f9a5a"], A: ["adjectif", "adj.", "#e07b00"], V: ["verbe", "verbe", "#d0342c"],
  Pr: ["pronom", "pron.", "#8a3fd1"], Adv: ["adverbe", "adv.", "#c2459a"], P: ["préposition", "prép.", "#5f6f86"],
  C: ["conjonction de coordination", "conj. coord.", "#0e93a0"], CS: ["conjonction de subordination", "conj. sub.", "#9a5a2a"],
};
const CLASSES_NIV = { CE1: ["N", "D", "A", "V", "Pr"], CE2: ["N", "D", "A", "V", "Pr", "Adv"], CM1: ["N", "D", "A", "V", "Pr", "Adv", "C"], CM2: ["N", "D", "A", "V", "Pr", "Adv", "P", "C", "CS"] };
const classeDe = (c) => (c === "NP" ? "N" : c);
// Fonctions : ce que la classe voit selon le niveau. [clé affichée, libellé, court, couleur]
const F_AFF = {
  S: ["Sujet", "sujet", "#2f6fd6"], cv: ["Complément du verbe", "compl. du verbe", "#e07b00"], cp: ["Complément de phrase", "compl. de phrase", "#1f9a5a"],
  COD: ["Complément d'objet direct", "COD", "#e07b00"], COI: ["Complément d'objet indirect", "COI", "#b8860b"], cc: ["Complément circonstanciel", "CC", "#1f9a5a"],
  CCT: ["Complément circonstanciel de temps", "CC de temps", "#1f9a5a"], CCL: ["Complément circonstanciel de lieu", "CC de lieu", "#0e93a0"], CCC: ["Complément circonstanciel de cause", "CC de cause", "#5f6f86"],
  ATT: ["Attribut du sujet", "attribut", "#c2459a"],
};
const FONC_NIV = {
  CE1: { S: "S" },
  CE2: { S: "S", COD: "cv", COI: "cv", CCT: "cp", CCL: "cp", CCC: "cp", CC: "cp" },
  CM1: { S: "S", COD: "COD", COI: "COI", CCT: "cc", CCL: "cc", CCC: "cc", CC: "cc" },
  CM2: { S: "S", COD: "COD", COI: "COI", CCT: "CCT", CCL: "CCL", CCC: "CCC", CC: "cc", ATT: "ATT" },
};
export const TEMPS = ["présent", "imparfait", "futur", "passé composé", "passé simple", "plus-que-parfait", "conditionnel présent", "impératif présent"];
const ETAPES = [["lire", "book-open", "Lire"], ["verbe", "zap", "Le verbe"], ["sujet", "users", "Le sujet"], ["classes", "tag", "Classes de mots"], ["groupes", "square-split-horizontal", "Les groupes"], ["transformer", "repeat", "Transformer"]];
const etapesDe = (niv) => ETAPES.filter(([k]) => k !== "groupes" || niv !== "CE1");

// ---------- lecture de la notation ----------
const PONCT = /^[.,!?;:…]$/;
export function analyser(src) {
  const mots = [], groupes = [];
  let g = null;
  for (const brut of String(src).trim().split(/\s+/)) {
    if (brut.startsWith("[")) { g = { f: brut.slice(1), de: mots.length }; continue; }
    let t = brut, ferme = false;
    if (t.endsWith("]")) { ferme = true; t = t.slice(0, -1); }
    const k = t.lastIndexOf("/");
    const m = k >= 0 ? t.slice(0, k) : t, c = k >= 0 ? t.slice(k + 1) : "";
    mots.push({ m, c: PONCT.test(m) ? "" : c });
    if (ferme && g) { g.a = mots.length - 1; groupes.push(g); g = null; }
  }
  // Verbes conjugués : suites de V, avec seulement des adverbes entre deux V (« n'a pas mangé »).
  const verbes = [];
  mots.forEach((w, i) => {
    if (w.c !== "V") return;
    const v = verbes[verbes.length - 1];
    if (v && mots.slice(v.a + 1, i).every((x) => x.c === "Adv")) { v.a = i; v.ids.push(i); } else verbes.push({ de: i, a: i, ids: [i] });
  });
  mots.forEach((w, i) => { w.g = groupes.findIndex((x) => i >= x.de && i <= x.a); w.v = verbes.findIndex((x) => x.ids.includes(i)); });
  return { mots, groupes, verbes };
}
// Texte d'une suite de mots, avec la typographie française (pas d'espace après une apostrophe, avant , et .).
const AVANT_FINE = /^[!?;:]$/;
export function texte(mots) {
  let s = "";
  mots.forEach((w, i) => {
    const m = typeof w === "string" ? w : w.m;
    const prec = i ? (typeof mots[i - 1] === "string" ? mots[i - 1] : mots[i - 1].m) : "";
    if (i && !/'$/.test(prec) && !/^[.,…]$/.test(m)) s += AVANT_FINE.test(m) ? " " : " ";
    s += m;
  });
  return s;
}
export function decouper(s) {
  return String(s).replace(/[’]/g, "'").match(/aujourd'hui|presqu'île|[A-Za-zÀ-ÖØ-öø-ÿœŒæÆ0-9-]+'|[A-Za-zÀ-ÖØ-öø-ÿœŒæÆ0-9-]+|[.,!?;:…]/g) || [];
}
const DEV = Object.fromEntries(Object.entries(DEVINE).flatMap(([c, l]) => l.split(" ").map((m) => [m, c])));
export const devine = (m) => (PONCT.test(m) ? "" : DEV[m.toLowerCase()] ?? "");
// Retour à la notation (pour « Mes phrases »).
export function noter(mots, groupes) {
  return mots.map((w, i) => {
    const deb = groupes.filter((g) => g.de === i).map((g) => `[${g.f} `).join("");
    const fin = groupes.filter((g) => g.a === i).length ? "]" : "";
    return `${deb}${w.m.replace(/[\s/[\]]/g, "")}/${w.c}${fin}`;
  }).join(" ");
}

// « C'est … qui … » pour le sujet du verbe n° k (le k-ième groupe sujet).
const PRON_TONIQUE = { je: "moi", "j'": "moi", tu: "toi", il: "lui", elle: "elle", ils: "eux", elles: "elles", nous: "nous", vous: "vous" };
const DET_PLURIEL = new Set(["les", "des", "mes", "tes", "ses", "nos", "vos", "leurs", "ces", "plusieurs"]);
export function cestQui(P, k) {
  const S = P.groupes.filter((g) => g.f === "S")[k], V = P.verbes[k];
  if (!S || !V || V.a < S.a) return null;
  const sm = P.mots.slice(S.de, S.a + 1);
  let sujet;
  if (sm.length === 1 && sm[0].c === "Pr") { sujet = PRON_TONIQUE[sm[0].m.toLowerCase()]; if (!sujet) return null; }
  else sujet = texte(sm.map((w, i) => (i === 0 && w.c !== "NP" ? w.m.charAt(0).toLowerCase() + w.m.slice(1) : w.m)));
  const lw = sm.map((w) => w.m.toLowerCase());
  const pluriel = sm.some((w) => w.c === "C") || (sm.length === 1 ? ["ils", "elles"].includes(lw[0]) : DET_PLURIEL.has(lw.find((x, i) => sm[i].c === "D") ?? ""));
  // Toute la suite de la phrase jusqu'au sujet suivant (phrase complexe) ou jusqu'au point.
  const Sn = P.groupes.filter((g) => g.f === "S")[k + 1];
  let fin = Sn ? Sn.de - 1 : P.mots.length - 1;
  while (fin > V.a && (!P.mots[fin].c || P.mots[fin].c === "C" || P.mots[fin].c === "CS")) fin--;
  const seg = P.mots.slice(S.a + 1, fin + 1);
  return `${pluriel ? "Ce sont" : "C'est"} ${sujet} qui ${texte(seg)}.`;
}
// Mots changés dans une transformation (absents de la phrase de départ, ou en plus).
function changes(orig, trans) {
  const reste = new Map();
  for (const w of orig) { const k = w.toLowerCase(); reste.set(k, (reste.get(k) ?? 0) + 1); }
  return trans.map((w) => { const k = w.toLowerCase(), n = reste.get(k) ?? 0; if (n > 0 && !PONCT.test(w)) { reste.set(k, n - 1); return [w, false]; } return [w, !PONCT.test(w)]; });
}

function phraseDuJour(el) {
  const sv = lire();
  let niv = NIVS.includes(niveauJeux()) ? niveauJeux() : (niveauJeux() === "CP" ? "CE1" : "CM2");
  let idx = { CE1: 0, CE2: 0, CM1: 0, CM2: 0, ...(sv.i ?? {}) };
  let src = sv.src === "perso" ? "perso" : "banque";
  let perso = Array.isArray(sv.perso) ? sv.perso : [];
  let cursive = !!sv.cursive;
  let etape = "lire", P = null, ph = null;
  // État de la phrase en cours
  let vusV = new Set(), vusS = new Set(), poses = new Map(), verifie = false, vusG = new Set(), selC = null, selF = null, trChoix = 0, trVoir = false;
  let edition = null; // éditeur « Ma phrase »

  const garder = () => ecrire({ i: idx, src, perso, cursive });
  const liste = () => (src === "perso" ? perso.filter((p) => p.niv === niv) : PHRASES[niv]);
  const charger = () => {
    const L = liste();
    if (!L.length) { ph = null; P = null; return; }
    idx[niv] = ((idx[niv] % L.length) + L.length) % L.length;
    ph = L[idx[niv]]; P = analyser(ph.p);
    vusV = new Set(); vusS = new Set(); poses = new Map(); verifie = false; vusG = new Set(); selC = null; selF = null; trChoix = 0; trVoir = false;
    if (!etapesDe(niv).some(([k]) => k === etape)) etape = "lire";
  };
  const classesNiv = () => CLASSES_NIV[niv];
  const aClasser = (w) => w.c && classesNiv().includes(classeDe(w.c));
  const fAff = (f) => FONC_NIV[niv][f] ?? null;
  const groupesNiv = () => P.groupes.map((g, i) => [g, i]).filter(([g]) => fAff(g.f));
  const sujets = () => P.groupes.map((g, i) => [g, i]).filter(([g]) => g.f === "S");

  // ---------- rendu de la phrase ----------
  const motHtml = (w, i) => {
    if (!w.c && PONCT.test(w.m)) return `<span class="pj-m pj-p">${esc(w.m)}</span>`;
    const cls = ["pj-m"];
    let et = "";
    const verbeVu = w.v >= 0 && (vusV.has(w.v) || ["sujet", "groupes"].includes(etape));
    if (verbeVu && etape !== "lire") cls.push("pj-v");
    if (etape === "classes") {
      if (!aClasser(w)) cls.push("pj-gris");
      else {
        const p = poses.get(i);
        if (p) {
          const ok = p.c === classeDe(w.c);
          cls.push("pose");
          if (verifie || p.sol) cls.push(ok ? "ok" : "ko");
          et = `<span class="pj-e" style="--c:${CLASSES[p.c][2]}">${esc(CLASSES[p.c][1])}${w.c === "NP" && ok && (verifie || p.sol) ? " propre" : ""}</span>`;
          cls.push("c-" + p.c);
        } else et = `<span class="pj-e vide">&nbsp;</span>`;
      }
    }
    return `<button type="button" class="${cls.join(" ")}" data-i="${i}"${etape === "classes" && poses.get(i) && aClasser(w) ? ` style="--c:${CLASSES[poses.get(i).c][2]}"` : ""}><span class="pj-t">${esc(w.m)}</span>${et}</button>`;
  };
  const phraseHtml = () => {
    let h = "", i = 0;
    const montrerG = (gi) => (etape === "sujet" && P.groupes[gi].f === "S" && vusS.has(gi)) || (etape === "groupes" && (vusG.has(gi) || vusS.has(gi)) && fAff(P.groupes[gi].f));
    while (i < P.mots.length) {
      const w = P.mots[i];
      const ajoutEsp = (k) => (k > 0 && !/'$/.test(P.mots[k - 1].m) && !/^[.,…]$/.test(P.mots[k].m) ? (AVANT_FINE.test(P.mots[k].m) ? " " : " ") : "");
      if (w.g >= 0 && P.groupes[w.g].de === i) {
        const gi = w.g, g = P.groupes[gi], vu = montrerG(gi), f = fAff(g.f);
        const inner = [];
        for (let k = g.de; k <= g.a; k++) inner.push((k > g.de ? ajoutEsp(k) : "") + motHtml(P.mots[k], k));
        h += ajoutEsp(i) + `<span class="pj-g${vu ? " vu" : ""}" data-g="${gi}"${vu ? ` style="--c:${F_AFF[f][2]}" data-l="${esc(F_AFF[f][1])}"` : ""}>${inner.join("")}</span>`;
        i = g.a + 1;
      } else { h += ajoutEsp(i) + motHtml(w, i); i++; }
    }
    return `<div class="pj-phrase${cursive ? " pj-cursive" : ""}">${h}</div>`;
  };

  // ---------- zone sous la phrase (consignes, réponses) ----------
  const infoHtml = () => {
    if (etape === "lire") return `<p class="pj-consigne">${picto("book-open")} Lisez la phrase à voix haute. Combien de mots ? Où commence-t-elle, où finit-elle ?</p>`;
    if (etape === "verbe") {
      const n = P.verbes.length;
      const puces = P.verbes.map((v, k) => (vusV.has(k)
        ? `<span class="pj-puce v"><b>${esc(texte(v.ids.map((x) => P.mots[x])))}</b> verbe <b>${esc(ph.inf?.[k] ?? "")}</b>${ph.t?.[k] ? ` · ${esc(ph.t[k])}` : ""}</span>`
        : `<span class="pj-puce vide">verbe ${n > 1 ? k + 1 : ""} ?</span>`)).join("");
      return `<p class="pj-consigne">${picto("pointer")} Touchez le verbe conjugué${n > 1 ? `. Il y en a ${n}` : ""}.${aide("Pour le trouver : changer le temps de la phrase (hier…, demain…) fait changer le verbe ; on peut l'encadrer par « ne … pas ».")}</p><div class="pj-puces">${puces}</div>`;
    }
    if (etape === "sujet") {
      const lignes = sujets().map(([g, gi], k) => (vusS.has(gi) ? `<span class="pj-puce s">${esc(cestQui(P, k) ?? texte(P.mots.slice(g.de, g.a + 1)))}</span>` : `<span class="pj-puce vide">sujet ${sujets().length > 1 ? k + 1 : ""} ?</span>`)).join("");
      return `<p class="pj-consigne">${picto("pointer")} Qui fait l'action ? Touchez le sujet du verbe.${aide("On encadre le sujet par « C'est … qui » (ou « Ce sont … qui ») : la phrase doit rester correcte.")}</p><div class="pj-puces">${lignes}</div>`;
    }
    if (etape === "classes") {
      const n = P.mots.filter(aClasser).length;
      const bons = P.mots.filter((w, i) => aClasser(w) && poses.get(i)?.c === classeDe(w.c)).length;
      return `<div class="pj-palette" role="group" aria-label="Classes de mots">${classesNiv().map((c) => `<button type="button" data-c="${c}" class="${selC === c ? "on" : ""}" style="--c:${CLASSES[c][2]}">${esc(CLASSES[c][0])}</button>`).join("")}</div>
        <p class="pj-consigne petit">${selC ? `${picto("pointer")} Touchez les mots qui sont des <b style="color:${CLASSES[selC][2]}">${esc(selC === "C" ? "conjonctions de coordination" : selC === "CS" ? "conjonctions de subordination" : CLASSES[selC][0] + "s")}</b>.` : `${picto("pointer")} Choisissez une classe, puis touchez les mots.`}${verifie ? ` <b class="pj-score">${bons} / ${n}</b>` : ""}</p>`;
    }
    if (etape === "groupes") {
      const fs = [...new Set(Object.values(FONC_NIV[niv]))].filter((f) => P.groupes.some((g) => fAff(g.f) === f) || f === "S");
      return `<div class="pj-palette" role="group" aria-label="Groupes">${fs.map((f) => `<button type="button" data-f="${f}" class="${selF === f ? "on" : ""}" style="--c:${F_AFF[f][2]}">${esc(F_AFF[f][0])}</button>`).join("")}</div>
        <p class="pj-consigne petit">${picto("pointer")} ${selF ? `Touchez un mot du groupe : <b>${esc(F_AFF[selF][0].toLowerCase())}</b>.` : "Choisissez un groupe, puis touchez un de ses mots."}${aide(niv === "CE2" ? "Le complément de phrase se déplace et se supprime ; le complément du verbe, non." : "Le complément circonstanciel se déplace et se supprime ; le COD et le COI, non. Le COI est introduit par une préposition (à, de…).")}</p>`;
    }
    // transformer
    const tr = ph.tr ?? [];
    if (!tr.length) return `<p class="pj-consigne">${picto("repeat")} Pas de transformation prévue pour cette phrase. Proposez-en une à la classe.</p>`;
    const [cons, res] = tr[trChoix] ?? tr[0];
    const avant = decouper(texte(P.mots));
    const apres = changes(avant, decouper(res));
    return `${tr.length > 1 ? `<div class="pj-palette sobre" role="group" aria-label="Transformation">${tr.map(([c], k) => `<button type="button" data-tr="${k}" class="${k === trChoix ? "on" : ""}">${esc(c)}</button>`).join("")}</div>` : ""}
      <p class="pj-cons-tr">${esc(cons)}</p>
      <div class="pj-res${cursive ? " pj-cursive" : ""}${trVoir ? " vu" : ""}" aria-live="polite">${trVoir ? apres.map(([w, ch], k) => `${k && !/'$/.test(apres[k - 1][0]) && !/^[.,…]$/.test(w) ? " " : ""}<span class="${ch ? "pj-ch" : ""}">${esc(w)}</span>`).join("") : `<span class="pj-cache">Écrivez la phrase sur l'ardoise.</span>`}</div>`;
  };
  const actionsHtml = () => {
    const suiv = etapesDe(niv)[etapesDe(niv).findIndex(([k]) => k === etape) + 1];
    const b = [];
    if (etape === "verbe") b.push(`<button type="button" class="pill" data-a="montrer">${picto("eye")} Montrer</button>`);
    if (etape === "sujet") b.push(`<button type="button" class="pill" data-a="montrer">${picto("eye")} Montrer</button>`);
    if (etape === "classes") b.push(`<span class="colle"><button type="button" class="pill" data-a="verifier">${picto("circle-check")} Vérifier</button><button type="button" class="pill" data-a="solution">${picto("eye")} Solution</button><button type="button" class="pill" data-a="effacer">${picto("eraser")} Effacer</button></span>`);
    if (etape === "groupes") b.push(`<button type="button" class="pill" data-a="montrer">${picto("eye")} Tout montrer</button>`);
    if (etape === "transformer" && (ph.tr ?? []).length) b.push(`<button type="button" class="pill${trVoir ? " on" : ""}" data-a="montrer">${picto(trVoir ? "eye-off" : "eye")} ${trVoir ? "Cacher" : "Montrer la phrase"}</button>`);
    if (suiv) b.push(`<button type="button" class="big-btn pj-suiv" data-etape="${suiv[0]}">${esc(suiv[2])} ${picto("chevron-right")}</button>`);
    else b.push(`<button type="button" class="big-btn pj-suiv" data-a="autre">${picto("dices")} Une autre phrase</button>`);
    return b.join("");
  };

  // ---------- rendu ----------
  const enTete = () => {
    const L = liste();
    return `<div class="tool-top wrap pj-top">
      <div class="seg niv-seg" role="group" aria-label="Niveau">${NIVS.map((n) => `<button type="button" data-niv="${n}" class="${n === niv ? "on" : ""}">${n}</button>`).join("")}</div>
      <span class="colle"><button type="button" class="pill${src === "banque" ? " on" : ""}" data-src="banque">${picto("library")} Banque</button><button type="button" class="pill${src === "perso" ? " on" : ""}" data-src="perso">${picto("square-pen")} Mes phrases</button></span>
      ${L.length ? `<span class="colle"><button type="button" class="pill" data-a="prec" aria-label="Phrase précédente">${picto("chevron-left")}</button><span class="pill pj-num">${idx[niv] + 1} / ${L.length}</span><button type="button" class="pill" data-a="suiv" aria-label="Phrase suivante">${picto("chevron-right")}</button><button type="button" class="pill" data-a="hasard" aria-label="Phrase au hasard">${picto("dices")}</button></span>` : ""}
      <span class="colle"><button type="button" class="pill" data-a="nouvelle">${picto("plus")} Ma phrase</button>${src === "perso" && ph ? `<button type="button" class="pill" data-a="modifier" aria-label="Modifier cette phrase">${picto("pencil")}</button><button type="button" class="pill" data-a="supprimer" aria-label="Supprimer cette phrase">${picto("trash-2")}</button>` : ""}</span>
      <button type="button" class="pill${cursive ? " on" : ""}" data-a="cursive" aria-pressed="${cursive}">${picto("pen-line")} Cursive</button>
    </div>
    <div class="tool-top pj-etapes-l"><div class="seg pj-etapes" role="group" aria-label="Étapes">${etapesDe(niv).map(([k, ic, nom], n) => `<button type="button" data-etape="${k}" class="${k === etape ? "on" : ""}"><b>${n + 1}</b> ${esc(nom)}</button>`).join("")}</div></div>`;
  };
  const render = () => {
    if (edition) return rendreEditeur();
    el.innerHTML = typo(`<div class="pj">${enTete()}${P ? `<div class="pj-scene">${phraseHtml()}<div class="pj-info">${infoHtml()}</div></div><div class="pj-actions">${actionsHtml()}</div>`
      : `<div class="pj-scene"><div class="pj-vide">${picto("square-pen")}<p>Pas encore de phrase en ${niv}.</p><button type="button" class="big-btn" data-a="nouvelle">${picto("plus")} Créer ma phrase</button></div></div>`}</div>`);
  };
  const rendrePartiel = () => {
    if (!P) return render();
    const sc = el.querySelector(".pj-scene");
    if (!sc) return render();
    sc.innerHTML = typo(`${phraseHtml()}<div class="pj-info">${infoHtml()}</div>`);
    const ac = el.querySelector(".pj-actions"); if (ac) ac.innerHTML = typo(actionsHtml());
  };
  const secouer = (n) => n && FX.faux(n);
  const briller = (sel) => el.querySelectorAll(sel).forEach((n) => FX.juste(n));

  // ---------- éditeur « Ma phrase » ----------
  const nouvelleEdition = (base) => {
    if (base) { const A = analyser(base.p); return { i: perso.indexOf(base), texte: texte(A.mots), mots: A.mots.map(({ m, c }) => ({ m, c })), groupes: A.groupes.map(({ f, de, a }) => ({ f, de, a })), inf: [...(base.inf ?? [])], t: [...(base.t ?? [])], tr: (base.tr ?? []).map((x) => [...x]), selC: null, selF: null, debut: null, niv: base.niv }; }
    return { i: -1, texte: "", mots: [], groupes: [], inf: [], t: [], tr: [["", ""], ["", ""]], selC: null, selF: null, debut: null, niv };
  };
  const verbesEd = () => analyser(noter(edition.mots, edition.groupes)).verbes;
  const rendreEditeur = () => {
    const E = edition;
    const motsH = E.mots.map((w, i) => {
      if (PONCT.test(w.m)) return `<span class="pj-ed-m p">${esc(w.m)}</span>`;
      const g = E.groupes.find((x) => i >= x.de && i <= x.a);
      const c = w.c ? CLASSES[classeDe(w.c)] : null;
      return `<button type="button" class="pj-ed-m${E.debut === i ? " debut" : ""}${g ? " dans-g" : ""}" data-em="${i}" style="${c ? `--c:${c[2]};` : ""}${g ? `--gc:${F_AFF[FONC_NIV.CM2[g.f] ?? "cc"][2]}` : ""}"><span>${esc(w.m)}</span><small>${c ? esc(c[1]) : "?"}</small>${g && g.de === i ? `<i class="pj-ed-gl">${esc(F_AFF[FONC_NIV.CM2[g.f] ?? "cc"][1])}</i>` : ""}</button>`;
    }).join("");
    const V = E.mots.length ? verbesEd() : [];
    const FE = [["S", "Sujet"], ["COD", "COD"], ["COI", "COI"], ["CCT", "CC de temps"], ["CCL", "CC de lieu"], ["CCC", "CC de cause"], ["CC", "CC (autre)"], ["ATT", "Attribut"]];
    el.innerHTML = `<div class="pj pj-ed" data-mv-ignore>
      <div class="pj-ed-tete"><b>${E.i >= 0 ? "Modifier ma phrase" : "Ma phrase"}</b><span class="colle"><button type="button" class="pill" data-e="annuler">${picto("x")} Annuler</button><button type="button" class="pill on" data-e="enregistrer" ${E.mots.length ? "" : "disabled"}>${picto("save")} Enregistrer</button></span></div>
      <label class="pj-ed-l">1. La phrase <span class="hint">(pour ${esc(E.niv)})</span><textarea data-e="texte" rows="2" maxlength="220" placeholder="Ex. : Le petit chat dort sur le canapé.">${esc(E.texte)}</textarea></label>
      ${E.mots.length ? `
      <div class="pj-ed-l">2. Les classes de mots ${aide("Choisis une classe puis touche les mots. Les mots fréquents (déterminants, pronoms…) sont déjà reconnus : vérifie-les. Un mot sans classe reste gris pour les élèves.")}
        <div class="pj-palette petit">${Object.entries(CLASSES).map(([c, [nom]]) => `<button type="button" data-ec="${c}" class="${E.selC === c ? "on" : ""}" style="--c:${CLASSES[c][2]}">${esc(nom)}</button>`).join("")}<button type="button" data-ec="NP" class="${E.selC === "NP" ? "on" : ""}" style="--c:${CLASSES.N[2]}">nom propre</button><button type="button" data-ec="" class="${E.selC === "" ? "on" : ""}">sans classe</button></div>
      </div>
      <div class="pj-ed-l">3. Les groupes ${aide("Choisis une fonction, touche le premier mot du groupe puis le dernier. Toucher un mot d'un groupe sans fonction choisie retire le groupe. L'outil n'affiche que les fonctions du niveau.")}
        <div class="pj-palette petit">${FE.map(([f, nom]) => `<button type="button" data-ef="${f}" class="${E.selF === f ? "on" : ""}" style="--c:${F_AFF[FONC_NIV.CM2[f] ?? "cc"][2]}">${esc(nom)}</button>`).join("")}</div>
      </div>
      <div class="pj-ed-mots">${motsH}</div>
      <div class="pj-ed-l">4. ${V.length ? (V.length > 1 ? "Les verbes" : "Le verbe") : "Le verbe"}
        ${V.length ? V.map((v, k) => `<div class="pj-ed-v"><b>${esc(texte(v.ids.map((x) => E.mots[x])))}</b><input data-e="inf" data-k="${k}" value="${esc(E.inf[k] ?? "")}" placeholder="infinitif" maxlength="30"><select data-e="t" data-k="${k}"><option value="">temps…</option>${TEMPS.map((t) => `<option ${E.t[k] === t ? "selected" : ""}>${t}</option>`).join("")}</select></div>`).join("") : `<p class="hint">Donne la classe « verbe » au verbe conjugué (et à son auxiliaire).</p>`}
      </div>
      <div class="pj-ed-l">5. Transformations <span class="hint">(facultatif)</span>
        ${[0, 1].map((k) => `<div class="pj-ed-tr"><input data-e="trc" data-k="${k}" value="${esc(E.tr[k]?.[0] ?? "")}" placeholder="Consigne (ex. : Au futur)" maxlength="60"><input data-e="trp" data-k="${k}" value="${esc(E.tr[k]?.[1] ?? "")}" placeholder="Phrase transformée" maxlength="220"></div>`).join("")}
      </div>` : ""}
    </div>`;
  };
  const enregistrer = () => {
    const E = edition, V = verbesEd();
    const obj = { niv: E.niv, p: noter(E.mots, E.groupes), inf: V.map((_, k) => (E.inf[k] ?? "").trim()), t: V.map((_, k) => E.t[k] ?? ""), tr: E.tr.filter(([c, p]) => c.trim() && p.trim()).map(([c, p]) => [c.trim(), p.trim()]) };
    if (E.i >= 0) perso[E.i] = obj; else perso.push(obj);
    src = "perso"; niv = E.niv;
    idx[niv] = perso.filter((p) => p.niv === niv).indexOf(obj);
    edition = null; garder(); charger(); render();
  };
  const clicEditeur = (e) => {
    const E = edition;
    const b = e.target.closest("[data-e]");
    if (b?.dataset.e === "annuler") { edition = null; return render(); }
    if (b?.dataset.e === "enregistrer") return enregistrer();
    const c = e.target.closest("[data-ec]");
    if (c) { E.selC = E.selC === c.dataset.ec ? null : c.dataset.ec; E.selF = null; E.debut = null; return rendreEditeur(); }
    const f = e.target.closest("[data-ef]");
    if (f) { E.selF = E.selF === f.dataset.ef ? null : f.dataset.ef; E.selC = null; E.debut = null; return rendreEditeur(); }
    const m = e.target.closest("[data-em]");
    if (!m) return;
    const i = +m.dataset.em;
    if (E.selC != null) { E.mots[i].c = E.mots[i].c === E.selC && E.selC ? "" : E.selC; return rendreEditeur(); }
    if (E.selF) {
      if (E.debut == null) { E.debut = i; return rendreEditeur(); }
      const de = Math.min(E.debut, i), a = Math.max(E.debut, i);
      E.groupes = E.groupes.filter((g) => g.a < de || g.de > a);
      E.groupes.push({ f: E.selF, de, a }); E.groupes.sort((x, y) => x.de - y.de); E.debut = null;
      return rendreEditeur();
    }
    const g = E.groupes.findIndex((x) => i >= x.de && i <= x.a);
    if (g >= 0) { E.groupes.splice(g, 1); rendreEditeur(); }
  };
  const saisieEditeur = (e) => {
    const E = edition, k = +e.target.dataset.k;
    switch (e.target.dataset.e) {
      case "texte": {
        E.texte = e.target.value;
        const ancien = new Map(E.mots.map((w) => [w.m, w.c]));
        E.mots = decouper(E.texte).map((m) => ({ m, c: ancien.has(m) ? ancien.get(m) : devine(m) }));
        E.groupes = []; E.debut = null;
        // Le reste de l'éditeur suit la phrase : on le redessine sans perdre le curseur de la zone de texte.
        const ta = e.target, pos = ta.selectionStart;
        rendreEditeur();
        const t2 = el.querySelector('textarea[data-e="texte"]'); if (t2) { t2.focus(); t2.setSelectionRange(pos, pos); }
        return;
      }
      case "inf": E.inf[k] = e.target.value; return;
      case "t": E.t[k] = e.target.value; return;
      case "trc": (E.tr[k] ??= ["", ""])[0] = e.target.value; return;
      case "trp": (E.tr[k] ??= ["", ""])[1] = e.target.value; return;
    }
  };

  // ---------- interactions ----------
  const toucherMot = (i, n) => {
    const w = P.mots[i];
    if (etape === "verbe") {
      if (w.v >= 0) { if (!vusV.has(w.v)) { vusV.add(w.v); rendrePartiel(); briller(".pj-puce.v:last-of-type"); if (vusV.size === P.verbes.length) fete(); } }
      else secouer(n);
      return;
    }
    if (etape === "sujet") {
      const gi = w.g;
      if (gi >= 0 && P.groupes[gi].f === "S") { if (!vusS.has(gi)) { vusS.add(gi); rendrePartiel(); briller(`.pj-g[data-g="${gi}"]`); if (sujets().every(([, x]) => vusS.has(x))) fete(); } }
      else secouer(n);
      return;
    }
    if (etape === "classes") {
      if (!aClasser(w)) return;
      if (!selC) { secouer(el.querySelector(".pj-palette")); return; }
      const p = poses.get(i);
      if (p && p.c === selC) poses.delete(i); else poses.set(i, { c: selC });
      if (verifie) { const ok = classeDe(w.c) === selC; rendrePartiel(); const nn = el.querySelector(`.pj-m[data-i="${i}"]`); ok ? FX.juste(nn) : FX.faux(nn); if (P.mots.every((x, j) => !aClasser(x) || poses.get(j)?.c === classeDe(x.c))) fete(); return; }
      rendrePartiel();
      return;
    }
    if (etape === "groupes") {
      const gi = w.g;
      if (!selF) { secouer(el.querySelector(".pj-palette")); return; }
      if (gi >= 0 && fAff(P.groupes[gi].f) === selF) { if (!vusG.has(gi) && !vusS.has(gi)) { vusG.add(gi); rendrePartiel(); briller(`.pj-g[data-g="${gi}"]`); if (groupesNiv().every(([, x]) => vusG.has(x) || vusS.has(x))) fete(); } }
      else secouer(n.closest(".pj-g") ?? n);
    }
  };

  el.onclick = (e) => {
    if (edition) return clicEditeur(e);
    const nv = e.target.closest("[data-niv]");
    if (nv) { niv = nv.dataset.niv; choisirNiveau(niv); charger(); return render(); }
    const s = e.target.closest("[data-src]");
    if (s) { src = s.dataset.src; garder(); charger(); return render(); }
    const et = e.target.closest("[data-etape]");
    if (et) { etape = et.dataset.etape; selC = null; selF = null; render(); el.querySelector(".pj-info") && FX.question(el.querySelector(".pj-info")); return; }
    const m = e.target.closest(".pj-m[data-i]");
    if (m) return toucherMot(+m.dataset.i, m);
    const c = e.target.closest("[data-c]");
    if (c) { selC = selC === c.dataset.c ? null : c.dataset.c; return rendrePartiel(); }
    const f = e.target.closest("[data-f]");
    if (f) { selF = selF === f.dataset.f ? null : f.dataset.f; return rendrePartiel(); }
    const t = e.target.closest("[data-tr]");
    if (t) { trChoix = +t.dataset.tr; trVoir = false; return rendrePartiel(); }
    const a = e.target.closest("[data-a]")?.dataset.a;
    if (!a) return;
    const L = liste();
    switch (a) {
      case "prec": idx[niv]--; garder(); charger(); etape = "lire"; return render();
      case "suiv": idx[niv]++; garder(); charger(); etape = "lire"; return render();
      case "autre":
      case "hasard": if (L.length > 1) { let n; do n = Math.floor(Math.random() * L.length); while (n === idx[niv]); idx[niv] = n; } garder(); charger(); etape = "lire"; return render();
      case "cursive": cursive = !cursive; garder(); return render();
      case "nouvelle": edition = nouvelleEdition(null); render(); el.querySelector("textarea")?.focus(); return;
      case "modifier": if (ph && src === "perso") { edition = nouvelleEdition(ph); render(); } return;
      case "supprimer":
        if (ph && src === "perso") {
          const b = e.target.closest("[data-a]");
          if (!b.classList.contains("confirme")) { b.classList.add("confirme"); b.innerHTML = `${picto("trash-2")} Supprimer ?`; setTimeout(() => b.isConnected && render(), 3000); return; }
          perso.splice(perso.indexOf(ph), 1); garder(); charger(); render();
        }
        return;
      case "montrer":
        if (etape === "verbe") { P.verbes.forEach((_, k) => vusV.add(k)); return rendrePartiel(); }
        if (etape === "sujet") { sujets().forEach(([, gi]) => vusS.add(gi)); return rendrePartiel(); }
        if (etape === "groupes") { groupesNiv().forEach(([, gi]) => vusG.add(gi)); return rendrePartiel(); }
        if (etape === "transformer") { trVoir = !trVoir; return rendrePartiel(); }
        return;
      case "verifier": {
        verifie = true; rendrePartiel();
        el.querySelectorAll(".pj-m.ko").forEach((n) => FX.faux(n));
        if (P.mots.every((x, j) => !aClasser(x) || poses.get(j)?.c === classeDe(x.c))) fete();
        return;
      }
      case "solution": P.mots.forEach((w, i) => { if (aClasser(w)) poses.set(i, { c: classeDe(w.c), sol: true }); }); verifie = true; return rendrePartiel();
      case "effacer": poses = new Map(); verifie = false; return rendrePartiel();
    }
  };
  el.oninput = (e) => { if (edition) saisieEditeur(e); };
  el.onchange = (e) => { if (edition && e.target.matches("select")) saisieEditeur(e); };
  charger(); render();
  return () => garder();
}

export const PHRASE_JOUR = { id: "phrase-jour", nom: "Phrase du jour", couleur: "#ffe3a3", niveaux: NIVS, desc: "Verbe, sujet, classes de mots, groupes, transformations : le rituel au tableau", motsCles: "phrase du jour étude de la phrase grammaire verbe sujet nature classe de mots fonction COD COI complément circonstanciel transformer rituel", mount: phraseDuJour };
