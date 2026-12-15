// Ateliers de la semaine (maternelle, v0.63) : une fiche de préparation de genre « ateliers ».
// Rangée avec les autres fiches (state.fiches), donc synchronisée, sauvegardée et listée dans Fiches de prép.
//
// f = { id, genre: "ateliers", titre, semaine (lundi ISO), date (= semaine), annee, periode, niveau,
//       groupes: [{ id, nom, couleur, eleves: [ids] }],
//       temps: [{ id, nom, domaines, moment: "matin" | "aprem",
//                 ateliers: [{ id, type, titre, domaine, prerequis, competences: [ids], comp, descriptif }],
//                 jours: [noms de jours] (absent = tous les jours de classe), passages: 1 à 3 par jour (absent = 1),
//                 rotation: { [jour ou "jour#2"]: { [groupeId]: atelierId } },
//                 places: { [jour ou "jour#2"]: "matin" | "aprem" } (absent = le moment des ateliers) }],
//       notes, phases: [], competences: [] }
// Le modèle imprimé reprend la fiche « Descriptif des ateliers » : bandeau par moment de la journée avec ses domaines,
// une carte par atelier (Domaine, Pré-requis, Compétences travaillées, Descriptif et matériel).
import { TYPES_ATELIER, COULEURS_GROUPES, DISCIPLINES_MAT, domaineMat } from "./data/maternelle.js";
import { aide } from "./aide.js";

const typeAt = (id) => TYPES_ATELIER.find((t) => t.id === id) ?? TYPES_ATELIER[3];
// Codes numérotés par type dans un moment : AD1, AA1, AA2…
export function codes(t) {
  const n = {};
  return Object.fromEntries(t.ateliers.map((a) => { const T = typeAt(a.type); n[T.code] = (n[T.code] || 0) + 1; return [a.id, `${T.code}${n[T.code]}`]; }));
}
const atelier = (uid, type, extra = {}) => ({ id: uid(), type, titre: "", domaine: "", prerequis: "", competences: [], comp: "", descriptif: "", ...extra });

