// Dossier pour l'inspection (v0.237, Kiara 2026-12-10). L'app rassemble ce qui existe déjà (emploi du temps, programmations,
// progression de la période, cahier journal, fiches du jour de la visite, liste des évaluations), dit ce qui manque et sort
// un seul document. Rien n'est rédigé ni envoyé : tout est lu sur l'appareil. Aucun résultat d'élève, pas d'appel.

const jourTxt = (d) => new Date(d + "T12:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
const court = (d) => new Date(d + "T12:00").toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" });
const pl = (n, mot, x = "s") => `${n} ${mot}${n > 1 ? x : ""}`;
const mins = (s) => { const h = (t) => { const [a, b] = String(t ?? "0:0").split(":").map(Number); return a * 60 + (b || 0); }; return h(s.fin) - h(s.debut); };

// L'état du dossier pour une visite à la date donnée. Sert à la fenêtre et à Turing (consulter « inspection »).
export function etatInspection(visite, d, semaines = 2) {
  const { state } = d, t = d.aujourdhui();
  const jours = state.reglages.jours ?? ["Lundi", "Mardi", "Jeudi", "Vendredi"];
  const classe = (x) => jours.includes(d.jourDe(x)) && !d.statutJour(x);
  const cours = (x) => d.creneauxDuJour(x).filter((s) => s.discipline && !d.PAS_COURS.test(s.discipline) && !s.ferie);
  const ecrit = (x, s) => !d.contenuVide(state.journal[x]?.creneaux?.[s.id]);
  // Cahier journal : les semaines complètes avant la visite, plus sa semaine
  const lundiV = d.lundiDe(visite), lundis = Array.from({ length: semaines + 1 }, (_, i) => d.addDays(lundiV, -7 * (semaines - i)));
  const vides = [], aVenir = [];
  for (const l of lundis) for (let i = 0; i < 6; i++) { const x = d.addDays(l, i);
    if (x > visite || !classe(x) || !cours(x).length || cours(x).some((s) => ecrit(x, s))) continue;
    (x < t ? vides : aVenir).push(x); }
  // Le jour de la visite : séances sans rien d'écrit, séances sans fiche (les rituels de moins de 20 min n'en ont pas besoin)
  const jour = cours(visite), creneau = (s) => { const c = state.journal[visite]?.creneaux?.[s.id], f = c?.ficheId && state.fiches.find((x) => x.id === c.ficheId);
    return { id: `${visite}|${s.id}`, debut: s.debut, discipline: s.libelle || s.discipline, ...(f ? { fiche: f.id } : {}), contenu: (f?.titre || c?.notes || "").trim().slice(0, 80) }; };
  const sansContenu = jour.filter((s) => !ecrit(visite, s)).map(creneau);
  const sansFiche = jour.filter((s) => ecrit(visite, s) && mins(s) >= 20 && !state.journal[visite]?.creneaux?.[s.id]?.ficheId).map(creneau);
  const fiches = jour.map((s) => state.journal[visite]?.creneaux?.[s.id]?.ficheId).filter(Boolean).map((id) => state.fiches.find((f) => f.id === id)).filter(Boolean);
  // Programmations : les disciplines de l'emploi du temps qui n'en ont pas
  const annee = d.annee(), progs = state.programmations.filter((p) => p.annee === annee && p.periodes.some((P) => P.length));
  const bas = (x) => String(x ?? "").trim().toLowerCase();
  const discs = [...new Set(d.slotsEdt().map((s) => s.discipline).filter((x) => x && !d.PAS_COURS.test(x)))];
  const sansProg = discs.filter((x) => !progs.some((p) => bas(p.discipline) === bas(x)));
  const heures = d.bilanHeures();
  return { visite, jourDeClasse: classe(visite), semaines: lundis, annee,
    edt: { creneaux: d.slotsEdt().length, ecarts: heures?.ecarts ?? [] },
    programmations: { n: progs.length, liste: progs, sansProgrammation: sansProg },
    periode: d.periode(),
    journal: { vides, aVenir },
    jour: { cours: jour.length, sansContenu, sansFiche, fiches },
    evaluations: state.evaluations.filter((e) => e.items?.length).length };
}
// Ce que Turing en reçoit : des dates, des identifiants de créneaux et des noms de disciplines, rien sur les élèves.
export function inspectionPourIA(E) {
  return { visite: E.visite, ...(E.jourDeClasse ? {} : { attention: "Ce jour n'est pas un jour de classe." }),
    pret: [E.edt.creneaux ? "emploi du temps" : "", E.programmations.n ? `${E.programmations.n} programmations` : "", E.evaluations ? `${E.evaluations} évaluations (titres seuls)` : ""].filter(Boolean),
    manque: { ...(E.edt.creneaux ? {} : { emploiDuTemps: "vide" }), ...(E.edt.ecarts.length ? { ecartsAuxHorairesOfficiels: E.edt.ecarts } : {}),
      ...(E.programmations.sansProgrammation.length ? { disciplinesSansProgrammation: E.programmations.sansProgrammation } : {}),
      ...(E.journal.vides.length ? { joursPassesVidesAuCahierJournal: E.journal.vides } : {}), ...(E.journal.aVenir.length ? { joursAVenirVides: E.journal.aVenir } : {}),
      ...(E.jour.sansContenu.length ? { seancesDuJourSansContenu: E.jour.sansContenu } : {}), ...(E.jour.sansFiche.length ? { seancesDuJourSansFiche: E.jour.sansFiche } : {}) } };
}

export function ouvrirInspection(d, visite0) {
  const { state, esc, picto } = d;
  const R = (state.reglages.inspection ??= {});
  let visite = /^\d{4}-\d{2}-\d{2}$/.test(visite0 ?? "") ? visite0 : R.date && R.date >= d.aujourdhui() ? R.date : d.prochainJourClasse(d.aujourdhui());
  const o = { garde: true, edt: true, prog: true, periode: true, journal: true, fiches: true, evals: true, ...(R.pieces ?? {}) };
  let nbSem = [1, 2, 4].includes(R.semaines) ? R.semaines : 2;
  const garder = () => { R.date = visite; R.pieces = { ...o }; R.semaines = nbSem; d.save("reglages"); };
  d.openModal("", (m) => {
    m.classList.add("modal-large", "insp");
    let tour = 0;
    const dessiner = () => {
      const E = etatInspection(visite, d, nbSem), turing = d.iaVisible();
      const P = [
        ["garde", "Page de garde", "", true],
        ["edt", "Emploi du temps", E.edt.creneaux ? (E.edt.ecarts.length ? `${pl(E.edt.ecarts.length, "écart")} aux horaires officiels` : "horaires officiels respectés") : "vide", !!E.edt.creneaux, E.edt.creneaux && !E.edt.ecarts.length],
        ["prog", "Programmations de l'année", E.programmations.n ? `${pl(E.programmations.n, "discipline")}${E.programmations.sansProgrammation.length ? `, il manque ${E.programmations.sansProgrammation.join(", ")}` : ""}` : "aucune", !!E.programmations.n, E.programmations.n && !E.programmations.sansProgrammation.length],
        ["periode", `Progression de la période${E.periode != null ? " " + (E.periode + 1) : ""}`, E.periode == null ? "pas de période en cours" : "semaine par semaine", E.periode != null && !!E.programmations.n],
        ["journal", "Cahier journal", `${pl(E.semaines.length, "semaine")}${E.journal.vides.length ? `, ${pl(E.journal.vides.length, "jour")} vide${E.journal.vides.length > 1 ? "s" : ""}` : ""}`, true, !E.journal.vides.length && !E.journal.aVenir.length],
        ["fiches", "Fiches de prép du jour", E.jour.cours ? `${E.jour.fiches.length} sur ${E.jour.cours - E.jour.sansContenu.length + 0} séances écrites` : "pas de cours ce jour-là", !!E.jour.fiches.length, !E.jour.sansFiche.length && !E.jour.sansContenu.length && !!E.jour.cours],
        ["evals", "Liste des évaluations", E.evaluations ? `${pl(E.evaluations, "évaluation")}, sans les résultats` : "aucune", !!E.evaluations],
      ];
      const M = [];
      if (!E.jourDeClasse) M.push({ t: `Le ${jourTxt(visite)} n'est pas un jour de classe.` });
      if (E.jour.sansContenu.length) M.push({ t: `${pl(E.jour.sansContenu.length, "séance")} du ${court(visite)} sans rien d'écrit`, turing: `Prépare ma journée du ${jourTxt(visite)}, jour d'inspection : remplis les créneaux vides d'après ma programmation.`, lien: `#/journal/${visite}` });
      if (E.jour.sansFiche.length) M.push({ t: `${pl(E.jour.sansFiche.length, "séance")} du ${court(visite)} sans fiche de prép`, turing: `Je suis inspectée le ${jourTxt(visite)}. Crée les fiches de prép qui manquent pour les cours de ce jour-là, d'après ce qui est prévu dans mon cahier journal et ma programmation.`, lien: `#/journal/${visite}` });
      if (E.journal.aVenir.length) M.push({ t: `${pl(E.journal.aVenir.length, "jour")} à venir sans rien d'écrit : ${E.journal.aVenir.map(court).join(", ")}`, turing: `Remplis mon cahier journal pour ${E.journal.aVenir.map(jourTxt).join(", ")}, d'après ma programmation.`, lien: `#/journal/${E.journal.aVenir[0]}` });
      if (E.journal.vides.length) M.push({ t: `${pl(E.journal.vides.length, "jour")} passé${E.journal.vides.length > 1 ? "s" : ""} vide${E.journal.vides.length > 1 ? "s" : ""} au cahier journal : ${E.journal.vides.map(court).join(", ")}`, lien: `#/journal/${E.journal.vides[0]}`, note: "À écrire toi-même : toi seule sais ce qui a été fait." });
      if (E.programmations.sansProgrammation.length) M.push({ t: `Pas de programmation en ${E.programmations.sansProgrammation.join(", ")}`, turing: `Écris ma programmation de ${E.programmations.sansProgrammation.slice(0, 2).join(" et de ")} pour l'année.`, lien: "#/programmations" });
      if (E.edt.ecarts.length) M.push({ t: `Emploi du temps : ${E.edt.ecarts.slice(0, 3).join(" ; ")}`, lien: "#/edt" });
      m.innerHTML = `<h2>${picto("folder-open")} Dossier pour l'inspection</h2>
        <div class="imp-dlg"><div class="imp-opts">
          <div class="barre insp-date"><label class="insp-l">Visite le<input type="date" id="inDate" value="${visite}"></label><div class="seg mini" title="Semaines de cahier journal avant celle de la visite">${[1, 2, 4].map((n) => `<button type="button" data-insem="${n}" class="${nbSem === n ? "on" : ""}">${n} sem.</button>`).join("")}</div></div>
          <div class="insp-pieces">${P.map(([k, nom, etat, dispo, ok]) => `<label class="insp-p${dispo ? "" : " off"}"><input type="checkbox" data-inp="${k}" ${o[k] && dispo ? "checked" : ""} ${dispo ? "" : "disabled"}><span class="insp-n"><b>${esc(nom)}</b>${etat ? `<small class="${ok === false ? "warn" : ""}">${esc(etat)}</small>` : ""}</span></label>`).join("")}</div>
          ${M.length ? `<h4 class="insp-h">À compléter avant</h4><div class="insp-m">${M.map((x, i) => `<div class="insp-mq"><span>${esc(x.t)}${x.note ? `<small>${esc(x.note)}</small>` : ""}</span><span class="colle">${x.turing && turing ? `<button type="button" class="pill" data-inm="${i}">Avec Turing</button>` : ""}${x.lien ? `<a class="btn pill" href="${x.lien}" data-inl title="Ouvrir la page" aria-label="Ouvrir la page">${picto("arrow-up-right")}</a>` : ""}</span></div>`).join("")}</div>` : `<p class="insp-ok">${picto("circle-check")} Rien ne manque pour le ${esc(jourTxt(visite))}.</p>`}
          <p class="hint">Le dossier ne contient ni résultat d'élève, ni appel, ni remarque.</p>
        </div><div class="imp-apercu sem-apercu" aria-label="Aperçu"></div></div>
        <div class="actions"><span class="hint imp-etat" aria-live="polite"></span><button data-close class="ghost">Fermer</button>
          <span class="colle"><button class="ghost" id="inPdf" title="Télécharger en PDF" aria-label="Télécharger en PDF">${picto("download")}</button><button class="primary" id="inGo">${picto("printer")} Imprimer le dossier</button></span></div>`;
      m._manques = M;
      apercu(E);
    };
    const apercu = (E) => {
      const moi = ++tour, ap = m.querySelector(".sem-apercu"), etat = m.querySelector(".imp-etat"); ap.innerHTML = "";
      const partie = (titre) => { ap.insertAdjacentHTML("beforeend", `<h4 class="sem-t">${titre}</h4><div class="sem-pages"></div>`); return ap.lastElementChild; };
      const poser = (titre, x) => { if (x?.feuille) d.composerFeuilles(partie(titre), x.feuille, x.c); };
      const F = d.feuilles;
      if (o.garde) poser("Page de garde", F.garde(E, [o.edt && E.edt.creneaux && "Emploi du temps", o.prog && E.programmations.n && "Programmations de l'année", o.periode && E.periode != null && E.programmations.n && `Progression de la période ${E.periode + 1}`,
        o.journal && `Cahier journal, du ${court(E.semaines[0])} au ${court(d.addDays(E.semaines.at(-1), 4))}`, o.fiches && E.jour.fiches.length && `Fiches de préparation du ${jourTxt(visite)}`, o.evals && E.evaluations && "Liste des évaluations"].filter(Boolean)));
      if (o.edt && E.edt.creneaux) poser("Emploi du temps", F.edt());
      if (o.prog) for (const p of E.programmations.liste) poser(esc(`Programmation · ${p.discipline}`), F.prog(p, "annee"));
      if (o.periode && E.periode != null) for (const p of E.programmations.liste) if ((p.periodes[E.periode] ?? []).length) poser(esc(`Progression · ${p.discipline}`), F.prog(p, "semaines", { periodes: [String(E.periode)] }));
      if (o.journal) for (const l of E.semaines) poser(`Cahier journal · semaine du ${court(l)}`, F.journal(l));
      if (o.fiches) for (const f of E.jour.fiches) poser(esc(f.titre || "Fiche de préparation"), F.fiche(f));
      if (o.evals && E.evaluations) poser("Évaluations", F.evals());
      if (moi !== tour) return;
      const n = ap.querySelectorAll(".page").length;
      etat.textContent = n ? pl(n, "page") : "Rien à imprimer : coche au moins une pièce.";
      m.querySelectorAll("#inPdf, #inGo").forEach((b) => (b.disabled = !n));
    };
    const nom = () => `Dossier d'inspection ${visite}`;
    m.onchange = (e) => {
      if (e.target.id === "inDate" && /^\d{4}-\d{2}-\d{2}$/.test(e.target.value)) { visite = e.target.value; garder(); dessiner(); }
      else if (e.target.dataset.inp) { o[e.target.dataset.inp] = e.target.checked; garder(); dessiner(); }
    };
    m.onclick = async (e) => {
      const s = e.target.closest("[data-insem]"), q = e.target.closest("[data-inm]");
      if (s) { nbSem = +s.dataset.insem; garder(); return dessiner(); }
      if (q) { const x = m._manques[+q.dataset.inm]; d.closeModal(true); return d.demanderATuring(x.turing); }
      if (e.target.closest("[data-inl]")) return d.closeModal(true);
      const go = e.target.closest("#inGo"), pdf = e.target.closest("#inPdf"); if (!go && !pdf) return;
      const pages = [...m.querySelectorAll(".sem-apercu .page")]; if (!pages.length) return;
      if (go) { const copie = pages.map((p) => p.cloneNode(true)); d.closeModal(true); return d.imprimerFeuilles(copie, { o: "portrait" }, nom()); }
      const btns = m.querySelectorAll("#inGo, #inPdf"), etat = m.querySelector(".imp-etat"); btns.forEach((x) => (x.disabled = true));
      try { await (await import("./pdf.js")).pagesEnPDF(pages, nom(), (i, n) => { etat.textContent = `Création du PDF… page ${i + 1}/${n}`; }); etat.textContent = "PDF enregistré."; btns.forEach((x) => (x.disabled = false)); }
      catch (err) { etat.textContent = `PDF impossible : ${err.message || err}`; btns.forEach((x) => (x.disabled = false)); }
    };
    dessiner();
  });
}
