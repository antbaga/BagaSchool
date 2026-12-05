// Maths « Problème du jour » (CP à CM2) : la résolution de problèmes au quotidien, projetée.
// Deux façons de faire, d'après les guides Éduscol (« Pour enseigner les nombres, le calcul et la résolution de problèmes
// au CP », « La résolution de problèmes mathématiques au cours moyen ») :
// - Problème du jour : un problème, traité en 4 temps (comprendre, modéliser, calculer, répondre), question cachée
//   d'abord si on veut (la classe imagine la question), données surlignées, idée de schéma, temps de recherche.
// - Série flash : plusieurs problèmes courts à la suite, un temps par problème, réponses sur l'ardoise ou le cahier,
//   correction à la fin (une dizaine de problèmes par semaine au moins, dit le guide du CM).
// Les énoncés viennent de la banque du générateur « Problèmes » (js/imprimer-pb.js) : mêmes types, mêmes niveaux.
import { NIVEAUX_JEUX, niveauJeux, choisirNiveau } from "./niveau.js";
import { picto } from "./pictos.js";
import { aide } from "./aide.js";
import { FX } from "./anim.js";
import { MODELES, TYPES, contexte } from "./imprimer-pb.js";

const CLE = "bagaschool-probleme-jour";
// Typographie française : espace fine insécable avant ? ! ; : et à l'intérieur des guillemets (texte affiché seulement).
const typo = (h) => h.replace(/ ([?!;:»])/g, "\u202F$1").replace(/« /g, "«\u202F");
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const lire = () => { try { return JSON.parse(localStorage.getItem(CLE) || "null") ?? {}; } catch { return {}; } };
const ecrire = (v) => { try { localStorage.setItem(CLE, JSON.stringify(v)); } catch { /* stockage plein */ } };
const choisir = (a) => a[Math.floor(Math.random() * a.length)];

// Idée de schéma selon le type (guide CM : barres, droite numérique ou ligne du temps, tableau, arbre).
const SCHEMAS = {
  ajout: ["Un schéma en barres : les parties et le tout.", "schemas-barres"],
  comp: ["Deux barres l'une sous l'autre : on compare, on cherche l'écart.", "schemas-barres"],
  mult: ["Une barre partagée en parts égales, ou un tableau.", "schemas-barres"],
  div: ["Une barre partagée en parts égales : combien de parts, ou combien dans chaque part ?", "schemas-barres"],
  argent: ["Un schéma en barres : ce qu'on a, ce qu'on dépense, ce qui reste.", "schemas-barres"],
  durees: ["Une ligne du temps : on place le début, la fin, et on compte les bonds.", null],
  mesures: ["Un schéma en barres avec les longueurs, les masses ou les contenances.", "schemas-barres"],
  etapes: ["Un schéma par étape : d'abord ce qu'on peut trouver tout de suite, puis la question.", "schemas-barres"],
  prop: ["Un tableau de proportionnalité, avec des flèches.", "proportionnalite"],
  frac: ["Une barre partagée en parts égales (le dénominateur), on colorie les parts.", "schemas-barres"],
};
const PHASES = [["comprendre", "Comprendre"], ["modeliser", "Modéliser"], ["calculer", "Calculer"], ["repondre", "Répondre"]];
const DUREES_RECH = [[120, "2 min"], [180, "3 min"], [300, "5 min"], [600, "10 min"]];
const DUREES_FLASH = [[30, "30 s"], [60, "1 min"], [90, "1 min 30"], [120, "2 min"], [0, "Libre"]];
const NB_FLASH = [5, 8, 10];