export function nouveauxAteliers(uid, lundi, init = {}) {
  return {
    id: uid(), genre: "ateliers", titre: "Ateliers de la semaine", semaine: lundi, date: lundi, niveau: "", notes: "",
    discipline: "", competences: [], phases: [],
    groupes: COULEURS_GROUPES.slice(0, 4).map(([nom, couleur]) => ({ id: uid(), nom, couleur, eleves: [] })),
    temps: [
      { id: uid(), nom: "Ateliers du matin", moment: "matin", domaines: "Développement et structuration du langage oral et écrit / Acquisition des premiers outils mathématiques",
        ateliers: [atelier(uid, "dirige"), atelier(uid, "atsem"), atelier(uid, "autonome"), atelier(uid, "autonome")], rotation: {} },
      { id: uid(), nom: "Ateliers de l'après-midi", moment: "aprem", domaines: "Développement et structuration du langage oral et écrit / Découvrir le monde / Activités artistiques",
        ateliers: [atelier(uid, "dirige"), atelier(uid, "autonome"), atelier(uid, "autonome")], rotation: {} },
    ],
    ...init,
  };
}
// v0.200 (demande de la sœur de Kiara) : chaque moment tourne sur les jours choisis (un seul jour ou tous), avec 1 à 3 passages
// par jour. Le premier passage garde la clé du jour (« Lundi »), donc les rotations d'avant restent lisibles.
const nbPassages = (t) => Math.max(1, Math.min(3, +t.passages || 1));
const cle = (j, p) => (p > 1 ? `${j}#${p}` : j);
export const joursDe = (t, js) => { const l = js.filter((j) => !t.jours || t.jours.includes(j)); return l.length ? l : js; };
export const colonnes = (t, js) => joursDe(t, js).flatMap((j) => Array.from({ length: nbPassages(t) }, (_, k) => ({ j, p: k + 1, cle: cle(j, k + 1) })));
// Une même activité : même atelier, ou deux ateliers au même titre (un atelier dupliqué, ou repris dans l'autre moment).
export const cleActivite = (a) => (a.titre ?? "").trim().toLowerCase().replace(/\s+/g, " ") || a.id;
// Activités déjà faites par chaque groupe dans les autres moments de la fiche : { groupeId: Set(clés) }.
export function dejaFaites(f, sauf = null) {
  const d = {};
  for (const t of f.temps ?? []) if (t !== sauf) for (const r of Object.values(t.rotation ?? {})) for (const [g, aid] of Object.entries(r)) {
    const a = t.ateliers.find((x) => x.id === aid); if (a) (d[g] ??= new Set()).add(cleActivite(a));
  }
  return d;
}
// Rotation classique : le groupe g fait l'atelier (g + c) à la c-ième colonne (jour ou passage).
// v0.257 (sœur de Kiara) : jamais deux fois la même activité dans la semaine pour un groupe. Quand il y a plus de passages
// que d'ateliers, les passages en trop restent libres. deja : activités déjà faites dans les autres moments (complété ici).
export function fairTourner(t, groupes, cles, deja = {}) {
  t.rotation = {};
  const n = t.ateliers.length;
  if (!n) return;
  cles.forEach((c, d) => {
    const r = {}, pris = new Set();
    groupes.forEach((g, k) => {
      const fait = (deja[g.id] ??= new Set());
      const libres = Array.from({ length: n }, (_, i) => t.ateliers[(k + d + i) % n]).filter((a) => !fait.has(cleActivite(a)));
      const a = libres.find((x) => !pris.has(x.id)) ?? libres[0];
      if (!a) return;
      r[g.id] = a.id; pris.add(a.id); fait.add(cleActivite(a));
    });
    t.rotation[c] = r;
  });
}
// Cases où un groupe refait une activité déjà faite plus tôt dans la semaine : Set("tempsId|clé|groupeId").
export function doublons(f, js) {
  const vus = {}, L = [];
  for (const t of f.temps ?? []) for (const c of colonnes(t, js)) L.push({ t, c, ordre: js.indexOf(c.j) * 10 + (placeDe(t, c.cle) === "aprem" ? 5 : 0) + c.p });
  L.sort((a, b) => a.ordre - b.ordre);
  const D = new Set();
  for (const { t, c } of L) for (const [g, aid] of Object.entries(t.rotation?.[c.cle] ?? {})) {
    const a = t.ateliers.find((x) => x.id === aid); if (!a) continue;
    const k = cleActivite(a), s = (vus[g] ??= new Map());
    if (s.has(k)) D.add(`${t.id}|${c.cle}|${g}`); else s.set(k, c.j);
  }
  return D;
}
// Pour le cahier journal : ce que fait chaque groupe ce jour-là pendant le moment donné (un atelier par passage).
// repos : ce moment n'a pas d'ateliers ce jour-là (jour non choisi pour la rotation).
export function rotationDuJour(f, jour, moment) {
  const t = f.temps.find((x) => x.moment === moment) ?? (f.temps.length === 1 ? f.temps[0] : null);
  if (!t) return null;
  if (t.jours && !t.jours.includes(jour)) return { t, lignes: [], repos: true };
  const cs = codes(t), ps = Array.from({ length: nbPassages(t) }, (_, k) => t.rotation?.[cle(jour, k + 1)] ?? {});
  return { t, lignes: f.groupes.map((g) => {
    const items = ps.map((r) => t.ateliers.find((x) => x.id === r[g.id])).filter(Boolean).map((a) => ({ a, code: cs[a.id] }));
    return { g, a: items[0]?.a, code: items[0]?.code, items };
  }) };
}
// v0.253 (sœur de Kiara) : chaque passage a sa place dans la journée, matin ou après-midi (t.places[clé], sinon le moment
// des ateliers), et va dans son propre créneau d'ateliers : les passages d'une demi-journée remplissent ses créneaux d'ateliers
// dans l'ordre (avant puis après la récréation). Plus de passages que de créneaux : le dernier créneau prend le reste.
// Une demi-journée sans créneau d'ateliers ce jour-là envoie ses passages dans l'autre.
export const placeDe = (t, c) => t.places?.[c] ?? (t.moment === "aprem" ? "aprem" : "matin");
const demiDe = (x) => { const [h, m] = String(x.debut).split(":").map(Number); return h * 60 + (m || 0) < 720 ? "matin" : "aprem"; };
// creneaux : les créneaux d'ateliers du jour (triés par heure) ; s : l'un d'eux.
export function ateliersDuCreneau(f, jour, creneaux, s) {
  const P = { matin: [], aprem: [] };
  let repos = false;
  for (const t of f.temps) {
    if (t.jours && !t.jours.includes(jour)) { repos = true; continue; }
    for (let p = 1; p <= nbPassages(t); p++) P[placeDe(t, cle(jour, p))].push({ t, r: t.rotation?.[cle(jour, p)] ?? {} });
  }
  const C = { matin: creneaux.filter((x) => demiDe(x) === "matin"), aprem: creneaux.filter((x) => demiDe(x) === "aprem") };
  for (const [a, b] of [["matin", "aprem"], ["aprem", "matin"]]) if (P[a].length && !C[a].length) { P[b].push(...P[a]); P[a] = []; }
  const d = demiDe(s), mien = C[d], k = mien.findIndex((x) => x.id === s.id), L = P[d];
  const miens = k < 0 ? [] : k < mien.length - 1 ? L.slice(k, k + 1) : L.slice(k);
  if (!miens.length) return repos || L.length ? { t: L[0]?.t ?? f.temps[0], lignes: [], repos: true } : null;
  return { t: miens[0].t, lignes: f.groupes.map((g) => {
    const items = miens.map(({ t, r }) => { const a = t.ateliers.find((x) => x.id === r[g.id]); return a ? { a, code: codes(t)[a.id] } : null; }).filter(Boolean);
    return { g, a: items[0]?.a, code: items[0]?.code, items };
  }) };
}
// Recopie sur la semaine suivante : quand la semaine n'a pas assez de passages pour tous les ateliers, la rotation
// continue là où elle s'est arrêtée (sinon chaque groupe referait les mêmes ateliers que la semaine d'avant).
export function continuerRotation(t, js, semaines = 1) {
  const n = t.ateliers.length, C = colonnes(t, js).length;
  if (!n || C >= n || !t.rotation) return;
  const dec = (C * semaines) % n, ids = t.ateliers.map((a) => a.id);
  for (const r of Object.values(t.rotation)) for (const g in r) { const i = ids.indexOf(r[g]); if (i >= 0) r[g] = ids[(i + dec) % n]; }
}
// Texte d'une ligne du cahier journal : « AD1 Le marchand » ou, sur plusieurs passages, « AD1 Le marchand puis AA2 Perles ».
export const texteLigne = (l, esc) => (l.items.length ? l.items.map((i) => `<b>${esc(i.code)}</b> ${esc(i.a.titre || "")}`.trim()).join(" puis ") : "—");

