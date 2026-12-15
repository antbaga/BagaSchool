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

// (v0.223) des retours à la ligne écrits en toutes lettres par le modèle (« \\n ») redeviennent de vrais retours
const txt = (v, max = 4000) => String(v ?? "").replace(/\\r\\n|\\n/g, "\n").trim().slice(0, max);
const HEURE = /^([01]\d|2[0-3]):[0-5]\d$/, DATE = /^\d{4}-\d{2}-\d{2}$/;
const hmMin = (t) => { const [h, m] = String(t).split(":").map(Number); return h * 60 + (m || 0); };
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
    // v0.240 : ce changement s'appuie-t-il sur les mêmes objets qu'un autre (créneau ajouté par l'un et retiré par l'autre, même champ réécrit) ?
    journal: () => j,
    lie(autre) { const J = autre.journal(); return j.some((a) => J.some((b) => (a.x && (a.x === b.x || a.x === b.o)) || (a.o && (a.o === b.x || (a.o === b.o && a.k === b.k))))); },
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
  // v0.226 : l'élève désigné par son prénom (déjà remis par l'app), dans la classe affichée
  const eleveDe = (v) => { const n = (t) => txt(t).toLowerCase().normalize("NFC"), q = n(v); q || refus("Élève manquant");
    const L = d.elevesClasse(), e = L.find((x) => n(x.prenom) === q) ?? (() => { const P = L.filter((x) => n(x.prenom).split(/\s+/)[0] === q.split(/\s+/)[0]); return P.length === 1 ? P[0] : null; })();
    return e ?? refus(/^[ée]l[èe]ve \d+$/.test(q) ? "Élève inconnu : garde exactement la désignation « Élève N » reçue" : "Élève inconnu dans cette classe"); };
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

  // v0.220 : décale le contenu d'une séance au prochain cours de la matière ; les suivantes glissent jusqu'au premier cours vide
  // (comme « Décaler au prochain cours » du cahier journal, mais par l'enregistreur). Renvoie la date d'arrivée, ou null.
  const CONTENU = ["ficheId", "notes", "objectif", "competences", "differenciation", "supports", "seance"];
  function decaler(R, date, slot, src) {
    const occ = d.prochainsCours(date, slot), e = occ.findIndex((o) => d.contenuVide(S().journal[o.date]?.creneaux?.[o.sid]));
    if (e < 0) return null;
    const cr = (o) => { const J = jourJ(R, o.date); if (!J.creneaux[o.sid]) R.set(J.creneaux, o.sid, {}); return J.creneaux[o.sid]; };
    const copier = (vers, de) => { const v = Object.fromEntries(CONTENU.filter((k) => de[k] != null).map((k) => [k, structuredClone(de[k])])); for (const k of CONTENU) R.del(vers, k); for (const [k, x] of Object.entries(v)) R.set(vers, k, x); };
    for (let i = e; i > 0; i--) copier(cr(occ[i]), cr(occ[i - 1]));
    const c0 = cr(occ[0]); copier(c0, src); R.set(c0, "reporteDe", date);
    return occ[0].date;
  }

  // ----- programmations -----
  // Les identifiants du contexte sont des positions (« programmation:période:notion:objectif »). Une série de changements
  // peut déplacer des notions : les positions sont donc lues une fois, au début de la série (reperes), puis on suit les objets.
  let reperes = null;
  const lireReperes = () => { const m = new Map(); for (const p of S().programmations ?? []) (p.periodes ?? []).forEach((seqs, pi) => seqs.forEach((s, si) => { m.set(`${p.id}:${pi}:${si}`, { p, s }); (s.seances ?? []).forEach((se, k) => m.set(`${p.id}:${pi}:${si}:${k}`, { p, s, se })); })); return m; };
  const ouNotion = (p, s) => { for (let pi = 0; pi < p.periodes.length; pi++) { const si = p.periodes[pi].indexOf(s); if (si >= 0) return { pi, si }; } return refus("Notion inconnue"); };
  const ouNotionSur = (p, s) => { for (let pi = 0; pi < p.periodes.length; pi++) if (p.periodes[pi].includes(s)) return pi; return null; };
  const notionDe = (id) => { const x = (reperes ?? lireReperes()).get(txt(id).split(":").slice(0, 3).join(":")); (x && S().programmations.includes(x.p)) || refus("Notion inconnue"); ouNotion(x.p, x.s); return x; };
  const objectifDe = (id) => { const x = (reperes ?? lireReperes()).get(txt(id)); (x?.se && x.s.seances.includes(x.se)) || refus("Objectif inconnu"); ouNotion(x.p, x.s); return x; };
  const periodeDe = (p, v) => { const n = parseInt(String(v).replace(/\D+/g, ""), 10); (n >= 1 && n <= p.periodes.length) || refus("Période inconnue"); return n - 1; };
  const borne = (v, max) => { if (v == null || v === "") return null; const n = parseInt(String(v).replace(/\D+/g, ""), 10); return Number.isFinite(n) ? Math.min(max, Math.max(1, n)) - 1 : null; };
  const placeNotion = (p, s) => { const { pi } = ouNotion(p, s), sems = s.seances.map((se) => se.semaine).filter(Number.isInteger);
    return `Période ${pi + 1}${sems.length ? `, sem. ${Math.min(...sems) + 1}${Math.max(...sems) > Math.min(...sems) ? `-${Math.max(...sems) + 1}` : ""}` : ""} · ${s.seances.length} objectif${s.seances.length > 1 ? "s" : ""}`; };
  // Le cahier journal désigne un objectif par sa position : quand des notions bougent, ses liens suivent.
  const clesObjectifs = (p) => { const m = new Map(); p.periodes.forEach((seqs, pi) => seqs.forEach((s, si) => s.seances.forEach((se, k) => m.set(se, `${p.id}:${pi}:${si}:${k}`)))); return m; };
  function relier(R, p, fn) {
    const avant = clesObjectifs(p); fn(); const apres = clesObjectifs(p), vers = new Map();
    for (const [se, k] of avant) if (apres.get(se) !== k) vers.set(k, apres.get(se) ?? null);
    if (!vers.size) return;
    for (const J of Object.values(S().journal ?? {})) for (const c of Object.values(J?.creneaux ?? {})) {
      if (!c?.seance || !vers.has(c.seance)) continue;
      const n = vers.get(c.seance); if (n) R.set(c, "seance", n); else R.del(c, "seance");
    }
  }

  // v0.202 : compétences des programmes rattachées à un créneau ou à une fiche (identifiants donnés par consulter)
  const competences = (c) => {
    const ids = [...new Set((Array.isArray(c.competences) ? c.competences : [c.competences]).map((x) => txt(x, 160)))].filter((id) => d.competence?.(id)).slice(0, 8);
    ids.length || refus("Compétence inconnue : copie les identifiants donnés par consulter (competences)");
    return ids;
  };
  const ditComp = (ids) => `${ids.length > 1 ? "Compétences" : "Compétence"} : ${ids.map((id) => court(d.competence(id).texte, 90)).join(" ; ")}`;

  // Deux contenus de séance réunis dans un créneau (textes mis bout à bout). Deux fiches ou deux séances différentes : impossible.
  function fusionner(a, b) {
    if (!b) return a; if (!a) return b;
    if ((a.ficheId && b.ficheId && a.ficheId !== b.ficheId) || (a.seance && b.seance && JSON.stringify(a.seance) !== JSON.stringify(b.seance))) return null;
    const m = { ...b, ...a };
    for (const k of ["notes", "objectif", "differenciation"]) { const x = String(a[k] ?? "").trim(), y = String(b[k] ?? "").trim(); if (x || y) m[k] = x && y && x !== y ? `${x}\n${y}` : x || y; }
    for (const k of ["competences", "supports"]) if (Array.isArray(a[k]) || Array.isArray(b[k])) m[k] = [...new Set([...(a[k] ?? []), ...(b[k] ?? [])].map((v) => JSON.stringify(v)))].map((v) => JSON.parse(v));
    return m;
  }
  // v0.245 : le contenu d'un jour (créneaux du cahier journal) passe sur les créneaux d'un nouvel emploi du temps : même matière,
  // la plus longue séance sur le plus long créneau, et à durée égale dans l'ordre de la journée (la leçon reste avant l'entraînement).
  // null si le contenu ne peut pas suivre (plus aucun créneau de la matière, deux fiches à réunir) : le jour est alors gardé tel quel.
  function replacer(creneaux, avant, neufs) {
    const C = {}, libres = [...neufs], dur = (x) => hmMin(x.fin) - hmMin(x.debut), ordre = (a, b) => dur(b) - dur(a) || a.debut.localeCompare(b.debut);
    for (const [k, v] of Object.entries(creneaux)) if (!avant.some((x) => x.id === k)) C[k] = v; // contenu hors créneau : gardé
    const reste = avant.filter((x) => creneaux[x.id]);
    const poser = (x, y) => { C[y.id] = creneaux[x.id]; libres.splice(libres.indexOf(y), 1); };
    for (const disc of new Set(reste.map((x) => x.discipline))) {
      const A = reste.filter((x) => x.discipline === disc).sort(ordre), B = libres.filter((y) => y.discipline === disc).sort(ordre);
      if (!B.length) return null;
      const n = Math.min(A.length, B.length), cibles = new Map();
      A.slice(0, n).forEach((x, i) => { cibles.set(x, B[i]); poser(x, B[i]); }); // triés de la même façon : à durée égale, l'ordre de la journée est gardé
      // moins de créneaux qu'avant : le contenu des plus courtes séances rejoint la séance la plus proche dans la journée
      for (const x of A.slice(n)) { const proche = [...cibles.keys()].sort((u, v) => Math.abs(hmMin(u.debut) - hmMin(x.debut)) - Math.abs(hmMin(v.debut) - hmMin(x.debut)))[0];
        const m = fusionner(C[cibles.get(proche).id], creneaux[x.id]); if (!m) return null; C[cibles.get(proche).id] = m; }
    }
    return C;
  }
  const TYPES = {
    // v0.215 : un emploi du temps entier, calculé par l'assistant local aux horaires officiels du niveau
    emploi: {
      nom: "emploi du temps",
      // v0.219 : refaire tout l'emploi du temps de base (heures déséquilibrées, chevauchements). Les jours déjà écrits dans le
      // cahier journal gardent leurs créneaux : ils sont figés avant le remplacement.
      // v0.245 (Kiara, « t'as rien résolu ») : figer aussi les jours à venir laissait la semaine affichée telle quelle. Désormais
      // seuls les jours passés sont figés ; à partir d'aujourd'hui, un jour qui suit l'emploi du temps de base passe sur le nouveau
      // et son contenu suit (même matière, puis durée la plus proche). Un jour aux horaires adaptés à la main ne bouge pas.
      // Quand la demande ne porte que sur le français et les maths (alterner,
      // durée d'affilée), l'emploi du temps est réorganisé dans chaque demi-journée au lieu d'être refait (d.relayerEdt).
      modifier(R, { champs: c }) {
        const cible = d.edtAffiche().id, vieux = d.slotsEdt(); vieux.length || refus("Emploi du temps vide : crée-le (type emploi, action creer)");
        const g = d.relayerEdt?.(c) || d.genererEdt(c); g.erreur && refus(g.erreur);
        g.identique && refus("Le français et les maths alternent déjà avec ces durées : rien à changer dans l'emploi du temps de base");
        const neufs = g.slots.map((s) => ({ id: d.uid(), edt: cible, jour: s.jour, debut: s.debut, fin: s.fin, discipline: s.discipline, libelle: s.libelle, couleur: s.couleur }));
        const auj = d.auj(), pareils = (A, B) => A.length === B.length && A.every((x) => B.some((y) => y.debut === x.debut && y.fin === x.fin && y.discipline === x.discipline));
        let figes = 0, suivis = 0, gardes = 0;
        for (const [date, J] of Object.entries(S().journal ?? {})) {
          if (!J || (d.edtIdDuJour && d.edtIdDuJour(date) !== cible)) continue; // jour sous un emploi du temps modifié (variante)
          const base = vieux.filter((x) => x.jour === d.jourDe(date));
          const suit = J.slots ? pareils(J.slots, base) : Object.keys(J.creneaux ?? {}).some((k) => base.some((x) => x.id === k));
          if (!suit) continue;
          if (date >= auj) {
            const C = replacer(J.creneaux ?? {}, J.slots ?? base, neufs.filter((x) => x.jour === d.jourDe(date)));
            if (C) { if (J.slots) R.del(J, "slots"); R.set(J, "creneaux", C); suivis++; continue; }
            gardes++;
          } else if (!J.slots) figes++;
          if (!J.slots) R.set(J, "slots", structuredClone(d.creneauxDuJour(date)));
        }
        if (g.durees) R.set(S().reglages, "dureesSeances", g.durees);
        for (const s of vieux) R.rem(() => S().edt, s);
        for (const s of neufs) R.ins(() => S().edt, S().edt.length, s);
        const cours = g.slots.filter((s) => !/r[ée]cr[ée]ation|pause/i.test(s.discipline)), nb = (n, un, des) => `${n} ${n > 1 ? des : un}`;
        const jours = [suivis && `${nb(suivis, "jour à venir passe", "jours à venir passent")} sur le nouvel emploi du temps avec leur contenu`,
          gardes && `${nb(gardes, "jour à venir gardé tel quel", "jours à venir gardés tels quels")} (son contenu ne tient pas dans les nouveaux créneaux)`,
          figes && `${nb(figes, "jour passé gardé tel quel", "jours passés gardés tels quels")}`].filter(Boolean);
        const quoi = g.relaye ? g.relaye : `${cours.length} créneaux sur ${g.jours.length} jours, aux horaires officiels du ${g.niveau}${g.regles?.length ? ` · séances : ${g.regles.join(", ")}` : ""}${g.manques.length ? ` · ${g.manques.join(", ")}` : ""}`;
        return { lib: `Emploi du temps ${g.niveau} ${g.relaye ? "réorganisé" : "refait"}`, avant: `${vieux.length} créneaux`, apres: `${quoi}${jours.length ? ` · ${jours.join(" · ")}` : ""}`, hash: "#/edt", colls: ["edt", ...(figes || suivis || gardes ? ["journal"] : []), ...(g.durees ? ["reglages"] : [])] };
      },
      creer(R, { champs: c }) {
        d.slotsEdt().length && refus("Cet emploi du temps a déjà des créneaux : change-les avec le type edt (creer, modifier, supprimer)");
        const g = d.genererEdt(c); g.erreur && refus(g.erreur);
        const cible = d.edtAffiche().id;
        for (const s of g.slots) R.ins(() => S().edt, S().edt.length, { id: d.uid(), edt: cible, jour: s.jour, debut: s.debut, fin: s.fin, discipline: s.discipline, libelle: s.libelle, couleur: s.couleur });
        const colls = ["edt"];
        if (!(S().reglages.niveaux ?? []).length) { R.set(S().reglages, "niveaux", [g.niveau]); colls.push("reglages"); }
        if (g.durees) { R.set(S().reglages, "dureesSeances", g.durees); colls.includes("reglages") || colls.push("reglages"); }
        const cours = g.slots.filter((s) => !/r[ée]cr[ée]ation|pause/i.test(s.discipline));
        return { lib: `Emploi du temps ${g.niveau}`, apres: `${cours.length} créneaux sur ${g.jours.length} jours, aux horaires officiels du ${g.niveau}${g.regles?.length ? ` · séances : ${g.regles.join(", ")}` : ""}${g.manques.length ? ` · ${g.manques.join(", ")}` : ""}`, hash: "#/edt", colls };
      },
    },
    // v0.231 : les ateliers de la semaine (maternelle). Une fiche par semaine : deux moments (matin, après-midi), chacun avec ses
    // ateliers { type : dirige, atsem, semi, autonome ; titre ; domaine ; descriptif }. La rotation des groupes est calculée par l'app.
    ateliers: {
      nom: "ateliers de la semaine",
      TYPES: { dirige: "Dirigé", atsem: "ATSEM", semi: "Semi-dirigé", autonome: "Autonomie" },
      type(v) { const s = txt(v).toLowerCase(); return /atsem/.test(s) ? "atsem" : /semi/.test(s) ? "semi" : /dirig|enseign|ma[iî]tre/.test(s) ? "dirige" : "autonome"; },
      moment(v) { return /apr|a-m|aprem/i.test(txt(v)) ? "aprem" : "matin"; },
      liste(v) { return (Array.isArray(v) ? v : []).filter((x) => x && txt(x.titre)).slice(0, 12).map((x) => ({ moment: this.moment(x.moment), type: this.type(x.type ?? x.genre), titre: txt(x.titre, 80), domaine: txt(x.domaine, 120), descriptif: txt(x.descriptif ?? x.deroulement ?? x.materiel, 600) })); },
      dit(f, seuls) { return (f.temps ?? []).filter((t) => !seuls || seuls.has(t)).map((t) => { const L = t.ateliers.filter((x) => x.titre); return L.length ? `${t.moment === "aprem" ? "Après-midi" : "Matin"} : ${L.map((x) => `${this.TYPES[x.type] ?? "Atelier"} « ${x.titre} »`).join(", ")}` : ""; }).filter(Boolean).join(" · ") || "aucun atelier rempli"; },
      semaine(v) { const s = txt(v); DATE.test(s) || refus("Semaine manquante : date = le lundi de la semaine (AAAA-MM-JJ)"); return d.lundiDe(s); },
      creer(R, { champs: c }) {
        d.maternelle() || refus("Les ateliers de la semaine sont pour une classe de maternelle (PS, MS, GS)");
        const lundi = this.semaine(DATE.test(txt(c.date)) ? c.date : c.semaine), L = this.liste(c.ateliers); L.length || refus("Il faut au moins un atelier avec un titre dans « ateliers »");
        d.ateliersDe(lundi) && refus("Cette semaine a déjà ses ateliers : change-les avec l'action modifier (id copié de « ateliers » dans le contexte)");
        const f = d.ficheAteliers(lundi);
        for (const t of f.temps) { const siens = L.filter((x) => x.moment === t.moment).slice(0, 6); if (siens.length) t.ateliers = siens.map((x) => ({ id: d.uid(), type: x.type, titre: x.titre, domaine: x.domaine, prerequis: "", competences: [], comp: "", descriptif: x.descriptif })); }
        if (a(c, "notes")) f.notes = txt(c.notes, 1000);
        d.tournerAteliers(f);
        R.ins(() => S().fiches, 0, f);
        return { lib: `Ateliers · semaine du ${jourCourt(lundi)}`, apres: this.dit(f), hash: `#/fiches/${f.id}`, colls: ["fiches"] };
      },
      modifier(R, { id, champs: c }) {
        const f = S().fiches.find((x) => x.id === id && x.genre === "ateliers") ?? (DATE.test(id) ? d.ateliersDe(d.lundiDe(id)) : null) ?? refus("Ateliers inconnus (id copié de « ateliers » dans le contexte)");
        const L = this.liste(c.ateliers), touches = new Set((f.temps ?? []).filter((t) => L.some((x) => x.moment === t.moment))), avant = this.dit(f, touches.size ? touches : null); let n = 0;
        for (const t of f.temps ?? []) { const siens = L.filter((x) => x.moment === t.moment).slice(0, 6); if (!siens.length) continue;
          // même position = même atelier (les groupes gardent leur rotation) ; en plus = ajouté ; la rotation est recalculée si le nombre change
          const neufs = siens.map((x, i) => ({ ...(t.ateliers[i] ?? { id: d.uid(), prerequis: "", competences: [], comp: "" }), type: x.type, titre: x.titre, domaine: x.domaine || t.ateliers[i]?.domaine || "", descriptif: x.descriptif || t.ateliers[i]?.descriptif || "" }));
          const change = neufs.length !== t.ateliers.length; R.set(t, "ateliers", neufs); n++;
          if (change) { const copie = { ...f, temps: [{ ...t, rotation: {} }] }; d.tournerAteliers(copie); R.set(t, "rotation", copie.temps[0].rotation); } }
        if (a(c, "notes")) { R.set(f, "notes", txt(c.notes, 1000)); n++; }
        n || refus("Rien à changer : donne « ateliers » (moment, type, titre, domaine, descriptif) ou notes");
        return { lib: `Ateliers · semaine du ${jourCourt(f.semaine)}`, avant, apres: this.dit(f, touches.size ? touches : null), hash: `#/fiches/${f.id}`, colls: ["fiches"] };
      },
      supprimer(R, { id }) {
        const f = S().fiches.find((x) => x.id === id && x.genre === "ateliers") ?? refus("Ateliers inconnus");
        R.rem(() => S().fiches, f);
        return { lib: `Ateliers · semaine du ${jourCourt(f.semaine)}`, avant: this.dit(f), hash: "#/fiches", colls: ["fiches"] };
      },
    },
    // v0.231 : un emploi du temps modifié pour quelques semaines (stage, piscine, fin d'année…). Copie datée de l'emploi du temps
    // de base, comme le bouton de la page : ses créneaux remplacent la base du « du » au « au », le contenu déjà écrit dans le cahier
    // journal suit. Une fois validée, la page l'affiche : ses créneaux se changent ensuite avec le type edt.
    variante: {
      nom: "emploi du temps modifié",
      dates(v) { const f = (x) => new Date(x + "T12:00").toLocaleDateString("fr-FR", { day: "numeric", month: "long" }); return v.du === v.au ? `le ${f(v.du)}` : `du ${f(v.du)} au ${f(v.au)}`; },
      jours(du, au) { const L = []; for (let x = new Date(du + "T12:00"); L.length < 400; x.setDate(x.getDate() + 1)) { const s = `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; if (s > au) break; L.push(s); } return L; },
      creer(R, { champs: c }) {
        const du = txt(c.du || c.date), au = txt(c.au || c.du || c.date); (DATE.test(du) && DATE.test(au) && du <= au) || refus("Dates manquantes : du et au (AAAA-MM-JJ), du avant au");
        const base = d.edtBase(), source = d.slotsDe(base.id); source.length || refus("L'emploi du temps de base est vide : crée-le d'abord (type emploi)");
        const gene = d.variantesDe(base.id).find((v) => !(au < v.du || du > v.au)); gene && refus(`« ${gene.nom} » couvre déjà ${this.dates(gene)} : change ses créneaux (type edt) ou choisis d'autres dates`);
        const v = { id: d.uid(), nom: txt(c.nom ?? c.titre, 40) || `Modifié ${this.dates({ du, au })}`, base: base.id, du, au, ...(base.niveaux ? { niveaux: [...base.niveaux] } : {}), ...(base.horaires ? { horaires: { ...base.horaires } } : {}) };
        if (!S().reglages.edts?.length) R.set(S().reglages, "edts", d.edts().map((e) => ({ ...e })));
        R.ins(() => S().reglages.edts, S().reglages.edts.length, v);
        const copies = source.map((x) => ({ ...structuredClone(x), id: d.uid(), edt: v.id, src: x.id }));
        for (const s of copies) R.ins(() => S().edt, S().edt.length, s);
        let suivis = 0;
        for (const date of this.jours(du, au)) { const J = S().journal?.[date]; if (!J || J.slots || !J.creneaux) continue;
          for (const s of copies) if (J.creneaux[s.src] && !J.creneaux[s.id]) { R.set(J.creneaux, s.id, J.creneaux[s.src]); R.del(J.creneaux, s.src); suivis++; } }
        return { lib: `Emploi du temps modifié « ${v.nom} »`, apres: `copie de « ${base.nom} » utilisée ${this.dates(v)}, ${copies.length} créneaux à ajuster${suivis ? ` · ${suivis} contenu${suivis > 1 ? "s" : ""} du cahier journal suivent` : ""}`, hash: "#/edt", edt: v.id, colls: ["reglages", "edt", "journal"] };
      },
      modifier(R, { id, champs: c }) {
        const v = d.edts().find((e) => e.id === id && e.base) ?? refus("Emploi du temps modifié inconnu (id copié de emploiDuTemps.modifies)"), avant = `« ${v.nom} » ${this.dates(v)}`;
        (a(c, "nom") || a(c, "titre")) || refus("Seul le nom se change ici ; pour d'autres dates, supprime-le et crée-en un autre ; ses créneaux se changent avec le type edt");
        R.set(v, "nom", txt(c.nom ?? c.titre, 40) || v.nom);
        return { lib: "Emploi du temps modifié", avant, apres: `« ${v.nom} » ${this.dates(v)}`, hash: "#/edt", edt: v.id, colls: ["reglages"] };
      },
      supprimer(R, { id }) {
        const v = d.edts().find((e) => e.id === id && e.base) ?? refus("Emploi du temps modifié inconnu (id copié de emploiDuTemps.modifies)");
        const siens = d.slotsDe(v.id);
        for (const date of this.jours(v.du, v.au)) { const J = S().journal?.[date]; if (!J || J.slots || !J.creneaux) continue;
          for (const s of siens) if (s.src && J.creneaux[s.id] && !J.creneaux[s.src]) { R.set(J.creneaux, s.src, J.creneaux[s.id]); R.del(J.creneaux, s.id); } }
        for (const s of siens) R.rem(() => S().edt, s);
        R.rem(() => S().reglages.edts, v);
        return { lib: "Emploi du temps modifié", avant: `« ${v.nom} » ${this.dates(v)}`, apres: "retour à l'emploi du temps de base à ces dates", hash: "#/edt", edt: v.base, colls: ["reglages", "edt", "journal"] };
      },
    },
    // v0.219 : une programmation entière (une discipline, les 5 périodes), écrite par Turing d'après le programme du niveau.
    // notions = [{ periode, titre, items = objectifs }] ; les objectifs de chaque période sont répartis sur ses semaines, dans l'ordre.
    programmation: {
      nom: "programmation",
      creer(R, { champs: c }) {
        const annee = d.anneeScolaire(), brut = txt(c.discipline, 60) || refus("Discipline manquante");
        const L = d.disciplinesProg?.() ?? d.DISCIPLINES, discipline = L.find((x) => x.toLowerCase() === brut.toLowerCase()) ?? L.find((x) => x === d.rangerDiscipline?.(brut)) ?? refus(`Discipline inconnue : choisis parmi ${L.join(", ")}`);
        const niveau = txt(c.niveau, 20).toUpperCase() || (S().reglages.niveaux ?? []).join("-") || refus("Niveau manquant");
        const N = (Array.isArray(c.notions) ? c.notions : []).map((n) => ({ pi: Math.min(5, Math.max(1, parseInt(String(n?.periode ?? "").replace(/\D+/g, ""), 10) || 1)) - 1, titre: txt(n?.titre, 200),
          items: (Array.isArray(n?.items) ? n.items : []).map((t) => txt(t, 300)).filter(Boolean).slice(0, 12) })).filter((n) => n.titre).slice(0, 60);
        N.length || refus("Notions manquantes : donne notions = [{ periode, titre, items }] pour les 5 périodes");
        let p = S().programmations.find((x) => x.annee === annee && x.discipline === discipline && txt(x.niveau).toUpperCase() === niveau && !x.partie);
        if (p) p.periodes.flat().length && refus("Cette programmation a déjà des notions : ajoute ou change-les avec le type notion");
        else { p = { id: d.uid(), niveau, discipline, annee, periodes: [0, 1, 2, 3, 4].map(() => []) }; R.ins(() => S().programmations, S().programmations.length, p); }
        let nObj = 0;
        p.periodes.forEach((seqs, pi) => {
          const du = N.filter((n) => n.pi === pi), total = du.reduce((t, n) => t + Math.max(1, n.items.length), 0), max = Math.max(1, d.nbSemaines(annee, pi));
          let g = 0;
          for (const n of du) {
            const debut = g, s = { id: d.uid(), titre: n.titre, competences: [], seances: n.items.map((t, k) => ({ id: d.uid(), titre: t, objectif: "", semaine: Math.min(max - 1, Math.floor(((debut + k) * max) / total)) })) };
            g += Math.max(1, n.items.length); nObj += n.items.length;
            R.ins(() => seqs, seqs.length, s);
          }
        });
        return { lib: `Programmation ${discipline} · ${niveau}`, apres: `${N.length} notions, ${nObj} objectifs sur 5 périodes`, hash: "#/programmations", colls: ["programmations"] };
      },
      supprimer(R, { id }) {
        const p = S().programmations.find((x) => x.id === txt(id).split(":")[0]) ?? refus("Programmation inconnue");
        p.periodes.some((seqs, pi) => seqs.some((s, si) => s.seances.some((se, k) => d.objectifFait(p, pi, si, se, k)))) && refus("Des objectifs sont déjà faits : supprime-la toi-même dans Programmation");
        R.rem(() => S().programmations, p);
        return { lib: `Programmation ${p.discipline} · ${p.niveau}`, avant: `${p.periodes.flat().length} notions`, hash: "#/programmations", colls: ["programmations"] };
      },
    },
    // v0.220 : Moi › Mes préférences (reglages.prefs). reglages = [{ cle, valeur }] ; clés et choix dans d.PREFS_CHOIX.
    preference: {
      nom: "préférence",
      modifier(R, { champs: c }) {
        const L = (Array.isArray(c.reglages) ? c.reglages : []).filter((r) => r && txt(r.cle)); L.length || refus("Aucun réglage : reglages = liste de { cle, valeur }");
        const C = d.PREFS_CHOIX, DEF = d.PREFS_DEF, norm = (t) => txt(t).toLowerCase(), av = [], ap = [];
        if (!S().reglages.prefs) R.set(S().reglages, "prefs", {});
        const P = S().reglages.prefs;
        for (const r of L) {
          const k = Object.keys(C).find((x) => norm(x) === norm(r.cle) || norm(C[x][0]) === norm(r.cle)) ?? refus(`Préférence inconnue « ${txt(r.cle, 40)} » : ${Object.keys(C).join(", ")}`);
          const [nom, choix, max] = C[k], s = txt(r.valeur, max ?? 80);
          const v0 = choix ? (choix.find(([v, l]) => norm(v) === norm(s) || norm(l) === norm(s))?.[0] ?? refus(`« ${court(s, 40)} » n'est pas un choix de « ${nom} » : ${choix.map(([v]) => v).join(", ")}`)) : s;
          const v = typeof DEF[k] === "number" ? +v0 : String(v0), actuel = P[k] ?? DEF[k], dit = (x) => (choix ? String(choix.find(([y]) => String(y) === String(x))?.[1] ?? x) : court(x, 80) || "vide");
          if (String(v) === String(actuel)) continue;
          av.push(`${nom} : ${dit(actuel)}`); ap.push(`${nom} : ${dit(v)}`);
          if (String(v) === String(DEF[k])) R.del(P, k); else R.set(P, k, v);
        }
        ap.length || refus("Ces préférences sont déjà en place");
        return { lib: "Mes préférences", avant: av.join(" · "), apres: ap.join(" · "), hash: "#/preferences", colls: ["reglages"] };
      },
    },
    // v0.224 : Moi › Mes remplacements. Un jour de remplacement = { e: école, d: j | m | a, classe, note } rangé par date.
    // L'école est retrouvée par son nom, ou ajoutée à la liste (commune, km aller-retour si la prof les a dits).
    remplacement: {
      nom: "remplacement",
      duree(v) { const s = txt(v).toLowerCase(); return /mat/.test(s) ? "m" : /apr|a-m|^a$/.test(s) ? "a" : "j"; },
      dit(j) { const r = S().remplacements, e = (r.ecoles ?? []).find((x) => x.id === j?.e); return [e?.nom || "École", { j: "journée", m: "matin", a: "après-midi" }[j?.d] ?? "journée", j?.classe, j?.note].filter(Boolean).join(" · "); },
      ecole(R, c) {
        const r = S().remplacements; if (!r.ecoles) R.set(r, "ecoles", []);
        const nom = txt(c.ecole, 80) || refus("École manquante"), norm = (t) => txt(t).toLowerCase().replace(/^(l'|la |le )?[ée]cole\s+/, "").replace(/\s+/g, " ");
        let e = r.ecoles.find((x) => norm(x.nom) === norm(nom));
        if (!e) { e = { id: d.uid(), nom, commune: txt(c.commune, 60), km: Number.isFinite(+c.km) && +c.km > 0 ? +c.km : "", couleur: d.COUL_ECOLES[r.ecoles.length % d.COUL_ECOLES.length] }; R.ins(() => S().remplacements.ecoles, r.ecoles.length, e); }
        else { if (txt(c.commune) && !e.commune) R.set(e, "commune", txt(c.commune, 60)); if (Number.isFinite(+c.km) && +c.km > 0 && !(+e.km > 0)) R.set(e, "km", +c.km); }
        return e;
      },
      creer(R, { champs: c }) {
        const date = txt(c.date); DATE.test(date) || refus("Date manquante");
        const r = S().remplacements; if (!r.jours) R.set(r, "jours", {});
        r.jours[date]?.e && refus("Un remplacement est déjà noté ce jour-là : change-le avec l'action modifier (id = la date)");
        const e = this.ecole(R, c), j = { e: e.id, d: this.duree(c.duree), classe: txt(c.classe || c.niveau, 40), note: txt(c.note, 200) };
        R.set(r.jours, date, j);
        return { lib: `Remplacement · ${jourCourt(date)}`, apres: this.dit(j), hash: "#/remplacements", colls: ["remplacements"] };
      },
      modifier(R, { id, champs: c }) {
        const date = txt(id), r = S().remplacements, j = r.jours?.[date]; j?.e || refus("Aucun remplacement noté ce jour-là");
        const avant = this.dit(j);
        if (a(c, "ecole")) R.set(j, "e", this.ecole(R, c).id);
        if (a(c, "duree")) R.set(j, "d", this.duree(c.duree));
        if (a(c, "classe") || a(c, "niveau")) R.set(j, "classe", txt(c.classe || c.niveau, 40));
        if (a(c, "note")) R.set(j, "note", txt(c.note, 200));
        this.dit(j) !== avant || refus("Rien à changer");
        return { lib: `Remplacement · ${jourCourt(date)}`, avant, apres: this.dit(j), hash: "#/remplacements", colls: ["remplacements"] };
      },
      supprimer(R, { id }) {
        const date = txt(id), r = S().remplacements, j = r.jours?.[date]; j?.e || refus("Aucun remplacement noté ce jour-là");
        const avant = this.dit(j); R.del(r.jours, date);
        return { lib: `Remplacement · ${jourCourt(date)}`, avant, hash: "#/remplacements", colls: ["remplacements"] };
      },
    },
    // v0.226 : appel et comportement. Turing ne reçoit que « Élève N » : le prénom est remis sur l'appareil avant d'arriver ici,
    // et rien de ce qui est déjà noté (absences, remarques) ne lui est envoyé.
    appel: {
      nom: "appel",
      modifier(R, { champs: c }) {
        const e = eleveDe(c.eleve), date = DATE.test(txt(c.date)) ? txt(c.date) : d.auj();
        const m = txt(c.moment).toLowerCase(), M = /mat/.test(m) ? ["matin"] : /apr|a-m/.test(m) ? ["aprem"] : ["matin", "aprem"];
        const v = txt(c.etat).toLowerCase(), etat = !a(c, "etat") ? null : /abs/.test(v) ? "A" : /retard/.test(v) ? "R" : /pr[ée]sent/.test(v) ? "P" : refus("État inconnu : absent, retard ou present");
        const cant = !a(c, "cantine") ? null : !(c.cantine === false || /^(non|false|0|pas)/i.test(txt(c.cantine)));
        etat || cant != null || refus("Rien à noter : donne etat ou cantine");
        if (!S().appel[date]) R.set(S().appel, date, { matin: {}, aprem: {}, cantine: {} });
        const A = S().appel[date]; for (const k of ["matin", "aprem", "cantine"]) if (!A[k]) R.set(A, k, {});
        const NOM = { A: "absence", R: "retard", P: "présence" }, LIB = { matin: "matin", aprem: "après-midi" }, av = [], ap = [];
        if (etat) for (const k of M) { const cur = A[k][e.id] ?? "P"; if (cur === etat) continue;
          av.push(`${LIB[k]} : ${NOM[cur]}`); ap.push(`${LIB[k]} : ${NOM[etat]}`);
          if (etat === "P") R.del(A[k], e.id); else R.set(A[k], e.id, etat); }
        if (cant != null && !!A.cantine[e.id] !== cant) { av.push(A.cantine[e.id] ? "cantine" : "pas de cantine"); ap.push(cant ? "cantine" : "pas de cantine"); R.set(A.cantine, e.id, cant); }
        ap.length || refus("C'est déjà noté ainsi");
        return { lib: `Appel · ${jourCourt(date)} · ${e.prenom}`, avant: av.join(" · "), apres: ap.join(" · "), hash: `#/appel/${date}`, colls: ["appel"] };
      },
    },
    comportement: {
      nom: "remarque de comportement",
      creer(R, { champs: c }) {
        const e = eleveDe(c.eleve), s = txt(c.signe).toLowerCase(), signe = /^(\+|pos|plus|bien)/.test(s) ? "+" : /^(-|−|n[ée]g|moins)/.test(s) ? "-" : refus("Signe manquant : + ou -");
        const date = DATE.test(txt(c.date)) && txt(c.date) <= d.auj() ? txt(c.date) : d.auj();
        const cat = d.CATS_COMPORTEMENT[signe].find((x) => x.toLowerCase() === txt(c.categorie).toLowerCase()) ?? "", note = txt(c.note, 200);
        R.ins(() => S().comportement, S().comportement.length, { id: d.uid(), date, el: e.id, signe, cat, note });
        return { lib: `Comportement · ${jourCourt(date)} · ${e.prenom}`, apres: [signe === "+" ? "Point positif" : "Point à reprendre", cat || "Autre", note].filter(Boolean).join(" · "), hash: `#/comportement/${date}`, colls: ["comportement"] };
      },
    },
    // v0.215 : le profil de la classe (niveaux, jours de classe)
    classe: {
      nom: "profil de la classe",
      modifier(R, { champs: c }) {
        const niv = (Array.isArray(c.niveaux) ? c.niveaux : c.niveau ? [c.niveau] : []).map((n) => d.NIVEAUX.find((x) => x === txt(n).toUpperCase())).filter(Boolean);
        const jours = (Array.isArray(c.jours) ? c.jours : []).map((j) => d.JOURS.find((x) => x.toLowerCase() === txt(j).toLowerCase())).filter(Boolean);
        niv.length || jours.length || refus("Rien à changer : donne niveaux (PS à CM2) ou jours");
        const avant = [(S().reglages.niveaux ?? []).join(", ") || "aucun niveau"], apres = [];
        if (niv.length) { R.set(S().reglages, "niveaux", d.NIVEAUX.filter((n) => niv.includes(n))); apres.push(`Niveau${niv.length > 1 ? "x" : ""} : ${d.NIVEAUX.filter((n) => niv.includes(n)).join(", ")}`); }
        if (jours.length) { R.set(S().reglages, "jours", d.JOURS.filter((j) => jours.includes(j))); apres.push(`Jours de classe : ${d.JOURS.filter((j) => jours.includes(j)).join(", ")}`); }
        return { lib: "Profil de la classe", avant: avant.join(" · "), apres: apres.join(" · "), hash: "#/classe", colls: ["reglages"] };
      },
    },
    // v0.215 : ajouter des élèves (jamais lire leurs résultats, ni les modifier ou les supprimer)
    eleve: {
      nom: "élève",
      creer(R, { champs: c }) {
        const prenom = [txt(c.prenom, 40), txt(c.nom, 40)].filter(Boolean).join(" ") || refus("Prénom manquant");
        S().eleves.some((e) => e.prenom?.toLowerCase() === prenom.toLowerCase() && (e.classe ?? null) === (d.classeActiveId() ?? null)) && refus("Cet élève est déjà dans la classe");
        const niveau = d.NIVEAUX.find((x) => x === txt(c.niveau).toUpperCase()), classe = d.classeActiveId();
        R.ins(() => S().eleves, S().eleves.length, { id: d.uid(), prenom, ...(classe ? { classe } : {}), ...(niveau ? { niveau } : {}) });
        return { lib: "Nouvel élève", apres: [prenom, niveau].filter(Boolean).join(" · "), hash: "#/classe", colls: ["eleves"] };
      },
    },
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
        const { date, sid, s } = creneau(id), J = jourJ(R, date), bouts = [];
        // des horaires seuls qui changent : la ligne montre l'ancien horaire, pas le contenu (qui reste)
        const avant = !a(c, "contenu") && ((a(c, "debut") && c.debut !== s.debut) || (a(c, "fin") && c.fin !== s.fin)) ? `${s.debut}-${s.fin}` : a(c, "objectif") && !a(c, "contenu") ? txt(J.creneaux?.[sid]?.objectif) : a(c, "competences") && !a(c, "contenu") ? "" : contenuDe(date, sid);
        if (["discipline", "libelle", "debut", "fin"].some((k) => a(c, k) && txt(c[k]) !== txt(s[k]))) {
          const sp = slotsDuJour(R, J, date).find((x) => x.id === sid) ?? refus("Créneau inconnu");
          const deb = a(c, "debut") ? c.debut : sp.debut, fin = a(c, "fin") ? c.fin : sp.fin; horaire({ debut: deb, fin });
          if (deb !== sp.debut) R.set(sp, "debut", deb);
          if (fin !== sp.fin) R.set(sp, "fin", fin);
          if (a(c, "discipline") && disc(c.discipline) !== sp.discipline) { R.set(sp, "discipline", disc(c.discipline)); bouts.push(sp.discipline); }
          if (a(c, "libelle") && txt(c.libelle, 80) !== (sp.libelle ?? "")) { R.set(sp, "libelle", txt(c.libelle, 80)); bouts.push(sp.libelle); }
          if (deb !== s.debut || fin !== s.fin) bouts.push(`${deb}-${fin}`);
        }
        if (a(c, "contenu") || a(c, "objectif") || a(c, "differenciation") || a(c, "competences")) {
          if (!J.creneaux[sid]) R.set(J.creneaux, sid, {});
          const cr = J.creneaux[sid];
          if (a(c, "contenu")) { R.set(cr, "notes", txt(c.contenu, 500)); R.del(cr, "ficheId"); R.del(cr, "seance"); bouts.push(txt(c.contenu, 500)); }
          if (a(c, "objectif")) { R.set(cr, "objectif", txt(c.objectif, 500)); if (txt(c.objectif)) bouts.push(`Objectif : ${txt(c.objectif, 500)}`); } // v0.257 : la ligne dit l'objectif écrit
          if (a(c, "differenciation")) R.set(cr, "differenciation", txt(c.differenciation, 500));
          if (a(c, "competences")) { const ids = competences(c); R.set(cr, "competences", ids); bouts.push(ditComp(ids)); }
        }
        // v0.220 : lier une fiche ou un objectif de la programmation, noter la séance faite / à reporter / modifiée
        if (a(c, "fiche") || a(c, "seance") || a(c, "statut")) {
          if (!J.creneaux[sid]) R.set(J.creneaux, sid, {});
          const cr = J.creneaux[sid];
          if (a(c, "fiche")) { const f = S().fiches.find((x) => x.id === txt(c.fiche)) ?? refus("Fiche inconnue : copie son identifiant de consulte.fiches");
            R.set(cr, "ficheId", f.id); bouts.push(`Fiche liée : ${f.titre || "sans titre"}`); }
          if (a(c, "seance")) { const x = objectifDe(c.seance), { pi, si } = ouNotion(x.p, x.s);
            R.set(cr, "seance", `${x.p.id}:${pi}:${si}:${x.s.seances.indexOf(x.se)}`);
            if (!txt(cr.notes) && !cr.ficheId) R.set(cr, "notes", txt(x.se.titre, 500));
            if (!txt(cr.objectif) && txt(x.se.objectif)) R.set(cr, "objectif", txt(x.se.objectif, 500));
            bouts.push(`Objectif de la programmation lié : ${x.se.titre || x.s.titre}`); }
          if (a(c, "statut")) {
            const st = txt(c.statut).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""), actuel = cr.statut ?? (cr.fait ? "fait" : "");
            if (st === "fait") { actuel === "fait" && refus("Cette séance est déjà notée faite"); R.set(cr, "statut", "fait"); R.set(cr, "fait", true); R.del(cr, "reporteVers"); bouts.push("Séance faite"); }
            else if (st === "modifie") { R.set(cr, "statut", "modifie"); R.set(cr, "fait", false); R.del(cr, "reporteVers"); bouts.push("Séance modifiée"); }
            else if (st === "aucun") { actuel || refus("Cette séance n'a pas de statut"); R.del(cr, "statut"); R.set(cr, "fait", false); R.del(cr, "reporteVers"); bouts.push("Statut enlevé"); }
            else if (st === "reporter") {
              d.contenuVide(cr) && refus("Ce créneau est vide : rien à reporter");
              const vers = decaler(R, date, s, cr);
              R.set(cr, "statut", "reporter"); R.set(cr, "fait", false);
              if (vers) { R.set(cr, "reporteVers", vers); bouts.push(`Reportée au ${jourCourt(vers)}, prochain cours de ${s.discipline} (les séances suivantes glissent d'un cours)`); }
              else bouts.push(`À reporter (aucun cours libre de ${s.discipline} dans les semaines qui viennent)`);
            } else refus("Statut inconnu : fait, reporter, modifie ou aucun");
          }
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
        { const brut = txt(c.discipline, 60), exact = d.DISCIPLINES.some((x) => x.toLowerCase() === brut.toLowerCase()), range = exact ? "" : d.rangerDiscipline?.(brut);
          if (range) c = { ...c, discipline: range, ...(txt(c.libelle) ? {} : { libelle: brut }) }; } // v0.215 : comptée dans la bonne matière, le nom donné reste en libellé
        if (txt(c.libelle).toLowerCase() === txt(disc(c.discipline)).toLowerCase()) c = { ...c, libelle: "" }; // un libellé qui répète la discipline ne sert à rien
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
        if (a(c, "libelle") && txt(c.libelle).toLowerCase() === txt(a(c, "discipline") ? disc(c.discipline) : s.discipline).toLowerCase()) c = { ...c, libelle: "" };
        const autre = a(c, "discipline") && disc(c.discipline) !== s.discipline;
        if (a(c, "discipline")) R.set(s, "discipline", disc(c.discipline));
        if (a(c, "libelle")) R.set(s, "libelle", txt(c.libelle, 80));
        else if (s.libelle && (autre || c.libelle === "")) R.set(s, "libelle", ""); // le libellé allait avec l'ancienne discipline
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
        const ids = a(c, "competences") ? competences(c) : null;
        Object.keys(p).length || ids || refus("Rien à changer");
        for (const [k, v] of Object.entries(p)) R.set(f, k, v);
        if (ids) R.set(f, "competences", ids);
        return { lib: `Fiche « ${court(f.titre, 50)} »`, apres: [Object.keys(p).map((k) => d.NOMS_CHAMPS_FICHE[k] ?? k).join(", "), ids && ditComp(ids)].filter(Boolean).join(" · "), hash: `#/fiches/${id}`, colls: ["fiches"] };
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

    // Notion (compétence) d'une programmation : identifiant « programmation:période:notion », tel que donné dans le contexte.
    // Déplacer vers une autre période, changer ses semaines, son titre ou ses objectifs ; créer ; supprimer.
    notion: {
      nom: "notion de la programmation",
      modifier(R, { id, champs: c }) {
        const { p, s } = notionDe(id), o = ouNotion(p, s), av = placeNotion(p, s);
        const faits = s.seances.map((se, k) => d.objectifFait(p, o.pi, o.si, se, k));
        const bouge = a(c, "periode") && periodeDe(p, c.periode) !== o.pi;
        let suite = null;
        (a(c, "titre") || a(c, "periode") || a(c, "semaineDebut") || a(c, "semaineFin") || Array.isArray(c.items)) || refus("Aucun champ donné : il faut periode, semaineDebut, semaineFin, titre ou items");
        relier(R, p, () => {
          if (a(c, "titre")) R.set(s, "titre", txt(c.titre, 200));
          if (Array.isArray(c.items)) {
            faits.some(Boolean) && refus("Des objectifs sont déjà faits : ajoute ou modifie-les un par un");
            const L = c.items.map((t) => txt(t, 300)).filter(Boolean).slice(0, 12); L.length || refus("Objectifs manquants");
            R.set(s, "seances", L.map((t) => ({ id: d.uid(), titre: t, objectif: "" })));
          }
          if (bouge) {
            (faits.length && faits.every(Boolean)) && refus("Cette notion est déjà faite");
            const np = periodeDe(p, c.periode), de = p.periodes[o.pi], vers = p.periodes[np];
            if (faits.some(Boolean)) {
              // v0.234 : notion commencée. Ce qui est fait reste dans sa période, le reste part dans « … (suite) ».
              const reste = s.seances.filter((se, k) => !faits[k]), maxN = Math.max(1, d.nbSemaines(p.annee, np));
              suite = { id: d.uid(), titre: `${txt(s.titre, 190)} (suite)`, competences: [...(s.competences ?? [])], seances: reste };
              R.set(s, "seances", s.seances.filter((se, k) => faits[k]));
              R.ins(() => vers, vers.length, suite);
              const deb = borne(c.semaineDebut, maxN) ?? 0, fin = Math.max(deb, borne(c.semaineFin, maxN) ?? Math.min(maxN - 1, deb + Math.ceil(reste.length / 2) - 1));
              reste.forEach((se, k) => R.set(se, "semaine", Math.min(maxN - 1, deb + Math.floor((k * (fin - deb + 1)) / reste.length))));
              return;
            }
            R.rem(() => de, s); R.ins(() => vers, vers.length, s);
          }
          const pi = ouNotion(p, s).pi, max = Math.max(1, d.nbSemaines(p.annee, pi));
          if (a(c, "semaineDebut") || a(c, "semaineFin") || Array.isArray(c.items)) {
            const sems = s.seances.map((se) => se.semaine).filter(Number.isInteger);
            const deb = borne(c.semaineDebut, max) ?? (sems.length ? Math.min(...sems) : null), fin = Math.max(deb ?? 0, borne(c.semaineFin, max) ?? (sems.length ? Math.max(...sems) : deb ?? 0));
            if (deb != null) { const L = s.seances.filter((se, k) => !faits[k] || Array.isArray(c.items)); L.forEach((se, k) => R.set(se, "semaine", Math.min(max - 1, deb + Math.floor((k * (fin - deb + 1)) / L.length)))); }
          } else if (bouge) for (const se of s.seances) if (Number.isInteger(se.semaine) && se.semaine > max - 1) R.set(se, "semaine", max - 1);
        });
        if (suite) return { lib: `${p.discipline} · ${court(s.titre, 50)}`, avant: av, apres: `${suite.seances.length} objectif${suite.seances.length > 1 ? "s" : ""} pas fait${suite.seances.length > 1 ? "s" : ""} : ${placeNotion(p, suite)}`, hash: "#/programmations", pi: ouNotionSur(p, suite), colls: ["programmations", "journal"] };
        return { lib: `${p.discipline} · ${court(s.titre, 50)}`, avant: av, apres: placeNotion(p, s), hash: "#/programmations", pi: ouNotionSur(p, s), colls: ["programmations", "journal"] };
      },
      creer(R, { id, champs: c }) {
        const annee = d.anneeScolaire(), pid = txt(id).split(":")[0];
        const p = S().programmations.find((x) => x.id === pid) ?? S().programmations.find((x) => x.annee === annee && txt(x.discipline).toLowerCase() === txt(c.discipline).toLowerCase() && (!a(c, "niveau") || txt(x.niveau) === txt(c.niveau)))
          ?? refus("Programmation inconnue");
        txt(c.titre) || refus("Titre manquant");
        const pi = a(c, "periode") ? periodeDe(p, c.periode) : d.periodeIndex(), max = Math.max(1, d.nbSemaines(p.annee, pi));
        const L = (Array.isArray(c.items) ? c.items : []).map((t) => txt(t, 300)).filter(Boolean).slice(0, 12);
        const deb = borne(c.semaineDebut, max), fin = Math.max(deb ?? 0, borne(c.semaineFin, max) ?? deb ?? 0);
        const s = { id: d.uid(), titre: txt(c.titre, 200), competences: [], seances: L.map((t, k) => ({ id: d.uid(), titre: t, objectif: "", ...(deb != null ? { semaine: Math.min(max - 1, deb + Math.floor((k * (fin - deb + 1)) / L.length)) } : {}) })) };
        R.ins(() => p.periodes[pi], p.periodes[pi].length, s);
        return { lib: `${p.discipline} · ${court(s.titre, 50)}`, apres: placeNotion(p, s), hash: "#/programmations", pi: ouNotionSur(p, s), colls: ["programmations"] };
      },
      supprimer(R, { id }) {
        const { p, s } = notionDe(id), o = ouNotion(p, s), av = placeNotion(p, s);
        s.seances.some((se, k) => d.objectifFait(p, o.pi, o.si, se, k)) && refus("Des objectifs sont déjà faits");
        relier(R, p, () => R.rem(() => p.periodes[o.pi], s));
        return { lib: `${p.discipline} · ${court(s.titre, 50)}`, avant: av, hash: "#/programmations", pi: ouNotionSur(p, s), colls: ["programmations", "journal"] };
      },
    },

    // Objectif (séance) d'une notion : identifiant « programmation:période:notion:objectif ».
    seance: {
      nom: "objectif de la programmation",
      modifier(R, { id, champs: c }) {
        const { p, s, se } = objectifDe(id), avant = se.titre || "", semAvant = se.semaine, pi = ouNotion(p, s).pi, max = Math.max(1, d.nbSemaines(p.annee, pi));
        if (a(c, "titre")) R.set(se, "titre", txt(c.titre, 200));
        if (a(c, "objectif")) R.set(se, "objectif", txt(c.objectif, 500));
        if (a(c, "semaine")) R.set(se, "semaine", borne(c.semaine, max) ?? refus("Semaine incorrecte"));
        (a(c, "titre") || a(c, "objectif") || a(c, "semaine")) || refus("Aucun champ donné : il faut titre, objectif ou semaine");
        const semAv = Number.isInteger(semAvant) ? `semaine ${semAvant + 1}` : "sans semaine", titreChange = a(c, "titre") && se.titre !== avant;
        return { lib: `${p.discipline} · ${court(titreChange ? s.titre : se.titre || s.titre, 60)}`, avant: titreChange ? avant : a(c, "semaine") ? semAv : avant, apres: titreChange ? `${se.titre}${a(c, "semaine") ? ` (semaine ${se.semaine + 1})` : ""}` : a(c, "semaine") ? `semaine ${se.semaine + 1}` : txt(c.objectif), hash: "#/programmations", pi: ouNotionSur(p, s), colls: ["programmations"] };
      },
      creer(R, { id, champs: c }) { // id : la notion ; l'objectif s'ajoute à la fin
        const { p, s } = notionDe(id), pi = ouNotion(p, s).pi, max = Math.max(1, d.nbSemaines(p.annee, pi));
        txt(c.titre) || refus("Titre manquant");
        const se = { id: d.uid(), titre: txt(c.titre, 200), objectif: txt(c.objectif, 500), ...(a(c, "semaine") && borne(c.semaine, max) != null ? { semaine: borne(c.semaine, max) } : {}) };
        R.ins(() => s.seances, s.seances.length, se);
        return { lib: `${p.discipline} · ${court(s.titre, 40)}`, apres: se.titre, hash: "#/programmations", pi: ouNotionSur(p, s), colls: ["programmations"] };
      },
      supprimer(R, { id }) {
        const { p, s, se } = objectifDe(id), o = ouNotion(p, s);
        d.objectifFait(p, o.pi, o.si, se, s.seances.indexOf(se)) && refus("Cet objectif est déjà fait");
        relier(R, p, () => R.rem(() => s.seances, se));
        return { lib: `${p.discipline} · ${court(s.titre, 40)}`, avant: se.titre, hash: "#/programmations", pi: ouNotionSur(p, s), colls: ["programmations", "journal"] };
      },
    },

    // Modèle de « À imprimer » : ses réglages (les mêmes que dans le formulaire de la page).
    // v0.183 : les tableaux de Mon tableau. zones = 1 à 4 outils affichés (le premier est la zone principale),
    // raccourcis = outils en ronds au bord, matieres = disciplines pendant lesquelles ce tableau est proposé.
    tableau: {
      nom: "tableau",
      // la liste vide est posée hors aperçu : chaque tableau créé s'y ajoute et s'en retire seul (plusieurs créations, validées ou refusées une par une)
      conf() { S().reglages.monTableau ??= { tableaux: [], actif: null }; return S().reglages.monTableau; },
      outils(v, max) { return [...new Set((Array.isArray(v) ? v : txt(v).split(/[,;|]/)).map((x) => txt(x).split(":")[0].trim()).filter((x) => d.nomOutil(x)))].slice(0, max); },
      matieres(v) { const L = d.matieres(); return [...new Set((Array.isArray(v) ? v : txt(v).split(/[,;|]/)).map((x) => L.find(([k, lib]) => [k, lib].some((y) => y.toLowerCase() === txt(x).toLowerCase()))?.[0]).filter(Boolean))]; },
      dit(t) { const r = d.resumeTableau(t), noms = (L) => L.map((x) => d.nomOutil(x)).join(", ");
        const plus = r.raccourcis.filter((x) => !r.zones.includes(x)); // les raccourcis déjà affichés en zone ne sont pas répétés
        return [noms(r.zones) || "vide", ...Object.entries(r.reglages ?? {}).map(([o, x]) => `${d.nomOutil(o)} réglé : ${x}`), plus.length ? `raccourcis : ${noms(plus)}` : "", t.matieres?.length ? `proposé en ${t.matieres.join(", ")}` : ""].filter(Boolean).join(" · "); },
      // v0.231 : réglages de départ des outils affichés. reglages = [{ cle: "minuteur.minutes", valeur: "10" }] ; l'app les valide comme à l'ouverture d'un outil.
      regler(R, t, v) {
        const par = new Map(); let n = 0;
        for (const x of Array.isArray(v) ? v : []) { const [o, ...k] = txt(x?.cle).split("."); if (!o || !k.length) continue; if (!par.has(o)) par.set(o, []); par.get(o).push({ cle: k.join("."), valeur: x.valeur }); }
        for (const f of d.feuillesTableau(t)) { const L = par.get(f.o); if (!L) continue; const r = d.reglerOutil(f.o, L); if (!r) continue;
          R.set(f, "dep", { o: f.o, v: { ...(f.dep?.o === f.o ? f.dep.v : {}), ...r.valeurs }, dit: r.resume }); n++; par.delete(f.o); }
        return n;
      },
      lier(R, t, M) { // une matière n'ouvre qu'un tableau : elle quitte les autres
        for (const x of S().reglages.monTableau.tableaux) if (x !== t && x.matieres?.some((m) => M.includes(m))) R.set(x, "matieres", x.matieres.filter((m) => !M.includes(m)));
        R.set(t, "matieres", M);
      },
      creer(R, { champs: c }) {
        const nom = txt(c.nom ?? c.titre, 40) || refus("Nom du tableau manquant");
        const zones = this.outils(c.zones, 4); zones.length || refus("Il faut au moins un outil de la liste « outils » dans zones");
        const racc = this.outils(c.raccourcis, 10), conf = this.conf(R);
        const t = d.nouveauTableau(nom, zones, racc.length ? racc : zones);
        R.ins(() => S().reglages.monTableau.tableaux, conf.tableaux.length, t);
        const M = this.matieres(c.matieres); if (M.length) this.lier(R, t, M);
        if (a(c, "reglages")) this.regler(R, t, c.reglages);
        return { lib: `Nouveau tableau « ${nom} »`, apres: this.dit(t), hash: "#/montableau", tableau: t.id, colls: ["reglages"] };
      },
      modifier(R, { id, champs: c }) {
        const t = (S().reglages.monTableau?.tableaux ?? []).find((x) => x.id === id) ?? refus("Tableau inconnu"), avant = this.dit(t), nom0 = t.nom;
        let n = 0;
        if (a(c, "nom") || a(c, "titre")) { R.set(t, "nom", txt(c.nom ?? c.titre, 40)); n++; }
        if (a(c, "zones")) { const z = this.outils(c.zones, 4); z.length || refus("Aucun outil connu dans zones"); R.set(t, "racine", d.arbreZones(z)); n++; }
        if (a(c, "raccourcis")) { const r = this.outils(c.raccourcis, 10), sys = (t.groupes ?? []).filter((g) => g.type); // les blocs de navigation et d'actions restent où ils sont
          R.set(t, "groupes", [...d.rondsTableau(r).filter((g) => !g.type || !sys.some((x) => x.type === g.type)), ...sys]); n++; }
        if (a(c, "matieres")) { this.lier(R, t, this.matieres(c.matieres)); n++; }
        if (a(c, "reglages")) { this.regler(R, t, c.reglages) || n || refus("Aucun de ces réglages ne va à un outil affiché dans ce tableau (cle = outil.réglage, copiés de outilsReglables)"); n++; }
        n || refus("Aucun champ donné : il faut nom, zones, raccourcis, matieres ou reglages");
        return { lib: `Tableau « ${nom0} »`, avant, apres: [t.nom !== nom0 ? `« ${t.nom} »` : "", this.dit(t)].filter(Boolean).join(" · "), hash: "#/montableau", tableau: t.id, colls: ["reglages"] };
      },
      supprimer(R, { id }) {
        const L = S().reglages.monTableau?.tableaux ?? [], t = L.find((x) => x.id === id) ?? refus("Tableau inconnu");
        L.length > 1 || refus("Il faut garder au moins un tableau");
        R.rem(() => S().reglages.monTableau.tableaux, t);
        return { lib: `Tableau « ${t.nom} »`, avant: this.dit(t), hash: "#/montableau", colls: ["reglages"] };
      },
    },
    imprimer: {
      nom: "modèle à imprimer",
      valeur(x, v, p) {
        const opts = (typeof x.options === "function" ? x.options(p) : x.options) ?? [], s = txt(v);
        const dans = (t) => opts.find(([val, lab]) => [String(val), String(lab), `${val} (${lab})`].some((c) => c.toLowerCase() === t.toLowerCase()))?.[0];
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
        const p = S().reglages.imprimer[id], av = [], ap = []; let connus = 0;
        // v0.182 : la ligne dit chaque réglage changé avec sa valeur, avant et après (« Nombre de problèmes : 4 » → « 6 »)
        const dit = (x, v, q) => { const opts = (typeof x.options === "function" ? x.options(q) : x.options) ?? [], nom = (t) => String(opts.find(([val]) => String(val) === String(t))?.[1] ?? t);
          return x.type === "toggle" ? (v ? "oui" : "non") : Array.isArray(v) ? v.map(nom).join(", ") || "aucun" : court(nom(v ?? ""), 60) || "vide"; };
        for (const r of L) {
          const x = g.params.find((y) => y.key === r.cle || txt(y.label).toLowerCase() === txt(r.cle).toLowerCase()); if (!x) continue;
          const q = { ...Object.fromEntries(g.params.map((y) => [y.key, y.def])), ...p }, v = this.valeur(x, r.valeur, q); connus++;
          if (JSON.stringify(v) === JSON.stringify(q[x.key])) continue;
          av.push(`${x.label} : ${dit(x, q[x.key], q)}`); R.set(p, x.key, v); ap.push(`${x.label} : ${dit(x, v, q)}`);
        }
        connus || refus("Réglages inconnus pour ce modèle");
        ap.length || refus("Ces réglages sont déjà en place");
        return { lib: `À imprimer · ${g.nom}`, avant: av.join(" · "), apres: ap.join(" · "), hash: `#/imprimer/${id}`, colls: ["reglages"] };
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
  const BLOCS = ".eg-b, .dv-item, .evt-ligne, .q, .qs-chip, .item, .ox-mot, li, tr, .today-what, .fa-c, .ph, .phase, label, .field";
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
      u.set(bloc, (u.get(bloc) ?? (bloc.dataset?.q ? `§${bloc.dataset.q.split(":").slice(0, 2).join(":")}` : bloc.classList?.contains("qs-chip") ? `§${bloc.closest("[data-qdrop]")?.dataset.qdrop ?? ""}` : "")) + "¦" + k);
    }
    return u;
  }
  const capturer = () => { const m = new Map(); for (const k of unites().values()) m.set(k, (m.get(k) ?? 0) + 1); return m; };
  const demarquer = () => { for (const el of document.querySelectorAll(".ia-apercu")) el.classList.remove("ia-apercu"); };
  function marquer() {
    demarquer();
    if (!base || baseHash !== location.hash) return;
    // Mon tableau : les outils projetés ne sont pas du texte de la prof ; seul le nom du tableau en aperçu est marqué
    if (document.body.classList.contains("mt-on")) { const t = S().reglages.monTableau, n = document.querySelector("#mtNom");
      if (n && enAttente().some(([, h]) => h.tableau && h.tableau === t?.actif)) n.classList.add("ia-apercu"); return; }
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
  // blanc : essai sans rien garder ni redessiner (pour savoir ce qui échouerait, avant de montrer la proposition).
  function apercevoir(cle, ops, blanc = false, voir = null) {
    const faits = [];
    reperes = lireReperes();
    const periodes = new Set(); let tableau = null;
    const out = (Array.isArray(ops) ? ops : []).slice(0, 60).map((o, i) => {
      const R = enregistreur(), T = TYPES[o?.type], action = txt(o?.action);
      try {
        (T && typeof T[action] === "function" && ["creer", "modifier", "supprimer", "vider"].includes(action)) || refus("Ce changement n'est pas possible ici");
        const r = T[action](R, { id: txt(o.id, 200), champs: o.champs && typeof o.champs === "object" ? o.champs : {} });
        if (blanc) faits.push(R); else lignes.set(`${cle}:${i}`, { R, colls: r.colls, etat: "attente", hash: r.hash, tableau: r.tableau });
        if (Number.isInteger(r.pi)) periodes.add(r.pi);
        if (r.tableau && !blanc) tableau ??= r.tableau;
        if (r.edt && !blanc) d.voirEdt?.(r.edt);
        return { type: o.type, action, lib: r.lib, avant: court(r.avant), apres: court(r.apres), hash: r.hash, etat: "attente" };
      } catch (e) {
        R.annuler();
        return { type: txt(o?.type), action, lib: T?.nom ?? "Changement", etat: "erreur", erreur: e instanceof Error && e.message ? e.message : "Impossible" };
      }
    });
    reperes = null;
    if (blanc) { try { voir?.(); } finally { faits.reverse().forEach((R) => R.annuler()); } return out; }
    if (periodes.size || tableau) d.montrer?.({ periodes: [...periodes], tableau });
    rafraichir();
    return out;
  }
  const prendre = (cles, etat) => cles.map((k) => [k, lignes.get(k)]).filter(([, h]) => h?.etat === etat);
  // v0.240 : les changements s'empilent. Une proposition faite pendant qu'une autre attend est calculée par-dessus elle :
  // valider la seconde valide aussi la première, refuser ou annuler la première défait aussi la seconde. Sans ça, défaire
  // dans le désordre laissait les deux versions ensemble (emploi du temps en double, créneaux superposés).
  // sens -1 : lignes posées avant ; +1 : posées après. Seulement celles qui touchent les mêmes objets (enregistreur.lie).
  function avecLiees(L, sens, etats) {
    const E = [...lignes.entries()], rang = new Map(E.map(([k], i) => [k, i])), pris = new Map(L);
    for (let encore = true; encore;) {
      encore = false;
      for (const [k, h] of E) {
        if (pris.has(k) || !etats.includes(h.etat)) continue;
        if ([...pris].some(([k2, h2]) => (rang.get(k) - rang.get(k2)) * sens > 0 && h.R.lie(h2.R))) { pris.set(k, h); encore = true; }
      }
    }
    return [...pris].sort((x, y) => rang.get(x[0]) - rang.get(y[0]));
  }
  const autres = (L, T, etat) => T.filter(([k]) => !L.some(([k2]) => k2 === k)).map(([k]) => [k, etat]);
  function valider(cles) {
    const L = prendre(cles, "attente"); if (!L.length) return [];
    const T = avecLiees(L, -1, ["attente"]);
    for (const [, h] of T) h.etat = "valide";
    for (const c of new Set(T.flatMap(([, h]) => h.colls))) d.sauver(c);
    rafraichir();
    return autres(L, T, "valide");
  }
  function refuser(cles) {
    const L = prendre(cles, "attente"); if (!L.length) return [];
    const T = avecLiees(L, 1, ["attente"]);
    for (const [k, h] of [...T].reverse()) { h.R.annuler(); lignes.delete(k); }
    rafraichir();
    return autres(L, T, "refuse");
  }
  function annuler(cles) { // après validation
    const L = prendre(cles, "valide"); if (!L.length) return [];
    const T = avecLiees(L, 1, ["valide", "attente"]);
    const ext = T.filter(([k]) => !L.some(([k2]) => k2 === k)).map(([k, h]) => [k, h.etat === "valide" ? "annule" : "refuse"]);
    for (const [k, h] of [...T].reverse()) { h.R.annuler(); lignes.delete(k); }
    for (const c of new Set(T.flatMap(([, h]) => h.colls))) d.sauver(c);
    rafraichir();
    return ext;
  }
  // v0.222 : aperçu du pas à pas. fn lit les données sans les changements du message (A), puis avec, moins les lignes « hors » (B).
  // Tout est défait dans l'ordre inverse puis refait dans l'ordre : l'état en mémoire est le même après qu'avant.
  // etape : les lignes de l'étape regardée. A garde les changements des autres étapes, pour ne montrer que ceux de celle-ci.
  function vues(prefixe, hors, fn, etape = null) {
    const L = [...lignes.entries()].filter(([k]) => k.startsWith(prefixe)); if (!L.length) return null;
    const c0 = calcul; calcul = true; let A, B;
    try {
      [...L].reverse().forEach(([, h]) => h.R.annuler());
      if (etape) { L.forEach(([k, h]) => { if (!etape.includes(k) && !hors.includes(k)) h.R.refaire(); }); A = fn(); [...L].reverse().forEach(([, h]) => h.R.annuler()); } else A = fn();
      L.forEach(([k, h]) => { if (!hors.includes(k)) h.R.refaire(); }); B = fn();
      [...L].reverse().forEach(([, h]) => h.R.annuler());
    } finally { L.forEach(([, h]) => h.R.refaire()); calcul = c0; }
    return { A, B };
  }
  const refuserTout = () => refuser(enAttente().map(([k]) => k));
  const etat = (cle) => lignes.get(cle)?.etat ?? null;
  const convEnAttente = () => enAttente()[0]?.[0].split(":")[0] ?? null;
  // Après un changement de page : la surbrillance se recalcule pour la nouvelle page.
  function apresRoute() { if (!calcul && enAttente().length && baseHash !== location.hash) rafraichir(); }

  return { TYPES, vues, apercevoir, valider, refuser, annuler, refuserTout, etat, convEnAttente, propre, apresRoute, enAttente: () => enAttente().length };
}