// Tire un problème du type voulu (ou de n'importe quel type du niveau) ; modele = garder le même modèle (autres nombres).
function tirer(L, type, modele, eviter) {
  const pool = MODELES.filter((m) => L >= m.n[0] && L <= m.n[1] && (type === "tous" ? true : m.t === type) && TYPES.some(([k, , min]) => k === m.t && L >= (min ?? 0)));
  if (!pool.length) return null;
  for (let essai = 0; essai < 60; essai++) {
    const m = modele && pool.includes(modele) ? modele : choisir(pool.length > 1 && eviter ? pool.filter((x) => x !== eviter) : pool);
    const r = m.f(contexte(Math.random, L));
    if (r) return { ...r, t: m.t, m: MODELES.indexOf(m) };
  }
  return null;
}
// Sépare la question (dernière phrase interrogative) du reste de l'énoncé.
function couper(txt) {
  const t = txt.trim();
  if (!t.endsWith("?")) return null;
  const k = Math.max(t.lastIndexOf(". ", t.length - 2), t.lastIndexOf("! ", t.length - 2));
  return k > 0 ? [t.slice(0, k + 1), t.slice(k + 2)] : null;
}
// Surligne les données (nombres, avec leur unité courte s'il y en a une).
const surligner = (s) => esc(s).replace(/\d+[  ]h(?:[  ]\d{1,2}(?:[  ]min)?)?(?![\wÀ-ÿ])|\d+(?:[   ]\d{3})*(?:,\d+)?(?:[   ]?(?:€|cm|mm|km|kg|mL|cL|min|m|g|L|h|s)(?![\wÀ-ÿ]))?/g, (x) => `<mark>${x}</mark>`);
const fmtTemps = (s) => (s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : `${s} s`);