// ---------- page d'édition ----------
export function viewAteliers(app, ctx, f) {
  const { state, save, esc, $, $$, picto, uid, openModal, closeModal, pickCompetences, compById } = ctx;
  const sauver = () => save("fiches");
  const jours = () => state.reglages.jours ?? ["Lundi", "Mardi", "Jeudi", "Vendredi"];
  const nivs = () => { const n = ctx.niveauxDe(f.niveau); return n.length ? n : ctx.niveauxClasse(); };
  const domaines = () => { const n = nivs(), elem = n.some((x) => !["PS", "MS", "GS"].includes(x)); return [...DISCIPLINES_MAT, ...(elem ? ctx.disciplinesElem() : [])]; };
  const opts = (l, v, vide) => `${vide !== undefined ? `<option value="">${esc(vide)}</option>` : ""}${(v && !l.includes(v) ? [v, ...l] : l).map((x) => `<option ${x === v ? "selected" : ""}>${esc(x)}</option>`).join("")}`;
  const T = (tid) => f.temps.find((x) => x.id === tid);
  const A = (tid, aid) => T(tid)?.ateliers.find((x) => x.id === aid);
  const chips = (ids, tid, aid) => ids.map((id) => { const c = compById[id]; return `<span class="chip">${esc(c ? c.texte : "(compétence inconnue)")} <button type="button" class="x" data-rmcomp="${tid}:${aid}:${id}" aria-label="Retirer">×</button></span>`; }).join("");
  const carte = (t, a, code, k) => {
    const ty = typeAt(a.type), dm = domaineMat(a.domaine);
    return `<article class="at-carte" style="--t:${ty.couleur};--tf:${ty.fond}">
      <header>
        <span class="at-code">${code}</span>
        <select data-a="${t.id}:${a.id}" data-f="type" aria-label="Type d'atelier">${TYPES_ATELIER.map((x) => `<option value="${x.id}" ${x.id === a.type ? "selected" : ""}>${esc(x.court)}</option>`).join("")}</select>
        <span class="at-move"><button type="button" class="ghost small" data-aup="${t.id}:${k}" ${k ? "" : "disabled"} aria-label="Avancer">←</button><button type="button" class="ghost small" data-adown="${t.id}:${k}" ${k < t.ateliers.length - 1 ? "" : "disabled"} aria-label="Reculer">→</button><button type="button" class="ghost small" data-adup="${t.id}:${a.id}" title="Dupliquer l'atelier" aria-label="Dupliquer">${picto("copy")}</button><button type="button" class="ghost small" data-arm="${t.id}:${a.id}" aria-label="Supprimer l'atelier">${picto("trash-2")}</button></span>
      </header>
      <input class="at-titre" data-a="${t.id}:${a.id}" data-f="titre" value="${esc(a.titre)}" placeholder="Nom de l'atelier (ex. Le jeu du marchand)" aria-label="Nom de l'atelier">
      <label>Domaine<select data-a="${t.id}:${a.id}" data-f="domaine" ${dm ? `style="--d:${dm.couleur}"` : ""}>${opts(domaines(), a.domaine, "—")}</select></label>
      <label>Pré-requis<textarea data-a="${t.id}:${a.id}" data-f="prerequis" rows="1" placeholder="Ce que les élèves savent déjà faire">${esc(a.prerequis)}</textarea></label>
      <div class="label-row"><span>Compétences travaillées</span><button type="button" class="ghost small" data-addc="${t.id}:${a.id}">+ Programme</button></div>
      ${a.competences.length ? `<div class="chips">${chips(a.competences, t.id, a.id)}</div>` : ""}
      <textarea data-a="${t.id}:${a.id}" data-f="comp" rows="1" placeholder="${a.competences.length ? "Précisions (facultatif)" : "En quelques mots"}">${esc(a.comp)}</textarea>
      <label>Descriptif et matériel<textarea data-a="${t.id}:${a.id}" data-f="descriptif" rows="3" placeholder="Déroulement, consigne, matériel à préparer">${esc(a.descriptif)}</textarea></label>
    </article>`;
  };
  const rotation = (t) => {
    const cs = codes(t), js = jours(), cols = colonnes(t, js), choisis = joursDe(t, js), n = nbPassages(t);
    if (!t.ateliers.length || !f.groupes.length) return "";
    const rempli = cols.some((c) => Object.keys(t.rotation?.[c.cle] ?? {}).length);
    const manque = t.ateliers.length > cols.length, dbl = doublons(f, js);
    // Où chaque groupe fait déjà chaque activité dans la semaine (pour l'indiquer dans les listes).
    const ou = {};
    for (const t2 of f.temps) for (const c of colonnes(t2, js)) for (const [g, aid] of Object.entries(t2.rotation?.[c.cle] ?? {})) {
      const a = t2.ateliers.find((x) => x.id === aid); if (a) ((ou[g] ??= {})[cleActivite(a)] ??= []).push({ t: t2.id, cle: c.cle, j: c.j });
    }
    const dejaTxt = (g, x, c) => { const l = (ou[g.id]?.[cleActivite(x)] ?? []).filter((o) => !(o.t === t.id && o.cle === c.cle)); return l.length ? ` (déjà ${l[0].j.toLowerCase()})` : ""; };
    const nDbl = [...dbl].filter((k) => k.startsWith(t.id + "|")).length;
    return `<div class="at-rot">
      <div class="label-row"><span>${picto("refresh-cw")} Qui fait quoi, jour par jour</span>
        <span><button type="button" class="ghost small" data-tourner="${t.id}">${picto("shuffle")} ${rempli ? "Refaire la rotation" : "Faire tourner automatiquement"}</button>${rempli ? ` <button type="button" class="link" data-vider="${t.id}">Vider</button>` : ""}</span></div>
      <div class="at-rot-reg">
        <span class="field-label">Tourne sur${aide("Choisis les jours où ces ateliers ont lieu (un seul jour ou toute la semaine) et combien de fois les groupes changent d'atelier dans la journée. La rotation automatique se refait sur ces jours.")}</span>
        <span class="seg mini">${js.map((j) => `<button type="button" data-tj="${t.id}:${j}" class="${choisis.includes(j) ? "on" : ""}" aria-pressed="${choisis.includes(j)}" title="${j}">${j.slice(0, 3)}.</button>`).join("")}</span>
        <span class="seg mini" title="Passages par jour">${[1, 2, 3].map((k) => `<button type="button" data-tp="${t.id}:${k}" class="${n === k ? "on" : ""}">${k} passage${k > 1 ? "s" : ""}</button>`).join("")}</span>
        ${nDbl ? `<span class="at-rot-manque">${picto("triangle-alert")} Un groupe refait une activité déjà faite cette semaine (en rouge). Refais la rotation ou change la case.</span>` : ""}
        ${!manque && f.groupes.length && cols.length > t.ateliers.length ? `<span class="hint">${cols.length} passages pour ${t.ateliers.length} ateliers : chaque groupe fait chaque atelier une fois, les passages en trop restent libres.</span>` : ""}
        ${manque ? `<span class="at-rot-manque">${picto("triangle-alert")} ${cols.length} ${cols.length > 1 ? "passages" : "passage"} pour ${t.ateliers.length} ateliers : chaque groupe n'en fera que ${cols.length}.</span>` : ""}
      </div>
      <div class="at-rot-scroll"><table><thead><tr><th>Groupe</th>${cols.map((c) => { const pl = placeDe(t, c.cle);
          return `<th>${c.j}${n > 1 ? ` <small>${c.p}</small>` : ""}<button type="button" class="at-place" data-tplace="${t.id}|${c.cle}" title="${pl === "aprem" ? "L'après-midi : toucher pour le matin" : "Le matin : toucher pour l'après-midi"}" aria-label="${c.j}${n > 1 ? ` passage ${c.p}` : ""} : ${pl === "aprem" ? "après-midi" : "matin"}">${picto(pl === "aprem" ? "sunset" : "sun")}<span>${pl === "aprem" ? "ap.-midi" : "matin"}</span></button></th>`; }).join("")}</tr></thead><tbody>
        ${f.groupes.map((g) => `<tr><th><span class="at-g" style="--g:${g.couleur}"></span>${esc(g.nom)}</th>${cols.map((c) => {
          const aid = t.rotation?.[c.cle]?.[g.id], a = t.ateliers.find((x) => x.id === aid);
          const d2 = dbl.has(`${t.id}|${c.cle}|${g.id}`);
          return `<td style="${a ? `--t:${typeAt(a.type).fond}` : ""}"${d2 ? ` class="at-double" title="Ce groupe a déjà fait cette activité cette semaine"` : ""}><select data-rot="${t.id}|${c.cle}|${g.id}" aria-label="${esc(g.nom)}, ${c.j}${n > 1 ? `, passage ${c.p}` : ""}"><option value="">—</option>${t.ateliers.map((x) => `<option value="${x.id}" ${x.id === aid ? "selected" : ""}>${cs[x.id]}${x.titre ? ` · ${esc(x.titre)}` : ""}${x.id === aid ? "" : esc(dejaTxt(g, x, c))}</option>`).join("")}</select></td>`;
        }).join("")}</tr>`).join("")}
      </tbody></table></div></div>`;
  };
  const tempsHTML = (t, i) => {
    const cs = codes(t);
    return `<section class="at-temps" style="--b:${t.moment === "aprem" ? "#c9cdfb" : "#bfe1e3"}">
      <div class="at-bande">
        <input class="at-nom" data-t="${t.id}" data-f="nom" value="${esc(t.nom)}" aria-label="Moment">
        <input class="at-doms" data-t="${t.id}" data-f="domaines" value="${esc(t.domaines)}" placeholder="Domaines travaillés" aria-label="Domaines travaillés">
        <div class="seg mini">${[["matin", "Matin"], ["aprem", "Après-midi"]].map(([v, l]) => `<button type="button" data-moment="${t.id}:${v}" class="${t.moment === v ? "on" : ""}">${l}</button>`).join("")}</div>
        ${f.temps.length > 1 ? `<button type="button" class="ghost small" data-trm="${t.id}" aria-label="Supprimer ce moment">${picto("trash-2")}</button>` : ""}
      </div>
      <div class="at-cartes">${t.ateliers.map((a, k) => carte(t, a, cs[a.id], k)).join("")}
        <button type="button" class="at-ajout" data-aadd="${t.id}">${picto("plus")} Ajouter un atelier</button></div>
      ${rotation(t)}
    </section>`;
  };
  const draw = () => {
    const nbEleves = f.groupes.reduce((n, g) => n + (g.eleves?.length ?? 0), 0);
    app.innerHTML = `
      <div class="toolbar no-print"><a href="#/fiches" class="ghost btn ico-tel">${picto("arrow-left")} Fiches</a><span class="grow"></span>
        <button class="ghost ico-tel" id="imp" title="Imprimer ou PDF">${picto("printer")} Imprimer ou PDF</button><button class="danger" id="del" title="Supprimer" aria-label="Supprimer">${picto("trash-2")}<span class="pc-seul"> Supprimer</span></button></div>
      <div class="sheet fiche ateliers">
        <input class="title-input" data-g="titre" value="${esc(f.titre)}" aria-label="Titre" placeholder="Ateliers de la semaine">
        <div class="at-tete">
          ${navSemaine(ctx, f.semaine)}
          <label>Niveau<select data-g="niveau">${ctx.optsNiveau(f.niveau)}</select></label>
        </div>
        <div class="at-groupes">
          <span class="field-label">Groupes</span>
          ${f.groupes.map((g) => `<span class="at-gchip" style="--g:${g.couleur}"><span class="at-g"></span><input data-gr="${g.id}" value="${esc(g.nom)}" aria-label="Nom du groupe" size="${Math.max(4, g.nom.length)}">${g.eleves?.length ? `<small>${g.eleves.length}</small>` : ""}${f.groupes.length > 1 ? `<button type="button" class="x" data-grm="${g.id}" aria-label="Retirer le groupe">×</button>` : ""}</span>`).join("")}
          ${f.groupes.length < COULEURS_GROUPES.length ? `<button type="button" class="ghost small" id="gadd">+ Groupe</button>` : ""}
          ${ctx.eleves().length ? `<button type="button" class="ghost small" id="gcomp">${picto("users")} ${nbEleves ? "Modifier les groupes" : "Composer les groupes"}</button>` : ""}
        </div>
        ${f.temps.map(tempsHTML).join("")}
        <button type="button" class="ghost" id="tadd">+ Ajouter un moment d'ateliers</button>
        <label>${picto("notebook-pen")} Notes, bilan de la semaine<textarea data-g="notes" rows="2" placeholder="Élèves à revoir, ateliers à reprendre la semaine prochaine…">${esc(f.notes ?? "")}</textarea></label>
      </div>`;
  };
  draw();
  app.oninput = (e) => {
    const t = e.target;
    if (t.dataset.a && t.tagName !== "SELECT") { const [tid, aid] = t.dataset.a.split(":"); A(tid, aid)[t.dataset.f] = t.value; }
    else if (t.dataset.t) T(t.dataset.t)[t.dataset.f] = t.value;
    else if (t.dataset.gr) { f.groupes.find((g) => g.id === t.dataset.gr).nom = t.value; t.size = Math.max(4, t.value.length); }
    else if (t.dataset.g && t.dataset.g !== "semaine" && t.tagName !== "SELECT") f[t.dataset.g] = t.value;
    else return;
    sauver();
  };
  app.onchange = (e) => {
    const t = e.target;
    if (t.dataset.a && t.tagName === "SELECT") { const [tid, aid] = t.dataset.a.split(":"); A(tid, aid)[t.dataset.f] = t.value; }
    else if (t.dataset.rot) {
      const [tid, j, gid] = t.dataset.rot.split("|"), r = ((T(tid).rotation ??= {})[j] ??= {});
      if (!t.value) delete r[gid];
      else {
        // Jamais deux fois la même activité dans la semaine : elle quitte l'autre case de ce groupe.
        const k = cleActivite(A(tid, t.value));
        for (const t2 of f.temps) for (const [c, r2] of Object.entries(t2.rotation ?? {})) {
          const a = t2.ateliers.find((x) => x.id === r2[gid]);
          if (a && cleActivite(a) === k && !(t2.id === tid && c === j)) delete r2[gid];
        }
        r[gid] = t.value;
      }
    }
    else if (t.dataset.g === "semaine") { if (t.value) allerSemaine(ctx, ctx.lundiDe(t.value)); return; }
    else if (t.dataset.g === "niveau") f.niveau = t.value;
    else return;
    sauver(); draw();
  };
  app.onclick = (e) => {
    const b = e.target.closest("button"); if (!b) return;
    const d = b.dataset, [tid, x] = (d.aup || d.adown || d.adup || d.arm || d.addc || d.moment || "").split(":");
    if (d.aup || d.adown) { const L = T(tid).ateliers, k = +x, k2 = k + (d.aup ? -1 : 1); [L[k], L[k2]] = [L[k2], L[k]]; }
    else if (d.adup) { const L = T(tid).ateliers, k = L.findIndex((a) => a.id === x); L.splice(k + 1, 0, { ...structuredClone(L[k]), id: uid() }); }
    else if (d.arm) {
      const a = A(tid, x);
      if ((a.titre || a.descriptif || a.prerequis || a.comp) && !confirm("Supprimer cet atelier et son contenu ?")) return;
      const t = T(tid); t.ateliers = t.ateliers.filter((y) => y.id !== x);
      for (const r of Object.values(t.rotation ?? {})) for (const g in r) if (r[g] === x) delete r[g];
    }
    else if (d.aadd) { const t = T(d.aadd); t.ateliers.push(atelier(uid, t.ateliers.some((a) => a.type === "dirige") ? "autonome" : "dirige")); }
    else if (d.moment) T(tid).moment = x;
    else if (d.trm) { if (!confirm("Supprimer ce moment et ses ateliers ?")) return; f.temps = f.temps.filter((t) => t.id !== d.trm); }
    else if (d.tourner) fairTourner(T(d.tourner), f.groupes, colonnes(T(d.tourner), jours()).map((c) => c.cle), dejaFaites(f, T(d.tourner)));
    else if (d.tj) {
      const [t1, j] = d.tj.split(":"), t = T(t1), js = jours(), l = joursDe(t, js);
      const nv = l.includes(j) ? l.filter((x) => x !== j) : js.filter((x) => x === j || l.includes(x));
      if (!nv.length) return;
      if (nv.length === js.length) delete t.jours; else t.jours = nv;
    }
    else if (d.tp) { const [t1, k] = d.tp.split(":"), t = T(t1); if (+k > 1) t.passages = +k; else delete t.passages; }
    else if (d.vider) T(d.vider).rotation = {};
    else if (d.tplace) {
      const [t1, c] = d.tplace.split("|"), t = T(t1), v = placeDe(t, c) === "aprem" ? "matin" : "aprem";
      t.places ??= {};
      if (v === (t.moment === "aprem" ? "aprem" : "matin")) delete t.places[c]; else t.places[c] = v;
      if (!Object.keys(t.places).length) delete t.places;
    }
    else if (d.addc) {
      const a = A(tid, x);
      return pickCompetences(a.competences, (ids) => { a.competences = ids; if (!a.domaine && compById[ids[0]] && domaines().includes(compById[ids[0]].discipline)) a.domaine = compById[ids[0]].discipline; sauver(); draw(); },
        { discipline: a.domaine || DISCIPLINES_MAT[0], niveaux: nivs() });
    }
    else if (d.rmcomp) { const [t1, a1, cid] = d.rmcomp.split(":"); const a = A(t1, a1); a.competences = a.competences.filter((y) => y !== cid); }
    else if (d.grm) {
      f.groupes = f.groupes.filter((g) => g.id !== d.grm);
      for (const t of f.temps) for (const r of Object.values(t.rotation ?? {})) delete r[d.grm];
    }
    else if (b.id === "gadd") { const [nom, couleur] = COULEURS_GROUPES.find(([, c]) => !f.groupes.some((g) => g.couleur === c)) ?? COULEURS_GROUPES[0]; f.groupes.push({ id: uid(), nom, couleur, eleves: [] }); }
    else if (b.id === "gcomp") return composerGroupes();
    else if (b.id === "tadd") { const aprem = f.temps.some((t) => t.moment === "matin"); f.temps.push({ id: uid(), nom: aprem ? "Ateliers de l'après-midi" : "Ateliers du matin", moment: aprem ? "aprem" : "matin", domaines: "", ateliers: [atelier(uid, "dirige"), atelier(uid, "autonome")], rotation: {} }); }
    else if (d.sem) return allerSemaine(ctx, ctx.addDays(f.semaine, +d.sem));
    else if (b.id === "imp") return imprimerAteliers(ctx, f);
    else if (b.id === "del") { if (!confirm("Supprimer cette fiche d'ateliers ?")) return; state.fiches = state.fiches.filter((y) => y.id !== f.id); sauver(); location.hash = "#/fiches"; return; }
    else return;
    sauver(); draw();
  };
  // Composer les groupes avec les élèves de la classe : un élève = un groupe (touche une couleur).
  function composerGroupes() {
    const el = ctx.eleves();
    const groupeDe = (id) => f.groupes.find((g) => g.eleves?.includes(id))?.id ?? "";
    const choix = Object.fromEntries(el.map((x) => [x.id, groupeDe(x.id)]));
    const ligne = (x) => `<div class="at-el"><span>${esc(x.prenom)}${x.nom ? ` ${esc(x.nom[0])}.` : ""}</span><span class="at-el-g">${f.groupes.map((g) => `<button type="button" data-el="${x.id}" data-gid="${g.id}" class="${choix[x.id] === g.id ? "on" : ""}" style="--g:${g.couleur}" title="${esc(g.nom)}" aria-label="${esc(x.prenom)} : ${esc(g.nom)}"></button>`).join("")}</span></div>`;
    const comptes = () => f.groupes.map((g) => `<span class="at-gchip" style="--g:${g.couleur}"><span class="at-g"></span>${esc(g.nom)} <small>${Object.values(choix).filter((v) => v === g.id).length}</small></span>`).join("");
    openModal(`<h2>${picto("users")} Composer les groupes${aide("Touche la couleur du groupe de chaque élève. Les groupes suivent la fiche quand tu la recopies pour la semaine suivante.")}</h2>
      <div class="at-comptes" id="gc">${comptes()}</div>
      <div class="at-els">${el.map(ligne).join("")}</div>
      <div class="actions"><button type="button" class="ghost" id="hasard">${picto("shuffle")} Répartir au hasard</button><button type="button" data-close class="ghost">Annuler</button><button type="button" class="primary" id="ok">Enregistrer</button></div>`, (m) => {
      m.onclick = (e) => {
        const b = e.target.closest("button"); if (!b) return;
        if (b.dataset.el) { choix[b.dataset.el] = choix[b.dataset.el] === b.dataset.gid ? "" : b.dataset.gid; $$(`[data-el="${b.dataset.el}"]`, m).forEach((y) => y.classList.toggle("on", choix[b.dataset.el] === y.dataset.gid)); $("#gc", m).innerHTML = comptes(); }
        if (b.id === "hasard") {
          const ids = el.map((x) => x.id).sort(() => Math.random() - 0.5);
          ids.forEach((id, k) => { choix[id] = f.groupes[k % f.groupes.length].id; });
          $$("[data-el]", m).forEach((y) => y.classList.toggle("on", choix[y.dataset.el] === y.dataset.gid)); $("#gc", m).innerHTML = comptes();
        }
        if (b.id === "ok") { for (const g of f.groupes) g.eleves = el.filter((x) => choix[x.id] === g.id).map((x) => x.id); sauver(); closeModal(true); draw(); }
      };
    });
  }
}

// ---------- semaines (v0.200) ----------
// Chaque semaine a sa propre fiche d'ateliers : changer de semaine ouvre celle de la semaine choisie, ou propose d'en créer une.
function navSemaine(ctx, lundi) {
  const { esc, picto } = ctx, info = ctx.infoSemaine(lundi);
  return `<div class="at-semnav"><span class="colle"><button type="button" class="ghost" data-sem="-7" aria-label="Semaine précédente">${picto("chevron-left")}</button><input type="date" data-g="semaine" value="${esc(lundi)}" aria-label="Aller à la semaine du"><button type="button" class="ghost" data-sem="7" aria-label="Semaine suivante">${picto("chevron-right")}</button></span>
    <div class="at-sem"><b>${esc(ctx.texteSemaine(lundi))}</b>${info ? `<span class="hint">${esc(info)}</span>` : ""}</div></div>`;
}
const allerSemaine = (ctx, lundi) => { location.hash = `#/fiches/ateliers/${lundi}`; };
// Semaine sans fiche : rien n'est créé tant que l'enseignante n'a pas choisi.
export function viewAteliersVide(app, ctx, lundi) {
  const { state, esc, picto } = ctx;
  const toutes = state.fiches.filter((x) => x.genre === "ateliers" && x.semaine).sort((a, b) => (a.semaine < b.semaine ? 1 : -1));
  const src = toutes.find((x) => x.semaine < lundi) ?? toutes.at(-1);
  app.innerHTML = `
    <div class="toolbar no-print"><a href="#/fiches" class="ghost btn ico-tel">${picto("arrow-left")} Fiches</a></div>
    <div class="sheet fiche ateliers">
      <div class="at-tete">${navSemaine(ctx, lundi)}</div>
      <div class="at-vide">
        <p><b>Pas encore d'ateliers pour cette semaine.</b></p>
        <div class="actions">${src ? `<button type="button" class="primary" id="repr">${picto("copy")} Reprendre les ateliers ${esc(ctx.texteSemaine(src.semaine))}</button>` : ""}<button type="button" class="${src ? "ghost" : "primary"}" id="vide">${picto("file-plus")} Fiche vide</button></div>
      </div>
    </div>`;
  app.onchange = (e) => { if (e.target.dataset.g === "semaine" && e.target.value) allerSemaine(ctx, ctx.lundiDe(e.target.value)); };
  app.onclick = (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.sem) return allerSemaine(ctx, ctx.addDays(lundi, +b.dataset.sem));
    if (b.id === "repr") location.replace(`#/fiches/${ctx.copierAteliers(src, lundi).id}`);
    if (b.id === "vide") location.replace(`#/fiches/${ctx.nouvelleFicheAteliers(lundi).id}`);
  };
}

// ---------- impression (feuilles A4 construites par l'app, comme l'emploi du temps) ----------
export function imprimerAteliers(ctx, f) {
  const { esc, compById } = ctx;
  const jours = ctx.state.reglages.jours ?? ["Lundi", "Mardi", "Jeudi", "Vendredi"];
  const avecEleves = f.groupes.some((g) => g.eleves?.length);
  const multi = (s) => esc(String(s ?? "").trim()).replace(/\n/g, "<br>");
  ctx.ouvrirImpression({
    kind: "ateliers", titre: "Imprimer les ateliers",
    defauts: { o: "paysage", titre: "Descriptif des ateliers", vides: true, rotation: true, groupes: avecEleves, quoi: ["descriptif", "rotation"] },
    nom: (c) => `${c.titre || "Ateliers"} ${ctx.texteSemaine(f.semaine)}`,
    champs: [
      { t: "texte", k: "titre", label: "Titre", placeholder: "Descriptif des ateliers" },
      { t: "bascules", label: "Imprimer", items: [["rotation", "Le tableau de rotation (à afficher)"], ["groupes", "La composition des groupes", () => avecEleves], ["vides", "Les rubriques vides, à compléter à la main"]] },
    ],
    feuille: (c) => {
      const info = ctx.infoSemaine(f.semaine);
      const tete = `<h1>${esc(c.titre || "Descriptif des ateliers")}</h1><p>${esc([info, ctx.texteSemaine(f.semaine), f.niveau].filter(Boolean).join(" · "))}</p>`;
      const champ = (lab, html) => (html || c.vides ? `<div class="atp-f"><b>${lab} :</b> ${html || `<span class="atp-ligne"></span>`}</div>` : "");
      const parLigne = c.o === "paysage" ? 4 : 2;
      const blocs = [];
      for (const t of f.temps) {
        const cs = codes(t);
        const carte = (a) => {
          const ty = typeAt(a.type);
          const comp = [...a.competences.map((id) => compById[id]?.texte).filter(Boolean), ...(a.comp?.trim() ? [a.comp.trim()] : [])];
          return `<div class="atp-carte" style="--t:${ty.couleur}">
            <h3>${esc(a.titre || ty.nom)} <span>(${cs[a.id]})</span></h3>${a.titre ? `<p class="atp-type">${esc(ty.nom)}</p>` : ""}
            ${champ("Domaine", esc(a.domaine))}${champ("Pré-requis", multi(a.prerequis))}
            ${champ("Compétences travaillées", comp.length > 1 ? `<ul>${comp.map((x) => `<li>${multi(x)}</li>`).join("")}</ul>` : multi(comp[0]))}
            ${champ("Descriptif et matériel", multi(a.descriptif))}</div>`;
        };
        blocs.push(`<section class="atp-temps"><div class="atp-bande" style="--b:${t.moment === "aprem" ? "#c9cdfb" : "#bfe1e3"}"><b>${esc(t.nom)}</b>${t.domaines?.trim() ? ` : ${esc(t.domaines)}` : ""}</div>
          <div class="atp-cartes" style="--n:${Math.min(parLigne, Math.max(1, t.ateliers.length))}">${t.ateliers.map(carte).join("")}</div></section>`);
      }
      if (c.rotation && f.groupes.length) {
        const tab = (t) => {
          const cs = codes(t), cols = colonnes(t, jours), n = nbPassages(t);
          return `<div class="atp-rot"><h2>${esc(t.nom)}</h2><table><thead><tr><th></th>${cols.map((c) => `<th>${c.j}${n > 1 ? ` (${c.p})` : ""}</th>`).join("")}</tr></thead><tbody>
            ${f.groupes.map((g) => `<tr><th style="--g:${g.couleur}"><span class="atp-g"></span>${esc(g.nom)}</th>${cols.map((c) => {
              const a = t.ateliers.find((x) => x.id === t.rotation?.[c.cle]?.[g.id]);
              return a ? `<td style="--t:${typeAt(a.type).couleur}"><b>${cs[a.id]}</b> ${esc(a.titre || typeAt(a.type).court)}</td>` : `<td></td>`;
            }).join("")}</tr>`).join("")}</tbody></table></div>`;
        };
        blocs.push(`<section class="atp-rots">${f.temps.filter((t) => t.ateliers.length).map(tab).join("")}</section>`);
      }
      if (c.groupes && avecEleves) {
        const noms = Object.fromEntries(ctx.eleves().map((x) => [x.id, x.prenom]));
        blocs.push(`<section class="atp-groupes" style="--n:${Math.min(f.groupes.length, c.o === "paysage" ? 6 : 3)}">${f.groupes.map((g) => `<div style="--g:${g.couleur}"><h3><span class="atp-g"></span>${esc(g.nom)}</h3><ul>${(g.eleves ?? []).map((id) => noms[id]).filter(Boolean).map((n) => `<li>${esc(n)}</li>`).join("")}</ul></div>`).join("")}</section>`);
      }
      return { classe: "ep-ateliers", tete, blocs };
    },
  });
}
