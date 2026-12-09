// Faux Turing pour les captures et la vidéo de l'aide : réponses écrites à partir du contexte que l'app envoie
// (créneaux, devoirs). Exemple CM1, jour fixé au mardi 8 décembre 2026 (DOC_JOUR).
const credits = (u) => ({ quota: 200, utilises: u, restant: 200 - u, illimite: false });
let n = 14;
// Identifiant d'un créneau du cahier journal, par date et heure de début
const cren = (cx, d, h) => cx.creneaux.find((c) => c.id.startsWith(d + "|") && c.debut === h);

export function repondre(b) {
  if (b.action) return { credits: credits(n) };
  const cx = b.contexte, q = (b.messages.at(-1)?.texte ?? "").toLowerCase();
  n++;
  if (q.includes("jeudi en maths")) {
    const a = cren(cx, "2026-12-10", "08:30"), m = cren(cx, "2026-12-10", "10:30");
    return { texte: `Jeudi en mathématiques :\n\n- **8 h 30, calcul mental** : ${a.contenu}.\n- **10 h 30** : ${m.contenu}.\n\nC'est la 6ᵉ semaine de la période 2 : il te reste « Problèmes multiplicatifs » à placer la semaine prochaine.`, appels: [], cout: 1, credits: credits(n) };
  }
  if (q.includes("dictée")) {
    const j = cren(cx, "2026-12-10", "08:45"), v = cren(cx, "2026-12-11", "08:45");
    return { texte: "", appels: [{ nom: "proposer_changements", args: {
      resume: "Dictée flash jeudi et vendredi",
      message: "J'ai ajouté une dictée flash de 10 minutes au début de l'étude de la langue, jeudi et vendredi, avec les verbes être, avoir, aller et faire.",
      changements: [
        { type: "journal", action: "modifier", id: j.id, contenu: "Dictée flash (10 min) : être, avoir, aller, faire au présent. Puis " + j.contenu.charAt(0).toLowerCase() + j.contenu.slice(1) },
        { type: "journal", action: "modifier", id: v.id, contenu: "Dictée flash (10 min) : phrases du jour au présent. Puis " + v.contenu.charAt(0).toLowerCase() + v.contenu.slice(1) },
      ] } }], cout: 2, credits: credits(n) };
  }
  if (q.includes("grève")) {
    const vider = ["2026-12-10", "2026-12-11"].flatMap((d) => ["08:45", "09:30", "10:30"].map((h) => cren(cx, d, h))).filter(Boolean);
    const l14 = cren(cx, "2026-12-14", "08:45"), m15 = cren(cx, "2026-12-15", "10:30");
    const devoir = cx.devoirs.find((d) => d.date === "2026-12-11");
    return { texte: "", appels: [
      { nom: "proposer_changements", args: {
        resume: "Grève jeudi et vendredi",
        message: "J'ai noté la grève dans le calendrier, vidé les séances de français et de maths de jeudi et vendredi, et prévu le rattrapage lundi et mardi. Les devoirs pour vendredi passent à lundi.",
        changements: [
          { type: "evenement", action: "creer", date: "2026-12-10", genre: "autre", titre: "Grève", note: "École fermée" },
          { type: "evenement", action: "creer", date: "2026-12-11", genre: "autre", titre: "Grève", note: "École fermée" },
          ...vider.map((c) => ({ type: "journal", action: "vider", id: c.id })),
          { type: "journal", action: "modifier", id: l14.id, contenu: "Le présent de être, avoir, aller, faire (rattrapage), puis " + l14.contenu.charAt(0).toLowerCase() + l14.contenu.slice(1) },
          { type: "journal", action: "modifier", id: m15.id, contenu: "Problèmes en deux étapes (rattrapage), puis " + m15.contenu.charAt(0).toLowerCase() + m15.contenu.slice(1) },
          ...(devoir ? [{ type: "devoir", action: "modifier", id: devoir.id, date: "2026-12-14" }] : []),
        ] } },
      { nom: "proposer_mot", args: { titre: "Grève du 10 et du 11 décembre", texte: "Chers parents,\n\nEn raison d'un mouvement de grève, la classe n'aura pas lieu le jeudi 10 et le vendredi 11 décembre.\n\nLes devoirs prévus pour vendredi sont à faire pour lundi.", signe: "Mme Martin", coupon: "lu" } },
    ], cout: 3, credits: credits(n) };
  }
  return { texte: "D'accord.", appels: [], cout: 1, credits: credits(n) };
}

