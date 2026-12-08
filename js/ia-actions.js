// v0.176 : actions de l'assistant IA sur les données de BagaSchool, avec aperçu sur la page.
//
// 1. Un registre de TYPES de contenu (créneau du cahier journal, créneau de l'emploi du temps, devoir, événement,
//    fiche, évaluation, séance de la programmation, modèle à imprimer). Chaque type sait créer, modifier, supprimer
//    (et vider) un élément à partir d'un changement { type, action, id, champs } proposé par l'IA.
// 2. Chaque changement passe par un enregistreur : tout ce qu'il écrit peut être défait puis refait à l'identique.
//    Un changement « en attente » est appliqué en mémoire (la page le montre) mais jamais enregistré : au moment
//    d'enregistrer une collection, l'app demande une copie « propre » (propre()), sans les changements en attente.
// 3. La page montre les changements en attente en surbrillance : on compare les textes de la page sans et avec les
//    changements (aucune page n'a besoin d'être adaptée).
// La prof valide ou refuse dans le chat. Valider enregistre ; refuser défait ; après validation, Annuler reste possible.

const txt = (v, max = 4000) => String(v ?? "").trim().slice(0, max);
const HEURE = /^([01]\d|2[0-3]):[0-5]\d$/, DATE = /^\d{4}-\d{2}-\d{2}$/;
const refus = (m) => { throw new Error(m); };
const court = (s, n = 140) => { s = txt(s).replace(/\s+/g, " "); return s.length > n ? s.slice(0, n - 1) + "…" : s; };
const a = (o, k) => Object.prototype.hasOwnProperty.call(o ?? {}, k) && o[k] != null && o[k] !== "";

// Enregistreur : set / del sur un objet, ins / rem dans une liste (donnée par une fonction, pour suivre une liste remplacée).
function enregistreur() {
  const j = [];
  return {
    set(o, k, v) { j.push({ t: "set", o, k, av: o[k], ap: v, avait: Object.prototype.hasOwnProperty.call(o, k) }); o[k] = v; },
    del(o, k) { if (!o || !(k in o)) return; j.push({ t: "del", o, k, av: o[k] }); delete o[k]; },
    ins(liste, i, x) { j.push({ t: "ins", liste, i, x }); liste().splice(i, 0, x); },
    rem(liste, x) { const i = liste().indexOf(x); if (i < 0) return; j.push({ t: "rem", liste, i, x }); liste().splice(i, 1); },
    annuler() {
      for (const e of [...j].reverse()) {
        if (e.t === "set") { if (e.avait) e.o[e.k] = e.av; else delete e.o[e.k]; }
        else if (e.t === "del") e.o[e.k] = e.av;
        else if (e.t === "ins") { const L = e.liste(), i = L?.indexOf(e.x) ?? -1; if (i >= 0) L.splice(i, 1); }
        else { const L = e.liste(); if (L && !L.includes(e.x)) L.splice(Math.min(e.i, L.length), 0, e.x); }
      }
    },
    refaire() {
      for (const e of j) {
        if (e.t === "set") e.o[e.k] = e.ap;
        else if (e.t === "del") delete e.o[e.k];
        else if (e.t === "ins") { const L = e.liste(); if (L && !L.includes(e.x)) L.splice(Math.min(e.i, L.length), 0, e.x); }
        else { const L = e.liste(), i = L?.indexOf(e.x) ?? -1; if (i >= 0) L.splice(i, 1); }
      }
    },
  };
}

