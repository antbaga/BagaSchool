// Carnet de suivi des apprentissages à l'école maternelle (v0.247), d'après le carnet du groupe départemental
// « Maternelle » du Loir-et-Cher (js/data/carnet-mat.js, source citée dans la page et sur #/credits).
// Évaluation positive : on note seulement ce qui est réussi, avec la date (et une remarque si besoin), plus des traces
// (texte, photo). La synthèse de fin de GS suit le modèle national (3 niveaux + réussites observées).
//
// Données :
// - par élève, el.carnet = { v: { clé: { d, n? } }, comptine: { n, d }, perso: [{ id, sec, g, t }], traces: [{ id, sec, d, t, resId? }],
//   synth: { v: { id: 1|2|3 }, obs: { idDomaine: texte }, d } }. Reste avec la liste des élèves (sur l'appareil, jamais
//   envoyé à Turing). Clés : id d'une réussite, `${id}:${ligne}:${col}` pour une case de grille, `lettre:${L}:nom|son`.
//   v0.251 : par période (P1 à P5). x.p = période de la réussite quand la prof l'a choisie (sinon déduite de x.d),
//   el.carnet.enc = { clé: [périodes] } = « en cours, essaie encore » (vu par la prof, pas imprimé : évaluation positive).
// - pour la classe, reglages.carnetMat = { textes: { id: t }, caches: [id], ajouts: [{ id, sec, g, t }], ecole }.
// Les photos des traces vont dans Mes documents (dossier « Carnet de suivi », catégorie Privé), réduites.
import { CARNET_MAT, SYNTHESE_MAT, NIVEAUX_SYNTHESE, LETTRES, SOURCE_CARNET } from "./data/carnet-mat.js";
import { CALENDRIERS } from "./data/calendrier.js";

export const COURTS = { parler: "Parler", histoires: "Histoires", lire: "Lire", ecrire: "Écrire", nombres: "Nombres", problemes: "Problèmes", objets: "Formes, grandeurs",
  deplace: "Se déplacer", cooperer: "Coopérer", arts: "Arts", reperer: "Temps, espace", monde: "Le monde", eleve: "Devenir élève", synthese: "Synthèse GS" };
const COUL_ELEVE = { couleur: "#8a6fd6", fond: "#ece6fb" };

