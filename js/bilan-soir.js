// Bilan du soir (v0.233, Kiara 2026-12-10) : en fin de journée, trois écrans dans une fenêtre :
// 1. les séances du jour (Fait / Pas fini / Pas fait), 2. les devoirs pour le prochain jour de classe, 3. demain.
// Tout est fait sur l'appareil, sans IA ni crédit. Turing n'est appelé que si la prof touche un bouton « avec Turing ».
// Rien n'est écrit avant « Continuer » ; « Annuler » à la fin remet le cahier journal et les devoirs comme avant.

const hTxt = (h) => { const [a, b] = String(h ?? "").split(":"); return a ? `${+a} h${b && b !== "00" ? " " + b : ""}` : ""; };
const jourTxt = (d) => new Date(d + "T12:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });

// Ce que la fenêtre propose pour chaque séance du jour : son état actuel et où irait la suite.
export function seancesDuJour(date, d) {
  return d.creneauxDuJour(date).filter((s) => s.discipline && !d.PAS_COURS.test(s.discipline) && !s.ferie).map((s) => {
    const c = d.state.journal[date]?.creneaux?.[s.id];
    const fiche = c?.ficheId && d.state.fiches.find((f) => f.id === c.ficheId);
    const st = c?.statut ?? (c?.fait ? "fait" : "");
    const occ = d.prochainsCours(date, s), libre = occ.findIndex((o) => d.contenuVide(d.state.journal[o.date]?.creneaux?.[o.sid]));
    const cibles = occ.slice(0, 6).map((o) => ({ date: o.date, debut: d.creneauxDuJour(o.date).find((x) => x.id === o.sid)?.debut ?? "" }));
    return { s, vide: d.contenuVide(c), contenu: (fiche?.titre || c?.notes || c?.objectif || "").trim().split("\n")[0].slice(0, 60),
      init: st === "fait" ? "fait" : st === "reporter" ? "pasfait" : st === "modifie" && c?.suiteVers ? "pasfini" : "",
      cibles: libre >= 0 ? cibles : [], libre, cours: `${(s.discipline || "").trim().toLowerCase()}|${s.niveau || ""}` };
  });
}

// Écrit les choix dans le cahier journal. choix : { [idCréneau]: "fait" | "pasfini" | "pasfait" }.
export function appliquerJournee(date, choix, d) {
  const L = seancesDuJour(date, d), bilan = { fait: 0, pasfini: 0, pasfait: 0 };
  // De la dernière à la première : deux séances de la même matière gardent ainsi leur ordre au prochain cours.
  for (const x of [...L].reverse()) {
    const k = choix[x.s.id]; if (!k || x.vide || k === x.init) continue;
    const c = ((d.state.journal[date] ??= { creneaux: {}, notes: "" }).creneaux[x.s.id] ??= {});
    if (k === "fait") { c.statut = "fait"; c.fait = true; }
    else if (!d.decalerSeance(date, x.s, k === "pasfini")) { c.statut = k === "pasfini" ? "modifie" : "reporter"; c.fait = false; }
    bilan[k]++;
  }
  return bilan;
}

export function ouvrirBilanSoir(date, d) {
  const { state, esc, picto } = d;
  const avant = { journal: JSON.stringify(state.journal), devoirs: JSON.stringify(state.devoirs ?? {}) };
  const remettre = () => { state.journal = JSON.parse(avant.journal); state.devoirs = JSON.parse(avant.devoirs); };
  const demain = d.prochainJourClasse(date);
  let etape = 1, ecrit = false, bilan = null;
  const L0 = seancesDuJour(date, d), choix = Object.fromEntries(L0.filter((x) => !x.vide).map((x) => [x.s.id, x.init || "fait"]));
  const SEG = [["fait", "Fait"], ["pasfini", "Pas fini"], ["pasfait", "Pas fait"]];

  const suite = (x) => {
    const k = choix[x.s.id]; if (k === "fait" || !k) return "";
    if (k === x.init) return `<p class="bs-suite">${picto("redo-2")} Déjà ${k === "pasfini" ? "poursuivie" : "reportée"}.</p>`;
    // rang parmi les séances de la même matière qui partent aussi : la 2e va au cours d'après
    const rang = L0.slice(0, L0.indexOf(x)).filter((y) => y.cours === x.cours && !y.vide && choix[y.s.id] !== "fait" && choix[y.s.id] !== y.init).length;
    const cible = x.cibles[rang], glisse = x.libre > 0 || L0.some((y) => y !== x && y.cours === x.cours && !y.vide && choix[y.s.id] !== "fait" && choix[y.s.id] !== y.init);
    if (!cible) return `<p class="bs-suite">${picto("redo-2")} Pas d'autre cours de ${esc(x.s.discipline)} libre : elle reste notée à reporter.</p>`;
    return `<p class="bs-suite">${picto("redo-2")} ${k === "pasfini" ? "La suite passe à" : "Reportée à"} ${esc(jourTxt(cible.date))}${cible.debut ? ", " + hTxt(cible.debut) : ""}.${glisse ? " Les séances suivantes se décalent." : ""}</p>`;
  };
  const ecran1 = () => {
    const L = L0, pleins = L.filter((x) => !x.vide), vides = L.length - pleins.length;
    return `<p class="hint">${pleins.length ? "Touche ce qui ne s'est pas passé comme prévu." : "Rien n'est écrit dans le cahier journal pour ce jour."}</p>
      <div class="bs-liste">${pleins.map((x) => `<div class="bs-ligne" style="--c:${esc(x.s.couleur ?? "")}"><div class="bs-quoi"><b>${esc(x.s.libelle || x.s.discipline)}</b>${x.contenu ? `<span>${esc(x.contenu)}</span>` : ""}</div>
        <div class="seg mini bs-seg" data-s="${esc(x.s.id)}">${SEG.map(([k, t]) => `<button type="button" data-k="${k}" class="${choix[x.s.id] === k ? "on " + k : ""}">${t}</button>`).join("")}</div>${suite(x)}</div>`).join("")}</div>
      ${vides ? `<p class="hint bs-vides">${vides} créneau${vides > 1 ? "x" : ""} sans contenu, laissé${vides > 1 ? "s" : ""} tel${vides > 1 ? "s" : ""} quel${vides > 1 ? "s" : ""}.</p>` : ""}`;
  };
  const ecran2 = () => {
    const D = (state.devoirs?.[demain] ?? []).filter((x) => x.texte?.trim()), discs = [...new Set(L0.map((x) => x.s.discipline))];
    return `<p class="hint">Pour ${esc(jourTxt(demain))}.</p>
      <div class="bs-liste">${D.map((x) => `<div class="bs-ligne"><div class="bs-quoi"><b>${esc(x.discipline || "Devoir")}</b><span class="bs-long">${esc(x.texte)}</span></div><button type="button" class="ghost" data-dv-x="${esc(x.id)}" title="Retirer" aria-label="Retirer">${picto("x")}</button></div>`).join("") || `<p class="bs-rien">Aucun devoir noté.</p>`}</div>
      <form class="barre bs-dv" id="bsDv"><select name="disc" aria-label="Discipline">${discs.map((x) => `<option>${esc(x)}</option>`).join("")}<option value="">Autre</option></select><input name="texte" placeholder="Ajouter un devoir" autocomplete="off"><button class="primary" title="Ajouter" aria-label="Ajouter">${picto("plus")}</button></form>`;
  };
  const ecran3 = () => {
    const S = seancesDuJour(demain, d), vides = S.filter((x) => x.vide).length;
    const sansFiche = S.filter((x) => !x.vide && !state.journal[demain]?.creneaux?.[x.s.id]?.ficheId).length;
    const dv = (state.devoirs?.[demain] ?? []).filter((x) => x.texte?.trim()).length;
    const res = bilan ? [bilan.fait && `${bilan.fait} faite${bilan.fait > 1 ? "s" : ""}`, bilan.pasfini && `${bilan.pasfini} à poursuivre`, bilan.pasfait && `${bilan.pasfait} reportée${bilan.pasfait > 1 ? "s" : ""}`].filter(Boolean).join(", ") : "";
    return `${res ? `<p class="bs-ok">${picto("check")} Journée notée : ${res}.</p>` : ""}
      <p class="hint">${esc(jourTxt(demain))} : ${S.length ? `${S.length - vides} séance${S.length - vides > 1 ? "s" : ""} prête${S.length - vides > 1 ? "s" : ""} sur ${S.length}` : "pas de cours à l'emploi du temps"}${sansFiche && state.fiches.length ? `, ${sansFiche} sans fiche` : ""}${dv ? `, ${dv} devoir${dv > 1 ? "s" : ""} à corriger` : ""}.</p>
      <div class="bs-liste">${S.map((x) => `<div class="bs-ligne${x.vide ? " bs-trou" : ""}" style="--c:${esc(x.s.couleur ?? "")}"><span class="bs-h">${hTxt(x.s.debut)}</span><div class="bs-quoi"><b>${esc(x.s.libelle || x.s.discipline)}</b><span>${x.vide ? "Rien de prévu" : esc(x.contenu || "Prévu")}</span></div></div>`).join("")}</div>`;
  };
  const TITRES = ["", "Ma journée", "Devoirs", "Demain"];
  const dessiner = (m) => {
    m.classList.add("bs");
    const turing = d.iaVisible();
    m.innerHTML = `<div class="bs-tete"><h2>${TITRES[etape]}</h2><span class="hint">${etape} sur 3${etape === 1 ? " · " + esc(jourTxt(date)) : ""}</span><button type="button" class="ghost" data-close title="Fermer" aria-label="Fermer">${picto("x")}</button></div>
      <div class="bs-corps">${etape === 1 ? ecran1() : etape === 2 ? ecran2() : ecran3()}</div>
      <div class="actions bs-actions">${etape > 1 ? `<button type="button" class="ghost" data-bs="retour" title="Retour" aria-label="Retour">${picto("arrow-left")}</button>` : ""}
        <div class="colle">${etape === 1 ? `<button type="button" class="primary" data-bs="suivant">Continuer</button>`
          : etape === 2 ? `<button type="button" class="primary" data-bs="suivant">Continuer</button>${turing ? `<button type="button" data-bs="dv-turing">Proposer avec Turing</button>` : ""}`
          : `<button type="button" class="primary" data-bs="fin">Terminer</button>${turing && seancesDuJour(demain, d).length ? `<button type="button" data-bs="demain-turing">Préparer avec Turing</button>` : ""}`}</div>${etape === 3 ? `<a class="btn ghost" href="#/journal/${demain}" data-bs="journal" title="Ouvrir cette journée dans le cahier journal" aria-label="Ouvrir cette journée dans le cahier journal">${picto("book-open")}</a>` : ""}</div>`;
  };
  const ecrire = () => { state.journal = JSON.parse(avant.journal); bilan = appliquerJournee(date, choix, d); d.save("journal"); ecrit = true; };
  const finir = (demande) => {
    d.closeModal(true); d.redessiner();
    if (ecrit) d.toastAnnuler("Journée notée", () => { remettre(); d.save("journal"); d.save("devoirs"); d.redessiner(); });
    if (demande) d.demanderATuring(demande);
  };
  d.openModal("", (m) => {
    dessiner(m);
    m.onsubmit = (e) => { e.preventDefault(); if (e.target.id !== "bsDv") return;
      const t = e.target.texte.value.trim(); if (!t) return;
      ((state.devoirs ??= {})[demain] ??= []).push({ id: d.uid(), discipline: e.target.disc.value, texte: t }); d.save("devoirs"); ecrit = true; dessiner(m); m.querySelector("#bsDv input")?.focus(); };
    m.onclick = (e) => {
      const k = e.target.closest("[data-k]"), b = e.target.closest("[data-bs]")?.dataset.bs, x = e.target.closest("[data-dv-x]");
      if (k) { choix[k.closest("[data-s]").dataset.s] = k.dataset.k; dessiner(m); return; }
      if (x) { state.devoirs[demain] = state.devoirs[demain].filter((v) => v.id !== x.dataset.dvX); if (!state.devoirs[demain].length) delete state.devoirs[demain]; d.save("devoirs"); ecrit = true; dessiner(m); return; }
      if (!b) return;
      if (b === "suivant") { if (etape === 1) ecrire(); etape++; dessiner(m); }
      else if (b === "retour") { etape--; dessiner(m); }
      else if (b === "fin" || b === "journal") finir();
      else if (b === "dv-turing") finir(`Propose des devoirs pour ${jourTxt(demain)}, d'après ce qui a été fait aujourd'hui dans mon cahier journal.`);
      else if (b === "demain-turing") finir(`Prépare ma journée du ${jourTxt(demain)} : remplis les créneaux vides d'après ma programmation et propose les fiches de prép qui manquent.`);
    };
  }, () => { if (ecrit) { d.redessiner(); d.toastAnnuler("Journée notée", () => { remettre(); d.save("journal"); d.save("devoirs"); d.redessiner(); }); } });
}