// d : ce que js/app.js prête (voir « v0.176 » dans app.js).
export function creerActionsIA(d) {
  const S = () => d.state();
  const disc = (v) => d.DISCIPLINES.find((x) => x.toLowerCase() === txt(v).toLowerCase()) || txt(v, 60);
  const jourCourt = (date) => new Date(date + "T12:00").toLocaleDateString("fr-FR", { weekday: "short", day: "numeric" });
  const horaire = (c) => { (HEURE.test(c.debut ?? "") && HEURE.test(c.fin ?? "") && c.debut < c.fin) || refus("Horaire incorrect"); };

  // ----- cahier journal -----
  const jourJ = (R, date) => {
    const J = S().journal; if (!J[date]) R.set(J, date, { creneaux: {}, notes: "" });
    if (!J[date].creneaux) R.set(J[date], "creneaux", {});
    return J[date];
  };
  // Créneaux propres à ce jour (comme « Modifier cette journée ») : on part de ceux de l'emploi du temps.
  const slotsDuJour = (R, J, date) => { if (!J.slots) R.set(J, "slots", d.creneauxDuJour(date).map((s) => ({ ...s }))); return J.slots; };
  const creneau = (id) => {
    const [date, sid] = txt(id).split("|"); DATE.test(date ?? "") || refus("Créneau inconnu");
    const s = d.creneauxDuJour(date).find((x) => x.id === sid) ?? refus("Créneau inconnu");
    return { date, sid, s };
  };
  const contenuDe = (date, sid) => { const c = S().journal[date]?.creneaux?.[sid], f = c?.ficheId && S().fiches.find((x) => x.id === c.ficheId); return (f?.titre || c?.notes || "").trim(); };
  const libCreneau = (date, s) => `${jourCourt(date)} ${s.debut} · ${s.discipline || s.libelle || "Créneau"}`;
  const viderCreneau = (R, c) => { for (const k of ["notes", "objectif", "differenciation", "ficheId", "seance", "competences", "supports"]) R.del(c, k); };

  const TYPES = {
    journal: {
      nom: "créneau du cahier journal",
      creer(R, { champs: c }) {
        const date = txt(c.date); DATE.test(date) || refus("Date manquante"); horaire(c);
        const J = jourJ(R, date), L = slotsDuJour(R, J, date);
        const s = { id: d.uid(), jour: d.jourDe(date), debut: c.debut, fin: c.fin, discipline: disc(c.discipline), ...(txt(c.libelle) ? { libelle: txt(c.libelle, 80) } : {}) };
        R.ins(() => S().journal[date]?.slots, L.length, s);
        if (txt(c.contenu) || txt(c.objectif)) R.set(J.creneaux, s.id, { ...(txt(c.contenu) ? { notes: txt(c.contenu, 500) } : {}), ...(txt(c.objectif) ? { objectif: txt(c.objectif, 500) } : {}) });
        return { lib: libCreneau(date, s), apres: txt(c.contenu) || txt(c.libelle), hash: `#/journal/${date}`, colls: ["journal"] };
      },
      modifier(R, { id, champs: c }) {
        const { date, sid, s } = creneau(id), avant = contenuDe(date, sid), J = jourJ(R, date), bouts = [];
        if (["discipline", "libelle", "debut", "fin"].some((k) => a(c, k) && txt(c[k]) !== txt(s[k]))) {
          const sp = slotsDuJour(R, J, date).find((x) => x.id === sid) ?? refus("Créneau inconnu");
          const deb = a(c, "debut") ? c.debut : sp.debut, fin = a(c, "fin") ? c.fin : sp.fin; horaire({ debut: deb, fin });
          if (deb !== sp.debut) R.set(sp, "debut", deb);
          if (fin !== sp.fin) R.set(sp, "fin", fin);
          if (a(c, "discipline") && disc(c.discipline) !== sp.discipline) { R.set(sp, "discipline", disc(c.discipline)); bouts.push(sp.discipline); }
          if (a(c, "libelle") && txt(c.libelle, 80) !== (sp.libelle ?? "")) { R.set(sp, "libelle", txt(c.libelle, 80)); bouts.push(sp.libelle); }
          if (deb !== s.debut || fin !== s.fin) bouts.push(`${deb}-${fin}`);
        }
        if (a(c, "contenu") || a(c, "objectif") || a(c, "differenciation")) {
          if (!J.creneaux[sid]) R.set(J.creneaux, sid, {});
          const cr = J.creneaux[sid];
          if (a(c, "contenu")) { R.set(cr, "notes", txt(c.contenu, 500)); R.del(cr, "ficheId"); R.del(cr, "seance"); bouts.push(txt(c.contenu, 500)); }
          if (a(c, "objectif")) R.set(cr, "objectif", txt(c.objectif, 500));
          if (a(c, "differenciation")) R.set(cr, "differenciation", txt(c.differenciation, 500));
        }
        bouts.length || a(c, "objectif") || a(c, "differenciation") || refus("Rien à changer");
        return { lib: libCreneau(date, s), avant, apres: bouts.join(" · ") || txt(c.objectif), hash: `#/journal/${date}`, colls: ["journal"] };
      },
      vider(R, { id }) {
        const { date, sid, s } = creneau(id), avant = contenuDe(date, sid), cr = S().journal[date]?.creneaux?.[sid];
        cr && avant || refus("Ce créneau est déjà vide");
        viderCreneau(R, cr);
        return { lib: libCreneau(date, s), avant, apres: "", hash: `#/journal/${date}`, colls: ["journal"] };
      },
      supprimer(R, { id }) {
        const { date, sid, s } = creneau(id), avant = contenuDe(date, sid) || s.libelle || s.discipline, J = jourJ(R, date);
        const L = slotsDuJour(R, J, date), sp = L.find((x) => x.id === sid);
        R.rem(() => S().journal[date]?.slots, sp);
        if (J.creneaux[sid]) R.del(J.creneaux, sid);
        return { lib: libCreneau(date, s), avant, hash: `#/journal/${date}`, colls: ["journal"] };
      },
    },

    edt: {
      nom: "créneau de l'emploi du temps",
      creer(R, { champs: c }) {
        const jour = d.JOURS.find((x) => x.toLowerCase() === txt(c.jour).toLowerCase()) ?? refus("Jour manquant"); horaire(c);
        const s = { id: d.uid(), jour, debut: c.debut, fin: c.fin, discipline: disc(c.discipline) || refus("Discipline manquante"),
          ...(txt(c.libelle) ? { libelle: txt(c.libelle, 80) } : {}), ...(txt(c.niveau) ? { niveau: txt(c.niveau, 20) } : {}), edt: d.edtAffiche().id };
        R.ins(() => S().edt, S().edt.length, s);
        return { lib: `${jour} ${s.debut}-${s.fin}`, apres: [s.discipline, s.libelle].filter(Boolean).join(" · "), hash: "#/edt", colls: ["edt"] };
      },
      modifier(R, { id, champs: c }) {
        const s = S().edt.find((x) => x.id === id) ?? refus("Créneau inconnu"), avant = [s.discipline, s.libelle].filter(Boolean).join(" · "), lib = `${s.jour} ${s.debut}-${s.fin}`;
        const deb = a(c, "debut") ? c.debut : s.debut, fin = a(c, "fin") ? c.fin : s.fin; horaire({ debut: deb, fin });
        if (a(c, "jour")) R.set(s, "jour", d.JOURS.find((x) => x.toLowerCase() === txt(c.jour).toLowerCase()) ?? refus("Jour inconnu"));
        if (deb !== s.debut) R.set(s, "debut", deb);
        if (fin !== s.fin) R.set(s, "fin", fin);
        if (a(c, "discipline")) R.set(s, "discipline", disc(c.discipline));
        if (a(c, "libelle")) R.set(s, "libelle", txt(c.libelle, 80));
        if (a(c, "niveau")) R.set(s, "niveau", txt(c.niveau, 20));
        return { lib, avant, apres: [`${s.jour} ${s.debut}-${s.fin}`, s.discipline, s.libelle].filter(Boolean).join(" · "), hash: "#/edt", colls: ["edt"] };
      },
      supprimer(R, { id }) {
        const s = S().edt.find((x) => x.id === id) ?? refus("Créneau inconnu");
        R.rem(() => S().edt, s);
        return { lib: `${s.jour} ${s.debut}-${s.fin}`, avant: [s.discipline, s.libelle].filter(Boolean).join(" · "), hash: "#/edt", colls: ["edt"] };
      },
    },

    devoir: {
      nom: "devoir",
      trouver(id) { for (const [date, L] of Object.entries(S().devoirs)) { const x = L.find((y) => y.id === id); if (x) return { date, x }; } return refus("Devoir inconnu"); },
      creer(R, { champs: c }) {
        const date = txt(c.date); (DATE.test(date) && date >= d.auj()) || refus("Jour passé ou manquant"); txt(c.texte) || refus("Devoir vide");
        const x = { id: d.uid(), discipline: disc(c.discipline), texte: txt(c.texte, 300), ...(d.TYPES_DEVOIR.includes(c.type) ? { type: c.type } : {}) };
        if (!S().devoirs[date]) R.set(S().devoirs, date, []);
        R.ins(() => S().devoirs[date], S().devoirs[date].length, x);
        return { lib: `Pour ${jourCourt(date)}`, apres: [x.discipline, x.texte].filter(Boolean).join(" : "), hash: `#/devoirs/${date}`, colls: ["devoirs"] };
      },
      modifier(R, { id, champs: c }) {
        const { date, x } = this.trouver(id), avant = x.texte;
        if (a(c, "texte")) R.set(x, "texte", txt(c.texte, 300));
        if (a(c, "discipline")) R.set(x, "discipline", disc(c.discipline));
        if (d.TYPES_DEVOIR.includes(c.type)) R.set(x, "type", c.type);
        let ou = date;
        if (a(c, "date") && c.date !== date) {
          DATE.test(c.date) || refus("Date incorrecte"); ou = c.date;
          R.rem(() => S().devoirs[date], x); if (!S().devoirs[date].length) R.del(S().devoirs, date);
          if (!S().devoirs[ou]) R.set(S().devoirs, ou, []);
          R.ins(() => S().devoirs[ou], S().devoirs[ou].length, x);
        }
        return { lib: `Pour ${jourCourt(ou)}`, avant, apres: x.texte, hash: `#/devoirs/${ou}`, colls: ["devoirs"] };
      },
      supprimer(R, { id }) {
        const { date, x } = this.trouver(id);
        R.rem(() => S().devoirs[date], x); if (!S().devoirs[date].length) R.del(S().devoirs, date);
        return { lib: `Pour ${jourCourt(date)}`, avant: x.texte, hash: `#/devoirs/${date}`, colls: ["devoirs"] };
      },
    },

    evenement: {
      nom: "événement du calendrier",
      liste(R) { if (!S().reglages.evenements) R.set(S().reglages, "evenements", []); return S().reglages.evenements; },
      creer(R, { champs: c }) {
        DATE.test(c.date ?? "") || refus("Date manquante");
        const e = { id: d.uid(), date: c.date, type: d.TYPES_EVT.includes(c.type) ? c.type : "autre", titre: txt(c.titre, 120), ...(HEURE.test(c.heure ?? "") ? { heure: c.heure } : {}), ...(txt(c.note) ? { note: txt(c.note, 500) } : {}) };
        e.titre || c.type || refus("Titre manquant");
        const L = this.liste(R); R.ins(() => S().reglages.evenements, L.length, e);
        return { lib: jourCourt(e.date), apres: [e.titre || e.type, e.heure].filter(Boolean).join(" · "), hash: "#/calendrier", colls: ["reglages"] };
      },
      modifier(R, { id, champs: c }) {
        const e = (S().reglages.evenements ?? []).find((x) => x.id === id) ?? refus("Événement inconnu"), avant = [e.titre, e.heure].filter(Boolean).join(" · ");
        if (a(c, "date")) { DATE.test(c.date) || refus("Date incorrecte"); R.set(e, "date", c.date); }
        if (a(c, "heure")) { HEURE.test(c.heure) || refus("Heure incorrecte"); R.set(e, "heure", c.heure); }
        if (d.TYPES_EVT.includes(c.type)) R.set(e, "type", c.type);
        if (a(c, "titre")) R.set(e, "titre", txt(c.titre, 120));
        if (a(c, "note")) R.set(e, "note", txt(c.note, 500));
        return { lib: jourCourt(e.date), avant, apres: [e.titre, e.heure].filter(Boolean).join(" · "), hash: "#/calendrier", colls: ["reglages"] };
      },
      supprimer(R, { id }) {
        const e = (S().reglages.evenements ?? []).find((x) => x.id === id) ?? refus("Événement inconnu");
        R.rem(() => S().reglages.evenements, e);
        return { lib: jourCourt(e.date), avant: e.titre || e.type, hash: "#/calendrier", colls: ["reglages"] };
      },
    },

    fiche: {
      nom: "fiche de préparation",
      creer(R, { champs: c }) {
        const f = d.nouvelleFiche(d.ficheDepuisIA(c));
        R.ins(() => S().fiches, 0, f);
        return { lib: "Nouvelle fiche", apres: f.titre, hash: `#/fiches/${f.id}`, colls: ["fiches"] };
      },
      modifier(R, { id, champs: c }) {
        const f = S().fiches.find((x) => x.id === id) ?? refus("Fiche inconnue"), p = d.ficheDepuisIA(c, true);
        Object.keys(p).length || refus("Rien à changer");
        for (const [k, v] of Object.entries(p)) R.set(f, k, v);
        return { lib: `Fiche « ${court(f.titre, 50)} »`, apres: Object.keys(p).map((k) => d.NOMS_CHAMPS_FICHE[k] ?? k).join(", "), hash: `#/fiches/${id}`, colls: ["fiches"] };
      },
      supprimer(R, { id }) {
        const f = S().fiches.find((x) => x.id === id) ?? refus("Fiche inconnue");
        R.rem(() => S().fiches, f);
        return { lib: "Fiche", avant: f.titre, hash: "#/fiches", colls: ["fiches"] };
      },
    },

    evaluation: {
      nom: "évaluation",
      items: (c) => (Array.isArray(c.items) ? c.items : []).map((t) => txt(t, 300)).filter(Boolean).slice(0, 20),
      creer(R, { champs: c }) {
        const items = this.items(c); items.length || refus("Aucune compétence");
        const ev = { id: d.uid(), titre: txt(c.titre, 120) || "Évaluation", discipline: d.DISCIPLINES.find((x) => x.toLowerCase() === txt(c.discipline).toLowerCase()) || "Français", niveau: txt(c.niveau, 20),
          date: DATE.test(c.date ?? "") ? c.date : d.auj(), consigne: txt(c.consigne, 1000), items: items.map((texte) => ({ compId: null, texte })), resultats: {} };
        R.ins(() => S().evaluations, 0, ev);
        return { lib: "Nouvelle évaluation", apres: `${ev.titre} (${items.length} compétences)`, hash: `#/evaluations/${ev.id}`, colls: ["evaluations"] };
      },
      // Les résultats sont rangés par numéro de ligne : s'il y en a, les lignes restent en place et les nouvelles vont à la fin.
      modifier(R, { id, champs: c }) {
        const ev = S().evaluations.find((x) => x.id === id) ?? refus("Évaluation inconnue"), bouts = [];
        if (a(c, "titre")) { R.set(ev, "titre", txt(c.titre, 120)); bouts.push("titre"); }
        if (a(c, "consigne")) { R.set(ev, "consigne", txt(c.consigne, 1000)); bouts.push("consigne"); }
        if (a(c, "niveau")) R.set(ev, "niveau", txt(c.niveau, 20));
        if (a(c, "date") && DATE.test(c.date)) R.set(ev, "date", c.date);
        const di = d.DISCIPLINES.find((x) => x.toLowerCase() === txt(c.discipline).toLowerCase()); if (di) R.set(ev, "discipline", di);
        const items = this.items(c);
        if (items.length) {
          const saisis = Object.values(ev.resultats ?? {}).some((r) => r && Object.keys(r).length), cle = (t) => t.trim().toLowerCase();
          const neufs = items.filter((t) => !ev.items.some((i) => cle(d.libItem(i)) === cle(t)));
          R.set(ev, "items", saisis ? [...ev.items, ...neufs.map((texte) => ({ compId: null, texte }))]
            : items.map((texte) => ev.items.find((i) => cle(d.libItem(i)) === cle(texte)) ?? { compId: null, texte }));
          bouts.push(saisis ? `${neufs.length} compétence${neufs.length > 1 ? "s" : ""} en plus` : `${items.length} compétences`);
        }
        bouts.length || refus("Rien à changer");
        return { lib: `Évaluation « ${court(ev.titre, 50)} »`, apres: bouts.join(", "), hash: `#/evaluations/${id}`, colls: ["evaluations"] };
      },
      supprimer(R, { id }) {
        const ev = S().evaluations.find((x) => x.id === id) ?? refus("Évaluation inconnue");
        Object.values(ev.resultats ?? {}).some((r) => r && Object.keys(r).length) && refus("Des résultats sont saisis : supprime-la toi-même dans Évaluations");
        R.rem(() => S().evaluations, ev);
        return { lib: "Évaluation", avant: ev.titre, hash: "#/evaluations", colls: ["evaluations"] };
      },
    },

    // Séance d'une programmation : identifiant « programmation:période:séquence:séance ».
    seance: {
      nom: "séance de la programmation",
      trouver(id) {
        const [pid, pi, si, k] = txt(id).split(":"), p = S().programmations.find((x) => x.id === pid), s = p?.periodes?.[+pi]?.[+si], se = s?.seances?.[+k];
        return se ? { p, s, se, pi: +pi, si: +si } : refus("Séance inconnue");
      },
      modifier(R, { id, champs: c }) {
        const { p, s, se } = this.trouver(id), avant = se.titre || "";
        if (a(c, "titre")) R.set(se, "titre", txt(c.titre, 200));
        if (a(c, "objectif")) R.set(se, "objectif", txt(c.objectif, 500));
        (a(c, "titre") || a(c, "objectif")) || refus("Rien à changer");
        return { lib: `${p.discipline} · ${court(s.titre, 40)}`, avant, apres: se.titre || txt(c.objectif), hash: `#/programmations/${p.id}`, colls: ["programmations"] };
      },
      creer(R, { id, champs: c }) { // id : « programmation:période:séquence » ; la séance s'ajoute à la fin de la séquence
        const [pid, pi, si] = txt(id).split(":"), p = S().programmations.find((x) => x.id === pid), s = p?.periodes?.[+pi]?.[+si] ?? refus("Séquence inconnue");
        txt(c.titre) || refus("Titre manquant");
        const se = { titre: txt(c.titre, 200), ...(txt(c.objectif) ? { objectif: txt(c.objectif, 500) } : {}) };
        R.ins(() => s.seances, s.seances.length, se);
        return { lib: `${p.discipline} · ${court(s.titre, 40)}`, apres: se.titre, hash: `#/programmations/${p.id}`, colls: ["programmations"] };
      },
      supprimer(R, { id }) {
        const { p, s, se } = this.trouver(id);
        R.rem(() => s.seances, se);
        return { lib: `${p.discipline} · ${court(s.titre, 40)}`, avant: se.titre, hash: `#/programmations/${p.id}`, colls: ["programmations"] };
      },
    },

    // Modèle de « À imprimer » : ses réglages (les mêmes que dans le formulaire de la page).
    imprimer: {
      nom: "modèle à imprimer",
      valeur(x, v, p) {
        const opts = (typeof x.options === "function" ? x.options(p) : x.options) ?? [], s = txt(v);
        const dans = (t) => opts.find(([val, lab]) => String(val).toLowerCase() === t.toLowerCase() || String(lab).toLowerCase() === t.toLowerCase())?.[0];
        if (x.type === "toggle") return /^(true|oui|1|vrai)$/i.test(s);
        if (x.type === "seg" || x.type === "select") return dans(s) ?? refus(`« ${s} » n'est pas un choix de « ${x.label} »`);
        if (x.type === "multi") return (Array.isArray(v) ? v : s.split(/[,;]/)).map((t) => dans(txt(t))).filter((t) => t != null);
        if (x.type === "image") return refus("L'image se choisit dans la page");
        return typeof x.def === "number" ? (Number.isFinite(+s) ? +s : refus("Nombre attendu")) : txt(v, x.type === "textarea" ? 6000 : 300);
      },
      modifier(R, { id, champs: c }) {
        const g = d.GENERATEURS().find((x) => x.id === id) ?? refus("Modèle inconnu");
        const L = (Array.isArray(c.reglages) ? c.reglages : []).filter((r) => r && txt(r.cle)); L.length || refus("Aucun réglage");
        if (!S().reglages.imprimer) R.set(S().reglages, "imprimer", {});
        if (!S().reglages.imprimer[id]) R.set(S().reglages.imprimer, id, {});
        const p = S().reglages.imprimer[id], noms = [];
        for (const r of L) {
          const x = g.params.find((y) => y.key === r.cle || txt(y.label).toLowerCase() === txt(r.cle).toLowerCase()); if (!x) continue;
          R.set(p, x.key, this.valeur(x, r.valeur, { ...Object.fromEntries(g.params.map((y) => [y.key, y.def])), ...p })); noms.push(x.label);
        }
        noms.length || refus("Réglages inconnus pour ce modèle");
        return { lib: `À imprimer · ${g.nom}`, apres: noms.join(", "), hash: `#/imprimer/${id}`, colls: ["reglages"] };
      },
    },
  };

  // ---------- aperçus ----------
  const lignes = new Map(); // clé « conversation:message:carte:ligne » -> { R, colls, etat: "attente" | "valide", hash }
  const enAttente = () => [...lignes.entries()].filter(([, h]) => h.etat === "attente");
  let fil = Promise.resolve(), calcul = false, base = null, baseHash = "";
  const serie = (fn) => (fil = fil.then(fn, fn));
  const pause = () => new Promise((ok) => requestAnimationFrame(() => setTimeout(ok, 40)));

  // Copie d'une collection sans les changements en attente (pour l'enregistrer). null : rien en attente dessus.
  function propre(coll) {
    const P = enAttente().map(([, h]) => h);
    if (calcul || !P.some((h) => h.colls.includes(coll))) return null;
    [...P].reverse().forEach((h) => h.R.annuler());
    let copie; try { copie = structuredClone(S()[coll]); } finally { P.forEach((h) => h.R.refaire()); }
    return copie;
  }

  // ----- surbrillance : textes de la page sans / avec les changements -----
  const BLOCS = ".eg-b, .dv-item, .evt-ligne, .q, .item, .ox-mot, li, tr, .today-what, .fa-c, .ph, .phase, label, .field";
  function* candidats() {
    for (const el of d.app.querySelectorAll("*")) {
      if (el.closest(".no-ia, script, style")) continue;
      const t = el.tagName;
      if (t === "OPTION") continue;
      if (t === "INPUT" || t === "TEXTAREA" || t === "SELECT") { if (el.type !== "hidden" && el.type !== "file") yield [el, `${t}|${el.type === "checkbox" || el.type === "radio" ? el.checked : el.value}`]; continue; }
      let s = ""; for (const n of el.childNodes) if (n.nodeType === 3) s += n.nodeValue;
      s = s.replace(/\s+/g, " ").trim(); if (s) yield [el, `${t}|${s}`];
    }
  }
  // Une unité = un bloc de la page (créneau, ligne, carte…) avec ses propres textes, ou un texte isolé.
  function unites() {
    const u = new Map();
    for (const [el, k] of candidats()) {
      const b = el.closest(BLOCS), bloc = b && b !== d.app && d.app.contains(b) ? b : el;
      u.set(bloc, (u.get(bloc) ?? "") + "¦" + k);
    }
    return u;
  }
  const capturer = () => { const m = new Map(); for (const k of unites().values()) m.set(k, (m.get(k) ?? 0) + 1); return m; };
  const demarquer = () => { for (const el of document.querySelectorAll(".ia-apercu")) el.classList.remove("ia-apercu"); };
  function marquer() {
    demarquer();
    if (!base || baseHash !== location.hash) return;
    const reste = new Map(base);
    for (const [bloc, k] of unites()) {
      const n = reste.get(k) ?? 0;
      if (n > 0) reste.set(k, n - 1); else bloc.classList.add("ia-apercu");
    }
  }
  // Redessine la page et recalcule la surbrillance (page sans les changements, puis avec).
  const rafraichir = () => serie(async () => {
    const P = enAttente().map(([, h]) => h);
    if (!P.length) { base = null; baseHash = ""; d.redessiner(); demarquer(); return; }
    calcul = true;
    try {
      [...P].reverse().forEach((h) => h.R.annuler());
      d.redessiner(); await pause();
      base = capturer(); baseHash = location.hash;
    } finally { P.forEach((h) => h.R.refaire()); calcul = false; }
    d.redessiner(); await pause(); marquer();
    // Le premier changement vient à l'écran s'il n'y est pas.
    const m = [...d.app.querySelectorAll(".ia-apercu")], vu = (el) => { const r = el.getBoundingClientRect(); return r.bottom > 80 && r.top < innerHeight - 120; };
    if (m.length && !m.some(vu)) m[0].scrollIntoView({ block: "center", behavior: "smooth" });
  });
  let tObs = 0;
  new MutationObserver(() => { if (calcul || !base) return; clearTimeout(tObs); tObs = setTimeout(() => { if (!calcul && base && enAttente().length) marquer(); }, 60); })
    .observe(d.app, { childList: true, subtree: true });

  // ----- ce que le chat appelle -----
  // Applique des changements en aperçu. Renvoie une ligne par changement : { type, action, lib, avant, apres, hash, etat, erreur }.
  function apercevoir(cle, ops) {
    const out = (Array.isArray(ops) ? ops : []).slice(0, 40).map((o, i) => {
      const R = enregistreur(), T = TYPES[o?.type], action = txt(o?.action);
      try {
        (T && typeof T[action] === "function" && ["creer", "modifier", "supprimer", "vider"].includes(action)) || refus("Ce changement n'est pas possible ici");
        const r = T[action](R, { id: txt(o.id, 200), champs: o.champs && typeof o.champs === "object" ? o.champs : {} });
        lignes.set(`${cle}:${i}`, { R, colls: r.colls, etat: "attente", hash: r.hash });
        return { type: o.type, action, lib: r.lib, avant: court(r.avant), apres: court(r.apres), hash: r.hash, etat: "attente" };
      } catch (e) {
        R.annuler();
        return { type: txt(o?.type), action, lib: T?.nom ?? "Changement", etat: "erreur", erreur: e instanceof Error && e.message ? e.message : "Impossible" };
      }
    });
    rafraichir();
    return out;
  }
  const prendre = (cles, etat) => cles.map((k) => [k, lignes.get(k)]).filter(([, h]) => h?.etat === etat);
  function valider(cles) {
    const L = prendre(cles, "attente"); if (!L.length) return;
    for (const [, h] of L) h.etat = "valide";
    for (const c of new Set(L.flatMap(([, h]) => h.colls))) d.sauver(c);
    rafraichir();
  }
  function refuser(cles) {
    const L = prendre(cles, "attente"); if (!L.length) return;
    for (const [k, h] of [...L].reverse()) { h.R.annuler(); lignes.delete(k); }
    rafraichir();
  }
  function annuler(cles) { // après validation
    const L = prendre(cles, "valide"); if (!L.length) return;
    for (const [k, h] of [...L].reverse()) { h.R.annuler(); lignes.delete(k); }
    for (const c of new Set(L.flatMap(([, h]) => h.colls))) d.sauver(c);
    rafraichir();
  }
  const refuserTout = () => refuser(enAttente().map(([k]) => k));
  const etat = (cle) => lignes.get(cle)?.etat ?? null;
  const convEnAttente = () => enAttente()[0]?.[0].split(":")[0] ?? null;
  // Après un changement de page : la surbrillance se recalcule pour la nouvelle page.
  function apresRoute() { if (!calcul && enAttente().length && baseHash !== location.hash) rafraichir(); }

  return { TYPES, apercevoir, valider, refuser, annuler, refuserTout, etat, convEnAttente, propre, apresRoute, enAttente: () => enAttente().length };
}