function problemeDuJour(el) {
  const sv = lire();
  let niv = niveauJeux();
  let mode = sv.mode === "flash" ? "flash" : "jour";
  let type = sv.type ?? "tous";
  let dureeR = sv.dureeR ?? 180, dureeF = sv.dureeF ?? 60, nbF = sv.nbF ?? 8, cacherQ = sv.cacherQ ?? true;
  // Problème du jour
  let pb = sv.pb && sv.pb.niv === niv ? sv.pb : null, phase = "comprendre", qVue = false, donnees = false, idee = false, voirRep = false;
  // Minuteur partagé (recherche ou flash)
  let reste = 0, total = 0, tic = null, enPause = false;
  // Série flash
  let serie = null; // { items, k, fin, corr }

  const garder = () => ecrire({ mode, type, dureeR, dureeF, nbF, cacherQ, pb });
  const L = () => NIVEAUX_JEUX.indexOf(niv);
  const typesNiv = () => TYPES.filter(([, , min]) => L() >= (min ?? 0));
  const arreter = () => { clearInterval(tic); tic = null; };
  const demarrer = (sec, fini) => {
    arreter(); total = sec; reste = sec; enPause = false;
    if (!sec) return;
    tic = setInterval(() => {
      if (enPause) return;
      reste = Math.max(0, reste - 1);
      majMinuteur();
      if (!reste) { arreter(); fini?.(); }
    }, 1000);
  };
  const minuteurHtml = () => (total ? `<div class="pdj-minut${reste <= 10 && reste ? " fin" : ""}${!reste ? " zero" : ""}" style="--p:${total ? reste / total : 0}"><span class="pdj-barre"><i></i></span><b>${!reste ? "Temps écoulé" : fmtTemps(reste)}</b>${reste ? `<button type="button" class="pill" data-a="pause" aria-label="${enPause ? "Reprendre" : "Pause"}">${picto(enPause ? "play" : "pause")}</button>` : ""}</div>` : "");
  const majMinuteur = () => { const m = el.querySelector(".pdj-minut-z"); if (m) m.innerHTML = minuteurHtml(); };

  const nouveau = (memeModele = false) => {
    const modele = memeModele && pb ? MODELES[pb.m] : null;
    const r = tirer(L(), type, modele, pb ? MODELES[pb.m] : null);
    pb = r ? { ...r, niv } : null;
    phase = "comprendre"; qVue = !cacherQ; donnees = false; idee = false; voirRep = false; arreter(); total = 0;
    garder();
  };

  // ---------- en-tête (réglages de la prof) ----------
  const enTete = () => `<div class="tool-top wrap">
      <div class="seg niv-seg" role="group" aria-label="Niveau">${NIVEAUX_JEUX.map((n) => `<button type="button" data-niv="${n}" class="${n === niv ? "on" : ""}">${n}</button>`).join("")}</div>
      <span class="colle"><button type="button" class="pill${mode === "jour" ? " on" : ""}" data-mode="jour">${picto("target")} Problème du jour</button><button type="button" class="pill${mode === "flash" ? " on" : ""}" data-mode="flash">${picto("zap")} Série flash</button></span>
      <select class="pdj-type" aria-label="Type de problème"><option value="tous">Tous les types</option>${typesNiv().map(([k, nom]) => `<option value="${k}" ${k === type ? "selected" : ""}>${esc(nom)}</option>`).join("")}</select>
      ${mode === "jour" ? `<button type="button" class="pill${cacherQ ? " on" : ""}" data-a="cacherq" aria-pressed="${cacherQ}">${picto("eye-off")} Question cachée</button>${aide("La question n'apparaît qu'après un premier temps : la classe raconte la situation et imagine la question. Cela oblige à comprendre avant de calculer.")}` : ""}
    </div>`;

  // ---------- Problème du jour ----------
  const enonceHtml = () => {
    const parts = couper(pb.texte);
    const f = donnees ? surligner : esc;
    if (!parts) return `<p class="pdj-enonce">${f(pb.texte)}</p>`;
    return `<p class="pdj-enonce">${f(parts[0])} ${qVue ? `<span class="pdj-q">${f(parts[1])}</span>` : `<button type="button" class="pdj-qcache" data-a="voirq">${picto("circle-help")} Quelle est la question ?</button>`}</p>`;
  };
  const phaseHtml = () => {
    const sch = SCHEMAS[pb.t] ?? SCHEMAS.ajout;
    if (phase === "comprendre") return `<p class="pdj-consigne">${picto("message-circle")} Racontez l'histoire avec vos mots. Qu'est-ce qu'on cherche ? Quelles données sont utiles ?</p>
      <div class="pdj-boutons"><button type="button" class="pill${donnees ? " on" : ""}" data-a="donnees">${picto("highlighter")} Surligner les données</button></div>`;
    if (phase === "modeliser") return `<p class="pdj-consigne">${picto("pencil")} Représentez le problème : un schéma, un dessin simple, un tableau.</p>
      <div class="pdj-boutons">${idee ? `<span class="pdj-idee">${picto("lightbulb")} ${esc(sch[0])}</span>` : `<button type="button" class="pill" data-a="idee">${picto("lightbulb")} Une idée de schéma</button>`}${sch[1] ? `<a class="pill" href="#/outils/${sch[1]}">${picto("square-split-horizontal")} Ouvrir ${sch[1] === "proportionnalite" ? "la proportionnalité" : "les schémas en barres"}</a>` : ""}</div>`;
    if (phase === "calculer") return `<p class="pdj-consigne">${picto("calculator")} Cherchez seuls, sur l'ardoise ou au brouillon.</p>
      <div class="pdj-boutons"><span class="colle">${DUREES_RECH.map(([s, l]) => `<button type="button" class="pill${total === s && tic ? " on" : ""}" data-rech="${s}">${picto("timer")} ${l}</button>`).join("")}</span></div>
      <div class="pdj-minut-z">${minuteurHtml()}</div>`;
    return `<p class="pdj-consigne">${picto("circle-check")} Le résultat est-il possible ? Écrivez une phrase réponse.</p>
      ${voirRep ? `<div class="pdj-sol"><div class="pdj-calc">${pb.calculs.map((c) => `<span>${esc(c)}</span>`).join("")}</div><p class="pdj-rep">${esc(pb.reponse)}</p></div>` : `<div class="pdj-boutons"><button type="button" class="big-btn soft" data-a="voirrep">${picto("eye")} Montrer la solution</button></div>`}`;
  };
  const rendreJour = () => {
    if (!pb || pb.niv !== niv) nouveau();
    if (!pb) return `<div class="pdj-scene"><p class="pdj-consigne">Pas de problème de ce type pour le ${niv}.</p></div>`;
    const i = PHASES.findIndex(([k]) => k === phase), suiv = PHASES[i + 1];
    return `<div class="tool-top"><div class="seg pj-etapes" role="group" aria-label="Étapes">${PHASES.map(([k, nom], n) => `<button type="button" data-phase="${k}" class="${k === phase ? "on" : ""}"><b>${n + 1}</b> ${nom}</button>`).join("")}</div></div>
      <div class="pdj-scene"><div class="pdj-carte">${enonceHtml()}</div><div class="pdj-phase">${phaseHtml()}</div></div>
      <div class="pdj-actions"><span class="colle"><button type="button" class="pill" data-a="nouveau">${picto("dices")} Autre problème</button><button type="button" class="pill" data-a="memes">${picto("refresh-cw")} Autres nombres</button></span>${suiv ? `<button type="button" class="big-btn" data-phase="${suiv[0]}">${suiv[1]} ${picto("chevron-right")}</button>` : ""}</div>`;
  };

  // ---------- Série flash ----------
  const rendreFlash = () => {
    if (!serie) {
      return `<div class="pdj-scene"><div class="pdj-prep">
        <p class="pdj-prep-t">${picto("zap")} Série flash</p>
        <p class="pdj-consigne">Des problèmes courts, l'un après l'autre. Les élèves notent le numéro et la réponse sur l'ardoise ou le cahier. Correction à la fin.</p>
        <div class="pdj-prep-l"><span>Nombre de problèmes</span><span class="colle">${NB_FLASH.map((n) => `<button type="button" class="pill${n === nbF ? " on" : ""}" data-nbf="${n}">${n}</button>`).join("")}</span></div>
        <div class="pdj-prep-l"><span>Temps par problème</span><span class="colle">${DUREES_FLASH.map(([s, l]) => `<button type="button" class="pill${s === dureeF ? " on" : ""}" data-dureef="${s}">${l}</button>`).join("")}</span></div>
        <button type="button" class="big-btn" data-a="lancer">${picto("play")} Lancer la série</button>
      </div></div>`;
    }
    if (serie.fin) {
      const k = serie.corr;
      return `<div class="pdj-scene">
        <p class="pdj-prep-t">${picto("circle-check")} Correction</p>
        <div class="pdj-corr">${serie.items.map((it, n) => `<div class="pdj-corr-i${n <= k ? " vu" : ""}"><b class="pdj-n">${n + 1}</b><p>${esc(it.texte)}</p>${n <= k ? `<p class="pdj-corr-r"><span>${it.calculs.map(esc).join(" · ")}</span><b>${esc(it.reponse)}</b></p>` : ""}</div>`).join("")}</div>
      </div>
      <div class="pdj-actions"><span class="colle"><button type="button" class="pill" data-a="corrsuiv" ${k >= serie.items.length - 1 ? "disabled" : ""}>${picto("eye")} Réponse suivante</button><button type="button" class="pill" data-a="corrtout">${picto("list")} Toutes les réponses</button></span><button type="button" class="big-btn" data-a="refaire">${picto("refresh-cw")} Nouvelle série</button></div>`;
    }
    const it = serie.items[serie.k];
    return `<div class="pdj-scene">
        <div class="pdj-flash-n">${serie.items.map((_, n) => `<i class="${n < serie.k ? "fait" : n === serie.k ? "en" : ""}"></i>`).join("")}</div>
        <div class="pdj-carte pdj-fl"><b class="pdj-n gros">${serie.k + 1}</b><p class="pdj-enonce">${esc(it.texte)}</p></div>
        <div class="pdj-minut-z">${minuteurHtml()}</div>
      </div>
      <div class="pdj-actions"><button type="button" class="pill" data-a="arreter">${picto("x")} Arrêter</button><button type="button" class="big-btn" data-a="flashsuiv">${serie.k < serie.items.length - 1 ? `Problème suivant ${picto("chevron-right")}` : `${picto("circle-check")} Correction`}</button></div>`;
  };
  const lancerFlash = () => {
    const items = [];
    let dernier = null;
    for (let n = 0, essai = 0; items.length < nbF && essai < 200; essai++, n++) {
      const t = type === "tous" ? choisir(typesNiv().filter(([k]) => k !== "etapes").map(([k]) => k)) : type;
      const r = tirer(L(), t, null, dernier);
      if (r && !items.some((x) => x.texte === r.texte)) { items.push(r); dernier = MODELES[r.m]; }
    }
    serie = { items, k: 0, fin: false, corr: -1 };
    demarrerFlash();
  };
  const demarrerFlash = () => demarrer(dureeF, () => { if (serie && !serie.fin) { allerFlash(serie.k + 1); } });
  const allerFlash = (k) => {
    if (!serie) return;
    if (k >= serie.items.length) { serie.fin = true; arreter(); total = 0; render(); return; }
    serie.k = k; render(); FX.question(el.querySelector(".pdj-carte")); demarrerFlash();
  };

  const render = () => {
    el.innerHTML = typo(`<div class="pdj">${enTete()}${mode === "jour" ? rendreJour() : rendreFlash()}</div>`);
  };
  const rendrePhase = () => {
    const p = el.querySelector(".pdj-phase"); if (!p) return render();
    p.innerHTML = typo(phaseHtml());
    el.querySelector(".pdj-carte").innerHTML = typo(enonceHtml());
  };

  el.onclick = (e) => {
    const nv = e.target.closest("[data-niv]");
    if (nv) { niv = nv.dataset.niv; choisirNiveau(niv); if (!typesNiv().some(([k]) => k === type)) type = "tous"; serie = null; arreter(); total = 0; nouveau(); return render(); }
    const md = e.target.closest("[data-mode]");
    if (md) { mode = md.dataset.mode; serie = null; arreter(); total = 0; garder(); return render(); }
    const ph = e.target.closest("[data-phase]");
    if (ph) { phase = ph.dataset.phase; if (phase !== "calculer") { arreter(); total = 0; } render(); FX.question(el.querySelector(".pdj-phase")); return; }
    const r = e.target.closest("[data-rech]");
    if (r) { demarrer(+r.dataset.rech, () => FX.bosse(el.querySelector(".pdj-minut b"))); return rendrePhase(); }
    const nb = e.target.closest("[data-nbf]"); if (nb) { nbF = +nb.dataset.nbf; garder(); return render(); }
    const df = e.target.closest("[data-dureef]"); if (df) { dureeF = +df.dataset.dureef; garder(); return render(); }
    const a = e.target.closest("[data-a]")?.dataset.a;
    if (!a) return;
    switch (a) {
      case "cacherq": cacherQ = !cacherQ; qVue = !cacherQ; garder(); return render();
      case "voirq": qVue = true; rendrePhase(); FX.question(el.querySelector(".pdj-q")); return;
      case "donnees": donnees = !donnees; return rendrePhase();
      case "idee": idee = true; return rendrePhase();
      case "voirrep": voirRep = true; qVue = true; rendrePhase(); FX.bravo(el.querySelector(".pdj-sol")); return;
      case "nouveau": nouveau(); render(); FX.question(el.querySelector(".pdj-carte")); return;
      case "memes": nouveau(true); render(); FX.question(el.querySelector(".pdj-carte")); return;
      case "pause": enPause = !enPause; return majMinuteur();
      case "lancer": lancerFlash(); return render();
      case "flashsuiv": return allerFlash(serie.k + 1);
      case "arreter": serie = null; arreter(); total = 0; return render();
      case "corrsuiv": serie.corr = Math.min(serie.items.length - 1, serie.corr + 1); render(); el.querySelectorAll(".pdj-corr-i.vu")[serie.corr]?.scrollIntoView({ block: "nearest", behavior: "smooth" }); return;
      case "corrtout": serie.corr = serie.items.length - 1; return render();
      case "refaire": serie = null; return render();
    }
  };
  el.onchange = (e) => {
    if (e.target.matches(".pdj-type")) { type = e.target.value; serie = null; arreter(); total = 0; if (mode === "jour") nouveau(); garder(); render(); }
  };
  if (pb) { qVue = !cacherQ; }
  render();
  return () => { arreter(); garder(); };
}

export const PROBLEME_JOUR = { id: "probleme-jour", nom: "Problème du jour", couleur: "#ffd7bf", desc: "Un problème en 4 temps, ou une série flash chronométrée", motsCles: "problème du jour résolution de problèmes série flash rituel comprendre modéliser schéma calculer répondre question cachée", mount: problemeDuJour };