const moisCourt = (iso) => (iso ? new Date(iso + "T00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "short" }) : "");
const dateLongue = (iso) => (iso ? new Date(iso + "T00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) : "");

export function carnetDe(el) {
  const c = (el.carnet ??= {});
  c.v ??= {}; c.enc ??= {}; c.perso ??= []; c.traces ??= []; c.synth ??= {}; c.synth.v ??= {}; c.synth.obs ??= {};
  return c;
}

// ---------- périodes (v0.251) ----------
// Bornes des 5 périodes de l'année scolaire : calendrier officiel de la zone choisie (zone A sans réglage), sinon les mois.
const MOIS_P = [3, 3, 3, 3, 3, 3, 3, 3, 1, 1, 2, 2]; // janvier… décembre, sans calendrier : P3 janv-fév, P4 mars-avr, P5 mai-août
export function bornesPeriodes(d) {
  const an = d.anneeScolaire?.(), cal = CALENDRIERS[an], z = d.state.reglages.zone || "A";
  if (!cal) return null;
  return cal.vacances.map((v) => v[z]?.[0]).filter(Boolean).slice(0, 4); // P1 jusqu'à la veille de la Toussaint, etc.
}
export function periodeDe(d, iso) {
  if (!iso) return 0;
  const b = bornesPeriodes(d);
  if (b) { const i = b.findIndex((x) => iso < x); return i < 0 ? 5 : i + 1; }
  const m = +iso.slice(5, 7); return m >= 3 && m <= 4 ? 4 : m >= 5 && m <= 8 ? 5 : MOIS_P[m - 1];
}
export const periodeReussite = (d, x) => (x ? x.p || periodeDe(d, x.d) : 0);
const NOMS_P = ["sept.-oct.", "nov.-déc.", "janv.-fév.", "mars-avril", "mai-juil."];
// Cases P1 à P5 d'une réussite : réussie dans une période, acquise avant (jusqu'à la période en cours), en cours.
function cellulesP(d, c, k, maintenant) {
  const x = c.v[k], pr = periodeReussite(d, x), enc = c.enc[k] ?? [];
  return [1, 2, 3, 4, 5].map((P) => {
    const etat = pr === P ? "ok" : pr && P > pr && P <= maintenant ? "acq" : !pr || P < pr ? (enc.includes(P) ? "cours" : "") : "";
    const fut = P > maintenant && etat !== "ok" && etat !== "cours";
    const lib = { ok: `Réussi en P${P}`, acq: `Acquis en P${pr}`, cours: `En cours en P${P}` }[etat] ?? `P${P} : toucher pour cocher`;
    return `<button type="button" class="cm-pc${etat ? ` ${etat}` : ""}${P === maintenant ? " now" : ""}${fut ? " fut" : ""}" data-kp="${d.esc(k)}|${P}" title="${lib}" aria-label="${lib}">${etat === "ok" || etat === "cours" ? `P${P}` : etat === "acq" ? d.picto("check") : ""}</button>`;
  }).join("");
}
function enTeteP(maintenant) {
  return `<div class="cm-ph" aria-hidden="true"><span></span>${[1, 2, 3, 4, 5].map((P) => `<span class="${P === maintenant ? "now" : ""}">P${P}<small>${P === maintenant ? "maintenant" : NOMS_P[P - 1]}</small></span>`).join("")}</div>`;
}
function ligneP(d, c, k, t, titre, maintenant, extra = "") {
  const x = c.v[k];
  return `<div class="cm-pl${x ? " on" : ""}"><button type="button" class="cm-pt" data-k="${d.esc(k)}" data-titre="${d.esc(titre)}" title="${x ? `Réussi le ${d.esc(dateLongue(x.d))}${x.n ? ` : ${d.esc(x.n)}` : ""}` : "Marquer comme réussi"}">${d.esc(t)}${x?.n ? ` ${d.picto("message-circle")}` : ""}</button>${extra}<span class="cm-pcs">${cellulesP(d, c, k, maintenant)}</span></div>`;
}
// Un clic sur la case d'une période : vide → réussi dans cette période → en cours → vide.
export function basculerPeriode(d, c, k, P) {
  const x = c.v[k], pr = periodeReussite(d, x), enc = new Set(c.enc[k] ?? []);
  const auj = d.aujourdhui(), dansP = (iso) => periodeDe(d, iso) === P;
  if (pr === P) { delete c.v[k]; enc.add(P); }
  else if (enc.has(P)) enc.delete(P);
  else { c.v[k] = { ...(x ?? {}), d: x && dansP(x.d) ? x.d : auj }; if (dansP(c.v[k].d)) delete c.v[k].p; else c.v[k].p = P; enc.delete(P); }
  if (enc.size) c.enc[k] = [...enc].sort(); else delete c.enc[k];
}

const reglage = (d) => { const r = (d.state.reglages.carnetMat ??= {}); r.textes ??= {}; r.caches ??= []; r.ajouts ??= []; return r; };

// Le carnet de la classe : celui du Loir-et-Cher, avec les intitulés modifiés, les réussites masquées et ajoutées par la prof.
// avecCaches : pour le mode « Modifier », qui montre aussi ce qui est masqué.
export function modele(d, avecCaches = false) {
  const r = reglage(d);
  return CARNET_MAT.map((s) => ({ ...s, groupes: s.groupes.map((g, gi) => ({ ...g, items: [
    ...g.items.map((it) => ({ ...it, t: r.textes[it.id] ?? it.t, orig: it.t, cache: r.caches.includes(it.id) })),
    ...r.ajouts.filter((a) => a.sec === s.id && a.g === gi).map((a) => ({ id: a.id, t: a.t, ajout: true })),
  ].filter((it) => avecCaches || !it.cache) })) }));
}
const couleurs = (d, s) => (s.dom ? d.domaineMat(s.dom) : null) ?? COUL_ELEVE;

// Cases validables d'une réussite (pour les grilles : une par case ; une grille d'une colonne ou d'une ligne = une liste).
export function cases(it) {
  if (it.type === "comptine" || it.type === "lettres") return [];
  if (!it.cols) return [{ k: it.id, t: it.t }];
  const out = [];
  it.lignes.forEach((l, r) => it.cols.forEach((c, k) => out.push({ k: `${it.id}:${r}:${k}`, t: [it.t.replace(/…$/, ""), c, l].filter(Boolean).join(" · ").replace(/\s+·/g, " ·"), court: [c, l].filter(Boolean).join(" · ") })));
  return out;
}
// Nombre de réussites d'une section pour un élève : [réussies, total] (lettres et comptine comptent à part).
export function bilanSection(d, el, s) {
  const c = carnetDe(el); let n = 0, ok = 0;
  for (const g of s.groupes) for (const it of g.items) for (const x of cases(it)) { n++; if (c.v[x.k]) ok++; }
  for (const p of c.perso.filter((p) => p.sec === s.id)) { n++; if (c.v[p.id]) ok++; }
  return [ok, n];
}

// ---------- carnet d'un élève ----------
export function viewCarnetEleve(app, el, onglets, d) {
  const { esc, picto } = d;
  const c = carnetDe(el);
  let sec = sessionStorage.getItem("bagaschool-carnet-sec") || "parler";
  const urls = [];
  const dessiner = () => {
    const M = modele(d);
    if (sec !== "synthese" && !M.some((s) => s.id === sec)) sec = "parler";
    const chips = [...M.map((s) => { const [ok, n] = bilanSection(d, el, s); return `<button type="button" data-sec="${s.id}" class="${sec === s.id ? "on" : ""}" style="--cm:${couleurs(d, s).couleur}">${esc(COURTS[s.id] ?? s.t)}${ok ? ` <span class="cm-nb">${ok}</span>` : ""}</button>`; }),
      `<button type="button" data-sec="synthese" class="${sec === "synthese" ? "on" : ""}">${COURTS.synthese}</button>`].join("");
    app.innerHTML = `
      <div class="toolbar no-print"><a class="pill ico-tel" href="#/classe">${picto("arrow-left")} Mes élèves</a>${onglets}<button type="button" class="ghost no-print ico-tel" id="cmImp" title="Imprimer le carnet">${picto("printer")} Imprimer<span class="pc-seul"> ou PDF</span></button></div>
      <div class="cm-secs seg wrap no-print" role="tablist" aria-label="Parties du carnet">${chips}</div>
      <div class="sheet cm-page">${sec === "synthese" ? syntheseHTML(d, el) : sectionHTML(d, el, M.find((s) => s.id === sec))}
        <p class="cm-source hint">D'après « ${esc(SOURCE_CARNET.titre)} », ${esc(SOURCE_CARNET.auteur)}, ${SOURCE_CARNET.annee} · <a href="${SOURCE_CARNET.url}" target="_blank" rel="noopener">le document d'origine</a></p></div>`;
    chargerPhotos();
  };
  const chargerPhotos = async () => {
    for (const im of app.querySelectorAll("img[data-res]")) {
      const f = await d.res.lire(im.dataset.res).catch(() => null);
      if (f?.blob) { const u = URL.createObjectURL(f.blob); urls.push(u); im.src = u; } else im.closest(".cm-trace")?.classList.add("sans-photo");
    }
  };
  const sauver = () => d.save("eleves");
  const fiche = (k, titre) => {
    const x = c.v[k];
    d.openModal(`<form id="cmF"><h2>${esc(titre)}</h2>
      <div class="grid2"><label>Réussi le<input type="date" name="d" value="${esc(x.d)}" required></label><label>Période<select name="p">${[1, 2, 3, 4, 5].map((P) => `<option value="${P}"${periodeReussite(d, x) === P ? " selected" : ""}>P${P}</option>`).join("")}</select></label></div>
      <label>Remarque (facultatif)<textarea name="n" rows="3" placeholder="Ce que tu as vu, dans quelle activité…">${esc(x.n ?? "")}</textarea></label>
      <div class="actions"><button type="button" class="ghost danger" id="cmRet">${picto("undo-2")} Pas encore réussi</button><span class="grow"></span><button type="button" class="ghost" data-close>Annuler</button><button class="primary">Enregistrer</button></div></form>`, (m) => {
      m.querySelector("#cmF").onsubmit = (e) => { e.preventDefault(); const f = e.target; x.d = f.d.value || x.d; const P = +f.p.value; if (P && periodeDe(d, x.d) !== P) x.p = P; else delete x.p; const n = f.n.value.trim(); if (n) x.n = n; else delete x.n; sauver(); d.closeModal(true); dessiner(); };
      m.querySelector("#cmRet").onclick = () => { delete c.v[k]; sauver(); d.closeModal(true); dessiner(); };
    });
  };
  const ajouterPerso = (secId, g) => d.openModal(`<form id="cmP"><h2>Une réussite de ${esc(el.prenom)}</h2>
      <label>Je sais…<input name="t" required placeholder="Je sais faire mes lacets." autocomplete="off"></label>
      <p class="hint">Elle n'apparaît que dans le carnet de ${esc(el.prenom)}. Pour toute la classe : Mes élèves › Carnet de suivi › Modifier.</p>
      <div class="actions"><span class="grow"></span><button type="button" class="ghost" data-close>Annuler</button><button class="primary">Ajouter</button></div></form>`, (m) => {
    m.querySelector("#cmP").onsubmit = (e) => { e.preventDefault(); const t = e.target.t.value.trim(); if (!t) return; const id = "p-" + d.uid(); c.perso.push({ id, sec: secId, g, t }); c.v[id] = { d: d.aujourdhui() }; sauver(); d.closeModal(true); dessiner(); };
  });
  const trace = (t0, secId) => {
    const t = t0 ?? { d: d.aujourdhui(), t: "" };
    let fichier = null;
    d.openModal(`<form id="cmT"><h2>${t0 ? "Modifier la trace" : "Nouvelle trace"}</h2>
      <div class="grid2"><label>Date<input type="date" name="d" value="${esc(t.d)}" required></label>
      <label>Photo (facultatif)<input type="file" name="photo" accept="image/*"></label></div>
      ${t.resId ? `<p class="hint">Une photo est déjà jointe ; en choisir une autre la remplace.</p>` : ""}
      <label>Ce qu'on garde (ce que l'enfant a dit, réussi, réalisé)<textarea name="t" rows="4" placeholder="« J'ai fait la tour la plus haute ! » Construction de 12 kaplas sans aide.">${esc(t.t ?? "")}</textarea></label>
      <p class="hint">${picto("lock")} La photo reste sur cet appareil, dans Mes documents (dossier « Carnet de suivi », privé).</p>
      <div class="actions">${t0 ? `<button type="button" class="ghost danger" id="cmTdel" title="Supprimer la trace" aria-label="Supprimer la trace">${picto("trash-2")}</button>` : ""}<span class="grow"></span><button type="button" class="ghost" data-close>Annuler</button><button class="primary">Enregistrer</button></div></form>`, (m) => {
      m.querySelector("[name=photo]").onchange = (e) => { fichier = e.target.files[0] ?? null; };
      m.querySelector("#cmT").onsubmit = async (e) => {
        e.preventDefault(); const f = e.target;
        t.d = f.d.value || t.d; t.t = f.t.value.trim();
        if (fichier) {
          const blob = await reduire(fichier).catch(() => fichier);
          const r = { id: d.uid(), nom: `${el.prenom} ${t.d}.${/png/.test(blob.type) ? "png" : /webp/.test(blob.type) ? "webp" : "jpg"}`, type: blob.type || fichier.type, taille: blob.size, dossier: "Carnet de suivi", cats: ["prive"], ajoute: new Date().toISOString(), blob };
          try { await d.res.enregistrer(r); if (t.resId) await d.res.supprimer(t.resId).catch(() => {}); t.resId = r.id; } catch (err) { d.toast(`Photo non enregistrée : ${err.message || err}`); }
        }
        if (!t0) { if (!t.t && !t.resId) return d.closeModal(true); c.traces.push({ id: d.uid(), sec: secId, ...t }); }
        sauver(); d.closeModal(true); dessiner();
      };
      m.querySelector("#cmTdel")?.addEventListener("click", async () => {
        if (!confirm("Supprimer cette trace et sa photo ?")) return;
        c.traces = c.traces.filter((x) => x !== t0); if (t0.resId) await d.res.supprimer(t0.resId).catch(() => {});
        sauver(); d.closeModal(true); dessiner();
      });
    });
  };
  app.onclick = (e) => {
    const b = e.target.closest("[data-sec]"); if (b) { sec = b.dataset.sec; sessionStorage.setItem("bagaschool-carnet-sec", sec); return dessiner(); }
    if (e.target.closest("#cmImp")) return imprimerCarnet(d, el);
    const kp = e.target.closest("[data-kp]");
    if (kp) { const i = kp.dataset.kp.lastIndexOf("|"); basculerPeriode(d, c, kp.dataset.kp.slice(0, i), +kp.dataset.kp.slice(i + 1)); sauver(); return dessiner(); }
    const k = e.target.closest("[data-k]");
    if (k) {
      const cle = k.dataset.k;
      if (cle.startsWith("lettre:")) { if (c.v[cle]) delete c.v[cle]; else c.v[cle] = { d: d.aujourdhui() }; sauver(); return dessiner(); }
      if (!c.v[cle]) { c.v[cle] = { d: d.aujourdhui() }; sauver(); return dessiner(); }
      return fiche(cle, k.dataset.titre || k.textContent.trim());
    }
    const n = e.target.closest("[data-comptine]");
    if (n) { const v = +n.dataset.comptine; if (c.comptine?.n === v) delete c.comptine; else c.comptine = { n: v, d: d.aujourdhui() }; sauver(); return dessiner(); }
    const p = e.target.closest("[data-perso]"); if (p) return ajouterPerso(p.dataset.perso, +p.dataset.g);
    const pd = e.target.closest("[data-persodel]");
    if (pd) { const id = pd.dataset.persodel; if (!confirm("Retirer cette réussite du carnet de cet élève ?")) return; c.perso = c.perso.filter((x) => x.id !== id); delete c.v[id]; sauver(); return dessiner(); }
    const t = e.target.closest("[data-trace]");
    if (t) return trace(t.dataset.trace ? c.traces.find((x) => x.id === t.dataset.trace) : null, sec);
    const sv = e.target.closest("[data-sv]");
    if (sv) { const [id, v] = sv.dataset.sv.split("|"); if (c.synth.v[id] === +v) delete c.synth.v[id]; else c.synth.v[id] = +v; sauver(); return dessiner(); }
  };
  app.oninput = (e) => {
    const o = e.target.dataset.obs; if (o) { const v = e.target.value; if (v.trim()) c.synth.obs[o] = v; else delete c.synth.obs[o]; sauver(); }
    if (e.target.id === "cmEcole") { reglage(d).ecole = e.target.value; d.save("reglages"); }
  };
  dessiner();
  return () => urls.forEach((u) => URL.revokeObjectURL(u));
}

function caseHTML(d, c, k, t, titre = t) {
  const { esc, picto } = d, x = c.v[k];
  return `<button type="button" class="cm-it${x ? " on" : ""}" data-k="${esc(k)}" data-titre="${esc(titre)}" title="${x ? `Réussi le ${esc(dateLongue(x.d))}${x.n ? ` : ${esc(x.n)}` : ""}` : "Marquer comme réussi aujourd'hui"}">
    <span class="cm-coche">${x ? picto("check") : ""}</span><span class="cm-t">${esc(t)}</span>${x ? `<span class="cm-d">${moisCourt(x.d)}${x.n ? ` ${picto("message-circle")}` : ""}</span>` : ""}</button>`;
}
function itemHTML(d, c, it) {
  const { esc } = d;
  if (it.type === "comptine") {
    const n = c.comptine?.n ?? 0;
    return `<div class="cm-bloc"><p class="cm-q">${esc(it.t)}${n ? ` <b>${n}</b> <span class="cm-d">${moisCourt(c.comptine.d)}</span>` : ""}</p>
      <div class="cm-comptine">${Array.from({ length: it.max }, (_, i) => `<button type="button" data-comptine="${i + 1}" class="${i < n ? "on" : ""}" aria-label="Jusqu'à ${i + 1}">${i + 1}</button>`).join("")}</div></div>`;
  }
  if (it.type === "lettres") {
    const ligne = (q, lib) => `<tr><th>${lib}</th>${LETTRES.map((L) => { const k = `lettre:${L}:${q}`; return `<td><button type="button" data-k="${k}" class="${c.v[k] ? "on" : ""}" aria-label="${L} ${lib}" title="${c.v[k] ? `Depuis le ${esc(dateLongue(c.v[k].d))}` : ""}">${c.v[k] ? L : ""}</button></td>`; }).join("")}</tr>`;
    const n = LETTRES.filter((L) => c.v[`lettre:${L}:nom`]).length, s = LETTRES.filter((L) => c.v[`lettre:${L}:son`]).length;
    return `<div class="cm-bloc"><p class="cm-q">${esc(it.t)} <span class="hint">${n} nommée${n > 1 ? "s" : ""}, ${s} son${s > 1 ? "s" : ""}</span></p>
      <div class="cm-lettres-d"><table class="cm-lettres"><thead><tr><th></th>${LETTRES.map((L) => `<th>${L}</th>`).join("")}</tr></thead><tbody>${ligne("nom", "Nom")}${ligne("son", "Son")}</tbody></table></div></div>`;
  }
  if (!it.cols) return caseHTML(d, c, it.id, it.t);
  // Une seule colonne ou une seule ligne : une question, puis ses réponses en cases.
  if (it.cols.length === 1 || it.lignes.length === 1) {
    const L = it.cols.length === 1 ? it.lignes.map((l, r) => [`${it.id}:${r}:0`, l]) : it.cols.map((cc, k) => [`${it.id}:0:${k}`, cc]);
    const m = periodeDe(d, d.aujourdhui());
    return `<div class="cm-bloc"><p class="cm-q">${esc(it.t)}</p><div class="cm-plist">${L.map(([k, t]) => ligneP(d, c, k, t, `${it.t.replace(/…$/, "")} ${t}`, m)).join("")}</div></div>`;
  }
  return `<div class="cm-bloc"><p class="cm-q">${esc(it.t)}</p><div class="cm-grille-d"><table class="cm-grille"><thead><tr><th></th>${it.cols.map((cc) => `<th>${esc(cc)}</th>`).join("")}</tr></thead>
    <tbody>${it.lignes.map((l, r) => `<tr><th>${esc(l)}</th>${it.cols.map((cc, k) => { const key = `${it.id}:${r}:${k}`, x = c.v[key]; return `<td><button type="button" class="cm-cel${x ? " on" : ""}" data-k="${key}" data-titre="${esc(`${cc} · ${l}`)}" aria-label="${esc(`${cc}, ${l}`)}">${x ? `${d.picto("check")}<small>P${periodeReussite(d, x)}</small>` : ""}</button></td>`; }).join("")}</tr>`).join("")}</tbody></table></div></div>`;
}
function sectionHTML(d, el, s) {
  const { esc, picto } = d, c = carnetDe(el), co = couleurs(d, s);
  const [ok, n] = bilanSection(d, el, s), m = periodeDe(d, d.aujourdhui());
  const traces = c.traces.filter((t) => t.sec === s.id).sort((a, b) => (b.d || "").localeCompare(a.d || ""));
  return `<div class="cm-tete" style="--cm:${co.couleur};--cm-fond:${co.fond}"><h2>${esc(s.t)}</h2><span class="cm-dom">${esc(s.dom ?? "Apprendre ensemble et vivre ensemble")}</span>${n ? `<span class="cm-compte">${ok} / ${n}</span>` : ""}</div>
    <div class="cm-sec" style="--cm:${co.couleur};--cm-fond:${co.fond}">
    ${s.groupes.map((g, gi) => {
      const perso = c.perso.filter((p) => p.sec === s.id && p.g === gi);
      const simples = g.items.filter((it) => !it.cols && !it.type), autres = g.items.filter((it) => it.cols || it.type);
      return `<section class="cm-groupe">${g.t ? `<h3>${esc(g.t)}</h3>` : ""}
        ${autres.map((it) => itemHTML(d, c, it)).join("")}
        ${simples.length || perso.length ? `<div class="cm-plist">${enTeteP(m)}${simples.map((it) => ligneP(d, c, it.id, it.t, it.t, m)).join("")}
          ${perso.map((p) => ligneP(d, c, p.id, p.t, p.t, m, `<button type="button" class="cm-x no-print" data-persodel="${p.id}" title="Retirer cette réussite" aria-label="Retirer cette réussite">${picto("x")}</button>`)).join("")}</div>` : ""}
          ${gi === s.groupes.length - 1 ? `<button type="button" class="cm-ajout no-print" data-perso="${s.id}" data-g="${gi}" title="Ajouter une réussite pour cet élève">${picto("plus")} Je sais…</button>` : ""}</section>`;
    }).join("")}
    <section class="cm-groupe cm-traces-g"><div class="label-row"><h3>Traces</h3><button type="button" class="ghost small no-print" data-trace="" title="Ajouter une trace (photo, parole, réalisation)">${picto("camera")} Ajouter une trace</button></div>
      ${traces.length ? `<div class="cm-traces">${traces.map((t) => `<button type="button" class="cm-trace" data-trace="${t.id}">${t.resId ? `<img data-res="${t.resId}" alt="">` : ""}<span><b>${moisCourt(t.d)}</b> ${esc(t.t)}</span></button>`).join("")}</div>`
        : `<p class="hint">Une photo d'une réalisation, une phrase de l'enfant, un moment fort.</p>`}</section></div>`;
}
function syntheseHTML(d, el) {
  const { esc } = d, c = carnetDe(el), S = c.synth;
  const niv = el.niveau && el.niveau !== "GS" ? `<p class="notice">Cette synthèse se remplit à la fin de la grande section. ${esc(el.prenom)} est en ${esc(el.niveau)}.</p>` : "";
  return `<div class="cm-tete" style="--cm:#4a5b7a;--cm-fond:#e6ebf3"><h2>Synthèse des acquis scolaires à la fin de l'école maternelle</h2><span class="cm-dom">Modèle national</span></div>${niv}
    <label class="cm-ecole">École<input id="cmEcole" value="${esc(reglage(d).ecole ?? "")}" placeholder="Nom de l'école"></label>
    ${SYNTHESE_MAT.map((dm, i) => `<section class="cm-sy"><h3>${dm.observations ? "" : `${i + 1}. `}${esc(dm.t)}</h3>
      <table class="cm-sy-t"><thead><tr><th></th>${NIVEAUX_SYNTHESE.map((n) => `<th>${esc(n.t)}</th>`).join("")}</tr></thead><tbody>
      ${dm.parties.map(([p, items]) => `${p ? `<tr class="cm-sy-p"><th colspan="4">${esc(p)}</th></tr>` : ""}${items.map(([id, t]) => `<tr><td>${esc(t)}</td>${NIVEAUX_SYNTHESE.map((n) => `<td><button type="button" class="cm-sv${S.v[id] === n.v ? " on" : ""} n${n.v}" data-sv="${id}|${n.v}" aria-label="${esc(n.t)}"></button></td>`).join("")}</tr>`).join("")}`).join("")}</tbody></table>
      <label>${dm.observations ? "Observations réalisées par l'enseignant" : "Les réussites observées par l'enseignant"}<textarea data-obs="${dm.id}" rows="2">${esc(S.obs[dm.id] ?? "")}</textarea></label></section>`).join("")}`;
}

// Photo réduite (1200 px de côté au plus) pour garder de la place sur l'appareil.
async function reduire(file) {
  if (!/^image\/(jpeg|png|webp)/.test(file.type)) return file;
  const bm = await createImageBitmap(file), k = Math.min(1, 1200 / Math.max(bm.width, bm.height));
  if (k === 1 && file.size < 600e3) return file;
  const cv = document.createElement("canvas"); cv.width = Math.round(bm.width * k); cv.height = Math.round(bm.height * k);
  cv.getContext("2d").drawImage(bm, 0, 0, cv.width, cv.height);
  return await new Promise((ok) => cv.toBlob((b) => ok(b ?? file), "image/jpeg", 0.82));
}

// ---------- vue classe : qui a réussi quoi, et modifier le carnet de la classe ----------
export function viewCarnetClasse(app, d) {
  const { esc, picto } = d;
  let sec = sessionStorage.getItem("bagaschool-carnet-sec"); if (!sec || sec === "synthese") sec = "parler";
  let edition = false;
  let perCoche = periodeDe(d, d.aujourdhui()) || 1;
  const dessiner = () => {
    const els = d.elevesClasse();
    const M = modele(d, edition), s = M.find((x) => x.id === sec) ?? M[0]; sec = s.id;
    const co = couleurs(d, s);
    const chips = M.map((x) => `<button type="button" data-sec="${x.id}" class="${sec === x.id ? "on" : ""}" style="--cm:${couleurs(d, x).couleur}">${esc(COURTS[x.id])}</button>`).join("");
    const ligne = (k, t, titre) => `<div class="cm-cl-l"><span class="cm-cl-t">${esc(t)}</span><div class="cm-cl-els">${els.map((el) => { const c = carnetDe(el), x = c.v[k], enc = !x && (c.enc[k] ?? []).includes(perCoche); return `<button type="button" data-el="${el.id}" data-ck="${esc(k)}" class="${x ? "on" : ""}${enc ? " cours" : ""}" title="${x ? `Réussi le ${esc(dateLongue(x.d))}` : esc(titre)}">${esc(el.prenom)}${x ? ` <small>P${periodeReussite(d, x)}</small>` : enc ? ` <small>P${perCoche}</small>` : ""}</button>`; }).join("")}</div></div>`;
    const corps = s.groupes.map((g, gi) => `<section class="cm-groupe">${g.t ? `<h3>${esc(g.t)}</h3>` : ""}${g.items.map((it) => {
      if (edition) {
        if (it.type) return `<p class="cm-ed"><span class="hint">${esc(it.t)} : à cocher dans le carnet de chaque élève.</span></p>`;
        return `<div class="cm-ed${it.cache ? " cache" : ""}"><input data-txt="${it.id}" value="${esc(it.t)}" aria-label="Intitulé"${it.cache ? " disabled" : ""}>
          ${it.ajout ? `<button type="button" class="ghost small" data-sup="${it.id}" title="Supprimer cette réussite" aria-label="Supprimer">${picto("trash-2")}</button>`
            : `<span class="colle">${it.orig !== it.t ? `<button type="button" class="ghost small" data-orig="${it.id}" title="Revenir à l'intitulé d'origine" aria-label="Revenir à l'intitulé d'origine">${picto("rotate-ccw")}</button>` : ""}<button type="button" class="ghost small" data-cache="${it.id}" title="${it.cache ? "Remettre dans le carnet" : "Masquer du carnet"}" aria-label="${it.cache ? "Remettre" : "Masquer"}">${picto(it.cache ? "eye" : "eye-off")}</button></span>`}</div>`;
      }
      if (it.type === "comptine") return `<div class="cm-cl-l"><span class="cm-cl-t">${esc(it.t)}</span><div class="cm-cl-els">${els.map((el) => { const n = carnetDe(el).comptine?.n; return `<a class="${n ? "on" : ""}" href="#/classe/${el.id}/carnet">${esc(el.prenom)}${n ? ` <b>${n}</b>` : ""}</a>`; }).join("")}</div></div>`;
      if (it.type === "lettres") return `<div class="cm-cl-l"><span class="cm-cl-t">${esc(it.t)}</span><div class="cm-cl-els">${els.map((el) => { const v = carnetDe(el).v, n = LETTRES.filter((L) => v[`lettre:${L}:nom`]).length; return `<a class="${n ? "on" : ""}" href="#/classe/${el.id}/carnet">${esc(el.prenom)}${n ? ` <b>${n}</b>` : ""}</a>`; }).join("")}</div></div>`;
      if (it.cols) return `<p class="cm-q cm-cl-q">${esc(it.t)}</p>${cases(it).map((x) => ligne(x.k, x.court, x.t)).join("")}`;
      return cases(it).map((x) => ligne(x.k, x.t, x.t)).join("");
    }).join("")}${edition ? `<button type="button" class="cm-ajout" data-ajout="${gi}">${picto("plus")} Ajouter une réussite pour la classe</button>` : ""}</section>`).join("");
    app.innerHTML = `
      <div class="cm-secs-l no-print"><div class="cm-secs seg wrap" role="tablist" aria-label="Parties du carnet">${chips}</div>
        ${edition ? "" : `<span class="cm-perc"><span class="lbl">Cocher pour</span><span class="seg mini" role="group" aria-label="Période">${[1, 2, 3, 4, 5].map((P) => `<button type="button" data-perc="${P}" class="${P === perCoche ? "on" : ""}">P${P}</button>`).join("")}</span></span>`}
        <button type="button" class="ghost small${edition ? " on" : ""}" id="cmEdit" title="${edition ? "Terminer" : "Modifier le carnet de la classe : intitulés, réussites masquées ou ajoutées"}" aria-label="Modifier le carnet">${picto(edition ? "check" : "pencil")}<span class="lbl">${edition ? "Terminer" : "Modifier"}</span></button></div>
      ${!els.length ? `<p class="notice">Ajoute d'abord tes élèves dans <a href="#/classe">Élèves</a>.</p>` : ""}
      <div class="sheet cm-page"><div class="cm-tete" style="--cm:${co.couleur};--cm-fond:${co.fond}"><h2>${esc(s.t)}</h2><span class="cm-dom">${esc(s.dom ?? "Apprendre ensemble et vivre ensemble")}</span></div>
        ${edition ? `<p class="hint">Les changements valent pour le carnet de tous tes élèves. Une réussite masquée garde les dates déjà notées.</p>` : `<p class="hint">Touche un prénom quand l'enfant réussit : la réussite est notée en P${perCoche} dans son carnet.</p>`}
        <div class="cm-sec cm-classe" style="--cm:${co.couleur};--cm-fond:${co.fond}">${corps}</div>
        <p class="cm-source hint">D'après « ${esc(SOURCE_CARNET.titre)} », ${esc(SOURCE_CARNET.auteur)}, ${SOURCE_CARNET.annee} · <a href="${SOURCE_CARNET.url}" target="_blank" rel="noopener">le document d'origine</a></p></div>`;
  };
  const r = reglage(d);
  app.onclick = (e) => {
    const b = e.target.closest("[data-sec]"); if (b) { sec = b.dataset.sec; sessionStorage.setItem("bagaschool-carnet-sec", sec); return dessiner(); }
    if (e.target.closest("#cmEdit")) { edition = !edition; return dessiner(); }
    const p = e.target.closest("[data-ck]");
    const pc = e.target.closest("[data-perc]"); if (pc) { perCoche = +pc.dataset.perc; return dessiner(); }
    if (p) { const el = d.state.eleves.find((x) => x.id === p.dataset.el), c = carnetDe(el), k = p.dataset.ck; if (c.v[k]) delete c.v[k]; else { c.v[k] = { d: d.aujourdhui() }; if (periodeDe(d, c.v[k].d) !== perCoche) c.v[k].p = perCoche; if (c.enc[k]) { c.enc[k] = c.enc[k].filter((P) => P !== perCoche); if (!c.enc[k].length) delete c.enc[k]; } } d.save("eleves"); return dessiner(); }
    const ca = e.target.closest("[data-cache]");
    if (ca) { const id = ca.dataset.cache; r.caches = r.caches.includes(id) ? r.caches.filter((x) => x !== id) : [...r.caches, id]; d.save("reglages"); return dessiner(); }
    const o = e.target.closest("[data-orig]"); if (o) { delete r.textes[o.dataset.orig]; d.save("reglages"); return dessiner(); }
    const sp = e.target.closest("[data-sup]");
    if (sp) { if (!confirm("Supprimer cette réussite du carnet de la classe ? Les dates déjà notées pour tes élèves seront effacées.")) return; const id = sp.dataset.sup; r.ajouts = r.ajouts.filter((x) => x.id !== id); for (const el of d.state.eleves) if (el.carnet?.v?.[id]) delete el.carnet.v[id]; d.save("reglages"); d.save("eleves"); return dessiner(); }
    const a = e.target.closest("[data-ajout]");
    if (a) { r.ajouts.push({ id: "a-" + d.uid(), sec, g: +a.dataset.ajout, t: "Je sais " }); d.save("reglages"); dessiner(); const l = app.querySelectorAll(`[data-txt^="a-"]`); l[l.length - 1]?.focus(); }
  };
  app.oninput = (e) => {
    const id = e.target.dataset.txt; if (!id) return;
    const v = e.target.value.trim(), aj = r.ajouts.find((x) => x.id === id);
    if (aj) aj.t = v || aj.t;
    else { const orig = CARNET_MAT.flatMap((s) => s.groupes.flatMap((g) => g.items)).find((x) => x.id === id)?.t; if (!v || v === orig) delete r.textes[id]; else r.textes[id] = v; }
    d.save("reglages");
  };
  app.onchange = (e) => { if (e.target.dataset.txt) dessiner(); };
  dessiner();
}

// ---------- impression du carnet d'un élève ----------
export async function imprimerCarnet(d, el) {
  const { esc } = d, c = carnetDe(el), M = modele(d);
  // les photos des traces, lues avant d'ouvrir la fenêtre (l'aperçu se dessine sans attendre)
  const photos = {};
  for (const t of c.traces) if (t.resId) { const f = await d.res.lire(t.resId).catch(() => null); if (f?.blob) photos[t.resId] = await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => ok(""); r.readAsDataURL(f.blob); }); }
  const secs = [...M.map((s) => [s.id, COURTS[s.id]]), ["synthese", COURTS.synthese]];
  d.imprimerDocument({
    kind: "carnetMat", titre: `Imprimer le carnet de ${el.prenom}`, doc: `Carnet de suivi des apprentissages de ${el.prenom}`,
    sous: [d.nomClasseImp(), d.anneeScolaire()].filter(Boolean).join(" · "),
    defauts: { o: "portrait", secs: M.map((s) => s.id), dates: true, vides: true, traces: true, remarques: false },
    champs: [
      { t: "cases", k: "secs", label: "Parties", options: secs },
      { t: "bascules", label: "Afficher", items: [["dates", "Les dates des réussites"], ["remarques", "Les remarques"], ["vides", "Ce qui n'est pas encore réussi"], ["traces", "Les traces"]] },
    ],
    classe: "cm-imp",
    blocs: (o) => {
      const B = [];
      for (const s of M) {
        if (!(o.secs ?? []).includes(s.id)) continue;
        const co = couleurs(d, s), lignes = [];
        const lig = (k, t, x) => (x || o.vides) && lignes.push(`<li class="${x ? "ok" : ""}"><span class="cm-ic">${x ? d.picto("check") : ""}</span><span>${esc(t)}${o.remarques && x?.n ? `<em> : ${esc(x.n)}</em>` : ""}</span>${o.dates && x ? `<span class="cm-id">P${periodeReussite(d, x)} · ${moisCourt(x.d)}</span>` : ""}</li>`);
        for (const g of s.groupes) {
          if (g.t) lignes.push(`<li class="cm-ig">${esc(g.t)}</li>`);
          for (const it of g.items) {
            if (it.type === "comptine") { const n = c.comptine?.n; if (n || o.vides) lignes.push(`<li class="${n ? "ok" : ""}"><span class="cm-ic">${n ? d.picto("check") : ""}</span><span>${esc(it.t)} ${n ? `<b>${n}</b>` : "…"}</span>${o.dates && n ? `<span class="cm-id">${moisCourt(c.comptine.d)}</span>` : ""}</li>`); continue; }
            if (it.type === "lettres") { const nom = LETTRES.filter((L) => c.v[`lettre:${L}:nom`]), son = LETTRES.filter((L) => c.v[`lettre:${L}:son`]); lignes.push(`<li class="cm-il"><span>Lettres nommées : <b>${nom.join(" ") || "—"}</b><br>Lettres dont je connais le son : <b>${son.join(" ") || "—"}</b></span></li>`); continue; }
            if (it.cols) { const L = cases(it).filter((x) => c.v[x.k] || o.vides); if (L.length) lignes.push(`<li class="cm-iq">${esc(it.t)}</li>`); for (const x of L) lig(x.k, x.court, c.v[x.k]); continue; }
            for (const x of cases(it)) lig(x.k, x.t, c.v[x.k]);
          }
          for (const p of c.perso.filter((p) => p.sec === s.id && p.g === s.groupes.indexOf(g))) lig(p.id, p.t, c.v[p.id]);
        }
        const tr = o.traces ? c.traces.filter((t) => t.sec === s.id).sort((a, b) => (a.d || "").localeCompare(b.d || "")) : [];
        B.push(`<section class="ep-sec cm-isec" style="--cm:${co.couleur};--cm-fond:${co.fond}"><h2>${esc(s.t)}</h2><ul class="cm-iliste">${lignes.join("")}</ul>
          ${tr.length ? `<div class="cm-itr">${tr.map((t) => `<figure>${photos[t.resId] ? `<img src="${photos[t.resId]}" alt="">` : ""}<figcaption><b>${moisCourt(t.d)}</b> ${esc(t.t)}</figcaption></figure>`).join("")}</div>` : ""}</section>`);
      }
      if ((o.secs ?? []).includes("synthese")) B.push(syntheseImp(d, el, c));
      B.push(`<p class="ep-leg cm-isrc">D'après « ${esc(SOURCE_CARNET.titre)} », ${esc(SOURCE_CARNET.auteur)}, ${SOURCE_CARNET.annee}.</p>`);
      return B;
    },
  });
}
function syntheseImp(d, el, c) {
  const { esc } = d, S = c.synth;
  const coche = (id, v) => (S.v[id] === v ? d.picto("check") : "");
  return `<section class="ep-sec cm-isy ep-saut"><h2>Synthèse des acquis scolaires de l'élève à l'issue de la dernière année de la scolarité à l'école maternelle</h2>
    <p class="ep-leg">École : ${esc(reglage(d).ecole ?? "")} · Prénom et nom de l'enfant : ${esc(el.prenom)}</p>
    <table class="ep-tab cm-isy-t"><thead><tr><th></th>${NIVEAUX_SYNTHESE.map((n) => `<th>${esc(el.prenom)} ${esc(n.t.toLowerCase())}</th>`).join("")}</tr></thead><tbody>
    ${SYNTHESE_MAT.map((dm, i) => `<tr class="cm-sy-d"><th colspan="4">${dm.observations ? "" : `${i + 1}. `}${esc(dm.t)}</th></tr>
      ${dm.parties.map(([p, items]) => `${p ? `<tr class="cm-sy-p"><td colspan="4"><b>${esc(p)}</b></td></tr>` : ""}${items.map(([id, t]) => `<tr><td>${esc(t)}</td>${NIVEAUX_SYNTHESE.map((n) => `<td class="cm-isv">${coche(id, n.v)}</td>`).join("")}</tr>`).join("")}`).join("")}
      <tr><td colspan="4"><b>${dm.observations ? "Observations réalisées par l'enseignant" : "Les réussites observées par l'enseignant"} :</b> ${esc(S.obs[dm.id] ?? "")}</td></tr>`).join("")}
    </tbody></table>
    <div class="cm-visas"><div>Visa de l'enseignante / de l'enseignant de la classe<br>Date :<br>Nom :<br>Signature</div><div>Visa de la directrice / du directeur de l'école<br>Date :<br>Nom :<br>Signature et cachet de l'école</div><div>Visa des parents / responsables légaux<br>Pris connaissance le :<br>Nom :<br>Signature</div></div></section>`;
}
