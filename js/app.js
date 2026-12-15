import * as db from "./db.js";
import { COMPETENCES, COMP_ANCIENNES, SOURCES, NIVEAUX, DISCIPLINES } from "./competences.js";
import { suggerer, niveauxDe, domainesRef } from "./suggestions.js";
import { OUTILS as OUTILS_CLASSE } from "./outils.js";
import { DECOUVRIR } from "./decouvrir.js";
import { DECOUVRIR_THEMES, DECOUVRIR_PLUS } from "./decouvrir/index.js";
import { JEUX } from "./jeux.js";
import { OUTILS2 } from "./outils2.js";
import { ANGLAIS } from "./anglais.js";
import { FRANCAIS } from "./francais.js";
import { FLUENCE } from "./fluence.js";
import { MESURES } from "./mesures.js";
import { PROBLEMES } from "./problemes.js";
import { GEO } from "./geo.js";
import { NUMERATION } from "./numeration.js";
import { PHRASE_JOUR } from "./phrase.js";
import { PROBLEME_JOUR } from "./probleme-jour.js";
import { AVENT } from "./avent.js";
import { etapesDuJour } from "./rituels.js";
import { NOMBRE_CIBLE } from "./nombre-cible.js";
import { REVISIONS } from "./revisions.js";
import { ESPAGNOL as ES_CONJUGAISON, NIVEAUX_ES, CLE_NIV_ES } from "./espagnol.js";
import { GRAMATICA } from "./espagnol-gramatica.js";
const ESPAGNOL = [...ES_CONJUGAISON, ...GRAMATICA];
import { choisirNiveau, niveauJeux } from "./niveau.js";
import { projeterDocument, pauseActive, visionneuse, vignettePdf, chargerPdfjs, champsLien, brancherLien, nouveauLien } from "./documents.js";
import { pauseMusicale } from "./pause-musicale.js";
// Projeter un document de Mes documents (icône img/ico/documents.webp, comme la page Mes documents).
// v0.257 : Pause active (vidéos de Mes documents, fichiers ou YouTube) et Pause musicale active (formes à suivre en musique).
const DOCUMENTS = [{ id: "documents", nom: "Projeter un document", couleur: "#e8e3ff", desc: "Tes PDF, images, vidéos et liens, on écrit par-dessus", mount: projeterDocument, encre: true,
  reglages: [{ cle: "document", nom: "document de Mes documents à afficher", doc: true }] },
  { id: "pause-active", nom: "Pause active", couleur: "#ffe2d4", desc: "Une vidéo pour bouger, YouTube ou fichier", mount: pauseActive,
  reglages: [{ cle: "document", nom: "vidéo de Mes documents à lancer", doc: "video" }] },
  { id: "pause-musicale", nom: "Pause musicale active", couleur: "#dcefff", desc: "Reproduire les formes en musique", mount: pauseMusicale }];
const OUTILS = [...OUTILS_CLASSE, ...DOCUMENTS, ...OUTILS2, REVISIONS, ...FRANCAIS, PHRASE_JOUR, ...FLUENCE, ...MESURES, PROBLEME_JOUR, NOMBRE_CIBLE, AVENT, ...PROBLEMES, ...NUMERATION, ...GEO, ...ANGLAIS, ...ESPAGNOL, ...DECOUVRIR, ...DECOUVRIR_PLUS, ...JEUX];
import { GENERATEURS, seeded } from "./imprimer.js";
import { ico, appliquerIcones } from "./icones.js";
appliquerIcones(OUTILS, GENERATEURS);
import { CALENDRIERS, ZONES, joursFeries } from "./data/calendrier.js";
import { sync, initSync, marquer, demarrer, arreter, oublier, appareil, actif as syncActif, appareilsConnectes, merge3, collectionsSynchronisees, SYNC_COLLS, envoyerRc } from "./sync.js";
import * as compte from "./compte.js";
import { transportChiffre } from "./chiffre.js";
import { cleLocale, garderCle, oublierCle, utiliserKit, expliquer, activer as activerSynchro, remplirSection as remplirChiffrement } from "./cle.js";
import { ecran, surveiller, quitterProjection, surRcEcran, surRcTel, viewTelecommande, rafraichirTel } from "./telecommande.js";
import qrcode from "./vendor/qrcode.mjs";
import { ISSR_BAREMES, baremeISSR, issrJour, trancheISSR, nomTrancheISSR } from "./data/issr.js";
import { chercherAdresse, chercherEcole, distanceRoute, lienGeoportail } from "./distance.js";
import { installerAnnotation, tapFiable } from "./annoter.js";
import { glisser } from "./glisser.js";
import { installerBarre } from "./barre.js";
import { echelleHTML, brancherEchelle } from "./echelle.js";
import { ajusterZone } from "./ajuster.js";
import { viewCredits } from "./credits.js";
import { coinsColles } from "./coins.js";
import { aide, installerAides, introsEnAide } from "./aide.js";
import { initAnimations, animReduites, setAnimReduites, entree, FX, vague, fete, moinsAnim, cascade, calme } from "./anim.js";
import { ecritureActive, setEcritureActive } from "./ecriture.js";
import * as res from "./ressources.js";
import { SUPPORTS_DV, COULEURS_DV, supportSVG, nomSupport } from "./cahiers.js";
import { viewPartager, viewVoir } from "./partage.js";
import { grilleHoraire, fusionQLM, SOURCE_HORAIRES, LIEN_HORAIRES, TOTAL_HEBDO } from "./data/horaires.js";
import { proposerEmploiDuTemps, matieresDepuisGrille, tempsDisponible, blocs, cout } from "./edt-auto.js";
import { remplirSemaine, DISPOSITIONS } from "./journal-auto.js";
import { ouvrirBilanSoir } from "./bilan-soir.js";
import { ouvrirInspection, etatInspection, inspectionPourIA } from "./inspection.js";
import { proposerOutils, modeleProbable } from "./suggestions-outils.js";
import { critere, aide as aidePhase, phaseDuGroupe, planTrace } from "./assistant-fiche.js";
import { grilleHTML, brancherGrille, appliquer as appliquerGrille, enMinutes, NOUVEAU as COPIE_GRILLE, PAS as PAS_GRILLE, estAncre, ZOOMS } from "./edt-grille.js";
import { proposerGroupes, dejaEnApc } from "./besoins.js";
import { SEUILS, tendance, repereLecture, signauxEleve, attention, etatProgression } from "./bilan-classe.js";
import { repartir, compterCours } from "./progression-auto.js";
import { lireHTML, lireDuTexte, lireFichier, isoDe } from "./progression-import.js";
import { NIVEAUX_MAT, DISCIPLINES_MAT, domaineMat, sousPartiesMat, MOMENTS_MAT, ORGANISATIONS, MODELES_EDT_MAT, FREQUENCES_MAT, AUTRES_REPERES_MAT, SOURCE_MATERNELLE } from "./data/maternelle.js";
import { initInstallation, estInstallee, contenuInstallation, lancerInstallation, plateforme } from "./installer.js";
import { picto } from "./pictos.js";
import { prefs, pref, lierPrefs, appliquerPrefs, PREFS_DEF, PREFS_CHOIX, POLICES, POLICES_ELEVES, nomPolice, policeEleves, seyesMM, defautPref, prefsIA } from "./preferences.js";
import { installerVoix, boutonVoix } from "./voix-classe.js";
import { viewMonTableau, nouveauTableau, arbreZones, rondsTableau, resumeTableau, feuillesTableau } from "./montableau.js";
import { panneauLiaison, scanner, viewLier, autreAppareil } from "./liaison.js";
import { lancerVisite } from "./visite.js";
import { estChiffre, chiffrerSauvegarde, dechiffrerSauvegarde } from "./coffre.js";
import { viewCarnetEleve, viewCarnetClasse, imprimerCarnet } from "./carnet-mat.js";
import { viewAteliers, viewAteliersVide, nouveauxAteliers, ateliersDuCreneau, continuerRotation, texteLigne, fairTourner, colonnes as colonnesAteliers } from "./ateliers.js";
import { viewEditer } from "./editer.js";
import { presenter, diapositives } from "./presenter.js";
import { viewRediger, nouveauDoc, estRedaction, blocsImpression, styleFeuille, miseDe, documentDepuisIA, documentDepuisSite, htmlCopieSite, apercuFeuille, monterEditeur, texteDe } from "./redaction.js";
import { viewMessages, viewInviter, boiteReception } from "./messagerie.js";
import { exempleComplet, DOCUMENTS_EXEMPLE } from "./demo.js";
import { monterAssistant, demanderAccord } from "./assistant-ia.js";
import { creerHistorique } from "./historique.js";
import { viewPlan } from "./plan-classe.js";
import { creerActionsIA } from "./ia-actions.js";
import { afficherReferentiel, basculerTout, toutEstOuvert, grouper } from "./referentiel.js";
import { viewNumeriser, numeriserFichiers, texteDePhoto, viserDossier, lister as numLister, lire as numLire, enregistrer as numEnregistrer, supprimer as numSupprimer, toutSupprimer as numerisationsToutSupprimer, espionner as numEspionner, remettre as numRemettre } from "./numeriser.js";

export const VERSION = "0.269";

// ---------- état ----------
let state = {};
// v0.176 : un changement de l'assistant IA encore en aperçu n'est jamais enregistré (copie « propre » de la collection).
let actionsIA = null;
const save = (coll) => { const p = db.set(coll, actionsIA?.propre(coll) ?? state[coll]); planifierBackup(); marquer(coll); hist?.noter(coll); return p; };
// v0.248 : retour en arrière dans toute l'app (js/historique.js). Les préférences retours / garderRetours règlent la taille.
let hist = null;
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
// ---------- classes ----------
// Plusieurs classes (v0.58) : reglages.classes = [{ id, nom }], chaque élève porte e.classe.
// Sans liste, il y a une seule classe implicite (CLASSE_DEFAUT). Un élève sans classe (données d'avant)
// ou dont la classe n'existe plus appartient à la première classe : rien à migrer, rien ne se perd.
// La classe affichée est propre à l'appareil (localStorage) : changer de classe sur le téléphone ne change pas le TBI.
const CLASSE_DEFAUT = "defaut";
const classes = () => (state.reglages?.classes?.length ? state.reglages.classes : [{ id: CLASSE_DEFAUT, nom: "Ma classe" }]);
const classeActive = () => { const l = classes(), id = localStorage.getItem("bagaschool-classe"); return l.find((c) => c.id === id) ?? l[0]; };
const classeDe = (e) => { const l = classes(); return l.some((c) => c.id === e.classe) ? e.classe : l[0].id; };
// Élèves de la classe affichée : à utiliser partout pour les listes (appel, résultats, tirage...).
const elevesClasse = () => { const id = classeActive().id; return (state.eleves ?? []).filter((e) => classeDe(e) === id); };
function choisirClasse(id) { localStorage.setItem("bagaschool-classe", id); route(true); }
// Fixe la liste des classes dans les réglages (la première fois, la classe implicite devient réelle).
function listeClasses() { if (!state.reglages.classes?.length) state.reglages.classes = classes().map((c) => ({ ...c })); return state.reglages.classes; }
// Référentiel = textes officiels intégrés + compétences ajoutées par l'utilisatrice
let ALL_COMP = COMPETENCES, compById = {};
function rebuildComp() {
  ALL_COMP = [...COMPETENCES, ...(state.reglages?.compPerso ?? [])];
  compById = Object.fromEntries([...COMP_ANCIENNES, ...ALL_COMP].map((c) => [c.id, c]));
  appliquerPrefs();
}
lierPrefs(() => state?.reglages?.prefs);

// ---------- utilitaires DOM ----------
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const opts = (list, sel, empty = "") =>
  (empty !== null ? `<option value="">${esc(empty)}</option>` : "") +
  list.map((v) => `<option ${v === sel ? "selected" : ""}>${esc(v)}</option>`).join("");
const fmtDate = (d) => (d ? new Date(d + "T00:00").toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" }) : "");
const app = $("#app");

function formData(form) {
  const o = {};
  for (const el of form.elements) if (el.name) o[el.name] = el.value.trim();
  return o;
}

// ---------- modale ----------
const modal = $("#modal");
let onModalClose = null;
function openModal(html, onMount, onClose = null) {
  onModalClose = onClose;
  document.querySelector(".eg-annul")?.remove(); // le bandeau « Annuler » passait devant les boutons de la fenêtre (téléphone)
  // Chaque fenêtre repart des classes de base : une fenêtre large (modal-large, modal-semaine…) ne doit pas déteindre
  // sur la suivante quand on en ouvre une autre par-dessus sans fermer (ex. une séance depuis l'assistant).
  modal.firstElementChild.className = "modal";
  modal.firstElementChild.innerHTML = html;
  modal.hidden = false;
  onMount?.(modal.firstElementChild);
  const first = modal.querySelector("input, textarea, select");
  first?.focus();
}
function closeModal(silent = false) {
  modal.hidden = true; modal.firstElementChild.innerHTML = ""; modal.firstElementChild.className = "modal";
  const cb = onModalClose; onModalClose = null;
  if (cb && !silent) cb();
}
modal.addEventListener("click", (e) => { if (e.target === modal || e.target.closest("[data-close]")) closeModal(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !modal.hidden) closeModal(); });

// ---------- sélecteur de compétences ----------
// ctx (facultatif) : { discipline, niveaux, suggeres } : la modale s'ouvre sur la bonne discipline et le bon niveau,
// avec les suggestions en tête.
function pickCompetences(selected, onDone, ctx = null) {
  const sel = new Set(selected);
  if (ctx) {
    if (ctx.discipline && ALL_COMP.some((c) => c.discipline === ctx.discipline)) pickCompetences.disc = ctx.discipline;
    if (ctx.niveaux?.length) pickCompetences.niveau = ctx.niveaux.length === 1 && ALL_COMP.some((c) => c.niveau === ctx.niveaux[0]) ? ctx.niveaux[0] : "";
  }
  const suggeres = (ctx?.suggeres ?? []).filter((c) => !sel.has(c.id));
  openModal(`
    <h2>Insérer des compétences</h2>
    <div class="row">
      <input type="search" id="cq" placeholder="Rechercher…">
      <select id="cn"><option value="">Tous niveaux</option>${opts(NIVEAUX.filter((n) => ALL_COMP.some((c) => c.niveau === n)), pickCompetences.niveau ?? "", null)}</select>
      <select id="cd"><option value="">Toutes disciplines</option>${opts(disciplinesPour().filter((d) => ALL_COMP.some((c) => c.discipline === d)), pickCompetences.disc ?? "", null)}</select>
    </div>
    <p class="hint">Une compétence manque ? <a href="#" id="cadd">Ajoute-la depuis le programme officiel</a>.</p>
    <div class="comp-list" id="cl"></div>
    <div class="actions"><span id="cc" class="hint"></span><button data-close class="ghost">Annuler</button><button id="cok" class="primary">Insérer</button></div>
  `, (m) => {
    const draw = () => {
      const q = $("#cq", m).value.toLowerCase();
      const n = (pickCompetences.niveau = $("#cn", m).value), d = (pickCompetences.disc = $("#cd", m).value);
      const list = grouper(ALL_COMP.filter((c) => (!n || c.niveau === n) && (!d || c.discipline === d) && (!q || (c.texte + c.sousDomaine).toLowerCase().includes(q))), NIVEAUX)
        .flatMap((N) => N.discs.flatMap((D) => D.doms.flatMap((M) => M.sous.flatMap(([, L]) => L)))); // un niveau à la suite, plus de CM1/CM2 alternés
      let last = "";
      const sug = !q && suggeres.length ? `<div class="comp-head comp-sugg">${picto("sparkles")} Proposées pour cette séance</div>${suggeres.map((c) =>
        `<label class="comp"><input type="checkbox" value="${c.id}" ${sel.has(c.id) ? "checked" : ""}> ${esc(c.texte)} <span class="hint">${esc(c.niveau)} · ${esc(c.sousDomaine || c.domaine)}</span></label>`).join("")}` : "";
      $("#cl", m).innerHTML = sug + list.map((c) => {
        const head = [c.niveau, c.discipline === "Français" || c.discipline === "Mathématiques" ? "" : c.discipline, c.domaine, c.sousDomaine].filter(Boolean).join(" · ");
        const h = head !== last ? `<div class="comp-head">${esc(head)}</div>` : "";
        last = head;
        return `${h}<label class="comp"><input type="checkbox" value="${c.id}" ${sel.has(c.id) ? "checked" : ""}> ${esc(c.texte)}</label>`;
      }).join("") || `<p class="hint">Aucun résultat.</p>`;
      $("#cc", m).textContent = `${sel.size} sélectionnée(s)`;
    };
    m.oninput = (e) => { // la modale est réutilisée : on se débranche dès qu'elle affiche autre chose
      if (!$("#cq", m)) return void (m.oninput = null);
      if (e.target.type === "checkbox") { e.target.checked ? sel.add(e.target.value) : sel.delete(e.target.value); $$(`input[value="${e.target.value}"]`, m).forEach((x) => (x.checked = e.target.checked)); $("#cc", m).textContent = `${sel.size} sélectionnée(s)`; }
      else draw();
    };
    $("#cok", m).onclick = () => { closeModal(); onDone([...sel]); };
    $("#cadd", m).onclick = (e) => { e.preventDefault(); importerCompetences(() => pickCompetences([...sel], onDone, ctx)); };
    draw();
  });
}
const compChips = (ids, removable = false) => ids.map((id) => {
  const c = compById[id];
  const t = c ? `${c.niveau} · ${c.texte}` : "(compétence inconnue)";
  return `<span class="chip" title="${esc(c?.sousDomaine || c?.domaine)}">${esc(t)}${removable ? ` <button class="x" data-rmcomp="${id}" aria-label="Retirer">×</button>` : ""}</span>`;
}).join("");

// ---------- SUGGESTIONS DES PROGRAMMES (js/suggestions.js) ----------
const suggOn = () => state.reglages.suggProg !== false;
// Compétences déjà utilisées (fiches, cahier journal), de la plus récente à la plus ancienne, jusqu'à dateMax.
function competencesRecentes(sauf = null, dateMax = "9999") {
  const L = [];
  for (const f of state.fiches) if (f !== sauf && f.competences?.length && (f.date || "") <= dateMax) L.push([f.date || "", f.competences]);
  for (const [d, j] of Object.entries(state.journal ?? {})) if (d <= dateMax) for (const c of Object.values(j.creneaux ?? {})) if (c !== sauf && c.competences?.length) L.push([d, c.competences]);
  L.sort((a, b) => (a[0] < b[0] ? 1 : a[0] > b[0] ? -1 : 0));
  return [...new Set(L.flatMap((x) => [...x[1]].reverse()))];
}
const suggestionsPour = (ctx, n = 4) => (suggOn() ? suggerer(ALL_COMP, ctx, n) : []);
// Ligne discrète de suggestions (un clic = ajout) ; rien si aucune suggestion assez sûre.
function suggHTML(list, id = "") {
  if (!list.length) return id ? `<div id="${id}" hidden></div>` : "";
  return `<div class="sugg-prog no-print"${id ? ` id="${id}"` : ""}><span class="sugg-t">${picto("sparkles")} Proposé par le programme :</span>
    ${list.map((c) => `<button type="button" class="sugg-c" data-sugg="${c.id}" title="${esc(`${c.niveau} · ${c.domaine} · ${c.sousDomaine}`)}">+ ${esc(c.texte)}</button>`).join("")}
    <button type="button" class="link" data-suggtout>Voir tout</button></div>`;
}

// ---------- EMPLOI DU TEMPS ----------
const JOURS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];
const COULEURS = ["#cfe3f5", "#f9d9c4", "#d6efd2", "#efe0f7", "#fbefb8", "#f5cfd8", "#d3ece9", "#e5e5e5"];
// Niveaux de la classe (profil) ; plusieurs = classe à plusieurs niveaux : chaque créneau peut viser un niveau.
const niveauxClasse = () => (state.reglages.niveaux ?? []).filter((n) => NIVEAUX.includes(n));
const multiNiveaux = () => niveauxClasse().length > 1;
// Maternelle (v0.63) : PS, MS, GS cochés dans « Ma classe ».
const niveauxMat = () => niveauxClasse().filter((n) => NIVEAUX_MAT.includes(n));
const aMaternelle = () => niveauxMat().length > 0;
const aElementaire = () => niveauxClasse().some((n) => !NIVEAUX_MAT.includes(n));
// Disciplines proposées selon les niveaux : celles de l'élémentaire, les domaines de maternelle, ou les deux (rien coché = tout).
const DISC_ELEM = DISCIPLINES.filter((d) => !DISCIPLINES_MAT.includes(d) && d !== "Autre");
const disciplinesElem = () => DISC_ELEM;
function disciplinesPour(niveaux = niveauxClasse()) {
  const mat = niveaux.some((n) => NIVEAUX_MAT.includes(n)), elem = niveaux.some((n) => !NIVEAUX_MAT.includes(n));
  return [...(elem || !mat ? DISC_ELEM : []), ...(mat ? DISCIPLINES_MAT : []), "Autre"];
}
// Options d'une liste de disciplines ; la valeur déjà choisie reste proposée même hors de la liste.
const optsDisc = (sel, empty = "", niveaux) => { const l = disciplinesPour(niveaux); return opts(sel && !l.includes(sel) ? [sel, ...l] : l, sel, empty); };
const badgeNiveau = (s) => (s.niveau ? `<span class="niv-badge">${esc(s.niveau)}</span>` : "");
// Regroupe les créneaux qui se chevauchent (deux niveaux en parallèle) pour les afficher côte à côte.
function enParallele(slots) {
  const out = [];
  for (const s of [...slots].sort(parDebut)) {
    const g = out[out.length - 1];
    if (g && s.debut < g.fin) { g.items.push(s); if (s.fin > g.fin) g.fin = s.fin; } else out.push({ fin: s.fin, items: [s] });
  }
  return out.map((g) => g.items);
}
// ---------- plusieurs emplois du temps (v0.63) ----------
// reglages.edts = [{ id, nom, niveaux }] ; chaque créneau de state.edt porte s.edt (absent ou inconnu = le premier).
// Sans liste : un seul emploi du temps implicite, rien à migrer. reglages.edtActif = celui qui remplit
// l'accueil et le cahier journal ; la page peut en afficher un autre (edtVu) pour le préparer.
const EDT_DEFAUT = "principal";
const edts = () => (state.reglages?.edts?.length ? state.reglages.edts : [{ id: EDT_DEFAUT, nom: "Mon emploi du temps" }]);
const edtDe = (s) => { const l = edts(); return l.some((e) => e.id === s.edt) ? s.edt : l[0].id; };
const edtActif = () => { const l = edts(); return l.find((e) => e.id === state.reglages.edtActif) ?? l[0]; };
const slotsEdt = (id = edtActif().id) => state.edt.filter((s) => edtDe(s) === id);
function listeEdts() { if (!state.reglages.edts?.length) state.reglages.edts = edts().map((e) => ({ ...e })); return state.reglages.edts; }
let edtVu = null;
const edtAffiche = () => edts().find((e) => e.id === edtVu) ?? edtActif();
// ---------- semaines modifiées (v0.123) ----------
// Une variante datée d'un emploi du temps : { id, nom, base, du, au } dans reglages.edts. Ses créneaux sont des
// copies de ceux de la base (s.src = id du créneau d'origine) et remplacent la base du « du » au « au » inclus.
// Le contenu du cahier journal est rangé par id de créneau : il suit la variante quand elle commence et revient à
// la base quand elle s'arrête (basculerContenus). Un jour isolé reste adapté dans le cahier journal (J.slots).
const estVariante = (e) => !!e?.base;
const variantesDe = (id) => edts().filter((e) => e.base === id).sort((a, b) => a.du.localeCompare(b.du));
const varianteDu = (date, base = edtActif().id) => edts().find((e) => e.base === base && e.du <= date && date <= e.au) ?? null;
const edtDuJour = (date) => varianteDu(date) ?? edtActif();
const fmtDu = (d) => new Date(d + "T12:00").toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
const datesVariante = (v) => (v.du === v.au ? `le ${fmtDu(v.du)}` : `du ${fmtDu(v.du)} au ${fmtDu(v.au)}`);
// Déplace le contenu du cahier journal des créneaux de la base vers ceux de la variante (vers = true) ou l'inverse,
// pour les dates données. Les jours adaptés (J.slots) gardent leurs propres créneaux.
function basculerContenus(v, dates, vers) {
  const paires = state.edt.filter((x) => x.edt === v.id && x.src).map((x) => (vers ? [x.src, x.id] : [x.id, x.src]));
  let n = 0;
  for (const d of dates) {
    const J = state.journal[d]; if (!J || J.slots || !J.creneaux) continue;
    for (const [de, a] of paires) if (J.creneaux[de] && !J.creneaux[a]) { J.creneaux[a] = J.creneaux[de]; delete J.creneaux[de]; n++; }
  }
  return n;
}
const joursEntre = (du, au) => { const L = []; for (let d = du; d <= au && L.length < 400; d = addDays(d, 1)) L.push(d); return L; };
// Crée une variante de la base (copie des créneaux en vigueur au début de la période).
function creerVariante({ base, nom, du, au }) {
  const b = edts().find((e) => e.id === base) ?? edtActif();
  const source = varianteDu(du, b.id) ?? b;
  const v = { id: uid(), nom, base: b.id, du, au, ...(b.niveaux ? { niveaux: [...b.niveaux] } : {}), ...(b.horaires ? { horaires: { ...b.horaires } } : {}) };
  listeEdts().push(v);
  state.edt.push(...slotsEdt(source.id).map((x) => ({ ...structuredClone(x), id: uid(), edt: v.id, src: x.src && source.id !== b.id ? x.src : x.id })));
  basculerContenus(v, joursEntre(du, au), true);
  save("reglages"); save("edt"); save("journal");
  return v;
}
function supprimerVariante(v) {
  basculerContenus(v, joursEntre(v.du, v.au), false);
  state.edt = state.edt.filter((x) => x.edt !== v.id);
  state.reglages.edts = listeEdts().filter((y) => y.id !== v.id);
  save("edt"); save("reglages"); save("journal");
}
function changerDatesVariante(v, du, au) {
  const avant = new Set(joursEntre(v.du, v.au)), apres = new Set(joursEntre(du, au));
  basculerContenus(v, [...avant].filter((d) => !apres.has(d)), false);
  Object.assign(v, { du, au });
  basculerContenus(v, [...apres].filter((d) => !avant.has(d)), true);
  save("reglages"); save("journal");
}
const chevauche = (base, du, au, sauf = null) => edts().find((e) => e.base === base && e.id !== sauf && e.du <= au && du <= e.au);
// Fin des cours avant les prochaines vacances (pour « jusqu'aux vacances »).
function veilleVacances(date) {
  let dernier = date;
  for (let d = date, n = 0; n < 140; d = addDays(d, 1), n++) { const st = statutJour(d); if (st?.type === "vacances") break; if (!st) dernier = d; }
  return dernier;
}
// Fenêtre « Modifier l'emploi du temps » : un seul jour (cahier journal) ou plusieurs semaines (variante datée).
function modifierPeriode(lundi, apres) {
  const actif = edtActif(), jours = state.reglages.jours ?? ["Lundi", "Mardi", "Jeudi", "Vendredi"];
  const datesSem = jours.map((j) => addDays(lundi, JOURS.indexOf(j))).filter((d) => !statutJour(d));
  const finSem = datesSem[datesSem.length - 1] ?? addDays(lundi, 4);
  let mode = "semaines";
  openModal(`<h2>${picto("calendar-range")} Modifier l'emploi du temps</h2>
    <div class="seg" id="mpMode"><button type="button" data-m="semaines" class="on">Une ou plusieurs semaines</button><button type="button" data-m="jour">Un seul jour</button></div>
    <form id="f" class="mp-f">
      <div data-pour="semaines">
        <label>Nom<input name="nom" placeholder="ex. Piscine, Classe découverte, Stage" value="Semaines modifiées"></label>
        <div class="row mp-dates"><label>Du<input type="date" name="du" value="${datesSem[0] ?? lundi}" required></label><label>Au<input type="date" name="au" value="${finSem}" required></label></div>
        <span class="colle mp-vite"><button type="button" class="ghost small" data-fin="semaine">Cette semaine</button><button type="button" class="ghost small" data-fin="vacances">Jusqu'aux vacances</button></span>
        <p class="hint">Copie de « ${esc(actif.nom)} », utilisée seulement à ces dates. Tu la modifies ensuite en glissant les créneaux ; le reste de l'année ne change pas.</p>
      </div>
      <div data-pour="jour" hidden>
        <div class="field"><span class="field-label">Quel jour ?</span><div class="seg wrap" id="mpJour">${datesSem.map((d, k) => `<button type="button" data-d="${d}" class="${k ? "" : "on"}">${capit(new Date(d + "T12:00").toLocaleDateString("fr-FR", { weekday: "short", day: "numeric" }))}</button>`).join("")}</div></div>
        <p class="hint">Le jour s'ouvre dans le cahier journal, où tu changes ses horaires pour ce jour seulement.</p>
      </div>
      <div class="actions"><button type="button" data-close class="ghost">Annuler</button><button class="primary" id="mpOk">Créer</button></div>
    </form>`, (m) => {
    const f = $("#f", m);
    const maj = () => {
      $$("#mpMode button", m).forEach((b) => b.classList.toggle("on", b.dataset.m === mode));
      $$("[data-pour]", m).forEach((x) => (x.hidden = x.dataset.pour !== mode));
      f.du.required = f.au.required = mode === "semaines";
      $("#mpOk", m).textContent = mode === "jour" ? "Modifier ce jour" : "Créer";
    };
    $("#mpMode", m).onclick = (e) => { const b = e.target.closest("[data-m]"); if (b) { mode = b.dataset.m; maj(); } };
    $("#mpJour", m)?.addEventListener("click", (e) => { const b = e.target.closest("[data-d]"); if (b) $$("#mpJour button", m).forEach((x) => x.classList.toggle("on", x === b)); });
    $(".mp-vite", m).onclick = (e) => { const b = e.target.closest("[data-fin]"); if (!b) return; const du = f.du.value || lundi; f.au.value = b.dataset.fin === "vacances" ? veilleVacances(du) : addDays(lundiDe(du), 4); };
    f.onsubmit = (e) => {
      e.preventDefault();
      if (mode === "jour") {
        const d = $("#mpJour .on", m)?.dataset.d; if (!d) return;
        const J = (state.journal[d] ??= { creneaux: {}, notes: "" });
        if (!J.slots) { J.slots = structuredClone(creneauxDuJour(d)); save("journal"); }
        closeModal(true); location.hash = `#/journal/${d}`; return;
      }
      const du = f.du.value, au = f.au.value;
      if (!du || !au || au < du) return alertInline(m, "La fin doit être après le début.");
      const g = chevauche(actif.id, du, au); if (g) return alertInline(m, `Ces dates croisent « ${g.nom} » (${datesVariante(g)}). Change ses dates ou choisis-en d'autres.`);
      const v = creerVariante({ base: actif.id, nom: f.nom.value.trim() || "Semaines modifiées", du, au });
      closeModal(true); edtVu = v.id; edtDetail = false; localStorage.setItem("bagaschool-edt-detail", "0");
      if (location.hash === "#/edt") viewEdt(); else location.hash = "#/edt";
    };
    maj();
  }, apres);
}
const niveauxEdt = (e = edtAffiche()) => (e.niveaux?.length ? e.niveaux.filter((n) => NIVEAUX.includes(n)) : niveauxClasse());
const edtMaternelle = (e = edtAffiche()) => niveauxEdt(e).some((n) => NIVEAUX_MAT.includes(n));
const nomOrga = (k) => ORGANISATIONS.find(([v]) => v === k)?.[1] ?? "";
// Change l'emploi du temps en cours. Les jours du cahier journal déjà remplis gardent leurs horaires d'avant.
function utiliserEdt(id) {
  if (id === edtActif().id || estVariante(edts().find((e) => e.id === id))) return;
  let fige = false;
  for (const [date, J] of Object.entries(state.journal ?? {})) {
    if (J.slots || !Object.values(J.creneaux ?? {}).some((c) => !contenuVide(c))) continue;
    J.slots = structuredClone(creneauxDuJour(date)); fige = true;
  }
  state.reglages.edtActif = id; save("reglages"); if (fige) save("journal");
}
// Créneaux d'un modèle de maternelle (js/data/maternelle.js) pour les jours choisis.
function creneauxModele(niv, jours, edt) {
  return jours.flatMap((jour) => MODELES_EDT_MAT[niv].map(([debut, fin, nom, lib, coul, organisation, atsem, parJour]) => {
    const p = parJour?.[jour], [n, l] = Array.isArray(p) ? p : [nom, p ?? lib];
    return { id: uid(), edt, jour, debut, fin, discipline: n, libelle: l, couleur: COULEURS[coul], ...(organisation ? { organisation } : {}), ...(atsem ? { atsem: true } : {}) };
  }));
}
const casesNiveaux = (coches, cls = "edt-niv") => `<div class="niv-groupe"><span class="niv-titre">Maternelle</span><div class="days-pick ${cls}">${NIVEAUX_MAT.map((n) => `<label><input type="checkbox" value="${n}" ${coches.includes(n) ? "checked" : ""}> ${n}</label>`).join("")}</div></div>
  <div class="niv-groupe"><span class="niv-titre">Élémentaire</span><div class="days-pick ${cls}">${NIVEAUX_CLASSE.map((n) => `<label><input type="checkbox" value="${n}" ${coches.includes(n) ? "checked" : ""}> ${n}</label>`).join("")}</div></div>`;
// Nouvel emploi du temps : vide, copie d'un autre ou modèle de maternelle.
function nouvelEdt() {
  const nivs = niveauxClasse(), mat = nivs.find((n) => NIVEAUX_MAT.includes(n));
  const jours = state.reglages.jours ?? ["Lundi", "Mardi", "Jeudi", "Vendredi"];
  openModal(`<h2>Nouvel emploi du temps${aide(`Un emploi du temps par classe, par école ou par remplacement. Celui que tu choisis « en cours » remplit ta journée et le cahier journal.`)}</h2>
    <form id="f">
      <label>Nom<input name="nom" required placeholder="ex. GS école Jean Jaurès, Remplacement CP du lundi"></label>
      <div class="field"><span class="field-label">Niveaux</span>${casesNiveaux(nivs)}</div>
      <div class="field"><span class="field-label">Pour commencer</span><div class="model-list" id="dep">
        <label class="model"><input type="radio" name="dep" value="vide" ${mat ? "" : "checked"}> <b>Vide</b></label>
        ${NIVEAUX_MAT.map((n) => `<label class="model"><input type="radio" name="dep" value="m:${n}" ${n === mat ? "checked" : ""}> <b>Modèle de journée en ${n}</b><span class="hint">Accueil, regroupement, ateliers, motricité${n === "PS" ? ", sieste" : ""}, histoire… à adapter</span></label>`).join("")}
        ${edts().filter((e) => !estVariante(e)).map((e) => `<label class="model"><input type="radio" name="dep" value="c:${e.id}"> <b>Copie de « ${esc(e.nom)} »</b></label>`).join("")}
      </div></div>
      <div class="actions"><button type="button" data-close class="ghost">Annuler</button><button class="primary">Créer</button></div>
    </form>`, (m) => {
    $("#f", m).onsubmit = (e) => {
      e.preventDefault();
      const niveaux = $$(".edt-niv input:checked", m).map((i) => i.value), dep = $("input[name=dep]:checked", m)?.value ?? "vide";
      const x = { id: uid(), nom: e.target.nom.value.trim() || "Emploi du temps", ...(niveaux.length ? { niveaux } : {}) };
      listeEdts().push(x);
      if (dep.startsWith("m:")) state.edt.push(...creneauxModele(dep.slice(2), jours, x.id));
      if (dep.startsWith("c:")) state.edt.push(...slotsEdt(dep.slice(2)).map((s) => { const c = { ...structuredClone(s), id: uid(), edt: x.id }; delete c.src; return c; }));
      edtVu = x.id; save("reglages"); save("edt"); closeModal(true); if (location.hash === "#/edt") viewEdt(); else location.hash = "#/edt";
    };
  });
}
function reglerEdt(e) {
  if (estVariante(e)) return reglerVariante(e);
  const plusieurs = edts().filter((x) => !estVariante(x)).length > 1;
  openModal(`<h2>${picto("settings")} Emploi du temps</h2>
    <form id="f">
      <label>Nom<input name="nom" value="${esc(e.nom)}" required></label>
      <div class="field"><span class="field-label">Niveaux${aide("Les niveaux choisissent ce qui est proposé : moments de maternelle et ATSEM, ou horaires officiels de l'élémentaire.")}</span>${casesNiveaux(niveauxEdt(e))}</div>
      <div class="field"><span class="field-label">Journée de classe</span><div class="row"><label>De<input type="time" name="hD" value="${esc(horairesEdt(e).debut)}" step="300" required></label><label>À<input type="time" name="hF" value="${esc(horairesEdt(e).fin)}" step="300" required></label></div>
        <p class="hint">Un créneau qui en sort est signalé en rouge pointillé.</p></div>
      <div class="actions">${plusieurs ? `<button type="button" class="danger" id="del">Supprimer</button>` : ""}<button type="button" data-close class="ghost">Annuler</button><button class="primary">Enregistrer</button></div>
    </form>`, (m) => {
    $("#f", m).onsubmit = (ev) => {
      ev.preventDefault();
      const x = listeEdts().find((y) => y.id === e.id), niveaux = $$(".edt-niv input:checked", m).map((i) => i.value);
      x.nom = ev.target.nom.value.trim() || x.nom;
      if (ev.target.hF.value <= ev.target.hD.value) return alertInline(m, "La fin de la journée doit être après son début.");
      x.horaires = { debut: ev.target.hD.value, fin: ev.target.hF.value };
      if (niveaux.length) x.niveaux = niveaux; else delete x.niveaux;
      save("reglages"); closeModal(true); rafraichirEdt();
    };
    $("#del", m)?.addEventListener("click", () => {
      const n = slotsEdt(e.id).length;
      if (!confirm(`Supprimer « ${e.nom} »${n ? ` et ses ${n} créneaux` : ""} ? Les jours déjà remplis du cahier journal gardent leurs horaires.`)) return;
      for (const v of variantesDe(e.id)) supprimerVariante(v);
      if (edtActif().id === e.id) utiliserEdt(edts().find((y) => y.id !== e.id && !estVariante(y)).id);
      const premier = edts()[0].id === e.id; // les créneaux sans s.edt appartiennent au premier : on les marque avant
      if (premier) for (const s of state.edt) s.edt = edtDe(s);
      state.edt = state.edt.filter((s) => edtDe(s) !== e.id);
      state.reglages.edts = listeEdts().filter((y) => y.id !== e.id);
      edtVu = null; save("edt"); save("reglages"); closeModal(true); rafraichirEdt();
    });
  });
}
function reglerVariante(v) {
  const b = edts().find((e) => e.id === v.base);
  openModal(`<h2>${picto("calendar-range")} Semaines modifiées</h2>
    <form id="f">
      <label>Nom<input name="nom" value="${esc(v.nom)}" required></label>
      <div class="row mp-dates"><label>Du<input type="date" name="du" value="${esc(v.du)}" required></label><label>Au<input type="date" name="au" value="${esc(v.au)}" required></label></div>
      <p class="hint">Remplace « ${esc(b?.nom ?? "")} » à ces dates. Avant et après, c'est lui qui revient.</p>
      <div class="actions"><button type="button" class="danger" id="del">Supprimer</button><button type="button" data-close class="ghost">Annuler</button><button class="primary">Enregistrer</button></div>
    </form>`, (m) => {
    $("#f", m).onsubmit = (ev) => {
      ev.preventDefault();
      const du = ev.target.du.value, au = ev.target.au.value;
      if (!du || !au || au < du) return alertInline(m, "La fin doit être après le début.");
      const g = chevauche(v.base, du, au, v.id); if (g) return alertInline(m, `Ces dates croisent « ${g.nom} » (${datesVariante(g)}).`);
      v.nom = ev.target.nom.value.trim() || v.nom;
      changerDatesVariante(v, du, au); closeModal(true); rafraichirEdt();
    };
    $("#del", m).onclick = () => {
      if (!confirm(`Supprimer « ${v.nom} » ? À ces dates, ton emploi du temps « ${b?.nom ?? ""} » revient, avec ce que tu as écrit dans le cahier journal sur les créneaux communs.`)) return;
      supprimerVariante(v); edtVu = v.base; closeModal(true); rafraichirEdt();
    };
  });
}
// ---------- grille manipulable (v0.103, js/edt-grille.js) ----------
// Horaires de la journée d'un emploi du temps : fixés dans « Nom et niveaux », sinon déduits des créneaux
// (premier début, dernière fin) et retenus au premier geste, pour que pousser un cours le fasse bien sortir.
let edtSel = null, edtDefil = 0, finGrille = null, edtAnnulMinuteur = 0;
// Vue simplifiée (l'emploi du temps type) ou détaillée (une semaine datée avec le contenu du cahier journal).
// Le choix reste sur l'appareil : le TBI peut rester en détaillé pendant que le téléphone modifie le type.
let edtDetail = localStorage.getItem("bagaschool-edt-detail") === "1", edtLundi = null, edtVuDetail = null;
const choixVueEdt = () => `<div class="seg edt-mode" role="group" aria-label="Affichage"><button type="button" data-edtmode="0" class="${edtDetail ? "" : "on"}" aria-pressed="${!edtDetail}">Simplifié</button><button type="button" data-edtmode="1" class="${edtDetail ? "on" : ""}" aria-pressed="${edtDetail}">Détaillé</button></div>`;
// Zoom de la grille (v0.253, sœur de Kiara : « augmenter ou réduire l'espacement pour voir tout ce qu'il y a écrit »),
// un par vue, gardé sur l'appareil.
const zoomEdt = (v) => { try { const z = JSON.parse(localStorage.getItem("bagaschool-edt-zoom") || "{}")[v]; return ZOOMS.includes(z) ? z : 1; } catch { return 1; } };
function changerZoomEdt(v, sens) {
  const L = ZOOMS, k = L.indexOf(zoomEdt(v)), z = L[Math.max(0, Math.min(L.length - 1, k + (sens === "+" ? 1 : -1)))];
  let o = {}; try { o = JSON.parse(localStorage.getItem("bagaschool-edt-zoom") || "{}"); } catch {}
  o[v] = z; localStorage.setItem("bagaschool-edt-zoom", JSON.stringify(o));
}
const boutonsZoomEdt = (v) => { const z = zoomEdt(v); return `<span class="colle eg-zoom no-print"><button type="button" class="ghost small" data-egzoom="-" title="Resserrer" aria-label="Resserrer la grille" ${z === ZOOMS[0] ? "disabled" : ""}>${picto("zoom-out")}</button><button type="button" class="ghost small" data-egzoom="+" title="Agrandir pour tout lire" aria-label="Agrandir la grille" ${z === ZOOMS.at(-1) ? "disabled" : ""}>${picto("zoom-in")}</button></span>`; };
// Cahier journal : un jour (le tableau à remplir) ou la semaine (la vue détaillée de l'emploi du temps).
const choixVueJournal = (date, semaine) => `<div class="seg edt-mode" role="group" aria-label="Affichage"><a class="seg-link ${semaine ? "" : "on"}" href="#/journal/${date}"${semaine ? "" : ' aria-current="page"'}>Jour</a><a class="seg-link ${semaine ? "on" : ""}" href="#/journal/semaine/${date}"${semaine ? ' aria-current="page"' : ""}>Semaine</a></div>`;
// En changeant de vue, la grille s'étire (ou se resserre) depuis sa hauteur d'avant : --ppm (propriété enregistrée dans css/edt-grille.css) est animé.
function changerVueEdt(b) {
  const vers = b.dataset.edtmode === "1"; if (vers === edtDetail) return;
  const avant = $(".eg", app), ppm = avant && parseFloat(getComputedStyle(avant).getPropertyValue("--ppm"));
  edtDetail = vers; localStorage.setItem("bagaschool-edt-detail", edtDetail ? "1" : "0"); edtSel = null; viewEdt();
  const eg = $(".eg", app);
  if (!eg || !ppm || moinsAnim()) return;
  const fin = parseFloat(getComputedStyle(eg).getPropertyValue("--ppm"));
  if (!fin || fin === ppm || !eg.animate) return;
  eg.classList.add("eg-etire");
  const a = eg.animate([{ "--ppm": ppm }, { "--ppm": fin }], { duration: 500, easing: "cubic-bezier(.22,.8,.3,1)" });
  const fini = () => eg.classList.remove("eg-etire");
  a.onfinish = fini; a.oncancel = fini;
}
function horairesEdt(e = edtAffiche(), slots = slotsEdt(e.id)) {
  if (e.horaires?.debut && e.horaires?.fin) return e.horaires;
  if (!slots.length) return { debut: "08:30", fin: "16:30" };
  return { debut: slots.reduce((m, s) => (s.debut < m ? s.debut : m), "23:59"), fin: slots.reduce((m, s) => (s.fin > m ? s.fin : m), "00:00") };
}
function fixerHorairesEdt(e) {
  const x = listeEdts().find((y) => y.id === e.id);
  if (x && !x.horaires) { x.horaires = horairesEdt(e); save("reglages"); }
}
// Résultat d'un geste (liste en minutes) → state.edt, avec « Annuler ».
function validerGrille(res, op, opt = {}) {
  const vu = edtAffiche(), avant = structuredClone(state.edt);
  fixerHorairesEdt(vu);
  const src = state.edt.find((s) => s.id === op.id);
  let pousses = 0;
  for (const r of res) {
    const v = { jour: r.jour, debut: min2hm(r.debut), fin: min2hm(r.fin) };
    if (r.id === COPIE_GRILLE) { const x = { ...structuredClone(src), id: uid(), ...v }; delete x.src; state.edt.push(x); edtSel = x.id; continue; }
    const s = state.edt.find((x) => x.id === r.id);
    if (!s) continue;
    if (s.id !== op.id && (s.jour !== v.jour || s.debut !== v.debut)) pousses++;
    Object.assign(s, v);
  }
  const remplace = op.remplace && state.edt.find((s) => s.id === op.remplace);
  if (remplace) state.edt = state.edt.filter((s) => s.id !== op.remplace);
  if (op.type === "deplacer") edtSel = op.id;
  const nom = `« ${src?.discipline || "Créneau"} »`;
  const quoi = op.type === "duree" ? `${nom} : ${dureeTxt(src.debut, src.fin)}` : remplace ? `${nom} remplace « ${remplace.discipline || "un créneau"} »` : `${nom} ${op.type === "copier" ? "dupliqué" : "déplacé"}`;
  save("edt");
  const suivi = propagerEdt(avant);
  annulerEdt(avant, quoi + (pousses ? ` · ${pousses} cours décalé${pousses > 1 ? "s" : ""}` : "") + (suivi.n ? " · semaines à venir aussi" : ""), suivi.defaire);
  viewEdt();
  if (opt.focus) $(`.eg-b[data-id="${CSS.escape(opt.focus)}"]`, app)?.focus();
}
function annulerEdt(avant, texte, defaire = null) {
  toastAnnuler(texte, () => { state.edt = avant; save("edt"); defaire?.(); if (document.body.dataset.view === "edt") viewEdt(); });
}
// v0.253 (sœur de Kiara : « ce que je modifie dans mon emploi du temps général ne se modifie pas » dans les semaines à venir).
// Un jour adapté du cahier journal (J.slots, copie avec les mêmes ids) ou une semaine modifiée (variante, s.src) est une copie
// de l'emploi du temps type : un changement du type la suit aussi, à partir d'aujourd'hui, pour tout ce que la copie n'a pas
// changé de son côté (un horaire adapté pour un jour reste). Un créneau qui a du contenu ce jour-là n'est jamais retiré.
const CHAMPS_SLOT = ["jour", "debut", "fin", "discipline", "libelle", "couleur", "niveau", "organisation", "atsem"];
const pareilSlot = (x, a, champs = CHAMPS_SLOT) => champs.every((k) => (x[k] ?? "") === (a[k] ?? ""));
function diffSlots(avant, apres) {
  const A = new Map(avant.map((s) => [s.id, s])), B = new Map(apres.map((s) => [s.id, s])), ch = [];
  for (const [id, b] of B) { const a = A.get(id); if (!a) ch.push({ id, b, neuf: true }); else { const champs = CHAMPS_SLOT.filter((k) => (a[k] ?? "") !== (b[k] ?? "")); if (champs.length) ch.push({ id, a, b, champs }); } }
  for (const [id, a] of A) if (!B.has(id)) ch.push({ id, a, parti: true });
  return ch;
}
// Applique les changements ch à la copie L. cle(x) : id d'origine de x ; jour : la copie ne couvre que ce jour (J.slots).
function appliquerDiff(L, ch, { cle, jour = null, creer, garder }) {
  let n = 0;
  const retirer = (x) => { if (!garder(x)) { L.splice(L.indexOf(x), 1); n++; } };
  for (const c of ch) {
    const x = L.find((y) => cle(y) === c.id);
    if (c.neuf) { if (!x && (!jour || c.b.jour === jour)) { L.push(creer(c.b)); n++; } continue; }
    if (c.parti) { if (x && pareilSlot(x, c.a)) retirer(x); continue; }
    if (!x) { if (jour && c.b.jour === jour && c.a.jour !== jour) { L.push(creer(c.b)); n++; } continue; }
    if (jour && c.b.jour !== jour) { if (pareilSlot(x, c.a)) retirer(x); continue; }
    for (const k of c.champs) if ((x[k] ?? "") === (c.a[k] ?? "")) { if (c.b[k] === undefined) delete x[k]; else x[k] = c.b[k]; n++; }
  }
  return n;
}
// avant : copie de state.edt avant la modification. Renvoie { n, defaire } (defaire remet les jours du cahier journal touchés).
function propagerEdt(avant) {
  const auj = isoLocal(new Date()), journalAvant = new Map(), avantDe = (id) => avant.filter((s) => edtDe(s) === id);
  let n = 0;
  // 1. Le type change : ses semaines modifiées à venir suivent.
  for (const e of edts().filter((x) => !estVariante(x))) {
    const ch = diffSlots(avantDe(e.id), slotsEdt(e.id));
    if (ch.length) for (const v of variantesDe(e.id)) {
      if (v.au < auj) continue;
      const W = structuredClone(slotsEdt(v.id)), dates = joursEntre(v.du > auj ? v.du : auj, v.au);
      const k = appliquerDiff(W, ch, { cle: (x) => x.src, creer: (b) => ({ ...structuredClone(b), id: uid(), edt: v.id, src: b.id }),
        garder: (x) => dates.some((d) => !contenuVide(state.journal[d]?.creneaux?.[x.id])) });
      if (k) { n += k; state.edt = [...state.edt.filter((s) => edtDe(s) !== v.id), ...W]; }
    }
  }
  // 2. Les jours adaptés à venir suivent l'emploi du temps (type ou semaine modifiée) dont ils sont la copie.
  const diffs = new Map(edts().map((e) => [e.id, diffSlots(avantDe(e.id), slotsEdt(e.id))]));
  for (const [date, J] of Object.entries(state.journal ?? {})) {
    if (date < auj || !J?.slots?.length) continue;
    const ed = edtDuJour(date).id, chJ = diffs.get(ed);
    if (!chJ?.length) continue;
    // Seulement un jour copié de cet emploi du temps (pas un jour figé d'un autre, choisi avant).
    const ids = new Set([...avantDe(ed), ...slotsEdt(ed)].map((s) => s.id));
    if (!J.slots.some((x) => ids.has(x.id))) continue;
    const av = structuredClone(J.slots);
    const k = appliquerDiff(J.slots, chJ, { cle: (x) => x.id, jour: jourDe(date), creer: (b) => structuredClone(b), garder: (x) => !contenuVide(J.creneaux?.[x.id]) });
    if (k) { n += k; journalAvant.set(date, av); J.slots.sort(parDebut); }
  }
  if (n) { save("edt"); if (journalAvant.size) save("journal"); }
  return { n, defaire: journalAvant.size ? () => { for (const [d, L] of journalAvant) if (state.journal[d]) state.journal[d].slots = L; save("journal"); } : null };
}
// Bandeau « Annuler » en bas de l'écran pendant 7 s (gestes de la grille, duplication d'un créneau…).
function toastAnnuler(texte, annuler) {
  document.querySelector(".eg-annul")?.remove(); clearTimeout(edtAnnulMinuteur);
  const d = document.createElement("div");
  d.className = "eg-annul no-print"; d.setAttribute("role", "status"); d.setAttribute("data-mv-ignore", "");
  d.innerHTML = `<span>${esc(texte)}</span><button type="button" class="link">${picto("undo-2")} Annuler</button>`;
  d.querySelector("button").onclick = () => { d.remove(); annuler(); };
  document.body.append(d);
  edtAnnulMinuteur = setTimeout(() => d.remove(), 7000);
}
// ---------- liste des emplois du temps (v0.125) : menu déroulant ou page en cartes (réglage, menu par défaut) ----------
const rafraichirEdt = () => (location.hash.startsWith("#/edt/liste") ? viewEdtListe() : viewEdt());
const modeListeEdt = () => (state.reglages.listeEdt === "cartes" ? "cartes" : "menu");
function nomUniqueEdt(nom) {
  const pris = new Set(edts().map((e) => e.nom));
  if (!pris.has(nom)) return nom;
  for (let k = 2; ; k++) if (!pris.has(`${nom} (${k})`)) return `${nom} (${k})`;
}
// Les emplois du temps dans l'ordre de la liste : celui en cours d'abord, chacun suivi de ses semaines modifiées.
const edtsOrdonnes = () => { const a = edtActif(); return [a, ...edts().filter((e) => !estVariante(e) && e.id !== a.id)].flatMap((e) => [e, ...variantesDe(e.id)]); };
const sousTitreEdt = (e) => (estVariante(e) ? datesVariante(e) : [niveauxEdt(e).join("-"), `${slotsEdt(e.id).length} créneau${slotsEdt(e.id).length > 1 ? "x" : ""}`].filter(Boolean).join(" · "));
const badgeEdt = (e) => (e.id === edtActif().id ? `<span class="edt-encours">En cours</span>` : "");
// Rangée du haut de la page : le choix de l'emploi du temps, ses réglages, et « Utiliser celui-ci » s'il n'est pas en cours.
function choixEdtHTML(vu, actif) {
  const nom = `${estVariante(vu) ? picto("calendar-range") : picto("calendar")} <span class="edt-sel-nom">${esc(vu.nom)}</span>${badgeEdt(vu)}`;
  const utiliser = !estVariante(vu) && vu.id !== actif.id ? `<button type="button" class="ghost small" id="edtUse" title="Ta journée et ton cahier journal suivent « ${esc(actif.nom)} »">${picto("circle-check")} Utiliser<span class="pc-seul"> celui-ci</span></button>` : "";
  const reglages = `<button type="button" class="ghost small" id="edtReg" title="Nom, niveaux et horaires" aria-label="Réglages de cet emploi du temps">${picto("settings")}<span class="pc-seul"> Réglages</span></button>`;
  // La bascule Simplifié / Détaillé est sur cette rangée dans les deux vues : elle ne bouge pas quand on change.
  const vue = `<span class="grow"></span><span class="edt-vue-z">${choixVueEdt()}${boutonsZoomEdt(edtDetail ? "d" : "s")}</span>`;
  if (modeListeEdt() === "cartes") return `<div class="edt-choix"><span class="colle"><a class="btn ghost small" href="#/edt/liste" title="Tous mes emplois du temps">${picto("layout-grid")}<span class="pc-seul"> Mes emplois du temps</span></a><span class="btn ghost small edt-sel-lib">${nom}</span>${reglages}${utiliser}</span>${vue}</div>`;
  return `<div class="edt-choix"><span class="colle edt-sel"><button type="button" class="ghost small edt-sel-btn" id="edtListe" aria-haspopup="true" aria-expanded="false" title="Mes emplois du temps">${nom} ${picto("chevron-down")}</button>${reglages}${utiliser}</span>${vue}</div>`;
}
// Menu « ··· » d'un emploi du temps (liste déroulante et cartes).
function actionsEdt(e) {
  const actif = edtActif();
  return [["reg", "settings", estVariante(e) ? "Nom et dates" : "Nom, niveaux et horaires"], ...(estVariante(e) ? [] : [["dup", "copy", "Dupliquer"]]), ...(!estVariante(e) && e.id !== actif.id ? [["use", "circle-check", "Utiliser pour ma journée"]] : []), ...(estVariante(e) || edts().filter((x) => !estVariante(x)).length > 1 ? [["del", "trash-2", "Supprimer"]] : [])];
}
function faireActionEdt(k, e, apres) {
  if (k === "reg") { edtVu = e.id; return reglerEdt(e); }
  if (k === "use") { utiliserEdt(e.id); return apres(); }
  if (k === "dup") {
    const x = { id: uid(), nom: nomUniqueEdt(`${e.nom} (copie)`), ...(e.niveaux ? { niveaux: [...e.niveaux] } : {}), ...(e.horaires ? { horaires: { ...e.horaires } } : {}) };
    listeEdts().push(x); state.edt.push(...slotsEdt(e.id).map((s) => { const c = { ...structuredClone(s), id: uid(), edt: x.id }; delete c.src; return c; }));
    save("reglages"); save("edt"); edtVu = x.id; return apres();
  }
  if (k === "del") {
    if (estVariante(e)) { if (!confirm(`Supprimer « ${e.nom} » ? À ces dates, l'emploi du temps de l'année revient.`)) return; supprimerVariante(e); if (edtVu === e.id) edtVu = e.base; return apres(); }
    const n = slotsEdt(e.id).length;
    if (!confirm(`Supprimer « ${e.nom} »${n ? ` et ses ${n} créneaux` : ""} ? Les jours déjà remplis du cahier journal gardent leurs horaires.`)) return;
    for (const v of variantesDe(e.id)) supprimerVariante(v);
    if (edtActif().id === e.id) utiliserEdt(edts().find((y) => y.id !== e.id && !estVariante(y)).id);
    if (edts()[0].id === e.id) for (const s of state.edt) s.edt = edtDe(s);
    state.edt = state.edt.filter((s) => edtDe(s) !== e.id);
    state.reglages.edts = listeEdts().filter((y) => y.id !== e.id);
    if (edtVu === e.id) edtVu = null; save("edt"); save("reglages"); return apres();
  }
}
// Petit menu flottant sous un bouton ; se ferme au clic dehors ou avec Échap.
let finMenuEdt = null;
function menuFlottant(ancre, html, surClic, cls = "") {
  finMenuEdt?.();
  const d = document.createElement("div");
  d.className = `edt-pop ${cls}`; d.setAttribute("role", "menu"); d.innerHTML = html;
  document.body.append(d);
  const r = ancre.getBoundingClientRect(), w = Math.min(d.offsetWidth, innerWidth - 16);
  d.style.left = `${Math.max(8, Math.min(r.left, innerWidth - w - 8))}px`;
  d.style.top = `${r.bottom + 6 + scrollY}px`;
  ancre.setAttribute("aria-expanded", "true");
  const fermer = () => { d.remove(); ancre.setAttribute("aria-expanded", "false"); document.removeEventListener("pointerdown", dehors, true); document.removeEventListener("keydown", echap); finMenuEdt = null; };
  const dehors = (e) => { if (!d.contains(e.target) && !ancre.contains(e.target)) fermer(); };
  const echap = (e) => { if (e.key === "Escape") { fermer(); ancre.focus(); } };
  setTimeout(() => document.addEventListener("pointerdown", dehors, true));
  document.addEventListener("keydown", echap);
  d.onclick = (e) => surClic(e, fermer);
  finMenuEdt = fermer;
  d.querySelector("button")?.focus({ preventScroll: true });
  return d;
}
const menuActionsHTML = (e) => actionsEdt(e).map(([k, ic, t]) => `<button type="button" class="edt-pop-act${k === "del" ? " danger-txt" : ""}" data-act="${k}">${picto(ic)} ${t}</button>`).join("");
function ouvrirMenuActions(ancre, e, apres) {
  menuFlottant(ancre, menuActionsHTML(e), (ev, fermer) => { const b = ev.target.closest("[data-act]"); if (!b) return; fermer(); faireActionEdt(b.dataset.act, e, apres); }, "edt-pop-actions");
}
function ouvrirListeEdts(ancre) {
  const vu = edtAffiche();
  const ligne = (e) => `<div class="edt-it${e.id === vu.id ? " on" : ""}${estVariante(e) ? " var" : ""}"><button type="button" class="edt-it-choix" data-voir="${e.id}" role="menuitem"><span class="edt-it-ico">${e.id === vu.id ? picto("check") : estVariante(e) ? picto("calendar-range") : picto("calendar")}</span><span class="edt-it-n"><b>${esc(e.nom)}</b><span>${esc(sousTitreEdt(e))}</span></span>${badgeEdt(e)}</button><button type="button" class="ghost small edt-it-plus" data-plus="${e.id}" title="Actions" aria-label="Actions pour ${esc(e.nom)}">${picto("ellipsis")}</button></div>`;
  const L = edtsOrdonnes(), k = L.findIndex((e, i) => i > 0 && !estVariante(e));
  const html = `<div class="edt-pop-liste">${L.map((e, i) => (i === k ? `<div class="edt-pop-sep"></div>` : "") + ligne(e)).join("")}</div><div class="edt-pop-sep"></div><span class="colle edt-pop-pied"><button type="button" class="ghost small" data-pied="new">${picto("plus")} Nouv<span class="tel-seul">eau</span><span class="pc-seul">el emploi du temps</span></button><button type="button" class="ghost small" data-pied="var">${picto("calendar-range")} Semaines modifiées</button></span>`;
  menuFlottant(ancre, html, (ev, fermer) => {
    const v = ev.target.closest("[data-voir]"); if (v) { fermer(); edtVu = v.dataset.voir; edtSel = null; return viewEdt(); }
    const pl = ev.target.closest("[data-plus]"); if (pl) { const e = edts().find((x) => x.id === pl.dataset.plus); fermer(); return ouvrirMenuActions(ancre, e, viewEdt); }
    const pd = ev.target.closest("[data-pied]"); if (pd) { fermer(); return pd.dataset.pied === "new" ? nouvelEdt() : modifierPeriode(edtLundi ?? lundiDe(isoLocal(new Date())), null); }
  }, "edt-pop-edts");
}
// Aperçu miniature d'un emploi du temps (page en cartes) : une colonne par jour, les créneaux à l'échelle du temps.
function apercuEdt(e) {
  const S = slotsEdt(e.id), jours = JOURS.filter((j) => S.some((s) => s.jour === j));
  if (!S.length) return `<div class="edt-apercu vide">${picto("calendar")}</div>`;
  const t0 = Math.min(...S.map((s) => hm2min(s.debut))), t1 = Math.max(...S.map((s) => hm2min(s.fin))), H = Math.max(1, t1 - t0);
  const W = 100 / jours.length;
  return `<svg class="edt-apercu" viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true">${S.filter((s) => jours.includes(s.jour)).map((s) => `<rect x="${(jours.indexOf(s.jour) * W + 0.8).toFixed(2)}" y="${((hm2min(s.debut) - t0) / H * 60).toFixed(2)}" width="${(W - 1.6).toFixed(2)}" height="${Math.max(0.8, (hm2min(s.fin) - hm2min(s.debut)) / H * 60 - 0.6).toFixed(2)}" rx="1.2" fill="${esc(s.couleur || COULEURS[0])}"/>`).join("")}</svg>`;
}
function viewEdtListe() {
  finGrille?.(); finGrille = null; finMenuEdt?.();
  const vu = edtAffiche();
  const carte = (e) => `<article class="edt-carte${e.id === vu.id ? " on" : ""}${estVariante(e) ? " var" : ""}">
      <button type="button" class="edt-carte-voir" data-voir="${e.id}" aria-label="Ouvrir ${esc(e.nom)}">${apercuEdt(e)}</button>
      <div class="edt-carte-t"><button type="button" class="edt-carte-nom" data-voir="${e.id}">${estVariante(e) ? picto("calendar-range") + " " : ""}${esc(e.nom)}</button><button type="button" class="ghost small edt-it-plus" data-plus="${e.id}" title="Actions" aria-label="Actions pour ${esc(e.nom)}">${picto("ellipsis")}</button></div>
      <span class="edt-carte-s">${badgeEdt(e)}${esc(sousTitreEdt(e))}${estVariante(e) ? ` · remplace « ${esc(edts().find((x) => x.id === e.base)?.nom ?? "")} »` : ""}</span>
    </article>`;
  app.innerHTML = `<div class="toolbar"><a class="btn ghost ico-tel" href="#/edt">${picto("arrow-left")} Emploi du temps</a><span class="grow"></span><span class="colle"><button type="button" class="ghost ico-tel" id="elNew" title="Nouvel emploi du temps">${picto("plus")} Nouveau<span class="pc-seul"> emploi du temps</span></button><button type="button" class="ghost" id="elVar">${picto("calendar-range")} Semaines modifiées</button></span></div>
    <div class="edt-cartes">${edtsOrdonnes().map(carte).join("")}</div>`;
  app.onclick = (ev) => {
    const v = ev.target.closest("[data-voir]"); if (v) { edtVu = v.dataset.voir; edtSel = null; location.hash = "#/edt"; return; }
    const pl = ev.target.closest("[data-plus]"); if (pl) return ouvrirMenuActions(pl, edts().find((x) => x.id === pl.dataset.plus), viewEdtListe);
    if (ev.target.closest("#elNew")) return nouvelEdt();
    if (ev.target.closest("#elVar")) return modifierPeriode(edtLundi ?? lundiDe(isoLocal(new Date())), null);
  };
}
function viewEdt() {
  finMenuEdt?.();
  if (edtDetail) return viewEdtDetail();
  const days = state.reglages.jours ?? ["Lundi", "Mardi", "Jeudi", "Vendredi"];
  const vu = edtAffiche(), actif = edtActif(), liste = edts(), mat = edtMaternelle(vu), mesSlots = slotsEdt(vu.id);
  const multi = niveauxEdt(vu).length > 1;
  const tags = (s) => [s.organisation && s.organisation !== "classe" && nomOrga(s.organisation), s.atsem && "ATSEM"].filter(Boolean);
  // Corps d'une bulle de la grille (js/edt-grille.js) : l'horaire est écrit par la grille.
  const contenuBulle = (s) => `<strong>${esc(s.discipline || "")}${badgeNiveau(s)}</strong>${s.libelle ? `<span class="eg-lib">${esc(s.libelle)}</span>` : ""}
        ${tags(s).length ? `<span class="slot-tags">${tags(s).map((t) => `<i>${esc(t)}</i>`).join("")}</span>` : ""}`;
  const H = horairesEdt(vu), horsN = mesSlots.filter((s) => s.debut < H.debut || s.fin > H.fin).length;
  if (edtSel && !mesSlots.some((s) => s.id === edtSel)) edtSel = null;
  const nivTxt = niveauxEdt(vu).join("-");
  app.innerHTML = `
    ${choixEdtHTML(vu, actif)}
    ${estVariante(vu) ? `<div class="banner-soft edt-autre">${picto("calendar-range")} Utilisé ${esc(datesVariante(vu))} à la place de « ${esc(edts().find((e) => e.id === vu.base)?.nom ?? "")} ». <button type="button" class="link" id="edtReg2">Changer les dates</button></div>` : ""}
    <p class="intro">Ton emploi du temps type, valable toute l'année : place chaque moment une seule fois${mat ? " (un créneau peut être créé pour plusieurs jours d'un coup)" : ""}. Il remplit chaque jour du <a href="#/journal">cahier journal</a> ; ce que tu changes ici vaut aussi pour les semaines à venir. Pour une semaine ou un jour particulier (sortie, piscine…), passe en Détaillé.${multi ? " Classe à plusieurs niveaux : indique le niveau d'un créneau pour faire deux activités en parallèle." : ""}</p>
    <div class="toolbar edt-barre">
      <div class="days-pick colle" role="group" aria-label="Jours de classe">${JOURS.map((d) => `<label title="${d}"><input type="checkbox" value="${d}" ${days.includes(d) ? "checked" : ""}> ${d.slice(0, 3)}</label>`).join("")}</div>
      <span class="no-print">${aide(`<span class="pc-seul">Glisse un créneau : sur un cours, il le remplace ; entre deux cours, il s'insère et pousse la suite. Alt ou Ctrl en lâchant : il est dupliqué. Tire son bas pour changer sa durée.</span><span class="tel-seul">Touche un créneau pour le choisir, garde le doigt appuyé pour le déplacer, tire son bas pour changer sa durée.</span>`, "Comment déplacer les créneaux")}</span>
      <span class="colle"><button class="primary ico-tel" id="edtAuto" title="Générer un emploi du temps">${picto("sparkles")} Générer<span class="pc-seul"> un emploi du temps</span></button><button class="ghost ico-tel" id="edtImp" title="Imprimer ou PDF">${picto("printer")} Imprimer<span class="pc-seul"> ou PDF</span></button></span>
    </div>
    ${!mesSlots.length && !mat ? `<div class="banner-soft edt-modeles">${picto("sparkles")} Pas encore de créneau. Donne tes matières et leur temps par semaine : l'app te propose des emplois du temps. <button type="button" class="primary small" id="edtAuto2">Générer un emploi du temps</button></div>` : ""}
    ${!mesSlots.length && mat ? `<div class="banner-soft edt-modeles">${picto("sparkles")} Pars d'une journée type de maternelle, puis adapte-la : ${NIVEAUX_MAT.map((n) => `<button type="button" class="pill" data-modele="${n}">Modèle ${n}</button>`).join("")}</div>` : ""}
    <div class="banner-soft eg-alerte" ${horsN ? "" : "hidden"}>${picto("triangle-alert")} <span>${horsN > 1 ? `${horsN} créneaux sortent` : "Un créneau sort"} de ta journée (${esc(H.debut)}–${esc(H.fin)}) : en rouge pointillé.</span> <button type="button" class="link" id="edtHor">Changer les horaires</button></div>
    ${grilleHTML({ jours: days, slots: mesSlots, horaires: H, contenu: contenuBulle, couleur: (s) => s.couleur || COULEURS[0], selection: edtSel, picto, esc, zoom: zoomEdt("s") })}
    ${mat ? reperesMatHTML(days) : ""}
    ${volumesHTML(days)}`;
  $(".days-pick", app).onchange = () => {
    state.reglages.jours = JOURS.filter((d) => $(`.days-pick input[value="${d}"]`, app).checked);
    save("reglages"); viewEdt();
  };
  const defil = $(".eg-defil", app); if (defil) defil.scrollLeft = edtDefil;
  defil?.addEventListener("scroll", () => (edtDefil = defil.scrollLeft), { passive: true });
  finGrille?.();
  finGrille = brancherGrille(app, {
    slots: mesSlots,
    selection: () => edtSel, choisir: (id) => (edtSel = id),
    barre: () => `<span class="eg-barre colle" data-mv-ignore><button type="button" class="ghost small" data-egact="modifier" title="Modifier">${picto("pencil")}<span class="pc-seul"> Modifier</span></button><button type="button" class="ghost small" data-egact="dupliquer" title="Dupliquer juste après">${picto("copy")}<span class="pc-seul"> Dupliquer</span></button><button type="button" class="ghost small" data-egact="supprimer" title="Supprimer" aria-label="Supprimer">${picto("trash-2")}</button></span>`,
    modifier: (id) => { const s = state.edt.find((x) => x.id === id); if (s) editSlot(s); },
    ajouter: (jour, t) => editSlot({ jour, debut: min2hm(t), fin: min2hm(t + 45) }),
    dupliquer: (id) => { const L = enMinutes(mesSlots), s = L.find((x) => x.id === id); validerGrille(appliquerGrille(L, { type: "copier", id, jour: s.jour, debut: s.fin }), { type: "copier", id }); },
    supprimer: (id) => {
      const s = state.edt.find((x) => x.id === id); if (!s) return;
      const avant = structuredClone(state.edt);
      state.edt = state.edt.filter((x) => x.id !== id); edtSel = null;
      save("edt"); const suivi = propagerEdt(avant); annulerEdt(avant, `« ${s.discipline || "Créneau"} » supprimé`, suivi.defaire); viewEdt();
    },
    valider: (res, op, opt) => validerGrille(res, op, opt),
  });
  app.onclick = (e) => {
    const mo = e.target.closest("[data-edtmode]"); if (mo) return changerVueEdt(mo);
    const zb = e.target.closest("[data-egzoom]"); if (zb) { changerZoomEdt("s", zb.dataset.egzoom); return viewEdt(); }
    const a = e.target.closest("[data-add]"); if (a) return editSlot({ jour: a.dataset.add });
    if (e.target.closest("#edtHor")) return reglerEdt(vu);
    const nv = e.target.closest("[data-volniv]"); if (nv) { volNiveau = nv.dataset.volniv; return viewEdt(); }
    const v = e.target.closest("[data-edtvu]"); if (v) { edtVu = v.dataset.edtvu; return viewEdt(); }
    const md = e.target.closest("[data-modele]");
    if (md) { state.edt.push(...creneauxModele(md.dataset.modele, days, vu.id)); save("edt"); return viewEdt(); }
    if (e.target.closest("#edtNew")) return nouvelEdt();
    if (e.target.closest("#edtListe")) return document.querySelector(".edt-pop-edts") ? finMenuEdt?.() : ouvrirListeEdts(e.target.closest("#edtListe"));
    if (e.target.closest("#edtReg, #edtReg2")) return reglerEdt(vu);
    if (e.target.closest("#edtVar")) return modifierPeriode(edtLundi ?? lundiDe(isoLocal(new Date())), null);
    if (e.target.closest("#edtUse")) { utiliserEdt(vu.id); return viewEdt(); }
    if (e.target.closest("#volProfil")) return reglerEdt(vu);
    if (e.target.closest("#edtImp")) return imprimerEdt();
    if (e.target.closest("#edtAuto, #edtAuto2")) return assistantEdt();
    if (e.target.closest("#volEquil")) return equilibrerEdt();
  };
}
// ---------- emploi du temps détaillé (v0.120) ----------
// Une semaine datée, sur la même grille que l'emploi du temps type, où chaque créneau montre ce qui est prévu ce
// jour-là : fiche, contenu et objectif du cahier journal, ateliers de la semaine (maternelle), ou à défaut la séance
// que les progressions prévoient. Rien n'est saisi deux fois : toucher un créneau modifie le cahier journal.
// o.journal : la même vue, ouverte depuis le cahier journal (bascule Jour / Semaine, adresse #/journal/semaine/<date>).
function viewEdtDetail(o = {}) {
  finGrille?.(); finGrille = null;
  const auj = isoLocal(new Date());
  const parDefaut = () => addDays(lundiDe(auj), new Date().getDay() % 6 === 0 ? 7 : 0);
  // Depuis la page Emploi du temps : celui qui est affiché (choisi dans la liste) ; depuis le cahier journal : celui en cours.
  const actif = edtActif(), liste = edts(), vu = o.journal ? actif : edtAffiche();
  // Une semaine modifiée qu'on vient de choisir s'ouvre sur ses dates ; ensuite on navigue librement.
  if (!o.journal && vu.id !== edtVuDetail && estVariante(vu) && !(edtLundi && edtLundi <= vu.au && addDays(edtLundi, 6) >= vu.du)) edtLundi = lundiDe(vu.du);
  if (!o.journal) edtVuDetail = vu.id;
  const lundi = o.journal ? (/^\d{4}-\d\d-\d\d$/.test(o.date ?? "") ? lundiDe(o.date) : parDefaut()) : (edtLundi ??= parDefaut());
  // Les jours où l'emploi du temps affiché est celui qui sert : les créneaux du cahier journal ; sinon sa semaine type.
  // Hors de ses dates, une semaine modifiée laisse place à son emploi du temps de base.
  const edtCeJour = (date) => (estVariante(vu) && (date < vu.du || date > vu.au) ? edts().find((e) => e.id === vu.base) ?? actif : vu);
  const sertCeJour = (date) => [actif.id, edtDuJour(date).id].includes(edtCeJour(date).id);
  const redessiner = () => viewEdtDetail(o);
  const allerSemaine = (l) => { if (o.journal) location.hash = `#/journal/semaine/${l}`; else { edtLundi = l; viewEdtDetail(); } };
  const days = state.reglages.jours ?? ["Lundi", "Mardi", "Jeudi", "Vendredi"];
  const jours = JOURS.filter((d) => days.includes(d) || state.journal[addDays(lundi, JOURS.indexOf(d))]?.slots?.length);
  const dateDe = (d) => addDays(lundi, JOURS.indexOf(d));
  const prevues = progressionSemaine(lundi).filter((x) => x.se), utilisees = seancesUtilisees();
  const fAt = ateliersDe(lundi);
  const estAtelier = (s) => s.organisation === "ateliers" || /atelier/i.test(`${s.discipline} ${s.libelle ?? ""}`);
  const slots = [], infos = new Map(), proposees = new Set(); // une séance prévue n'est proposée qu'une fois
  for (const d of jours) {
    const date = dateDe(d), J = state.journal[date], st = statutJour(date);
    if (st && st.type !== "weekend" && !(sertCeJour(date) && J?.slots)) { slots.push({ id: "ferie-" + d, jour: d, ferie: true, discipline: st.nom, couleur: "#ececec" }); continue; }
    const duJour = sertCeJour(date) ? creneauxDuJour(date) : slotsEdt(edtCeJour(date).id).filter((x) => x.jour === d).sort(parDebut);
    const atJ = duJour.filter(estAtelier);
    for (const s of duJour) {
      const id = `${date}|${s.id}`, c = J?.creneaux?.[s.id];
      const sug = contenuVide(c) && !estAncre(s) ? prevues.find((x) => !utilisees.has(x.cle) && !proposees.has(x.cle) && progVaSur(x.p, s)) : null;
      if (sug) proposees.add(sug.cle);
      const at = fAt && estAtelier(s) ? ateliersDuCreneau(fAt, d, atJ, s) : null;
      const ip = J?.imprevu, touche = ip && (ip.journee || (s.debut < ip.fin && s.fin > ip.debut));
      infos.set(id, { date, s, c, sug, at, touche });
      slots.push({ ...s, id, jour: d });
    }
  }
  // Un jour férié ou de vacances occupe toute la colonne.
  const vrais = slots.filter((s) => !s.ferie), H = horairesEdt(vu);
  const t0 = vrais.length ? vrais.map((s) => s.debut).sort()[0] : H.debut, t1 = vrais.length ? vrais.map((s) => s.fin).sort().pop() : H.fin;
  for (const s of slots) if (s.ferie) Object.assign(s, { debut: t0 < H.debut ? t0 : H.debut, fin: t1 > H.fin ? t1 : H.fin });
  const ligne = (cls, html) => `<span class="eg-d ${cls}">${html}</span>`;
  const contenu = (x) => {
    if (x.ferie) return `<strong>${esc(x.discipline)}</strong>`;
    // Une fiche « Ateliers » liée au créneau (copiée d'une autre semaine) n'est pas montrée : les ateliers affichés sont ceux de la semaine.
    const { s, c, sug, at, touche } = infos.get(x.id), f0 = c?.ficheId && state.fiches.find((y) => y.id === c.ficheId), f = f0?.genre === "ateliers" ? null : f0;
    const statut = c?.statut ?? (c?.fait ? "fait" : "");
    const notes = (c?.notes ?? "").trim(), d = [];
    if (f) d.push(ligne("eg-dt", esc(f.titre)));
    if (notes && notes !== f?.titre) d.push(ligne("eg-dn", esc(notes)));
    if (c?.objectif?.trim()) d.push(ligne("eg-do", `${picto("target")} ${esc(c.objectif.trim())}`));
    if (at?.lignes.some((l) => l.a)) d.push(ligne("eg-dat", at.lignes.filter((l) => l.a).map((l) => `<span style="--g:${l.g.couleur}"><i></i>${esc(l.g.nom)} : ${texteLigne(l, esc)}</span>`).join("")));
    if (!d.length && sug) d.push(ligne("eg-dsug", `${picto("calendar-days")} Prévu : ${esc(sug.titre)}`));
    if (!d.length && s.libelle) d.push(ligne("eg-dlib", esc(s.libelle)));
    const icone = touche ? picto("zap") : statut === "fait" ? picto("check") : statut === "reporter" ? picto("redo-2") : statut === "modifie" ? picto("pencil") : "";
    return `<strong>${esc(s.discipline || "")}${badgeNiveau(s)}${icone ? `<span class="eg-st">${icone}</span>` : ""}</strong>${d.join("")}`;
  };
  const entete = (d, court) => { const n = new Date(dateDe(d) + "T12:00").getDate(); return `<a class="eg-jlien" href="#/journal/${dateDe(d)}" title="Ouvrir ce jour du cahier journal">${court ? d.slice(0, 3) : d} ${n === 1 ? "1er" : n}</a>${dateDe(d) === auj ? ` <span class="eg-auj">aujourd'hui</span>` : ""}`; };
  const jourOuvert = auj >= lundi && auj <= addDays(lundi, 6) ? auj : lundi;
  // v0.253 : la semaine se modifie ici comme l'emploi du temps type, mais pour ces jours-là seulement (cahier journal, J.slots).
  // Seulement si l'emploi du temps affiché est celui qui sert ces jours-là (sinon on regarde la semaine type d'un autre).
  const editable = jours.every((d) => sertCeJour(dateDe(d)));
  app.innerHTML = `
    ${o.journal ? "" : choixEdtHTML(vu, actif)}
    ${!o.journal && estVariante(vu) ? `<div class="banner-soft edt-autre">${picto("calendar-range")} Utilisé ${esc(datesVariante(vu))} à la place de « ${esc(edts().find((e) => e.id === vu.base)?.nom ?? "")} ». <button type="button" class="link" id="edtReg2">Changer les dates</button></div>` : ""}
    <div class="toolbar edt-barre edt-detail-barre">
      ${o.journal ? choixVueJournal(jourOuvert, true) : ""}
      <span class="no-print">${aide(`Chaque créneau montre ce que tu as prévu ce jour-là dans le <a href="#/journal/${lundi}">cahier journal</a>. Touche un créneau pour écrire ce que tu vas y faire. « Prévu » : ce que tes progressions placent cette semaine, pas encore repris. « Remplir ma semaine » le place dans les créneaux vides.${editable ? " Glisse un créneau sur un autre pour les échanger, entre deux pour le déplacer ; tire son bas pour sa durée ; touche un vide pour en ajouter un. Ces changements ne valent que pour cette semaine : pour toutes les semaines, passe en Simplifié." : ""}${liste.length > 1 ? ` Emploi du temps affiché : « ${esc(vu.nom)} ».${vu.id !== actif.id && !estVariante(vu) ? " Il n'est pas en cours : tu vois sa semaine type, sans le contenu du cahier journal." : ""}` : ""}`, "Emploi du temps détaillé")}</span>
      <span class="edt-sem"><button type="button" class="ghost" data-sem="-7" aria-label="Semaine précédente">${picto("chevron-left")}</button><span class="edt-sem-txt">${esc(datesSemaine({ semaine: lundi, jours }))}</span><button type="button" class="ghost" data-sem="7" aria-label="Semaine suivante">${picto("chevron-right")}</button>${lundi !== lundiDe(auj) ? `<button type="button" class="ghost" data-sem="0">Cette semaine</button>` : ""}</span>
      <span class="grow"></span>
      ${o.journal ? boutonsZoomEdt("d") : ""}
      <span class="colle plein-tel"><button class="primary" id="edtRemplir">${picto("sparkles")} Remplir<span class="pc-seul"> ma semaine</span></button><button class="ghost" id="edtModif">${picto("calendar-range")} Modifier<span class="pc-seul"> cette semaine</span></button><button class="ghost" id="edtImp">${picto("printer")} Imprimer<span class="pc-seul"> ou PDF</span></button></span>
    </div>
    ${(() => { const V = [...new Set(jours.map((d) => varianteDu(dateDe(d))).filter(Boolean))], adaptes = jours.filter((d) => state.journal[dateDe(d)]?.slots);
      return V.length || adaptes.length ? `<div class="banner-soft edt-semmod">${picto("calendar-range")} ${V.map((v) => `Cette semaine suit <b>${esc(v.nom)}</b> (${esc(datesVariante(v))}). <button type="button" class="link" data-voirvar="${v.id}">Le modifier</button>`).join(" ")}${adaptes.length ? ` ${V.length ? "" : ""}Horaires adaptés le ${adaptes.map((d) => `<a href="#/journal/${dateDe(d)}">${d.toLowerCase()}</a>`).join(", ")}.` : ""}</div>` : ""; })()}
    ${!vrais.length && !slots.length ? `<div class="banner-soft">${picto("info")} Pas encore de créneau dans ton emploi du temps. <button type="button" class="primary small" data-edtmode="0">Faire mon emploi du temps</button></div>` : ""}
    ${slots.length ? grilleHTML({ jours, slots, horaires: { debut: t0 < H.debut ? t0 : H.debut, fin: t1 > H.fin ? t1 : H.fin }, contenu, couleur: (x) => x.couleur || COULEURS[0], selection: null, picto, esc, lecture: true, edition: editable, zoom: zoomEdt("d"), entete }) : ""}`;
  // Les jours fériés ne s'ouvrent pas.
  $$(".eg-b", app).forEach((b) => { if (b.dataset.id.startsWith("ferie-")) { b.classList.add("eg-ferie"); b.removeAttribute("role"); b.removeAttribute("tabindex"); } else b.setAttribute("aria-label", `${b.getAttribute("aria-label")}, ${fmtLong(infos.get(b.dataset.id).date)}`); });
  if (editable) finGrille = brancherGrille(app, {
    slots: slots.filter((x) => !x.ferie), echange: true,
    selection: () => null, choisir: () => {}, barre: () => "",
    ouvrir: (id) => ouvrir({ dataset: { id } }), modifier: (id) => ouvrir({ dataset: { id } }),
    ajouter: (jour, t) => { const date = dateDe(jour); if (statutJour(date)) return; editSlot({ jour, debut: min2hm(t), fin: min2hm(t + 45) }, cibleJourDe(date, redessiner)); },
    valider: (res, op) => validerSemaine(res, op),
  });
  // Résultat d'un geste sur la semaine → les créneaux de chaque jour touché (J.slots), le contenu suit son créneau.
  function validerSemaine(res, op) {
    const avant = new Map(), garde = (d) => { if (!avant.has(d)) avant.set(d, structuredClone(state.journal[d] ?? null)); };
    const src = infos.get(op.id), nouvelId = uid(), listes = new Map();
    for (const d of jours) {
      const date = dateDe(d), N = res.filter((r) => r.jour === d), O = slots.filter((x) => x.jour === d && !x.ferie);
      const change = N.length !== O.length || N.some((r) => { const x = O.find((y) => y.id === r.id); return !x || hm2min(x.debut) !== r.debut || hm2min(x.fin) !== r.fin; });
      if (!change) continue;
      if (slots.some((x) => x.jour === d && x.ferie)) { toastAnnuler("Pas de classe ce jour-là", () => {}); return redessiner(); }
      listes.set(date, N);
    }
    if (!listes.size) return redessiner();
    for (const [date, N] of listes) {
      garde(date);
      const J = (state.journal[date] ??= { creneaux: {}, notes: "" }), L = [];
      for (const r of N) {
        const x = r.id === COPIE_GRILLE ? src : infos.get(r.id); if (!x) continue;
        let sid = r.id === COPIE_GRILLE ? nouvelId : x.s.id;
        if (L.some((y) => y.id === sid)) sid = uid(); // le même créneau existe déjà ce jour-là (jour recopié d'un autre)
        L.push({ ...structuredClone(x.s), id: sid, jour: jourDe(date), debut: min2hm(r.debut), fin: min2hm(r.fin) });
        // Le contenu du cahier journal suit son créneau d'un jour à l'autre ; une copie emporte une copie du contenu.
        const C = state.journal[x.date]?.creneaux?.[x.s.id];
        if (r.id === COPIE_GRILLE) { if (C) { const k = structuredClone(C); delete k.fait; delete k.statut; delete k.reporteVers; delete k.reporteDe; (J.creneaux ??= {})[sid] = k; } }
        else if (x.date !== date || sid !== x.s.id) { if (C) { garde(x.date); (J.creneaux ??= {})[sid] = C; if (x.date !== date) delete state.journal[x.date].creneaux[x.s.id]; } }
      }
      J.slots = L.sort(parDebut);
    }
    save("journal");
    const nom = (x) => `« ${x?.s.discipline || "Créneau"} »`, cible = op.remplace && infos.get(op.remplace);
    const quoi = op.type === "duree" ? `${nom(src)} : ${dureeTxt(min2hm(res.find((r) => r.id === op.id).debut), min2hm(res.find((r) => r.id === op.id).fin))}`
      : op.echange ? `${nom(src)} et ${nom(cible)} échangés` : op.type === "copier" ? `${nom(src)} dupliqué` : `${nom(src)} déplacé`;
    toastAnnuler(`${quoi} · cette semaine seulement`, () => { for (const [d, J] of avant) { if (J) state.journal[d] = J; else delete state.journal[d]; } save("journal"); redessiner(); });
    redessiner();
  }
  const defil = $(".eg-defil", app); if (defil) defil.scrollLeft = edtDefil;
  defil?.addEventListener("scroll", () => (edtDefil = defil.scrollLeft), { passive: true });
  const ouvrir = (b) => { const x = infos.get(b?.dataset.id); if (x) creneauDuJour(x.date, x.s, x.sug, x.at, redessiner); };
  app.onkeydown = editable ? null : (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.matches?.(".eg-b[data-id]")) { e.preventDefault(); ouvrir(e.target); } };
  app.onclick = (e) => {
    const mo = e.target.closest("[data-edtmode]"); if (mo) return changerVueEdt(mo);
    const zb = e.target.closest("[data-egzoom]"); if (zb) { changerZoomEdt("d", zb.dataset.egzoom); return redessiner(); }
    const ad = e.target.closest("[data-add]"); if (ad) { const date = dateDe(ad.dataset.add); if (!statutJour(date)) editSlot({ jour: ad.dataset.add }, cibleJourDe(date, redessiner)); return; }
    if (e.target.closest("#edtListe")) return document.querySelector(".edt-pop-edts") ? finMenuEdt?.() : ouvrirListeEdts(e.target.closest("#edtListe"));
    if (e.target.closest("#edtReg, #edtReg2")) return reglerEdt(vu);
    if (e.target.closest("#edtUse")) { utiliserEdt(vu.id); return viewEdt(); }
    const sm = e.target.closest("[data-sem]"); if (sm) return allerSemaine(+sm.dataset.sem ? addDays(lundi, +sm.dataset.sem) : lundiDe(auj));
    if (e.target.closest("#edtImp")) return imprimerEdt({ quand: "semaine", semaine: lundi });
    if (e.target.closest("#edtRemplir")) return remplirMaSemaine(lundi, redessiner);
    if (e.target.closest("#edtModif")) return modifierPeriode(lundi, null);
    const vv = e.target.closest("[data-voirvar]"); if (vv) { edtVu = vv.dataset.voirvar; edtDetail = false; localStorage.setItem("bagaschool-edt-detail", "0"); if (o.journal) location.hash = "#/edt"; else viewEdt(); return; }
    const b = e.target.closest(".eg-b[data-id]"); if (b && !editable && !e.target.closest("a")) ouvrir(b);
  };
}
// Modifier les créneaux d'un seul jour (cahier journal) : la première modification copie les créneaux du jour (J.slots).
function cibleJourDe(date, apres) {
  const J = (state.journal[date] ??= { creneaux: {}, notes: "" });
  return { jourFixe: true, liste: () => { if (!J.slots) J.slots = structuredClone(creneauxDuJour(date)); return J.slots; }, apres: () => { J.slots?.sort(parDebut); save("journal"); apres(); } };
}
// Dupliquer un créneau du cahier journal (accueil, rituels…) sur d'autres jours : cette semaine ou jusqu'aux vacances.
// Le contenu va sur le créneau de même matière et même niveau de chaque jour, le plus proche en heure.
// La fiche, le contenu, l'objectif, les compétences, la différenciation et les supports sont copiés ; pas le bilan.
const CHAMPS_DUP = ["notes", "objectif", "ficheId", "competences", "differenciation", "supports"];
function creneauPareil(date, s) {
  const L = creneauxDuJour(date).filter((x) => x.discipline === s.discipline && (x.niveau || "") === (s.niveau || ""));
  return L.sort((a, b) => Math.abs(hm2min(a.debut) - hm2min(s.debut)) - Math.abs(hm2min(b.debut) - hm2min(s.debut)))[0] ?? null;
}
function datesDuplication(date, jours, portee) {
  const out = [];
  if (portee === "semaine") {
    const l = lundiDe(date);
    for (const j of jours) { const d = addDays(l, JOURS.indexOf(j)); if (d !== date && !statutJour(d)) out.push(d); }
    return out.sort();
  }
  // Jusqu'aux vacances : jours de classe cochés, du lendemain à la veille des prochaines vacances (au plus 20 semaines).
  for (let d = addDays(date, 1), n = 0; n < 140; d = addDays(d, 1), n++) {
    const st = statutJour(d);
    if (st?.type === "vacances") break;
    if (!st && jours.includes(jourDe(d))) out.push(d);
  }
  return out;
}
function dupliquerCreneau(date, s, apres) {
  if (!s) return;
  const src = state.journal[date]?.creneaux?.[s.id];
  if (contenuVide(src)) return alert("Ce créneau est vide : écris d'abord ce que tu y fais.");
  const classe = state.reglages.jours ?? ["Lundi", "Mardi", "Jeudi", "Vendredi"];
  let jours = classe.filter((j) => j !== jourDe(date)), portee = "semaine";
  const fmtJ = (d) => new Date(d + "T12:00").toLocaleDateString("fr-FR", { weekday: "short", day: "numeric" });
  const plan = () => datesDuplication(date, jours, portee).map((d) => ({ d, c: creneauPareil(d, s) }));
  openModal(`<h2 class="cj-titre"><span class="cj-pastille" style="--c:${s.couleur || COULEURS[0]}"></span>Dupliquer « ${esc(s.discipline || "Créneau")} »</h2>
    <p class="cj-quand">${capit(fmtLong(date))} · ${esc(s.debut)}–${esc(s.fin)}</p>
    <div class="field"><span class="field-label">Sur quels jours ?</span><div class="days-pick colle" id="dcJours">${classe.map((j) => `<label><input type="checkbox" value="${j}" ${jours.includes(j) ? "checked" : ""}> ${j.slice(0, 3)}</label>`).join("")}</div></div>
    <div class="field"><span class="field-label">Jusqu'à quand ?</span><div class="seg" id="dcPortee"><button type="button" data-p="semaine" class="on">Cette semaine</button><button type="button" data-p="vacances">Jusqu'aux vacances</button></div></div>
    <p class="dc-res" id="dcRes"></p>
    <div class="actions"><button type="button" class="ghost" data-close>Annuler</button><button type="button" class="primary" id="dcOk">${picto("copy")} Dupliquer</button></div>`, (m) => {
    const maj = () => {
      const P = plan(), ok = P.filter((x) => x.c), sans = P.filter((x) => !x.c);
      const remplace = ok.filter((x) => !contenuVide(state.journal[x.d]?.creneaux?.[x.c.id])).length;
      $("#dcRes", m).innerHTML = !P.length ? "Aucun jour de classe à ces dates."
        : `${ok.length ? `Copié sur <b>${ok.length} jour${ok.length > 1 ? "s" : ""}</b>${ok.length <= 6 ? ` : ${ok.map((x) => fmtJ(x.d)).join(", ")}` : ` (${fmtJ(ok[0].d)} au ${fmtJ(ok[ok.length - 1].d)})`}.` : ""}`
          + (remplace ? ` <span class="dc-alerte">${remplace} déjà rempli${remplace > 1 ? "s" : ""} : remplacé${remplace > 1 ? "s" : ""}.</span>` : "")
          + (sans.length ? ` Pas de créneau « ${esc(s.discipline)} » le ${sans.slice(0, 4).map((x) => fmtJ(x.d)).join(", ")}${sans.length > 4 ? "…" : ""}.` : "");
      $("#dcOk", m).disabled = !ok.length;
      $$("#dcPortee button", m).forEach((b) => b.classList.toggle("on", b.dataset.p === portee));
    };
    $("#dcJours", m).onchange = () => { jours = $$("#dcJours input:checked", m).map((i) => i.value); maj(); };
    $("#dcPortee", m).onclick = (e) => { const b = e.target.closest("[data-p]"); if (b) { portee = b.dataset.p; maj(); } };
    $("#dcOk", m).onclick = () => {
      const ok = plan().filter((x) => x.c), avant = [];
      for (const { d, c } of ok) {
        const J = (state.journal[d] ??= { creneaux: {}, notes: "" });
        avant.push([d, c.id, J.creneaux[c.id] ? structuredClone(J.creneaux[c.id]) : null]);
        const k = (J.creneaux[c.id] = { ...(J.creneaux[c.id] ?? {}) });
        for (const f of CHAMPS_DUP) { if (src[f] === undefined) delete k[f]; else k[f] = structuredClone(src[f]); }
        if (k.supports) k.supports = k.supports.map((x) => ({ ...x, id: uid() }));
        delete k.seance;
      }
      save("journal"); closeModal(true); apres?.();
      toastAnnuler(`« ${s.discipline} » copié sur ${ok.length} jour${ok.length > 1 ? "s" : ""}`, () => {
        for (const [d, id, k] of avant) { const J = state.journal[d]; if (k) J.creneaux[id] = k; else delete J.creneaux[id]; }
        save("journal"); apres?.();
      });
    };
    maj();
  }, apres);
}
// Ce qu'une fiche précise déjà passe dans le créneau du cahier journal, sans écraser ce qui y est saisi.
function lierFiche(c, ficheId) {
  c.ficheId = ficheId || null;
  const f = state.fiches.find((x) => x.id === c.ficheId);
  if (!f) return;
  if (!c.objectif?.trim() && f.objectif) c.objectif = f.objectif;
  if (!c.competences?.length && f.competences?.length) c.competences = [...f.competences];
  if (!c.differenciation?.trim() && f.differenciation) c.differenciation = f.differenciation;
}
// Petite fenêtre pour un créneau d'un jour : elle écrit dans le cahier journal de ce jour.
function creneauDuJour(date, s, sug, at, apres) {
  const J = (state.journal[date] ??= { creneaux: {}, notes: "" });
  const c = () => (J.creneaux[s.id] ??= {});
  const k = J.creneaux[s.id] ?? {};
  const fiches = [...state.fiches].filter((f) => f.genre !== "ateliers").sort((a, b) => (b.discipline === s.discipline) - (a.discipline === s.discipline));
  const lienFiche = (id) => (id ? `<a class="btn ghost" href="#/fiches/${esc(id)}" data-close>${picto("file-text")} Ouvrir</a>` : "");
  openModal(`<h2 class="cj-titre"><span class="cj-pastille" style="--c:${s.couleur || COULEURS[0]}"></span>${esc(s.discipline || "Créneau")}${badgeNiveau(s)}</h2>
    <p class="cj-quand">${capit(fmtLong(date))} · ${esc(s.debut)}–${esc(s.fin)}${s.libelle ? ` · ${esc(s.libelle)}` : ""}</p>
    ${sug ? `<div class="jt-sugg cj-sugg">${picto("calendar-days")} Prévu : <b>${esc(sug.s.titre || "Séquence")}</b> · ${esc(sug.titre)} <button type="button" class="pill" id="cjUtil">Utiliser</button></div>` : ""}
    <label>Ce que tu vas faire<textarea id="cjNotes" rows="4" placeholder="Contenu, déroulement, matériel…">${esc(k.notes ?? "")}</textarea></label>
    <label>Objectif<textarea id="cjObj" rows="2" placeholder="À la fin de la séance, les élèves sauront…">${esc(k.objectif ?? "")}</textarea></label>
    <div class="field"><span class="field-label">Fiche de préparation</span><span class="colle cj-fiche"><select id="cjFiche" aria-label="Fiche de préparation"><option value="">Aucune fiche</option>${fiches.map((f) => `<option value="${f.id}" ${f.id === k.ficheId ? "selected" : ""}>${esc(f.titre)}${f.discipline ? ` (${esc(f.discipline)})` : ""}</option>`).join("")}</select><span id="cjOuv">${lienFiche(k.ficheId)}</span></span></div>
    ${at?.lignes.some((l) => l.a) ? `<div class="jt-at"><a href="#/fiches/${esc(ateliersDe(lundiDe(date))?.id ?? "")}" data-close>${picto("layout-grid")} ${esc(at.t.nom)}</a>${at.lignes.map((l) => `<span class="jt-atg" style="--g:${l.g.couleur}"><i></i>${esc(l.g.nom)} : ${texteLigne(l, esc)}</span>`).join("")}</div>` : ""}
    <div class="actions"><span class="colle">${creneauxDuJour(date).some((y) => y.id === s.id) ? `<button type="button" class="ghost" id="cjHor" title="Horaires et matière de ce créneau, ce jour-là">${picto("clock")}<span class="pc-seul"> Horaires</span></button>` : ""}<button type="button" class="ghost" id="cjDup">${picto("copy")} Dupliquer<span class="pc-seul"> sur d'autres jours</span></button><a class="btn ghost" href="#/journal/${date}" data-close>${picto("notebook-pen")} <span class="pc-seul">Tout le </span>cahier journal</a></span><button type="button" class="primary" data-close>OK</button></div>`, (m) => {
    $("#cjDup", m).onclick = () => dupliquerCreneau(date, s, apres);
    $("#cjHor", m)?.addEventListener("click", () => {
      const cj = cibleJourDe(date, apres ?? (() => {})), x = cj.liste().find((y) => y.id === s.id);
      if (x) editSlot(x, cj); else closeModal(true);
    });
    m.oninput = (e) => {
      if (e.target.id === "cjNotes") { c().notes = e.target.value; save("journal"); }
      if (e.target.id === "cjObj") { c().objectif = e.target.value; save("journal"); }
    };
    $("#cjFiche", m).onchange = (e) => {
      lierFiche(c(), e.target.value); save("journal");
      $("#cjOuv", m).innerHTML = lienFiche(c().ficheId);
      if (!$("#cjObj", m).value.trim()) $("#cjObj", m).value = c().objectif ?? "";
    };
    $("#cjUtil", m)?.addEventListener("click", () => {
      appliquerSeance(c(), sug); save("journal");
      $("#cjNotes", m).value = c().notes ?? ""; $("#cjObj", m).value = c().objectif ?? "";
      $(".cj-sugg", m).remove();
    });
  }, apres);
}
// ---------- assistant : proposer un emploi du temps (v0.72, revu en v0.73) ----------
// La prof donne ses matières et le temps voulu par semaine ; js/edt-auto.js calcule UNE répartition, localement,
// avec des suggestions applicables d'un clic. Elle peut verrouiller des créneaux et régénérer le reste.
// La répartition validée remplit l'emploi du temps affiché s'il est vide, sinon devient un nouvel emploi du temps.
const DUREES_SEANCE = [20, 30, 40, 45, 50, 60, 70, 90, 120];
const AUTRE_MATIERE = "__autre";
const COUL_MATIERE = { "Français": 0, "Mathématiques": 1, "EPS": 2, "Éducation musicale": 3, "Langues vivantes": 4, "Arts plastiques": 5, "Sciences et technologie": 6, "Questionner le monde": 6, "Histoire-géographie": 3, "EMC": 5 };
function couleurMatiere(nom, k = 0) {
  const meme = state.edt.find((s) => s.discipline?.toLowerCase() === nom.toLowerCase());
  return meme?.couleur ?? COULEURS[COUL_MATIERE[nom] ?? k % 7];
}
const matieresConnues = () => [...disciplinesPour(niveauxEdt()).filter((d) => d !== "Autre"), "Rituels", "Lecture", "Calcul mental", "Anglais"];
function parametresAssistant() {
  const vu = edtAffiche(), sauv = state.reglages.assistantEdt;
  const recre = slotsEdt(vu.id).filter((s) => /r[ée]cr[ée]ation/i.test(s.discipline ?? ""));
  const rM = recre.find((s) => s.debut < "12:00"), rA = recre.find((s) => s.debut >= "12:00");
  const niv = niveauxEdt(vu).find((n) => grilleHoraire(n, anneeScolaire()));
  const base = {
    jours: state.reglages.jours ?? ["Lundi", "Mardi", "Jeudi", "Vendredi"], demiJours: ["Mercredi", "Samedi"],
    matin: { debut: "08:30", fin: "11:30" }, aprem: { debut: "13:30", fin: "16:30" },
    recreMatin: rM ? { debut: rM.debut, fin: rM.fin } : { debut: "10:00", fin: "10:15" },
    recreAprem: rA ? { debut: rA.debut, fin: rA.fin } : { debut: "15:00", fin: "15:15" },
    matieres: niv ? matieresDepuisGrille(grilleHoraire(niv, anneeScolaire())) : [], dureeMin: false,
  };
  return { ...base, ...(sauv ?? {}), jours: state.reglages.jours ?? base.jours, niv, verrous: [] };
}
// v0.242 : durée d'une séance par matière, choisie par la prof (formulaire « Générer » ou Turing). { [matière]: { min, max } } en minutes.
const borneSeance = (v) => { const n = Math.round(parseInt(v, 10) / 5) * 5; return n >= 15 && n <= 180 ? n : 0; };
const dureesSeances = () => state.reglages.dureesSeances ?? {};
const regleDuree = (nom) => dureesSeances()[String(nom ?? "").trim()] ?? {};
const ditDuree = (r) => (r.min && r.max ? (r.min === r.max ? `${r.min} min` : `${r.min} à ${r.max} min`) : r.min ? `au moins ${r.min} min` : r.max ? `au plus ${r.max} min` : "");
function borner(m, r) { // pose min / max sur une matière du générateur (max >= min)
  const min = borneSeance(r?.min), max = borneSeance(r?.max);
  delete m.min; delete m.max;
  if (min) m.min = min; if (max) m.max = Math.max(max, min);
  return m;
}
// Téléphone (≤ 600 px) : libellé court (« 45 min », « Au moins 1 h ») pour tenir sur la rangée compacte.
const libSeance = (d, min, court = matchMedia("(max-width:600px)").matches) => { const t = d < 60 ? d + " min" : dureeTxt("00:00", min2hm(d)); return court ? (min ? `Au moins ${t}` : t) : `Séances ${min ? "d'au moins" : "de"} ${t}`; };
function assistantEdt(p = parametresAssistant()) {
  const niv = p.niv ?? niveauxEdt().find((n) => grilleHoraire(n, anneeScolaire()));
  const hh = (m) => Math.floor((m || 0) / 60), mm = (m) => (m || 0) % 60;
  const connues = matieresConnues();
  const ligne = (m = { nom: "", minutes: 60, rythme: "seance", duree: 45, moment: "" }, perso = false) => {
    const durees = m.duree && !DUREES_SEANCE.includes(m.duree) ? [...DUREES_SEANCE, m.duree].sort((a, b) => a - b) : DUREES_SEANCE;
    const autre = perso || (m.nom && !connues.includes(m.nom));
    return `<div class="ae-ligne">
      <span class="ae-nomz"><select class="ae-nom" aria-label="Matière"><option value="" ${!m.nom && !autre ? "selected" : ""} disabled>Choisir une matière</option>${connues.map((d) => `<option ${d === m.nom ? "selected" : ""}>${esc(d)}</option>`).join("")}<option value="${AUTRE_MATIERE}" ${autre ? "selected" : ""}>Autre (à nommer)…</option></select>
      <input class="ae-perso" value="${esc(autre ? m.nom : "")}" placeholder="Nom de la matière" aria-label="Nom de la matière" ${autre ? "" : "hidden"}></span>
      <span class="ae-temps"><input type="number" class="ae-h" min="0" max="20" value="${hh(m.minutes)}" aria-label="Heures par semaine"> h <input type="number" class="ae-m" min="0" max="55" step="5" value="${String(mm(m.minutes)).padStart(2, "0")}" aria-label="Minutes"></span>
      <select class="ae-rythme" aria-label="Rythme"><option value="jour" ${m.rythme === "jour" ? "selected" : ""}>Chaque jour</option>${durees.map((d) => `<option value="${d}" ${m.rythme !== "jour" && m.duree === d ? "selected" : ""}>${libSeance(d, p.dureeMin)}</option>`).join("")}</select>
      <span class="ae-bornes" title="Durée d'une séance, en minutes">${picto("clock")}<input type="number" class="ae-bmin" min="15" max="180" step="5" value="${m.min ?? regleDuree(m.nom).min ?? ""}" placeholder="min" aria-label="Durée minimale d'une séance, en minutes"><span>à</span><input type="number" class="ae-bmax" min="15" max="180" step="5" value="${m.max ?? regleDuree(m.nom).max ?? ""}" placeholder="max" aria-label="Durée maximale d'une séance, en minutes"></span>
      <span class="ae-momz" data-v="${m.moment || ""}">${picto("sun-moon")}${picto("sun")}${picto("sunset")}<select class="ae-moment" aria-label="Moment" title="Moment de la journée"><option value="">Matin ou après-midi</option><option value="matin" ${m.moment === "matin" ? "selected" : ""}>Plutôt le matin</option><option value="aprem" ${m.moment === "aprem" ? "selected" : ""}>Plutôt l'après-midi</option></select></span>
      <button type="button" class="ghost small ae-sup" title="Retirer" aria-label="Retirer">${picto("x")}</button>
    </div>`;
  };
  const heure = (name, v) => `<input type="time" name="${name}" value="${esc(v ?? "")}" step="300">`;
  openModal(`<h2>${picto("sparkles")} Générer un emploi du temps${aide(`Indique tes matières et le temps de chacune par semaine : l'app te propose un emploi du temps, que tu peux affiner, puis modifier comme d'habitude.`)}</h2>
    <form id="f" class="ae">
      <section class="ae-bloc"><h3>Ta semaine</h3>
        <div class="days-pick ae-jours">${JOURS.map((d) => `<label><input type="checkbox" value="${d}" ${p.jours.includes(d) ? "checked" : ""}> ${d.slice(0, 3)}</label>`).join("")}</div>
        <label class="check"><input type="checkbox" name="demi" ${p.demiJours?.length ? "checked" : ""}> Mercredi et samedi : le matin seulement</label>
        <div class="ae-heures">
          <span class="ae-lib">Matin</span><span class="ae-paire">${heure("mD", p.matin.debut)}<span>à</span>${heure("mF", p.matin.fin)}</span>
          <span class="ae-lib">Récréation</span><span class="ae-paire">${heure("rmD", p.recreMatin?.debut)}<span>à</span>${heure("rmF", p.recreMatin?.fin)}</span>
          <span class="ae-lib">Après-midi</span><span class="ae-paire">${heure("aD", p.aprem.debut)}<span>à</span>${heure("aF", p.aprem.fin)}</span>
          <span class="ae-lib">Récréation</span><span class="ae-paire">${heure("raD", p.recreAprem?.debut)}<span>à</span>${heure("raF", p.recreAprem?.fin)}</span>
        </div>
        <p class="hint">Laisse une récréation vide s'il n'y en a pas.</p>
      </section>
      <section class="ae-bloc"><div class="label-row"><h3>Tes matières${aide("À côté de l'horloge : la durée d'une séance, minimum et maximum, en minutes. Laisse vide si tu n'as pas de préférence. Turing suit les mêmes durées.")}</h3>${niv ? `<button type="button" class="ghost small" id="aeOff">${picto("rotate-ccw")} Horaires officiels ${esc(niv)}</button>` : ""}</div>
        <div id="aeLignes">${p.matieres.map((m) => ligne(m)).join("")}</div>
        <span class="colle"><button type="button" class="ghost small" id="aeAdd">${picto("plus")} Ajouter une matière</button><button type="button" class="ghost small" id="aeAutre">${picto("pencil")} Matière personnalisée</button></span>
        <label class="check ae-min"><input type="checkbox" name="dureeMin" ${p.dureeMin ? "checked" : ""}> Durées de séance minimales : une séance peut durer plus longtemps pour éviter les trous</label>
        <p class="ae-total" id="aeTotal"></p>
      </section>
      <div class="actions"><button type="button" data-close class="ghost">Annuler</button><button class="primary">${picto("sparkles")} Proposer</button></div>
    </form>`, (m) => {
    m.classList.add("modal-large");
    const f = $("#f", m);
    const nomDe = (l) => { const v = $(".ae-nom", l).value; return (v === AUTRE_MATIERE ? $(".ae-perso", l).value : v).trim(); };
    const lire = () => {
      const t = (n) => f[n].value || "";
      const paire = (a, b) => (t(a) && t(b) && t(b) > t(a) ? { debut: t(a), fin: t(b) } : null);
      return {
        jours: JOURS.filter((d) => $(`.ae-jours input[value="${d}"]`, m).checked),
        demiJours: f.demi.checked ? ["Mercredi", "Samedi"] : [], dureeMin: f.dureeMin.checked,
        matin: { debut: t("mD"), fin: t("mF") }, aprem: { debut: t("aD"), fin: t("aF") },
        recreMatin: paire("rmD", "rmF"), recreAprem: paire("raD", "raF"),
        matieres: $$(".ae-ligne", m).map((l) => {
          const r = $(".ae-rythme", l).value;
          return borner({ nom: nomDe(l), precision: "", minutes: (+$(".ae-h", l).value || 0) * 60 + (+$(".ae-m", l).value || 0), rythme: r === "jour" ? "jour" : "seance", duree: r === "jour" ? 0 : +r, moment: $(".ae-moment", l).value }, { min: $(".ae-bmin", l).value, max: $(".ae-bmax", l).value });
        }).filter((x) => x.nom),
      };
    };
    const total = () => {
      const q = lire(), dispo = tempsDisponible(q), dem = q.matieres.reduce((s, x) => s + x.minutes, 0);
      $("#aeTotal", m).innerHTML = `Total demandé : <b>${hTxt(dem)}</b> · temps de classe hors récréations : <b>${hTxt(dispo)}</b>`
        + (dem > dispo ? `<span class="hint">Les horaires officiels comptent les récréations dans les 24 h : chaque matière sera réduite dans la même proportion.</span>` : dem < dispo ? `<span class="hint">Il reste ${hTxt(dispo - dem)} sans matière : l'app te proposera quoi en faire.</span>` : "");
    };
    f.addEventListener("input", total); f.addEventListener("change", total); total();
    f.dureeMin.addEventListener("change", () => $$(".ae-rythme option:not([value=jour])", m).forEach((o) => (o.textContent = libSeance(+o.value, f.dureeMin.checked))));
    const ajouter = (perso) => { $("#aeLignes", m).insertAdjacentHTML("beforeend", ligne(undefined, perso)); const l = $("#aeLignes .ae-ligne:last-child", m); (perso ? $(".ae-perso", l) : $(".ae-nom", l)).focus(); entree(l); total(); };
    $("#aeAdd", m).onclick = () => ajouter(false);
    $("#aeAutre", m).onclick = () => ajouter(true);
    $("#aeOff", m)?.addEventListener("click", () => { $("#aeLignes", m).innerHTML = matieresDepuisGrille(grilleHoraire(niv, anneeScolaire())).map((x) => ligne(x)).join(""); total(); });
    $("#aeLignes", m).onclick = (e) => { const b = e.target.closest(".ae-sup"); if (b) { b.closest(".ae-ligne").remove(); total(); } };
    $("#aeLignes", m).addEventListener("change", (e) => {
      const mo = e.target.closest(".ae-moment"); if (mo) mo.parentElement.dataset.v = mo.value;
      const s = e.target.closest(".ae-nom"); if (!s) return;
      const i = $(".ae-perso", s.closest(".ae-ligne")); i.hidden = s.value !== AUTRE_MATIERE; if (!i.hidden) i.focus();
    });
    f.onsubmit = (e) => {
      e.preventDefault();
      const q = lire();
      if (!q.jours.length) return alertInline(m, "Coche au moins un jour.");
      if (!(q.matin.fin > q.matin.debut)) return alertInline(m, "Vérifie les horaires du matin.");
      if ($$(".ae-ligne", m).some((l) => $(".ae-nom", l).value === AUTRE_MATIERE && !nomDe(l))) return alertInline(m, "Donne un nom à ta matière personnalisée.");
      if (!q.matieres.some((x) => x.minutes > 0)) return alertInline(m, "Ajoute au moins une matière avec un temps par semaine.");
      // Les créneaux verrouillés restent s'ils tiennent encore dans la nouvelle semaine et que leur matière existe.
      const B = blocs(q, false), noms = q.matieres.map((x) => x.nom);
      q.verrous = (p.verrous ?? []).filter((v) => noms.includes(v.discipline) && B.some((b) => b.jour === v.jour && b.debut <= hm2min(v.debut) && b.fin >= hm2min(v.fin)));
      memoriserAssistant(q);
      if (q.jours.join() !== (state.reglages.jours ?? []).join()) { state.reglages.jours = q.jours; save("reglages"); }
      propositionsEdt({ ...q, niv });
    };
  });
}
function memoriserAssistant(q) {
  state.reglages.assistantEdt = { demiJours: q.demiJours, matin: q.matin, aprem: q.aprem, recreMatin: q.recreMatin, recreAprem: q.recreAprem, matieres: q.matieres, dureeMin: !!q.dureeMin };
  // les durées de séance choisies ici valent aussi pour Turing (et l'inverse)
  const D = { ...dureesSeances() };
  for (const m of q.matieres) { if (m.min || m.max) D[m.nom] = { ...(m.min ? { min: m.min } : {}), ...(m.max ? { max: m.max } : {}) }; else delete D[m.nom]; }
  state.reglages.dureesSeances = D;
  save("reglages");
}
// Écran de la proposition : une grille, des créneaux verrouillables, des suggestions, Régénérer et Valider.
function propositionsEdt(p, variante = 0, o = {}) {
  const vu = edtAffiche(), estVide = !slotsEdt(vu.id).length;
  let r = null;
  const COURT = { "Mathématiques": "Maths", "Langues vivantes": "Langues", "Sciences et technologie": "Sciences", "Histoire-géographie": "Histoire-géo", "Éducation musicale": "Musique", "Questionner le monde": "QLM", "Récréation": "Récré" };
  // Couleurs : celle déjà utilisée dans tes emplois du temps, sinon la couleur habituelle, sinon une couleur encore libre.
  const palette = () => {
    const c = {}, prises = new Set();
    for (const x of p.matieres) { const v = state.edt.find((s) => s.discipline?.toLowerCase() === x.nom.toLowerCase())?.couleur ?? (COUL_MATIERE[x.nom] !== undefined ? COULEURS[COUL_MATIERE[x.nom]] : null); if (v) { c[x.nom] = v; prises.add(v); } }
    const libres = COULEURS.slice(0, 7).filter((v) => !prises.has(v));
    p.matieres.filter((x) => !c[x.nom]).forEach((x, i) => (c[x.nom] = libres[i % (libres.length || 1)] ?? COULEURS[i % 7]));
    return c;
  };
  const couleur = (s) => (s.pause ? COULEURS[7] : s.libre ? "#fff" : palette()[s.discipline] ?? couleurMatiere(s.discipline));
  const estVerrou = (s) => (p.verrous ?? []).some((v) => v.jour === s.jour && v.debut === s.debut);
  const grille = () => {
    const B = blocs(p, false), debutJ = Math.min(...B.map((b) => b.debut)), finJ = Math.max(...B.map((b) => b.fin));
    // La pause de midi est tassée à 20 minutes de hauteur.
    const mF = hm2min(p.matin.fin), aD = Math.max(mF, hm2min(p.aprem.debut)), midi = aD > mF ? 20 : 0;
    const y = (t) => (t <= mF ? t - debutJ : t >= aD ? t - aD + mF - debutJ + midi : mF - debutJ + ((t - mF) / (aD - mF)) * midi);
    const haut = y(finJ) || 1;
    return `<div class="ae-semaine" style="--n:${p.jours.length}">${p.jours.map((j) => `<div class="ae-jour"><b>${j.slice(0, 3)}</b><div class="ae-col">${r.slots.map((s, i) => [s, i]).filter(([s]) => s.jour === j).map(([s, i]) => {
      const d = hm2min(s.fin) - hm2min(s.debut), top = (y(hm2min(s.debut)) / haut) * 100, h = ((y(hm2min(s.fin)) - y(hm2min(s.debut))) / haut) * 100;
      const midiP = s.pause && /m[ée]ridienne/i.test(s.discipline), clic = !s.pause && !s.libre, v = clic && estVerrou(s);
      const nom = midiP ? "" : esc(d < 40 ? COURT[s.discipline] ?? s.discipline : s.discipline);
      const tag = clic ? "button" : "span";
      return `<${tag} ${clic ? `type="button" data-i="${i}" aria-pressed="${v}"` : ""} class="ae-cours${s.pause ? " pause" : ""}${s.libre ? " libre" : ""}${v ? " verrou" : ""}${d < 25 ? " ae-mini" : ""}" style="top:${top}%;height:${h}%;--c:${couleur(s)}" title="${esc(`${s.debut}–${s.fin} ${s.discipline}${clic ? (v ? " · verrouillé, touche pour déverrouiller" : " · touche pour verrouiller") : ""}`)}">${clic ? `<i class="ae-cad">${picto("lock")}</i>` : ""}<span>${nom}</span>${d >= 40 && !s.pause ? `<small>${esc(s.debut)}–${esc(s.fin)}</small>` : ""}</${tag}>`;
    }).join("")}</div></div>`).join("")}</div>`;
  };
  const cote = () => {
    const manque = r.manques.reduce((t, x) => t + x.minutes, 0), nbV = (p.verrous ?? []).length;
    const hors = (r.horsRegles ?? []).map((x) => `<b>${esc(x.nom)}</b> : ${x.n} séance${x.n > 1 ? "s" : ""} hors de la durée voulue`);
    const etat = !manque && !r.libres && !hors.length
      ? `<p class="ae-etat ok">${picto("circle-check")} Tout rentre dans la semaine.</p>`
      : `<div class="ae-etat">${picto("info")}<div>${[...r.manques.map((x) => `<b>${esc(x.nom)}</b> : ${hTxt(x.minutes)} sans place`), ...hors].join("<br>")}${r.libres ? `${r.manques.length || hors.length ? "<br>" : ""}<b>${hTxt(r.libres)}</b> « À choisir »` : ""}</div></div>`;
    return `${etat}
      ${r.reduction < 0.98 ? `<p class="hint">Tes matières dépassaient le temps de classe hors récréations : chacune a été réduite d'environ ${Math.round((1 - r.reduction) * 100)} %.</p>` : ""}
      ${r.suggestions.length ? `<h3 class="ae-st">Pour que ça passe</h3><div class="ae-suggs">${r.suggestions.map((s, i) => `<button type="button" class="ae-sugg" data-sugg="${i}">${picto("lightbulb")}<span><b>${esc(s.texte)}</b><small>${esc(s.effet)}</small></span>${picto("check")}</button>`).join("")}</div>` : ""}
      <p class="hint ae-astuce">${picto("lock")} ${nbV ? `${nbV} créneau${nbV > 1 ? "x" : ""} verrouillé${nbV > 1 ? "s" : ""} : « Régénérer » ne ${nbV > 1 ? "les" : "le"} touche pas. <button type="button" class="link" id="aeDeverr">Tout déverrouiller</button>` : "Un créneau te plaît ? Touche-le pour le verrouiller, puis « Régénérer » refait le reste."}</p>`;
  };
  openModal(`<h2>${picto("sparkles")} ${esc(o.titre ?? "Ton emploi du temps proposé")}</h2>${o.intro ? `<p class="hint">${o.intro}</p>` : ""}
    <div class="ae-vue"><div class="ae-grille" id="aeGrille"></div><aside class="ae-cote" id="aeCote"></aside></div>
    <div class="actions"><button type="button" class="ghost" id="aeRetour">${picto("arrow-left")} Modifier mes matières</button>
      <button type="button" class="ghost" id="aeRegen">${picto("refresh-cw")} Régénérer</button>
      <button type="button" class="primary" id="aeValider">${picto("check")} Valider cet emploi du temps</button></div>
    ${estVide ? `<p class="hint ae-dest">Il remplira « ${esc(vu.nom)} ». Tu pourras ensuite modifier chaque créneau.</p>` : `<div class="ae-dest"><span class="hint">« ${esc(vu.nom)} » a déjà des créneaux :</span>
      <div class="seg" id="aeDest"><button type="button" data-dest="nouveau" class="on">Garder les deux</button><button type="button" data-dest="remplacer">Remplacer « ${esc(vu.nom)} »</button></div></div>`}`, (m) => {
    m.classList.add("modal-large"); m.scrollTop = 0; modal.scrollTop = 0;
    const dessiner = (effet) => {
      r = proposerEmploiDuTemps(p, variante);
      $("#aeGrille", m).innerHTML = grille(); $("#aeCote", m).innerHTML = cote();
      if (!effet) return;
      vague($$("#aeGrille .ae-cours:not(.verrou):not(.pause)", m), "entre");
      vague($$("#aeCote .ae-sugg", m));
      if (effet === "ok" && !cout(r)) FX.bravo($("#aeCote .ae-etat", m));
    };
    dessiner("entre");
    $("#aeGrille", m).onclick = (e) => {
      const b = e.target.closest("[data-i]"); if (!b) return;
      const s = r.slots[+b.dataset.i];
      if (estVerrou(s)) p.verrous = p.verrous.filter((v) => !(v.jour === s.jour && v.debut === s.debut));
      else (p.verrous ??= []).push({ jour: s.jour, debut: s.debut, fin: s.fin, discipline: s.discipline, libelle: s.libelle ?? "" });
      b.classList.toggle("verrou", estVerrou(s)); b.setAttribute("aria-pressed", estVerrou(s));
      FX.bosse(b);
      $("#aeCote", m).innerHTML = cote();
    };
    $("#aeCote", m).onclick = (e) => {
      if (e.target.closest("#aeDeverr")) { p.verrous = []; $$("#aeGrille .verrou", m).forEach((b) => { b.classList.remove("verrou"); b.setAttribute("aria-pressed", "false"); }); $("#aeCote", m).innerHTML = cote(); return; }
      const b = e.target.closest("[data-sugg]"); if (!b) return;
      const s = r.suggestions[+b.dataset.sugg];
      FX.juste(b);
      p = { ...s.p, verrous: p.verrous, niv: p.niv }; if (!o.nom) memoriserAssistant(p);
      setTimeout(() => dessiner("ok"), moinsAnim() ? 0 : 220);
    };
    $("#aeRegen", m).onclick = (e) => {
      variante++;
      const ic = e.currentTarget.querySelector("svg"); ic?.classList.remove("ae-tourne"); void ic?.getBoundingClientRect(); ic?.classList.add("ae-tourne");
      dessiner("entre");
    };
    $("#aeRetour", m).onclick = () => assistantEdt(p);
    let dest = "nouveau";
    $("#aeDest", m)?.addEventListener("click", (e) => { const b = e.target.closest("[data-dest]"); if (!b) return; dest = b.dataset.dest; $$("#aeDest button", m).forEach((x) => x.classList.toggle("on", x === b)); });
    $("#aeValider", m).onclick = () => {
      let cible = vu.id;
      if (!estVide && dest === "nouveau") { const x = { id: uid(), nom: nomUniqueEdt(o.nom ?? `Proposition du ${fmtDu(isoLocal(new Date()))}`), ...(vu.niveaux?.length ? { niveaux: [...vu.niveaux] } : {}) }; listeEdts().push(x); cible = x.id; }
      if (!estVide && dest === "remplacer") {
        // Comme un changement d'emploi du temps : les jours déjà remplis du cahier journal gardent leurs horaires.
        if (vu.id === edtActif().id) {
          const ancien = slotsEdt(vu.id);
          for (const [date, J] of Object.entries(state.journal ?? {})) {
            if (J.slots || !Object.values(J.creneaux ?? {}).some((c) => !contenuVide(c))) continue;
            J.slots = structuredClone(ancien.filter((x) => x.jour === jourDe(date)));
          }
          save("journal");
        }
        if (edts()[0].id === vu.id) for (const x of state.edt) x.edt = edtDe(x); // les créneaux sans s.edt appartiennent au premier
        state.edt = state.edt.filter((x) => edtDe(x) !== vu.id);
      }
      state.edt.push(...r.slots.map((s) => ({ id: uid(), edt: cible, jour: s.jour, debut: s.debut, fin: s.fin, discipline: s.discipline, libelle: s.libelle ?? "", couleur: couleur(s) })));
      edtVu = cible; save("edt"); save("reglages"); closeModal(true); viewEdt();
      fete();
    };
  });
}
// « Équilibrer » (v0.74) : depuis le panneau Heures par matière, l'assistant reprend la semaine de l'emploi du temps
// affiché (horaires, récréations, matières et leurs habitudes) avec, comme temps par semaine, les horaires officiels
// (récréations retirées au prorata, comme le panneau). Les matières hors grille gardent leur temps actuel.
function equilibrerEdt() {
  const B = dernierBilan; if (!B) return;
  const base = parametresAssistant();
  const cours = B.slots.filter((s) => disciplineDe(s) !== "pause"), pauses = B.slots.filter((s) => disciplineDe(s) === "pause");
  const midi = pauses.find((s) => /m[ée]ridienne|cantine|d[ée]jeuner|repas/i.test(s.discipline ?? ""));
  const avant = (s) => s.debut < "12:00", tous = B.slots.filter((s) => !/accueil|sortie/i.test(s.discipline ?? ""));
  const min = (l, k) => l.map((s) => s[k]).sort()[0], max = (l, k) => l.map((s) => s[k]).sort().pop();
  const matinS = tous.filter(avant), apremS = tous.filter((s) => !avant(s) && s !== midi);
  const matin = matinS.length ? { debut: min(matinS, "debut"), fin: midi ? midi.debut : max(matinS, "fin") } : base.matin;
  const aprem = apremS.length ? { debut: midi ? midi.fin : min(apremS, "debut"), fin: max(apremS, "fin") } : base.aprem;
  const recre = pauses.filter((s) => /r[ée]cr[ée]ation/i.test(s.discipline ?? ""));
  const rM = recre.find(avant), rA = recre.find((s) => !avant(s));
  const demiJours = B.days.filter((j) => !B.slots.some((s) => s.jour === j && !avant(s)));
  // Habitudes d'une matière : chaque jour si elle revient tous les jours, sinon sa durée de séance la plus courante.
  const habitudes = (l) => {
    const jours = new Set(l.map((s) => s.jour)).size, durs = l.map((s) => hm2min(s.fin) - hm2min(s.debut)).sort((a, b) => a - b);
    const matinN = l.filter(avant).length;
    const moment = matinN === l.length ? "matin" : matinN === 0 ? "aprem" : "";
    return jours >= B.days.length - demiJours.length && jours > 2 ? { rythme: "jour", duree: 0, moment } : { rythme: "seance", duree: Math.max(20, Math.round(durs[Math.floor(durs.length / 2)] / 5) * 5), moment };
  };
  const parNom = new Map();
  for (const s of cours) { const n = (s.discipline || "").trim(); if (n) parNom.set(n, [...(parNom.get(n) ?? []), s]); }
  const duree = (l) => l.reduce((t, s) => t + hm2min(s.fin) - hm2min(s.debut), 0);
  const defauts = matieresDepuisGrille(grilleHoraire(B.niveau, anneeScolaire()));
  const matieres = [], vus = new Set();
  for (const r of B.lignes) {
    const noms = [...parNom.keys()].filter((n) => r.disc.includes(disciplineDe({ discipline: n })));
    const cur = noms.reduce((t, n) => t + duree(parNom.get(n)), 0);
    if (noms.length && cur) {
      let reste = r.cible;
      noms.forEach((n, i) => { const v = i === noms.length - 1 ? reste : Math.round((r.cible * duree(parNom.get(n))) / cur / 5) * 5; reste -= v; matieres.push({ nom: n, precision: "", minutes: Math.max(0, v), ...habitudes(parNom.get(n)) }); vus.add(n); });
    } else {
      const d = defauts.filter((x) => r.disc.includes(x.nom) || (r.disc.includes(disciplineDe({ discipline: x.nom }))));
      const tot = d.reduce((t, x) => t + x.minutes, 0) || 1;
      d.forEach((x) => matieres.push({ ...x, minutes: Math.round((r.cible * x.minutes) / tot / 5) * 5 }));
    }
  }
  for (const [n, l] of parNom) if (!vus.has(n) && !disciplineDe({ discipline: n })) matieres.push({ nom: n, precision: "", minutes: duree(l), ...habitudes(l) });
  const p = { ...base, jours: B.days, demiJours, matin, aprem, recreMatin: rM ? { debut: rM.debut, fin: rM.fin } : null, recreAprem: rA ? { debut: rA.debut, fin: rA.fin } : null, matieres, dureeMin: false, verrous: [] };
  propositionsEdt(p, 0, { titre: "Emploi du temps rééquilibré", nom: `${edtAffiche().nom} (rééquilibré)`, intro: `Mêmes horaires et mêmes habitudes que « ${esc(edtAffiche().nom)} », avec le temps de chaque matière ramené aux horaires officiels${B.niveau ? ` (${esc(B.niveau)})` : ""}.` });
}
// Impression de l'emploi du temps : tableau (lignes horaires, cases identiques fusionnées d'un jour à l'autre),
// grille horaire (les heures alignées d'un jour à l'autre) ou colonnes.
function imprimerEdt(sem = null) {
  const vu = edtAffiche(), slots = slotsEdt(vu.id), mat = edtMaternelle(vu);
  const affiches = state.reglages.jours ?? ["Lundi", "Mardi", "Jeudi", "Vendredi"];
  const avecCours = JOURS.filter((d) => affiches.includes(d) || slots.some((s) => s.jour === d));
  const nivs = niveauxEdt(vu);
  // Semaine proposée : celle en cours, la suivante à partir du samedi.
  const auj = isoLocal(new Date()), lundi = addDays(lundiDe(auj), new Date().getDay() % 6 === 0 ? 7 : 0);
  ouvrirImpression({
    kind: mat ? "edtMat" : "edt", titre: "Imprimer l'emploi du temps",
    defauts: { vue: mat ? "tableau" : "grille", titre: mat ? `Emploi du temps ${nivs.join("-")}`.trim() : "Emploi du temps", sous: [mat ? "" : nivs.join("-"), anneeScolaire()].filter(Boolean).join(" · "), horaires: true, duree: mat, precision: true, niveau: true, pauses: true, atsem: mat, orga: mat, journal: true, note: "" },
    force: { jours: affiches.filter((d) => avecCours.includes(d)), quand: "type", semaine: lundi, ...(sem ?? {}) },
    nom: (c) => [c.titre || "Emploi du temps", c.quand === "semaine" ? datesSemaine(c) : c.sous].filter(Boolean).join(" - "),
    champs: [
      { t: "seg", k: "quand", label: "Quelle semaine ?", options: [["type", "Toute l'année"], ["semaine", picto("calendar-days") + " Une semaine précise"]] },
      { t: "date", k: "semaine", label: "Semaine du", si: (c) => c.quand === "semaine" },
      { t: "texte", k: "titre", label: "Titre", placeholder: "Emploi du temps" },
      { t: "texte", k: "sous", label: "Sous-titre", placeholder: "ex. CE1-CE2 · Mme Martin · 2026-2027" },
      { t: "cases", k: "jours", label: "Jours", options: avecCours.map((d) => [d, d.slice(0, 3)]) },
      { t: "seg", k: "vue", label: "Présentation", options: [["tableau", picto("table") + " Tableau"], ["grille", picto("calendar-days") + " Grille horaire"], ["colonnes", picto("columns-3") + " Colonnes"]] },
      { t: "bascules", label: "Afficher", items: [["horaires", "Horaires"], ["duree", "Durées"], ["precision", "Précisions (ex. Lecture)"], ["journal", "Contenu du cahier journal de la semaine", (c) => c.quand === "semaine"], ["niveau", "Niveaux", () => nivs.length > 1], ["atsem", "ATSEM", () => mat], ["orga", "Organisation (groupes, ateliers)", () => mat], ["pauses", "Récréations et pauses"]] },
      { t: "texte", k: "note", label: "Note en bas de page", placeholder: "ex. Horaires de récréation à confirmer" },
    ],
    feuille: (c) => {
      const sem = c.quand === "semaine" && c.semaine ? semaineEdt(c, vu) : null;
      const sous = [c.sous, sem && datesSemaine(c)].filter(Boolean);
      return { classe: "ep-edt", tete: `<h1>${esc(c.titre)}</h1>${sous.map((t) => `<p>${esc(t)}</p>`).join("")}`,
        // Un seul bloc qui n'est jamais coupé : l'emploi du temps tient sur une feuille, le texte rétrécit s'il le faut.
        blocs: [`<div class="ep-entier ep-edtbloc">${edtImprimable(c, sem ? sem.slots : slots, sem?.entete)}${c.note?.trim() ? `<p class="ep-pied">${esc(c.note.trim())}</p>` : ""}</div>`] };
    },
  });
}
// Semaine datée : jours choisis de la semaine du lundi de c.semaine. Les jours adaptés du cahier journal gardent
// leurs horaires ; la précision d'un créneau devient la fiche ou la première ligne du contenu de ce jour-là.
const datesEdt = (c) => { const l = lundiDe(c.semaine); return JOURS.filter((d) => (c.jours ?? []).includes(d)).map((d) => [d, addDays(l, JOURS.indexOf(d))]); };
function datesSemaine(c) {
  const L = datesEdt(c); if (!L.length) return "";
  const f = (x, o) => new Date(x + "T12:00").toLocaleDateString("fr-FR", o).replace(/^1 /, "1er ");
  const a = L[0][1], b = L[L.length - 1][1];
  if (a === b) return capit(f(a, { weekday: "long", day: "numeric", month: "long", year: "numeric" }));
  const memeAn = a.slice(0, 4) === b.slice(0, 4), memeMois = a.slice(0, 7) === b.slice(0, 7);
  return `Du ${f(a, memeMois ? { day: "numeric" } : memeAn ? { day: "numeric", month: "long" } : { day: "numeric", month: "long", year: "numeric" })} au ${f(b, { day: "numeric", month: "long", year: "numeric" })}`;
}
function semaineEdt(c, vu) {
  const enCours = vu.id === edtActif().id, slots = [], entete = {};
  for (const [d, date] of datesEdt(c)) {
    entete[d] = `${d} ${new Date(date + "T12:00").getDate()}`;
    const J = state.journal[date], st = statutJour(date);
    if (st && st.type !== "weekend" && !J?.slots) { slots.push({ id: "ferie-" + d, jour: d, ferie: st.nom, discipline: st.nom, couleur: "#e5e5e5" }); continue; }
    for (const s of enCours ? creneauxDuJour(date) : slotsEdt(vu.id).filter((x) => x.jour === d)) {
      const k = enCours && c.journal ? J?.creneaux?.[s.id] : null, f = k?.ficheId && state.fiches.find((y) => y.id === k.ficheId);
      const detail = f?.titre || k?.notes?.trim().split("\n")[0];
      slots.push({ ...s, jour: d, ...(detail ? { libelle: detail } : {}) });
    }
  }
  // Un jour férié ou de vacances occupe toute la hauteur de sa colonne.
  const vrais = slots.filter((s) => !s.ferie);
  const t0 = vrais.length ? vrais.map((s) => s.debut).sort()[0] : "08:30", t1 = vrais.length ? vrais.map((s) => s.fin).sort().pop() : "16:30";
  for (const s of slots) if (s.ferie) Object.assign(s, { debut: t0, fin: t1 });
  return { slots, entete: (d) => entete[d] ?? d };
}
function edtImprimable(c, tous = slotsEdt(edtAffiche().id), entete = (d) => d) {
  const jours = JOURS.filter((d) => (c.jours ?? []).includes(d));
  if (!jours.length) return `<p class="hint">Coche au moins un jour.</p>`;
  const garder = (s) => jours.includes(s.jour) && (c.pauses || disciplineDe(s) !== "pause");
  const slots = tous.filter(garder);
  if (!slots.length) return `<p class="hint">Aucun créneau pour ces jours.</p>`;
  const extras = (s) => [c.orga && s.organisation && s.organisation !== "classe" && nomOrga(s.organisation), c.atsem && s.atsem && "ATSEM"].filter(Boolean).map((t) => `<span class="ep-tag">${esc(t)}</span>`).join("");
  const contenu = (s, court) => {
    const t = [c.horaires && `${esc(s.debut)}–${esc(s.fin)}`, c.duree && dureeTxt(s.debut, s.fin)].filter(Boolean).join(" · ");
    const nom = `<b>${esc(s.discipline || "")}</b>${c.niveau && s.niveau ? ` <span class="ep-niv">${esc(s.niveau)}</span>` : ""}`;
    if (court) return `<div class="ep-l">${nom}${t ? ` <span class="ep-t">${t}</span>` : ""}${extras(s)}</div>`;
    return `${t ? `<div class="ep-t">${t}</div>` : ""}<div class="ep-l">${nom}</div>${c.precision && s.libelle ? `<div class="ep-p">${esc(s.libelle)}</div>` : ""}${extras(s) ? `<div>${extras(s)}</div>` : ""}`;
  };
  const fond = (s) => `--c:${s.couleur || "#e5e5e5"}`;
  if (c.vue === "tableau") return edtTableau(slots, jours, c, extras, entete);
  if (c.vue === "colonnes") {
    return `<div class="ep-cols" style="--n:${jours.length}">${jours.map((d) => `<section><h2>${esc(entete(d))}</h2>${enParallele(slots.filter((s) => s.jour === d)).map((g) =>
      `<div class="ep-par">${g.map((s) => `<div class="ep-slot" style="${fond(s)}">${contenu(s, false)}</div>`).join("")}</div>`).join("")}</section>`).join("")}</div>`;
  }
  const t0 = Math.floor(Math.min(...slots.map((s) => hm2min(s.debut))) / 15) * 15;
  const t1 = Math.ceil(Math.max(...slots.map((s) => hm2min(s.fin))) / 15) * 15;
  const tot = t1 - t0 || 60, pc = (m) => ((m - t0) / tot) * 100;
  const pleines = []; for (let h = Math.ceil(t0 / 60) * 60; h <= t1; h += 60) pleines.push(h);
  const heures = pleines.map((h) => `<span style="top:${pc(h)}%">${String(h / 60).padStart(2, "0")} h</span>`).join("");
  const lignes = pleines.map((h) => `<i style="top:${pc(h)}%"></i>`).join("");
  const col = (d) => enParallele(slots.filter((s) => s.jour === d)).flatMap((g) => g.map((s, k) => {
    const dur = hm2min(s.fin) - hm2min(s.debut), court = dur / tot < 0.065;
    return `<div class="ep-slot${court ? " court" : ""}" style="${fond(s)};top:${pc(hm2min(s.debut))}%;height:${(dur / tot) * 100}%;left:${(k / g.length) * 100}%;width:${100 / g.length}%">${contenu(s, court)}</div>`;
  })).join("");
  return `<div class="ep-grille" style="--n:${jours.length}">
    <div class="ep-jours"><span></span>${jours.map((d) => `<h2>${esc(entete(d))}</h2>`).join("")}</div>
    <div class="ep-zone"><div class="ep-heures">${heures}</div>${jours.map((d) => `<div class="ep-jour">${lignes}${col(d)}</div>`).join("")}</div>
  </div>`;
}
// Tableau à lignes horaires, comme les emplois du temps affichés en classe : un moment identique
// plusieurs jours de suite (accueil, récréation…) ne fait qu'une case qui traverse les colonnes.
const hTab = (m) => `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, "0") : ""}`;
function edtTableau(slots, jours, c, extras, entete = (d) => d) {
  const bornes = [...new Set(slots.flatMap((s) => [hm2min(s.debut), hm2min(s.fin)]))].sort((a, b) => a - b);
  const R = bornes.length - 1;
  // Par jour : les groupes de créneaux (deux niveaux en parallèle = un groupe), avec leur ligne de départ et leur hauteur.
  const cles = (g) => g.map((s) => [s.debut, s.fin, s.discipline, s.libelle ?? "", s.niveau ?? "", s.couleur, s.atsem ? 1 : 0, s.organisation ?? ""].join("|")).join("§");
  const cases = jours.map((d) => {
    const parLigne = {};
    for (const g of enParallele(slots.filter((s) => s.jour === d))) {
      const a = bornes.indexOf(Math.min(...g.map((s) => hm2min(s.debut)))), b = bornes.indexOf(Math.max(...g.map((s) => hm2min(s.fin))));
      parLigne[a] = { g, a, n: b - a, cle: cles(g) };
    }
    return parLigne;
  });
  const couvert = jours.map(() => new Array(R).fill(false));
  cases.forEach((pl, j) => Object.values(pl).forEach((x) => { for (let r = x.a; r < x.a + x.n; r++) couvert[j][r] = true; }));
  const cellule = (x, span) => {
    const un = x.g.length === 1, s0 = x.g[0];
    const dur = c.duree && un ? ` <span class="ep-dur">${dureeTxt(s0.debut, s0.fin)}</span>` : "";
    const corps = x.g.map((s) => `<div class="ep-tc"><b>${esc(s.discipline || "")}</b>${c.niveau && s.niveau ? ` <span class="ep-niv">${esc(s.niveau)}</span>` : ""}${c.precision && s.libelle ? `<span class="ep-p">${esc(s.libelle)}</span>` : ""}${!un && c.duree ? ` <span class="ep-dur">${dureeTxt(s.debut, s.fin)}</span>` : ""}${extras(s) ? ` ${extras(s)}` : ""}</div>`).join("");
    return `<td rowspan="${x.n}" colspan="${span}" style="--c:${s0.couleur || "#fff"}"${x.g.length > 1 ? ` class="ep-tpar"` : ""}>${corps}${dur}</td>`;
  };
  let html = "";
  for (let r = 0; r < R; r++) {
    let tr = c.horaires ? `<th>${hTab(bornes[r])}-${hTab(bornes[r + 1])}</th>` : "";
    for (let j = 0; j < jours.length; j++) {
      const x = cases[j][r];
      if (x) {
        let span = 1; // fusion avec les jours suivants identiques
        while (j + span < jours.length && cases[j + span][r]?.cle === x.cle && cases[j + span][r].n === x.n) { delete cases[j + span][r]; span++; }
        tr += cellule(x, span); j += span - 1;
      } else if (!couvert[j][r]) tr += `<td class="ep-tvide"></td>`;
    }
    html += `<tr>${tr}</tr>`;
  }
  return `<table class="ep-tableau"><thead><tr>${c.horaires ? `<th>Horaires</th>` : ""}${jours.map((d) => `<th>${esc(entete(d))}</th>`).join("")}</tr></thead><tbody>${html}</tbody></table>`;
}
// ---------- maternelle : repères du programme dans l'emploi du temps ----------
// Pas d'horaire par domaine en maternelle : on vérifie ce que le programme demande chaque jour ou chaque semaine,
// d'après les noms et précisions des créneaux.
function reperesMatHTML(days) {
  const nivs = niveauxEdt().filter((n) => NIVEAUX_MAT.includes(n));
  const slots = slotsEdt(edtAffiche().id).filter((s) => days.includes(s.jour) && (!s.niveau || nivs.includes(s.niveau)));
  if (!slots.length) return "";
  const txt = (s) => `${s.discipline ?? ""} ${s.libelle ?? ""}`;
  const lignes = FREQUENCES_MAT.filter((r) => !r.niv || r.niv.some((n) => nivs.includes(n))).map((r) => {
    const parJour = days.map((d) => slots.filter((s) => s.jour === d && r.motif.test(txt(s))));
    let cellules;
    if (r.id === "eps") cellules = parJour.map((l) => { const m = l.reduce((t, s) => t + hm2min(s.fin) - hm2min(s.debut), 0); return `<td class="${m >= 30 ? "ok" : "manque"}">${m ? hTxt(m) : "—"}</td>`; }).join("");
    else if (r.quand === "jour") cellules = parJour.map((l) => `<td class="${l.length ? "ok" : "manque"}">${l.length ? "✓" : "—"}</td>`).join("");
    else { const j = days.filter((d, k) => parJour[k].length); cellules = `<td colspan="${days.length}" class="${j.length ? "ok" : "manque"}">${j.length ? `✓ ${j.map((d) => d.toLowerCase()).join(", ")}` : "à prévoir dans la semaine"}</td>`; }
    return `<tr><th>${esc(r.titre)} <span class="hint">${r.quand === "jour" ? "chaque jour" : "chaque semaine"} · p. ${r.page}</span>${r.cite ? `<span class="rep-cite">« ${esc(r.cite)} »</span>` : ""}</th>${cellules}</tr>`;
  }).join("");
  return `<section class="sheet vol reperes-mat">
    <div class="label-row"><h3>Repères du programme de maternelle${aide(`En maternelle, pas d'horaire par domaine : seule l'activité physique a une durée fixée. Voici ce que le programme demande, retrouvé d'après les noms et précisions de tes créneaux${nivs.length > 1 ? ` (${nivs.join(", ")})` : ""}. Pour l'activité physique, c'est la durée du créneau, habillage compris.`)}</h3></div>
    <div class="rep-scroll"><table class="vol-table rep-table"><thead><tr><th></th>${days.map((d) => `<th>${d.slice(0, 3)}</th>`).join("")}</tr></thead><tbody>${lignes}</tbody></table></div>
    <p class="hint">À garder en tête aussi : ${AUTRES_REPERES_MAT.map(([t, , p]) => `${esc(t.charAt(0).toLowerCase() + t.slice(1))} (p. ${p})`).join(" ; ")}.
      Source : <a href="${SOURCE_MATERNELLE.url}" target="_blank" rel="noopener">${esc(SOURCE_MATERNELLE.label)}</a>, ${esc(SOURCE_MATERNELLE.ref)}.</p>
  </section>`;
}
// ---------- volumes horaires : emploi du temps comparé aux horaires officiels ----------
// Les libellés sont libres : on range « Lecture », « Calcul mental »… dans la bonne discipline.
const PAUSES = /r[ée]cr[ée]ation|pause|cantine|d[ée]jeuner|repas|sieste|accueil|sortie des classes/i;
const MOTS_DISC = [
  [/questionner|qlm/i, "Questionner le monde"],
  [/emc|moral|civique|conseil d/i, "EMC"],
  [/fran[cç]ais|lecture|[ée]criture|conjugaison|grammaire|orthographe|vocabulaire|dict[ée]e|production d|r[ée]daction|fluence|po[ée]sie|litt[ée]rature|langage|oral|copie|phonologie|code|graphisme|[ée]tude de la langue/i, "Français"],
  [/math|calcul|num[ée]ration|g[ée]om[ée]trie|mesure|probl[eè]me|nombres/i, "Mathématiques"],
  [/anglais|allemand|espagnol|italien|langue|lve|lvr|english/i, "Langues vivantes"],
  [/eps|sport|piscine|natation|motricit|gym|athl[ée]tisme|jeux collectifs/i, "EPS"],
  [/musique|musical|chant|chorale/i, "Éducation musicale"],
  [/arts?\b|art plastique|dessin|peinture|histoire des arts/i, "Arts plastiques"],
  [/histoire|g[ée]ographie|g[ée]o\b/i, "Histoire-géographie"],
  [/science|technolog|vivant|mati[eè]re|exp[ée]rience/i, "Sciences et technologie"],
];
function disciplineDe(s) {
  const d = (s.discipline || "").trim();
  if (DISCIPLINES.includes(d) && d !== "Autre") return d;
  if (PAUSES.test(d)) return "pause";
  for (const [re, disc] of MOTS_DISC) if (re.test(d)) return disc;
  return "";
}
let volNiveau = null, dernierBilan = null;
// Minutes prévues par matière dans des créneaux, comparées à la grille officielle d'un niveau (panneau « Heures par matière », et Turing).
function volumesDe(mesSlots, days, niveau) {
  const slots = mesSlots.filter((s) => days.includes(s.jour) && (!s.niveau || s.niveau === niveau));
  const parDisc = {}, autres = {};
  let pauses = 0, recres = 0;
  for (const s of slots) {
    const m = Math.max(0, hm2min(s.fin) - hm2min(s.debut)), d = disciplineDe(s);
    if (d === "pause" && /r[ée]cr[ée]ation/i.test(s.discipline ?? "")) recres += m;
    if (d === "pause") pauses += m; else if (d) parDisc[d] = (parDisc[d] ?? 0) + m; else autres[s.discipline || "Sans nom"] = (autres[s.discipline || "Sans nom"] ?? 0) + m;
  }
  let grille = grilleHoraire(niveau, anneeScolaire()) ?? [];
  if (parDisc["Questionner le monde"]) grille = fusionQLM(grille);
  // Les 24 h officielles comprennent les récréations : on les retire de chaque matière au prorata (v0.72).
  const part = recres ? (TOTAL_HEBDO - Math.min(recres, TOTAL_HEBDO)) / TOTAL_HEBDO : 1, cibleTot = TOTAL_HEBDO - Math.min(recres, TOTAL_HEBDO);
  const lignes = grille.map((r) => ({ ...r, cible: Math.round((r.min * part) / 5) * 5, prevu: r.disc.reduce((t, d) => t + (parDisc[d] ?? 0), 0) }));
  const compte = lignes.reduce((t, r) => t + r.prevu, 0) + Object.values(autres).reduce((t, m) => t + m, 0);
  return { slots, autres, pauses, recres, cibleTot, lignes, compte };
}
// v0.215 : le même bilan, en phrases, pour que Turing vérifie un emploi du temps avant de le proposer.
function bilanHeuresIA() {
  const e = edtAffiche(), niv = niveauxEdt(e).find((n) => grilleHoraire(n, anneeScolaire())), mes = slotsEdt(e.id);
  if (!niv) return null;
  const jours = JOURS.filter((j) => mes.some((s) => s.jour === j));
  const V = volumesDe(mes, jours, niv);
  const ecarts = V.lignes.filter((r) => Math.abs(r.prevu - r.cible) > 15).map((r) => `${r.nom} : ${hTxt(r.prevu)} sur ${hTxt(r.cible)} (${r.prevu > r.cible ? "+" : ""}${hTxt(r.prevu - r.cible)})`);
  const nonClasse = Object.entries(V.autres).map(([k, m]) => `${k} (${hTxt(m)})`);
  return { niveau: niv, total: `${hTxt(V.compte)} sur ${hTxt(V.cibleTot)}`, recreations: hTxt(V.recres),
    heures: V.lignes.map((r) => `${r.nom} : ${hTxt(r.prevu)} sur ${hTxt(r.cible)}${r.note ? ` (${r.note})` : ""}`), ecarts, nonClasse, diffs: Object.fromEntries(V.lignes.map((r) => [r.nom, r.prevu - r.cible])), cles: Object.keys(V.autres),
    matieres: V.lignes.map((r) => `${r.nom} = ${r.disc.join(" + ")}`) };
}
// v0.245 (Kiara : « alterner français et maths le matin, pas 2 h de la même matière » ; Turing refaisait toute la semaine et rien
// ne bougeait là où elle regardait). Quand la demande ne porte que sur les matières
// de chaque jour (français, maths), on garde tout le reste en place et on redécoupe ces matières dans chaque demi-journée :
// mêmes minutes par matière et par demi-journée, en alternance, pas plus que la durée voulue d'affilée, le jour suivant commence
// par l'autre matière. null quand ce n'est pas le cas : Turing refait alors tout l'emploi du temps (genererEdtIA).
function relayerEdtIA(c = {}) {
  const mes = slotsEdt(edtAffiche().id);
  if (!mes.length || mes.some((s) => s.niveau)) return null;
  if (["niveau", "jours", "matinDebut", "matinFin", "apremDebut", "apremFin", "recreMatin", "recreAprem", "recreMatinDebut", "recreApremDebut"].some((k) => c[k] != null && c[k] !== "")) return null;
  const b = bilanHeuresIA(); if (!b) return null; // les heures par matière ne changent pas : un écart déjà là reste (bouton Équilibrer)
  const souples = matieresDepuisGrille(grilleHoraire(b.niveau, anneeScolaire())).filter((m) => m.rythme === "jour").map((m) => m.nom);
  const quelle = (v) => { const n = String(v ?? "").trim().toLowerCase(); return souples.find((x) => x.toLowerCase() === n) ?? souples.find((x) => n && (x.toLowerCase().startsWith(n.slice(0, 4)) || n.includes(x.toLowerCase().slice(0, 5)))); };
  const org = Array.isArray(c.organisation) ? c.organisation : [];
  if (!org.length || org.some((x) => (x?.moment && x.moment !== "") || !quelle(x?.matiere ?? x?.nom) || x?.dureeMin != null)) return null;
  const regles = dureesSeances(), dPref = Math.max(45, Math.min(60, parseInt(prefs().duree, 10) || 60));
  const maxDe = Object.fromEntries(souples.map((n) => { const x = org.find((y) => quelle(y?.matiere ?? y?.nom) === n), v = parseInt(x?.dureeMax ?? x?.duree, 10);
    return [n, v >= 20 && v <= 120 ? v : regles[n]?.max ?? dPref]; }));
  const min = (t) => hm2min(t), hm = (n) => min2hm(n), souple = (s) => souples.includes(s.discipline);
  const jours = JOURS.filter((j) => mes.some((s) => s.jour === j)), out = [];
  let ordre = 0; // la journée commence par une matière, la suivante par l'autre
  const vus = new Map(); // Kiara : « ne pas avoir tous les jours le même » : une demi-journée déjà vue telle quelle coûte plus cher
  for (const j of jours) {
    const L = mes.filter((s) => s.jour === j).sort(parDebut), demi = [[]];
    L.forEach((s, i) => { const avant = L[i - 1];
      if (avant && (min(s.debut) - min(avant.fin) >= 45 || /m[ée]ridienne|d[ée]jeuner|cantine|repas/i.test(s.discipline))) demi.push([]);
      demi.at(-1).push(s); });
    for (const D of demi) {
      // morceaux : suites de créneaux souples qui se touchent ; le reste (récréation, autre matière) ne bouge pas
      const segs = []; let cur = null;
      for (const s of D) { if (souple(s) && cur && cur.fin === s.debut) { cur.fin = s.fin; cur.slots.push(s); } else if (souple(s)) { cur = { debut: s.debut, fin: s.fin, slots: [s] }; segs.push(cur); } else { cur = null; out.push(s); } }
      const pool = {}; for (const g of segs) for (const s of g.slots) pool[s.discipline] = (pool[s.discipline] ?? 0) + min(s.fin) - min(s.debut);
      const noms = Object.keys(pool);
      if (noms.length < 2) { segs.forEach((g) => out.push(...g.slots)); continue; }
      const premier = souples.filter((n) => pool[n])[ordre % noms.length];
      const caps = segs.map((g) => min(g.fin) - min(g.debut)), cleD = JSON.stringify(caps), plan = decouper(caps, pool, maxDe, premier, vus.get(cleD) ?? []);
      if (plan) vus.set(cleD, [...(vus.get(cleD) ?? []), JSON.stringify(plan)]);
      if (!plan) { segs.forEach((g) => out.push(...g.slots)); continue; }
      // le libellé (« Calcul mental », « Étude de la langue ») suit comme le contenu : la plus longue séance sur le plus long créneau
      const neufs = [], dur = (x) => min(x.fin) - min(x.debut), tri = (x, y) => dur(y) - dur(x) || x.debut.localeCompare(y.debut);
      segs.forEach((g, k) => { let t = min(g.debut); for (const [nom, d] of plan[k]) { neufs.push({ jour: j, debut: hm(t), fin: hm(t + d), discipline: nom, libelle: "", couleur: g.slots.find((s) => s.discipline === nom)?.couleur ?? couleurMatiere(nom) }); t += d; } });
      for (const nom of noms) { const A = segs.flatMap((g) => g.slots).filter((s) => s.discipline === nom).sort(tri), B = neufs.filter((s) => s.discipline === nom).sort(tri);
        B.forEach((x, i) => { x.libelle = A[i]?.libelle ?? ""; }); }
      out.push(...neufs);
    }
    if (demi.some((D) => D.filter(souple).length)) ordre++;
  }
  out.sort((x, y) => JOURS.indexOf(x.jour) - JOURS.indexOf(y.jour) || x.debut.localeCompare(y.debut));
  const cle = (s) => `${s.jour}|${s.debut}|${s.fin}|${s.discipline}`, avant = new Set(mes.map(cle));
  const identique = out.length === mes.length && out.every((s) => avant.has(cle(s)));
  const noms = souples.filter((n) => mes.some((s) => s.discipline === n)).map((n) => n.toLowerCase().replace("mathématiques", "maths"));
  return { niveau: b.niveau, jours, slots: out.map((s) => ({ jour: s.jour, debut: s.debut, fin: s.fin, discipline: s.discipline, libelle: s.libelle ?? "", couleur: s.couleur || couleurMatiere(s.discipline) })),
    manques: [], regles: [], identique, relaye: `${noms.join(" et ")} alternés, ${hTxt(Math.max(...out.filter(souple).map((s) => min(s.fin) - min(s.debut))))} d'affilée au plus, mêmes heures` };
}
// Découpe des minutes de chaque matière dans des morceaux de longueur fixe : en alternance dans un morceau, peu de séances,
// des séances d'au moins 45 min, une courte (rituel) plutôt en fin de morceau, au-delà de la durée voulue seulement si rien de mieux.
function decouper(caps, pool, maxDe, premier, deja = []) {
  const vals = [...caps, ...Object.values(pool)], pgcd = (a, b) => (b ? pgcd(b, a % b) : a), u = Math.max(5, vals.reduce(pgcd));
  const noms = Object.keys(pool); let best = null, bestCout = Infinity, essais = 0;
  const rec = (k, place, reste, der, plan, cout, avant = null) => {
    if (cout >= bestCout || ++essais > 200000) return;
    if (k === caps.length) { if (!noms.every((n) => !reste[n])) return; const cle = JSON.stringify(plan), c2 = cout + (deja.includes(cle) ? 9 : 0);
      if (c2 < bestCout) { best = plan.map((p) => p.slice()); bestCout = c2; } return; }
    if (place === 0) return rec(k + 1, caps[k + 1] ?? 0, reste, null, plan, cout, der);
    for (const n of noms) {
      if (n === der || !reste[n]) continue;
      const debut = k === 0 && place === caps[0];
      for (let d = Math.min(reste[n], place, maxDe[n] + 30); d >= u; d -= u) {
        const c = 15 + (d < 30 ? 8 : d < 45 ? 6 : 0) + (d > maxDe[n] ? 12 * Math.ceil((d - maxDe[n]) / 15) : 0) + (debut && n !== premier ? 6 : 0) + (d < 30 && plan[k].length && place - d > 0 ? 5 : 0) + (!plan[k].length && n === avant ? 3 : 0);
        plan[k].push([n, d]); reste[n] -= d;
        rec(k, place - d, reste, n, plan, cout + c, avant);
        reste[n] += d; plan[k].pop();
      }
    }
  };
  rec(0, caps[0], { ...pool }, null, caps.map(() => []), 0);
  return best;
}
// v0.215 : Turing fait calculer un emploi du temps entier par l'assistant local (js/edt-auto.js), aux horaires officiels du niveau.
function genererEdtIA(c = {}) {
  const p = parametresAssistant(), annee = anneeScolaire();
  const niv = niveauxDe(c.niveau).find((n) => grilleHoraire(n, annee)) ?? p.niv ?? niveauxClasse().find((n) => grilleHoraire(n, annee));
  if (!niv) return { erreur: "Niveau manquant : donne le niveau de la classe (CP à CM2)" };
  const hh = (v) => (/^\d\d:\d\d$/.test(String(v ?? "")) ? v : null);
  const paire = (a, b, d) => (hh(a) && hh(b) && a < b ? { debut: a, fin: b } : d);
  const jours = (Array.isArray(c.jours) ? c.jours : []).map((j) => JOURS.find((x) => x.toLowerCase() === String(j).trim().toLowerCase())).filter(Boolean);
  const q = { ...p, niv, jours: jours.length ? JOURS.filter((j) => jours.includes(j)) : p.jours, verrous: [],
    matin: paire(c.matinDebut, c.matinFin, p.matin), aprem: paire(c.apremDebut, c.apremFin, p.aprem),
    recreMatin: c.recreMatin === "aucune" ? null : paire(c.recreMatinDebut, c.recreMatinFin, p.recreMatin), recreAprem: c.recreAprem === "aucune" ? null : paire(c.recreApremDebut, c.recreApremFin, p.recreAprem),
    matieres: matieresDepuisGrille(grilleHoraire(niv, annee)) };
  // préférences de Turing par matière : moment de la journée, durée d'une séance, chaque jour ou en séances
  const regles = structuredClone(dureesSeances()); let change = false;
  for (const x of Array.isArray(c.organisation) ? c.organisation : []) {
    const nx = String(x?.matiere ?? x?.nom ?? "").trim().toLowerCase(), rg = String(disciplineDe({ discipline: x?.matiere ?? "" }) || "").toLowerCase(), m = q.matieres.find((y) => y.nom.toLowerCase() === nx) ?? q.matieres.find((y) => nx && (y.nom.toLowerCase().includes(nx) || nx.includes(y.nom.toLowerCase()))) ?? q.matieres.find((y) => rg && rg !== "pause" && y.nom.toLowerCase() === rg); if (!m) continue;
    if (["matin", "aprem", ""].includes(x.moment)) m.moment = x.moment;
    if (x.dureeMin != null || x.dureeMax != null) { // v0.242 : règle de la prof, gardée pour les prochaines fois
      const a = regles[m.nom] ?? {}, n = { min: x.dureeMin != null ? borneSeance(x.dureeMin) : a.min, max: x.dureeMax != null ? borneSeance(x.dureeMax) : a.max };
      if (n.min && n.max && n.max < n.min) n.max = n.min;
      if (n.min || n.max) regles[m.nom] = { ...(n.min ? { min: n.min } : {}), ...(n.max ? { max: n.max } : {}) }; else delete regles[m.nom];
      change = true;
    }
    const d = parseInt(x.duree, 10), quotidienne = m.rythme === "jour" || x.rythme === "jour" || x.tousLesJours === true;
    // v0.240 : pour une matière de chaque jour (français, maths), la durée demandée est un maximum d'affilée, pas un nombre de séances
    if (quotidienne) { m.rythme = "jour"; m.duree = 0; if (d >= 20 && d <= 120) m.dureeMax = d; }
    else if (d >= 20 && d <= 120) { m.rythme = "seance"; m.duree = d; }
  }
  for (const m of q.matieres) { const r = regles[m.nom]; if (!r) continue; borner(m, r); if (m.rythme === "jour" && m.max) m.dureeMax = m.max; }
  // sans consigne : pas plus d'affilée que la durée de séance des préférences (60 min à défaut), et les matières alternent
  const dMax = parseInt(c.dureeMax, 10), dPref = parseInt(prefs().duree, 10);
  for (const m of q.matieres) if (m.rythme === "jour") m.dureeMax ??= dMax >= 20 && dMax <= 120 ? dMax : Math.max(45, Math.min(60, dPref || 60));
  q.alterner = true;
  // la meilleure de quelques variantes : le moins de temps sans place
  let r = null;
  const regle = q.matieres.some((m) => m.min || m.max), note = (t) => cout(t) + 30 * (t.horsRegles ?? []).reduce((a, x) => a + x.n, 0);
  for (let v = 0; v < (regle ? 8 : 4); v++) { const t = proposerEmploiDuTemps(q, v); if (!r || note(t) < note(r)) r = t; if (!note(r)) break; }
  return { niveau: niv, jours: q.jours, slots: r.slots.filter((s) => !s.libre).map((s) => ({ jour: s.jour, debut: s.debut, fin: s.fin, discipline: s.discipline, libelle: s.libelle ?? "", couleur: s.pause ? COULEURS[7] : couleurMatiere(s.discipline) })),
    manques: [...r.manques.map((x) => `${x.nom} : ${hTxt(x.minutes)} sans place`), ...(r.horsRegles ?? []).map((x) => `${x.nom} : ${x.n} séance${x.n > 1 ? "s" : ""} hors de la durée voulue`)], reduction: r.reduction,
    ...(change ? { durees: regles } : {}), regles: Object.entries(regles).map(([n, x]) => `${n} ${ditDuree(x)}`) };
}
const hTxt = (m) => { m = Math.round(m); const h = Math.floor(Math.abs(m) / 60), r = Math.abs(m) % 60; if (!m) return "0 h"; return `${m < 0 ? "−" : ""}${h ? `${h} h${r ? String(r).padStart(2, "0") : ""}` : `${r} min`}`; };
function volumesHTML(days) {
  const nivs = niveauxEdt().filter((n) => grilleHoraire(n, anneeScolaire())), mesSlots = slotsEdt(edtAffiche().id);
  const tete = `<div class="label-row"><h3>Heures par matière</h3></div>`;
  if (!mesSlots.length || collegeSeul()) return ""; // grille de l'école élémentaire : sans objet au collège
  if (!nivs.length) return edtMaternelle() ? "" : `<section class="sheet vol no-print">${tete}<p class="hint">Indique le niveau de ta classe pour comparer ton emploi du temps aux horaires officiels. <button class="link" id="volProfil">Choisir le niveau</button></p></section>`;
  if (!nivs.includes(volNiveau)) volNiveau = nivs[0];
  const { slots, autres, pauses, recres, cibleTot, lignes, compte } = volumesDe(mesSlots, days, volNiveau);
  const desequilibre = lignes.some((r) => Math.abs(r.prevu - r.cible) > 15);
  dernierBilan = { lignes, slots, days, niveau: volNiveau };
  const barre = (prevu, cible) => {
    const ecart = prevu - cible, cls = Math.abs(ecart) <= 15 ? "ok" : ecart < 0 ? "moins" : "plus";
    return `<div class="vol-barre ${cls}"><span style="width:${Math.min(100, (prevu / (cible * 1.3)) * 100)}%"></span><i style="left:${100 / 1.3}%"></i></div>
      <span class="vol-txt"><b>${hTxt(prevu)}</b> sur ${hTxt(cible)}${Math.abs(ecart) > 15 ? ` <em class="${cls}">(${ecart > 0 ? "+" : ""}${hTxt(ecart)})</em>` : " ✓"}</span>`;
  };
  return `<section class="sheet vol"><div class="label-row"><h3>Heures par matière${aide(`Ton emploi du temps type${nivs.length > 1 ? ` pour les ${esc(volNiveau)}` : ""}, comparé aux horaires officiels (moyenne par semaine). Une marge de 15 minutes est tolérée.<br><br>${recres ? `Les 24 h officielles comprennent les récréations : leurs ${hTxt(recres)} sont retirées de chaque matière au prorata. ` : ""}${pauses - recres > 0 ? `Autres pauses (${hTxt(pauses - recres)}) non comptées. ` : ""}Source : <a href="${LIEN_HORAIRES}" target="_blank" rel="noopener">${esc(SOURCE_HORAIRES)}</a>. Nouvelle grille du cycle 2 : CP dès la rentrée 2026, CE1 et CE2 à la rentrée 2027.`, "Heures par matière")}</h3>${desequilibre ? `<button type="button" class="primary small no-print" id="volEquil" title="L'assistant propose un emploi du temps qui respecte les horaires officiels">${picto("sparkles")} Équilibrer</button>` : ""}</div>
    ${nivs.length > 1 ? `<div class="seg no-print">${nivs.map((n) => `<button data-volniv="${n}" class="${n === volNiveau ? "on" : ""}">${n}</button>`).join("")}</div>` : ""}
    <table class="vol-table"><tbody>
      ${lignes.map((r) => `<tr><th>${esc(r.nom)}${r.aVerifier ? ` <span class="hint" title="Horaire de l'ancienne grille du cycle 2, non relu sur le texte officiel">(à vérifier)</span>` : ""}${r.note ? `<br><span class="hint">${esc(r.note)}</span>` : ""}</th><td><div class="vol-cell">${barre(r.prevu, r.cible)}</div></td></tr>`).join("")}
      ${Object.keys(autres).length ? `<tr><th>Non classé<br><span class="hint">${Object.keys(autres).map(esc).join(", ")}</span></th><td><span class="vol-txt"><b>${hTxt(Object.values(autres).reduce((t, m) => t + m, 0))}</b> <span class="hint">: choisis une discipline de la liste pour ces créneaux</span></span></td></tr>` : ""}
      <tr class="vol-total"><th>Total</th><td><div class="vol-cell">${barre(compte, cibleTot)}</div></td></tr>
    </tbody></table>
  </section>`;
}
const hm2min = (t) => { const [h, m] = String(t).split(":").map(Number); return h * 60 + (m || 0); };
const min2hm = (n) => `${String(Math.floor(n / 60) % 24).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;
const dureeTxt = (a, b) => { const d = hm2min(b) - hm2min(a); return d >= 60 ? `${Math.floor(d / 60)} h${d % 60 ? String(d % 60).padStart(2, "0") : ""}` : `${d} min`; };
// cible : par défaut l'emploi du temps affiché ; le cahier journal passe la liste des créneaux adaptés d'un jour (jourFixe).
const CIBLE_EDT = {
  liste: () => slotsEdt(edtAffiche().id),
  apres: (avant) => { save("edt"); const suivi = avant ? propagerEdt(avant) : { n: 0 }; if (suivi.n) annulerEdt(avant, "Créneau enregistré · semaines à venir aussi", suivi.defaire); viewEdt(); },
  ajouter: (x) => state.edt.push({ ...x, edt: edtAffiche().id }), retirer: (id) => { state.edt = state.edt.filter((x) => x.id !== id); },
  mat: () => edtMaternelle(), niveaux: () => niveauxEdt(),
};
function editSlot(s, cible = CIBLE_EDT) {
  const isNew = !s.id, avantEdt = cible === CIBLE_EDT ? structuredClone(state.edt) : null;
  if (isNew) { // le nouveau créneau commence à la fin du dernier créneau du jour
    const last = cible.liste().filter((x) => cible.jourFixe || x.jour === s.jour).sort((a, b) => b.fin.localeCompare(a.fin))[0];
    const debut = last ? last.fin : "08:30";
    s = { debut, fin: min2hm(hm2min(debut) + 45), ...s };
  }
  s = { couleur: COULEURS[0], ...s };
  const mat = cible.mat ? cible.mat() : edtMaternelle(edtActif());
  const nivs = cible.niveaux ? cible.niveaux() : niveauxEdt(edtActif());
  const jours = state.reglages.jours ?? ["Lundi", "Mardi", "Jeudi", "Vendredi"];
  const noms = mat ? [...MOMENTS_MAT, ...DISCIPLINES_MAT, ...(nivs.some((n) => NIVEAUX_CLASSE.includes(n)) ? disciplinesElem() : [])] : [...disciplinesElem(), "Récréation", "Pause méridienne"];
  openModal(`
    <h2>${isNew ? "Nouveau créneau" : "Modifier le créneau"}</h2>
    ${cible.jourFixe ? `<p class="hint">Pour ce jour seulement : ton emploi du temps type ne change pas.</p>` : ""}
    <form id="f">
      ${cible.jourFixe ? "" : `<label>Jour<select name="jour">${opts(JOURS, s.jour, null)}</select></label>`}
      ${isNew && !cible.jourFixe ? `<div class="field"><span class="field-label">Aussi le</span><div class="days-pick" id="aussi">${jours.filter((d) => d !== s.jour).map((d) => `<label><input type="checkbox" value="${d}"> ${d}</label>`).join("")}<button type="button" class="link" id="tousJours">Tous les jours</button></div></div>` : ""}
      <div class="row"><label>Début<input type="time" name="debut" value="${s.debut}" step="300" required></label>
      <label>Fin<input type="time" name="fin" value="${s.fin}" step="300" required></label></div>
      <div class="field"><span class="field-label">Durée</span><div class="seg wrap" id="durs">${[10, 15, 20, 30, 45, 60, 90, 120].map((d) => `<button type="button" data-dur="${d}">${d < 60 ? d + " min" : d / 60 + " h" + (d % 60 ? "30" : "")}</button>`).join("")}</div></div>
      <label>${mat ? "Moment ou domaine" : "Discipline"}<input name="discipline" list="disc" value="${esc(s.discipline)}" required ${mat ? `placeholder="ex. Accueil, Ateliers, Motricité"` : ""}></label>
      <datalist id="disc">${noms.map((d) => `<option value="${esc(d)}">`).join("")}</datalist>
      ${nivs.length > 1 ? `<label>Niveau<select name="niveau"><option value="">Toute la classe</option>${opts(nivs, s.niveau ?? "", null)}</select></label>` : ""}
      <label>Précision (facultatif)<input name="libelle" value="${esc(s.libelle)}" placeholder="${mat ? "ex. coin écoute, jeux libres ; un groupe avec l'enseignant·e" : "ex. Lecture compréhension, groupe CM1"}"></label>
      ${mat ? `<div class="field"><span class="field-label">Organisation</span><div class="seg wrap" id="orga">${ORGANISATIONS.map(([v, l]) => `<button type="button" data-orga="${v}" class="${s.organisation === v ? "on" : ""}">${l}</button>`).join("")}</div></div>
        <label class="check"><input type="checkbox" id="atsem" ${s.atsem ? "checked" : ""}> Avec l'ATSEM</label>` : ""}
      <label>Couleur</label><div class="colors">${COULEURS.map((c) => `<label class="sw" style="background:${c}"><input type="radio" name="couleur" value="${c}" ${c === s.couleur ? "checked" : ""}></label>`).join("")}</div>
      <div class="actions">${isNew ? "" : `<button type="button" class="danger" id="del">Supprimer</button>`}<button type="button" data-close class="ghost">Annuler</button><button class="primary">Enregistrer</button></div>
    </form>`, (m) => {
    const f = $("#f", m);
    let orga = s.organisation ?? "";
    const majDur = () => { const d = hm2min(f.fin.value) - hm2min(f.debut.value); $$("#durs button", m).forEach((b) => b.classList.toggle("on", +b.dataset.dur === d)); };
    $("#durs", m).onclick = (e) => { const b = e.target.closest("[data-dur]"); if (!b) return; f.fin.value = min2hm(hm2min(f.debut.value) + +b.dataset.dur); majDur(); };
    $("#orga", m)?.addEventListener("click", (e) => { const b = e.target.closest("[data-orga]"); if (!b) return; orga = orga === b.dataset.orga ? "" : b.dataset.orga; $$("#orga button", m).forEach((x) => x.classList.toggle("on", x.dataset.orga === orga)); });
    $("#tousJours", m)?.addEventListener("click", () => $$("#aussi input", m).forEach((i) => (i.checked = true)));
    // Le jour choisi n'est pas proposé dans « Aussi le ».
    f.jour?.addEventListener("change", () => $$("#aussi label", m).forEach((l) => { const i = $("input", l); l.hidden = i.value === f.jour.value; if (l.hidden) i.checked = false; }));
    f.debut.addEventListener("change", () => { const b = $("#durs .on", m); if (b) f.fin.value = min2hm(hm2min(f.debut.value) + +b.dataset.dur); });
    f.fin.addEventListener("input", majDur); majDur();
    // Choisir un moment connu propose sa couleur habituelle (si la couleur n'a pas été touchée).
    f.discipline.addEventListener("change", () => {
      if (!isNew) return;
      const meme = cible.liste().find((x) => x.discipline?.toLowerCase() === f.discipline.value.trim().toLowerCase());
      if (meme) { const r = $(`input[name=couleur][value="${meme.couleur}"]`, m); if (r) r.checked = true; if (mat && meme.organisation && !orga) { orga = meme.organisation; $$("#orga button", m).forEach((x) => x.classList.toggle("on", x.dataset.orga === orga)); } }
    });
    f.onsubmit = (e) => {
      e.preventDefault();
      const d = formData(e.target);
      d.couleur = $("input[name=couleur]:checked", m)?.value ?? COULEURS[0];
      if (d.fin <= d.debut) return alertInline(m, "L'heure de fin doit être après l'heure de début.");
      if (mat) { if (orga) d.organisation = orga; else delete d.organisation; if ($("#atsem", m).checked) d.atsem = true; else delete d.atsem; }
      const L = cible.liste();
      if (isNew) {
        const autres = $$("#aussi input:checked", m).map((i) => i.value).filter((j) => j !== (d.jour ?? s.jour));
        for (const jour of [d.jour ?? s.jour, ...autres]) {
          const x = { id: uid(), ...d, ...(jour ? { jour } : {}) };
          if (cible.ajouter) cible.ajouter(x); else L.push(x);
        }
      } else {
        const x = L.find((y) => y.id === s.id); Object.assign(x, d);
        if (mat && !d.organisation) delete x.organisation;
        if (mat && !d.atsem) delete x.atsem;
      }
      closeModal(); cible.apres(avantEdt);
    };
    $("#del", m)?.addEventListener("click", () => {
      if (cible.retirer) cible.retirer(s.id); else { const L = cible.liste(); L.splice(L.findIndex((x) => x.id === s.id), 1); }
      closeModal(); cible.apres(avantEdt);
    });
  });
}
function alertInline(root, msg) {
  let p = $(".err", root); if (!p) { p = document.createElement("p"); p.className = "err"; $(".actions", root).before(p); }
  p.textContent = msg;
}

// ---------- PROGRAMMATIONS & PROGRESSIONS ----------
// État vide commun : une icône, une phrase, au plus une action.
const vide = (ico, texte, action = "") => `<div class="empty"><span>${ico}</span><p>${texte}</p>${action}</div>`;
const PERIODES = ["Période 1", "Période 2", "Période 3", "Période 4", "Période 5"];
// ---------- PROGRAMMATION : tableau de l'année (v0.116) ----------
// Une ligne par programmation (domaine ou discipline, nom officiel en maternelle), une colonne par période.
// Chaque compétence (gros titre, objet « séquence ») a ses objectifs (objets « séance ») répartis en semaines.
// Un objectif est fait quand son créneau du cahier journal est marqué « fait » (lien c.seance), ou coché ici (se.fait).
// se.fait : true = coché à la main, false = décoché à la main (même si le journal dit fait), absent = suit le journal.
let qVue = null;        // "annee" (page Programmation) | "periode" | "semaine" (page Progression)
// v0.198 (demande de la sœur de Kiara) : programmation et progression sont deux pages du menu Préparer, sur les mêmes données.
// Programmation = compétences et objectifs par période (on les écrit, on importe) ; Progression = ces objectifs placés
// semaine par semaine (on répartit, on suit la semaine en cours).
const pageProg = () => ((location.hash.split("/")[1] || "") === "progression" ? "progression" : "programmations");
const vueProgression = () => (pref("rythmePrep") === "periode" ? "periode" : "semaine");
let qDom = "";          // filtre : id de programmation, "" = toutes
let qSel = null;        // compétence ouverte : { pid, pi, sid }
let qAnnee = null;      // année scolaire affichée (null = l'année en cours) : programmations d'une autre année
let qNiv = "";          // filtre de niveau (« GS », « CM1 ») ; "" = tous : une remplaçante a souvent plusieurs niveaux
const nivsProg = (p) => { const n = niveauxDe(p.niveau); return n.length ? n : [String(p.niveau || "").trim()].filter(Boolean); };
function journalFaits() {
  const faits = new Map(), prevus = new Map();
  for (const [date, J] of Object.entries(state.journal ?? {})) for (const c of Object.values(J?.creneaux ?? {})) {
    if (!c?.seance) continue;
    if (c.statut === "fait" || (c.fait && !c.statut)) { if (!faits.has(c.seance) || faits.get(c.seance) > date) faits.set(c.seance, date); }
    else if (c.statut !== "reporter") prevus.set(c.seance, date);
  }
  return { faits, prevus };
}
// Période et semaine en cours de l'année affichée : { pi, wi } (wi = -1 hors période, pi = -1 hors année)
function qMaintenant(annee) {
  const today = isoLocal(new Date()), cal = calendrierPour(annee);
  if (!cal) return { pi: -1, wi: -1 };
  let pi = cal.periodes.findIndex((x) => today >= x.debut && today <= x.fin);
  if (pi < 0) { const k = cal.periodes.findIndex((x) => today < x.debut); return { pi: k, wi: -1, avant: true }; }
  const wi = semainesPeriode(annee, pi).liste.findIndex((w) => today >= w.lundi && today <= addDays(w.lundi, 6));
  return { pi, wi };
}
function qEtat(p, pi, si, se, k, J) {
  const cle = `${p.id}:${pi}:${si}:${k}`;
  const jf = J.faits.get(cle), fait = se.fait === true || (se.fait !== false && !!jf);
  return { cle, fait, le: se.fait === true ? se.faitLe : jf, prevu: J.prevus.get(cle) };
}
function qCouleur(p) { return domaineMat(p.discipline)?.couleur ?? discCoul(p.discipline); }
function viewProgList() {
  const annee = qAnnee ?? anneeScolaire(), J = journalFaits(), now = qMaintenant(annee);
  const deLAnnee = state.programmations.filter((p) => p.annee === annee);
  const ordreNiv = (n) => { const i = NIVEAUX.indexOf(n); return i < 0 ? 99 : i; };
  const niveaux = [...new Set(deLAnnee.flatMap(nivsProg))].sort((a, b) => ordreNiv(a) - ordreNiv(b) || a.localeCompare(b));
  if (qNiv && !niveaux.includes(qNiv)) qNiv = "";
  const progs = deLAnnee.filter((p) => !qNiv || nivsProg(p).includes(qNiv));
  const autres = state.programmations.filter((p) => p.annee !== annee);
  if (!progs.some((p) => p.id === qDom)) qDom = "";
  const large = matchMedia("(min-width: 1100px)").matches;
  if (pageProg() === "progression") { if (qVue !== "periode" && qVue !== "semaine") qVue = vueProgression(); } else qVue = "annee";
  const estProg = qVue !== "annee";
  const etroit = matchMedia("(max-width: 700px)").matches; // téléphone : la programmation se lit une période à la fois
  const piVue = now.pi >= 0 ? now.pi : 0;
  const groupes = groupesProg(progs.filter((p) => !qDom || p.id === qDom)), lignes = groupes.flatMap((g) => g.ps);
  const cal = calendrierPour(annee);
  // une compétence : barre, état, ce qui est prévu
  const comp = (p, pi, s, si) => {
    const et = s.seances.map((se, k) => ({ se, k, ...qEtat(p, pi, si, se, k, J) }));
    const n = et.filter((x) => x.fait).length, tot = et.length, fini = tot > 0 && n === tot;
    const ici = pi === now.pi && now.wi >= 0;
    const enCours = ici ? et.find((x) => x.se.semaine === now.wi && !x.fait) : null;
    const retard = ici ? et.filter((x) => Number.isInteger(x.se.semaine) && x.se.semaine < now.wi && !x.fait).length : 0;
    const sems = et.map((x) => x.se.semaine).filter(Number.isInteger);
    const info = fini ? `fait · ${n}/${tot}` : !tot ? "Pas encore d'objectif" : retard ? `${n}/${tot} · ${retard} en retard` : enCours ? `${n}/${tot} · cette semaine : ${enCours.se.titre}` : n ? `${n}/${tot}` : sems.length ? `${tot} objectif${tot > 1 ? "s" : ""} · sem. ${Math.min(...sems) + 1}${Math.max(...sems) > Math.min(...sems) ? `-${Math.max(...sems) + 1}` : ""}` : `${tot} objectif${tot > 1 ? "s" : ""}`;
    const sel = qSel?.sid === s.id;
    return `<div class="q${fini ? " fait" : ""}${sel ? " sel" : ""}" data-q="${p.id}:${pi}:${s.id}">
      <button type="button" class="q-ck" data-qck="${p.id}:${pi}:${s.id}" aria-pressed="${fini}" title="${fini ? "Fait : toucher pour décocher" : "Marquer toute la compétence comme faite"}" aria-label="Fait">${picto(fini ? "circle-check" : "circle")}</button>
      <button type="button" class="q-t" data-qopen="${p.id}:${pi}:${s.id}"><b>${esc(s.titre)}</b><span class="q-info${retard && !fini ? " retard" : ""}">${esc(info)}</span>
      ${tot && !fini && n ? `<span class="q-bar"><i style="width:${Math.round((n / tot) * 100)}%"></i></span>` : ""}</button></div>`;
  };
  const stats = (p) => { let n = 0, t = 0; p.periodes.forEach((seqs, pi) => seqs.forEach((s, si) => s.seances.forEach((se, k) => { t++; if (qEtat(p, pi, si, se, k, J).fait) n++; }))); return { n, t }; };
  const tete = (p, g, plus = "") => { const { n, t } = stats(p);
    return `<div class="q-dom" style="--c:${qCouleur(p)}"><button type="button" class="q-dom-t" data-qdomf="${p.id}" title="${qDom === p.id ? "Revoir tous les domaines" : "Voir seulement ce domaine"}">${titreLigne(p, g)}</button>
      <span class="q-dom-m"><span class="hint">${esc(p.niveau)}${t ? ` · ${n}/${t} fait${n > 1 ? "s" : ""}` : ""}</span><span class="colle q-dom-a no-print"><button type="button" class="ghost small" data-qedit="${p.id}" title="Modifier le domaine, le niveau" aria-label="Modifier">${picto("pencil")}</button><button type="button" class="ghost small" data-qprint="${p.id}" title="Imprimer" aria-label="Imprimer">${picto("printer")}</button><button type="button" class="ghost small" data-qdup="${p.id}" title="Dupliquer pour une autre année ou un autre niveau" aria-label="Dupliquer">${picto("copy")}</button><button type="button" class="ghost small" data-qsuppr="${p.id}" title="Supprimer" aria-label="Supprimer">${picto("trash-2")}</button></span></span>${t ? `<span class="q-bar"><i style="width:${Math.round((n / t) * 100)}%"></i></span>` : ""}${plus}</div>`; };
  const cellule = (p, pi) => `<div class="q-cell${pi === now.pi ? " now" : ""}" style="--c:${qCouleur(p)}">${p.periodes[pi].map((s, si) => comp(p, pi, s, si)).join("")}
    <button type="button" class="q-add" data-qadd="${p.id}:${pi}" title="Ajouter une compétence en ${PERIODES[pi].toLowerCase()}">${picto("plus")}<span> Compétence</span></button></div>`;
  const enTetePer = (pi) => { const per = cal?.periodes[pi], nb = semainesPeriode(annee, pi).liste.length;
    return `<div class="q-ph${pi === now.pi ? " now" : ""}"><button type="button" class="q-ph-t" data-qperv="${pi}" title="Voir la ${PERIODES[pi].toLowerCase()} semaine par semaine">${PERIODES[pi]}</button><span class="hint">${per ? `${fmtCourt(per.debut)} → ${fmtCourt(per.fin)} · ` : ""}${nb} sem.${pi === now.pi ? " · en cours" : now.pi > pi ? " · terminée" : ""}</span></div>`; };
  // « Cette semaine » : les objectifs de la semaine en cours, toutes programmations
  const semaine = () => {
    if (now.pi < 0 || now.wi < 0) return `<p class="hint">Pas de semaine de classe en cours${now.pi >= 0 ? "" : " (vacances)"}.</p>`;
    const L = lignes.map((p) => ({ p, it: p.periodes[now.pi].flatMap((s, si) => s.seances.map((se, k) => ({ s, se, k, ...qEtat(p, now.pi, si, se, k, J) })).filter((x) => x.se.semaine === now.wi || (Number.isInteger(x.se.semaine) && x.se.semaine < now.wi && !x.fait))) })).filter((x) => x.it.length);
    const gs = groupesProg(L.map((x) => x.p)), gDe = (p) => gs.find((g) => g.ps.includes(p));
    return L.length ? `<div class="q-sem">${L.map(({ p, it }) => `${gDe(p).ps[0] === p ? enteteGroupe(gDe(p)) : ""}<section class="q-carte" style="--c:${qCouleur(p)}"><b>${titreLigne(p, gDe(p))}</b>${it.map((x) => `<div class="q-et${x.fait ? " fait" : ""}"><button type="button" class="q-ck" data-qet="${p.id}:${now.pi}:${x.s.id}:${x.se.id}" aria-pressed="${x.fait}" aria-label="Fait">${picto(x.fait ? "circle-check" : "circle")}</button><span><span class="hint">${esc(x.s.titre)}</span><br>${esc(x.se.titre)}${x.se.semaine < now.wi && !x.fait ? ` <span class="q-retard">en retard</span>` : ""}</span></div>`).join("")}</section>`).join("")}</div>`
      : `<p class="hint">Rien n'est placé cette semaine. Ouvre une compétence et choisis la semaine de ses objectifs.</p>`;
  };
  // « La période, semaine par semaine » (v0.166) : la progression de tous les domaines affichés, une colonne par semaine.
  // Un objectif se glisse d'une semaine à l'autre (au doigt : appui long) ; le toucher ouvre le panneau de sa compétence.
  const piP = qViewPer ?? piVue;
  const vuePeriode = () => {
    const pi = piP, { dates, liste } = semainesPeriode(annee, pi), W = liste.length, wNow = pi === now.pi ? now.wi : -1;
    const ligne = (p) => {
      const it = p.periodes[pi].flatMap((s, si) => s.seances.map((se, k) => ({ s, si, se, k, w: Number.isInteger(se.semaine) ? Math.min(se.semaine, W - 1) : null, ...qEtat(p, pi, si, se, k, J) })));
      const cours = it.length ? coursProgression(p, pi) : null;
      return { p, it, cap: (wi) => (cours?.trouve || cours?.voulu ? cours.semaines[wi]?.cap : null) };
    };
    const chip = (p, x) => `<button type="button" class="qs-chip${x.fait ? " fait" : ""}${qSel?.sid === x.s.id ? " sel" : ""}" data-qse="${p.id}:${pi}:${x.s.id}:${x.se.id}" data-qopen="${p.id}:${pi}:${x.s.id}" style="--c:${qCouleur(p)}" title="${x.fait ? "Fait · " : ""}Toucher pour ouvrir, glisser pour changer de semaine"><i>${esc(x.s.titre || "Sans titre")}</i>${esc(x.se.titre || `Objectif ${x.k + 1}`)}</button>`;
    const enTeteSem = (w, wi) => `<span class="qs-wh${wi === wNow ? " now" : ""}"><b>S${wi + 1}</b><span class="hint">${dates ? fmtCourt(w.du) : ""}${wi === wNow ? " · en cours" : ""}${w.off?.length ? ` · ${w.off.map((f) => esc(f.nom)).join(", ")}` : ""}</span>${dates ? `<a class="qs-cj no-print" href="#/journal/${w.du}" title="Cahier journal de la semaine" aria-label="Cahier journal">${picto("notebook-pen")}</a>` : ""}</span>`;
    const cellSem = (L, w, wi, avecTete) => { const ici = L.it.filter((x) => x.w === wi), cap = L.cap(wi), trop = cap != null && ici.length > cap, note = L.p.semNotes?.[`${pi}:${wi}`]?.trim();
      return `<div class="qs-cell${wi === wNow ? " now" : ""}${trop ? " trop" : ""}" data-qdrop="${L.p.id}:${wi}" style="--c:${qCouleur(L.p)}">${avecTete ? enTeteSem(w, wi) : ""}
        ${ici.map((x) => chip(L.p, x)).join("")}
        ${trop ? `<span class="qs-trop" title="Plus d'objectifs que de cours ${esc(deMatiere(L.p.discipline))} cette semaine dans ton emploi du temps">${ici.length} pour ${cap} cours</span>` : ""}
        <button type="button" class="qs-note${note ? "" : " vide"} no-print" data-qnote="${L.p.id}:${wi}" title="${note ? "Modifier la note de la semaine" : "Développer la semaine : contenus, supports, évaluation"}">${picto("pen-line")}${note ? `<span>${esc(note)}</span>` : `<span class="qs-note-l">Note</span>`}</button></div>`; };
    const cellTray = (L) => `<div class="qs-cell qs-tray" data-qdrop="${L.p.id}:tray" style="--c:${qCouleur(L.p)}">${!large ? `<span class="qs-wh"><b>À répartir</b></span>` : ""}
      ${L.it.filter((x) => x.w == null).map((x) => chip(L.p, x)).join("")}
      <button type="button" class="q-add" data-qadd="${L.p.id}:${pi}" title="Ajouter une compétence en ${PERIODES[pi].toLowerCase()}">${picto("plus")}<span> Compétence</span></button></div>`;
    const repBtn = (L) => (L.it.length ? `<button type="button" class="link small qs-rep no-print" data-qrep="${L.p.id}">${picto("sparkles")} Répartir auto</button>` : "");
    const annul = progAnnul?.pi === pi ? lignes.find((p) => p.id === progAnnul.pid) : null;
    const banniere = annul ? `<div class="pa-annul qs-annul"><span>${picto("circle-check")} ${esc(courtProg(annul))} : ${progAnnul.vide ? "tout est à répartir" : `${progAnnul.n} objectif${progAnnul.n > 1 ? "s répartis" : " réparti"}`}.</span><button class="link" id="paAnnul">${picto("undo-2")} Annuler</button></div>` : "";
    const zone = CALENDRIERS[annee] && !state.reglages.zone ? `<div class="banner-soft no-print">Choisis ta zone pour connaître les semaines de chaque période : <span class="seg">${["A", "B", "C"].map((z) => `<button data-qzone="${z}">Zone ${z}</button>`).join("")}</span></div>`
      : !dates ? `<p class="hint">Le calendrier ${esc(annee)} n'est pas dans l'application : 7 semaines par période, sans dates.</p>` : "";
    if (large) return `${zone}${banniere}<div class="qs-grid" style="--w:${W}"><div class="qs-coin"></div><span class="qs-wh qs-trayh"><b>À répartir</b>${aide("Glisse un objectif sur une semaine. Au doigt : appui long, puis glisse. Ou touche-le et choisis sa semaine dans le panneau.")}</span>${liste.map(enTeteSem).join("")}
      ${groupes.map((g) => enteteGroupe(g) + g.ps.map((p) => { const L = ligne(p); return tete(p, g, repBtn(L)) + cellTray(L) + liste.map((w, wi) => cellSem(L, w, wi)).join(""); }).join("")).join("")}</div>`;
    return `${zone}${banniere}<div class="qs-liste">${groupes.map((g) => enteteGroupe(g) + g.ps.map((p) => { const L = ligne(p);
      return `<section class="q-carte qs-carte" style="--c:${qCouleur(p)}">${tete(p, g, repBtn(L))}${cellTray(L)}${liste.map((w, wi) => cellSem(L, w, wi, true)).join("")}</section>`; }).join("")).join("")}</div>`;
  };
  const corps = !progs.length && estProg ? vide(ico("programmations"), `La progression se construit à partir de la programmation : écris d'abord les compétences et objectifs de chaque période.`, `<a class="btn primary" href="#/programmations">${picto("list-checks")} Ma programmation</a>`)
    : !progs.length ? vide(ico("programmations"), `Pas encore de programmation pour ${esc(annee)}. Ajoute un domaine ou une discipline, ou importe ta programmation déjà faite.`,
      `<span class="colle"><button class="primary" id="add2">${picto("plus")} Domaine ou discipline</button><button id="imp2">${picto("upload")} Importer</button></span>`)
    : qVue === "semaine" ? semaine()
    : qVue === "periode" ? vuePeriode()
    : etroit ? `<div class="q-tel">${groupes.map((g) => enteteGroupe(g) + g.ps.map((p) => `<div class="q-tel-l">${tete(p, g)}${cellule(p, piP)}</div>`).join("")).join("")}</div>`
    : `<div class="q-grid" style="--n:${lignes.length}"><div></div>${PERIODES.map((_, i) => enTetePer(i)).join("")}${groupes.map((g) => enteteGroupe(g) + g.ps.map((p) => tete(p, g) + PERIODES.map((_, pi) => cellule(p, pi)).join("")).join("")).join("")}</div>`;
  const intro = estProg
    ? `<p class="intro">La progression : les objectifs de ta <a href="#/programmations">programmation</a> placés semaine par semaine. Glisse un objectif dans une semaine, ou « Répartir auto ». Un objectif se coche quand il est fait dans le cahier journal.</p>`
    : `<p class="intro">La programmation : pour chaque domaine, les compétences et leurs objectifs de chaque période. Touche une période pour la voir semaine par semaine dans la <a href="#/progression">progression</a>.</p>`;
  app.innerHTML = `${intro}<div class="q-wrap${estProg ? " q-prog" : ""}${qSel && large ? " avec-panneau" : ""}"><div class="q-main">
    <div class="toolbar q-barre">
      ${niveaux.length > 1 ? `<span class="seg q-nivs">${["", ...niveaux].map((n) => `<button data-qniv="${esc(n)}" class="${qNiv === n ? "on" : ""}">${n ? esc(n) : "Tous"}</button>`).join("")}</span>` : ""}
      ${estProg ? `<span class="seg q-vues">${[["periode", "Semaine par semaine"], ["semaine", "Cette semaine"]].map(([k, l]) => `<button data-qvue="${k}" class="${qVue === k ? "on" : ""}">${l}</button>`).join("")}</span>` : ""}
      ${qVue === "periode" || (qVue === "annee" && etroit) ? `<span class="seg q-pers">${PERIODES.map((n, i) => `<button data-qper="${i}" class="${i === piP ? "on" : ""}" title="${n} · ${semainesPeriode(annee, i).liste.length} semaines">${n.replace("Période ", "P")}</button>`).join("")}</span>` : ""}
      ${progs.length > 1 ? `<select id="qDom" aria-label="Domaine affiché" class="q-filtre"><option value="">Tous les domaines</option>${progs.map((p) => `<option value="${p.id}" ${qDom === p.id ? "selected" : ""}>${esc(courtProg(p))}${!qNiv && niveaux.length > 1 ? ` · ${esc(p.niveau)}` : ""}</option>`).join("")}</select>` : ""}
      <span class="grow"></span>
      <span class="colle">${qVue === "periode" && progs.length ? `<button id="qRep" title="Répartir les objectifs de la période dans les semaines">${picto("sparkles")}<span class="pc-seul"> Répartir auto</span></button>` : ""}${estProg ? `<a class="btn" href="#/programmations" title="Les compétences et objectifs de chaque période">${picto("list-checks")}<span class="pc-seul"> Programmation</span></a>` : `<button id="add">${picto("plus")}<span class="pc-seul"> Domaine</span></button><button id="imp">${picto("upload")}<span class="pc-seul"> Importer</span></button>`}${progs.length ? `<button id="qPrint" title="Imprimer ou enregistrer en PDF ce qui est affiché">${picto("printer")}<span class="pc-seul"> Imprimer</span></button>` : ""}</span>
    </div>
    ${qAnnee ? `<div class="banner-soft q-annee no-print">${picto("calendar")} Année ${esc(annee)} <button class="link" id="qAnneeRet">Revenir à ${esc(anneeScolaire())}</button></div>` : ""}
    ${corps}
    ${autres.length ? `<details class="q-autres"><summary>Autres années · ${autres.length}</summary><div class="cards">${autres.map((p) => `<a class="card" href="#/programmations/${p.id}"><strong>${esc(nomProg(p))}</strong><span>${esc(p.niveau)} · ${esc(p.annee)}</span><span class="hint">${nbObjectifs(p)}</span></a>`).join("")}</div></details>` : ""}
    </div>${qSel && large ? `<aside class="q-panneau" id="qPan">${panneauComp()}</aside>` : ""}</div>`;
  const trouver = (v) => { const [pid, pi, sid] = v.split(":"); const p = state.programmations.find((x) => x.id === pid); const s = p?.periodes[+pi].find((x) => x.id === sid); return s ? { p, pi: +pi, s, si: p.periodes[+pi].indexOf(s) } : null; };
  const redraw = () => viewProgList();
  app.onclick = (e) => {
    const t = e.target;
    const v = t.closest("[data-qvue]"); if (v) { qVue = v.dataset.qvue; return redraw(); }
    const per = t.closest("[data-qper]"); if (per) { qViewPer = +per.dataset.qper; progAnnul = null; return redraw(); }
    const pv = t.closest("[data-qperv]"); if (pv) { qVue = "periode"; qViewPer = +pv.dataset.qperv; location.hash = "#/progression"; return; }
    if (t.closest("#qAnneeRet")) { qAnnee = null; qDom = ""; qSel = null; return redraw(); }
    const z = t.closest("[data-qzone]"); if (z) { state.reglages.zone = z.dataset.qzone; save("reglages"); return redraw(); }
    const rp = t.closest("[data-qrep]"); if (rp) { const p = state.programmations.find((x) => x.id === rp.dataset.qrep); if (p) repartirAuto(p, piP, redraw); return; }
    if (t.closest("#qRep")) return choisirRepartition(lignes, piP, redraw);
    if (t.closest("#paAnnul") && progAnnul) { annulerRepartition(); return redraw(); }
    const no = t.closest("[data-qnote]"); if (no) { const [pid, wi] = no.dataset.qnote.split(":"); const p = state.programmations.find((x) => x.id === pid); if (p) noteSemaine(p, piP, +wi, redraw); return; }
    const nv = t.closest("[data-qniv]"); if (nv) { qNiv = nv.dataset.qniv; qDom = ""; return redraw(); }
    const df = t.closest("[data-qdomf]"); if (df) { qDom = qDom === df.dataset.qdomf ? "" : df.dataset.qdomf; return redraw(); }
    const prog = (el) => state.programmations.find((x) => x.id === el.dataset[Object.keys(el.dataset)[0]]);
    const ed = t.closest("[data-qedit]"); if (ed) return nouvelleProg(prog(ed));
    const pr = t.closest("[data-qprint]"); if (pr) return imprimerProg(prog(pr), "annee");
    const du = t.closest("[data-qdup]"); if (du) return dupliquerProgrammation(prog(du));
    const su = t.closest("[data-qsuppr]"); if (su) { const p = prog(su); if (p && confirm(`Supprimer la programmation « ${nomProg(p)} · ${p.niveau} » et tout son contenu ?`)) { state.programmations = state.programmations.filter((x) => x !== p); save("programmations"); qDom = ""; qSel = null; return redraw(); } return; }
    if (t.closest("#add, #add2")) return nouvelleProg();
    if (t.closest("#imp, #imp2")) return importerProgression();
    if (t.closest("#qPrint")) return imprimerVueProg({ vue: qVue, groupes, annee, J, now, per: qViewPer ?? piVue, niv: qNiv || (niveaux.length > 1 ? "" : niveaux[0] ?? ""), unDom: !!qDom });
    const ad = t.closest("[data-qadd]"); if (ad) { const [pid, pi] = ad.dataset.qadd.split(":"); const p = state.programmations.find((x) => x.id === pid);
      const s = { id: uid(), titre: "", competences: [], seances: [] }; p.periodes[+pi].push(s); save("programmations"); qSel = { pid, pi: +pi, sid: s.id, nouveau: true }; return ouvrirComp(); }
    const op = t.closest("[data-qopen]"); if (op) { const [pid, pi, sid] = op.dataset.qopen.split(":"); qSel = qSel?.sid === sid && large ? null : { pid, pi: +pi, sid }; return ouvrirComp(); }
    const ck = t.closest("[data-qck]"); if (ck) { const x = trouver(ck.dataset.qck); if (!x) return;
      if (!x.s.seances.length) { qSel = { pid: x.p.id, pi: x.pi, sid: x.s.id }; return ouvrirComp(); }
      const tous = x.s.seances.every((se, k) => qEtat(x.p, x.pi, x.si, se, k, J).fait);
      x.s.seances.forEach((se, k) => cocherObjectif(se, !tous, qEtat(x.p, x.pi, x.si, se, k, J))); save("programmations"); return redraw(); }
    const et = t.closest("[data-qet]"); if (et) { const [pid, pi, sid, seid] = et.dataset.qet.split(":"); const x = trouver(`${pid}:${pi}:${sid}`); const k = x?.s.seances.findIndex((q) => q.id === seid);
      if (k >= 0) { cocherObjectif(x.s.seances[k], !qEtat(x.p, x.pi, x.si, x.s.seances[k], k, J).fait, qEtat(x.p, x.pi, x.si, x.s.seances[k], k, J)); save("programmations"); } return redraw(); }
    if (t.closest("#qPan")) return panneauClic(e, redraw);
  };
  app.onchange = (e) => { if (e.target.id === "qDom") { qDom = e.target.value; return redraw(); } if (e.target.closest("#qPan")) panneauChange(e, redraw); };
  app.oninput = (e) => { if (e.target.closest("#qPan")) panneauSaisie(e); };
  // glisser un objectif d'une semaine à l'autre, dans sa ligne (au doigt : appui long, la page défile normalement)
  finGlisseProg?.(); finGlisseProg = null;
  if (qVue === "periode" && progs.length) {
    finGlisseProg = glisser(app, {
      source: "[data-qse]", cible: "[data-qdrop]", appuiLong: 350,
      accepte: (src, c) => src.dataset.qse.split(":")[0] === c.dataset.qdrop.split(":")[0],
      deposer: (k, c, src) => {
        if (!c) return redraw();
        const [pid, pi, sid, seid] = src.dataset.qse.split(":"), w = c.dataset.qdrop.split(":")[1];
        const se = trouver(`${pid}:${pi}:${sid}`)?.s.seances.find((q) => q.id === seid); if (!se) return redraw();
        delete se.auto; if (w === "tray") delete se.semaine; else se.semaine = +w;
        progAnnul = null; save("programmations"); redraw();
      },
    });
    toolCleanup = () => { finGlisseProg?.(); finGlisseProg = null; };
  }
  function ouvrirComp() { if (large) return redraw(); redraw(); openModal(`<div id="qPan" class="q-panneau modal-pan">${panneauComp()}</div>`, (m) => {
    const re = () => { const c = $("#qPan", m); if (c) c.innerHTML = panneauComp(); };
    m.onclick = (e) => { if (e.target.closest("[data-close]")) return; panneauClic(e, () => { re(); }); };
    m.onchange = (e) => panneauChange(e, re); m.oninput = (e) => panneauSaisie(e); focusTitre(m); }, () => { qSel = null; redraw(); }); }
  if (qSel?.nouveau && large) { delete qSel.nouveau; focusTitre(app); }
}
let qViewPer = null;
const focusTitre = (root) => setTimeout(() => { const i = $("#qTitre", root); if (i && !i.value) i.focus(); }, 30);
// coche / décoche un objectif : la coche manuelle n'est gardée que si elle diffère de ce que dit le journal
function cocherObjectif(se, fait, etat) {
  delete se.fait; delete se.faitLe;
  const parJournal = !!journalFaits().faits.get(etat.cle);
  if (fait && !parJournal) { se.fait = true; se.faitLe = isoLocal(new Date()); }
  if (!fait && parJournal) se.fait = false;
}
function qCourant() {
  if (!qSel) return null;
  const p = state.programmations.find((x) => x.id === qSel.pid); const s = p?.periodes[qSel.pi]?.find((x) => x.id === qSel.sid);
  return s ? { p, pi: qSel.pi, s, si: p.periodes[qSel.pi].indexOf(s) } : null;
}
function panneauComp() {
  const x = qCourant(); if (!x) return "";
  const { p, pi, s, si } = x, J = journalFaits(), now = qMaintenant(p.annee);
  const W = semainesPeriode(p.annee, pi).liste.length;
  const et = s.seances.map((se, k) => ({ se, k, ...qEtat(p, pi, si, se, k, J) }));
  const n = et.filter((e) => e.fait).length;
  const semOpts = (v) => `<option value="">Semaine ?</option>` + Array.from({ length: W }, (_, w) => `<option value="${w}" ${v === w ? "selected" : ""}>S${w + 1}</option>`).join("");
  return `<div class="q-pan-h" style="--c:${qCouleur(p)}"><span class="q-pan-dom">${esc(courtProg(p))} · ${PERIODES[pi]}</span><button type="button" class="ghost small" data-qfermer aria-label="Fermer">${picto("x")}</button></div>
    <input id="qTitre" class="q-pan-titre" value="${esc(s.titre)}" placeholder="Compétence (gros titre), ex. Étudier les rimes" aria-label="Compétence">
    ${et.length ? `<span class="q-bar q-bar-l" style="--c:${qCouleur(p)}"><i style="width:${Math.round((n / et.length) * 100)}%"></i></span><span class="hint">${n} fait${n > 1 ? "s" : ""} sur ${et.length}${aide("Un objectif se coche tout seul quand son créneau est marqué « fait » dans le cahier journal. Tu peux aussi le cocher ici.")}</span>` : ""}
    <ol class="q-etapes">${et.map((e) => `<li class="${e.fait ? "fait" : ""}${pi === now.pi && e.se.semaine === now.wi && !e.fait ? " now" : ""}">
      <button type="button" class="q-ck" data-pck="${e.k}" aria-pressed="${e.fait}" aria-label="Fait">${picto(e.fait ? "circle-check" : "circle")}</button>
      <div class="q-et-c"><textarea data-pt="${e.k}" rows="${Math.max(1, Math.ceil((e.se.titre || "").length / 40))}" placeholder="Objectif" aria-label="Objectif">${esc(e.se.titre)}</textarea>
        <span class="q-et-m"><select data-psem="${e.k}" aria-label="Semaine">${semOpts(e.se.semaine)}</select>
        ${e.fait && e.le ? `<span class="q-le">${picto("check")} fait ${fmtCourt(e.le)}</span>` : e.prevu ? `<a class="q-le prevu" href="#/journal/${e.prevu}">${picto("notebook-pen")} prévu ${fmtCourt(e.prevu)}</a>` : ""}
        <span class="grow"></span><span class="colle"><button type="button" class="ghost small" data-pfiche="${e.k}" title="${e.se.ficheId ? "Ouvrir la fiche de prép" : "Créer la fiche de prép"}" aria-label="Fiche de prép">${picto("file-text")}</button><button type="button" class="ghost small" data-prm="${e.k}" title="Supprimer" aria-label="Supprimer">${picto("trash-2")}</button></span></span></div></li>`).join("")}</ol>
    <div class="q-pan-actions"><span class="colle"><button type="button" class="primary small" data-padd>${picto("plus")} Objectif</button>${et.length && qVue !== "periode" ? `<button type="button" class="small" data-pper>${picto("calendar-days")} Semaine par semaine</button>` : ""}<button type="button" class="small" data-pprog title="Lien avec le programme officiel">${picto("graduation-cap")}<span class="pc-seul"> Programme</span>${s.competences?.length ? ` · ${s.competences.length}` : ""}</button></span>
      <span class="grow"></span><button type="button" class="ghost small danger-txt" data-pdel>${picto("trash-2")} Supprimer la compétence</button></div>`;
}
function panneauSaisie(e) {
  const x = qCourant(); if (!x) return; const d = e.target.dataset;
  if (e.target.id === "qTitre") x.s.titre = e.target.value; else if (d.pt != null) x.s.seances[+d.pt].titre = e.target.value; else return;
  save("programmations");
}
function panneauChange(e, re) {
  const x = qCourant(); if (!x) return; const d = e.target.dataset;
  if (d.psem != null) { const se = x.s.seances[+d.psem]; delete se.auto; if (e.target.value === "") delete se.semaine; else se.semaine = +e.target.value; save("programmations"); re(); }
  // titre : mis à jour sur place dans le tableau (redessiner ici ferait perdre le clic qui a fait quitter le champ)
  else if (e.target.id === "qTitre") { const b = $(`[data-qopen="${x.p.id}:${x.pi}:${x.s.id}"] b`); if (b) b.textContent = x.s.titre; }
}
function panneauClic(e, re) {
  const x = qCourant(); const t = e.target; if (!x) return;
  const { p, pi, s, si } = x;
  if (t.closest("[data-qfermer]")) { qSel = null; if ($(".modal #qPan")) return closeModal(); return viewProgList(); }
  if (t.closest("[data-padd]")) { s.seances.push({ id: uid(), titre: "", objectif: "" }); save("programmations"); re(); const l = $$("[data-pt]", $("#qPan") ?? document); l.at(-1)?.focus(); return; }
  const ck = t.closest("[data-pck]"); if (ck) { const k = +ck.dataset.pck; const J = journalFaits(); cocherObjectif(s.seances[k], !qEtat(p, pi, si, s.seances[k], k, J).fait, qEtat(p, pi, si, s.seances[k], k, J)); save("programmations"); return re(); }
  const rm = t.closest("[data-prm]"); if (rm) { s.seances.splice(+rm.dataset.prm, 1); save("programmations"); return re(); }
  const fi = t.closest("[data-pfiche]"); if (fi) { const se = s.seances[+fi.dataset.pfiche];
    if (!se.ficheId || !state.fiches.some((f) => f.id === se.ficheId)) { const f = newFiche({ titre: `${s.titre} – ${se.titre}`, discipline: p.discipline, niveau: p.niveau, objectif: se.objectif || se.titre, competences: [...s.competences] }); se.ficheId = f.id; save("programmations"); }
    if ($(".modal #qPan")) closeModal(true); qSel = null; location.hash = `#/fiches/${se.ficheId}`; return; }
  if (t.closest("[data-pper]")) { qVue = "periode"; qViewPer = pi; qSel = null; if ($(".modal #qPan")) closeModal(true); if (pageProg() === "progression") return viewProgList(); location.hash = "#/progression"; return; }
  if (t.closest("[data-pprog]")) { if ($(".modal #qPan")) closeModal(true); return editSeq(p, pi, s, () => viewProgList()); }
  if (t.closest("[data-pdel]") && confirm("Supprimer cette compétence et ses objectifs ?")) { p.periodes[pi] = p.periodes[pi].filter((q) => q !== s); save("programmations"); qSel = null; if ($(".modal #qPan")) return closeModal(); return viewProgList(); }
}
function nouvelleProg(edit = null) {
  const nivDef = edit?.niveau ?? (qNiv || niveauxClasse().join("-"));
  const discsPour = (niv) => { const n = niveauxDe(niv); return n.length ? disciplinesPour(n) : disciplinesPour(); };
  const optsPour = (niv, sel) => { const l = discsPour(niv); const v = sel && l.includes(sel) ? sel : l[0];
    return (sel && !l.includes(sel) ? [sel, ...l] : l).map((d) => `<option value="${esc(d)}" ${d === (sel || v) ? "selected" : ""}>${esc(domaineMat(d)?.nom ?? d)}</option>`).join(""); };
  openModal(`
    <h2>${edit ? "Modifier la programmation" : "Nouvelle programmation"}</h2>
    <form id="f">
      <label>Niveau(x)<input name="niveau" id="pn" placeholder="ex. GS ou CM1-CM2" value="${esc(nivDef)}" required></label>
      <label>Discipline ou domaine<select name="discipline" id="pd" required>${optsPour(nivDef, edit?.discipline)}</select></label>
      <label id="ppL" hidden>Sous-domaine <span class="hint">· facultatif</span><select name="partie" id="pp"></select></label>
      <label id="pssL" hidden>Sous-sous-domaine <span class="hint">· facultatif</span><select name="sousPartie" id="pss"></select></label>
      ${edit ? "" : `<label>Année scolaire<input name="annee" value="${anneeScolaire()}" required></label>`}
      <div class="actions"><button type="button" data-close class="ghost">Annuler</button><button class="primary">${edit ? "Enregistrer" : "Créer"}</button></div>
    </form>`, (m) => {
    // 3e niveau : seulement si le sous-domaine choisi a au moins deux sous-parties dans le programme
    const sous = (sel) => { const l = sousPartiesMat($("#pd", m).value, $("#pp", m).value); $("#pssL", m).hidden = l.length < 2;
      $("#pss", m).innerHTML = l.length > 1 ? `<option value="">Tout le sous-domaine</option>` + l.map((t) => `<option ${t === sel ? "selected" : ""}>${esc(t)}</option>`).join("") : ""; };
    const parties = (sel, selSous) => { const d = domaineMat($("#pd", m).value); $("#ppL", m).hidden = !d;
      $("#pp", m).innerHTML = d ? `<option value="">Tout le domaine</option>` + d.parties.map(([t]) => `<option ${t === sel ? "selected" : ""}>${esc(t)}</option>`).join("") : "";
      sous(selSous); };
    $("#pd", m).onchange = () => parties(); $("#pp", m).onchange = () => sous(); parties(edit?.partie, edit?.sousPartie);
    // les domaines de maternelle apparaissent dès qu'on tape PS, MS ou GS
    $("#pn", m).oninput = () => { const v = $("#pd", m).value; $("#pd", m).innerHTML = optsPour($("#pn", m).value, discsPour($("#pn", m).value).includes(v) ? v : ""); parties(); };
    $("#f", m).onsubmit = (e) => {
      e.preventDefault();
      const d = formData(e.target);
      if (!d.partie) delete d.sousPartie; // pas de 3e niveau sans sous-domaine
      if (edit) { edit.niveau = d.niveau; edit.discipline = d.discipline; for (const k of ["partie", "sousPartie"]) if (d[k]) edit[k] = d[k]; else delete edit[k]; }
      else { const p = { id: uid(), ...d, periodes: PERIODES.map(() => []) }; for (const k of ["partie", "sousPartie"]) if (!p[k]) delete p[k]; state.programmations.push(p); }
      save("programmations"); closeModal(); qDom = "";
      if ((location.hash || "").replace(/\/$/, "") === "#/programmations") viewProgList(); else location.hash = "#/programmations";
    };
  });
}
// ---------- Importer une progression déjà faite (v0.102) ----------
// Un tableau collé (Word, Google Docs, tableur), un fichier ou une numérisation : js/progression-import.js en tire
// des séances { domaine, rubrique, texte, temps }. On vérifie ici, puis chaque séance va dans la programmation de son
// domaine (créée au besoin), dans la séquence nommée par sa rubrique, à sa semaine. Tout reste sur l'appareil.
// Les séances importées sont « placées à la main » (pas se.auto) : Répartir automatiquement ne les déplace pas.
let impAnnul = null; // { avant: JSON des programmations, n } : pour « Annuler l'import »
async function importerProgression() {
  const disc = disciplinesPour();
  const nums = (await numLister().catch(() => [])).slice(0, 6);
  openModal(`<h2>Importer une progression${aide(`Ta programmation ou ta progression déjà faite devient des objectifs rangés par domaine, par période et par semaine. Tout est lu sur cet appareil, rien n'est envoyé.`)}</h2>
    <div class="pi-colle" contenteditable="true" id="piZone" data-vide="Colle ici ton tableau (copié depuis Word, Google Docs ou un tableur) ou ton texte"></div>
    <div class="pi-sources colle">
      <label class="btn ghost small">${picto("file-text")} Ouvrir un fichier<input type="file" id="piFich" accept=".docx,.odt,.pdf,.txt,.html,.htm,.csv,.tsv" hidden></label>
      <a class="btn ghost small" href="#/numeriser" data-close>${picto("camera")} Photo<span class="pc-seul"> d'une feuille</span> : la numériser d'abord</a>
    </div>
    ${nums.length ? `<p class="hint pi-t">Ou reprendre une numérisation :</p><div class="pi-nums">${nums.map((d) => `<button class="ghost small" data-num="${esc(d.id)}">${picto("scan-text")} ${esc(d.titre || "Sans titre")} <span class="hint">${new Date(d.modifie || d.cree).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}</span></button>`).join("")}</div>` : ""}
    <p class="err" id="piErr" hidden></p>
    <div class="actions"><button type="button" data-close class="ghost">Annuler</button><button class="primary" id="piLire">${picto("sparkles")} Lire ma progression</button></div>`, (m) => {
    const err = (t) => { const e = $("#piErr", m); e.textContent = t; e.hidden = !t; };
    const suite = (items) => { if (!items.length) return err("Je n'ai trouvé aucun objectif. Essaie de coller le tableau lui-même, avec ses titres de colonnes (périodes, semaines ou dates) et de lignes (domaines)."); verifierImport(items); };
    $("#piLire", m).onclick = () => {
      const z = $("#piZone", m);
      if (!z.textContent.trim()) return err("Colle d'abord ta progression dans le cadre, ou ouvre un fichier.");
      suite(z.querySelector("table") ? lireHTML(z.innerHTML, disc) : lireDuTexte(z.innerText, disc));
    };
    $("#piFich", m).onchange = async (e) => {
      const f = e.target.files[0]; if (!f) return;
      if (f.type.startsWith("image/")) return err("Pour une photo, passe d'abord par Numériser : l'app lit la feuille, puis tu la reprends ici.");
      try { const r = await lireFichier(f, { chargerPdfjs }); suite(r.html != null ? lireHTML(r.html, disc) : lireDuTexte(r.texte, disc)); }
      catch (x) { err(`Impossible de lire ce fichier (${x?.message || x}).`); }
    };
    m.addEventListener("click", async (e) => {
      const b = e.target.closest("[data-num]"); if (!b) return;
      const d = await numLire(b.dataset.num).catch(() => null);
      if (d?.html) suite(lireHTML(d.html, disc)); else err("Cette numérisation est vide.");
    });
  });
}
// Toutes les semaines de l'année scolaire : [{ pi, wi, lundi?, label }]
function semainesAnnee(annee) {
  const out = [];
  for (let pi = 0; pi < PERIODES.length; pi++) {
    const { dates, liste } = semainesPeriode(annee, pi);
    liste.forEach((w, wi) => out.push({ pi, wi, lundi: dates ? w.lundi : null, du: w.du, au: w.au, label: `P${pi + 1} · sem. ${wi + 1}${dates ? ` · ${fmtCourt(w.du)} → ${fmtCourt(w.au)}` : ""}` }));
  }
  return out;
}
function verifierImport(items) {
  const annee = anneeScolaire(), W = semainesAnnee(annee);
  const today = isoLocal(new Date());
  // semaine de départ des moments sans date (« Semaine 1 », « Lundi ») : celle en cours, ou la prochaine le week-end
  let k0 = W.findIndex((w) => w.au && w.au >= today); if (k0 < 0) k0 = 0;
  if (W[k0]?.du && W[k0].du <= today && [0, 5, 6].includes(new Date(today + "T12:00").getDay())) k0 = Math.min(k0 + 1, W.length - 1); // vendredi et week-end : on prépare la suivante
  const groupes = [];
  for (const it of items) {
    const cle = it.temps?.label ?? "";
    let g = groupes.find((x) => x.cle === cle);
    if (!g) groupes.push((g = { cle, temps: it.temps, items: [] }));
    g.items.push({ ...it, ok: true });
  }
  // semaine de chaque groupe : date lue, sinon « Semaine n » à partir de la semaine de départ, sinon les groupes à la suite
  const kDate = (t) => { const iso = t?.date ? isoDe(t.date, annee) : null; if (!iso) return -1;
    const k = W.findIndex((w) => w.lundi && lundiDe(iso) === w.lundi); return k >= 0 ? k : W.findIndex((w) => w.du && w.du >= iso); };
  // « Semaine n » : calée sur un en-tête qui a à la fois un numéro et une date, sinon sur la semaine de départ
  const rels = groupes.filter((g) => g.temps?.rel != null).map((g) => g.temps.rel), relMin = rels.length ? Math.min(...rels) : 1;
  const ancre = groupes.find((g) => g.temps?.rel != null && kDate(g.temps) >= 0);
  const base = ancre ? kDate(ancre.temps) - ancre.temps.rel : groupes.some((g) => kDate(g.temps) >= 0) ? null : k0 - relMin;
  let suivant = k0, dernier = null;
  for (const g of groupes) {
    const t = g.temps;
    let k = kDate(t);
    if (k < 0 && t?.periode != null && t.rel == null) { g.sem = `${t.periode}:`; continue; }
    if (k < 0 && t?.rel != null && base != null) k = Math.max(0, Math.min(base + t.rel, W.length - 1));
    if (k < 0 && t?.jour != null) k = dernier ?? suivant; // colonnes « lundi, mardi… » sans date : la même semaine
    if (k < 0) k = Math.min(suivant, W.length - 1);
    suivant = Math.max(suivant, k + 1); dernier = k;
    g.sem = W[k] ? `${W[k].pi}:${W[k].wi}` : "";
  }
  const nivDef = niveauxClasse().join("-") || "";
  const optsSem = (v) => W.map((w) => `<option value="${w.pi}:${w.wi}" ${v === `${w.pi}:${w.wi}` ? "selected" : ""}>${esc(w.label)}</option>`).join("")
    + PERIODES.map((n, pi) => `<option value="${pi}:" ${v === `${pi}:` ? "selected" : ""}>${esc(n)} · à répartir</option>`).join("");
  const draw = (m) => {
    const n = groupes.reduce((s, g) => s + g.items.filter((x) => x.ok && x.texte.trim()).length, 0);
    const sansDom = groupes.some((g) => g.items.some((x) => x.ok && !x.domaine));
    m.innerHTML = `<h2>Vérifier avant d'ajouter${aide(`Chaque ligne devient un objectif. Corrige le domaine, la compétence ou le texte si besoin, décoche ce qui n'en est pas un.`)}</h2>
      <label>Niveau(x) <span class="hint">· année ${esc(annee)}</span><input id="piNiv" value="${esc(verifierImport.niv ?? nivDef)}" placeholder="ex. MS"></label>
      ${groupes.map((g, gi) => `<section class="pi-g">
        <div class="pi-gh"><b>${esc(g.cle || "Sans date")}</b><select data-gsem="${gi}" aria-label="Semaine">${optsSem(g.sem)}</select></div>
        ${g.items.map((x, i) => `<div class="pi-l${x.ok ? "" : " off"}">
          <input type="checkbox" data-ok="${gi}:${i}" ${x.ok ? "checked" : ""} aria-label="Garder">
          <select data-dom="${gi}:${i}" aria-label="Domaine" class="${x.domaine ? "" : "pi-manque"}">${optsDisc(x.domaine ?? "", "Domaine ?")}</select>
          <input data-rub="${gi}:${i}" value="${esc(x.rubrique)}" placeholder="Compétence" aria-label="Compétence">
          <input data-txt="${gi}:${i}" value="${esc(x.texte)}" aria-label="Objectif" class="pi-txt">
        </div>`).join("")}
      </section>`).join("")}
      ${sansDom ? `<p class="hint pi-warn">${picto("triangle-alert")} Choisis le domaine des lignes marquées « Domaine ? » <select id="piDomTous" aria-label="Domaine de toutes ces lignes">${optsDisc("", "pour toutes ces lignes…")}</select></p>` : ""}
      <div class="actions"><button class="ghost" id="piRetour">${picto("arrow-left")} Autre source</button><button class="primary" id="piOk" ${n && !sansDom ? "" : "disabled"}>${picto("check")} Ajouter ${n} objectif${n > 1 ? "s" : ""}</button></div>`;
  };
  openModal("", (m) => {
    m.classList.add("modal-large");
    draw(m);
    const at = (v) => { const [gi, i] = v.split(":").map(Number); return groupes[gi].items[i]; };
    m.onchange = (e) => {
      const d = e.target.dataset;
      if (d.gsem != null) groupes[+d.gsem].sem = e.target.value;
      else if (d.ok) { at(d.ok).ok = e.target.checked; draw(m); }
      else if (d.dom) { at(d.dom).domaine = e.target.value || null; draw(m); }
      else if (e.target.id === "piDomTous" && e.target.value) { groupes.forEach((g) => g.items.forEach((x) => { if (x.ok && !x.domaine) x.domaine = e.target.value; })); draw(m); }
    };
    m.oninput = (e) => {
      const d = e.target.dataset;
      if (d.rub) at(d.rub).rubrique = e.target.value; else if (d.txt) at(d.txt).texte = e.target.value;
      else if (e.target.id === "piNiv") verifierImport.niv = e.target.value;
    };
    m.onclick = (e) => {
      if (e.target.closest("#piRetour")) return importerProgression();
      if (!e.target.closest("#piOk")) return;
      const niveau = $("#piNiv", m).value.trim() || nivDef || "?";
      const avant = JSON.stringify(state.programmations);
      const touchees = new Map();
      // maternelle : sous-domaine du titre du document (« … : Acquérir le langage oral »), ou celui de toutes ses compétences
      const parties = {};
      const partieDe = (dom) => { if (dom in parties) return parties[dom]; const d = domaineMat(dom); if (!d) return (parties[dom] = undefined);
        const t = sansAccents(items[0]?.titreDoc ?? ""), parT = d.parties.find(([nom]) => t.includes(sansAccents(nom)));
        if (parT) return (parties[dom] = parT[0]);
        const rubs = groupes.flatMap((g) => g.items).filter((x) => x.ok && x.domaine === dom).map((x) => sansAccents(x.rubrique.trim()));
        const ps = new Set(rubs.map((r) => d.parties.find(([nom, , sous]) => sansAccents(nom) === r || (sous ?? []).some((ss) => sansAccents(ss) === r))?.[0]));
        return (parties[dom] = ps.size === 1 ? [...ps][0] : undefined); };
      let n = 0;
      for (const g of groupes) {
        const [pi, wiTxt] = (g.sem || "0:").split(":"), wi = wiTxt === "" ? null : +wiTxt;
        for (const x of g.items) {
          if (!x.ok || !x.domaine || !x.texte.trim()) continue;
          const p = programmationPour(x.domaine, niveau, annee, partieDe(x.domaine));
          const titreSeq = x.rubrique.trim() || "Compétence importée";
          let s = p.periodes[+pi].find((q) => sansAccents(q.titre) === sansAccents(titreSeq));
          if (!s) p.periodes[+pi].push((s = { id: uid(), titre: titreSeq, competences: [], seances: [] }));
          const t = x.texte.trim(), court = t.length > 90 ? t.slice(0, 90).replace(/\s+\S*$/, "") + "…" : t;
          s.seances.push({ id: uid(), titre: court, objectif: court === t ? "" : t, ...(wi != null ? { semaine: wi } : {}) });
          touchees.set(p.id, { p, pi: +pi }); n++;
        }
      }
      save("programmations");
      impAnnul = { avant, n };
      const L = [...touchees.values()];
      m.innerHTML = `<h2>${picto("circle-check")} ${n} objectif${n > 1 ? "s ajoutés" : " ajouté"}</h2>
        <p>Elles sont rangées dans ${L.length} programmation${L.length > 1 ? "s" : ""}, chacune à sa semaine :</p>
        <div class="pi-nums">${L.map(({ p, pi }) => `<a class="btn ghost small" href="#/programmations/${p.id}/progression" data-progper="${p.id}:${pi}" data-close>${picto("calendar-days")} ${esc(nomProg(p))} <span class="hint">${esc(p.niveau)}</span></a>`).join("")}</div>
        <div class="actions"><button class="ghost" id="piAnnul">${picto("undo-2")} Annuler l'import</button><button class="primary" data-close>Fermer</button></div>`;
      m.onclick = (ev) => {
        const a = ev.target.closest("[data-progper]"); if (a) { const [pid, ppi] = a.dataset.progper.split(":"); progPer[pid] = +ppi; }
        if (ev.target.closest("#piAnnul") && impAnnul) { state.programmations = JSON.parse(impAnnul.avant); impAnnul = null; save("programmations"); closeModal(); toast("Import annulé."); }
      };
      m.onchange = m.oninput = null;
    };
  }, () => { if (/^#\/(programmations|progression)/.test(location.hash || "")) route(); });
}
// La programmation de ce domaine pour ce niveau et cette année ; créée vide si elle n'existe pas.
function programmationPour(discipline, niveau, annee, partie) {
  const nv = niveauxDe(niveau);
  const meme = (q) => q.discipline === discipline && q.annee === annee && (q.partie || "") === (partie || "") && !q.sousPartie
    && (sansAccents(q.niveau) === sansAccents(niveau) || (nv.length && niveauxDe(q.niveau).some((x) => nv.includes(x))));
  let p = state.programmations.find(meme);
  if (!p) state.programmations.push((p = { id: uid(), discipline, niveau, annee, ...(partie ? { partie } : {}), periodes: PERIODES.map(() => []) }));
  return p;
}
function anneeScolaire() { const d = new Date(); const y = d.getMonth() >= 7 ? d.getFullYear() : d.getFullYear() - 1; return `${y}-${y + 1}`; }

// Semaines de classe d'une période (lundi → vendredi, bornées par la période), selon la zone choisie.
// Sans calendrier pour cette année ou sans zone : 7 semaines sans dates.
function semainesPeriode(annee, pi) {
  const c = calendrierPour(annee), per = c?.periodes[pi];
  if (!per) return { dates: false, liste: Array.from({ length: 7 }, () => ({})) };
  const off = [...c.feries, ...c.pontsOfficiels];
  const liste = [];
  for (let l = lundiDe(per.debut); l <= per.fin; l = addDays(l, 7)) {
    const du = l < per.debut ? per.debut : l, ven = addDays(l, 4), au = ven > per.fin ? per.fin : ven;
    if (du > au) continue;
    liste.push({ lundi: l, du, au, off: off.filter((f) => f.date >= du && f.date <= au) });
  }
  return { dates: true, liste, per };
}
// Nom affiché d'une programmation : en maternelle, le nom officiel du domaine, et le sous-domaine choisi (v0.115).
const nomProg = (p) => { const d = domaineMat(p.discipline); return d ? d.nom + (p.partie ? ` : ${p.partie}` : "") + (p.partie && p.sousPartie ? ` › ${p.sousPartie}` : "") : p.discipline; };
// Nom court (filtres, en-têtes, titres) : sous-domaine › sous-sous-domaine, sinon la discipline ou le domaine.
const courtProg = (p) => p.partie ? p.partie + (p.sousPartie ? ` › ${p.sousPartie}` : "") : p.discipline;
// Programmations d'un même domaine de maternelle (au moins deux) regroupées : le domaine est écrit une fois au-dessus
// du groupe, chaque ligne ne garde que son sous-domaine (v0.142). Ordre des groupes : première apparition du domaine.
function groupesProg(L) {
  const m = new Map();
  for (const p of L) { const k = domaineMat(p.discipline) ? p.discipline : "#" + p.id; if (!m.has(k)) m.set(k, []); m.get(k).push(p); }
  return [...m.values()].map((ps) => ({ d: ps.length > 1 ? domaineMat(ps[0].discipline) : null, ps }));
}
// Titre d'une ligne (HTML) : dans un groupe, le sous-domaine, et le sous-sous-domaine dessous en plus léger.
const titreLigne = (p, g) => (g?.d ? (p.partie ? esc(p.partie) + (p.sousPartie ? `<span class="sous-dom">${esc(p.sousPartie)}</span>` : "") : "Tout le domaine") : esc(nomProg(p)));
const enteteGroupe = (g) => (g.d ? `<div class="grp-dom" style="--c:${g.d.couleur}">${esc(g.d.nom)}</div>` : "");
const nbObjectifs = (p) => { const seqs = p.periodes.flat(), n = seqs.reduce((t, s) => t + s.seances.length, 0);
  return `${seqs.length} compétence${seqs.length > 1 ? "s" : ""} · ${n} objectif${n > 1 ? "s" : ""}`; };
// Liste des disciplines d'une programmation : les domaines de maternelle sous leur nom officiel.
const optsDiscProg = (sel) => disciplinesPour().map((d) => `<option value="${esc(d)}" ${d === sel ? "selected" : ""}>${esc(domaineMat(d)?.nom ?? d)}</option>`).join("");
// Ancienne adresse d'une programmation (#/programmations/<id>, …/progression) : le tableau, filtré sur elle,
// à l'année ou à sa période semaine par semaine (v0.166 : il n'y a plus de page par programmation).
function ouvrirProgDans(id, sub) {
  const p = state.programmations.find((x) => x.id === id);
  if (!p) return notFound();
  qAnnee = p.annee === anneeScolaire() ? null : p.annee; qDom = p.id; qNiv = ""; qSel = null;
  if (sub === "progression") { qVue = "periode"; if (progPer[p.id] != null) qViewPer = progPer[p.id]; location.replace("#/progression"); return; }
  qVue = "annee";
  location.replace("#/programmations");
}

// Impression d'une programmation : l'année (périodes en colonnes ou en lignes) ou la progression semaine par semaine.
function imprimerProg(p, quoi) {
  const cal = calendrierPour(p.annee);
  ouvrirImpression({
    kind: "prog", titre: "Imprimer la programmation", force: { quoi },
    defauts: { vue: "colonnes", periodes: ["0", "1", "2", "3", "4"], dates: true, seances: true, competences: false, notes: true, vides: true },
    nom: (c) => `${c.quoi === "semaines" ? "Progression" : "Programmation"} ${courtProg(p)} ${p.niveau} ${p.annee}`,
    champs: [
      { t: "seg", k: "quoi", label: "Quoi ?", options: [["annee", picto("clipboard-list") + " Programmation de l'année"], ["semaines", picto("calendar-days") + " Progression semaine par semaine"]] },
      { t: "texte", k: "titre", label: "Titre", placeholder: `${nomProg(p)} · ${p.niveau}` },
      { t: "texte", k: "sous", label: "Sous-titre", placeholder: `ex. ${p.annee} · Mme Martin` },
      { t: "cases", k: "periodes", label: "Périodes", options: PERIODES.map((n, i) => [String(i), n.replace("Période ", "P")]) },
      { t: "seg", k: "vue", label: "Présentation", si: (c) => c.quoi !== "semaines", options: [["colonnes", picto("columns-3") + " Périodes en colonnes"], ["lignes", picto("rows-3") + " Périodes en lignes"]] },
      { t: "bascules", label: "Afficher", items: [["dates", cal ? "Dates" : "Numéros de semaine"], ["seances", "Objectifs", (c) => c.quoi !== "semaines"], ["competences", "Compétences", (c) => c.quoi !== "semaines"], ["notes", "Notes de semaine", (c) => c.quoi === "semaines"], ["vides", "Périodes vides"]] },
    ],
    feuille: (c) => {
      const tete = `<h1>${esc(c.titre || `${nomProg(p)} · ${p.niveau}`)}</h1><p>${esc(c.sous || `${c.quoi === "semaines" ? "Progression" : "Programmation"} · ${p.annee}`)}</p>`;
      const pers = (c.periodes ?? []).map(Number).sort().filter((i) => c.vides || p.periodes[i]?.length);
      if (!pers.length) return { tete, blocs: [`<p class="hint">Aucune période à imprimer.</p>`] };
      return { classe: "ep-prog", tete, blocs: c.quoi === "semaines" ? pers.map((i) => progSemainesImprimable(p, i, c)) : progAnneeImprimable(p, pers, c) };
    },
  });
}
// Impression de la vue entière du tableau des programmations (v0.165) : l'année, une période ou cette semaine,
// avec les filtres actifs (niveau, domaine). Une ligne par programmation, dans l'ordre et les groupes du tableau.
function imprimerVueProg({ vue, groupes, annee, J, now, per, niv, unDom }) {
  const cal = calendrierPour(annee);
  const lignes = groupes.flatMap((g) => g.ps.map((p) => ({ p, g })));
  const plusNiv = new Set(lignes.map(({ p }) => p.niveau)).size > 1;
  const nomL = ({ p, g }) => `${g.d ? `<span class="ep-grp">${esc(g.d.nom)}</span>` : ""}<b>${titreLigne(p, g)}</b>${plusNiv ? `<small>${esc(p.niveau)}</small>` : ""}`;
  const coche = (fait) => `<i class="ep-ck${fait ? " on" : ""}">${fait ? picto("check") : ""}</i>`;
  const qui = [niv, unDom && lignes.length === 1 ? courtProg(lignes[0].p) : ""].filter(Boolean).join(" · ");
  const sem = vue === "semaine" && now.pi >= 0 && now.wi >= 0 ? semainesPeriode(annee, now.pi).liste[now.wi] : null;
  const K = { annee: "progVueAnnee", periode: "progVuePeriode", semaine: "progVueSemaine" }[vue];
  const defTitre = vue === "annee" ? `Programmation ${annee}` : vue === "periode" ? `Programmation · ${PERIODES[per]}` : `Cette semaine${sem ? ` · ${fmtCourt(sem.du)} → ${fmtCourt(sem.au)}` : ""}`;
  const defSous = [qui, vue === "annee" ? "" : annee].filter(Boolean).join(" · ");
  const semTxt = (se) => (Number.isInteger(se.semaine) ? `S${se.semaine + 1}` : "");
  const objectifs = (p, pi, s, si, c) => c.objectifs && s.seances.length ? `<ul>${s.seances.map((se, k) => { const f = qEtat(p, pi, si, se, k, J).fait;
    return `<li>${c.etat ? coche(f) : ""}<span>${c.semaines && semTxt(se) ? `<span class="ep-t">${semTxt(se)}</span> ` : ""}${esc(se.titre || `Objectif ${k + 1}`)}</span></li>`; }).join("")}</ul>` : "";
  const compet = (p, pi, s, si, c) => { const et = s.seances.map((se, k) => qEtat(p, pi, si, se, k, J).fait), n = et.filter(Boolean).length, fini = et.length > 0 && n === et.length;
    return `<div class="ep-qc${c.etat && fini ? " fait" : ""}">${c.etat ? coche(fini) : ""}<b>${esc(s.titre || "Sans titre")}</b>${c.etat && et.length && !fini && n ? ` <span class="ep-t">${n}/${et.length}</span>` : ""}${objectifs(p, pi, s, si, c)}</div>`; };
  const cellule = (p, pi, c) => p.periodes[pi].map((s, si) => compet(p, pi, s, si, c)).join("") || `<span class="ep-vide">—</span>`;
  const champs = [
    { t: "texte", k: "titre", label: "Titre", placeholder: defTitre },
    { t: "texte", k: "sous", label: "Sous-titre", placeholder: defSous || `ex. ${annee} · Mme Martin` },
  ];
  if (vue === "annee") champs.push({ t: "cases", k: "periodes", label: "Périodes", options: PERIODES.map((n, i) => [String(i), n.replace("Période ", "P")]) });
  if (vue === "periode") champs.push({ t: "seg", k: "per", label: "Période", options: PERIODES.map((n, i) => [String(i), n.replace("Période ", "P")]) },
    { t: "seg", k: "pres", label: "Présentation", options: [["semaines", picto("calendar-days") + " Semaine par semaine"], ["competences", picto("clipboard-list") + " Par compétence"]] });
  champs.push({ t: "bascules", label: "Afficher", items: [["objectifs", "Objectifs", (c) => vue === "annee" || (vue === "periode" && c.pres === "competences")], ["semaines", "Semaines des objectifs", (c) => vue === "periode" && c.pres === "competences" && c.objectifs], ["notes", "Notes de semaine", (c) => vue === "periode" && c.pres !== "competences"], ["etat", "Fait / à faire"], ["dates", "Dates des périodes", () => vue === "annee"], ["retard", "Objectifs en retard", () => vue === "semaine"]] });
  ouvrirImpression({
    kind: K, titre: vue === "annee" ? "Imprimer l'année" : vue === "periode" ? "Imprimer la période" : "Imprimer la semaine",
    defauts: { periodes: ["0", "1", "2", "3", "4"], objectifs: vue !== "annee", semaines: true, etat: true, dates: true, retard: true, pres: "semaines", notes: true },
    force: vue === "periode" ? { per: String(per) } : {},
    nom: (c) => vue === "annee" ? `Programmation ${annee}${qui ? ` ${qui}` : ""}` : vue === "periode" ? `Programmation P${+c.per + 1} ${annee}${qui ? ` ${qui}` : ""}` : `Programmation semaine ${sem ? sem.du : ""}${qui ? ` ${qui}` : ""}`,
    champs,
    feuille: (c) => {
      const pi = vue === "periode" ? +c.per : now.pi;
      const titre = c.titre || (vue === "periode" ? `Programmation · ${PERIODES[pi]}` : defTitre);
      const tete = `<h1>${esc(titre)}</h1>${c.sous || defSous ? `<p>${esc(c.sous || defSous)}</p>` : ""}`;
      if (vue === "annee") {
        const pers = (c.periodes ?? []).map(Number).sort();
        if (!pers.length) return { tete, blocs: [`<p class="hint">Aucune période à imprimer.</p>`] };
        const th = (i) => `<th class="ep-p${i}">${PERIODES[i]}${c.dates && cal?.periodes[i] ? `<small>${fmtCourt(cal.periodes[i].debut)} → ${fmtCourt(cal.periodes[i].fin)}</small>` : ""}</th>`;
        return { classe: "ep-prog ep-qvue", tete, blocs: [`<table class="ep-tab ep-qan" style="--n:${pers.length}"><thead><tr><th class="ep-qdom"></th>${pers.map(th).join("")}</tr></thead>
          <tbody>${lignes.map((l) => `<tr style="--c:${qCouleur(l.p)}"><th class="ep-qdom">${nomL(l)}</th>${pers.map((i) => `<td>${cellule(l.p, i, c)}</td>`).join("")}</tr>`).join("")}</tbody></table>`] };
      }
      if (vue === "periode" && c.pres !== "competences") {
        // semaine par semaine : une ligne par semaine, une colonne par domaine (comme l'écran)
        const { dates, liste } = semainesPeriode(annee, pi), W = liste.length;
        const dans = (p, wi) => p.periodes[pi].flatMap((s, si) => s.seances.map((se, k) => ({ s, se, k, f: qEtat(p, pi, si, se, k, J).fait })))
          .filter(({ se }) => (Number.isInteger(se.semaine) ? Math.min(se.semaine, W - 1) : null) === wi);
        const obj = (x) => `<div class="ep-qo">${c.etat ? coche(x.f) : ""}<span><small>${esc(x.s.titre || "")}</small>${esc(x.se.titre || `Objectif ${x.k + 1}`)}</span></div>`;
        const cel = (p, wi) => (dans(p, wi).map(obj).join("") || `<span class="ep-vide">—</span>`) + (c.notes && wi != null && p.semNotes?.[`${pi}:${wi}`]?.trim() ? `<div class="ep-note">${esc(p.semNotes[`${pi}:${wi}`])}</div>` : "");
        const reste = lignes.some(({ p }) => dans(p, null).length);
        return { classe: "ep-prog ep-qvue", tete, blocs: [`<table class="ep-tab ep-qws" style="--n:${lignes.length}"><thead><tr><th class="ep-qw">${PERIODES[pi].replace("Période ", "P")}</th>${lignes.map((l) => `<th class="ep-qdom" style="--c:${qCouleur(l.p)}">${nomL(l)}</th>`).join("")}</tr></thead>
          <tbody>${liste.map((w, wi) => `<tr><th class="ep-qw">S${wi + 1}${dates ? `<small>${fmtCourt(w.du)} → ${fmtCourt(w.au)}</small>` : ""}${w.off?.length ? `<small>${w.off.map((f) => esc(f.nom)).join(", ")}</small>` : ""}</th>${lignes.map(({ p }) => `<td>${cel(p, wi)}</td>`).join("")}</tr>`).join("")}
          ${reste ? `<tr><th class="ep-qw">À répartir</th>${lignes.map(({ p }) => `<td>${dans(p, null).map(obj).join("")}</td>`).join("")}</tr>` : ""}</tbody></table>`] };
      }
      if (vue === "periode") {
        const per2 = cal?.periodes[pi], nb = semainesPeriode(annee, pi).liste.length;
        return { classe: "ep-prog ep-qvue", tete, blocs: [`<table class="ep-tab ep-qper"><thead><tr><th class="ep-qdom"></th><th class="ep-p${pi}">${PERIODES[pi]}<small>${per2 ? `${fmtCourt(per2.debut)} → ${fmtCourt(per2.fin)} · ` : ""}${nb} semaines</small></th></tr></thead>
          <tbody>${lignes.map((l) => `<tr style="--c:${qCouleur(l.p)}"><th class="ep-qdom">${nomL(l)}</th><td><div class="ep-qcs">${cellule(l.p, pi, c)}</div></td></tr>`).join("")}</tbody></table>`] };
      }
      if (!sem) return { tete, blocs: [`<p>Pas de semaine de classe en cours.</p>`] };
      const L = lignes.map((l) => ({ ...l, it: l.p.periodes[pi].flatMap((s, si) => s.seances.map((se, k) => ({ s, se, k, ...qEtat(l.p, pi, si, se, k, J) })))
        .filter((x) => x.se.semaine === now.wi || (c.retard && Number.isInteger(x.se.semaine) && x.se.semaine < now.wi && !x.fait)) })).filter((l) => l.it.length);
      if (!L.length) return { tete, blocs: [`<p>Rien n'est placé cette semaine.</p>`] };
      return { classe: "ep-prog ep-qvue", tete, blocs: [`<table class="ep-tab ep-qsem"><thead><tr><th class="ep-qdom">Domaine</th><th>Compétence</th><th>Objectif</th></tr></thead>
        <tbody>${L.flatMap((l) => l.it.map((x, j) => `<tr style="--c:${qCouleur(l.p)}">${j ? "" : `<th class="ep-qdom" rowspan="${l.it.length}">${nomL(l)}</th>`}<td>${esc(x.s.titre)}</td><td>${c.etat ? coche(x.fait) : ""}${esc(x.se.titre || `Objectif ${x.k + 1}`)}${x.se.semaine < now.wi && !x.fait ? ` <span class="ep-t ep-retard">en retard</span>` : ""}</td></tr>`)).join("")}</tbody></table>`] };
    },
  });
}
function progAnneeImprimable(p, pers, c) {
  const cal = calendrierPour(p.annee);
  const enTete = (i) => `<h2>${PERIODES[i]}${c.dates && cal?.periodes[i] ? `<small>${fmtCourt(cal.periodes[i].debut)} → ${fmtCourt(cal.periodes[i].fin)} · ${semainesPeriode(p.annee, i).liste.length} sem.</small>` : ""}</h2>`;
  const seq = (s, k) => `<div class="ep-seq" style="--c:${SEQ_COUL[k % SEQ_COUL.length]}"><b>${esc(s.titre)}</b>${!c.seances && s.seances.length ? ` <span class="ep-t">${s.seances.length} objectif${s.seances.length > 1 ? "s" : ""}</span>` : ""}
    ${c.seances && s.seances.length ? `<ul>${s.seances.map((se, j) => `<li>${esc(se.titre || `Objectif ${j + 1}`)}</li>`).join("")}</ul>` : ""}
    ${c.competences && s.competences.length ? `<ul class="ep-comp">${s.competences.map((id) => `<li>${esc(compById[id]?.texte ?? id)}</li>`).join("")}</ul>` : ""}</div>`;
  const contenu = (i) => p.periodes[i].map(seq).join("") || `<p class="ep-vide">Rien de prévu.</p>`;
  if (c.vue === "lignes") return pers.map((i) => `<section class="ep-ligne ep-p${i}">${enTete(i)}<div class="ep-seqs">${contenu(i)}</div></section>`);
  return [`<div class="ep-cols" style="--n:${pers.length}">${pers.map((i) => `<section class="ep-p${i}">${enTete(i)}${contenu(i)}</section>`).join("")}</div>`];
}
function progSemainesImprimable(p, i, c) {
  const { dates, liste, per } = semainesPeriode(p.annee, i);
  const seqs = p.periodes[i], W = liste.length;
  const items = seqs.flatMap((s, k) => s.seances.map((se, j) => ({ s, k, se, j })));
  const sem = (wi) => items.filter(({ se }) => Number.isInteger(se.semaine) && Math.min(se.semaine, W - 1) === wi);
  const reste = items.filter(({ se }) => !Number.isInteger(se.semaine));
  const puce = ({ s, k, se, j }) => `<span class="ep-puce" style="--c:${SEQ_COUL[k % SEQ_COUL.length]}"><b>${esc(s.titre)}</b> · ${esc(se.titre || `Objectif ${j + 1}`)}</span>`;
  return `<section class="ep-sem ep-p${i}"><h2>${PERIODES[i]}${c.dates && per ? `<small>${fmtCourt(per.debut)} → ${fmtCourt(per.fin)} · ${W} semaines</small>` : ""}</h2>
    ${seqs.length ? `<table><tbody>${liste.map((w, wi) => `<tr><th>S${wi + 1}${c.dates && dates ? `<small>${fmtCourt(w.du)} → ${fmtCourt(w.au)}</small>` : ""}${w.off?.length ? `<small class="ep-off">${w.off.map((f) => esc(f.nom)).join(", ")}</small>` : ""}</th>
      <td>${sem(wi).map(puce).join("") || `<span class="ep-vide">—</span>`}${c.notes && p.semNotes?.[`${i}:${wi}`]?.trim() ? `<div class="ep-note">${esc(p.semNotes[`${i}:${wi}`])}</div>` : ""}</td></tr>`).join("")}</tbody></table>
    ${reste.length ? `<p class="ep-reste"><b>À répartir :</b> ${reste.map(puce).join("")}</p>` : ""}` : `<p class="ep-vide">Rien de prévu.</p>`}</section>`;
}

// ---------- PROGRESSION : la programmation répartie semaine par semaine ----------
// Chaque séance garde l'indice de sa semaine dans la période (se.semaine, absent = « à répartir »).
// Les notes de semaine sont dans p.semNotes["période:semaine"].
const progPer = {};   // période à ouvrir, par programmation (liens du cahier journal, de l'import)
let finGlisseProg = null;
let progAnnul = null; // dernière répartition automatique, pour « Annuler » : { pid, pi, n, avant: [[id, semaine, auto]] }
const SEQ_COUL = ["#cfe3f5", "#f9d9c4", "#d6efd2", "#efe0f7", "#fbefb8", "#f5cfd8", "#d3ece9"];
// Annule la dernière répartition automatique (ou « Tout remettre à répartir »)
function annulerRepartition() {
  const p = state.programmations.find((x) => x.id === progAnnul?.pid);
  if (p) { const parId = new Map(p.periodes[progAnnul.pi].flatMap((s) => s.seances).map((se) => [se.id, se]));
    for (const [id, sem, auto] of progAnnul.avant) { const se = parId.get(id); if (!se) continue; if (sem == null) delete se.semaine; else se.semaine = sem; if (auto) se.auto = true; else delete se.auto; }
    save("programmations"); }
  progAnnul = null;
}
// « Répartir auto » de la barre : le domaine affiché, ou le choix parmi ceux qui ont des objectifs dans la période
function choisirRepartition(progs, pi, apres) {
  const L = progs.filter((p) => p.periodes[pi].some((s) => s.seances.length));
  if (!L.length) return toast(`Pas encore d'objectif en ${PERIODES[pi].toLowerCase()}.`);
  if (L.length === 1) return repartirAuto(L[0], pi, apres);
  openModal(`<h2>${picto("sparkles")} Répartir la ${PERIODES[pi].toLowerCase()}</h2><p class="hint">Quel domaine ?</p>
    <div class="qs-choix">${L.map((p) => { const it = p.periodes[pi].flatMap((s) => s.seances), r = it.filter((se) => !Number.isInteger(se.semaine)).length;
      return `<button type="button" data-rp="${p.id}" style="--c:${qCouleur(p)}"><b>${esc(courtProg(p))}</b><span class="hint">${esc(p.niveau)} · ${it.length} objectif${it.length > 1 ? "s" : ""}${r ? ` · ${r} à répartir` : ""}</span></button>`; }).join("")}</div>
    <div class="actions"><button type="button" class="ghost" data-close>Annuler</button></div>`, (m) => {
    m.onclick = (e) => { const b = e.target.closest("[data-rp]"); if (!b) return; const p = L.find((x) => x.id === b.dataset.rp); closeModal(true); repartirAuto(p, pi, apres); };
  });
}
// Note d'une semaine de la progression (p.semNotes["période:semaine"])
function noteSemaine(p, pi, wi, apres) {
  const k = `${pi}:${wi}`, w = semainesPeriode(p.annee, pi).liste[wi];
  openModal(`<h2>${esc(courtProg(p))} · ${PERIODES[pi].replace("Période ", "P")} · semaine ${wi + 1}${w?.du ? ` <span class="hint">${fmtCourt(w.du)} → ${fmtCourt(w.au)}</span>` : ""}</h2>
    <textarea id="qsNote" rows="5" placeholder="Développer la semaine : contenus, supports, évaluation…">${esc(p.semNotes?.[k] ?? "")}</textarea>
    <div class="actions"><button type="button" class="primary" data-close>OK</button></div>`, (m) => {
    const ta = $("#qsNote", m); setTimeout(() => ta.focus(), 30);
    ta.oninput = () => { p.semNotes ??= {}; if (ta.value.trim()) p.semNotes[k] = ta.value; else delete p.semNotes[k]; save("programmations"); };
  }, apres);
}
// ---------- Répartir automatiquement (v0.75) ----------
// Cours de la matière de la programmation, semaine par semaine, d'après l'emploi du temps de la classe :
// jours fériés et ponts retirés ; pour l'emploi du temps en cours, les jours adaptés du cahier journal et les journées d'imprévu comptent.
// p.repartition = { rythme, marge, cours? } : derniers choix de l'enseignant·e (cours = nombre de cours par semaine saisi à la main).
function matiereProg(p) {
  const d = (p.discipline || "").trim(), nivs = niveauxDe(p.niveau);
  const groupe = d === "Questionner le monde" ? [d, "Sciences et technologie", "Histoire-géographie"] : [d];
  return (s) => (!s.niveau || !nivs.length || nivs.includes(s.niveau))
    && ((s.discipline || "").trim().toLowerCase() === d.toLowerCase() || groupe.includes(disciplineDe(s)));
}
function coursProgression(p, pi) {
  const estMat = matiereProg(p), nivs = niveauxDe(p.niveau);
  const parJour = (id) => Object.fromEntries(JOURS.map((j) => [j, compterCours(slotsEdt(id).filter((s) => s.jour === j), estMat)]));
  const total = (pj) => Object.values(pj).reduce((t, n) => t + n, 0);
  // L'emploi du temps de la classe : celui des mêmes niveaux qui a des cours de la matière, sinon celui en cours.
  const candidats = [edtActif(), ...edts().filter((e) => e.id !== edtActif().id && !estVariante(e))];
  const edt = candidats.find((e) => (!nivs.length || !e.niveaux?.length || niveauxEdt(e).some((n) => nivs.includes(n))) && total(parJour(e.id)) > 0) ?? edtActif();
  const pj = parJour(edt.id), normal = total(pj), enCours = edt.id === edtActif().id;
  const joursClasse = state.reglages.jours ?? ["Lundi", "Mardi", "Jeudi", "Vendredi"];
  const { dates, liste } = semainesPeriode(p.annee, pi);
  const semaines = liste.map((w) => {
    if (!dates) return { cap: normal, jours: joursClasse.length };
    let cap = 0, jours = 0;
    for (let d = w.du; d <= w.au; d = addDays(d, 1)) {
      if (w.off.some((f) => f.date === d)) continue;
      if (joursClasse.includes(jourDe(d))) jours++;
      if (enCours) { if (!state.journal[d]?.imprevu?.journee) cap += compterCours(creneauxDuJour(d), estMat); }
      else cap += pj[jourDe(d)] ?? 0;
    }
    return { cap, jours };
  });
  // Nombre de cours par semaine choisi à la main : appliqué au prorata des cours (ou des jours) de chaque semaine.
  const voulu = p.repartition?.cours;
  if (voulu) semaines.forEach((s) => { s.capEdt = s.cap; s.cap = Math.round(normal ? (voulu * s.cap) / normal : (voulu * s.jours) / (joursClasse.length || 4)); });
  return { edt, trouve: normal > 0, normal, parJour: pj, semaines, voulu };
}
const deMatiere = (d) => (/^[aeiouyéèêàâîôûh]/i.test(d) ? `d'${d}` : `de ${d}`);
const JOURS_COURTS = { Lundi: "lun.", Mardi: "mar.", Mercredi: "mer.", Jeudi: "jeu.", Vendredi: "ven.", Samedi: "sam." };
function repartirAuto(p, pi, apres = () => viewProgList()) {
  const seqs = p.periodes[pi], { dates, liste } = semainesPeriode(p.annee, pi), W = liste.length;
  const toutes = seqs.flatMap((s) => s.seances.map((se, k) => ({ s, se, k })));
  const couleur = (s) => SEQ_COUL[seqs.indexOf(s) % SEQ_COUL.length];
  const opt = { rythme: pref("repartition") === "suite" ? "suite" : "etaler", marge: 0, ...(p.repartition ?? {}) };
  // Verrouillées au départ : les séances placées à la main (pas par une répartition automatique précédente).
  const fixes = new Map(toutes.filter(({ se }) => Number.isInteger(se.semaine) && !se.auto).map(({ se }) => [se.id, Math.min(se.semaine, W - 1)]));
  let r = null, cours = null;
  const calculer = () => {
    cours = coursProgression({ ...p, repartition: opt.cours ? { cours: opt.cours } : null }, pi);
    if (!cours.trouve && !opt.cours) { // rien dans l'emploi du temps : une base raisonnable, modifiable
      opt.coursAuto = Math.max(1, Math.ceil(toutes.length / Math.max(1, W - opt.marge)));
      cours = coursProgression({ ...p, repartition: { cours: opt.coursAuto } }, pi);
    }
    r = repartir(cours.semaines, toutes.map(({ s, se }) => ({ id: se.id, seq: s.id, fixe: fixes.has(se.id) ? fixes.get(se.id) : null })), { rythme: opt.rythme, marge: opt.marge ? 1 : 0 });
  };
  const semaineDe = (id) => (fixes.has(id) ? fixes.get(id) : r.place[id]);
  const chip = ({ s, se, k }) => { const v = fixes.has(se.id);
    return `<button type="button" class="pa-chip${v ? " verrou" : ""}" data-id="${se.id}" aria-pressed="${v}" style="--c:${couleur(s)}" title="${v ? "Verrouillée : touche pour la libérer" : "Touche pour la verrouiller à cette semaine"}"><i class="ae-cad">${picto("lock")}</i><b>${esc(s.titre)}</b> · ${esc(se.titre || `Objectif ${k + 1}`)}</button>`; };
  const intro = () => {
    const nom = esc(p.discipline);
    if (!cours.trouve) return `Aucun cours ${deMatiere(nom)}${niveauxDe(p.niveau).length ? ` en ${esc(niveauxDe(p.niveau).join(", "))}` : ""} dans ton emploi du temps : indique combien tu en fais par semaine.`;
    const jours = JOURS.filter((j) => cours.parJour[j]).map((j) => `${JOURS_COURTS[j]}${cours.parJour[j] > 1 ? ` ×${cours.parJour[j]}` : ""}`).join(", ");
    return `D'après « ${esc(cours.edt.nom)} » : ${cours.normal} cours ${deMatiere(nom)} par semaine (${jours}).${dates ? " Les jours fériés et les ponts sont retirés." : ""}`;
  };
  const semainesHTML = () => liste.map((w, wi) => {
    const ici = toutes.filter(({ se }) => semaineDe(se.id) === wi), cap = cours.semaines[wi].cap, marge = opt.marge && wi === W - 1;
    return `<li class="pa-sem${marge ? " marge" : ""}"><div class="pa-sem-h"><b>S${wi + 1}</b>${dates ? `<span class="hint">${fmtCourt(w.du)} → ${fmtCourt(w.au)}</span>` : ""}
        <span class="hint">· ${cap} cours</span>${w.off?.length ? `<span class="badge-off">${w.off.map((f) => esc(f.nom)).join(" · ")}</span>` : ""}${marge ? `<span class="hint">· gardée libre</span>` : ""}</div>
      <div class="pa-chips">${ici.map(chip).join("") || `<span class="hint">—</span>`}</div></li>`;
  }).join("");
  const coteHTML = () => {
    const sansPlace = toutes.filter(({ se }) => r.reste.includes(se.id));
    const etat = !sansPlace.length
      ? `<p class="ae-etat ok">${picto("circle-check")} Tout rentre : ${toutes.length} objectif${toutes.length > 1 ? "s" : ""} sur ${W} semaines.</p>`
      : `<div class="ae-etat">${picto("info")}<div><b>${sansPlace.length} objectif${sansPlace.length > 1 ? "s" : ""} sans place</b> : ${r.capTotale} cours dans la période pour ${toutes.length} objectifs. ${sansPlace.length > 1 ? "Ils restent" : "Il reste"} à répartir.</div></div>`;
    const suggs = [];
    if (sansPlace.length && opt.marge) suggs.push(["marge", "Utiliser aussi la dernière semaine", "La semaine gardée libre reçoit des objectifs."]);
    if (sansPlace.length && opt.rythme === "suite") suggs.push(["etaler", "Étaler sur la période", "Les objectifs sont espacés régulièrement."]);
    const nbV = fixes.size;
    return `${etat}
      ${suggs.length ? `<div class="ae-suggs">${suggs.map(([k, t, e]) => `<button type="button" class="ae-sugg" data-sugg="${k}">${picto("lightbulb")}<span><b>${t}</b><small>${e}</small></span>${picto("check")}</button>`).join("")}</div>` : ""}
      ${sansPlace.length ? `<div class="pa-chips pa-reste">${sansPlace.map(chip).join("")}</div>` : ""}
      <p class="hint ae-astuce">${picto("lock")} ${nbV ? `${nbV} objectif${nbV > 1 ? "s" : ""} verrouillé${nbV > 1 ? "s" : ""} : ${nbV > 1 ? "ils restent" : "il reste"} dans ${nbV > 1 ? "leur" : "sa"} semaine. <button type="button" class="link" id="paLibre">Tout libérer</button>` : "Un objectif est bien placé ? Touche-le pour le verrouiller : le reste se répartit autour."}</p>
      <p class="hint">Les objectifs d'une compétence restent ensemble, dans l'ordre de ta programmation.</p>`;
  };
  openModal(`<h2>${picto("sparkles")} Répartir la ${PERIODES[pi].toLowerCase()} · ${esc(p.discipline)}</h2>
    <p class="hint" id="paIntro"></p>
    <div class="pa-options">
      <label class="pa-cours">Cours par semaine<input type="number" id="paCours" min="1" max="30" inputmode="numeric"></label>
      <div class="seg" id="paRythme"><button type="button" data-r="etaler">Étaler sur la période</button><button type="button" data-r="suite">Au fil des cours</button></div>
      <label class="check"><input type="checkbox" id="paMarge" ${opt.marge ? "checked" : ""}> <span>Garder la dernière semaine libre <span class="hint">(rattrapage, évaluation)</span></span></label>
    </div>
    <div class="pa-vue"><ol class="pa-semaines" id="paSem"></ol><aside class="ae-cote" id="paCote"></aside></div>
    <div class="actions">${toutes.some(({ se }) => Number.isInteger(se.semaine)) ? `<button type="button" class="ghost danger-txt" id="paVider">Tout remettre à répartir</button><span class="grow"></span>` : ""}<button type="button" class="ghost" data-close>Annuler</button><button type="button" class="primary" id="paOk">${picto("check")} Appliquer</button></div>`, (m) => {
    m.classList.add("modal-large"); m.scrollTop = 0; modal.scrollTop = 0;
    const dessiner = (effet) => {
      calculer();
      $("#paIntro", m).innerHTML = intro();
      const ci = $("#paCours", m); if (document.activeElement !== ci) ci.value = opt.cours || (cours.trouve ? cours.normal : opt.coursAuto);
      $$("#paRythme button", m).forEach((b) => b.classList.toggle("on", b.dataset.r === opt.rythme));
      $("#paSem", m).innerHTML = semainesHTML(); $("#paCote", m).innerHTML = coteHTML();
      if (effet) vague($$("#paSem .pa-chip:not(.verrou)", m), "entre");
      if (effet === "ok" && !r.reste.length) FX.bravo($("#paCote .ae-etat", m));
    };
    dessiner("entre");
    // Le nombre de l'emploi du temps n'est pas retenu : seul un nombre différent, saisi à la main, l'est.
    const normalEdt = coursProgression({ ...p, repartition: null }, pi).normal;
    $("#paCours", m).oninput = (e) => { const v = Math.min(30, +e.target.value | 0); if (v < 1) return; if (v === normalEdt) delete opt.cours; else opt.cours = v; dessiner("entre"); };
    $("#paRythme", m).onclick = (e) => { const b = e.target.closest("[data-r]"); if (!b || b.dataset.r === opt.rythme) return; opt.rythme = b.dataset.r; dessiner("entre"); };
    $("#paMarge", m).onchange = (e) => { opt.marge = e.target.checked ? 1 : 0; dessiner("entre"); };
    const surClic = (e) => {
      if (e.target.closest("#paLibre")) { fixes.clear(); return dessiner("entre"); }
      const sg = e.target.closest("[data-sugg]");
      if (sg) { FX.juste(sg); if (sg.dataset.sugg === "marge") { opt.marge = 0; $("#paMarge", m).checked = false; } else opt.rythme = "etaler"; return setTimeout(() => dessiner("ok"), moinsAnim() ? 0 : 220); }
      const b = e.target.closest("[data-id]"); if (!b) return;
      const id = b.dataset.id, w = semaineDe(id);
      if (fixes.has(id)) fixes.delete(id); else if (Number.isInteger(w)) fixes.set(id, w); else return FX.faux(b);
      dessiner();
      const nb = m.querySelector(`#paSem [data-id="${id}"]`); if (nb) FX.bosse(nb);
    };
    $("#paSem", m).onclick = surClic; $("#paCote", m).onclick = surClic;
    const vider = $("#paVider", m);
    if (vider) vider.onclick = () => {
      if (!confirm("Remettre tous les objectifs de la période à répartir ?")) return;
      const avant = toutes.map(({ se }) => [se.id, Number.isInteger(se.semaine) ? se.semaine : null, !!se.auto]);
      toutes.forEach(({ se }) => { delete se.semaine; delete se.auto; }); save("programmations");
      progAnnul = { pid: p.id, pi, n: 0, vide: true, avant }; closeModal(true); apres();
    };
    $("#paOk", m).onclick = () => {
      const avant = toutes.map(({ se }) => [se.id, Number.isInteger(se.semaine) ? se.semaine : null, !!se.auto]);
      const nouvelles = [];
      for (const { se } of toutes) {
        if (fixes.has(se.id)) { se.semaine = fixes.get(se.id); delete se.auto; continue; }
        const w = r.place[se.id];
        if (Number.isInteger(w)) { if (se.semaine !== w) nouvelles.push(se.id); se.semaine = w; se.auto = true; }
        else { delete se.semaine; delete se.auto; }
      }
      p.repartition = { rythme: opt.rythme, marge: opt.marge, ...(opt.cours ? { cours: opt.cours } : {}) };
      save("programmations");
      progAnnul = { pid: p.id, pi, n: Object.keys(r.place).length, avant };
      closeModal(true); apres();
      vague(nouvelles.map((id) => app.querySelector(`[data-qse$=":${id}"]`)).filter(Boolean), "entre");
      const ok = app.querySelector(".pa-annul"); if (ok) FX.bravo(ok);
    };
  });
}
function editSeq(p, pi, s, retour = () => viewProgList()) {
  const W = semainesPeriode(p.annee, pi).liste.length;
  const semOpts = (v) => `<option value="">À répartir</option>` + Array.from({ length: W }, (_, w) => `<option value="${w}" ${v === w ? "selected" : ""}>Semaine ${w + 1}</option>`).join("");
  const draw = (m) => {
    m.innerHTML = `
      <h2>Compétence · ${PERIODES[pi]}</h2>
      <label>Compétence<input id="st" value="${esc(s.titre)}" placeholder="ex. Étudier les rimes"></label>
      <label>Lien avec le programme officiel</label>
      <div class="chips">${compChips(s.competences, true)}</div>
      ${s.competences.length ? "" : suggHTML(suggestionsPour(ctxSeq()))}
      <button class="ghost small" id="addc">+ Insérer depuis les programmes</button>
      <h3>Objectifs</h3>
      <ol class="seances">${s.seances.map((se, k) => `
        <li><div class="row"><input data-se="${k}" data-f="titre" value="${esc(se.titre)}" placeholder="Objectif">
          <select data-sem="${k}" title="Semaine dans la progression" style="width:auto">${semOpts(se.semaine)}</select>
          <button class="ghost small" data-up="${k}" ${k === 0 ? "disabled" : ""} aria-label="Monter">↑</button>
          <button class="ghost small" data-fiche="${k}" title="Créer la fiche de préparation">${se.ficheId ? "Ouvrir la fiche" : "Créer la fiche"}</button>
          <button class="ghost small" data-rmse="${k}" aria-label="Supprimer">×</button></div>
          <input data-se="${k}" data-f="objectif" value="${esc(se.objectif)}" placeholder="Précisions (facultatif)"></li>`).join("")}</ol>
      <button class="ghost small" id="addse">+ Objectif</button>
      <div class="actions"><button class="danger" id="dels">Supprimer la compétence</button><button class="primary" data-close>Fermer</button></div>`;
  };
  const persist = () => { save("programmations"); };
  // suite logique : séquences précédentes de la programmation d'abord, puis le reste
  const ctxSeq = () => { const avant = p.periodes.flat(); const k = avant.indexOf(s);
    const prec = avant.slice(0, k < 0 ? avant.length : k).reverse().flatMap((x) => [...(x.competences ?? [])].reverse());
    return { discipline: p.discipline, niveaux: niveauxDe(p.niveau), annee: p.annee, exclus: s.competences,
      texte: [/^Nouvelle (séquence|notion|compétence)$/.test(s.titre) ? "" : s.titre, ...s.seances.map((se) => `${se.titre} ${se.objectif ?? ""}`)].join(" "),
      recents: [...new Set([...prec, ...competencesRecentes()])] }; };
  openModal("", (m) => {
    draw(m);
    m.oninput = (e) => {
      if (e.target.id === "st") s.titre = e.target.value;
      if (e.target.dataset.se) s.seances[+e.target.dataset.se][e.target.dataset.f] = e.target.value;
      persist();
    };
    m.onchange = (e) => {
      const k = e.target.dataset.sem; if (k == null) return;
      const se = s.seances[+k]; delete se.auto; if (e.target.value === "") delete se.semaine; else se.semaine = +e.target.value;
      persist();
    };
    m.onclick = (e) => {
      const t = e.target;
      if (t.id === "addc" || t.dataset.suggtout !== undefined) { const x = ctxSeq(); return pickCompetences(s.competences, (ids) => { s.competences = ids; persist(); editSeq(p, pi, s, retour); }, { ...x, suggeres: suggestionsPour(x, 6) }); }
      if (t.dataset.sugg) { s.competences = [...s.competences, t.dataset.sugg]; persist(); return draw(m); }
      if (t.dataset.rmcomp) { s.competences = s.competences.filter((x) => x !== t.dataset.rmcomp); persist(); return draw(m); }
      if (t.id === "addse") { s.seances.push({ id: uid(), titre: "", objectif: "" }); persist(); return draw(m); }
      if (t.dataset.rmse) { s.seances.splice(+t.dataset.rmse, 1); persist(); return draw(m); }
      if (t.dataset.up) { const k = +t.dataset.up; [s.seances[k - 1], s.seances[k]] = [s.seances[k], s.seances[k - 1]]; persist(); return draw(m); }
      if (t.dataset.fiche) {
        const se = s.seances[+t.dataset.fiche];
        if (!se.ficheId || !state.fiches.some((f) => f.id === se.ficheId)) {
          const f = newFiche({ titre: `${s.titre} – ${se.titre}`, discipline: p.discipline, niveau: p.niveau, objectif: se.objectif || se.titre, competences: [...s.competences] });
          se.ficheId = f.id; persist();
        }
        closeModal(true); location.hash = `#/fiches/${se.ficheId}`; return;
      }
      if (t.id === "dels" && confirm("Supprimer cette compétence et ses objectifs ?")) { p.periodes[pi] = p.periodes[pi].filter((x) => x !== s); persist(); closeModal(); }
    };
  }, retour);
}

// ---------- FICHES DE PRÉPARATION ----------
// Une fiche = en-tête (objectif, compétences, matériel) puis le déroulement en phases.
// Chaque phase : type (découverte, mise en commun…), durée, modalité, oral/écrit, déroulement,
// et seulement si besoin : critères de réussite / de réalisation, différenciation, un outil de l'appli à ouvrir.
// Ancien format (avant 0.30) : ph.phase = texte libre, critères et différenciation pour toute la séance.
// normFiche() convertit à l'ouverture ; les champs « toute la séance » restent affichés tant qu'ils sont remplis.
const PHASE_TYPES = [
  { nom: "Rituel", fond: "#fff1b8", trait: "#d9a600" },
  { nom: "Rappel / réactivation", fond: "#e3efff", trait: "#4a86d8" },
  { nom: "Mise en situation", fond: "#ffe6d5", trait: "#e07a3c" },
  { nom: "Découverte", fond: "#ffe0ec", trait: "#e0507f" },
  { nom: "Recherche", fond: "#efe3ff", trait: "#8b5cd6" },
  { nom: "Expérimentation", fond: "#dcf3e2", trait: "#3c9a55" },
  { nom: "Mise en commun", fond: "#d9f2f2", trait: "#2a9696" },
  { nom: "Institutionnalisation", fond: "#e4e2ff", trait: "#5b50d6" },
  { nom: "Entraînement", fond: "#e3f3d6", trait: "#5a9a2c" },
  { nom: "Réinvestissement", fond: "#fde3cf", trait: "#cc6a22" },
  { nom: "Évaluation", fond: "#ffdede", trait: "#d04848" },
  { nom: "Remédiation", fond: "#f3e6d8", trait: "#9a6a3c" },
  { nom: "Bilan", fond: "#ececf3", trait: "#6a6a8a" },
];
const MODALITES = ["Collectif", "Individuel", "Binômes", "Groupes", "Ateliers"];
const FORMES = ["Oral", "Écrit"];
const TYPES_SEANCE = ["Découverte", "Recherche", "Investigation (sciences)", "Expérimentation", "Structuration", "Entraînement", "Réinvestissement", "Remédiation", "Évaluation"];
const DISC_COUL = { "Français": "#f2678e", "Mathématiques": "#4f8fe8", "Questionner le monde": "#3aa86a", "Sciences et technologie": "#3aa86a", "Histoire-géographie": "#d9952c", "Langues vivantes": "#8a6cf0", "Arts plastiques": "#e061a8", "Éducation musicale": "#b06ae0", "EPS": "#ec8a2e", "EMC": "#2aa8a8" };
const discCoul = (d) => DISC_COUL[d] ?? "#7a6cf0";
// Suggestions de domaines (complétées par ceux du référentiel de compétences). Saisie libre.
const DOMAINES_BASE = {
  "Français": ["Langage oral", "Lecture", "Compréhension", "Écriture", "Vocabulaire", "Grammaire", "Orthographe", "Conjugaison", "Littérature"],
  "Mathématiques": ["Nombres et calcul", "Calcul mental", "Résolution de problèmes", "Grandeurs et mesures", "Espace et géométrie", "Organisation et gestion de données"],
};
const CHAMPS_PHASE = [
  ["criteresReussite", picto("circle-check"), "Critères de réussite", "« J'ai réussi si… »"],
  ["criteresRealisation", picto("compass"), "Critères de réalisation", "« Pour réussir, je dois… »"],
  ["differenciation", picto("puzzle"), "Différenciation", "Pour les élèves qui ont besoin d'aide… Pour les élèves plus à l'aise…"],
];
const phaseType = (t) => PHASE_TYPES.find((x) => x.nom === t);
const phaseNom = (ph) => [ph.type, ph.titre].filter(Boolean).join(" : ");
const anneeDeDate = (d) => { const [y, m] = d.split("-").map(Number); return m >= 8 ? `${y}-${y + 1}` : `${y - 1}-${y}`; };
const ficheAnnee = (f) => f.annee || (f.date ? anneeDeDate(f.date) : anneeScolaire());
// "10 min", "1 h", "1h30", "45" → minutes (0 si illisible)
function minutesDe(t) {
  const s = String(t ?? "").toLowerCase().replace(/\s/g, "");
  const h = s.match(/^(\d+)h(\d+)?/); if (h) return +h[1] * 60 + (+h[2] || 0);
  const m = s.match(/^(\d+)/); return m ? +m[1] : 0;
}
const totalPhases = (f) => f.phases.reduce((n, ph) => n + minutesDe(ph.duree), 0);
function normFiche(f) {
  f.phases ??= []; f.competences ??= [];
  if (f.niveau && !NIVEAUX.includes(f.niveau)) { const n = niveauxDe(f.niveau); if (n.length === 1 && f.niveau.trim().toUpperCase() === n[0]) f.niveau = n[0]; }
  for (const ph of f.phases) {
    if (ph.phase == null) continue;
    const txt = String(ph.phase).trim(), n = sansAccents(txt);
    const t = PHASE_TYPES.find((x) => sansAccents(x.nom) === n || sansAccents(x.nom.split(" /")[0]) === n);
    // « Institutionnalisation (trace écrite) » → type + titre « trace écrite »
    const t2 = t ? null : PHASE_TYPES.map((x) => [x, sansAccents(x.nom.split(" /")[0])]).find(([, k]) => n.startsWith(k) && /^\s*[(:–-]/.test(n.slice(k.length)));
    if (t) ph.type ??= t.nom;
    else if (t2) { ph.type ??= t2[0].nom; ph.titre ??= txt.slice(t2[1].length).replace(/^[\s(:–-]+|[)\s]+$/g, ""); }
    else if (txt) ph.titre ??= txt;
    delete ph.phase;
  }
  return f;
}
// Outil lié à une phase : "o:<id>" (Au tableau) ou "g:<id>" (À imprimer).
function outilDe(ref) {
  if (!ref) return null;
  const g = ref.startsWith("g:"), id = ref.slice(2);
  const o = (g ? GENERATEURS : OUTILS).find((x) => x.id === id);
  return o ? { nom: o.nom, icone: o.icone, href: g ? `#/imprimer/${id}` : `#/outils/${id}` } : null;
}
let retourOutil = null; // { cible, hash } : l'outil ouvert depuis une fiche y ramène
const retourDepuis = (cible, defaut) => (retourOutil?.cible === cible ? retourOutil.hash : defaut);
const CAT_DISC = { "Français": "francais", "Mathématiques": "maths", "Langues vivantes": "anglais", "Questionner le monde": "decouvrir", "Sciences et technologie": "decouvrir", "Histoire-géographie": "decouvrir" };
function choisirOutil(disc, onPick) {
  const cat = CAT_DISC[disc];
  const tous = [...OUTILS.map((o) => ({ ref: "o:" + o.id, o, sugg: cat && catOutil(o) === cat })), ...GENERATEURS.map((o) => ({ ref: "g:" + o.id, o, gen: true }))];
  openModal(`<h2>${picto("toolbox")} Outil à ouvrir pendant la phase</h2>
    <p class="hint">Pendant la séance, un bouton sur la fiche l'ouvre en un clic.</p>
    <input type="search" id="oq" placeholder="Chercher : calcul, conjugaison, minuteur…">
    <div class="model-list outil-pick" id="ol"></div>
    <div class="actions"><button data-close class="ghost">Annuler</button></div>`, (m) => {
    const ligne = (x) => `<button class="model outil-l" data-ref="${x.ref}"><b>${x.o.icone} ${esc(x.o.nom)}</b>${x.o.desc ? `<span class="hint">${esc(x.o.desc)}</span>` : ""}</button>`;
    const draw = () => {
      const q = sansAccents($("#oq", m).value.trim());
      const l = tous.filter((x) => !q || sansAccents(`${x.o.nom} ${x.o.desc ?? ""}`).includes(q));
      const groupes = q ? [["", l]] : [[`Suggérés en ${disc}`, l.filter((x) => x.sugg)], ["Au tableau", l.filter((x) => !x.sugg && !x.gen)], ["À imprimer", l.filter((x) => x.gen)]];
      $("#ol", m).innerHTML = groupes.filter(([, g]) => g.length).map(([t, g]) => `${t ? `<h4 class="outil-gt">${esc(t)}</h4>` : ""}${g.map(ligne).join("")}`).join("") || `<p class="hint">Aucun outil ne correspond.</p>`;
    };
    $("#oq", m).oninput = draw; draw();
    $("#ol", m).onclick = (e) => { const b = e.target.closest("[data-ref]"); if (b) { closeModal(true); onPick(b.dataset.ref); } };
  });
}

// ---------- ateliers de la semaine (maternelle, js/ateliers.js) ----------
const JOURS_MOIS = (d) => new Date(d + "T12:00").toLocaleDateString("fr-FR", { day: "numeric", month: "long" }).replace(/^1 /, "1er ");
// « du 1er au 5 décembre » (jours de classe de la semaine)
function texteSemaine(lundi) {
  const js = state.reglages.jours ?? ["Lundi", "Mardi", "Jeudi", "Vendredi"], idx = js.map((j) => JOURS.indexOf(j)).filter((i) => i >= 0).sort((a, b) => a - b);
  const du = addDays(lundi, idx[0] ?? 0), au = addDays(lundi, idx.at(-1) ?? 4);
  const [a, b] = [JOURS_MOIS(du), JOURS_MOIS(au)];
  return a.split(" ")[1] === b.split(" ")[1] ? `du ${a.split(" ")[0]} au ${b}` : `du ${a} au ${b}`;
}
// Période et numéro de semaine dans la période (« P2 · semaine 4 »), d'après le calendrier de la zone.
function semaineDans(lundi) {
  const annee = anneeDeDate(lundi), c = calendrierPour(annee);
  const pi = c?.periodes.findIndex((p) => addDays(lundi, 4) >= p.debut && lundi <= p.fin) ?? -1;
  if (pi < 0) return null;
  const k = semainesPeriode(annee, pi).liste.findIndex((w) => w.lundi === lundi);
  return { periode: `P${pi + 1}`, n: k >= 0 ? k + 1 : null };
}
const infoSemaine = (lundi) => { const x = semaineDans(lundi); return x ? `${PERIODES[+x.periode[1] - 1]}${x.n ? ` · semaine ${x.n}` : ""}` : ""; };
const ateliersDe = (lundi) => state.fiches.find((f) => f.genre === "ateliers" && f.semaine === lundi);
// La semaine à préparer : celle en cours, ou la suivante le week-end.
// La semaine suivante est proposée dès le jour choisi dans Mes préférences (samedi par défaut ; dimanche toujours).
const JOUR_PREP = { mercredi: 3, vendredi: 5, samedi: 6 };
const lundiAPreparer = () => { const t = isoLocal(new Date()), d = new Date(t + "T12:00").getDay(); return d === 0 || d >= (JOUR_PREP[pref("jourPrep")] ?? 6) ? addDays(lundiDe(t), 7) : lundiDe(t); };
function nouvelleFicheAteliers(lundi = lundiAPreparer(), init = {}) {
  const nm = niveauxMat();
  const f = nouveauxAteliers(uid, lundi, { annee: anneeDeDate(lundi), periode: semaineDans(lundi)?.periode ?? "", niveau: nm.length === 1 ? nm[0] : nm.join("-"), ...init });
  state.fiches.unshift(f); save("fiches"); return f;
}
// Recopie une fiche d'ateliers (ateliers, groupes, rotation) sur une autre semaine, ou ouvre celle qui existe déjà.
function copierAteliers(f, lundi) {
  const deja = ateliersDe(lundi); if (deja) return deja;
  const c = structuredClone(f), n = Math.round((new Date(lundi + "T12:00") - new Date(f.semaine + "T12:00")) / 6048e5);
  if (n > 0) for (const t of c.temps ?? []) continuerRotation(t, state.reglages.jours ?? ["Lundi", "Mardi", "Jeudi", "Vendredi"], n);
  return nouvelleFicheAteliers(lundi, { ...c, id: uid(), semaine: lundi, date: lundi, notes: "", annee: anneeDeDate(lundi), periode: semaineDans(lundi)?.periode ?? f.periode ?? "" });
}
const ctxAteliers = () => ({ state, save, esc, $, $$, picto, uid, openModal, closeModal, pickCompetences, compById, ouvrirImpression,
  eleves: elevesClasse, niveauxDe, niveauxClasse, disciplinesElem, optsNiveau, lundiDe, anneeDeDate, texteSemaine, infoSemaine,
  periodeDe: (d) => semaineDans(lundiDe(d))?.periode ?? "", addDays, copierAteliers, nouvelleFicheAteliers });

// v0.253 : en-tête de la fiche dans l'ordre des fiches officielles : domaine d'apprentissage > sous-domaine >
// objectif d'apprentissage du programme (BO) > objectif spécifique de la séance > critères de réussite.
// Mêmes champs qu'avant (discipline, domaine, competences, objectif) : seuls les noms changent ; f.criteresReussite
// (déjà présent dans les fiches d'avant 0.30) redevient un champ de la fiche, les critères par phase restent possibles.
// En maternelle, le domaine s'affiche avec son nom officiel (« L'acquisition des premiers outils mathématiques »).
const ficheMat = (f) => niveauxDe(f.niveau).some((n) => NIVEAUX_MAT.includes(n)) || (!f.niveau && aMaternelle() && !aElementaire()) || DISCIPLINES_MAT.includes(f.discipline);
const libFiche = (mat) => (mat ? { domaine: "Domaine d'apprentissage", sous: "Sous-domaine" } : { domaine: "Discipline", sous: "Domaine" });
const optsDiscFiche = (sel, niveaux) => { const l = disciplinesPour(niveaux); return `<option value=""></option>` + (sel && !l.includes(sel) ? [sel, ...l] : l).map((d) => `<option value="${esc(d)}" ${d === sel ? "selected" : ""}>${esc(domaineMat(d)?.nom ?? d)}</option>`).join(""); };
const ficheVierge = (init = {}) => ({ id: uid(), titre: "Nouvelle fiche", discipline: "", domaine: "", niveau: "", date: "", duree: `${pref("duree")} min`, periode: periodeCourante(), annee: anneeScolaire(), sequence: "", numSeance: "", typeSeance: "", objectif: "", competences: [], materiel: "",
    phases: [{ type: "Découverte", titre: "", duree: "10 min", modalite: "Collectif", forme: "", deroulement: "" }], traceEcrite: "", bilan: "", ...init });
function newFiche(init = {}) { const f = ficheVierge(init); state.fiches.unshift(f); save("fiches"); return f; }
const reutiliserFiche = (f, titre = f.titre) => newFiche({ ...structuredClone(f), id: uid(), titre, date: "", annee: anneeScolaire(), bilan: "" });

// Liste : mes fiches rangées par période, matière/domaine ou séquence, et l'onglet Modèles.
const fichesFiltre = { q: "", annee: "", vue: "fiches" };
function idsModeles() { let n = 0; for (const m of state.modeles) if (!m.id) { m.id = uid(); n++; } if (n) save("modeles"); }
const phasesPuces = (phases) => `<span class="fpuces">${phases.map((ph) => { const T = phaseType(ph.type); return `<i style="--pt:${T?.trait ?? "#c9c2e0"}" title="${esc(phaseNom(ph) || "Phase")}"></i>`; }).join("")}</span>`;
function viewFiches() {
  idsModeles();
  const V = fichesFiltre;
  const annees = [...new Set(state.fiches.map(ficheAnnee))].sort().reverse();
  if (V.annee && !annees.includes(V.annee)) V.annee = "";
  app.innerHTML = `
    <div class="toolbar"><div class="seg" id="vues"><button data-vue="fiches" class="${V.vue === "fiches" ? "on" : ""}">${picto("square-pen")} Mes fiches</button><button data-vue="modeles" class="${V.vue === "modeles" ? "on" : ""}">${picto("star")} Modèles</button></div>
      <span class="grow"></span><button class="primary" id="add">+ Nouvelle fiche</button></div>
    <div id="fz"></div>`;
  const tri = () => state.reglages.fichesTri ?? "periode";
  const item = (f) => {
    const an = ficheAnnee(f);
    if (f.genre === "ateliers") {
      const n = f.temps?.reduce((k, t) => k + t.ateliers.length, 0) ?? 0;
      return `<a class="item fitem fitem-at" href="#/fiches/${f.id}" style="--dc:#5b50d6"><strong>${esc(f.titre)}</strong><span class="hint">${[`Semaine ${texteSemaine(f.semaine)}`, f.niveau, `${n} atelier${n > 1 ? "s" : ""}`, an !== anneeScolaire() && an].filter(Boolean).map(esc).join(" · ")}</span>
        <span class="fpuces">${(f.groupes ?? []).map((g) => `<i style="--pt:${g.couleur}" title="${esc(g.nom)}"></i>`).join("")}</span></a>`;
    }
    const meta = [f.discipline, f.domaine, f.niveau, f.sequence && `${f.sequence}${f.numSeance ? ` · séance ${f.numSeance}` : ""}`, f.date && fmtDate(f.date), an !== anneeScolaire() && an].filter(Boolean);
    return `<a class="item fitem" href="#/fiches/${f.id}" style="--dc:${discCoul(f.discipline)}"><strong>${esc(f.titre)}</strong><span class="hint">${meta.map(esc).join(" · ")}</span>${phasesPuces(f.phases ?? [])}</a>`;
  };
  const groupes = (liste) => {
    const t = tri();
    const par = new Map(), add = (k, f) => (par.get(k) ?? par.set(k, []).get(k)).push(f);
    if (t === "periode") {
      ["P1", "P2", "P3", "P4", "P5", ""].forEach((k) => par.set(k, []));
      liste.forEach((f) => add(["P1", "P2", "P3", "P4", "P5"].includes(f.periode) ? f.periode : "", f));
      return [...par].filter(([, l]) => l.length).map(([k, l]) => [k ? PERIODES[+k[1] - 1] : "Sans période", l.sort((a, b) => (a.date || "9").localeCompare(b.date || "9"))]);
    }
    if (t === "sequence") {
      liste.forEach((f) => add(f.sequence?.trim() || "", f));
      return [...par].sort(([a], [b]) => (!a) - (!b) || a.localeCompare(b, "fr")).map(([k, l]) => [k || "Hors séquence", l.sort((a, b) => (+a.numSeance || 99) - (+b.numSeance || 99))]);
    }
    liste.forEach((f) => add(f.discipline || "", f)); // matière, puis domaine
    return [...par].sort(([a], [b]) => (DISCIPLINES.indexOf(a) + 1 || 99) - (DISCIPLINES.indexOf(b) + 1 || 99)).map(([k, l]) => {
      const dom = new Map(); l.forEach((f) => { const d = f.domaine?.trim() || ""; (dom.get(d) ?? dom.set(d, []).get(d)).push(f); });
      return [k || "Sans matière", [...dom].sort(([a], [b]) => (!a) - (!b) || a.localeCompare(b, "fr")), true];
    });
  };
  const drawFiches = () => {
    const q = sansAccents(V.q.trim());
    const liste = state.fiches.filter((f) => (!V.annee || ficheAnnee(f) === V.annee) && (!q || sansAccents(`${f.titre} ${f.discipline} ${f.domaine ?? ""} ${f.sequence ?? ""} ${f.objectif ?? ""}`).includes(q)));
    $("#l").innerHTML = !state.fiches.length ? vide(ico("fiches"), "Pas encore de fiche. Crée-en une ici, ou depuis une séance d'une programmation.")
      : !liste.length ? `<p class="hint">Aucune fiche ne correspond.</p>`
      : groupes(liste).map(([titre, l, sous]) => `<h3 class="fgroupe">${esc(titre)}</h3>${sous
        ? l.map(([d, ll]) => `${d || l.length > 1 ? `<h4 class="fsous">${esc(d || "Autres")}</h4>` : ""}<div class="list">${ll.map(item).join("")}</div>`).join("")
        : `<div class="list">${l.map(item).join("")}</div>`}`).join("");
  };
  const drawModeles = () => {
    $("#fz").innerHTML = `<p class="intro">Pars d'un modèle pour gagner du temps. Tes modèles se modifient comme une fiche. Ceux de BagaSchool se copient dans les tiens pour être adaptés.</p>
      <h3 class="fgroupe">${picto("star")} Mes modèles</h3>
      ${state.modeles.length ? `<div class="list">${state.modeles.map((m) => `<div class="item fitem frow" style="--dc:${discCoul(m.discipline)}"><a href="#/fiches/${m.id}"><strong>${esc(m.titre)}</strong><span class="hint">${[m.discipline, m.domaine, m.niveau].filter(Boolean).map(esc).join(" · ") || "Modèle"}</span>${phasesPuces(m.phases ?? [])}</a><button class="ghost small" data-use="${m.id}">Utiliser</button></div>`).join("")}</div>`
        : vide(picto("star"), "Pas encore de modèle à toi. Dans une fiche, « Enregistrer comme modèle » la range ici, prête à resservir l'année prochaine.")}
      <h3 class="fgroupe">${picto("library")} Modèles BagaSchool</h3>
      <div class="list">${MODELES_BASE.map((b, i) => `<div class="item fitem frow"><div><strong>${esc(b.nom)}</strong><span class="hint">${b.phases.map((p) => esc(phaseNom(p))).join(" → ")}</span></div><button class="ghost small" data-copy="${i}" title="L'ajouter à mes modèles pour l'adapter">Copier dans les miens</button><button class="ghost small" data-usebase="${i}">Utiliser</button></div>`).join("")}</div>`;
  };
  const draw = () => {
    if (V.vue === "modeles") return drawModeles();
    $("#fz").innerHTML = `<div class="barre ffiltres" role="search"><input type="search" id="q" placeholder="Rechercher une fiche…" aria-label="Rechercher une fiche" value="${esc(V.q)}">
      <select id="tri" aria-label="Ranger par" title="Ranger par">${[["periode", "Par période"], ["matiere", "Par matière"], ["sequence", "Par séquence"]].map(([v, l]) => `<option value="${v}" ${tri() === v ? "selected" : ""}>${l}</option>`).join("")}</select>
      ${annees.length > 1 ? `<select id="an" aria-label="Année scolaire"><option value="">Toutes les années</option>${annees.map((a) => `<option ${a === V.annee ? "selected" : ""}>${a}</option>`).join("")}</select>` : ""}</div>
      <div id="l"></div>`;
    $("#q").oninput = (e) => { V.q = e.target.value; drawFiches(); };
    $("#tri").onchange = (e) => { state.reglages.fichesTri = e.target.value; save("reglages"); drawFiches(); };
    if ($("#an")) $("#an").onchange = (e) => { V.annee = e.target.value; drawFiches(); };
    drawFiches();
  };
  draw();
  app.onclick = (e) => {
    const t = e.target.closest("button"); if (!t) return;
    if (t.id === "add") return choisirModele();
    if (t.dataset.vue) { V.vue = t.dataset.vue; $$("#vues button").forEach((b) => b.classList.toggle("on", b === t)); return draw(); }
    if (t.dataset.use) { const m = state.modeles.find((x) => x.id === t.dataset.use); location.hash = `#/fiches/${depuisModele(m).id}`; }
    if (t.dataset.usebase) location.hash = `#/fiches/${depuisBase(MODELES_BASE[+t.dataset.usebase]).id}`;
    if (t.dataset.copy) { const b = MODELES_BASE[+t.dataset.copy]; const m = { id: uid(), ...champsBase(b) }; state.modeles.unshift(m); save("modeles"); location.hash = `#/fiches/${m.id}`; }
  };
}
function periodeCourante() {
  try { const c = calendrierCourant(); const t = isoLocal(new Date()); const p = c?.periodes.find((x) => t <= x.fin); return p ? `P${p.n}` : ""; } catch { return ""; }
}
function domainesPour(disc, niveaux = []) {
  return [...new Set([...(DOMAINES_BASE[disc] ?? []), ...(domaineMat(disc)?.parties.map(([t]) => t) ?? []), ...domainesRef(ALL_COMP, disc, niveaux)])];
}
// Niveaux proposés dans une fiche : ceux de la classe d'abord (et leur combinaison), puis les autres.
function optsNiveau(v) {
  const cl = niveauxClasse(), list = [...new Set([...(cl.length > 1 ? [cl.join("-")] : []), ...cl, ...NIVEAUX])];
  if (v && !list.includes(v)) list.unshift(v);
  return opts(list, v ?? "", "—");
}
// ---------- v0.157 : assistant de fiche (panneau à côté de la fiche de prép) ----------
// Propositions calculées sur l'appareil : place dans la progression (séance d'avant, d'après, bilan noté), critères et
// aides par phase (js/assistant-fiche.js), groupe de besoin tiré des évaluations, outils (js/suggestions-outils.js),
// matériel, plan de trace écrite. Chaque proposition a faire(fx) : elle ne touche la fiche que sur « Ajouter ».
function contexteFiche(f) {
  let lien = null;
  for (const p of state.programmations) p.periodes.forEach((seqs, pi) => seqs.forEach((s, si) => s.seances.forEach((se, k) => { if (!lien && se.ficheId === f.id) lien = { p, pi, s, si, k }; })));
  const ou = (pred) => { for (const [d, J] of Object.entries(state.journal)) for (const c of Object.values(J.creneaux ?? {})) if (pred(c)) return { date: d, c }; return null; };
  if (!lien) { const x = ou((c) => c.ficheId === f.id && c.seance), m = x && x.c.seance.split(":");
    const p = m && state.programmations.find((y) => y.id === m[0]), s = p?.periodes[+m[1]]?.[+m[2]];
    if (s?.seances[+m[3]]) lien = { p, pi: +m[1], s, si: +m[2], k: +m[3] }; }
  const fiche = (se) => (se?.ficheId ? state.fiches.find((x) => x.id === se.ficheId) : null);
  const voisin = (k) => { const se = lien?.s.seances[k]; if (!se) return null;
    const cle = `${lien.p.id}:${lien.pi}:${lien.si}:${k}`, j = ou((c) => c.seance === cle);
    return { se, titre: se.titre || `Séance ${k + 1}`, fiche: fiche(se), date: j?.date ?? "", fait: j?.c.statut === "fait" || se.fait === true }; };
  // élèves « non atteint » ou « partiellement atteint » (dernier résultat) sur une compétence de la fiche
  let groupe = null;
  if (f.competences?.length) {
    const R = resultatsParCompetence(null).filter((c) => f.competences.includes(c.key)), ids = new Set();
    let date = "";
    for (const c of R) for (const [id, r] of Object.entries(c.res)) if (r.code === "NA" || r.code === "PA") { ids.add(id); if ((r.ev.date || "") > date) date = r.ev.date; }
    const els = elevesClasse().filter((e) => ids.has(e.id));
    if (els.length && els.length <= Math.max(8, elevesClasse().length / 2)) groupe = { eleves: els, date };
  }
  return { lien, avant: lien ? voisin(lien.k - 1) : null, apres: lien ? voisin(lien.k + 1) : null, groupe };
}
function propositionsFiche(f, X = contexteFiche(f)) {
  const L = [], vide = (t) => !String(t ?? "").trim(), nb = elevesClasse().length;
  const pl = (n, a, b = a + "s") => `${n} ${n > 1 ? b : a}`;
  const ajouterLignes = (champ, lignes) => (fx) => { const deja = String(fx[champ] ?? ""); const n = lignes.filter((l) => !deja.toLowerCase().includes(l.toLowerCase())); if (n.length) fx[champ] = [deja.trim(), ...n].filter(Boolean).join("\n"); };
  const { lien, avant, apres } = X;
  // 1. séquence
  if (lien) {
    const se = lien.s.seances[lien.k], bil = avant?.fiche?.bilan?.trim();
    const iR = f.phases.findIndex((ph) => /Rappel|Rituel/.test(ph.type ?? "")), iRappel = iR >= 0 ? iR : 0;
    const manque = (vide(f.sequence) ? 1 : 0) + (vide(f.numSeance) ? 1 : 0) + (vide(f.objectif) ? 1 : 0) + (!f.competences?.length && lien.s.competences?.length ? 1 : 0);
    const bilanUtile = bil && f.phases[iRappel] && !String(f.phases[iRappel].deroulement ?? "").includes(bil);
    L.push({ id: "seq", ico: "list", titre: `Dans « ${esc(lien.s.titre)} »`, info: `${lien.k + 1} / ${lien.s.seances.length}`,
      texte: [avant ? `Avant : <b>${esc(avant.titre)}</b>${avant.date ? ` (${avant.fait ? "fait" : "prévu"} ${esc(fmtCourt(avant.date))})` : ""}.` : "Première séance de la compétence.",
        bil ? `Bilan noté : « ${esc(bil.length > 120 ? bil.slice(0, 117) + "…" : bil)} ».` : "", apres ? `Après : <b>${esc(apres.titre)}</b>${apres.date ? ` (${esc(fmtCourt(apres.date))})` : ""}.` : ""].filter(Boolean).join(" "),
      liens: [avant?.fiche && ["Séance d'avant", `#/fiches/${avant.fiche.id}`], apres?.fiche && ["Séance d'après", `#/fiches/${apres.fiche.id}`]].filter(Boolean),
      lib: bilanUtile ? "Mettre le bilan dans le rappel" : "Compléter", cible: bilanUtile ? `[data-ph="${iRappel}"][data-f="deroulement"]` : '[name="sequence"]',
      utile: bilanUtile || manque > 0,
      faire: (fx) => {
        if (vide(fx.sequence)) fx.sequence = lien.s.titre;
        if (vide(fx.numSeance)) fx.numSeance = String(lien.k + 1);
        if (vide(fx.objectif)) fx.objectif = se.objectif || se.titre || "";
        if (!fx.competences?.length && lien.s.competences?.length) fx.competences = [...lien.s.competences];
        if (bilanUtile && fx.phases[iRappel]) { const ph = fx.phases[iRappel]; ph.deroulement = [String(ph.deroulement ?? "").trim(), `Reprendre ce qui a posé problème la dernière fois : « ${bil} »`].filter(Boolean).join("\n"); }
      } });
  }
  // 2. outils (phases sans outil) : un à projeter, une feuille pour la phase de travail
  const sugg = proposerOutils({ texte: [f.titre, f.objectif, f.sequence, f.domaine].join(" "), discipline: f.discipline, niveau: f.niveau }, { outils: OUTILS, generateurs: GENERATEURS, catOutil });
  const libres = f.phases.map((ph, k) => [ph, k]).filter(([ph]) => !ph.outil), deja = new Set(f.phases.map((ph) => ph.outil).filter(Boolean));
  const ajouts = [];
  // un outil à projeter seulement si la fiche n'en a pas, une feuille seulement si elle n'en a pas
  const aO = [...deja].some((r) => r.startsWith("o:")), aG = [...deja].some((r) => r.startsWith("g:"));
  const pO = !aO && sugg.projeter.find((x) => !deja.has(x.ref)), pG = !aG && sugg.imprimer.find((x) => !deja.has(x.ref));
  const kO = libres.find(([ph]) => !/Bilan|Institutionnalisation|Évaluation/.test(ph.type ?? ""))?.[1];
  const kG = libres.filter(([ph]) => /Entraînement|Évaluation|Réinvestissement|Expérimentation|Remédiation/.test(ph.type ?? "")).at(-1)?.[1] ?? libres.find(([ph]) => ph.type === "Recherche")?.[1];
  if (pO && kO != null) ajouts.push([pO, kO]);
  if (pG && kG != null && kG !== kO) ajouts.push([pG, kG]);
  if (ajouts.length) L.push({ id: "outils", ico: "toolbox", titre: "Outils à ouvrir pendant la séance", info: pl(ajouts.length, "phase"),
    texte: ajouts.map(([x, k]) => `${x.ref.startsWith("g:") ? picto("printer") : x.icone} <b>${esc(x.nom)}</b> → ${k + 1}. ${esc(f.phases[k].type || "Phase")}`).join("<br>"),
    cible: `[data-ph="${ajouts[0][1]}"][data-f="deroulement"]`, faire: (fx) => { for (const [x, k] of ajouts) if (fx.phases[k] && !fx.phases[k].outil) fx.phases[k].outil = x.ref; } });
  // 3. matériel : outils et feuilles de la fiche (et ceux proposés ci-dessus), cahier si trace écrite
  const refs = [...new Set([...f.phases.map((ph) => ph.outil), ...ajouts.map(([x]) => x.ref)].filter(Boolean))];
  const mat = refs.map((r) => { const o = outilDe(r); return o && (r.startsWith("g:") ? `${nb ? nb + " " : ""}feuilles « ${o.nom} »` : `${o.nom} (à projeter)`); }).filter(Boolean);
  if (f.phases.some((ph) => /Rituel|Rappel|Bilan/.test(ph.type ?? "") && ph.forme === "Écrit") || f.phases.some((ph) => ph.outil === "o:ardoise")) mat.unshift("Ardoises et feutres");
  if (f.phases.some((ph) => ph.type === "Institutionnalisation")) mat.push("Cahier de leçons (trace écrite)");
  // déjà écrit ? on cherche le nom de l'outil, « ardoise » ou « cahier » dans le matériel de la fiche
  const cle = (l) => sansAccents((l.match(/feuilles « .+ »/)?.[0] ?? l.replace(/ \(.*\)$/, "")).replace(/^Ardoises.*/, "ardoise").replace(/^Cahier de leçons.*/, "cahier de lecon"));
  const matNeuf = mat.filter((l) => !sansAccents(String(f.materiel ?? "")).includes(cle(l)));
  if (matNeuf.length) L.push({ id: "mat", ico: "shopping-basket", titre: "Matériel", info: pl(matNeuf.length, "élément"), puces: matNeuf, cible: '[name="materiel"]', faire: (fx, off = new Set()) => ajouterLignes("materiel", matNeuf.filter((l) => !off.has(l)))(fx) });
  // 4. critères de réussite des phases qui n'en ont pas
  const comp = compById[f.competences?.[0]]?.texte ?? "";
  const crit = f.phases.map((ph, k) => [k, vide(ph.criteresReussite) ? critere(ph.type, { objectif: f.objectif || f.titre, precedente: avant?.titre, competence: comp }) : ""]).filter(([, t]) => t);
  if (crit.length) L.push({ id: "crit", ico: "circle-check", titre: "Critères de réussite", info: pl(crit.length, "phase"),
    texte: crit.slice(0, 2).map(([k, t]) => `${k + 1}. ${esc(t)}`).join("<br>") + (crit.length > 2 ? ` <span class="hint">+${crit.length - 2}</span>` : ""),
    cible: `[data-ph="${crit[0][0]}"][data-f="criteresReussite"]`, faire: (fx) => { for (const [k, t] of crit) if (fx.phases[k] && vide(fx.phases[k].criteresReussite)) fx.phases[k].criteresReussite = t; } });
  // 5. différenciation (groupe de besoin des évaluations sur la phase de travail)
  const kGr = X.groupe ? phaseDuGroupe(f.phases) : -1;
  const diff = f.phases.map((ph, k) => [k, vide(ph.differenciation) ? aidePhase(ph.type, { outil: outilDe(ph.outil)?.nom, groupe: k === kGr }) + (k === kGr ? ` (${X.groupe.eleves.map((e) => e.prenom).join(", ")})` : "") : ""]).filter(([, t]) => t);
  if (diff.length) L.push({ id: "diff", ico: "puzzle", titre: "Différenciation", info: pl(diff.length, "phase"),
    texte: X.groupe && kGr >= 0 ? `${esc(aidePhase("", { groupe: true }))}<br><span class="hint">Évaluation${X.groupe.date ? ` du ${esc(fmtCourt(X.groupe.date))}` : ""}, sur les compétences de la fiche.</span>` : diff.slice(0, 2).map(([k, t]) => `${k + 1}. ${esc(t)}`).join("<br>"),
    eleves: X.groupe && kGr >= 0 ? X.groupe.eleves.map((e) => e.prenom) : null,
    cible: `[data-ph="${diff[0][0]}"][data-f="differenciation"]`, faire: (fx) => { for (const [k, t] of diff) if (fx.phases[k] && vide(fx.phases[k].differenciation)) fx.phases[k].differenciation = t; } });
  // 6. trace écrite : un plan vide
  if (vide(f.traceEcrite) && (f.phases.some((ph) => ph.type === "Institutionnalisation") || /Découverte|Structuration/.test(f.typeSeance ?? "")))
    L.push({ id: "trace", ico: "notebook-pen", titre: "Trace écrite", info: "plan", texte: "Un plan à compléter : titre, ce qu'il faut retenir, un exemple.", tag: "Idée", cible: '[name="traceEcrite"]', faire: (fx) => { if (vide(fx.traceEcrite)) fx.traceEcrite = planTrace(fx.titre); } });
  // 7. feuilles à imprimer déjà dans la fiche (information, pas d'ajout)
  const gs = f.phases.map((ph) => ph.outil).filter((r) => r?.startsWith("g:"));
  if (gs.length) L.push({ id: "imp", ico: "printer", titre: "À imprimer", info: nb ? `${nb} élèves` : "", texte: [...new Set(gs)].map((r) => esc(outilDe(r)?.nom ?? "")).join(", "), liens: [...new Set(gs)].map((r) => [`Ouvrir ${outilDe(r)?.nom ?? ""}`, outilDe(r)?.href]).filter((x) => x[1]) });
  return L.filter((x) => x.utile !== false);
}
// Remplissage de la fiche (anneau) : objectif, compétences, matériel, déroulé / critère / aide de chaque phase, un outil, trace.
function detailRemplissage(f) {
  const v = (t) => !!String(t ?? "").trim();
  return {
    fiche: [["Objectif du programme", !!f.competences?.length], ["Objectif spécifique", v(f.objectif)], ["Critères de réussite", v(f.criteresReussite)], ["Matériel", v(f.materiel)], ["Trace écrite", v(f.traceEcrite)], ["Un outil à ouvrir", f.phases.some((ph) => ph.outil)]],
    phases: f.phases.map((ph, k) => ({ nom: `${k + 1}. ${ph.type || "Phase"}`, cases: [["déroulé", v(ph.deroulement)], ["critère", v(ph.criteresReussite)], ["aide", v(ph.differenciation)]] })),
  };
}
function remplissageFiche(f) {
  const D = detailRemplissage(f), pts = [...D.fiche, ...D.phases.flatMap((p) => p.cases)];
  return Math.round((100 * pts.filter((x) => x[1]).length) / pts.length);
}
// Explication du pourcentage (bulle au clic sur l'anneau) : ce qui compte, ce qui est rempli, ce qui manque.
function explicationFiche(f, apres) {
  const D = detailRemplissage(f), pts = [...D.fiche, ...D.phases.flatMap((p) => p.cases)], n = pts.filter((x) => x[1]).length;
  const m = ([lab, ok]) => `<span class="pct-c${ok ? " ok" : ""}">${picto(ok ? "check" : "circle")}${lab}</span>`;
  return `<b>Fiche remplie à ${remplissageFiche(f)} %</b><br>${n} cases remplies sur ${pts.length}. Chaque case compte pareil : le pourcentage dit ce qui est rempli, pas la qualité.
    <div class="pct-l">${D.fiche.map(m).join("")}</div>
    ${D.phases.map((p) => `<div class="pct-ph"><i>${esc(p.nom)}</i>${p.cases.map(m).join("")}</div>`).join("")}
    ${apres != null && apres > remplissageFiche(f) ? `<p class="pct-ap">Avec toutes les propositions de l'assistant : ${apres} %. Le déroulé reste à écrire par toi.</p>` : ""}`;
}
function viewFiche(id) {
  let f = state.fiches.find((x) => x.id === id), coll = "fiches";
  if (!f) { f = state.modeles.find((x) => x.id === id); coll = "modeles"; }
  if (!f) return notFound();
  if (f.genre === "ateliers") { setTitle("Ateliers de la semaine"); retourOutil = null; return viewAteliers(app, ctxAteliers(), f); }
  const modele = coll === "modeles";
  normFiche(f); retourOutil = null;
  setTitle(modele ? "Modèle de fiche" : "Fiche de préparation");
  const sauver = () => save(coll);
  const ouverts = new Set(); // champs facultatifs dépliés à la demande : "k:champ"
  // assistant de fiche (v0.157) : panneau ouvert ou non (mémorisé), propositions ignorées, puces de matériel décochées
  let faOuvert = !modele && localStorage.getItem("bagaschool-fa") === "1", faAvant = null, tFA = 0;
  // « Demander à l'IA » : le panneau de la bulle (v0.175), qui reste ouvert d'une page à l'autre et voit cette fiche.
  rafraichirPageIA = () => draw();
  toolCleanup = () => { rafraichirPageIA = null; };
  const faNon = new Set(), faOff = new Set();
  const panneauFA = () => {
    const L = propositionsFiche(f).filter((p) => !faNon.has(p.id)), A = L.filter((p) => p.faire);
    const fx = structuredClone(f); A.forEach((p) => p.faire(fx, faOff));
    const av = remplissageFiche(f), ap = remplissageFiche(fx), C = 2 * Math.PI * 62, arc = (x) => `stroke-dasharray="${(C * x) / 100} ${C}"`;
    const reste = fx.phases.some((ph) => !String(ph.deroulement ?? "").trim());
    const carte = (p) => `<div class="fa-c"><div class="fa-c-h">${picto(p.ico)}<b>${p.titre}</b><span class="sp"></span>${p.tag ? `<span class="as-tag violet">${p.tag}</span>` : `<small>${esc(p.info ?? "")}</small>`}</div>
      ${p.texte ? `<p>${p.texte}</p>` : ""}
      ${p.puces ? `<div class="fa-puces">${p.puces.map((l) => `<button type="button" class="fa-puce${faOff.has(l) ? "" : " on"}" data-fa-puce="${esc(l)}" aria-pressed="${!faOff.has(l)}">${picto(faOff.has(l) ? "plus" : "check")}<span>${esc(l)}</span></button>`).join("")}</div>` : ""}
      ${p.eleves ? `<div class="fa-els">${p.eleves.map((n) => `<span>${esc(n)}</span>`).join("")}</div>` : ""}
      <div class="fa-c-a">${p.faire ? `<span class="colle"><button type="button" class="primary small" data-fa-ok="${p.id}">${picto("plus")} ${p.lib ?? "Ajouter"}</button><button type="button" class="ghost small" data-fa-mod="${p.id}">Modifier</button></span>` : ""}
        ${(p.liens ?? []).map(([t, h]) => `<a class="btn ghost small" href="${esc(h)}"${h.startsWith("#/fiches/") ? "" : " data-retour"}>${esc(t)}</a>`).join("")}<span class="sp"></span>${p.faire ? `<button type="button" class="link" data-fa-non="${p.id}">Ignorer</button>` : ""}</div></div>`;
    return `<aside class="fa-pan no-print" aria-label="Assistant de fiche">
      <div class="fa-tete"><div class="fa-ti">${ico("sec-preparer")}<b>Assistant de fiche</b><span class="sp"></span><button type="button" class="ghost small fa-x" data-fa-x aria-label="Fermer l'assistant">${picto("x")}</button></div>
        <div class="fa-mini"><button type="button" class="fa-anneau pct-q" title="Fiche remplie à ${av} %. Clique pour le détail." aria-label="Fiche remplie à ${av} %, voir le détail" aria-expanded="false"><svg viewBox="0 0 150 150" aria-hidden="true"><circle cx="75" cy="75" r="62" class="f"/>${ap > av ? `<circle cx="75" cy="75" r="62" class="p" ${arc(ap)}/>` : ""}${av ? `<circle cx="75" cy="75" r="62" class="a" ${arc(av)}/>` : ""}</svg><b>${av}%</b></button><template>${explicationFiche(f, ap)}</template>
          <p><b>${A.length ? `${A.length} proposition${A.length > 1 ? "s" : ""} pour cette fiche` : "Rien de plus à proposer"}</b>${ap > av ? `${ap}% remplie après l'assistant. ` : ""}${reste ? "Le déroulé de chaque phase reste à écrire par toi." : "La fiche est bien remplie."}</p></div>
        ${faAvant ? `<p class="fa-fait">${picto("circle-check")} Ajouté à la fiche. <button type="button" class="link" data-fa-annul>Annuler</button></p>` : ""}</div>
      <div class="fa-liste">${L.map(carte).join("") || `<p class="as-vide">${picto("circle-check")} Rien à proposer : complète le titre, l'objectif ou les compétences pour avoir des idées.</p>`}</div>
      <div class="fa-pied"><span class="hint">Rien n'est écrit sans ton clic.${aide("Tout est calculé sur cet appareil, avec des règles simples : ta progression (séance d'avant, d'après, bilan noté), l'objectif et les compétences, tes évaluations (élèves non atteint ou partiellement atteint), les outils de l'app. Rien n'est envoyé.")}</span><button type="button" class="primary" data-fa-tout ${A.length ? "" : "disabled"}>${picto("sparkles")} Tout ajouter</button></div></aside>`;
  };
  const majFA = () => { if (!faOuvert) return; clearTimeout(tFA); tFA = setTimeout(() => { const el = $(".fa-pan"); if (el) el.outerHTML = panneauFA(); }, 500); };
  const clicFA = (t) => {
    const d = t.dataset;
    if (t.tagName === "A") { if (d.retour !== undefined) retourOutil = { cible: t.getAttribute("href"), hash: location.hash }; return; }
    if (t.id === "faOuvrir" || d.faX !== undefined) { faOuvert = t.id === "faOuvrir" ? !faOuvert : false; localStorage.setItem("bagaschool-fa", faOuvert ? "1" : "0"); return draw(); }
    if (d.faPuce != null) { if (faOff.has(d.faPuce)) faOff.delete(d.faPuce); else faOff.add(d.faPuce); const el = $(".fa-pan"); if (el) el.outerHTML = panneauFA(); return; }
    if (d.faNon) { faNon.add(d.faNon); const el = $(".fa-pan"); if (el) el.outerHTML = panneauFA(); return; }
    if (d.faAnnul !== undefined && faAvant) { for (const k of Object.keys(f)) delete f[k]; Object.assign(f, faAvant); faAvant = null; sauver(); return draw(); }
    const L = propositionsFiche(f).filter((p) => !faNon.has(p.id) && p.faire), p = L.find((x) => x.id === (d.faOk || d.faMod));
    if (d.faTout !== undefined || p) {
      faAvant = structuredClone(f);
      for (const x of p ? [p] : L) x.faire(f, faOff);
      // téléphone : le tiroir cacherait le champ, il se ferme pour laisser écrire (le bouton Assistant le rouvre)
      if (d.faMod && matchMedia("(max-width:1099px)").matches) faOuvert = false;
      sauver(); draw();
      if (d.faMod) { const el = $(p.cible); if (el) { el.scrollIntoView({ block: "center", behavior: "smooth" }); el.focus({ preventScroll: true }); el.classList.add("fa-glow"); setTimeout(() => el.classList.remove("fa-glow"), 1800); } }
    }
  };
  const nivFiche = () => { const n = niveauxDe(f.niveau); return n.length ? n : niveauxClasse(); };
  const ctxFiche = () => ({ discipline: f.discipline, niveaux: nivFiche(), domaine: f.domaine, annee: ficheAnnee(f), exclus: f.competences,
    texte: [f.titre === "Nouvelle fiche" ? "" : f.titre, f.objectif, f.sequence].join(" "), recents: competencesRecentes(f, f.date || "9999") });
  const suggFiche = () => (f.competences.length ? "" : suggHTML(suggestionsPour(ctxFiche()), "fsugg"));
  let tSugg = 0;
  const majSugg = () => { clearTimeout(tSugg); tSugg = setTimeout(() => { const el = $("#fsugg"); if (el) el.outerHTML = suggFiche() || `<div id="fsugg" hidden></div>`; }, 350); };
  const ajouterComp = (ids) => {
    f.competences = ids;
    const c = compById[ids[0]]; // première compétence : propose matière et domaine s'ils sont vides
    if (c && !f.discipline && DISCIPLINES.includes(c.discipline)) f.discipline = c.discipline;
    if (c && !f.domaine?.trim() && c.discipline === f.discipline) f.domaine = c.domaine ?? "";
    sauver(); draw();
  };
  const phaseHTML = (ph, k) => {
    const T = phaseType(ph.type), o = outilDe(ph.outil);
    const vus = CHAMPS_PHASE.filter(([c]) => ph[c]?.trim() || ouverts.has(`${k}:${c}`));
    const caches = CHAMPS_PHASE.filter((x) => !vus.includes(x));
    const seg = (champ, liste) => `<div class="seg mini">${liste.map((v) => `<button type="button" data-set="${champ}" data-k="${k}" data-v="${v}" class="${ph[champ] === v ? "on" : ""}">${v}</button>`).join("")}</div>`;
    return `<section class="fphase" style="--pc:${T?.fond ?? "#f6f4fb"};--pt:${T?.trait ?? "#c9c2e0"}">
      <header class="fphase-h">
        <span class="fphase-n">${k + 1}</span>
        <select data-ph="${k}" data-f="type" aria-label="Type de phase">${opts(PHASE_TYPES.map((x) => x.nom), ph.type ?? "", "Type de phase…")}</select>
        <input data-ph="${k}" data-f="titre" value="${esc(ph.titre ?? "")}" placeholder="Titre (facultatif)" class="fphase-titre" aria-label="Titre de la phase">
        <input data-ph="${k}" data-f="duree" value="${esc(ph.duree ?? "")}" placeholder="10 min" class="fphase-duree" aria-label="Durée de la phase">
        <span class="fphase-move"><button type="button" class="ghost small" data-up="${k}" ${k ? "" : "disabled"} aria-label="Monter la phase">↑</button><button type="button" class="ghost small" data-down="${k}" ${k < f.phases.length - 1 ? "" : "disabled"} aria-label="Descendre la phase">↓</button><button type="button" class="ghost small" data-rmph="${k}" aria-label="Supprimer la phase">×</button></span>
      </header>
      <div class="fphase-mod">${seg("modalite", MODALITES)}${seg("forme", FORMES)}</div>
      <textarea data-ph="${k}" data-f="deroulement" rows="3" placeholder="Déroulement, consignes, rôle de l'enseignant·e…">${esc(ph.deroulement ?? "")}</textarea>
      ${vus.map(([c, ico, lab, aide]) => `<label class="fphase-x fx-${c}">${ico} ${lab}<textarea data-ph="${k}" data-f="${c}" rows="2" placeholder="${aide}">${esc(ph[c] ?? "")}</textarea></label>`).join("")}
      ${o ? `<div class="fphase-outil"><a class="btn primary small" href="${o.href}" data-retour>${picto("play")} Ouvrir ${o.icone} ${esc(o.nom)}</a><button type="button" class="ghost small" data-outil="${k}">Changer</button><button type="button" class="ghost small" data-rmoutil="${k}" aria-label="Retirer l'outil">×</button></div>` : ""}
      <div class="fphase-add">${caches.map(([c, , lab]) => `<button type="button" class="ghost small" data-open="${k}:${c}">+ ${lab}</button>`).join("")}${o ? "" : `<button type="button" class="ghost small" data-outil="${k}">+ Outil à ouvrir</button>`}</div>
    </section>`;
  };
  const draw = () => {
    const tot = totalPhases(f), an = ficheAnnee(f), mat = ficheMat(f), lab = libFiche(mat);
    const ancien = ["criteresRealisation", "differenciation"].filter((c) => f[c]?.trim());
    app.innerHTML = `
      <div class="toolbar no-print"><a href="#/fiches" class="ghost btn ico-tel">${picto("arrow-left")} ${modele ? "Modèles" : "Fiches"}</a><span class="grow hint">${modele ? `${picto("star")} Modèle` : ""}</span>
        ${modele ? `<button class="primary" id="use">Utiliser ce modèle</button>` : `<button class="${faOuvert ? "primary" : "ghost fa-attire"} ico-tel" id="faOuvrir" aria-pressed="${faOuvert}" title="Assistant de fiche : critères, aides, différenciation">${picto("lightbulb")} Assistant</button>`}<span class="colle">${modele ? "" : `<button class="ghost ico-tel" id="dup">${picto("copy")} Dupliquer</button><button class="ghost ico-tel" id="mod" title="Enregistrer comme modèle">${picto("star")} Enregistrer comme modèle</button>`}<button class="ghost ico-tel" id="imp">${picto("printer")} Imprimer<span class="pc-seul"> ou PDF</span></button></span><button class="danger" id="del" title="Supprimer" aria-label="Supprimer">${picto("trash-2")}<span class="pc-seul"> Supprimer</span></button></div>
      ${!modele && an !== anneeScolaire() ? `<p class="notice no-print">Fiche de l'année ${esc(an)}. <button class="ghost small" id="reuse">${picto("recycle")} La réutiliser cette année</button> <span class="hint">(copie sans la date ni le bilan)</span></p>` : ""}
      <form class="sheet fiche no-print" id="f" autocomplete="off" style="--dc:${discCoul(f.discipline)}">
        <input class="title-input" name="titre" value="${esc(f.titre)}" aria-label="Titre de la séance" placeholder="Titre de la séance">
        <div class="grid4">
          <label>${lab.domaine}<select name="discipline">${optsDiscFiche(f.discipline, nivFiche())}</select></label>
          <label>${lab.sous}<input name="domaine" list="doms" value="${esc(f.domaine ?? "")}" placeholder="${mat ? "ex. Découvrir les nombres" : "ex. Calcul mental"}"></label>
          <label>Niveau<select name="niveau">${optsNiveau(f.niveau)}</select></label>
          ${modele ? "" : `<label>Période<select name="periode">${opts(["P1", "P2", "P3", "P4", "P5"], f.periode ?? "")}</select></label>`}
        </div>
        <datalist id="doms">${domainesPour(f.discipline, niveauxDe(f.niveau)).map((d) => `<option value="${esc(d)}">`).join("")}</datalist>
        <div class="grid4">
          <label>Séquence<input name="sequence" value="${esc(f.sequence ?? "")}" placeholder="ex. Les fractions"></label>
          <label>Séance n°<input name="numSeance" value="${esc(f.numSeance ?? "")}" inputmode="numeric"></label>
          <label>Type de séance<select name="typeSeance">${opts(TYPES_SEANCE, f.typeSeance ?? "")}</select></label>
          ${modele ? "" : `<label>Date<input type="date" name="date" value="${esc(f.date)}"></label>`}
          <label>Durée<input name="duree" value="${esc(f.duree)}"></label>
        </div>
        <div class="label-row"><span>${picto("graduation-cap")} Objectif d'apprentissage du programme (BO)</span><button type="button" class="ghost small" id="addc">+ Insérer</button></div>
        <div class="chips">${compChips(f.competences, true) || `<span class="hint">Aucun.</span>`}</div>
        ${suggFiche()}
        <label>${picto("target")} Objectif spécifique de la séance<textarea name="objectif" rows="2" placeholder="L'élève doit être capable de…">${esc(f.objectif)}</textarea></label>
        <label class="fx-criteresReussite">${picto("circle-check")} Critères de réussite<textarea name="criteresReussite" rows="2" placeholder="« J'ai réussi si… »">${esc(f.criteresReussite ?? "")}</textarea></label>
        <label>${picto("shopping-basket")} Matériel<textarea name="materiel" rows="2" placeholder="Pour l'enseignant·e, pour les élèves">${esc(f.materiel)}</textarea></label>
        <div class="label-row"><span>Déroulement${tot ? ` · <span id="tot">${minutesTxt(tot)}</span> au total` : ""}</span></div>
        <div class="fphases">${f.phases.map(phaseHTML).join("")}</div>
        <button type="button" class="ghost" id="addph">+ Ajouter une phase</button>
        <label class="fx-trace">${picto("notebook-pen")} Trace écrite<textarea name="traceEcrite" rows="3" placeholder="Ce que les élèves gardent dans le cahier : leçon, affiche, exemple…">${esc(f.traceEcrite ?? "")}</textarea></label>
        ${ancien.length ? `<div class="label-row"><span>Pour toute la séance <span class="hint">(ancienne présentation : tu peux déplacer ces textes dans les phases)</span></span></div>
          <div class="grid2">${ancien.map((c) => { const x = CHAMPS_PHASE.find(([k]) => k === c); return `<label>${x[1]} ${x[2]}<textarea name="${c}" rows="2">${esc(f[c])}</textarea></label>`; }).join("")}</div>` : ""}
        <label>Bilan / remarques<textarea name="bilan" rows="2" placeholder="Après la séance : ce qui a marché, à reprendre…">${esc(f.bilan ?? "")}</textarea></label>
      </form>
      ${faOuvert ? panneauFA() : ""}
`;
  };
  draw();
  const majTotal = () => { const n = totalPhases(f), el = $("#tot"); if (el) el.textContent = minutesTxt(n); else if (n) draw(); };
  app.oninput = (e) => {
    const t = e.target;
    if (t.dataset.ph) { f.phases[+t.dataset.ph][t.dataset.f] = t.value; if (t.dataset.f === "duree") majTotal(); }
    else if (t.name) f[t.name] = t.value;
    else return;
    sauver(); faAvant = null; majFA();
    if (["titre", "objectif", "domaine", "sequence"].includes(t.name)) majSugg();
  };
  app.onchange = (e) => {
    const t = e.target;
    if (t.dataset.f === "type" || t.name === "discipline" || t.name === "niveau") { app.oninput(e); draw(); }
  };
  app.onclick = (e) => {
    const t = e.target.closest("button, a"); if (!t) return;
    if (t.id === "faOuvrir" && panneauIA && !faOuvert) fermerPanneauIA();
    if (t.id === "faOuvrir" || t.closest(".fa-pan")) return clicFA(t);
    const ph = (k) => f.phases[+k];
    const bouge = (k, d) => { const [x] = f.phases.splice(k, 1); f.phases.splice(k + d, 0, x); sauver(); draw(); };
    if (t.dataset.retour !== undefined) { retourOutil = { cible: t.getAttribute("href"), hash: location.hash }; return; }
    if (t.dataset.set) { // modalité, oral/écrit : un clic choisit, un second clic retire
      const p = ph(t.dataset.k), v = t.dataset.v;
      p[t.dataset.set] = p[t.dataset.set] === v ? "" : v; sauver();
      $$(`[data-set="${t.dataset.set}"][data-k="${t.dataset.k}"]`).forEach((b) => b.classList.toggle("on", p[t.dataset.set] === b.dataset.v));
    }
    else if (t.dataset.open) { ouverts.add(t.dataset.open); draw(); const [k, c] = t.dataset.open.split(":"); $(`[data-ph="${k}"][data-f="${c}"]`)?.focus(); }
    else if (t.dataset.up) bouge(+t.dataset.up, -1);
    else if (t.dataset.down) bouge(+t.dataset.down, 1);
    else if (t.dataset.rmph) {
      const p = ph(t.dataset.rmph);
      if ((p.deroulement?.trim() || CHAMPS_PHASE.some(([c]) => p[c]?.trim())) && !confirm("Supprimer cette phase et son contenu ?")) return;
      f.phases.splice(+t.dataset.rmph, 1); ouverts.clear(); sauver(); draw();
    }
    else if (t.id === "addph") { f.phases.push({ type: "", titre: "", duree: "10 min", modalite: "Collectif", forme: "", deroulement: "" }); sauver(); draw(); $(`.fphase:last-child select`)?.focus(); }
    else if (t.dataset.outil) { const k = +t.dataset.outil; choisirOutil(f.discipline || "Français", (ref) => { f.phases[k].outil = ref; sauver(); draw(); }); }
    else if (t.dataset.rmoutil) { delete ph(t.dataset.rmoutil).outil; sauver(); draw(); }
    else if (t.id === "addc" || t.dataset.suggtout !== undefined) { const x = ctxFiche(); pickCompetences(f.competences, ajouterComp, { ...x, suggeres: suggestionsPour(x, 6) }); }
    else if (t.dataset.sugg) ajouterComp([...f.competences, t.dataset.sugg]);
    else if (t.dataset.rmcomp) { f.competences = f.competences.filter((x) => x !== t.dataset.rmcomp); sauver(); draw(); }
    else if (t.id === "imp") imprimerFiche(f);
    else if (t.id === "mod") { enregistrerModele(f); t.textContent = "✓ Modèle enregistré"; t.disabled = true; }
    else if (t.id === "dup") location.hash = `#/fiches/${reutiliserFiche(f, f.titre + " (copie)").id}`;
    else if (t.id === "reuse") location.hash = `#/fiches/${reutiliserFiche(f).id}`;
    else if (t.id === "use") location.hash = `#/fiches/${depuisModele(f).id}`;
    else if (t.id === "del" && confirm(modele ? "Supprimer ce modèle ?" : "Supprimer cette fiche ?")) {
      state[coll] = state[coll].filter((x) => x.id !== id); sauver();
      if (modele) fichesFiltre.vue = "modeles";
      location.hash = "#/fiches";
    }
  };
}

// Version imprimable : portrait = une carte par phase ; paysage = un tableau (une ligne par phase).
// Fiche de préparation imprimée : des blocs (en-tête, phases, trace écrite…) que la fenêtre d'impression
// répartit sur des feuilles A4 ; en paysage, les phases forment un tableau coupé entre les feuilles si besoin.
function imprimerFiche(f) {
  ouvrirImpression({
    kind: "fiche", titre: "Imprimer la fiche", nom: () => f.titre || "Fiche de préparation",
    defauts: DEF_FICHE,
    champs: [{ t: "bascules", label: "Afficher", items: [["comp", "Objectif du programme"], ["boites", "Critères et différenciation"], ["outil", "Outils BagaSchool"], ["trace", "Trace écrite"], ["bilan", "Bilan"]] }],
    feuille: (c) => ({ classe: `fp fp-${c.o}`, style: `--dc:${discCoul(f.discipline)}`, blocs: ficheBlocs(f, c) }),
  });
}
const DEF_FICHE = { comp: true, boites: true, outil: true, trace: true, bilan: true };
function ficheBlocs(f, { o, comp: avecComp = true, boites: avecBoites = true, outil: avecOutil = true, trace = true, bilan = true }) {
  normFiche(f);
  const multi = (t) => esc(String(t ?? "").trim()).replace(/\n/g, "<br>");
  const comp = avecComp ? f.competences.map((id) => compById[id]?.texte).filter(Boolean) : [];
  const tot = totalPhases(f);
  const lab = libFiche(ficheMat(f));
  const infos = [
    [lab.domaine, esc(domaineMat(f.discipline)?.nom ?? f.discipline ?? "")],
    [lab.sous, esc(f.domaine ?? "")],
    ["Objectif du programme (BO)", comp.length ? `<ul>${comp.map((c) => `<li>${esc(c)}</li>`).join("")}</ul>` : ""],
    ["Objectif spécifique", multi(f.objectif)],
    ["Critères de réussite", avecBoites ? multi(f.criteresReussite) : ""],
    ["Matériel", multi(f.materiel)],
  ].filter(([, v]) => v);
  const meta = [["" + picto("timer") + " Durée", f.duree || (tot ? minutesTxt(tot) : "")], ["" + picto("puzzle") + " Phases", f.phases.length || ""], ["" + picto("backpack") + " Niveau", f.niveau], ["" + picto("calendar") + " Date", f.date ? fmtDate(f.date) : ""], ["" + picto("folder-kanban") + " Période", f.periode]].filter(([, v]) => v);
  const tags = (ph) => [ph.duree && `${picto("timer")} ${esc(ph.duree)}`, ph.modalite && `${picto("users")} ${esc(ph.modalite)}`, ph.forme && `${ph.forme === "Oral" ? picto("message-circle") : picto("pen-line")} ${esc(ph.forme)}`].filter(Boolean).join("<span class=\"fp-dot\">·</span>");
  const boites = (ph) => CHAMPS_PHASE.filter(([c]) => avecBoites && ph[c]?.trim()).map(([c, ico, lab]) => `<div class="fp-box fp-${c}"><b>${ico} ${lab}</b><div>${multi(ph[c])}</div></div>`).join("");
  const outil = (ph) => { const x = avecOutil && outilDe(ph.outil); return x ? `<p class="fp-outil">${picto("toolbox")} Outil BagaSchool : ${x.icone} ${esc(x.nom)}</p>` : ""; };
  const couleurs = (ph) => { const T = phaseType(ph.type); return `--pc:${T?.fond ?? "#f3f1f8"};--pt:${T?.trait ?? "#9a92b8"}`; };
  const titrePh = (ph, k) => `<span class="fp-n">Phase ${k + 1}</span> ${esc(phaseNom(ph) || "")}`;
  const phases = o === "paysage"
    ? `<table class="fp-tab"><thead><tr><th>Phase</th><th>Déroulement</th><th>Critères</th><th>Différenciation</th></tr></thead><tbody>${f.phases.map((ph, k) => `<tr style="${couleurs(ph)}">
        <td class="fp-tph"><b>${titrePh(ph, k)}</b><div class="fp-tags">${tags(ph)}</div></td>
        <td>${multi(ph.deroulement)}${outil(ph)}</td>
        <td>${!avecBoites ? "" : ph.criteresReussite?.trim() ? `<b>${picto("circle-check")} Réussite</b><br>${multi(ph.criteresReussite)}` : ""}${avecBoites && ph.criteresRealisation?.trim() ? `${ph.criteresReussite?.trim() ? "<br>" : ""}<b>${picto("compass")} Réalisation</b><br>${multi(ph.criteresRealisation)}` : ""}</td>
        <td>${avecBoites ? multi(ph.differenciation) : ""}</td></tr>`).join("")}</tbody></table>`
    : f.phases.map((ph, k) => `<section class="fp-ph" style="${couleurs(ph)}"><header><h3>${titrePh(ph, k)}</h3><span class="fp-tags">${tags(ph)}</span></header>
        ${ph.deroulement?.trim() ? `<div class="fp-der">${multi(ph.deroulement)}</div>` : ""}${boites(ph)}${outil(ph)}</section>`);
  const ancien = CHAMPS_PHASE.filter(([c]) => c !== "criteresReussite" && avecBoites && f[c]?.trim()).map(([c, ico, lab]) => `<div class="fp-box fp-${c}"><b>${ico} ${lab} (toute la séance)</b><div>${multi(f[c])}</div></div>`).join("");
  return [
    `<header class="fp-head"><div class="fp-titre">${f.sequence ? `<p class="fp-seq">Séquence : ${esc(f.sequence)}${f.numSeance ? ` · séance ${esc(f.numSeance)}` : ""}${f.typeSeance ? ` · ${esc(f.typeSeance)}` : ""}</p>` : f.typeSeance ? `<p class="fp-seq">${esc(f.typeSeance)}</p>` : ""}<h1>${esc(f.titre)}</h1></div>
      <dl class="fp-meta">${meta.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl></header>`,
    infos.length ? `<table class="fp-infos"><tbody>${infos.map(([k, v]) => `<tr><th><span>${k}</span></th><td>${v}</td></tr>`).join("")}</tbody></table>` : "",
    ...(Array.isArray(phases) ? phases : [phases]),
    ancien ? `<div>${ancien}</div>` : "",
    trace && f.traceEcrite?.trim() ? `<section class="fp-trace"><h3>${picto("notebook-pen")} Trace écrite</h3><div>${multi(f.traceEcrite)}</div></section>` : "",
    bilan && f.bilan?.trim() ? `<section class="fp-bilan"><h3>Bilan</h3><div>${multi(f.bilan)}</div></section>` : "",
  ].filter(Boolean);
}

// ---------- IMPRESSION : une seule fenêtre de réglages pour tous les documents ----------
// ouvrirImpression(cfg) : sens de la page, style couleur/sobre, champs propres au document, puis Imprimer ou PDF.
// Deux familles :
//  - cfg.feuille(c) → { tete, blocs[] } : feuilles A4 construites par l'app (emploi du temps, programmation…).
//    Aperçu fidèle dans la fenêtre ; les blocs qui débordent passent à la feuille suivante, un bloc seul trop
//    grand est réduit. Imprimer = ces feuilles seules, sans marges du navigateur (donc sans date ni adresse) ;
//    PDF = fichier téléchargé directement (js/pdf.js).
//  - cfg.prepare(c) : la page à l'écran est mise en forme par le CSS d'impression (fiche, cahier journal).
//    PDF = fenêtre d'impression du navigateur, avec un nom de fichier prêt.
// Les choix sont mémorisés par type de document dans reglages.impression[kind].
// Champs : { t: "seg"|"texte"|"cases"|"bascules", k, label, options: [[v, libellé]] | items: [[k, libellé]], si?(c) }
const IMP_DEF = { fiche: { o: "portrait", s: "couleur" }, journal: { o: "portrait", s: "couleur" }, prog: { o: "paysage", s: "couleur" }, progVueAnnee: { o: "paysage", s: "couleur" }, progVuePeriode: { o: "paysage", s: "couleur" }, progVueSemaine: { o: "portrait", s: "couleur" }, edt: { o: "paysage", s: "couleur" }, edtMat: { o: "paysage", s: "couleur" }, ateliers: { o: "paysage", s: "couleur" } };
const MM = 96 / 25.4;
// v0.237 : feuilleDe(() => imprimerEdt()) rend la feuille qu'une impression construirait, avec les réglages enregistrés
// de la prof, sans ouvrir la fenêtre (dossier d'inspection : plusieurs documents dans un seul).
let captureImp = null;
function feuilleDe(lancer, force = {}) {
  let x = null; captureImp = (v) => { x = v; };
  try { lancer(); } catch { /* document impossible à construire : il est laissé de côté */ } finally { captureImp = null; }
  if (!x?.cfg.feuille) return null;
  Object.assign(x.c, force);
  try { return { feuille: x.cfg.feuille(x.c), c: x.c }; } catch { return null; }
}
function ouvrirImpression(cfg) {
  const r = (state.reglages.impression ??= {});
  const c = { ...IMP_DEF[cfg.kind], ...(pref("encre") === "nb" ? { s: "sobre" } : {}), ...cfg.defauts, ...r[cfg.kind], ...cfg.force };
  if (captureImp) { captureImp({ cfg, c }); return; }
  const feuilles = !!cfg.feuille;
  const seg = (k, liste) => `<div class="seg wrap imp-seg" data-g="${k}">${liste.map(([v, l]) => `<button type="button" data-v="${esc(v)}" class="${String(c[k]) === String(v) ? "on" : ""}">${l}</button>`).join("")}</div>`;
  const champ = (f) => {
    if (f.si && !f.si(c)) return "";
    const tete = `<span class="field-label">${f.label}</span>`;
    if (f.t === "seg") return `<div class="field">${tete}${seg(f.k, f.options)}</div>`;
    if (f.t === "texte") return `<label class="field imp-txt">${tete}<input data-t="${f.k}" value="${esc(c[f.k] ?? "")}" placeholder="${esc(f.placeholder ?? "")}"></label>`;
    if (f.t === "date") return `<label class="field imp-txt">${tete}<input type="date" data-t="${f.k}" value="${esc(c[f.k] ?? "")}"></label>`;
    if (f.t === "cases") return `<div class="field">${tete}<div class="days-pick imp-cases">${f.options.map(([v, l]) => `<label><input type="checkbox" data-c="${f.k}" value="${esc(v)}" ${(c[f.k] ?? []).includes(v) ? "checked" : ""}> ${l}</label>`).join("")}</div></div>`;
    if (f.t === "bascules") return `<div class="field">${tete}<div class="imp-bascules">${f.items.filter((x) => !x[2] || x[2](c)).map(([k, l]) => `<label class="check"><input type="checkbox" data-b="${k}" ${c[k] ? "checked" : ""}> ${l}</label>`).join("")}</div></div>`;
    return "";
  };
  const options = () => `${(cfg.champs ?? []).map(champ).join("")}
    ${cfg.sens === false ? "" : `<div class="field"><span class="field-label">Sens de la page</span>${seg("o", [["portrait", `<i class="imp-page"></i>Portrait`], ["paysage", `<i class="imp-page large"></i>Paysage`]])}</div>`}
    <div class="field"><span class="field-label">Style</span>${seg("s", [["couleur", picto("palette") + " En couleurs"], ["sobre", picto("circle") + " Sobre, moins d'encre"]])}</div>`;
  const aide = feuilles
    ? `« PDF » enregistre directement un fichier. « Imprimer » ouvre la fenêtre de ton navigateur.`
    : `« PDF » ouvre la fenêtre d'impression : choisis « Enregistrer au format PDF » comme destination. Si les couleurs manquent, coche « Graphiques d'arrière-plan ».`;
  openModal(`<h2>${picto("printer")} ${esc(cfg.titre ?? "Imprimer")}</h2>
    <div class="${feuilles ? "imp-dlg" : ""}">
      <div class="imp-opts">${options()}</div>
      ${feuilles ? `<div class="imp-apercu" aria-label="Aperçu"></div>` : ""}
    </div>
    <p class="hint">${aide}</p>
    <div class="actions"><span class="hint imp-etat" aria-live="polite"></span><button data-close class="ghost">Annuler</button>
      <span class="colle"><button class="ghost" id="impPdf">${picto("download")} PDF</button><button class="primary" id="go">${picto("printer")} Imprimer</button></span></div>`, (m) => {
    if (feuilles) m.classList.add("modal-large");
    const ap = $(".imp-apercu", m);
    const dessiner = () => { if (ap) composerFeuilles(ap, cfg.feuille(c), c); };
    const changer = (k) => { if ((cfg.champs ?? []).some((f) => f.si || f.items?.some((x) => x[2]))) { $(".imp-opts", m).innerHTML = options(); } dessiner(); };
    m.onclick = async (e) => {
      const b = e.target.closest("[data-v]");
      if (b) { const k = b.parentNode.dataset.g; c[k] = b.dataset.v; $$("button", b.parentNode).forEach((x) => x.classList.toggle("on", x === b)); return changer(k); }
      const go = e.target.closest("#go"), pdf = e.target.closest("#impPdf");
      if (!go && !pdf) return;
      r[cfg.kind] = Object.fromEntries(Object.entries(c).filter(([k]) => !(cfg.force && k in cfg.force) && k !== "p")); save("reglages");
      const nom = cfg.nom?.(c) ?? document.title;
      if (feuilles && pdf) {
        const etat = $(".imp-etat", m), btns = $$("#go, #impPdf", m); btns.forEach((x) => (x.disabled = true));
        try { await (await import("./pdf.js")).pagesEnPDF($$(".page", ap), nom, (i, n) => { etat.textContent = n > 1 ? `Création du PDF… page ${i + 1}/${n}` : "Création du PDF…"; }); closeModal(true); }
        catch (err) { etat.textContent = `PDF impossible : ${err.message || err}`; btns.forEach((x) => (x.disabled = false)); }
        return;
      }
      if (feuilles) { const pages = $$(".page", ap).map((p) => p.cloneNode(true)); closeModal(true); return imprimerFeuilles(pages, c, nom); }
      closeModal(true);
      if (pdf && !state.reglages._astucePdf) return astucePdf(() => lancerImpression(c, cfg.prepare, nom));
      lancerImpression(c, cfg.prepare, pdf ? nom : null);
    };
    m.oninput = (e) => {
      const t = e.target;
      if (t.dataset.t) c[t.dataset.t] = t.value;
      else if (t.dataset.b) c[t.dataset.b] = t.checked;
      else if (t.dataset.c) c[t.dataset.c] = $$(`[data-c="${t.dataset.c}"]:checked`, m).map((x) => x.value);
      else return;
      if (t.dataset.t) dessiner(); else changer(t.dataset.b || t.dataset.c);
    };
    dessiner();
  });
}
// Remplit l'aperçu : une feuille A4 (.page) par groupe de blocs qui tient, mise à l'échelle de la fenêtre.
// Un bloc trop long pour le reste de la feuille est coupé s'il le peut : lignes d'un tableau (l'en-tête est
// répété, le pied de tableau reste à la fin) ou enfants d'un élément .ep-coupe ; la suite porte la classe ep-suite.
// Un bloc .ep-saut commence toujours une nouvelle feuille (ex. une fiche par élève).
// Un bloc .ep-entier n'est jamais coupé (ex. l'emploi du temps sur une feuille) : seule la taille du texte baisse.
function composerFeuilles(ap, { tete = "", blocs = [], classe = "", style = "" }, c) {
  const pays = c.o === "paysage", pw = (pays ? 297 : 210) * MM;
  ap.innerHTML = "";
  const s = Math.min(0.62, (ap.clientWidth - 6) / pw) || 0.4;
  ap.style.setProperty("--s", s);
  const nouvelle = () => {
    const w = document.createElement("div"); w.className = `page-wrap${pays ? " paysage" : ""}`;
    w.innerHTML = `<div class="page ep ep-${c.s}${pays ? " paysage" : ""} ${classe}" style="${style}">${tete ? `<header class="ep-tete">${tete}</header>` : ""}<div class="ep-corps"></div></div>`;
    ap.append(w); return $(".ep-corps", w);
  };
  const deborde = (el) => el.scrollHeight > el.clientHeight + 1;
  const trop = (el) => deborde(el) || el.scrollWidth > el.clientWidth + 1;
  const zone = (b) => { const z = b.matches("table, .ep-coupe") ? b : b.querySelector("table, .ep-coupe"); return z?.tagName === "TABLE" ? z.tBodies[0] : z; };
  let corps = nouvelle();
  for (const h of blocs) {
    if (!h) continue;
    corps.insertAdjacentHTML("beforeend", h);
    let b = corps.lastElementChild; if (!b) continue;
    if (b.classList.contains("ep-saut") && corps.children.length > 1) { corps = nouvelle(); corps.append(b); }
    for (let garde = 0; deborde(corps) && garde < 200; garde++) {
      const z = b.classList.contains("ep-entier") ? null : zone(b), seul = corps.children.length === 1;
      if (!z || z.children.length < 2) { if (seul) break; corps = nouvelle(); corps.append(b); continue; }
      const suite = b.cloneNode(true), zs = zone(suite);
      zs.replaceChildren();
      while (deborde(corps) && z.children.length > 1) zs.prepend(z.lastElementChild);
      // Moins de deux lignes gardées sous d'autres blocs : tout le bloc passe à la feuille suivante.
      if (!seul && (z.children.length < 2 || deborde(corps))) { z.append(...zs.children); corps = nouvelle(); corps.append(b); continue; }
      if (!zs.children.length) break;
      if (z.tagName === "TBODY") z.parentNode.deleteTFoot();
      if (zs.tagName === "OL") zs.start = (z.start || 1) + z.children.length; // la numérotation continue
      suite.classList.add("ep-suite");
      corps = nouvelle(); corps.append(suite); b = suite;
    }
  }
  // Un bloc seul trop grand (ou trop large) : on réduit le texte de sa feuille (jusqu'à 55 %).
  for (const el of $$(".ep-corps", ap)) for (let f = 1; trop(el) && f > 0.56; ) { f -= 0.05; el.parentNode.style.setProperty("--fs", f.toFixed(2)); }
  const coupe = $$(".ep-corps", ap).some(trop);
  const n = ap.children.length;
  if (n > 1) $$(".page", ap).forEach((p, i) => p.insertAdjacentHTML("beforeend", `<span class="ep-num">${i + 1} / ${n}</span>`));
  ap.insertAdjacentHTML("beforeend", `<p class="hint center">${n > 1 ? `${n} pages` : "1 page"}${coupe ? " · trop de contenu : une partie sera coupée, retire des éléments ou passe en paysage." : ""}</p>`);
}
// Documents ordinaires (Mes élèves, devoirs, APC…) : titre et sous-titre modifiables (non mémorisés, ils
// dépendent de l'élève ou du jour), contenu en blocs. cfg : { kind, titre (de la fenêtre), doc, sous, champs,
// defauts, force, blocs(c) → [html], classe, style }
function imprimerDocument(cfg) {
  ouvrirImpression({
    kind: cfg.kind, titre: cfg.titre, defauts: cfg.defauts, sens: cfg.sens,
    force: { titre: cfg.doc ?? "", sous: cfg.sous ?? "", ...cfg.force },
    nom: (c) => [c.titre, c.sous].filter(Boolean).join(" - "),
    champs: [{ t: "texte", k: "titre", label: "Titre" }, { t: "texte", k: "sous", label: "Sous-titre" }, ...(cfg.champs ?? []).filter(Boolean)],
    feuille: (c) => ({ classe: `ep-doc ${cfg.classe ?? ""}`, style: cfg.style ?? "", tete: c.titre || c.sous ? `<h1>${esc(c.titre)}</h1>${c.sous ? `<p>${esc(c.sous)}</p>` : ""}` : "", blocs: cfg.blocs(c).filter(Boolean) }),
  });
}
// Bouton commun : <button data-imprimer="suivi" data-arg="…">, la fonction est dans IMPRESSIONS (plus bas).
const boutonImprimer = (quoi, arg = "", label = `Imprimer<span class="pc-seul"> ou PDF</span>`) => `<button type="button" class="ghost no-print" data-imprimer="${quoi}" data-arg="${esc(arg)}">${picto("printer")} ${label}</button>`.replace('class="ghost no-print"', 'class="ghost no-print ico-tel"');
document.addEventListener("click", (e) => { const b = e.target.closest("[data-imprimer]"); if (b) IMPRESSIONS[b.dataset.imprimer]?.(b.dataset.arg); });
const IMPRESSIONS = {
  suivi: (d) => imprimerSuivi(d),
  bilanEleve: (id) => imprimerBilanEleve(id),
  ficheEleve: (id) => imprimerFicheEleve(id),
  comportement: (id) => imprimerComportement(id),
  appelBilan: (ym) => imprimerAppelBilan(ym),
  apcListe: () => imprimerApcListe(),
  apc: (id) => imprimerApc(id),
  eval: (arg) => imprimerEval(arg),
  devoirs: (lundi) => imprimerDevoirs(lundi),
  bilanClasse: () => imprimerBilanClasse(),
};
// Petits morceaux communs aux documents imprimés
const epSection = (titre, corps, cls = "") => `<section class="ep-sec ${cls}">${titre ? `<h2>${titre}</h2>` : ""}${corps}</section>`;
const epCode = (code) => (code ? `<span class="ep-code r-${code}">${code}</span>` : "");
const epLegendeCodes = () => `<p class="ep-leg">${CODES.slice(1).map((x) => `${epCode(x.code)} ${x.label}`).join(" &nbsp; ")}</p>`;
const epSignature = (qui = "Signature des parents") => `<div class="ep-sign"><span>${qui}</span></div>`;
const nomClasseImp = () => (state.reglages.classes?.length > 1 ? classeActive().nom : "") || niveauxClasse().join("-");
const aujourdhuiTxt = () => new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
function imprimerFeuilles(pages, c, nom) {
  const box = document.createElement("div"); box.id = "impFeuilles";
  pages.forEach((p) => box.append(p));
  document.body.append(box);
  const st = document.createElement("style");
  // sans marge : le navigateur n'ajoute ni date ni adresse ; pages nommées : un document qui mélange portrait et
  // paysage (« Imprimer ma semaine ») garde le bon sens pour chaque feuille
  st.textContent = `@page{size:A4 ${c.o === "paysage" ? "landscape" : "portrait"};margin:0}@page fpay{size:A4 landscape;margin:0}@page fpor{size:A4 portrait;margin:0}#impFeuilles .page.paysage{page:fpay}#impFeuilles .page:not(.paysage){page:fpor}`;
  document.head.append(st);
  document.body.classList.add("imp-feuilles");
  const titre = document.title; if (nom) document.title = nom;
  const fin = () => { window.removeEventListener("afterprint", fin); st.remove(); box.remove(); document.body.classList.remove("imp-feuilles"); document.title = titre; };
  window.addEventListener("afterprint", fin);
  setTimeout(() => window.print(), 60);
}
function lancerImpression(c, prepare, nom = null) {
  const st = document.createElement("style");
  st.textContent = `@page{size:A4 ${c.o === "paysage" ? "landscape" : "portrait"};margin:9mm}`;
  document.head.append(st);
  const cls = ["imp", `imp-${c.o}`, `imp-${c.s}`];
  document.body.classList.add(...cls);
  const titre = document.title; if (nom) document.title = nom; // nom proposé pour le fichier PDF
  const fin = prepare?.(c);
  const nettoyer = () => { window.removeEventListener("afterprint", nettoyer); st.remove(); document.body.classList.remove(...cls); document.title = titre; fin?.(); };
  window.addEventListener("afterprint", nettoyer);
  setTimeout(() => window.print(), 60); // laisse la modale se fermer avant l'aperçu
}
// PDF par la fenêtre du navigateur : la première fois, on explique où choisir « Enregistrer au format PDF ».
function astucePdf(suite) {
  openModal(`<h2>${picto("download")} Enregistrer en PDF</h2>
    <p>La fenêtre d'impression va s'ouvrir. Dans <b>Destination</b> (ou Imprimante), choisis <b>« Enregistrer au format PDF »</b>, puis <b>Enregistrer</b>.</p>
    <p class="hint">Ton navigateur s'en souviendra pour la prochaine fois.</p>
    <div class="actions"><button data-close class="ghost">Annuler</button><button class="primary" id="ok">J'ai compris</button></div>`, (m) => {
    $("#ok", m).onclick = () => { state.reglages._astucePdf = true; save("reglages"); closeModal(true); suite(); };
  });
}
// Boutons « PDF » à côté des impressions simples (data-pdf="nom du fichier") : même principe.
function pdfNavigateur(nom) {
  const go = () => { const t = document.title; document.title = nom || t; const fin = () => { document.title = t; window.removeEventListener("afterprint", fin); }; window.addEventListener("afterprint", fin); setTimeout(() => window.print(), 60); };
  state.reglages._astucePdf ? go() : astucePdf(go);
}
document.addEventListener("click", (e) => { const b = e.target.closest("[data-pdf]"); if (b) pdfNavigateur(b.dataset.pdf); });

// ---------- ÉVALUATIONS ----------
const CODES = [
  { code: "", label: "—" },
  { code: "NA", label: "Non atteint" },
  { code: "PA", label: "Partiellement atteint" },
  { code: "A", label: "Atteint" },
  { code: "D", label: "Dépassé" },
];
let filtreEvals = "";
let evalJusteCree = null;
function viewEvals() {
  const discs = [...new Set(state.evaluations.map((e) => e.discipline || "Autre"))].sort((a, b) => DISCIPLINES.indexOf(a) - DISCIPLINES.indexOf(b));
  if (filtreEvals && !discs.includes(filtreEvals)) filtreEvals = "";
  const vus = state.evaluations.filter((e) => !filtreEvals || (e.discipline || "Autre") === filtreEvals);
  const parD = {};
  for (const ev of [...vus].sort((a, b) => (b.date || "9999").localeCompare(a.date || "9999"))) (parD[ev.discipline || "Autre"] ??= []).push(ev);
  const saisie = (ev) => { const tot = ev.items.length * elevesClasse().length; if (!tot) return ""; let n = 0; for (const el of elevesClasse()) for (let k = 0; k < ev.items.length; k++) if (ev.resultats[el.id]?.[k]) n++; return n === tot ? " · " + picto("circle-check") + " résultats saisis" : n ? ` · résultats ${Math.round((n / tot) * 100)} %` : " · résultats à saisir"; };
  app.innerHTML = `
    <div class="toolbar"><button class="primary" id="add">+ Nouvelle évaluation</button></div>
    ${discs.length > 1 ? `<div class="seg wrap ev-filtres"><button data-fd="" class="${!filtreEvals ? "on" : ""}">Toutes (${state.evaluations.length})</button>${discs.map((d) => `<button data-fd="${esc(d)}" class="${filtreEvals === d ? "on" : ""}">${esc(d)} (${state.evaluations.filter((e) => (e.discipline || "Autre") === d).length})</button>`).join("")}</div>` : ""}
    ${Object.entries(parD).sort((a, b) => DISCIPLINES.indexOf(a[0]) - DISCIPLINES.indexOf(b[0])).map(([d, evs]) => `<h3 class="ev-groupe">${esc(d)}</h3>
    <div class="list">${evs.map((ev) => `
      <a class="item" href="#/evaluations/${ev.id}"><strong>${esc(ev.titre)}</strong>
      <span class="hint">${ev.niveau ? esc(ev.niveau) + " · " : ""}${ev.date ? fmtDate(ev.date) + " · " : ""}${ev.items.length} compétence(s)${saisie(ev)}</span></a>`).join("")}</div>`).join("") || vide(ico("evaluations"), "Pas encore d'évaluation. Choisis les compétences évaluées, puis saisis les résultats de chaque élève.")}`;
  $("#add").onclick = () => { location.hash = `#/evaluations/${newEval().id}`; };
  app.onclick = (e) => { const t = e.target.closest("[data-fd]"); if (t) { filtreEvals = t.dataset.fd; viewEvals(); } };
}
function newEval() {
  const ev = { id: uid(), titre: "Nouvelle évaluation", discipline: filtreEvals && DISCIPLINES.includes(filtreEvals) ? filtreEvals : "Français", niveau: "", date: isoLocal(new Date()), consigne: "", items: [], resultats: {} };
  state.evaluations.unshift(ev); save("evaluations"); evalJusteCree = ev.id; return ev;
}
// Les résultats sont indexés par position d'item : après un changement de la liste, on les déplace.
function reindexer(ev, anciens) {
  const pos = new Map(ev.items.map((it, i) => [it, i]));
  for (const [el, r] of Object.entries(ev.resultats)) {
    const n = {};
    anciens.forEach((it, i) => { if (r[i] && pos.has(it)) n[pos.get(it)] = r[i]; });
    ev.resultats[el] = n;
  }
}
let pinceau = ""; // "" = faire défiler ; sinon code posé à chaque touche
function viewEval(id, tab = "prep") {
  const ev = state.evaluations.find((x) => x.id === id);
  if (!ev) return notFound();
  setTitle("Évaluation");
  if (ev.items.length && elevesClasse().length && evalJusteCree !== id && tab === "prep" && !viewEval._vu?.has(id)) tab = "res";
  (viewEval._vu ??= new Set()).add(id);
  const draw = () => {
    const eleves = elevesClasse();
    const sx = $(".scroll-x", app)?.scrollLeft ?? 0;
    app.innerHTML = `
      <div class="toolbar no-print"><a href="#/evaluations" class="ghost btn ico-tel">${picto("arrow-left")} Évaluations</a>
        <div class="tabs grow"><button class="${tab === "prep" ? "on" : ""}" data-tab="prep">1. Compétences</button><button class="${tab === "res" ? "on" : ""}" data-tab="res">2. Saisir les résultats</button></div>
        ${ev.docs?.sujet || ev.docs?.corrige ? `<span class="colle">${ev.docs.sujet ? `<a class="btn ghost ico-tel" href="#/rediger/${esc(ev.docs.sujet)}" title="Ouvrir le sujet à imprimer">${picto("file-text")} Sujet</a>` : ""}${ev.docs.corrige ? `<a class="btn ghost ico-tel" href="#/rediger/${esc(ev.docs.corrige)}" title="Ouvrir le corrigé">${picto("key-round")} Corrigé</a>` : ""}</span>` : ""}
        ${boutonImprimer("eval", `${ev.id}:${tab}`)}<button class="danger" id="del" title="Supprimer" aria-label="Supprimer">${picto("trash-2")}<span class="pc-seul"> Supprimer</span></button></div>
      ${tab === "prep" ? `
      <form class="sheet" id="f">
        <input class="title-input" name="titre" value="${esc(ev.titre)}" aria-label="Titre">
        <div class="grid4">
          <label>Discipline<select name="discipline">${optsDisc(ev.discipline)}</select></label>
          <label>Niveau<input name="niveau" value="${esc(ev.niveau)}"></label>
          <label>Date<input type="date" name="date" value="${esc(ev.date)}"></label>
        </div>
        <p class="print-only">Prénom : ............................................ &nbsp; Date : ...................</p>
        <label class="no-print">Consigne générale<textarea name="consigne" rows="2">${esc(ev.consigne)}</textarea></label>
        <p class="print-only">${esc(ev.consigne)}</p>
        <div class="label-row"><span>Compétences évaluées (une ou plusieurs)</span>
          <span class="no-print"><button type="button" class="ghost small" id="addc">+ Choisir dans les programmes</button>
          <button type="button" class="ghost small" id="addl">+ Écrire une compétence</button></span></div>
        <table class="items"><thead><tr><th>Compétence</th>${CODES.slice(1).map((c) => `<th class="code" title="${c.label}">${c.code}</th>`).join("")}<th class="no-print"></th></tr></thead>
        <tbody>${ev.items.map((it, k) => `<tr>
          <td>${it.compId ? `<span>${esc(compById[it.compId]?.texte ?? "(compétence inconnue)")}</span>` : `<input data-it="${k}" value="${esc(it.texte)}" placeholder="Intitulé de la compétence"><input class="no-print dom-input" data-dom="${k}" value="${esc(it.domaine ?? "")}" list="domList" placeholder="Domaine (pour les graphiques), ex. Lecture">`}</td>
          ${CODES.slice(1).map(() => `<td class="code box"></td>`).join("")}
          <td class="no-print"><button type="button" class="ghost small" data-rmit="${k}" aria-label="Retirer">×</button></td></tr>`).join("")
          || `<tr><td colspan="6" class="hint">Ajoute une ou plusieurs compétences : elles sont insérées telles qu'écrites dans le référentiel.</td></tr>`}</tbody></table>
        <p class="hint">${CODES.slice(1).map((c) => `${c.code} = ${c.label}`).join(" · ")}</p>
        ${ev.items.length && eleves.length ? `<div class="row no-print"><button type="button" class="primary" data-tab="res">Saisir les résultats →</button></div>` : ""}
        <datalist id="domList">${domainesConnus(ev.discipline).map((d) => `<option value="${esc(d)}">`).join("")}</datalist>
      </form>` : `
      <div class="sheet">
        <h2>${esc(ev.titre)} <span class="hint">${esc(ev.discipline)}${ev.date ? " · " + fmtDate(ev.date) : ""}</span></h2>
        ${eleves.length && ev.items.length && nbEnBesoin(ev) ? `<div class="banner-soft gb-banniere no-print">${picto("users")}<span>${nbEnBesoin(ev)} élève${nbEnBesoin(ev) > 1 ? "s n'ont" : " n'a"} pas atteint au moins une compétence.</span><button type="button" class="primary small" id="gbOuvrir">${picto("sparkles")} Proposer des groupes de besoin</button></div>` : ""}
        ${!eleves.length ? `<p class="hint">Ajoute d'abord tes élèves dans <a href="#/classe">Mes élèves</a>.</p>` :
        !ev.items.length ? `<p class="hint">Ajoute des compétences dans l'onglet 1.</p>` : `
        <div class="pinceau no-print"><span>À chaque touche :</span><div class="seg">
          <button data-p="" class="${!pinceau ? "on" : ""}" title="Chaque touche fait défiler — NA PA A D">${picto("rotate-cw")} Défiler</button>
          ${CODES.slice(1).map((c) => `<button data-p="${c.code}" class="r-${c.code} ${pinceau === c.code ? "on" : ""}" title="${c.label}">${c.code}</button>`).join("")}
          <button data-p="x" class="${pinceau === "x" ? "on" : ""}" title="Effacer">Effacer</button></div></div>
        <p class="hint no-print">${pinceau ? `Touche une case pour mettre <b>${pinceau === "x" ? "rien" : pinceau}</b>. Touche le titre d'une compétence pour le mettre à tous les élèves qui n'ont encore rien, ou un prénom pour toute sa ligne.` : `Touche une case : — → NA → PA → A → D.${aide("Choisis un code ci-dessus pour le poser d'un coup sur plusieurs cases.", "Saisir plus vite")}`}</p>
        <div class="scroll-x"><table class="results"><thead><tr><th>Élève</th>${ev.items.map((it, k) => `<th class="res-h"><button data-col="${k}" title="${esc(itemText(it))}"><b>${k + 1}</b><span>${esc(itemText(it))}</span></button></th>`).join("")}<th>Acquis</th></tr></thead>
        <tbody>${eleves.map((el) => { const r = ev.resultats[el.id] ?? {}; const n = ev.items.filter((_, k) => r[k]).length, ok = ev.items.filter((_, k) => ACQUIS(r[k])).length;
          return `<tr><th><button class="res-nom" data-row="${el.id}">${esc(el.prenom)}</button></th>${ev.items.map((_, k) => { const v = r[k] ?? "";
          return `<td><button class="res r-${v || "x"}" data-r="${el.id}:${k}">${v || "—"}</button></td>`; }).join("")}<td class="suivi-tot">${n ? `${ok}/${n}` : ""}</td></tr>`; }).join("")}</tbody>
        <tfoot><tr><th>Atteint ou +</th>${ev.items.map((_, k) => {
          const n = eleves.filter((el) => ACQUIS(ev.resultats[el.id]?.[k])).length;
          return `<td>${n}/${eleves.length}</td>`;
        }).join("")}<td></td></tr></tfoot></table></div>
        <ol class="legend">${ev.items.map((it) => `<li>${esc(itemText(it))}</li>`).join("")}</ol>`}
      </div>`}`;
    const sc = $(".scroll-x", app); if (sc) sc.scrollLeft = sx;
  };
  const choisir = () => {
    if (DISCIPLINES.includes(ev.discipline) && ALL_COMP.some((c) => c.discipline === ev.discipline)) pickCompetences.disc = ev.discipline;
    if (ev.niveau && ALL_COMP.some((c) => c.niveau === ev.niveau)) pickCompetences.niveau = ev.niveau;
    pickCompetences(ev.items.filter((i) => i.compId).map((i) => i.compId), (ids) => {
      const anciens = [...ev.items];
      const keep = ev.items.filter((i) => !i.compId || ids.includes(i.compId));
      const have = new Set(keep.map((i) => i.compId));
      ev.items = [...keep, ...ids.filter((x) => !have.has(x)).map((compId) => ({ compId, texte: "" }))];
      reindexer(ev, anciens);
      save("evaluations"); draw();
    });
  };
  draw();
  if (evalJusteCree === id) { evalJusteCree = null; if (!ev.items.length) setTimeout(choisir, 0); }
  app.oninput = (e) => {
    const t = e.target;
    if (t.dataset.it) ev.items[+t.dataset.it].texte = t.value;
    else if (t.dataset.dom) ev.items[+t.dataset.dom].domaine = t.value;
    else if (t.name) ev[t.name] = t.value;
    save("evaluations");
  };
  app.onchange = app.oninput;
  const poser = (el, k, v) => { const r = (ev.resultats[el] ??= {}); if (v) r[k] = v; else delete r[k]; };
  app.onclick = (e) => {
    const t = e.target.closest("button"); if (!t) return;
    const code = pinceau === "x" ? "" : pinceau;
    if (t.dataset.tab) { tab = t.dataset.tab; draw(); }
    else if (t.id === "gbOuvrir") groupesBesoin(ev);
    else if (t.dataset.p != null) { pinceau = t.dataset.p; draw(); }
    else if (t.id === "addc") choisir();
    else if (t.id === "addl") { ev.items.push({ compId: null, texte: "" }); save("evaluations"); draw(); }
    else if (t.dataset.rmit) {
      const anciens = [...ev.items]; ev.items.splice(+t.dataset.rmit, 1); reindexer(ev, anciens);
      save("evaluations"); draw();
    }
    else if (t.dataset.r) {
      const [el, k] = t.dataset.r.split(":");
      const cur = ev.resultats[el]?.[k] ?? "";
      poser(el, k, pinceau ? code : CODES[(CODES.findIndex((c) => c.code === cur) + 1) % CODES.length].code);
      save("evaluations"); draw();
    }
    else if (t.dataset.col && pinceau) { const k = t.dataset.col; for (const el of elevesClasse()) if (!code || !ev.resultats[el.id]?.[k]) poser(el.id, k, code); save("evaluations"); draw(); }
    else if (t.dataset.row && pinceau) { ev.items.forEach((_, k) => poser(t.dataset.row, k, code)); save("evaluations"); draw(); }
    else if (t.id === "del" && confirm("Supprimer cette évaluation ?")) { state.evaluations = state.evaluations.filter((x) => x.id !== id); save("evaluations"); location.hash = "#/evaluations"; }
  };
}
const domaineItem = (it) => (it.compId ? compById[it.compId]?.domaine : it.domaine?.trim()) || "Non classé";
const itemText = (it) => (it.compId ? compById[it.compId]?.texte ?? "(compétence inconnue)" : it.texte || "(item sans titre)");

// ---------- CLASSE ----------
function viewClasse() {
  const cl = classeActive(), liste = classes(), plusieurs = liste.length > 1;
  const nb = (c) => state.eleves.filter((e) => classeDe(e) === c.id).length;
  const els = elevesClasse();
  app.innerHTML = `
    <div class="classes-bar">
      ${plusieurs ? `<div class="seg" role="tablist" aria-label="Mes classes">${liste.map((c) => `<button type="button" role="tab" data-classe="${c.id}" class="${c.id === cl.id ? "on" : ""}" aria-selected="${c.id === cl.id}">${esc(c.nom)} <span class="cl-n">${nb(c)}</span></button>`).join("")}</div>` : `<b class="cl-nom">${picto("users")} ${esc(cl.nom)}</b>`}
      ${els.length ? `<button type="button" class="bc-ouvrir" id="clBilan" title="Bilan de la classe : avance ou retard, acquis, élèves à suivre">${picto("chart-pie")} Bilan de la classe</button>` : ""}
      <span class="grow"></span>
      <span class="colle"><button type="button" class="ghost small" id="clRen" title="Renommer la classe" aria-label="Renommer la classe">${picto("pencil")}<span class="lbl">Renommer</span></button>
      ${plusieurs ? `<button type="button" class="ghost small" id="clDel" title="Supprimer la classe" aria-label="Supprimer la classe">${picto("trash-2")}<span class="lbl">Supprimer</span></button>` : ""}
      <button type="button" class="ghost small" id="clAdd" title="Ajouter une classe" aria-label="Ajouter une classe">${picto("plus")}<span class="lbl">Ajouter une classe</span></button></span>
    </div>
    <div class="profil-ligne"><span class="pf-resume">${picto("school")} ${resumeProfil()}${aide(`<p>Niveaux, jours de classe et zone de vacances : l'app n'affiche que les outils et programmes de tes niveaux, et calcule périodes et vacances avec ta zone.</p>${plusieurs ? "<p>Ces réglages valent pour toutes tes classes.</p>" : ""}`)}</span>
      <span class="colle"><button type="button" class="ghost small" id="pfEdit" title="Modifier niveaux, jours et zone" aria-label="Modifier niveaux, jours et zone">${picto("sliders-horizontal")}<span class="lbl">Modifier</span></button><a class="btn ghost small" href="#/calendrier" title="Calendrier scolaire" aria-label="Calendrier scolaire">${picto("calendar-days")}<span class="lbl">Calendrier</span></a></span></div>
    <p class="intro garder">Prénoms seulement, évite les noms de famille. La liste reste sur cet appareil.</p>
    <div class="barre" role="search">${els.length ? `<input type="search" id="clCherche" placeholder="Rechercher un élève" aria-label="Rechercher un élève" autocomplete="off">` : ""}<button type="button" class="primary" id="clAjout">${picto("plus")} Ajouter</button></div>
    <ul class="pupils">${els.map((e) => `<li data-nom="${esc(e.prenom.toLowerCase())}"><input data-el="${e.id}" value="${esc(e.prenom)}" aria-label="Prénom">
      ${plusieurs ? `<select data-dep="${e.id}" aria-label="Changer de classe" title="Changer de classe"><option value="">Déplacer</option>${liste.filter((c) => c.id !== cl.id).map((c) => `<option value="${c.id}">Vers ${esc(c.nom)}</option>`).join("")}</select>` : ""}
      <a class="btn ghost small ico-tel" href="#/classe/${e.id}" title="Suivi de ${esc(e.prenom)}">${picto("chart-column")} Suivi</a>
      <button type="button" class="ghost small pupil-rm" data-rm="${e.id}" aria-label="Retirer ${esc(e.prenom)}" title="Retirer">${picto("x")}</button></li>`).join("")}</ul>
    <p class="hint" id="clVide" hidden>Aucun élève ne correspond.</p>
    ${els.length ? `<p class="hint">${els.length} élève${els.length > 1 ? "s" : ""}</p>` : vide(ico("sec-eleves"), "Ajoute les prénoms de tes élèves avec le bouton Ajouter. Ils servent à l'appel, au tirage au sort et aux évaluations.")}`;
  const ajouter = () => openModal(`<form id="fe"><h2>Ajouter des élèves${plusieurs ? ` à ${esc(cl.nom)}` : ""}</h2>
    <label>Prénoms, un par ligne<textarea name="noms" rows="6" required placeholder="Léa&#10;Noah&#10;Inès"></textarea></label>
    <p class="hint">Prénoms seulement. Tu peux coller une liste entière.</p>
    <div class="actions"><span class="grow"></span><button type="button" class="ghost" data-close>Annuler</button><button class="primary">Ajouter</button></div></form>`, (m) => {
    $("#fe", m).onsubmit = (e) => {
      e.preventDefault();
      const noms = e.target.noms.value.split(/\n|,/).map((s) => s.trim()).filter(Boolean);
      if (!noms.length) return;
      // La classe implicite n'est notée sur l'élève que si une liste de classes existe.
      const classe = state.reglages.classes?.length ? cl.id : undefined;
      state.eleves.push(...noms.map((prenom) => ({ id: uid(), prenom, ...(classe ? { classe } : {}) }))); save("eleves"); closeModal(true); viewClasse();
    };
  });
  const filtrer = () => {
    const q = $("#clCherche")?.value.trim().toLowerCase() ?? "";
    let n = 0;
    for (const li of $$(".pupils li")) { const ok = !q || li.dataset.nom.includes(q); li.hidden = !ok; n += ok; }
    $("#clVide").hidden = !q || n > 0;
  };
  app.oninput = (e) => {
    if (e.target.id === "clCherche") return filtrer();
    const el = state.eleves.find((x) => x.id === e.target.dataset.el);
    if (el) { el.prenom = e.target.value; e.target.closest("li").dataset.nom = el.prenom.toLowerCase(); save("eleves"); }
  };
  app.onchange = (e) => {
    const el = state.eleves.find((x) => x.id === e.target.dataset.dep);
    if (el && e.target.value) { el.classe = e.target.value; save("eleves"); viewClasse(); }
  };
  app.onclick = (e) => {
    const t = e.target.closest("button"); if (!t) return;
    if (t.dataset.classe) return choisirClasse(t.dataset.classe);
    if (t.id === "clAjout") return ajouter();
    if (t.id === "clBilan") return bilanClasse();
    if (t.id === "pfEdit") return ouvrirProfil();
    if (t.dataset.rm) { const el = state.eleves.find((x) => x.id === t.dataset.rm); if (el && confirm(`Retirer ${el.prenom} ?`)) { state.eleves = state.eleves.filter((x) => x !== el); save("eleves"); viewClasse(); } return; }
    if (t.id === "clAdd") return nommerClasse(null);
    if (t.id === "clRen") return nommerClasse(cl);
    if (t.id === "clDel") {
      if (nb(cl)) { alert(`${cl.nom} contient encore ${nb(cl)} élève${nb(cl) > 1 ? "s" : ""}. Change-les de classe ou retire-les d'abord.`); return; }
      if (!confirm(`Supprimer la classe ${cl.nom} ?`)) return;
      // Les élèves sans classe vont dans la première classe : on les y fixe avant que la première change.
      const premiere = classes()[0].id;
      if (cl.id === premiere) for (const e of state.eleves) if (!e.classe || !classes().some((c) => c.id === e.classe)) e.classe = premiere;
      state.reglages.classes = classes().filter((c) => c.id !== cl.id);
      save("eleves"); save("reglages"); localStorage.removeItem("bagaschool-classe"); route(true);
    }
  };
}
// Nouvelle classe (c = null) ou renommage.
function nommerClasse(c) {
  openModal(`<form id="fc"><h2>${c ? "Renommer la classe" : "Nouvelle classe"}</h2>
    <label>Nom de la classe${c ? "" : aide("Chaque classe a sa liste d'élèves. L'appel, les résultats, le comportement, le tirage au sort et les étiquettes suivent la classe choisie en haut de l'écran.")}<input name="nom" required maxlength="40" placeholder="Par exemple CM1 A, 5e B" value="${esc(c?.nom ?? "")}"></label>
    <div class="actions"><span class="grow"></span><button type="button" class="ghost" data-close>Annuler</button><button class="primary">${c ? "Enregistrer" : "Créer"}</button></div></form>`, (m) => {
    $("#fc", m).onsubmit = (e) => {
      e.preventDefault();
      const nom = e.target.nom.value.trim(); if (!nom) return;
      const l = listeClasses();
      if (c) { const x = l.find((y) => y.id === c.id); if (x) x.nom = nom; save("reglages"); closeModal(true); route(true); return; }
      const n = { id: uid(), nom }; l.push(n); save("reglages"); closeModal(true); choisirClasse(n.id);
    };
  });
}

// ---------- v0.161 : Bilan de la classe (Mes élèves) ----------
// Une fenêtre façon panneau de jeu de gestion : avance ou retard sur les progressions, acquis par matière, élèves à
// suivre, compétences à reprendre, et la classe en un coup d'oeil. Tout est calculé sur l'appareil (règles de
// js/bilan-classe.js), à partir de données déjà saisies : rien n'est envoyé, rien n'est écrit.
function fenetreBilan() {
  const annee = anneeScolaire(), cal = calendrierPour(annee), today = isoLocal(new Date());
  if (!cal) return { debut: "", fin: today, nom: "depuis le début", annee, cal, now: { pi: -1, wi: -1 } };
  const now = qMaintenant(annee);
  // en période : la période en cours ; pendant des vacances : la période qui vient de finir ; sinon depuis la rentrée
  const pi = !now.avant && now.pi >= 0 ? now.pi : now.avant && now.pi > 0 ? now.pi - 1 : now.avant && now.pi < 0 && today > cal.periodes.at(-1).fin ? cal.periodes.length - 1 : -1;
  const p = cal.periodes[pi];
  return p ? { debut: p.debut, fin: today, nom: `${PERIODES[pi].toLowerCase()} (depuis le ${fmtCourt(p.debut)})`, court: `P${pi + 1}`, annee, cal, now, pi }
    : { debut: cal.periodes[0].debut, fin: today, nom: `depuis la rentrée (${fmtCourt(cal.periodes[0].debut)})`, court: "Année", annee, cal, now, pi };
}
function analyseClasse() {
  const F = fenetreBilan(), els = elevesClasse(), ids = new Set(els.map((e) => e.id)), today = isoLocal(new Date());
  const dans = (d) => !!d && d.slice(0, 10) >= F.debut && d.slice(0, 10) <= F.fin;
  // --- progressions de l'année (niveaux de la classe) ---
  const nivs = niveauxClasse(), J = journalFaits(), now = F.now;
  const progs = state.programmations.filter((p) => p.annee === F.annee && (!nivs.length || !nivsProg(p).length || nivsProg(p).some((n) => nivs.includes(n))));
  const P = now.avant ? (now.pi < 0 ? (F.cal && today > F.cal.periodes.at(-1).fin ? 5 : 0) : now.pi) : now.pi; // périodes avant P : entièrement dues
  const parProg = progs.map((p) => {
    const obj = [];
    p.periodes.forEach((seqs, pi) => seqs.forEach((s, si) => s.seances.forEach((se, k) => {
      const e = qEtat(p, pi, si, se, k, J), sem = Number.isInteger(se.semaine) ? se.semaine : null;
      const du = pi < P || (!now.avant && pi === now.pi && sem != null && sem < now.wi);
      const futur = pi > now.pi || (pi === now.pi && (now.avant || sem == null || sem > now.wi));
      obj.push({ du, fait: e.fait, avance: e.fait && !du && futur && now.pi >= 0, titre: se.titre, retard: du && !e.fait });
    })));
    return { p, nom: nomProg(p), coul: qCouleur(p), obj, ...etatProgression(obj), enRetard: obj.filter((o) => o.retard).map((o) => o.titre) };
  }).filter((x) => x.obj.length);
  const prog = etatProgression(parProg.flatMap((x) => x.obj));
  // --- résultats (dernier résultat par compétence, comme la page Résultats) ---
  const comps = resultatsParCompetence(null);
  const discs = [...new Set(comps.map((c) => c.discipline))].sort((a, b) => (DISCIPLINES.indexOf(a) + 1 || 99) - (DISCIPLINES.indexOf(b) + 1 || 99) || a.localeCompare(b, "fr"));
  const parDisc = discs.map((d) => { const t = vide4(), el = {}; for (const c of comps.filter((x) => x.discipline === d)) for (const [id, r] of Object.entries(c.res)) { t[r.code]++; (el[id] ??= vide4())[r.code]++; } return { d, t, pct: pctAcquis(t), el, coul: discCoul(d) }; }).filter((x) => nb4(x.t));
  const tot = somme4(parDisc.map((x) => x.t));
  const reprendre = comps.map((c) => { const t = vide4(); for (const r of Object.values(c.res)) t[r.code]++; return { c, t, n: nb4(t), besoin: t.NA + t.PA }; })
    .filter((x) => x.n >= 3 && x.besoin / x.n > 0.5).sort((a, b) => b.besoin / b.n - a.besoin / a.n || b.t.NA - a.t.NA);
  // % d'acquis de chaque évaluation, par élève, dans l'ordre des dates (pour l'évolution)
  // (écart à la moyenne de la classe sur chaque évaluation : une évaluation plus difficile ne compte pas comme une baisse)
  const evs = state.evaluations.filter((ev) => ev.items.length).sort((a, b) => (a.date || "").localeCompare(b.date || ""));
  const scoreEv = (ev, id) => { const r = ev.resultats[id]; if (!r) return null; const v = ev.items.map((_, k) => r[k]).filter(Boolean); return v.length ? (100 * v.filter(ACQUIS).length) / v.length : null; };
  const moyEv = new Map(evs.map((ev) => { const l = els.map((e) => scoreEv(ev, e.id)).filter((x) => x != null); return [ev, l.length ? l.reduce((t, x) => t + x, 0) / l.length : null]; }));
  // --- appel, comportement, lecture, APC sur la fenêtre ---
  const jours = Object.keys(state.appel ?? {}).filter(dans).sort();
  const compo = (state.comportement ?? []).filter((c) => dans(c.date) && ids.has(c.el));
  const apc = (state.apc ?? []).filter((a) => dans(a.date));
  const eleves = els.map((e) => {
    const t = somme4(parDisc.map((x) => x.el[e.id] ?? vide4()));
    const scores = evs.map((ev) => { const v = scoreEv(ev, e.id); return v == null ? null : v - moyEv.get(ev); }).filter((x) => x != null);
    let abs = 0, ret = 0; for (const d of jours) for (const k of ["matin", "aprem"]) { const v = state.appel[d]?.[k]?.[e.id]; if (v === "A") abs++; if (v === "R") ret++; }
    const fl = (state.fluence ?? []).filter((r) => r.eleveId === e.id).sort((a, b) => a.date.localeCompare(b.date)).at(-1);
    const x = { e, t, pct: pctAcquis(t), nbRes: nb4(t), tend: tendance(scores), nbEv: scores.length, abs, ret, demis: jours.length * 2,
      neg: compo.filter((c) => c.el === e.id && c.signe === "-").length, pos: compo.filter((c) => c.el === e.id && c.signe === "+").length,
      mclm: fl?.mclm ?? null, repere: fl ? repereLecture(fl.niveau, new Date(fl.date)) : null, apc: apc.filter((a) => a.eleves.includes(e.id)).length };
    x.signaux = signauxEleve(x); x.niv = attention(x.signaux);
    return x;
  });
  const absTot = eleves.reduce((n, x) => n + x.abs, 0), demis = jours.length * 2 * els.length;
  const lus = eleves.filter((x) => x.mclm != null && x.repere);
  return { F, els, parProg, prog, parDisc, tot, pct: pctAcquis(tot), reprendre, eleves, jours, presence: demis ? Math.round(100 - (100 * absTot) / demis) : null, absTot,
    compo: { pos: compo.filter((c) => c.signe === "+").length, neg: compo.filter((c) => c.signe === "-").length }, lus, sousRepere: lus.filter((x) => x.mclm < x.repere * SEUILS.lecture).length,
    surveiller: eleves.filter((x) => x.niv === 2), suivre: eleves.filter((x) => x.niv === 1), apc, nbEvals: evs.length };
}
// Petits morceaux du bilan, partagés entre la fenêtre et l'impression
const plB = (n, s, p = s + "s") => `${n} ${n > 1 ? p : s}`;
const bcEtat = (pr) => (!pr.dus && !pr.avance ? "" : pr.ecart > 0 ? `En avance de ${plB(pr.ecart, "objectif")}` : pr.ecart < 0 ? `En retard de ${plB(-pr.ecart, "objectif")}` : "Dans les temps");
function bcPhrase(B) {
  const L = [];
  const e = bcEtat(B.prog); if (e) L.push(`${e} sur tes progressions.`);
  if (B.surveiller.length) L.push(`${plB(B.surveiller.length, "élève")} à surveiller.`); else if (B.eleves.some((x) => x.nbRes || x.abs || x.mclm != null)) L.push("Aucun élève en décrochage repéré.");
  return L.join(" ") || "Pas encore assez de données pour un bilan.";
}
function bilanClasse() {
  const B = analyseClasse(), F = B.F;
  const anneau = () => {
    const v = B.prog.pct ?? B.pct, lab = B.prog.pct != null ? "progression à jour" : "d'acquis";
    const C = 2 * Math.PI * 62, arc = `stroke-dasharray="${(C * (v ?? 0)) / 100} ${C}"`;
    const expl = B.prog.pct != null
      ? `<b>Progression à jour à ${v} %</b><br>${B.prog.faits} objectifs faits sur ${B.prog.dus} prévus avant cette semaine dans tes progressions.${B.prog.avance ? ` ${plB(B.prog.avance, "objectif")} des semaines à venir ${B.prog.avance > 1 ? "sont" : "est"} déjà fait${B.prog.avance > 1 ? "s" : ""} (avance).` : ""}<p class="pct-ap">Un objectif est fait quand son cours est marqué « fait » dans le cahier journal, ou coché dans Programmations.</p>`
      : `<b>${v ?? 0} % d'acquis</b><br>Part des résultats « atteint » ou « dépassé » (dernier résultat de chaque élève pour chaque compétence).<p class="pct-ap">Ajoute des objectifs semaine par semaine dans tes progressions pour suivre ton avance ou ton retard.</p>`;
    return `<button type="button" class="as-anneau pct-q" title="${esc(`${v ?? 0} % ${lab}. Clique pour le détail.`)}" aria-label="${esc(`${v ?? 0} % ${lab}, voir le détail`)}" aria-expanded="false"><svg viewBox="0 0 150 150" aria-hidden="true"><circle cx="75" cy="75" r="62" class="as-fond"/>${v ? `<circle cx="75" cy="75" r="62" class="as-fait${v >= 100 ? " plein" : ""}" ${arc}/>` : ""}</svg>
      <div><b>${v == null ? "—" : v + "%"}</b><small>${B.prog.pct != null ? "progression<br>à jour" : lab}</small></div></button><template>${expl}</template>`;
  };
  // tuile : icône, libellé, valeur, barre, ligne sous la valeur, explication au clic
  const tuile = (icone, lab, val, sous, pct, cls, expl) => `<div class="bc-t"><button type="button" class="as-st pct-q" title="${esc(lab)} : clique pour le détail" aria-expanded="false"><span class="as-st-h">${icone}${esc(lab)}</span><b>${val}</b>${sous ? `<small class="bc-sous ${cls}">${sous}</small>` : ""}<i class="as-barre ${cls}"><i style="width:${Math.max(0, Math.min(100, pct ?? 0))}%"></i></i></button><template>${expl}</template></div>`;
  const S = SEUILS, n = B.els.length;
  const tuiles = () => `<div class="as-stats bc-stats">
    ${tuile(ico("programmations"), "Progression", B.prog.dus ? `${B.prog.faits}<small> / ${B.prog.dus}</small>` : "—", bcEtat(B.prog) || "Pas de semaine prévue", B.prog.pct, !B.prog.dus ? "" : B.prog.ecart < 0 ? "rouge" : "vert",
      `<b>Objectifs de tes progressions</b><br>${B.prog.dus ? `${B.prog.faits} faits sur ${B.prog.dus} prévus avant cette semaine, ${B.prog.retard} en retard, ${B.prog.avance} fait${B.prog.avance > 1 ? "s" : ""} en avance.` : "Aucun objectif n'est encore placé sur une semaine passée."}<p class="pct-ap">Écart = objectifs faits en avance moins objectifs en retard.</p>`)}
    ${tuile(ico("resultats"), "Acquis", B.pct == null ? "—" : `${B.pct}%`, B.nbEvals ? plB(B.nbEvals, "évaluation") : "Aucune évaluation", B.pct, B.pct == null ? "" : B.pct < S.acquis ? "rouge" : B.pct < 70 ? "orange" : "vert",
      `<b>Compétences atteintes ou dépassées</b><br>${nb4(B.tot) ? `${B.tot.A + B.tot.D} résultats sur ${nb4(B.tot)} : ${B.tot.D} dépassé, ${B.tot.A} atteint, ${B.tot.PA} partiellement, ${B.tot.NA} non atteint.` : "Pas encore de résultat saisi."}<p class="pct-ap">Dernier résultat de chaque élève pour chaque compétence, comme la page Résultats.</p>`)}
    ${tuile(ico("sec-eleves"), "À surveiller", `${B.surveiller.length}<small> / ${n}</small>`, B.suivre.length ? `et ${B.suivre.length} à suivre` : "", n ? (100 * B.surveiller.length) / n : 0, B.surveiller.length ? "rouge" : "vert",
      `<b>Élèves à surveiller</b><br>Au moins deux signaux, ou un signal fort (moins de ${S.acquisBas} % d'acquis, ${2 * S.absences} demi-journées d'absence ou plus). Un seul signal : « à suivre ».${explSignaux(F)}`)}
    ${tuile(ico("appel"), "Présence", B.presence == null ? "—" : `${B.presence}%`, B.jours.length ? `${plB(B.absTot, "demi-journée")} d'absence` : "Pas d'appel", B.presence, B.presence == null ? "" : B.presence < 90 ? "orange" : "vert",
      `<b>Présence, ${esc(F.nom)}</b><br>${B.jours.length ? `${plB(B.jours.length, "jour")} d'appel, ${B.absTot} demi-journée${B.absTot > 1 ? "s" : ""} d'absence en tout.` : "Aucun appel enregistré sur cette période."}<p class="pct-ap">Calcul : demi-journées sans absence sur demi-journées d'appel.</p>`)}
    ${tuile(`<span class="bc-pi">${picto("smile")}</span>`, "Comportement", `<span class="bc-pos">+${B.compo.pos}</span> <span class="bc-neg">−${B.compo.neg}</span>`, "", B.compo.pos + B.compo.neg ? (100 * B.compo.pos) / (B.compo.pos + B.compo.neg) : 0, B.compo.neg > B.compo.pos ? "orange" : "vert",
      `<b>Cahier de comportement, ${esc(F.nom)}</b><br>${B.compo.pos} remarque${B.compo.pos > 1 ? "s" : ""} positive${B.compo.pos > 1 ? "s" : ""}, ${B.compo.neg} négative${B.compo.neg > 1 ? "s" : ""}. La barre montre la part de positif.`)}
    ${tuile(ico("fluence"), "Lecture", B.lus.length ? `${B.sousRepere}<small> / ${B.lus.length}</small>` : "—", B.lus.length ? "sous le repère" : "Pas de lecture chronométrée", B.lus.length ? (100 * (B.lus.length - B.sousRepere)) / B.lus.length : 0, !B.lus.length ? "" : B.sousRepere ? "orange" : "vert",
      `<b>Lecture chronométrée</b><br>Élèves dont la dernière lecture est sous ${Math.round(S.lecture * 100)} % du repère attendu à sa date (repère de début d'année des évaluations nationales, de fin d'année Eduscol, entre les deux au prorata).`)}
  </div>`;
  const barreProg = (x) => `<div class="bc-l"><span class="bc-nom" style="--c:${x.coul}">${esc(x.nom)}</span><span class="bc-v">${x.dus ? `${x.faits} / ${x.dus}` : "—"}</span>
    <i class="as-barre ${x.ecart < 0 ? "rouge" : "vert"}"><i style="width:${x.pct ?? 0}%"></i></i>
    ${x.retard > x.avance ? `<span class="as-tag rouge" title="${esc(x.enRetard.slice(0, 5).join(" · "))}">${x.retard} en retard</span>` : x.avance ? `<span class="as-tag vert">+${x.avance} d'avance</span>` : x.dus ? `<span class="as-tag gris">à jour</span>` : `<span class="as-tag gris">à venir</span>`}</div>`;
  const barreDisc = (x) => { const t = nb4(x.t); return `<div class="bc-l"><span class="bc-nom" style="--c:${x.coul}">${esc(x.d)}</span><span class="bc-v">${x.pct} %</span>
    <span class="gbar bc-gbar" title="${esc(CODES.slice(1).map((c) => `${c.label} : ${x.t[c.code]}`).join(" · "))}">${["D", "A", "PA", "NA"].map((k) => x.t[k] ? `<span class="r-${k}" style="width:${(x.t[k] / t) * 100}%"></span>` : "").join("")}</span></div>`; };
  const ligneEleve = (x) => `<div class="as-q bc-el"><span class="as-q-ic bc-av ${x.niv === 2 ? "rouge" : "jaune"}">${esc(x.e.prenom.slice(0, 1).toUpperCase())}</span><div><b>${esc(x.e.prenom)}</b><small>${x.signaux.map((s) => esc(s.txt)).join(" · ")}${x.niv === 2 && !x.apc ? " · pas d'APC sur la période" : ""}</small></div><span class="as-tag ${x.niv === 2 ? "rouge" : "jaune"}">${x.niv === 2 ? "À surveiller" : "À suivre"}</span><button type="button" class="ghost small" data-suivi="${x.e.id}">Suivi</button></div>`;
  const carte = () => {
    if (!n) return `<p class="hint">Pas encore d'élève dans cette classe.</p>`;
    const cols = B.parDisc;
    const cell = (p, title) => `<span class="bc-c" style="background:${teinte(p)}" title="${esc(title)}">${p == null ? "" : p}</span>`;
    return `<div class="bc-carte" style="--n:${cols.length}"><span></span>${cols.map((c) => `<b title="${esc(c.d)}">${esc(abregeDisc(c.d))}</b>`).join("")}<b title="Demi-journées d'absence">Abs.</b><b title="Comportement : positif et négatif">Comp.</b><b title="Lecture : mots correctement lus par minute">Lect.</b>
      ${[...B.eleves].sort((a, b) => a.e.prenom.localeCompare(b.e.prenom, "fr")).map((x) => `<button type="button" class="bc-p link${x.niv ? ` n${x.niv}` : ""}" data-suivi="${x.e.id}">${esc(x.e.prenom)}</button>${cols.map((c) => { const t = c.el[x.e.id]; return t ? cell(pctAcquis(t), `${x.e.prenom}, ${c.d} : ${pctAcquis(t)} % d'acquis (${t.A + t.D}/${nb4(t)})`) : `<span class="bc-c vide"></span>`; }).join("")}
        <span class="bc-c${x.signaux.some((s) => s.k === "abs") ? " alerte" : ""}" title="${x.abs} demi-journée(s) d'absence, ${x.ret} retard(s)">${B.jours.length ? x.abs : ""}</span>
        <span class="bc-c${x.signaux.some((s) => s.k === "compo") ? " alerte" : ""}" title="${x.pos} positif(s), ${x.neg} négatif(s)">${x.pos || x.neg ? `<i class="bc-pos">${x.pos}</i>/<i class="bc-neg">${x.neg}</i>` : ""}</span>
        <span class="bc-c${x.signaux.some((s) => s.k === "lecture") ? " alerte" : ""}" title="${x.mclm != null ? `${x.mclm} mots/min, repère ${x.repere ?? "—"}` : "Pas de lecture chronométrée"}">${x.mclm ?? ""}</span>`).join("")}</div>
      <div class="as-leg"><span><i style="background:${teinte(20)}"></i>Peu acquis</span><span><i style="background:${teinte(60)}"></i>En cours</span><span><i style="background:${teinte(95)}"></i>Acquis</span><span><i class="bc-leg-al"></i>Signal</span></div>`;
  };
  const sec = (titre, corps, aideTxt = "") => `<section class="as-bloc"><h4>${titre}${aideTxt ? aide(aideTxt) : ""}</h4>${corps}</section>`;
  const corps = () => `<div class="as-hero">${anneau()}<div><h3>${esc(bcPhrase(B))}</h3><p class="hint">${esc(capit(F.nom))} · d'après tes progressions, évaluations, appel, comportement et lectures${aide("Rien n'est envoyé : tout est calculé sur cet appareil avec des règles simples, expliquées dans chaque « ? ». Le bilan aide à repérer, il ne remplace pas ton regard sur tes élèves.")}</p></div>${tuiles()}</div>
    <div class="as-cols">
      <div class="bc-pile">${sec("Progression par matière", B.parProg.length ? B.parProg.map(barreProg).join("") : `<p class="hint">Pas encore de progression avec des objectifs pour cette année.</p><button type="button" class="ghost small" data-va="#/programmations">${picto("plus")} Mes programmations</button>`, "Objectifs faits sur objectifs prévus avant cette semaine. Survole « en retard » pour voir lesquels.")}
      ${sec("Acquis par matière", B.parDisc.length ? B.parDisc.map(barreDisc).join("") + `<p class="as-leg">${CODES.slice(1).reverse().map((c) => `<span><i class="r-${c.code}"></i>${c.label}</span>`).join("")}</p>` : `<p class="hint">Pas encore de résultat d'évaluation.</p>`, "Dernier résultat de chaque élève pour chaque compétence.")}</div>
      <div class="bc-pile">${sec(`Élèves à suivre <small class="bc-n">${B.surveiller.length + B.suivre.length}</small>`, B.surveiller.length + B.suivre.length ? [...B.surveiller, ...B.suivre].map(ligneEleve).join("") : `<p class="as-vide">${picto("circle-check")} Aucun signal pour l'instant.</p>`, `Signaux sur ${esc(F.nom)}.${explSignaux(F)}`)}
      ${sec("Compétences à reprendre en classe", B.reprendre.length ? B.reprendre.slice(0, 6).map((x) => `<div class="as-q"><span class="as-q-ic" style="background:${teinte(pctAcquis(x.t))}">${picto("target")}</span><div><b>${esc(x.c.texte)}</b><small>${esc(x.c.discipline)} · ${x.besoin} élève${x.besoin > 1 ? "s" : ""} sur ${x.n} pas encore à l'aise</small></div><span class="as-tag ${x.t.NA * 2 > x.n ? "rouge" : "jaune"}">${Math.round((100 * x.besoin) / x.n)} %</span></div>`).join("") : B.parDisc.length ? `<p class="as-vide">${picto("circle-check")} Aucune compétence ratée par plus de la moitié de la classe.</p>` : `<p class="hint">Pas encore de résultat d'évaluation.</p>`, "Compétences où plus de la moitié des élèves évalués sont en « non atteint » ou « partiellement atteint » : mieux vaut les reprendre avec toute la classe qu'en APC.")}</div>
    </div>
    ${sec("La classe en un coup d'oeil", carte(), "Une ligne par élève : % d'acquis par matière, demi-journées d'absence, remarques de comportement (positif/négatif) et dernière lecture chronométrée. Touche un prénom pour ouvrir son suivi.")}`;
  openModal(`<div class="as bc" id="bc">
      <div class="as-tete">${ico("resultats")}<h2>Bilan de la classe</h2><span class="hint">${esc(nomClasseImp() || classeActive().nom)} · ${esc(aujourdhuiTxt())}</span>
        <span class="as-nav"><button type="button" class="ghost small" data-imprimer="bilanClasse">${picto("printer")} <span class="lbl">Imprimer ou PDF</span></button></span>
        <button type="button" class="as-x" data-close aria-label="Fermer">${picto("x")}</button></div>
      <div class="as-corps">${corps()}</div></div>`, (m) => {
    m.classList.add("modal-large", "modal-semaine"); modal.scrollTop = 0;
    m.onclick = (e) => {
      const t = e.target.closest("button"); if (!t) return;
      if (t.dataset.suivi) { closeModal(true); location.hash = `#/classe/${t.dataset.suivi}`; }
      if (t.dataset.va) { closeModal(true); location.hash = t.dataset.va; }
    };
  });
}
const abregeDisc = (d) => ({ "Français": "Fr.", "Mathématiques": "Maths", "Questionner le monde": "QLM", "Histoire-Géographie": "HG", "Histoire-géographie": "HG", "Sciences et technologie": "Sciences", "Langues vivantes": "LV", "Anglais": "Angl.", "Enseignement moral et civique": "EMC", "Éducation physique et sportive": "EPS", "Arts plastiques": "Arts", "Éducation musicale": "Musique" }[d] ?? (d.length > 9 ? d.slice(0, 8) + "." : d));
const explSignaux = (F) => `<p class="pct-ap">Signaux : moins de ${SEUILS.acquis} % d'acquis (sur ${SEUILS.minResultats} résultats ou plus) · en baisse de ${SEUILS.baisse} points ou plus par rapport à la classe (deux dernières évaluations comparées aux précédentes) · ${SEUILS.absences} demi-journées d'absence ou plus · ${SEUILS.negatifs} remarques négatives ou plus au comportement, plus que de positives · lecture sous ${Math.round(SEUILS.lecture * 100)} % du repère. Absences et comportement : ${esc(F.nom)}.</p>`;
function imprimerBilanClasse() {
  const B = analyseClasse(), F = B.F;
  imprimerDocument({
    kind: "bilanClasse", titre: "Imprimer le bilan de la classe", doc: "Bilan de la classe",
    sous: [nomClasseImp(), `au ${aujourdhuiTxt()}`, capit(F.nom)].filter(Boolean).join(" · "),
    defauts: { o: "portrait", chiffres: true, prog: true, acquis: true, eleves: true, reprendre: true, carte: true },
    champs: [{ t: "bascules", label: "Afficher", items: [["chiffres", "Chiffres clés"], ["prog", "Progression par matière"], ["acquis", "Acquis par matière"], ["eleves", "Élèves à suivre"], ["reprendre", "Compétences à reprendre"], ["carte", "La classe en un coup d'oeil"]] }],
    blocs: (c) => {
      const out = [];
      const ch = (v, l) => `<div><b>${v}</b><span>${l}</span></div>`;
      if (c.chiffres) out.push(epSection("", `<p class="ep-texte"><b>${esc(bcPhrase(B))}</b></p><div class="ep-chiffres">
        ${ch(B.prog.dus ? `${B.prog.faits} / ${B.prog.dus}` : "—", B.prog.dus ? `objectifs faits (${B.prog.pct} %)${bcEtat(B.prog) ? ` · ${esc(bcEtat(B.prog).toLowerCase())}` : ""}` : "pas d'objectif prévu sur une semaine passée")}
        ${ch(B.pct == null ? "—" : `${B.pct} %`, B.pct == null ? "pas de résultat" : `d'acquis (${B.tot.A + B.tot.D} résultats sur ${nb4(B.tot)}, ${plB(B.nbEvals, "évaluation")})`)}
        ${ch(`${B.surveiller.length} / ${B.els.length}`, `élèves à surveiller, ${B.suivre.length} à suivre`)}
        ${ch(B.presence == null ? "—" : `${B.presence} %`, B.presence == null ? "pas d'appel" : `de présence · ${plB(B.absTot, "demi-journée")} d'absence sur ${plB(B.jours.length, "jour")} d'appel`)}
        ${ch(`+${B.compo.pos} / −${B.compo.neg}`, "remarques de comportement")}
        ${ch(B.lus.length ? `${B.sousRepere} / ${B.lus.length}` : "—", B.lus.length ? "élèves sous le repère de lecture" : "pas de lecture chronométrée")}</div>`));
      if (c.prog && B.parProg.length) out.push(epSection("Progression par matière", `<table class="ep-tab"><thead><tr><th>Matière</th><th>Faits / prévus</th><th>En retard</th><th>En avance</th></tr></thead><tbody>${B.parProg.map((x) => `<tr><td>${esc(x.nom)}${x.enRetard.length ? `<div class="ep-leg">${esc(x.enRetard.slice(0, 4).join(" ; "))}${x.enRetard.length > 4 ? "…" : ""}</div>` : ""}</td><td class="ep-num-col">${x.faits} / ${x.dus}</td><td class="ep-num-col">${x.retard || ""}</td><td class="ep-num-col">${x.avance || ""}</td></tr>`).join("")}</tbody></table>`));
      if (c.acquis && B.parDisc.length) out.push(epSection("Acquis par matière", `<table class="ep-tab"><thead><tr><th>Matière</th><th>Acquis</th><th>D</th><th>A</th><th>PA</th><th>NA</th></tr></thead><tbody>${B.parDisc.map((x) => `<tr><td>${esc(x.d)}</td><td class="ep-num-col"><b>${x.pct} %</b></td>${["D", "A", "PA", "NA"].map((k) => `<td class="ep-num-col">${x.t[k]}</td>`).join("")}</tr>`).join("")}</tbody></table>`));
      if (c.eleves) { const L = [...B.surveiller, ...B.suivre]; out.push(epSection("Élèves à suivre", L.length ? `<table class="ep-tab"><tbody>${L.map((x) => `<tr><th>${esc(x.e.prenom)}</th><td>${x.niv === 2 ? "<b>À surveiller</b>" : "À suivre"}</td><td>${x.signaux.map((s) => esc(s.txt)).join(" ; ")}</td></tr>`).join("")}</tbody></table>` : `<p class="ep-texte">Aucun signal pour l'instant.</p>`)); }
      if (c.reprendre && B.reprendre.length) out.push(epSection("Compétences à reprendre en classe", `<table class="ep-tab"><tbody>${B.reprendre.slice(0, 10).map((x) => `<tr><td>${esc(x.c.texte)} <small>${esc(x.c.discipline)}</small></td><td class="ep-num-col">${x.besoin} / ${x.n}</td></tr>`).join("")}</tbody></table>`));
      if (c.carte && B.els.length) out.push(epSection("La classe en un coup d'oeil", `<table class="ep-tab bc-imp"><thead><tr><th>Élève</th>${B.parDisc.map((x) => `<th>${esc(abregeDisc(x.d))}</th>`).join("")}<th>Abs.</th><th>Comp. + / −</th><th>Lecture</th></tr></thead><tbody>${[...B.eleves].sort((a, b) => a.e.prenom.localeCompare(b.e.prenom, "fr")).map((x) => `<tr><th>${esc(x.e.prenom)}${x.niv === 2 ? " *" : ""}</th>${B.parDisc.map((d) => { const t = d.el[x.e.id]; return `<td style="background:${t ? teinte(pctAcquis(t)) : "transparent"}">${t ? pctAcquis(t) : ""}</td>`; }).join("")}<td>${B.jours.length ? x.abs : ""}</td><td>${x.pos || x.neg ? `${x.pos} / ${x.neg}` : ""}</td><td>${x.mclm ?? ""}</td></tr>`).join("")}</tbody></table><p class="ep-leg">% d'acquis par matière (dernier résultat par compétence). * élève à surveiller. Absences et comportement : ${esc(F.nom)}.</p>`));
      return out.length ? out : [`<p class="ep-vide">Rien à imprimer avec ces choix.</p>`];
    },
  });
}

// ---------- RÉFÉRENTIEL ----------
function viewCompetences() {
  const perso = compPerso();
  const parSource = Object.entries(SOURCES).map(([k, src]) => ({ ...src, n: COMPETENCES.filter((c) => c.source === k).length }));
  const mes = niveauxClasse().filter((n) => ALL_COMP.some((c) => c.niveau === n));
  const f = (viewCompetences.f ??= { n: mes.length ? "_mes" : "", d: "" });
  if (f.n === "_mes" && !mes.length) f.n = "";
  app.innerHTML = `
    <details class="notice rf-sources"><summary><span><strong>${COMPETENCES.length} objectifs officiels</strong><span class="pc-seul">, recopiés mot pour mot depuis les programmes publiés sur education.gouv.fr</span>. Le référentiel est <b>incomplet</b>.</span><span class="rf-sources-btn">Sources ${picto("chevron-down")}</span></summary>${aide("<p>Les objectifs que l'application n'a pas pu lire en entier ont été laissés de côté plutôt que réécrits.</p><p>Textes non encore vérifiés contre le Bulletin officiel. Rien encore pour les autres disciplines : ajoute-les avec le bouton Ajouter.</p>")}
      <ul class="src-list">${parSource.map((s) => `<li><a href="${s.url}" target="_blank" rel="noopener">${esc(s.label)}</a> · ${s.n} objectifs${s.couverture ? aide(esc(s.couverture), "Ce qui manque") : ""}</li>`).join("")}</ul></details>
    <div class="barres">
      <div class="barre" role="search"><input type="search" id="q" placeholder="Rechercher…" aria-label="Rechercher une compétence"><button class="primary" id="addc">${picto("plus")} Ajouter<span class="pc-seul"> des compétences</span></button></div>
      <div class="barre rf-barre"><select id="fn" aria-label="Niveau">${mes.length ? `<option value="_mes" ${f.n === "_mes" ? "selected" : ""} title="${esc(mes.join(", "))}">Mes niveaux</option>` : ""}<option value="" ${f.n === "" ? "selected" : ""}>Tous niveaux</option>${opts(NIVEAUX.filter((n) => ALL_COMP.some((c) => c.niveau === n)), f.n, null)}</select><select id="fd" aria-label="Discipline"><option value="">Toutes disciplines</option>${opts(disciplinesPour().filter((d) => ALL_COMP.some((c) => c.discipline === d)), f.d, null)}</select><button class="ghost" id="rfTout" aria-pressed="${toutEstOuvert()}" title="Tout ouvrir ou tout replier">${picto(toutEstOuvert() ? "chevrons-down-up" : "chevrons-up-down")}<span class="pc-seul"> ${toutEstOuvert() ? "Tout replier" : "Tout ouvrir"}</span></button></div>
    </div>
    ${perso.length ? `<p class="hint">${perso.length} ajoutée(s) par toi</p>` : ""}
    <div class="rf"><div class="rf-liste" id="l"></div><nav class="rf-som" id="rfSom" aria-label="Sommaire du référentiel"></nav></div>`;
  const draw = () => {
    const q = $("#q").value.toLowerCase(); f.n = $("#fn").value; f.d = $("#fd").value;
    const okN = (c) => (f.n === "_mes" ? mes.includes(c.niveau) : !f.n || c.niveau === f.n);
    afficherReferentiel({ liste: $("#l"), sommaire: $("#rfSom"), ordreNiveaux: NIVEAUX, q,
      items: ALL_COMP.filter((c) => okN(c) && (!f.d || c.discipline === f.d) && (!q || (c.texte + " " + (c.sousDomaine ?? "")).toLowerCase().includes(q))),
      extra: (c) => (c.source === "perso" ? ` <span class="tag-perso" title="${esc(c.sourceLabel || "Ajoutée par toi")}">perso</span> <button class="ghost small" data-rmperso="${c.id}" aria-label="Supprimer">×</button>` : ""),
      vide: `<p class="hint">Aucun résultat.</p>` });
  };
  app.oninput = (e) => { if (["q", "fn", "fd"].includes(e.target.id)) draw(); };
  app.onchange = app.oninput;
  app.onclick = (e) => {
    if (e.target.closest("#addc")) importerCompetences();
    const t = e.target.closest("#rfTout");
    if (t) { const v = basculerTout(); t.setAttribute("aria-pressed", v); t.innerHTML = `${picto(v ? "chevrons-down-up" : "chevrons-up-down")}<span class="pc-seul"> ${v ? "Tout replier" : "Tout ouvrir"}</span>`; draw(); }
    const r = e.target.dataset.rmperso;
    if (r && confirm("Supprimer cette compétence ? Elle disparaîtra aussi des fiches et évaluations qui l'utilisent.")) {
      state.reglages.compPerso = perso.filter((c) => c.id !== r); save("reglages"); rebuildComp(); draw();
    }
  };
  draw();
}

// ---------- RÉGLAGES ----------
async function viewReglages() {
  const persisted = await navigator.storage?.persisted?.().catch(() => false);
  const avantImport = await db.get("_avantImport").catch(() => null);
  const dateLongue = (d) => new Date(d).toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short" });
  app.innerHTML = `
    <div class="sheet">
      <p class="reg-renvoi">${picto("school")} Niveaux, jours de classe et zone de vacances : dans <a href="#/classe">Mes élèves</a>.</p>
      <h2>Sauvegarde et transfert</h2>
      ${SYNC_COLLS.length ? `<p>Tes données sont <strong>sur cet appareil</strong> et passent, sous cadenas, sur tes autres appareils. Exporte quand même un fichier de temps en temps.${aide(`<p>Synchro entre tes appareils : voir Synchronisation des données, plus bas.</p>${persisted ? "<p>Stockage protégé par le navigateur : oui.</p>" : ""}`)}</p>`
        : `<p>Tes données restent <strong>sur cet appareil</strong>. Exporte régulièrement un fichier pour ne rien perdre.${aide(`<p>Élèves, préparations et réglages sont gardés dans ce navigateur. Pour les retrouver sur ton autre appareil, active la synchro (Synchronisation des données, plus bas).</p>${persisted ? "<p>Stockage protégé par le navigateur : oui.</p>" : ""}`)}</p>`}
      ${persisted ? "" : `<p class="hint">Stockage non protégé : le navigateur peut effacer les données s'il manque de place.</p>`}
      <div class="colle plein-tel"><button class="primary" id="exp">${picto("download")} Exporter<span class="pc-seul"> mes données</span></button>${navigator.canShare ? `<button class="ghost" id="bshare">${picto("share")} Envoyer</button>` : ""}<label class="btn ghost">${picto("upload")} Importer<span class="pc-seul"> un fichier</span><input type="file" id="imp" accept="application/json,.json" hidden></label></div>
      <p class="hint">Dernier export : ${state.reglages._lastBackup ? dateLongue(state.reglages._lastBackup) : "jamais"}. Le fichier contient tes élèves : ne le partage pas.${aide("Il contient aussi leurs fiches (difficultés, bilans) : garde-le en lieu sûr. Les fichiers de « Mes documents » n'y sont pas.")}</p>
      ${avantImport?.date ? `<p class="hint">${avantImport.exemple ? `Exemple chargé le ${dateLongue(avantImport.date)}.` : `Import du ${dateLongue(avantImport.date)}.`} <button class="link" id="impAnnul">${picto("rotate-ccw")} Revenir aux données d'avant ${avantImport.exemple ? "l'exemple" : "cet import"}</button></p>` : ""}
      ${SYNC_COLLS.length ? "" : `<h3>Passer d'un appareil à l'autre</h3>
      <p>Le plus simple : la synchro (Synchronisation des données, plus bas). Sans compte : exporte ici, puis importe le fichier sur l'autre appareil.${aide(`<ol>
        <li>Sur l'appareil qui a tes données à jour : <b>Exporter</b>${navigator.canShare ? " (ou <b>Envoyer</b>, pour l'envoyer par mail, Drive, AirDrop…)" : ""}.</li>
        <li>Fais passer le fichier sur l'autre appareil : mail, Drive, clé USB…</li>
        <li>Sur l'autre appareil : Moi › Mon compte › <b>Importer</b>, puis choisis de remplacer ou d'ajouter.</li>
      </ol><p>Les changements ne passent pas tout seuls d'un appareil à l'autre : refais un export à chaque fois que tu changes d'appareil.</p>`, "Comment faire")}</p>`}
      <h3>Sauvegarde automatique${canAutoFile() ? `${aide("Sur cet ordinateur, BagaSchool peut écrire tout seul une copie de tes données dans un fichier (par exemple dans ton dossier Google Drive, OneDrive ou Dropbox), à chaque modification.")}` : ""}</h3>
      ${canAutoFile() ? `<div class="reg-ligne"><span class="hint">${backup.etat === "on" ? `${picto("circle-check")} Activée${backup.handle?.name ? ` (fichier « ${esc(backup.handle.name)} »)` : ""}` : backup.etat === "pause" ? "" + picto("pause") + " En pause : le navigateur demande ton accord après un redémarrage" : "Désactivée : une copie dans un fichier de ton choix, à chaque modification."}</span>
        <span class="colle">${backup.etat === "pause" ? `<button class="primary" id="bres">Reprendre</button>` : ""}<button class="ghost" id="bpick">${backup.handle ? "Changer de fichier" : "Choisir le fichier de sauvegarde"}</button></span></div>`
      : `<p class="hint">Pas possible sur ce navigateur. ${navigator.canShare ? "« Envoyer » met le fichier dans tes mails ou dans Drive en deux gestes." : "Exporte régulièrement un fichier."}</p>`}
      <h2>Synchronisation des données</h2>
      <div id="syncBox"><p class="hint">…</p></div>
      <h2>Compte</h2>
      <div id="compteBox"><p class="hint">…</p></div>
      <h2>Données d'exemple</h2>
      <p>Une classe de CM1 fictive, remplie comme celle d'une vraie enseignante, pour découvrir toute l'app.${aide("<p>25 élèves aux prénoms inventés, emploi du temps avec une semaine modifiée, cahier journal depuis la rentrée et semaine prochaine préparée, programmations et progressions de toutes les matières, fiches de prép, évaluations et résultats, suivi des élèves, APC, appel, comportement, devoirs, lecture chronométrée, calendrier et quelques documents.</p><p>Les dates suivent le jour du chargement. Rien n'est envoyé sur internet.</p>")}</p>
      <div class="row"><button class="ghost" id="demo">${picto("graduation-cap")} Charger l'exemple complet</button><button class="danger" id="wipe">Tout effacer</button></div>
      <p class="hint">BagaSchool version ${VERSION} · <a href="#/credits">Crédits et sources</a></p>
    </div>`;
  $("#exp").onclick = () => fichierSauvegarde((texte) => {
    const blob = new Blob([texte], { type: "application/json" });
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: `bagaschool-${new Date().toISOString().slice(0, 10)}.json` });
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    marquerSauvegarde();
  });
  app.onclick = async (e) => {
    const t = e.target.closest("button"); if (!t) return;
    if (await actionCompte(t)) return;
    if (t.id === "bpick" && await choisirFichierBackup()) viewReglages();
    if (t.id === "bres") { await reprendreBackup(); viewReglages(); }
    if (t.id === "bshare") fichierSauvegarde(async (texte) => { if (await partagerSauvegarde(texte)) viewReglages(); });
  };
  $("#imp").onchange = async (e) => {
    const f = e.target.files[0]; e.target.value = "";
    if (!f) return;
    let j;
    try { j = JSON.parse(await f.text()); } catch { return alert("Ce fichier n'est pas une sauvegarde BagaSchool."); }
    if (estChiffre(j)) return ouvrirSauvegardeProtegee(j);
    if (j?.app !== "bagaschool" || !j.data) return alert("Ce fichier n'est pas une sauvegarde BagaSchool.");
    choisirImport(j);
  };
  const annul = $("#impAnnul");
  if (annul) annul.onclick = async () => {
    const quoi = avantImport.exemple ? "le chargement de l'exemple" : "l'import";
    if (!confirm(`Revenir aux données qu'il y avait sur cet appareil avant ${quoi} du ${dateLongue(avantImport.date)} ? Ce que tu as modifié depuis sera perdu.`)) return;
    await remplacerDonnees(avantImport.data); await db.set("_avantImport", null);
    if (avantImport.exemple) await retirerDocumentsExemple();
    alert(`Les données d'avant ${quoi} sont revenues.`); route();
  };
  $("#demo").onclick = () => proposerExemple();
  $("#wipe").onclick = async () => {
    // Appareil synchronisé : vider les collections (l'effacement part vers les autres appareils) et garder la clé.
    // Avant v0.210, db.clear() emportait aussi la clé du compte et la synchro s'arrêtait sans rien dire.
    const relie = SYNC_COLLS.length > 0;
    if (!confirm(relie ? "Effacer toutes tes données, ici et sur tes appareils reliés, ainsi que « Mes documents » de cet appareil ? Exporte tes données avant si besoin."
      : "Effacer toutes les données de cet appareil, y compris « Mes documents » ? Elles ne sont gardées nulle part ailleurs : exporte tes données avant si besoin.")) return;
    if (relie) {
      await remplacerDonnees(null); await res.toutSupprimer().catch(() => {}); await numerisationsToutSupprimer().catch(() => {});
      return route();
    }
    const connecte = syncActif();
    const cle = await db.get("_cleCompte").catch(() => null);
    await oublier(); await toutEffacerIci();
    if (cle) await db.set("_cleCompte", cle);
    if (connecte) lancerSync();
    route();
  };
  remplirCompte($("#compteBox"), $("#syncBox"));
}

// ---------- MES PRÉFÉRENCES (v0.198, js/preferences.js) ----------
// Une ligne = un libellé (sa bulle « ? » dit où ça s'applique) et son réglage. Sur PC, un aperçu de fiche suit à droite.
function viewPreferences() {
  const p = prefs(), R = (state.reglages.prefs ??= {});
  const segP = (k, liste, cls = "") => `<div class="seg wrap ${cls}" data-pref="${k}">${liste.map(([v, l, st]) => `<button type="button" data-v="${esc(v)}" class="${String(p[k]) === String(v) ? "on" : ""}"${st ? ` style="${st}"` : ""}>${l}</button>`).join("")}</div>`;
  const ligne = (lib, bulle, ctrl) => `<div class="pref-ligne"><span class="pref-lib">${lib}${bulle ? aide(bulle) : ""}</span><span class="pref-ctrl">${ctrl}</span></div>`;
  // Réglages gardés à leur place d'origine (thème et animations par appareil, reglages.listeEdt / suggProg) : data-dev.
  const segD = (k, liste, val) => `<div class="seg wrap" data-dev="${k}">${liste.map(([v, l]) => `<button type="button" data-v="${v}" class="${val === v ? "on" : ""}">${l}</button>`).join("")}</div>`;
  const th = window.bagaTheme?.lire() ?? { mode: "clair", teinte: "violet" };
  const sel = (k, liste, lib) => `<select data-pref-sel="${k}" aria-label="${lib}">${liste.map(([v, l]) => `<option value="${esc(v)}" ${String(p[k]) === String(v) ? "selected" : ""}>${esc(l)}</option>`).join("")}</select>`;
  const nivs = niveauxClasse(), auto = { 4: "4 mm", 3: "3 mm", 2.5: "2,5 mm", 2: "2 mm" }[seyesMM(nivs)];
  idsModeles();
  const fiches = [["", "Aucun en particulier"], ["vide", "Fiche vierge"], ...MODELES_BASE.map((m, i) => [`b${i}`, m.nom]), ...state.modeles.map((m) => [`m${m.id}`, m.titre])];
  app.innerHTML = `<div class="pref-page">
    <div class="pref-col">
      <section class="sheet pref-sec"><h2>${picto("file-text")} Feuilles pour les élèves</h2>
        ${ligne("Police", "<p>Fiches d'exercices de « À imprimer », nouveaux documents et documents préparés par Turing.</p><p>Pour les élèves dys : Très lisible, Lexend ou OpenDyslexic, avec un interligne plus grand.</p>", `<button type="button" class="ghost pref-police" id="prefPolice" style="font-family:${policeEleves(p.police)}" aria-haspopup="dialog">${esc(nomPolice(p.police))} ${picto("chevron-down")}</button>`)}
        ${ligne("Majuscules en cursive", "Modèle d'écriture, Mon prénom, étiquettes. Les fiches de lettres et de tracé de maternelle restent en bâton.", segP("maj", [["cursives", "Liées"], ["baton", "Bâton"]]))}
        ${ligne("Lignes Seyès", `Feuilles lignées et Modèle d'écriture. « Selon la classe » : ${nivs.length ? esc(nivs.join(", ")) : "aucun niveau choisi"}, donc ${auto}.`, segP("seyes", [["auto", `<span class="pc-seul">Selon la classe</span><span class="tel-seul">Auto</span>`], ["4", "4 mm"], ["3", "3 mm"], ["2.5", "2,5"], ["2", "2 mm"]]))}
        ${ligne("En-tête", "La ligne en haut des fiches d'exercices.", segP("entete", [["prenom-date", "Prénom et date"], ["prenom", "Prénom"], ["aucun", "Aucun"]]))}
        ${ligne("Impression", "Noir et blanc : les couleurs des modèles sont coupées au départ et les fenêtres d'impression s'ouvrent en style sobre. Chaque document reste modifiable.", segP("encre", [["couleur", `${picto("palette")} Couleurs`], ["nb", `${picto("printer")} Noir et blanc`]]))}
      </section>
      <section class="sheet pref-sec"><h2>${picto("file-pen")} Nouveaux documents</h2>
        ${ligne("Page", "Mise en page de départ d'un nouveau document (Mes documents › Nouveau document) et des documents de Turing.", `<span class="pref-duo">${segP("o", [["portrait", `<i class="imp-page"></i><span class="pc-seul"> Portrait</span>`], ["paysage", `<i class="imp-page large"></i><span class="pc-seul"> Paysage</span>`]])}${segP("marges", [["etroites", "Étroites"], ["normales", "Normales"], ["larges", "Larges"]])}</span>`)}
        ${ligne("Texte", "", `<span class="colle">${sel("taille", [12, 14, 16, 18, 20, 24].map((t) => [t, `${t} pt`]), "Taille du texte")}${sel("interligne", [["1", "Interligne simple"], ["1.15", "Interligne 1,15"], ["1.5", "Interligne 1,5"], ["2", "Interligne double"]], "Interligne")}</span>`)}
      </section>
      <section class="sheet pref-sec"><h2>${picto("sparkles")} Turing et partage</h2>
        ${ligne("Je signe", "Pour les mots aux familles et les documents que Turing prépare.", `<input data-pref-txt="signature" value="${esc(p.signature)}" placeholder="Mme Martin, CM1" maxlength="80" aria-label="Signature">`)}
        ${ligne("Consignes aux élèves", "Comment Turing écrit les consignes : « Lis le texte » ou « Lisez le texte ».", segP("adresse", [["tu", "Tu"], ["vous", "Vous"]]))}
        <label class="pref-bloc"><span class="pref-lib">Ce que Turing doit savoir${aide("Ta façon de travailler, en quelques phrases : méthode de lecture, rituels, organisation des groupes, ce que tu évites. Envoyé à Turing avec chaque demande.")}</span>
          <textarea data-pref-txt="habitudes" rows="3" maxlength="600" placeholder="Méthode syllabique, rituels le matin, groupes de couleur…">${esc(p.habitudes)}</textarea></label>
      </section>
      <section class="sheet pref-sec"><h2>${picto("calendar-days")} Préparer et m'organiser</h2>
        ${ligne("J'écris mes journées", "Là où Turing montre ce qu'il change dans ta semaine. Les deux pages lisent les mêmes créneaux.", segP("journees", [["journal", "Cahier journal"], ["edt", "Emploi du temps détaillé"]]))}
        ${ligne("Je prépare", "La vue qui s'ouvre d'abord dans Progression.", segP("rythmePrep", [["semaine", "À la semaine"], ["periode", "À la période"]]))}
        ${ligne("Semaine suivante dès le", "À partir de ce jour, les ateliers et la préparation de la semaine proposent la semaine qui vient.", segP("jourPrep", [["mercredi", "Mercredi"], ["vendredi", "Vendredi"], ["samedi", "Samedi"]]))}
        ${ligne("Durée d'une séance", "Durée de départ d'une fiche vierge.", segP("duree", [["30", "30 min"], ["45", "45 min"], ["60", "1 h"]]))}
        ${ligne("Modèle de fiche", "Mis en premier quand tu crées une fiche.", sel("modeleFiche", fiches, "Modèle de fiche"))}
        ${ligne("Répartir les objectifs", "Choix de départ de « Répartir auto » dans la progression.", segP("repartition", [["etaler", "Étaler"], ["suite", "Au fil des cours"]]))}
        ${ligne("Liste des emplois du temps", "Menu déroulant : un bouton en haut de la page Emploi du temps ouvre la liste. Cartes : une page avec un aperçu de chaque emploi du temps.", segD("listeEdt", [["menu", "Menu déroulant"], ["cartes", "Cartes"]], modeListeEdt()))}
        ${ligne("Proposer des compétences", "Dans les fiches, le cahier journal et la programmation, quand aucune compétence n'est choisie : quelques objectifs du programme adaptés à la discipline et au niveau, à ajouter d'un clic. Rien n'est ajouté tout seul.", segD("sugg", [["oui", "Oui"], ["non", "Non"]], suggOn() ? "oui" : "non"))}
      </section>
      <section class="sheet pref-sec"><h2>${picto("undo-2")} Retour en arrière</h2>
        ${ligne("Nombre de retours", "<p>Combien de changements on peut défaire avec le bouton Annuler (en haut de chaque page) ou Ctrl+Z. Plus il y en a, plus l'historique prend de place sur l'appareil.</p><p>Les changements de Turing en font partie : « Tout défaire » dans une conversation les reprend tous.</p>", segP("retours", [[20, "20"], [100, "100"], [300, "300"]]))}
        ${ligne("Garder après fermeture", "Oui : on peut encore annuler après avoir fermé et rouvert l'app. Non : l'historique s'efface à la fermeture.", segP("garderRetours", [["oui", "Oui"], ["non", "Non"]]))}
        <p class="hint" id="histTaille">${tailleHist()}</p>
      </section>
      <section class="sheet pref-sec"><h2>${picto("folder-open")} Mes documents</h2>
        ${ligne("Sites disponibles hors ligne", "<p>Oui : quand tu ajoutes un site, l'app garde une copie de la page (texte et images) sur l'appareil. Elle s'affiche quand il n'y a pas internet, ou avec le bouton « Copie hors ligne ».</p><p>Non : la copie se fait seulement quand tu la demandes. Les vidéos YouTube ne peuvent pas être gardées hors ligne.</p>", segP("siteHorsLigne", [["oui", "Oui"], ["non", "Non"]]))}
      </section>
      <section class="sheet pref-sec"><h2>${picto("monitor-smartphone")} Affichage de cet appareil</h2>
        ${ligne("Thème", "<p>Pour cet appareil seulement. Les logos ne changent pas.</p><p>En mode sombre, les outils de classe restent clairs pour bien se lire au TBI, et tout ce qui s'imprime reste sur fond blanc.</p>", segD("themeMode", [["clair", `${picto("sun")} Clair`], ["sombre", `${picto("moon")} Sombre`], ["auto", `${picto("monitor-smartphone")} <span class="pc-seul">Comme l'appareil</span><span class="tel-seul">Auto</span>`]], th.mode))}
        ${ligne("Teinte", "La couleur de l'interface sur cet appareil.", `<span class="theme-teintes" role="group" aria-label="Teinte">${[["violet", "#7a6cf0", "Violet"], ["bleu", "#3f7fe0", "Bleu"], ["vert", "#2e9a6a", "Vert"], ["rose", "#d9577a", "Rose"]].map(([v, c, n]) => `<button type="button" data-teinte="${v}" class="${th.teinte === v ? "on" : ""}" style="--c:${c}" title="${n}" aria-label="Teinte ${n}"></button>`).join("")}</span>`)}
        ${ligne("Animations", `Pour cet appareil seulement. « Réduites » est utile si le TBI ou l'ordinateur est lent, ou si un élève est gêné par ce qui bouge.${matchMedia("(prefers-reduced-motion: reduce)").matches ? " Ton système demande déjà moins d'animations : elles sont coupées." : ""}`, segD("anim", [["normales", "Normales"], ["reduites", "Réduites"]], animReduites() ? "reduites" : "normales"))}
        ${ligne("Écrire au stylo dans les cases", "<p>Calcul posé, tableau de conversion, conversions, défi des tables : on écrit le chiffre dans la case au stylet du TBI, au doigt ou à la souris.</p><p>Un trait penché barre, un gribouillis efface. Sur téléphone, le doigt fait défiler : écrire au stylet.</p><p>La reconnaissance se fait sur cet appareil, rien n'est envoyé.</p>", segD("stylo", [["oui", "Oui"], ["non", "Non"]], ecritureActive() ? "oui" : "non"))}
      </section>
    </div>
    <aside class="pref-apercu" aria-label="Aperçu d'une fiche">${apercuPrefs()}</aside>
  </div>`;
  const maj = () => { appliquerPrefs(); save("reglages"); const a = $(".pref-apercu", app); if (a) a.innerHTML = apercuPrefs(); };
  const poser = (k, v) => { if (String(v) === String(PREFS_DEF[k])) delete R[k]; else R[k] = typeof PREFS_DEF[k] === "number" ? +v : v; maj(); if (k === "retours" || k === "garderRetours") { hist?.reglageChange(); setTimeout(() => { const h = $("#histTaille"); if (h) h.textContent = tailleHist(); }, 900); } };
  app.onclick = (e) => {
    if (e.target.closest("#prefPolice")) return choisirPolice(p.police, (k) => { poser("police", k); viewPreferences(); });
    const t = e.target.closest(".theme-teintes [data-teinte]");
    if (t) { window.bagaTheme?.ecrire({ teinte: t.dataset.teinte }); $$("button", t.parentElement).forEach((x) => x.classList.toggle("on", x === t)); return; }
    const d = e.target.closest("[data-dev] [data-v]");
    if (d) {
      const k = d.parentElement.dataset.dev, v = d.dataset.v;
      $$("button", d.parentElement).forEach((x) => x.classList.toggle("on", x === d));
      if (k === "themeMode") window.bagaTheme?.ecrire({ mode: v });
      else if (k === "anim") setAnimReduites(v === "reduites");
      else if (k === "stylo") setEcritureActive(v === "oui");
      else if (k === "listeEdt") { state.reglages.listeEdt = v; save("reglages"); }
      else if (k === "sugg") { if (v === "oui") delete state.reglages.suggProg; else state.reglages.suggProg = false; save("reglages"); }
      return;
    }
    const b = e.target.closest("[data-pref] [data-v]"); if (!b) return;
    const g = b.parentElement; $$("button", g).forEach((x) => x.classList.toggle("on", x === b));
    poser(g.dataset.pref, b.dataset.v);
  };
  app.onchange = (e) => { const s = e.target.closest("[data-pref-sel]"); if (s) poser(s.dataset.prefSel, s.value); };
  app.oninput = (e) => { const t = e.target.closest("[data-pref-txt]"); if (t) poser(t.dataset.prefTxt, t.value); };
}
// Mini fiche d'exercices qui suit les préférences (police, en-tête, lignes, couleurs, majuscules).
// Choix de la police : une tuile par police, rangées par usage, chacune écrite dans sa police.
function choisirPolice(actuelle, choisir) {
  const groupes = [...new Set(POLICES.map((x) => x[3]))];
  openModal(`<h2>${picto("type")} Police des fiches</h2>
    ${groupes.map((g) => `<h3 class="pol-g">${esc(g)}</h3><div class="pol-grille separes">${POLICES.filter((x) => x[3] === g).map(([k, n, f]) => `<button type="button" class="pol-t${k === actuelle ? " on" : ""}" data-pol="${k}" style="font-family:${f}"><span class="pol-ex">Le chat lit. 123</span><span class="pol-n">${esc(n)}</span></button>`).join("")}</div>`).join("")}
    <div class="actions"><button data-close class="ghost">Fermer</button></div>`, (m) => {
    m.classList.add("modal-large");
    m.onclick = (e) => { const b = e.target.closest("[data-pol]"); if (!b) return; closeModal(true); choisir(b.dataset.pol); };
  });
}
function apercuPrefs() {
  const p = prefs(), nb = p.encre === "nb", mm = +seyesMM(niveauxClasse());
  const tete = p.entete === "aucun" ? "" : `<div class="pa-tete"><span>Prénom : <i></i></span>${p.entete === "prenom-date" ? `<span>Date : <i></i></span>` : ""}</div>`;
  return `<p class="pa-titre">Aperçu</p><div class="pa-page${nb ? " nb" : ""}" style="font-family:${policeEleves(p.police)}">${tete}
    <h3>Les nombres jusqu’à 100</h3><p class="pa-consigne"><b>1</b> ${p.adresse === "vous" ? "Écrivez" : "Écris"} le nombre qui suit.</p>
    <div class="pa-exos">${[23, 49, 78].map((a) => `<span><b>${a}</b> → <i></i></span>`).join("")}</div>
    <p class="pa-consigne"><b>2</b> ${p.adresse === "vous" ? "Lisez" : "Lis"} puis ${p.adresse === "vous" ? "répondez" : "réponds"}.</p>
    <p class="pa-texte">Le chat de Léa dort sur le tapis du salon. Où dort le chat ?</p><div class="pa-rep"></div>
    <p class="pa-consigne"><b>3</b> ${p.adresse === "vous" ? "Recopiez" : "Recopie"} la phrase.</p>
    <div class="pa-seyes" style="--mm:${mm}"><span style="font-family:'${p.maj === "baton" ? "Marelle Baton" : "Marelle"}',cursive">Éva aime les nombres.</span></div><div class="pa-seyes" style="--mm:${mm}"></div></div>`;
}

// ---------- EXEMPLE COMPLET (js/demo.js) ----------
// L'exemple remplace les données de l'appareil, comme « Remplacer » à l'import : l'état d'avant est gardé dans
// « _avantImport » (marqué exemple) et se restaure depuis Mon compte. Les réglages de l'appareil (thème, outils,
// impression…) sont gardés ; seuls la classe, les emplois du temps et le calendrier viennent de l'exemple.
const CLES_EXEMPLE = ["niveaux", "jours", "classes", "edts", "edtActif", "evenements", "remplacant", "college"];
const aDesDonnees = () => state.eleves.length || state.fiches.length || state.edt.length || state.evaluations.length || Object.keys(state.journal ?? {}).length || state.programmations.length;
function proposerExemple() {
  const plein = aDesDonnees();
  openModal(`<h2>${picto("graduation-cap")} Charger l'exemple complet</h2>
    <p>Une classe de CM1 fictive (25 élèves) remplit toutes les pages : emploi du temps, cahier journal, programmations, fiches, évaluations, suivi, appel, devoirs, calendrier.</p>
    ${plein ? `<p><b>L'exemple remplace ce qui est sur cet appareil</b> : ${esc(resumeDonnees(state))}.</p>
    <p class="hint">${picto("rotate-ccw")} Tes données sont gardées : tu pourras revenir en arrière depuis Mon compte. Par prudence, exporte-les aussi.</p>` : ""}
    <div class="actions"><button data-close class="ghost">Annuler</button>${plein ? `<button class="ghost" id="exExp">${picto("download")} Exporter d'abord</button>` : ""}<button class="primary" id="exOk">${plein ? "Remplacer par l'exemple" : "Charger l'exemple"}</button></div>`, (m) => {
    $("#exExp", m)?.addEventListener("click", () => { closeModal(true); $("#exp")?.click(); });
    $("#exOk", m).onclick = async (e) => {
      e.target.disabled = true; e.target.textContent = "Chargement…";
      await chargerExemple();
      closeModal(true); location.hash = "#/accueil";
    };
  });
}
async function chargerExemple() {
  await db.set("_avantImport", { date: new Date().toISOString(), data: structuredClone(state), exemple: true });
  const base = Object.fromEntries(Object.entries(state.reglages ?? {}).filter(([k]) => !CLES_EXEMPLE.includes(k)));
  base.zone ||= "C";
  state.reglages = base; // la zone sert au calendrier de l'exemple (vacances, périodes)
  const ex = exempleComplet({ uid, aujourdhui: isoLocal(new Date()), annee: anneeScolaire(), statutJour, semainesPeriode, addDays, lundiDe, jourDe,
    existe: (id) => !!compById[id], couleurs: COULEURS });
  ex.reglages = { ...base, ...ex.reglages };
  const data = {};
  for (const c of db.COLLECTIONS) data[c] = ex[c] ?? videColl(c);
  await remplacerDonnees(data);
  await ajouterDocumentsExemple().catch((x) => console.warn(x));
}
async function ajouterDocumentsExemple() {
  const deja = new Set((await res.lister()).filter((f) => f.exemple).map((f) => f.nom));
  for (const d of DOCUMENTS_EXEMPLE) {
    if (deja.has(d.nom)) continue;
    const r = await fetch(d.src); if (!r.ok) continue;
    const blob = await r.blob();
    await res.enregistrer({ id: uid(), nom: d.nom, type: blob.type || "image/webp", taille: blob.size, dossier: d.dossier, cats: [...d.cats], ajoute: new Date().toISOString(), blob, exemple: true });
  }
}
async function retirerDocumentsExemple() {
  for (const f of await res.lister().catch(() => [])) if (f.exemple) await res.supprimer(f.id);
}

// ---------- AUJOURD'HUI ----------
const JOURS_JS = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];
const localISO = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
function viewAccueil() {
  const now = new Date();
  const jour = JOURS_JS[now.getDay()];
  const hm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  const slots = creneauxDuJour(localISO(now));
  const fiches = state.fiches.filter((f) => f.date === localISO(now));
  const recent = state.fiches.slice(0, 3);
  const dateTxt = now.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  app.innerHTML = `
    ${rappelSauvegarde()}
    ${carteDemarrage()}
    <section class="hello"><div class="hello-tete"><h2>Bonjour !</h2>${classes().length > 1 ? `<div class="colle tb-classes" role="group" aria-label="Classe">${classes().map((c) => `<button type="button" class="pill${c.id === classeActive().id ? " on" : ""}" data-tbcl="${esc(c.id)}" aria-pressed="${c.id === classeActive().id}">${esc(c.nom)}</button>`).join("")}</div>` : ""}</div><p>Nous sommes ${esc(dateTxt)}.${(() => { const st = statutJour(localISO(now)); if (st && st.type !== "weekend") return ` ${esc(st.nom)} ${picto("palmtree")}`; const v = prochainesVacances(localISO(now)); return v ? ` Vacances ${v.nom} dans ${v.jours} jour${v.jours > 1 ? "s" : ""}.` : ""; })()}</p></section>
    ${carteRemarques()}
    <div class="home-grid">
      <section class="panel">
        <div class="panel-head"><h3>Ma journée</h3>${slots.length && slots.at(-1).fin <= hm ? `<button type="button" class="pill" id="bsOuvrir">${picto("list-checks")} Faire le point</button>` : ""}</div>
        ${slots.length ? `<ol class="today">${slots.map((s) => {
          const cls = s.fin <= hm ? "past" : s.debut <= hm ? "now" : "";
          return `<li class="${cls}" style="--c:${s.couleur}"><span class="today-time">${esc(s.debut)}</span><span class="today-what"><b>${esc(s.discipline)}</b>${s.libelle ? ` · ${esc(s.libelle)}` : ""}</span>${cls === "now" ? `<span class="badge">en cours</span>` : ""}</li>`;
        }).join("")}</ol>` : `<div class="empty"><span>${ico("edt")}</span><p>${slotsEdt().length ? `Pas de cours prévu ce ${jour.toLowerCase()}.` : "Ton emploi du temps est vide."}</p>${state.edt.length ? "" : `<a class="primary btn" href="#/edt">Remplir mon emploi du temps</a>`}</div>`}
        <div class="quick" style="margin-top:12px">${etapesDuJour().length ? `<a class="quick-btn" href="#/outils/rituels" id="ritLancer"><span>${ico("rituels")}</span>Lancer mes rituels</a>` : ""}<a class="quick-btn" href="#/journal"><span>${ico("journal")}</span>Cahier journal</a><a class="quick-btn" href="#/partager/${localISO(now)}"><span>${ico("partager")}</span>Partager ma journée</a>${elevesClasse().length ? `<a class="quick-btn" href="#/appel"><span>${ico("appel")}</span>${state.appel[localISO(now)] ? "Appel fait ✓" : "Faire l'appel"}</a>` : ""}${state.reglages.remplacant ? `<a class="quick-btn" href="#/remplacements"><span>${ico("remplacements")}</span>Mes remplacements</a>` : ""}</div>
        ${(() => { const t = localISO(now), L = evenements().filter((e) => e.date >= t && e.date <= addDays(t, 14)).slice(0, 4);
          return L.length ? `<h4>Bientôt</h4>${L.map((e) => `<a class="item" href="#/calendrier">${evtPuce(e, e.date !== t)}${e.date === t ? ` <span class="badge">aujourd'hui</span>` : ""}</a>`).join("")}` : ""; })()}
        ${fiches.length ? `<h4>Fiches prévues aujourd'hui</h4>${fiches.map((f) => `<a class="item" href="#/fiches/${f.id}">${picto("square-pen")} ${esc(f.titre)}</a>`).join("")}` : ""}
        <div id="tbDocs"></div>
      </section>
      <section class="panel">
        <div class="panel-head"><h3>Au tableau</h3><a href="#/outils" class="link">${favOutils().length ? "Tous les outils" : "Choisir mes outils"}</a></div>
        <div class="tiles small">${(() => { const favs = favOutils().map((id) => OUTILS.find((o) => o.id === id)).filter(Boolean); return (favs.length ? favs.slice(0, 9) : OUTILS.slice(0, 6)).map((o) => toolTile(o)).join(""); })()}</div>
      </section>
      <section class="panel">
        <div class="panel-head"><h3>Préparer</h3></div>
        <div class="quick">
          <a class="quick-btn" href="#/fiches/modele"><span>${ico("fiches")}</span>Nouvelle fiche</a>
          <a class="quick-btn" href="#/evaluations/new"><span>${ico("evaluations")}</span>Nouvelle évaluation</a>
          <a class="quick-btn" href="#/imprimer"><span>${ico("imprimer")}</span>À imprimer</a>
          <a class="quick-btn" href="#/inspection"><span>${ico("documents")}</span>Dossier d'inspection</a>
          ${syncActif() && matchMedia("(pointer:coarse)").matches ? `<a class="quick-btn" href="#/telecommande"><span>${ico("telecommande")}</span>Télécommande</a>` : ""}
        </div>
        ${recent.length ? `<h4>Dernières fiches</h4>${recent.map((f) => `<a class="item" href="#/fiches/${f.id}">${esc(f.titre)}<span class="hint">${esc(f.discipline)}</span></a>`).join("")}` : ""}
      </section>
    </div>
    ${carteNouveautes()}`;
  brancherDemarrage();
  $("#nvVu", app)?.addEventListener("click", () => { nouveautesVues(); $(".tb-nouveautes", app)?.remove(); });
  $("#nvTout", app)?.addEventListener("click", (e) => { $(".tb-nouveautes", app).classList.add("tout"); e.currentTarget.remove(); });
  $(".tb-classes", app)?.addEventListener("click", (e) => { const b = e.target.closest("[data-tbcl]"); if (b && b.dataset.tbcl !== classeActive().id) choisirClasse(b.dataset.tbcl); });
  documentsDuJour(localISO(now), slots);
  $("#bsOuvrir")?.addEventListener("click", () => bilanSoir(localISO(now)));
  $("#ritLancer")?.addEventListener("click", () => sessionStorage.setItem("bagaschool-rituels-lancer", "1"));
  $(".ia-remarque", app)?.addEventListener("click", (e) => {
    if (e.target.closest("[data-rq-x]")) { localStorage.setItem(CLE_REMARQUES, isoLocal(new Date())); e.currentTarget.remove(); return; }
    const b = e.target.closest("[data-rq]"); if (b) { const r = remarquesIA()[+b.dataset.rq]; if (r?.local) r.local(); else demanderATuring(r?.demande); }
  });
}
// v0.253 (retours de la sœur de Kiara, 2026-12-14) : les documents de la journée sur le tableau de bord.
// D'abord les supports rangés dans les séances du jour (cahier journal) ; sinon les derniers documents à projeter.
async function documentsDuJour(date, slots) {
  const box = $("#tbDocs", app); if (!box) return;
  const C = state.journal[date]?.creneaux ?? {}, vus = new Set();
  const sup = slots.flatMap((s) => (C[s.id]?.supports ?? []).map((x) => ({ ...x, quand: s.debut, mat: s.discipline }))).filter((x) => { const k = x.resId || x.url; if (!k || vus.has(k)) return false; vus.add(k); return true; });
  const lien = (x) => (x.type === "lien"
    ? `<a class="item tb-doc" href="${esc(x.url)}" target="_blank" rel="noopener">${picto("link")} <span>${esc(x.titre || nomLien(x.url))}</span>${x.mat ? `<span class="hint">${esc(x.quand)} · ${esc(x.mat)}</span>` : ""}</a>`
    : `<a class="item tb-doc" href="#/ressources/${esc(x.resId)}">${res.ICONES[x.genre] ?? picto("file-text")} <span>${esc(x.nom)}</span>${x.mat ? `<span class="hint">${esc(x.quand)} · ${esc(x.mat)}</span>` : ""}</a>`);
  if (sup.length) { box.innerHTML = `<h4>Documents du jour</h4>${sup.map(lien).join("")}`; return; }
  let L = [];
  try { L = (await res.lister()).filter((f) => res.dans(f, "projeter")).slice(0, 4); } catch { /* base indisponible */ }
  if (!box.isConnected) return;
  box.innerHTML = L.length ? `<div class="panel-head tb-docs-tete"><h4>Documents à projeter</h4><a class="link" href="#/ressources">Mes documents</a></div>${L.map((f) => lien({ type: "fichier", resId: f.id, nom: f.nom, genre: res.genre(f) })).join("")}` : "";
}
// v0.222 (Kiara 2026-12-10) : dans le pas à pas, une version très simplifiée de ce que l'étape change (emploi du temps,
// journées, programmation, calendrier). lireVueIA lit les données telles qu'elles sont ; elle est appelée deux fois
// (sans, puis avec les changements) et rendreVuesIA met en couleur ce qui diffère.
function lireVueIA(ops) {
  const a = (t) => ops.some((o) => t.includes(o.type)), min = (h) => +h.slice(0, 2) * 60 + +h.slice(3);
  if (a(["edt", "emploi"])) {
    const S = slotsEdt(edtAffiche().id), jours = JOURS.filter((j) => (state.reglages.jours ?? []).includes(j) || S.some((s) => s.jour === j));
    return { sorte: "edt", groupes: jours.map((j) => ({ titre: j, blocs: S.filter((s) => s.jour === j && /^\d\d:\d\d$/.test(s.debut ?? "") && /^\d\d:\d\d$/.test(s.fin ?? "")).sort((x, y) => x.debut.localeCompare(y.debut))
      .map((s) => ({ k: [j, s.debut, s.fin, s.discipline, s.libelle ?? ""].join("|"), de: min(s.debut), a: min(s.fin), nom: s.libelle || s.discipline, c: s.couleur || couleurMatiere(s.discipline), pause: PAS_COURS.test(s.discipline || "") })) })) };
  }
  if (a(["journal"])) {
    const D = ops.filter((o) => o.type === "journal").map((o) => (o.action === "creer" ? o.champs?.date : String(o.id ?? "").split("|")[0])).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d ?? "")).sort();
    if (!D.length) return null;
    const groupes = [];
    for (let i = 0; i <= 35; i++) { const d = addDays(D[0], i); if (!D.includes(d) && !state.journal[d]) continue;
      groupes.push({ id: d, titre: capit(new Date(d + "T12:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })), blocs: creneauxDuJour(d).filter((s) => !PAS_COURS.test(s.discipline || "")).map((s) => {
        const c = state.journal[d]?.creneaux?.[s.id], f = c?.ficheId && state.fiches.find((x) => x.id === c.ficheId), contenu = (f?.titre || c?.notes || "").trim(), st = c?.statut ?? (c?.fait ? "fait" : "");
        return { k: [d, s.debut, s.fin, s.discipline, s.libelle ?? "", contenu, st, c?.ficheId ?? "", c?.seance ?? ""].join("|"), heure: s.debut, nom: contenu || s.libelle || s.discipline, mat: s.discipline, st, vide: !contenu }; }) }); }
    return { sorte: "journal", groupes };
  }
  if (a(["programmation", "notion", "seance"])) {
    const annee = anneeScolaire();
    return { sorte: "prog", groupes: state.programmations.filter((p) => p.annee === annee).map((p) => ({ id: p.id, titre: `${p.discipline} · ${p.niveau}`, c: qCouleur(p),
      periodes: (p.periodes ?? []).map((seqs, pi) => seqs.map((s) => { const sem = (s.seances ?? []).map((x) => x.semaine).filter(Number.isInteger);
        return { k: [p.discipline, p.niveau, pi, s.titre, (s.seances ?? []).map((x) => x.titre).join("§"), sem.join(",")].join("|"), nom: s.titre || "Notion" }; })) })) };
  }
  if (a(["evenement"])) {
    const D = ops.filter((o) => o.type === "evenement").map((o) => o.champs?.date ?? (state.reglages.evenements ?? []).find((e) => e.id === o.id)?.date).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d ?? ""));
    const lundis = [...new Set(D.map(lundiDe))].sort().slice(0, 3); if (!lundis.length) return null;
    return { sorte: "cal", groupes: lundis.map((l) => ({ id: l, jours: [0, 1, 2, 3, 4].map((i) => { const d = addDays(l, i); return { d, titre: new Date(d + "T12:00").toLocaleDateString("fr-FR", { weekday: "short", day: "numeric" }), off: !!statutJour(d),
      blocs: evenementsDu(d).map((e) => ({ k: [d, evtTitre(e), e.heure ?? ""].join("|"), nom: evtTitre(e) })) }; }) })) };
  }
  return null;
}
function rendreVuesIA(A, B) {
  if (A.sorte !== B.sorte) return null;
  const cles = (V) => new Set(V.sorte === "prog" ? V.groupes.flatMap((g) => g.periodes.flat().map((b) => b.k)) : V.sorte === "cal" ? V.groupes.flatMap((g) => g.jours.flatMap((j) => j.blocs.map((b) => b.k))) : V.groupes.flatMap((g) => g.blocs.map((b) => b.k)));
  const kA = cles(A), kB = cles(B), chg = (b, autre) => !autre.has(b.k);
  let n = 0; for (const k of kB) if (!kA.has(k)) n++; for (const k of kA) if (!kB.has(k)) n++;
  if (!n) return null;
  const rendre = (V, autre, cl) => {
    if (V.sorte === "edt") {
      const T = [A, B].flatMap((X) => X.groupes.flatMap((g) => g.blocs)), h0 = Math.min(...T.map((b) => b.de)), h1 = Math.max(...T.map((b) => b.a)), d = Math.max(60, h1 - h0);
      return `<div class="ia-vue-edt" style="--n:${V.groupes.length}">${V.groupes.map((g) => `<div class="ia-vue-j"><b>${esc(matchMedia("(max-width:900px)").matches ? g.titre[0] : g.titre)}</b><div class="ia-vue-col">${g.blocs.map((b) => { const x = chg(b, autre);
        return `<i class="${x ? cl : ""}${b.pause ? " pause" : ""}" style="top:${(((b.de - h0) / d) * 100).toFixed(2)}%;height:${(((b.a - b.de) / d) * 100).toFixed(2)}%;--c:${esc(b.c || "#7a6cf0")}" title="${esc(`${g.titre} ${b.nom}`)}">${x ? esc(b.nom) : ""}</i>`; }).join("")}</div></div>`).join("")}</div>`;
    }
    if (V.sorte === "journal") {
      const G = V.groupes.filter((g) => { const o = (V === A ? B : A).groupes.find((x) => x.id === g.id); return g.blocs.some((b) => chg(b, autre)) || (o?.blocs ?? []).some((b) => !cles(V).has(b.k)); }).slice(0, 6);
      return `<div class="ia-vue-jr">${G.map((g) => `<div><b>${esc(g.titre)}</b>${g.blocs.map((b) => `<span class="${chg(b, autre) ? cl : ""}${b.vide ? " vide" : ""}"><u>${esc(b.heure.replace(":", " h ").replace(" h 00", " h"))}</u><em>${esc(b.vide ? b.mat : b.nom)}${b.st === "fait" ? " · fait" : b.st === "reporter" ? " · à reporter" : ""}</em></span>`).join("")}</div>`).join("")}</div>`;
    }
    if (V.sorte === "prog") {
      const autreV = V === A ? B : A, touche = (g) => g.periodes.flat().some((b) => chg(b, autre)) || (autreV.groupes.find((x) => x.titre === g.titre)?.periodes.flat() ?? []).some((b) => !cles(V).has(b.k));
      const G = V.groupes.filter(touche).slice(0, 3);
      return G.length ? G.map((g) => `<div class="ia-vue-prog"><b>${esc(g.titre)}</b><div>${g.periodes.map((P, pi) => `<div><small>P${pi + 1}</small>${P.map((b) => `<i class="${chg(b, autre) ? cl : ""}" style="--c:${esc(g.c || "#7a6cf0")}" title="${esc(b.nom)}">${chg(b, autre) ? esc(b.nom) : ""}</i>`).join("")}</div>`).join("")}</div></div>`).join("") : `<p class="ia-vue-rien">Pas encore de programmation.</p>`;
    }
    return V.groupes.map((g) => `<div class="ia-vue-cal">${g.jours.map((j) => `<div class="${j.off ? "off" : ""}"><b>${esc(j.titre)}</b>${j.blocs.map((b) => `<span class="${chg(b, autre) ? cl : ""}">${esc(b.nom)}</span>`).join("")}</div>`).join("")}</div>`).join("");
  };
  return { avant: rendre(A, kB, "old"), apres: rendre(B, kA, "new"), n };
}
// v0.224 : ce que Turing voit de Mes remplacements : les écoles, et les jours notés des 30 derniers jours et à venir.
function remplacementsIA() {
  const r = remplData(), t = addDays(isoLocal(new Date()), -30);
  const jours = Object.entries(r.jours).filter(([d, j]) => j?.e && d >= t).sort().slice(0, 60).map(([d, j]) => ({ id: d, ecole: r.ecoles.find((e) => e.id === j.e)?.nom ?? "", duree: DUREES_R[j.d]?.[0] ?? "Journée", ...(j.classe ? { classe: j.classe } : {}), ...(j.note ? { note: j.note } : {}) }));
  if (!r.ecoles.length && !jours.length) return {};
  return { remplacements: { ecoles: r.ecoles.map((e) => ({ nom: e.nom, ...(e.commune ? { commune: e.commune } : {}), ...(+e.km > 0 ? { kmAllerRetour: +e.km } : {}) })), jours } };
}
// v0.221 : « Turing a remarqué » sur le tableau de bord. Tout est calculé sur l'appareil, sans appel à l'IA ni crédit :
// Turing n'est appelé que quand la prof touche un bouton (la demande part alors dans la fenêtre Turing).
const CLE_REMARQUES = "bagaschool-remarques-masquees";
function remarquesIA() {
  if (!iaVisible() || !slotsEdt().length) return [];
  const t = isoLocal(new Date()), jours = state.reglages.jours ?? ["Lundi", "Mardi", "Jeudi", "Vendredi"];
  const classe = (d) => jours.includes(jourDe(d)) && !statutJour(d);
  const long = (d) => new Date(d + "T12:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  const proche = (pas) => { for (let i = 1; i <= 9; i++) { const d = addDays(t, i * pas); if (classe(d)) return d; } return null; };
  const pleins = (d) => creneauxDuJour(d).filter((s) => !contenuVide(state.journal[d]?.creneaux?.[s.id]));
  const out = [];
  // 1. le dernier jour de classe : des séances écrites, ni faites ni reportées
  const hier = proche(-1);
  if (hier) { const n = pleins(hier).filter((s) => { const c = state.journal[hier].creneaux[s.id]; return !c.statut && !c.fait; }).length;
    if (n) out.push({ html: `<b>${n} séance${n > 1 ? "s" : ""}</b> du ${esc(long(hier))} ${n > 1 ? "ne sont pas notées" : "n'est pas notée"}.`, bouton: n > 1 ? "Les noter" : "La noter", local: () => bilanSoir(hier),
      demande: `Note comme faites les séances du ${long(hier)} qui ont un contenu et pas encore de statut.` }); }
  // 2. le prochain jour de classe : aucun devoir (seulement si la prof se sert des devoirs)
  const dem = proche(1);
  if (dem && Object.values(state.devoirs ?? {}).some((L) => L?.length) && !(state.devoirs[dem] ?? []).length)
    out.push({ html: `<b>Aucun devoir</b> pour ${esc(long(dem))}.`, bouton: "En proposer", demande: `Propose des devoirs pour ${long(dem)}, d'après ce qui est prévu dans mon cahier journal.` });
  // 3. la période se termine : des objectifs de la programmation ne sont pas faits
  const annee = anneeScolaire(), m = qMaintenant(annee), per = m.pi >= 0 && !m.avant ? semainesPeriode(annee, m.pi).per : null;
  if (per) {
    let reste = 0, nbJ = 0; for (let d = t; d <= per.fin && nbJ < 60; d = addDays(d, 1)) if (classe(d)) nbJ++;
    if (nbJ <= 10) { const J = journalFaits();
      for (const p of state.programmations) if (p.annee === annee) (p.periodes[m.pi] ?? []).forEach((s, si) => (s.seances ?? []).forEach((se, k) => { if (!qEtat(p, m.pi, si, se, k, J).fait) reste++; }));
      if (reste) out.push({ html: `<b>Période ${m.pi + 1}</b> : ${nbJ} jour${nbJ > 1 ? "s" : ""} de classe, ${reste} objectif${reste > 1 ? "s restent" : " reste"}.`, bouton: "Répartir",
        demande: `Fais le point sur la période ${m.pi + 1} : ce qui n'a pas été vu, ce qui tient avant les vacances et ce qu'il faut reporter.` }); }
  }
  // 4. à partir du jeudi : la semaine suivante est vide
  const js = new Date(t + "T12:00").getDay(), lundi = addDays(lundiDe(t), 7);
  if ((js === 0 || js >= 4) && ![0, 1, 2, 3, 4].some((i) => classe(addDays(lundi, i)) && pleins(addDays(lundi, i)).length) && [0, 1, 2, 3, 4].some((i) => classe(addDays(lundi, i))))
    out.push({ html: `<b>La semaine du ${esc(long(lundi).replace(/^lundi /, ""))}</b> est vide.`, bouton: "La préparer", demande: `Prépare ma semaine du ${long(lundi)} : remplis les créneaux d'après ma progression.` });
  return out.slice(0, 3);
}
// Bilan du soir (js/bilan-soir.js) : séances du jour, devoirs, demain. Sur l'appareil, sans IA.
function bilanSoir(date = isoLocal(new Date())) {
  ouvrirBilanSoir(date, { state, save, esc, picto, uid, openModal, closeModal, toastAnnuler, creneauxDuJour, prochainsCours, contenuVide, decalerSeance, prochainJourClasse,
    PAS_COURS, iaVisible, demanderATuring, redessiner: () => route(true) });
}
// Dossier pour l'inspection (js/inspection.js) : pièces existantes, manques, un seul document. Sur l'appareil.
const depsInspection = () => ({ state, save, esc, picto, openModal, closeModal, creneauxDuJour, contenuVide, statutJour, jourDe, addDays, lundiDe, slotsEdt, prochainJourClasse, PAS_COURS,
  iaVisible, demanderATuring, composerFeuilles, imprimerFeuilles, aujourdhui: () => isoLocal(new Date()), annee: () => anneeScolaire(), bilanHeures: () => bilanHeuresIA(),
  periode: () => { const n = qMaintenant(anneeScolaire()); return n.pi >= 0 && !n.avant ? n.pi : null; },
  feuilles: {
    garde: (E, sommaire) => { const c = { o: "portrait", s: pref("encre") === "nb" ? "sobre" : "couleur" }, qui = pref("signature")?.trim();
      return { c, feuille: { classe: "ep-doc insp-garde", tete: "", blocs: [`<div class="insp-g"><p class="insp-g-a">${esc(E.annee)}</p><h1>Dossier de classe</h1><p class="insp-g-c">${esc([nomClasseImp() || classeActive().nom, qui].filter(Boolean).join(" · "))}</p>
        <p class="insp-g-d">Visite du ${esc(new Date(E.visite + "T12:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }))}</p>
        <ol class="insp-g-s">${sommaire.map((t) => `<li>${esc(t)}</li>`).join("")}</ol></div>`] } }; },
    edt: () => feuilleDe(() => imprimerEdt()),
    prog: (p, quoi, force = {}) => feuilleDe(() => imprimerProg(p, quoi), { titre: "", sous: "", ...force }),
    journal: (lundi) => { const c = { ...IMP_DEF.journal, ...DEF_JOURNAL, ...state.reglages.impression?.journal, p: "semaine", appel: false, remarques: false }; return { c, feuille: feuilleJournal(lundi, c, `Semaine du ${fmtCourt(lundi)}`) }; },
    fiche: (f) => { const c = { ...IMP_DEF.fiche, ...DEF_FICHE, ...state.reglages.impression?.fiche }; return { c, feuille: { classe: `fp fp-${c.o}`, style: `--dc:${discCoul(f.discipline)}`, blocs: ficheBlocs(f, c) } }; },
    evals: () => { const c = { o: "portrait", s: pref("encre") === "nb" ? "sobre" : "couleur" }, L = state.evaluations.filter((e) => e.items?.length).sort((a, b) => (a.date || "").localeCompare(b.date || ""));
      return { c, feuille: { classe: "ep-doc", tete: `<h1>Évaluations</h1><p>${esc([nomClasseImp(), anneeScolaire()].filter(Boolean).join(" · "))}</p>`,
        blocs: [`<table class="ep-tab"><thead><tr><th>Date</th><th>Discipline</th><th>Évaluation</th><th>Compétences évaluées</th></tr></thead><tbody>${L.map((e) => `<tr><td>${e.date ? esc(fmtDate(e.date)) : ""}</td><td>${esc(e.discipline || "")}</td><th>${esc(e.titre)}</th><td>${e.items.map((it) => esc(itemText(it))).join("<br>")}</td></tr>`).join("")}</tbody></table>`] } }; },
  },
});
function dossierInspection(date) { ouvrirInspection(depsInspection(), date); }
// v0.256 (Kiara 2026-12-15) : en bas du tableau de bord, ce qui a changé depuis la dernière visite de la prof.
// Une ligne par nouveauté, écrite pour les profs (court, sans numéro de version). À compléter à chaque version :
// { v: "0.xxx", ico: nom d'un picto, texte, lien? }. La plus récente en haut.
// La version vue est gardée par appareil (localStorage). Première installation : rien n'est montré.
const NOUVEAUTES = [
  { v: "0.269", ico: "presentation", lien: "#/ressources", texte: "« Présenter aux élèves » donne de vraies présentations écran par écran, en français, avec les schémas du site, des exemples résolus et les exposants (a², b²)." },
  { v: "0.268", ico: "maximize", lien: "#/ressources", texte: "Les vidéos (fichiers et YouTube) ont leurs propres boutons de lecture. En plein écran, tu gardes la barre avec Écrire et les outils de classe (chrono, minuteur…)." },
  { v: "0.267", ico: "presentation", lien: "#/ressources", texte: "Un document s'affiche de trois façons : Impression (pages A4), Libre (une page continue) ou Présentation (une diapositive à la fois, avec les vignettes). Tu modifies le texte directement dans chacune." },
  { v: "0.266", ico: "layers", lien: "#/ressources", texte: "« Présenter aux élèves » › « Les deux » : règle la présentation et la fiche (exercices, longueur, corrigé), range-les dans un dossier, puis ouvre-les depuis l'écran « C'est prêt »." },
  { v: "0.265", ico: "archive", lien: "#/ressources", texte: "Un site ajouté à Mes documents est gardé sur l'appareil : il s'affiche même sans internet (bouton « Copie hors ligne »). Réglable dans Mes préférences." },
  { v: "0.264", ico: "layout-dashboard", lien: "#/montableau", texte: "Mon tableau garde les documents ouverts dans chaque zone : quand tu rouvres le tableau, ils sont déjà affichés." },
  { v: "0.263", ico: "presentation", lien: "#/ressources", texte: "Un site dans Mes documents ? « Présenter aux élèves » : choisis le niveau, et Turing en fait une présentation pour le tableau, une fiche élève à imprimer, ou les deux." },
  { v: "0.262", ico: "sparkles", lien: "#/montableau", texte: "Turing retrouve tes documents par leur nom (vidéo, lien, PDF, image) et les affiche sur Mon tableau ou dans Projeter un document." },
  { v: "0.259", ico: "link", lien: "#/ressources", texte: "Mes documents : ajoute un lien (vidéo YouTube, site). Il s'ouvre au tableau comme un document." },
  { v: "0.259", ico: "monitor-play", lien: "#/outils/pause-active", texte: "Nouvel outil Pause active : une vidéo pour bouger, YouTube ou fichier, en grand au tableau." },
  { v: "0.259", ico: "music", lien: "#/outils/pause-musicale", texte: "Nouvel outil Pause musicale active : les élèves reproduisent en musique la forme qui se dessine au tableau." },
  { v: "0.258", ico: "users", lien: "#/fiches/ateliers", texte: "Ateliers de la semaine : un groupe ne refait jamais la même activité dans la semaine. S'il y a plus de passages que d'ateliers, les passages en trop restent libres." },
  { v: "0.258", ico: "calendar-range", lien: "#/edt", texte: "Emploi du temps : un créneau qu'on glisse ne reste plus collé à la souris." },
  { v: "0.257", ico: "target", lien: "#/journal", texte: "Cahier journal : Turing écrit l'objectif d'une séance et trouve ses compétences du programme d'après ce que tu as écrit, pour une séance ou toute la journée." },
  { v: "0.255", ico: "notebook", lien: "#/outils/cahier", texte: "Cahier au tableau : touche la page pour écrire, zoom, taille en points, et dans Insérer une calculatrice, une règle, une équerre, un rapporteur et un compas." },
  { v: "0.254", ico: "calendar-range", lien: "#/edt", texte: "Emploi du temps : un changement de l'emploi du temps type vaut aussi pour les semaines à venir. La vue Détaillé se modifie directement." },
  { v: "0.254", ico: "users", lien: "#/edt", texte: "Ateliers : un seul passage par créneau." },
  { v: "0.253", ico: "layout-dashboard", texte: "Aujourd'hui s'appelle Tableau de bord. Le choix de la classe et les documents du jour sont sur la page." },
  { v: "0.253", ico: "circle-check", lien: "#/appel", texte: "Appel : motif d'absence, absence justifiée, décharges, et un bilan du mois." },
  { v: "0.253", ico: "square-pen", lien: "#/fiches", texte: "Fiche de prép : l'en-tête suit l'ordre officiel (domaine, sous-domaine, objectif du programme, objectif spécifique, critères de réussite)." },
  { v: "0.253", ico: "search", lien: "#/outils/rituels", texte: "Enquête grammaticale : des consignes par niveau, à choisir ou à écrire." },
  { v: "0.253", ico: "puzzle", lien: "#/outils/groupes", texte: "Groupes : hétérogènes, homogènes d'après les évaluations, ou par niveau." },
  { v: "0.253", ico: "gauge", lien: "#/outils/voix", texte: "Niveaux de voix : une vue en jauge." },
  { v: "0.253", ico: "folder", lien: "#/devoirs", texte: "Devoirs : le support (cahier, classeur, trieur, porte-vues) et sa couleur." },
  { v: "0.253", ico: "brain", lien: "#/outils/revisions", texte: "Révisions flash : les paquets sont rangés par matière." },
  { v: "0.252", ico: "palette", lien: "#/imprimer/coloriages", texte: "À imprimer : des coloriages, de la PS au CP." },
  { v: "0.251", ico: "list-checks", lien: "#/outils/rituels", texte: "Mes rituels : ta liste de rituels pour chaque jour, lancée d'un clic depuis le tableau de bord." },
  { v: "0.251", ico: "calendar-days", lien: "#/outils/avent", texte: "Calendrier de l'avent : une activité collective par jour, selon le niveau." },
  { v: "0.251", ico: "clipboard-list", lien: "#/carnet", texte: "Carnet de suivi (maternelle) : rempli par période, de P1 à P5." },
  { v: "0.249", ico: "layout-grid", lien: "#/plan", texte: "Plan de classe : place le tableau et les tables, assieds les élèves, fais l'appel, forme des groupes ou tire au sort." },
  { v: "0.248", ico: "undo-2", texte: "Retour en arrière partout : Ctrl+Z ou les flèches en haut de l'écran. Le nombre de retours se règle dans Mes préférences." },
];
const CLE_NOUV = "bagaschool-version-vue", CLE_NOUV_DEPUIS = "bagaschool-nouveautes-depuis";
const cmpVersion = (a, b) => { const A = String(a).split(".").map(Number), B = String(b).split(".").map(Number);
  for (let i = 0; i < Math.max(A.length, B.length); i++) { const d = (A[i] ?? 0) - (B[i] ?? 0); if (d) return d; } return 0; };
// Au démarrage : sur un appareil déjà utilisé avant cette fonction, on part de la v0.247 (pour montrer les dernières
// nouveautés) ; sur une installation neuve, de la version actuelle (rien à montrer).
function initNouveautes() {
  if (localStorage.getItem(CLE_NOUV)) return;
  const dejaUtilise = state.reglages?._introVue || state.edt?.length || state.eleves?.length || state.fiches?.length || Object.keys(state.journal ?? {}).length;
  localStorage.setItem(CLE_NOUV, dejaUtilise ? "0.247" : VERSION);
}
function nouveautesAVoir() {
  const vu = localStorage.getItem(CLE_NOUV); if (!vu) return [];
  const L = NOUVEAUTES.filter((n) => cmpVersion(n.v, vu) > 0 && cmpVersion(n.v, VERSION) <= 0);
  if (!L.length) return [];
  // sans clic sur « Vu », la liste part seule 14 jours après sa première apparition
  const depuis = localStorage.getItem(CLE_NOUV_DEPUIS), t = isoLocal(new Date());
  if (!depuis) localStorage.setItem(CLE_NOUV_DEPUIS, t);
  else if (depuis <= addDays(t, -14)) { nouveautesVues(); return []; }
  return L;
}
function nouveautesVues() { localStorage.setItem(CLE_NOUV, VERSION); localStorage.removeItem(CLE_NOUV_DEPUIS); }
function carteNouveautes() {
  const L = nouveautesAVoir(); if (!L.length) return "";
  const N = 6, ligne = (n, i) => { const [tete, ...reste] = n.texte.split(" : "), c = `<span class="tb-nv-ico">${picto(n.ico)}</span><span>${reste.length ? `<b>${esc(tete)}</b> : ${esc(reste.join(" : "))}` : esc(n.texte)}</span>`;
    return n.lien ? `<a class="tb-nv${i >= N ? " tb-nv-plus" : ""}" href="${esc(n.lien)}">${c}</a>` : `<div class="tb-nv${i >= N ? " tb-nv-plus" : ""}">${c}</div>`; };
  return `<section class="panel tb-nouveautes no-print"><div class="panel-head"><h3>Nouveautés</h3><button type="button" class="ghost ia-rq-x" id="nvVu" title="Vu, masquer" aria-label="Vu, masquer">${picto("x")}</button></div>
    <p class="hint">Depuis ta dernière visite.</p>
    <div class="tb-nv-liste">${L.map(ligne).join("")}</div>
    ${L.length > N ? `<button type="button" class="link tb-nv-tout" id="nvTout">Voir les ${L.length - N} autres</button>` : ""}</section>`;
}
function carteRemarques() {
  if (localStorage.getItem(CLE_REMARQUES) === isoLocal(new Date())) return "";
  const L = remarquesIA(); if (!L.length) return "";
  return `<section class="panel ia-remarque no-print"><div class="panel-head"><h3>${picto("sparkles")} Turing a remarqué${aide("Calculé sur ton appareil, sans crédit. Turing n'est appelé que si tu touches un bouton.")}</h3><button type="button" class="ghost ia-rq-x" data-rq-x title="Masquer pour aujourd'hui" aria-label="Masquer pour aujourd'hui">${picto("x")}</button></div>
    ${L.map((r, i) => `<div class="ia-rq"><span>${r.html}</span><button type="button" class="pill" data-rq="${i}">${r.bouton}</button></div>`).join("")}</section>`;
}
// Ouvre la fenêtre Turing sur une nouvelle conversation et envoie la demande.
const etatsLiesIA = (L) => { if (L?.length) setTimeout(() => dispatchEvent(new CustomEvent("ia-etats-lies", { detail: L })), 0); };
function demanderATuring(texte, affiche = "") {
  if (!texte) return;
  if (!panneauIA) ouvrirPanneauIA();
  // v0.257 : demande détaillée envoyée telle quelle, la prof voit la phrase courte (affiche)
  if (affiche) return setTimeout(() => finPanneauIA?.demander?.(texte, affiche), 150);
  setTimeout(() => {
    $('[data-act="nouvelle"]', panneauIA)?.click();
    setTimeout(() => { const ta = $("textarea", panneauIA); if (!ta) return; ta.value = texte; ta.closest("form")?.requestSubmit(); }, 150);
  }, 150);
}
// v0.257 (Kiara 2026-12-15) : depuis le cahier journal, Turing trouve l'objectif et les compétences des programmes d'une
// séance (ou de toutes les séances écrites du jour) d'après ce que la prof a écrit. L'app joint pour chaque créneau les
// compétences du référentiel les plus proches (calculées ici) : Turing choisit parmi elles, il n'écrit pas d'intitulé de mémoire.
function demandeObjectifsIA(date, L) {
  const court = (t, n) => { t = String(t ?? "").replace(/\s+/g, " ").trim(); return t.length > n ? t.slice(0, n - 1) + "…" : t; };
  const blocs = L.map(({ s, c }) => {
    const f = c.ficheId && state.fiches.find((x) => x.id === c.ficheId), d = disciplineDe(s), niv = s.niveau ? [s.niveau] : niveauxClasse();
    const ecrit = [c.notes, f?.titre, f?.objectif, s.libelle].filter((x) => String(x ?? "").trim()).join(" ");
    const proches = suggerer(ALL_COMP, { discipline: d, niveaux: niv, domaine: [s.discipline !== d ? s.discipline : "", s.libelle].join(" "), texte: ecrit, exclus: [], annee: anneeDeDate(date) }, 8);
    const base = ALL_COMP.filter((x) => x.discipline === d && (!niv.length || niv.includes(x.niveau)));
    const cand = (proches.length ? proches : base.slice(0, 20)).filter((x) => !(c.competences ?? []).includes(x.id));
    return [`- Créneau ${date}|${s.id} : ${s.discipline}${s.niveau ? ` (${s.niveau})` : ""}, ${s.debut}-${s.fin}${s.libelle ? `, « ${court(s.libelle, 80)} »` : ""}`,
      c.notes?.trim() ? `  Ce qu'elle a écrit : « ${court(c.notes, 1200)} »` : "",
      f ? `  Fiche liée : « ${court(f.titre, 120)} »${f.objectif?.trim() ? `, objectif de la fiche : « ${court(f.objectif, 200)} »` : ""}` : "",
      c.objectif?.trim() ? `  Objectif déjà écrit : « ${court(c.objectif, 300)} »` : "",
      c.competences?.length ? `  Compétences déjà rattachées (à garder) : ${c.competences.map((id) => `${id} = « ${court(compById[id]?.texte, 140)} »`).join(" ; ")}` : "",
      cand.length ? `  Compétences des programmes proposées par l'app (${proches.length ? "les plus proches" : "début de la liste, rien de proche"}) :\n${cand.map((x) => `    ${x.id} = ${x.niveau} · « ${court(x.texte, 150)} »`).join("\n")}`
        : `  L'app n'a pas de compétence des programmes pour ${d || s.discipline}${niv.length ? ` en ${niv.join(", ")}` : ""}.`].filter(Boolean).join("\n");
  });
  const J = state.journal[date];
  return `Demande faite depuis le cahier journal du ${fmtLong(date)} (bouton « Objectif et compétences »). Pour ${L.length > 1 ? "chacun des créneaux" : "le créneau"} ci-dessous, à partir de ce que j'ai écrit :
1) écris l'objectif de la séance : une phrase qui commence par un verbe d'action, ce que l'élève saura faire à la fin, précis et tiré de ce que j'ai écrit, sans inventer une activité que je n'ai pas prévue. S'il y a déjà un objectif clair, garde-le ; s'il est vague, propose mieux.
2) rattache une à trois compétences des programmes qui correspondent vraiment, en choisissant UNIQUEMENT parmi les identifiants donnés ci-dessous pour ce créneau (jamais un intitulé de mémoire). Garde celles déjà rattachées : donne la liste complète. Si aucune ne convient, ou si l'app n'en a pas, n'en mets pas et dis-le.
3) propose tout dans un seul proposer_changements : type journal, action modifier, l'id du créneau, objectif et competences, un changement par créneau. Ne touche ni au contenu, ni à la fiche, ni aux horaires.
Ta phrase dit, pour chaque créneau, l'objectif et l'intitulé exact des compétences retenues, en une ligne chacun.
${blocs.join("\n")}${J?.notes?.trim() ? `\nRemarques du jour : « ${court(J.notes, 600)} »` : ""}`;
}
// ---------- AU TABLEAU (outils) ----------
let toolCleanup = null;
// Catégories d'outils. Un outil sans catégorie connue (ajouté plus tard) tombe dans celle de sa liste, sinon dans « Autres ».
const CATS_OUTILS = [
  ["gestion", ico("cat-gestion"), "Gérer la classe"], ["rituels", ico("cat-rituels"), "Rituels et tableau"], ["francais", ico("cat-francais"), "Français"], ["maths", ico("cat-maths"), "Maths"],
  ["anglais", ico("cat-anglais"), "Anglais"], ["espagnol", ico("cat-espagnol"), "Espagnol"], ["decouvrir", ico("cat-decouvrir"), "Découvrir le monde"], ["jeux", ico("cat-jeux"), "Jeux"], ["autres", ico("cat-autres"), "Autres"],
];
const CAT_PAR_ID = {
  minuteur: "gestion", tirage: "gestion", groupes: "gestion", voix: "gestion", feu: "gestion", "pause-active": "gestion", "pause-musicale": "gestion",
  date: "rituels", rituels: "rituels", cahier: "rituels", ardoise: "rituels", documents: "rituels",
  pendu: "francais", des: "maths", calcul: "maths", horloge: "maths", cadre: "maths", droite: "maths", fractions: "maths",
  pose: "maths", "fractions-img": "maths", geometrie: "maths", "phrase-jour": "francais", "probleme-jour": "maths", "nombre-cible": "maths", revisions: "rituels", avent: "rituels",
};
const catOutil = (() => {
  const parListe = new Map();
  for (const [liste, cat] of [[FRANCAIS, "francais"], [FLUENCE, "francais"], [MESURES, "maths"], [PROBLEMES, "maths"], [NUMERATION, "maths"], [GEO, "maths"], [ANGLAIS, "anglais"], [ESPAGNOL, "espagnol"], [JEUX, "jeux"], [DECOUVRIR, "decouvrir"], [DECOUVRIR_PLUS, "decouvrir"]])
    for (const o of liste) parListe.set(o.id, cat);
  return (o) => CAT_PAR_ID[o.id] ?? parListe.get(o.id) ?? "autres";
})();
// Sous-titres dans « Découvrir le monde » : sciences de base puis les thèmes (géographie, histoire…).
const SOUS_DECOUVRIR = [["" + picto("telescope") + " Sciences et Terre", DECOUVRIR], ...DECOUVRIR_THEMES.map(([t, , l]) => [t, l])];
const sansAccents = (t) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const CLE_NIV_OUTILS = "bagaschool-niveau-outils";
// Niveaux de classe pour les filtres (Au tableau, À imprimer : le choix est partagé).
// niv() : "" = mes niveaux (ou tout, sans profil), "*" = tout, "CE1" = ce niveau.
function niveauxFiltre() {
  const mat = niveauxMat(), prim = niveauxClasse().filter((n) => NIVEAUX_CLASSE.includes(n)), es = niveauxEspagnol(), profil = prim.length > 0 || es.length > 0 || mat.length > 0;
  const ecole = [...mat, ...prim];
  const niv = () => { const v = localStorage.getItem(CLE_NIV_OUTILS) || ""; return !profil ? (v === "*" ? "" : v) : v === "*" || ecole.includes(v) ? v : ""; };
  // Seulement de la maternelle à l'écran (niveau choisi, ou profil 100 % maternelle).
  const seuleMat = () => (niv() && NIVEAUX_MAT.includes(niv())) || (profil && !niv() && mat.length > 0 && !prim.length && !es.length);
  return { mat, prim, es, profil, ecole, niv, seuleMat };
}
// Tuile avec étoile de favori (outils et modèles à imprimer).
const tuileEtoile = (a, id, fav, quoi) => `<div class="tile-wrap">${a}<button type="button" class="tile-star ${fav ? "on" : ""}" data-fav="${id}" aria-pressed="${fav}" aria-label="${fav ? `Retirer de ${quoi}` : `Ajouter à ${quoi}`}" title="${fav ? `Retirer de ${quoi}` : `Ajouter à ${quoi}`}">${fav ? "★" : "☆"}</button></div>`;
// Page de tuiles avec la barre commune : étoile = favoris seulement, catégorie (menu), recherche, bouton filtres (niveaux).
// Utilisée par Au tableau > Outils et Préparer > À imprimer, pour que les deux se comportent pareil.
// cfg : filtre {cat, q, fav, panneau}, items, catDe(o), favs() (liste d'ids, modifiable), tuile(o), pourNiveau(o, N),
//       sous(c) -> [[titre, liste]] (sous-titres d'une catégorie, facultatif), note(N, q, fav) -> texte, avant (HTML au-dessus), mots {...}.
function pageFiltree(cfg) {
  const { filtre, items, catDe, favs, tuile, pourNiveau, mots: m } = cfg;
  const N = niveauxFiltre(), niv = N.niv;
  if (filtre.fav === null) filtre.fav = favs().length > 0;
  const grille = (list) => `<div class="tiles">${list.map(tuile).join("")}</div>`;
  const section = (titre, list, desc = "") => list.length ? `<h2 class="section-title">${titre}</h2>${desc ? `<p class="hint section-desc">${desc}</p>` : ""}${grille(list)}` : "";
  // effet : "cascade" (nouvelle vue : catégorie, favoris, niveau), "calme" (frappe, étoile), rien au premier rendu (route s'en charge).
  const dessiner = (effet) => {
    const q = sansAccents(filtre.q.trim()), fav = filtre.fav;
    const visibles = items.filter((o) => pourNiveau(o, N));
    const presentes = new Set(visibles.map(catDe));
    if (filtre.cat !== "tout" && !presentes.has(filtre.cat) && !fav && !q) filtre.cat = "tout";
    const dansCat = (o) => filtre.cat === "tout" || catDe(o) === filtre.cat;
    const nomCat = CATS_OUTILS.find(([x]) => x === filtre.cat);
    const elargir = (txt) => `<div class="empty"><span>${picto("search")}</span><p>${txt}</p><button class="primary" data-tous>Chercher dans tous les ${m.des}</button></div>`;
    let html;
    if (q) {
      // La recherche ignore le niveau, mais garde l'étoile et la catégorie choisies.
      const r = items.filter((o) => (!fav || favs().includes(o.id)) && dansCat(o) && sansAccents(`${o.nom} ${o.desc ?? ""} ${o.motsCles ?? ""}`).includes(q));
      const restreint = fav || filtre.cat !== "tout";
      const aucun = `Aucun ${m.un} ne correspond à « ${esc(filtre.q.trim())} »`;
      html = r.length ? section(`${picto("search")} ${r.length} ${r.length > 1 ? m.des : m.un}`, r)
        : restreint ? elargir(`${aucun}${fav ? " dans tes favoris" : ""}${nomCat ? ` dans ${esc(nomCat[2])}` : ""}.`)
        : `<div class="empty"><span>${picto("search")}</span><p>${aucun}.</p></div>`;
    } else if (fav) {
      const tousFavs = favs().map((id) => items.find((o) => o.id === id)).filter(Boolean), lf = tousFavs.filter(dansCat);
      html = lf.length ? section(`${picto("star")} ${m.favTitre}`, lf, m.favDesc)
        : tousFavs.length ? `<div class="empty"><span>${picto("star")}</span><p>Aucun de tes favoris dans ${esc(nomCat?.[2] ?? "cette catégorie")}.</p><button class="primary" data-tous>Voir tous les ${m.des}</button></div>`
        : `<div class="empty"><span>${picto("star")}</span><p>${m.favVide}</p><button class="primary" data-tous>Voir tous les ${m.des}</button></div>`;
    } else if (filtre.cat === "tout") {
      html = CATS_OUTILS.map(([c, ico, nom]) => {
        const l = visibles.filter((o) => catDe(o) === c); if (!l.length) return "";
        const ss = cfg.sous?.(c);
        return `<h2 class="section-title">${ico} ${nom}</h2>${ss ? ss.map(([t, ll]) => { const x = ll.filter((o) => l.includes(o)); return x.length ? `<h3 class="sub-title">${t}</h3>${grille(x)}` : ""; }).join("") : grille(l)}`;
      }).join("");
    } else {
      const [c, ico, nom] = nomCat ?? CATS_OUTILS[0];
      const l = visibles.filter((o) => catDe(o) === c), ss = cfg.sous?.(c);
      html = (ss ? ss.map(([t, ll]) => section(t, ll.filter((o) => l.includes(o)))).join("") : section(`${ico} ${nom}`, l)) || `<p class="hint">Rien pour ce niveau.</p>`;
    }
    const note = q || fav ? "" : cfg.note?.(N) ?? "";
    $("#outilsListe").innerHTML = html;
    $("#outilsNote").innerHTML = note ? aide(note, "Ce qui est affiché") : ""; // v0.188 : l'explication passe dans un « ? » du panneau filtres
    // Barre : menu des catégories présentes (plus celle choisie), état de l'étoile et du bouton filtres.
    const sel = $("#outilsCat");
    sel.innerHTML = `<option value="tout">Tous</option>${CATS_OUTILS.filter(([c]) => presentes.has(c) || c === filtre.cat).map(([c, , nom]) => `<option value="${c}">${esc(nom)}</option>`).join("")}`;
    sel.value = filtre.cat;
    sel.classList.toggle("on", filtre.cat !== "tout");
    const st = $("#outilsFav"), titre = fav ? `Afficher tous les ${m.des}` : `Afficher seulement mes ${m.des} favoris`;
    st.classList.toggle("on", fav); st.setAttribute("aria-pressed", String(fav)); st.title = titre; st.setAttribute("aria-label", titre);
    const fb = $("#outilsFiltresBtn");
    fb.classList.toggle("actif", !!niv()); fb.classList.toggle("ouvert", filtre.panneau); fb.setAttribute("aria-expanded", String(filtre.panneau));
    $("#outilsPanneau").hidden = !filtre.panneau;
    $$("#outilsNiv [data-n]").forEach((b) => b.classList.toggle("on", b.dataset.n === niv()));
    if (effet === "cascade") cascade($("#outilsListe")); else if (effet === "calme") calme($("#outilsListe"));
  };
  const { profil, ecole, es } = N;
  const mesNiveaux = [...ecole, ...(es.length ? ["Espagnol"] : [])].join(" · ");
  const boutonsNiv = profil
    ? `<button type="button" data-n="">${esc(mesNiveaux)}</button>${ecole.length > 1 ? ecole.map((n) => `<button type="button" data-n="${n}">${n}</button>`).join("") : ""}<button type="button" data-n="*">Tout</button>`
    : `${[...NIVEAUX_MAT, ...NIVEAUX_CLASSE].map((n) => `<button type="button" data-n="${n}">${n}</button>`).join("")}<button type="button" data-n="">Tous</button>`;
  app.innerHTML = `${cfg.avant ?? ""}
    <div class="outils-barre" role="search">
      <button type="button" class="ob-btn ob-fav" id="outilsFav">${picto("star")}</button>
      <select id="outilsCat" aria-label="Catégorie"></select>
      <input type="search" id="outilsQ" placeholder="${innerWidth < 600 ? "Chercher" : m.chercher}" aria-label="${m.chercherAria}" value="${esc(filtre.q)}" autocomplete="off">
      <button type="button" class="ob-btn ob-filtres" id="outilsFiltresBtn" aria-controls="outilsPanneau" aria-label="Filtres : niveau de classe" title="Filtres : niveau de classe">${picto("sliders-horizontal")}</button>
    </div>
    <div class="outils-panneau" id="outilsPanneau" hidden>
      <span class="op-lbl">Niveau</span>
      <div class="seg" id="outilsNiv" role="group" aria-label="Niveau">${boutonsNiv}</div>
      <button type="button" class="link" id="outilsProfil">${profil ? "Changer mes niveaux" : "Choisir mes niveaux"}</button><span id="outilsNote"></span>
    </div>
    <div id="outilsListe"></div>`;
  $("#outilsQ").oninput = (e) => { filtre.q = e.target.value; dessiner("calme"); };
  $("#outilsCat").onchange = (e) => { filtre.cat = e.target.value; dessiner("cascade"); };
  app.onclick = (e) => {
    const f = e.target.closest("[data-fav]");
    if (f) {
      e.preventDefault();
      const l = favs(), i = l.indexOf(f.dataset.fav);
      if (i >= 0) l.splice(i, 1); else l.push(f.dataset.fav);
      save("reglages"); dessiner("calme"); return;
    }
    if (e.target.closest("#outilsFav")) { filtre.fav = !filtre.fav; dessiner("cascade"); return; }
    if (e.target.closest("#outilsFiltresBtn")) { filtre.panneau = !filtre.panneau; dessiner("calme"); return; }
    if (e.target.closest("[data-tous]")) { filtre.fav = false; filtre.cat = "tout"; dessiner("cascade"); return; }
    const n = e.target.closest("[data-n]");
    if (n) { localStorage.setItem(CLE_NIV_OUTILS, n.dataset.n); if (n.dataset.n && n.dataset.n !== "*") choisirNiveau(n.dataset.n); dessiner("cascade"); return; }
    if (e.target.closest("#outilsProfil")) ouvrirProfil();
  };
  dessiner();
}
const filtreOutils = { cat: "tout", q: "", fav: null, panneau: false };
const favOutils = () => (state.reglages.favOutils ??= []);
const toolTile = (o, desc = false, etoile = false) => {
  const a = `<a class="tile" href="#/outils/${o.id}" style="--tile:${o.couleur}"><span class="tile-ico">${o.icone}</span><span class="tile-name">${esc(o.nom)}</span>${desc ? `<span class="tile-desc">${esc(o.desc)}</span>` : ""}</a>`;
  return etoile ? tuileEtoile(a, o.id, favOutils().includes(o.id), "mes outils") : a;
};
// Outils utiles quel que soit le niveau (affichés aussi à un prof de collège).
const OUTILS_GENERAUX = new Set(["minuteur", "tirage", "groupes", "voix", "feu", "ardoise", "cahier", "documents"]);
// Outils qui conviennent aussi en maternelle (en plus des outils généraux).
const OUTILS_MATERNELLE = new Set(["date", "des", "cadre", "tableau-nombres", "memory", "flashcards", "anglais"]);
function viewOutils() {
  retourOutil = null;
  const pourNiveau = (o, { niv, profil, es, ecole }) => {
    const f = niv(), c = catOutil(o);
    if (f === "*" || (!profil && !f)) return true;
    if (c === "espagnol") return profil && !f && es.length > 0;
    if (OUTILS_GENERAUX.has(o.id) || c === "gestion") return true;
    const cibles = f ? [f] : ecole;
    if (cibles.some((n) => NIVEAUX_MAT.includes(n)) && OUTILS_MATERNELLE.has(o.id)) return true;
    if (!profil) return !NIVEAUX_MAT.includes(f) && (!o.niveaux?.length || o.niveaux.includes(f));
    if (c === "autres") return true;
    const elem = cibles.filter((n) => NIVEAUX_CLASSE.includes(n));
    if (!elem.length) return false;
    return !o.niveaux?.length || o.niveaux.some((n) => elem.includes(n));
  };
  pageFiltree({
    filtre: filtreOutils, items: OUTILS, catDe: catOutil, favs: favOutils, pourNiveau,
    tuile: (o) => toolTile(o, true, true),
    sous: (c) => (c === "decouvrir" ? SOUS_DECOUVRIR : null),
    note: ({ niv, profil, seuleMat }) => seuleMat() ? "En maternelle : les outils pour gérer la classe, la date, les dés, le cadre de dix, le tableau des nombres, Memory, les flashcards et les jeux d'anglais. Le bouton filtres permet de montrer aussi les outils de l'élémentaire."
      : niv() && niv() !== "*" ? "Les outils sans niveau précisé (jeux de français, de maths…) restent affichés : on choisit le niveau dans chaque outil."
      : profil && !niv() ? "Tu vois les outils de tes niveaux. Le bouton filtres permet de voir ceux des autres niveaux ; la recherche cherche partout." : "",
    avant: `<a class="mt-entree" href="#/montableau"><span class="ic">${ico("sec-tableau")}</span><span><b>Mon tableau</b><small>Ton espace de projection</small></span><span class="go">Ouvrir ${picto("arrow-right")}</span></a>`,
    mots: { un: "outil", des: "outils", favTitre: "Mes outils", favDesc: "Tes outils préférés, aussi sur l'accueil. Touche l'étoile d'un outil pour l'ajouter ou le retirer.",
      favVide: "Touche l'étoile ☆ d'un outil pour le retrouver ici et sur l'accueil.", chercher: "Chercher un outil", chercherAria: "Chercher un outil : minuteur, frise, conjugaison…" },
  });
}
// Barre d'outils du tableau : élèves présents (sans les absents de l'appel de la demi-journée en cours).
function ctxBarre() {
  const a = state.appel?.[localISO(new Date())], demi = new Date().getHours() < 12 ? "matin" : "aprem";
  const pres = elevesClasse().filter((e) => a?.[demi]?.[e.id] !== "A");
  return { presents: () => pres.map((e) => e.prenom), absents: elevesClasse().length - pres.length };
}
// Ce que reçoit un outil quand on le monte (page d'outil ou zone de Mon tableau).
// v0.253 : pour l'outil Groupes, un score par élève tiré des évaluations (dernier résultat de chaque compétence,
// D = 3, A = 2, PA = 1, NA = 0, ramené sur 100) et les matières qui ont des résultats. Calculé sur l'appareil.
function scoresEleves(disc) {
  const t = {};
  for (const c of resultatsParCompetence(disc || null)) for (const [id, r] of Object.entries(c.res)) (t[id] ??= vide4())[r.code]++;
  return Object.fromEntries(Object.entries(t).filter(([, c]) => nb4(c)).map(([id, c]) => [id, Math.round(((3 * c.D + 2 * c.A + c.PA) / (3 * nb4(c))) * 100)]));
}
const matieresEval = () => { const ids = new Set(elevesClasse().map((e) => e.id)); return [...new Set(state.evaluations.filter((ev) => ev.items.length && ev.discipline && Object.keys(ev.resultats ?? {}).some((id) => ids.has(id))).map((ev) => ev.discipline))].sort((a, b) => a.localeCompare(b, "fr")); };
const ctxMontage = (imprimer) => ({ imprimer, outils: OUTILS, eleves: elevesClasse(), esc, scoresEleves, matieresEval, maternelle: aMaternelle() && !aElementaire(), decks: state.decks, saveDecks: () => save("decks"), cahier: state.cahier, saveCahier: () => save("cahier"), fluence: state.fluence, saveFluence: () => save("fluence"), imprimerDocument, copierSite, ...(VERSION_TABLEAU ? { preparerSite } : {}) });
// v0.227 : outils du tableau réglés par Turing. Chaque outil déclare ses réglages (o.reglages) ; decrireReglage en fait la
// ligne envoyée au modèle (contexte.outilsReglables), reglerOutilIA valide ce qu'il renvoie et en tire le résumé de la carte.
let departOutil = null;
// v0.262 (Kiara 2026-12-15, « ajoute le doc vidéo … » sur Mon tableau) : Turing voit la liste de Mes documents (noms, genre,
// dossier ; jamais le contenu) et peut en afficher un dans « Projeter un document » ou « Pause active », sur une page d'outil
// ou dans une zone de Mon tableau. La liste est relue avant chaque demande (lecture IndexedDB, asynchrone).
let docsCacheIA = [];
async function majDocsIA() {
  try { docsCacheIA = [...(await res.lister()).filter(res.projetable), ...(await listerNums()).filter(res.projetable)].sort((a, b) => (b.ajoute || "").localeCompare(a.ajoute || "")); } catch { docsCacheIA = []; }
}
const VIDEOS_IA = new Set(["video", "youtube"]);
// identifiant exact, sinon nom (sans accents ni casse) qui contient la demande ou l'inverse
function docIA(x, video = false) {
  const plat = (t) => String(t ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  const L = docsCacheIA.filter((f) => !video || VIDEOS_IA.has(res.genre(f))), q = plat(x);
  if (!q) return null;
  return L.find((f) => f.id === String(x).trim()) ?? L.find((f) => plat(f.nom) === q) ?? L.find((f) => plat(f.nom).includes(q) || (q.length > 5 && q.includes(plat(f.nom))));
}
const GENRES_IA = { pdf: "PDF", image: "image", video: "vidéo", audio: "son", youtube: "vidéo YouTube", site: "site web", lien: "lien" };
function documentsIA() {
  if (!docsCacheIA.length) return null;
  return { commentAfficher: "Ces documents sont déjà sur l'appareil de la prof : rien à importer. Quand elle en cite un (même par un nom approché, « la vidéo sur… »), trouve-le ici et affiche-le. Sur Mon tableau : un changement type tableau, action modifier, id du tableau affiché, zones = ses zones actuelles + « documents » (ou « pause-active » pour une vidéo à faire bouger les élèves), reglages = [{ cle: « documents.document » (ou « pause-active.document »), valeur: identifiant du document }]. Ailleurs : proposer_ouverture, adresse #/outils/documents, reglages = [{ cle: « document », valeur: identifiant }]. Plusieurs documents proches du nom : demande lequel (choix).",
    liste: docsCacheIA.slice(0, 150).map((f) => `${f.id}|${f.nom}|${f._num ? "document" : GENRES_IA[res.genre(f)] ?? res.genre(f)}${f.dossier ? `|${f.dossier}` : ""}`) };
}
const decrireReglage = (r) => r.doc ? `${r.cle} = ${r.nom} (identifiant copié de « documents »${r.doc === "video" ? ", une vidéo ou un lien YouTube" : ""})` : `${r.cle} = ${r.nom} (${r.choix ? `${r.plusieurs ? "un ou plusieurs parmi " : ""}${r.choix.map(([v, l]) => (String(v) === l ? l : `${v} : ${l}`)).join(", ")}` : r.texte ? "texte" : r.oui ? "oui ou non" : `${r.liste ? "liste de nombres " : ""}de ${r.min} à ${r.max}`})`;
function reglerOutilIA(adresse, reglages) {
  const o = OUTILS.find((x) => `#/outils/${x.id}` === adresse); if (!o?.reglages || !Array.isArray(reglages)) return null;
  const v = {}, dit = [], norm = (t) => String(t ?? "").trim().toLowerCase();
  const trouver = (r, x) => r.choix.find(([val, lib]) => norm(val) === norm(x) || norm(lib) === norm(x) || (norm(x).length > 2 && norm(lib).startsWith(norm(x))));
  for (const { cle, valeur } of reglages) {
    const r = o.reglages.find((x) => norm(x.cle) === norm(cle)); if (!r || valeur == null || valeur === "") continue;
    const brut = String(valeur).trim(), nb = (x) => { const n = parseFloat(String(x).replace(",", ".")); return Number.isFinite(n) ? Math.max(r.min, Math.min(r.max, Math.round(n))) : null; };
    if (r.doc) { const f = docIA(brut, r.doc === "video"); if (f) { v[r.cle] = f.id; dit.push(`« ${f.nom} »`); } continue; }
    if (r.choix && r.plusieurs) { const L = [...new Set(brut.split(/[,;]|\bet\b/).map((x) => trouver(r, x.trim().replace(/^-$/, "−").replace(/^[x*]$/i, "×").replace(/^[/:]$/, "÷"))).filter(Boolean))]; if (L.length) { v[r.cle] = L.map((c) => c[0]); dit.push(L.map((c) => c[1]).join(", ")); } }
    else if (r.choix) { const c = trouver(r, brut); if (c) { v[r.cle] = c[0]; dit.push(c[1]); } }
    else if (r.texte) { v[r.cle] = brut.slice(0, r.texte); if (!r.secret) dit.push(v[r.cle]); else if (r.cle === "mot") dit.push("mot secret choisi"); }
    else if (r.oui) { const oui = !/^(non|false|0|pas)/i.test(brut); v[r.cle] = oui; dit.push(oui ? r.oui : r.non); }
    else if (r.liste) { const L = [...new Set((brut.match(/\d+/g) ?? []).map(nb).filter((n) => n != null))].slice(0, 12); if (L.length) { v[r.cle] = L; dit.push(`${r.cle} ${L.join(", ")}`); } }
    else { const n = nb(brut); if (n != null) { v[r.cle] = n; dit.push(r.cle === "minutes" ? `${n} min` : r.cle === "secondes" ? `${n} s` : `${r.nom} : ${n}`); } }
  }
  return Object.keys(v).length ? { valeurs: v, resume: dit.join(" · ") } : null;
}
// v0.238 : commande vocale en classe (js/voix-classe.js). Un ordre compris ouvre l'outil réglé, et le lance une fois
// (voixALancer : le bouton principal de l'outil est pressé après le montage). Plusieurs outils, ou un ordre donné depuis
// Mon tableau, vont dans un tableau « À la voix » (t.voix) refait à chaque ordre.
const voixALancer = new Set();
const lancerApresVoix = (el, id) => { if (voixALancer.delete(id)) setTimeout(() => el.isConnected && el.querySelector("#go")?.click(), 350); };
function lancerVoix(ordres) {
  const L = ordres.filter((o) => OUTILS.some((x) => x.id === o.outil)).map((o) => ({ ...o, r: o.reglages.length ? reglerOutilIA(`#/outils/${o.outil}`, o.reglages) : null }));
  if (!L.length) return false;
  for (const o of L) if (o.lance) voixALancer.add(o.outil);
  const surMT = location.hash.split("/")[1] === "montableau";
  if (L.length === 1 && !surMT) {
    const o = L[0], adr = `#/outils/${o.outil}`;
    departOutil = o.r ? { id: o.outil, v: o.r.valeurs } : null;
    if (location.hash === adr) route(); else location.hash = adr;
    return true;
  }
  const conf = (state.reglages.monTableau ??= { tableaux: [], actif: null });
  const t = conf.tableaux.find((x) => x.voix);
  const deja = t && surMT && conf.actif === t.id ? feuillesTableau(t).filter((f) => f.o).map((f) => ({ outil: f.o, dep: f.dep?.o === f.o ? f.dep : null })) : [];
  const zones = [...deja.filter((z) => !L.some((o) => o.outil === z.outil)), ...L].slice(-4);
  const neuf = { ...nouveauTableau("À la voix", zones.map((z) => z.outil), zones.map((z) => z.outil)), voix: true };
  if (t) { neuf.id = t.id; conf.tableaux[conf.tableaux.indexOf(t)] = neuf; } else conf.tableaux.push(neuf);
  for (const f of feuillesTableau(neuf)) { const z = zones.find((x) => x.outil === f.o); if (z?.r) f.dep = { o: f.o, v: z.r.valeurs, dit: z.r.resume }; else if (z?.dep) f.dep = structuredClone(z.dep); }
  conf.actif = neuf.id; save("reglages");
  if (surMT) dispatchEvent(new CustomEvent("mt-rafraichir", { detail: neuf.id })); else location.hash = "#/montableau";
  return true;
}
// « Turing, pause » : agit sur les minuteurs affichés (outil seul ou zones de Mon tableau).
function commandeVoix(cmd) {
  let n = 0;
  for (const rt of document.querySelectorAll("#tool .ring-time, .mt-corps .ring-time")) {
    const el = rt.closest(".tool-center"), go = el?.querySelector("#go"); if (!go) continue;
    const tourne = /Pause/.test(go.textContent);
    if (cmd === "pause" && tourne) { go.click(); n++; }
    if (cmd === "reprendre" && !tourne) { go.click(); n++; }
    if (cmd === "zero") { el.querySelector("#rs")?.click(); n++; }
  }
  return n;
}
function viewOutil(id) {
  const o = OUTILS.find((x) => x.id === id);
  if (!o) return notFound();
  setTitle(o.nom);
  if (!state.reglages._outilEssaye) { state.reglages._outilEssaye = true; save("reglages"); }
  app.innerHTML = `
    <section class="board" id="board" style="--tile:${o.couleur}">
      <header class="board-head">
        ${(() => { const r = retourDepuis(`#/outils/${id}`, "#/outils"); return `<a href="${r}" class="round-btn" aria-label="${r === "#/outils" ? "Retour aux outils" : "Retour à la fiche"}">←</a>`; })()}
        <h2><span>${o.icone}</span> <span class="bh-nom">${esc(o.nom)}</span></h2>
        ${boutonVoix("round-btn")}
        <button class="round-btn" id="ech" aria-label="Taille de l'outil" title="Taille de l'outil" aria-expanded="false">${picto("scaling")}</button>
        <button class="round-btn" id="fs" aria-label="Plein écran" title="Plein écran">${picto("maximize")}</button>
        <div class="echelle-pop" id="echPop" hidden>${echelleHTML(state.reglages.echelles?.[id] ?? 1)}</div>
      </header>
      <div class="board-body" id="tool"></div>
    </section>`;
  // imprimer(générateur, réglages) : ouvre une fiche « À imprimer » préremplie ; sa flèche retour ramène à l'outil.
  const imprimer = (gen, reglages) => {
    state.reglages.imprimer ??= {};
    state.reglages.imprimer[gen] = { ...state.reglages.imprimer[gen], ...reglages }; save("reglages");
    retourOutil = { cible: `#/imprimer/${gen}`, hash: location.hash };
    location.hash = `#/imprimer/${gen}`;
  };
  // v0.227 : réglages de départ posés par Turing (« un minuteur de 10 minutes »), pour cette ouverture seulement
  const depart = departOutil?.id === id ? departOutil.v : null; departOutil = null;
  const finOutil = o.mount($("#tool"), { ...ctxMontage(imprimer), ...(depart ? { depart } : {}) }) || null;
  lancerApresVoix($("#tool"), id);
  // Un outil qui a sa propre encre (Projeter un document : encre posée sur la page) n'a pas le crayon d'annotation.
  const finAnnot = o.encre ? null : installerAnnotation($("#board")), finTap = tapFiable($("#board")), finBarre = installerBarre($("#board"), ctxBarre);
  toolCleanup = () => { finBarre(); finAnnot?.(); finTap(); finOutil?.(); };
  surveiller();
  // Taille de l'outil (v0.82) : reglages.echelles[id], de 0,1 à 2 ; absent = 100 %.
  const poserEchelle = (e) => { if (e !== 1) $("#tool").style.setProperty("--echelle", e); else $("#tool").style.removeProperty("--echelle"); };
  poserEchelle(state.reglages.echelles?.[id] ?? 1);
  const echBtn = $("#ech"), echPop = $("#echPop");
  echBtn.parentNode.insertBefore(echBtn, $("#fs")); // après le crayon d'annotation, juste avant le plein écran
  echBtn.classList.toggle("on", (state.reglages.echelles?.[id] ?? 1) !== 1);
  brancherEchelle(echPop.querySelector(".echelle"), {
    apercu: poserEchelle,
    fixer: (e) => {
      state.reglages.echelles ??= {};
      if (e === 1) delete state.reglages.echelles[id]; else state.reglages.echelles[id] = e;
      echBtn.classList.toggle("on", e !== 1); save("reglages");
    },
  });
  const fermerEch = (e) => { if (!echPop.hidden && !echPop.contains(e.target) && !echBtn.contains(e.target)) { echPop.hidden = true; echBtn.setAttribute("aria-expanded", "false"); } };
  echBtn.onclick = () => { echPop.hidden = !echPop.hidden; echBtn.setAttribute("aria-expanded", String(!echPop.hidden)); };
  document.addEventListener("pointerdown", fermerEch);
  const finOutilAvant = toolCleanup;
  toolCleanup = () => { document.removeEventListener("pointerdown", fermerEch); finOutilAvant?.(); };
  $("#fs").onclick = () => {
    const b = $("#board");
    if (document.fullscreenElement) document.exitFullscreen?.();
    else { try { (b.requestFullscreen || b.webkitRequestFullscreen)?.call(b)?.catch?.(() => {}); } catch {} }
  };
  const finPlein = modePlein($("#board"), $("#tool"));
  const finAvantPlein = toolCleanup;
  toolCleanup = () => { finPlein(); finAvantPlein?.(); };
}
// Plein écran et projection d'un outil ouvert seul (v0.90) : l'outil prend toute la hauteur de l'écran, centré,
// et grandit pour se lire du fond de la classe (même ajustement que dans une zone de Mon tableau, js/ajuster.js).
// La taille choisie à la main (--echelle, v0.82) s'ajoute par-dessus. Classe .plein sur #board (css/app.css « v0.91 »).
function modePlein(board, tool) {
  let fin = null;
  const maj = () => {
    const on = board.isConnected && (document.fullscreenElement === board || document.webkitFullscreenElement === board || document.body.classList.contains("projection"));
    if (on === !!fin) return;
    board.classList.toggle("plein", on);
    if (on) fin = ajusterZone(board, tool, { echelle: "--echelle", max: () => Math.min(3, board.clientWidth / 1100) }); // au moins 1100 px CSS de large après zoom : pas de mise en page « étroite »
    else { fin(); fin = null; }
  };
  document.addEventListener("fullscreenchange", maj); document.addEventListener("webkitfullscreenchange", maj);
  maj();
  return () => { document.removeEventListener("fullscreenchange", maj); document.removeEventListener("webkitfullscreenchange", maj); fin?.(); fin = null; };
}

// ---------- À IMPRIMER (générateurs) ----------
// Même barre que Au tableau > Outils (pageFiltree) : favoris (reglages.favImprimer), catégorie, recherche, niveaux.
const filtreImprimer = { cat: "tout", q: "", fav: null, panneau: false };
const favImprimer = () => (state.reglages.favImprimer ??= []);
// La fiche des ateliers de la semaine (maternelle) se range avec les modèles à imprimer.
const MODELE_ATELIERS = { id: "ateliers", nom: "Ateliers de la semaine", desc: "Descriptif des ateliers, rotation des groupes", href: "#/fiches/ateliers", icone: ico("groupes"), couleur: "#ece8ff", cat: "gestion", niveaux: NIVEAUX_MAT, motsCles: "maternelle groupes atelier dirigé autonomie" };
const genTile = (g, etoile = false) => {
  const a = `<a class="tile" href="${g.href ?? `#/imprimer/${g.id}`}" style="--tile:${g.couleur}"><span class="tile-ico">${g.icone}</span><span class="tile-name">${esc(g.nom)}</span><span class="tile-desc">${esc(g.desc)}</span></a>`;
  return etoile ? tuileEtoile(a, g.id, favImprimer().includes(g.id), "mes favoris") : a;
};
function viewImprimer() {
  retourOutil = null;
  // Un modèle sans niveaux convient à tous ; « college » : utile aussi à un prof de collège.
  const pourNiveau = (g, { niv, profil, ecole }) => {
    const f = niv();
    if (f === "*" || (!profil && !f) || !g.niveaux) return true;
    const cibles = f ? [f] : ecole;
    return cibles.length ? g.niveaux.some((n) => cibles.includes(n)) : !!g.college;
  };
  pageFiltree({
    filtre: filtreImprimer, items: [MODELE_ATELIERS, ...GENERATEURS], catDe: (g) => g.cat ?? "autres", favs: favImprimer, pourNiveau,
    tuile: (g) => genTile(g, true),
    note: ({ niv, profil, seuleMat }) => seuleMat() ? "En maternelle : les modèles pour la PS, la MS et la GS. Le bouton filtres permet de montrer aussi ceux de l'élémentaire."
      : profil && !niv() ? "Tu vois les modèles de tes niveaux. Le bouton filtres permet de voir ceux des autres niveaux ; la recherche cherche partout." : "",
    avant: `<p class="intro">Choisis un modèle, règle deux ou trois options, et imprime. L'emploi du temps s'imprime depuis sa page.</p>`,
    mots: { un: "modèle", des: "modèles", favTitre: "Mes modèles", favDesc: "Les modèles que tu imprimes souvent. Touche l'étoile d'un modèle pour l'ajouter ou le retirer.",
      favVide: "Touche l'étoile ☆ d'un modèle pour le retrouver ici.", chercher: "Chercher un modèle", chercherAria: "Chercher un modèle : prénom, graphisme, calcul…" },
  });
}
let xRatioCache = null;
async function cursiveRatio() {
  if (xRatioCache) return xRatioCache;
  try {
    // Andika aussi : les fiches mesurent la largeur des textes avant de les placer.
    await Promise.race([Promise.all([document.fonts.load('100px "Marelle"', "xlK"), document.fonts.load('100px "Marelle Baton"', "xlK"), document.fonts.load('400 100px "Andika"', "Al"), document.fonts.load('700 100px "Andika"', "Al")]), new Promise((r) => setTimeout(r, 2500))]);
    if (!document.fonts.check('100px "Marelle"')) return 0.49;
    const c = document.createElement("canvas").getContext("2d");
    c.font = '100px "Marelle"'; // Marelle et Marelle Baton ont les mêmes minuscules
    const m = c.measureText("x");
    xRatioCache = m.actualBoundingBoxAscent / 100 || 0.49;
  } catch { xRatioCache = 0.49; }
  return xRatioCache;
}
// Valeur de départ d'un réglage de modèle : préférence de l'enseignant·e (js/preferences.js), sinon défaut du modèle.
function defParam(g, x) { const v = defautPref(g, x, niveauxClasse()); return v !== undefined ? v : Array.isArray(x.def) ? [...x.def] : x.def; }
async function viewGenerateur(id) {
  const g = GENERATEURS.find((x) => x.id === id);
  if (!g) return notFound();
  setTitle(g.nom);
  state.reglages.imprimer ??= {};
  const saved = state.reglages.imprimer[id] ?? {};
  const p = Object.fromEntries(g.params.map((x) => [x.key, saved[x.key] ?? defParam(g, x)]));
  g.change?.(p); // réglages qui dépendent d'un autre (ex. mots du thème choisi)
  const fin = await monterGenerateur(app, g, p, { seed: saved._seed, retour: `<a href="${retourDepuis(`#/imprimer/${id}`, "#/imprimer")}" class="round-btn" aria-label="Retour">←</a>`,
    persist: (q, seed) => { state.reglages.imprimer[id] = { ...q, _seed: seed }; save("reglages"); } });
  if (fin) toolCleanup = fin; // null : la vue a changé pendant le chargement
}
// Le formulaire et l'aperçu d'un modèle, dans « racine » : la page À imprimer, ou la fenêtre « Ajuster » de Turing (v0.183).
// o : seed, retour (HTML du bouton de retour ou de fermeture), persist(p, seed), imprimer(pages) facultatif.
async function monterGenerateur(racine, g, p, o) {
  let seed = o.seed ?? Math.floor(Math.random() * 1e9);
  const persist = () => o.persist(p, seed);
  const field = (x) => {
    const v = p[x.key], opts = typeof x.options === "function" ? x.options(p) : x.options;
    const lab = esc(x.label) + (x.aide ? aide(esc(x.aide), x.label) : ""); // aide : bulle « ? » à côté du libellé
    if (x.type === "seg") return `<div class="field"><span class="field-label">${lab}</span><div class="seg wrap">${x.options.map(([val, lab]) => `<button type="button" data-k="${x.key}" data-v="${esc(val)}" class="${String(v) === val ? "on" : ""}">${esc(lab)}</button>`).join("")}</div></div>`;
    if (x.type === "multi") return `<div class="field"><span class="field-label">${lab}${x.toutRien ? ` <span class="gen-tout"><button type="button" class="link" data-tout="${x.key}">Tous</button> · <button type="button" class="link" data-rien="${x.key}">Aucun</button></span>` : ""}</span><div class="seg wrap">${opts.map(([val, lab]) => `<button type="button" data-multi="${x.key}" data-v="${esc(val)}" class="${v.includes(val) ? "on" : ""}">${esc(lab)}</button>`).join("")}</div></div>`;
    if (x.type === "toggle") return `<label class="switch"><input type="checkbox" data-k="${x.key}" ${v ? "checked" : ""}><span class="switch-ui"></span>${lab}</label>`;
    if (x.type === "select") return `<label>${lab}<select data-k="${x.key}">${opts.map(([val, lab]) => `<option value="${esc(val)}" ${String(v) === val ? "selected" : ""}>${esc(lab)}</option>`).join("")}</select></label>`;
    if (x.type === "textarea") return `<label>${lab}<textarea data-k="${x.key}" rows="4">${esc(v)}</textarea></label>`;
    // Image de la prof : choisie dans Mes documents ou importée (rangée alors dans Mes documents). Reste sur l'appareil.
    if (x.type === "image") return `<div class="field"><span class="field-label">${lab}</span><span class="colle"><button type="button" class="ghost" data-img-docs="${x.key}">${picto("folder-open")} Mes documents</button><label class="btn ghost">${picto("upload")} Importer<input type="file" accept="image/*" hidden data-img-import="${x.key}"></label></span>${v ? `<span class="hint gen-img-nom">${picto("image")} ${esc(p[x.key + "_nom"] || "Image choisie")}</span>` : ""}</div>`;
    return `<label>${lab}<input data-k="${x.key}" value="${esc(v)}"></label>`;
  };
  racine.innerHTML = `
    <div class="gen">
      <aside class="gen-form panel">
        <div class="gen-title">${o.retour}<span class="tile-ico" style="--tile:${g.couleur}">${g.icone}</span><h2>${esc(g.nom)}</h2></div>
        <div id="fields"></div>
        <div class="gen-actions">
          ${g.aleatoire ? `<button class="big-btn soft" id="reroll">${picto("shuffle")} Nouvelle série</button>` : ""}
          <span class="colle v"><button class="big-btn" id="print">${picto("printer")} Imprimer</button><button class="big-btn soft" id="genPdf">${picto("download")} Télécharger le PDF</button></span>
        </div>
        <p class="hint gen-etat" aria-live="polite"></p>
      </aside>
      <section class="gen-preview" id="preview"></section>
    </div>`;
  const drawFields = () => { $("#fields", racine).innerHTML = g.params.filter((x) => !x.si || x.si(p)).map(field).join(""); }; // si(p) : réglage montré seulement quand il sert
  const ratio = g.cursive ? await cursiveRatio() : 0.42;
  if (!$("#preview", racine)) return null; // la vue a changé pendant le chargement de la police
  const prev = $("#preview", racine);
  // g.prepare(p) (facultatif, asynchrone) : travail préalable au rendu (ex. image du puzzle), passé au rendu dans ctx.prep.
  let tour = 0;
  const draw = async () => {
    const moi = ++tour;
    let pages, prep = null;
    if (g.prepare) {
      try { prep = await g.prepare(p, { rnd: seeded(seed) }); } catch (err) { prep = { erreur: err.message || String(err) }; }
      if (moi !== tour || !prev.isConnected) return; // un réglage a changé entre-temps
    }
    try { pages = g.render(p, { rnd: seeded(seed), esc, eleves: elevesClasse(), xRatio: ratio, statutJour, prep }); }
    catch (err) { pages = [`<div class="page"><p>Impossible de générer cette fiche (${esc(err.message)}).</p></div>`]; }
    prev.innerHTML = pages.map((h) => `<div class="page-wrap${/^<div class="page [^"]*\bpaysage\b/.test(h.trim()) ? " paysage" : ""}">${h}</div>`).join("") + (pages.length > 1 ? `<p class="hint center">${pages.length} pages</p>` : "");
    fit();
  };
  const fit = () => {
    const w = prev.clientWidth;
    const pagePx = ($(".page-wrap.paysage", prev) ? 297 : 210) * 96 / 25.4; // feuilles à l'italienne : on cale sur 297 mm
    prev.style.setProperty("--s", Math.min(1, (w - 4) / pagePx));
  };
  const ro = new ResizeObserver(fit); ro.observe(prev);
  const fin = () => ro.disconnect();
  drawFields(); draw();
  const onField = (e) => {
    const t = e.target; const k = t.dataset.k;
    if (!k || t.tagName === "BUTTON") return;
    p[k] = t.type === "checkbox" ? t.checked : t.value;
    if (g.change?.(p, k)) drawFields();
    persist(); draw();
  };
  const choisirImage = (k, f) => { p[k] = f.id; p[k + "_nom"] = f.nom; persist(); drawFields(); draw(); };
  racine.oninput = onField;
  racine.onchange = async (e) => {
    const inp = e.target.closest("[data-img-import]");
    if (!inp) return onField(e);
    const file = inp.files[0], x = g.params.find((y) => y.key === inp.dataset.imgImport); if (!file || !x) return;
    const f = { id: uid(), nom: file.name, type: file.type || "image/*", taille: file.size, dossier: x.dossier || "", cats: ["cours"], ajoute: new Date().toISOString(), blob: file };
    try { await res.enregistrer(f); choisirImage(x.key, f); }
    catch (err) { $(".gen-etat", racine).textContent = `Image non enregistrée (${/quota/i.test(err?.name + err?.message) ? "plus assez de place sur l'appareil" : err?.message || err}).`; }
  };
  racine.onclick = (e) => {
    const t = e.target.closest("button"); if (!t) return;
    if (t.dataset.imgDocs) choisirImageDocs((f) => choisirImage(t.dataset.imgDocs, f));
    if (t.dataset.k) { p[t.dataset.k] = t.dataset.v; g.change?.(p, t.dataset.k); persist(); drawFields(); draw(); }
    if (t.dataset.tout) { const x = g.params.find((y) => y.key === t.dataset.tout); p[x.key] = (typeof x.options === "function" ? x.options(p) : x.options).map(([v]) => v); persist(); drawFields(); draw(); }
    if (t.dataset.rien) { p[t.dataset.rien] = []; persist(); drawFields(); draw(); }
    if (t.dataset.multi) { const arr = p[t.dataset.multi]; const i = arr.indexOf(t.dataset.v); i >= 0 ? arr.splice(i, 1) : arr.push(t.dataset.v); persist(); drawFields(); draw(); }
    if (t.id === "reroll") { seed = Math.floor(Math.random() * 1e9); persist(); draw(); }
    if (t.id === "print") o.imprimer ? o.imprimer($$(".page", prev)) : window.print();
    if (t.id === "genPdf") {
      const etat = $(".gen-etat", racine); t.disabled = true;
      import("./pdf.js").then((m) => m.pagesEnPDF($$(".page", prev), g.nom, (i, n) => { etat.textContent = n > 1 ? `Création du PDF… page ${i + 1}/${n}` : "Création du PDF…"; }))
        .then(() => { etat.textContent = ""; }, (err) => { etat.textContent = `PDF impossible : ${err.message || err}`; })
        .finally(() => { t.disabled = false; });
    }
  };
  return fin;
}

// Choisir une image parmi Mes documents (vignettes, la plus récente d'abord).
async function choisirImageDocs(ok) {
  const imgs = (await res.lister().catch(() => [])).filter((f) => res.genre(f) === "image" && f.blob);
  const urls = imgs.map((f) => URL.createObjectURL(f.blob));
  openModal(`<h2>${picto("image")} Choisir une image</h2>
    ${imgs.length ? `<div class="gen-img-grille">${imgs.map((f, i) => `<button type="button" data-img="${i}" title="${esc(f.nom)}"><img src="${urls[i]}" alt=""><span>${esc(f.nom)}</span></button>`).join("")}</div>`
    : `<p class="hint">Aucune image dans Mes documents pour l'instant. Utilise « Importer » pour en prendre une sur l'appareil.</p>`}
    <div class="actions"><button type="button" data-close class="ghost">Annuler</button></div>`, (m) => {
    m.classList.add("modal-large");
    m.onclick = (e) => { const b = e.target.closest("[data-img]"); if (!b) return; const f = imgs[+b.dataset.img]; closeModal(); ok(f); };
  }, () => urls.forEach((u) => URL.revokeObjectURL(u)));
}

// ---------- CALENDRIER SCOLAIRE ----------
const isoLocal = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const addDays = (s, n) => { const d = new Date(s + "T12:00"); d.setDate(d.getDate() + n); return isoLocal(d); };
const fmtLong = (s) => new Date(s + "T12:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
const fmtCourt = (s) => new Date(s + "T12:00").toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
const capit = (s) => s.charAt(0).toUpperCase() + s.slice(1);
function calendrierCourant() { return calendrierPour(anneeScolaire()); }
function calendrierPour(annee) {
  const cal = CALENDRIERS[annee];
  const zone = state.reglages.zone;
  if (!cal || !zone) return null;
  const vac = cal.vacances.map((v) => ({ nom: v.nom, debut: v[zone][0], reprise: v[zone][1] }));
  const y1 = +annee.slice(0, 4);
  const feries = [...joursFeries(y1), ...joursFeries(y1 + 1)];
  // Périodes : de la rentrée (ou d'une reprise) jusqu'au dernier jour avant les vacances suivantes
  const bornes = [cal.rentree, ...vac.map((v) => v.reprise)];
  const fins = [...vac.map((v) => addDays(v.debut, -1)), addDays(cal.ete, -1)];
  const periodes = bornes.map((d, i) => {
    // Semaines de classe commencées (une rentrée un mardi compte pour une semaine), comme la progression
    const semaines = Math.floor(Math.round((new Date(fins[i] + "T12:00") - new Date(lundiDe(d) + "T12:00")) / 864e5) / 7) + 1;
    return { n: i + 1, debut: d, fin: fins[i], semaines };
  });
  return { ...cal, zone, vac, feries, periodes };
}
const NOMS_VAC = { Toussaint: "Vacances de la Toussaint", "Noël": "Vacances de Noël", Hiver: "Vacances d'hiver", Printemps: "Vacances de printemps" };
function statutJour(dateISO) {
  const c = calendrierCourant();
  const day = new Date(dateISO + "T12:00").getDay();
  if (c) {
    const v = c.vac.find((v) => dateISO >= v.debut && dateISO < v.reprise);
    if (v) return { type: "vacances", nom: NOMS_VAC[v.nom] ?? v.nom };
    if (dateISO < c.rentree || dateISO >= c.ete) return { type: "vacances", nom: "Vacances d'été" };
    const f = c.feries.find((f) => f.date === dateISO);
    if (f) return { type: "ferie", nom: `${f.nom} (jour férié)` };
    const p = c.pontsOfficiels.find((p) => p.date === dateISO);
    if (p) return { type: "ferie", nom: p.nom };
  }
  if (day === 0 || day === 6) return { type: "weekend", nom: "Week-end" };
  return null;
}
function prochainesVacances(dateISO) {
  const c = calendrierCourant(); if (!c) return null;
  const v = [...c.vac.map((v) => ({ nom: v.nom, debut: v.debut })), { nom: "été", debut: c.ete }].find((v) => v.debut > dateISO);
  if (!v) return null;
  const jours = Math.round((new Date(v.debut + "T12:00") - new Date(dateISO + "T12:00")) / 864e5);
  const nom = { "Toussaint": "de la Toussaint", "Noël": "de Noël", "Hiver": "d'hiver", "Printemps": "de printemps", "été": "d'été" }[v.nom] ?? v.nom;
  return { nom, jours };
}
// ---------- calendrier de classe : sorties, photos, spectacles, conseils, rencontres parents, intervenants ----------
// Rangé dans reglages.evenements. { id, date, heure?, type, titre, note? }
const TYPES_EVT = { sortie: [ico("evt-sortie"), "Sortie"], photos: [ico("evt-photos"), "Photos de classe"], spectacle: [ico("evt-spectacle"), "Spectacle"], conseil: [ico("evt-conseil"), "Conseil"], parents: [ico("evt-parents"), "Rencontre parents"], intervenant: [ico("evt-intervenant"), "Intervenant"], autre: [ico("evt-autre"), "Autre"] };
const evenements = () => (state.reglages.evenements ?? []).slice().sort((a, b) => (a.date + (a.heure || "")).localeCompare(b.date + (b.heure || "")));
const evenementsDu = (date) => evenements().filter((e) => e.date === date);
const evtTitre = (e) => e.titre || TYPES_EVT[e.type]?.[1] || "Événement";
const evtPuce = (e, avecDate = false) => `<span class="evt-ico">${TYPES_EVT[e.type]?.[0] ?? ico("evt-autre")}</span> ${avecDate ? `<b>${esc(fmtCourt(e.date))}</b> · ` : ""}${esc(evtTitre(e))}${e.heure ? ` · ${+e.heure.slice(0, 2)} h${e.heure.slice(3) !== "00" ? " " + esc(e.heure.slice(3)) : ""}` : ""}`;
function editEvenement(e, apres) {
  const isNew = !e.id;
  e = { type: "sortie", date: isoLocal(new Date()), ...e };
  openModal(`
    <h2>${isNew ? "Nouvel événement" : "Modifier l'événement"}</h2>
    <div class="seg wrap" id="evType">${Object.entries(TYPES_EVT).map(([k, [ico, t]]) => `<button type="button" data-ev="${k}" class="${k === e.type ? "on" : ""}">${ico} ${t}</button>`).join("")}</div>
    <form id="f">
      <label>Titre (facultatif)<input name="titre" value="${esc(e.titre ?? "")}" placeholder="ex. Musée des Beaux-Arts, conseil d'école du 2e trimestre"></label>
      <div class="row"><label>Date<input type="date" name="date" value="${esc(e.date)}" required></label><label>Heure (facultatif)<input type="time" name="heure" value="${esc(e.heure ?? "")}"></label></div>
      <label>Note (facultatif)<textarea name="note" rows="2" placeholder="Prévoir pique-nique, autorisations, intervenant à accueillir…">${esc(e.note ?? "")}</textarea></label>
      <div class="actions">${isNew ? "" : `<button type="button" class="danger" id="del">Supprimer</button>`}<button type="button" data-close class="ghost">Annuler</button><button class="primary">Enregistrer</button></div>
    </form>`, (m) => {
    let type = e.type;
    $("#evType", m).onclick = (ev) => { const b = ev.target.closest("[data-ev]"); if (!b) return; type = b.dataset.ev; $$("#evType button", m).forEach((x) => x.classList.toggle("on", x === b)); };
    $("#f", m).onsubmit = (ev) => {
      ev.preventDefault();
      const d = formData(ev.target), L = (state.reglages.evenements ??= []);
      const val = { type, titre: d.titre, date: d.date, heure: d.heure, note: d.note };
      if (isNew) L.push({ id: uid(), ...val }); else Object.assign(L.find((x) => x.id === e.id), val);
      save("reglages"); closeModal(true); apres();
    };
    $("#del", m)?.addEventListener("click", () => { state.reglages.evenements = (state.reglages.evenements ?? []).filter((x) => x.id !== e.id); save("reglages"); closeModal(true); apres(); });
  });
}
function evenementsHTML() {
  const today = isoLocal(new Date()), L = evenements(), avenir = L.filter((e) => e.date >= today), passes = L.filter((e) => e.date < today).reverse();
  const ligne = (e) => `<button class="evt-ligne" data-evt="${e.id}">${evtPuce(e)}<span class="hint">${esc(capit(fmtLong(e.date)))}${e.note ? ` · ${esc(e.note)}` : ""}</span></button>`;
  let mois = "";
  return `<div class="sheet evts"><div class="label-row"><h3>Événements de la classe</h3><button class="primary small" id="evAdd">+ Événement</button></div>
    ${avenir.length ? avenir.map((e) => { const m = new Date(e.date + "T12:00").toLocaleDateString("fr-FR", { month: "long", year: "numeric" }); const h = m !== mois ? `<h4 class="evt-mois">${capit(m)}</h4>` : ""; mois = m; return h + ligne(e); }).join("")
      : `<p class="hint">Aucun événement à venir.${aide("Sorties, photos de classe, spectacles, conseils, rencontres avec les parents, intervenants : ajoute-les ici, ils s'affichent aussi le jour même dans le cahier journal et sur l'accueil.")}</p>`}
    ${passes.length ? `<details class="evt-passes"><summary>Passés (${passes.length})</summary>${passes.map(ligne).join("")}</details>` : ""}</div>`;
}
function viewCalendrier() {
  const c = calendrierCourant();
  const zoneSel = `<div class="seg">${["A", "B", "C"].map((z) => `<button data-zone="${z}" class="${state.reglages.zone === z ? "on" : ""}">Zone ${z}</button>`).join("")}</div>`;
  if (!c) {
    app.innerHTML = `${evenementsHTML()}<div class="sheet"><h2>Ton calendrier scolaire</h2>
      ${CALENDRIERS[anneeScolaire()] ? `<p>Choisis ta zone pour afficher les vacances et calculer les périodes.</p>${zoneSel}<p class="hint">Zone A : ${ZONES.A}.<br>Zone B : ${ZONES.B}.<br>Zone C : ${ZONES.C}.</p>` : `<p>Le calendrier de l'année ${anneeScolaire()} n'est pas encore dans l'application.</p>`}</div>`;
  } else {
    const today = isoLocal(new Date());
    app.innerHTML = `
      ${evenementsHTML()}
      <h3 class="cal-titre">Vacances et périodes</h3>
      <div class="toolbar">${zoneSel}<span class="hint grow">Année ${anneeScolaire()} · ${esc(ZONES[c.zone])}</span></div>
      <div class="periods-cal">${c.periodes.map((p, i) => `
        <div class="pcal ${today >= p.debut && today <= p.fin ? "now" : ""}">
          <div class="pcal-n">Période ${p.n}</div>
          <div class="pcal-dates">${fmtCourt(p.debut)} → ${fmtCourt(p.fin)}</div>
          <div class="pcal-w">${p.semaines} semaines</div>
        </div>${c.vac[i] ? `<div class="vcal">${picto("palmtree")} ${NOMS_VAC[c.vac[i].nom] ?? c.vac[i].nom}<span>${fmtCourt(c.vac[i].debut)} → reprise ${fmtCourt(c.vac[i].reprise)}</span></div>` : `<div class="vcal">${picto("sun")} Été<span>à partir du ${fmtCourt(c.ete)}</span></div>`}`).join("")}</div>
      <div class="sheet" style="margin-top:16px"><h3>Jours sans classe${aide(`Source : calendrier scolaire officiel (arrêté du 22 octobre 2025), service-public.gouv.fr. Les périodes sont calculées par l'application.`)}</h3>
        <ul class="feries">${[...c.feries.filter((f) => f.date >= c.rentree && f.date < c.ete && ![0, 6].includes(new Date(f.date + "T12:00").getDay()) && !c.vac.some((v) => f.date >= v.debut && f.date < v.reprise)), ...c.pontsOfficiels].sort((a, b) => a.date.localeCompare(b.date)).map((f) => `<li><b>${capit(fmtLong(f.date))}</b> · ${esc(f.nom)}</li>`).join("")}</ul></div>`;
  }
  app.onclick = (e) => {
    const z = e.target.closest("[data-zone]"); if (z) { state.reglages.zone = z.dataset.zone; save("reglages"); viewCalendrier(); }
    if (e.target.closest("#evAdd")) editEvenement({}, viewCalendrier);
    const ev = e.target.closest("[data-evt]"); if (ev) editEvenement(state.reglages.evenements.find((x) => x.id === ev.dataset.evt), viewCalendrier);
  };
}

// ---------- CAHIER JOURNAL ----------
const jourDe = (date) => JOURS_JS[new Date(date + "T12:00").getDay()];
const parDebut = (a, b) => a.debut.localeCompare(b.debut);
// Créneaux d'un jour : ceux de l'emploi du temps type, sauf si ce jour a été adapté dans le cahier journal (J.slots).
function creneauxDuJour(date) {
  const perso = state.journal[date]?.slots;
  return [...(perso ?? slotsEdt(edtDuJour(date).id).filter((s) => s.jour === jourDe(date)))].sort(parDebut);
}
const lundiDe = (date) => addDays(date, -((new Date(date + "T12:00").getDay() + 6) % 7));
function jourRempli(J) {
  if (!J) return false;
  if (J.slots || J.notes?.trim()) return true;
  return Object.values(J.creneaux ?? {}).some((c) => c.ficheId || c.fait || c.statut || c.notes?.trim() || c.objectif?.trim() || c.differenciation?.trim() || c.competences?.length || c.supports?.length);
}
// Copie un jour du cahier journal vers une autre date (remplace son contenu). Les cases « Fait » repartent vides.
function copierJour(src, dst) {
  const C = structuredClone(state.journal[src]);
  for (const c of Object.values(C.creneaux ?? {})) { delete c.fait; delete c.statut; delete c.reporteVers; delete c.reporteDe; }
  delete C.imprevu;
  // Les contenus sont rangés par créneau : vers un autre jour de la semaine, on emporte aussi les horaires.
  if (!C.slots && jourDe(src) !== jourDe(dst)) C.slots = structuredClone(creneauxDuJour(src));
  C.slots?.forEach((s) => { s.jour = jourDe(dst); });
  state.journal[dst] = { creneaux: C.creneaux ?? {}, notes: C.notes ?? "", ...(C.slots ? { slots: C.slots } : {}) };
}
function dupliquerJournal(date) {
  let mode = "jour";
  const sources = () => (mode === "jour" ? [date] : [0, 1, 2, 3, 4, 5].map((i) => addDays(lundiDe(date), i))).filter((d) => jourRempli(state.journal[d]));
  openModal(`
    <h2>Dupliquer le cahier journal${aide(`Copie les horaires, les fiches, les objectifs, compétences et différenciation, et les remarques. Les cases « Fait » sont décochées. Les devoirs ne sont pas copiés.`)}</h2>
    <div class="seg" id="qui"><button type="button" data-q="jour" class="on">Ce jour</button><button type="button" data-q="semaine">Toute la semaine</button></div>
    <label><span id="lbl">Vers le</span><input type="date" id="cible" value="${addDays(date, 7)}"></label>
    <p class="err" id="warn"></p>
    <div class="actions"><button type="button" data-close class="ghost">Annuler</button><button type="button" class="primary" id="go">Dupliquer</button></div>`, (m) => {
    const cible = $("#cible", m), warn = $("#warn", m), go = $("#go", m);
    const destination = (d) => (mode === "jour" ? cible.value : addDays(lundiDe(cible.value), (new Date(d + "T12:00").getDay() + 6) % 7));
    const maj = () => {
      $$("#qui button", m).forEach((b) => b.classList.toggle("on", b.dataset.q === mode));
      $("#lbl", m).textContent = mode === "jour" ? "Vers le" : "Vers la semaine du";
      const src = sources();
      const memeDate = cible.value && src.some((d) => destination(d) === d);
      const ecrase = cible.value && src.filter((d) => jourRempli(state.journal[destination(d)])).length;
      warn.textContent = !src.length ? (mode === "jour" ? "Ce jour est vide : rien à copier." : "Cette semaine est vide : rien à copier.")
        : memeDate ? "Choisis une autre date." : ecrase ? `${mode === "jour" ? "Ce jour contient" : `${ecrase} jour(s) de cette semaine contiennent`} déjà quelque chose : ce sera remplacé.` : "";
      go.disabled = !src.length || !cible.value || memeDate;
    };
    $("#qui", m).onclick = (e) => { const b = e.target.closest("[data-q]"); if (b) { mode = b.dataset.q; maj(); } };
    cible.oninput = maj;
    go.onclick = () => {
      const src = sources(); if (!src.length || !cible.value) return;
      for (const d of src) copierJour(d, destination(d));
      save("journal"); closeModal(true);
      location.hash = `#/journal/${destination(mode === "jour" ? date : src[0])}`;
    };
    maj();
  });
}
// Supports d'une séance (c.supports) : liens (synchronisés) et fichiers rangés dans « Mes ressources » (restent sur l'appareil).
let urlsJournal = [];
const lienPropre = (u) => { u = String(u || "").trim(); if (/^www\./i.test(u)) u = "https://" + u; try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : ""; } catch { return ""; } };
const nomLien = (u) => { try { const x = new URL(u); return x.hostname.replace(/^www\./, "") + (x.pathname.length > 1 ? x.pathname.replace(/\/$/, "").slice(0, 30) : ""); } catch { return u; } };
function supportsHTML(c) {
  const sup = c.supports ?? [];
  return `<div class="jt-sup">${sup.map((x) => `<span class="sup">${x.type === "lien"
      ? `<a href="${esc(x.url)}" target="_blank" rel="noopener" title="${esc(x.url)}">${picto("link")} ${esc(x.titre || nomLien(x.url))}</a><span class="print-only">${esc(x.url)}</span>`
      : `<a href="#/ressources/${esc(x.resId)}" title="Ouvrir">${x.genre === "image" ? `<img data-vig="${esc(x.resId)}" alt="">` : res.ICONES[x.genre] ?? picto("folder")} ${esc(x.nom)}</a>`}<button type="button" class="x no-print" data-rmsup="${esc(x.id)}" aria-label="Retirer" title="Retirer de la séance (le fichier reste dans Mes documents)">×</button></span>`).join("")}<button type="button" class="ghost small no-print" data-addsup>${picto("paperclip")} Support</button></div>`;
}
// Ajoute à une séance des fichiers (rangés dans Mes ressources), un fichier existant ou un lien.
async function ajouterSupports(c, { files = [], url = "", titre = "", resId = "" }, dossier) {
  const sup = (c.supports ??= []);
  let n = 0;
  for (const file of files) {
    const f = { id: uid(), nom: file.name || "image.png", type: file.type, taille: file.size, dossier, ajoute: new Date().toISOString(), blob: file };
    try { await res.enregistrer(f); sup.push({ id: uid(), type: "fichier", resId: f.id, nom: f.nom, genre: res.genre(f) }); n++; }
    catch (e) { alert(`« ${f.nom} » n'a pas pu être enregistré (${/quota/i.test(e?.name + e?.message) ? "plus assez de place sur l'appareil" : e?.message || e}).`); }
  }
  if (resId) { const f = await res.lire(resId); if (f) { sup.push({ id: uid(), type: "fichier", resId, nom: f.nom, genre: res.genre(f) }); n++; } }
  const u = lienPropre(url); if (u) { sup.push({ id: uid(), type: "lien", url: u, titre: titre.trim() }); n++; }
  return n;
}
const depuisTransfert = (dt) => {
  const files = [...(dt?.files || [])];
  if (files.length) return { files };
  const uri = (dt?.getData("text/uri-list") || "").split(/\r?\n/).find((l) => l && !l.startsWith("#")) || "";
  const txt = dt?.getData("text/plain") || "";
  return { url: uri || (lienPropre(txt) ? txt : "") };
};
function choisirSupport(c, dossier, apres) {
  openModal(`
    <h2>Ajouter un support</h2>
    <div class="sup-drop" id="supDrop"><p>Glisse ici un fichier ou une image, ou colle une capture (Ctrl+V).</p>
      <label class="btn ghost">Choisir un fichier<input type="file" id="supFile" multiple hidden></label></div>
    <div class="row sup-lien"><input id="supUrl" placeholder="Lien : https://…" inputmode="url"><input id="supTit" placeholder="Nom (facultatif)"><button type="button" class="primary" id="supOk">Ajouter le lien</button></div>
    <div id="supRes"></div>
    <p class="hint">Les fichiers sont rangés dans <a href="#/ressources">Mes documents</a> (dossier « ${esc(dossier)} ») et restent sur cet appareil. Les liens suivent ton compte.</p>
    <p class="err" id="supErr"></p>
    <div class="actions"><button type="button" data-close class="ghost">Fermer</button></div>`, (m) => {
    const fini = (n) => { if (n) { closeModal(true); apres(); } };
    $("#supFile", m).onchange = async (e) => fini(await ajouterSupports(c, { files: [...e.target.files] }, dossier));
    $("#supOk", m).onclick = async () => {
      if (!lienPropre($("#supUrl", m).value)) { $("#supErr", m).textContent = "Ce lien n'est pas valide (il doit commencer par http:// ou https://)."; return; }
      fini(await ajouterSupports(c, { url: $("#supUrl", m).value, titre: $("#supTit", m).value }, dossier));
    };
    const z = $("#supDrop", m);
    z.ondragover = (e) => { e.preventDefault(); z.classList.add("survol"); };
    z.ondragleave = () => z.classList.remove("survol");
    z.ondrop = async (e) => { e.preventDefault(); e.stopPropagation(); z.classList.remove("survol"); fini(await ajouterSupports(c, depuisTransfert(e.dataTransfer), dossier)); };
    m.onpaste = async (e) => { // la modale est réutilisée : on se débranche dès qu'elle affiche autre chose
      if (!$("#supDrop", m)) { m.onpaste = null; return; }
      const files = [...(e.clipboardData?.files || [])];
      if (files.length) { e.preventDefault(); fini(await ajouterSupports(c, { files }, dossier)); }
    };
    res.lister().then((liste) => {
      if (!liste.length || !$("#supRes", m)) return;
      $("#supRes", m).innerHTML = `<label>Ou un fichier déjà dans Mes documents<select id="supSel"><option value="">— Choisir —</option>${liste.map((f) => `<option value="${esc(f.id)}">${esc((f.dossier ? f.dossier + " · " : "") + f.nom)}</option>`).join("")}</select></label>`;
      $("#supSel", m).onchange = async (e) => { if (e.target.value) fini(await ajouterSupports(c, { resId: e.target.value }, dossier)); };
    }).catch(() => {});
  });
}
// Séances placées dans la semaine de cette date, toutes programmations de l'année confondues.
function progressionSemaine(date) {
  const out = [];
  for (const p of state.programmations) {
    p.periodes.forEach((seqs, pi) => {
      const { dates, liste } = semainesPeriode(p.annee, pi); if (!dates) return;
      const wi = liste.findIndex((w) => date >= w.lundi && date <= addDays(w.lundi, 6)); if (wi < 0) return;
      seqs.forEach((s, si) => s.seances.forEach((se, k) => { if (se.semaine === wi) out.push({ p, pi, s, se, cle: `${p.id}:${pi}:${si}:${k}`, titre: se.titre || `Séance ${k + 1}` }); }));
      const note = p.semNotes?.[`${pi}:${wi}`]; if (note) out.push({ p, pi, note });
    });
  }
  return out;
}
const seancesUtilisees = () => new Set(Object.values(state.journal).flatMap((j) => Object.values(j.creneaux ?? {}).map((c) => c.seance)).filter(Boolean));
// Une programmation correspond à un cours : même matière (nom exact ou matière reconnue) et niveau compatible.
const progVaSur = (p, s) => { const dp = (p.discipline || "").trim().toLowerCase(), d = (disciplineDe(s) || s.discipline || "").toLowerCase();
  return !!dp && (dp === d || dp === (s.discipline || "").trim().toLowerCase()) && (!s.niveau || !p.niveau || p.niveau === s.niveau); };
// Met une séance de progression dans un créneau du journal, sans écraser ce qui y est déjà écrit.
function appliquerSeance(c, x) {
  Object.assign(c, { seance: x.cle, notes: c.notes?.trim() ? c.notes : x.titre, objectif: c.objectif?.trim() ? c.objectif : x.se.objectif || "" });
  if (!c.competences?.length && x.s.competences?.length) c.competences = [...x.s.competences];
  if (!c.ficheId && x.se.ficheId && state.fiches.some((f) => f.id === x.se.ficheId)) c.ficheId = x.se.ficheId;
}
// ---------- bilan des séances : fait / à reporter / modifié, et décalage au prochain cours ----------
const STATUTS = [["fait", "✓", "Fait"], ["reporter", picto("redo-2"), "À reporter"], ["modifie", picto("pencil"), "Modifié"]];
const CONTENU = ["ficheId", "notes", "objectif", "competences", "differenciation", "supports", "seance"];
const contenuDe = (c) => Object.fromEntries(CONTENU.filter((k) => c?.[k] != null).map((k) => [k, structuredClone(c[k])]));
const contenuVide = (c) => !c || !(c.ficheId || c.notes?.trim() || c.objectif?.trim() || c.differenciation?.trim() || c.competences?.length || c.supports?.length || c.seance);
const memeCours = (a, b) => (a.discipline || "").trim().toLowerCase() === (b.discipline || "").trim().toLowerCase() && (a.niveau || "") === (b.niveau || "");
// Prochains cours de la même matière (et du même niveau), jours de classe seulement, sur ~12 semaines.
function prochainsCours(date, slot, max = 60) {
  const jours = state.reglages.jours ?? ["Lundi", "Mardi", "Jeudi", "Vendredi"], out = [];
  for (let i = 1; i <= 84 && out.length < max; i++) {
    const d = addDays(date, i), st = statutJour(d);
    if (!state.journal[d]?.slots && (!jours.includes(jourDe(d)) || (st && st.type !== "weekend"))) continue;
    if (state.journal[d]?.imprevu?.journee) continue;
    for (const s of creneauxDuJour(d)) if (memeCours(s, slot)) out.push({ date: d, sid: s.id });
  }
  return out;
}
// Décale le contenu d'une séance au prochain cours de la matière ; les séances suivantes glissent d'un cran
// jusqu'au premier cours encore vide. Renvoie la date du cours qui reçoit la séance, ou null.
function decalerSeance(date, slot, suite = false) {
  const src = state.journal[date]?.creneaux?.[slot.id];
  if (contenuVide(src)) return null;
  const occ = prochainsCours(date, slot);
  const cr = (o) => ((state.journal[o.date] ??= { creneaux: {}, notes: "" }).creneaux[o.sid] ??= {});
  const e = occ.findIndex((o) => contenuVide(state.journal[o.date]?.creneaux?.[o.sid]));
  if (e < 0) return null;
  for (let i = e; i > 0; i--) { const c = cr(occ[i]); for (const k of CONTENU) delete c[k]; Object.assign(c, contenuDe(cr(occ[i - 1]))); }
  const c0 = cr(occ[0]); for (const k of CONTENU) delete c0[k]; Object.assign(c0, contenuDe(src)); c0.reporteDe = date;
  // suite (bilan du soir, « Pas fini ») : la séance a eu lieu, c'est sa suite qui part au prochain cours.
  if (suite) { delete c0.reporteDe; c0.suiteDe = date; src.statut = "modifie"; src.fait = false; src.suiteVers = occ[0].date; delete src.reporteVers; }
  else { src.statut = "reporter"; src.fait = false; src.reporteVers = occ[0].date; delete src.suiteVers; }
  return occ[0].date;
}
// ---------- mode imprévu : absence, sortie, école fermée ----------
const IMPREVUS = { absent: [ico("ip-absent"), "Je suis absent·e"], sortie: [ico("evt-sortie"), "Sortie ou événement"], ferme: [ico("ip-ferme"), "École fermée (météo, grève…)"] };
function modeImprevu(date, slots, apres) {
  const J = (state.journal[date] ??= { creneaux: {}, notes: "" });
  let type = "absent";
  openModal(`
    <h2>${picto("zap")} Imprévu</h2>
    <div class="seg wrap" id="ipType">${Object.entries(IMPREVUS).map(([k, [ico, t]]) => `<button type="button" data-ip="${k}">${ico} ${t}</button>`).join("")}</div>
    <label id="ipLibL">Quoi ?<input id="ipLib" placeholder="ex. Sortie au musée, spectacle, intervenant"></label>
    <div class="field"><span class="field-label">Quand ?</span><div class="seg wrap" id="ipQuand"><button type="button" data-q="journee" class="on">Toute la journée</button><button type="button" data-q="matin">Matin</button><button type="button" data-q="aprem">Après-midi</button><button type="button" data-q="heures">Horaires</button></div></div>
    <div class="row" id="ipH" hidden><label>De<input type="time" id="ipD" value="13:30"></label><label>À<input type="time" id="ipF" value="16:30"></label></div>
    <label class="check"><input type="checkbox" id="ipDec"> Décaler les séances prévues au prochain cours de chaque matière</label>
    <p class="hint" id="ipAide"></p>
    <div class="actions"><button type="button" data-close class="ghost">Annuler</button><button type="button" class="primary" id="ipOk">Valider</button></div>`, (m) => {
    let quand = "journee";
    const plage = () => (quand === "matin" ? ["00:00", "12:00"] : quand === "aprem" ? ["12:00", "23:59"] : quand === "heures" ? [$("#ipD", m).value, $("#ipF", m).value] : ["00:00", "23:59"]);
    const touches = () => { const [d, f] = plage(); return slots.filter((s) => s.debut < f && s.fin > d); };
    const maj = () => {
      $$("#ipType button", m).forEach((b) => b.classList.toggle("on", b.dataset.ip === type));
      $$("#ipQuand button", m).forEach((b) => b.classList.toggle("on", b.dataset.q === quand));
      $("#ipH", m).hidden = quand !== "heures"; $("#ipLibL", m).hidden = type !== "sortie";
      const n = touches().filter((s) => !contenuVide(J.creneaux[s.id])).length;
      $("#ipAide", m).innerHTML = (type === "absent" ? "Tu pourras préparer le lien pour ton ou ta remplaçant·e juste après. Coche « Décaler » seulement si personne ne fait la classe. " : "")
        + `${touches().length} créneau(x) concerné(s), dont ${n} avec une séance prévue.`;
    };
    $("#ipType", m).onclick = (e) => { const b = e.target.closest("[data-ip]"); if (!b) return; type = b.dataset.ip; $("#ipDec", m).checked = type !== "absent"; maj(); };
    $("#ipQuand", m).onclick = (e) => { const b = e.target.closest("[data-q]"); if (b) { quand = b.dataset.q; maj(); } };
    m.oninput = (e) => { if (!$("#ipType", m)) { m.oninput = null; return; } if (e.target.type === "time") maj(); };
    $("#ipOk", m).onclick = () => {
      const [d, f] = plage();
      J.imprevu = { type, libelle: $("#ipLib", m).value.trim(), journee: quand === "journee", debut: d, fin: f, quand };
      const dates = [];
      for (const s of touches()) {
        const c = (J.creneaux[s.id] ??= {});
        if ($("#ipDec", m).checked) { const x = decalerSeance(date, s); if (x) dates.push(x); else if (!contenuVide(c)) { c.statut = "reporter"; c.fait = false; } }
      }
      save("journal"); closeModal(true);
      if (type === "absent") location.hash = `#/partager/${date}`; else apres();
    };
    maj();
  });
}
function viewJournal(dateISO) {
  const date = dateISO || isoLocal(new Date());
  urlsJournal.forEach((u) => URL.revokeObjectURL(u)); urlsJournal = [];
  if (!dateISO) { location.replace(`#/journal/${date}`); return; }
  const jour = jourDe(date);
  const slots = creneauxDuJour(date);
  const st = statutJour(date);
  const J = (state.journal[date] ??= { creneaux: {}, notes: "" });
  const perso = !!J.slots;
  const app_ = state.appel[date];
  const absents = app_ ? elevesClasse().filter((e) => app_.matin?.[e.id] === "A" || app_.aprem?.[e.id] === "A") : [];
  const fichesDuJour = state.fiches.filter((f) => f.date === date && f.genre !== "ateliers");
  // Maternelle : sur un créneau d'ateliers, ce que fait chaque groupe ce jour-là (fiche « Ateliers de la semaine »).
  const fAt = ateliersDe(lundiDe(date));
  const estAtelier = (s) => s.organisation === "ateliers" || /atelier/i.test(`${s.discipline} ${s.libelle ?? ""}`);
  const ateliersHTML = (s) => {
    if (!estAtelier(s) || !(fAt || aMaternelle())) return "";
    if (!fAt) return `<div class="jt-at no-print">${picto("layout-grid")} <button type="button" class="link" data-atnew>Préparer les ateliers de cette semaine</button></div>`;
    const r = ateliersDuCreneau(fAt, jour, slots.filter(estAtelier), s);
    if (r?.repos) return "";
    if (!r?.lignes.some((l) => l.a)) { const fait = fAt.temps.some((t) => Object.values(t.rotation ?? {}).some((x) => Object.keys(x).length));
      return `<div class="jt-at no-print">${picto("layout-grid")} <a href="#/fiches/${fAt.id}">Ateliers de la semaine</a> <span class="hint">: ${fait ? "pas d'atelier sur ce passage" : "rotation à faire"}</span></div>`; }
    return `<div class="jt-at"><a href="#/fiches/${fAt.id}">${picto("layout-grid")} ${esc(r.t.nom)}</a>${r.lignes.map((l) => `<span class="jt-atg" style="--g:${l.g.couleur}"><i></i>${esc(l.g.nom)} : ${texteLigne(l, esc)}</span>`).join("")}</div>`;
  };
  const ficheOpts = (sel, disc) => {
    // Les fiches d'ateliers ne se lient pas à un créneau : le créneau d'ateliers montre déjà ceux de sa semaine.
    const list = [...state.fiches].filter((f) => f.genre !== "ateliers" || f.id === sel).sort((a, b) => (b.discipline === disc) - (a.discipline === disc));
    return `<option value="">— Aucune fiche —</option>` + list.map((f) => `<option value="${f.id}" ${f.id === sel ? "selected" : ""}>${esc(f.titre)}${f.discipline ? ` (${esc(f.discipline)})` : ""}</option>`).join("");
  };
  const recentsJ = competencesRecentes(null, date);
  const ctxCreneau = (s, c) => { const f = state.fiches.find((x) => x.id === c.ficheId), d = disciplineDe(s);
    return { discipline: d, niveaux: s.niveau ? [s.niveau] : niveauxClasse(), domaine: [s.discipline !== d ? s.discipline : "", s.libelle].join(" "),
      texte: [c.notes, c.objectif, f?.titre, f?.domaine].join(" "), annee: anneeDeDate(date), exclus: c.competences ?? [], recents: recentsJ }; };
  const peda = (c, s) => {
    const rempli = c.objectif?.trim() || c.competences?.length || c.differenciation?.trim();
    const sg = c.competences?.length ? [] : suggestionsPour(ctxCreneau(s, c), 3);
    return `<details class="jt-peda${rempli ? "" : " vide"}" ${rempli ? "open" : ""}><summary>${picto("target")} Objectif, compétences, différenciation${!rempli && sg.length ? ` <span class="sugg-n">${picto("sparkles")} ${sg.length} proposée${sg.length > 1 ? "s" : ""}</span>` : ""}</summary>
      <label>Objectif<textarea data-p="objectif" rows="1" placeholder="À la fin de la séance, les élèves sauront…">${esc(c.objectif ?? "")}</textarea></label>
      <div class="label-row"><span>Compétences</span><span class="colle no-print">${iaVisible() && !contenuVide(c) ? `<button type="button" class="ghost small ico-tel jt-turing" data-objia title="Turing écrit l'objectif et trouve les compétences d'après ce que tu as écrit">${picto("sparkles")} Avec Turing</button>` : ""}<button type="button" class="ghost small" data-addc>+ Insérer</button></span></div>
      <div class="chips">${compChips(c.competences ?? [], true) || `<span class="hint no-print">Aucune.</span>`}</div>
      ${suggHTML(sg)}
      <label>Différenciation<textarea data-p="differenciation" rows="1" placeholder="Aides, groupes, adaptations…">${esc(c.differenciation ?? "")}</textarea></label></details>`;
  };
  const prevues = progressionSemaine(date).filter((x) => x.se);
  const utilisees = seancesUtilisees();
  const suggestionPour = (s) => prevues.find((x) => !utilisees.has(x.cle) && progVaSur(x.p, s));
  const sugg = Object.fromEntries(slots.map((s) => [s.id, contenuVide(J.creneaux[s.id]) ? suggestionPour(s) : null]).filter(([, x]) => x));
  const suggestionHTML = (s, c) => { const x = sugg[s.id]; if (!x) return "";
    return `<div class="jt-sugg no-print">${picto("calendar-days")} Prévu : <b>${esc(x.s.titre || "Séquence")}</b> · ${esc(x.titre)} <button class="pill" data-utiliser="${s.id}">Utiliser</button></div>`; };
  const ip = J.imprevu;
  const imprevuTouche = (s) => ip && s.debut < ip.fin && s.fin > ip.debut;
  const cellule = (s, html) => (perso ? `<button class="jt-edit" data-slot="${s.id}" title="Modifier ce créneau pour ce jour">${html}</button>` : html);
  app.innerHTML = `
    <div class="toolbar no-print">
      ${choixVueJournal(date, false)}
      <span class="colle jt-nav"><a class="btn ghost" href="#/journal/${addDays(date, -1)}" aria-label="Jour précédent">${picto("chevron-left")}</a><input type="date" id="dp" value="${date}"><a class="btn ghost" href="#/journal/${addDays(date, 1)}" aria-label="Jour suivant">${picto("chevron-right")}</a><a class="btn ghost" href="#/journal/${isoLocal(new Date())}">Aujourd'hui</a></span>
      <span class="grow"></span>
      ${iaVisible() && slots.some((s) => !contenuVide(J.creneaux[s.id])) ? `<button class="ghost ico-tel" id="jtObjIA" title="Turing écrit l'objectif et trouve les compétences de chaque séance écrite ce jour">${picto("target")} Objectifs et compétences</button>` : ""}
      <button class="primary" id="jtRemplir">${picto("sparkles")} Remplir<span class="pc-seul"> ma semaine</span></button>
      <span class="colle jt-actions"><a class="btn ghost ico-tel" href="#/partager/${date}" title="Partager la journée">${picto("share")} Partager la journée</a><button class="ghost ico-tel" id="imprevu" title="Imprévu">${picto("zap")} Imprévu</button><button class="ghost ico-tel" id="dup" title="Dupliquer">${picto("copy")} Dupliquer</button><button class="ghost ico-tel" id="pmenu" title="Imprimer ou PDF">${picto("printer")} Imprimer ou PDF</button></span>
    </div>
    <div class="sheet journal">
      <h2 class="journal-date">${capit(fmtLong(date))}</h2>
      ${st && st.type !== "weekend" ? `<div class="banner-soft">${picto("palmtree")} ${esc(st.nom)}</div>` : ""}
      ${evenementsDu(date).map((e) => `<a class="banner-evt" href="#/calendrier">${evtPuce(e)}${e.note ? ` <span class="hint">· ${esc(e.note)}</span>` : ""}</a>`).join("")}
      ${ip ? `<div class="banner-ip">${IMPREVUS[ip.type]?.[0] ?? picto("zap")} <b>${esc(ip.type === "sortie" ? ip.libelle || "Sortie" : ip.type === "absent" ? "Absent·e" : "École fermée")}</b> · ${ip.journee ? "toute la journée" : ip.quand === "matin" ? "le matin" : ip.quand === "aprem" ? "l'après-midi" : `${esc(ip.debut)}–${esc(ip.fin)}`}
        ${ip.type === "absent" ? `<a class="pill" href="#/partager/${date}">${picto("users")} Lien pour le remplaçant</a>` : ""}<button class="link no-print" id="ipRm">Retirer</button></div>` : ""}
      ${(() => { const L = progressionSemaine(date); if (!L.length) return "";
        return `<details class="jt-prog no-print"><summary>${picto("calendar-days")} Prévu cette semaine dans tes progressions (${L.filter((x) => !x.note).length})</summary><ul>${L.map((x) => `<li><a href="#/programmations/${x.p.id}/progression" data-progper="${x.p.id}:${x.pi}"><b>${esc(x.p.discipline)}</b></a> · ${x.note ? `<i>${esc(x.note)}</i>` : `${esc(x.s.titre)} — ${esc(x.titre)}`}</li>`).join("")}</ul></details>`; })()}
      <div class="journal-meta">${elevesClasse().length ? `<a href="#/appel/${date}" class="chip-link">${picto("users")} ${app_ ? `${elevesClasse().length - absents.length} présent(s), ${absents.length} absent(s)${absents.length ? " : " + absents.map((e) => esc(e.prenom)).join(", ") : ""}` : "Faire l'appel"}</a>` : ""}</div>
      ${rsAnnul && date >= rsAnnul.lundi && date <= addDays(rsAnnul.lundi, 6) ? `<p class="banner-soft jt-rs no-print">${picto("circle-check")} ${rsAnnul.n} séance${rsAnnul.n > 1 ? "s" : ""} placée${rsAnnul.n > 1 ? "s" : ""} dans ta semaine. <button class="link" id="rsAnnuler">Annuler</button></p>` : ""}
      ${Object.keys(sugg).length > 1 ? `<p class="hint jt-source no-print">${picto("calendar-days")} ${Object.keys(sugg).length} séances de tes progressions sont prévues cette semaine pour ce jour. <button class="link" id="toutRemplir">Tout remplir</button> ou <button class="link" id="jtRemplir2">remplir toute la semaine</button></p>` : ""}
      ${slots.length || perso ? `<p class="hint jt-source no-print">${perso
        ? `${picto("pencil")} Horaires adaptés pour ce jour seulement. Touche un horaire pour le modifier. <button class="link" id="reset">Reprendre l'emploi du temps</button>`
        : `Horaires repris de ton <a href="#/edt">emploi du temps</a>. <button class="link" id="adapt">Modifier pour ce jour</button>`}</p>` : ""}
      ${slots.length ? `<table class="jtable"><thead><tr><th>Horaire</th><th>Discipline</th><th>Fiche / contenu</th><th class="no-print">Bilan</th></tr></thead><tbody>
        ${slots.map((s) => { const c = J.creneaux[s.id] ?? {}; const f = state.fiches.find((x) => x.id === c.ficheId);
          const statut = c.statut ?? (c.fait ? "fait" : ""), touche = imprevuTouche(s);
          return `<tr data-s="${s.id}" style="--c:${s.couleur}" class="${statut === "fait" ? "done" : ""} ${statut ? "st-" + statut : ""} ${touche ? "ip-touche" : ""}">
            <td class="jt-time">${cellule(s, `${esc(s.debut)}<br><span class="hint">${esc(s.fin)}</span>`)}</td>
            <td class="jt-disc">${cellule(s, `<b>${esc(s.discipline)}</b>${badgeNiveau(s)}${s.libelle ? `<br><span class="hint">${esc(s.libelle)}</span>` : ""}`)}</td>
            <td><div class="row colle no-print"><select data-fiche="${s.id}">${ficheOpts(c.ficheId, s.discipline)}</select>${f ? `<a class="pill" href="#/fiches/${f.id}">Ouvrir</a>` : `<button class="pill" data-newfiche="${s.id}">+ Créer</button>`}</div>
              ${f ? `<div class="print-only"><b>${esc(f.titre)}</b>${f.objectif && !c.objectif?.trim() ? ` — ${esc(f.objectif)}` : ""}</div>` : ""}
              <textarea data-note="${s.id}" rows="2" placeholder="Contenu, remarques…">${esc(c.notes ?? "")}</textarea>
              ${suggestionHTML(s, c)}
              ${ateliersHTML(s)}
              ${supportsHTML(c)}
              ${peda(c, s)}
              ${statut === "reporter" ? `<div class="jt-report no-print">${c.reporteVers ? `${picto("redo-2")} Reportée au <a href="#/journal/${c.reporteVers}">${fmtLong(c.reporteVers)}</a>` : contenuVide(c) ? "" + picto("redo-2") + " À reporter" : `${picto("redo-2")} À reporter <button class="pill" data-decaler="${s.id}">Décaler au prochain cours de ${esc(s.discipline)}</button>`}</div>` : ""}
              ${statut === "modifie" && c.suiteVers ? `<div class="jt-report no-print">${picto("redo-2")} Pas finie, la suite est au <a href="#/journal/${c.suiteVers}">${fmtLong(c.suiteVers)}</a></div>` : ""}
              ${c.suiteDe ? `<div class="hint jt-report">${picto("undo-2")} Suite du <a href="#/journal/${c.suiteDe}">${fmtLong(c.suiteDe)}</a></div>` : ""}
              ${c.reporteDe ? `<div class="hint jt-report">${picto("undo-2")} Reportée du <a href="#/journal/${c.reporteDe}">${fmtLong(c.reporteDe)}</a></div>` : ""}</td>
            <td class="no-print jt-done"><div class="jt-statut">${STATUTS.map(([k, ico, t]) => `<button type="button" data-st="${k}" class="${statut === k ? "on" : ""}" title="${t}" aria-label="${t}" aria-pressed="${statut === k}">${ico}</button>`).join("")}</div>
              ${contenuVide(c) ? "" : `<button type="button" class="ghost small jt-dup" data-dupc="${s.id}" title="Dupliquer ce créneau sur d'autres jours">${picto("copy")}<span class="pc-seul"> Dupliquer</span></button>`}</td></tr>`; }).join("")}
        </tbody></table>` : `<div class="empty"><span>${ico("calendrier")}</span><p>${st?.type === "weekend" && !perso ? "C'est le week-end !" : `Aucun créneau ${perso ? "pour ce jour" : `le ${jour.toLowerCase()} dans ton emploi du temps`}.`}</p>${st?.type === "weekend" || perso ? "" : `<a class="primary btn" href="#/edt">Compléter l'emploi du temps</a>`}</div>`}
      ${perso || (!slots.length && st?.type !== "weekend") ? `<button class="ghost small no-print" id="addslot">+ Créneau pour ce jour seulement</button>` : ""}
      ${fichesDuJour.length ? `<p class="hint">Fiches datées de ce jour : ${fichesDuJour.map((f) => `<a href="#/fiches/${f.id}">${esc(f.titre)}</a>`).join(", ")}</p>` : ""}
      <div class="devoirs-box"><div class="label-row"><span>${picto("library")} Devoirs à donner pour le ${fmtCourt(prochainJourClasse(date))}</span><a class="link no-print" href="#/devoirs">Tous les devoirs</a></div>
        ${devoirsEditeur(prochainJourClasse(date))}</div>
      <label>Remarques du jour<textarea id="jn" rows="3">${esc(J.notes)}</textarea></label>
    </div>`;
  $("#dp").onchange = (e) => { if (e.target.value) location.hash = `#/journal/${e.target.value}`; };
  const persist = () => save("journal");
  const redraw = () => viewJournal(date);
  const C = (id) => (J.creneaux[id] ??= {});
  const adapter = () => { if (!J.slots) J.slots = structuredClone(slots); }; // copie les créneaux du jour depuis l'emploi du temps
  const cibleJour = { jourFixe: true, liste: () => (adapter(), J.slots), apres: () => { persist(); redraw(); } };
  brancherDevoirs(app, redraw);
  // vignettes des images jointes (fichier absent sur un autre appareil : ⚠️)
  $$("img[data-vig]", app).forEach((img) => res.lire(img.dataset.vig).then((f) => {
    if (!f) { img.closest("a")?.setAttribute("title", "Fichier absent de cet appareil"); img.outerHTML = picto("triangle-alert"); return; }
    const u = URL.createObjectURL(f.blob); urlsJournal.push(u); img.src = u;
  }).catch(() => {}));
  toolCleanup = () => { urlsJournal.forEach((u) => URL.revokeObjectURL(u)); urlsJournal = []; };
  const dossierDe = (sid) => slots.find((x) => x.id === sid)?.discipline || "Cahier journal";
  const zoneDe = (e) => e.target.closest?.("tr[data-s]");
  app.ondragover = (e) => {
    const tr = zoneDe(e), ty = [...(e.dataTransfer?.types || [])];
    if (!tr || !(ty.includes("Files") || ty.includes("text/uri-list"))) return;
    e.preventDefault(); $$("tr.survol", app).forEach((x) => x !== tr && x.classList.remove("survol")); tr.classList.add("survol");
  };
  app.ondragleave = (e) => { const tr = zoneDe(e); if (tr && !tr.contains(e.relatedTarget)) tr.classList.remove("survol"); };
  app.ondrop = async (e) => {
    const tr = zoneDe(e); if (!tr) return;
    e.preventDefault(); tr.classList.remove("survol");
    if (await ajouterSupports(C(tr.dataset.s), depuisTransfert(e.dataTransfer), dossierDe(tr.dataset.s))) { persist(); redraw(); }
  };
  app.oninput = (e) => {
    const t = e.target;
    if (t.dataset.dv !== undefined) return;
    if (t.dataset.note) { C(t.dataset.note).notes = t.value; persist(); }
    if (t.dataset.p) { C(t.closest("tr").dataset.s)[t.dataset.p] = t.value; persist(); }
    if (t.id === "jn") { J.notes = t.value; persist(); }
  };
  app.onchange = (e) => {
    const t = e.target;
    if (t.dataset.fiche) { lierFiche(C(t.dataset.fiche), t.value); persist(); redraw(); }
  };
  app.onclick = (e) => {
    const pp = e.target.closest("[data-progper]"); if (pp) { const [pid, pi] = pp.dataset.progper.split(":"); progPer[pid] = +pi; return; }
    const t = e.target.closest("button"); if (!t) return;
    if (t.dataset.dvadd || t.dataset.dvrm) return;
    if (t.dataset.atnew !== undefined) { location.hash = `#/fiches/ateliers/${lundiDe(date)}`; return; }
    const sid = t.closest("tr")?.dataset.s;
    if (t.dataset.addc !== undefined || (t.dataset.suggtout !== undefined && sid)) { const c = C(sid), x = ctxCreneau(slots.find((y) => y.id === sid), c);
      pickCompetences(c.competences ?? [], (ids) => { c.competences = ids; persist(); redraw(); }, { ...x, suggeres: suggestionsPour(x, 6) }); }
    if (t.dataset.sugg && sid) { const c = C(sid); c.competences = [...(c.competences ?? []), t.dataset.sugg]; persist(); redraw(); }
    if (t.dataset.rmcomp) { const c = C(sid); c.competences = (c.competences ?? []).filter((x) => x !== t.dataset.rmcomp); persist(); redraw(); }
    if (t.dataset.newfiche) {
      const s = slots.find((x) => x.id === t.dataset.newfiche), c = C(s.id);
      const f = newFiche({ titre: `${s.discipline}${s.libelle ? " – " + s.libelle : ""}`, discipline: DISCIPLINES.includes(s.discipline) ? s.discipline : disciplineDe(s) || "", niveau: s.niveau || (niveauxClasse().length === 1 ? niveauxClasse()[0] : ""), date,
        objectif: c.objectif ?? "", competences: [...(c.competences ?? [])], differenciation: c.differenciation ?? "" });
      c.ficheId = f.id; persist(); location.hash = `#/fiches/${f.id}`;
    }
    if (t.id === "adapt") { adapter(); persist(); redraw(); }
    if (t.id === "reset" && confirm("Reprendre les horaires de l'emploi du temps pour ce jour ? Les créneaux ajoutés seulement pour ce jour seront retirés.")) {
      delete J.slots;
      const ids = new Set(creneauxDuJour(date).map((s) => s.id));
      for (const k of Object.keys(J.creneaux)) if (!ids.has(k)) delete J.creneaux[k];
      persist(); redraw();
    }
    if (t.dataset.slot) editSlot(J.slots.find((s) => s.id === t.dataset.slot), cibleJour);
    if (t.id === "addslot") editSlot({ jour }, cibleJour);
    if (t.id === "dup") dupliquerJournal(date);
    if (t.dataset.dupc) dupliquerCreneau(date, slots.find((x) => x.id === t.dataset.dupc), redraw);
    if (t.id === "imprevu") modeImprevu(date, slots, redraw);
    if (t.id === "ipRm") { delete J.imprevu; persist(); redraw(); }
    if (t.dataset.st) { const c = C(sid), k = t.dataset.st; c.statut = c.statut === k || (!c.statut && c.fait && k === "fait") ? undefined : k; if (!c.statut) delete c.statut; c.fait = c.statut === "fait"; if (c.statut !== "reporter") delete c.reporteVers; persist(); redraw(); }
    if (t.dataset.decaler) { const s = slots.find((x) => x.id === t.dataset.decaler), d = decalerSeance(date, s); if (!d) alert("Aucun cours libre de cette matière dans les 12 prochaines semaines."); persist(); redraw(); }
    const utiliser = (sid2) => { const x = sugg[sid2]; if (x) appliquerSeance(C(sid2), x); };
    if (t.dataset.utiliser) { utiliser(t.dataset.utiliser); persist(); redraw(); }
    if (t.id === "toutRemplir") { Object.keys(sugg).forEach(utiliser); persist(); redraw(); }
    if (t.id === "jtRemplir" || t.id === "jtRemplir2") remplirMaSemaine(date, redraw);
    if (t.dataset.objia !== undefined && sid) { const s = slots.find((x) => x.id === sid);
      return demanderATuring(demandeObjectifsIA(date, [{ s, c: C(sid) }]), `Objectif et compétences de la séance de ${s.discipline} (${s.debut}-${s.fin})`); }
    if (t.id === "jtObjIA") { const L = slots.filter((s) => !contenuVide(J.creneaux[s.id])).map((s) => ({ s, c: J.creneaux[s.id] }));
      return demanderATuring(demandeObjectifsIA(date, L), `Objectifs et compétences de mes séances du ${fmtLong(date)}`); }
    if (t.id === "rsAnnuler" && rsAnnul) {
      for (const [d, sid, avant] of rsAnnul.snap) { const J2 = (state.journal[d] ??= { creneaux: {}, notes: "" }); if (avant) J2.creneaux[sid] = avant; else delete J2.creneaux[sid]; }
      oublierFichesAssistant(rsAnnul);
      rsAnnul = null; persist(); redraw();
    }
    if (t.dataset.addsup !== undefined) choisirSupport(C(sid), dossierDe(sid), () => { persist(); redraw(); });
    if (t.dataset.rmsup) { const c = C(sid); c.supports = (c.supports ?? []).filter((x) => x.id !== t.dataset.rmsup); persist(); redraw(); }
    if (t.id === "pmenu") return imprimerJournal(date);
  };
}
// ---------- « Remplir ma semaine » (v0.77) : les séances des progressions placées sur les cours de la semaine ----------
// Même mécanique que l'assistant d'emploi du temps : une proposition, des suggestions d'un clic, des cours verrouillables,
// « Régénérer » pour une autre disposition. Seuls les cours encore vides du cahier journal sont remplis.
// Fiches créées par l'assistant « Préparer ma semaine » : retirées quand on annule son remplissage.
function oublierFichesAssistant(a) {
  if (!a?.fiches?.length) return;
  const ids = new Set(a.fiches);
  state.fiches = state.fiches.filter((f) => !ids.has(f.id)); save("fiches");
  for (const se of a.ses ?? []) if (ids.has(se.ficheId)) delete se.ficheId;
  if (a.ses?.length) save("programmations");
}
let rsAnnul = null; // dernier remplissage, pour « Annuler » : { lundi, n, snap: [[date, sid, contenu d'avant | null]] }
// Séances des semaines précédentes de la même période, pas encore mises dans le cahier journal.
function seancesEnRetard(lundi) {
  const out = [];
  for (const p of state.programmations) p.periodes.forEach((seqs, pi) => {
    const { dates, liste } = semainesPeriode(p.annee, pi); if (!dates) return;
    const wi = liste.findIndex((w) => lundi >= w.lundi && lundi <= addDays(w.lundi, 6)); if (wi <= 0) return;
    seqs.forEach((s, si) => s.seances.forEach((se, k) => { if (typeof se.semaine === "number" && se.semaine < wi) out.push({ p, pi, s, se, cle: `${p.id}:${pi}:${si}:${k}`, titre: se.titre || `Séance ${k + 1}`, retard: true }); }));
  });
  return out;
}
function semaineAPlacer(lundi) {
  const jours = state.reglages.jours ?? ["Lundi", "Mardi", "Jeudi", "Vendredi"];
  const utilisees = seancesUtilisees(), libre = (x) => x.se && !utilisees.has(x.cle);
  const rang = (x) => x.cle.split(":").slice(1).map(Number);
  const tri = (a, b) => { const A = rang(a), B = rang(b); return A[0] - B[0] || A[1] - B[1] || A[2] - B[2]; };
  const cette = progressionSemaine(lundi).filter(libre).sort(tri);
  const retard = seancesEnRetard(lundi).filter(libre).sort(tri);
  const avance = progressionSemaine(addDays(lundi, 7)).filter(libre).sort(tri).map((x) => ({ ...x, avance: true }));
  const progs = [...new Map([...retard, ...cette, ...avance].map((x) => [x.p.id, x.p])).values()];
  const colonnes = [], cours = [];
  for (let i = 0; i < 6; i++) {
    const d = addDays(lundi, i), J = state.journal[d], st = statutJour(d), jour = jourDe(d);
    if (!J?.slots && !(jours.includes(jour) && (!st || st.type === "weekend"))) { if (jours.includes(jour)) colonnes.push({ date: d, ferme: st?.nom ?? "Pas de classe" }); continue; }
    const ip = J?.imprevu;
    if (ip?.journee) { colonnes.push({ date: d, ferme: ip.type === "sortie" ? ip.libelle || "Sortie" : ip.type === "absent" ? "Absent·e" : "École fermée" }); continue; }
    const cases = creneauxDuJour(d).filter((s) => disciplineDe(s) !== "pause").map((s) => {
      const c = J?.creneaux?.[s.id], imprevu = !!ip && s.debut < ip.fin && s.fin > ip.debut;
      const x = { k: `${d}|${s.id}`, jour: d, s, c, imprevu, groupes: progs.filter((p) => progVaSur(p, s)).map((p) => p.id), rempli: imprevu || !contenuVide(c) };
      cours.push(x); return x;
    });
    colonnes.push({ date: d, cases });
  }
  return { cette, retard, avance, progs, colonnes, cours };
}
function remplirMaSemaine(date, apres) {
  // Le week-end (sans classe le samedi), on prépare la semaine qui vient.
  const wd = new Date(date + "T12:00").getDay();
  let lundi = addDays(lundiDe(date), wd === 0 || (wd === 6 && !(state.reglages.jours ?? []).includes("Samedi")) ? 7 : 0);
  let o, variante, D, r, parCle;
  const neuf = () => { o = { retard: false, avance: false, verrous: {}, vides: [] }; variante = 0; };
  const files = (q) => { const f = {}; for (const x of [...(q.retard ? D.retard : []), ...D.cette, ...(q.avance ? D.avance : [])]) (f[x.p.id] ??= []).push(x); return f; };
  const essai = (q) => remplirSemaine({ cours: D.cours, files: files(q), verrous: q.verrous, vides: q.vides }, variante);
  const nb = (x) => Object.keys(x.placements).length;
  const calc = () => { D = semaineAPlacer(lundi); parCle = new Map([...D.retard, ...D.cette, ...D.avance].map((x) => [x.cle, x])); r = essai(o); };
  const jourCourt = (d) => capit(new Date(d + "T12:00").toLocaleDateString("fr-FR", { weekday: "short", day: "numeric" }));
  const carte = (x) => {
    const s = x.s, tete = `<span class="rs-tete"><span class="rs-h">${esc(s.debut)}</span> <b>${esc(s.discipline)}</b>${badgeNiveau(s)}</span>`;
    if (x.rempli) {
      const f = state.fiches.find((y) => y.id === x.c?.ficheId);
      const t = x.imprevu ? "Imprévu" : f?.titre || (x.c?.notes || "").trim().split("\n")[0] || parCle.get(x.c?.seance)?.titre || "Déjà rempli";
      return `<div class="rs-cours rempli" style="--c:${s.couleur}" title="Déjà rempli dans le cahier journal : pas modifié">${tete}<span class="rs-t">${esc(t)}</span></div>`;
    }
    const it = parCle.get(r.placements[x.k]);
    if (it) {
      const v = !!o.verrous[x.k];
      return `<div class="rs-cours prop${v ? " verrou" : ""}" style="--c:${s.couleur}"><button type="button" class="rs-main" data-k="${x.k}" aria-pressed="${v}" title="${v ? "Verrouillé : touche pour déverrouiller" : "Touche pour verrouiller"}"><i class="ae-cad">${picto("lock")}</i>${tete}<span class="rs-seq">${esc(it.s.titre || "Séquence")}</span><span class="rs-t">${esc(it.titre)}</span>${it.retard ? `<small class="rs-tag">En retard</small>` : it.avance ? `<small class="rs-tag">Semaine suivante</small>` : ""}</button><button type="button" class="rs-x" data-vide="${x.k}" title="Laisser ce cours vide" aria-label="Laisser ce cours vide">${picto("x")}</button></div>`;
    }
    if (o.vides.includes(x.k)) return `<div class="rs-cours vide">${tete}<span class="rs-t">Laissé vide <button type="button" class="link" data-revide="${x.k}">Rétablir</button></span></div>`;
    return `<div class="rs-cours rien">${tete}<span class="rs-t">${x.groupes.length ? "Plus de séance prévue" : "Rien de prévu"}</span></div>`;
  };
  const grille = () => !D.colonnes.length ? `<div class="empty"><p>Pas de classe cette semaine.</p></div>`
    : `<div class="rs-semaine" style="--n:${D.colonnes.length}">${D.colonnes.map((c) => `<div class="rs-jour"><b class="rs-jt">${jourCourt(c.date)}</b>${c.ferme ? `<div class="rs-ferme">${esc(c.ferme)}</div>` : c.cases.length ? c.cases.map(carte).join("") : `<div class="rs-ferme">Aucun créneau</div>`}</div>`).join("")}</div>`;
  const suggestions = () => {
    const out = [];
    if (!o.retard && D.retard.length) { const g = nb(essai({ ...o, retard: true })) - nb(r);
      out.push({ k: "retard", texte: `Rattraper ${D.retard.length} séance${D.retard.length > 1 ? "s" : ""} en retard`, effet: `Pas encore faite${D.retard.length > 1 ? "s" : ""} les semaines précédentes : placée${D.retard.length > 1 ? "s" : ""} avant celles de cette semaine${g > 0 ? ` (+${g} cours rempli${g > 1 ? "s" : ""})` : ""}.` }); }
    if (!o.avance && D.avance.length && r.vacants.length) { const g = nb(essai({ ...o, avance: true })) - nb(r);
      if (g > 0) out.push({ k: "avance", texte: "Prendre de l'avance", effet: `${g} cours encore libre${g > 1 ? "s" : ""} reçoi${g > 1 ? "vent" : "t"} les séances suivantes de tes progressions.` }); }
    return out;
  };
  const cote = () => {
    const n = nb(r), deja = D.cours.filter((x) => x.rempli && !x.imprevu).length, nbV = Object.keys(o.verrous).length;
    const nomProg = (g) => D.progs.find((p) => p.id === g)?.discipline ?? "";
    const sansCours = new Set(r.restantes.filter((x) => !D.cours.some((c) => c.groupes.includes(x.g))).map((x) => x.g));
    const etat = !D.cette.length && !D.retard.length && !(o.avance && D.avance.length)
      ? `<div class="ae-etat">${picto("info")}<div>Aucune séance n'est prévue cette semaine dans tes progressions. <a href="#/programmations" data-close>Ouvrir mes programmations</a></div></div>`
      : r.restantes.length
        ? `<div class="ae-etat">${picto("info")}<div><b>${r.restantes.length} séance${r.restantes.length > 1 ? "s" : ""} sans cours libre</b>${r.restantes.slice(0, 6).map((x) => `<br>${esc(x.p.discipline)} · ${esc(x.titre)}`).join("")}${r.restantes.length > 6 ? "<br>…" : ""}
          ${[...sansCours].map((g) => `<br><span class="hint">Aucun cours « ${esc(nomProg(g))} » cette semaine dans ton emploi du temps : vérifie que la matière porte le même nom des deux côtés.</span>`).join("")}</div></div>`
        : `<p class="ae-etat ok">${picto("circle-check")} Toutes les séances prévues ont un cours.</p>`;
    const sg = suggestions();
    return `${etat}
      <p class="hint">${n} cours à remplir${deja ? ` · ${deja} déjà rempli${deja > 1 ? "s" : ""}, pas modifié${deja > 1 ? "s" : ""}` : ""}.<br>${picto("shuffle")} ${esc(r.disposition)}</p>
      ${sg.length ? `<h3 class="ae-st">Suggestions</h3><div class="ae-suggs">${sg.map((s) => `<button type="button" class="ae-sugg" data-sugg="${s.k}">${picto("lightbulb")}<span><b>${esc(s.texte)}</b><small>${esc(s.effet)}</small></span>${picto("check")}</button>`).join("")}</div>` : ""}
      ${o.retard ? `<p class="hint ae-astuce">${picto("check")} Séances en retard incluses. <button type="button" class="link" data-off="retard">Retirer</button></p>` : ""}
      ${o.avance ? `<p class="hint ae-astuce">${picto("check")} Séances de la semaine suivante incluses. <button type="button" class="link" data-off="avance">Retirer</button></p>` : ""}
      <p class="hint ae-astuce">${picto("lock")} ${nbV ? `${nbV} séance${nbV > 1 ? "s" : ""} verrouillée${nbV > 1 ? "s" : ""} : « Régénérer » ne ${nbV > 1 ? "les" : "la"} déplace pas. <button type="button" class="link" id="rsDeverr">Tout déverrouiller</button>` : "Une séance est bien placée ? Touche-la pour la verrouiller, puis « Régénérer » refait le reste. La croix laisse un cours vide."}</p>`;
  };
  neuf();
  openModal(`<h2>${picto("sparkles")} Remplir ma semaine${aide(`Les séances prévues dans tes progressions sont placées dans l'ordre sur les cours de la même matière, avec leur fiche. Ce qui est déjà écrit dans le cahier journal n'est pas touché.`)}</h2>
    <div class="rs-nav"><span class="colle"><button type="button" class="ghost" id="rsPrev" aria-label="Semaine précédente">${picto("chevron-left")}</button><span class="rs-sem" id="rsSem"></span><button type="button" class="ghost" id="rsNext" aria-label="Semaine suivante">${picto("chevron-right")}</button></span></div>
    <div class="ae-vue"><div id="rsGrille"></div><aside class="ae-cote" id="rsCote"></aside></div>
    <div class="actions"><button type="button" data-close class="ghost">Annuler</button>
      <button type="button" class="ghost" id="rsRegen">${picto("refresh-cw")} Régénérer</button>
      <button type="button" class="primary" id="rsValider"></button></div>`, (m) => {
    m.classList.add("modal-large"); m.scrollTop = 0; modal.scrollTop = 0;
    const dessiner = (effet) => {
      calc();
      $("#rsSem", m).textContent = `Semaine du ${fmtCourt(lundi)}`;
      $("#rsGrille", m).innerHTML = grille(); $("#rsCote", m).innerHTML = cote();
      const n = nb(r), b = $("#rsValider", m);
      b.innerHTML = `${picto("check")} ${n ? `Remplir ${n} cours` : "Rien à remplir"}`; b.disabled = !n;
      if (!effet) return;
      vague($$("#rsGrille .rs-cours.prop:not(.verrou)", m), "entre");
      vague($$("#rsCote .ae-sugg", m));
      if (effet === "ok" && !r.restantes.length) FX.bravo($("#rsCote .ae-etat", m));
    };
    dessiner("entre");
    const semaine = (dj) => { lundi = addDays(lundi, dj); neuf(); dessiner("entre"); };
    $("#rsPrev", m).onclick = () => semaine(-7);
    $("#rsNext", m).onclick = () => semaine(7);
    $("#rsGrille", m).onclick = (e) => {
      const v = e.target.closest("[data-vide]"), rv = e.target.closest("[data-revide]"), b = e.target.closest("[data-k]");
      if (v) { delete o.verrous[v.dataset.vide]; o.vides.push(v.dataset.vide); return dessiner(); }
      if (rv) { o.vides = o.vides.filter((k) => k !== rv.dataset.revide); return dessiner(); }
      if (!b) return;
      const k = b.dataset.k;
      if (o.verrous[k]) delete o.verrous[k]; else o.verrous[k] = r.placements[k];
      b.parentElement.classList.toggle("verrou", !!o.verrous[k]); b.setAttribute("aria-pressed", !!o.verrous[k]);
      FX.bosse(b);
      $("#rsCote", m).innerHTML = cote();
    };
    $("#rsCote", m).onclick = (e) => {
      if (e.target.closest("#rsDeverr")) { o.verrous = {}; $$("#rsGrille .verrou", m).forEach((x) => { x.classList.remove("verrou"); $(".rs-main", x)?.setAttribute("aria-pressed", "false"); }); $("#rsCote", m).innerHTML = cote(); return; }
      const off = e.target.closest("[data-off]"); if (off) { o[off.dataset.off] = false; return dessiner("entre"); }
      const b = e.target.closest("[data-sugg]"); if (!b) return;
      o[b.dataset.sugg] = true; FX.juste(b);
      setTimeout(() => dessiner("ok"), moinsAnim() ? 0 : 220);
    };
    $("#rsRegen", m).onclick = (e) => {
      variante++;
      const ic = e.currentTarget.querySelector("svg"); ic?.classList.remove("ae-tourne"); void ic?.getBoundingClientRect(); ic?.classList.add("ae-tourne");
      dessiner("entre");
    };
    $("#rsValider", m).onclick = () => {
      const snap = [];
      for (const [k, cle] of Object.entries(r.placements)) {
        const [d, sid] = k.split("|"), x = parCle.get(cle); if (!x) continue;
        const J = (state.journal[d] ??= { creneaux: {}, notes: "" }), avant = J.creneaux[sid];
        if (!contenuVide(avant)) continue; // rempli entre-temps : on n'y touche pas
        snap.push([d, sid, avant ? structuredClone(avant) : null]);
        appliquerSeance((J.creneaux[sid] ??= {}), x);
      }
      if (!snap.length) return closeModal(true);
      rsAnnul = { lundi, n: snap.length, snap };
      save("journal"); closeModal(true);
      if (lundiDe(date) === lundi) apres(); else location.hash = `#/journal/${snap.map((x) => x[0]).sort()[0]}`;
      fete();
    };
  });
}
// ---------- v0.152 : assistant « Préparer ma semaine » (pas à pas) ----------
// Écran Synthèse façon jeu de gestion (jauge, compteurs, carte de la semaine, liste « À faire »), puis Séances (la
// proposition de « Remplir ma semaine », retards compris), puis « C'est prêt ». Tout est calculé sur l'appareil, à partir
// de l'emploi du temps, des progressions, du calendrier et du cahier journal. Rien n'est écrit avant « Tout enregistrer ».
// v0.154 : étapes Fiches (une fiche créée depuis un modèle de MODELES_BASE, choisi par modeleProbable) et Outils et exercices
// (proposerOutils, js/suggestions-outils.js : l'outil gardé va dans une phase de la fiche) ; « C'est prêt » liste les feuilles
// à imprimer et les fiches créées. « Tout annuler » retire aussi ces fiches.
function analyseSemaine(lundi, o, variante) {
  const today = localISO(new Date()), D = semaineAPlacer(lundi);
  const parCle = new Map([...D.retard, ...D.cette, ...D.avance].map((x) => [x.cle, x]));
  const files = {};
  for (const x of [...(o.retard ? D.retard : []), ...D.cette, ...(o.avance ? D.avance : [])]) (files[x.p.id] ??= []).push(x);
  const passes = D.cours.filter((x) => x.jour < today && !x.rempli).map((x) => x.k); // jours passés : on ne remplit plus
  const r = remplirSemaine({ cours: D.cours, files, verrous: o.verrous, vides: [...o.vides, ...passes] }, variante);
  const item = (x) => parCle.get(r.placements[x.k]);
  const etat = (x) => (x.imprevu ? "bloc" : x.rempli ? "pret" : item(x) ? (item(x).retard ? "ret" : "prop") : x.jour < today ? "passe" : "vide");
  const cours = D.cours.filter((x) => !x.imprevu && !(x.jour < today && !x.rempli));
  const prets = cours.filter((x) => x.rempli), props = cours.filter((x) => item(x));
  const ficheDe = (x) => (x.rempli ? !!x.c?.ficheId && state.fiches.some((f) => f.id === x.c.ficheId) : !!item(x)?.se.ficheId && state.fiches.some((f) => f.id === item(x).se.ficheId));
  const avecContenu = [...prets, ...props];
  return {
    D, r, item, etat, today, total: cours.length, prets: prets.length, props: props.length,
    fiches: avecContenu.filter(ficheDe).length, avecContenu: avecContenu.length, liste: avecContenu, aFiche: ficheDe, sansFiche: avecContenu.filter((x) => !ficheDe(x)),
    retardPlaces: props.filter((x) => item(x).retard), sansRien: cours.filter((x) => !x.rempli && !item(x)),
    evts: evenements().filter((e) => e.date >= lundi && e.date <= addDays(lundi, 6)), fermes: D.colonnes.filter((c) => c.ferme),
  };
}
const pctSemaine = (A, apres) => (A.total ? Math.round((100 * (A.prets + (apres ? A.props : 0))) / A.total) : 0);
function titreCase(A, x) {
  if (x.imprevu) return "Imprévu";
  if (x.rempli) { const f = state.fiches.find((y) => y.id === x.c?.ficheId); return f?.titre || (x.c?.notes || "").trim().split("\n")[0] || A.D.retard.concat(A.D.cette).find((y) => y.cle === x.c?.seance)?.titre || x.s.libelle || x.s.discipline; }
  return A.item(x)?.titre || (x.groupes.length ? "Rien de prévu" : x.jour < A.today ? "" : "À choisir");
}
function assistantSemaine(depart = lundiAPreparer()) {
  let lundi = depart, etape = 0, variante = 0, o, A, P = [], annul = null;
  // o.fiches[id] = false (pas de fiche) ou nom du modèle choisi ; o.outils[id] = références gardées (« o:… », « g:… »)
  const neuf = () => { o = { retard: true, avance: false, verrous: {}, vides: [], fiches: {}, outils: {} }; variante = 0; annul = null; };
  const ETAPES = ["Synthèse", "Séances", "Fiches", "Outils et exercices", "C'est prêt"], FIN = ETAPES.length - 1;
  // Une séance de la semaine (déjà écrite ou proposée) : ce qu'il faut pour sa fiche et ses outils.
  const nivClasse = () => (niveauxClasse().length === 1 ? niveauxClasse()[0] : "");
  const infoSeance = (x) => {
    const it = A.item(x), c = x.c, s = x.s, cle = it?.cle ?? c?.seance ?? "";
    const disc = DISCIPLINES.includes(s.discipline) && s.discipline !== "Autre" ? s.discipline : disciplineDe(s) || it?.p.discipline || "";
    const titre = it ? it.titre : titreCase(A, x) || "", objectif = it ? it.se.objectif || it.titre : c?.objectif || "";
    const sequence = it?.s.titre ?? "", niveau = s.niveau || it?.p.niveau || nivClasse();
    const texte = [s.discipline, s.libelle, titre, objectif, sequence].filter(Boolean).join(" ");
    const id = `${x.k}>${cle}`, existe = A.aFiche(x), probable = modeleProbable({ texte, discipline: disc, premier: /:0$/.test(cle) });
    // proposée par l'assistant : fiche cochée d'office ; cours déjà écrit à la main sans fiche : à cocher soi-même
    const modele = existe || o.fiches[id] === false ? null : o.fiches[id] || (it ? probable : null);
    const sugg = proposerOutils({ texte: [titre, objectif, sequence].join(" "), secours: [s.discipline, s.libelle].join(" "), discipline: disc, niveau }, { outils: OUTILS, generateurs: GENERATEURS, catOutil });
    const outils = modele ? o.outils[id] ?? [sugg.projeter[0]?.ref, sugg.imprimer[0]?.ref].filter(Boolean) : [];
    return { id, x, it, probable, titre, objectif, sequence, disc, niveau, existe, modele, sugg, outils, competences: [...((it ? it.s.competences : c?.competences) ?? [])] };
  };
  const nbOutils = (L, g) => L.reduce((n, p) => n + p.outils.filter((r) => r.startsWith("g:") === g).length, 0);
  const jourCourt = (d) => capit(new Date(d + "T12:00").toLocaleDateString("fr-FR", { weekday: "short", day: "numeric" }));
  const anneau = (av, ap) => {
    const C = 2 * Math.PI * 62, arc = (p) => `stroke-dasharray="${(C * p) / 100} ${C}"`;
    return `<button type="button" class="as-anneau pct-q" title="Semaine prête à ${av} %. Clique pour le détail." aria-label="Semaine prête à ${av} %, voir le détail" aria-expanded="false"><svg viewBox="0 0 150 150" aria-hidden="true"><circle cx="75" cy="75" r="62" class="as-fond"/>
      ${ap > av ? `<circle cx="75" cy="75" r="62" class="as-prevu" ${arc(ap)}/>` : ""}${av > 0 ? `<circle cx="75" cy="75" r="62" class="as-fait${av >= 100 ? " plein" : ""}" ${arc(av)}/>` : ""}</svg>
      <div><b>${av}%</b><small>semaine prête</small>${ap > av ? `<small class="as-ap">${ap}% après l'assistant</small>` : ""}</div></button><template>${explicationSemaine(av, ap)}</template>`;
  };
  // Explication du pourcentage : un cours est « prêt » quand son créneau du cahier journal a un contenu (objectif,
  // notes, fiche ou séance de progression). Jours sans classe, imprévus et cours déjà passés vides ne comptent pas.
  const explicationSemaine = (av, ap) => {
    const jours = A.D.colonnes.filter((c) => !c.ferme && c.cases?.length).map((c) => {
      const L = c.cases.filter((x) => !x.imprevu && !(x.jour < A.today && !x.rempli));
      return [jourCourt(c.date), L.filter((x) => x.rempli).length, L.filter((x) => !x.rempli && A.item(x)).length, L.length];
    }).filter((j) => j[3]);
    return `<b>Semaine prête à ${av} %</b><br>${A.prets} cours sur ${A.total} ont déjà un contenu dans le cahier journal (objectif, notes, fiche ou séance de ta progression).
      <div class="pct-j">${jours.map(([j, p, x, t]) => `<span><i>${esc(j)}</i>${p} / ${t}${x ? ` <em>+${x}</em>` : ""}</span>`).join("")}</div>
      ${ap > av ? `<p class="pct-ap">Après l'assistant : ${ap} %. Les séances proposées (<em>+</em>) seront placées dans ces cours.</p>` : ""}
      <p class="pct-ap">Ne comptent pas : les jours sans classe, les imprévus et les cours déjà passés restés vides.</p>`;
  };
  const stat = (icone, lab, val, tot, cls, pct) => `<div class="as-st"><span class="as-st-h">${ico(icone)}${esc(lab)}</span><b>${val}${tot != null ? `<small> / ${tot}</small>` : ""}</b><i class="as-barre ${cls}"><i style="width:${Math.max(0, Math.min(100, pct))}%"></i></i></div>`;
  const stats = (nO = nbOutils(P, false) + nbOutils(P, true)) => `<div class="as-stats">
      ${stat("journal", "Cours prêts", A.prets, A.total, "", A.total ? (100 * A.prets) / A.total : 0)}
      ${stat("pret", "Séances proposées", A.props, null, "violet", A.props ? 100 : 0)}
      ${stat("fiches", "Fiches de prép", A.fiches, A.avecContenu, "orange", A.avecContenu ? (100 * A.fiches) / A.avecContenu : 0)}
      ${stat("sec-tableau", "Outils et feuilles", nO, null, "violet", nO ? 100 : 0)}
      ${stat("programmations", "Objectifs en retard", A.D.retard.length, null, A.D.retard.length ? "rouge" : "vert", 100)}
      ${stat("calendrier", "Événements", A.evts.length + A.fermes.length, null, "vert", 100)}</div>`;
  // carte de la semaine : une colonne par jour, une ligne par heure de début
  const carte = () => {
    const cols = A.D.colonnes;
    if (!cols.length) return `<p class="hint">Pas de classe cette semaine.</p>`;
    const heures = [...new Set(cols.flatMap((c) => (c.cases ?? []).map((x) => x.s.debut)))].sort();
    const cell = (x) => `<span class="as-c ${A.etat(x)}" style="--c:${x.s.couleur}" title="${esc(`${x.s.debut} ${x.s.discipline} · ${titreCase(A, x)}`)}">${esc(titreCase(A, x) || x.s.discipline)}</span>`;
    return `<div class="as-carte" style="--n:${cols.length}"><span></span>${cols.map((c) => `<b>${jourCourt(c.date)}</b>`).join("")}
      ${heures.map((h) => `<span class="as-h">${esc(h.replace(":", "h"))}</span>${cols.map((c) => c.ferme ? `<span class="as-c bloc">${esc(c.ferme)}</span>` : `<span class="as-cs">${(c.cases ?? []).filter((x) => x.s.debut === h).map(cell).join("")}</span>`).join("")}`).join("")}</div>
      <div class="as-leg"><span><i class="pret"></i>Prêt</span><span><i class="prop"></i>Proposé</span><span><i class="ret"></i>Rattrapage</span><span><i class="bloc"></i>Bloqué</span><span><i class="vide"></i>Vide</span></div>`;
  };
  const TAGS = { prepare: ["Préparé", "vert"], urgent: ["Urgent", "rouge"], afaire: ["À faire", "jaune"], info: ["Info", "gris"], idee: ["Idée", "violet"] };
  const quete = (icone, fond, titre, sous, tag, action, lib = "Voir") => `<div class="as-q"><span class="as-q-ic" style="background:${fond}">${icone}</span><div><b>${titre}</b><small>${sous}</small></div>${tag ? `<span class="as-tag ${TAGS[tag][1]}">${TAGS[tag][0]}</span>` : ""}${action ? `<button type="button" class="ghost small" ${action.startsWith("#") ? `data-href="${esc(action)}"` : `data-va="${action}"`}>${lib}</button>` : ""}</div>`;
  const pl = (n, s, p = s + "s") => `${n} ${n > 1 ? p : s}`;
  const quetes = () => {
    const L = [], R = A.retardPlaces;
    if (A.props) L.push(quete(ico("journal"), "#ece9ff", `Placer ${pl(A.props, "séance")} de tes progressions`, "Proposition prête, à vérifier sur la carte", "prepare", "seances"));
    if (A.D.retard.length) L.push(quete(ico("programmations"), "#ffe3e6", `Rattraper ${pl(A.D.retard.length, "objectif")} en retard`,
      R.length ? esc(R.slice(0, 2).map((x) => `${A.item(x).titre} (${jourCourt(x.jour).toLowerCase()})`).join(", ")) + (R.length > 2 ? "…" : "") : o.retard ? "Plus de cours libre pour les placer cette semaine" : "Pas inclus dans la proposition", "urgent", "seances"));
    if (A.r.restantes.length) L.push(quete(ico("calendrier"), "#fff0c2", `${pl(A.r.restantes.length, "objectif")} sans cours libre`, "Ils restent pour la semaine suivante, ou ajoute un cours", "afaire", "progressions"));
    if (!o.avance && A.D.avance.length && A.r.vacants.length) L.push(quete(ico("pret"), "#e6f7e3", `Prendre de l'avance sur ${pl(Math.min(A.D.avance.length, A.r.vacants.length), "cours libre", "cours libres")}`, "Ils reçoivent les objectifs de la semaine suivante", "idee", "avance", "Ajouter"));
    const fermes = new Map(); for (const c of A.fermes) fermes.set(c.ferme, [...(fermes.get(c.ferme) ?? []), c.date]);
    for (const [lib, ds] of fermes) L.push(quete(ico("evt-sortie"), "#fff0c2", `${esc(lib)} · ${ds.length > 1 ? `${jourCourt(ds[0]).toLowerCase()} au ${jourCourt(ds.at(-1)).toLowerCase()}` : jourCourt(ds[0]).toLowerCase()}`, ds.length > 1 ? "Rien n'est placé ces jours-là" : "Rien n'est placé ce jour-là", "info", ""));
    for (const e of A.evts.slice(0, 3)) L.push(quete(TYPES_EVT[e.type]?.[0] ?? ico("evt-autre"), "#e3f4ff", `${esc(evtTitre(e))} · ${jourCourt(e.date).toLowerCase()}`, e.note ? esc(e.note) : "Prévu au calendrier", "info", ""));
    const nf = P.filter((p) => p.modele), sansF = P.filter((p) => !p.existe && !p.modele).length, nO = nbOutils(P, false), nG = nbOutils(P, true);
    const noms = (refs) => esc([...new Set(refs.map((r) => outilDe(r)?.nom).filter(Boolean))].slice(0, 3).join(", "));
    if (nf.length) L.push(quete(ico("fiches"), "#ffe3ec", `Créer ${pl(nf.length, "fiche")} de prép`, `Préremplies d'après un modèle : ${esc([...new Set(nf.map((p) => p.modele))].slice(0, 2).join(", ").toLowerCase())}`, "prepare", "fiches"));
    if (nO) L.push(quete(ico("sec-tableau"), "#ece9ff", `${pl(nO, "outil")} à projeter, rangé${nO > 1 ? "s" : ""} dans les fiches`, noms(nf.flatMap((p) => p.outils.filter((r) => r.startsWith("o:")))), "prepare", "outils"));
    if (nG) L.push(quete(ico("imprimer"), "#e6f7e3", `${pl(nG, "feuille")} à imprimer`, noms(nf.flatMap((p) => p.outils.filter((r) => r.startsWith("g:")))), "afaire", "outils"));
    if (sansF) L.push(quete(ico("fiches"), "#ffe3ec", `${pl(sansF, "séance")} sans fiche de prép`, "Coche celles qui en méritent une : l'assistant la prépare", "afaire", "fiches", "Choisir"));
    if (A.sansRien.length) L.push(quete(ico("edt"), "#dff1ff", `${pl(A.sansRien.length, "cours", "cours")} sans rien de prévu`, "Matières sans progression : à remplir à la main", "afaire", "journal"));
    return L.length ? L.join("") : `<p class="as-vide">${picto("circle-check")} Rien à faire : ta semaine est prête.</p>`;
  };
  const synthese = () => {
    const av = pctSemaine(A), ap = pctSemaine(A, true), nf = P.filter((p) => p.modele).length;
    const nbA = [P.some((p) => !p.existe && !p.modele), A.sansRien.length, A.r.restantes.length, A.D.retard.length].filter(Boolean).length;
    const fait = [A.props && pl(A.props, "séance"), nf && pl(nf, "fiche")].filter(Boolean).join(" et ");
    const titre = !A.total ? "Pas de cours cette semaine." : av >= 100 && !nf ? "Ta semaine est prête." : fait ? `L'assistant a préparé ${fait}${nbA ? `, il reste ${pl(nbA, "chose")} à voir` : ""}.` : `Il reste ${pl(nbA, "chose")} à faire.`;
    return `<div class="as-hero">${anneau(av, ap)}<div><h3>${titre}</h3><p class="hint">${lundi > A.today ? `Lundi dans ${Math.round((new Date(lundi) - new Date(A.today)) / 864e5)} jours` : "Semaine en cours"} · d'après ton emploi du temps, tes progressions, le calendrier et ton cahier journal${aide("Rien n'est envoyé : tout est calculé sur cet appareil, avec des règles simples (même matière, même niveau, ordre de tes progressions). Les séances en retard passent avant celles de la semaine.")}</p></div>${stats()}</div>
      <div class="as-cols"><section class="as-bloc"><h4>La semaine en un coup d'oeil</h4>${carte()}</section>
      <section class="as-bloc"><h4>À faire cette semaine</h4>${quetes()}</section></div>`;
  };
  const seances = () => {
    const ligne = (x) => {
      const it = A.item(x), e = A.etat(x), v = !!o.verrous[x.k], vide = o.vides.includes(x.k);
      const sous = it ? [it.retard ? "En retard" : it.avance ? "Semaine suivante" : "", it.s.titre].filter(Boolean).join(" · ") : "";
      const act = it ? `<span class="colle"><button type="button" class="ghost small${v ? " on" : ""}" data-garde="${x.k}" aria-pressed="${v}" title="${v ? "Gardée : « Autre proposition » ne la bouge plus" : "Garder cette séance ici"}">${picto(v ? "lock" : "check")}</button><button type="button" class="ghost small" data-vide="${x.k}" title="Laisser ce cours vide" aria-label="Laisser ce cours vide">${picto("x")}</button></span>`
        : vide ? `<button type="button" class="link" data-revide="${x.k}">Rétablir</button>`
        : e === "pret" ? `<span class="as-tag vert">Prêt</span>` : e === "bloc" ? `<span class="as-tag gris">Imprévu</span>` : "";
      return `<div class="as-l ${e}${v ? " garde" : ""}"><span class="as-lh">${esc(x.s.debut.replace(":", "h"))}</span><div><span class="as-mat" style="--c:${x.s.couleur}">${esc(x.s.discipline)}${badgeNiveau(x.s)}</span><b>${esc(vide ? "Laissé vide" : titreCase(A, x) || "—")}</b>${sous ? `<small>${esc(sous)}</small>` : ""}</div>${act}</div>`;
    };
    const disp = variante % DISPOSITIONS.length;
    return `<div class="as-barre-s"><h3>${A.props ? `${pl(A.props, "séance proposée", "séances proposées")}` : "Aucune séance à placer"}${A.prets ? `, ${pl(A.prets, "cours déjà prêt", "cours déjà prêts")}` : ""}</h3>
        <span class="colle">${DISPOSITIONS.map((t, k) => `<button type="button" class="ghost small${k === disp ? " on" : ""}" data-disp="${k}">${esc(["Au plus tôt", "Étalé", "Un par jour"][k])}</button>`).join("")}</span>
        <button type="button" class="ghost small" data-autre>${picto("refresh-cw")} Autre proposition</button>
        <span class="colle"><button type="button" class="ghost small${o.retard ? " on" : ""}" data-opt="retard">${picto(o.retard ? "check" : "plus")} Retards</button><button type="button" class="ghost small${o.avance ? " on" : ""}" data-opt="avance">${picto(o.avance ? "check" : "plus")} Avance</button></span>${aide("Retards : les objectifs des semaines passées pas encore faits passent en premier. Avance : les cours encore libres reçoivent les objectifs de la semaine suivante. Le cadenas garde une séance à sa place quand tu demandes une autre proposition.")}</div>
      <div class="as-jours">${A.D.colonnes.map((c) => `<section class="as-bloc as-jour"><h4>${jourCourt(c.date)}</h4>${c.ferme ? `<p class="as-ferme">${esc(c.ferme)}</p>` : (c.cases ?? []).length ? c.cases.map(ligne).join("") : `<p class="as-ferme">Aucun cours</p>`}</section>`).join("")}</div>`;
  };
  // Fiches et Outils : les séances de la semaine rangées par jour (même grille que l'étape Séances).
  const parJour = (L, ligne, vide) => {
    const jours = [...new Set(L.map((p) => p.x.jour))].sort();
    return jours.length ? `<div class="as-jours">${jours.map((d) => `<section class="as-bloc as-jour"><h4>${jourCourt(d)}</h4>${L.filter((p) => p.x.jour === d).map(ligne).join("")}</section>`).join("")}</div>` : `<p class="as-vide">${picto("circle-check")} ${vide}</p>`;
  };
  const tete = (p) => `<span class="as-lh">${esc(p.x.s.debut.replace(":", "h"))}</span>`;
  const mat = (p) => `<span class="as-mat" style="--c:${p.x.s.couleur}">${esc(p.x.s.discipline)}${badgeNiveau(p.x.s)}</span>`;
  const fiches = () => {
    const L = P.filter((p) => !p.existe), n = L.filter((p) => p.modele).length, deja = P.length - L.length;
    const ligne = (p) => `<div class="as-l ${p.modele ? "prop" : "vide"}">${tete(p)}<div>${mat(p)}<b>${esc(p.titre || "—")}</b>
        ${p.modele ? `<select class="as-sel" data-modele="${esc(p.id)}" aria-label="Modèle de la fiche">${MODELES_BASE.map((b) => `<option${b.nom === p.modele ? " selected" : ""}>${esc(b.nom)}</option>`).join("")}</select>` : `<small>Pas de fiche</small>`}</div>
        <button type="button" class="ghost small${p.modele ? " on" : ""}" data-fiche="${esc(p.id)}" aria-pressed="${!!p.modele}" title="${p.modele ? "Ne pas créer de fiche" : "Créer la fiche"}">${picto(p.modele ? "check" : "plus")}</button></div>`;
    return `<div class="as-barre-s"><h3>${n ? `${pl(n, "fiche")} à créer` : "Aucune fiche à créer"}${deja ? `, ${pl(deja, "séance")} déjà avec sa fiche` : ""}</h3>
        ${L.length ? `<span class="colle"><button type="button" class="ghost small" data-fiches="1">${picto("check")} Toutes</button><button type="button" class="ghost small" data-fiches="0">${picto("x")} Aucune</button></span>` : ""}${aide("Chaque fiche reprend l'objectif, la compétence et les phases du modèle choisi (découverte pour le premier objectif d'une compétence, entraînement ensuite, évaluation si l'objectif en parle). Elle est rangée dans Fiches de prép et liée au cours du cahier journal. Tu la complètes ensuite comme d'habitude.")}</div>
      ${parJour(L, ligne, P.length ? "Toutes les séances de la semaine ont déjà leur fiche." : "Pas de séance à préparer cette semaine.")}`;
  };
  const outils = () => {
    const L = P.filter((p) => p.modele), nO = nbOutils(L, false), nG = nbOutils(L, true);
    const puce = (p, x, g) => { const on = p.outils.includes(x.ref); return `<button type="button" class="as-puce${on ? " on" : ""}" data-outil="${esc(p.id)}" data-ref="${x.ref}" aria-pressed="${on}">${g ? picto("printer") : x.icone}<span>${esc(x.nom)}</span></button>`; };
    const ligne = (p) => { const S = p.sugg, tout = [...S.projeter.map((x) => puce(p, x, false)), ...S.imprimer.map((x) => puce(p, x, true))];
      return `<div class="as-l">${tete(p)}<div>${mat(p)}<b>${esc(p.titre || "—")}</b>${tout.length ? `<span class="as-puces">${tout.join("")}</span>` : `<small>Pas d'outil évident : tu pourras en choisir un sur la fiche.</small>`}</div></div>`; };
    return `<div class="as-barre-s"><h3>${nO || nG ? [nO && pl(nO, "outil à projeter", "outils à projeter"), nG && pl(nG, "feuille à imprimer", "feuilles à imprimer")].filter(Boolean).join(", ") : "Aucun outil choisi"}</h3>${aide("Propositions faites d'après les mots de l'objectif, la matière et le niveau. Un outil gardé s'ajoute à une phase de la fiche : pendant la séance, un bouton l'ouvre en un clic. Les feuilles gardées sont listées à la fin pour les imprimer.")}</div>
      ${parJour(L, ligne, P.some((p) => !p.existe) ? "Aucune fiche à créer : les outils s'ajoutent aux fiches créées par l'assistant." : "Pas de nouvelle fiche cette semaine.")}`;
  };
  const pret = () => {
    const av = pctSemaine(A), tabs = (state.reglages.monTableau?.tableaux ?? []).filter((t) => t.matieres?.length);
    const L = [];
    if (A.sansFiche.length) L.push(quete(ico("fiches"), "#ffe3ec", `${pl(A.sansFiche.length, "séance")} sans fiche de prép`, "Ajoute-les depuis le cahier journal", "", "journal", "Ouvrir"));
    if (annul?.outils) L.push(quete(ico("sec-tableau"), "#ece9ff", `${pl(annul.outils, "outil")} dans tes fiches`, "Un bouton sur la fiche l'ouvre pendant la séance", "", ""));
    if (A.sansRien.length) L.push(quete(ico("edt"), "#dff1ff", `${pl(A.sansRien.length, "cours", "cours")} sans rien de prévu`, "Matières sans progression", "", "journal", "Ouvrir"));
    if (A.r.restantes.length) L.push(quete(ico("calendrier"), "#fff0c2", `${pl(A.r.restantes.length, "objectif")} sans cours libre`, "Dans tes progressions", "", "progressions", "Ouvrir"));
    const fait = annul ? [annul.n && pl(annul.n, "séance placée", "séances placées"), annul.fiches.length && pl(annul.fiches.length, "fiche créée", "fiches créées")].filter(Boolean).join(" et ") : "";
    const fs = (annul?.fiches ?? []).map((id) => state.fiches.find((f) => f.id === id)).filter(Boolean), imp = new Map();
    for (const [ref, p] of annul?.imprimer ?? []) imp.set(ref, [...(imp.get(ref) ?? []), p]);
    return `<div class="as-hero">${anneau(av, av)}<div><h3>${fait ? `${capit(fait)} dans ton cahier journal.` : "Rien n'a été changé."}</h3>
        <p class="hint">Tu peux tout modifier ensuite dans le cahier journal et tes fiches, comme d'habitude.${annul ? ` <button type="button" class="link" data-annuler>Tout annuler</button>` : ""}</p>
        <button type="button" class="primary" data-imprimer-sem>${picto("printer")} Tout imprimer en un PDF</button></div>${stats(annul?.outils ?? 0)}</div>
      ${imp.size ? `<section class="as-bloc"><h4>${picto("printer")} À imprimer pour la semaine</h4>${[...imp].map(([ref, L]) => quete(outilDe(ref)?.icone ?? ico("imprimer"), "#e6f7e3", esc(outilDe(ref)?.nom ?? ""), esc(L.map((p) => `${jourCourt(p.x.jour)} · ${p.titre}`).join(" ; ")), "", outilDe(ref)?.href ?? "#/imprimer", "Ouvrir")).join("")}</section>` : ""}
      ${fs.length ? `<section class="as-bloc"><h4>${ico("fiches")} Fiches créées, à relire et compléter</h4>${fs.map((f) => quete(ico("fiches"), "#ffe3ec", esc(f.titre), esc(`${jourCourt(f.date)} · ${f.typeSeance || "Séance"} · ${f.phases.length} phases`), "", `#/fiches/${f.id}`, "Ouvrir")).join("")}</section>` : ""}
      <div class="as-cols"><section class="as-bloc"><h4>Encore à faire par toi</h4>${L.join("") || `<p class="as-vide">${picto("circle-check")} Rien : bravo.</p>`}</section>
      <section class="as-bloc"><h4>Pendant la semaine</h4>
        ${quete(ico("sec-tableau"), "#ece9ff", tabs.length ? "Tes tableaux s'ouvrent au bon moment" : "Lie un tableau à une matière", tabs.length ? esc(tabs.map((t) => t.nom).join(", ")) : "Mon tableau › Personnaliser › Proposer pendant", "", tabs.length ? "" : "montableau", "Ouvrir")}
        ${quete(ico("journal"), "#dff1ff", "Coche « fait » dans le cahier journal", "Tes programmations se cochent toutes seules", "", "")}</section></div>`;
  };
  // Un outil gardé va dans une phase sans outil : feuille → phase d'entraînement / évaluation (la dernière) ou de recherche,
  // outil à projeter → première phase de travail. Sans phase libre (modèle Calcul mental, déjà équipé), il n'est pas ajouté.
  const placerOutil = (phases, ref) => {
    const g = ref.startsWith("g:"), libre = phases.filter((ph) => !ph.outil);
    const cible = g ? libre.filter((ph) => /Entraînement|Évaluation|Réinvestissement|Expérimentation/.test(ph.type)).at(-1) ?? libre.find((ph) => ph.type === "Recherche")
      : libre.find((ph) => !/Bilan|Institutionnalisation|Évaluation/.test(ph.type));
    if (cible) cible.outil = ref;
    return !!cible;
  };
  // Durées des phases ramenées à la durée du cours (15 min de calcul mental, 1 h de sciences…), à la minute près.
  const ajusterDurees = (phases, duree) => {
    const m = phases.map((ph) => minutesDe(ph.duree)), tot = m.reduce((a, b) => a + b, 0);
    if (!(duree > 0) || !tot || tot === duree || duree < phases.length) return;
    const n = m.map((x) => Math.max(1, Math.round((x * duree) / tot))), i = n.indexOf(Math.max(...n));
    n[i] = Math.max(1, n[i] + duree - n.reduce((a, b) => a + b, 0));
    phases.forEach((ph, k) => { ph.duree = `${n[k]} min`; });
  };
  const mn = (t) => { const [h, m] = String(t ?? "").split(":").map(Number); return h * 60 + (m || 0); };
  const appliquer = () => {
    const snap = [], places = new Set(), fiches = [], ses = [], imprimer = [];
    let nO = 0;
    for (const [k, cle] of Object.entries(A.r.placements)) {
      const [d, sid] = k.split("|"), x = A.D.retard.concat(A.D.cette, A.D.avance).find((y) => y.cle === cle); if (!x) continue;
      const J = (state.journal[d] ??= { creneaux: {}, notes: "" }), avant = J.creneaux[sid];
      if (!contenuVide(avant)) continue;
      snap.push([d, sid, avant ? structuredClone(avant) : null]); places.add(k);
      appliquerSeance((J.creneaux[sid] ??= {}), x);
    }
    const n = snap.length;
    for (const p of P) {
      if (!p.modele || (p.it && !places.has(p.x.k))) continue;
      const [d, sid] = p.x.k.split("|"), J = (state.journal[d] ??= { creneaux: {}, notes: "" }), c = (J.creneaux[sid] ??= {});
      if (c.ficheId && state.fiches.some((f) => f.id === c.ficheId)) continue;
      if (!places.has(p.x.k)) snap.push([d, sid, structuredClone(c)]);
      const b = MODELES_BASE.find((m) => m.nom === p.modele) ?? MODELES_BASE[1], phases = structuredClone(b.phases);
      for (const ref of p.outils) {
        if (!outilDe(ref) || phases.some((ph) => ph.outil === ref)) continue;
        if (!placerOutil(phases, ref)) continue;
        nO++;
        if (ref.startsWith("g:")) imprimer.push([ref, p]);
      }
      const duree = mn(p.x.s.fin) - mn(p.x.s.debut);
      ajusterDurees(phases, duree);
      const f = newFiche({ ...champsBase(b), titre: p.titre || b.nom, discipline: p.disc, niveau: p.niveau, date: d, periode: semaineDans(lundi)?.periode ?? periodeCourante(),
        sequence: p.sequence, objectif: p.objectif, competences: p.competences, phases, ...(duree > 0 ? { duree: `${duree} min` } : {}) });
      c.ficheId = f.id; fiches.push(f.id);
      if (p.it && !p.it.se.ficheId) { p.it.se.ficheId = f.id; ses.push(p.it.se); }
    }
    if (snap.length) {
      annul = { lundi, n, snap, fiches, ses, imprimer, outils: nO }; if (n) rsAnnul = annul;
      save("journal"); if (ses.length) save("programmations");
    }
  };
  const annuler = () => {
    for (const [d, sid, avant] of annul.snap) { const J = (state.journal[d] ??= { creneaux: {}, notes: "" }); if (avant) J.creneaux[sid] = avant; else delete J.creneaux[sid]; }
    oublierFichesAssistant(annul);
    if (rsAnnul === annul) rsAnnul = null;
    annul = null; save("journal");
  };
  neuf();
  openModal(`<div class="as" id="as">
      <div class="as-tete">${ico("sec-preparer")}<h2>Préparer ma semaine</h2><span class="hint" id="asQuand"></span>
        <span class="colle as-nav"><button type="button" class="ghost small" data-sem="-7" aria-label="Semaine précédente">${picto("chevron-left")}</button><button type="button" class="ghost small" data-sem="0" id="asSem"></button><button type="button" class="ghost small" data-sem="7" aria-label="Semaine suivante">${picto("chevron-right")}</button></span>
        <button type="button" class="as-x" data-close aria-label="Fermer">${picto("x")}</button></div>
      <ol class="as-etapes" id="asEtapes"></ol><div class="as-corps" id="asCorps"></div><div class="as-pied" id="asPied"></div></div>`, (m) => {
    m.classList.add("modal-large", "modal-semaine"); modal.scrollTop = 0;
    const dessiner = (effet = true) => {
      A = analyseSemaine(lundi, o, variante); P = A.liste.map(infoSeance);
      const per = semaineDans(lundi);
      $("#asQuand", m).textContent = `du ${fmtCourt(lundi)} au ${fmtCourt(addDays(lundi, 4))}${per ? ` · ${per.periode}${per.n ? `, semaine ${per.n}` : ""}` : ""}`;
      $("#asSem", m).textContent = lundi === lundiAPreparer() ? (lundi > A.today ? "Semaine prochaine" : "Cette semaine") : `Semaine du ${fmtCourt(lundi)}`;
      $("#asEtapes", m).innerHTML = ETAPES.map((t, k) => `<li class="${k < etape ? "ok" : k === etape ? "on" : ""}"><button type="button" data-etape="${k}" ${k === FIN ? (etape !== FIN ? "disabled" : "") : etape === FIN && annul ? "disabled" : ""}><i>${k < etape ? picto("check") : k + 1}</i>${t}</button></li>`).join("");
      $("#asCorps", m).innerHTML = [synthese, seances, fiches, outils, pret][etape]();
      $("#asPied", m).innerHTML = etape === 0
        ? `<span class="hint">Rien n'est enregistré avant que tu valides.</span><span class="sp"></span><button type="button" class="ghost" data-etape="1">Étape par étape</button><button type="button" class="primary" data-tout ${A.props || P.some((p) => p.modele) ? "" : "disabled"}>${picto("sparkles")} Tout accepter</button>`
        : etape < FIN
          ? `<span class="hint">${["", `${picto("check")} garder · ${picto("x")} laisser vide`, "Rien n'est créé avant la dernière étape.", "Rien n'est créé avant que tu valides."][etape]}</span><span class="sp"></span><button type="button" class="ghost" data-etape="${etape - 1}">${picto("chevron-left")} ${ETAPES[etape - 1]}</button>${etape < FIN - 1 ? `<button type="button" class="primary" data-etape="${etape + 1}">Continuer ${picto("chevron-right")}</button>` : `<button type="button" class="primary" data-tout>${picto("check")} Tout enregistrer</button>`}`
          : `<span class="sp"></span><button type="button" class="ghost" data-va="journal">Voir le cahier journal</button><button type="button" class="primary" data-close>Terminer</button>`;
      if (!effet) return;
      vague($$("#asCorps .as-st, #asCorps .as-q, #asCorps .as-l.prop, #asCorps .as-l.ret, #asCorps .as-puce.on", m), "entre");
      if (etape === FIN && annul) fete();
    };
    dessiner();
    m.onchange = (e) => { const sel = e.target.closest("select[data-modele]"); if (sel) { o.fiches[sel.dataset.modele] = sel.value; dessiner(false); } };
    m.onclick = (e) => {
      const t = e.target.closest("button"); if (!t) return;
      const d = t.dataset;
      if (d.sem != null) { if (+d.sem) { lundi = addDays(lundi, +d.sem); neuf(); etape = 0; } else { lundi = lundiAPreparer(); neuf(); etape = 0; } return dessiner(); }
      if (d.etape != null) { etape = +d.etape; return dessiner(); }
      if (t.hasAttribute("data-tout")) { appliquer(); etape = FIN; return dessiner(); }
      if (d.fiche) { const p = P.find((y) => y.id === d.fiche); if (p) o.fiches[d.fiche] = p.modele ? false : p.probable; return dessiner(false); }
      if (d.fiches) { for (const p of P) if (!p.existe) o.fiches[p.id] = d.fiches === "0" ? false : p.modele || p.probable; return dessiner(false); }
      if (d.outil) { const p = P.find((y) => y.id === d.outil); if (p) o.outils[d.outil] = p.outils.includes(d.ref) ? p.outils.filter((r) => r !== d.ref) : [...p.outils, d.ref]; return dessiner(false); }
      if (d.href) { closeModal(true); location.hash = d.href; return; }
      if (t.hasAttribute("data-annuler")) { annuler(); return dessiner(false); }
      if (t.hasAttribute("data-imprimer-sem")) return imprimerSemaine(lundi);
      if (t.hasAttribute("data-autre")) { variante += DISPOSITIONS.length; return dessiner(); }
      if (d.disp != null) { variante = Math.floor(variante / DISPOSITIONS.length) * DISPOSITIONS.length + +d.disp; return dessiner(); }
      if (d.opt) { o[d.opt] = !o[d.opt]; return dessiner(); }
      if (d.garde) { if (o.verrous[d.garde]) delete o.verrous[d.garde]; else o.verrous[d.garde] = A.r.placements[d.garde]; FX.bosse?.(t); return dessiner(false); }
      if (d.vide) { delete o.verrous[d.vide]; o.vides.push(d.vide); return dessiner(false); }
      if (d.revide) { o.vides = o.vides.filter((k) => k !== d.revide); return dessiner(false); }
      if (d.va) {
        if (d.va === "fiches" || d.va === "outils") { etape = d.va === "fiches" ? 2 : 3; return dessiner(); }
        const cible = { seances: null, journal: `#/journal/${A.D.colonnes.find((c) => !c.ferme)?.date ?? lundi}`, progressions: "#/progressions", montableau: "#/montableau" }[d.va];
        if (d.va === "avance") { o.avance = true; return dessiner(); }
        if (!cible) { etape = 1; return dessiner(); }
        closeModal(true); location.hash = cible;
      }
    };
  });
}
// ---------- v0.160 : imprimer ma semaine (un seul PDF) ----------
// Depuis « C'est prêt » de l'assistant : le cahier journal de la semaine, les fiches de prép liées aux cours de la
// semaine (dans l'ordre des cours) et les feuilles À imprimer de ces fiches, avec les réglages habituels de chaque
// document (sens, couleurs, réglages enregistrés de chaque feuille). Un seul PDF, ou la fenêtre d'impression.
function contenuSemaine(lundi) {
  const fiches = [], vus = new Set();
  for (let i = 0; i < 6; i++) {
    const d = addDays(lundi, i), J = state.journal[d];
    for (const sl of creneauxDuJour(d).slice().sort((a, b) => a.debut.localeCompare(b.debut))) {
      const f = state.fiches.find((x) => x.id === J?.creneaux?.[sl.id]?.ficheId);
      if (f && !vus.has(f.id)) { vus.add(f.id); fiches.push(f); }
    }
  }
  const feuilles = [...new Set(fiches.flatMap((f) => f.phases.map((ph) => ph.outil)).filter((r) => r?.startsWith("g:") && GENERATEURS.some((g) => "g:" + g.id === r)))];
  return { fiches, feuilles };
}
async function pagesGenerateur(g, ratio) {
  const saved = state.reglages.imprimer?.[g.id] ?? {};
  const p = Object.fromEntries(g.params.map((x) => [x.key, saved[x.key] ?? defParam(g, x)]));
  g.change?.(p);
  const seed = saved._seed ?? 12345;
  let prep = null;
  if (g.prepare) { try { prep = await g.prepare(p, { rnd: seeded(seed) }); } catch (err) { prep = { erreur: err.message || String(err) }; } }
  try { return g.render(p, { rnd: seeded(seed), esc, eleves: elevesClasse(), xRatio: ratio, statutJour, prep }); }
  catch (err) { return [`<div class="page"><p>Impossible de générer « ${esc(g.nom)} » (${esc(err.message)}).</p></div>`]; }
}
const estPaysage = (h) => /^<div class="page [^"]*\bpaysage\b/.test(h.trim());
function imprimerSemaine(lundi) {
  const { fiches, feuilles } = contenuSemaine(lundi), r = (state.reglages.impression ??= {});
  const o = { journal: true, fiches: true, feuilles: true, ...(r.semaine ?? {}) };
  const nom = `Ma semaine du ${new Date(lundi + "T12:00").toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}`;
  const ligne = (k, lab, n) => `<label class="check"><input type="checkbox" data-sem="${k}" ${o[k] && n !== 0 ? "checked" : ""} ${n === 0 ? "disabled" : ""}> <span>${lab}</span></label>`;
  openModal(`<h2>${picto("printer")} Imprimer ma semaine</h2>
    <div class="imp-dlg"><div class="imp-opts">
      <div class="field"><span class="field-label">Dans le document</span><div class="sem-quoi">
        ${ligne("journal", `Cahier journal de la semaine du ${esc(fmtCourt(lundi))}`)}
        ${ligne("fiches", fiches.length ? `${fiches.length} fiche${fiches.length > 1 ? "s" : ""} de prép, dans l'ordre des cours` : "Aucune fiche de prép liée aux cours", fiches.length)}
        ${ligne("feuilles", feuilles.length ? `${feuilles.length} feuille${feuilles.length > 1 ? "s" : ""} à imprimer : ${esc(feuilles.map((ref) => outilDe(ref)?.nom).join(", "))}` : "Aucune feuille à imprimer dans les fiches", feuilles.length)}
      </div></div>
      <p class="hint">Chaque document garde ses réglages d'impression habituels : sens de la page, couleurs, et les réglages enregistrés de chaque feuille dans À imprimer. Chaque feuille est en un exemplaire : le nombre de copies se choisit à l'impression.</p>
    </div><div class="imp-apercu sem-apercu" aria-label="Aperçu"></div></div>
    <p class="hint">« PDF » enregistre un seul fichier. « Imprimer » ouvre la fenêtre de ton navigateur.</p>
    <div class="actions"><span class="hint imp-etat" aria-live="polite"></span><button data-close class="ghost">Annuler</button>
      <span class="colle"><button class="ghost" id="semPdf">${picto("download")} PDF</button><button class="primary" id="semGo">${picto("printer")} Imprimer</button></span></div>`, (m) => {
    m.classList.add("modal-large");
    const ap = $(".sem-apercu", m), etat = $(".imp-etat", m);
    let tour = 0;
    const partie = (titre) => { ap.insertAdjacentHTML("beforeend", `<h4 class="sem-t">${titre}</h4><div class="sem-pages"></div>`); return ap.lastElementChild; };
    const dessiner = async () => {
      const moi = ++tour; ap.innerHTML = ""; etat.textContent = "Préparation de l'aperçu…";
      $$("#semPdf, #semGo", m).forEach((b) => (b.disabled = true));
      if (o.journal) { const c = { ...IMP_DEF.journal, ...DEF_JOURNAL, ...r.journal, p: "semaine" }; composerFeuilles(partie("Cahier journal"), feuilleJournal(lundi, c, `Semaine du ${fmtCourt(lundi)}`), c); }
      if (o.fiches) for (const f of fiches) { const c = { ...IMP_DEF.fiche, ...DEF_FICHE, ...r.fiche }; composerFeuilles(partie(esc(f.titre || "Fiche de préparation")), { classe: `fp fp-${c.o}`, style: `--dc:${discCoul(f.discipline)}`, blocs: ficheBlocs(f, c) }, c); }
      if (o.feuilles && feuilles.length) {
        const gs = feuilles.map((ref) => GENERATEURS.find((g) => "g:" + g.id === ref));
        const ratio = gs.some((g) => g.cursive) ? await cursiveRatio() : 0.42;
        for (const g of gs) {
          const pages = await pagesGenerateur(g, ratio);
          if (moi !== tour || !ap.isConnected) return;
          const z = partie(esc(g.nom)), pay = pages.some(estPaysage);
          z.style.setProperty("--s", Math.min(0.62, (z.clientWidth - 6) / ((pay ? 297 : 210) * MM)) || 0.4);
          z.innerHTML = pages.map((h) => `<div class="page-wrap${estPaysage(h) ? " paysage" : ""}">${h}</div>`).join("");
        }
      }
      if (moi !== tour) return;
      const n = $$(".page", ap).length;
      etat.textContent = n ? `${n} page${n > 1 ? "s" : ""}` : "Rien à imprimer : coche au moins un document.";
      $$("#semPdf, #semGo", m).forEach((b) => (b.disabled = !n));
    };
    m.oninput = (e) => { const k = e.target.dataset.sem; if (!k) return; o[k] = e.target.checked; r.semaine = { journal: o.journal, fiches: o.fiches, feuilles: o.feuilles }; save("reglages"); dessiner(); };
    m.onclick = async (e) => {
      const go = e.target.closest("#semGo"), pdf = e.target.closest("#semPdf"); if (!go && !pdf) return;
      const pages = $$(".page", ap); if (!pages.length) return;
      if (go) { const copie = pages.map((p) => p.cloneNode(true)); closeModal(true); return imprimerFeuilles(copie, { o: "portrait" }, nom); }
      const btns = $$("#semGo, #semPdf", m); btns.forEach((x) => (x.disabled = true));
      try { await (await import("./pdf.js")).pagesEnPDF(pages, nom, (i, n) => { etat.textContent = `Création du PDF… page ${i + 1}/${n}`; }); closeModal(true); }
      catch (err) { etat.textContent = `PDF impossible : ${err.message || err}`; btns.forEach((x) => (x.disabled = false)); }
    };
    dessiner();
  });
}
// Cahier journal imprimé : un jour ou toute la semaine, un tableau par jour (coupé entre les feuilles si besoin).
function imprimerJournal(date, portee = "jour") {
  const lundi = lundiDe(date);
  const sousTitre = (c) => (c.p === "semaine" ? `Semaine du ${fmtCourt(lundi)}` : capit(fmtLong(date)));
  ouvrirImpression({
    kind: "journal", titre: "Imprimer le cahier journal",
    defauts: DEF_JOURNAL,
    force: { p: portee },
    nom: (c) => [c.titre || "Cahier journal", sousTitre(c)].filter(Boolean).join(" - "),
    champs: [
      { t: "seg", k: "p", label: "Quoi ?", options: [["jour", "Ce jour"], ["semaine", "Toute la semaine"]] },
      { t: "texte", k: "titre", label: "Titre", placeholder: "Cahier journal" },
      { t: "bascules", label: "Afficher", items: [["objectif", "Objectifs"], ["comp", "Compétences"], ["notes", "Contenu, remarques"], ["diff", "Différenciation"], ["supports", "Supports"], ["appel", "Absents"], ["devoirs", "Devoirs à donner"], ["remarques", "Remarques du jour"], ["colBilan", "Colonne vide pour le bilan"]] },
    ],
    feuille: (c) => feuilleJournal(date, c, sousTitre(c)),
  });
}
const DEF_JOURNAL = { titre: "Cahier journal", objectif: true, comp: true, notes: true, diff: true, supports: true, devoirs: true, remarques: true, appel: true, colBilan: false };
function feuilleJournal(date, c, sousTitre) {
  const lundi = lundiDe(date);
  const jours = c.p === "semaine" ? [0, 1, 2, 3, 4, 5].map((i) => addDays(lundi, i)).filter((x) => creneauxDuJour(x).length || state.journal[x]?.notes) : [date];
  const blocs = jours.flatMap((x) => journalJourBlocs(x, c, c.p === "semaine"));
  return { classe: "ep-doc ep-journal", tete: `<h1>${esc(c.titre || "Cahier journal")}</h1><p>${esc(sousTitre)}</p>`, blocs: blocs.length ? blocs : [`<p class="ep-vide">Aucun créneau.</p>`] };
}
function journalJourBlocs(x, c, avecDate) {
  const J = state.journal[x] ?? { creneaux: {} }, st = statutJour(x), slots = creneauxDuJour(x);
  const a = state.appel[x], absents = a ? elevesClasse().filter((e) => a.matin?.[e.id] === "A" || a.aprem?.[e.id] === "A") : [];
  const ip = J.imprevu;
  const infos = [
    ...evenementsDu(x).map((e) => `${esc(evtTitre(e))}${e.note ? ` : ${esc(e.note)}` : ""}`),
    ip && `${esc(ip.type === "sortie" ? ip.libelle || "Sortie" : ip.type === "absent" ? "Absent·e" : "École fermée")} (${ip.journee ? "toute la journée" : ip.quand === "matin" ? "le matin" : ip.quand === "aprem" ? "l'après-midi" : `${esc(ip.debut)}–${esc(ip.fin)}`})`,
    c.appel && absents.length && `Absents : ${absents.map((e) => esc(e.prenom)).join(", ")}`,
  ].filter(Boolean);
  const contenu = (s) => {
    const k = J.creneaux?.[s.id] ?? {}, f = state.fiches.find((y) => y.id === k.ficheId);
    const comp = c.comp ? (k.competences ?? []).map((id) => compById[id]?.texte).filter(Boolean) : [];
    return [
      f && `<b>${esc(f.titre)}</b>${c.objectif && f.objectif && !k.objectif?.trim() ? ` : ${esc(f.objectif)}` : ""}`,
      c.objectif && k.objectif?.trim() && `<div><b>Objectif :</b> ${esc(k.objectif)}</div>`,
      comp.length && `<div class="ep-leg">${comp.map(esc).join(" · ")}</div>`,
      c.notes && k.notes?.trim() && `<div class="ep-texte">${esc(k.notes.trim())}</div>`,
      c.diff && k.differenciation?.trim() && `<div><i>Différenciation : ${esc(k.differenciation)}</i></div>`,
      c.supports && k.supports?.length && `<div class="ep-leg">Supports : ${k.supports.map((y) => esc(y.type === "lien" ? `${y.titre ? y.titre + " : " : ""}${y.url}` : y.nom)).join(" · ")}</div>`,
    ].filter(Boolean).join("");
  };
  const titre = avecDate ? `<h2>${capit(fmtLong(x))}</h2>` : "";
  const out = [];
  if (st && st.type !== "weekend" && !J.slots) out.push(`<section class="ep-sec">${titre}<p><b>${esc(st.nom)}</b></p></section>`);
  else if (slots.length) out.push(`<section class="ep-sec">${titre}${infos.length ? `<p class="ep-leg">${infos.join(" · ")}</p>` : ""}
    <table class="ep-tab ep-jt"><thead><tr><th>Horaire</th><th>Discipline</th><th>Contenu</th>${c.colBilan ? "<th class=\"ep-jt-bilan\">Bilan</th>" : ""}</tr></thead>
    <tbody>${slots.map((s) => `<tr style="--c:${s.couleur || "#eee"}"><td class="ep-jt-h">${esc(s.debut)}–${esc(s.fin)}</td><td class="ep-jt-d"><b>${esc(s.discipline)}</b>${s.niveau ? ` <span class="ep-niv">${esc(s.niveau)}</span>` : ""}${s.libelle ? `<div>${esc(s.libelle)}</div>` : ""}</td><td>${contenu(s)}</td>${c.colBilan ? "<td></td>" : ""}</tr>`).join("")}</tbody></table></section>`);
  if (c.devoirs) { const p = prochainJourClasse(x), L = (state.devoirs[p] ?? []).filter((d) => d.texte?.trim());
    if (L.length && !avecDate) out.push(epSection(`Devoirs pour le ${fmtCourt(p)}`, `<ul class="ep-devoirs">${L.map((d) => `<li>${dvLigneEp(d)}</li>`).join("")}</ul>`)); }
  if (c.remarques && J.notes?.trim()) out.push(epSection(avecDate ? `Remarques du ${fmtCourt(x)}` : "Remarques du jour", `<p class="ep-texte">${esc(J.notes.trim())}</p>`));
  return out;
}

// ---------- APPEL ----------
// state.appel[date] = { matin: {id: "A"|"R"}, aprem: {...}, cantine: {id: true},
//   motifs: {id: { motif, note?, justifie? }} (v0.253 : pour la journée, vaut pour les absences et retards du jour),
//   decharges: [{ id, eleve, heure, par, motif? }] (v0.253 : élève récupéré pendant la journée, la personne signe une décharge) }.
// Tout reste sur l'appareil. Turing peut écrire l'appel (prénoms remplacés), il ne lit ni les motifs ni les décharges.
const MOTIFS_ABS = ["Maladie", "Rendez-vous médical", "Raison familiale", "Autre"];
const appelVide = () => ({ matin: {}, aprem: {}, cantine: {} });
const etatJour = (x, id) => ({ m: x?.matin?.[id], a: x?.aprem?.[id] });
function lienAppelTxt(x, id) {
  const { m, a } = etatJour(x, id), L = { A: "absent", R: "en retard" };
  if (m && m === a) return `${L[m]} toute la journée`;
  return [m && `${L[m]} le matin`, a && `${L[a]} l'après-midi`].filter(Boolean).join(", ");
}
// Chiffres d'un élève sur une liste de jours : demi-journées d'absence (dont justifiées), retards, décharges, cantine.
function chiffresAppel(jours, id) {
  const r = { a: 0, aj: 0, r: 0, d: 0, k: 0, detail: [] };
  for (const d of jours) {
    const x = state.appel[d]; if (!x) continue;
    const mo = x.motifs?.[id], { m, a } = etatJour(x, id);
    for (const v of [m, a]) { if (v === "A") { r.a++; if (mo?.justifie) r.aj++; } if (v === "R") r.r++; }
    if (x.cantine?.[id]) r.k++;
    const dch = (x.decharges ?? []).filter((y) => y.eleve === id); r.d += dch.length;
    if (m || a || dch.length) r.detail.push({ date: d, etat: lienAppelTxt(x, id), mo: m || a ? mo : null, dch });
  }
  return r;
}
const motifTxt = (mo) => (mo ? [mo.motif, mo.note?.trim()].filter(Boolean).join(" : ") + (mo.justifie ? " (justifié)" : " (non justifié)") : "motif non noté");
const dechargeTxt = (y) => [`récupéré(e) à ${y.heure || "?"}`, y.par?.trim() && `par ${y.par.trim()}`, y.motif?.trim() && `(${y.motif.trim()})`].filter(Boolean).join(" ");
function viewAppel(dateISO) {
  const date = dateISO || isoLocal(new Date());
  if (!dateISO) { location.replace(`#/appel/${date}`); return; }
  if (!elevesClasse().length) { app.innerHTML = `<div class="empty"><span>${ico("sec-eleves")}</span><p>Ajoute d'abord tes élèves.</p><a class="primary btn" href="#/classe">Mes élèves</a></div>`; return; }
  let demi = new Date().getHours() >= 12 && date === isoLocal(new Date()) ? "aprem" : "matin";
  const A = () => (state.appel[date] ??= appelVide());
  const draw = () => {
    const a = state.appel[date] ?? appelVide(), E = elevesClasse(), ids = new Set(E.map((e) => e.id));
    const abs = E.filter((e) => a[demi][e.id] === "A").length, ret = E.filter((e) => a[demi][e.id] === "R").length;
    const cant = E.filter((e) => a.cantine[e.id]).length;
    const manquants = E.filter((e) => a.matin[e.id] || a.aprem[e.id]);
    const dch = (a.decharges ?? []).filter((y) => ids.has(y.eleve)).sort((x, y) => (x.heure || "").localeCompare(y.heure || ""));
    const prenom = (id) => esc(E.find((e) => e.id === id)?.prenom ?? "?");
    app.innerHTML = `
      <div class="toolbar">
        <a class="round-btn ghost" href="#/appel/${addDays(date, -1)}" aria-label="Jour précédent">‹</a>
        <input type="date" id="dp" value="${date}" style="width:auto">
        <a class="round-btn ghost" href="#/appel/${addDays(date, 1)}" aria-label="Jour suivant">›</a>
        <div class="seg"><button data-demi="matin" class="${demi === "matin" ? "on" : ""}">${picto("sun")} Matin</button><button data-demi="aprem" class="${demi === "aprem" ? "on" : ""}">${picto("cloud-sun")} Après-midi</button></div>
        <span class="colle"><button class="pill ico-tel" data-dch="" title="Noter une décharge : un élève récupéré pendant la journée">${picto("file-pen")} Décharge</button><a class="pill" href="#/appel/bilan">Bilan du mois</a>${state.reglages.plans?.[classeActive().id] && date === isoLocal(new Date()) ? `<a class="pill" href="#/plan/appel">${picto("layout-dashboard")} Sur le plan</a>` : ""}</span>
      </div>
      <div class="appel-sum"><span class="ok">${picto("circle-check")} ${E.length - abs} présent(s)</span><span class="ko">${picto("circle-x")} ${abs} absent(s)</span>${ret ? `<span class="late">${picto("alarm-clock")} ${ret} retard(s)</span>` : ""}<span class="cant">${picto("utensils")} ${cant} à la cantine</span>${aide(`<p>Touche un prénom pour passer de présent à absent, puis en retard. L'appel du matin et celui de l'après-midi sont séparés : choisis le moment en haut.</p><p>Touche ${picto("utensils")} pour la cantine.</p><p>Sous la liste, note le motif de chaque absence et si elle est justifiée. Le bouton Décharge sert quand un parent vient chercher un élève pendant la journée.</p>`, "Comment faire l'appel")}</div>
      <div class="appel-grid">${E.map((e) => { const v = a[demi][e.id] ?? "P";
        return `<div class="appel-card s-${v}"><button class="appel-name" data-e="${e.id}"><span class="appel-ico">${v === "A" ? picto("circle-x") : v === "R" ? picto("alarm-clock") : picto("circle-check")}</span>${esc(e.prenom)}</button><button class="appel-cant ${a.cantine[e.id] ? "on" : ""}" data-c="${e.id}" aria-label="Cantine ${esc(e.prenom)}">${picto("utensils")}</button></div>`; }).join("")}</div>
      ${manquants.length ? `<section class="panel appel-motifs"><div class="panel-head"><h3>Absences et retards du jour</h3></div>
        <ul class="appel-liste">${manquants.map((e) => { const mo = a.motifs?.[e.id];
          return `<li><button class="appel-ligne" data-mo="${e.id}"><b>${esc(e.prenom)}</b><span class="hint">${esc(lienAppelTxt(a, e.id))}</span><span class="grow"></span>${mo ? `<span class="appel-motif ${mo.justifie ? "j" : "nj"}">${mo.justifie ? picto("circle-check") : picto("circle-help")} ${esc(mo.motif || "Motif")}${mo.justifie ? " · justifiée" : " · non justifiée"}</span>` : `<span class="appel-motif vide">${picto("pencil")} Motif</span>`}</button></li>`; }).join("")}</ul></section>` : ""}
      ${dch.length ? `<section class="panel appel-motifs"><div class="panel-head"><h3>Décharges</h3></div>
        <ul class="appel-liste">${dch.map((y) => `<li><button class="appel-ligne" data-dch="${y.id}"><b>${prenom(y.eleve)}</b><span class="hint">${esc(dechargeTxt(y))}</span></button></li>`).join("")}</ul></section>` : ""}`;
    $("#dp").onchange = (ev) => { if (ev.target.value) location.hash = `#/appel/${ev.target.value}`; };
  };
  app.onclick = (e) => {
    const t = e.target.closest("button"); if (!t) return;
    if (t.dataset.demi) demi = t.dataset.demi;
    if (t.dataset.e) { const a = A(), cur = a[demi][t.dataset.e] ?? "P"; const next = { P: "A", A: "R", R: "P" }[cur]; if (next === "P") delete a[demi][t.dataset.e]; else a[demi][t.dataset.e] = next; save("appel"); }
    if (t.dataset.c) { const a = A(); a.cantine[t.dataset.c] = !a.cantine[t.dataset.c]; save("appel"); }
    if (t.dataset.mo) return ouvrirMotif(date, t.dataset.mo, draw);
    if (t.dataset.dch !== undefined) return ouvrirDecharge(date, t.dataset.dch, draw);
    draw();
  };
  draw();
}
function ouvrirMotif(date, id, redraw) {
  const el = state.eleves.find((e) => e.id === id); if (!el) return;
  const mo = state.appel[date]?.motifs?.[id] ?? {};
  let motif = mo.motif ?? "", just = !!mo.justifie;
  const seg = () => MOTIFS_ABS.map((m) => `<button type="button" data-m="${esc(m)}" class="${motif === m ? "on" : ""}" aria-pressed="${motif === m}">${esc(m)}</button>`).join("");
  const segJ = () => `<button type="button" data-j="1" class="${just ? "on" : ""}" aria-pressed="${just}">${picto("circle-check")} Oui</button><button type="button" data-j="0" class="${just ? "" : "on"}" aria-pressed="${!just}">Non</button>`;
  openModal(`<form id="fmo" class="dv-form"><h2>${esc(el.prenom)}</h2><p class="hint">${capit(fmtLong(date))} · ${esc(lienAppelTxt(state.appel[date], id) || "présent")}</p>
    <div class="field"><span class="field-label">Motif</span><div class="seg wrap" id="moSeg">${seg()}</div></div>
    <label>Précision <span class="hint">(facultatif)</span><input name="note" value="${esc(mo.note ?? "")}" placeholder="Ex. : certificat médical, mot des parents"></label>
    <div class="field"><span class="field-label">Justifiée${aide("Oui quand la famille a donné un motif valable (mot, appel, certificat). Le bilan du mois sépare les demi-journées justifiées des autres.")}</span><div class="seg" id="moJ">${segJ()}</div></div>
    <div class="actions">${state.appel[date]?.motifs?.[id] ? `<button type="button" class="danger" id="moSup" title="Effacer le motif" aria-label="Effacer le motif">${picto("trash-2")}<span class="pc-seul"> Effacer</span></button>` : ""}<button type="button" class="ghost" data-close>Annuler</button><button class="primary">Enregistrer</button></div></form>`, (m) => {
    const f = $("#fmo", m);
    $("#moSeg", m).onclick = (e) => { const b = e.target.closest("[data-m]"); if (!b) return; motif = motif === b.dataset.m ? "" : b.dataset.m; $("#moSeg", m).innerHTML = seg(); };
    $("#moJ", m).onclick = (e) => { const b = e.target.closest("[data-j]"); if (!b) return; just = b.dataset.j === "1"; $("#moJ", m).innerHTML = segJ(); };
    $("#moSup", m)?.addEventListener("click", () => { const x = state.appel[date]; delete x.motifs[id]; if (!Object.keys(x.motifs).length) delete x.motifs; save("appel"); closeModal(true); redraw(); });
    f.onsubmit = (e) => {
      e.preventDefault();
      const x = (state.appel[date] ??= appelVide()), note = f.note.value.trim();
      (x.motifs ??= {})[id] = Object.fromEntries(Object.entries({ motif: motif || undefined, note: note || undefined, justifie: just || undefined }).filter(([, v]) => v !== undefined));
      save("appel"); closeModal(true); redraw();
    };
  });
}
function ouvrirDecharge(date, did, redraw) {
  const x0 = state.appel[date], d = did ? x0?.decharges?.find((y) => y.id === did) : null;
  if (did && !d) return;
  const E = elevesClasse(), now = new Date(), heure = d?.heure ?? `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  openModal(`<form id="fdch" class="dv-form"><h2>${picto("file-pen")} ${d ? "Modifier la décharge" : "Décharge"}</h2><p class="hint">${capit(fmtLong(date))}</p>
    <div class="dv-champs">
      <label>Élève<select name="eleve" required>${d ? "" : `<option value="">Choisir</option>`}${E.map((e) => `<option value="${e.id}" ${d?.eleve === e.id ? "selected" : ""}>${esc(e.prenom)}</option>`).join("")}</select></label>
      <label>Heure<input type="time" name="heure" value="${heure}" required></label>
    </div>
    <label>Récupéré(e) par<input name="par" value="${esc(d?.par ?? "")}" placeholder="Nom et lien : sa mère, son grand-père…" required></label>
    <label>Motif <span class="hint">(facultatif)</span><input name="motif" value="${esc(d?.motif ?? "")}" placeholder="Ex. : rendez-vous chez l'orthophoniste"></label>
    <div class="actions">${d ? `<button type="button" class="danger" id="dchSup" title="Supprimer" aria-label="Supprimer">${picto("trash-2")}<span class="pc-seul"> Supprimer</span></button>` : ""}<button type="button" class="ghost" data-close>Annuler</button><button class="primary">${d ? "Enregistrer" : "Ajouter"}</button></div></form>`, (m) => {
    const f = $("#fdch", m);
    $("#dchSup", m)?.addEventListener("click", () => { x0.decharges = x0.decharges.filter((y) => y !== d); if (!x0.decharges.length) delete x0.decharges; save("appel"); closeModal(true); redraw(); });
    f.onsubmit = (e) => {
      e.preventDefault();
      if (!f.eleve.value) return f.eleve.focus();
      const champs = { eleve: f.eleve.value, heure: f.heure.value, par: f.par.value.trim(), motif: f.motif.value.trim() || undefined };
      if (d) { Object.assign(d, champs); if (!d.motif) delete d.motif; }
      else { const x = (state.appel[date] ??= appelVide()); (x.decharges ??= []).push(Object.fromEntries(Object.entries({ id: uid(), ...champs }).filter(([, v]) => v !== undefined))); }
      save("appel"); closeModal(true); redraw();
    };
  });
}
// ---------- PLAN DE CLASSE (v0.249, js/plan-classe.js) ----------
// Un plan par classe dans reglages.plans. L'appel fait sur le plan est celui du jour (matin ou après-midi selon l'heure).
function viewPlanClasse(mode) {
  const cl = classeActive().id, date = isoLocal(new Date()), demi = new Date().getHours() >= 12 ? "aprem" : "matin";
  const A = () => (state.appel[date] ??= { matin: {}, aprem: {}, cantine: {} });
  viewPlan({
    app, picto, toast,
    plan: () => state.reglages.plans?.[cl] ?? null,
    creer: (p) => { state.reglages.plans ??= {}; if (p) state.reglages.plans[cl] = p; else delete state.reglages.plans[cl]; save("reglages"); },
    sauver: () => save("reglages"),
    eleves: () => elevesClasse(),
    appel: {
      lire: (id) => state.appel[date]?.[demi]?.[id],
      basculer: (id) => { const a = A(), cur = a[demi][id] ?? "P", next = { P: "A", A: "R", R: "P" }[cur]; if (next === "P") delete a[demi][id]; else a[demi][id] = next; save("appel"); },
      resume: () => {
        const a = state.appel[date]?.[demi] ?? {}, E = elevesClasse();
        return { date: capit(fmtLong(date)), demi: demi === "matin" ? "matin" : "après-midi", presents: E.filter((e) => a[e.id] !== "A").length, absents: E.filter((e) => a[e.id] === "A").map((e) => e.prenom), retards: E.filter((e) => a[e.id] === "R").map((e) => e.prenom) };
      },
    },
    imprimer: (html) => imprimerDocument({ kind: "planClasse", titre: "Imprimer le plan de classe", doc: "Plan de classe", sous: nomClasseImp(), defauts: { o: "paysage" }, classe: "ep-plan", blocs: () => [html] }),
  }, mode);
}
// Bilan mensuel de l'appel
function imprimerAppelBilan(ym) {
  const mois = new Date(ym + "-15").toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
  imprimerDocument({
    kind: "appelBilan", titre: "Imprimer le bilan de l'appel", doc: `Absences et retards : ${mois}`,
    sous: nomClasseImp(),
    defauts: { o: "portrait", abs: true, just: true, ret: true, dch: true, detail: true, cantine: false, seulement: false },
    champs: [{ t: "bascules", label: "Afficher", items: [["abs", "Demi-journées d'absence"], ["just", "Dont justifiées"], ["ret", "Retards"], ["dch", "Décharges"], ["cantine", "Repas à la cantine"], ["detail", "Détail : dates, motifs, décharges"], ["seulement", "Seulement les élèves absents ou en retard"]] }],
    blocs: (c) => {
      const jours = Object.keys(state.appel).filter((d) => d.startsWith(ym)).sort();
      let rows = elevesClasse().map((e) => ({ e, ...chiffresAppel(jours, e.id) }));
      if (c.seulement) rows = rows.filter((x) => x.a || x.r || x.d);
      const cols = [["abs", "Demi-journées d'absence", "a"], ["just", "Dont justifiées", "aj"], ["ret", "Retards", "r"], ["dch", "Décharges", "d"], ["cantine", "Repas à la cantine", "k"]].filter(([k]) => c[k]);
      const tot = (f) => rows.reduce((t, x) => t + x[f], 0);
      const det = rows.filter((x) => x.detail.length);
      return [
        `<p class="ep-leg">${jours.length} jour(s) d'appel enregistré(s). Les absences sont comptées en demi-journées.</p>`,
        rows.length ? `<table class="ep-tab ep-centre"><thead><tr><th>Élève</th>${cols.map(([, l]) => `<th>${l}</th>`).join("")}</tr></thead>
          <tbody>${rows.map((x) => `<tr><th>${esc(x.e.prenom)}</th>${cols.map(([, , f]) => `<td>${x[f] || ""}</td>`).join("")}</tr>`).join("")}</tbody>
          ${cols.length ? `<tfoot><tr><th>Total</th>${cols.map(([, , f]) => `<td>${tot(f)}</td>`).join("")}</tr></tfoot>` : ""}</table>` : `<p class="ep-vide">Aucune absence ni aucun retard ce mois-ci.</p>`,
        c.detail && det.length && epSection("Détail", `<ul class="ep-puces">${det.map((x) => `<li><b>${esc(x.e.prenom)}</b> : ${x.detail.map((y) => [y.etat && `${fmtCourt(y.date)}, ${esc(y.etat)}, ${esc(motifTxt(y.mo))}`, ...y.dch.map((z) => `${fmtCourt(y.date)}, décharge, ${esc(dechargeTxt(z))}`)].filter(Boolean).join(" ; ")).join(" ; ")}</li>`).join("")}</ul>`),
      ];
    },
  });
}
// Séances d'APC : liste de l'année, ou une séance
const apcComps = (a) => [...a.compIds.map((x) => compById[x]?.texte ?? ""), a.competence].filter(Boolean);
const prenomDe = (id) => state.eleves.find((e) => e.id === id)?.prenom;
function imprimerApcListe() {
  const liste = [...state.apc].sort((a, b) => (a.date || "").localeCompare(b.date || ""));
  const total = liste.reduce((t, a) => t + (+a.duree || 0), 0);
  imprimerDocument({
    kind: "apcListe", titre: "Imprimer les séances d'APC", doc: "Séances d'APC",
    sous: [nomClasseImp(), anneeScolaire(), `${liste.length} séance(s), ${minutesTxt(total)}`].filter(Boolean).join(" · "),
    defauts: { o: "portrait", eleves: true, comps: true, supports: false, bilan: true },
    champs: [{ t: "bascules", label: "Afficher", items: [["eleves", "Élèves présents"], ["comps", "Compétences travaillées"], ["supports", "Supports utilisés"], ["bilan", "Comment ça s'est passé"]] }],
    blocs: (c) => [liste.length ? `<table class="ep-tab"><thead><tr><th>Date</th><th>Durée</th>${c.eleves ? "<th>Élèves</th>" : ""}<th>Objectif</th>${c.bilan ? "<th>Bilan</th>" : ""}</tr></thead>
      <tbody>${liste.map((a) => `<tr><th>${a.date ? fmtDate(a.date) : "—"}</th><td>${minutesTxt(+a.duree || 0)}</td>${c.eleves ? `<td>${a.eleves.map(prenomDe).filter(Boolean).map(esc).join(", ")}</td>` : ""}
        <td>${esc(a.objectif || "")}${c.comps && apcComps(a).length ? `<div class="ep-leg">${apcComps(a).map(esc).join(" ; ")}</div>` : ""}${c.supports && a.supports.length ? `<div class="ep-leg">Supports : ${a.supports.map((s) => esc(s.type === "lien" ? s.titre || s.url : s.nom)).join(" ; ")}</div>` : ""}</td>
        ${c.bilan ? `<td class="ep-texte">${esc(a.bilan || "")}</td>` : ""}</tr>`).join("")}</tbody></table>` : `<p class="ep-vide">Aucune séance d'APC.</p>`],
  });
}
function imprimerApc(id) {
  const a = state.apc.find((x) => x.id === id); if (!a) return;
  imprimerDocument({
    kind: "apc", titre: "Imprimer la séance d'APC", doc: "Séance d'APC",
    sous: [a.date ? capit(fmtLong(a.date)) : "", minutesTxt(+a.duree || 0)].filter(Boolean).join(" · "),
    defauts: { o: "portrait", eleves: true, comps: true, supports: true, bilan: true, notes: false },
    champs: [{ t: "bascules", label: "Afficher", items: [["eleves", "Élèves présents"], ["comps", "Compétences travaillées"], ["supports", "Supports utilisés"], ["bilan", "Comment ça s'est passé"], ["notes", "Lignes pour prendre des notes"]] }],
    blocs: (c) => [
      epSection("Objectif", `<p>${esc(a.objectif || "—")}</p>`),
      c.eleves && epSection(`Élèves présents <small>${a.eleves.length}</small>`, `<p>${a.eleves.map(prenomDe).filter(Boolean).map(esc).join(", ") || "—"}</p>`),
      c.comps && apcComps(a).length && epSection("Compétences travaillées", `<ul class="ep-puces">${apcComps(a).map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`),
      c.supports && a.supports.length && epSection("Supports utilisés", `<ul class="ep-puces">${a.supports.map((s) => `<li>${s.type === "lien" ? `${esc(s.titre || s.url)}${s.titre ? ` <small>${esc(s.url)}</small>` : ""}` : esc(s.nom)}</li>`).join("")}</ul>`),
      c.bilan && a.bilan?.trim() && epSection("Comment ça s'est passé", `<p class="ep-texte">${esc(a.bilan.trim())}</p>`),
      c.notes && epSection("Notes", `<div class="ep-lignes">${"<div></div>".repeat(8)}</div>`),
    ],
  });
}
function viewAppelBilan() {
  const now = new Date();
  let ym = state.reglages._bilanMois ?? `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const draw = () => {
    const jours = Object.keys(state.appel).filter((d) => d.startsWith(ym)).sort();
    const rows = elevesClasse().map((e) => ({ e, ...chiffresAppel(jours, e.id) }));
    const avecDetail = rows.filter((x) => x.detail.length);
    app.innerHTML = `
      <div class="toolbar"><a class="pill ico-tel" href="#/appel">${picto("arrow-left")} Appel</a><input type="month" id="mo" value="${ym}" style="width:auto"><span class="grow"></span>${boutonImprimer("appelBilan", ym)}</div>
      <div class="sheet"><h2>Bilan ${new Date(ym + "-15").toLocaleDateString("fr-FR", { month: "long", year: "numeric" })}</h2>
      <p class="hint">${jours.length} jour(s) d'appel enregistrés. Les absences sont comptées en demi-journées.</p>
      <table><thead><tr><th>Élève</th><th>Demi-journées d'absence</th><th>Dont justifiées</th><th>Retards</th><th>Décharges</th></tr></thead>
      <tbody>${rows.map(({ e, a, aj, r, d }) => `<tr><td><a href="#/classe/${e.id}">${esc(e.prenom)}</a></td><td>${a}</td><td>${a ? aj : ""}</td><td>${r}</td><td>${d || ""}</td></tr>`).join("")}</tbody></table>
      ${avecDetail.length ? `<h3>Détail</h3><div class="appel-detail">${avecDetail.map(({ e, detail }) => `<div><b>${esc(e.prenom)}</b><ul>${detail.map((x) => `<li><a href="#/appel/${x.date}">${fmtCourt(x.date)}</a> : ${[x.etat && `${esc(x.etat)}, ${esc(motifTxt(x.mo))}`, ...x.dch.map((y) => `décharge, ${esc(dechargeTxt(y))}`)].filter(Boolean).join(" ; ")}</li>`).join("")}</ul></div>`).join("")}</div>` : ""}</div>`;
    $("#mo").onchange = (ev) => { ym = ev.target.value; draw(); };
  };
  draw();
}

// ---------- SUIVI ÉLÈVE ----------
// Graphiques : dernier résultat de chaque élève pour chaque compétence (comme le tableau de suivi),
// regroupés par discipline puis par domaine du référentiel (ou domaine saisi pour un item libre).
const ACQUIS = (c) => c === "A" || c === "D";
const vide4 = () => ({ NA: 0, PA: 0, A: 0, D: 0 });
const nb4 = (c) => c.NA + c.PA + c.A + c.D;
function domainesConnus(discipline) {
  const s = new Set(ALL_COMP.filter((c) => !discipline || c.discipline === discipline).map((c) => c.domaine));
  for (const ev of state.evaluations) for (const it of ev.items) if (!it.compId && it.domaine?.trim()) s.add(it.domaine.trim());
  return [...s].filter(Boolean).sort((a, b) => a.localeCompare(b, "fr"));
}
// { discipline: { domaine: { eleveId: {NA,PA,A,D} } } }
function statsDomaines() {
  const out = {};
  for (const c of resultatsParCompetence(null)) for (const [elId, r] of Object.entries(c.res)) {
    const dom = ((out[c.discipline] ??= {})[c.domaine] ??= {});
    (dom[elId] ??= vide4())[r.code]++;
  }
  return out;
}
const somme4 = (list) => list.reduce((t, c) => { for (const k in t) t[k] += c[k]; return t; }, vide4());
const pctAcquis = (c) => (nb4(c) ? Math.round(((c.A + c.D) / nb4(c)) * 100) : null);
// Couleur continue rouge → vert selon le pourcentage d'acquis (pas de seuil arbitraire).
const teinte = (p) => (p == null ? "#f4f1fb" : `hsl(${Math.round(p * 1.2)} 70% 84%)`);
function barreEleve(c, classePct, label, fort = false) {
  const t = nb4(c) || 1, p = pctAcquis(c);
  return `<div class="gline${fort ? " fort" : ""}"><span class="gl">${esc(label)}</span>
    <div class="gbar" title="${CODES.slice(1).map((x) => `${x.label} : ${c[x.code]}`).join(" · ")}">${["D", "A", "PA", "NA"].map((k) => c[k] ? `<span class="r-${k}" style="width:${(c[k] / t) * 100}%">${c[k]}</span>` : "").join("")}
      ${classePct != null ? `<i class="gmark" style="left:${classePct}%" title="Classe : ${classePct} % d'acquis"></i>` : ""}</div>
    <span class="gv"><b>${p} %</b> <small>${c.A + c.D}/${nb4(c)}</small></span></div>`;
}
function graphiqueEleve(id) {
  const st = statsDomaines();
  const discs = Object.entries(st).filter(([, doms]) => Object.values(doms).some((d) => d[id]));
  if (!discs.length) return `<p class="hint">Pas encore de résultats saisis pour cet élève.</p>`;
  return `<div class="graph">${discs.map(([disc, doms]) => {
    const lignes = Object.entries(doms).filter(([, d]) => d[id]).sort((a, b) => a[0].localeCompare(b[0], "fr"));
    const elTot = somme4(lignes.map(([, d]) => d[id])), clTot = somme4(lignes.flatMap(([, d]) => Object.values(d)));
    return `<section class="gdisc"><h4>${esc(disc)}</h4>
      ${barreEleve(elTot, pctAcquis(clTot), "Ensemble", true)}
      ${lignes.length > 1 || lignes[0][0] !== "Non classé" ? lignes.map(([dom, d]) => barreEleve(d[id], pctAcquis(somme4(Object.values(d))), dom)).join("") : ""}</section>`;
  }).join("")}
  <p class="hint">${CODES.slice(1).reverse().map((c) => `<span class="legend-dot r-${c.code}"></span> ${c.label}`).join(" &nbsp; ")} &nbsp; <i class="gmark-l"></i> moyenne de la classe (% d'atteint ou dépassé). Dernier résultat pour chaque compétence.</p></div>`;
}

const DISPOSITIFS = ["PPRE", "PAP", "PPS", "PAI", "RASED"];
const TYPES_NOTE = ["Progrès", "Difficulté", "Remarque", "Échange avec la famille", "Équipe éducative"];
const TYPES_BILAN = ["Orthophonie", "Neuropsychologie", "Psychologue (Éducation nationale)", "Psychologue (libéral)", "Psychomotricité", "Ergothérapie", "Orthoptie", "Médecin / pédiatre", "Autre"];
function ficheEleve(el) {
  return (el.fiche ??= {}), Object.assign(el.fiche, { dispositifs: el.fiche.dispositifs ?? [], dispositifAutre: el.fiche.dispositifAutre ?? "", pointsForts: el.fiche.pointsForts ?? "", difficultes: el.fiche.difficultes ?? "", amenagements: el.fiche.amenagements ?? "", notes: el.fiche.notes ?? [], bilans: el.fiche.bilans ?? [] });
}

// Bilan d'un élève (onglet Résultats) : chiffres clés, graphiques, compétences, lecture, observations.
function imprimerBilanEleve(id) {
  const el = state.eleves.find((x) => x.id === id); if (!el) return;
  imprimerDocument({
    kind: "bilanEleve", titre: "Imprimer le bilan", doc: `Bilan de ${el.prenom}`,
    sous: [nomClasseImp(), `au ${aujourdhuiTxt()}`].filter(Boolean).join(" · "),
    defauts: { o: "portrait", chiffres: true, graphiques: true, comps: true, evals: false, apc: true, fluence: true, obs: true, signature: false },
    champs: [{ t: "bascules", label: "Afficher", items: [["chiffres", "Chiffres clés"], ["graphiques", "Graphiques par domaine"], ["comps", "Compétences (dernier résultat)"], ["evals", "Détail de chaque évaluation"], ["apc", "Séances d'APC"], ["fluence", "Lecture chronométrée"], ["obs", "Observations"], ["signature", "Cadre pour la signature des parents"]] }],
    blocs: (c) => {
      const out = [];
      const evs = state.evaluations.filter((ev) => ev.items.length && ev.resultats[id] && Object.values(ev.resultats[id]).some(Boolean));
      if (c.chiffres) {
        const n = vide4(); for (const ev of evs) for (const v of Object.values(ev.resultats[id])) if (v) n[v]++;
        let a = 0, r = 0; for (const x of Object.values(state.appel)) for (const k of ["matin", "aprem"]) { if (x[k]?.[id] === "A") a++; if (x[k]?.[id] === "R") r++; }
        out.push(`<div class="ep-chiffres"><div><b>${evs.length}</b><span>évaluation(s)</span></div><div><b>${nb4(n) ? pctAcquis(n) + " %" : "—"}</b><span>items atteints ou dépassés</span></div><div><b>${a}</b><span>demi-journée(s) d'absence</span></div><div><b>${r}</b><span>retard(s)</span></div></div>`);
      }
      if (c.graphiques && evs.length) out.push(epSection(`Où en est ${esc(el.prenom)} ?`, graphiqueEleve(id)));
      if (c.comps) {
        const cs = resultatsParCompetence(null).filter((x) => x.res[id]);
        const parD = {}; for (const x of cs) (parD[x.discipline] ??= []).push(x);
        for (const [d, l] of Object.entries(parD)) out.push(epSection(`${esc(d)} <small>${l.filter((x) => ACQUIS(x.res[id].code)).length} compétence(s) acquise(s) sur ${l.length}, dernier résultat</small>`,
          `<table class="ep-tab"><tbody>${l.map((x) => `<tr><td>${esc(x.texte)}</td><td class="ep-num-col">${epCode(x.res[id].code)}</td></tr>`).join("")}</tbody></table>`));
        if (cs.length) out.push(epLegendeCodes());
      }
      if (c.evals) for (const ev of evs) out.push(epSection(`${esc(ev.titre)} <small>${[ev.discipline, ev.date && fmtDate(ev.date)].filter(Boolean).map(esc).join(" · ")}</small>`,
        `<table class="ep-tab"><tbody>${ev.items.map((it, k) => { const v = ev.resultats[id]?.[k]; return v ? `<tr><td>${esc(itemText(it))}</td><td class="ep-num-col">${epCode(v)}</td></tr>` : ""; }).join("")}</tbody></table>`));
      if (c.apc) {
        const l = state.apc.filter((a) => a.eleves.includes(id)).sort((a, b) => (a.date || "").localeCompare(b.date || ""));
        if (l.length) out.push(epSection(`APC <small>${l.length} séance(s) · ${minutesTxt(l.reduce((t, a) => t + (+a.duree || 0), 0))}</small>`,
          `<table class="ep-tab"><tbody>${l.map((a) => `<tr><th>${a.date ? fmtDate(a.date) : "—"}</th><td>${esc(a.objectif || "")}${[...a.compIds.map((x) => compById[x]?.texte ?? ""), a.competence].filter(Boolean).length ? `<div class="ep-leg">${[...a.compIds.map((x) => compById[x]?.texte ?? ""), a.competence].filter(Boolean).map(esc).join(" ; ")}</div>` : ""}</td></tr>`).join("")}</tbody></table>`));
      }
      if (c.fluence) {
        const fl = (state.fluence ?? []).filter((r) => r.eleveId === id).sort((a, b) => a.date.localeCompare(b.date));
        if (fl.length) out.push(epSection("Lecture chronométrée", `<table class="ep-tab"><thead><tr><th>Date</th><th>Texte</th><th>Mots lus</th><th>Erreurs</th><th>Mots correctement lus par minute</th></tr></thead>
          <tbody>${fl.map((r) => `<tr><td>${new Date(r.date).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })}</td><td>${esc(r.titre)} <small>${esc(r.niveau ?? "")}</small></td><td>${r.lus}</td><td>${r.erreurs}</td><td><b>${r.mclm}</b></td></tr>`).join("")}</tbody></table>`));
      }
      if (c.obs && el.observations?.trim()) out.push(epSection("Observations", `<p class="ep-texte">${esc(el.observations.trim())}</p>`));
      if (c.signature) out.push(epSignature());
      return out.length ? out : [`<p class="ep-vide">Rien à imprimer pour ${esc(el.prenom)} avec ces choix.</p>`];
    },
  });
}
// Fiche élève (confidentielle) : on choisit les rubriques à imprimer.
function imprimerFicheEleve(id) {
  const el = state.eleves.find((x) => x.id === id); if (!el) return;
  const f = ficheEleve(el);
  imprimerDocument({
    kind: "ficheEleve", titre: "Imprimer la fiche élève", doc: `Fiche élève : ${el.prenom}`,
    sous: ["Confidentiel", nomClasseImp(), aujourdhuiTxt()].filter(Boolean).join(" · "),
    defauts: { o: "portrait", disp: true, appui: true, amen: true, notes: true, bilans: true },
    champs: [{ t: "bascules", label: "Rubriques", items: [["disp", "Dispositifs"], ["appui", "Points d'appui et difficultés"], ["amen", "Aménagements en classe"], ["notes", "Suivi au fil de l'année"], ["bilans", "Bilans et prises en charge"]] }],
    blocs: (c) => {
      const txt = (t) => (t?.trim() ? `<p class="ep-texte">${esc(t.trim())}</p>` : `<p class="ep-vide">—</p>`);
      const notes = [...f.notes].sort((a, b) => (a.date || "").localeCompare(b.date || ""));
      const bilans = [...f.bilans].sort((a, b) => (a.date || "").localeCompare(b.date || ""));
      return [
        c.disp && epSection("Dispositifs", f.dispositifs.length || f.dispositifAutre.trim() ? `<p>${f.dispositifs.map((d) => `<span class="ep-tag">${esc(d)}</span>`).join("")}${esc(f.dispositifAutre)}</p>` : `<p class="ep-vide">Aucun</p>`),
        c.appui && `<div class="ep-2col">${epSection("Points d'appui, réussites", txt(f.pointsForts))}${epSection("Difficultés observées", txt(f.difficultes))}</div>`,
        c.amen && epSection("Aménagements en classe", txt(f.amenagements)),
        c.notes && epSection("Suivi au fil de l'année", notes.length ? `<table class="ep-tab"><tbody>${notes.map((n) => `<tr><th>${n.date ? fmtDate(n.date) : "—"}</th><td><span class="ep-tag">${esc(n.type)}</span> <span class="ep-texte">${esc(n.texte)}</span></td></tr>`).join("")}</tbody></table>` : `<p class="ep-vide">Aucune note.</p>`),
        c.bilans && epSection("Bilans et prises en charge", bilans.length ? `<table class="ep-tab"><tbody>${bilans.map((b) => `<tr><th>${esc(b.type)}</th><td>${[b.date ? "bilan du " + fmtDate(b.date) : "date non précisée", b.qui && esc(b.qui), b.enCours && "suivi en cours", b.suite && "à revoir le " + fmtDate(b.suite)].filter(Boolean).join(" · ")}${b.texte ? `<div class="ep-texte">${esc(b.texte)}</div>` : ""}</td></tr>`).join("")}</tbody></table>` : `<p class="ep-vide">Aucun bilan.</p>`),
      ];
    },
  });
}
// Comportement d'un élève sur une période : liste et totaux par catégorie.
const PERIODES_COMPO = [["semaine", "Semaine"], ["mois", "Mois"], ["annee", "Année scolaire"], ["tout", "Tout"]];
function comportementPeriode(el, per) {
  const today = isoLocal(new Date());
  const debut = { semaine: lundiDe(today), mois: today.slice(0, 8) + "01", annee: anneeScolaireDebut(today), tout: "" }[per];
  const l = state.comportement.filter((c) => c.el === el.id && (!debut || c.date >= debut)).sort((a, b) => b.date.localeCompare(a.date));
  const parCat = (s) => { const o = {}; for (const c of l.filter((x) => x.signe === s)) o[c.cat || "Autre"] = (o[c.cat || "Autre"] ?? 0) + 1; return Object.entries(o).sort((a, b) => b[1] - a[1]); };
  return { l, pos: parCat("+"), neg: parCat("-"), np: l.filter((c) => c.signe === "+").length, debut,
    lib: { semaine: "cette semaine", mois: "ce mois-ci", annee: "depuis la rentrée", tout: "depuis le début" }[per] };
}
function imprimerComportement(id) {
  const el = state.eleves.find((x) => x.id === id); if (!el) return;
  const libDu = (c) => { const x = comportementPeriode(el, c.per); return x.debut ? `Du ${fmtDate(x.debut)} au ${fmtDate(isoLocal(new Date()))}` : `Au ${aujourdhuiTxt()}`; };
  imprimerDocument({
    kind: "comportement", titre: "Imprimer le bilan pour les parents", doc: `Comportement de ${el.prenom}`,
    sous: nomClasseImp(),
    defauts: { o: "portrait", detail: false, signature: true }, force: { per: periodeCompo },
    champs: [
      { t: "seg", k: "per", label: "Période", options: PERIODES_COMPO },
      { t: "bascules", label: "Afficher", items: [["detail", "Le détail jour par jour"], ["signature", "Cadre pour la signature des parents"]] },
    ],
    blocs: (c) => {
      const { l, pos, neg, np, lib } = comportementPeriode(el, c.per);
      const liste = (x) => (x.length ? `<ul class="ep-puces">${x.map(([k, n]) => `<li>${esc(k)} <b>× ${n}</b></li>`).join("")}</ul>` : `<p class="ep-vide">—</p>`);
      return [
        `<p class="ep-leg">${libDu(c)}</p>`,
        l.length ? `<div class="ep-chiffres"><div><b>${np}</b><span>point(s) positif(s)</span></div><div><b>${l.length - np}</b><span>point(s) à améliorer</span></div></div>` : `<p class="ep-vide">Rien de noté ${lib}.</p>`,
        l.length && `<div class="ep-2col">${epSection("Points positifs", liste(pos))}${epSection("À améliorer", liste(neg))}</div>`,
        c.detail && l.length && epSection("Détail", `<table class="ep-tab"><tbody>${[...l].reverse().map((x) => `<tr><th>${fmtDate(x.date)}</th><td>${x.signe === "+" ? "Positif" : "À améliorer"}</td><td><b>${esc(x.cat || "Autre")}</b>${x.note ? ` : ${esc(x.note)}` : ""}</td></tr>`).join("")}</tbody></table>`),
        c.signature && epSignature(),
      ];
    },
  });
}
function viewEleve(id, sub) {
  const el = state.eleves.find((x) => x.id === id);
  if (!el) return notFound();
  setTitle(el.prenom);
  // v0.247 : onglet Carnet de suivi pour un élève de maternelle (niveau PS/MS/GS, ou classe de maternelle sans niveau noté).
  const carnet = el.niveau ? NIVEAUX_MAT.includes(el.niveau) : aMaternelle();
  const onglets = `<div class="tabs grow"><a class="${!sub ? "on" : ""}" href="#/classe/${id}">${picto("chart-column")} Résultats</a>${carnet ? `<a class="${sub === "carnet" ? "on" : ""}" href="#/classe/${id}/carnet">${picto("notebook")} Carnet</a>` : ""}<a class="${sub === "comportement" ? "on" : ""}" href="#/classe/${id}/comportement">${picto("smile")} Comportement</a><a class="${sub === "fiche" ? "on" : ""}" href="#/classe/${id}/fiche">${picto("square-pen")} Fiche élève</a></div>`;
  if (sub === "carnet") { toolCleanup = viewCarnetEleve(app, el, onglets, depsCarnet()); return; }
  if (sub === "fiche") return viewFicheEleve(el, onglets);
  if (sub === "comportement") return viewComportementEleve(el, onglets);
  const evs = state.evaluations.filter((ev) => ev.items.length && ev.resultats[id] && Object.values(ev.resultats[id]).some(Boolean));
  const counts = vide4();
  for (const ev of evs) for (const v of Object.values(ev.resultats[id])) if (v) counts[v]++;
  const total = nb4(counts);
  let absA = 0, absR = 0;
  for (const x of Object.values(state.appel)) for (const k of ["matin", "aprem"]) { if (x[k]?.[id] === "A") absA++; if (x[k]?.[id] === "R") absR++; }
  el.observations ??= "";
  app.innerHTML = `
    <div class="toolbar no-print"><a class="pill ico-tel" href="#/classe">${picto("arrow-left")} Mes élèves</a>${onglets}${boutonImprimer("bilanEleve", id, "Imprimer le bilan")}</div>
    <div class="sheet">
      <h2>${esc(el.prenom)}</h2>
      <div class="stats"><div><b>${evs.length}</b><span>évaluation(s)</span></div><div><b>${total ? Math.round(((counts.A + counts.D) / total) * 100) + " %" : "—"}</b><span>items atteints ou dépassés</span></div><div><b>${absA}</b><span>demi-journée(s) d'absence</span></div><div><b>${absR}</b><span>retard(s)</span></div></div>
      <h3>Où en est ${esc(el.prenom)} ?</h3>
      ${graphiqueEleve(id)}
      ${apcEleve(id)}
      ${evs.map((ev) => `<h4>${esc(ev.titre)} <span class="hint">${esc(ev.discipline)} ${ev.date ? "· " + fmtDate(ev.date) : ""}</span></h4>
        <table class="items"><tbody>${ev.items.map((it, k) => { const v = ev.resultats[id]?.[k]; return v ? `<tr><td>${esc(itemText(it))}</td><td class="code"><span class="res r-${v}">${v}</span></td></tr>` : ""; }).join("")}</tbody></table>`).join("")}
      ${(() => { const comps = resultatsParCompetence(null).filter((c) => c.res[id]); if (!comps.length) return "";
        const parD = {}; for (const c of comps) (parD[c.discipline] ??= []).push(c);
        return `<h3>Compétences évaluées (dernier résultat)</h3>${Object.entries(parD).map(([dd, cs]) => `<h4>${esc(dd)} <span class="hint">${cs.filter((c) => ACQUIS(c.res[id].code)).length} acquise(s) sur ${cs.length}</span></h4><table class="items"><tbody>${cs.map((c) => `<tr><td>${esc(c.texte)}</td><td class="code"><span class="res r-${c.res[id].code}">${c.res[id].code}</span></td></tr>`).join("")}</tbody></table>`).join("")}`; })()}
      ${(() => { const fl = (state.fluence ?? []).filter((r) => r.eleveId === id).sort((a, b) => a.date.localeCompare(b.date)); if (!fl.length) return "";
        return `<h3>Lecture chronométrée</h3><table class="items"><thead><tr><th>Date</th><th>Texte</th><th>Mots lus</th><th>Erreurs</th><th>Mots correctement lus / min</th></tr></thead><tbody>${fl.map((r) => `<tr><td>${new Date(r.date).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })}</td><td>${esc(r.titre)} <span class="hint">${r.niveau}</span></td><td>${r.lus}</td><td>${r.erreurs}</td><td><b>${r.mclm}</b></td></tr>`).join("")}</tbody></table>`; })()}
      <label>Observations (pour le livret, les rendez-vous avec les parents…)<textarea id="obs" rows="4">${esc(el.observations)}</textarea></label>
    </div>`;
  $("#obs").oninput = (e) => { el.observations = e.target.value; save("eleves"); };
}

const depsCarnet = () => ({ state, save, esc, picto, openModal, closeModal, uid, toast, res, elevesClasse, domaineMat, nomClasseImp, anneeScolaire,
  aujourdhui: () => isoLocal(new Date()), imprimerDocument });
function viewFicheEleve(el, onglets) {
  const f = ficheEleve(el);
  const today = localISO(new Date());
  const draw = () => {
    const notes = [...f.notes].sort((a, b) => (b.date || "").localeCompare(a.date || ""));
    const bilans = [...f.bilans].sort((a, b) => (b.date || "").localeCompare(a.date || ""));
    app.innerHTML = `
    <div class="toolbar no-print"><a class="pill ico-tel" href="#/classe">${picto("arrow-left")} Mes élèves</a>${onglets}${boutonImprimer("ficheEleve", el.id, "Imprimer la fiche")}</div>
    <p class="notice no-print">${picto("lock")} <b>Informations sensibles.</b> Elle reste sur cet appareil, mais elle figure dans le fichier que tu exportes : range-le en lieu sûr. Note ce qui sert en classe plutôt que des diagnostics détaillés, et évite d'afficher cette page au tableau.</p>
    <div class="sheet fiche-eleve">
      <h2>${esc(el.prenom)} <span class="hint print-only">· fiche élève, confidentiel</span></h2>
      <h3>Dispositifs</h3>
      <div class="seg wrap disp">${DISPOSITIFS.map((d) => `<button type="button" data-disp="${d}" class="${f.dispositifs.includes(d) ? "on" : ""}">${d}</button>`).join("")}</div>
      <input data-f="dispositifAutre" value="${esc(f.dispositifAutre)}" placeholder="Autre (ex. AESH 6 h/semaine, ULIS…)">
      <div class="grid2">
        <label>Points d'appui, réussites<textarea data-f="pointsForts" rows="4">${esc(f.pointsForts)}</textarea></label>
        <label>Difficultés observées<textarea data-f="difficultes" rows="4">${esc(f.difficultes)}</textarea></label>
      </div>
      <label>Aménagements en classe (place, supports, temps, outils…)<textarea data-f="amenagements" rows="3">${esc(f.amenagements)}</textarea></label>

      <div class="label-row"><h3>Suivi au fil de l'année</h3><button type="button" class="ghost small no-print" id="addNote">+ Ajouter une note</button></div>
      ${notes.length ? `<ul class="fnotes">${notes.map((n) => `<li><span class="ftag t-${TYPES_NOTE.indexOf(n.type)}">${esc(n.type)}</span><span class="hint">${n.date ? fmtDate(n.date) : ""}</span><p>${esc(n.texte)}</p><span class="no-print"><button class="ghost small" data-enote="${n.id}">Modifier</button></span></li>`).join("")}</ul>` : `<p class="hint">Note ici les progrès, les difficultés repérées, les échanges avec la famille, avec leur date.</p>`}

      <div class="label-row"><h3>Bilans et prises en charge</h3><button type="button" class="ghost small no-print" id="addBilan">+ Ajouter un bilan</button></div>
      ${bilans.length ? `<div class="fbilans">${bilans.map((b) => `<div class="fbilan"><b>${esc(b.type)}</b> <span class="hint">${b.date ? "bilan du " + fmtDate(b.date) : "date non précisée"}${b.qui ? " · " + esc(b.qui) : ""}${b.enCours ? " · suivi en cours" : ""}${b.suite ? " · à revoir le " + fmtDate(b.suite) : ""}</span>
        ${b.texte ? `<p>${esc(b.texte)}</p>` : ""}<span class="no-print"><button class="ghost small" data-ebilan="${b.id}">Modifier</button></span></div>`).join("")}</div>` : `<p class="hint">Orthophonie, neuropsychologie, psychologue… Date du bilan, et ce qu'il change pour la classe.</p>`}
    </div>`;
  };
  draw();
  app.oninput = (e) => { const k = e.target.dataset.f; if (k) { f[k] = e.target.value; save("eleves"); } };
  const formNote = (n) => openModal(`<h2>${n ? "Modifier la note" : "Nouvelle note"}</h2><form id="fn">
      <div class="grid2"><label>Date<input type="date" name="date" value="${esc(n?.date ?? today)}"></label>
      <label>Type<select name="type">${opts(TYPES_NOTE, n?.type ?? "Progrès", null)}</select></label></div>
      <label>Note<textarea name="texte" rows="4" required>${esc(n?.texte ?? "")}</textarea></label>
      <div class="actions">${n ? `<button type="button" class="danger" id="rm">Supprimer</button>` : ""}<span class="grow"></span><button type="button" class="ghost" data-close>Annuler</button><button class="primary">Enregistrer</button></div></form>`, (m) => {
    $("#fn", m).onsubmit = (e) => { e.preventDefault(); const d = formData(e.target); if (n) Object.assign(n, d); else f.notes.push({ id: uid(), ...d }); save("eleves"); closeModal(true); draw(); };
    $("#rm", m)?.addEventListener("click", () => { if (!confirm("Supprimer cette note ?")) return; f.notes = f.notes.filter((x) => x !== n); save("eleves"); closeModal(true); draw(); });
  });
  const formBilan = (b) => openModal(`<h2>${b ? "Modifier le bilan" : "Nouveau bilan"}</h2><form id="fb">
      <div class="grid2"><label>Type<select name="type">${opts(TYPES_BILAN, b?.type ?? "Orthophonie", null)}</select></label>
      <label>Date du bilan<input type="date" name="date" value="${esc(b?.date ?? "")}"></label></div>
      <label>Professionnel (facultatif)<input name="qui" value="${esc(b?.qui ?? "")}" placeholder="ex. orthophoniste de ville"></label>
      <label>Ce qu'il faut retenir pour la classe<textarea name="texte" rows="5">${esc(b?.texte ?? "")}</textarea></label>
      <div class="grid2"><label class="check"><input type="checkbox" name="enCours" ${b?.enCours ? "checked" : ""}> Suivi en cours</label>
      <label>À revoir / renouveler le (facultatif)<input type="date" name="suite" value="${esc(b?.suite ?? "")}"></label></div>
      <div class="actions">${b ? `<button type="button" class="danger" id="rm">Supprimer</button>` : ""}<span class="grow"></span><button type="button" class="ghost" data-close>Annuler</button><button class="primary">Enregistrer</button></div></form>`, (m) => {
    $("#fb", m).onsubmit = (e) => { e.preventDefault(); const d = { ...formData(e.target), enCours: e.target.enCours.checked }; if (b) Object.assign(b, d); else f.bilans.push({ id: uid(), ...d }); save("eleves"); closeModal(true); draw(); };
    $("#rm", m)?.addEventListener("click", () => { if (!confirm("Supprimer ce bilan ?")) return; f.bilans = f.bilans.filter((x) => x !== b); save("eleves"); closeModal(true); draw(); });
  });
  app.onclick = (e) => {
    const t = e.target.closest("button"); if (!t) return;
    if (t.dataset.disp) { const d = t.dataset.disp; f.dispositifs = f.dispositifs.includes(d) ? f.dispositifs.filter((x) => x !== d) : [...f.dispositifs, d]; save("eleves"); t.classList.toggle("on"); }
    else if (t.id === "addNote") formNote(null);
    else if (t.dataset.enote) formNote(f.notes.find((x) => x.id === t.dataset.enote));
    else if (t.id === "addBilan") formBilan(null);
    else if (t.dataset.ebilan) formBilan(f.bilans.find((x) => x.id === t.dataset.ebilan));
  };
}

// ---------- MODÈLES DE FICHES ----------
// Modèles BagaSchool (structures de séance) + modèles de l'utilisatrice (state.modeles, modifiables comme une fiche).
const phM = (type, duree, modalite, forme = "", titre = "", plus = {}) => ({ type, titre, duree, modalite, forme, deroulement: "", ...plus });
const MODELES_BASE = [
  { nom: "Séance de découverte", type: "Découverte", phases: [phM("Mise en situation", "10 min", "Collectif", "Oral"), phM("Recherche", "15 min", "Groupes"), phM("Mise en commun", "10 min", "Collectif", "Oral"), phM("Institutionnalisation", "10 min", "Collectif", "Écrit", "Trace écrite")] },
  { nom: "Séance d'entraînement", type: "Entraînement", phases: [phM("Rappel / réactivation", "5 min", "Collectif", "Oral"), phM("Entraînement", "25 min", "Individuel", "Écrit", "Exercices"), phM("Mise en commun", "10 min", "Collectif", "Oral", "Correction"), phM("Bilan", "5 min", "Collectif", "Oral")] },
  { nom: "Séance d'évaluation", type: "Évaluation", phases: [phM("Rappel / réactivation", "5 min", "Collectif", "Oral", "Lecture des consignes"), phM("Évaluation", "35 min", "Individuel", "Écrit"), phM("Bilan", "5 min", "Collectif", "Oral")] },
  { nom: "Démarche d'investigation (sciences)", type: "Investigation (sciences)", phases: [phM("Mise en situation", "5 min", "Collectif", "Oral", "Question de départ"), phM("Recherche", "10 min", "Groupes", "Écrit", "Hypothèses"), phM("Expérimentation", "15 min", "Groupes", "", "Expérience, observation"), phM("Mise en commun", "10 min", "Collectif", "Oral", "Résultats"), phM("Institutionnalisation", "5 min", "Collectif", "Écrit", "Conclusion")] },
  { nom: "Séance de réinvestissement", type: "Réinvestissement", phases: [phM("Rappel / réactivation", "5 min", "Collectif", "Oral", "Rappel de la notion"), phM("Réinvestissement", "25 min", "Binômes", "Écrit", "Tâche complexe ou problème"), phM("Mise en commun", "10 min", "Collectif", "Oral")] },
  { nom: "Calcul mental", type: "Entraînement", discipline: "Mathématiques", domaine: "Calcul mental", duree: "15 min", phases: [phM("Rituel", "5 min", "Collectif", "Oral", "Échauffement", { outil: "o:calcul" }), phM("Entraînement", "7 min", "Individuel", "Écrit", "Sur l'ardoise", { outil: "o:ardoise" }), phM("Bilan", "3 min", "Collectif", "Oral", "Comment as-tu calculé ?")] },
  { nom: "Ateliers tournants", phases: [phM("Mise en situation", "5 min", "Collectif", "Oral", "Présentation des ateliers"), phM("Entraînement", "15 min", "Ateliers", "", "Atelier 1"), phM("Entraînement", "15 min", "Ateliers", "", "Atelier 2"), phM("Bilan", "5 min", "Collectif", "Oral")] },
];
const champsBase = (b) => ({ titre: b.nom, typeSeance: b.type ?? "", discipline: b.discipline ?? "", domaine: b.domaine ?? "", ...(b.duree ? { duree: b.duree } : {}), phases: structuredClone(b.phases) });
const depuisBase = (b) => newFiche(champsBase(b));
const depuisModele = (m) => newFiche({ ...structuredClone(m), id: uid(), date: "", annee: anneeScolaire(), periode: periodeCourante(), bilan: "" });
function choisirModele() {
  idsModeles();
  const perso = state.modeles;
  openModal(`<h2>Nouvelle fiche${aide(`Dans une fiche, « Enregistrer comme modèle » l'ajoute ici. L'onglet ${picto("star")} Modèles permet de les modifier.`)}</h2>
    <div class="model-list" id="modList">
      ${aMaternelle() ? `<button class="model model-at" data-m="ateliers"><b>${picto("layout-grid")} Ateliers de la semaine</b><span class="hint">Maternelle : ateliers dirigés et en autonomie, groupes et rotation, à imprimer</span></button>` : ""}
      <button class="model" data-m="vide"><b>${picto("file-text")} Fiche vierge</b></button>
      ${state.fiches.length ? `<button class="model" data-m="reprendre"><b>${picto("recycle")} Reprendre une de mes fiches</b><span class="hint">Une séance déjà préparée, cette année ou une autre</span></button>` : ""}
      ${perso.map((m) => `<button class="model" data-perso="${m.id}"><b>${picto("star")} ${esc(m.titre)}</b><span class="hint">Mon modèle${m.discipline ? " · " + esc(m.discipline) : ""}</span></button>`).join("")}
      ${MODELES_BASE.map((m, i) => `<button class="model" data-base="${i}"><b>${esc(m.nom)}</b><span class="hint">${m.phases.map((p) => esc(phaseNom(p))).join(" → ")}</span></button>`).join("")}
    </div>
    <div class="actions"><button data-close class="ghost">Annuler</button></div>`, (m) => {
    // Mes préférences › Modèle de fiche : ce modèle passe en premier.
    const pm = pref("modeleFiche"), sel = pm === "vide" ? '[data-m="vide"]' : pm.startsWith("b") ? `[data-base="${pm.slice(1)}"]` : pm.startsWith("m") ? `[data-perso="${pm.slice(1)}"]` : "";
    const prefere = sel && $(sel, m);
    if (prefere) { prefere.classList.add("model-pref"); $("#modList", m).prepend(prefere); }
    m.onclick = (e) => {
      const t = e.target.closest("button"); if (!t) return;
      let f;
      if (t.dataset.m === "vide") f = newFiche();
      if (t.dataset.m === "ateliers") { const l = lundiAPreparer(); f = ateliersDe(l) ?? nouvelleFicheAteliers(l); }
      if (t.dataset.m === "reprendre") return reprendreFiche();
      if (t.dataset.base) f = depuisBase(MODELES_BASE[+t.dataset.base]);
      if (t.dataset.perso) f = depuisModele(state.modeles.find((x) => x.id === t.dataset.perso));
      if (f) { closeModal(true); location.hash = `#/fiches/${f.id}`; }
    };
  });
}
function reprendreFiche() {
  openModal(`<h2>${picto("recycle")} Reprendre une fiche${aide(`Une copie est créée pour cette année, sans la date ni le bilan. L'originale ne change pas.`)}</h2>
    <input type="search" id="rq" placeholder="Rechercher : titre, matière, séquence…">
    <div class="model-list" id="rl"></div>
    <div class="actions"><button data-close class="ghost">Annuler</button></div>`, (m) => {
    const draw = () => {
      const q = sansAccents($("#rq", m).value.trim());
      const l = state.fiches.filter((f) => f.genre !== "ateliers" && (!q || sansAccents(`${f.titre} ${f.discipline} ${f.domaine ?? ""} ${f.sequence ?? ""}`).includes(q))).slice(0, 60);
      $("#rl", m).innerHTML = l.map((f) => `<button class="model" data-id="${f.id}"><b>${esc(f.titre)}</b><span class="hint">${[f.discipline, f.domaine, f.niveau, ficheAnnee(f)].filter(Boolean).map(esc).join(" · ")}</span></button>`).join("") || `<p class="hint">Aucune fiche ne correspond.</p>`;
    };
    $("#rq", m).oninput = draw; draw();
    $("#rl", m).onclick = (e) => { const b = e.target.closest("[data-id]"); if (!b) return; closeModal(true); location.hash = `#/fiches/${reutiliserFiche(state.fiches.find((x) => x.id === b.dataset.id)).id}`; };
  });
}
function enregistrerModele(f) {
  const { id, date, annee, periode, bilan, ...rest } = structuredClone(f);
  state.modeles.unshift({ ...rest, id: uid() }); save("modeles");
}
function dupliquerProgrammation(p) {
  const y = +String(p.annee).slice(0, 4);
  openModal(`<h2>Dupliquer la programmation${aide(`Les compétences, leurs objectifs et les liens au programme sont copiés. Les liens vers les fiches et la répartition en semaines ne le sont pas.`)}</h2><form id="f">
    <label>Année scolaire<input name="annee" value="${isNaN(y) ? anneeScolaire() : `${y + 1}-${y + 2}`}" required></label>
    <label>Niveau(x)<input name="niveau" value="${esc(p.niveau)}" required></label>
    <div class="actions"><button type="button" data-close class="ghost">Annuler</button><button class="primary">Dupliquer</button></div></form>`, (m) => {
    $("#f", m).onsubmit = (e) => {
      e.preventDefault(); const d = formData(e.target);
      const c = structuredClone(p); c.id = uid(); c.annee = d.annee; c.niveau = d.niveau;
      delete c.semNotes; // les semaines changent d'une année à l'autre
      c.periodes.forEach((seqs) => seqs.forEach((s) => { s.id = uid(); s.seances.forEach((se) => { se.id = uid(); delete se.ficheId; delete se.semaine; delete se.auto; }); }));
      state.programmations.push(c); save("programmations"); closeModal(true); location.hash = `#/programmations/${c.id}`;
    };
  });
}

// ---------- SAUVEGARDE AUTOMATIQUE ----------
// Chrome / Edge sur ordinateur : écriture automatique dans un fichier choisi (API File System Access).
// Ailleurs : rappel d'export + partage du fichier (téléphone).
const backup = { handle: null, timer: null, etat: "off" };
const canAutoFile = () => "showSaveFilePicker" in window;
function exportJSON() { return JSON.stringify({ app: "bagaschool", version: VERSION, exportedAt: new Date().toISOString(), data: state }, null, 2); }
function marquerSauvegarde() { state.reglages._lastBackup = new Date().toISOString(); db.set("reglages", state.reglages); }
async function initBackup() {
  if (!canAutoFile()) return;
  try { backup.handle = await db.get("_backupHandle"); } catch {}
  if (!backup.handle) return;
  const perm = await backup.handle.queryPermission?.({ mode: "readwrite" });
  backup.etat = perm === "granted" ? "on" : "pause";
}
function planifierBackup() {
  if (backup.etat !== "on" || !backup.handle) return;
  clearTimeout(backup.timer);
  backup.timer = setTimeout(async () => {
    try { const w = await backup.handle.createWritable(); await w.write(exportJSON()); await w.close(); marquerSauvegarde(); }
    catch { backup.etat = "pause"; }
  }, 3000);
}
async function choisirFichierBackup() {
  try {
    const h = await window.showSaveFilePicker({ suggestedName: "bagaschool-sauvegarde.json", types: [{ description: "Sauvegarde BagaSchool", accept: { "application/json": [".json"] } }] });
    backup.handle = h; backup.etat = "on"; await db.set("_backupHandle", h); planifierBackup(); return true;
  } catch { return false; }
}
async function reprendreBackup() {
  if (!backup.handle) return false;
  const p = await backup.handle.requestPermission?.({ mode: "readwrite" });
  backup.etat = p === "granted" ? "on" : "pause"; if (backup.etat === "on") planifierBackup();
  return backup.etat === "on";
}
async function partagerSauvegarde(texte = exportJSON()) {
  const file = new File([texte], `bagaschool-${isoLocal(new Date())}.json`, { type: "application/json" });
  if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], title: "Sauvegarde BagaSchool" }); marquerSauvegarde(); return true; } catch { return false; } }
  return false;
}
function rappelSauvegarde() {
  if (backup.etat === "on") return "";
  const last = state.reglages._lastBackup;
  const jours = last ? Math.floor((Date.now() - new Date(last)) / 864e5) : null;
  const hasData = state.fiches.length || state.edt.length || state.evaluations.length;
  if (!hasData || (jours !== null && jours < 7)) return "";
  return `<a class="backup-nag" href="#/reglages">${picto("save")} ${backup.etat === "pause" ? "Sauvegarde automatique en pause : touche pour la reprendre." : jours === null ? "Tu n'as encore jamais sauvegardé tes données. Touche ici pour le faire." : `Dernière sauvegarde il y a ${jours} jours. Pense à sauvegarder.`}</a>`;
}

// Export ou envoi d'un fichier : proposer de le protéger par un mot de passe (il contient les élèves).
function fichierSauvegarde(suite) {
  openModal(`<h2>${picto("lock")} Protéger le fichier ?</h2>
    <p>Le fichier contient tes élèves et leurs fiches. Avec un mot de passe, il est illisible pour qui le trouverait (mail, clé USB, Drive).</p>
    <form id="fs">
      <label>Mot de passe du fichier<input type="password" name="m1" autocomplete="new-password" minlength="8" placeholder="8 caractères au moins"></label>
      <label>Le retaper<input type="password" name="m2" autocomplete="new-password"></label>
      <p class="hint">Note-le bien : sans lui, le fichier ne peut plus être ouvert, et personne ne peut le retrouver.</p>
      <p class="hint" id="fsErr" role="alert"></p>
      <div class="actions"><button type="button" class="ghost" id="fsSans">Sans mot de passe</button><button class="primary">${picto("lock")} Protéger et continuer</button></div>
    </form>`, (m) => {
    $("#fsSans", m).onclick = () => { closeModal(true); suite(exportJSON()); };
    $("#fs", m).onsubmit = async (e) => {
      e.preventDefault();
      const { m1, m2 } = formData(e.target), err = $("#fsErr", m);
      if ((m1 || "").length < 8) { err.textContent = "Choisis un mot de passe d'au moins 8 caractères."; return; }
      if (m1 !== m2) { err.textContent = "Les deux mots de passe ne sont pas pareils."; return; }
      e.target.querySelector("button.primary").disabled = true; err.textContent = "Protection du fichier…";
      const texte = await chiffrerSauvegarde(exportJSON(), m1);
      closeModal(true); suite(texte);
    };
  });
}
function ouvrirSauvegardeProtegee(j) {
  openModal(`<h2>${picto("lock")} Fichier protégé</h2>
    <form id="fo">
      <label>Mot de passe du fichier<input type="password" name="m" autocomplete="current-password" required></label>
      <p class="hint" id="foErr" role="alert"></p>
      <div class="actions"><button type="button" data-close class="ghost">Annuler</button><button class="primary">Ouvrir</button></div>
    </form>`, (m) => {
    $("#fo", m).onsubmit = async (e) => {
      e.preventDefault();
      const err = $("#foErr", m), bouton = e.target.querySelector("button.primary");
      bouton.disabled = true; err.textContent = "Ouverture…";
      let clair;
      try {
        clair = JSON.parse(await dechiffrerSauvegarde(j, formData(e.target).m));
      } catch (x) {
        bouton.disabled = false;
        err.textContent = x.message === "MOT_DE_PASSE" ? "Mot de passe incorrect." : "Ce fichier n'est pas une sauvegarde BagaSchool.";
        return;
      }
      if (clair?.app !== "bagaschool" || !clair.data) { err.textContent = "Ce fichier n'est pas une sauvegarde BagaSchool."; bouton.disabled = false; return; }
      closeModal(true); choisirImport(clair);
    };
  });
}

// ---------- RÉFÉRENTIEL PERSONNEL ----------
function compPerso() { return (state.reglages.compPerso ??= []); }
function importerCompetences(apres = null) {
  openModal(`<h2>Ajouter des compétences${aide(`Copie un passage du programme officiel (PDF du Bulletin officiel ou Éduscol), colle-le ici : chaque ligne devient une compétence que tu pourras insérer dans tes fiches et évaluations.`)}</h2>
    <form id="f">
      ${aMaternelle() ? `<p class="hint">Maternelle : le programme 2026 est sur Eduscol, <a href="${SOURCE_MATERNELLE.url}" target="_blank" rel="noopener">ouvrir le PDF</a>. Ses objectifs d'apprentissage sont déjà dans l'app (avant 4 ans en PS, à partir de 4 ans en MS, à partir de 5 ans en GS) ; ajoute ici ce qui te manque.</p>` : ""}
      <div class="grid4"><label>Niveau<select name="niveau">${opts(NIVEAUX, aMaternelle() && !aElementaire() ? niveauxMat()[0] : "", null)}</select></label>
      <label>Discipline<select name="discipline">${opts(disciplinesPour(), aElementaire() || !aMaternelle() ? "Français" : DISCIPLINES_MAT[0], null)}</select></label></div>
      <label>Domaine<input name="domaine" placeholder="ex. Grandeurs et mesures" required></label>
      <label>Sous-domaine (facultatif)<input name="sousDomaine" placeholder="ex. Les longueurs"></label>
      <label>Compétences (une par ligne)<textarea name="lignes" rows="7" required></textarea></label>
      <label>Source (facultatif)<input name="source" placeholder="ex. BO n°41 du 31 octobre 2024"></label>
      <div class="actions"><button type="button" data-close class="ghost">Annuler</button><button class="primary">Ajouter</button></div>
    </form>`, (m) => {
    $("#f", m).onsubmit = (e) => {
      e.preventDefault(); const d = formData(e.target);
      const lignes = d.lignes.split("\n").map((s) => s.replace(/^[\s•\-–·*]+/, "").trim()).filter((s) => s.length > 2);
      compPerso().push(...lignes.map((texte) => ({ id: "perso-" + uid(), cycle: null, niveau: d.niveau, discipline: d.discipline, domaine: d.domaine, sousDomaine: d.sousDomaine || d.domaine, texte, source: "perso", sourceLabel: d.source })));
      save("reglages"); rebuildComp(); closeModal(true); apres ? apres() : route();
    };
  });
}

// ---------- TRANSFERT ENTRE APPAREILS (export / import d'un fichier) ----------
// Solution provisoire tant que les données restent sur l'appareil (v0.68) : on importe sur l'appareil B
// le fichier exporté sur l'appareil A. Avant chaque import, l'état actuel est gardé dans « _avantImport »
// (une seule copie) pour pouvoir revenir en arrière depuis Mon compte.
const videColl = (c) => (db.OBJETS.includes(c) ? {} : []);
async function remplacerDonnees(data) {
  // L'import a son propre retour (_avantImport) : l'historique repart de zéro.
  const tout = async () => { for (const c of db.COLLECTIONS) { state[c] = data?.[c] ?? videColl(c); await save(c); } };
  await (hist ? hist.pause(tout) : tout());
  hist?.effacer();
  rebuildComp();
}
function resumeDonnees(d) {
  const n = (c) => (Array.isArray(d[c]) ? d[c].length : 0);
  const pl = (k, un, plusieurs) => (k ? `${k} ${k > 1 ? plusieurs : un}` : "");
  const jours = Object.keys(d.journal ?? {}).length;
  return [pl(n("eleves"), "élève", "élèves"), pl(n("fiches"), "fiche", "fiches"), pl(n("programmations"), "programmation", "programmations"),
    pl(n("evaluations"), "évaluation", "évaluations"), n("edt") ? "un emploi du temps" : "", pl(jours, "jour de cahier journal", "jours de cahier journal")].filter(Boolean).join(", ") || "presque rien";
}
function choisirImport(j) {
  const quand = j.exportedAt ? new Date(j.exportedAt).toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short" }) : "date inconnue";
  openModal(`<h2>Importer des données</h2>
    <p>Fichier exporté le <b>${esc(quand)}</b>${j.version ? ` (version ${esc(j.version)})` : ""}.</p>
    <p class="hint">Dans le fichier : ${esc(resumeDonnees(j.data))}.<br>Sur cet appareil : ${esc(resumeDonnees(state))}.</p>
    <div class="imp-choix">
      <button class="bv-opt prim" id="iRem"><span>${picto("refresh-cw")}</span><b>Remplacer</b><small>Cet appareil devient identique à celui du fichier. Ce qui est ici et pas dans le fichier disparaît.</small></button>
      <button class="bv-opt" id="iAjo"><span>${picto("merge")}</span><b>Ajouter</b><small>On garde ce qui est ici et on ajoute le contenu du fichier. Si un même élément a changé des deux côtés, la version du fichier l'emporte.</small></button>
    </div>
    <p class="hint">${picto("rotate-ccw")} Dans les deux cas, les données actuelles de cet appareil sont gardées : tu peux revenir en arrière depuis Mon compte.</p>
    <div class="actions"><button data-close class="ghost">Annuler</button></div>`, (m) => {
    const faire = async (ajouter) => {
      await db.set("_avantImport", { date: new Date().toISOString(), data: structuredClone(state) });
      const data = {};
      for (const c of db.COLLECTIONS) {
        const fic = j.data[c] ?? videColl(c);
        data[c] = ajouter ? merge3(undefined, fic, state[c] ?? videColl(c)) : fic;
      }
      await remplacerDonnees(data);
      closeModal(true);
      alert(ajouter ? "Données ajoutées." : "Données remplacées.");
      route();
    };
    m.querySelector("#iRem").onclick = () => faire(false);
    m.querySelector("#iAjo").onclick = () => faire(true);
  });
}

// ---------- SYNCHRO & TÉLÉCOMMANDE ----------
const ETATS_SYNC = { off: "Synchronisation arrêtée", connexion: "Connexion…", ok: "Synchronisé", "hors-ligne": "Hors ligne : les modifications seront envoyées au retour du réseau" };
function majEtatSync(e) {
  const el = $("#syEtat"); if (el) el.textContent = texteEtatSync();
  rafraichirTel();
}
// v0.206 (demande de Kiara) : petites flèches qui tournent en haut à droite, seulement pendant qu'une synchro est
// en cours (connexion, envoi, modification à envoyer, données reçues). Affichées 0,8 s au moins pour ne pas clignoter.
let syncRecuJusqua = 0, syncVisibleJusqua = 0;
function majIconeSync() {
  const ico = document.getElementById("syncIco"); if (!ico) return;
  const now = Date.now();
  const enCours = SYNC_COLLS.length > 0 && !!sync.t && (sync.etat === "connexion" || sync.enVol.size > 0 || (sync.etat === "ok" && sync.dirty.size > 0) || now < syncRecuJusqua);
  if (enCours) syncVisibleJusqua = now + 800;
  const voir = enCours || now < syncVisibleJusqua;
  if (ico.hidden === voir) ico.hidden = !voir;
}
setInterval(majIconeSync, 250);
// Une autre machine a modifié des données : on redessine la vue, sauf si on est en train d'écrire.
let rafraichirEnAttente = false;
function rafraichir() {
  const v = document.body.dataset.view;
  if (["outils", "montableau", "imprimer", "telecommande", "connexion", "inscription", "bienvenue", "lier", "admin"].includes(v)) return;
  const f = document.activeElement;
  const ecrit = f && app.contains(f) && (f.matches("input:not([type=checkbox]):not([type=radio]),textarea,select") );
  if (ecrit || !modal.hidden) { rafraichirEnAttente = true; return; }
  route(true);
}
// ---------- RETOUR EN ARRIÈRE (v0.248) ----------
// Boutons annuler / rétablir dans la barre du haut, Ctrl+Z / Ctrl+Y (Cmd sur Mac), liste des retours en appui long
// ou clic droit. Les champs de saisie gardent leur propre Ctrl+Z (celui du navigateur), comme les outils qui en ont un.
async function initHistorique() {
  hist = creerHistorique({
    collections: db.COLLECTIONS,
    valeur: (c) => actionsIA?.propre(c) ?? state[c],
    appliquer: (c, v) => { state[c] = v; save(c); if (c === "reglages") rebuildComp(); },
    lireDoc: (st, id) => (st === "num" ? numLire(id) : res.lireBrut(st, id)),
    ecrireDoc: (st, id, o) => (st === "num" ? numRemettre(id, o) : res.remettre(st, id, o)),
    reglage: () => ({ max: +pref("retours") || 100, garder: pref("garderRetours") !== "non" }),
    stock: db, change: majBoutonsHist,
  });
  hist.init(pref("garderRetours") === "non" ? null : await db.get("_historique").catch(() => null));
  res.espionner((st, id, av, ap) => hist.noterDoc(st, id, av, ap));
  numEspionner((st, id, av, ap) => hist.noterDoc(st, id, av, ap));
  installerBoutonsHist();
  // Un geste dans Turing (conversation, pas à pas) : ce qui s'enregistre ensuite vient de Turing. Ailleurs : de la prof.
  addEventListener("pointerdown", (e) => { if (!e.target.closest?.(".ia-racine, .ia-pas")) hist.origine(null); }, true);
}
function installerBoutonsHist() {
  if ($("#histBtns")) return;
  const b = document.createElement("span"); b.className = "colle hist-btns no-print"; b.id = "histBtns";
  b.innerHTML = `<button type="button" class="ghost" id="histAv" aria-label="Annuler">${picto("undo-2")}</button><button type="button" class="ghost" id="histAp" aria-label="Rétablir">${picto("redo-2")}</button>`;
  $("#syncIco").before(b);
  const av = $("#histAv"), ap = $("#histAp");
  let appui = 0, liste = false;
  av.addEventListener("pointerdown", () => { liste = false; clearTimeout(appui); appui = setTimeout(() => { liste = true; ouvrirListeHist(); }, 550); });
  for (const ev of ["pointerup", "pointerleave", "pointercancel"]) av.addEventListener(ev, () => clearTimeout(appui));
  av.addEventListener("contextmenu", (e) => { e.preventDefault(); liste = true; ouvrirListeHist(); });
  av.addEventListener("click", () => { if (liste) { liste = false; return; } annulerHist(1); });
  ap.addEventListener("click", () => annulerHist(1, true));
  // après les raccourcis propres à une page (cahier, ardoise) : écouté sur window, donc après document
  addEventListener("keydown", (e) => {
    if (e.defaultPrevented || !(e.ctrlKey || e.metaKey) || e.altKey) return;
    const k = e.key.toLowerCase(); if (k !== "z" && k !== "y") return;
    const t = e.target;
    if (t?.isContentEditable || t?.closest?.("input, textarea, select, [contenteditable]")) return;
    e.preventDefault(); annulerHist(1, k === "y" || e.shiftKey);
  });
  majBoutonsHist();
}
const ilYa = (t) => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? "à l'instant" : m < 60 ? `il y a ${m} min` : m < 1440 ? `il y a ${Math.round(m / 60)} h` : new Date(t).toLocaleDateString("fr-FR", { day: "numeric", month: "short" }); };
function majBoutonsHist() {
  const av = $("#histAv"), ap = $("#histAp"); if (!av || !hist) return;
  const [d] = hist.liste();
  av.disabled = !d; ap.disabled = !hist.aRefaire();
  av.title = d ? `Annuler : ${d.label} (Ctrl+Z). Appui long : la liste` : "Rien à annuler";
  ap.title = hist.aRefaire() ? "Rétablir (Ctrl+Y)" : "Rien à rétablir";
  dispatchEvent(new CustomEvent("historique-change"));
}
async function annulerHist(n = 1, refaire = false) {
  if (!hist) return;
  if (actionsIA?.enAttente?.()) { toast("Valide ou refuse d'abord les propositions de Turing."); return; }
  $(".hist-pop")?.remove();
  const e = refaire ? await hist.retablir() : await hist.annuler(n);
  if (!e) { toast(refaire ? "Rien à rétablir." : "Rien à annuler."); return; }
  toast(`${refaire ? "Rétabli" : n > 1 ? `${n} retours annulés, jusqu'à` : "Annulé"} : ${e.label}`);
  apresHist();
}
function tailleHist() {
  if (!hist) return "";
  const n = hist.liste().length, o = hist.taille();
  return `En ce moment : ${n} retour${n > 1 ? "s" : ""}, ${o < 1e6 ? `${Math.max(1, Math.round(o / 1e3))} Ko` : `${(o / 1e6).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} Mo`} sur cet appareil.`;
}
function apresHist() { closeModal(true); route(true); }
function ouvrirListeHist() {
  $(".hist-pop")?.remove();
  const L = hist.liste().slice(0, 30), btn = $("#histAv");
  const p = document.createElement("div"); p.className = "hist-pop no-print"; p.setAttribute("role", "menu");
  p.innerHTML = L.length ? `<b>Revenir à…</b>${L.map((e, i) => `<button type="button" role="menuitem" data-n="${i + 1}" class="${e.ia ? "ia" : ""}">${picto(e.ia ? "sparkles" : "undo-2")}<span>${esc(e.label)}</span><small>${ilYa(e.t)}</small></button>`).join("")}<p class="hint">${picto("info")} Choisir une ligne annule aussi tout ce qui est au-dessus.</p>`
    : `<p class="hint">Rien à annuler pour l'instant.</p>`;
  document.body.append(p);
  const r = btn.getBoundingClientRect();
  p.style.top = `${r.bottom + 6}px`; p.style.left = `${Math.max(8, Math.min(r.right - p.offsetWidth, innerWidth - p.offsetWidth - 8))}px`;
  const fermer = (e) => { if (e && p.contains(e.target)) return; p.remove(); removeEventListener("pointerdown", fermer, true); };
  setTimeout(() => addEventListener("pointerdown", fermer, true), 0);
  p.onclick = (e) => { const b = e.target.closest("[data-n]"); if (b) { fermer(); annulerHist(+b.dataset.n); } };
  p.querySelector("button")?.focus();
}
// Turing : nombre de retours venus d'une conversation, et « tout défaire ».
async function defaireIA(conv) {
  if (!hist) return;
  if (actionsIA?.enAttente?.()) { toast("Valide ou refuse d'abord les propositions de Turing."); return; }
  const n = hist.nbIA(conv); if (!n) return;
  const conflits = await hist.conflitsIA(conv);
  if (conflits && !confirm(`${conflits > 1 ? `${conflits} éléments changés par Turing ont été retouchés` : "Un élément changé par Turing a été retouché"} depuis. ${conflits > 1 ? "Ils restent" : "Il reste"} tel${conflits > 1 ? "s" : ""} quel${conflits > 1 ? "s" : ""}. Défaire le reste ?`)) return;
  const r = await hist.annulerIA(conv);
  toast(`Changements de Turing défaits.${r.conflits ? ` ${r.conflits} retouché${r.conflits > 1 ? "s" : ""} par toi, laissé${r.conflits > 1 ? "s" : ""} tel${r.conflits > 1 ? "s" : ""} quel${r.conflits > 1 ? "s" : ""}.` : ""} Ctrl+Z pour revenir.`);
  route(true);
}
document.addEventListener("focusout", () => setTimeout(() => { if (rafraichirEnAttente && !app.contains(document.activeElement)) { rafraichirEnAttente = false; rafraichir(); } }, 300));
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && ecran.actif) quitterProjection(); });

// ---------- COMPTE ----------
const ROLE_TXT = { pc: "ordinateur", tel: "téléphone" };
// v0.203 : avec la clé du compte sur cet appareil, tout passe chiffré (données et canal de la télécommande).
// Les données ne sont synchronisées que si la clé gardée sur le serveur (empreinte) est bien la même.
async function lancerSync() {
  try {
    const u = await compte.utilisateur().catch(() => null);
    const k = u ? await cleLocale(u.id) : null;
    if (!k) { collectionsSynchronisees([]); await demarrer(await compte.transportSupabase(appareil())); if (u) setTimeout(proposerSynchro, 2500); return; }
    const srv = await compte.cleServeur().catch(() => undefined); // undefined : hors ligne, on réessaiera
    collectionsSynchronisees(srv === null || (srv && srv.empreinte !== k.empreinte) ? [] : db.COLLECTIONS);
    const t = await compte.transportSupabase(appareil(), { chiffre: true });
    await demarrer(t && transportChiffre(t, k.cle, k.empreinte));
  } catch (e) { console.warn("sync", e); }
}
const ctxChiffrement = () => ({ compte, openModal, closeModal, esc, afficherQR, relancer: lancerSync, texteEtat: texteEtatSync, oublierSync: oublier, apresActivation });
// v0.213 (Kiara) : appareil connecté sans la synchro → une fenêtre la propose et accompagne (une fois par session, « Plus tard » = 1 jour, 7 si jamais activée).
async function proposerSynchro() {
  if (sessionStorage.getItem("bagaschool-propSync") || !modal.hidden || !state.reglages._introVue) return;
  if (/^#\/(lier|bienvenue|connexion|inscription|telecommande)/.test(location.hash)) return;
  if (Date.now() < (+localStorage.getItem("bagaschool-propSync-apres") || 0)) return;
  const u = await compte.utilisateur().catch(() => null);
  if (!u || (await cleLocale(u.id))) return;
  const srv = await compte.cleServeur().catch(() => undefined);
  if (srv === undefined || !modal.hidden) return;
  sessionStorage.setItem("bagaschool-propSync", "1");
  const plusTard = () => localStorage.setItem("bagaschool-propSync-apres", Date.now() + (srv ? 1 : 7) * 864e5);
  // Toujours l'explication d'abord, puis « J'ai compris » lance la mise en place.
  if (srv) expliquer(ctxChiffrement(), () => fenetreRelier("Synchroniser cet appareil"), {
    titre: "Synchroniser cet appareil", plusTard,
    intro: "La synchro est activée sur ton autre appareil. Relie celui-ci : tu y retrouveras toutes tes données.",
  });
  else activerSynchro(ctxChiffrement(), () => { lancerSync(); if (location.hash === "#/reglages") route(); }, { titre: "Synchroniser tes appareils ?", plusTard });
}
// Juste après l'activation (ou un nouveau départ) : les appareils déjà connectés n'ont pas la clé, on propose de les relier tout de suite.
async function apresActivation() {
  const l = await compte.mesAppareils().catch(() => null);
  const autres = Array.isArray(l) ? l.filter((a) => !a.ici) : [];
  const qui = autres.length ? ` (${[...new Set(autres.map((a) => nomAppareil(a.agent)))].map(esc).join(", ")})` : "";
  openModal(`<h2>${picto("monitor-smartphone")} Relie tes autres appareils</h2>
    <p>${autres.length ? `${autres.length > 1 ? `${autres.length} autres appareils sont connectés` : "Un autre appareil est connecté"} à ton compte${qui}. Ils n'ont pas encore la clé de tes données : relie-les maintenant.`
      : `Relie maintenant ton ${autreAppareil()} : tes données y arriveront toutes seules.`}</p>
    <div id="mLi"></div><div class="actions"><button data-close class="ghost">Plus tard</button></div>`, (m) => {
    panneauLiaison(m.querySelector("#mLi"), ctxLiaison(), { connecte: true });
  });
}
// Se déconnecter : la clé quitte toujours l'appareil ; effacer les données, conseillé sur un ordinateur partagé.
async function toutEffacerIci() {
  await db.clear(); await res.toutSupprimer().catch(() => {}); await numerisationsToutSupprimer().catch(() => {});
  state = await db.loadAll(); rebuildComp(); backup.handle = null; backup.etat = "off"; hist?.effacer();
}
// v0.213 (Kiara) : deux sections, « Synchronisation des données » (syncBox) et « Compte » (box).
async function remplirCompte(box, syncBox) {
  if (!box) return;
  if (!compte.configure()) { box.innerHTML = `<p class="hint">Les comptes ne sont pas encore activés sur cette version. Tout fonctionne sans compte, sur cet appareil.</p>`; if (syncBox) syncBox.innerHTML = `<p class="hint">Pas disponible sur cette version.</p>`; return; }
  const u = await compte.utilisateur().catch(() => null);
  if (!box.isConnected) return;
  if (!u) {
    if (syncBox) syncBox.innerHTML = `<p>Retrouve tes données sur ton ordinateur et ton téléphone, sous cadenas. Il faut un compte : connecte-toi, ou relie cet appareil à ton ${autreAppareil()} déjà connecté.</p>
      <div class="row"><a class="btn primary" href="#/lier">${picto("monitor-smartphone")} Relier à mon ${autreAppareil()}</a></div>`;
    box.innerHTML = `<p>Avec un compte, tu synchronises tes appareils et ton téléphone devient la télécommande du tableau.</p>
      <div class="colle"><a class="btn primary" href="#/connexion">Se connecter</a><a class="btn ghost" href="#/inscription">J'ai un code d'invitation</a></div>`;
    return;
  }
  const admin = await compte.estAdmin();
  if (!box.isConnected) return;
  if (syncBox) {
    syncBox.innerHTML = `<div id="chiffreBox" class="cle-bloc"></div>
      <div class="row"><button class="primary" id="cQR">${picto("monitor-smartphone")} Relier un appareil</button></div>`;
    remplirChiffrement(syncBox.querySelector("#chiffreBox"), ctxChiffrement());
  }
  box.innerHTML = `<p>Connectée avec <b>${esc(u.email)}</b>.${aide("Le compte sert à la synchro entre tes appareils, à la télécommande, au partage de ta journée, au Support (écrire à la développeuse) et aux invitations.")}</p>
    <div id="appareilsBox"></div>
    <div class="row"><button class="ghost" id="cMdp">Changer de mot de passe</button><button class="ghost" id="cOut">Se déconnecter</button>${admin ? `<a class="btn ghost" href="#/admin">${picto("settings")} Administration</a>` : ""}<button class="danger" id="cDel">${picto("trash-2")} Supprimer mon compte</button></div>`;
  remplirAppareils(box.querySelector("#appareilsBox"));
}
// ---------- Mes appareils (v0.211, supabase/appareils.sql) : sessions du compte, déconnexion à distance ----------
function nomAppareil(ua = "") {
  const sys = /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) ? "iPad" : /Android/.test(ua) ? (/Mobile/.test(ua) ? "Téléphone Android" : "Tablette Android")
    : /Windows/.test(ua) ? "Ordinateur Windows" : /CrOS/.test(ua) ? "Chromebook" : /Macintosh|Mac OS X/.test(ua) ? "Mac" : /Linux/.test(ua) ? "Ordinateur Linux" : "Appareil";
  const nav = /Edg\//.test(ua) ? "Edge" : /Firefox|FxiOS/.test(ua) ? "Firefox" : /SamsungBrowser/.test(ua) ? "Samsung Internet" : /Chrome|CriOS/.test(ua) ? "Chrome" : /Safari/.test(ua) ? "Safari" : "";
  return nav ? `${sys} · ${nav}` : sys;
}
const estMobile = (ua = "") => /iPhone|iPad|Android/.test(ua);
function vuLe(t) {
  const d = new Date(t), j = new Date(); j.setHours(0, 0, 0, 0);
  const h = d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  if (d >= j) return `actif aujourd'hui à ${h}`;
  if (d >= j - 864e5) return `actif hier à ${h}`;
  return `actif le ${d.toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}`;
}
async function remplirAppareils(box) {
  if (!box) return;
  let liste;
  try { liste = await compte.mesAppareils(); } catch { box.innerHTML = ""; return; } // supabase/appareils.sql pas encore lancé
  if (!box.isConnected) return;
  if (!Array.isArray(liste) || !liste.length) { box.innerHTML = ""; return; }
  box.innerHTML = `<h3 class="ap-titre">Mes appareils${aide("Les appareils où ton compte est connecté. Déconnecte celui que tu n'utilises plus, ou un ordinateur d'école où tu as oublié de te déconnecter.")}</h3>
    <ul class="ap-liste">${liste.map((a) => `<li><span class="ap-ico">${picto(estMobile(a.agent) ? "smartphone" : "laptop")}</span>
      <span class="ap-nom"><b>${esc(nomAppareil(a.agent))}</b>${a.ici ? ` <span class="ap-ici">cet appareil</span>` : ""}<br><span class="hint">${vuLe(a.vu_le)}</span></span>
      ${a.ici ? "" : `<button class="ghost small ico-tel" data-sortie="${esc(a.id)}" data-nom="${esc(nomAppareil(a.agent))}" title="Déconnecter cet appareil">${picto("log-out")} Déconnecter</button>`}</li>`).join("")}</ul>`;
  box.onclick = (e) => {
    const b = e.target.closest("[data-sortie]"); if (!b) return;
    openModal(`<h2>Déconnecter cet appareil ?</h2>
      <p><b>${esc(b.dataset.nom)}</b> devra se reconnecter pour retrouver ton compte. La clé de tes données lui est retirée.</p>
      <label class="check"><input type="checkbox" id="sEff" checked> <span>Effacer aussi ses données${aide("S'il est allumé et connecté à internet en ce moment, ses données sont effacées tout de suite. Sinon, il est déconnecté dans l'heure, mais ce qui est déjà dessus y reste.")}</span></label>
      <p class="hint" id="sErr" role="alert"></p>
      <div class="actions"><button class="ghost" data-close>Annuler</button><button class="danger" id="s1">${picto("log-out")} Déconnecter</button></div>`, (m) => {
      m.querySelector("#s1").onclick = async (ev) => {
        ev.target.disabled = true;
        try {
          await compte.deconnecterAppareil(b.dataset.sortie);
          envoyerRc({ cmd: "sortie", sid: b.dataset.sortie, effacer: m.querySelector("#sEff").checked });
          closeModal(true); remplirAppareils(box);
        } catch (err) { m.querySelector("#sErr").textContent = compte.messageErreur(err); ev.target.disabled = false; }
      };
    });
  };
}
// Reçu par la télécommande chiffrée : un autre appareil du compte a déconnecté celui-ci.
async function sortieDistante(m) {
  const sid = await compte.idSession().catch(() => null);
  if (!sid || m.sid !== sid) return;
  await oublier(); await oublierCle(); await compte.deconnecter();
  if (m.effacer) await toutEffacerIci();
  location.hash = "#/accueil"; route();
}
function texteEtatSync() {
  const e = sync.etat;
  return `${ETATS_SYNC[e] ?? e}${e === "ok" ? ` · ${appareilsConnectes()} appareil${appareilsConnectes() > 1 ? "s" : ""} connecté${appareilsConnectes() > 1 ? "s" : ""} en ce moment` : ""}`;
}
async function actionCompte(t) {
  if (t.id === "cQR") { afficherQR(); return true; }
  if (t.id === "cScan") { scannerQR(); return true; }
  if (t.id === "cMdp") {
    openModal(`<h2>Changer de mot de passe</h2><form id="fm"><label>Nouveau mot de passe (8 caractères minimum)<input name="m" type="password" autocomplete="new-password" minlength="8" required></label><p class="hint" id="fmErr"></p>
      <div class="actions"><button type="button" data-close class="ghost">Annuler</button><button class="primary">Enregistrer</button></div></form>`, (m) => {
      m.querySelector("#fm").onsubmit = async (e) => { e.preventDefault(); try { await compte.changerMotDePasse(e.target.m.value); closeModal(true); alert("Mot de passe changé."); } catch (err) { m.querySelector("#fmErr").textContent = compte.messageErreur(err); } };
    });
    return true;
  }
  if (t.id === "cOut") {
    const u = await compte.utilisateur().catch(() => null);
    const synchro = !!(u && (await cleLocale(u.id))) && SYNC_COLLS.length > 0;
    openModal(`<h2>Se déconnecter</h2>
      <p>${synchro ? "Tes données sont sur tes autres appareils et, sous cadenas, sur le serveur : tu les retrouveras en reliant à nouveau cet appareil." : "Sans compte, la télécommande ne fonctionne plus."} La clé de tes données est retirée de cet appareil.</p>
      <label class="check"><input type="checkbox" id="oEff" ${synchro ? "checked" : ""}> <span>Effacer aussi les données de cet appareil${aide("Conseillé sur un ordinateur que d'autres utilisent (école, salle des maîtres). Les fichiers de « Mes documents » sont effacés aussi.")}</span></label>
      <p class="hint" id="oAv">${synchro ? "" : "Tes données ne sont gardées que sur cet appareil : exporte-les avant de les effacer."}</p>
      <div class="actions"><button data-close class="ghost">Annuler</button>${synchro ? "" : `<button class="ghost" id="oExp">${picto("download")} Exporter d'abord</button>`}<button class="primary" id="o1">Se déconnecter</button></div>`, (m) => {
      m.querySelector("#oExp")?.addEventListener("click", () => { closeModal(true); location.hash = "#/reglages"; setTimeout(() => document.getElementById("exp")?.click(), 300); });
      m.querySelector("#o1").onclick = async () => {
        const effacer = m.querySelector("#oEff").checked;
        if (effacer && !synchro && !confirm("Effacer les données de cet appareil ? Elles ne sont gardées nulle part ailleurs.")) return;
        closeModal(true); await oublier(); await oublierCle(); await compte.deconnecter();
        if (effacer) await toutEffacerIci();
        route();
      };
    });
    return true;
  }
  if (t.id === "cDel") {
    openModal(`<h2>Supprimer mon compte</h2><p>Supprime ton compte et les anciennes copies de tes données qui seraient encore sur le serveur. Les données de cet appareil restent ici.</p><p class="hint" id="dErr"></p>
      <div class="actions"><button data-close class="ghost">Annuler</button><button class="danger" id="d1">Supprimer définitivement</button></div>`, (m) => {
      m.querySelector("#d1").onclick = async () => {
        try { await oublier(); await compte.supprimerCompte(); await oublierCle(); closeModal(true); alert("Compte supprimé. Les données de cet appareil sont toujours là."); route(); }
        catch (err) { m.querySelector("#dErr").textContent = compte.messageErreur(err); }
      };
    });
    return true;
  }
  return false;
}
const ctxLiaison = () => ({ compte, qrcode, openModal, closeModal, esc, lancerSync, cleLocale, garderCle, introVue: () => !!state.reglages._introVue,
  kit: () => utiliserKit(ctxChiffrement(), () => { lancerSync(); route(); }) });
function fenetreRelier(titre = "Relier un appareil") {
  openModal(`<h2>${picto("monitor-smartphone")} ${titre}</h2><div id="mLi"></div><div class="actions"><button data-close class="primary">Terminé</button></div>`, (m) => {
    panneauLiaison(m.querySelector("#mLi"), ctxLiaison(), { connecte: true });
  });
}
// « Relier un appareil » : l'explication d'abord (v0.213), puis le QR code.
const afficherQR = () => expliquer(ctxChiffrement(), () => fenetreRelier());
const scannerQR = () => scanner(ctxLiaison(), { surConnecte: () => route() });
function pasConfigure() { app.innerHTML = `<div class="sheet"><h2>Comptes</h2><p>Les comptes ne sont pas encore activés sur cette version. BagaSchool fonctionne sans compte, sur cet appareil.</p><a class="btn ghost" href="#/accueil">Retour</a></div>`; }
// Mot de passe oublié : demande du lien, puis (au retour du lien) choix du nouveau mot de passe.
function mdpOublie(email = "") {
  openModal(`<h2>Mot de passe oublié</h2>
    <form id="fo"><p>Tu vas recevoir un e-mail avec un lien pour choisir un nouveau mot de passe.</p>
      <label>Adresse e-mail du compte<input name="email" type="email" autocomplete="username" required value="${esc(email)}"></label>
      <p class="err" id="foErr"></p>
      <div class="actions"><button type="button" data-close class="ghost">Annuler</button><button class="primary">Envoyer le lien</button></div></form>`, (m) => {
    $("#fo", m).onsubmit = async (e) => {
      e.preventDefault(); const b = e.target.querySelector("button.primary"); b.disabled = true;
      try {
        await compte.demanderNouveauMotDePasse(e.target.email.value);
        m.innerHTML = `<h2>E-mail envoyé</h2><p>Si un compte existe avec cette adresse, un lien vient de partir. Ouvre-le sur l'appareil de ton choix (pense à regarder dans les indésirables).</p><div class="actions"><button data-close class="primary">Fermer</button></div>`;
      } catch (err) { $("#foErr", m).textContent = compte.messageErreur(err); b.disabled = false; }
    };
  });
}
function nouveauMotDePasse() {
  app.innerHTML = `<div class="sheet auth">
    <h2>Choisir un nouveau mot de passe</h2>
    <form id="fn">
      <label>Nouveau mot de passe<input name="m1" type="password" autocomplete="new-password" minlength="8" required></label>
      <label>Le retaper<input name="m2" type="password" autocomplete="new-password" required></label>
      <p class="err" id="err"></p>
      <button class="primary big">Enregistrer</button>
    </form></div>`;
  $("#fn").onsubmit = async (e) => {
    e.preventDefault(); const f = e.target, btn = f.querySelector("button");
    if (f.m1.value !== f.m2.value) { $("#err").textContent = "Les deux mots de passe ne sont pas pareils."; return; }
    btn.disabled = true;
    try { await compte.changerMotDePasse(f.m1.value); alert("Nouveau mot de passe enregistré."); await lancerSync(); location.replace("#/reglages"); }
    catch (err) { $("#err").textContent = compte.messageErreur(err); btn.disabled = false; }
  };
}

async function viewConnexion(emailPre) {
  if (emailPre === "~recuperation") return nouveauMotDePasse();
  const lienExpire = emailPre === "~lien_expire";
  if (lienExpire) emailPre = "";
  if (!compte.configure()) return pasConfigure();
  const u = await compte.utilisateur().catch(() => null);
  if (u) { location.replace("#/reglages"); return; }
  const email = emailPre ? decodeURIComponent(emailPre) : "";
  app.innerHTML = `<div class="sheet auth">
    <h2>Se connecter</h2>
    <form id="fc">
      <label>Adresse e-mail<input name="email" type="email" autocomplete="username" required value="${esc(email)}"></label>
      <label>Mot de passe<input name="mdp" type="password" autocomplete="current-password" required></label>
      <p class="err" id="err"></p>
      <button class="primary big">Se connecter</button>
    </form>
    <p class="hint">Tes données restent sur cet appareil, sauf si tu actives la synchro.${aide("Avec la synchro, tes données passent sur tes autres appareils sous cadenas : personne d'autre que toi ne peut les lire. Le compte sert aussi à la télécommande et au Support.")}</p>
    <p>Pas encore de compte ? <a href="#/inscription">J'ai un code d'invitation</a></p>
    <p>Déjà connectée sur ton ${autreAppareil()} ? <a href="#/lier">${picto("camera")} Relier cet appareil avec un QR code</a></p>
    <p class="hint">Mot de passe oublié ? <button class="link" id="mdpOubli">Recevoir un lien par e-mail</button>, ou demande un lien de connexion à la personne qui t'a invitée.</p>
  </div>`;
  $("#mdpOubli").onclick = () => mdpOublie(app.querySelector("[name=email]").value);
  if (email) app.querySelector("[name=mdp]").focus();
  if (lienExpire) $("#err").textContent = "Ce lien a expiré ou a déjà servi. Demande un nouveau lien ci-dessous.";
  $("#fc").onsubmit = async (e) => {
    e.preventDefault(); const f = e.target, btn = f.querySelector("button");
    btn.disabled = true; $("#err").textContent = "";
    try { await compte.connecter(f.email.value, f.mdp.value); await lancerSync(); location.replace("#/reglages"); }
    catch (err) { $("#err").textContent = compte.messageErreur(err); btn.disabled = false; }
  };
}
async function viewInscription(codePre) {
  if (!compte.configure()) return pasConfigure();
  const u = await compte.utilisateur().catch(() => null);
  if (u) { location.replace("#/reglages"); return; }
  app.innerHTML = `<div class="sheet auth">
    <h2>Créer mon compte</h2>
    <p>BagaSchool est en test privé : il faut un code d'invitation.</p>
    <form id="fi">
      <label>Code d'invitation<input name="code" required autocomplete="off" autocapitalize="characters" value="${esc(codePre ? decodeURIComponent(codePre) : "")}" placeholder="BAGA-XXXXXXXX"></label>
      <label>Adresse e-mail<input name="email" type="email" autocomplete="username" required></label>
      <label>Mot de passe (8 caractères minimum)<input name="mdp" type="password" autocomplete="new-password" minlength="8" required></label>
      <p class="err" id="err"></p>
      <button class="primary big">Créer mon compte</button>
    </form>
    <p class="hint">Le compte ne garde que ton adresse e-mail. Tes données (élèves, préparations) restent sur tes appareils.</p>
    <p>Déjà un compte ? <a href="#/connexion">Se connecter</a></p>
  </div>`;
  $("#fi").onsubmit = async (e) => {
    e.preventDefault(); const f = e.target, btn = f.querySelector("button");
    btn.disabled = true; $("#err").textContent = "";
    try {
      const r = await compte.inscrire(f.email.value, f.mdp.value, f.code.value);
      if (r.aConfirmer) { app.innerHTML = `<div class="sheet auth"><h2>Presque fini</h2><p>Un e-mail de confirmation a été envoyé à <b>${esc(f.email.value)}</b>. Ouvre le lien, puis reviens te connecter.</p><a class="btn primary" href="#/connexion">Se connecter</a></div>`; return; }
      await lancerSync(); location.replace("#/reglages");
    } catch (err) { $("#err").textContent = compte.messageErreur(err); btn.disabled = false; }
  };
}

// ---------- BIENVENUE (premier lancement et lien d'invitation) ----------
// Parcours guidé : présentation, compte (fortement conseillé : c'est ce qui sauvegarde les données),
// installation, liaison avec l'autre appareil (QR code), réglages de la classe, petit tour.
// S'ouvre au premier lancement sans compte, ou par le lien #/bienvenue/<code> (code d'invitation déjà rempli).
// Chaque étape peut être passée.
async function viewBienvenue(codePre) {
  const code = codePre ? decodeURIComponent(codePre).trim().toUpperCase() : "";
  const p = plateforme();
  const autre = autreAppareil();
  let compteFait = !!(compte.configure() && await compte.utilisateur().catch(() => null)), compteExistant = compteFait, codeOk = null, lieFait = false;
  if (code && compte.configure() && !compteFait) codeOk = await compte.codeValide(code).catch(() => null);
  // La liaison n'a de sens qu'avec un compte, et pas juste après avoir relié cet appareil par QR.
  const etapes = () => ["salut", "compte", ...(estInstallee() ? [] : ["installer"]), ...(compteFait && !lieFait ? ["lier"] : []), "classe", "tour"];
  let nomEtape = "salut";
  const idx = () => Math.max(0, etapes().indexOf(nomEtape));
  const aller = (d) => { const L = etapes(); nomEtape = L[Math.min(L.length - 1, Math.max(0, idx() + d))]; };
  const fin = () => { state.reglages._introVue = true; save("reglages"); location.replace("#/accueil"); };
  const points = () => `<div class="bv-pts" aria-hidden="true">${etapes().map((_, k) => `<span class="${k === idx() ? "on" : k < idx() ? "fait" : ""}"></span>`).join("")}</div>`;
  const nav = (suivant = "Continuer", passer = true, passerTxt = "Passer") => `<div class="bv-nav">${idx() > 0 ? `<button class="ghost" data-bv="prec">Retour</button>` : "<span></span>"}
    <div class="row">${passer ? `<button class="ghost" data-bv="passer">${passerTxt}</button>` : ""}${suivant ? `<button class="primary big" data-bv="suiv">${suivant}</button>` : ""}</div></div>`;
  const sansCompte = `<p class="hint bv-sans">${picto("info")} Avec ou sans compte, tes données restent sur cet appareil. Pense à les exporter de temps en temps (Moi › Mon compte).</p>`;

  const ecrans = {
    salut: () => `<div class="bv-hero">${ico("bienvenue")}</div><h2>Bienvenue dans BagaSchool !</h2>
      <p class="bv-lead">Tu fais partie des tout premiers profs à tester l'app. Merci ${picto("heart")}</p>
      <ul class="bv-liste">
        <li><span>${ico("sec-aujourdhui")}</span><div><b>Tableau de bord</b> : ta journée, le cahier journal, l'appel, les devoirs.</div></li>
        <li><span>${ico("sec-tableau")}</span><div><b>Au tableau</b> : des outils à projeter (minuteur, rituels, calcul posé, jeux…).</div></li>
        <li><span>${ico("sec-preparer")}</span><div><b>Préparer</b> : programmations, emploi du temps, fiches, exercices à imprimer.</div></li>
        <li><span>${ico("sec-eleves")}</span><div><b>Mes élèves</b> : évaluations, résultats, APC.</div></li>
        <li><span>${ico("telecommande")}</span><div><b>Ordinateur et téléphone</b> : avec ton compte, retrouve tes données sur tes appareils (elles voyagent sous cadenas) et pilote le tableau depuis ton téléphone.</div></li>
      </ul>
      <p class="hint">C'est une version de test : il peut rester des bugs. <b>Moi › Support</b> est là pour tout nous dire : on te répond dans l'app.</p>
      ${nav("C'est parti", false)}`,
    compte: () => {
      if (!compte.configure()) return `<h2>Ton compte</h2><p>Les comptes ne sont pas disponibles sur cette version. Tout fonctionne sur cet appareil.</p>${nav()}`;
      if (compteFait) return `<div class="bv-hero">${ico("pret")}</div><h2>Ton compte est prêt</h2><p class="bv-lead">Ton téléphone pourra servir de télécommande. Pour y retrouver tes données, active la synchro dans Moi › Mon compte.</p>${nav("Continuer", false)}`;
      if (code && codeOk !== false) return ecrans.creer();
      return `<div class="bv-hero">${ico("pret")}</div><h2>Ton compte</h2>
        <p class="bv-lead">Le compte sert à retrouver tes données sur tes autres appareils (sous cadenas), à utiliser ton téléphone comme télécommande et à partager ta journée.</p>
        ${code && codeOk === false ? `<p class="err">Ce lien d'invitation a déjà servi à créer un compte (ou il a expiré). Il ne marche qu'une fois.</p><p>Tu as déjà ton compte ? Choisis <b>J'ai déjà un compte</b> (e-mail et mot de passe) ou <b>Mon compte est sur mon ${autre}</b> (QR code). Mot de passe oublié : demande un lien de connexion à la personne qui t'a invitée.</p>` : ""}
        <div class="bv-choix">
          <button class="bv-opt prim" data-bv="creer"><span>${picto("ticket")}</span><b>Créer mon compte</b><small>Avec le code d'invitation que tu as reçu.</small></button>
          <button class="bv-opt" data-bv="login"><span>${picto("key-round")}</span><b>J'ai déjà un compte</b><small>Je me connecte avec mon e-mail.</small></button>
          <button class="bv-opt" data-bv="lierEntrant"><span>${picto("camera")}</span><b>Mon compte est sur mon ${autre}</b><small>Je relie cet appareil avec un QR code, sans mot de passe.</small></button>
        </div>
        ${sansCompte}
        ${nav("", true, "Continuer sans compte")}`;
    },
    creer: () => `<h2>Crée ton compte</h2>
        <p class="bv-lead">Pour retrouver tes données sur tes autres appareils et utiliser ton téléphone comme télécommande du tableau.</p>
        ${code && codeOk !== false ? `<p class="bv-code">${picto("ticket")} Invitation <b>${esc(code)}</b></p>` : ""}
        <form id="bvF" class="bv-form">
          ${code && codeOk !== false ? `<input type="hidden" name="code" value="${esc(code)}">` : `<label>Code d'invitation<input name="code" required autocomplete="off" autocapitalize="characters" placeholder="BAGA-XXXXXXXX"></label>`}
          <label>Adresse e-mail<input name="email" type="email" autocomplete="username" required></label>
          <label>Choisis un mot de passe (8 caractères minimum)<input name="mdp" type="password" autocomplete="new-password" minlength="8" required></label>
          <p class="err" id="bvErr"></p>
          <button class="primary big">Créer mon compte</button>
        </form>
        <p class="hint">Déjà un compte ? <a href="#" data-bv="login">Me connecter</a> · <a href="#" data-bv="lierEntrant">Relier à mon ${autre} (QR code)</a></p>
        ${code && codeOk !== false ? sansCompte + nav("", true, "Continuer sans compte") : `<div class="bv-nav"><button class="ghost" data-bv="choix">Retour</button><span></span></div>`}`,
    login: () => `<h2>Me connecter</h2>
      <form id="bvL" class="bv-form">
        <label>Adresse e-mail<input name="email" type="email" autocomplete="username" required></label>
        <label>Mot de passe<input name="mdp" type="password" autocomplete="current-password" required></label>
        <p class="err" id="bvErr"></p>
        <button class="primary big">Se connecter</button>
      </form>
      <p class="hint">Mot de passe oublié ? <a href="#/connexion">Recevoir un lien par e-mail</a></p>
      <div class="bv-nav"><button class="ghost" data-bv="choix">Retour</button><span></span></div>`,
    lierEntrant: () => `<h2>Relier cet appareil à ton compte</h2>
      <p class="bv-lead">Ton ${autre} est déjà connecté ? Il suffit d'un QR code.</p>
      <div id="bvLi"></div>
      <div class="bv-nav"><button class="ghost" data-bv="choix">Retour</button><span></span></div>`,
    installer: () => `<h2>Installe l'app</h2>
      <p class="bv-lead">BagaSchool s'ouvre alors comme une vraie app, en plein écran, même sans internet.</p>
      <div class="bv-inst">${contenuInstallation()}</div>
      ${p.os === "ios" && compteFait ? `<p class="hint">Sur iPhone et iPad, l'app installée ne partage pas la connexion de Safari : à la première ouverture, touche <b>Me connecter</b>, ou relie-la à ton ordinateur avec le QR code (Moi › Lier un appareil).</p>` : ""}
      <p class="hint">Fais-le aussi sur ton ${autre} : ouvre <b>${esc(location.host + location.pathname)}</b>.</p>
      ${nav()}`,
    lier: () => `<h2>Relie ton ${autre}</h2>
      <p class="bv-lead">Pour utiliser ton téléphone comme télécommande du tableau. Tes données ne sont pas copiées : pour ça, exporte un fichier (Moi › Mon compte).</p>
      <div id="bvLi"></div>
      <p class="hint">Tu pourras le faire plus tard : Moi › Lier un appareil.</p>
      ${nav()}`,
    classe: () => `<h2>Ta classe</h2>
        <p class="bv-lead">Quelques réglages pour que l'app colle à ta classe. Tu pourras les changer dans Mes élèves.</p>
        ${champsProfil()}
        ${!compteExistant && !state.edt.length && !state.fiches.length ? `<label class="check bv-ex"><input type="checkbox" id="bvDemo"> Charger un exemple complet pour découvrir (une classe de CM1 fictive). Tu pourras revenir en arrière depuis Mon compte.</label>` : ""}
        ${nav()}`,
    tour: () => `<div class="bv-hero">${ico("fete")}</div><h2>C'est prêt !</h2>
      <p class="bv-lead">Par où commencer :</p>
      <div class="bv-tour">
        <a href="#/edt" data-bv="go"><span>${ico("edt")}</span><b>Remplir mon emploi du temps</b><small>Le tableau de bord affiche ensuite ta journée.</small></a>
        <a href="#/outils" data-bv="go"><span>${ico("sec-tableau")}</span><b>Essayer un outil au tableau</b><small>Bouton ${picto("maximize")} pour le plein écran.</small></a>
        <a href="#/imprimer" data-bv="go"><span>${ico("imprimer")}</span><b>Imprimer une fiche</b><small>Calcul, lecture, écriture…</small></a>
        <a href="#/aide" data-bv="go"><span>${ico("aide")}</span><b>Projeter au tableau</b><small>Brancher le vidéoprojecteur, pas à pas.</small></a>
      </div>
      <p class="hint">Une idée, un bug, un outil qui manque ? <b>Moi › ${picto("message-circle")} Support</b>.</p>
      <div class="bv-visite"><span>${picto("pointer")}</span><div><b>Visite rapide</b><small>Un petit tour de l'app en 1 minute : où trouver chaque chose.</small></div><button class="primary" data-bv="visite">Lancer la visite</button></div>
      <div class="bv-nav"><button class="ghost" data-bv="prec">Retour</button><button class="ghost big" data-bv="fin">Commencer sans visite</button></div>`,
  };

  let vue = null; // écran du compte affiché hors étapes (créer, connexion, liaison entrante)
  const compteOk = (existant, parQR = false) => { compteFait = true; if (existant) compteExistant = true; if (parQR) lieFait = true; vue = null; compte.signalerPresence(VERSION); aller(1); dessiner(); };
  const dessiner = () => {
    const nom = vue ?? nomEtape;
    app.innerHTML = `<div class="sheet bv">${points()}${ecrans[nom]()}</div>`;
    window.scrollTo(0, 0);
    if (!matchMedia("(pointer:coarse)").matches) app.querySelector("input:not([type=hidden]):not([type=checkbox])")?.focus({ preventScroll: true });
    const li = $("#bvLi");
    if (li) panneauLiaison(li, ctxLiaison(), { connecte: nom === "lier", surConnecte: () => setTimeout(() => compteOk(true, true), 1200) });
    $("#bvF")?.addEventListener("submit", async (e) => {
      e.preventDefault(); const f = e.target, b = f.querySelector("button"); b.disabled = true; $("#bvErr").textContent = "";
      try {
        const r = await compte.inscrire(f.email.value, f.mdp.value, f.code.value);
        if (r.aConfirmer) { $("#bvErr").textContent = `Ouvre le lien reçu à ${f.email.value}, puis reviens te connecter.`; b.disabled = false; return; }
        lancerSync(); compteOk(false);
      } catch (err) { $("#bvErr").textContent = compte.messageErreur(err); b.disabled = false; }
    });
    $("#bvL")?.addEventListener("submit", async (e) => {
      e.preventDefault(); const f = e.target, b = f.querySelector("button"); b.disabled = true; $("#bvErr").textContent = "";
      try { await compte.connecter(f.email.value, f.mdp.value); lancerSync(); compteOk(true); }
      catch (err) { $("#bvErr").textContent = compte.messageErreur(err); b.disabled = false; }
    });
  };
  const garderClasse = async () => {
    if (nomEtape !== "classe" || vue) return;
    lireProfil(app);
    await save("reglages");
    if (app.querySelector("#bvDemo")?.checked) await chargerExemple();
  };
  app.onclick = async (e) => {
    const z = e.target.closest("[data-zone]");
    if (z) { app.querySelectorAll("#bvZone button").forEach((b) => b.classList.toggle("on", b === z)); return; }
    if (e.target.closest("#instGo")) { if (await lancerInstallation()) { aller(1); dessiner(); } return; }
    const t = e.target.closest("[data-bv]"); if (!t) return;
    const a = t.dataset.bv;
    if (a === "go") { state.reglages._introVue = true; save("reglages"); return; } // le lien suit son cours
    e.preventDefault();
    if (["creer", "login", "lierEntrant"].includes(a)) { vue = a; return dessiner(); }
    if (a === "choix") { vue = null; return dessiner(); }
    if (a === "prec") { vue = null; aller(-1); return dessiner(); }
    if (a === "suiv" || a === "passer") { if (a === "suiv") await garderClasse(); vue = null; aller(1); return dessiner(); }
    if (a === "fin") fin();
    if (a === "visite") { fin(); setTimeout(visiteApp, 600); }
  };
  dessiner();
}

// ---------- ADMINISTRATION (alpha) ----------
// Comptes (aider à se connecter, déconnecter, désactiver, supprimer), invitations, avis.
// Les droits sont vérifiés par le serveur (est_admin() dans chaque fonction) ; aucune donnée de classe n'est lue ici.
const SCRIPT_ADMIN = "supabase/admin-comptes.sql";
const LIEN_SQL = "https://supabase.com/dashboard/project/rvutzqjozduihiyvkhqr/sql/new";
async function copier(t, texte, invite = "Copie ce texte :") {
  try { await navigator.clipboard.writeText(texte); if (t) { const avant = t.innerHTML; t.innerHTML = `${picto("check")} Copié`; setTimeout(() => { if (t.isConnected) t.innerHTML = avant; }, 1600); } }
  catch { prompt(invite, texte); }
}
async function viewAdmin() {
  if (!compte.configure()) return pasConfigure();
  if (!(await compte.estAdmin())) { app.innerHTML = `<div class="sheet"><h2>Administration</h2><p>Réservé à l'administratrice. <a href="#/reglages">Retour</a></p></div>`; return; }
  app.innerHTML = `<p class="hint">Chargement…</p>`;
  let inv = [], cpt = { complet: false, liste: [] }, avis = [], convs = null, iaSt = null;
  try {
    [inv, cpt, avis, convs, iaSt] = await Promise.all([compte.admin.invitations(), compte.admin.comptes(), compte.admin.avis(),
      compte.messagerie.conversations().catch((e) => { if (compte.serveurAncien(e)) return null; throw e; }),
      compte.admin.iaStats(30).catch(() => null)]);
  }
  catch (e) { app.innerHTML = `<div class="sheet"><p class="err">${esc(compte.messageErreur(e))}</p></div>`; return; }
  // Messagerie en place : les avis envoyés avec un compte y sont copiés ; il ne reste ici que les anciens avis anonymes.
  if (convs) avis = avis.filter((a) => !a.user_id);
  const moi = (await compte.utilisateur())?.id;
  const comptes = cpt.liste;
  const base = `${location.origin}${location.pathname}`;
  const lienInv = (c) => `${base}#/bienvenue/${c}`;
  const messageInv = (c) => `Bonjour ! Je te propose de tester BagaSchool, une app pour préparer sa classe et projeter des outils au tableau (ordinateur, tablette, téléphone). C'est une version de test, ton avis compte beaucoup.\n\nOuvre ce lien, tout est guidé : ${lienInv(c)}`;
  const etatInv = (i) => i.revoquee ? "révoqué" : i.expire_le && new Date(i.expire_le) < new Date() ? "expiré" : i.utilisations >= i.max_utilisations ? "utilisé" : "disponible";
  const date = (d) => d ? new Date(d).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" }) : "jamais";
  const jour = (d) => d ? new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "short" }) : "jamais";
  const emailDe = new Map(comptes.map((p) => [p.user_id, p.email]));
  const parCode = new Map(); comptes.forEach((p) => { if (p.invitation) parCode.set(p.invitation, [...(parCode.get(p.invitation) || []), p.email]); });
  const dispo = inv.filter((i) => etatInv(i) === "disponible"), autres = inv.filter((i) => etatInv(i) !== "disponible");
  const ligneInv = (i) => { const e = etatInv(i), qui = parCode.get(i.code) || [];
    return `<tr class="${e === "disponible" ? "" : "off"}"><td><code>${esc(i.code)}</code></td><td>${esc(i.note)}${i.cree_par && i.cree_par !== moi ? `<div class="hint">lien créé par ${esc(emailDe.get(i.cree_par) || "un compte supprimé")}</div>` : ""}${qui.length ? `<div class="hint">${qui.map(esc).join(", ")}</div>` : ""}</td><td>${e} (${i.utilisations}/${i.max_utilisations})${i.expire_le && e !== "révoqué" ? `<div class="hint">jusqu'au ${jour(i.expire_le)}</div>` : ""}</td>
      <td class="nowrap">${e === "disponible" ? `<span class="colle"><button class="mini" data-copy="${esc(lienInv(i.code))}">${picto("link")} Lien</button><button class="mini" data-msg="${esc(i.code)}">${picto("share")} ${navigator.share ? "Partager" : "Message"}</button><button class="mini" data-revoke="${esc(i.code)}">Révoquer</button></span>`
        : e === "expiré" || e === "révoqué" ? `<button class="mini" data-prolonger="${esc(i.code)}">${picto("refresh-cw")} Réactiver 30 jours</button>` : ""}</td></tr>`; };
  const tableInv = (L) => `<table class="adm-t"><thead><tr><th>Code</th><th>Note · compte créé</th><th>État</th><th></th></tr></thead><tbody>${L.map(ligneInv).join("")}</tbody></table>`;
  const etatCompte = (p) => p.desactive ? `<span class="badge-off">désactivé</span>` : p.admin ? `<span class="badge">admin</span>` : "";
  app.innerHTML = `<div class="admin">
    ${cpt.complet ? "" : `<div class="sheet adm-maj"><p>${picto("triangle-alert")} <b>Une étape côté serveur</b> pour activer les liens de connexion, la déconnexion, la désactivation et la suppression de comptes : copie le script, colle-le dans l'éditeur SQL de Supabase, puis appuie sur Run. Il ajoute seulement des fonctions, il ne touche à aucune donnée.</p>
      <span class="colle"><button class="primary" id="admScript">${picto("copy")} Copier le script</button><a class="btn ghost" href="${LIEN_SQL}" target="_blank" rel="noopener">Ouvrir l'éditeur SQL</a><button class="ghost" id="admRech">${picto("refresh-cw")} Recharger</button></span></div>`}
    ${convs ? `<div class="sheet boite" id="admBoite"><p class="hint">Chargement…</p></div>`
    : `<div class="sheet adm-maj"><p>${picto("triangle-alert")} <b>Une étape côté serveur</b> pour activer la messagerie et les liens d'invitation créés par les profs : copie le script, colle-le dans l'éditeur SQL de Supabase, puis appuie sur Run. Il ajoute une colonne, deux tables et des fonctions, et copie les anciens avis dans la messagerie sans rien effacer.</p>
      <span class="colle"><button class="primary" id="admScriptMsg">${picto("copy")} Copier le script</button><a class="btn ghost" href="${LIEN_SQL}" target="_blank" rel="noopener">Ouvrir l'éditeur SQL</a><button class="ghost" id="admRech2">${picto("refresh-cw")} Recharger</button></span></div>`}
    ${suiviIAHTML(iaSt, comptes)}
    <div class="sheet"><h2>${picto("users")} Comptes (${comptes.length})${aide(`Touche un compte pour l'aider à se connecter sur un autre appareil, le déconnecter, le désactiver ou le supprimer. Tu ne vois que l'e-mail et les dates : les données de classe restent sur les appareils de chacune.`)}</h2>
      <div class="adm-liste">${comptes.map((p) => `<button class="adm-c${p.desactive ? " off" : ""}" data-compte="${p.user_id}">
        <span class="adm-c-t"><b>${esc(p.email)}</b>${etatCompte(p)}</span>
        <small>${p.note ? esc(p.note) + " · " : ""}inscrite le ${jour(p.cree_le)} · vue ${p.vu_le ? "le " + jour(p.vu_le) : "jamais"}${p.version_app ? " · v" + esc(p.version_app) : ""}${cpt.complet ? ` · ${p.sessions} appareil${p.sessions > 1 ? "s" : ""} connecté${p.sessions > 1 ? "s" : ""}` : ""}</small>
        ${picto("chevron-right")}</button>`).join("")}</div></div>
    <div class="sheet"><h2>${picto("mail")} Invitations${aide(`Le lien d'invitation sert une seule fois, à créer le compte. Pour connecter ensuite un autre appareil, ouvre le compte ci-dessus et crée un lien de connexion.`)}</h2>
      <form id="fInv" class="row wrap">
        <label class="inline">Nombre <input name="n" type="number" min="1" max="100" value="1" style="width:70px"></label>
        <label class="inline grow">Note <input name="note" placeholder="ex. prénom, ou collègues de l'école"></label>
        <label class="inline">Utilisations par code <input name="max" type="number" min="1" value="1" style="width:70px"></label>
        <label class="inline">Valable <select name="j"><option value="">sans limite</option><option value="7">7 jours</option><option value="30" selected>30 jours</option><option value="90">90 jours</option></select></label>
        <button class="primary">${picto("plus")} Créer</button>
      </form>
      ${dispo.length ? tableInv(dispo) : `<p class="hint">Aucun code disponible.</p>`}
      ${autres.length ? `<details class="adm-plus"><summary>Codes utilisés, expirés ou révoqués (${autres.length})</summary>${tableInv(autres)}</details>` : ""}</div>
    ${convs ? "" : `<div class="sheet"><h2>${picto("message-circle")} ${convs ? "Anciens avis anonymes" : "Avis"} (${avis.filter((a) => !a.traite).length} à lire)</h2>
      ${avis.map((a) => `<div class="avis ${a.traite ? "traite" : ""}"><div class="avis-tete"><b>${esc(a.email || "anonyme")}</b> · ${date(a.cree_le)} · ${esc(a.page ?? "")} · v${esc(a.version_app ?? "")}
        <label class="inline"><input type="checkbox" data-avis="${a.id}" ${a.traite ? "checked" : ""}> traité</label></div><p>${esc(a.message).replace(/\n/g, "<br>")}</p></div>`).join("") || `<p class="hint">Aucun avis pour l'instant.</p>`}
    </div>`}</div>`;
  // Boîte de réception (conversations du Support + anciens avis anonymes), mêmes outils que la page Messages.
  if (convs) boiteReception($("#admBoite"), { limite: 8, lienTout: "#/messages", surChange: rafraichirNonLus }).catch((e) => { $("#admBoite").innerHTML = `<p class="err">${esc(compte.messageErreur(e))}</p>`; });
  $("#fInv").onsubmit = async (e) => {
    e.preventDefault(); const f = e.target;
    try { await compte.admin.creerInvitations(+f.n.value, f.note.value.trim(), +f.max.value || 1, f.j.value ? +f.j.value : null); viewAdmin(); }
    catch (err) { alert(compte.messageErreur(err)); }
  };
  app.onclick = async (e) => {
    const t = e.target.closest("button"); if (!t) return;
    if (t.id === "admScript") { try { const sql = await (await fetch(SCRIPT_ADMIN, { cache: "no-store" })).text(); await copier(t, sql, "Copie ce script :"); } catch (err) { alert(compte.messageErreur(err)); } return; }
    if (t.id === "admScriptMsg") { try { const sql = await (await fetch("supabase/messagerie.sql", { cache: "no-store" })).text(); await copier(t, sql, "Copie ce script :"); } catch (err) { alert(compte.messageErreur(err)); } return; }
    if (t.id === "admScriptIA") { try { const sql = await (await fetch("supabase/ia-suivi.sql", { cache: "no-store" })).text(); await copier(t, sql, "Copie ce script :"); } catch (err) { alert(compte.messageErreur(err)); } return; }
    if (t.id === "admRech" || t.id === "admRech2" || t.id === "admRech3") return viewAdmin();
    if (t.dataset.iamesure) { iaMesure = t.dataset.iamesure; $("#admIAGraph").innerHTML = graphiqueIA(iaSt.jours); app.querySelectorAll("[data-iamesure]").forEach((b) => { b.classList.toggle("on", b === t); b.setAttribute("aria-pressed", b === t); }); return; }
    if (t.id === "admIADonner") { const id = $("#admIAQui").value; const p = comptes.find((x) => x.user_id === id); if (p) gererCompte(p, { complet: cpt.complet, moi, ia: iaSt, focusIA: true }); return; }
    if (t.dataset.compte) { const p = comptes.find((x) => x.user_id === t.dataset.compte); if (p) gererCompte(p, { complet: cpt.complet, moi, ia: iaSt }); return; }
    if (t.dataset.copy) return copier(t, t.dataset.copy, "Copie ce lien :");
    if (t.dataset.msg) {
      const texte = messageInv(t.dataset.msg);
      if (navigator.share) navigator.share({ title: "Invitation BagaSchool", text: texte }).catch(() => {});
      else copier(t, texte, "Copie ce message :");
      return;
    }
    if (t.dataset.revoke && confirm(`Révoquer le code ${t.dataset.revoke} ?`)) { await compte.admin.revoquer(t.dataset.revoke).catch((err) => alert(compte.messageErreur(err))); viewAdmin(); }
    if (t.dataset.prolonger) { try { await compte.admin.prolonger(t.dataset.prolonger, 30); viewAdmin(); } catch (err) { alert(compte.messageErreur(err)); } }
  };
  app.onchange = async (e) => { const id = e.target.dataset.avis; if (id) await compte.admin.marquerAvis(+id, e.target.checked).catch((err) => alert(compte.messageErreur(err))); };
}
// Fiche d'un compte : lien de connexion (un par appareil), mot de passe provisoire, déconnexion, désactivation, suppression.
// ---------- Administration › Assistant IA : suivi de l'usage et accès anticipé (v0.170) ----------
let iaMesure = "requetes";
const usd = (n) => `${(n || 0).toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: n > 0 && n < 0.01 ? 4 : 2 })} $`;
const nbFr = (n) => Math.round(n || 0).toLocaleString("fr-FR");
const accesIA = (c) => c.admin ? "admin, sans limite" : !c.acces ? "pas d'accès" : c.illimite ? "sans limite" : `${c.quota ?? 300} crédits / mois`;
function graphiqueIA(jours) {
  const val = (j) => iaMesure === "usd" ? j.usd : iaMesure === "tokens" ? j.tokens : j.requetes;
  const fmt = (v) => iaMesure === "usd" ? usd(v) : iaMesure === "tokens" ? `${nbFr(v)} tokens` : `${v} requête${v > 1 ? "s" : ""}`;
  const max = Math.max(...jours.map(val), iaMesure === "usd" ? 0.01 : 1);
  const W = 600, H = 150, n = jours.length, pas = W / n, l = Math.max(2, pas - 2);
  const jr = (d) => new Date(d + "T12:00").toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
  const barres = jours.map((j, i) => { const h = val(j) ? Math.max(3, (val(j) / max) * (H - 8)) : 0, x = i * pas + 1;
    return `<g class="adm-ia-b" data-tip="${esc(jr(j.jour))} : ${esc(fmt(val(j)))}"><rect class="hit" x="${i * pas}" y="0" width="${pas}" height="${H}"></rect>${h ? `<path d="M${x},${H} v${-(h - 3)} q0,-3 3,-3 h${l - 6} q3,0 3,3 v${h - 3} z"></path>` : ""}</g>`; }).join("");
  return `<div class="adm-ia-g"><span class="adm-ia-max">${esc(fmt(max))}</span>
    <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Usage par jour sur ${n} jours"><line x1="0" y1="${H - 0.5}" x2="${W}" y2="${H - 0.5}"></line>${barres}</svg>
    <div class="adm-ia-x"><span>${jr(jours[0].jour)}</span><span>aujourd'hui</span></div><div class="adm-ia-tip" hidden></div></div>`;
}
function suiviIAHTML(st, comptes) {
  if (!st) return `<div class="sheet adm-maj"><p>${picto("triangle-alert")} <b>Une étape côté serveur</b> pour suivre l'usage de l'assistant IA et donner l'accès anticipé à d'autres comptes : copie le script, colle-le dans l'éditeur SQL de Supabase, puis appuie sur Run. Il ajoute une table, une colonne et des fonctions, sans toucher aux données.</p>
    <span class="colle"><button class="primary" id="admScriptIA">${picto("copy")} Copier le script</button><a class="btn ghost" href="${LIEN_SQL}" target="_blank" rel="noopener">Ouvrir l'éditeur SQL</a><button class="ghost" id="admRech3">${picto("refresh-cw")} Recharger</button></span></div>`;
  const t = st.total, m = st.mois, moy = (x) => (t.requetes ? x / t.requetes : 0);
  const tuile = (titre, grand, petit) => `<div class="adm-ia-tuile"><small>${titre}</small><b>${grand}</b><span>${petit}</span></div>`;
  const sansAcces = comptes.filter((p) => !st.comptes.some((c) => c.user_id === p.user_id && (c.acces || c.admin)) && !p.desactive);
  const lignes = st.comptes.map((c) => `<tr data-compte-ia="${c.user_id}"><td><button class="adm-lienb" data-compte="${c.user_id}">${esc(c.email)}</button></td><td>${accesIA(c)}</td><td class="adm-n">${c.requetes}</td><td class="adm-n">${c.utilises_mois ?? 0}</td><td class="adm-n">${nbFr(c.tokens)}</td><td class="adm-n">${usd(c.usd)}</td><td>${c.dernier ? new Date(c.dernier).toLocaleDateString("fr-FR", { day: "numeric", month: "short" }) : "jamais"}</td></tr>`).join("");
  return `<div class="sheet adm-ia"><h2>${picto("sparkles")} Assistant IA${aide("Coût estimé à partir des tokens comptés par Gemini et du prix public du modèle (gemini-3.5-flash-lite : 0,30 $ par million de tokens en entrée, 2,50 $ en sortie). La facture Google fait foi. Le texte des conversations n'est jamais enregistré.")}</h2>
    <div class="adm-ia-tuiles">
      ${tuile("Ce mois-ci", usd(m.usd), `${m.requetes} requête${m.requetes > 1 ? "s" : ""} · ${nbFr(m.credits)} crédits`)}
      ${tuile("Depuis le début", usd(t.usd), `${t.requetes} requête${t.requetes > 1 ? "s" : ""} · ${nbFr(t.te + t.ts)} tokens`)}
      ${tuile("En moyenne par requête", usd(moy(t.usd)), `${nbFr(moy(t.te))} tokens en entrée · ${nbFr(moy(t.ts))} en sortie · ${moy(t.credits).toFixed(1).replace(".", ",")} crédits`)}
    </div>
    <div class="adm-ia-tete"><h3>30 derniers jours</h3><div class="seg mini" role="group" aria-label="Mesure">${[["requetes", "Requêtes"], ["usd", "Coût"], ["tokens", "Tokens"]].map(([k, l]) => `<button type="button" data-iamesure="${k}" class="${iaMesure === k ? "on" : ""}" aria-pressed="${iaMesure === k}">${l}</button>`).join("")}</div></div>
    <div id="admIAGraph">${graphiqueIA(st.jours)}</div>
    <h3>Par compte${aide("Comptes qui ont l'accès ou qui ont déjà utilisé l'assistant. Touche un compte pour changer son accès.")}</h3>
    <table class="adm-t adm-ia-t"><thead><tr><th>Compte</th><th>Accès</th><th class="adm-n">Requêtes</th><th class="adm-n">Crédits ce mois</th><th class="adm-n">Tokens</th><th class="adm-n">Coût</th><th>Dernière</th></tr></thead><tbody>${lignes}</tbody></table>
    ${sansAcces.length ? `<div class="barre adm-ia-donner"><span class="colle"><select id="admIAQui" aria-label="Compte">${sansAcces.map((p) => `<option value="${p.user_id}">${esc(p.email)}</option>`).join("")}</select><button class="primary" id="admIADonner">${picto("sparkles")} Donner l'accès anticipé</button></span></div>` : ""}
  </div>`;
}
// Infobulle du graphique (survol ou toucher d'une barre).
document.addEventListener("pointerover", (e) => {
  const g = e.target.closest?.(".adm-ia-b"); const box = e.target.closest?.(".adm-ia-g"); if (!box) return;
  const tip = box.querySelector(".adm-ia-tip"); box.querySelectorAll(".adm-ia-b.on").forEach((x) => x.classList.remove("on"));
  if (!g) { tip.hidden = true; return; }
  g.classList.add("on"); tip.textContent = g.dataset.tip; tip.hidden = false;
  const r = g.getBoundingClientRect(), rb = box.getBoundingClientRect();
  tip.style.left = `${Math.min(rb.width - tip.offsetWidth, Math.max(0, r.left - rb.left + r.width / 2 - tip.offsetWidth / 2))}px`;
});
document.addEventListener("pointerout", (e) => { const box = e.target.closest?.(".adm-ia-g"); if (box && !box.contains(e.relatedTarget)) { box.querySelector(".adm-ia-tip").hidden = true; box.querySelectorAll(".adm-ia-b.on").forEach((x) => x.classList.remove("on")); } });

function gererCompte(p, { complet, moi, ia = null, focusIA = false }) {
  const soi = p.user_id === moi, protege = soi || p.admin;
  const date = (d) => d ? new Date(d).toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short" }) : "jamais";
  const inactif = complet ? "" : " disabled title=\"Script serveur à lancer (voir en haut de la page)\"";
  openModal(`<h2>${esc(p.email)}</h2>
    <dl class="adm-dl">
      <dt>Invitation</dt><dd>${esc(p.invitation || "aucune")}${p.note ? ` · ${esc(p.note)}` : ""}</dd>
      <dt>Inscrite le</dt><dd>${date(p.cree_le)}</dd>
      <dt>Dernière visite</dt><dd>${date(p.vu_le)}${p.version_app ? ` · version ${esc(p.version_app)}` : ""}</dd>
      ${complet ? `<dt>Connexion</dt><dd>${p.desactive ? "compte désactivé" : `${p.sessions} appareil${p.sessions > 1 ? "s" : ""} connecté${p.sessions > 1 ? "s" : ""}`} · dernière connexion ${date(p.connexion_le)}</dd>` : ""}
    </dl>
    <h3>${picto("monitor-smartphone")} Connecter un appareil${aide(`Un lien qui connecte un appareil à ce compte sans mot de passe. Il ne marche qu'une fois, pendant 24 heures : un lien par appareil. Le mot de passe ne change pas.`)}</h3>
    <div id="admLien"><button class="primary" id="admLienGo"${inactif}${p.desactive ? " disabled" : ""}>${picto("link")} Créer un lien de connexion</button></div>
    ${ia ? (() => { const c = ia.comptes.find((x) => x.user_id === p.user_id) || {}; const mode = c.admin ? "admin" : !c.acces ? "aucun" : c.illimite ? "illimite" : "limite";
      return `<h3 id="admIAh">${picto("sparkles")} Assistant IA${aide("Accès anticipé à l'assistant IA. Limité : un nombre de crédits par mois (1 crédit = 0,002 $ de coût Gemini, environ 2 crédits pour une semaine et une fiche). Sans limite : aucun plafond.")}</h3>
      ${mode === "admin" ? `<p class="hint">Toujours ouvert et sans limite pour un compte administrateur.</p>` : `<div class="barre adm-ia-acces"><div class="seg mini" role="group" aria-label="Accès" id="admIAMode">${[["aucun", "Pas d'accès"], ["limite", "Limité"], ["illimite", "Sans limite"]].map(([k, l]) => `<button type="button" data-mode="${k}" class="${mode === k ? "on" : ""}" aria-pressed="${mode === k}">${l}</button>`).join("")}</div>
        <label class="inline" id="admIAQuota"${mode === "limite" ? "" : " hidden"}><input type="number" min="1" max="100000" value="${c.quota ?? 300}" style="width:90px" aria-label="Crédits par mois"> crédits / mois</label>
        <button class="primary" id="admIAOk">Enregistrer</button></div>`}
      ${c.requetes ? `<p class="hint">${c.requetes} requête${c.requetes > 1 ? "s" : ""} au total · ${c.utilises_mois ?? 0} crédits ce mois-ci · ${usd(c.usd)}</p>` : ""}`; })() : ""}
    <h3>${picto("key-round")} Compte</h3>
    <div class="row wrap">
      <button class="ghost" id="admOut"${inactif}>${picto("log-out")} Déconnecter ses appareils</button>
      <button class="ghost" id="admSync"${inactif}>${picto("refresh-cw")} Réinitialiser la synchro</button>
      ${protege ? "" : `<span class="colle"><button class="ghost" id="admOff"${inactif}>${picto(p.desactive ? "circle-check" : "ban")} ${p.desactive ? "Réactiver" : "Désactiver"}</button><button class="danger" id="admDel"${inactif}>${picto("trash-2")} Supprimer</button></span>`}
    </div>
    <p class="err" id="admErr"></p>
    <div class="actions"><button data-close class="primary">Fermer</button></div>`, (m) => {
    const err = (e) => { $("#admErr", m).textContent = compte.messageErreur(e); };
    const lienBox = $("#admLien", m);
    const creerLien = async () => {
      try {
        const code = await compte.admin.lienConnexion(p.user_id, 24);
        const lien = `${location.origin}${location.pathname}#/lier/d${code}`;
        const texte = `Voici ton lien pour connecter BagaSchool sur ton appareil, sans mot de passe :\n${lien}\n\nOuvre-le sur l'appareil à connecter (téléphone ou ordinateur). Il ne marche qu'une fois, pendant 24 heures.`;
        lienBox.innerHTML = `<div class="adm-lien"><div class="qr adm-qr">${(() => { const q = qrcode(0, "M"); q.addData(lien); q.make(); return q.createSvgTag({ cellSize: 5, margin: 2, scalable: true }); })()}</div>
          <div><input readonly value="${esc(lien)}" aria-label="Lien de connexion">
          <span class="colle"><button class="primary" id="admLienCp">${picto("copy")} Copier le lien</button><button class="ghost" id="admLienMsg">${picto("share")} ${navigator.share ? "Partager" : "Copier le message"}</button><button class="ghost" id="admLienGo">${picto("refresh-cw")} Nouveau lien</button></span>
          <p class="hint">À côté de toi : elle scanne le QR code avec l'appareil photo.${aide("Sur iPhone avec l'app installée, qu'elle ouvre plutôt l'app, puis Moi › Lier un appareil › Scanner.")}</p></div></div>`;
        $("#admLienCp", m).onclick = (e) => copier(e.currentTarget, lien, "Copie ce lien :");
        $("#admLienMsg", m).onclick = (e) => navigator.share ? navigator.share({ title: "Connexion BagaSchool", text: texte }).catch(() => {}) : copier(e.currentTarget, texte, "Copie ce message :");
        $("#admLienGo", m).onclick = creerLien;
      } catch (e) { err(e); }
    };
    $("#admLienGo", m).onclick = creerLien;
    const modeIA = $("#admIAMode", m);
    if (modeIA) {
      let choisi = modeIA.querySelector(".on")?.dataset.mode;
      modeIA.onclick = (e) => { const b = e.target.closest("button"); if (!b) return; choisi = b.dataset.mode;
        modeIA.querySelectorAll("button").forEach((x) => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b); });
        $("#admIAQuota", m).hidden = choisi !== "limite"; };
      $("#admIAOk", m).onclick = async () => {
        const q = Math.round(+$("#admIAQuota input", m).value);
        if (choisi === "limite" && !(q >= 1)) return err("Indique un nombre de crédits.");
        try { await compte.admin.iaAcces(p.user_id, choisi, choisi === "limite" ? q : null); closeModal(true); viewAdmin(); } catch (e) { err(e); }
      };
      if (focusIA) setTimeout(() => $("#admIAh", m)?.scrollIntoView({ block: "start" }), 50);
    }
    $("#admOut", m).onclick = async () => {
      if (!confirm(`Déconnecter tous les appareils de ${p.email} ? Ses données restent sur ses appareils ; elle devra se reconnecter (dans l'heure qui vient au plus tard).`)) return;
      try { const n = await compte.admin.deconnecterPartout(p.user_id); closeModal(true); alert(`${n} connexion${n > 1 ? "s" : ""} fermée${n > 1 ? "s" : ""}.`); viewAdmin(); } catch (e) { err(e); }
    };
    $("#admSync", m).onclick = () => {
      openModal(`<h2>${picto("refresh-cw")} Réinitialiser la synchro</h2>
        <p>Pour <b>${esc(p.email)}</b> : efface sur le serveur la clé fermée par son kit de secours et la copie sous cadenas de ses données. À faire quand elle a perdu son kit et qu'aucun de ses appareils n'a la synchro.</p>
        <p class="hint">Tu ne vois rien de ses données : la copie effacée était illisible. Ce qui est sur ses appareils reste. Elle relance ensuite la synchro depuis l'appareil qui a ses données (Moi › Mon compte), avec un nouveau kit.</p>
        <form id="admSyncF"><label>Pour confirmer, tape l'adresse e-mail du compte<input name="e" autocomplete="off" required></label><p class="err" id="admSyncErr"></p>
        <div class="actions"><button type="button" data-close class="ghost">Annuler</button><button class="danger">Réinitialiser</button></div></form>`, (m2) => {
        $("#admSyncF", m2).onsubmit = async (ev) => {
          ev.preventDefault();
          if (ev.target.e.value.trim().toLowerCase() !== p.email.toLowerCase()) { $("#admSyncErr", m2).textContent = "L'adresse ne correspond pas."; return; }
          try { await compte.admin.reinitialiserSynchro(p.user_id); closeModal(true); alert("Synchro réinitialisée pour ce compte."); viewAdmin(); } catch (e) { $("#admSyncErr", m2).textContent = compte.messageErreur(e); }
        };
      });
    };
    $("#admOff", m)?.addEventListener("click", async () => {
      const oui = !p.desactive;
      if (oui && !confirm(`Désactiver le compte ${p.email} ? Elle ne pourra plus se connecter et ses appareils seront déconnectés. Rien n'est supprimé, tu pourras le réactiver.`)) return;
      try { await compte.admin.desactiver(p.user_id, oui); closeModal(true); viewAdmin(); } catch (e) { err(e); }
    });
    $("#admDel", m)?.addEventListener("click", () => {
      openModal(`<h2>${picto("triangle-alert")} Supprimer ce compte</h2>
        <p>Le compte <b>${esc(p.email)}</b> et tout ce qui lui est rattaché sur le serveur (profil, anciennes copies de données, liens de partage) seront supprimés. C'est définitif.</p>
        <p class="hint">Les données restées sur ses appareils ne sont pas effacées, mais elle ne pourra plus se connecter. Pour bloquer sans rien perdre, préfère Désactiver.</p>
        <form id="admDelF"><label>Pour confirmer, tape l'adresse e-mail du compte<input name="e" autocomplete="off" required></label><p class="err" id="admDelErr"></p>
        <div class="actions"><button type="button" data-close class="ghost">Annuler</button><button class="danger">Supprimer définitivement</button></div></form>`, (m2) => {
        $("#admDelF", m2).onsubmit = async (ev) => {
          ev.preventDefault();
          if (ev.target.e.value.trim().toLowerCase() !== p.email.toLowerCase()) { $("#admDelErr", m2).textContent = "L'adresse ne correspond pas."; return; }
          try { await compte.admin.supprimer(p.user_id); closeModal(true); viewAdmin(); } catch (e) { $("#admDelErr", m2).textContent = compte.messageErreur(e); }
        };
      });
    });
  });
}

// ---------- MISES À JOUR ----------
function afficherMiseAJour() {
  if (document.getElementById("majBan")) return;
  const d = document.createElement("div");
  d.id = "majBan"; d.className = "maj-ban no-print";
  d.innerHTML = `<span>${picto("sparkles")} Une nouvelle version de BagaSchool est prête.</span><button class="primary" id="majGo">Recharger</button><button class="ghost" id="majX" aria-label="Plus tard">Plus tard</button>`;
  document.body.append(d);
  d.querySelector("#majGo").onclick = () => location.reload();
  d.querySelector("#majX").onclick = () => d.remove();
}

// ---------- DEVOIRS ----------
function prochainJourClasse(date) {
  const jours = state.reglages.jours ?? ["Lundi", "Mardi", "Jeudi", "Vendredi"];
  for (let i = 1; i <= 21; i++) { const d = addDays(date, i); if (jours.includes(JOURS_JS[new Date(d + "T12:00").getDay()]) && !statutJour(d)) return d; }
  return addDays(date, 1);
}
// Un devoir : { id, discipline, texte, type?, niveau?, support?, couleur? } (support : js/cahiers.js, v0.253). Rangé par jour où il est à faire (state.devoirs[date]).
const DV_TYPES = [["faire", "À faire", "notebook-pen"], ["apprendre", "À apprendre", "brain"], ["lire", "À lire", "book-open"], ["apporter", "À apporter", "backpack"], ["signer", "À faire signer", "pen-line"]];
const dvType = (k) => DV_TYPES.find((t) => t[0] === k);
const DV_IDEES = [["apprendre", "Apprendre la leçon "], ["lire", "Relire le texte "], ["apprendre", "Revoir les mots de la dictée"], ["apprendre", "Réciter la poésie"], ["apprendre", "Apprendre la table de "], ["apporter", "Apporter "], ["signer", "Faire signer le cahier de liaison"]];
const fmtJourDv = (s) => capit(new Date(s + "T12:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }));
const nbDevoirs = (n) => (n ? `${n} devoir${n > 1 ? "s" : ""}` : "");
// Étiquettes d'un devoir : type, matière, niveau (écran) ; même chose en petites étiquettes pour l'impression.
const dvSup = (d) => (d.support ? `<span class="dv-sup" title="${esc(nomSupport(d.support, d.couleur))}">${supportSVG(d.support, d.couleur)}<span class="dv-sup-t">${esc(nomSupport(d.support, d.couleur))}</span></span>` : "");
const dvMeta = (d) => { const t = dvType(d.type); return [dvSup(d), t && `<span class="dv-type t-${t[0]}">${picto(t[2])}${t[1]}</span>`, d.discipline && `<span class="dv-disc">${esc(d.discipline)}</span>`, d.niveau && `<span class="dv-niv">${esc(d.niveau)}</span>`].filter(Boolean).join(""); };
const dvLigneEp = (d) => `${d.support ? `<span class="ep-tag ep-sup">${supportSVG(d.support, d.couleur)}${esc(nomSupport(d.support, d.couleur))}</span>` : ""}${dvType(d.type) ? `<span class="ep-tag">${dvType(d.type)[1]}</span>` : ""}${d.discipline ? `<span class="ep-tag">${esc(d.discipline)}</span>` : ""}${d.niveau ? `<span class="ep-tag">${esc(d.niveau)}</span>` : ""}${esc(d.texte)}`;
function devoirsEditeur(date) {
  const L = (state.devoirs[date] ?? []).filter((d) => d.texte?.trim());
  return `<ul class="dv-list">${L.map((d) => `<li class="dv-item" data-dvedit="${date}" data-dvid="${d.id}" tabindex="0" role="button" title="Modifier"><span class="dv-meta">${dvMeta(d)}</span><span class="dv-txt">${esc(d.texte)}</span></li>`).join("")}</ul>
    ${L.length ? "" : `<p class="dv-rien">Pas de devoirs pour l'instant.</p>`}
    <button type="button" class="ghost dv-ajout no-print" data-dvadd="${date}">${picto("plus")} Ajouter un devoir</button>`;
}
// Jours de classe proposés dans « Pour le » : 4 semaines à partir de la semaine affichée (ou de cette semaine).
function joursClasseDv(date) {
  const jours = state.reglages.jours ?? ["Lundi", "Mardi", "Jeudi", "Vendredi"], auj = lundiDe(isoLocal(new Date()));
  const debut = lundiDe(date) < auj ? lundiDe(date) : auj, out = [];
  for (let i = 0; i < 35; i++) { const x = addDays(debut, i); if (jours.includes(JOURS_JS[new Date(x + "T12:00").getDay()]) && !statutJour(x)) out.push(x); }
  if (!out.includes(date)) out.push(date);
  return out.sort();
}
// Fenêtre d'ajout ou de modification d'un devoir. Changer « Pour le » déplace le devoir.
function ouvrirDevoir(date, id, redraw) {
  const d = id ? (state.devoirs[date] ?? []).find((x) => x.id === id) : null;
  if (id && !d) return;
  let type = d ? d.type ?? "" : "";
  // Support (cahier, classeur…) et couleur : pour un nouveau devoir, ceux de la dernière fois dans la même matière.
  const memo = (() => { try { return JSON.parse(localStorage.getItem("bagaschool-dv-supports") || "{}"); } catch { return {}; } })();
  let sup = d ? d.support ?? "" : memo[ouvrirDevoir.disc ?? ""]?.s ?? "", coul = d ? d.couleur ?? "" : memo[ouvrirDevoir.disc ?? ""]?.c ?? "", supTouche = !!d;
  const segSup = () => `${SUPPORTS_DV.map(([k, l]) => `<button type="button" data-dvs="${k}" class="${sup === k ? "on" : ""}" aria-pressed="${sup === k}">${supportSVG(k, sup === k ? coul : "")}${l}</button>`).join("")}`;
  const couleurs = () => (sup ? COULEURS_DV.map(([k, l, h]) => `<button type="button" class="dv-coul${coul === k ? " on" : ""}" data-dvc="${k}" style="--c:${h}" title="${l}" aria-label="${l}" aria-pressed="${coul === k}"></button>`).join("") : "");
  const nivs = niveauxClasse(), jours = joursClasseDv(date);
  const segType = () => DV_TYPES.map(([k, l, ic]) => `<button type="button" data-dvt="${k}" class="${type === k ? "on" : ""}" aria-pressed="${type === k}">${picto(ic)}${l}</button>`).join("");
  openModal(`<form id="fdv" class="dv-form"><h2>${picto("library")} ${d ? "Modifier le devoir" : "Nouveau devoir"}</h2>
    <label>Consigne<textarea name="texte" rows="4" required placeholder="Ce que les élèves notent dans leur cahier de textes">${esc(d?.texte ?? "")}</textarea></label>
    ${d ? "" : `<div class="dv-idees"><span class="hint">Idées</span>${DV_IDEES.map(([t, x], i) => `<button type="button" class="pill" data-idee="${i}">${esc(x.trim())}</button>`).join("")}</div>`}
    <div class="field"><span class="field-label">Type <span class="hint">(facultatif)</span></span><div class="seg wrap dv-types" id="dvTypes">${segType()}</div></div>
    <div class="field"><span class="field-label">Où ? <span class="hint">(facultatif)</span></span><div class="seg wrap dv-sups" id="dvSups">${segSup()}</div><div class="dv-couls" id="dvCouls">${couleurs()}</div></div>
    <div class="dv-champs">
      <label>Pour le<select name="pour">${jours.map((x) => `<option value="${x}" ${x === date ? "selected" : ""}>${capit(new Date(x + "T12:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "short" }))}</option>`).join("")}</select></label>
      <label>Matière<select name="disc">${optsDisc(d ? d.discipline : ouvrirDevoir.disc ?? "", "Sans matière")}</select></label>
      ${nivs.length > 1 || d?.niveau ? `<label>Niveau<select name="niv"><option value="">Toute la classe</option>${opts([...new Set([...nivs, ...(d?.niveau ? [d.niveau] : [])])], d?.niveau ?? "", null)}</select></label>` : ""}
    </div>
    ${d ? "" : `<label class="check dv-rep"><input type="checkbox" name="rep"> Le donner aussi pour les jours suivants de la semaine</label>`}
    <div class="actions">${d ? `<button type="button" class="danger" id="dvSup" title="Supprimer" aria-label="Supprimer">${picto("trash-2")}<span class="pc-seul"> Supprimer</span></button>` : ""}<button type="button" class="ghost" data-close>Annuler</button><button class="primary">${d ? "Enregistrer" : "Ajouter"}</button></div></form>`, (m) => {
    const f = $("#fdv", m), ta = f.texte;
    const majSup = () => { $("#dvSups", m).innerHTML = segSup(); $("#dvCouls", m).innerHTML = couleurs(); };
    $("#dvSups", m).onclick = (e) => { const b = e.target.closest("[data-dvs]"); if (!b) return; supTouche = true; sup = sup === b.dataset.dvs ? "" : b.dataset.dvs; majSup(); };
    $("#dvCouls", m).onclick = (e) => { const b = e.target.closest("[data-dvc]"); if (!b) return; supTouche = true; coul = coul === b.dataset.dvc ? "" : b.dataset.dvc; majSup(); };
    f.disc.addEventListener("change", () => { if (supTouche) return; const x = memo[f.disc.value]; sup = x?.s ?? ""; coul = x?.c ?? ""; majSup(); });
    $("#dvTypes", m).onclick = (e) => { const b = e.target.closest("[data-dvt]"); if (!b) return; type = type === b.dataset.dvt ? "" : b.dataset.dvt; $("#dvTypes", m).innerHTML = segType(); };
    $(".dv-idees", m)?.addEventListener("click", (e) => {
      const b = e.target.closest("[data-idee]"); if (!b) return;
      const [t, x] = DV_IDEES[+b.dataset.idee];
      ta.value = ta.value.trim() ? `${ta.value.trimEnd()}\n${x}` : x;
      if (!type) { type = t; $("#dvTypes", m).innerHTML = segType(); }
      ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length);
    });
    $("#dvSup", m)?.addEventListener("click", () => {
      state.devoirs[date] = (state.devoirs[date] ?? []).filter((x) => x !== d); if (!state.devoirs[date].length) delete state.devoirs[date];
      save("devoirs"); closeModal(true); redraw();
    });
    ta.addEventListener("keydown", (e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); f.requestSubmit(); } });
    f.onsubmit = (e) => {
      e.preventDefault();
      const texte = ta.value.trim(); if (!texte) return ta.focus();
      const champs = { texte, discipline: f.disc.value, type: type || undefined, niveau: f.niv?.value || undefined, support: sup || undefined, couleur: (sup && coul) || undefined }, pour = f.pour.value;
      ouvrirDevoir.disc = f.disc.value;
      if (sup) { memo[f.disc.value] = { s: sup, ...(coul ? { c: coul } : {}) }; try { localStorage.setItem("bagaschool-dv-supports", JSON.stringify(memo)); } catch { /* stockage plein */ } }
      if (d) {
        Object.assign(d, champs); for (const k of ["type", "niveau", "support", "couleur"]) if (!d[k]) delete d[k];
        if (pour !== date) { state.devoirs[date] = state.devoirs[date].filter((x) => x !== d); if (!state.devoirs[date].length) delete state.devoirs[date]; (state.devoirs[pour] ??= []).push(d); }
      } else {
        const propre = () => Object.fromEntries(Object.entries({ id: uid(), ...champs }).filter(([, v]) => v !== undefined));
        const dates = f.rep.checked ? jours.filter((x) => x >= pour && lundiDe(x) === lundiDe(pour)) : [pour];
        for (const x of dates) (state.devoirs[x] ??= []).push(propre());
      }
      save("devoirs"); closeModal(true); redraw();
    };
  });
}
function brancherDevoirs(root, redraw) {
  root._dvRedraw = redraw;
  if (root._dvInstalled) return;
  root._dvInstalled = true;
  redraw = () => root._dvRedraw?.();
  root.addEventListener("click", (e) => {
    const t = e.target.closest("[data-dvadd], [data-dvedit], [data-dvproj]"); if (!t) return;
    if (t.dataset.dvadd) ouvrirDevoir(t.dataset.dvadd, null, redraw);
    else if (t.dataset.dvedit) ouvrirDevoir(t.dataset.dvedit, t.dataset.dvid, redraw);
    else projeterDevoirs(t.dataset.dvproj);
  });
  root.addEventListener("keydown", (e) => { const t = e.target; if ((e.key === "Enter" || e.key === " ") && t.dataset?.dvedit) { e.preventDefault(); ouvrirDevoir(t.dataset.dvedit, t.dataset.dvid, redraw); } });
}
// Évaluation : la fiche à distribuer (une par élève si on veut) ou la grille des résultats de la classe.
function imprimerEval(arg) {
  const [id, tab] = arg.split(":");
  const ev = state.evaluations.find((x) => x.id === id); if (!ev) return;
  const eleves = elevesClasse(), fiche = (c) => c.quoi === "fiche", res = (c) => c.quoi === "res";
  imprimerDocument({
    kind: "eval", titre: "Imprimer l'évaluation", doc: ev.titre,
    sous: [ev.discipline, ev.niveau, ev.date && fmtDate(ev.date)].filter(Boolean).join(" · "),
    defauts: { o: "portrait", nom: true, consigne: true, cases: true, parEleve: false, intitules: true },
    force: { quoi: tab === "res" && eleves.length ? "res" : "fiche" },
    champs: [
      eleves.length && { t: "seg", k: "quoi", label: "Quoi ?", options: [["fiche", "La fiche pour les élèves"], ["res", "Les résultats de la classe"]] },
      { t: "bascules", label: "Afficher", items: [["nom", "Ligne prénom et date", fiche], ["consigne", "Consigne", (c) => fiche(c) && ev.consigne?.trim()], ["cases", "Cases NA, PA, A, D", fiche], ["parEleve", "Une fiche par élève, prénom déjà écrit", (c) => fiche(c) && eleves.length], ["intitules", "Intitulés des compétences", res]] },
    ],
    blocs: (c) => {
      if (!ev.items.length) return [`<p class="ep-vide">Ajoute des compétences à cette évaluation.</p>`];
      if (c.quoi === "res") {
        return [epSection("Résultats de la classe", `<table class="ep-tab ep-centre"><thead><tr><th>Élève</th>${ev.items.map((_, k) => `<th>${k + 1}</th>`).join("")}<th>Acquis</th></tr></thead>
          <tbody>${eleves.map((el) => { const r = ev.resultats[el.id] ?? {}; const n = ev.items.filter((_, k) => r[k]).length, ok = ev.items.filter((_, k) => ACQUIS(r[k])).length;
            return `<tr><th>${esc(el.prenom)}</th>${ev.items.map((_, k) => `<td>${epCode(r[k])}</td>`).join("")}<td><b>${n ? `${ok}/${n}` : ""}</b></td></tr>`; }).join("")}</tbody>
          <tfoot><tr><th>Atteint ou +</th>${ev.items.map((_, k) => `<td>${eleves.filter((el) => ACQUIS(ev.resultats[el.id]?.[k])).length}/${eleves.length}</td>`).join("")}<td></td></tr></tfoot></table>${epLegendeCodes()}`),
          c.intitules && epSection("Compétences", `<ol class="ep-coupe ep-liste">${ev.items.map((it) => `<li>${esc(itemText(it))}</li>`).join("")}</ol>`)];
      }
      const une = (prenom, saut) => `<section class="ep-sec ep-eval${saut ? " ep-saut" : ""}">
        ${c.nom ? `<p class="ep-nom"><span>Prénom : <b>${prenom ? esc(prenom) : ""}</b></span><span>Date :</span></p>` : ""}
        ${c.consigne && ev.consigne?.trim() ? `<p class="ep-texte ep-consigne">${esc(ev.consigne.trim())}</p>` : ""}
        <table class="ep-tab"><thead><tr><th>Compétences évaluées</th>${c.cases ? CODES.slice(1).map((x) => `<th class="ep-case-t">${x.code}</th>`).join("") : ""}</tr></thead>
        <tbody>${ev.items.map((it) => `<tr><td>${esc(itemText(it))}</td>${c.cases ? CODES.slice(1).map(() => `<td class="ep-case"></td>`).join("") : ""}</tr>`).join("")}</tbody></table>
        ${c.cases ? `<p class="ep-leg">${CODES.slice(1).map((x) => `${x.code} = ${x.label}`).join(" · ")}</p>` : ""}</section>`;
      return c.parEleve && eleves.length ? eleves.map((el, i) => une(el.prenom, i > 0)) : [une("", false)];
    },
  });
}
// Devoirs de la semaine : la liste par jour, ou des étiquettes à découper et coller dans les cahiers.
function imprimerDevoirs(lundi) {
  const jours = state.reglages.jours ?? ["Lundi", "Mardi", "Jeudi", "Vendredi"];
  const dates = [0, 1, 2, 3, 4, 5].map((i) => addDays(lundi, i)).filter((x) => jours.includes(JOURS_JS[new Date(x + "T12:00").getDay()]));
  const etiq = (c) => c.vue === "etiquettes";
  imprimerDocument({
    kind: "devoirs", titre: "Imprimer les devoirs", doc: "Devoirs", sous: `Semaine du ${fmtCourt(lundi)}`,
    defauts: { o: "portrait", vides: false, cases: true, vue: "liste", n: "8" },
    champs: [
      { t: "seg", k: "vue", label: "Quoi ?", options: [["liste", picto("list") + " Liste de la semaine"], ["etiquettes", picto("tag") + " Étiquettes à coller"]] },
      { t: "seg", k: "n", label: "Étiquettes par feuille (une feuille par jour)", si: etiq, options: [["4", "4"], ["6", "6"], ["8", "8"], ["10", "10"]] },
      { t: "bascules", label: "Afficher", items: [["vides", "Les jours sans devoirs", (c) => !etiq(c)], ["cases", "Une case à cocher par devoir"]] },
    ],
    blocs: (c) => {
      const liste = (L) => `<ul class="ep-devoirs${c.cases ? " cases" : ""}">${L.map((d) => `<li>${dvLigneEp(d)}</li>`).join("")}</ul>`;
      const avec = dates.map((x) => [x, (state.devoirs[x] ?? []).filter((d) => d.texte?.trim())]);
      if (etiq(c)) {
        const n = +c.n || 8, pleins = avec.filter(([, L]) => L.length);
        return pleins.length ? pleins.map(([x, L], i) => `<section class="ep-sec ep-entier ep-etiqs${i ? " ep-saut" : ""}" style="--rangs:${n / 2}">${Array.from({ length: n }, () => `<div class="ep-etiq"><b>Pour le ${fmtJourDv(x).toLowerCase()}</b>${liste(L)}</div>`).join("")}</section>`)
          : [`<p class="ep-vide">Aucun devoir cette semaine.</p>`];
      }
      const out = avec.map(([x, L]) => {
        const st = statutJour(x);
        if (!L.length && !c.vides) return "";
        return epSection(`Pour le ${capit(fmtLong(x))}`, st && !L.length ? `<p class="ep-vide">${esc(st.nom)}</p>` : L.length ? liste(L) : `<p class="ep-vide">Pas de devoirs.</p>`);
      }).filter(Boolean);
      return out.length ? out : [`<p class="ep-vide">Aucun devoir cette semaine.</p>`];
    },
  });
}
function viewDevoirs(dateISO) {
  const today = isoLocal(new Date());
  const ref = dateISO || today;
  const d = new Date(ref + "T12:00"), lundi = addDays(ref, -((d.getDay() + 6) % 7));
  const jours = state.reglages.jours ?? ["Lundi", "Mardi", "Jeudi", "Vendredi"];
  const dates = [0, 1, 2, 3, 4, 5].map((i) => addDays(lundi, i)).filter((x) => jours.includes(JOURS_JS[new Date(x + "T12:00").getDay()]));
  const prochain = prochainJourClasse(today);
  const draw = () => {
    const nb = (x) => (state.devoirs[x] ?? []).filter((d) => d.texte?.trim()).length;
    app.innerHTML = `
      <div class="toolbar no-print">
        <a class="round-btn ghost" href="#/devoirs/${addDays(lundi, -7)}" aria-label="Semaine précédente">‹</a>
        <b>Semaine du ${fmtCourt(lundi)}</b>
        <a class="round-btn ghost" href="#/devoirs/${addDays(lundi, 7)}" aria-label="Semaine suivante">›</a>
        <span class="no-print">${aide("Rangés par jour où ils sont à faire. Touche un devoir pour le modifier ou le déplacer. Tu peux aussi les saisir depuis le cahier journal.")}</span>
        <span class="grow"></span><span class="colle">${boutonImprimer("devoirs", lundi)}<button class="primary ico-tel" id="proj">${picto("tv")} Afficher au tableau</button></span>
      </div>
      <div class="dv-week">${dates.map((x) => { const st = statutJour(x), n = nb(x); return `<section class="sheet dv-day${x === prochain ? " prochain" : ""}">
        <div class="dv-tete"><h3><span class="pc-seul">Pour le ${fmtJourDv(x).toLowerCase()}</span><span class="tel-seul">${fmtJourDv(x)}</span></h3>${x === prochain ? `<span class="dv-badge">Prochain<span class="pc-seul"> jour de classe</span></span>` : ""}<span class="grow"></span>
          ${n ? `<span class="hint pc-seul">${nbDevoirs(n)}</span><button type="button" class="ghost small no-print" data-dvproj="${x}" title="Afficher au tableau" aria-label="Afficher au tableau les devoirs pour le ${fmtJourDv(x).toLowerCase()}">${picto("tv")}</button>` : ""}</div>
        ${st && !n ? `<p class="hint">${esc(st.nom)}</p>` : devoirsEditeur(x)}</section>`; }).join("")}</div>`;
    $("#proj").onclick = () => projeterDevoirs(prochain >= lundi && prochain <= addDays(lundi, 6) ? prochain : dates.find((x) => nb(x)) ?? prochain);
  };
  brancherDevoirs(app, draw);
  draw();
}
function projeterDevoirs(date) {
  const L = (state.devoirs[date] ?? []).filter((d) => d.texte?.trim());
  const ov = document.createElement("div");
  ov.className = "projo";
  ov.innerHTML = `<div class="projo-in"><h1>${picto("library")} Devoirs pour ${fmtJourDv(date).toLowerCase()}</h1>${L.length ? `<ul class="projo-dv">${L.map((d) => `<li>${d.type || d.discipline || d.niveau || d.support ? `<span class="dv-meta">${dvMeta(d)}</span>` : ""}<span>${esc(d.texte)}</span></li>`).join("")}</ul>` : `<p>Pas de devoirs ! ${picto("party-popper")}</p>`}<button class="round-btn" aria-label="Fermer">${picto("x")}</button></div>`;
  document.body.append(ov);
  ov.querySelector("button").onclick = () => { ov.remove(); document.exitFullscreen?.().catch(() => {}); };
  ov.requestFullscreen?.().catch(() => {});
}

// ---------- SUIVI DE CLASSE (compétences par matière, à partir des évaluations) ----------
// Pour chaque élève et chaque compétence : le dernier résultat saisi dans une évaluation.
function resultatsParCompetence(discipline) {
  const evs = state.evaluations.filter((ev) => (!discipline || ev.discipline === discipline) && ev.items.length).sort((a, b) => (a.date || "").localeCompare(b.date || ""));
  const comps = new Map(); // clé -> { texte, discipline, res: { eleveId: { code, ev } } }
  for (const ev of evs) ev.items.forEach((it, k) => {
    const key = it.compId || "t:" + (it.texte || "").trim().toLowerCase();
    if (!comps.has(key)) comps.set(key, { key, texte: itemText(it), discipline: ev.discipline || "Autre", domaine: domaineItem(it), res: {} });
    for (const el of elevesClasse()) { const v = ev.resultats[el.id]?.[k]; if (v) comps.get(key).res[el.id] = { code: v, ev }; }
  });
  return [...comps.values()];
}
// ---------- CAHIER DE COMPORTEMENT ----------
// Collection « comportement » : [{ id, date, el, signe: "+"|"-", cat, note }]. Données d'élèves : jamais synchronisées.
const CATS_COMPORTEMENT = {
  "+": ["Participation", "Entraide", "Effort", "Autonomie", "Respect des règles", "Travail soigné"],
  "-": ["Bavardage", "Agitation", "Travail non fait", "Oubli de matériel", "Conflit", "Manque de respect"],
};
const compoDu = (date, el) => state.comportement.filter((c) => c.date === date && (!el || c.el === el));
function noterComportement(el, signe, date, apres) {
  const e = state.eleves.find((x) => x.id === el);
  openModal(`<h2>${signe === "+" ? picto("thumbs-up") : picto("thumbs-down")} ${esc(e?.prenom ?? "")}</h2>
    <label>Note (facultatif)<input id="cpNote" placeholder="${signe === "+" ? "ex. a aidé Tom en maths" : "ex. pendant la dictée"}"></label>
    <p class="hint">Touche une catégorie pour enregistrer.</p>
    <div class="cp-cats ${signe === "+" ? "pos" : "neg"}">${CATS_COMPORTEMENT[signe].map((c) => `<button type="button" data-cat="${esc(c)}">${esc(c)}</button>`).join("")}<button type="button" data-cat="">Autre</button></div>
    <div class="actions"><button type="button" class="ghost" data-close>Annuler</button></div>`, (m) => {
    m.querySelectorAll("[data-cat]").forEach((b) => b.onclick = () => {
      state.comportement.push({ id: uid(), date, el, signe, cat: b.dataset.cat, note: $("#cpNote", m).value.trim() });
      save("comportement"); closeModal(true); apres();
    });
  });
}
let vueCompo = "jour";
function viewComportement(dateArg) {
  const today = isoLocal(new Date());
  const date = /^\d{4}-\d{2}-\d{2}$/.test(dateArg || "") ? dateArg : today;
  const go = (d) => { location.hash = `#/comportement/${d}`; };
  if (!elevesClasse().length) { app.innerHTML = vide(ico("sec-eleves"), "Ajoute d'abord tes élèves.", `<a class="primary btn" href="#/classe">Mes élèves</a>`); return; }
  const lundi = lundiDe(date), jours = [0, 1, 2, 3, 4].map((i) => addDays(lundi, i));
  const chip = (c) => `<button class="cp-chip ${c.signe === "+" ? "pos" : "neg"}" data-rmc="${c.id}" title="${esc(c.note || "")} (toucher pour supprimer)">${c.signe === "+" ? picto("thumbs-up") : picto("thumbs-down")} ${esc(c.cat || "Autre")}${c.note ? " ✎" : ""}</button>`;
  const compte = (l) => { const p = l.filter((c) => c.signe === "+").length, n = l.length - p; return `${p ? `<span class="cp-p">+${p}</span>` : ""}${n ? `<span class="cp-n">−${n}</span>` : ""}`; };
  app.innerHTML = `
    <p class="intro no-print">Note en un geste ce qui va bien et ce qui ne va pas. L'historique de chaque élève est dans sa page (onglet Comportement), avec un bilan à imprimer pour les parents.</p>
    <div class="toolbar no-print">
      <div class="seg"><button data-vue="jour" class="${vueCompo === "jour" ? "on" : ""}">Jour</button><button data-vue="semaine" class="${vueCompo === "semaine" ? "on" : ""}">Semaine</button></div>
      <span class="grow"></span>
      <b class="cp-date">${vueCompo === "jour" ? capit(fmtLong(date)) : `Semaine du ${fmtDate(lundi)}`}</b>
      <span class="colle"><button class="ghost small" data-go="${addDays(date, vueCompo === "jour" ? -1 : -7)}" aria-label="Précédent">${picto("chevron-left")}</button>${date !== today ? `<button class="ghost small" data-go="${today}">Aujourd'hui</button>` : ""}<button class="ghost small" data-go="${addDays(date, vueCompo === "jour" ? 1 : 7)}" aria-label="Suivant">${picto("chevron-right")}</button></span>
    </div>
    ${vueCompo === "jour" ? `<div class="cp-grille">${elevesClasse().map((e) => { const l = compoDu(date, e.id); return `
      <div class="cp-carte"><div class="cp-tete"><a href="#/classe/${e.id}/comportement">${esc(e.prenom)}</a><span>${compte(l)}</span></div>
        <div class="cp-btns colle"><button class="cp-plus" data-note="${e.id}:+" aria-label="Positif">${picto("thumbs-up")}</button><button class="cp-moins" data-note="${e.id}:-" aria-label="À améliorer">${picto("thumbs-down")}</button></div>
        ${l.length ? `<div class="cp-chips">${l.map(chip).join("")}</div>` : ""}</div>`; }).join("")}</div>`
    : `<div class="suivi-wrap"><table class="suivi cp-sem"><thead><tr><th>Élève</th>${jours.map((j) => `<th><button class="ghost small" data-jour="${j}">${esc(capit(new Date(j + "T12:00").toLocaleDateString("fr-FR", { weekday: "short", day: "numeric" })))}</button></th>`).join("")}<th>Semaine</th></tr></thead>
      <tbody>${elevesClasse().map((e) => `<tr><th><a href="#/classe/${e.id}/comportement">${esc(e.prenom)}</a></th>${jours.map((j) => `<td>${compte(compoDu(j, e.id))}</td>`).join("")}<td class="suivi-tot">${compte(state.comportement.filter((c) => c.el === e.id && c.date >= lundi && c.date <= addDays(lundi, 6)))}</td></tr>`).join("")}</tbody></table></div>`}`;
  app.onclick = (ev) => {
    const t = ev.target.closest("button"); if (!t) return;
    if (t.dataset.vue) { vueCompo = t.dataset.vue; viewComportement(date); }
    else if (t.dataset.go) go(t.dataset.go);
    else if (t.dataset.jour) { vueCompo = "jour"; go(t.dataset.jour); }
    else if (t.dataset.note) { const [el, s] = t.dataset.note.split(":"); noterComportement(el, s, date, () => viewComportement(date)); }
    else if (t.dataset.rmc) { const c = state.comportement.find((x) => x.id === t.dataset.rmc); if (c && confirm(`Supprimer « ${c.cat || "Autre"} »${c.note ? ` (${c.note})` : ""} ?`)) { state.comportement = state.comportement.filter((x) => x !== c); save("comportement"); viewComportement(date); } }
  };
}
// Onglet Comportement de la page élève + bilan imprimable pour les parents
let periodeCompo = "mois";
function viewComportementEleve(el, onglets) {
  const { l, pos, neg, np, lib: libPeriode } = comportementPeriode(el, periodeCompo);
  app.innerHTML = `
    <div class="toolbar no-print"><a class="pill ico-tel" href="#/classe">${picto("arrow-left")} Mes élèves</a>${onglets}${boutonImprimer("comportement", el.id, "Bilan pour les parents")}</div>
    <div class="sheet cp-eleve">
      <h2>${esc(el.prenom)} <span class="hint">· comportement ${libPeriode}</span></h2>
      <div class="seg no-print">${PERIODES_COMPO.map(([k, n]) => `<button data-per="${k}" class="${periodeCompo === k ? "on" : ""}">${n}</button>`).join("")}</div>
      ${l.length ? `
      <div class="stats"><div><b class="cp-p">${np}</b><span>point(s) positif(s)</span></div><div><b class="cp-n">${l.length - np}</b><span>point(s) à améliorer</span></div></div>
      <div class="grid2"><div><h3>${picto("thumbs-up")} Points positifs</h3>${pos.length ? `<ul class="cp-cat-l">${pos.map(([c, n]) => `<li>${esc(c)} <b>× ${n}</b></li>`).join("")}</ul>` : `<p class="hint">—</p>`}</div>
        <div><h3>${picto("thumbs-down")} À améliorer</h3>${neg.length ? `<ul class="cp-cat-l">${neg.map(([c, n]) => `<li>${esc(c)} <b>× ${n}</b></li>`).join("")}</ul>` : `<p class="hint">—</p>`}</div></div>
      <div><h3>Détail</h3><ul class="cp-hist">${l.map((c) => `<li><span class="hint">${fmtDate(c.date)}</span> ${c.signe === "+" ? picto("thumbs-up") : picto("thumbs-down")} <b>${esc(c.cat || "Autre")}</b>${c.note ? ` — ${esc(c.note)}` : ""}</li>`).join("")}</ul></div>`
      : `<p class="hint">Rien de noté ${libPeriode}. On note depuis <a href="#/comportement">Mes élèves › Comportement</a>.</p>`}
    </div>`;
  app.onclick = (e) => { const t = e.target.closest("[data-per]"); if (t) { periodeCompo = t.dataset.per; viewComportementEleve(el, onglets); } };
}
const anneeScolaireDebut = (d) => { const y = +d.slice(0, 4), m = +d.slice(5, 7); return `${m >= 9 ? y : y - 1}-09-01`; };

// ---------- APC (activités pédagogiques complémentaires) ----------
// Collection « apc » : contient des identifiants d'élèves, donc jamais synchronisée (comme eleves).
// Supports : liens, ou fichiers rangés dans « Mes ressources » (dossier APC) et référencés par id.
const minutesTxt = (min) => { const h = Math.floor(min / 60), m = min % 60; return h ? `${h} h${m ? " " + String(m).padStart(2, "0") : ""}` : `${m} min`; };
function newApc() {
  const a = { id: uid(), date: isoLocal(new Date()), duree: 30, eleves: [], objectif: "", compIds: [], competence: "", supports: [], bilan: "" };
  state.apc.unshift(a); save("apc"); return a;
}
function viewApcList() {
  const liste = [...state.apc].sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  const total = liste.reduce((t, a) => t + (+a.duree || 0), 0);
  const nom = (id) => state.eleves.find((e) => e.id === id)?.prenom;
  app.innerHTML = `
    <p class="intro no-print">Note chaque séance d'APC : le jour, les élèves présents, l'objectif, la compétence travaillée et les supports utilisés.</p>
    <div class="toolbar no-print"><span class="colle plein-tel"><button class="primary" id="add">+ Nouvelle séance</button>${state.evaluations.some((e) => e.items.length) ? `<button class="primary" id="gbOuvrir">${picto("sparkles")} <span class="pc-seul">Proposer des groupes</span><span class="tel-seul">Groupes</span> de besoin</button>` : ""}</span><span class="grow"></span><span class="hint">${liste.length} séance(s) · ${minutesTxt(total)} au total</span>${liste.length ? boutonImprimer("apcListe") : ""}</div>
    <div class="list">${liste.map((a) => `
      <a class="item" href="#/apc/${a.id}"><strong>${a.date ? capit(fmtLong(a.date)) : "Date à préciser"} <span class="hint">· ${minutesTxt(+a.duree || 0)}</span></strong>
      <span>${esc(a.objectif || "Objectif à préciser")}</span>
      <span class="hint">${a.eleves.map(nom).filter(Boolean).map(esc).join(", ") || "Aucun élève"}${a.supports.length ? ` · ${picto("paperclip")} ${a.supports.length} support(s)` : ""}</span></a>`).join("") || `<div class="empty"><span>${ico("apc")}</span><p>Aucune séance d'APC pour l'instant.</p></div>`}</div>`;
  $("#add").onclick = () => { location.hash = `#/apc/${newApc().id}`; };
  $("#gbOuvrir")?.addEventListener("click", () => groupesBesoin());
}
function viewApc(id) {
  const a = state.apc.find((x) => x.id === id);
  if (!a) return notFound();
  setTitle("Séance d'APC");
  const urls = [];
  const draw = async () => {
    const fichiers = await Promise.all(a.supports.filter((s) => s.type === "fichier").map((s) => res.lire(s.resId).catch(() => null)));
    const parId = Object.fromEntries(fichiers.filter(Boolean).map((f) => [f.id, f]));
    urls.splice(0).forEach((u) => URL.revokeObjectURL(u));
    const support = (s, i) => {
      if (s.type === "lien") return `<li class="apc-sup"><span class="rs-ico">${picto("link")}</span><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.titre || s.url)}</a><button class="ghost small no-print" data-rms="${i}" aria-label="Retirer">×</button></li>`;
      const f = parId[s.resId];
      if (!f) return `<li class="apc-sup"><span class="rs-ico">${picto("triangle-alert")}</span><span>${esc(s.nom)} <span class="hint">(fichier supprimé de Mes documents)</span></span><button class="ghost small no-print" data-rms="${i}" aria-label="Retirer">×</button></li>`;
      const g = res.genre(f); let vig = `<span class="rs-ico">${res.ICONES[g]}</span>`;
      if (g === "image") { const u = URL.createObjectURL(f.blob); urls.push(u); vig = `<img src="${u}" alt="">`; }
      return `<li class="apc-sup"><a class="apc-vig" href="#/ressources/${f.id}">${vig}</a><a href="#/ressources/${f.id}">${esc(f.nom)}</a><button class="ghost small no-print" data-rms="${i}" aria-label="Retirer">×</button></li>`;
    };
    app.innerHTML = `
      <div class="toolbar no-print"><a href="#/apc" class="ghost btn ico-tel">${picto("arrow-left")} Séances d'APC</a><span class="grow"></span>${boutonImprimer("apc", a.id)}<button class="danger" id="del" title="Supprimer" aria-label="Supprimer">${picto("trash-2")}<span class="pc-seul"> Supprimer</span></button></div>
      <div class="sheet apc" id="apcDrop">
        <h2>APC <span class="hint">${a.date ? capit(fmtLong(a.date)) : ""}</span></h2>
        ${a.source ? (() => { const ev = state.evaluations.find((x) => x.id === a.source); return ev ? `<p class="hint no-print">${picto("users")} Groupe proposé d'après l'évaluation <a href="#/evaluations/${ev.id}">« ${esc(ev.titre)} »</a>.</p>` : ""; })() : ""}
        <div class="grid2"><label>Date<input type="date" name="date" value="${esc(a.date)}"></label>
          <label>Durée (minutes)<input type="number" name="duree" min="5" step="5" value="${esc(a.duree)}"></label></div>
        <div class="label-row"><span>Élèves présents (${a.eleves.length})</span></div>
        ${elevesClasse().length ? `<div class="apc-eleves">${elevesClasse().map((e) => `<button type="button" data-el="${e.id}" class="${a.eleves.includes(e.id) ? "on" : ""}">${esc(e.prenom)}</button>`).join("")}</div>` : `<p class="hint">Ajoute d'abord tes élèves dans <a href="#/classe">Mes élèves</a>.</p>`}
        <label>Objectif de la séance<input name="objectif" value="${esc(a.objectif)}" placeholder="ex. Lire plus vite les mots fréquents"></label>
        <div class="label-row"><span>Compétences travaillées</span><button type="button" class="ghost small no-print" id="addc">+ Depuis les programmes</button></div>
        ${a.compIds.length ? `<ul class="apc-comp">${a.compIds.map((c) => `<li>${esc(compById[c]?.texte ?? "(compétence inconnue)")} <button class="ghost small no-print" data-rmc="${c}" aria-label="Retirer">×</button></li>`).join("")}</ul>` : ""}
        <input name="competence" value="${esc(a.competence)}" placeholder="Ou écris-la toi-même">
        <div class="label-row"><span>Supports utilisés</span>
          <span class="no-print"><label class="btn ghost small">＋ Fichier ou image<input type="file" id="apcFile" multiple hidden></label><button type="button" class="ghost small" id="addRes">Depuis Mes documents</button><button type="button" class="ghost small" id="addLien">＋ Lien</button></span></div>
        ${a.supports.length ? `<ul class="apc-sups">${a.supports.map(support).join("")}</ul>` : `<p class="hint no-print">Aucun support.${aide("Tu peux aussi glisser des fichiers ou des images sur cette page. Ils sont rangés dans Mes documents (dossier APC), sur cet appareil.")}</p>`}
        <label>Comment ça s'est passé (facultatif)<textarea name="bilan" rows="3">${esc(a.bilan)}</textarea></label>
      </div>`;
  };
  draw();
  const ajouterFichiers = async (files) => {
    for (const file of files) {
      try { const f = { id: uid(), nom: file.name, type: file.type, taille: file.size, dossier: "APC", ajoute: new Date().toISOString(), blob: file }; await res.enregistrer(f); a.supports.push({ type: "fichier", resId: f.id, nom: f.nom }); }
      catch (e) { alert(`« ${file.name} » n'a pas pu être enregistré (${/quota/i.test(e?.name + e?.message) ? "plus assez de place sur l'appareil" : e?.message || e}).`); }
    }
    save("apc"); draw();
  };
  app.oninput = (e) => { const t = e.target; if (t.name && t.name in a) { a[t.name] = t.name === "duree" ? Math.max(0, +t.value || 0) : t.value; save("apc"); } };
  app.onchange = (e) => { if (e.target.id === "apcFile") ajouterFichiers([...e.target.files]); else if (e.target.name === "date") draw(); };
  app.ondragover = (e) => { if ([...(e.dataTransfer?.types || [])].includes("Files")) { e.preventDefault(); $("#apcDrop")?.classList.add("survol"); } };
  app.ondragleave = (e) => { if (!app.contains(e.relatedTarget)) $("#apcDrop")?.classList.remove("survol"); };
  app.ondrop = (e) => { if (!e.dataTransfer?.files?.length) return; e.preventDefault(); $("#apcDrop")?.classList.remove("survol"); ajouterFichiers([...e.dataTransfer.files]); };
  app.onclick = async (e) => {
    const t = e.target.closest("button"); if (!t) return;
    if (t.dataset.el) { const i = t.dataset.el; a.eleves = a.eleves.includes(i) ? a.eleves.filter((x) => x !== i) : [...a.eleves, i]; save("apc"); draw(); }
    else if (t.id === "addc") pickCompetences(a.compIds, (ids) => { a.compIds = ids; save("apc"); draw(); });
    else if (t.dataset.rmc) { a.compIds = a.compIds.filter((x) => x !== t.dataset.rmc); save("apc"); draw(); }
    else if (t.dataset.rms) { a.supports.splice(+t.dataset.rms, 1); save("apc"); draw(); }
    else if (t.id === "addLien") openModal(`<h2>Ajouter un lien</h2><form id="fl"><label>Adresse<input name="url" required placeholder="https://… ou monsite.fr"></label><label>Titre (facultatif)<input name="titre"></label>
        <div class="actions"><button type="button" class="ghost" data-close>Annuler</button><button class="primary">Ajouter</button></div></form>`, (m) => {
      $("#fl", m).onsubmit = (ev) => { ev.preventDefault(); const d = formData(ev.target); if (!/^https?:\/\//i.test(d.url)) d.url = "https://" + d.url; a.supports.push({ type: "lien", ...d }); save("apc"); closeModal(true); draw(); };
    });
    else if (t.id === "addRes") {
      const liste = await res.lister().catch(() => []);
      const deja = new Set(a.supports.map((s) => s.resId));
      openModal(`<h2>Choisir dans Mes documents</h2>${liste.length ? `<div class="comp-list">${liste.map((f) => `<label class="comp"><input type="checkbox" value="${f.id}" ${deja.has(f.id) ? "checked disabled" : ""}> ${res.ICONES[res.genre(f)]} ${esc(f.nom)} <span class="hint">${esc(f.dossier || "")}</span></label>`).join("")}</div>` : `<p class="hint">Mes documents est vide.</p>`}
        <div class="actions"><button type="button" class="ghost" data-close>Annuler</button><button class="primary" id="rok">Ajouter</button></div>`, (m) => {
        $("#rok", m).onclick = () => { for (const c of m.querySelectorAll("input:checked:not(:disabled)")) { const f = liste.find((x) => x.id === c.value); a.supports.push({ type: "fichier", resId: f.id, nom: f.nom }); } save("apc"); closeModal(true); draw(); };
      });
    }
    else if (t.id === "del" && confirm("Supprimer cette séance d'APC ? (Les fichiers restent dans Mes documents.)")) { state.apc = state.apc.filter((x) => x.id !== id); save("apc"); location.hash = "#/apc"; }
  };
  toolCleanup = () => urls.forEach((u) => URL.revokeObjectURL(u));
}
// Pour la page d'un élève
function apcEleve(id) {
  const l = state.apc.filter((a) => a.eleves.includes(id)).sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  if (!l.length) return "";
  return `<h3>APC <span class="hint">${l.length} séance(s) · ${minutesTxt(l.reduce((t, a) => t + (+a.duree || 0), 0))}</span></h3>
    <ul class="apc-el">${l.map((a) => `<li><a href="#/apc/${a.id}">${a.date ? fmtDate(a.date) : "—"}</a> ${esc(a.objectif || "")}${a.compIds.length || a.competence ? ` <span class="hint">· ${[...a.compIds.map((c) => compById[c]?.texte ?? ""), a.competence].filter(Boolean).map(esc).join(" ; ")}</span>` : ""}</li>`).join("")}</ul>`;
}

// ---------- GROUPES DE BESOIN (APC) ----------
// js/besoins.js calcule, localement, les groupes d'élèves « non atteint » (et « partiellement atteint ») par
// compétence. La prof ajuste chaque groupe, puis un clic crée la séance d'APC préremplie.
// Source : une évaluation ({ ev }) ou le dernier résultat de chaque compétence de la classe ({}).
const optsBesoins = { tailleMax: 6, avecPA: true, disc: "" };
function compsBesoins(ev, disc) {
  const els = elevesClasse();
  if (ev) return ev.items.map((it, k) => ({
    key: (it.compId || "t:" + (it.texte || "").trim().toLowerCase()) + "@" + k, compId: it.compId || null, texte: itemText(it),
    discipline: ev.discipline || "Autre", date: ev.date || "",
    res: Object.fromEntries(els.map((el) => [el.id, ev.resultats[el.id]?.[k]]).filter((x) => x[1])),
  }));
  return resultatsParCompetence(disc || null).map((c) => ({
    key: c.key, compId: c.key.startsWith("t:") ? null : c.key, texte: c.texte, discipline: c.discipline,
    date: Object.values(c.res).reduce((m, r) => ((r.ev.date || "") > m ? r.ev.date : m), ""),
    res: Object.fromEntries(Object.entries(c.res).map(([id, r]) => [id, r.code])),
  }));
}
// Nombre d'élèves de la classe qui ont au moins un NA ou PA dans l'évaluation (pour le bandeau).
const nbEnBesoin = (ev) => elevesClasse().filter((el) => Object.values(ev.resultats[el.id] ?? {}).some((v) => v === "NA" || v === "PA")).length;
function groupesBesoin(ev = null) {
  const o = optsBesoins;
  const prenom = (id) => state.eleves.find((e) => e.id === id)?.prenom ?? "";
  const choix = new Map(), crees = new Map(); // id du groupe -> Set d'élèves ajusté ; -> id de la séance créée
  let groupes = [], comps = [];
  const discs = ev ? [] : disciplinesSuivi();
  if (o.disc && !discs.includes(o.disc)) o.disc = "";
  const calculer = () => { comps = compsBesoins(ev, o.disc); groupes = proposerGroupes(comps, elevesClasse(), o); choix.clear(); };
  const membres = (g) => choix.get(g.id) ?? new Set(g.eleves.map((e) => e.id));
  const carte = (g) => {
    const m = membres(g), codes = Object.fromEntries(g.eleves.map((e) => [e.id, e.code]));
    const extra = [...m].filter((id) => !(id in codes));
    const deja = dejaEnApc(state.apc.filter((a) => a.id !== crees.get(g.id)), g.comps, comps.find((c) => c.key === g.comps[0].key)?.date || "");
    const autres = elevesClasse().filter((e) => !m.has(e.id) && !(e.id in codes));
    const chip = (id, code) => `<button type="button" class="gb-el ${m.has(id) ? "on" : ""}" data-gel="${id}" aria-pressed="${m.has(id)}"${deja[id] !== undefined ? ` title="Déjà en APC sur cette compétence${deja[id] ? " le " + esc(fmtDate(deja[id])) : ""}"` : ""}>
      ${code ? `<span class="res r-${code}">${code}</span>` : `<span class="gb-ajout">${picto("plus")}</span>`}${esc(prenom(id))}${deja[id] !== undefined ? `<span class="gb-deja">déjà en APC</span>` : ""}</button>`;
    const fait = crees.get(g.id);
    return `<article class="gb-carte${fait ? " fait" : ""}" data-g="${esc(g.id)}">
      <div class="gb-tete"><span class="gb-disc">${esc(g.discipline)}</span>${g.parts > 1 ? `<span class="gb-part">Groupe ${g.part} sur ${g.parts}</span>` : ""}<span class="grow"></span><b class="gb-n">${m.size} élève${m.size > 1 ? "s" : ""}</b></div>
      <ul class="gb-comps">${g.comps.map((c) => `<li>${esc(c.texte)}</li>`).join("")}</ul>
      ${g.classeEntiere ? `<p class="gb-note">${picto("info")} Plus de la moitié de la classe : à reprendre plutôt en classe entière.</p>` : ""}
      <div class="gb-els">${g.eleves.map((e) => chip(e.id, e.code)).join("")}${extra.map((id) => chip(id, "")).join("")}</div>
      <div class="gb-pied">${autres.length && !fait ? `<select data-gadd aria-label="Ajouter un élève"><option value="">+ Ajouter un élève</option>${autres.map((e) => `<option value="${e.id}">${esc(e.prenom)}</option>`).join("")}</select>` : ""}<span class="grow"></span>
        ${fait ? `<span class="gb-ok">${picto("circle-check")} Séance créée</span><a class="btn ghost small" href="#/apc/${fait}" data-close>Ouvrir</a>`
        : `<button type="button" class="primary small" data-gcree ${m.size ? "" : "disabled"}>${picto("plus")} Créer la séance d'APC</button>`}</div>
    </article>`;
  };
  const corps = () => {
    const els = elevesClasse();
    if (!els.length) return `<p class="hint">Ajoute d'abord tes élèves dans <a href="#/classe" data-close>Mes élèves</a>.</p>`;
    if (!groupes.length) return `<p class="ae-etat ok">${picto("circle-check")} Aucun élève ${o.avecPA ? "en « non atteint » ou « partiellement atteint »" : "en « non atteint »"}${ev ? " dans cette évaluation" : ""}. Pas de groupe à proposer.</p>`;
    const restants = groupes.filter((g) => !crees.has(g.id) && membres(g).size).length;
    return `<div class="gb-liste">${groupes.map(carte).join("")}</div>
      <div class="actions"><button type="button" class="ghost" data-close>Fermer</button>${restants > 1 ? `<button type="button" class="primary" id="gbTout">${picto("sparkles")} Créer les ${restants} séances</button>` : ""}</div>`;
  };
  const dureeHab = () => +[...state.apc].sort((a, b) => (b.date || "").localeCompare(a.date || "")).find((a) => +a.duree)?.duree || 30;
  const creer = (g) => {
    const m = membres(g); if (!m.size) return null;
    const ids = g.comps.map((c) => c.compId).filter(Boolean), libres = g.comps.filter((c) => !c.compId).map((c) => c.texte);
    const a = { id: uid(), date: isoLocal(new Date()), duree: dureeHab(), eleves: elevesClasse().map((e) => e.id).filter((id) => m.has(id)),
      objectif: ev ? `Reprendre ce qui n'est pas atteint à l'évaluation « ${ev.titre} »` : `Reprendre ce qui n'est pas atteint en ${g.discipline}`,
      compIds: [...new Set(ids)], competence: libres.join(" ; "), supports: [], bilan: "", ...(ev ? { source: ev.id } : {}) };
    state.apc.unshift(a); crees.set(g.id, a.id); return a;
  };
  openModal(`<h2>${picto("sparkles")} Groupes de besoin</h2>
    <p class="hint">${ev ? `D'après « ${esc(ev.titre)} »` : "D'après le dernier résultat de chaque élève pour chaque compétence"}${classes().length > 1 ? `, ${esc(classeActive().nom)}` : ""}. Touche un prénom pour le retirer ou le remettre, puis crée la séance d'APC.</p>
    <div class="gb-opts">
      ${discs.length > 1 ? `<div class="seg wrap" id="gbDisc"><button type="button" data-disc="" class="${!o.disc ? "on" : ""}">Toutes les matières</button>${discs.map((d) => `<button type="button" data-disc="${esc(d)}" class="${o.disc === d ? "on" : ""}">${esc(d)}</button>`).join("")}</div>` : ""}
      <div class="gb-opt"><span class="hint">Élèves</span><div class="seg" id="gbPA"><button type="button" data-pa="0" class="${!o.avecPA ? "on" : ""}">NA seulement</button><button type="button" data-pa="1" class="${o.avecPA ? "on" : ""}">NA et PA</button></div></div>
      <div class="gb-opt"><span class="hint">Au plus</span><div class="seg" id="gbTaille">${[4, 5, 6, 8].map((n) => `<button type="button" data-t="${n}" class="${o.tailleMax === n ? "on" : ""}">${n}</button>`).join("")}</div><span class="hint">par groupe</span></div>
    </div>
    <div id="gbCorps"></div>`, (box) => {
    box.classList.add("modal-large");
    const dessiner = (effet) => { $("#gbCorps", box).innerHTML = corps(); if (effet) vague($$(".gb-carte", box), "entre"); };
    calculer(); dessiner(true);
    box.onclick = (e) => {
      const t = e.target.closest("button"); if (!t) return;
      const carteEl = t.closest("[data-g]"), g = carteEl && groupes.find((x) => x.id === carteEl.dataset.g);
      if (t.dataset.disc != null) { o.disc = t.dataset.disc; $$("#gbDisc button", box).forEach((b) => b.classList.toggle("on", b === t)); calculer(); dessiner(true); }
      else if (t.dataset.pa != null) { o.avecPA = t.dataset.pa === "1"; $$("#gbPA button", box).forEach((b) => b.classList.toggle("on", b === t)); calculer(); dessiner(true); }
      else if (t.dataset.t) { o.tailleMax = +t.dataset.t; $$("#gbTaille button", box).forEach((b) => b.classList.toggle("on", b === t)); calculer(); dessiner(true); }
      else if (t.dataset.gel && g && !crees.has(g.id)) {
        const m = new Set(membres(g)); m.has(t.dataset.gel) ? m.delete(t.dataset.gel) : m.add(t.dataset.gel);
        choix.set(g.id, m); dessiner(); FX.bosse($(`[data-g="${CSS.escape(g.id)}"] [data-gel="${t.dataset.gel}"]`, box) || t);
      }
      else if (t.hasAttribute("data-gcree") && g) {
        if (!creer(g)) return; save("apc"); dessiner();
        const c = $(`[data-g="${CSS.escape(g.id)}"]`, box); if (c) FX.juste(c);
      }
      else if (t.id === "gbTout") {
        const faits = groupes.filter((x) => !crees.has(x.id)).map(creer).filter(Boolean);
        if (!faits.length) return; save("apc"); dessiner(); fete();
      }
    };
    box.onchange = (e) => {
      const s = e.target.closest("[data-gadd]"); if (!s || !s.value) return;
      const g = groupes.find((x) => x.id === s.closest("[data-g]").dataset.g); if (!g) return;
      const m = new Set(membres(g)); m.add(s.value); choix.set(g.id, m); dessiner();
    };
  }, () => { if (location.hash.startsWith("#/apc") && !location.hash.startsWith("#/apc/")) viewApcList(); });
}

// Carte de la classe : une ligne par élève, une colonne par domaine, % d'atteint ou dépassé.
function carteDomaines(disc) {
  const doms = statsDomaines()[disc] ?? {};
  const cols = Object.keys(doms).sort((a, b) => a.localeCompare(b, "fr"));
  const cell = (c, lien) => { if (!c || !nb4(c)) return `<td class="hm-v"></td>`; const p = pctAcquis(c);
    return `<td class="hm-v" style="background:${teinte(p)}" title="${CODES.slice(1).map((x) => `${x.code} ${c[x.code]}`).join(" · ")}">${lien ? `<a href="${lien}">` : ""}<b>${p} %</b><small>${c.A + c.D}/${nb4(c)}</small>${lien ? "</a>" : ""}</td>`; };
  const rows = elevesClasse().map((el) => { const cs = cols.map((k) => doms[k][el.id]); const tot = somme4(cs.filter(Boolean));
    return { el, cs, tot }; }).filter((r) => nb4(r.tot));
  if (!rows.length) return "";
  const clCols = cols.map((k) => somme4(Object.values(doms[k])));
  return `<h3 class="suivi-h">Où en est chaque élève ? <span class="hint">${esc(disc)}, par domaine</span></h3>
    <div class="suivi-wrap"><table class="heatmap"><thead><tr><th>Élève</th>${cols.map((k) => `<th>${esc(k)}</th>`).join("")}${cols.length > 1 ? "<th>Ensemble</th>" : ""}</tr></thead>
    <tbody>${rows.map(({ el, cs, tot }) => `<tr><th><a href="#/classe/${el.id}">${esc(el.prenom)}</a></th>${cs.map((c) => cell(c, `#/classe/${el.id}`)).join("")}${cols.length > 1 ? cell(tot) : ""}</tr>`).join("")}</tbody>
    <tfoot><tr><th>Classe</th>${clCols.map((c) => cell(c)).join("")}${cols.length > 1 ? cell(somme4(clCols)) : ""}</tr></tfoot></table></div>
    <p class="hint">Compétences atteintes ou dépassées, du rouge au vert.${aide("Pourcentage de compétences atteintes ou dépassées, d'après le dernier résultat de chaque compétence. Touche un prénom pour voir ses graphiques.")}</p>`;
}
const disciplinesSuivi = () => [...new Set(state.evaluations.filter((e) => e.items.length).map((e) => e.discipline || "Autre"))];
// Impression des résultats de la classe : carte par domaine, détail par compétence, intitulés.
function imprimerSuivi(disc) {
  const discs = disciplinesSuivi();
  if (!discs.length) return alert("Aucun résultat à imprimer pour l'instant.");
  const d0 = discs.includes(disc) ? disc : discs[0];
  imprimerDocument({
    kind: "suivi", titre: "Imprimer les résultats de la classe", doc: "Résultats de la classe",
    sous: [nomClasseImp(), anneeScolaire()].filter(Boolean).join(" · "),
    defauts: { o: "paysage", carte: true, detail: true, intitules: true },
    force: { disc: d0 },
    champs: [
      discs.length > 1 && { t: "seg", k: "disc", label: "Matière", options: discs.map((x) => [x, esc(x)]) },
      { t: "bascules", label: "Afficher", items: [["carte", "Où en est chaque élève (par domaine)"], ["detail", "Détail par compétence"], ["intitules", "Intitulés des compétences"]] },
    ],
    blocs: (c) => {
      const eleves = elevesClasse(), comps = resultatsParCompetence(c.disc);
      if (!eleves.length || !comps.length) return [`<p class="ep-vide">Aucun résultat en ${esc(c.disc)}.</p>`];
      const out = [];
      if (c.carte) {
        const doms = statsDomaines()[c.disc] ?? {}, cols = Object.keys(doms).sort((a, b) => a.localeCompare(b, "fr"));
        const cell = (x) => { if (!x || !nb4(x)) return "<td></td>"; const p = pctAcquis(x); return `<td class="ep-hm" style="--h:${teinte(p)}"><b>${p} %</b> <small>${x.A + x.D}/${nb4(x)}</small></td>`; };
        const rows = eleves.map((el) => { const cs = cols.map((k) => doms[k][el.id]); return { el, cs, tot: somme4(cs.filter(Boolean)) }; }).filter((r) => nb4(r.tot));
        const cl = cols.map((k) => somme4(Object.values(doms[k])));
        const tout = cols.length > 1;
        if (rows.length) out.push(epSection(`Où en est chaque élève ? <small>${esc(c.disc)}, pourcentage de compétences atteintes ou dépassées, par domaine</small>`,
          `<table class="ep-tab ep-centre"><thead><tr><th>Élève</th>${cols.map((k) => `<th>${esc(k)}</th>`).join("")}${tout ? "<th>Ensemble</th>" : ""}</tr></thead>
          <tbody>${rows.map(({ el, cs, tot }) => `<tr><th>${esc(el.prenom)}</th>${cs.map(cell).join("")}${tout ? cell(tot) : ""}</tr>`).join("")}</tbody>
          <tfoot><tr><th>Classe</th>${cl.map(cell).join("")}${tout ? cell(somme4(cl)) : ""}</tr></tfoot></table>`));
      }
      if (c.detail) out.push(epSection(`Détail par compétence <small>${esc(c.disc)}, dernier résultat de chaque élève</small>`,
        `<table class="ep-tab ep-centre"><thead><tr><th>Élève</th>${comps.map((x, i) => `<th>${i + 1}</th>`).join("")}<th>Acquis</th></tr></thead>
        <tbody>${eleves.map((el) => { const v = comps.map((x) => x.res[el.id]); const n = v.filter(Boolean).length, ok = v.filter((r) => r && ACQUIS(r.code)).length;
          return `<tr><th>${esc(el.prenom)}</th>${v.map((r) => `<td>${r ? epCode(r.code) : ""}</td>`).join("")}<td><b>${n ? `${ok}/${n}` : ""}</b></td></tr>`; }).join("")}</tbody></table>${epLegendeCodes()}`));
      if (c.intitules && (c.detail || !c.carte)) out.push(epSection("Compétences", `<ol class="ep-coupe ep-liste">${comps.map((x) => `<li>${esc(x.texte)}</li>`).join("")}</ol>`));
      return out.length ? out : [`<p class="ep-vide">Choisis au moins un élément à afficher.</p>`];
    },
  });
}
function viewSuivi(disc) {
  const discs = disciplinesSuivi();
  const d = disc ? decodeURIComponent(disc) : discs[0] ?? "";
  const comps = d ? resultatsParCompetence(d) : [];
  app.innerHTML = `
    <p class="intro no-print">Le dernier résultat de chaque élève pour chaque compétence évaluée. Pour ajouter des résultats, crée une évaluation (elle peut porter sur n'importe quelle matière) et remplis sa grille.</p>
    <div class="toolbar no-print">${discs.length ? `<div class="seg wrap">${discs.map((x) => `<a class="${x === d ? "on" : ""} seg-link" href="#/suivi/${encodeURIComponent(x)}">${esc(x)}</a>`).join("")}</div>` : ""}<span class="grow"></span><a class="primary btn" href="#/evaluations/new">+ Évaluation</a>${discs.length ? boutonImprimer("suivi", d) : ""}</div>
    ${comps.length && elevesClasse().length ? carteDomaines(d) : ""}
    ${comps.length && elevesClasse().length ? `<h3 class="suivi-h">Détail par compétence</h3><div class="suivi-wrap"><table class="suivi"><thead><tr><th>Élève</th>${comps.map((c, i) => `<th title="${esc(c.texte)}"><span>${i + 1}</span></th>`).join("")}<th>Acquis</th></tr></thead>
      <tbody>${elevesClasse().map((el) => { const vals = comps.map((c) => c.res[el.id]); const ok = vals.filter((v) => v && (v.code === "A" || v.code === "D")).length, n = vals.filter(Boolean).length;
        return `<tr><th><a href="#/classe/${el.id}">${esc(el.prenom)}</a></th>${vals.map((v) => `<td>${v ? `<a class="res r-${v.code}" href="#/evaluations/${v.ev.id}" title="${esc(v.ev.titre)}">${v.code}</a>` : ""}</td>`).join("")}<td class="suivi-tot">${n ? `${ok}/${n}` : ""}</td></tr>`; }).join("")}</tbody></table></div>
      <ol class="suivi-legend">${comps.map((c) => `<li>${esc(c.texte)}</li>`).join("")}</ol>
      <p class="hint">${CODES.slice(1).map((c) => `<span class="legend-dot r-${c.code}"></span> ${c.code} : ${c.label}`).join(" &nbsp; ")}. « Acquis » = atteint ou dépassé.</p>` : d ? `<p class="hint">Aucun résultat saisi en ${esc(d)}.</p>` : vide(ico("resultats"), "Les résultats apparaissent ici dès qu'une évaluation a des résultats saisis.")}`;
}

// ---------- AIDE : INSTALLER ET PROJETER ----------
function viewAide() {
  if (!state.reglages._aideVue) { state.reglages._aideVue = true; save("reglages"); }
  const standalone = estInstallee();
  app.innerHTML = `<div class="sheet aide-page">
    <h2>${picto("monitor-smartphone")} Installer BagaSchool</h2>
    ${standalone ? `<p class="ok-box">${picto("circle-check")} BagaSchool est installée sur cet appareil.</p>` : `<div class="ok-box aide-ici"><h3>Sur cet appareil</h3>${contenuInstallation()}</div>`}
    <div class="aide-grid">
      <div><h3>${picto("laptop")} Ordinateur (Chrome ou Edge)</h3><ol><li>Ouvre <b>${esc(location.origin + location.pathname)}</b></li><li>Clique sur l'icône <b>Installer</b> à droite de la barre d'adresse (un écran avec une flèche), ou menu <b>⋮</b> > <b>Installer BagaSchool</b>.</li><li>BagaSchool s'ouvre dans sa propre fenêtre et a son icône sur le bureau.</li></ol></div>
      <div><h3>${picto("smartphone")} iPhone / iPad</h3><ol><li>Ouvre le lien dans <b>Safari</b>.</li><li>Touche <b>Partager</b> (carré avec une flèche vers le haut).</li><li>Touche <b>Sur l'écran d'accueil</b>, puis <b>Ajouter</b>.</li></ol></div>
      <div><h3>${picto("bot")} Android</h3><ol><li>Ouvre le lien dans <b>Chrome</b>.</li><li>Menu <b>⋮</b> > <b>Installer l'application</b> (ou <b>Ajouter à l'écran d'accueil</b>).</li></ol></div>
    </div>
    <h2>${picto("tv")} Projeter au tableau</h2>
    <p>C'est <b>l'ordinateur branché au vidéoprojecteur (ou au TBI)</b> qui affiche BagaSchool. Le téléphone ne projette pas lui-même : il peut seulement servir de télécommande.</p>
    <ol class="aide-steps">
      <li><b>Branche</b> le câble du vidéoprojecteur (HDMI) sur l'ordinateur et allume le vidéoprojecteur.</li>
      <li><b>Affiche le même écran au tableau</b> : sous Windows, appuie sur les touches <kbd>⊞ Windows</kbd> + <kbd>P</kbd> et choisis <b>Dupliquer</b>. Sur Mac : menu  > Réglages Système > Écrans > <b>Recopie vidéo</b>.</li>
      <li>Ouvre BagaSchool, va dans <b>Au tableau</b> et choisis un outil.</li>
      <li>Clique sur <b>${picto("maximize")}</b> en haut à droite de l'outil pour le mettre en <b>plein écran</b> (touche <kbd>Échap</kbd> pour sortir).</li>
      <li>Avec un TBI, tu peux toucher directement le tableau : les boutons sont assez gros pour ça.</li>
    </ol>
    <h3>${picto("smartphone")} Utiliser le téléphone comme télécommande (facultatif)</h3>
    <ol class="aide-steps"><li>Connecte-toi à ton compte sur l'ordinateur, puis <b>Moi › Lier un appareil</b> : un QR code s'affiche.</li><li>Scanne-le avec l'appareil photo du téléphone : il se connecte à ton compte, sans mot de passe. (L'inverse marche aussi : le téléphone connecté scanne le code affiché par l'ordinateur.)</li><li>Sur le téléphone : <b>Au tableau › Télécommande</b>. Choisis un outil : il s'ouvre au tableau en plein écran, et tous ses boutons sont sur ton téléphone.</li></ol>
  </div>`;
  $("#instGo")?.addEventListener("click", async () => { await lancerInstallation(); viewAide(); });
}

// ---------- CALENDRIER DE REMPLACEMENT ----------
// state.remplacements = { rattachement, rattAdr: { label, lon, lat }, ecoles: [{ id, nom, commune, km, couleur, adr }], jours: { "AAAA-MM-JJ": { e, d: "j"|"m"|"a", classe, note } } }
// km = distance depuis l'école de rattachement (aller simple) : saisie à la main ou calculée (trajet le plus court, IGN).
// L'ISSR est estimée avec les barèmes officiels de js/data/issr.js, à titre indicatif.
const COUL_ECOLES = ["#ffd0dc", "#cfe6ff", "#c9ecd4", "#ffe3a3", "#d7ccff", "#ffd7bf", "#bfeff0", "#f3c6f0"];
const DUREES_R = { j: ["Journée", 1], m: ["Matin", 0.5], a: ["Après-midi", 0.5] };
let moisRempl = null;
let periodeRempl = null; // sélection d'une période sur le calendrier : { debut: null | "AAAA-MM-JJ" }
function remplData() {
  const r = state.remplacements;
  r.ecoles ??= []; r.jours ??= {}; r.rattachement ??= "";
  return r;
}
function recapRempl(prefixe) {
  const r = remplData(), parEcole = {};
  let jours = 0, km = 0, issr = 0;
  for (const [d, j] of Object.entries(r.jours)) {
    if (!d.startsWith(prefixe) || !j.e) continue;
    const e = r.ecoles.find((x) => x.id === j.e); const n = DUREES_R[j.d]?.[1] ?? 1;
    parEcole[j.e] ??= { nom: e?.nom ?? "École supprimée", km: +e?.km || 0, jours: 0, presences: 0, issr: 0, issrInconnu: false };
    const x = parEcole[j.e], m = issrJour(+e?.km || 0, d);
    x.jours += n; x.presences++; jours += n; km += (+e?.km || 0);
    if (m != null) { x.issr += m; issr += m; } else if (!(+e?.km > 0)) x.issrInconnu = true;
  }
  return { parEcole: Object.values(parEcole).sort((a, b) => b.jours - a.jours), jours, km, issr };
}
const nb1 = (x) => x.toLocaleString("fr-FR", { maximumFractionDigits: 1 });
function viewRemplacements(partiel = false) {
  const r = remplData();
  const today = isoLocal(new Date());
  moisRempl ??= today.slice(0, 7);
  const [Y, M] = moisRempl.split("-").map(Number);
  const premier = new Date(Y, M - 1, 1), nbJours = new Date(Y, M, 0).getDate();
  const decal = (premier.getDay() + 6) % 7;
  const cases = [];
  for (let k = 0; k < decal; k++) cases.push(`<div class="rp-vide"></div>`);
  for (let d = 1; d <= nbJours; d++) {
    const iso = `${moisRempl}-${String(d).padStart(2, "0")}`, st = statutJour(iso), j = r.jours[iso];
    const e = j?.e && r.ecoles.find((x) => x.id === j.e);
    cases.push(`<button class="rp-jour ${st ? "rp-" + st.type : ""} ${iso === today ? "rp-auj" : ""} ${e ? "rp-pris" : ""} ${periodeRempl?.debut === iso ? "rp-sel" : ""}" data-jour="${iso}" ${e ? `style="--ec:${e.couleur}"` : ""} title="${esc(st?.nom ?? "")}">
      <span class="rp-n">${d}</span>${e ? `<span class="rp-e">${esc(e.nom)}</span>${j.d !== "j" ? `<span class="rp-d">${DUREES_R[j.d][0]}</span>` : ""}` : st && st.type !== "weekend" ? `<span class="rp-st">${esc(st.nom.replace("Vacances", "Vac."))}</span>` : ""}</button>`);
  }
  const rec = recapRempl(moisRempl), an = anneeScolaire(), y1 = +an.slice(0, 4);
  const recAn = (() => { const out = { jours: 0, km: 0, issr: 0 }; for (const [d, j] of Object.entries(r.jours)) { if (!j.e || d < `${y1}-09-01` || d > `${y1 + 1}-08-31`) continue; const e = r.ecoles.find((x) => x.id === j.e); out.jours += DUREES_R[j.d]?.[1] ?? 1; out.km += +e?.km || 0; out.issr += issrJour(+e?.km || 0, d) ?? 0; } return out; })();
  const eur = (x) => x.toLocaleString("fr-FR", { style: "currency", currency: "EUR" });
  const nomMois = capit(premier.toLocaleDateString("fr-FR", { month: "long", year: "numeric" }));
  const html = `
    <div class="rp">
      <div class="sheet rp-ecoles">
        <h2>${picto("school")} Mes écoles${aide(`Tape le nom de l'école ou sa commune et choisis-la dans la liste : l'adresse se remplit toute seule. Touche ensuite ${picto("map-pin")} pour calculer la distance (aller simple) depuis ton école de rattachement. Tu peux aussi taper l'adresse ou la distance à la main.`)}</h2>
        <label>École de rattachement <span class="adr-box"><input id="rpRatt" data-cherche="ratt" value="${esc(r.rattachement)}" placeholder="Nom de l'école ou commune" autocomplete="off"><span class="adr-sugg" hidden></span></span></label>
        <div class="adr-box"><input data-adr="ratt" value="${esc(r.rattAdr?.label ?? "")}" placeholder="Adresse de l'école de rattachement (pour calculer les distances)" autocomplete="off"><div class="adr-sugg" hidden></div></div>
        <div class="rp-liste">${r.ecoles.map((e) => `
          <div class="rp-ecole" data-ecole="${e.id}">
            <button class="rp-coul" data-coul="${e.id}" style="background:${e.couleur}" aria-label="Changer la couleur"></button>
            <div class="adr-box rp-nom"><input data-f="nom" data-cherche="${e.id}" value="${esc(e.nom)}" placeholder="Nom de l'école ou commune" autocomplete="off"><div class="adr-sugg" hidden></div></div>
            <input data-f="commune" value="${esc(e.commune ?? "")}" placeholder="Commune">
            <label class="inline rp-km"><input data-f="km" type="number" min="0" step="0.1" value="${esc(e.km ?? "")}"> km</label>
            <button class="round-btn sm" data-supprecole="${e.id}" aria-label="Supprimer l'école">✕</button>
            <div class="adr-box rp-adr"><input data-adr="${e.id}" value="${esc(e.adr?.label ?? "")}" placeholder="Adresse de l'école" autocomplete="off"><div class="adr-sugg" hidden></div></div>
            <button class="pill rp-calc" data-calc="${e.id}" title="Calculer la distance depuis l'école de rattachement">${picto("map-pin")} Calculer</button>
            ${+e.km > 0 ? `<span class="hint rp-tr">ISSR : tranche ${nomTrancheISSR(trancheISSR(e.km))}</span>` : ""}
          </div>`).join("") || `<p class="muted">Aucune école pour l'instant.</p>`}</div>
        <p class="hint" id="rpCalcMsg"></p>
        <button class="pill" id="rpAdd">+ Ajouter une école</button>
      </div>
      <div class="sheet rp-cal">
        <div class="rp-nav"><button class="round-btn" id="rpPrev" aria-label="Mois précédent">‹</button><h2>${nomMois}</h2><button class="round-btn" id="rpNext" aria-label="Mois suivant">›</button>${moisRempl !== today.slice(0, 7) ? `<button class="pill" id="rpAuj">Aujourd'hui</button>` : ""}</div>
        <div class="rp-per">${periodeRempl
          ? `<p class="rp-per-msg">${periodeRempl.debut ? `Début : <b>${fmtLong(periodeRempl.debut)}</b>. Touche maintenant le <b>dernier jour</b> (change de mois avec ‹ › si besoin).` : "Touche le <b>premier jour</b> de la période."}</p><button class="pill" id="rpPerStop">Annuler</button>`
          : `<button class="pill" id="rpPerGo">${picto("calendar")} Noter une période (plusieurs jours)</button>${aide("Touche un jour pour noter où tu remplaces. Pour plusieurs jours ou semaines d'affilée, touche « Noter une période », puis le premier et le dernier jour.")}`}</div>
        <div class="rp-grille">${["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"].map((d) => `<div class="rp-tete">${d}</div>`).join("")}${cases.join("")}</div>
      </div>
      <div class="sheet rp-recap">
        <h2>${picto("chart-column")} ${nomMois}</h2>
        ${rec.parEcole.length ? `<table class="rp-table"><thead><tr><th>École</th><th>Jours</th><th>km (aller)</th><th>ISSR estimée (brut)</th></tr></thead><tbody>
          ${rec.parEcole.map((x) => `<tr><td>${esc(x.nom)}</td><td>${nb1(x.jours)}</td><td>${x.km ? `${nb1(x.km)} × ${x.presences} = ${nb1(x.km * x.presences)}` : "—"}</td><td>${x.issr ? eur(x.issr) : x.issrInconnu ? "distance ?" : "—"}</td></tr>`).join("")}
          </tbody><tfoot><tr><th>Total</th><th>${nb1(rec.jours)}</th><th>${nb1(rec.km)} km (aller-retour : ${nb1(2 * rec.km)} km)</th><th>${eur(rec.issr)}</th></tr></tfoot></table>` : `<p class="muted">Aucun remplacement noté ce mois-ci.</p>`}
        <p><b>Année ${an} :</b> ${nb1(recAn.jours)} jour${recAn.jours > 1 ? "s" : ""} de remplacement, ${nb1(recAn.km)} km aller (${nb1(2 * recAn.km)} km aller-retour), ISSR estimée ${eur(recAn.issr)} brut.</p>
        <details class="hint rp-issr"><summary>Comment l'ISSR est estimée (indicatif)</summary>
          <p>Montant journalier brut (avant prélèvements sociaux) selon la distance entre l'école de rattachement et l'école du remplacement (décret n° 89-825 du 9 novembre 1989, art. 3). Une journée notée compte pour une indemnité, y compris une demi-journée : vérifie la règle appliquée par ta circonscription. Rien n'est compté pour une école à 0 km (ton école de rattachement). L'ISSR concerne les remplacements de courte ou moyenne durée : pour un remplacement à l'année, ce sont d'autres règles.</p>
          ${(() => { const b = baremeISSR(today), d = (x) => fmtLong(x).replace(/^\S+ /, ""), noms = ["moins de 10 km", "10 à 19 km", "20 à 29 km", "30 à 39 km", "40 à 49 km", "50 à 59 km", "60 à 80 km"];
            return b ? `<p><b>Barème en vigueur aujourd'hui</b> : ${esc(b.src)}.</p>
            <table class="rp-table rp-bareme"><thead><tr><th>Distance (aller)</th><th>Par jour (brut)</th></tr></thead><tbody>${b.t.map((v, k) => `<tr><td>${noms[k]}</td><td>${eur(v)}</td></tr>`).join("")}<tr><td>par tranche de 20 km au-delà de 80 km</td><td>+ ${eur(b.sup)}</td></tr></tbody></table>
            ${b.au ? `<p>Après le ${d(b.au)}, l'application revient au barème de base (${esc(ISSR_BAREMES[0].src)}) tant qu'aucun nouveau texte n'est paru. Chaque jour noté est calculé avec le barème de sa date.</p>` : ""}` : ""; })()}
          <p>Ce n'est pas un calcul officiel : le montant versé est celui de ton administration.</p></details>
        <button class="pill" id="rpCsv">${picto("download")} Télécharger le mois (tableur)</button>
      </div>
    </div>`;
  if (partiel && app.querySelector(".rp-ecoles")) {
    // Ne redessine que le calendrier et le récap : la liste des écoles (en cours de saisie) reste intacte.
    const tmp = document.createElement("div"); tmp.innerHTML = html;
    for (const sel of [".rp-cal", ".rp-recap"]) app.querySelector(sel).replaceWith(tmp.querySelector(sel));
    return;
  }
  app.innerHTML = html;
  const majEcole = (id, f, v) => { const e = r.ecoles.find((x) => x.id === id); if (!e) return; e[f] = f === "km" ? (v === "" ? "" : +v) : v; save("remplacements"); };
  const suggerer = (inp) => {
    clearTimeout(suggerer.t);
    const box = inp.parentElement.querySelector(".adr-sugg");
    suggerer.t = setTimeout(async () => {
      let l = [];
      try { l = await chercherAdresse(inp.value); } catch { box.hidden = false; box.innerHTML = `<p class="hint">Recherche d'adresse impossible (pas de connexion ?). Tu peux taper la distance à la main.</p>`; return; }
      box.hidden = !l.length;
      box.innerHTML = l.map((a, k) => `<button type="button" data-pick="${k}">${esc(a.label)}</button>`).join("");
      box._l = l;
    }, 350);
  };
  const suggererEcole = (inp) => {
    clearTimeout(suggererEcole.t);
    const box = inp.parentElement.querySelector(".adr-sugg");
    suggererEcole.t = setTimeout(async () => {
      let l = [];
      try { l = await chercherEcole(inp.value); } catch { box.hidden = false; box.innerHTML = `<p class="hint">Recherche d'école impossible (pas de connexion ?). Tape l'adresse dans le champ « Adresse ».</p>`; box._l = null; return; }
      if (document.activeElement !== inp) return;
      box.hidden = !l.length && inp.value.trim().length < 3;
      box.innerHTML = l.length ? l.map((a, k) => `<button type="button" class="sugg-ecole" data-pickecole="${k}"><b>${esc(a.nom)}</b><small>${esc(a.label)}</small></button>`).join("")
        : `<p class="hint">Aucune école trouvée. Essaie avec le nom de la commune, ou tape l'adresse dans le champ « Adresse ».</p>`;
      box._l = l;
    }, 350);
  };
  const cibleAdr = (k) => k === "ratt" ? null : r.ecoles.find((x) => x.id === k);
  app.oninput = (e) => {
    if (e.target.id === "rpRatt") { r.rattachement = e.target.value; save("remplacements"); suggererEcole(e.target); return; }
    if (e.target.dataset.adr) { // l'adresse tapée n'a plus de coordonnées tant qu'on n'a pas choisi une suggestion
      const k = e.target.dataset.adr, v = { label: e.target.value };
      if (k === "ratt") r.rattAdr = v; else { const ec = cibleAdr(k); if (ec) ec.adr = v; }
      save("remplacements"); suggerer(e.target); return;
    }
    const row = e.target.closest("[data-ecole]"); if (row && e.target.dataset.f) { majEcole(row.dataset.ecole, e.target.dataset.f, e.target.value); if (e.target.dataset.cherche) suggererEcole(e.target); clearTimeout(viewRemplacements._t); viewRemplacements._t = setTimeout(() => location.hash === "#/remplacements" && viewRemplacements(true), 300); }
  };

  app.onclick = async (e) => {
    const t = e.target.closest("button"); if (!t) return;
    if (t.dataset.pick != null) {
      const box = t.closest(".adr-sugg"), inp = box.parentElement.querySelector("[data-adr]"), a = box._l?.[+t.dataset.pick]; if (!a) return;
      const k = inp.dataset.adr; inp.value = a.label; box.hidden = true;
      if (k === "ratt") r.rattAdr = a; else { const ec = cibleAdr(k); if (ec) { ec.adr = a; if (!ec.commune) ec.commune = a.label.replace(/^.*\d{5}\s*/, ""); } }
      save("remplacements"); return;
    }
    if (t.dataset.pickecole != null) {
      const box = t.closest(".adr-sugg"), inp = box.parentElement.querySelector("[data-cherche]"), a = box._l?.[+t.dataset.pickecole]; if (!a) return;
      const k = inp.dataset.cherche, adr = { label: a.label, lon: a.lon, lat: a.lat };
      box.hidden = true; inp.value = a.nom;
      if (k === "ratt") { r.rattachement = a.nom; r.rattAdr = adr; app.querySelector('[data-adr="ratt"]').value = a.label; }
      else {
        const ec = cibleAdr(k); if (!ec) return;
        Object.assign(ec, { nom: a.nom, commune: a.commune, adr });
        const row = t.closest("[data-ecole]");
        row.querySelector("[data-f=commune]").value = a.commune; row.querySelector("[data-adr]").value = a.label;
      }
      save("remplacements");
      if (k !== "ratt") viewRemplacements(true);
      $("#rpCalcMsg").innerHTML = k === "ratt" ? "École de rattachement enregistrée avec son adresse." : `${esc(a.nom)} : touche ${picto("map-pin")} Calculer pour la distance depuis ton école de rattachement.`;
      return;
    }
    if (t.dataset.calc) {
      const ec = cibleAdr(t.dataset.calc), msg = $("#rpCalcMsg");
      if (!r.rattAdr?.lon) { msg.textContent = "Choisis d'abord l'adresse de ton école de rattachement dans la liste proposée."; return; }
      if (!ec?.adr?.lon) { msg.textContent = "Choisis l'adresse de cette école dans la liste proposée (tape le début de l'adresse)."; return; }
      t.disabled = true; t.innerHTML = picto("hourglass") + " Calcul…";
      try { ec.km = await distanceRoute(r.rattAdr, ec.adr); ec.kmAuto = true; save("remplacements"); viewRemplacements(); $("#rpCalcMsg").textContent = `${ec.nom || "École"} : ${nb1(ec.km)} km par le trajet le plus court en voiture (calcul IGN). Tu peux corriger le chiffre si ton administration retient une autre distance.`; }
      catch { t.disabled = false; t.innerHTML = picto("map-pin") + " Calculer"; msg.innerHTML = `Calcul impossible pour l'instant (pas de connexion ou service indisponible). Tape la distance à la main, par exemple relevée sur <a href="${lienGeoportail}" target="_blank" rel="noopener">Géoportail</a>.`; }
      return;
    }
    if (t.id === "rpAdd") { r.ecoles.push({ id: uid(), nom: "", commune: "", km: "", couleur: COUL_ECOLES[r.ecoles.length % COUL_ECOLES.length] }); save("remplacements"); viewRemplacements(); app.querySelector(".rp-ecole:last-child input")?.focus(); return; }
    if (t.dataset.supprecole) { const e2 = r.ecoles.find((x) => x.id === t.dataset.supprecole); if (confirm(`Supprimer l'école « ${e2?.nom || "sans nom"} » ? Les jours déjà notés resteront comptés sous « École supprimée ».`)) { r.ecoles = r.ecoles.filter((x) => x.id !== t.dataset.supprecole); save("remplacements"); viewRemplacements(); } return; }
    if (t.dataset.coul) { const e2 = r.ecoles.find((x) => x.id === t.dataset.coul); e2.couleur = COUL_ECOLES[(COUL_ECOLES.indexOf(e2.couleur) + 1) % COUL_ECOLES.length]; save("remplacements"); viewRemplacements(); return; }
    if (t.id === "rpPrev" || t.id === "rpNext") { const d = new Date(Y, M - 1 + (t.id === "rpNext" ? 1 : -1), 1); moisRempl = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; viewRemplacements(); return; }
    if (t.id === "rpAuj") { moisRempl = today.slice(0, 7); viewRemplacements(); return; }
    if (t.id === "rpCsv") {
      const lignes = [["Date", "École", "Commune", "Durée", "Classe", "km (aller)", "ISSR estimée brut (€)", "Note"]];
      Object.entries(r.jours).filter(([d, j]) => d.startsWith(moisRempl) && j.e).sort().forEach(([d, j]) => { const e2 = r.ecoles.find((x) => x.id === j.e); const m = issrJour(+e2?.km || 0, d); lignes.push([d, e2?.nom ?? "", e2?.commune ?? "", DUREES_R[j.d]?.[0] ?? "", j.classe ?? "", e2?.km ?? "", m != null ? m.toLocaleString("fr-FR") : "", j.note ?? ""]); });
      const csv = "﻿" + lignes.map((l) => l.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(";")).join("\r\n");
      const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = `remplacements-${moisRempl}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      return;
    }
    if (t.id === "rpPerGo") { periodeRempl = { debut: null }; viewRemplacements(true); return; }
    if (t.id === "rpPerStop") { periodeRempl = null; viewRemplacements(true); return; }
    if (t.dataset.jour) {
      if (!periodeRempl) return jourRempl(t.dataset.jour);
      if (!periodeRempl.debut) { periodeRempl.debut = t.dataset.jour; viewRemplacements(true); return; }
      const [a, b] = [periodeRempl.debut, t.dataset.jour].sort();
      periodeRempl = null; viewRemplacements(true); jourRempl(a, b);
    }
  };
  // Ferme les listes de suggestions quand on touche ailleurs.
  app.onfocusout = (e) => { const box = e.target.closest?.(".adr-box")?.querySelector(".adr-sugg"); if (box) setTimeout(() => { if (!box.parentElement.contains(document.activeElement)) box.hidden = true; }, 250); };
}
function jourRempl(iso, finInit = iso) {
  const r = remplData(), j = { e: "", d: "j", classe: "", note: "", ...(r.jours[iso] ?? {}) }, st = statutJour(iso);
  const corps = () => `
    <h2>${finInit > iso ? `Du ${fmtLong(iso)} au ${fmtLong(finInit)}` : capit(fmtLong(iso))}</h2>
    ${st && finInit === iso ? `<p class="hint">${esc(st.nom)}</p>` : ""}
    ${r.ecoles.length ? `<p>Où remplaces-tu ?</p><div class="rp-choix">${r.ecoles.map((e) => `<button class="rp-btn ${j.e === e.id ? "on" : ""}" data-e="${e.id}" style="--ec:${e.couleur}">${esc(e.nom || "Sans nom")}${e.commune ? `<small>${esc(e.commune)}</small>` : ""}</button>`).join("")}<button class="rp-btn ${!j.e ? "on" : ""}" data-e="">Pas de remplacement</button></div>`
      : `<p>Ajoute d'abord tes écoles dans « Mes écoles ».</p>`}
    <div class="seg">${Object.entries(DUREES_R).map(([k, [v]]) => `<button data-d="${k}" class="${j.d === k ? "on" : ""}">${v}</button>`).join("")}</div>
    <label>Jusqu'au (pour une période) <input type="date" name="fin" value="${finInit}" min="${iso}"></label>
    <p class="hint" id="rpPer"></p>
    <label>Classe, niveau, enseignant remplacé <input name="classe" value="${esc(j.classe)}" placeholder="Ex. CE1 de Mme Martin"></label>
    <label>Note <input name="note" value="${esc(j.note)}"></label>
    <div class="actions"><button data-close class="ghost">Annuler</button><button class="primary" id="rpOk">Enregistrer</button></div>`;
  // Jours de classe d'une période : jours cochés dans les réglages, hors week-ends, vacances et jours fériés.
  const joursClasse = state.reglages.jours ?? ["Lundi", "Mardi", "Jeudi", "Vendredi"];
  const periode = (fin) => { const out = []; for (let d = iso; d <= fin && out.length < 400; d = addDays(d, 1)) { if (d === iso || (!statutJour(d) && joursClasse.includes(JOURS_JS[new Date(d + "T12:00").getDay()]))) out.push(d); } return out; };
  openModal(corps(), (m) => {
    const majPer = () => { const fin = m.querySelector("[name=fin]").value; const n = fin > iso ? periode(fin).length : 1; m.querySelector("#rpPer").textContent = fin > iso ? `${n} jour${n > 1 ? "s" : ""} de classe du ${fmtLong(iso)} au ${fmtLong(fin)} (sans les week-ends, mercredis non travaillés, vacances et jours fériés).` : ""; };
    const fin = m.querySelector("[name=fin]");
    fin.oninput = fin.onchange = majPer; // iOS Safari ne déclenche parfois que « change » sur un champ date
    majPer();
    m.onclick = (e) => {
      const t = e.target.closest("button"); if (!t) return;
      if (t.dataset.e != null) { j.e = t.dataset.e; m.querySelectorAll("[data-e]").forEach((b) => b.classList.toggle("on", b === t)); }
      if (t.dataset.d) { j.d = t.dataset.d; m.querySelectorAll("[data-d]").forEach((b) => b.classList.toggle("on", b === t)); }
      if (t.id === "rpOk") {
        j.classe = m.querySelector("[name=classe]").value.trim(); j.note = m.querySelector("[name=note]").value.trim();
        const f = fin.value, dates = f > iso ? periode(f) : [iso];
        for (const d of dates) { if (j.e) r.jours[d] = { ...j }; else delete r.jours[d]; }
        save("remplacements"); closeModal(true); viewRemplacements();
      }
    };
  });  // Sur téléphone, pas de focus automatique sur « Jusqu'au » : le sélecteur de date s'ouvrirait par-dessus la fenêtre.
  if (matchMedia("(pointer: coarse)").matches) document.activeElement?.blur();
}

// ---------- MES DOCUMENTS (PDF, images, vidéos, diapos importés) ----------
// v0.81 : section à part. Une barre (Ajouter, Numériser ; sur téléphone Numériser ouvre l'appareil photo), des dossiers
// imbriqués comme sur un Drive, et des catégories cumulables (À projeter, Cours, Privé) en logos sur chaque miniature.
// « Tout » parcourt les dossiers et montre tout, privé compris (v0.84, choix de Kiara) ; une catégorie choisie montre
// tous ses documents, quel que soit leur dossier. Le privé ne va jamais dans l'outil Projeter un document.
// v0.84 : les numérisations (numeriser.js, base à part) sont listées comme des documents (_num), avec dossier et catégories.
let filtreRang = "", dossierCourant = "";
// Sélection multiple (v0.84) : Ctrl/Cmd + clic, Maj + clic (plage) sur PC ; appui long puis touchers sur téléphone.
const rsSel = new Set(); let rsAncre = "";
const RS_AIDE = { projeter: "À projeter : proposé en premier dans l'outil Projeter un document", cours: "Cours : visible dans l'outil Projeter un document, onglet Cours", prive: "Privé : jamais affiché au tableau" };
// Les trois logos de catégorie d'un document, cliquables.
const rsCats = (f, cls = "") => `<span class="rs-cats colle ${cls}" data-cats="${f.id}">${res.RANGEMENTS.map(([k, nom, ic]) => {
  const on = res.dans(f, k);
  return `<button type="button" class="rs-cat rs-cat-${k} ${on ? "on" : ""}" data-cat="${k}" aria-pressed="${on}" title="${esc(RS_AIDE[k])}${on ? " (cliquer pour retirer)" : ""}" aria-label="${nom}">${ic}<span class="rs-cat-nom">${nom}</span></button>`;
}).join("")}</span>`;
// Document = fichier importé (ressources.js) ou numérisation (numeriser.js, marquée _num).
const enNum = (n) => ({ ...n, _num: true, nom: n.titre || "Sans titre", ajoute: n.cree || n.modifie || "" });
async function lireDoc(id) {
  const f = await res.lire(id).catch(() => null); if (f) return f;
  const n = await numLire(id).catch(() => null); return n ? enNum(n) : null;
}
function enregistrerDoc(d) {
  if (!d._num) return res.enregistrer(d);
  const { _num, nom, ajoute, ...n } = d; n.titre = nom;
  return numEnregistrer(n);
}
const deplacerDoc = (d, dossier) => { d.dossierId = dossier?.id || ""; d.dossier = dossier?.nom || ""; return enregistrerDoc(d); };
const listerNums = async () => (await numLister().catch(() => [])).map(enNum);
async function basculerCat(id, k) {
  const f = await lireDoc(id); if (!f) return null;
  res.basculer(f, k); await enregistrerDoc(f);
  if (k === "prive" && res.dans(f, "prive")) toast("Privé : ce document ne s'affichera plus au tableau.");
  return f;
}
function toast(t) {
  document.querySelector(".sc-toast")?.remove();
  const d = document.createElement("div"); d.className = "sc-toast"; d.setAttribute("role", "status"); d.textContent = t;
  document.body.append(d); setTimeout(() => d.remove(), 3200);
}
// ---------- v0.196 : documents rédigés (js/redaction.js), rangés avec les numérisations ----------
// Impression par la fenêtre commune : sens de la page imposé par le document (réglé dans sa mise en page).
function imprimerRedaction(doc) {
  const mise = miseDe(doc);
  ouvrirImpression({
    kind: "redaction", titre: "Imprimer le document", nom: () => doc.titre || "Document", force: { o: mise.o }, sens: false,
    feuille: () => ({ classe: "rd-doc", style: styleFeuille(mise), blocs: blocsImpression(doc.html) }),
  });
}
const imagesDocuments = async () => (await res.lister()).filter((f) => res.genre(f) === "image" && f.blob);
function ctxRedaction() {
  return { openModal, closeModal, toast, imprimer: imprimerRedaction, images: imagesDocuments,
    dupliquer: async (d) => { const c = nouveauDoc({ titre: `${d.titre} (copie)`, html: d.html, mise: d.mise, cats: d.cats, dossierId: d.dossierId, dossier: d.dossier }); await numEnregistrer(c); location.hash = `#/rediger/${c.id}`; } };
}
// Grande fenêtre (comme « Ajuster » d'un modèle) avec l'éditeur entier, au-dessus de la page en cours.
// ref : document déjà dans Mes documents (modifié en place) ; sinon le document de la carte (change() reçoit chaque version).
async function ajusterDocumentIA(d, ref, change, fin) {
  $(".ia-ajuste")?.remove();
  let doc = ref ? await numLire(ref).catch(() => null) : null;
  if (ref && !doc) ref = null;
  doc ??= { ...nouveauDoc({ titre: d.titre, html: d.html, mise: d.mise }), id: "carte" };
  const voile = document.createElement("div"); voile.className = "ia-ajuste rd-ajuste no-print"; voile.setAttribute("role", "dialog"); voile.setAttribute("aria-modal", "true"); voile.setAttribute("aria-label", `Ajuster : ${doc.titre}`);
  voile.innerHTML = `<div class="ia-ajuste-in"></div>`; document.body.append(voile); document.body.classList.add("rd-ajuste-on");
  const racine = voile.firstElementChild;
  const finEd = monterEditeur(racine, doc, { ...ctxRedaction(), dupliquer: null,
    fin: `<button type="button" class="primary small" data-fermer title="Revenir à la conversation">${picto("check")} Terminé</button>`,
    sauver: async (x) => {
      // Une image ajoutée rend le document trop lourd pour la conversation : il est rangé dans Mes documents.
      if (!ref && /data:image/.test(x.html)) { x.id = nouveauDoc().id; ref = x.id; }
      if (ref) await numEnregistrer(x);
      change({ titre: x.titre, html: x.html, mise: { ...x.mise }, ref });
    } });
  const tete = $(".rd-tete", racine); if (tete) racine.style.setProperty("--rd-tete-h", `${tete.offsetHeight}px`);
  const fermer = () => { finEd?.(); document.removeEventListener("keydown", touche); voile.remove(); document.body.classList.remove("rd-ajuste-on"); fin?.(); };
  const touche = (e) => { if (e.key === "Escape" && modal.hidden && !$(".rd-pop:not([hidden])", racine)) fermer(); };
  document.addEventListener("keydown", touche);
  voile.addEventListener("click", (e) => { if (e.target === voile || e.target.closest("[data-fermer]")) fermer(); });
}
// v0.232 : ce que Turing voit de Mes documents (noms, genre, dossier ; jamais le contenu des fichiers), et le rangement qu'il propose.
let docsIA = null;
function rangementIA(a) {
  if (!docsIA) return null;
  const norm = (t) => String(t ?? "").trim().toLowerCase(), pris = new Set(), L = [];
  for (const x of Array.isArray(a?.dossiers) ? a.dossiers.slice(0, 30) : []) {
    const nom = String(x?.nom ?? "").trim().slice(0, 60); if (!nom) continue;
    const existe = docsIA.dossiers.find((d) => !d.parent && norm(d.nom) === norm(nom));
    const docs = [...new Set(Array.isArray(x.documents) ? x.documents.map(String) : [])].map((id) => docsIA.fichiers.find((f) => f.id === id)).filter((f) => f && !pris.has(f.id) && (!existe || f.dossierId !== existe.id));
    docs.forEach((f) => pris.add(f.id));
    if (docs.length) L.push({ nom: existe?.nom ?? nom, neuf: !existe, docs: docs.map((f) => ({ id: f.id, nom: f.nom, ...(f.dossier ? { avant: f.dossier } : {}) })) });
  }
  return L.length ? { dossiers: L, n: pris.size } : null;
}
async function rangerDocumentsIA(a) {
  const plan = rangementIA(a); if (!plan) return null;
  const crees = [], avant = [];
  for (const x of plan.dossiers) {
    let d = (await res.listerDossiers()).find((y) => !y.parent && y.nom.trim().toLowerCase() === x.nom.trim().toLowerCase());
    if (!d) { d = await res.creerDossier(x.nom); crees.push(d.id); }
    for (const { id } of x.docs) { const f = await res.lire(id); if (!f) continue; avant.push({ id, dossierId: f.dossierId || "", dossier: f.dossier || "" }); await res.deplacer(f, d); }
  }
  const maj = () => { if (document.body.dataset.view === "ressources") viewRessources(); };
  maj();
  return { fait: `${avant.length} document${avant.length > 1 ? "s" : ""} rangé${avant.length > 1 ? "s" : ""} dans ${plan.dossiers.length} dossier${plan.dossiers.length > 1 ? "s" : ""}`, voir: "Voir Mes documents",
    annuler: async () => {
      for (const v of avant) { const f = await res.lire(v.id); if (f) await res.deplacer(f, v.dossierId ? { id: v.dossierId, nom: v.dossier } : null); }
      const reste = await res.lister();
      for (const id of crees) if (!reste.some((f) => f.dossierId === id)) await res.supprimerDossier(id);
      maj();
    } };
}
async function viewRessources() {
  let liste = [], dossiers = [];
  try {
    liste = await res.lister();
    if (await res.migrer(liste)) liste = await res.lister();
    docsIA = { fichiers: liste, dossiers: [] };
    liste = [...liste, ...(await listerNums())].sort((a, b) => (b.ajoute || "").localeCompare(a.ajoute || ""));
    dossiers = await res.listerDossiers(); if (docsIA) docsIA.dossiers = dossiers;
  } catch (e) { app.innerHTML = `<div class="sheet"><p class="err">Impossible d'ouvrir le stockage des fichiers sur ce navigateur (${esc(e?.message || e)}).</p></div>`; return; }
  if (document.body.dataset.view !== "ressources") return;
  if (dossierCourant && !dossiers.some((d) => d.id === dossierCourant)) dossierCourant = "";
  const tactile = matchMedia("(pointer: coarse)").matches;
  const nCat = (k) => liste.filter((f) => res.dans(f, k)).length;
  const sousDossiers = filtreRang ? [] : dossiers.filter((d) => (d.parent || "") === dossierCourant);
  const vus = filtreRang ? liste.filter((f) => res.dans(f, filtreRang)) : liste.filter((f) => (f.dossierId || "") === dossierCourant);
  const contenu = (id) => { const ids = res.descendants(dossiers, id); return { n: liste.filter((f) => ids.has(f.dossierId)).length, s: dossiers.filter((d) => d.parent === id).length }; };
  const nomChemin = (id) => res.chemin(dossiers, id).map((d) => d.nom).join(" › ");
  const pl = await res.place();
  const urls = [];
  const vignette = (f) => { if (f._num && estRedaction(f)) return apercuFeuille(f, 0.24); if (f._num) return f.vignette ? `<img src="${f.vignette}" alt="" class="rs-vig-pdf" draggable="false">` : `<span class="rs-ico">${picto("scan-text")}</span>`; const g = res.genre(f); if (g === "image") { const u = URL.createObjectURL(f.blob); urls.push(u); return `<img src="${u}" alt="" loading="lazy" draggable="false">`; } if (g === "youtube") return `<img src="${esc(res.vignetteYoutube(f))}" alt="" loading="lazy" draggable="false" class="rs-vig-yt">`; return `<span class="rs-ico">${res.ICONES[g]}</span>`; };
  const fil = res.chemin(dossiers, dossierCourant);
  const carteDossier = (d) => { const c = contenu(d.id); return `
      <div class="rs-carte rs-dos" data-dos="${d.id}">
        <button type="button" class="rs-dos-ouvrir" data-ouvrir="${d.id}"><span class="rs-dos-ic">${picto("folder")}</span><span class="rs-info"><b class="rs-nom">${esc(d.nom)}</b><span class="hint">${c.n} document${c.n > 1 ? "s" : ""}${c.s ? ` · ${c.s} dossier${c.s > 1 ? "s" : ""}` : ""}</span></span></button>
        <button type="button" class="rs-menu-btn" data-menu-dos="${d.id}" aria-label="Plus d'actions sur ce dossier" title="Renommer, supprimer">${picto("ellipsis-vertical")}</button>
      </div>`; };
  const lienDoc = (f) => (f._num ? `#/${estRedaction(f) ? "rediger" : "numeriser"}/${f.id}` : `#/ressources/${f.id}`);
  const carteFichier = (f) => `
      <div class="rs-carte ${rsSel.has(f.id) ? "sel" : ""}" data-id="${f.id}" ${tactile ? "" : 'draggable="true"'}><span class="rs-coche" aria-hidden="true">${picto("check")}</span>
        <div class="rs-vig-box"><a class="rs-vig" href="${lienDoc(f)}" draggable="false">${vignette(f)}</a>${rsCats(f)}</div>
        <div class="rs-info-l"><div class="rs-info"><a href="${lienDoc(f)}" class="rs-nom" draggable="false">${esc(f.nom)}</a><span class="hint">${filtreRang && f.dossierId ? `${picto("folder")} ${esc(nomChemin(f.dossierId))} · ` : ""}${f._num && estRedaction(f) ? `${picto("file-pen")} Document · ${new Date(f.modifie || f.cree || Date.now()).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}` : f._num ? `${picto("scan-text")} Numérisé · ${f.pages?.length || 1} page${(f.pages?.length || 1) > 1 ? "s" : ""}` : f.lien ? `${res.ICONES[res.genre(f)]} ${res.genre(f) === "youtube" ? "YouTube" : esc(res.nomDuSite(f.lien))}` : res.taille(f.taille || f.blob?.size || 0)}</span></div>
        <button type="button" class="rs-menu-btn" data-menu="${f.id}" aria-label="Plus d'actions sur ce document" title="Renommer, déplacer, supprimer">${picto("ellipsis-vertical")}</button></div>
      </div>`;
  const vide = !vus.length && !sousDossiers.length;
  [...rsSel].forEach((id) => vus.some((f) => f.id === id) || rsSel.delete(id));
  app.innerHTML = `
    <div class="rs-barre">
      <span class="colle rs-actions">
        <button type="button" class="primary ico-tel" id="rsRediger" title="Nouveau document : écrire et mettre en page un texte à imprimer (paroles, poème, affiche, questionnaire…)">${picto("file-pen")} <span class="pc-seul">Nouveau document</span><span class="tel-seul">Écrire</span></button>
        <label class="btn primary rs-ajout" title="Ajouter des PDF, images, vidéos, sons…">${picto("upload")} <span class="pc-seul">Ajouter des fichiers</span><span class="tel-seul">Ajouter</span><input type="file" id="rsFile" multiple hidden accept=".pdf,image/*,video/*,audio/*,.ppt,.pptx,.odp,.key,.doc,.docx,.odt,.xls,.xlsx,.ods"></label>
        <button type="button" class="primary ico-tel" id="rsLien" title="Ajouter un lien : vidéo YouTube, site web. Il s'ouvre au tableau comme un document.">${picto("link")} <span class="pc-seul">Ajouter un lien</span><span class="tel-seul">Lien</span></button>
        ${tactile ? `<label class="btn primary ico-tel" title="Photographier une feuille et la refaire en document modifiable">${picto("camera")} Numériser<input type="file" id="rsPhoto" accept="image/*" capture="environment" hidden></label>`
          : `<a class="btn primary ico-tel" href="#/numeriser" id="rsNum" title="Photographier une feuille et la refaire en document modifiable">${picto("scan-text")} Numériser<span class="pc-seul"> une feuille</span></a>`}
      </span>
      <button type="button" class="ghost rs-nouveau" id="rsNouveau" title="Nouveau dossier" aria-label="Nouveau dossier">${picto("folder-plus")}<span class="pc-seul">Nouveau dossier</span></button>
      <div class="seg rs-rangs"><button data-rang="" class="${!filtreRang ? "on" : ""}" title="Tous les documents">Tout</button>${res.RANGEMENTS.map(([k, nom, ic]) => `<button data-rang="${k}" class="${filtreRang === k ? "on" : ""}" title="${esc(RS_AIDE[k])}">${ic} ${nom}<span class="rs-n">${nCat(k)}</span></button>`).join("")}</div>
    </div>
    ${!filtreRang && fil.length ? `<nav class="rs-fil" aria-label="Dossier"><button type="button" data-ouvrir="" class="rs-fil-el">${picto("folder-open")} Mes documents</button>${fil.map((d, i) => `<span class="rs-fil-sep">${picto("chevron-right")}</span><button type="button" data-ouvrir="${d.id}" class="rs-fil-el ${i === fil.length - 1 ? "on" : ""}">${esc(d.nom)}</button>`).join("")}</nav>` : ""}
    <div class="rs-selbar" id="rsSel" hidden></div>
    ${sousDossiers.length ? `<div class="rs-grille rs-dossiers">${sousDossiers.map(carteDossier).join("")}</div>` : ""}
    <div class="rs-grille" id="rsDrop">${vus.map(carteFichier).join("")}
      ${vide ? `<div class="empty"><span>${ico("documents")}</span><p>${filtreRang ? `Aucun document dans « ${res.RANGEMENTS.find(([k]) => k === filtreRang)[1]} ».` : dossierCourant ? "Ce dossier est vide. Ajoute des fichiers ou glisse des documents ici." : "Aucun document pour l'instant. Ajoute tes PDF, images, vidéos ou liens de classe."}</p></div>` : ""}</div>
    <p class="hint rs-pied">Les fichiers restent sur cet appareil${pl?.dispo ? ` (${res.taille(pl.utilise)})` : ""}.${liste.length ? aide(`${picto("presentation")} À projeter et ${picto("book-open")} Cours s'ouvrent au tableau, ${picto("lock")} Privé jamais.`, "Les rangements") : ""}</p>`;
  // Un fichier ajouté va dans le dossier ouvert, et dans la catégorie choisie (sinon « À projeter »).
  const ajouter = async (files) => {
    const dos = dossiers.find((d) => d.id === dossierCourant), cats = filtreRang ? [filtreRang] : ["projeter"];
    let n = 0;
    for (const file of files) {
      try { await res.enregistrer({ id: uid(), nom: file.name, type: file.type, taille: file.size, dossierId: dos?.id || "", dossier: dos?.nom || "", cats, ajoute: new Date().toISOString(), blob: file }); n++; }
      catch (e) { alert(`« ${file.name} » n'a pas pu être enregistré (${/quota/i.test(e?.name + e?.message) ? "plus assez de place sur l'appareil" : e?.message || e}).`); }
    }
    if (n) viewRessources();
  };
  $("#rsFile").onchange = (e) => ajouter([...e.target.files]);
  // v0.257 : un lien (YouTube, site) est un document : même dossier et même catégorie qu'un fichier ajouté d'ici.
  const ajouterLien = async (l) => {
    const dos = dossiers.find((d) => d.id === dossierCourant);
    const nf = nouveauLien(l, { dossierId: dos?.id || "", dossier: dos?.nom || "", cats: filtreRang ? [filtreRang] : ["projeter"] });
    try { await res.enregistrer(nf); }
    catch (e) { alert(`Le lien n'a pas pu être enregistré (${e?.message || e}).`); return; }
    viewRessources();
    // v0.265 : un site est copié tout de suite pour s'afficher sans internet (préférence « Sites disponibles hors ligne »).
    if (res.genre(nf) === "site") copierSite(nf);
  };
  $("#rsLien").onclick = () => openModal(`<h2>Ajouter un lien${aide(`Une vidéo YouTube ou un site s'ouvre au tableau comme un document.${VERSION_TABLEAU ? " Pour un site, « Présenter aux élèves » demande à Turing une présentation pour le tableau et une fiche élève, au niveau de ta classe." : ""}`, "Les liens")}</h2><form id="rsLienForm" class="rs-lien">${champsLien()}
      <div class="actions"><button type="button" data-close class="ghost">Annuler</button><button class="primary">Ajouter</button></div></form>`,
    (m) => brancherLien(m.querySelector("#rsLienForm"), { ok: (l) => { closeModal(true); ajouterLien(l); } }));
  // Coller une adresse sur la page (Ctrl+V) l'ajoute aussi.
  app.onpaste = (e) => {
    if (e.target.closest?.("input, textarea, [contenteditable=true]")) return;
    const t = e.clipboardData?.getData("text") ?? "", u = /^\s*https?:\/\/\S+\s*$/i.test(t) ? res.adresseWeb(t) : "";
    if (!u) return;
    e.preventDefault();
    (res.idYoutube(u) ? import("./documents.js").then((m) => m.titreYoutube(u)) : Promise.resolve("")).then((nom) => ajouterLien({ url: u, nom: nom || (res.idYoutube(u) ? "Vidéo YouTube" : res.nomDuSite(u)) }));
  };
  // Une numérisation lancée d'ici arrive dans le dossier ouvert (et la catégorie choisie, sinon « Cours »).
  const destNum = () => { const dos = dossiers.find((d) => d.id === dossierCourant); return { dossierId: dos?.id || "", dossier: dos?.nom || "", cats: [filtreRang || "cours"] }; };
  const lienNum = $("#rsNum"); if (lienNum) lienNum.onclick = () => viserDossier(destNum());
  // v0.196 : nouveau document rédigé, rangé dans le dossier ouvert (même base que les numérisations)
  $("#rsRediger").onclick = async () => { const d = nouveauDoc(destNum()); try { await numEnregistrer(d); location.hash = `#/rediger/${d.id}`; } catch (err) { toast(`Impossible de créer le document (${err?.message || err}).`); } };
  const photo = $("#rsPhoto");
  if (photo) photo.onchange = async (e) => { const files = [...e.target.files]; if (!files.length) return; try { if (!(await numeriserFichiers(files, destNum()))) toast("Aucune image dans ce que tu as choisi."); } catch (err) { toast(`Impossible d'ouvrir cette photo (${err?.message || err}).`); } };
  // Vignettes des PDF (première page), une par une.
  (async () => {
    for (const f of vus.filter((x) => res.genre(x) === "pdf")) {
      try { const u = await vignettePdf(f); const a = document.querySelector(`.rs-carte[data-id="${f.id}"] .rs-vig`); if (!a) return; a.innerHTML = `<img src="${u}" alt="" class="rs-vig-pdf" draggable="false">`; } catch { /* reste l'icône */ }
    }
  })();
  // Glisser : des fichiers de l'ordinateur sur la page (ajout), un document sur un dossier ou sur le fil (déplacement).
  const TYPE = "application/x-bagaschool-doc";
  const cibleDe = (e) => e.target.closest?.("[data-dos], .rs-fil-el");
  app.ondragstart = (e) => {
    const c = e.target.closest?.(".rs-carte[data-id]"); if (!c) return;
    e.dataTransfer.setData(TYPE, c.dataset.id); e.dataTransfer.effectAllowed = "move";
    (rsSel.has(c.dataset.id) ? $$(".rs-carte.sel") : [c]).forEach((x) => x.classList.add("rs-tire"));
  };
  app.ondragend = () => $$(".rs-tire, .rs-cible").forEach((x) => x.classList.remove("rs-tire", "rs-cible"));
  app.ondragover = (e) => {
    const types = [...(e.dataTransfer?.types || [])];
    if (types.includes(TYPE)) { const c = cibleDe(e); $$(".rs-cible").forEach((x) => x !== c && x.classList.remove("rs-cible")); if (c && !c.classList.contains("on")) { e.preventDefault(); c.classList.add("rs-cible"); } return; }
    if (types.includes("Files")) { e.preventDefault(); $("#rsDrop")?.classList.add("survol"); }
  };
  app.ondragleave = (e) => { if (!app.contains(e.relatedTarget)) { $("#rsDrop")?.classList.remove("survol"); $$(".rs-cible").forEach((x) => x.classList.remove("rs-cible")); } };
  app.ondrop = async (e) => {
    const id = e.dataTransfer?.getData(TYPE);
    if (id) {
      const c = cibleDe(e); if (!c) return; e.preventDefault();
      const cible = c.dataset.dos ?? c.dataset.ouvrir ?? "", vers = dossiers.find((d) => d.id === cible);
      const ids = rsSel.has(id) && rsSel.size > 1 ? [...rsSel] : [id];
      const docs = (await Promise.all(ids.map(lireDoc))).filter(Boolean);
      for (const d of docs) await deplacerDoc(d, vers);
      if (docs.length) toast(`${docs.length > 1 ? `${docs.length} documents déplacés` : `« ${docs[0].nom} » déplacé`} dans ${vers ? `« ${vers.nom} »` : "Mes documents"}.`);
      rsSel.clear(); return viewRessources();
    }
    if (!e.dataTransfer?.files?.length) return; e.preventDefault(); $("#rsDrop")?.classList.remove("survol"); ajouter([...e.dataTransfer.files]);
  };
  // Sélection : classes sur les cartes et barre d'actions, sans tout redessiner.
  const majSel = () => {
    $$(".rs-carte[data-id]").forEach((c) => c.classList.toggle("sel", rsSel.has(c.dataset.id)));
    document.body.classList.toggle("rs-selection", rsSel.size > 0);
    const bar = $("#rsSel"); if (!bar) return;
    bar.hidden = !rsSel.size;
    bar.innerHTML = rsSel.size ? `<b>${rsSel.size} sélectionné${rsSel.size > 1 ? "s" : ""}</b><span class="hint pc-seul">Les logos de catégorie s'appliquent à tous.</span><span class="grow"></span>
      <span class="colle"><button type="button" class="ghost" data-sel="dep">${picto("folder-input")} Déplacer</button><button type="button" class="ghost danger-txt" data-sel="sup" aria-label="Supprimer">${picto("trash-2")}<span class="pc-seul">&nbsp;Supprimer</span></button></span>
      <button type="button" class="ghost" data-sel="fin" aria-label="Annuler la sélection" title="Annuler la sélection (Échap)">${picto("x")}</button>` : "";
  };
  const choisir = (id, e) => {
    if (e?.shiftKey && rsAncre) {
      const ids = vus.map((f) => f.id), a = ids.indexOf(rsAncre), b = ids.indexOf(id);
      if (a >= 0 && b >= 0) ids.slice(Math.min(a, b), Math.max(a, b) + 1).forEach((x) => rsSel.add(x));
    } else if (rsSel.has(id)) rsSel.delete(id); else rsSel.add(id);
    rsAncre = id; majSel();
  };
  const viderSel = () => { rsSel.clear(); rsAncre = ""; majSel(); };
  majSel();
  // Téléphone : un appui long sur un document le sélectionne ; ensuite un toucher ajoute ou retire.
  let appui = 0, avale = false, x0 = 0, y0 = 0;
  app.onpointerdown = (e) => {
    const c = e.target.closest(".rs-carte[data-id]"); if (!c || e.pointerType === "mouse" || e.target.closest(".rs-cats, .rs-menu-btn, .rs-pop")) return;
    x0 = e.clientX; y0 = e.clientY; clearTimeout(appui);
    appui = setTimeout(() => { avale = true; navigator.vibrate?.(15); if (!rsSel.has(c.dataset.id)) choisir(c.dataset.id); }, 480);
  };
  app.onpointermove = (e) => { if (Math.hypot(e.clientX - x0, e.clientY - y0) > 10) clearTimeout(appui); };
  app.onpointerup = app.onpointercancel = () => clearTimeout(appui);
  app.oncontextmenu = (e) => { if (avale || (e.target.closest(".rs-carte[data-id]") && matchMedia("(pointer: coarse)").matches)) e.preventDefault(); };
  const fermerMenus = () => $$(".rs-pop").forEach((p) => p.remove());
  app.onclick = async (e) => {
    if (!e.target.closest(".rs-pop")) fermerMenus();
    const carte = e.target.closest(".rs-carte[data-id]");
    if (avale) { avale = false; if (carte) { e.preventDefault(); return; } }
    if (carte && !e.target.closest(".rs-cats, .rs-menu-btn, .rs-pop") && (e.ctrlKey || e.metaKey || e.shiftKey || rsSel.size)) { e.preventDefault(); return choisir(carte.dataset.id, e); }
    if (!carte && rsSel.size && !e.target.closest(".rs-selbar, button, a, input, label, .rs-fil")) return viderSel();
    const t = e.target.closest("button"); if (!t) return;
    if (t.dataset.sel) {
      if (t.dataset.sel === "fin") return viderSel();
      const docs = (await Promise.all([...rsSel].map(lireDoc))).filter(Boolean);
      if (t.dataset.sel === "dep") return deplacerRessource(docs, dossiers, () => rsSel.clear());
      if (t.dataset.sel === "sup" && confirm(`Supprimer ${docs.length} document${docs.length > 1 ? "s" : ""} de BagaSchool ? (Les fichiers d'origine sur ton ordinateur ne sont pas touchés.)`)) {
        for (const d of docs) await (d._num ? numSupprimer(d.id) : res.supprimer(d.id));
        rsSel.clear(); viewRessources();
      }
      return;
    }
    if (t.dataset.cat) {
      const box = t.closest("[data-cats]"), id = box.dataset.cats, k = t.dataset.cat;
      // Plusieurs documents sélectionnés, dont celui-ci : tous prennent le nouvel état de cette catégorie.
      const ids = rsSel.has(id) && rsSel.size > 1 ? [...rsSel] : [id];
      const ref = liste.find((x) => x.id === id), on = !(ref && res.dans(ref, k));
      let prive = false;
      for (const i of ids) {
        const f = await lireDoc(i); if (!f) continue;
        res.fixer(f, k, on); await enregistrerDoc(f); prive ||= k === "prive" && on;
        // Sur place, pour ne pas recharger les miniatures.
        const b = $(`.rs-carte[data-id="${i}"] [data-cats]`); if (b) b.outerHTML = rsCats(f);
        liste = liste.map((x) => (x.id === f.id ? f : x));
      }
      if (prive) toast(ids.length > 1 ? `Privé : ces ${ids.length} documents ne s'afficheront plus au tableau.` : "Privé : ce document ne s'affichera plus au tableau.");
      res.RANGEMENTS.forEach(([k]) => { const n = $(`.rs-rangs [data-rang="${k}"] .rs-n`); if (n) n.textContent = nCat(k); });
      return;
    }
    if (t.dataset.rang != null) { filtreRang = t.dataset.rang; rsSel.clear(); return viewRessources(); }
    if (t.dataset.ouvrir != null) { filtreRang = ""; dossierCourant = t.dataset.ouvrir; rsSel.clear(); return viewRessources(); }
    if (t.id === "rsNouveau") return nomDossier("Nouveau dossier", "", async (nom) => { const d = await res.creerDossier(nom, filtreRang ? "" : dossierCourant); filtreRang = ""; dossierCourant = d.parent; viewRessources(); });
    if (t.dataset.menu || t.dataset.menuDos) {
      const actions = t.dataset.menu ? [["ren", "pencil", "Renommer"], ["dep", "folder-input", "Déplacer"], ["sup", "trash-2", "Supprimer"]] : [["ren-dos", "pencil", "Renommer"], ["sup-dos", "trash-2", "Supprimer le dossier"]];
      const pop = document.createElement("div"); pop.className = "rs-pop"; pop.setAttribute("role", "menu");
      pop.innerHTML = actions.map(([a, ic, nom]) => `<button type="button" role="menuitem" data-pop="${a}" data-cible="${t.dataset.menu || t.dataset.menuDos}" class="${a.startsWith("sup") ? "danger-txt" : ""}">${picto(ic)} ${nom}</button>`).join("");
      t.closest(".rs-carte").append(pop); pop.querySelector("button").focus();
      return;
    }
    if (!t.dataset.pop) return;
    const a = t.dataset.pop, id = t.dataset.cible; fermerMenus();
    if (a === "ren-dos") { const d = dossiers.find((x) => x.id === id); return nomDossier("Renommer le dossier", d?.nom, async (nom) => { await res.renommerDossier(id, nom); for (const n of liste.filter((x) => x._num && x.dossierId === id)) await deplacerDoc(n, { id, nom: nom.trim() }); viewRessources(); }); }
    if (a === "sup-dos") {
      const d = dossiers.find((x) => x.id === id), c = contenu(id), parent = dossiers.find((x) => x.id === d?.parent);
      if (confirm(`Supprimer le dossier « ${d?.nom} » ?${c.n || c.s ? ` Ce qu'il contient remonte dans « ${parent?.nom || "Mes documents"} » : aucun document n'est supprimé.` : ""}`)) { for (const n of liste.filter((x) => x._num && x.dossierId === id)) await deplacerDoc(n, parent); await res.supprimerDossier(id); viewRessources(); }
      return;
    }
    const f = await lireDoc(id); if (!f) return;
    if (a === "dep") return deplacerRessource(rsSel.has(id) && rsSel.size > 1 ? (await Promise.all([...rsSel].map(lireDoc))).filter(Boolean) : f, dossiers, () => rsSel.clear());
    if (a === "ren") { const n = prompt("Nouveau nom :", f.nom); if (n && n.trim()) { f.nom = n.trim(); await enregistrerDoc(f); } }
    if (a === "sup" && confirm(f._num ? `Supprimer ${estRedaction(f) ? "le document" : "la numérisation"} « ${f.nom} » ?` : `Supprimer « ${f.nom} » de BagaSchool ? (Le fichier d'origine sur ton ordinateur n'est pas touché.)`)) await (f._num ? numSupprimer(id) : res.supprimer(id));
    viewRessources();
  };
  app.onkeydown = (e) => { if (e.key === "Escape") fermerMenus(); };
  // Échap annule la sélection, où que soit le focus (sauf dans une fenêtre ouverte).
  const echap = (e) => { if (e.key === "Escape" && modal.hidden && rsSel.size) viderSel(); };
  document.addEventListener("keydown", echap);
  toolCleanup = () => { urls.forEach((u) => URL.revokeObjectURL(u)); app.onpaste = null; app.ondragstart = app.ondragend = app.onkeydown = app.onpointerdown = app.onpointermove = app.onpointerup = app.onpointercancel = app.oncontextmenu = null; document.removeEventListener("keydown", echap); document.body.classList.remove("rs-selection"); };
}
// Petite fenêtre pour nommer un dossier (création, renommage).
function nomDossier(titre, valeur, ok) {
  openModal(`<h2>${esc(titre)}</h2><form id="ndForm"><input id="ndNom" value="${esc(valeur || "")}" placeholder="ex. Maths, Lecture, Période 2" maxlength="80" required>
    <div class="actions"><button type="button" data-close class="ghost">Annuler</button><button class="primary">${valeur ? "Renommer" : "Créer"}</button></div></form>`, (m) => {
    m.querySelector("#ndNom").select?.();
    m.querySelector("#ndForm").onsubmit = (e) => { e.preventDefault(); const n = m.querySelector("#ndNom").value.trim(); if (!n) return; closeModal(true); ok(n); };
  });
}
// Déplacer un document : liste des dossiers en arbre.
function deplacerRessource(docs, dossiers, apres) {
  docs = [].concat(docs);
  const ici = docs.length === 1 ? docs[0].dossierId || "" : null;
  const arbre = (parent, niv) => dossiers.filter((d) => (d.parent || "") === parent).map((d) => `<button type="button" class="rs-arbre-el ${ici === d.id ? "on" : ""}" data-vers="${d.id}" style="--niv:${niv}">${picto("folder")} ${esc(d.nom)}</button>${arbre(d.id, niv + 1)}`).join("");
  openModal(`<h2>Déplacer ${docs.length === 1 ? `« ${esc(docs[0].nom)} »` : `${docs.length} documents`}</h2>
    <div class="rs-arbre"><button type="button" class="rs-arbre-el ${ici === "" ? "on" : ""}" data-vers="" style="--niv:0">${picto("folder-open")} Mes documents</button>${arbre("", 1)}</div>
    ${dossiers.length ? "" : `<p class="hint">Aucun dossier pour l'instant : crée-en un avec « Nouveau dossier ».</p>`}
    <div class="actions"><button data-close class="ghost">Annuler</button></div>`, (m) => {
    m.onclick = async (e) => {
      const b = e.target.closest("[data-vers]"); if (!b) return;
      const vers = dossiers.find((d) => d.id === b.dataset.vers);
      for (const d of docs) await deplacerDoc(d, vers);
      closeModal(true); apres?.(); viewRessources();
    };
  });
}
// ---------- v0.257 : « Version tableau » d'un site (fonction Supabase preparer-site), v0.263 « Présenter aux élèves » ----------
// Turing refait la page pour la projection ; le résultat est un document (éditeur de documents) rangé à côté du lien,
// en « À projeter ». Un second clic ouvre ce document tant qu'il existe. ouvrir(id) : où l'afficher (outil ou page).
const ERREURS_SITE = { adresse: "Cette adresse ne peut pas être lue.", site_injoignable: "Le site ne répond pas.", site_refuse: "Le site refuse d'être lu par Turing.",
  site_vide: "Turing n'a pas trouvé de contenu à reprendre sur cette page (page vide, connexion demandée, ou contenu affiché par programme).", pas_une_page: "Cette adresse n'est pas une page web.",
  trop_lourd: "La page est trop lourde.", credits: "Tu n'as plus de crédits Turing ce mois-ci.", acces: "Turing n'est pas encore ouvert sur ton compte.", session: "Connecte-toi à ton compte pour utiliser Turing.", reseau: "Pas de connexion internet." };
async function reduireImage(type, data) {
  try {
    const bin = atob(data), oct = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) oct[i] = bin.charCodeAt(i);
    // v0.269 : schéma SVG (createImageBitmap ne lit pas le SVG) : dessiné par une <img>, puis enregistré en JPEG.
    const bmp = /svg/.test(type) ? await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i.naturalWidth >= 50 ? i : Object.assign(i, { width: 1000, height: 1000 * (i.naturalHeight || 1) / (i.naturalWidth || 1) })); i.onerror = ko; i.src = `data:image/svg+xml;base64,${data}`; })
      : await createImageBitmap(new Blob([oct], { type }));
    const k = /svg/.test(type) ? Math.min(3, 1400 / Math.max(bmp.width, bmp.height)) : Math.min(1, 1400 / Math.max(bmp.width, bmp.height)), c = document.createElement("canvas");
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height); bmp.close?.();
    return c.toDataURL("image/jpeg", 0.85);
  } catch { return ""; }
}
// Bouton « Présenter aux élèves » montré seulement quand la fonction preparer-site est en ligne.
const VERSION_TABLEAU = true;
// v0.263 : « Présenter aux élèves » (Kiara, 2026-12-15) : une fenêtre demande le niveau des élèves et ce qu'il faut créer :
// une présentation pour le tableau (diaporama, js/presenter.js), une fiche élève à imprimer, ou les deux (la fiche suit
// la présentation). Les documents créés sont rangés à côté du lien ; le lien garde leurs numéros (prepare, fiche).
// ouvrir(id, doc) : montre le document créé (diaporama pour une présentation) là où la prof se trouve.
const CLE_PRESENTER = "bagaschool-presenter";
async function preparerSite(f, bouton, ouvrir = (id) => { location.hash = `#/rediger/${id}`; }) {
  const lireDoc = async (id) => (id ? await numLire(id).catch(() => null) : null);
  const [dejaP, dejaF, dejaC] = await Promise.all([lireDoc(f.prepare), lireDoc(f.fiche), lireDoc(f.corrige)]);
  const memo = (() => { try { return JSON.parse(localStorage.getItem(CLE_PRESENTER) || "{}"); } catch { return {}; } })();
  let niveau = f.niveauPrepare || (NIVEAUX.includes(memo.niveau) && niveauxClasse().length !== 1 ? memo.niveau : "") || niveauxClasse()[0] || "CE2";
  let sortie = ["tableau", "fiche", "deux"].includes(memo.sortie) ? memo.sortie : "tableau";
  // v0.266 : réglages de « Les deux » (Kiara, 2026-12-15, maquettes validées) : gardés d'une fois sur l'autre, sauf le dossier.
  const o = { ecrans: 8, retenir: true, exercices: ["trous", "vraifaux", "questions", "legender"], pages: 1, lien: "parties", numeros: true, corrige: false, ...(memo.options ?? {}), dossier: memo.options?.dossier ?? true, nomDossier: (f.nom || "").slice(0, 60) };
  const SORTIES = [["tableau", "presentation", "Au tableau", "Présentation"], ["fiche", "printer", "Fiche élève", "À imprimer"], ["deux", "layers", "Les deux", "La fiche suit la présentation"]];
  const EXOS = [["trous", "Texte à trous"], ["vraifaux", "Vrai ou faux"], ["questions", "Questions"], ["choix", "Choix multiples"], ["legender", "Légender une image"]];
  const etapes = (n) => `<div class="pe-etapes">${["Niveau", "Réglages", "Prêt"].map((x, i) => `<span class="${i + 1 === n ? "on" : ""}">${i + 1}. ${x}</span>`).join("")}</div>`;
  const seg = (k, liste, v) => `<div class="seg" role="group" data-o="${k}">${liste.map(([x, l]) => `<button type="button" data-v="${x}" class="${String(x) === String(v) ? "on" : ""}" aria-pressed="${String(x) === String(v)}">${l}</button>`).join("")}</div>`;
  const sw = (k, t) => `<label class="switch"><input type="checkbox" data-o="${k}" ${o[k] ? "checked" : ""}><span class="switch-ui"></span>${t}</label>`;
  const memoriser = () => { const { nomDossier, ...reste } = o; localStorage.setItem(CLE_PRESENTER, JSON.stringify({ niveau, sortie, options: reste })); };
  let m = null;
  const jeton = Math.random().toString(36).slice(2), marque = `<i hidden data-pe="${jeton}"></i>`;
  const ecran1 = () => `${marque}<h2>Présenter aux élèves${aide("Turing reprend la page au niveau de tes élèves : une présentation pour le tableau (une idée par écran, gros texte), une fiche à imprimer qui la suit, ou les deux. Le résultat est rangé dans Mes documents et se modifie comme un document.", "Présenter aux élèves")}</h2>
    ${sortie === "deux" ? etapes(1) : ""}
    <div class="pe-form">
      ${dejaP || dejaF ? `<div class="pe-deja"><span>Déjà préparé${f.niveauPrepare ? ` (${esc(f.niveauPrepare)})` : ""} :</span><span class="colle">${dejaP ? `<button type="button" class="btn small" data-ouvrir="${esc(dejaP.id)}">${picto("presentation")} Présentation</button>` : ""}${dejaF ? `<button type="button" class="btn small" data-ouvrir="${esc(dejaF.id)}">${picto("printer")} Fiche élève</button>` : ""}${dejaC ? `<button type="button" class="btn small" data-ouvrir="${esc(dejaC.id)}">${picto("key-round")} Corrigé</button>` : ""}</span></div>` : ""}
      <h3>Niveau des élèves</h3>
      <div class="seg pe-niv" role="group" aria-label="Niveau des élèves">${NIVEAUX.map((n) => `<button type="button" data-niv="${n}" class="${n === niveau ? "on" : ""}" aria-pressed="${n === niveau}">${n}</button>`).join("")}</div>
      <h3>Créer</h3>
      <div class="seg pe-sortie" role="group" aria-label="Ce que Turing crée">${SORTIES.map(([k, ic, nom, sous]) => `<button type="button" data-sortie="${k}" class="${k === sortie ? "on" : ""}" aria-pressed="${k === sortie}">${picto(ic)}<b>${nom}</b><small>${sous}</small></button>`).join("")}</div>
      <div class="form-actions">${sortie === "deux" ? `<button type="button" class="primary" data-suivant>Suivant ${picto("arrow-right")}</button>` : `<button type="button" class="primary" data-preparer>${picto("wand-sparkles")} ${dejaP || dejaF ? "Refaire" : "Préparer"}</button>`}</div>
    </div>`;
  const ecran2 = () => `${marque}<h2>Présenter aux élèves</h2>${etapes(2)}
    <div class="pe-form">
      <div class="pe-bloc"><h3>${picto("presentation")} Présentation au tableau</h3>
        <div class="pe-ligne"><b>Longueur</b>${seg("ecrans", [[5, "Courte · 5 écrans"], [8, "Normale · 8"], [12, "Détaillée · 12"]], o.ecrans)}</div>
        ${sw("retenir", "Écran « À retenir » à la fin")}</div>
      <div class="pe-lien">${picto("arrow-down")}<span>La fiche reprend les parties de la présentation</span></div>
      <div class="pe-bloc"><h3>${picto("printer")} Fiche élève</h3>
        <div class="pe-ligne"><b>Exercices</b><div class="pe-chips" role="group" aria-label="Exercices">${EXOS.map(([k, l]) => `<button type="button" data-exo="${k}" class="${o.exercices.includes(k) ? "on" : ""}" aria-pressed="${o.exercices.includes(k)}">${l}</button>`).join("")}</div></div>
        <div class="pe-ligne"><b>Longueur</b>${seg("pages", [[1, "1 page"], [2, "2 pages"]], o.pages)}</div>
        <div class="pe-ligne"><b>Lien avec l'écran</b>${seg("lien", [["parties", "Une partie par écran"], ["bilan", "Bilan à la fin"]], o.lien)}</div>
        ${sw("numeros", "Numéro de l'écran à côté de chaque exercice")}
        ${sw("corrige", "Corrigé (document à part)")}</div>
      <div class="pe-bloc"><h3>${picto("folder-open")} Rangement</h3>
        ${sw("dossier", "Mettre les deux dans un dossier")}
        <div class="pe-ligne pe-nom"${o.dossier ? "" : " hidden"}><b>Nom du dossier</b><input data-nom value="${esc(o.nomDossier)}" maxlength="60" aria-label="Nom du dossier"></div></div>
      <p class="err pe-err" hidden></p>
      <div class="form-actions"><button type="button" class="ghost" data-retour>${picto("arrow-left")} Retour</button><button type="button" class="primary" data-preparer>${picto("wand-sparkles")} Préparer</button></div>
    </div>`;
  // Vrai si la fenêtre montre encore cet assistant (elle a pu être fermée, ou prise par une autre fenêtre).
  const afficher = (html) => { if (!m || modal.hidden || !m.querySelector(`[data-pe="${jeton}"]`)) return false; m.innerHTML = html; m.classList.add("pe-modal"); return true; };
  // Écran « C'est prêt » : chaque document, où le retrouver, et ce qu'on peut en faire.
  const ecran3 = (r) => {
    const ligne = (x, ic, sous, act) => `<div class="pe-doc">${picto(ic)}<div><b>${esc(x.titre)}</b><small>${sous}</small><span class="pe-ou">${picto("folder-open")} ${esc(r.ou)}</span></div><span class="colle">${act}</span></div>`;
    const modif = (x) => `<button type="button" class="btn small" data-modifier="${esc(x.id)}">${picto("square-pen")} Modifier</button>`;
    const n = r.xp ? diapositives(r.xp.html).length : 0;
    return `${marque}<h2>C'est prêt</h2>${etapes(3)}<div class="pe-form">
      ${r.xp ? ligne(r.xp, "presentation", `Présentation au tableau · ${n} écran${n > 1 ? "s" : ""}`, `<button type="button" class="btn primary small" data-presenter="${esc(r.xp.id)}">${picto("presentation")} Présenter</button>${modif(r.xp)}`) : ""}
      ${r.xf ? ligne(r.xf, "printer", `Fiche à imprimer${r.xp ? (o.lien === "bilan" ? " · bilan de la présentation" : ` · suit les ${n} écrans`) : ""}`, `<button type="button" class="btn primary small" data-imprimer="${esc(r.xf.id)}">${picto("printer")} Imprimer</button>${modif(r.xf)}`) : ""}
      ${r.xc ? ligne(r.xc, "key-round", "Corrigé de la fiche", `<button type="button" class="btn primary small" data-imprimer="${esc(r.xc.id)}">${picto("printer")} Imprimer</button>${modif(r.xc)}`) : ""}
      <p class="hint">Tu les retrouves aussi depuis le site : « Présenter aux élèves » propose de les rouvrir.${r.cout ? ` ${r.cout} crédit${r.cout > 1 ? "s" : ""} utilisé${r.cout > 1 ? "s" : ""}.` : ""}</p>
      <div class="form-actions"><button type="button" class="ghost" data-close>Fermer</button></div></div>`;
  };
  const lancer = async () => {
    memoriser();
    if (sortie !== "deux") { closeModal(); return lancerPreparation(f, bouton, ouvrir, niveau, sortie); }
    const reglages = { ...o, nomDossier: o.nomDossier.trim() || f.nom || "Présentation" };
    const attente = `${marque}<h2>Présenter aux élèves</h2>${etapes(3)}<div class="pe-form pe-attente"><span class="pe-roue" aria-hidden="true"></span><p><b>Turing prépare la présentation et la fiche…</b><br>Cela prend souvent moins d'une minute. Tu peux fermer cette fenêtre : les documents seront rangés dans Mes documents.</p></div>`;
    // L'accord pour Turing (une seule fois) prend la fenêtre : on la rouvre ensuite sur l'attente.
    if (localStorage.getItem("bagaschool-ia-accord") !== "1") {
      closeModal();
      if (!(await demanderAccord(openModal, closeModal))) return;
      monter(attente);
    } else afficher(attente);
    lancerPreparation(f, bouton, ouvrir, niveau, sortie, reglages, {
      pret: (r) => { if (!afficher(ecran3(r))) { toast(`Présentation et fiche élève prêtes, dans ${r.ou}.`); } },
      erreur: (t) => { if (afficher(ecran2())) { const e = m.querySelector(".pe-err"); e.textContent = t; e.hidden = false; } else toast(t); },
    });
  };
  const monter = (html) => openModal(html, (x) => {
    m = x; m.classList.add("pe-modal");
    // Un seul écouteur, posé sur la fenêtre et retiré quand elle se ferme (la fenêtre est réutilisée par l'app).
    const clic = async (e) => {
      if (!m.querySelector(`[data-pe="${jeton}"]`)) return;
      const n = e.target.closest("[data-niv]"), so = e.target.closest("[data-sortie]"), ov = e.target.closest("[data-ouvrir]");
      const sg = e.target.closest("[data-o] [data-v]"), ex = e.target.closest("[data-exo]");
      if (n) { niveau = n.dataset.niv; m.querySelectorAll("[data-niv]").forEach((b) => { b.classList.toggle("on", b === n); b.setAttribute("aria-pressed", b === n); }); }
      if (so) { sortie = so.dataset.sortie; afficher(ecran1()); }
      if (sg) { const k = sg.parentElement.dataset.o; o[k] = typeof o[k] === "number" ? +sg.dataset.v : sg.dataset.v; sg.parentElement.querySelectorAll("[data-v]").forEach((b) => { b.classList.toggle("on", b === sg); b.setAttribute("aria-pressed", b === sg); }); }
      if (ex) { const k = ex.dataset.exo, on = !o.exercices.includes(k); if (!on && o.exercices.length === 1) return; o.exercices = on ? [...o.exercices, k] : o.exercices.filter((y) => y !== k); ex.classList.toggle("on", on); ex.setAttribute("aria-pressed", on); }
      if (ov) { const d = [dejaP, dejaF, dejaC].find((y) => y?.id === ov.dataset.ouvrir); closeModal(); if (d) ouvrir(d.id, d); }
      if (e.target.closest("[data-suivant]")) afficher(ecran2());
      if (e.target.closest("[data-retour]")) afficher(ecran1());
      if (e.target.closest("[data-preparer]")) lancer();
      const pr = e.target.closest("[data-presenter]"), im = e.target.closest("[data-imprimer]"), mo = e.target.closest("[data-modifier]");
      if (pr) { const d = await numLire(pr.dataset.presenter).catch(() => null); closeModal(); if (d) ouvrir(d.id, d); }
      if (im) { const d = await numLire(im.dataset.imprimer).catch(() => null); if (d) imprimerRedaction(d); }
      if (mo) { closeModal(); location.hash = `#/rediger/${mo.dataset.modifier}`; }
    };
    const change = (e) => {
      if (!m.querySelector(`[data-pe="${jeton}"]`)) return;
      const c = e.target.closest("input[data-o]"); if (c) { o[c.dataset.o] = c.checked; if (c.dataset.o === "dossier") { const l = m.querySelector(".pe-nom"); if (l) l.hidden = !c.checked; } }
      const t = e.target.closest("[data-nom]"); if (t) o.nomDossier = t.value;
    };
    m.addEventListener("click", clic); m.addEventListener("change", change); m.addEventListener("input", change);
    onModalClose = () => { x.removeEventListener("click", clic); x.removeEventListener("change", change); x.removeEventListener("input", change); };
  });
  monter(ecran1());
}
// reglages (« Les deux » guidé, v0.266) : options envoyées à Turing + dossier commun ; suivi : { pret(r), erreur(texte) }
// remplace les messages et l'ouverture automatique (l'écran « C'est prêt » s'en charge).
async function lancerPreparation(f, bouton, ouvrir, niveau, sortie, reglages = null, suivi = null) {
  const echec = (t) => (suivi ? suivi.erreur(t) : toast(t));
  if (!iaVisible()) return echec(compte.configure() ? ERREURS_SITE.acces : "Turing n'est pas disponible sur cette installation.");
  if (!navigator.onLine) return echec(ERREURS_SITE.reseau);
  if (!(await compte.session().catch(() => null))) return echec(ERREURS_SITE.session);
  if (!(await demanderAccord(openModal, closeModal))) return suivi?.erreur("Il faut accepter l'envoi de la page à Turing pour continuer.");
  const avant = bouton?.innerHTML;
  if (bouton) { bouton.disabled = true; bouton.classList.add("dc-attente"); bouton.innerHTML = `${picto("wand-sparkles")}<span>Turing prépare…</span>`; }
  const finir = () => { if (bouton?.isConnected) { bouton.disabled = false; bouton.classList.remove("dc-attente"); bouton.innerHTML = avant; } };
  let data = null;
  try {
    const c = await compte.client();
    const { dossier, nomDossier, ...options } = reglages ?? {};
    const r = await c.functions.invoke("preparer-site", { body: { url: f.lien, niveau, sortie, ...(reglages ? { options } : {}) } });
    data = r.error ? await r.error.context?.json?.().catch(() => null) ?? { erreur: "ia_erreur" } : r.data;
  } catch { data = { erreur: navigator.onLine ? "ia_erreur" : "reseau" }; }
  const veutP = sortie !== "fiche", veutF = sortie !== "tableau", veutC = veutF && !!reglages?.corrige;
  if ((veutP && !data?.contenu) || (veutF && !data?.fiche)) { finir(); return echec(ERREURS_SITE[data?.erreur] ?? "Turing n'a pas pu préparer la page. Réessaie dans un moment."); }
  const photos = {};
  for (const p of data.photos ?? []) { const u = await reduireImage(p.type, p.data); if (u) photos[p.n] = u; }
  // Rangement : à côté du lien, ou dans un dossier commun (créé dans le dossier du lien, ou repris s'il existe déjà).
  let dos = { id: f.dossierId || "", nom: f.dossier || "" };
  if (reglages?.dossier) {
    const tous = await res.listerDossiers().catch(() => []);
    dos = tous.find((d) => d.nom === reglages.nomDossier && (d.parent || "") === (f.dossierId || "")) ?? await res.creerDossier(reglages.nomDossier, f.dossierId || "");
  }
  const creer = async (cle, cats) => {
    const d = documentDepuisSite(data, photos, { cle, niveau });
    const x = nouveauDoc({ titre: d.titre, html: d.html, mise: d.mise, cats, dossierId: dos.id, dossier: dos.nom });
    x.source = f.lien; x.lienId = f.id; x.niveau = niveau; if (d.presentation) x.presentation = true;
    await numEnregistrer(x); return x;
  };
  const xp = veutP ? await creer("contenu", ["projeter"]) : null, xf = veutF ? await creer("fiche", []) : null;
  const xc = veutC && data.corrige ? await creer("corrige", ["prive"]) : null;
  const g = await res.lire(f.id).catch(() => null);
  for (const y of [g, f]) { if (!y) continue; if (xp) y.prepare = xp.id; if (xf) y.fiche = xf.id; y.corrige = xc?.id; y.niveauPrepare = niveau; }
  if (g) await res.enregistrer(g);
  finir();
  if (suivi) {
    const tous = await res.listerDossiers().catch(() => []);
    const ou = ["Mes documents", ...res.chemin(tous, dos.id).map((d) => d.nom)].join(" › ");
    return suivi.pret({ xp, xf, xc, ou, cout: data.cout || 0 });
  }
  const cout = data.cout ? ` (${data.cout} crédit${data.cout > 1 ? "s" : ""})` : "";
  toast(xp && xf ? `Présentation et fiche élève prêtes${cout}. La fiche est dans Mes documents, à côté du lien.` : xp ? `Présentation prête${cout}. Tu peux la modifier dans Mes documents.` : `Fiche élève prête${cout}.`);
  const montrer = xp ?? xf; ouvrir(montrer.id, montrer);
}
// v0.265 : copie hors ligne d'un site (Kiara, 2026-12-15 : « rendre le truc dispo hors ligne, activé par défaut, peut se
// changer dans les préférences »). La fonction preparer-site (mode "copie", sans IA ni crédit) renvoie le texte de la page
// et ses images ; la copie (HTML propre, images réduites en JPEG) est rangée dans le lien (f.copie) et s'affiche sans
// internet. forcer = vrai : demandée par le bouton (sinon seulement si la préférence est active, sans message d'erreur).
const copiesEnCours = new Map();
function copierSite(f, forcer = false) {
  if (!forcer && pref("siteHorsLigne") === "non") return Promise.resolve(null);
  if (copiesEnCours.has(f.id)) return copiesEnCours.get(f.id);
  const p = (async () => {
    const dire = (t) => { if (forcer) toast(t); return null; };
    if (!navigator.onLine) return dire(ERREURS_SITE.reseau);
    if (!compte.configure() || !(await compte.session().catch(() => null))) return dire("Connecte-toi à ton compte pour garder des sites hors ligne.");
    let data = null;
    try {
      const c = await compte.client();
      const r = await c.functions.invoke("preparer-site", { body: { url: f.lien, mode: "copie" } });
      data = r.error ? await r.error.context?.json?.().catch(() => null) ?? { erreur: "ia_erreur" } : r.data;
    } catch { data = null; }
    if (!data?.texte) return dire(ERREURS_SITE[data?.erreur] ?? "La copie du site n'a pas pu être faite. Réessaie dans un moment.");
    const photos = {};
    for (const ph of data.photos ?? []) { const u = await reduireImage(ph.type, ph.data); if (u) photos[ph.n] = u; }
    const html = htmlCopieSite(data, photos);
    const copie = { titre: data.titre || f.nom, html, le: new Date().toISOString(), poids: html.length };
    const g = await res.lire(f.id).catch(() => null);
    if (!g) return null;
    g.copie = copie; await res.enregistrer(g);
    if (forcer) toast(`Copie gardée sur l'appareil (${(copie.poids / 1e6).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} Mo) : le site s'affiche même sans internet.`);
    return copie;
  })().finally(() => copiesEnCours.delete(f.id));
  copiesEnCours.set(f.id, p);
  return p;
}
async function viewRessource(id) {
  const f = await res.lire(id).catch(() => null);
  if (!f) return notFound();
  setTitle(f.nom);
  const g = res.genre(f), url = f.blob ? URL.createObjectURL(f.blob) : "";
  // PDF et images : la visionneuse de l'outil Projeter un document (pages, encre attachée à chaque page). v0.257 : liens aussi.
  const visio = g === "pdf" || g === "image" || g === "youtube" || g === "site" || g === "video"; // v0.268 : vidéo = lecteur js/cinema.js
  const ouvrirAilleurs = `<a class="btn ghost" href="${url}" download="${esc(f.nom)}" target="_blank" rel="noopener">Ouvrir avec une autre application</a>`;
  const contenu = visio ? ""
    : g === "audio" ? `<div class="tool-center"><span class="rs-ico big">${picto("music")}</span><audio src="${url}" controls></audio></div>`
    : `<div class="tool-center rs-autre"><span class="rs-ico big">${res.ICONES[g]}</span><p>${g === "diapo" ? "Le navigateur ne peut pas afficher un diaporama PowerPoint ou Keynote. Pour le projeter ici, enregistre-le en PDF (Fichier > Exporter > PDF) et ajoute le PDF. Tu peux aussi l'ouvrir avec ton logiciel :" : "Ce type de fichier ne s'affiche pas dans le navigateur. Tu peux l'ouvrir avec ton logiciel :"}</p>${ouvrirAilleurs}</div>`;
  app.innerHTML = `
    <section class="board rs-board" id="board" style="--tile:#e8e3ff">
      <header class="board-head">
        <a href="#/ressources" class="round-btn" aria-label="Retour à mes ressources">←</a>
        <h2><span>${res.ICONES[g]}</span> ${esc(f.nom)}</h2>
        ${rsCats(f, "rs-cats-tete")}
        ${visio && url ? `<a class="round-btn" href="${url}" download="${esc(f.nom)}" target="_blank" rel="noopener" aria-label="Ouvrir avec une autre application" title="Ouvrir avec une autre application">${picto("download")}</a>` : ""}
        ${g === "youtube" ? `<a class="round-btn" href="${esc(f.lien)}" target="_blank" rel="noopener noreferrer" aria-label="Ouvrir sur YouTube" title="Ouvrir sur YouTube">${picto("external-link")}</a>` : ""}
        <button class="round-btn" id="fs" aria-label="Plein écran" title="Plein écran">${picto("maximize")}</button>
      </header>
      <div class="board-body rs-corps ${visio ? "rs-visio" : ""}" id="tool">${contenu}</div>
    </section>`;
  // v0.263 : « Présenter aux élèves » montre la présentation créée en diaporama, à la place du site ; « Le site » y revient.
  let finVisio = null;
  const montrerSite = () => { finVisio?.(); finVisio = visionneuse($("#tool"), f, { copier: copierSite, ...(VERSION_TABLEAU ? { preparer: (doc, b) => preparerSite(doc, b, ouvrirCree) } : {}) }); };
  const ouvrirCree = async (idDoc, d) => {
    d ??= await numLire(idDoc).catch(() => null);
    if (!d?.presentation || !$("#tool")) { location.hash = `#/rediger/${idDoc}`; return; }
    finVisio?.();
    finVisio = presenter($("#tool"), d, { fin: `<span class="colle"><button type="button" class="dc-btn" data-a="site" title="Revenir au site">${picto("globe")}<span>Le site</span></button><a class="dc-btn" href="#/rediger/${esc(d.id)}" title="Modifier la présentation">${picto("square-pen")}<span>Modifier</span></a>${f.fiche ? `<a class="dc-btn" href="#/rediger/${esc(f.fiche)}" title="Ouvrir la fiche élève pour l'imprimer">${picto("printer")}<span>Fiche élève</span></a>` : ""}</span>` });
    $("#tool").querySelector('[data-a="site"]').onclick = montrerSite;
  };
  if (visio) montrerSite();
  const finAnnot = visio ? null : installerAnnotation($("#board"));
  const finTap = tapFiable($("#board")), finBarre = installerBarre($("#board"), ctxBarre);
  // Catégories du document ouvert : mêmes logos que sur sa miniature.
  $("#board .board-head").addEventListener("click", async (e) => {
    const t = e.target.closest("[data-cat]"); if (!t) return;
    const box = t.closest("[data-cats]"), g2 = await basculerCat(f.id, t.dataset.cat); if (g2) box.outerHTML = rsCats(g2, "rs-cats-tete");
  });
  $("#fs").onclick = () => { const b = $("#board"); if (document.fullscreenElement) document.exitFullscreen?.(); else { try { (b.requestFullscreen || b.webkitRequestFullscreen)?.call(b)?.catch?.(() => {}); } catch {} } };
  toolCleanup = () => { finBarre(); finAnnot?.(); finVisio?.(); finVisio = null; finTap(); if (url) setTimeout(() => URL.revokeObjectURL(url), 1000); };
}

// ---------- partager ma journée (js/partage.js) ----------
const ctxPartage = () => ({ app, state, eleves: elevesClasse, save, esc, $, $$, fmtLong, fmtCourt, capit, addDays, isoLocal, JOURS_JS, prochainJourClasse, compte, qrcode, creneauxDuJour, compById });

// ---------- profil de classe (niveaux, jours, zone, remplaçant·e) ----------
// Utilisé par la carte « Pour bien démarrer » de l'accueil et par le parcours d'invitation.
// Niveaux : école (reglages.niveaux, PS à CM2) et collège (reglages.college.espagnol, 6e à 3e ; seule matière pour l'instant).
// L'app n'affiche que ce qui correspond aux niveaux cochés (outils, APC, horaires officiels). Rien coché = tout affiché.
const NIVEAUX_CLASSE = ["CP", "CE1", "CE2", "CM1", "CM2"];
const niveauxEspagnol = () => (state.reglages.college?.espagnol ?? []).filter((n) => NIVEAUX_ES.includes(n));
const aDesNiveaux = () => niveauxClasse().length > 0 || niveauxEspagnol().length > 0;
const collegeSeul = () => !niveauxClasse().length && niveauxEspagnol().length > 0;
function champsProfil() {
  const r = state.reglages, jours = r.jours ?? ["Lundi", "Mardi", "Jeudi", "Vendredi"], niv = r.niveaux ?? [], es = niveauxEspagnol();
  const cases = (liste, coches) => liste.map((n) => `<label><input type="checkbox" value="${n}" ${coches.includes(n) ? "checked" : ""}> ${n}</label>`).join("");
  return `<h4>Mes niveaux${aide(`Coche tout ce que tu enseignes : l'app n'affiche que ce qui te concerne. Tu peux changer quand tu veux.`)}</h4>
    <div class="niv-groupe"><span class="niv-titre">Maternelle</span><div class="days-pick niv-pick">${cases(NIVEAUX_MAT, niv)}</div></div>
    <div class="niv-groupe"><span class="niv-titre">Élémentaire</span><div class="days-pick niv-pick">${cases(NIVEAUX_CLASSE, niv)}</div></div>
    <div class="niv-groupe"><span class="niv-titre">Collège · espagnol</span><div class="days-pick es-pick">${cases(NIVEAUX_ES, es)}</div></div>
    <h4>Jours de classe</h4>
    <div class="days-pick jours-pick">${JOURS.map((d) => `<label><input type="checkbox" value="${d}" ${jours.includes(d) ? "checked" : ""}> ${d}</label>`).join("")}</div>
    <h4>Zone de vacances</h4>
    <div class="seg" id="bvZone">${["A", "B", "C"].map((z) => `<button type="button" data-zone="${z}" class="${r.zone === z ? "on" : ""}">Zone ${z}</button>`).join("")}</div>
    <label class="check" style="margin-top:12px"><input type="checkbox" id="pfRemp" ${r.remplacant ? "checked" : ""}> Je suis remplaçant·e (affiche « Mes remplacements » sur l'accueil)</label>`;
}
function lireProfil(root) {
  const r = state.reglages, coches = (sel) => [...root.querySelectorAll(`${sel} input:checked`)].map((i) => i.value);
  const j = coches(".jours-pick"); if (j.length) r.jours = j;
  r.niveaux = coches(".niv-pick");
  if (root.querySelector(".es-pick")) {
    r.college = { ...(r.college ?? {}), espagnol: coches(".es-pick") };
    // Les outils d'espagnol s'ouvrent sur une classe cochée.
    if (r.college.espagnol.length && !r.college.espagnol.includes(localStorage.getItem(CLE_NIV_ES))) localStorage.setItem(CLE_NIV_ES, r.college.espagnol[0]);
  }
  const z = root.querySelector("#bvZone .on")?.dataset.zone; if (z) r.zone = z;
  r.remplacant = !!root.querySelector("#pfRemp")?.checked;
  // Au tableau : on revient à « mes niveaux » si le filtre choisi n'en fait plus partie ; les jeux s'ouvrent sur un niveau coché.
  const filtre = localStorage.getItem(CLE_NIV_OUTILS) || "";
  if (filtre && !r.niveaux.includes(filtre)) localStorage.setItem(CLE_NIV_OUTILS, "");
  if (r.niveaux.length && !r.niveaux.includes(niveauJeux())) choisirNiveau(r.niveaux[0]);
}
// Résumé du profil de classe (Mes élèves) : niveaux, jours, zone.
function resumeProfil() {
  const r = state.reglages, nivs = [...niveauxClasse(), ...(niveauxEspagnol().length ? [`espagnol ${niveauxEspagnol().join(", ")}`] : [])];
  return [nivs.length ? nivs.join(", ") : "Niveaux non précisés", (r.jours ?? []).map((j) => j.slice(0, 3).toLowerCase()).join(" "), r.zone ? `zone ${r.zone}` : "zone non choisie", r.remplacant ? "remplaçant·e" : ""].filter(Boolean).map(esc).join(" · ");
}
function ouvrirProfil() {
  openModal(`<h2>Ma classe</h2><p class="hint">Tu pourras tout changer plus tard dans Mes élèves.</p>${champsProfil()}
    <div class="row" style="justify-content:flex-end;margin-top:16px"><button class="ghost" data-close>Annuler</button><button class="primary" id="pfOk">Enregistrer</button></div>`, (m) => {
    m.onclick = async (e) => {
      const z = e.target.closest("[data-zone]");
      if (z) { m.querySelectorAll("#bvZone button").forEach((b) => b.classList.toggle("on", b === z)); return; }
      if (e.target.closest("[data-close]")) return closeModal();
      if (e.target.closest("#pfOk")) { lireProfil(m); await save("reglages"); closeModal(true); route(); }
    };
  });
}
// Carte « Pour bien démarrer » : remplace les bandeaux du premier lancement, disparaît une fois tout fait ou masquée.
function carteDemarrage() {
  const r = state.reglages;
  if (r._demarrageMasque) return "";
  const etapes = [
    [!!(aDesNiveaux() && r.zone), "Ma classe", "mes niveaux, jours, zone", `<button type="button" class="dm-go" id="dmProfil">`],
    [state.edt.length > 0, "Mon emploi du temps", "pour voir ta journée ici", `<a class="dm-go" href="#/edt">`],
    [state.eleves.length > 0, "Mes élèves", "les prénoms suffisent", `<a class="dm-go" href="#/classe">`],
    [!!r._outilEssaye, "Un outil au tableau", "le minuteur, par exemple", `<a class="dm-go" href="#/outils">`],
  ];
  const faites = etapes.filter(([ok]) => ok).length;
  if (faites === etapes.length) return "";
  const installee = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  return `<section class="demarrage">
    <div class="dm-tete"><h3>Pour bien démarrer <span class="hint">${faites}/${etapes.length}</span></h3><button type="button" class="link" id="dmX">Masquer</button></div>
    <ol>${etapes.map(([ok, t, d, ouvre], k) => `<li class="${ok ? "fait" : ""}">${ouvre}<b class="dm-n">${ok ? "✓" : k + 1}</b><span>${t}<small>${d}</small></span>${ouvre.startsWith("<a") ? "</a>" : "</button>"}</li>`).join("")}</ol>
    <p class="dm-pied">${installee ? "" : `<a href="#/aide">${picto("monitor-smartphone")} Installer l'app et projeter au tableau</a>`}</p>
  </section>`;
}
function brancherDemarrage() {
  $("#dmProfil")?.addEventListener("click", ouvrirProfil);
  $("#dmX")?.addEventListener("click", () => { state.reglages._demarrageMasque = true; save("reglages"); route(true); });
}

// ---------- navigation : 5 sections ----------
// Chaque page appartient à une section. Le menu (PC) et la barre du bas (téléphone) n'affichent que les sections ;
// les pages de la section active apparaissent dessous (PC) et en onglets en haut de page.
// ---------- visite rapide de l'app (fin de l'accueil guidé, ou Moi › Revoir la visite) ----------
// Même moteur que la visite de Mon tableau (js/visite.js). Vise le menu visible : barre latérale (PC) ou barre du bas (téléphone).
function visiteApp() {
  if (document.querySelector(".vg")) return;
  if (!/^#\/?(accueil)?$/.test(location.hash || "#/")) { location.hash = "#/accueil"; setTimeout(visiteApp, 500); return; }
  // Le menu latéral existe aussi sur téléphone (replié hors de l'écran) : on prend le lien réellement à l'écran.
  const aLecran = (el) => { const r = el.getBoundingClientRect(); return r.width > 2 && r.right > 0 && r.left < innerWidth && r.bottom > 0 && r.top < innerHeight; };
  const nav = (page) => () => [...document.querySelectorAll(`#sidebar a[href="#/${page}"], #tabbar a[href="#/${page}"]`)].find(aLecran) ?? null;
  const ici = (sel) => () => { const el = document.querySelector(sel); if (el && !aLecran(el)) el.scrollIntoView({ block: "center" }); return el; };
  lancerVisite([
    { icone: ico("bienvenue"), titre: "Petit tour de BagaSchool", texte: "L'app est rangée en 6 parties. Voici où trouver chaque chose." },
    { cible: nav("accueil"), icone: ico("sec-aujourdhui"), titre: "Tableau de bord", texte: "Ta journée de classe : le cahier journal, l'appel et la cantine, les devoirs. C'est la page qui s'ouvre au lancement." },
    { cible: ici(".home-grid .panel"), icone: picto("calendar-days"), titre: "Ta journée", texte: "Les créneaux du jour s'affichent ici, d'après ton emploi du temps. Celui en cours est mis en avant." },
    { cible: nav("outils"), icone: ico("sec-tableau"), titre: "Au tableau", texte: "Les outils à projeter (minuteur, rituels, calcul posé, jeux…) et Mon tableau, pour composer ton écran avec plusieurs outils." },
    { cible: nav("ressources"), icone: ico("documents"), titre: "Mes documents", texte: "Tes PDF, images et vidéos de classe, rangés en dossiers. Ajoute un fichier ou numérise une feuille ; les logos sur chaque document disent s'il s'ouvre au tableau." },
    { cible: nav("preparer"), icone: ico("sec-preparer"), titre: "Préparer", texte: "Programmations, emploi du temps, fiches de préparation et exercices à imprimer." },
    { cible: nav("classe"), icone: ico("sec-eleves"), titre: "Mes élèves", texte: "La liste de ta classe, les évaluations, les résultats, le comportement et les APC." },
    { cible: nav("moi"), icone: ico("sec-moi"), titre: "Moi", texte: "Tes réglages et ton compte, le lien avec ton autre appareil, le calendrier, le Support pour écrire à la développeuse et les invitations pour tes collègues." },
    { icone: ico("fete"), titre: "À toi de jouer", texte: "Tu peux revoir cette visite quand tu veux : Moi › Revoir la visite." },
  ], { libelleFin: "Terminer" });
}

const SECTIONS = [
  { id: "aujourdhui", ico: ico("sec-aujourdhui"), nom: "Tableau de bord", court: "Accueil", accueil: "accueil", pages: [["accueil", "Ma journée"], ["journal", "Cahier journal"], ["appel", "Appel"], ["devoirs", "Devoirs"]], aussi: ["partager"] },
  { id: "tableau", ico: ico("sec-tableau"), nom: "Au tableau", accueil: "outils", pages: [["montableau", "Mon tableau"], ["outils", "Outils"], ["telecommande", "Télécommande"]] },
  { id: "documents", ico: ico("documents"), nom: "Mes documents", court: "Documents", accueil: "ressources", aussi: ["rediger"], pages: [["ressources", "Mes documents"], ["editer", "Éditer"], ["numeriser", "Numériser"]] },
  { id: "preparer", ico: ico("sec-preparer"), nom: "Préparer", accueil: "preparer", pages: [["programmations", "Programmation"], ["progression", "Progression"], ["edt", "Emploi du temps"], ["fiches", "Fiches de prép"], ["imprimer", "À imprimer"]] },
  { id: "eleves", ico: ico("sec-eleves"), nom: "Mes élèves", accueil: "classe", pages: [["classe", "Élèves"], ["plan", "Plan de classe"], ["evaluations", "Évaluations"], ["suivi", "Résultats"], ["comportement", "Comportement"], ["carnet", "Carnet de suivi"], ["apc", "APC"]] },
  { id: "moi", ico: ico("sec-moi"), nom: "Moi", accueil: "moi", pages: [["remplacements", "Mes remplacements"], ["calendrier", "Calendrier"], ["competences", "Compétences"], ["preferences", "Mes préférences"], ["reglages", "Mon compte"], ["lier", "Lier un appareil"], ["messages", "Messages"], ["inviter", "Inviter des collègues"], ["aide", "Installer et projeter"]], aussi: ["connexion", "credits"] },
];
const sectionDe = (page) => SECTIONS.find((s) => s.accueil === page || s.pages.some(([p]) => p === page) || s.aussi?.includes(page));
// Pages dont l'identifiant est une date ou un filtre : on garde les onglets de section.
const AVEC_ONGLETS = ["journal", "appel", "devoirs", "suivi", "comportement", "plan"];
// Pages propres à l'école, masquées quand seul le collège est coché.
const PAGES_ECOLE = new Set(["apc"]);
// Carnet de suivi (v0.247) : seulement avec une classe de maternelle.
const pagesDe = (s) => s.pages.filter(([p]) => !(collegeSeul() && PAGES_ECOLE.has(p)) && (p !== "carnet" || aMaternelle()));
// Lien discret vers la page de l'aide (site/aide) qui explique l'endroit où l'on est, à côté du titre de la barre du haut.
const GUIDE = { accueil: "cahier-journal#ma-journee", journal: "cahier-journal", appel: "appel-devoirs#appel", devoirs: "appel-devoirs#devoirs", partager: "appel-devoirs#partager",
  outils: "outils", montableau: "mon-tableau", telecommande: "telecommande#piloter", ressources: "documents", rediger: "rediger", editer: "documents#editer", numeriser: "documents#numeriser",
  preparer: "programmations", programmations: "programmations", progression: "programmations", edt: "emploi-du-temps", fiches: "fiches", imprimer: "imprimer",
  classe: "eleves", evaluations: "evaluations", suivi: "evaluations#resultats", comportement: "eleves#comportement", apc: "eleves#apc",
  moi: "reglages#moi", remplacements: "calendrier#remplacements", calendrier: "calendrier", competences: "calendrier#competences", preferences: "preferences", reglages: "reglages#compte", lier: "synchro#relier", messages: "reglages#support", inviter: "reglages#inviter", aide: "reglages#installer", assistant: "turing" };
const GUIDE_OUTIL = { fluence: "evaluations#fluence", telecommande: "telecommande#piloter" };
function majGuide(page, id) {
  let a = $("#guideLien");
  if (!a) {
    a = document.createElement("a"); a.id = "guideLien"; a.className = "aide-guide no-print"; a.target = "_blank"; a.rel = "noopener";
    a.innerHTML = picto("book-open"); ($(".titre-aide") || $("#viewTitle")).after(a);
  }
  const cle = page === "outils" && id ? (GUIDE_OUTIL[id] || "outils#ouvrir") : GUIDE[page];
  a.hidden = !cle;
  if (!cle) return;
  const [f, ancre] = cle.split("#");
  a.href = `site/aide/${f}.html${ancre ? "#" + ancre : ""}`;
  a.title = "Le guide de cette page, avec une vidéo (nouvel onglet)"; a.setAttribute("aria-label", a.title);
}
// Messages non lus (réponses pour une prof, nouveaux messages pour l'administratrice) : pastille dans le menu.
let nonLusMessages = 0, pageAvantMessages = "#/accueil", navCourante = [];
// Côté prof, l'entrée s'appelle « Support » (une seule conversation, avec l'administratrice) ; côté admin, « Messages ».
// Le rôle est gardé sur l'appareil pour afficher le bon nom tout de suite, puis revérifié auprès du serveur.
let adminConnu = localStorage.getItem("bagaschool-admin") === "1";
// Accès anticipé à l'assistant IA (supabase/ia-suivi.sql), gardé sur l'appareil puis revérifié.
let iaAccesConnu = localStorage.getItem("bagaschool-ia-acces") === "1";
const nomMessages = () => (adminConnu ? "Messages" : "Support");
function rafraichirNonLus() {
  if (!compte.configure()) return;
  compte.estAdmin().then((a) => {
    if (a === adminConnu) return;
    adminConnu = a; localStorage.setItem("bagaschool-admin", a ? "1" : "0");
    majNavigation(...navCourante); majBulleIA();
    if (navCourante[0] === "messages") setTitle(nomMessages());
    if (navCourante[0] === "moi") route(true);
  }).catch(() => {});
  compte.iaMonAcces().then((a) => {
    if (a === iaAccesConnu) return;
    iaAccesConnu = a; localStorage.setItem("bagaschool-ia-acces", a ? "1" : "0");
    majNavigation(...navCourante); majBulleIA();
  }).catch(() => {});
  compte.messagerie.nonLus().then((n) => {
    if (n === nonLusMessages) return;
    nonLusMessages = n; majNavigation(...navCourante);
    const carte = document.querySelector('.big-card[href="#/messages"]');
    if (carte) { carte.querySelector(".n")?.remove(); if (n) carte.insertAdjacentHTML("beforeend", `<span class="n nouveau">${n}</span>`); }
  }).catch(() => {});
}
const pastille = (n) => (n ? `<b class="nav-n" aria-label="${n} non lu${n > 1 ? "s" : ""}">${n}</b>` : "");
function majNavigation(page, id) {
  navCourante = [page, id];
  majGuide(page, id);
  const sec = sectionDe(page);
  const lien = (s, court) => `<a href="#/${s.accueil}" class="${s === sec ? "on" : ""}"><span>${s.ico}</span>${esc(court && s.court || s.nom)}${s.id === "moi" && s !== sec ? pastille(nonLusMessages) : ""}</a>`;
  // Sous les sections : l'aide (guides et vidéos du site), dans un nouvel onglet. Sur téléphone : carte « Aide » dans Moi.
  $("#sidebar").innerHTML = SECTIONS.map((s) => lien(s) + (s === sec ? `<div class="nav-sub">${pagesDe(s).map(([p, nom]) => `<a href="#/${p}" class="${p === page ? "on" : ""}">${esc(p === "messages" ? nomMessages() : nom)}${p === "messages" ? pastille(nonLusMessages) : ""}</a>`).join("")}</div>` : "")).join("")
    + (iaVisible() ? `<div class="ia-sep"></div><a href="#/assistant" id="navIA" class="${page === "assistant" ? "on" : ""}"><span class="ia-secico">${picto("sparkles")}</span>Hey Turing !<small class="ia-nom-ia">IA</small></a>` : "")
    + `<a href="site/aide/" target="_blank" rel="noopener" title="Guides et vidéos, dans un nouvel onglet"><span>${ico("fiche-lecture")}</span>Aide</a>`
    // Comptes administrateurs seulement (le serveur revérifie dans chaque fonction admin).
    + (compte.configure() && adminConnu ? `<a href="#/admin" class="${page === "admin" ? "on" : ""}"><span>${ico("reglages")}</span>Administration</a>` : "");
  // v0.185 : plus de bouton Turing dans la barre du haut sur téléphone, la bulle flottante suffit (son panneau a l'historique).
  $("#tabbar").innerHTML = SECTIONS.map((s) => lien(s, true)).join("");
  // Onglets en haut de page : sur les listes de la section, pas dans un outil ou une fiche ouverte.
  const sn = $("#subnav");
  if (sec && sec.pages.some(([p]) => p === page) && (!id || AVEC_ONGLETS.includes(page))) {
    sn.innerHTML = `<div class="seg">${pagesDe(sec).map(([p, nom]) => `<a class="seg-link ${p === page ? "on" : ""}" href="#/${p}">${esc(p === "messages" ? nomMessages() : nom)}${p === "messages" ? pastille(nonLusMessages) : ""}</a>`).join("")}</div>`;
    sn.hidden = false;
    const seg = sn.firstChild, on = seg.querySelector(".on"); if (on) seg.scrollLeft = on.offsetLeft - 16;
  } else { sn.hidden = true; sn.innerHTML = ""; }
}
// Choix de la classe dans la barre du haut, seulement quand il y en a plusieurs et sur les pages qui en dépendent.
// accueil : le tableau de bord a son propre choix de classe (v0.253).
const PAGES_SANS_CLASSE = new Set(["accueil", "classe", "bienvenue", "connexion", "inscription", "lier", "admin", "voir", "montableau", "preparer", "programmations", "progressions", "edt", "fiches", "moi", "remplacements", "calendrier", "competences", "reglages", "aide", "credits", "ressources", "telecommande", "numeriser", "editer", "rediger", "messages", "inviter"]);
function majClasseSel(page) {
  const box = $("#classeSel"), l = classes();
  box.hidden = l.length < 2 || PAGES_SANS_CLASSE.has(page);
  if (box.hidden) return;
  const sel = box.querySelector("select"), cl = classeActive();
  sel.innerHTML = l.map((c) => `<option value="${c.id}" ${c.id === cl.id ? "selected" : ""}>${esc(c.nom)}</option>`).join("");
  sel.onchange = () => choisirClasse(sel.value);
}
// Pages d'accueil de section, en grandes cartes.
const bigCard = (href, ico, nom, desc, couleur, n) => `<a class="big-card" href="${href}" style="--tile:${couleur}"><span class="ic">${ico}</span><span><b>${esc(nom)}</b><span class="d">${esc(desc)}</span></span>${n ? `<span class="n">${n}</span>` : ""}</a>`;
function viewPreparer() {
  const lundiP = lundiAPreparer(), A = analyseSemaine(lundiP, { retard: true, avance: false, verrous: {}, vides: [] }, 0), av = pctSemaine(A), ap = pctSemaine(A, true);
  app.innerHTML = `<p class="intro">De l'année à la séance : ta programmation devient une progression semaine par semaine, puis des fiches de préparation.</p>
    <button type="button" class="as-entree" id="asOuvrir"><span class="as-mini" style="--p:${av};--q:${ap}"><b>${av}%</b></span>
      <span><b>Préparer ma semaine</b><span class="d">${lundiP > A.today ? "Semaine prochaine" : "Cette semaine"}, du ${fmtCourt(lundiP)} au ${fmtCourt(addDays(lundiP, 4))} · ${A.props ? `${A.props} séance${A.props > 1 ? "s" : ""} prête${A.props > 1 ? "s" : ""} à placer` : av >= 100 ? "tout est prêt" : "voir ce qu'il reste à faire"}</span></span>
      <span class="as-go">${picto("sparkles")} Commencer</span></button>
    <div class="big-cards">
      ${bigCard("#/programmations", ico("programmations"), "Programmation", "Compétences et objectifs de chaque période", "#fff0c2", state.programmations.length)}
      ${bigCard("#/progression", ico("calendrier"), "Progression", "Les objectifs placés semaine par semaine", "#e6f7e3")}
      ${bigCard("#/edt", ico("edt"), "Emploi du temps", "Ta semaine type", "#dff1ff")}
      ${bigCard("#/fiches", ico("fiches"), "Fiches de prép", "Séances, objectifs, compétences", "#ffe3ec", state.fiches.filter((f) => f.genre !== "ateliers").length)}
      ${aMaternelle() ? bigCard("#/fiches/ateliers", ico("groupes"), "Ateliers de la semaine", ateliersDe(lundiAPreparer()) ? `Semaine ${texteSemaine(lundiAPreparer())} : prête` : "Ateliers tournants, groupes, rotation", "#ece8ff") : ""}
      ${bigCard("#/imprimer", ico("imprimer"), "À imprimer", "Des exercices prêts en un clic", "#e6f7e3")}
    </div>`;  $("#asOuvrir").onclick = () => assistantSemaine(lundiP);
}
// ---------- v0.167 : Assistant IA (js/assistant-ia.js, fonction Supabase « assistant ») ----------
// Étape 1 : réservé aux comptes administrateurs (la fonction le vérifie aussi). Le contexte envoyé est construit ici :
// classe (nom, niveaux, nombre d'élèves, jamais les prénoms), période, créneaux de cette semaine et de la suivante,
// séances de la progression prévues ces deux semaines, fiche ouverte. Les propositions ne sont écrites qu'au clic.
const iaVisible = () => compte.configure() && (adminConnu || iaAccesConnu);
const PAS_COURS = /r[ée]cr[ée]|pause|cantine|d[ée]jeuner|repas|accueil|sortie des/i;
function semainesIA() {
  // v0.175 : depuis le cahier journal, la semaine affichée (et la suivante)
  const [, vue, id, sub] = location.hash.split("/"), vu = vue === "journal" ? (id === "semaine" ? sub : id) : "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(vu ?? "")) { const l = lundiDe(vu); return [l, addDays(l, 7)]; }
  if (vue === "edt" && edtDetail && edtLundi) return [edtLundi, addDays(edtLundi, 7)]; // v0.176 : semaine affichée dans l'emploi du temps détaillé
  const t = isoLocal(new Date()), j = new Date(t + "T12:00").getDay();
  const l = j === 0 || j === 6 ? addDays(lundiDe(t), 7) : lundiDe(t);
  return [l, addDays(l, 7)];
}
function creneauxIA(lundis = semainesIA()) {
  const out = [];
  for (const l of lundis) for (let i = 0; i < 6; i++) {
    const d = addDays(l, i);
    if (statutJour(d)) continue;
    for (const s of creneauxDuJour(d)) {
      if (!s.discipline || PAS_COURS.test(s.discipline) || s.ferie) continue;
      const c = state.journal[d]?.creneaux?.[s.id];
      const fiche = c?.ficheId && state.fiches.find((f) => f.id === c.ficheId);
      const contenu = (fiche?.titre || c?.notes || "").trim();
      out.push({ id: `${d}|${s.id}`, date: d, debut: s.debut, fin: s.fin, discipline: s.discipline, ...(s.libelle ? { libelle: s.libelle } : {}), ...(s.niveau ? { niveau: s.niveau } : {}), ...(contenu ? { contenu: contenu.slice(0, 120) } : {}),
        ...(c?.objectif?.trim() ? { objectif: c.objectif.trim().slice(0, 160) } : {}), ...(c?.competences?.length ? { competences: c.competences.slice(0, 8) } : {}),
        ...(fiche ? { fiche: fiche.id } : {}), ...(c?.seance ? { seance: c.seance } : {}), ...(c?.statut || c?.fait ? { statut: c.statut ?? "fait" } : {}), ...(c?.reporteVers ? { reporteeAu: c.reporteVers } : {}) });
    }
  }
  return out;
}
const ficheIA = (f) => ({ titre: f.titre, discipline: f.discipline, domaine: f.domaine, niveau: f.niveau, sequence: f.sequence, numSeance: f.numSeance, duree: f.duree, objectif: f.objectif, ...(f.criteresReussite?.trim() ? { criteresReussite: f.criteresReussite } : {}), materiel: f.materiel,
  phases: (f.phases ?? []).map((p) => ({ type: p.type, titre: p.titre, duree: p.duree, modalite: p.modalite, deroulement: p.deroulement, criteresReussite: p.criteresReussite, differenciation: p.differenciation })),
  traceEcrite: f.traceEcrite });
// v0.178 : les programmations de l'année pour l'assistant. Identifiants « programmation:période:notion » (et « :objectif »),
// les mêmes que dans le cahier journal. Hors de la page Programmation : seulement les titres, pour rester léger.
// v0.228 : hors des pages Programmation et Progression, seules la période en cours et la suivante sont détaillées (les autres :
// leur nombre de notions) ; Turing demande le reste avec consulter. C'était le tiers du contexte, envoyé à chaque demande.
function programmationsIA(detail, toutes = detail) {
  const annee = anneeScolaire(), J = journalFaits(), now = qMaintenant(annee);
  return state.programmations.filter((p) => p.annee === annee).map((p) => ({
    id: p.id, discipline: p.discipline, niveau: p.niveau,
    periodes: p.periodes.map((seqs, pi) => ({
      periode: pi + 1, semaines: semainesPeriode(annee, pi).liste.length,
      etat: now.pi < 0 ? "" : pi < now.pi ? "terminée" : pi > now.pi ? "à venir" : `en cours${now.wi >= 0 ? `, semaine ${now.wi + 1}` : ""}`,
      notions: !toutes && now.pi >= 0 && (pi < now.pi || pi > now.pi + 1) ? seqs.length : seqs.map((sq, si) => {
        const et = sq.seances.map((se, k) => ({ se, k, fait: qEtat(p, pi, si, se, k, J).fait })), n = et.filter((x) => x.fait).length;
        const sems = et.map((x) => x.se.semaine).filter(Number.isInteger);
        const fini = et.length > 0 && n === et.length;
        return { id: `${p.id}:${pi}:${si}`, titre: sq.titre, etat: fini ? "fait" : n ? `${n}/${et.length} faits` : "à faire",
          ...(sems.length ? { semaines: `${Math.min(...sems) + 1}-${Math.max(...sems) + 1}` } : {}),
          ...(detail && !fini && pi >= now.pi ? { objectifs: et.map((x) => ({ id: `${p.id}:${pi}:${si}:${x.k}`, titre: (x.se.titre || "").slice(0, 90), ...(Number.isInteger(x.se.semaine) ? { semaine: x.se.semaine + 1 } : {}), ...(x.fait ? { fait: true } : {}) })) } : { objectifs: et.length }) };
      }),
    })),
  }));
}
// v0.199 : ce que Turing peut demander à l'app quand une information lui manque (outil consulter, « donnees »).
// Jamais les résultats ni le suivi des élèves. Les identifiants sont ceux de ses changements.
const DONNEES_IA = ["fiches", "evaluations", "programmations", "tableaux", "journal", "competences", "findeperiode", "inspection"];
// v0.234 : le point de fin de période, calculé sur l'appareil. Par programmation : les objectifs pas faits (et s'ils sont
// déjà prévus au cahier journal), les cours encore libres avant les vacances, la charge de la période suivante.
function finDePeriodeIA() {
  const annee = anneeScolaire(), now = qMaintenant(annee), t = isoLocal(new Date());
  const pi = now.pi < 0 ? -1 : now.avant ? now.pi - 1 : now.pi;
  if (pi < 0) return { erreur: "Pas de période en cours : le calendrier scolaire n'est pas connu ou l'année n'a pas commencé." };
  const per = semainesPeriode(annee, pi).per, J = journalFaits(), bas = (x) => String(x ?? "").trim().toLowerCase();
  const jours = state.reglages.jours ?? ["Lundi", "Mardi", "Jeudi", "Vendredi"], dates = [];
  if (per) for (let d = t; d <= per.fin && dates.length < 60; d = addDays(d, 1)) if (jours.includes(jourDe(d)) && !statutJour(d)) dates.push(d);
  const suiv = pi + 1 < 5 ? pi + 1 : null;
  const disciplines = state.programmations.filter((p) => p.annee === annee && (p.periodes[pi] ?? []).some((s) => s.seances?.length)).map((p) => {
    const restants = []; let total = 0;
    (p.periodes[pi] ?? []).forEach((s, si) => (s.seances ?? []).forEach((se, k) => { total++; const e = qEtat(p, pi, si, se, k, J);
      if (!e.fait) restants.push({ id: e.cle, notion: (s.titre || "").slice(0, 70), titre: (se.titre || s.titre || "").slice(0, 90), ...(e.prevu && e.prevu >= t ? { prevuLe: e.prevu } : {}) }); }));
    const cours = [], libres = [];
    for (const d of dates) for (const s of creneauxDuJour(d)) {
      if (bas(s.discipline) !== bas(p.discipline) || (s.niveau && p.niveau && s.niveau !== p.niveau)) continue;
      cours.push(d); if (contenuVide(state.journal[d]?.creneaux?.[s.id])) libres.push({ id: `${d}|${s.id}`, date: d, debut: s.debut });
    }
    return { programmation: p.id, discipline: p.discipline, niveau: p.niveau, objectifs: total, faits: total - restants.length, restants, coursRestants: cours.length, creneauxLibres: libres.slice(0, 12),
      ...(suiv != null ? { periodeSuivante: { objectifs: (p.periodes[suiv] ?? []).reduce((n, s) => n + (s.seances?.length ?? 0), 0) } } : {}) };
  });
  return { periode: pi + 1, ...(per ? { fin: per.fin } : {}), joursDeClasseRestants: dates.length, terminee: !!now.avant,
    ...(suiv != null ? { periodeSuivante: { periode: suiv + 1, semaines: semainesPeriode(annee, suiv).liste.length } } : {}),
    disciplines, restantsEnTout: disciplines.reduce((n, x) => n + x.restants.length, 0), objectifsEnTout: disciplines.reduce((n, x) => n + x.objectifs, 0) };
}
function donneesIA(noms, semaine, q = {}) {
  const out = {};
  for (const n of [...new Set((Array.isArray(noms) ? noms : []).map((x) => String(x).trim().toLowerCase()))]) {
    if (n === "fiches") {
      const dans = new Map(); // fiche -> jour du cahier journal qui l'utilise
      for (const [d, j] of Object.entries(state.journal)) for (const c of Object.values(j?.creneaux ?? {})) if (c?.ficheId && !dans.has(c.ficheId)) dans.set(c.ficheId, d);
      out.fiches = state.fiches.slice(0, 200).map((f) => ({ id: f.id, titre: f.titre, discipline: f.discipline, ...(f.domaine ? { domaine: f.domaine } : {}), niveau: f.niveau,
        ...(f.sequence ? { sequence: f.sequence } : {}), ...(f.numSeance ? { numSeance: f.numSeance } : {}), ...(f.periode ? { periode: f.periode } : {}), ...(f.date ? { date: f.date } : {}),
        phases: (f.phases ?? []).length, ...(f.objectif ? {} : { sansObjectif: true }), ...(dans.has(f.id) ? { dansLeCahierJournal: dans.get(f.id) } : {}) }));
    } else if (n === "evaluations") {
      out.evaluations = state.evaluations.slice(0, 100).map((e) => ({ id: e.id, titre: e.titre, discipline: e.discipline, niveau: e.niveau, date: e.date, competences: (e.items ?? []).length,
        resultatsSaisis: Object.values(e.resultats ?? {}).some((r) => r && Object.keys(r).length) }));
    } else if (n === "programmations") out.programmations = programmationsIA(true, true);
    else if (n === "findeperiode") out.finDePeriode = finDePeriodeIA();
    else if (n === "inspection") { const j = /^\d{4}-\d{2}-\d{2}$/.test(String(semaine ?? "")) ? semaine : state.reglages.inspection?.date >= isoLocal(new Date()) ? state.reglages.inspection.date : prochainJourClasse(isoLocal(new Date()));
      out.inspection = inspectionPourIA(etatInspection(j, depsInspection())); }
    else if (n === "tableaux") out.tableaux = (state.reglages.monTableau?.tableaux ?? []).map((t) => ({ id: t.id, nom: t.nom, ...resumeTableau(t), ...(t.matieres?.length ? { matieres: t.matieres } : {}) }));
    else if (n === "journal") {
      const l = lundiDe(/^\d{4}-\d{2}-\d{2}$/.test(String(semaine ?? "")) ? semaine : isoLocal(new Date()));
      out.journal = { semaine: l, creneaux: creneauxIA([l]).map(({ id, debut, fin, discipline, libelle, niveau, contenu }) => ({ id, debut, fin, discipline, libelle, niveau, contenu })) };
    } else if (n === "competences") {
      // v0.202 : les compétences des programmes rangées dans l'app (page Compétences), pour une discipline et un niveau.
      const bas = (t) => String(t ?? "").trim().toLowerCase(), disc = [...new Set(ALL_COMP.map((c) => c.discipline))].find((x) => bas(x) === bas(q.discipline));
      const niv = niveauxDe(q.niveau).length ? niveauxDe(q.niveau) : niveauxClasse();
      if (!disc) { out.competences = { erreur: "Discipline inconnue : redemande avec une de ces disciplines", disciplines: [...new Set(ALL_COMP.filter((c) => !niv.length || niv.includes(c.niveau)).map((c) => c.discipline))] }; continue; }
      const toutes = ALL_COMP.filter((c) => c.discipline === disc && (!niv.length || niv.includes(c.niveau)));
      const mots = String(q.recherche ?? "").trim();
      const proches = mots ? suggerer(ALL_COMP, { discipline: disc, niveaux: niv, domaine: mots, texte: mots, annee: anneeScolaire() }, 12) : [];
      const L = proches.length ? proches : toutes.slice(0, 60);
      out.competences = { discipline: disc, niveaux: niv, ...(mots ? { recherche: mots, resultat: proches.length ? "les plus proches de la recherche" : "rien de proche : voici le début de la liste" } : {}),
        ...(toutes.length ? {} : { vide: "L'app n'a pas de compétences du programme pour cette discipline et ce niveau." }),
        liste: L.map((c) => ({ id: c.id, niveau: c.niveau, domaine: [c.domaine, c.sousDomaine].filter(Boolean).join(" › "), texte: c.texte })) };
    }
  }
  return out;
}
function contexteIA(ficheId, avecPage = false) {
  const cl = classeActive(), [l1, l2] = semainesIA(), creneaux = creneauxIA();
  const progression = [l1, l2].flatMap((l) => progressionSemaine(l).filter((x) => x.se).map((x) => ({ semaine: l, discipline: x.p.discipline, niveau: x.p.niveau, id: x.cle, sequence: x.s.titre, seance: x.titre, ...(x.se.objectif ? { objectif: x.se.objectif } : {}) })));
  const f = ficheId && state.fiches.find((x) => x.id === ficheId);
  const donnees = {
    aujourdhui: isoLocal(new Date()),
    // v0.241 : le jour de la semaine de chaque date proche, pour que le modèle ne le calcule pas (il a dit « demain jeudi 11 » un jeudi 10)
    jours: Array.from({ length: 15 }, (_, i) => { const dt = addDays(isoLocal(new Date()), i), j = new Date(dt + "T12:00").toLocaleDateString("fr-FR", { weekday: "long" }); return `${dt} ${j}${i === 0 ? " (aujourd'hui)" : i === 1 ? " (demain)" : ""}`; }),
    classe: { nom: cl.nom, niveaux: state.reglages.niveaux ?? [], eleves: elevesClasse().length }, periode: periodeCourante(),
    preferences: { ...prefsIA(), ...(Object.keys(dureesSeances()).length ? { dureesDesSeances: Object.entries(dureesSeances()).map(([n, x]) => `${n} : ${ditDuree(x)}`) } : {}) },
    ...remplacementsIA(),
    // v0.215 : de quoi raisonner sur un emploi du temps (noms exacts des disciplines, horaires officiels du niveau, ce qui existe)
    disciplines: disciplinesPour().filter((x) => x !== "Autre").join("|"),
    emploiDuTemps: (() => { const e = edtAffiche(), n = slotsEdt(e.id).length, b = n ? bilanHeuresIA() : null, niv = niveauxClasse().find((x) => grilleHoraire(x, anneeScolaire()));
      return { nom: e.nom, creneaux: n, joursDeClasse: state.reglages.jours ?? ["Lundi", "Mardi", "Jeudi", "Vendredi"],
        ...(b ? { heuresParMatiere: b.heures, ...(b.ecarts.length ? { ecartsAuxHorairesOfficiels: b.ecarts } : {}), ...(b.nonClasse.length ? { nonClasse: b.nonClasse } : {}) }
          : niv ? { horairesOfficiels: grilleHoraire(niv, anneeScolaire()).map((r) => `${r.nom} : ${hTxt(r.min)}${r.note ? ` (${r.note})` : ""}`) } : {}) }; })(),
    semaines: [l1, l2], creneaux: creneaux.map(({ id, debut, fin, discipline, libelle, niveau, contenu, fiche, seance, statut, reporteeAu }) => ({ id, debut, fin, discipline, libelle, niveau, contenu, fiche, seance, statut, reporteeAu })), progression,
    ...(f ? { ficheOuverte: { id: f.id, ...ficheIA(f) } } : {}),
    // v0.176 : ce que l'assistant peut modifier, avec les identifiants à reprendre dans ses changements
    devoirs: Object.entries(state.devoirs).filter(([d]) => d >= isoLocal(new Date())).sort().flatMap(([d, L]) => L.filter((x) => x.texte?.trim()).map((x) => ({ id: x.id, date: d, discipline: x.discipline, texte: x.texte }))).slice(0, 30),
    evenements: evenements().filter((e) => e.date >= isoLocal(new Date())).slice(0, 20).map((e) => ({ id: e.id, date: e.date, ...(e.heure ? { heure: e.heure } : {}), type: e.type, titre: evtTitre(e) })),
    // v0.177 : ce que l'assistant peut ouvrir (identifiant:nom)
    outils: OUTILS.map((o) => `${o.id}:${o.nom}`).join("|"),
    ...(niveauxMat().length ? { ateliers: [...new Set([...semainesIA(), lundiAPreparer()])].sort().map((l) => { const f = ateliersDe(l); return f ? { id: f.id, semaine: l, moments: f.temps.map((t) => ({ moment: t.moment, ateliers: t.ateliers.map((x) => ({ type: x.type, titre: x.titre, ...(x.domaine ? { domaine: x.domaine } : {}) })) })) } : { semaine: l, vide: true }; }) } : {}),
    ...(documentsIA() ? { documents: documentsIA() } : {}),
    outilsReglables: Object.fromEntries(OUTILS.filter((o) => o.reglages).map((o) => [o.id, o.reglages.map(decrireReglage).join(" ; ")])), modeles: GENERATEURS.map((g) => `${g.id}:${g.nom}`).join("|"),
    // v0.178 : les programmations (notions par période), détaillées sur la page Programmation
    ...(avecPage ? { programmations: programmationsIA(["programmations", "progression"].includes(location.hash.split("/")[1] || "")) } : {}),
    ...(avecPage ? { page: pageIA() } : {}),
  };
  const nomPage = avecPage && !f && (TITLES[(location.hash.split("/")[1] || "accueil")] ?? "");
  const base = [f && "Cette fiche", nomPage && `Page ${nomPage}`, cl.nom, periodeCourante(), creneaux.length && "Cahier journal", progression.length && "Progression"].filter(Boolean);
  return { donnees, base };
}
const PHASES_NOMS = PHASE_TYPES.map((x) => x.nom);
// v0.228 : une fiche proposée par Turing est rattachée à ce qui est prévu : l'objectif de la programmation (a.seance), le créneau
// du cahier journal où elle sera faite (a.creneau), les compétences des programmes (a.competences). L'app vérifie ces liens elle-même.
function seanceProgIA(id) {
  const [pid, pi, si, k] = String(id ?? "").split(":"), p = state.programmations.find((x) => x.id === pid), sq = p?.periodes?.[+pi]?.[+si], se = sq?.seances?.[+k];
  return se ? { p, sq, se, pi: +pi } : null;
}
function infoFicheIA(a, creneauDe, ref) {
  const out = { att: [], phases: (Array.isArray(a.phases) ? a.phases : []).map((p) => { const T = phaseType(p?.type); return { min: minutesDe(p?.duree), fond: T?.fond ?? "#ece8f8", trait: T?.trait ?? "#b9b2d6" }; }) };
  const s = seanceProgIA(a.seance), cr = creneauDe(a.creneau);
  if (s) out.prevu = `${s.p.discipline} · ${s.sq.titre}${s.se.titre && s.se.titre !== s.sq.titre ? ` · ${s.se.titre}` : ""} (période ${s.pi + 1}${Number.isInteger(s.se.semaine) ? `, semaine ${s.se.semaine + 1}` : ""})`;
  else if (state.programmations.some((p) => p.annee === anneeScolaire())) out.att.push("Pas reliée à un objectif de ta programmation");
  if (cr) { out.creneau = `${new Date(cr.date + "T12:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}, ${cr.debut.replace(":", " h ")}`; out.minutes = minutesDe(cr.fin.replace(":", "h")) - minutesDe(cr.debut.replace(":", "h"));
    const deja = state.journal[cr.date]?.creneaux?.[cr.id.split("|")[1]]?.ficheId;
    if (ref ? deja !== ref : deja) { out.pris = true; out.att.push("Ce créneau a déjà une fiche : celle-ci sera créée sans y être placée"); } }
  out.competences = [...new Set(Array.isArray(a.competences) ? a.competences : [])].map((id) => compById[id]?.texte).filter(Boolean).slice(0, 4);
  out.total = out.phases.reduce((n, p) => n + p.min, 0);
  const cible = out.minutes || minutesDe(a.duree);
  if (out.total && cible && Math.abs(out.total - cible) > 5) out.att.push(`Les phases font ${out.total} min pour ${out.minutes ? "un créneau" : "une séance"} de ${cible} min`);
  return out;
}
const txtIA = (v, max = 4000) => String(v ?? "").trim().slice(0, max);
function ficheDepuisIA(a, partiel = false) {
  const o = {};
  for (const k of ["titre", "discipline", "domaine", "niveau", "sequence", "numSeance", "duree", "objectif", "criteresReussite", "materiel", "traceEcrite"]) if (txtIA(a[k])) o[k] = txtIA(a[k]);
  if (Array.isArray(a.phases) && a.phases.length) o.phases = a.phases.slice(0, 15).map((p) => ({
    type: PHASES_NOMS.includes(p?.type) ? p.type : "Découverte", titre: txtIA(p?.titre, 200).toLowerCase() === String(p?.type ?? "").trim().toLowerCase() ? "" : txtIA(p?.titre, 200), // v0.244 : pas « Recherche Recherche » duree: txtIA(p?.duree, 20) || "10 min",
    modalite: MODALITES.includes(p?.modalite) ? p.modalite : "Collectif", forme: "", deroulement: txtIA(p?.deroulement),
    ...(txtIA(p?.criteresReussite) ? { criteresReussite: txtIA(p.criteresReussite) } : {}), ...(txtIA(p?.differenciation) ? { differenciation: txtIA(p.differenciation) } : {}),
  }));
  if (!partiel) { o.titre ??= "Fiche de l'assistant"; o.niveau ??= niveauxClasse()[0] ?? ""; }
  return o;
}
function ctxAssistant(extra = {}) {
  let derniers = new Map();
  const ctx = {
    prenoms: () => (state.eleves ?? []).map((e) => e.prenom),
    // v0.218 : une testeuse (non admin) envoie sa conversation à l'équipe par la messagerie
    signaler: (texte) => compte.messagerie.envoyer({ texte, page: location.hash, version: VERSION }),
    admin: () => adminConnu, version: VERSION, // v0.194 : l'administratrice peut copier une conversation pour signaler un bug
    avantContexte: majDocsIA,
    contexte: (ficheId) => { const c = contexteIA(ficheId, !!extra.page); derniers = new Map(creneauxIA().map((x) => [x.id, x])); return c; },
    creneau: (id) => derniers.get(id) ?? creneauxIA().find((x) => x.id === id),
    jourCourt: (d) => new Date(d + "T12:00").toLocaleDateString("fr-FR", { weekday: "short", day: "numeric" }),
    resume: (ficheId) => {
      const cl = classeActive(), [l1] = semainesIA(), f = ficheId && state.fiches.find((x) => x.id === ficheId);
      return [["users", cl.nom, `${elevesClasse().length} élèves${state.reglages.niveaux?.length ? ` · ${state.reglages.niveaux.join(", ")}` : ""}`],
        ["calendar-range", `${periodeCourante() ? `Période ${periodeCourante().slice(1)}, s` : "S"}emaine du ${fmtCourt(l1)}`, "Et la semaine suivante"],
        ["list-ordered", "Emploi du temps, cahier journal, progression", "Lus à chaque demande"],
        ...(f ? [["file-text", `Fiche « ${f.titre} »`, "Ouverte à côté"]] : extra.page ? [["app-window", `Page ${TITLES[location.hash.split("/")[1] || "accueil"] ?? ""}`, "Celle que tu as à l'écran"]] : [])];
    },
    accord: () => demanderAccord(openModal, closeModal),
    // v0.216 : une photo jointe est lue sur l'appareil (Numériser) ; Turing reçoit le texte, pas l'image
    lirePhoto: (f) => texteDePhoto(f),
    async invoquer(body, signal) {
      if (!navigator.onLine) return { erreur: "reseau" };
      if (!(await compte.session().catch(() => null))) return { erreur: "session" };
      const c = await compte.client();
      const { data, error } = await c.functions.invoke("assistant", { body, ...(signal ? { signal } : {}) });
      if (!error) return data;
      try { const j = await error.context?.json?.(); if (j?.erreur) return j; } catch { /* réponse illisible */ }
      return { erreur: navigator.onLine ? "ia_erreur" : "reseau" };
    },
    rangementIA, rangerDocuments: (a) => rangerDocumentsIA(a),
    // v0.248 : retour en arrière de ce que Turing a changé dans une conversation
    origine: (c) => hist?.origine(c ? { conv: c.id, titre: c.titre } : null), nbChangements: (id) => hist?.nbIA(id) ?? 0, defaire: (id) => defaireIA(id),
    infoFiche: (a, ref) => infoFicheIA(a ?? {}, (id) => ctx.creneau(id), ref),
    creerFiche(a) {
      const init = ficheDepuisIA(a), comps = [...new Set(Array.isArray(a.competences) ? a.competences : [])].filter((id) => compById[id]).slice(0, 8);
      if (comps.length) init.competences = comps;
      const f = newFiche(init), cr = ctx.creneau(a.creneau);
      // v0.228 : la fiche est placée dans le créneau du cahier journal prévu pour elle, s'il n'a pas déjà de fiche
      let place = "", d = "", sid = "", mis = false;
      if (cr && !state.journal[cr.date]?.creneaux?.[cr.id.split("|")[1]]?.ficheId) { sid = cr.id.split("|")[1]; d = cr.date;
        const J = (state.journal[d] ??= { creneaux: {}, notes: "" }); J.creneaux ??= {}; const c = (J.creneaux[sid] ??= {});
        c.ficheId = f.id; if (!c.seance && seanceProgIA(a.seance)) { c.seance = a.seance; mis = true; } save("journal"); place = ` et placée ${ctx.jourCourt(d)} à ${cr.debut}`; }
      return { ref: f.id, fait: `Fiche créée${place}`, voir: "Ouvrir la fiche", annuler: () => { state.fiches = state.fiches.filter((x) => x !== f); save("fiches");
        const c = d && state.journal[d]?.creneaux?.[sid];
        if (c?.ficheId === f.id) { delete c.ficheId; if (mis && c.seance === a.seance) delete c.seance; save("journal"); } } };
    },
    completerFiche(id, a) {
      const f = state.fiches.find((x) => x.id === id); if (!f) return null;
      const avant = structuredClone(f);
      Object.assign(f, ficheDepuisIA(a, true)); save("fiches"); extra.apresFiche?.();
      return { ref: id, fait: "Mis dans la fiche", annuler: () => { for (const k of Object.keys(f)) delete f[k]; Object.assign(f, avant); save("fiches"); extra.apresFiche?.(); } };
    },
    remplirCreneaux(seances) {
      const avant = {}; let n = 0, premier = "";
      for (const s of seances ?? []) {
        const cr = ctx.creneau(s?.creneau); if (!cr || !txtIA(s.contenu)) continue;
        const [d, sid] = cr.id.split("|");
        if (!(d in avant)) avant[d] = state.journal[d] ? structuredClone(state.journal[d]) : null;
        const J = (state.journal[d] ??= { creneaux: {}, notes: "" }); J.creneaux ??= {};
        const c = (J.creneaux[sid] ??= {});
        if (!contenuVide(c)) continue;
        c.notes = txtIA(s.contenu, 500); if (txtIA(s.objectif) && !c.objectif?.trim()) c.objectif = txtIA(s.objectif, 500);
        n++; if (!premier || d < premier) premier = d;
      }
      if (!n) return { ref: "", fait: "Rien à ajouter : ces créneaux sont déjà remplis" };
      save("journal");
      return { ref: premier, fait: `Ajouté au cahier journal (${n} créneau${n > 1 ? "x" : ""})`, voir: "Voir la semaine",
        annuler: () => { for (const [d, v] of Object.entries(avant)) { if (v) state.journal[d] = v; else delete state.journal[d]; } save("journal"); } };
    },
    // Mot aux familles : rempli dans le modèle « À imprimer › Mot aux familles » (une copie par élève, coupon).
    creerMot(a) {
      state.reglages.imprimer ??= {};
      const avant = state.reglages.imprimer["mot-parents"] ? structuredClone(state.reglages.imprimer["mot-parents"]) : null;
      const coupon = ["autorisation", "presence", "question", "lu", "libre"].includes(a.coupon) ? a.coupon : "";
      state.reglages.imprimer["mot-parents"] = { ...(avant ?? {}), titre: txtIA(a.titre, 120) || "Information", texte: txtIA(a.texte, 3000),
        signe: txtIA(a.signe, 120) || avant?.signe || "L'enseignante", avecCoupon: !!coupon, ...(coupon ? { coupon, objet: txtIA(a.objet, 200), avant: txtIA(a.avant, 80) } : {}) };
      save("reglages");
      return { ref: "mot-parents", fait: "Prêt dans À imprimer", voir: "Ouvrir le mot",
        annuler: () => { if (avant) state.reglages.imprimer["mot-parents"] = avant; else delete state.reglages.imprimer["mot-parents"]; save("reglages"); } };
    },
    creerEvaluation(a) {
      const items = (Array.isArray(a.items) ? a.items : []).map((t) => txtIA(t, 300)).filter(Boolean).slice(0, 20);
      const disc = DISCIPLINES.find((d) => d.toLowerCase() === txtIA(a.discipline).toLowerCase()) || "Français";
      const ev = { id: uid(), titre: txtIA(a.titre, 120) || "Évaluation", discipline: disc, niveau: txtIA(a.niveau, 20), date: isoLocal(new Date()),
        consigne: txtIA(a.consigne, 1000), items: items.map((texte) => ({ compId: null, texte })), resultats: {} };
      state.evaluations.unshift(ev); save("evaluations");
      return { ref: ev.id, fait: "Évaluation créée", voir: "Ouvrir l'évaluation", annuler: () => { state.evaluations = state.evaluations.filter((x) => x !== ev); save("evaluations"); } };
    },
    // v0.175 : évaluation ouverte. Les résultats sont rangés par numéro de ligne : si des résultats sont saisis,
    // les lignes existantes restent en place et les nouvelles s'ajoutent à la fin.
    // v0.235 : le sujet et le corrigé écrits par Turing sont des documents de Mes documents, liés à l'évaluation.
    lierDocsEvaluation(id, refs) { const ev = state.evaluations.find((x) => x.id === id); if (ev && refs && (refs.sujet || refs.corrige)) { ev.docs = { ...refs }; save("evaluations"); } },
    completerEvaluation(id, a) {
      const ev = state.evaluations.find((x) => x.id === id); if (!ev) return null;
      const avant = structuredClone(ev);
      if (txtIA(a.titre)) ev.titre = txtIA(a.titre, 120);
      if (txtIA(a.consigne)) ev.consigne = txtIA(a.consigne, 1000);
      if (txtIA(a.niveau)) ev.niveau = txtIA(a.niveau, 20);
      const disc = DISCIPLINES.find((d) => d.toLowerCase() === txtIA(a.discipline).toLowerCase()); if (disc) ev.discipline = disc;
      const items = (Array.isArray(a.items) ? a.items : []).map((t) => txtIA(t, 300)).filter(Boolean).slice(0, 20);
      if (items.length) {
        const saisis = Object.values(ev.resultats ?? {}).some((r) => r && Object.keys(r).length);
        const cle = (t) => t.trim().toLowerCase();
        if (!saisis) ev.items = items.map((texte) => ev.items.find((i) => cle(libItemIA(i)) === cle(texte)) ?? { compId: null, texte });
        else { const deja = new Set(ev.items.map((i) => cle(libItemIA(i)))); for (const texte of items) if (!deja.has(cle(texte))) ev.items.push({ compId: null, texte }); }
      }
      save("evaluations");
      return { ref: id, fait: "Mis dans l'évaluation", annuler: () => { for (const k of Object.keys(ev)) delete ev[k]; Object.assign(ev, avant); save("evaluations"); } };
    },
    // v0.175 : devoirs, rangés au jour où ils sont à faire (jamais dans le passé).
    ajouterDevoirs(liste) {
      const auj = isoLocal(new Date()), ajout = [];
      for (const d of liste ?? []) {
        const date = String(d?.date ?? "");
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < auj || !txtIA(d.texte)) continue;
        const disc = DISCIPLINES.find((x) => x.toLowerCase() === txtIA(d.discipline).toLowerCase()) || txtIA(d.discipline, 60);
        const x = { id: uid(), discipline: disc, texte: txtIA(d.texte, 300) };
        (state.devoirs[date] ??= []).push(x); ajout.push([date, x]);
      }
      if (!ajout.length) return { ref: "", fait: "Rien à ajouter : jours passés ou devoirs vides" };
      save("devoirs");
      return { ref: ajout.map(([d]) => d).sort()[0], fait: `Ajouté aux devoirs (${ajout.length})`, voir: "Voir les devoirs",
        annuler: () => { for (const [date, x] of ajout) { state.devoirs[date] = (state.devoirs[date] ?? []).filter((y) => y !== x); if (!state.devoirs[date].length) delete state.devoirs[date]; } save("devoirs"); } };
    },
    apres: () => extra.apres?.(),
    // v0.176 : changements en aperçu sur la page (js/ia-actions.js)
    apercevoir: (cle, ops) => actionsIA.apercevoir(cle, ops),
    etatApercu: (cle) => actionsIA.etat(cle),
    vuesEtape: (ops, prefixe, hors, etape) => { const r = actionsIA.vues(prefixe, hors, () => lireVueIA(ops), etape); return r?.A && r.B ? rendreVuesIA(r.A, r.B) : null; },
    essayerApercu: (ops) => actionsIA.apercevoir("", ops, true),
    // v0.215 : l'emploi du temps tel qu'il serait après ces changements, comparé aux horaires officiels (rien n'est gardé)
    // v0.219 : créneaux qui se chevauchent après la proposition (emploi du temps de base et jours du cahier journal touchés), hors ceux d'avant
    // v0.245 : une même matière trop longtemps d'affilée (créneaux qui se suivent), sur les jours de classe des deux semaines à venir.
    // Sert à vérifier qu'une demande « alterner, pas 2 h de la même matière » est vraiment tenue sur ce que la prof voit.
    // v0.246 (Kiara : « quand on modifie le calendrier, Turing doit prendre en compte tous les décalages que ça crée et les trucs à
    // rattraper ») : séances prévues (avec un contenu) pendant un événement que la proposition ajoute ou déplace, et que la
    // proposition ne décale ni ne vide. Sans heure, une sortie, un spectacle, une grève, un jour férié… prennent la journée ;
    // avec une heure, le créneau de cette heure (une sortie : jusqu'à la fin de la demi-journée). Photos, conseil, rencontre
    // parents : pas de séance touchée. fort = journée entière (vérifié sur la carte ; le reste est seulement signalé à Turing).
    seancesTouchees: (ops) => {
      if (!ops.some((o) => o.type === "evenement" && o.action !== "supprimer")) return [];
      const cle = (e) => `${e.id}|${e.date}|${e.heure ?? ""}`, avant = new Set((state.reglages.evenements ?? []).map(cle)), out = [];
      const JOUR = /gr[eè]ve|f[ée]ri[ée]|\bpont\b|ferm|absen|voyage|classe (verte|d[ée]couverte|de neige)|journ[ée]e|toute la journ/i;
      actionsIA.apercevoir("", ops, true, () => {
        for (const e of state.reglages.evenements ?? []) {
          if (avant.has(cle(e))) continue;
          const tout = !e.heure && (["sortie", "spectacle"].includes(e.type) || JOUR.test(`${e.titre ?? ""} ${e.note ?? ""}`));
          if (!tout && (!e.heure || ["photos", "conseil", "parents"].includes(e.type))) continue;
          const midi = e.heure && e.heure < "12:00";
          for (const sl of creneauxDuJour(e.date)) {
            if (PAS_COURS.test(sl.discipline || "") || /r[ée]cr[ée]ation|pause/i.test(sl.discipline || "")) continue;
            const pris = tout || (e.type === "sortie" ? (midi ? sl.fin > e.heure && sl.debut < "12:00" : sl.fin > e.heure) : sl.debut <= e.heure && e.heure < sl.fin);
            const c = state.journal[e.date]?.creneaux?.[sl.id];
            if (!pris || contenuVide(c) || c.statut === "reporter" || c.statut === "fait" || c.fait) continue;
            const f = c.ficheId && state.fiches.find((x) => x.id === c.ficheId);
            out.push({ id: `${e.date}|${sl.id}`, evt: evtTitre(e), quand: `${capit(new Date(e.date + "T12:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }))}${e.heure ? ` à ${e.heure.replace(":", "h")}` : ", toute la journée"}`,
              discipline: sl.discipline, debut: sl.debut, contenu: String(f?.titre || c.notes || c.objectif || "").trim().slice(0, 80), fort: tout });
          }
        }
      });
      return out;
    },
    enchainementsApres: (ops, max = 60) => {
      const auj = isoLocal(new Date()), dates = Array.from({ length: 14 }, (_, i) => addDays(auj, i)); const jourCourt = (d) => capit(new Date(d + "T12:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric" }));
      const lire = () => dates.flatMap((dt) => { const L = creneauxDuJour(dt).filter((x) => !PAS_COURS.test(x.discipline || "") && !/r[ée]cr[ée]ation|pause/i.test(x.discipline || "")), out = []; let run = null;
        const v = varianteDu(dt), fin = () => { if (run && run.n > 1 && hm2min(run.fin) - hm2min(run.debut) > max) out.push(`${jourCourt(dt)} : ${run.discipline} de ${run.debut.replace(":", "h")} à ${run.fin.replace(":", "h")} (${hTxt(hm2min(run.fin) - hm2min(run.debut))})${v ? `, jour de l'emploi du temps « ${v.nom} »` : ""}`); };
        for (const x of L) { if (run && x.discipline === run.discipline && x.debut === run.fin && (x.niveau || "") === (run.niveau || "")) { run.fin = x.fin; run.n++; } else { fin(); run = { ...x, n: 1 }; } }
        fin(); return out; });
      const avant = new Set(lire()); let apres = [];
      actionsIA.apercevoir("", ops, true, () => { apres = lire(); });
      return { apres, avant };
    },
    chevauchementsApres: (ops) => {
      const dates = [...new Set(ops.filter((o) => o.type === "journal").map((o) => String(o.id ?? o.champs?.date ?? "").split("|")[0]).filter((x) => /^\d{4}-\d\d-\d\d$/.test(x)))];
      const lire = () => { const out = [], paires = (L, ou) => { const S = [...L].sort(parDebut); S.forEach((a, i) => S.slice(i + 1).forEach((b) => { if (b.debut < a.fin && (!a.niveau || !b.niveau || a.niveau === b.niveau)) out.push(`${ou} : ${a.discipline} ${a.debut}-${a.fin} et ${b.discipline} ${b.debut}-${b.fin}`); })); };
        if (ops.some((o) => o.type === "edt")) for (const j of JOURS) paires(slotsEdt(edtAffiche().id).filter((s) => s.jour === j), j);
        for (const dt of dates) paires(creneauxDuJour(dt), dt);
        return out; };
      const avant = new Set(lire()); let apres = [];
      actionsIA.apercevoir("", ops, true, () => { apres = lire(); });
      return apres.filter((x) => !avant.has(x));
    },
    // seuls les écarts que la proposition crée ou aggrave comptent : ce qui était déjà déséquilibré avant n'est pas reproché à Turing
    bilanEdtApres: (ops) => { const av = bilanHeuresIA(); let b = null; actionsIA.apercevoir("", ops, true, () => { b = bilanHeuresIA(); }); if (!b) return null;
      const noms = Object.keys(b.diffs);
      return { ...b, tous: b.ecarts, ecarts: b.ecarts.filter((_, i) => { const n = noms.filter((k) => Math.abs(b.diffs[k]) > 15)[i]; return Math.abs(b.diffs[n]) > Math.abs(av?.diffs?.[n] ?? 0); }),
        nonClasse: b.nonClasse.filter((_, i) => !(av?.cles ?? []).includes(b.cles[i])) }; },
    // v0.240 : une action sur une proposition peut en entraîner d'autres (changements empilés) : le chat est prévenu
    validerApercu: (cles) => etatsLiesIA(actionsIA.valider(cles)),
    refuserApercu: (cles) => etatsLiesIA(actionsIA.refuser(cles)),
    annulerApercu: (cles) => etatsLiesIA(actionsIA.annuler(cles)),
    refuserTout: () => actionsIA.refuserTout(),
    // v0.202 : un changement daté se montre dans l'emploi du temps détaillé quand la prof y est, ou quand elle y écrit ses journées (préférence).
    allerA: (hash) => {
      const m = /^#\/journal\/(\d{4}-\d\d-\d\d)$/.exec(hash ?? ""), [, ici = "accueil", sous] = location.hash.split("/");
      if (m && (ici === "edt" || pref("journees") === "edt")) {
        const l = lundiDe(m[1]), surEdt = ici === "edt" && !sous, deja = surEdt && edtDetail && edtLundi === l;
        edtDetail = true; localStorage.setItem("bagaschool-edt-detail", "1"); edtLundi = l;
        if (!surEdt) location.hash = "#/edt"; else if (!deja) route(true);
        return;
      }
      if (hash && location.hash !== hash) location.hash = hash; },
    journees: () => pref("journees"),
    // v0.179 : modèles « À imprimer » réglés dans la conversation (aperçu, impression, ouverture pour ajuster)
    detailsDonnees: (noms, semaine, q) => donneesIA(noms, semaine, q),
    detailsModeles: (ids) => (Array.isArray(ids) ? ids : []).slice(0, 4).map((id) => GENERATEURS.find((g) => g.id === String(id))).filter(Boolean).map((g) => {
      const p = Object.fromEntries(g.params.map((x) => [x.key, defParam(g, x)])); g.change?.(p);
      return { id: g.id, nom: g.nom, reglages: reglagesModeleIA(g, p, false).filter((r) => !estCorrigeIA(g.params.find((x) => x.key === r.cle))) }; }),
    modeleRegle(id, reglages) { const m = modeleRegleIA(id, reglages); return m ? { nom: m.g.nom, aleatoire: !!m.g.aleatoire, aCorrige: m.aCorrige, lignes: m.lignes } : null; },
    pagesModele: (id, reglages, seed, corrige) => pagesModeleIA(id, reglages, seed, corrige),
    async imprimerModele(id, reglages, seed, corrige) {
      const { nom, pages, paysage } = await pagesModeleIA(id, reglages, seed, corrige);
      const boite = document.createElement("div"); boite.innerHTML = pages.join("");
      imprimerFeuilles([...boite.querySelectorAll(":scope > .page")], { o: paysage ? "paysage" : "portrait" }, nom);
    },
    // v0.183 : « Ajuster » sans quitter la page : le formulaire et l'aperçu du modèle dans une grande fenêtre.
    // Rien n'est enregistré dans À imprimer : chaque réglage changé revient à la carte de la conversation (change), fin() à la fermeture.
    async ajusterModele(id, reglages, seed, corrige, change, fin) {
      const m = modeleRegleIA(id, reglages, corrige); if (!m) return;
      const { g, p } = m, defauts = Object.fromEntries(g.params.map((x) => [x.key, defParam(g, x)])); g.change?.(defauts);
      const versReglages = (q) => g.params.filter((x) => x.type !== "image" && !estCorrigeIA(x) && JSON.stringify(q[x.key]) !== JSON.stringify(defauts[x.key]))
        .map((x) => ({ cle: x.key, valeur: x.type === "toggle" ? (q[x.key] ? "oui" : "non") : Array.isArray(q[x.key]) ? q[x.key].join(",") : String(q[x.key] ?? "") }));
      $(".ia-ajuste")?.remove();
      const voile = document.createElement("div"); voile.className = "ia-ajuste no-print"; voile.setAttribute("role", "dialog"); voile.setAttribute("aria-modal", "true"); voile.setAttribute("aria-label", `Ajuster : ${g.nom}`);
      voile.innerHTML = `<div class="ia-ajuste-in"></div>`; document.body.append(voile);
      const racine = voile.firstElementChild;
      const finGen = await monterGenerateur(racine, g, p, { seed,
        retour: `<button type="button" class="round-btn" data-fermer aria-label="Fermer" title="Fermer et revenir à la conversation">${picto("x")}</button>`,
        persist: (q, s2) => change(versReglages(q), s2, g.params.some((x) => estCorrigeIA(x) && q[x.key])),
        imprimer: (pages) => imprimerFeuilles(pages.map((e) => e.cloneNode(true)), { o: pages[0]?.classList.contains("paysage") ? "paysage" : "portrait" }, g.nom) });
      $(".gen-actions", racine)?.insertAdjacentHTML("beforeend", `<button type="button" class="big-btn soft" data-fermer>${picto("check")} Terminé</button>`);
      const fermer = () => { finGen?.(); document.removeEventListener("keydown", touche); voile.remove(); fin?.(); };
      const touche = (e) => { if (e.key === "Escape" && modal.hidden) fermer(); };
      document.addEventListener("keydown", touche);
      voile.addEventListener("click", (e) => { if (e.target === voile || e.target.closest("[data-fermer]")) fermer(); });
      racine.querySelector("[data-fermer]")?.focus();
    },
    reglerModele(id, reglages, seed, corrige) { // ouvre la page du modèle avec ces réglages (ils remplacent ceux enregistrés pour ce modèle)
      const m = modeleRegleIA(id, reglages, corrige); if (!m) return;
      state.reglages.imprimer ??= {}; state.reglages.imprimer[id] = { ...m.p, _seed: seed }; save("reglages");
      if (location.hash === `#/imprimer/${id}`) route(true); else location.hash = `#/imprimer/${id}`;
    },
    // v0.196 : document de texte préparé par Turing (éditeur de documents) : aperçu, impression, Ajuster, Mes documents
    documentIA: (a) => documentDepuisIA(a),
    apercuDocument: (d, echelle) => apercuFeuille(d, echelle),
    texteDocument: (d) => texteDe(d.html),
    imprimerDocumentIA: (d) => imprimerRedaction(d),
    ajusterDocument: (d, ref, change, fin) => ajusterDocumentIA(d, ref, change, fin),
    async enregistrerDocumentIA(d) {
      const x = nouveauDoc({ titre: d.titre, html: d.html, mise: d.mise });
      await numEnregistrer(x);
      return { ref: x.id, annuler: () => numSupprimer(x.id).catch(() => {}) };
    },
    lireDocumentIA: (ref) => numLire(ref),
    ouvrirDocumentIA: (ref) => { if (ref && location.hash !== `#/rediger/${ref}`) location.hash = `#/rediger/${ref}`; },
    // v0.177 : adresse que l'assistant propose d'ouvrir (page, outil du tableau, modèle à imprimer) ; renvoie son nom ou "".
    outilRegle: (adresse, reglages) => reglerOutilIA(adresse, reglages),
    ouvrirOutil(adresse, valeurs) { departOutil = { id: adresse.split("/")[2], v: valeurs }; if (location.hash === adresse) { rangerPanneauIA(); route(); } else location.hash = adresse; },
    nomAdresse(h) {
      const m = /^#\/([a-z]+)(?:\/([\w-]+))?$/.exec(String(h ?? "")); if (!m || !(m[1] in TITLES || m[1] === "bilan" || m[1] === "inspection") || ["assistant", "admin", "connexion", "inscription", "voir", "lier", "bienvenue"].includes(m[1])) return "";
      if (m[1] === "bilan") return "Bilan du soir";
      if (m[1] === "inspection") return "Dossier pour l'inspection";
      if (!m[2]) return TITLES[m[1]];
      if (m[1] === "outils") return OUTILS.find((o) => o.id === m[2])?.nom ?? "";
      if (m[1] === "imprimer") return GENERATEURS.find((g) => g.id === m[2])?.nom ?? "";
      return "";
    },
    voir(c) {
      if (c.type === "fiche" && c.ref) { if (location.hash !== `#/fiches/${c.ref}`) location.hash = `#/fiches/${c.ref}`; }
      else if (c.type === "devoirs" && c.ref) location.hash = `#/devoirs/${c.ref}`;
      else if (c.type === "semaine" && c.ref) location.hash = `#/journal/${c.ref}`;
      else if (c.type === "mot") location.hash = "#/imprimer/mot-parents";
      else if (c.type === "evaluation" && c.ref && location.hash !== `#/evaluations/${c.ref}`) location.hash = `#/evaluations/${c.ref}`;
    },
  };
  return ctx;
}
function viewAssistant() {
  app.innerHTML = `<div class="ia-page"><section class="ia-conv" id="iaConv"></section></div>`;
  toolCleanup = monterAssistant(ctxAssistant(), { el: $("#iaConv") });
}
// ---------- v0.175 : bulle IA (en bas à droite de chaque page) et panneau de conversation à droite ----------
// La bulle n'existe que pour les comptes qui ont l'assistant (iaVisible). Jamais en projection, plein écran (sur un outil ouvert : petit rond, v0.230)
// seul, Mon tableau, télécommande ni pages sans menu. Le panneau reste ouvert d'une page à l'autre : à chaque demande,
// l'assistant reçoit la page affichée (pageIA). Sur une fiche, c'est le même panneau que « Demander à l'IA ».
let panneauIA = null, finPanneauIA = null, rafraichirPageIA = null, tableauAMontrer = null;
const VUES_SANS_BULLE = ["assistant", "voir", "connexion", "inscription", "bienvenue", "lier", "telecommande"];
// Pages dont le texte n'est pas envoyé (élèves, résultats, compte) : seulement leur nom, et des données choisies.
const PAGES_SANS_TEXTE = ["accueil", "classe", "suivi", "evaluations", "comportement", "appel", "apc", "messages", "admin", "reglages", "inviter", "lier", "partager", "fiches", "assistant", "programmations", "montableau"];
const RAPIDES_IA = {
  evaluations: (id) => (id ? ["Ajouter des compétences", "Reformuler les compétences", "Proposer une consigne"] : ["Créer une évaluation"]),
  journal: () => ["Remplir les créneaux vides", "Un mot aux parents"],
  devoirs: () => ["Proposer les devoirs de la semaine", "Des devoirs pour demain"],
  imprimer: (id) => (id === "mot-parents" ? ["Reformuler ce mot", "Plus court", "Ajouter un coupon-réponse"] : undefined),
  programmations: () => ["Où en est ma programmation ?", "Rattraper le retard de cette période", "Équilibrer les périodes à venir"],
  progression: () => ["Rattraper le retard de cette période", "Répartir les objectifs de la période"],
  outils: () => ["Quel outil pour ma séance ?"],
};
// Une ligne d'évaluation liée à une compétence n'a pas de texte : son intitulé vient du référentiel.
const libItemIA = (i) => (i?.texte ?? "").trim() || compById[i?.compId]?.texte || "";
function pageCouranteIA() {
  const [, name = "accueil", id] = location.hash.split("/");
  return {
    fiche: name === "fiches" && id && state.fiches.some((f) => f.id === id) ? id : null,
    evaluation: name === "evaluations" && id && state.evaluations.some((e) => e.id === id) ? id : null,
    modele: name === "imprimer" && id ? id : null,
    nom: TITLES[name] ?? "", rapides: RAPIDES_IA[name]?.(id) ?? (name === "fiches" && id ? undefined : ["Que peux-tu faire ici ?", "Préparer ma semaine", "Un mot aux parents"]),
  };
}
// Réglages d'un modèle « À imprimer » décrits à l'assistant : clé, libellé, valeur, choix possibles.
// visibles : seulement ceux que le formulaire montre avec ces valeurs (si(p)) ; sinon tous, avec leur valeur par défaut.
function reglagesModeleIA(g, p, visibles) {
  return g.params.filter((x) => x.type !== "image" && (!visibles || !x.si || x.si(p))).map((x) => {
    let opts = null; try { opts = typeof x.options === "function" ? x.options(p) : x.options; } catch { opts = null; }
    const v = p[x.key];
    return { cle: x.key, label: x.label, valeur: typeof v === "string" ? v.slice(0, visibles ? 1500 : 200) : v,
      ...(opts ? { choix: opts.slice(0, 30).map(([val, l]) => (String(val) === String(l) ? String(val) : `${val} (${l})`)), ...(x.type === "multi" ? { plusieurs: true } : {}) } : x.type === "toggle" ? { choix: ["oui", "non"] } : typeof x.def === "number" ? { nombre: true } : {}) };
  });
}
// v0.179 : un modèle réglé par l'assistant, sans toucher aux réglages enregistrés. Renvoie ses valeurs et ce qui a été réglé.
// Le corrigé n'est jamais choisi par l'assistant : la fiche proposée est celle de l'élève, la prof demande le corrigé sur la carte.
const estCorrigeIA = (x) => x.type === "toggle" && (x.key === "corrige" || x.key === "solution");
function modeleRegleIA(id, reglages, corrige = false) {
  const g = GENERATEURS.find((x) => x.id === id); if (!g) return null;
  const p = Object.fromEntries(g.params.map((x) => [x.key, defParam(g, x)]));
  g.change?.(p);
  const lignes = [];
  for (const r of Array.isArray(reglages) ? reglages : []) {
    const cle = String(r?.cle ?? "").trim().toLowerCase(), x = g.params.find((y) => y.key.toLowerCase() === cle || String(y.label).trim().toLowerCase() === cle);
    if (!x || x.type === "image" || estCorrigeIA(x)) continue;
    try { p[x.key] = actionsIA.TYPES.imprimer.valeur(x, r.valeur, p); } catch { continue; }
    g.change?.(p, x.key);
    const opts = (() => { try { return (typeof x.options === "function" ? x.options(p) : x.options) ?? []; } catch { return []; } })();
    const lib = (v) => opts.find(([val]) => String(val) === String(v))?.[1] ?? v;
    lignes.push({ label: x.label, valeur: x.type === "toggle" ? (p[x.key] ? "oui" : "non") : Array.isArray(p[x.key]) ? p[x.key].map(lib).join(", ") : String(lib(p[x.key])) });
  }
  for (const x of g.params) if (estCorrigeIA(x)) p[x.key] = !!corrige;
  return { g, p, lignes, aCorrige: g.params.some(estCorrigeIA) };
}
async function pagesModeleIA(id, reglages, seed, corrige) {
  const m = modeleRegleIA(id, reglages, corrige); if (!m) throw new Error("Modèle inconnu");
  const { g, p } = m, ratio = g.cursive ? await cursiveRatio() : 0.42;
  let prep = null;
  if (g.prepare) { try { prep = await g.prepare(p, { rnd: seeded(seed) }); } catch (err) { prep = { erreur: err.message || String(err) }; } }
  const pages = g.render(p, { rnd: seeded(seed), esc, eleves: elevesClasse(), xRatio: ratio, statutJour, prep });
  return { nom: g.nom, pages, paysage: /^<div class="page [^"]*\bpaysage\b/.test(String(pages[0] ?? "").trim()) };
}
function pageIA() {
  const [, name = "accueil", id, sub] = location.hash.split("/");
  const out = { nom: TITLES[name] ?? name };
  const ev = name === "evaluations" && id && state.evaluations.find((x) => x.id === id);
  if (ev) out.evaluationOuverte = { id: ev.id, titre: ev.titre, discipline: ev.discipline, niveau: ev.niveau, consigne: ev.consigne, items: (ev.items ?? []).map(libItemIA),
    resultatsSaisis: Object.values(ev.resultats ?? {}).some((r) => r && Object.keys(r).length) };
  if (name === "fiches" && id && state.fiches.some((x) => x.id === id)) out.ficheOuverte = id;
  if (name === "fiches" && !id) out.fiches = donneesIA(["fiches"]).fiches; // v0.199 : la liste affichée, avec les identifiants
  if (name === "journal") out.jourAffiche = (id === "semaine" ? sub : id) || isoLocal(new Date());
  if (name === "montableau") {
    const c = state.reglages.monTableau ?? { tableaux: [] };
    out.monTableau = { tableauAffiche: c.actif, matieres: matieresEdt().map(([k]) => k),
      tableaux: c.tableaux.map((t) => ({ id: t.id, nom: t.nom, ...resumeTableau(t), ...(t.matieres?.length ? { matieres: t.matieres } : {}) })) };
  }
  if (name === "ressources" && docsIA?.fichiers.length) {
    out.documents = { liste: docsIA.fichiers.slice(0, 200).map((f) => ({ id: f.id, nom: f.nom, genre: res.genre(f), ...(f.dossier ? { dossier: f.dossier } : {}) })), dossiers: docsIA.dossiers.filter((d) => !d.parent).map((d) => d.nom) };
  }
  if (name === "edt") {
    const e = edtAffiche();
    const eBase = (e.base && edts().find((x) => x.id === e.base)) || e, mods = variantesDe(eBase.id);
    out.emploiDuTemps = { nom: e.nom, ...(e.base ? { estModifie: `copie de « ${eBase.nom} » utilisée du ${e.du} au ${e.au}` } : {}), ...(mods.length ? { modifies: mods.map((v) => ({ id: v.id, nom: v.nom, du: v.du, au: v.au })) } : {}), vue: edtDetail ? "Détaillé : semaine datée (ses créneaux sont dans « creneaux », type journal)" : "Simplifié : semaine type (un changement pour certains jours seulement se fait avec le type journal : la page passe alors en Détaillé sur la semaine changée)",
      creneaux: slotsEdt(e.id).slice().sort((x, y) => JOURS.indexOf(x.jour) - JOURS.indexOf(y.jour) || parDebut(x, y)).map((x) => ({ id: x.id, jour: x.jour, debut: x.debut, fin: x.fin, discipline: x.discipline, ...(x.libelle ? { libelle: x.libelle } : {}), ...(x.niveau ? { niveau: x.niveau } : {}) })) };
  }
  if (name === "imprimer" && id) {
    const g = GENERATEURS.find((x) => x.id === id);
    if (g) {
      const p = { ...Object.fromEntries(g.params.map((x) => [x.key, defParam(g, x)])), ...(state.reglages.imprimer?.[id] ?? {}) };
      out.modeleOuvert = { id, nom: g.nom, reglages: reglagesModeleIA(g, p, true) };
    }
  }
  if (name === "programmations" && id) {
    const pr = state.programmations.find((x) => x.id === id), pi = Math.max(0, (+periodeCourante().slice(1) || 1) - 1);
    if (pr) out.programmationOuverte = { discipline: pr.discipline, niveau: pr.niveau, periode: pi + 1,
      sequences: (pr.periodes?.[pi] ?? []).map((sq, si) => ({ id: `${pr.id}:${pi}:${si}`, titre: sq.titre, seances: (sq.seances ?? []).map((se, k) => ({ id: `${pr.id}:${pi}:${si}:${k}`, titre: se.titre, ...(se.objectif ? { objectif: se.objectif } : {}) })) })) };
  }
  if ((name === "programmations" || name === "progression") && !id) {
    // v0.179 : ce que la prof regarde (vue, période) et la charge de chaque semaine, pour que l'assistant agisse au bon endroit
    const annee = anneeScolaire(), now = qMaintenant(annee), J = journalFaits(), vue = qVue ?? "annee";
    const piAff = vue === "periode" ? (qViewPer ?? Math.max(0, now.pi)) : Math.max(0, now.pi);
    const charge = (pi) => { const n = semainesPeriode(annee, pi).liste.length, c = Array(n).fill(0); let sans = 0;
      state.programmations.filter((p) => p.annee === annee).forEach((p) => p.periodes[pi]?.forEach((sq, si) => sq.seances.forEach((se, k) => { if (qEtat(p, pi, si, se, k, J).fait) return; if (Number.isInteger(se.semaine) && se.semaine < n) c[se.semaine]++; else sans++; })));
      return { periode: pi + 1, objectifsRestantsParSemaine: c, ...(sans ? { sansSemaine: sans } : {}) }; };
    out.programmation = { page: name === "progression" ? "Progression (semaines)" : "Programmation (l'année)", vue: vue === "annee" ? "toute l'année" : vue === "periode" ? "une période, semaine par semaine" : "cette semaine", periodeAffichee: piAff + 1,
      ...(now.pi >= 0 ? { periodeEnCours: now.pi + 1, ...(now.wi >= 0 ? { semaineEnCours: now.wi + 1 } : {}) } : {}),
      ...(qDom ? { disciplineFiltree: state.programmations.find((p) => p.id === qDom)?.discipline } : {}),
      charge: [...new Set([piAff, Math.min(4, piAff + 1)])].map(charge) };
  }
  if (!PAGES_SANS_TEXTE.includes(name)) {
    const t = (app.innerText || "").replace(/[ \t]+/g, " ").replace(/\n\s*\n+/g, "\n").trim();
    if (t) out.texte = t.slice(0, 3500);
  }
  return out;
}
function bulleIAPermise() {
  const [, name = "accueil", id] = location.hash.split("/"), b = document.body.classList;
  return iaVisible() && !VUES_SANS_BULLE.includes(name)
    && !b.contains("projection") && !b.contains("remote-mode") && !document.fullscreenElement && !document.webkitFullscreenElement;
}
// v0.230 : Turing reste joignable sur un outil ouvert. En arrivant sur un outil, la fenêtre se ferme pour laisser voir l'outil,
// la bulle reste, et la conversation en cours est reprise quand on rouvre (convOutilIA).
let convOutilIA = null, hashBulleIA = "";
const surOutilIA = () => { const [, name, id] = location.hash.split("/"); return name === "outils" && !!id; };
function rangerPanneauIA() { if (!panneauIA) return; convOutilIA = finPanneauIA?.conv?.() ?? null; fermerPanneauIA(); }
function majBulleIA() {
  const ok = bulleIAPermise(), arrive = hashBulleIA !== location.hash; hashBulleIA = location.hash;
  if (ok && panneauIA && arrive && surOutilIA() && !actionsIA?.convEnAttente()) return rangerPanneauIA();
  // Un aperçu en attente a toujours son chat à côté : sinon le panneau s'ouvre sur sa conversation, ou l'aperçu est retiré.
  const cv = actionsIA?.convEnAttente();
  if (cv && !panneauIA && (location.hash.split("/")[1] || "accueil") !== "assistant") { if (ok) return ouvrirPanneauIA(cv); actionsIA.refuserTout(); }
  if (!ok && panneauIA) return fermerPanneauIA();
  if (panneauIA) finPanneauIA?.majPage?.();
  let b = $("#iaBulle");
  if (ok && !panneauIA && !b) {
    b = document.createElement("button");
    b.type = "button"; b.id = "iaBulle"; b.className = "ia-bulle no-print"; b.title = "Demander à Turing, l'assistant IA, sur cette page"; b.setAttribute("aria-label", "Hey Turing, l'assistant IA, sur cette page");
    b.innerHTML = `${picto("sparkles")}<span class="ia-nom">Hey Turing !<small class="ia-nom-ia">IA</small></span>`; b.onclick = ouvrirPanneauIA;
    document.body.append(b);
  }
  const cl = document.body.classList;
  if (b) b.classList.toggle("ia-bulle-outil", surOutilIA());
  if (b) b.hidden = !ok || !!panneauIA || (cl.contains("mt-on") && !cl.contains("mt-mini-on")); // Mon tableau a son propre bouton Turing, sauf en miniature (v0.189)
}
addEventListener("mt-mini", () => majBulleIA());
function ouvrirPanneauIA(conv = null) {
  if (panneauIA || !bulleIAPermise()) return;
  $(".fa-pan [data-fa-x]")?.click(); // l'assistant de fiche prend la même place
  panneauIA = document.createElement("aside");
  panneauIA.className = "ia-fpan ia-conv ia-glob no-print"; panneauIA.setAttribute("aria-label", "Turing, assistant IA");
  document.body.append(panneauIA);
  poigneeIA(panneauIA);
  finPanneauIA = monterAssistant(ctxAssistant({ page: true, apres: () => { if (rafraichirPageIA) rafraichirPageIA(); else if (modal.hidden) route(true); } }),
    { el: panneauIA, panneau: true, fermer: fermerPanneauIA, page: pageCouranteIA, conv: typeof conv === "string" ? conv : convOutilIA });
  convOutilIA = null;
  majBulleIA(); rafraichirPageIA?.();
}
// v0.188 (Kiara 2026-12-09) : sur téléphone, la poignée en haut de la fenêtre Turing l'agrandit ou la réduit (hauteur gardée sur l'appareil).
function poigneeIA(pan) {
  const tel = () => matchMedia("(max-width:820px)").matches, CLE = "bagaschool-ia-hauteur";
  const borner = (h) => { const r = pan.getBoundingClientRect(), haut = ($(".topbar")?.getBoundingClientRect().bottom ?? 60) + 6; return Math.round(Math.max(220, Math.min(h, r.bottom - haut))); };
  const poser = (h, garder) => { pan.style.height = borner(h) + "px"; if (garder) localStorage.setItem(CLE, String(+(parseFloat(pan.style.height) / innerHeight).toFixed(3))); };
  const r0 = +localStorage.getItem(CLE);
  if (tel() && r0 > 0) requestAnimationFrame(() => poser(r0 * innerHeight));
  pan.addEventListener("pointerdown", (e) => {
    const p = e.target.closest(".ia-poignee"); if (!p || !tel()) return;
    e.preventDefault(); p.setPointerCapture(e.pointerId); pan.classList.add("ia-tire");
    const bas = pan.getBoundingClientRect().bottom;
    const bouge = (ev) => poser(bas - ev.clientY + 10, false);
    const fin = () => { p.removeEventListener("pointermove", bouge); pan.classList.remove("ia-tire"); poser(parseFloat(pan.style.height) || pan.offsetHeight, true); };
    p.addEventListener("pointermove", bouge); p.addEventListener("pointerup", fin, { once: true }); p.addEventListener("pointercancel", fin, { once: true });
  });
  pan.addEventListener("keydown", (e) => {
    if (!e.target.closest(".ia-poignee") || !/^Arrow(Up|Down)$/.test(e.key)) return;
    e.preventDefault(); poser(pan.offsetHeight + (e.key === "ArrowUp" ? 60 : -60), true);
  });
}
function fermerPanneauIA() {
  actionsIA?.refuserTout(); // fermer le chat retire les aperçus non validés
  finPanneauIA?.(); finPanneauIA = null; panneauIA?.remove(); panneauIA = null;
  majBulleIA(); rafraichirPageIA?.();
}
actionsIA = creerActionsIA({
  state: () => state, sauver: (c) => save(c), uid, auj: () => isoLocal(new Date()), app, DISCIPLINES, JOURS, jourDe, creneauxDuJour, edtAffiche,
  anneeScolaire, nbSemaines: (annee, pi) => semainesPeriode(annee, pi).liste.length, objectifFait: (p, pi, si, se, k) => qEtat(p, pi, si, se, k, journalFaits()).fait, periodeIndex: () => Math.max(0, (+periodeCourante().slice(1) || 1) - 1),
  TYPES_DEVOIR: DV_TYPES.map((t) => t[0]), TYPES_EVT: Object.keys(TYPES_EVT), GENERATEURS: () => GENERATEURS, nouvelleFiche: ficheVierge, ficheDepuisIA, libItem: libItemIA,
  NOMS_CHAMPS_FICHE: { titre: "titre", discipline: "discipline", domaine: "domaine", niveau: "niveau", sequence: "séquence", numSeance: "numéro de séance", duree: "durée", objectif: "objectif", materiel: "matériel", traceEcrite: "trace écrite", phases: "déroulement" },
  // v0.179 : en vue « période », on affiche la période où l'assistant a fait ses changements
  nomOutil: (id) => OUTILS.find((o) => o.id === id)?.nom ?? "", competence: (id) => compById[id], matieres: matieresEdt,
  // v0.215 : emploi du temps entier, profil de la classe, élèves
  disciplinesProg: () => disciplinesPour().filter((x) => x !== "Autre"),
  // v0.220 : séance faite / reportée, préférences
  prochainsCours, contenuVide, PREFS_CHOIX, PREFS_DEF, COUL_ECOLES, elevesClasse, CATS_COMPORTEMENT,
  genererEdt: (c) => genererEdtIA(c), relayerEdt: (c) => relayerEdtIA(c), slotsEdt: () => slotsEdt(edtAffiche().id), edtIdDuJour: (date) => edtDuJour(date).id,
  // v0.231 : ateliers de la semaine (maternelle)
  maternelle: () => niveauxMat().length > 0, ateliersDe, lundiDe,
  ficheAteliers: (lundi) => { const nm = niveauxMat(); return nouveauxAteliers(uid, lundi, { annee: anneeDeDate(lundi), periode: semaineDans(lundi)?.periode ?? "", niveau: nm.length === 1 ? nm[0] : nm.join("-") }); },
  tournerAteliers: (f) => { const js = state.reglages.jours ?? ["Lundi", "Mardi", "Jeudi", "Vendredi"]; const deja = {}; for (const t of f.temps ?? []) fairTourner(t, f.groupes ?? [], colonnesAteliers(t, js).map((c) => c.cle), deja); },
  // v0.231 : emplois du temps modifiés (variantes datées)
  edts, variantesDe, slotsDe: (id) => slotsEdt(id), edtBase: () => { const e = edtAffiche(); return (e.base && edts().find((x) => x.id === e.base)) || e; }, voirEdt: (id) => { edtVu = id; }, rangerDiscipline: (v) => { const x = disciplineDe({ discipline: v }); return x && x !== "pause" ? x : ""; },
  couleurMatiere: (n) => couleurMatiere(n), NIVEAUX, classeActiveId: () => (state.reglages.classes?.length ? classeActive().id : null), nouveauTableau, arbreZones, rondsTableau, resumeTableau, feuillesTableau, reglerOutil: (id, L) => reglerOutilIA(`#/outils/${id}`, L),
  montrer: ({ periodes, tableau }) => {
    // v0.183 : sur Mon tableau, on affiche le tableau que Turing vient de créer ou de changer
    if (tableau && (location.hash.split("/")[1] || "") === "montableau") tableauAMontrer = tableau;
    if (!["programmations", "progression"].includes(location.hash.split("/")[1] || "") || qVue !== "periode" || !periodes.length) return;
    const ici = qViewPer ?? Math.max(0, qMaintenant(anneeScolaire()).pi); if (!periodes.includes(ici)) qViewPer = Math.min(...periodes); },
  // La page affichée se redessine sans bouger (jamais la page Assistant IA, qui porte la conversation).
  redessiner: () => { appliquerPrefs(); if ((location.hash.split("/")[1] || "accueil") === "assistant") return; if (rafraichirPageIA) rafraichirPageIA(); else if (modal.hidden) route(true); },
});
document.addEventListener("fullscreenchange", majBulleIA); document.addEventListener("webkitfullscreenchange", majBulleIA);
new MutationObserver(majBulleIA).observe(document.body, { attributes: true, attributeFilter: ["class"] });
function viewMoi() {
  app.innerHTML = `<div class="big-cards">
      ${bigCard("#/remplacements", ico("remplacements"), "Mes remplacements", "Écoles, kilomètres, ISSR", "#ffe3ec")}
      ${bigCard("#/calendrier", ico("calendrier"), "Calendrier", "Sorties, réunions, photos, vacances", "#dff1ff")}
      ${bigCard("#/competences", ico("competences"), "Compétences", "Les programmes officiels", "#f4f1fb")}
      ${bigCard("#/preferences", ico("ecriture"), "Mes préférences", "Police, préparation, affichage", "#ffe9d6")}
      ${bigCard("#/reglages", ico("reglages"), "Mon compte", "Compte, synchro, sauvegarde, transfert", "#e6f7e3")}
      ${compte.configure() ? bigCard("#/lier", ico("telecommande"), "Lier un appareil", "Synchro et télécommande, par QR code", "#e9e4ff") : ""}
      <a class="big-card" href="site/aide/" target="_blank" rel="noopener" style="--tile:#ece9ff"><span class="ic">${ico("fiche-lecture")}</span><span><b>Aide</b><span class="d">Guides et vidéos de chaque page</span></span></a>
      ${bigCard("#/aide", ico("aide"), "Installer et projeter", "Ordinateur, téléphone, TBI", "#fff0c2")}
      <button type="button" class="big-card" id="moiVisite" style="--tile:#e3f4ff"><span class="ic">${ico("bienvenue")}</span><span><b>Revoir la visite</b><span class="d">Un petit tour de l'app en 1 minute</span></span></button>
      ${compte.configure() ? bigCard("#/messages", ico("avis"), nomMessages(), adminConnu ? "Les conversations avec les profs" : "Écris-nous : un bug, une idée, une question", "#ffe3c7").replace("</a>", nonLusMessages ? `<span class="n nouveau">${nonLusMessages}</span></a>` : "</a>") : ""}
      ${compte.configure() ? bigCard("#/inviter", ico("groupes"), "Inviter des collègues", "Un lien d'invitation pour chaque collègue", "#e6f7e3") : ""}
      ${compte.configure() && adminConnu ? bigCard("#/admin", ico("reglages"), "Administration", "Comptes, invitations, avis, assistant IA", "#ece9ff") : ""}
    </div>
    <p class="moi-pied"><a href="#/credits">${picto("info")} Crédits et sources</a></p>`;
  $("#moiVisite")?.addEventListener("click", visiteApp);
}


// ---------- v0.151 : tableau de Mon tableau lié à la matière de la séance en cours ----------
// Un tableau porte t.matieres (clés ci-dessous) et t.quand ("proposer" | "ouvrir"). Quand une séance d'une de ces
// matières est en cours (créneaux du jour, cahier journal compris), une carte propose d'ouvrir le tableau, une fois par
// séance. « ouvrir » : si Mon tableau est déjà à l'écran, il change tout seul (la carte permet de revenir). On ne
// quitte jamais la page où se trouve la prof.
const cleMatiere = (s) => { const d = disciplineDe(s); return d && d !== "pause" ? d : d === "pause" ? "" : (s.discipline || "").trim(); };
const LIB_MATIERE = { "Mathématiques": "Maths", "Langues vivantes": "Langues", "Sciences et technologie": "Sciences", "Questionner le monde": "QLM", "Histoire-géographie": "Histoire-géo", "Arts plastiques": "Arts", "Éducation musicale": "Musique" };
function matieresEdt() {
  const vu = new Map();
  for (const e of edts()) for (const s of slotsEdt(e.id)) { const k = cleMatiere(s); if (k && !vu.has(k)) vu.set(k, LIB_MATIERE[k] ?? k); }
  return [...vu];
}
function titreSeance(date, s) {
  const c = state.journal[date]?.creneaux?.[s.id], f = c?.ficheId && state.fiches.find((x) => x.id === c.ficheId);
  return (f?.titre || c?.notes?.split("\n").find((l) => l.trim()) || c?.objectif || s.libelle || "").trim();
}
let propoTableau = null; // { cle, el, avant }
function fermerPropoTableau() { propoTableau?.el.remove(); propoTableau = null; }
function verifierTableauSeance() {
  const vue = location.hash.split("/")[1] || "accueil";
  if (["voir", "connexion", "inscription", "bienvenue", "lier", "telecommande"].includes(vue) || document.body.classList.contains("projection")) return;
  const tabs = state.reglages.monTableau?.tableaux ?? [];
  if (!tabs.some((t) => t.matieres?.length)) return fermerPropoTableau();
  const now = new Date(), date = localISO(now), hm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  if (state.journal[date]?.imprevu?.journee) return fermerPropoTableau();
  // créneaux parallèles (classe à plusieurs niveaux) : le premier qui a un tableau lié
  let s = null, t = null;
  for (const x of creneauxDuJour(date)) if (x.debut <= hm && hm < x.fin && !t) { t = tabs.find((y) => y.matieres?.includes(cleMatiere(x))); if (t) s = x; }
  const cle = s && t ? `${date}:${s.id}:${t.id}` : null;
  if (propoTableau && propoTableau.cle !== cle) fermerPropoTableau();
  if (!cle || propoTableau) return;
  const vus = JSON.parse(sessionStorage.getItem("bagaschool-mt-propose") || "[]");
  if (vus.includes(cle)) return;
  const marquer = () => sessionStorage.setItem("bagaschool-mt-propose", JSON.stringify([...vus.slice(-30), cle]));
  const dansTableau = vue === "montableau", actif = state.reglages.monTableau.actif;
  if (dansTableau && actif === t.id) { marquer(); return; } // déjà le bon tableau
  const ouvrir = (id) => { if (location.hash.split("/")[1] === "montableau") dispatchEvent(new CustomEvent("mt-changer", { detail: id })); else { state.reglages.monTableau.actif = id; save("reglages"); location.hash = "#/montableau"; } };
  const auto = dansTableau && t.quand === "ouvrir";
  const avant = tabs.find((x) => x.id === actif);
  if (auto) ouvrir(t.id);
  marquer();
  const titre = titreSeance(date, s);
  const el = document.createElement("div");
  el.className = "propo-tableau";
  el.setAttribute("role", "status");
  el.innerHTML = `<div class="pt-txt"><span class="pt-quand">${picto("clock")} ${esc(s.debut.replace(":", "h"))} · ${esc(s.discipline || "")}</span>
      ${titre ? `<b>${esc(titre)}</b>` : ""}
      <div class="pt-act">${auto
        ? `<span class="pt-fait">${picto("check")} Tableau « ${esc(t.nom)} » ouvert</span>${avant ? `<button type="button" class="ghost small" data-pt="revenir">Revenir à « ${esc(avant.nom)} »</button>` : ""}`
        : `<button type="button" class="primary small" data-pt="ouvrir">${picto("presentation")} Ouvrir « ${esc(t.nom)} »</button><button type="button" class="ghost small" data-pt="plus-tard">Plus tard</button>`}</div></div>
    <button type="button" class="pt-x" data-pt="plus-tard" aria-label="Fermer">${picto("x")}</button>`;
  el.addEventListener("click", (e) => {
    const a = e.target.closest("[data-pt]")?.dataset.pt; if (!a) return;
    fermerPropoTableau();
    if (a === "ouvrir") ouvrir(t.id);
    if (a === "revenir" && avant) ouvrir(avant.id);
  });
  document.body.appendChild(el);
  propoTableau = { cle, el };
  if (auto) setTimeout(() => { if (propoTableau?.el === el) fermerPropoTableau(); }, 30000);
}
// ---------- routeur ----------
const TITLES = { assistant: "Turing", plan: "Plan de classe", accueil: "Tableau de bord", outils: "Au tableau", montableau: "Mon tableau", imprimer: "À imprimer", edt: "Emploi du temps", programmations: "Programmation", progression: "Progression", fiches: "Fiches de préparation", evaluations: "Évaluations", classe: "Mes élèves", competences: "Compétences", preferences: "Mes préférences", reglages: "Mon compte", journal: "Cahier journal", appel: "Appel et cantine", calendrier: "Calendrier", telecommande: "Télécommande", lier: "Lier un appareil", devoirs: "Devoirs", suivi: "Résultats de la classe", comportement: "Comportement", carnet: "Carnet de suivi", preparer: "Préparer", moi: "Moi", apc: "APC", aide: "Installer et projeter", credits: "Crédits et sources", remplacements: "Mes remplacements", ressources: "Mes documents", numeriser: "Numériser un document", editer: "Éditer un document", rediger: "Document", partager: "Partager ma journée", voir: "Journée de classe", connexion: "Se connecter", inscription: "Créer mon compte", bienvenue: "Bienvenue", admin: "Administration", messages: "Messages", inviter: "Inviter des collègues" };
function setTitle(t) { $("#viewTitle").textContent = t; document.title = `${t} · BagaSchool`; }
function notFound() { app.innerHTML = `<p>Élément introuvable. <a href="#/accueil">Retour</a></p>`; }
function route(doux = false) {
  if (!doux) closeModal(true);
  const y = window.scrollY;
  try { toolCleanup?.(); } catch {}
  toolCleanup = null;
  app.onclick = app.oninput = app.onchange = app.ondragstart = app.ondragend = app.ondragover = app.ondragleave = app.ondrop = null;
  const [, name = "accueil", id, sub] = location.hash.split("/");
  if (id === "new" && name === "fiches") { location.replace(`#/fiches/${newFiche().id}`); return; }
  if (id === "modele" && name === "fiches") { location.replace("#/fiches"); setTimeout(choisirModele, 0); return; }
  // v0.202 : #/fiches/ateliers/<date> ouvre les ateliers de cette semaine, ou une page qui propose de les créer.
  if (id === "ateliers" && name === "fiches") {
    const l = /^\d{4}-\d{2}-\d{2}$/.test(sub ?? "") ? lundiDe(sub) : lundiAPreparer(), f = ateliersDe(l);
    if (f) { location.replace(`#/fiches/${f.id}`); return; }
    if (!sub) { location.replace(state.fiches.some((x) => x.genre === "ateliers") ? `#/fiches/ateliers/${l}` : `#/fiches/${nouvelleFicheAteliers(l).id}`); return; }
  }
  // #/bilan ou #/bilan/<date> : l'accueil, avec la fenêtre du bilan du soir (adresse donnée par Turing).
  if (name === "inspection") { location.replace("#/accueil"); setTimeout(() => dossierInspection(id), 60); return; }
  if (name === "bilan") { const jour = /^\d{4}-\d{2}-\d{2}$/.test(id ?? "") ? id : isoLocal(new Date()); location.replace("#/accueil"); setTimeout(() => bilanSoir(jour), 60); return; }
  if (id === "new" && name === "apc") { location.replace(`#/apc/${newApc().id}`); return; }
  if (id === "new" && name === "evaluations") { location.replace(`#/evaluations/${newEval().id}`); return; }
  setTitle(name === "messages" ? nomMessages() : TITLES[name] ?? "");
  majNavigation(name, id);
  majClasseSel(name);
  document.body.classList.remove("nav-open");
  window.scrollTo(0, doux ? y : 0);
  const views = {
    accueil: viewAccueil,
    preparer: viewPreparer, moi: viewMoi,
    outils: () => (id ? viewOutil(id) : viewOutils()),
    montableau: () => {
      if (!state.reglages._outilEssaye) { state.reglages._outilEssaye = true; save("reglages"); }
      const finMT = viewMonTableau(app, {
        turing: iaVisible() ? () => (panneauIA ? fermerPanneauIA() : ouvrirPanneauIA()) : null,
        outils: OUTILS, reglages: () => state.reglages, save: () => save("reglages"), esc, openModal, closeModal, catOutil, cats: CATS_OUTILS,
        monter: (el, o, depart, retenir) => { const fin = o.mount(el, { ...ctxMontage((gen, reglages) => { state.reglages.imprimer ??= {}; state.reglages.imprimer[gen] = { ...state.reglages.imprimer[gen], ...reglages }; save("reglages"); location.hash = `#/imprimer/${gen}`; }), ...(depart ? { depart } : {}), ...(retenir ? { retenir } : {}) }); lancerApresVoix(el, o.id); return fin; },
        boutonVoix,
        installerBarre, installerAnnotation, tapFiable, ctxBarre, quitter: () => { location.hash = "#/outils"; }, matieres: matieresEdt, aide,
      });
      // les changements de Turing (aperçu, validation, refus) redessinent le tableau sans remonter la page
      // (seulement si les tableaux ont changé : ouvrir ou fermer le panneau ne remonte pas les outils en cours)
      const signe = () => JSON.stringify((state.reglages.monTableau?.tableaux ?? []).map((t) => [t.id, t.nom, t.racine, (t.groupes ?? []).map((g) => g.outils)]));
      let vu = signe();
      rafraichirPageIA = () => {
        $(".mt-turing")?.classList.toggle("on", !!panneauIA);
        const sg = signe(), cible = tableauAMontrer && state.reglages.monTableau?.tableaux.some((t) => t.id === tableauAMontrer) ? tableauAMontrer : null;
        if (sg === vu && !cible) return;
        vu = sg; if (cible) tableauAMontrer = null;
        dispatchEvent(new CustomEvent("mt-rafraichir", { detail: cible }));
      };
      toolCleanup = () => { rafraichirPageIA = null; finMT(); };
    },
    imprimer: () => (id ? viewGenerateur(id) : viewImprimer()),
    edt: () => (id === "liste" ? viewEdtListe() : viewEdt()),
    programmations: () => (id ? ouvrirProgDans(id, sub) : viewProgList()),
    progression: () => viewProgList(),
    progressions: () => { qVue = "semaine"; location.replace("#/progression"); },
    fiches: () => (id === "ateliers" ? (setTitle("Ateliers de la semaine"), viewAteliersVide(app, ctxAteliers(), lundiDe(sub))) : id ? viewFiche(id) : viewFiches()),
    evaluations: () => (id ? viewEval(id) : viewEvals()),
    classe: () => (id ? viewEleve(id, sub) : viewClasse()), plan: () => viewPlanClasse(id), competences: viewCompetences, preferences: viewPreferences, reglages: viewReglages,
    telecommande: () => { toolCleanup = viewTelecommande(app, { outils: OUTILS, actif: syncActif() }); },
    lier: () => viewLier(app, ctxLiaison(), id),
    connexion: () => viewConnexion(id), inscription: () => viewInscription(id), bienvenue: () => viewBienvenue(id), admin: viewAdmin,
    devoirs: () => viewDevoirs(id), suivi: () => viewSuivi(id), apc: () => (id ? viewApc(id) : viewApcList()), comportement: () => viewComportement(id), carnet: () => viewCarnetClasse(app, depsCarnet()), aide: viewAide, credits: () => viewCredits(app),
    journal: () => (id === "semaine" ? viewEdtDetail({ journal: true, date: sub }) : viewJournal(id)), appel: () => (id === "bilan" ? viewAppelBilan() : viewAppel(id)), calendrier: viewCalendrier, remplacements: viewRemplacements, partager: () => viewPartager(ctxPartage(), id), voir: () => viewVoir(ctxPartage(), location.hash.slice("#/voir/".length)), ressources: () => (id ? viewRessource(id) : viewRessources()),
    numeriser: () => { toolCleanup = viewNumeriser(app, id, { openModal, closeModal }); },
    editer: () => { toolCleanup = viewEditer(app, id); },
    rediger: () => {
      if (!id) { const d = nouveauDoc(); numEnregistrer(d).then(() => location.replace(`#/rediger/${d.id}`)).catch((err) => { app.innerHTML = `<p class="err">Impossible de créer le document (${esc(err?.message || err)}).</p>`; }); return; }
      toolCleanup = viewRediger(app, id, ctxRedaction());
    },
    messages: () => { toolCleanup = viewMessages(app, { pageAvant: () => pageAvantMessages, version: VERSION, surLu: rafraichirNonLus }, id); },
    inviter: () => viewInviter(app),
    assistant: viewAssistant,
  };
  if (name !== "messages") pageAvantMessages = location.hash || "#/accueil";
  document.body.dataset.view = name;
  if (name !== "outils" && ecran.actif) surveiller();
  (views[name] ?? notFound)();
  // Pages en grille de cartes : les cartes entrent en cascade (pas de glissement de toute la page).
  const grille = !id && ["outils", "imprimer", "preparer", "moi"].includes(name);
  // route est aussi appelé par hashchange avec l'événement en argument : seul route(true) est un redessin doux.
  if (grille) { if (doux === true) calme(app); else cascade(app); }
  else if (!doux && !(name === "outils" && id) && name !== "montableau") entree(app);
  majBulleIA(); actionsIA?.apresRoute();
}
initInstallation();
initAnimations();
installerAides();
introsEnAide(app, $("#viewTitle"));
coinsColles();
$("#navBackdrop").onclick = () => document.body.classList.remove("nav-open");
// v0.191 : téléphone, le bouton menu (trois lignes) ouvre la navigation ; la ligne Turing ouvre la page Turing en grand (v0.192).
$("#menuBtn").onclick = () => { const o = document.body.classList.toggle("nav-open"); $("#menuBtn").setAttribute("aria-expanded", String(o)); };
new MutationObserver(() => $("#menuBtn").setAttribute("aria-expanded", String(document.body.classList.contains("nav-open")))).observe(document.body, { attributes: true, attributeFilter: ["class"] });

(async () => {
  state = await db.loadAll();
  rebuildComp();
  initNouveautes();
  await initHistorique().catch((e) => console.warn(e));
  await initBackup().catch(() => {});
  initSync({
    lire: (c) => state[c],
    ecrire: async (c, v) => { syncRecuJusqua = Date.now() + 600; state[c] = v; hist?.connaitre(c, v); await db.set(c, v); planifierBackup(); if (c === "reglages") rebuildComp(); rafraichir(); },
    etat: majEtatSync,
    rc: (msg) => { if (msg?.cmd === "sortie") return sortieDistante(msg); surRcEcran(msg); surRcTel(msg); },
  });
  if (compte.configure()) {
    // Démarre la synchro si un compte est connecté sur cet appareil (sans bloquer l'affichage).
    compte.session().then((s) => { if (s) { lancerSync(); compte.signalerPresence(VERSION); rafraichirNonLus(); } }).catch((e) => console.warn(e));
    compte.surChangementSession((evt) => { if (evt === "SIGNED_OUT") { arreter(); oublierCle().catch(() => {}); nonLusMessages = 1; rafraichirNonLus(); } else if (evt === "SIGNED_IN") setTimeout(rafraichirNonLus, 500); });
    // Pastille des messages : revérifiée quand on revient sur l'app (au plus toutes les 2 minutes).
    let dernierNonLus = Date.now();
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && Date.now() - dernierNonLus > 120000) { dernierNonLus = Date.now(); rafraichirNonLus(); } });
  }
  db.requestPersistence();
  // Retour du lien « mot de passe oublié » : on ouvre la session, on efface les jetons de l'adresse, puis nouveau mot de passe.
  if (compte.configure() && /(access_token|error_code)=/.test(location.hash)) {
    const r = await compte.retourLienMotDePasse().catch(() => "lien_expire");
    history.replaceState(null, "", location.pathname + (r ? `#/connexion/~${r}` : "#/accueil"));
  }
  // Premier lancement sans compte (téléphone ou ordinateur) : accueil guidé, qui propose le compte, l'installation et la liaison.
  if (compte.configure() && !state.reglages._introVue && /^(#\/?(accueil)?)?$/.test(location.hash)) {
    const s = await compte.session().catch(() => null);
    if (!s) location.replace("#/bienvenue");
  }
  window.addEventListener("hashchange", route);
  installerVoix({ toast, lancer: lancerVoix, commande: commandeVoix, get turing() { return iaVisible() ? demanderATuring : null; } });
  route();
  // v0.151 : tableau lié à la séance en cours (vérifié à chaque page et toutes les 20 s)
  window.addEventListener("hashchange", () => setTimeout(verifierTableauSeance, 400));
  setTimeout(verifierTableauSeance, 1200);
  setInterval(verifierTableauSeance, 20e3);
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    // Mises à jour : le service worker prend la nouvelle version dès qu'elle est publiée ; on propose de recharger.
    const avaitUnSW = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener("controllerchange", () => { if (avaitUnSW) afficherMiseAJour(); });
    navigator.serviceWorker.register("sw.js").then((reg) => {
      document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") reg.update().catch(() => {}); });
      setInterval(() => reg.update().catch(() => {}), 30 * 60e3);
    }).catch(() => {});
  }
})();
