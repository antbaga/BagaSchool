// v0.167 : Assistant IA (page #/assistant et panneau « Demander à l'IA » d'une fiche de prép).
// L'app parle à la fonction Supabase « assistant » (clé Gemini côté serveur, crédits du mois). Ce module ne touche pas
// directement aux données : il reçoit de js/app.js un ctx qui sait construire le contexte et appliquer les propositions.
// Règles : rien n'est écrit sans clic (cartes Ajouter / Modifier / Ignorer) ; les prénoms des élèves sont remplacés par
// « Élève 1 », « Élève 2 »… avant l'envoi et remis dans la réponse ; conversations gardées sur l'appareil seulement,
// sauf en mode « sans historique » (fantôme) où rien n'est gardé.
import { picto } from "./pictos.js";

const CLE_CONVS = "bagaschool-ia-convs", CLE_ACCORD = "bagaschool-ia-accord", CLE_SOLDE = "bagaschool-ia-solde";
const MAX_CONVS = 40;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const lireJSON = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || "null") ?? d; } catch { return d; } };
const ecrireJSON = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* stockage plein */ } };
const ico = (c) => `<img class="ico" src="img/ico/${c}.webp" alt="" draggable="false">`;
// Crayon avec un + : nouvelle conversation.
const NOUVELLE = `<svg class="pi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/><path d="M6 2v7M2.5 5.5h7"/></svg>`;

const ERREURS = {
  session: "Connecte-toi à ton compte pour utiliser l'assistant.",
  acces: "L'assistant n'est pas encore ouvert sur ce compte.",
  credits: "Tu as utilisé tous tes crédits du mois. Ils reviennent le 1er.",
  base_non_prete: "L'assistant n'est pas encore installé sur le serveur.",
  ia_non_configuree: "L'assistant n'est pas encore relié à l'IA.",
  ia_occupee: "L'IA est très demandée en ce moment. Réessaie dans une minute.",
  ia_injoignable: "L'IA ne répond pas. Réessaie dans un moment.",
  ia_erreur: "L'IA n'a pas pu répondre. Réessaie.",
  ia_vide: "L'IA n'a rien proposé. Reformule ta demande.",
  trop_long: "La conversation est trop longue : commence-en une nouvelle.",
  trop_lourd: "Les pièces jointes sont trop lourdes. Enlèves-en une ou commence une nouvelle conversation.",
  reseau: "Pas de connexion internet.",
};

// ---------- prénoms : remplacés avant l'envoi, remis à l'arrivée ----------
// « Élève N » suit l'ordre de la liste des élèves : le même élève garde le même numéro dans toute la conversation.
export function masqueur(prenoms) {
  const liste = [];
  prenoms.forEach((p, i) => {
    const t = String(p ?? "").trim(); if (!t) return;
    const alias = `Élève ${i + 1}`;
    liste.push([t, alias]);
    const premier = t.split(/\s+/)[0];
    if (premier !== t && premier.length >= 3) liste.push([premier, alias]);
  });
  liste.sort((a, b) => b[0].length - a[0].length);
  const res = liste.map(([nom, alias]) => [new RegExp(`(?<![\\p{L}\\p{N}])${nom.normalize("NFC").replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}])`, "giu"), alias]);
  const masquer = (texte) => { let out = String(texte ?? "").normalize("NFC"); for (const [re, alias] of res) out = out.replace(re, alias); return out; };
  const noms = new Map(prenoms.map((p, i) => [String(i + 1), String(p ?? "").trim()]));
  const demasquer = (texte) => texte.replace(/[ÉE]l[èe]ve (\d+)/g, (m, n) => noms.get(n) || m);
  // v0.223 : le modèle écrit parfois ses retours à la ligne en toutes lettres (« \\n ») dans un champ de texte : on les remet en vrais retours.
  const lignes = (t) => (t.includes("\\") ? t.replace(/\\r\\n|\\n|\\r/g, "\n").replace(/\\t/g, " ").replace(/\\"/g, '"') : t);
  const profond = (v) => (typeof v === "string" ? lignes(demasquer(v)) : Array.isArray(v) ? v.map(profond) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, profond(x)])) : v);
  return { masquer, demasquer: profond };
}

// ---------- conversations (sur l'appareil) ----------
const convs = () => lireJSON(CLE_CONVS, []);
function garder(conv) {
  if (conv.fantome || !conv.messages.length) return;
  const l = convs().filter((c) => c.id !== conv.id);
  const messages = conv.messages.map((m) => (m.pieces ? { ...m, pieces: m.pieces.map(({ data, lu, lecture, ...p }) => p) } : m));
  l.unshift({ ...conv, messages, maj: Date.now() });
  ecrireJSON(CLE_CONVS, l.slice(0, MAX_CONVS));
}
const supprimerConv = (id) => ecrireJSON(CLE_CONVS, convs().filter((c) => c.id !== id));
const nouvelleConv = (fantome = false) => ({ id: uid(), titre: "", messages: [], fantome, maj: Date.now() });

// Markdown des réponses (gras, italique, code, titres, listes) : le texte est échappé d'abord, aucun HTML du modèle ne passe.
const enLigne = (t) => esc(t)
  .replace(/`([^`\n]+)`/g, "<code>$1</code>")
  .replace(/\*\*(?=\S)(.+?)\*\*|__(?=\S)(.+?)__/g, (m, a, b) => `<b>${a ?? b}</b>`)
  .replace(/(^|[^\p{L}\p{N}*])\*(?=[^\s*])([^*\n]*?[^\s*])\*(?![\p{L}\p{N}*])/gu, "$1<i>$2</i>")
  .replace(/(^|[^\p{L}\p{N}_])_(?=[^\s_])([^_\n]*?[^\s_])_(?![\p{L}\p{N}_])/gu, "$1<i>$2</i>");
export function markdown(texte) {
  const out = []; let liste = null, para = [];
  const finPara = () => { if (para.length) { out.push(`<p>${para.map(enLigne).join("<br>")}</p>`); para = []; } };
  const finListe = () => { if (liste) { out.push(`<${liste.t}>${liste.items.map((x) => `<li>${enLigne(x)}</li>`).join("")}</${liste.t}>`); liste = null; } };
  for (const brut of String(texte).replace(/\r/g, "").split("\n")) {
    const l = brut.trim();
    let m;
    if (!l) { finPara(); finListe(); continue; }
    if ((m = l.match(/^#{1,6}\s+(.*)$/))) { finPara(); finListe(); out.push(`<p class="ia-h">${enLigne(m[1].replace(/\s*#+$/, ""))}</p>`); continue; }
    if ((m = l.match(/^(?:[-*•]|\d+[.)])\s+(.*)$/))) {
      const t = /^\d/.test(l) ? "ol" : "ul";
      finPara(); if (liste && liste.t !== t) finListe();
      (liste ??= { t, items: [] }).items.push(m[1]); continue;
    }
    if (liste && /^\s{2,}/.test(brut)) { liste.items[liste.items.length - 1] += " " + l; continue; }
    finListe(); para.push(l);
  }
  finPara(); finListe();
  return out.join("");
}

const aujourdhui = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
// Résumé texte d'une réponse, pour l'historique envoyé au modèle (les cartes ne sont pas renvoyées en entier).
const ETATS = { fiche: [", ajoutée", ", ignorée"], semaine: [", ajoutés", ", ignorés"], mot: [", mis dans À imprimer", ", ignoré"], evaluation: [", créée", ", ignorée"], devoirs: [", ajoutés", ", ignorés"] };
const resumeCarte = (c) => {
  const e = c.etat === "ajoute" ? ETATS[c.type]?.[0] ?? "" : c.etat === "ignore" ? ETATS[c.type]?.[1] ?? "" : "";
  if (c.type === "fiche") return `[Proposition : fiche « ${c.args.titre || "sans titre"} »${e}]`;
  if (c.type === "mot") return `[Proposition : mot aux familles « ${c.args.titre || ""} »${c.args.ton ? `, ton ${c.args.ton}` : ""}${c.args.ent ? ", avec message ENT" : ""}${e}]\n${String(c.args.texte || "").slice(0, 600)}`;
  if (c.type === "evaluation") return `[Proposition : évaluation « ${c.args.titre || ""} » (${(c.args.items ?? []).length} compétences${c.docs ? `, avec sujet${c.docs.corrige ? " et corrigé" : ""}` : ""})${e}]${c.args.sujet ? "\n" + String(c.args.sujet).slice(0, 1500) : ""}`;
  if (c.type === "ouvrir") return `[Proposition : ouvrir ${c.nom}${c.resume ? `, réglé : ${c.resume}` : ""}]`;
  if (c.type === "periode") return `[Point de la période ${c.p.periode} affiché : ${c.p.L.map((x) => `${x.d} ${x.f}/${x.n}`).join(", ")}]`;
  if (c.type === "rangement") return `[Proposition : ranger ${c.plan?.n ?? 0} documents dans ${(c.plan?.dossiers ?? []).map((x) => `« ${x.nom} »`).join(", ")}${c.etat === "ajoute" ? " (fait)" : ""}]`;
  if (c.type === "document") return `[Document proposé : « ${c.doc?.titre || c.args?.titre || ""} »${c.etat === "ajoute" ? ", rangé dans Mes documents" : ""}]\n${String(c.args?.contenu || "").slice(0, 1500)}`;
  if (c.type === "impression") return `[Fiche à imprimer proposée : modèle ${c.args.modele} (${c.nom})${c.args.titre ? `, ${c.args.titre}` : ""}, réglages ${JSON.stringify(c.args.reglages).slice(0, 500)}]`;
  if (c.type === "changements") return `[Changements proposés sur la page${c.titre ? ` : ${c.titre}` : ""}]\n${(c.lignes ?? []).filter((l) => l.etat !== "remplace").map((l) => `- ${VERBES[l.action] ?? l.action} ${l.lib}${l.apres ? ` : ${l.apres}` : ""} (${l.etat === "valide" ? "validé" : l.etat === "refuse" ? "refusé par la prof" : l.etat === "annule" ? "annulé" : l.etat === "erreur" ? `impossible : ${l.erreur}` : "en attente de validation"})`).join("\n").slice(0, 1500)}`;
  if (c.type === "devoirs") return `[Proposition : ${(c.args.devoirs ?? []).length} devoir(s)${e}]\n${(c.args.devoirs ?? []).map((d) => `${d.date} ${d.discipline || ""} : ${d.texte}`).join("\n").slice(0, 600)}`;
  return `[Proposition : ${c.args.seances?.length ?? 0} créneau(x) du cahier journal${e}]`;
};
const VERBES = { creer: "Ajout", modifier: "Modification", supprimer: "Suppression", vider: "Vidé" };
// Les outils de l'IA deviennent, quand ils touchent quelque chose qui existe ou la page affichée, des changements
// { type, action, id, champs } appliqués en aperçu sur la page (js/ia-actions.js). Sinon (null) : une carte à ajouter.
const EVTS_IA = ["sortie", "photos", "spectacle", "conseil", "parents", "intervenant", "autre"], DEVOIRS_IA = ["faire", "apprendre", "lire", "apporter", "signer"];
function versChangements(a, pg) {
  const g = a.args ?? {};
  // v0.181 : les champs arrivent à plat dans le changement (ou dans « champs », ancienne forme)
  if (a.nom === "proposer_changements") return (Array.isArray(g.changements) ? g.changements : []).filter((x) => x && x.type && x.action).map(({ type, action, id, champs, genre, etape, ...reste }) => {
    // « genre » = le champ type d'un devoir ou d'un événement ; un genre mis à la place du type d'élément est remis à sa place
    const evt = EVTS_IA.includes(type), dev = DEVOIRS_IA.includes(type), g2 = genre ?? (evt || dev ? type : undefined);
    return { type: evt ? "evenement" : dev ? "devoir" : type, action, id: id ?? (type === "imprimer" ? pg.modele : undefined), ...(typeof etape === "string" && etape.trim() ? { etape: etape.trim().slice(0, 40) } : {}), champs: { ...reste, ...(g2 ? { type: g2 } : {}), ...(champs && typeof champs === "object" ? champs : {}) } };
  });
  if (a.nom === "proposer_semaine") return (g.seances ?? []).filter((x) => x?.creneau && x.contenu).map((x) => ({ type: "journal", action: "modifier", id: x.creneau, champs: { contenu: x.contenu, objectif: x.objectif } }));
  if (a.nom === "proposer_devoirs") return (g.devoirs ?? []).filter((x) => x?.texte).map((x) => ({ type: "devoir", action: "creer", champs: x }));
  if (a.nom === "proposer_fiche" && pg.fiche) return [{ type: "fiche", action: "modifier", id: pg.fiche, champs: g }];
  if (a.nom === "proposer_evaluation" && pg.evaluation) return [{ type: "evaluation", action: "modifier", id: pg.evaluation, champs: g }];
  if (a.nom === "proposer_mot" && pg.modele === "mot-parents") {
    return [{ type: "imprimer", action: "modifier", id: "mot-parents", champs: { reglages: reglagesMot(g) } }];
  }
  return null;
}
const TONS = [["simple", "Simple"], ["chaleureux", "Chaleureux"], ["formel", "Formel"]];
const TYPE_OUTIL = { proposer_fiche: "fiche", proposer_semaine: "semaine", proposer_mot: "mot", proposer_evaluation: "evaluation", proposer_devoirs: "devoirs" };
const IGNORE = { document: "Document ignoré", fiche: "Fiche ignorée", semaine: "Créneaux ignorés", mot: "Mot ignoré", evaluation: "Évaluation ignorée", devoirs: "Devoirs ignorés" };
// (les cartes « devoirs » et « semaine » d'avant la v0.176 restent lisibles dans l'historique)
const COUPON = { autorisation: "Autorisation", presence: "Présence", question: "Oui ou non", lu: "Lu et pris connaissance", libre: "Réponse libre" };
// Le mot aux familles de l'assistant, en réglages du modèle « À imprimer › Mot aux familles »
function reglagesMot(g) {
  const coupon = COUPON[g.coupon] ? g.coupon : "";
  return [["titre", g.titre], ["texte", g.texte], ["signe", g.signe], ["avecCoupon", coupon ? "oui" : "non"], ...(coupon ? [["coupon", coupon], ["objet", g.objet], ["avant", g.avant]] : [])]
    .filter(([, v]) => v != null && v !== "").map(([cle, valeur]) => ({ cle, valeur }));
}

// ---------- v0.184 : pas à pas ----------
// Une réponse qui touche plusieurs choses (calendrier, cahier journal, rattrapage, un mot…) est rangée en étapes :
// une carte « plan » dans la conversation, puis une grande fenêtre qui montre une étape à la fois.
// Étape = { g (genre), lignes: [[carte, ligne]…] } pour des changements, ou { g, carte } pour un document.
// [nom court, titre de l'étape, phrase d'explication]
const ETAPES = {
  calendrier: ["Calendrier", "Le calendrier", "J'ajoute ces dates au calendrier de la classe. Elles apparaîtront sur l'accueil et dans le cahier journal."],
  retirer: ["Cahier journal", "Le cahier journal", "Ces séances n'auront pas lieu : je les retire du cahier journal."],
  journal: ["Cahier journal", "Le cahier journal", "Voici ce que je change dans le cahier journal."],
  decaler: ["Séances décalées", "Les séances décalées", "Ces séances n'ont pas lieu ce jour-là : chacune passe au prochain cours de la même matière, et les suivantes glissent d'un cours. Rien n'est perdu."],
  rattrapage: ["Rattrapage", "Le rattrapage", "Ce qui était prévu ces jours-là est replacé dans des créneaux de la même matière, les jours de classe suivants."],
  edt: ["Emploi du temps", "L'emploi du temps", "Voici ce que je change dans l'emploi du temps."],
  programmation: ["Programmation", "La programmation", "Voici ce que je change dans la programmation."],
  devoir: ["Devoirs", "Les devoirs", "Voici ce que je change dans les devoirs."],
  tableau: ["Mon tableau", "Mon tableau", "Voici les tableaux que je prépare."],
  classe: ["Ma classe", "Ta classe", "Voici ce que je règle dans le profil de ta classe."],
  preference: ["Mes préférences", "Tes préférences", "Voici ce que je règle dans tes préférences."],
  remplacement: ["Mes remplacements", "Tes remplacements", "Voici ce que je note dans tes remplacements."],
  appel: ["Appel", "L'appel", "Voici ce que je note dans l'appel."],
  comportement: ["Comportement", "Le comportement", "Voici ce que je note dans le comportement."],
  eleve: ["Élèves", "Les élèves", "Voici les élèves que j'ajoute à ta classe."],
  fiche: ["Fiche de prép", "La fiche de prép", "Une fiche de préparation, à relire."],
  evaluation: ["Évaluation", "L'évaluation", "Une évaluation, à relire."],
  imprimer: ["À imprimer", "Les réglages à imprimer", "Voici les réglages que je change."],
  mot: ["Mot aux parents", "Le mot aux parents", "Un mot pour les familles, une copie par élève. Tu peux le modifier ici avant de valider."],
  impression: ["Fiche à imprimer", "La fiche à imprimer", "Une fiche prête à imprimer. Ajuste-la si besoin."],
  document: ["Document", "Le document", "Un document prêt à imprimer. Ajuste-le si besoin ; en validant, il est rangé dans Mes documents."],
  autre: ["Autres changements", "Les autres changements", "Voici ce que je change."],
};
const ORDRE_ETAPES = ["classe", "preference", "remplacement", "eleve", "appel", "comportement", "calendrier", "decaler", "retirer", "journal", "rattrapage", "edt", "programmation", "devoir", "tableau", "fiche", "evaluation", "imprimer", "autre"];
const jourDe = (id) => String(id ?? "").split("|")[0];
// v0.244 : depuis = première carte prise en compte (étape refaite à la demande de la prof), toujours = même avec une seule étape.
export function planDe(cartes, depuis = 0, toujours = false) {
  const vides = new Set(), G = new Map();
  const bon = (c, i) => c.lignes?.[i] && c.lignes[i].etat !== "erreur";
  cartes.forEach((c, ci) => { if (ci >= depuis && c.type === "changements") c.ops.forEach((o, i) => { if (bon(c, i) && o.type === "journal" && (o.action === "vider" || o.action === "supprimer")) vides.add(jourDe(o.id)); }); });
  const genre = (o) => (o.type === "evenement" ? "calendrier" : o.type === "journal" && /report/i.test(String(o.champs?.statut ?? "")) ? "decaler" : o.type === "journal" ? (!vides.size ? "journal" : vides.has(jourDe(o.id)) ? "retirer" : "rattrapage")
    : o.type === "notion" || o.type === "seance" ? "programmation" : o.type === "emploi" ? "edt" : o.type === "programmation" ? "programmation" : ORDRE_ETAPES.includes(o.type) ? o.type : "autre");
  // v0.195 : plusieurs tâches demandées. Turing nomme la tâche de chaque changement (« etape ») : une étape par tâche.
  // Sans nom, les changements sont rangés par sorte ; plusieurs objets créés (tableaux, fiches, évaluations) font une étape chacun.
  const noms = new Set(cartes.flatMap((c, ci) => (ci >= depuis && c.type === "changements" ? c.ops.filter((o, i) => bon(c, i) && o.etape).map((o) => o.etape.toLowerCase()) : [])));
  const T = new Map(); // tâche nommée -> étape
  cartes.forEach((c, ci) => { if (ci >= depuis && c.type === "changements") c.ops.forEach((o, i) => { if (!bon(c, i)) return; const g = genre(o);
    if (noms.size > 1 && o.etape) { const k = o.etape.toLowerCase(); if (!T.has(k)) T.set(k, { g, nom: o.etape, lignes: [] }); T.get(k).lignes.push([ci, i]); return; }
    if (!G.has(g)) G.set(g, []); G.get(g).push([ci, i]); }); });
  const OBJETS = ["tableau", "fiche", "evaluation"];
  const parSorte = ORDRE_ETAPES.filter((g) => G.has(g)).flatMap((g) => {
    const L = G.get(g), creations = L.filter(([ci, i]) => cartes[ci].ops[i].action === "creer");
    if (!OBJETS.includes(g) || creations.length < 2 || creations.length !== L.length) return [{ g, lignes: L }];
    return L.map(([ci, i]) => ({ g, nom: String(cartes[ci].lignes[i].lib || ETAPES[g][0]).slice(0, 40), lignes: [[ci, i]] }));
  });
  const etapes = [...T.values(), ...parSorte];
  cartes.forEach((c, ci) => { if (ci >= depuis && ["mot", "impression", "document", "fiche", "evaluation"].includes(c.type)) etapes.push({ g: c.type, carte: ci }); });
  if (toujours) return etapes.length ? { etapes } : null;
  // Le pas à pas commence dès deux étapes (Kiara, 2026-12-09 : « pas hésiter »).
  if (etapes.length < 2) return null;
  const titre = cartes.find((c) => c.type === "changements" && c.titre)?.titre || cartes.find((c) => c.type === "mot" && c.args?.titre)?.args.titre || "Plusieurs choses à relire";
  const impossibles = cartes.reduce((n, c) => n + (c.type === "changements" ? c.lignes.filter((l) => l.etat === "erreur").length : 0), 0);
  return { titre: String(titre).slice(0, 80), etapes, ...(impossibles ? { impossibles } : {}) };
}
// v0.202 : une prof qui écrit ses journées dans l'emploi du temps détaillé (préférence) ne lit pas « cahier journal ».
let journeesEdt = false;
const ETAPES_EDT = {
  retirer: ["Mes journées", "Tes journées", "Ces séances n'auront pas lieu : je les retire de ton emploi du temps."],
  journal: ["Mes journées", "Tes journées", "Voici ce que je change dans ton emploi du temps de ces jours-là."],
};
const defEtape = (g) => (journeesEdt && ETAPES_EDT[g]) || ETAPES[g];
const nomEtape = (et) => et.nom || defEtape(et.g)?.[0] || et.g;
const normTitre = (t) => String(t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const pluriel = (n, un, des) => `${n} ${n > 1 ? des : un}`;
const isoPlus = (d, n) => { const x = new Date(d + "T12:00"); x.setDate(x.getDate() + n); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; };
const lundiDe = (d) => isoPlus(d, -((new Date(d + "T12:00").getDay() + 6) % 7));

// v0.216 : photo lue sur l'appareil : son texte part, pas l'image (sauf si la prof choisit d'envoyer la photo)
const texteSeul = (p) => !!p.texte && !p.image;
const texteTour = (m) => (m.role === "user"
  ? [m.texte, ...(m.pieces ?? []).filter(texteSeul).map((p) => `[Texte lu par l'app sur la photo « ${p.nom} » (lecture automatique, des erreurs sont possibles) :\n${p.texte}]`), ...(m.pieces ?? []).filter((p) => !p.data && !texteSeul(p)).map((p) => `[Pièce jointe « ${p.nom} », plus disponible]`)].filter(Boolean).join("\n")
  : [m.texte, ...(m.cartes ?? []).filter((c) => !c.remplace).map(resumeCarte), ...(m.revisions ?? []).map((r) => `[La prof a fait refaire l'étape ${r.etape} : « ${r.demande} ». Réponse : ${r.texte || "étape refaite"}]`)].filter(Boolean).join("\n"));

// ---------- pièces jointes : photos (réduites à 1600 px, JPEG) et PDF (5 Mo au plus) ----------
const MAX_PIECES = 4, MAX_PDF = 5 * 1024 * 1024, MAX_ENVOI = 8_500_000; // caractères base64 envoyés au total
const TYPES_IMG = /^image\/(jpeg|png|webp|gif|heic|heif)$/i;
const enBase64 = (file) => new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1]); r.onerror = () => ko(r.error); r.readAsDataURL(file); });
async function reduireImage(file, cote, qualite) {
  const img = await createImageBitmap(file);
  const k = Math.min(1, cote / Math.max(img.width, img.height));
  const c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
  img.close?.();
  return c.toDataURL("image/jpeg", qualite);
}
export async function preparerPiece(file) {
  if (file.type === "application/pdf" || /\.pdf$/i.test(file.name)) {
    if (file.size > MAX_PDF) throw new Error("Ce PDF dépasse 5 Mo. Envoie seulement les pages utiles, ou prends-les en photo.");
    return { nom: file.name, type: "application/pdf", data: await enBase64(file) };
  }
  if (!TYPES_IMG.test(file.type) && !/\.(jpe?g|png|webp|heic|heif)$/i.test(file.name)) throw new Error("Joins une photo ou un PDF.");
  try {
    const grande = await reduireImage(file, 1600, 0.85), vignette = await reduireImage(file, 160, 0.7);
    return { nom: file.name || "Photo", type: "image/jpeg", data: grande.split(",")[1], vignette };
  } catch { throw new Error("Cette image ne s'ouvre pas ici. Essaie en JPEG ou en PNG."); }
}
const piecesHTML = (L, retirer) => L.map((p, i) => `<span class="ia-pj-i">${p.vignette ? `<img src="${p.vignette}" alt="">` : `<span class="ia-pj-doc">${picto(p.type === "application/pdf" ? "file-text" : "image")}</span>`}<span class="ia-pj-n">${esc(p.nom)}${p.lecture === "cours" ? `<small>Lecture sur l'appareil…</small>` : p.texte ? `<small>${p.image ? "Photo envoyée" : `Texte lu · ${p.mots} mots`}</small>` : ""}</span>${retirer && p.texte ? `<button type="button" class="ghost" data-pj-image="${i}" aria-pressed="${!!p.image}" title="${p.image ? "Envoyer seulement le texte lu" : "Envoyer la photo elle-même"}" aria-label="${p.image ? "Envoyer seulement le texte lu" : "Envoyer la photo elle-même"}">${picto(p.image ? "scan-text" : "image")}</button>` : ""}${retirer ? `<button type="button" class="ghost" data-retirer="${i}" title="Retirer" aria-label="Retirer ${esc(p.nom)}">${picto("x")}</button>` : ""}</span>`).join("");

// Date courte : « 11:20 », « lun. », « 28 nov. »
function quand(t) {
  const d = new Date(t), now = new Date();
  if (d.toDateString() === now.toDateString()) return d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  if (now - d < 6 * 864e5) return d.toLocaleDateString("fr-FR", { weekday: "short" });
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}
const groupeDate = (t) => { const d = new Date(t), now = new Date(); return d.toDateString() === now.toDateString() ? "Aujourd'hui" : now - d < 7 * 864e5 ? "Cette semaine" : "Plus ancien"; };

// ---------- l'interface ----------
// ctx : voir js/app.js (ctxAssistant). opts : { el, panneau (true dans un panneau), fiche (id), fermer,
//   page (v0.175, bulle) : () => { fiche, evaluation, nom, rapides } selon la page affichée, relu à chaque dessin et envoi }
// v0.217 : dictée vocale (Turing en pleine page). La reconnaissance est celle du navigateur ; absente (Firefox), pas de bouton.
const Dictee = () => window.SpeechRecognition || window.webkitSpeechRecognition;
const CLE_DICTEE = "bagaschool-ia-dictee-ok";
export function monterAssistant(ctx, opts) {
  const { el } = opts;
  // v0.248 : ce qui s'enregistre après un geste ici vient de Turing (retour en arrière : « Tout défaire »)
  el.classList.add("ia-racine");
  el.addEventListener("pointerdown", () => ctx.origine?.(conv), true);
  const page = () => opts.page?.() ?? { fiche: opts.fiche };
  let conv = (opts.conv && convs().find((c) => c.id === opts.conv)) || nouvelleConv();
  if (opts.conv && conv.id !== opts.conv) ctx.refuserTout?.(); // aperçu d'une conversation qui n'existe plus
  let enCours = false, suivi = [], arret = null, pop = null, erreur = "", pieces = [], erreurPJ = "", stats = null, dictee = null, infoMic = false, erreurMic = "";
  let solde = lireJSON(CLE_SOLDE, null);
  const annulations = new Map(); // carte -> fonction d'annulation (en mémoire seulement)
  // v0.194 (admin) : pour copier une conversation et signaler un bug. Par réponse : page, durée, contexte envoyé, appels reçus.
  const traces = new Map(); let echec = null, copie = "", signale = "", noteSignal = ""; // signale : "" | confirmer | envoi | ok | ko

  const rapides = () => page().rapides ?? (page().fiche
    ? ["Rédiger le déroulement", "Proposer une trace écrite", "Adapter pour un groupe de besoin", "Ajouter des critères de réussite"]
    : ["Préparer ma semaine", "Rédiger une fiche", "Créer une évaluation", "Idées de rituels", "Un mot aux parents"]);

  const sansLimite = () => !!(solde?.illimite || (solde && solde.restant == null));
  const creditsHTML = () => !solde ? "" : `<button class="ia-credits ${pop === "credits" ? "on" : ""}" data-act="credits" aria-expanded="${pop === "credits"}" title="Mon utilisation de Turing">${picto("coins")} ${sansLimite() ? "Sans limite" : `${solde.restant}<span class="jauge" style="--v:${Math.round(100 * solde.restant / Math.max(1, solde.quota))}%"><i></i></span>`}</button>`;
  const titreConv = () => conv.titre || (conv.fantome ? "Sans historique" : "Nouvelle conversation");

  function carteHTML(c, mi, ci) {
    const k = `${mi}:${ci}`, fait = c.etat === "ajoute", ignore = c.etat === "ignore";
    if (ignore) return `<div class="ia-carte ia-ignoree"><span>${IGNORE[c.type] ?? "Proposition ignorée"}</span><button class="link" data-k="${k}" data-act="retablir">Afficher</button></div>`;
    const actions = (oui, modif) => fait
      ? `<div class="ia-c-a"><span class="ia-ok">${picto("circle-check")} ${esc(c.fait || "Ajouté")}</span><span class="sp"></span>${c.voir ? `<button class="ghost small" data-k="${k}" data-act="voir">${esc(c.voir)}</button>` : ""}${annulations.has(c) ? `<button class="link" data-k="${k}" data-act="annuler">Annuler</button>` : ""}</div>`
      : `<div class="ia-c-a"><span class="colle"><button class="primary small" data-k="${k}" data-act="ajouter">${picto("plus")} ${oui}</button><button class="ghost small" data-k="${k}" data-act="modifier">${modif}</button></span><span class="sp"></span><button class="link" data-k="${k}" data-act="ignorer">Ignorer</button></div>`;
    // v0.234 : point de fin de période (calculé par l'app) : une barre par discipline, sans bouton.
    if (c.type === "periode") {
      const tot = c.p.L.reduce((n, x) => n + x.n - x.f, 0);
      return `<div class="ia-carte ia-per"><div class="ia-c-h"><span class="ia-chg-ic">${picto("flag")}</span> <span>Période ${c.p.periode} · ce qui n'a pas été vu</span><span class="sp"></span><small>${c.p.jours} jour${c.p.jours > 1 ? "s" : ""} de classe</small></div>
        <div class="ia-per-l">${c.p.L.map((x) => { const r = x.n - x.f, pc = x.n ? Math.round((100 * x.f) / x.n) : 100; return `<div class="ia-per-r"><span class="ia-per-d">${esc(x.d)}</span><span class="ia-per-b"><i class="${r ? (pc < 80 ? "o" : "") : "v"}" style="width:${pc}%"></i></span><small>${r ? `${r} reste${r > 1 ? "nt" : ""}${x.prevus ? `, ${x.prevus} prévu${x.prevus > 1 ? "s" : ""}` : ""}` : "tout est vu"}</small></div>`; }).join("")}</div>
        ${tot ? "" : `<p class="ia-note">${picto("circle-check")} Tous les objectifs de la période sont faits.</p>`}</div>`;
    }
    // v0.232 : rangement de Mes documents proposé par Turing (dossiers créés au besoin, documents déplacés à la validation)
    if (c.type === "rangement") {
      const P = c.plan?.dossiers ?? [];
      return `<div class="ia-carte ia-rang ${fait ? "fait" : ""}">
        <div class="ia-c-h"><span class="ia-chg-ic">${picto("folder")}</span> <span>Rangement de Mes documents</span><span class="sp"></span><small>${c.plan?.n ?? 0} document${(c.plan?.n ?? 0) > 1 ? "s" : ""}</small></div>
        <div class="ia-rang-l">${P.map((x) => `<details ${P.length <= 3 ? "open" : ""}><summary>${picto("folder")}<b>${esc(x.nom)}</b>${x.neuf ? `<em>nouveau</em>` : ""}<small>${x.docs.length}</small></summary><ul>${x.docs.map((f) => `<li>${esc(f.nom)}${f.avant ? `<small> · était dans ${esc(f.avant)}</small>` : ""}</li>`).join("")}</ul></details>`).join("")}</div>
        ${fait ? "" : `<p class="ia-note">${picto("info")} Rien ne bouge tant que tu n'as pas validé. Les fichiers eux-mêmes ne sont pas envoyés à Turing, seulement leurs noms.</p>`}
        ${fait ? `<div class="ia-c-a"><span class="ia-ok">${picto("circle-check")} ${esc(c.fait || "Rangé")}</span><span class="sp"></span>${annulations.has(c) ? `<button class="link" data-k="${k}" data-act="annuler">Annuler</button>` : ""}</div>`
          : `<div class="ia-c-a"><span class="colle"><button class="primary small" data-k="${k}" data-act="ajouter">${picto("check")} Ranger</button><button class="ghost small" data-k="${k}" data-act="ignorer">Ignorer</button></span></div>`}
      </div>`;
    }
    if (c.type === "impression") {
      const m = ctx.modeleRegle?.(c.args.modele, c.args.reglages);
      if (!m) return `<div class="ia-carte"><span class="ia-chg-rien">Ce modèle n'existe plus.</span></div>`;
      return `<div class="ia-carte ia-imp">
        <div class="ia-c-h"><span class="ia-chg-ic">${picto("printer")}</span> <span>${esc(m.nom)}${c.args.titre ? `<small class="ia-imp-t">${esc(c.args.titre)}</small>` : ""}</span></div>
        <div class="ia-imp-ap no-ia" data-imp="${k}" data-seed="${c.seed}"><span class="ia-imp-att">Aperçu…</span></div>
        ${m.lignes.length ? `<p class="ia-imp-r">${m.lignes.slice(0, 8).map((l) => `<span><i>${esc(l.label)}</i> ${esc(String(l.valeur).length > 60 ? String(l.valeur).slice(0, 58) + "…" : l.valeur)}</span>`).join("")}</p>` : ""}
        <div class="ia-c-a"><span class="colle"><button class="primary small ico-tel" data-k="${k}" data-act="imp-print" title="Imprimer">${picto("printer")} Imprimer</button><button class="ghost small ico-tel" data-k="${k}" data-act="imp-regler" title="Changer les réglages et voir l'aperçu, sans quitter la conversation">${picto("sliders-horizontal")} Ajuster</button>${m.aCorrige ? `<button class="ghost small${c.corrige ? " on" : ""}" data-k="${k}" data-act="imp-corrige" aria-pressed="${!!c.corrige}" title="${c.corrige ? "Revenir à la fiche élève" : "Voir et imprimer le corrigé"}">${picto("circle-check")} Corrigé</button>` : ""}${m.aleatoire ? `<button class="ghost small" data-k="${k}" data-act="imp-serie" title="Nouvelle série" aria-label="Nouvelle série">${picto("shuffle")}</button>` : ""}</span></div>
      </div>`;
    }
    // v0.196 : document de texte (éditeur de documents) : aperçu de la première page, Imprimer, Ajuster, Mes documents
    if (c.type === "document") {
      const d = c.doc ?? {};
      const fin = fait
        ? `<span class="ia-ok">${picto("circle-check")} ${esc(c.fait || "Dans Mes documents")}</span><span class="sp"></span><button class="ghost small" data-k="${k}" data-act="doc-ouvrir">Ouvrir</button>${annulations.has(c) ? `<button class="link" data-k="${k}" data-act="annuler">Annuler</button>` : ""}`
        : `<span class="sp"></span><button class="link" data-k="${k}" data-act="ignorer">Ignorer</button>`;
      return `<div class="ia-carte ia-imp ia-doc ${fait ? "fait" : ""}">
        <div class="ia-c-h"><span class="ia-chg-ic">${picto("file-pen")}</span> <span>Document<small class="ia-imp-t">${esc(d.titre || "")}</small></span></div>
        <div class="ia-imp-ap no-ia" data-docap="${k}"><span class="ia-imp-att">Aperçu…</span></div>
        <div class="ia-c-a"><span class="colle"><button class="primary small ico-tel" data-k="${k}" data-act="doc-print" title="Imprimer ou enregistrer en PDF">${picto("printer")} Imprimer</button><button class="ghost small ico-tel" data-k="${k}" data-act="doc-ajuster" title="Modifier le texte et la mise en page dans l'éditeur, sans quitter la conversation">${picto("sliders-horizontal")} Ajuster</button>${fait ? "" : `<button class="ghost small ico-tel" data-k="${k}" data-act="ajouter" title="Ranger ce document dans Mes documents">${picto("folder-input")} Mes documents</button>`}</span>${fin}</div>
      </div>`;
    }
    if (c.type === "ouvrir") return `<div class="ia-carte ia-ouvrir"><span class="ia-chg-ic">${picto("arrow-up-right")}</span><span class="t">${esc(c.nom)}${c.resume ? `<small><b>${esc(c.resume)}</b></small>` : ""}${c.args.raison ? `<small>${esc(c.args.raison)}</small>` : ""}</span><button class="primary small" data-k="${k}" data-act="ouvrir">${c.reglages ? `${picto("play")} Lancer` : "Ouvrir"}</button></div>`;
    if (c.type === "changements") {
      const L = c.lignes ?? [], vu = L.map((l, i) => ({ ...l, i, vif: ctx.etatApercu(`${conv.id}:${k}:${i}`) }));
      const attente = vu.filter((l) => l.etat === "attente" && l.vif === "attente"), perdus = vu.filter((l) => l.etat === "attente" && !l.vif);
      const valides = vu.filter((l) => l.etat === "valide"), defaisables = valides.filter((l) => l.vif === "valide");
      const ailleurs = attente.find((l) => l.hash && l.hash !== location.hash) ?? (attente.length ? null : valides.find((l) => l.hash && l.hash !== location.hash));
      const V = c.verif && c.verif.ok ? c.verif : null, aCorriger = !!V?.reste.length && k === `${conv.messages.length - 1}:${k.split(":")[1]}`;
      const ligne = (l) => {
        const cl = l.etat === "erreur" ? "err" : l.etat === "refuse" || l.etat === "annule" ? "non" : l.etat === "valide" ? "ok" : l.vif ? "vif" : "perdu";
        const fin = l.etat === "erreur" ? `<small>${esc(l.erreur || "Impossible")}</small>` : l.etat === "refuse" ? `<small>Refusé</small>` : l.etat === "annule" ? `<small>Annulé</small>`
          : l.etat === "valide" ? (l.hash ? `<button class="ghost small ia-chg-aller" data-k="${k}" data-l="${l.i}" data-act="chg-aller" title="Voir ce changement sur sa page" aria-label="Voir ce changement sur sa page">${picto("arrow-up-right")}</button>` : `<span class="ia-ok">${picto("check")}</span>`)
          : l.vif ? `<span class="colle"><button class="ghost small" data-k="${k}" data-l="${l.i}" data-act="chg-ok" title="Valider ce changement" aria-label="Valider ce changement">${picto("check")}</button><button class="ghost small" data-k="${k}" data-l="${l.i}" data-act="chg-non" title="Refuser ce changement" aria-label="Refuser ce changement">${picto("x")}</button></span>` : `<small>Non appliqué</small>`;
        return `<div class="ia-chg-x ${cl}"><span class="g g-${esc(l.action)}" title="${esc(VERBES[l.action] ?? "")}">${picto(l.action === "creer" ? "plus" : l.action === "modifier" ? "pencil" : "trash-2")}</span>
          <span class="t"><b>${esc(l.lib || "")}</b>${l.avant && l.action !== "creer" ? `<del>${esc(l.avant)}</del>` : ""}${l.apres ? `<span>${esc(l.apres)}</span>` : ""}</span>${fin}</div>`;
      };
      // v0.229 : sur téléphone, la page est cachée par la fenêtre : la carte montre en petit la grille après les changements
      let mini = "";
      if (attente.length && window.innerWidth < 760 && c.ops && ctx.vuesEtape) { try { const v = ctx.vuesEtape(attente.map((l) => c.ops[l.i]), `${conv.id}:${k.split(":")[0]}:`, [], attente.map((l) => `${conv.id}:${k}:${l.i}`));
        if (v && /ia-vue-edt/.test(v.apres)) mini = `<div class="ia-chg-mini no-ia" role="img" aria-label="Aperçu de l'emploi du temps après les changements">${v.apres}</div>`; } catch { mini = ""; } }
      return `<div class="ia-carte ia-chg ${attente.length ? "ia-vivant" : valides.length ? "fait" : ""}">
        <div class="ia-c-h"><span class="ia-chg-ic">${picto("sparkles")}</span> <span>${attente.length ? "Aperçu sur la page" : "Changements"}${c.titre ? ` · ${esc(c.titre)}` : ""}</span><span class="sp"></span><small>${L.length} changement${L.length > 1 ? "s" : ""}</small></div>
        ${mini}<div class="ia-chg-l">${vu.map(ligne).join("")}</div>
        ${V ? `<div class="ia-verif">${V.lu.length ? `<div class="lu">${picto("check")}<span><b>Lu</b> ${esc(V.lu.join(", "))}</span></div>` : ""}${V.corrige ? `<div class="lu">${picto("check")}<span><b>Corrigé</b> ${V.corrige} point${V.corrige > 1 ? "s" : ""} avant de te montrer</span></div>` : ""}<div>${picto("check")}<span><b>Vérifié</b> ${esc(V.ok.join(", "))}</span></div>${V.reste.map((x) => `<div class="att">${picto("triangle-alert")}<span><b>${esc(x.t)}</b> ${esc(x.d)}</span></div>`).join("")}</div>` : ""}
        ${attente.length ? `<p class="ia-note ia-note-val">${picto("info")} Rien n'est enregistré tant que tu n'as pas validé.</p>` : ""}
        ${c.recus?.length ? `<p class="ia-note">${picto("lock")} Turing a reçu « ${esc(c.recus.join(", "))} ». Les prénoms sont remis ici, sur ton appareil.</p>` : ""}
        <div class="ia-c-a">${attente.length ? `<span class="colle"><button class="primary small" data-k="${k}" data-act="chg-ok">${picto("check")} Valider${attente.length > 1 ? " tout" : ""}</button>${aCorriger ? `<button class="ghost small" data-k="${k}" data-act="chg-corriger" title="Demander à Turing de régler aussi ce qui reste">Corriger</button>` : ""}<button class="ghost small" data-k="${k}" data-act="chg-non">Refuser</button></span>`
          : perdus.length ? `<button class="ghost small" data-k="${k}" data-act="chg-revoir">${picto("sparkles")} Revoir l'aperçu</button>`
          : valides.length ? `<span class="ia-ok">${picto("circle-check")} ${valides.length > 1 ? `${valides.length} changements validés` : "Changement validé"}</span>` : `<span class="ia-chg-rien">Aucun changement appliqué</span>`}
          <span class="sp"></span>${ailleurs ? `<button class="ghost small" data-k="${k}" data-act="chg-voir">Voir sur la page</button>` : ""}${!attente.length && defaisables.length ? `<button class="link" data-k="${k}" data-act="chg-annuler">Annuler</button>` : ""}</div>
      </div>`;
    }
    if (c.type === "fiche") {
      const a = c.args, ph = Array.isArray(a.phases) ? a.phases : [];
      const sur = c.fiche ? "Mettre dans la fiche" : "Créer la fiche";
      const det = [a.numSeance && `Séance ${a.numSeance}`, a.duree].filter(Boolean).join(" · ");
      // v0.228 : fiche lisible sur téléphone. Ce qui la relie au programme d'abord (vérifié par l'app), une barre du temps,
      // puis une ligne par phase qui s'ouvre au toucher (ouvertes d'office sur grand écran).
      const F = (!c.fiche && ctx.infoFiche?.(a, c.ref)) || null, large = window.innerWidth >= 760, tot = F?.total || 0;
      const liens = F ? [F.prevu && ["check", "Prévu", F.prevu], F.creneau && !F.pris && ["check", c.ref ? "Placée" : "Sera placée", F.creneau], F.competences.length && ["check", F.competences.length > 1 ? "Objectifs du programme" : "Objectif du programme", F.competences.join(" ; ")],
        ...F.att.map((x) => ["triangle-alert", "", x])].filter(Boolean) : [];
      return `<div class="ia-carte ia-fp ${fait ? "fait" : ""}">
        <div class="ia-c-h">${ico("fiches")} <span>${c.fiche ? "Pour cette fiche" : "Fiche de prép"}${a.titre ? ` · ${esc(a.titre)}` : ""}</span><span class="sp"></span><small>${esc(det)}</small></div>
        ${a.objectif ? `<p class="ia-obj">${picto("target")}${esc(a.objectif)}</p>` : ""}
        ${liens.length ? `<div class="ia-verif ia-fp-liens">${liens.map(([p, b, t]) => `<div class="${p === "check" ? "" : "att"}">${picto(p)}<span>${b ? `<b>${b}</b> ` : ""}${esc(t)}</span></div>`).join("")}</div>` : ""}
        ${tot ? `<div class="ia-fp-barre" role="img" aria-label="Répartition du temps : ${tot} minutes">${F.phases.map((p) => (p.min ? `<i style="flex:${p.min};background:${p.fond};border-color:${p.trait}"></i>` : "")).join("")}</div>` : ""}
        ${ph.length ? `<div class="ia-fp-ph">${ph.map((p, i) => `<details ${large ? "open" : ""}><summary><i style="background:${F?.phases[i]?.trait ?? "#b9b2d6"}"></i><span><b>${esc(p.type || `Phase ${i + 1}`)}</b>${p.titre && normTitre(p.titre) !== normTitre(p.type) ? ` ${esc(p.titre)}` : ""}</span><small>${esc(p.duree || "")}</small></summary>
          <div>${p.modalite ? `<small class="ia-fp-mod">${esc(p.modalite)}</small>` : ""}${p.deroulement ? `<p>${esc(p.deroulement)}</p>` : ""}${p.criteresReussite ? `<p><b>Réussite</b> ${esc(p.criteresReussite)}</p>` : ""}${p.differenciation ? `<p><b>Différenciation</b> ${esc(p.differenciation)}</p>` : ""}</div></details>`).join("")}</div>` : ""}
        ${a.traceEcrite ? `<details class="ia-fp-plus" ${large ? "open" : ""}><summary>${picto("pen-line")} Trace écrite</summary><div class="ia-trace">${esc(a.traceEcrite)}</div></details>` : ""}
        ${a.materiel ? `<p class="ia-mat">${picto("package")} ${esc(a.materiel)}</p>` : ""}
        ${actions(sur, "Modifier")}
      </div>`;
    }
    if (c.type === "mot") {
      const a = c.args, paras = String(a.texte || "").trim().split(/\n\s*\n/).map((p) => `<p>${esc(p).replace(/\n/g, "<br>")}</p>`).join("");
      // v0.236 : le même message pour l'ENT (onglet), le ton changé d'un geste, la copie dans le presse-papiers.
      const ent = String(a.ent || "").trim(), surEnt = !!ent && c.onglet === "ent", ton = TONS.find(([id]) => id === a.ton)?.[0] ?? "";
      const parasEnt = ent.split(/\n\s*\n/).map((p) => `<p>${esc(p).replace(/\n/g, "<br>")}</p>`).join("");
      const dernier = k === `${conv.messages.length - 1}:${k.split(":")[1]}`;
      return `<div class="ia-carte ia-motc ${fait ? "fait" : ""}">
        <div class="ia-c-h">${ico("gen-mot-parents")} <span>Mot aux familles${a.titre ? ` · ${esc(a.titre)}` : ""}</span><span class="sp"></span><small>${surEnt ? "À copier" : "À imprimer"}</small></div>
        ${ent ? `<div class="seg mini ia-evs-o"><button type="button" class="${surEnt ? "" : "on"}" data-k="${k}" data-act="mot-o-cahier">Mot du cahier</button><button type="button" class="${surEnt ? "on" : ""}" data-k="${k}" data-act="mot-o-ent">Message ENT</button></div>` : ""}
        ${surEnt ? `<div class="ia-mot ia-mot-ent">${a.objetEnt ? `<p class="ia-mot-obj"><b>Objet :</b> ${esc(a.objetEnt)}</p>` : ""}${parasEnt}</div>` : `<div class="ia-mot">${paras}${a.signe ? `<p class="ia-mot-s">${esc(a.signe)}</p>` : ""}</div>`}
        <div class="ia-mot-r"><span class="seg mini" role="group" aria-label="Ton">${TONS.map(([id, t]) => `<button type="button" class="${ton === id ? "on" : ""}" data-k="${k}" data-act="mot-ton-${id}" ${dernier && ton !== id ? "" : "disabled"} title="Réécrire sur un ton ${t.toLowerCase()}">${t}</button>`).join("")}</span><span class="sp"></span><span class="colle"><button type="button" class="ghost small" data-k="${k}" data-act="mot-court" ${dernier ? "" : "disabled"} title="Réécrire en plus court">Plus court</button><button type="button" class="ghost small" data-k="${k}" data-act="mot-copier" title="Copier ${surEnt ? "le message" : "le mot"}" aria-label="Copier">${picto(c.copie ? "check" : "copy")}</button></span></div>
        ${!surEnt && COUPON[a.coupon] ? `<p class="ia-mat">${picto("scissors")} Coupon : ${esc(COUPON[a.coupon])}${a.objet ? ` · ${esc(a.objet)}` : ""}${a.avant ? ` · à rendre avant le ${esc(a.avant)}` : ""}</p>` : ""}
        ${actions(`Mettre dans À imprimer`, "Modifier")}
      </div>`;
    }
    // v0.235 : évaluation complète. Quand Turing a écrit le sujet, la carte a trois onglets : sujet, corrigé, grille.
    if (c.type === "evaluation" && c.docs) {
      const a = c.args, items = (a.items ?? []).filter(Boolean), o = c.onglet === "corrige" && c.docs.corrige ? "corrige" : c.onglet === "grille" ? "grille" : "sujet";
      const ong = [["sujet", "Sujet"], ...(c.docs.corrige ? [["corrige", "Corrigé"]] : []), ["grille", "Grille"]];
      const infos = [a.discipline, a.niveau, a.duree, a.bareme ? `sur ${a.bareme}` : ""].filter(Boolean).join(" · ");
      return `<div class="ia-carte ia-imp ia-doc ia-evs ${fait ? "fait" : ""}">
        <div class="ia-c-h">${ico("evaluations")} <span>Évaluation${a.titre ? ` · ${esc(a.titre)}` : ""}<small class="ia-imp-t">${esc(infos)}</small></span></div>
        <div class="seg mini ia-evs-o">${ong.map(([id, t]) => `<button type="button" class="${o === id ? "on" : ""}" data-k="${k}" data-act="ev-o-${id}">${t}</button>`).join("")}</div>
        ${o === "grille" ? `<ol class="ia-ev">${items.map((t) => `<li>${esc(t)}</li>`).join("")}</ol><p class="ia-note">${picto("info")} Une ligne par compétence dans Évaluations : tu y saisis les résultats de chaque élève.</p>`
          : `<div class="ia-imp-ap no-ia" data-docap="${k}"><span class="ia-imp-att">Aperçu…</span></div>`}
        <div class="ia-c-a">${fait
          ? `<span class="ia-ok">${picto("circle-check")} ${esc(c.fait || "Créée")}</span><span class="sp"></span><span class="colle"><button class="ghost small ico-tel" data-k="${k}" data-act="ev-print" title="Imprimer ${o === "corrige" ? "le corrigé" : "le sujet"}" aria-label="Imprimer">${picto("printer")}</button><button class="ghost small" data-k="${k}" data-act="voir">Ouvrir</button></span>${annulations.has(c) ? `<button class="link" data-k="${k}" data-act="annuler">Annuler</button>` : ""}`
          : `<span class="colle"><button class="primary small" data-k="${k}" data-act="ajouter" title="Crée l'évaluation et range le sujet${c.docs.corrige ? " et le corrigé" : ""} dans Mes documents">${picto("plus")} Créer</button><button class="ghost small ico-tel" data-k="${k}" data-act="ev-print" title="Imprimer ${o === "corrige" ? "le corrigé" : "le sujet"}" aria-label="Imprimer">${picto("printer")}</button><button class="ghost small ico-tel" data-k="${k}" data-act="ev-ajuster" title="Modifier ${o === "corrige" ? "le corrigé" : "le sujet"} dans l'éditeur" aria-label="Ajuster">${picto("sliders-horizontal")}</button><button class="ghost small" data-k="${k}" data-act="ev-facile">Plus facile</button></span><span class="sp"></span><button class="link" data-k="${k}" data-act="ignorer">Ignorer</button>`}</div>
      </div>`;
    }
    if (c.type === "evaluation") {
      const a = c.args, items = (a.items ?? []).filter(Boolean);
      return `<div class="ia-carte ${fait ? "fait" : ""}">
        <div class="ia-c-h">${ico("evaluations")} <span>${c.evaluation ? "Pour cette évaluation" : "Évaluation"}${a.titre ? ` · ${esc(a.titre)}` : ""}</span><span class="sp"></span><small>${esc([a.discipline, a.niveau].filter(Boolean).join(" · "))}</small></div>
        ${a.consigne ? `<p class="ia-obj">${picto("clipboard-list")}${esc(a.consigne)}</p>` : ""}
        <ol class="ia-ev">${items.map((t) => `<li>${esc(t)}</li>`).join("")}</ol>
        ${actions(c.evaluation ? "Mettre dans l'évaluation" : "Créer l'évaluation", "Modifier")}
      </div>`;
    }
    if (c.type === "devoirs") {
      const L = c.args.devoirs ?? [];
      return `<div class="ia-carte ${fait ? "fait" : ""}">
        <div class="ia-c-h">${ico("cahier")} <span>Devoirs</span><span class="sp"></span><small>${L.length} devoir${L.length > 1 ? "s" : ""}</small></div>
        <div class="ia-dev">${L.map((d) => `<div><b>${esc(ctx.jourCourt(d.date))}</b><span>${d.discipline ? `<em>${esc(d.discipline)}</em>` : ""}${esc(d.texte)}</span></div>`).join("")}</div>
        ${actions("Ajouter aux devoirs", "Modifier")}
      </div>`;
    }
    // semaine du cahier journal : une colonne par jour
    const lignes = (c.args.seances ?? []).map((s) => ({ ...s, cr: ctx.creneau(s.creneau) })).filter((s) => s.cr);
    const jours = [...new Set(lignes.map((s) => s.cr.date))].sort();
    const deja = lignes.filter((s) => s.cr.contenu).length;
    if (!lignes.length) return `<div class="ia-carte ia-ignoree"><span>${picto("info")} Les créneaux proposés n'existent pas dans ton emploi du temps.</span></div>`;
    return `<div class="ia-carte ${fait ? "fait" : ""}">
      <div class="ia-c-h">${ico("journal")} <span>Cahier journal${c.args.titre ? ` · ${esc(c.args.titre)}` : ""}</span><span class="sp"></span><small>${lignes.length} créneau${lignes.length > 1 ? "x" : ""}</small></div>
      <div class="ia-sem" style="--n:${Math.max(1, jours.length)}">${jours.map((d) => `<div><b>${esc(ctx.jourCourt(d))}</b>${lignes.filter((s) => s.cr.date === d).map((s) => `<span class="${s.cr.contenu && !fait ? "deja" : "new"}"><em>${esc(s.cr.debut || "")} · ${esc(s.cr.discipline || "")}</em>${esc(s.contenu)}</span>`).join("")}</div>`).join("")}</div>
      ${deja && !fait ? `<p class="ia-note">${picto("info")} ${deja} créneau${deja > 1 ? "x ont" : " a"} déjà un contenu : ${deja > 1 ? "ils seront gardés" : "il sera gardé"}.</p>` : ""}
      ${lignes.length < (c.args.seances?.length ?? 0) ? `<p class="ia-note">${picto("info")} Certains créneaux proposés n'existent pas dans ton emploi du temps : ils sont laissés de côté.</p>` : ""}
      ${actions(`Ajouter<span class="pc-seul"> au cahier journal</span>`, "Modifier")}
    </div>`;
  }

  function messageHTML(m, mi) {
    if (m.role === "user") return `${m.pieces?.length ? `<div class="ia-pj ia-pj-moi">${piecesHTML(m.pieces, false)}</div>${m.pieces.filter(texteSeul).map((p) => `<details class="ia-pj-lu"><summary>${picto("scan-text")} Texte lu sur la photo, envoyé à Turing</summary><pre>${esc(p.texte)}</pre></details>`).join("")}` : ""}<div class="ia-moi">${esc(m.affiche ?? m.texte)}</div>`;
    // v0.229 : sur téléphone, « Basé sur » tient en une ligne qui s'ouvre au toucher
    const cred = m.cout ? ` · ${m.cout} crédit${m.cout > 1 ? "s" : ""}` : "", puces = (m.base ?? []).map((b) => `<span>${esc(b)}</span>`).join("");
    const base = m.base?.length ? `<div class="ia-src pc-seul">${picto("eye")} Basé sur ${puces}${cred}</div><details class="ia-src-d tel-seul"><summary>${picto("eye")} Basé sur ${m.base.length} élément${m.base.length > 1 ? "s" : ""}${cred}</summary><div class="ia-src">${puces}</div></details>` : "";
    const paras = markdown(m.texte || "");
    const choix = m.choix?.length && mi === conv.messages.length - 1 && !enCours ? `<div class="ia-rapides ia-choix">${m.choix.map((r) => `<button class="ghost" data-rapide="${esc(r)}">${esc(r)}</button>`).join("")}</div>` : "";
    return `<div class="ia-lui"><span class="ia-av">${picto("sparkles")}</span><div class="ia-corps">${base}${paras}${m.plan ? planHTML(m, mi) : ""}${(m.cartes ?? []).map((c, ci) => (m.plan && c.type !== "ouvrir" ? "" : carteHTML(c, mi, ci))).join("")}${choix}</div></div>`;
  }

  function filHTML() {
    const bandeau = conv.fantome ? `<div class="ia-fantome">${picto("ghost")} Sans historique : cette conversation disparaît quand tu la fermes.</div>` : "";
    if (!conv.messages.length) {
      return `${bandeau}<div class="ia-vide"><span class="gros">${conv.fantome ? picto("ghost") : picto("sparkles")}</span>
        <h3>${page().fiche ? "Que veux-tu faire avec cette fiche ?" : page().nom ? "Que veux-tu faire ici ?" : "Que veux-tu préparer ?"}</h3>
        <p>${page().fiche ? "Turing voit cette fiche, ta classe et ta semaine." : page().nom ? `Turing voit cette page (${esc(page().nom)}), ta classe et ta semaine.` : "Turing voit ta classe, ta progression et ta semaine."}</p>
        <div class="ia-rapides">${rapides().map((r) => `<button class="ghost" data-rapide="${esc(r)}">${esc(r)}</button>`).join("")}</div></div>`
        + (erreur ? `<p class="ia-err">${picto("triangle-alert")} ${esc(erreur)}</p>` : "");
    }
    return bandeau + conv.messages.map(messageHTML).join("") + defaireHTML()
      + (enCours ? `<div class="ia-lui"><span class="ia-av">${picto("sparkles")}</span><div class="ia-corps">${suiviHTML()}</div></div>` : "")
      + (erreur ? `<p class="ia-err">${picto("triangle-alert")} ${esc(erreur)}</p>` : "");
  }

  // v0.229 : pendant l'attente, Turing dit ce qu'il fait, étape par étape, et la prof peut l'arrêter.
  const suiviHTML = () => `<div class="ia-suivi" role="status"><div class="ia-suivi-l">${suivi.map((s, i) => `<div class="${i < suivi.length - 1 ? "ok" : "cours"}">${i < suivi.length - 1 ? picto("check") : `<i class="ia-rond"></i>`}<span>${esc(s)}</span></div>`).join("")}</div>
    <button type="button" class="ghost ronde ia-stop" data-act="arreter" title="Arrêter" aria-label="Arrêter">${picto("square")}</button></div>`;
  // suivre(fait, ensuite) : l'étape en cours devient « fait » (texte au passé), puis « ensuite » commence
  function suivre(fait, ensuite) {
    if (fait) suivi[Math.max(0, suivi.length - 1)] = fait;
    if (ensuite) suivi.push(ensuite);
    const s = el.querySelector(".ia-suivi"), fil = el.querySelector(".ia-fil");
    if (s) { s.outerHTML = suiviHTML(); if (fil) fil.scrollTop = fil.scrollHeight; }
    const sp = pas?.box.querySelector(".ia-suivi"); if (sp) sp.outerHTML = suiviHTML();
  }
  // v0.248 : tout ce que Turing a changé dans cette conversation, défait d'un coup (Ctrl+Z pour revenir)
  function defaireHTML() {
    const n = ctx.nbChangements?.(conv.id) ?? 0;
    return n ? `<div class="ia-defaire"><span>${picto("undo-2")} Tout ce que Turing a changé dans cette conversation</span><button class="ghost small" data-act="defaire" title="Défaire tous ses changements validés ici. Ctrl+Z (ou Annuler en haut) pour revenir.">Tout défaire</button></div>` : "";
  }
  const majDefaire = () => {
    const f = el.isConnected && el.querySelector(".ia-fil"); if (!f) return;
    const html = defaireHTML(), d = f.querySelector(".ia-defaire");
    if (d) { if (html) d.outerHTML = html; else d.remove(); } else if (html && !enCours) f.insertAdjacentHTML("beforeend", html);
  };
  addEventListener("historique-change", majDefaire);
  function dessiner() {
    const tete = `<div class="ia-tete">${opts.panneau ? `<span class="ia-poignee" role="separator" aria-orientation="horizontal" tabindex="0" title="Glisser pour agrandir ou réduire" aria-label="Agrandir ou réduire la fenêtre"></span>` : ""}
      ${opts.panneau ? "" : `<button class="ghost ia-menu" data-act="menu" title="Menu" aria-label="Menu"><svg class="pi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg></button>`}
      <span class="colle ia-ico-btns"><button class="ghost" data-act="nouvelle" title="Nouvelle conversation" aria-label="Nouvelle conversation">${NOUVELLE}</button><button class="ghost ${pop === "hist" ? "on" : ""}" data-act="hist" title="Historique" aria-label="Historique">${picto("clock")}</button><button class="ghost ${conv.fantome ? "on" : ""}" data-act="fantome" title="Conversation sans historique" aria-label="Conversation sans historique" aria-pressed="${conv.fantome}">${picto("ghost")}</button></span>
      ${opts.panneau ? "" : `<a class="btn ghost ia-guide" href="site/aide/turing.html" target="_blank" rel="noopener" title="Le guide (nouvel onglet)" aria-label="Le guide (nouvel onglet)">${picto("book-open")}</a>`}
      <span class="ti">${opts.panneau ? "" : `<b>${esc(titreConv())}</b>`}</span>
      ${creditsHTML()}<button class="ia-gear ${pop === "gear" ? "on" : ""}" data-act="gear" title="Réglages de la conversation" aria-label="Réglages de la conversation">${picto("settings")}</button>
      ${opts.fermer ? `<button class="ghost fa-x" data-act="fermer" title="Fermer" aria-label="Fermer">${picto("x")}</button>` : ""}</div>`;
    el.innerHTML = `${tete}<div class="ia-fil">${filHTML()}</div>
      <form class="ia-in">${pieces.length || erreurPJ ? `<div class="ia-pj">${piecesHTML(pieces, true)}${erreurPJ ? `<span class="ia-pj-err">${esc(erreurPJ)}</span>` : ""}</div>${pieces.length ? `<p class="ia-pj-note">${picto("info")} ${pieces.every(texteSeul) ? "Photo lue sur ton appareil : seul son texte part, pas l'image. Les prénoms que l'app ne connaît pas encore ne sont pas remplacés." : pieces.some((p) => p.lecture === "cours") ? "Lecture de la photo sur ton appareil…" : "Une photo ou un PDF part tel quel : les prénoms qui y figurent ne sont pas remplacés."}</p>` : ""}` : ""}
      ${infoMic ? `<div class="ia-mic-info"><p>${picto("mic")} La dictée utilise la reconnaissance vocale de ton navigateur : selon le navigateur, ta voix est envoyée à ses serveurs (Google pour Chrome, Apple pour Safari) pour être transcrite. Évite de dicter des noms d'élèves.</p><span class="colle"><button type="button" class="primary small" data-act="mic-ok">Dicter</button><button type="button" class="ghost small" data-act="mic-non">Annuler</button></span></div>` : ""}${erreurMic ? `<p class="ia-pj-note ia-mic-err">${picto("mic")} ${esc(erreurMic)}</p>` : ""}<div class="ia-champ"><label class="ia-trombone ${enCours || pieces.length >= MAX_PIECES ? "off" : ""}" title="Joindre une photo ou un PDF" aria-label="Joindre une photo ou un PDF">${picto("paperclip")}<input type="file" accept="image/*,application/pdf" multiple hidden ${enCours || pieces.length >= MAX_PIECES ? "disabled" : ""}></label><textarea rows="1" placeholder="Demande à Turing…" aria-label="Demande à Turing" ${enCours ? "disabled" : ""}></textarea><span class="colle">${!opts.panneau && Dictee() ? `<button class="ghost ronde ia-micro${dictee ? " on" : ""}" type="button" data-act="mic" aria-pressed="${!!dictee}" title="${dictee ? "Arrêter la dictée" : "Dicter ta demande"}" aria-label="${dictee ? "Arrêter la dictée" : "Dicter ta demande"}" ${enCours ? "disabled" : ""}>${picto("mic")}</button>` : ""}<button class="primary ronde" type="submit" title="Envoyer" aria-label="Envoyer" ${enCours ? "disabled" : ""}>${picto("send")}</button></span></div>
      ${opts.panneau ? "" : `<div class="ia-sous">${picto("lock")} Les prénoms des élèves restent sur l'appareil. Rien n'est modifié sans ta validation. Turing peut se tromper : relis avant de valider.</div>`}</form>
      ${pop ? popHTML() : ""}`;
    // Après une réponse, on montre la demande en haut et le début de la réponse dessous (pas la fin de la dernière carte).
    const fil = el.querySelector(".ia-fil"), dernier = [...fil.querySelectorAll(".ia-moi")].pop();
    const moi = dernier?.previousElementSibling?.classList.contains("ia-pj-moi") ? dernier.previousElementSibling : dernier;
    fil.scrollTop = moi && !enCours ? moi.offsetTop - fil.offsetTop - 8 : fil.scrollHeight;
    const ta = el.querySelector("textarea");
    ta.oninput = () => { ta.style.height = "auto"; ta.style.height = Math.min(160, ta.scrollHeight) + "px"; };
    ta.onkeydown = (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); envoyer(ta.value); } };
    el.querySelector("form").onsubmit = (e) => { e.preventDefault(); envoyer(ta.value); };
    el.querySelector(".ia-trombone input").onchange = async (e) => {
      const brouillon = ta.value; erreurPJ = "";
      for (const f of [...e.target.files]) {
        if (pieces.length >= MAX_PIECES) { erreurPJ = `${MAX_PIECES} pièces jointes au plus par message.`; break; }
        try { const p = await preparerPiece(f); pieces.push(p); if (p.type === "image/jpeg" && ctx.lirePhoto) lirePiece(p, f); } catch (err) { erreurPJ = err.message; }
      }
      dessiner(); const t2 = el.querySelector("textarea"); t2.value = brouillon; t2.focus();
    };
    if (!enCours && !pas && matchMedia("(pointer:fine)").matches) ta.focus();
    remplirApercus();
    if (pas) dessinerPas();
  }
  // Aperçu des fiches à imprimer proposées : première page, à l'échelle de la carte (gardé en mémoire par série).
  const apercus = new Map();
  function poserPage(box, r) {
    if (!box.isConnected) return;
    if (r.erreur) { box.innerHTML = `<span class="ia-imp-att">Aperçu impossible (${esc(r.erreur)}).</span>`; return; }
    const cs = getComputedStyle(box), w = (r.paysage ? 297 : 210) * 96 / 25.4, s = Math.min(1, ((box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)) || 300) / w);
    box.innerHTML = `<div class="page-wrap${r.paysage ? " paysage" : ""}" style="--s:${s};width:${w * s}px;height:${(r.paysage ? 210 : 297) * 96 / 25.4 * s}px">${r.pages[0]}</div>${r.pages.length > 1 ? `<small>${r.pages.length} pages</small>` : ""}`;
  }
  const pagesDe = (...a) => Promise.resolve().then(() => ctx.pagesModele(...a)).then((r) => r, (e) => ({ erreur: e?.message || "erreur" }));
  // Document d'une carte : celui de Mes documents s'il y est rangé (il a pu être modifié), sinon celui de la carte.
  const docDe = async (c) => {
    if (c.type === "evaluation") { const o = c.onglet === "corrige" && c.docs?.corrige ? "corrige" : "sujet", ref = c.refs?.[o];
      return (ref ? (await Promise.resolve(ctx.lireDocumentIA?.(ref)).catch(() => null)) : null) ?? c.docs?.[o]; }
    return (c.ref ? (await Promise.resolve(ctx.lireDocumentIA?.(c.ref)).catch(() => null)) : null) ?? c.doc;
  };
  function remplirApercus(racine = el) {
    for (const box of racine.querySelectorAll("[data-imp]")) {
      const [mi, ci] = box.dataset.imp.split(":").map(Number), c = conv.messages[mi]?.cartes?.[ci]; if (!c) continue;
      const cle = `${conv.id}:${mi}:${ci}:${c.seed}:${c.corrige ? 1 : 0}:${JSON.stringify(c.args.reglages).length}`;
      if (apercus.has(cle)) { poserPage(box, apercus.get(cle)); continue; }
      pagesDe(c.args.modele, c.args.reglages, c.seed, !!c.corrige).then((r) => { apercus.set(cle, r); poserPage(box, r); });
    }
    for (const box of racine.querySelectorAll("[data-docap]")) {
      const [mi, ci] = box.dataset.docap.split(":").map(Number), c = conv.messages[mi]?.cartes?.[ci]; if (!c) continue;
      docDe(c).then((d) => {
        if (!box.isConnected || !d) return;
        const cs = getComputedStyle(box), pays = d.mise?.o === "paysage", w = (pays ? 297 : 210) * 96 / 25.4;
        const s = Math.min(0.62, ((box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)) || 300) / w);
        box.innerHTML = ctx.apercuDocument(d, s);
      });
    }
    for (const box of racine.querySelectorAll("[data-motap]")) {
      const [mi, ci] = box.dataset.motap.split(":").map(Number), c = conv.messages[mi]?.cartes?.[ci]; if (!c) continue;
      pagesDe("mot-parents", reglagesMot(c.args), 1, false).then((r) => poserPage(box, r));
    }
  }

  function statsHTML() {
    const st = stats?.stats, nb = (n, mot) => `${n} ${mot}${n > 1 ? "s" : ""}`;
    const jour = (d) => new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
    const heure = (d) => new Date(d).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
    const quoi = (o) => [o.includes("proposer_fiche") && "fiche", o.includes("proposer_semaine") && "cahier journal", o.includes("proposer_mot") && "mot", o.includes("proposer_evaluation") && "évaluation", o.includes("proposer_devoirs") && "devoirs"].filter(Boolean).join(", ") || "question";
    const utilises = solde?.utilises ?? st?.mois.credits ?? 0;
    let corps = "";
    if (stats?.erreur) corps = `<p class="s">${esc(ERREURS[stats.erreur] ?? ERREURS.ia_erreur)}</p>`;
    else if (!st) corps = `<p class="s">Chargement…</p>`;
    else {
      const max = Math.max(1, ...st.jours.map((j) => j.credits)), W = 300, H = 56, pas = W / st.jours.length;
      const barres = st.jours.map((j, i) => { const h = j.credits ? Math.max(3, (j.credits / max) * (H - 4)) : 0;
        return `<g><title>${jour(j.jour + "T12:00")} : ${nb(j.credits, "crédit")}, ${nb(j.requetes, "demande")}</title><rect class="hit" x="${i * pas}" y="0" width="${pas}" height="${H}"></rect>${h ? `<rect class="b" x="${i * pas + 1}" y="${H - h}" width="${pas - 2}" height="${h}" rx="2"></rect>` : ""}</g>`; }).join("");
      corps = `<div class="lg">${picto("message-circle")}<span>${nb(st.mois.requetes, "demande")} ce mois-ci<small>${st.mois.requetes ? `En moyenne ${(st.mois.credits / st.mois.requetes).toFixed(1).replace(".", ",")} crédit par demande` : "Aucune demande pour l'instant"}</small></span></div>
        ${st.mois.usd != null ? `<div class="lg">${picto("coins")}<span>Coût Gemini ce mois-ci : ${st.mois.usd.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: st.mois.usd > 0 && st.mois.usd < 0.01 ? 4 : 2 })} $<small>Estimé à partir des tokens</small></span></div>` : ""}
        <h5>30 derniers jours</h5><svg class="ia-st-g" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Crédits utilisés par jour">${barres}<line x1="0" y1="${H - 0.5}" x2="${W}" y2="${H - 0.5}"></line></svg>
        ${st.recentes.length ? `<h5>Dernières demandes</h5><div class="ia-st-l">${st.recentes.map((r) => `<div><span>${jour(r.le)} · ${heure(r.le)}</span><span>${quoi(r.outils)}</span><b>${nb(r.credits, "crédit")}</b></div>`).join("")}</div>` : ""}`;
    }
    return `<div class="ia-pop2 ia-pop-gear ia-pop-cr" role="dialog" aria-label="Mon utilisation"><h4>Mon utilisation</h4>
      <div class="ia-st-grand"><b>${utilises}</b> ${utilises > 1 ? "crédits utilisés" : "crédit utilisé"} ce mois-ci</div>
      ${sansLimite() ? `<p class="s">Sans limite de crédits.</p>` : solde ? `<span class="ia-st-jauge" style="--v:${Math.min(100, Math.round(100 * solde.utilises / Math.max(1, solde.quota)))}%"><i></i></span><p class="s">${solde.restant} restants sur ${solde.quota}. Ils reviennent le 1er du mois.</p>` : ""}
      <hr>${corps}
      ${stats?.admin ? `<hr><a class="ia-st-admin" href="#/admin">${picto("chart-column")} Suivi de tous les comptes (Administration)</a>` : ""}</div>`;
  }

  function popHTML() {
    if (pop === "credits") return statsHTML();
    if (pop === "hist") {
      const l = convs();
      let g = "";
      const lignes = l.map((c) => { const gr = groupeDate(c.maj); const h = gr !== g ? `<h5>${gr}</h5>` : ""; g = gr; return `${h}<button class="h ${c.id === conv.id ? "on" : ""}" data-conv="${c.id}"><span>${esc(c.titre || "Conversation")}</span><small>${quand(c.maj)}</small></button>`; }).join("");
      return `<div class="ia-pop2 ia-pop-hist no-ia" role="dialog" aria-label="Historique"><div class="ia-hist">${lignes || `<p class="s">Pas encore de conversation gardée.</p>`}</div></div>`;
    }
    const cx = ctx.resume(page().fiche);
    return `<div class="ia-pop2 ia-pop-gear no-ia" role="dialog" aria-label="Réglages de la conversation"><h4>Cette conversation</h4><p class="s">L'assistant trouve seul ce qui sert à ta demande.</p>
      ${cx.map(([ic, t, s]) => `<div class="lg">${picto(ic)}<span>${esc(t)}<small>${esc(s)}</small></span></div>`).join("")}
      <hr><div class="lg">${picto("lock")}<span>Prénoms des élèves<small>Jamais envoyés, remplacés avant l'envoi</small></span></div>
      <div class="lg">${picto("coins")}<span>${solde?.illimite || (solde && solde.restant == null) ? `Sans limite de crédits<small>${solde.utilises} utilisés ce mois-ci</small>` : `${solde ? `${solde.restant} crédits sur ${solde.quota}` : "Crédits du mois"}<small>Ils reviennent le 1er du mois</small>`}</span></div>
      ${ctx.admin?.() && (conv.messages.length || echec) ? `<hr><button class="ia-copier" data-act="copier-rapport" title="Toute la conversation, les changements proposés, les erreurs et le contexte, sans les prénoms">${picto(copie === "ok" ? "check" : "copy")} ${copie === "ok" ? "Copié" : copie === "ko" ? "Copie impossible ici" : "Copier pour signaler un bug"}</button>` : ""}
      ${!ctx.admin?.() && ctx.signaler && (conv.messages.length || echec) ? `<hr>${signale === "confirmer" || signale === "envoi" ? `<div class="ia-signal"><p class="s">La conversation part à l'équipe BagaSchool, dans Moi › Messages : tes demandes, les réponses de Turing et ses propositions. Les prénoms des élèves sont remplacés.</p><textarea rows="2" maxlength="400" placeholder="Ce qui n'allait pas (facultatif)" aria-label="Ce qui n'allait pas" ${signale === "envoi" ? "disabled" : ""}>${esc(noteSignal)}</textarea><span class="colle"><button class="primary small" data-act="signal-ok" ${signale === "envoi" ? "disabled" : ""}>${picto("send")} ${signale === "envoi" ? "Envoi…" : "Envoyer"}</button><button class="ghost small" data-act="signal-non" ${signale === "envoi" ? "disabled" : ""}>Annuler</button></span></div>`
        : `<button class="ia-copier" data-act="signaler" ${signale === "ok" ? "disabled" : ""}>${picto(signale === "ok" ? "check" : "flag")} ${signale === "ok" ? "Envoyé, merci" : signale === "ko" ? "Envoi impossible, réessaie" : "Signaler un problème dans cette conversation"}</button>`}` : ""}
      ${conv.messages.length && !conv.fantome ? `<hr><button class="danger-l" data-act="suppr">${picto("x")} Supprimer cette conversation</button>` : ""}</div>`;
  }

  // Rapport texte de la conversation, à coller pour signaler un bug : messages, cartes (changements, états, erreurs), plan,
  // page et contexte envoyé. Les prénoms des élèves sont remplacés partout (« Élève N »), comme dans ce qui part à l'IA.
  // bref : version courte pour un envoi par la messagerie (5000 caractères) : sans les appels bruts ni le contexte entier.
  function rapport(bref = false) {
    const { masquer } = masqueur(ctx.prenoms());
    const court = (v, n) => { if (bref) n = Math.min(n, 300); const t = typeof v === "string" ? v : JSON.stringify(v ?? null); return t.length > n ? `${t.slice(0, n)}… (${t.length} caractères)` : t; };
    // la page vue par Turing d'abord (souvent la cause), puis le reste du contexte, coupé
    const contexteLu = (json) => { let o = null; try { o = JSON.parse(json); } catch { /* illisible */ } if (!o) return [`Contexte envoyé : ${court(json, 5000)}`];
      const { page, outils, modeles, ...reste } = o; return [`Page vue par Turing : ${court(page ?? null, 4000)}`, `Contexte envoyé (${json.length} caractères, sans les listes d'outils et de modèles) : ${court(reste, 4000)}`]; };
    const L = [`Conversation Turing · BagaSchool ${ctx.version ?? ""} · ${new Date().toISOString()}`,
      `Écran ${innerWidth}×${innerHeight} · page actuelle ${location.hash || "#/accueil"} · ${opts.panneau ? "panneau" : "page Turing"}${conv.fantome ? " · sans historique" : ""}`,
      "Prénoms des élèves remplacés par « Élève N ».", ""];
    conv.messages.forEach((m, mi) => {
      if (m.role === "user") { L.push(`## Prof`, m.texte || "", ...(m.pieces ?? []).map((p) => `[pièce jointe : ${p.type}]`), ""); return; }
      const t = traces.get(m);
      L.push(`## Turing${m.cout ? ` · ${m.cout} crédit(s)` : ""}${t ? ` · ${t.ms} ms · depuis ${t.adresse}` : ""}${m.base?.length ? ` · basé sur ${m.base.join(", ")}` : ""}`, m.texte || "(pas de texte)");
      if (m.choix?.length) L.push(`Choix proposés : ${m.choix.join(" | ")}`);
      (m.cartes ?? []).forEach((c, ci) => {
        if (c.type === "changements") {
          L.push(`[carte ${ci} changements${c.titre ? ` « ${c.titre} »` : ""}]`);
          (c.ops ?? []).forEach((o, i) => { const l = c.lignes?.[i] ?? {}, vif = ctx.etatApercu(`${conv.id}:${mi}:${ci}:${i}`);
            L.push(`- ${o.type} ${o.action} ${o.id ?? ""} → ${l.etat ?? "?"}${l.etat === "attente" && !vif ? " (aperçu perdu)" : ""}${l.erreur ? ` : ${l.erreur}` : ""}`,
              `  affiché : ${[l.lib, l.avant && `avant « ${l.avant} »`, l.apres && `après « ${l.apres} »`].filter(Boolean).join(" · ")}`, `  champs : ${court(o.champs, 600)}`); });
        } else L.push(`[carte ${ci} ${c.type}${c.etat ? ` · ${c.etat}` : ""}${c.pas ? ` · étape ${c.pas}` : ""}${c.nom ? ` · ${c.nom}` : ""}] ${court(c.args, 1500)}`);
      });
      if (m.plan) L.push(`[plan « ${m.plan.titre} »] ${m.plan.etapes.map((et, i) => `${i + 1}. ${nomEtape(et)} (${et.carte != null ? `carte ${et.carte}` : `${et.lignes.length} ligne(s)`}) : ${etatEtape(m, mi, et)}`).join(" ; ")}`);
      if (t?.consulte?.length) L.push(`Données demandées à l'app (consulter) : ${t.consulte.join(", ")}`);
      if (t && bref) L.push(contexteLu(t.contexte)[0]);
      else if (t) L.push(`Appels reçus : ${court(t.brut, 5000)}`, ...contexteLu(t.contexte));
      else L.push("(réponse d'une session précédente : appels et contexte non gardés)");
      L.push("");
    });
    if (erreur) L.push(`## Erreur affichée`, erreur, "");
    if (echec) L.push(`## Dernière demande en échec`, `code ${echec.code} · ${echec.ms} ms · depuis ${echec.adresse}`, `Demande : ${echec.demande}`, ...(bref ? contexteLu(echec.contexte).slice(0, 1) : contexteLu(echec.contexte)), "");
    const tout = masquer(L.join("\n"));
    if (!bref || tout.length <= 4400) return tout;
    // trop long pour un message : l'en-tête et la fin de la conversation (le problème est presque toujours à la fin)
    return `${tout.slice(0, 500)}\n… (début coupé) …\n${tout.slice(-3800)}`;
  }

  // v0.216 : la photo jointe est lue sur l'appareil pendant que la prof écrit. Lecture nette (assez de mots, confiance correcte) :
  // le texte remplace l'image à l'envoi. Sinon (écriture manuscrite, dessin, photo floue) l'image part comme avant.
  function lirePiece(p, f) {
    p.lecture = "cours";
    p.lu = ctx.lirePhoto(f).then((r) => { if (r && r.mots >= 3 && r.confiance >= 60) { p.texte = r.texte.slice(0, 8000); p.mots = r.mots; } }).catch(() => {})
      .then(() => { p.lecture = "finie"; if (pieces.includes(p) && !enCours) { const ta = el.querySelector("textarea"), brouillon = ta?.value ?? "", actif = document.activeElement === ta; dessiner(); const t2 = el.querySelector("textarea"); if (t2) { t2.value = brouillon; if (actif) t2.focus(); } } });
  }
  // Dictée : le texte reconnu s'ajoute à ce qui est déjà écrit, en direct ; rien n'est envoyé tant que la prof n'envoie pas.
  const redessinerSaisie = () => { const b = el.querySelector("textarea")?.value ?? ""; dessiner(); const t = el.querySelector("textarea"); if (t) { t.value = b; t.oninput?.(); } };
  function arreterDictee() { const d = dictee; dictee = null; try { d?.stop(); } catch { /* déjà arrêtée */ } }
  function dicter() {
    const D = Dictee(); if (!D || dictee) return;
    const r = new D(), ta0 = el.querySelector("textarea"), base = ta0?.value ?? "";
    r.lang = "fr-FR"; r.interimResults = true; r.continuous = true;
    r.onresult = (e) => {
      if (dictee !== r) return;
      const dit = [...e.results].map((x) => x[0]?.transcript ?? "").join("").replace(/\s+/g, " ").trim(), ta = el.querySelector("textarea");
      if (ta) { ta.value = [base.trimEnd(), dit].filter(Boolean).join(" "); ta.oninput?.(); }
    };
    r.onerror = (e) => { if (dictee !== r) return;
      erreurMic = e.error === "not-allowed" || e.error === "service-not-allowed" ? "Micro refusé : autorise le micro pour BagaSchool dans les réglages du navigateur."
        : e.error === "network" ? "La dictée a besoin d'une connexion à Internet." : e.error === "no-speech" || e.error === "aborted" ? "" : "La dictée ne marche pas sur ce navigateur."; };
    r.onend = () => { if (dictee === r) { dictee = null; if (!enCours) redessinerSaisie(); } };
    dictee = r; erreurMic = "";
    try { r.start(); } catch { dictee = null; erreurMic = "La dictée ne marche pas sur ce navigateur."; }
    redessinerSaisie(); el.querySelector("textarea")?.focus();
  }
  // rev (v0.244) : { mi, e, demande } quand la prof demande, depuis la fenêtre pas à pas, de refaire une étape.
  // Le même chemin sert (consulter, corrections, enchaînement) ; la réponse remplace l'étape au lieu de s'ajouter à la conversation.
  // v0.257 : affiche = ce que la prof voit de sa demande quand l'app envoie à Turing une demande plus détaillée (bouton de page).
  async function envoyer(texte, rev = null, affiche = "") {
    arreterDictee(); infoMic = false; erreurMic = "";
    texte = String(texte ?? "").trim();
    if ((!texte && !pieces.length) || enCours) return;
    // « oui », « valide », « non »… tapés juste après un aperçu : la réponse s'applique à cet aperçu (celui du dernier message), sans appeler l'IA.
    const enAttente = conv.messages.flatMap((m, mi) => (mi === conv.messages.length - 1 ? m.cartes ?? [] : []).map((c, ci) => [c, `${mi}:${ci}`])).filter(([c, k]) => c.type === "changements" && c.lignes.some((l, i) => l.etat === "attente" && ctx.etatApercu(`${conv.id}:${k}:${i}`) === "attente"));
    const oui = /^((oui|ouais|yes|ok|okay|d'accord|dac|valide|valid[ée]|je valide|parfait|c'est bon|c bon|go|vas-y|vasy|fais[- ]le|confirme|je confirme|nickel|top|super|merci)[\s,.!]*){1,4}$/i.test(texte), non = /^((non|nan|refuse|je refuse|annule|laisse tomber|pas [çc]a|merci)[\s,.!]*){1,3}$/i.test(texte) && !/^merci/i.test(texte);
    const dm = conv.messages.length - 1, planVif = conv.messages[dm]?.plan && conv.messages[dm].plan.etapes.some((et) => etatEtape(conv.messages[dm], dm, et) === "attente");
    if (!rev && planVif && !pieces.length && (oui || non)) {
      conv.messages.push({ role: "user", texte });
      agirPlan(dm, oui ? "plan-ok" : "plan-non", null, true);
      conv.messages.push({ role: "model", texte: oui ? "C'est validé et enregistré." : "D'accord, j'ai tout retiré.", cartes: [] });
      garder(conv); return dessiner();
    }
    if (!rev && enAttente.length && !pieces.length && (oui || non)) {
      conv.messages.push({ role: "user", texte });
      for (const [, k] of enAttente) await agirCarte(k, oui ? "chg-ok" : "chg-non");
      conv.messages.push({ role: "model", texte: oui ? "C'est validé et enregistré." : "D'accord, j'ai retiré ces changements.", cartes: [] });
      garder(conv); return dessiner();
    }
    if (!(await ctx.accord())) return;
    erreur = ""; erreurPJ = ""; pop = null;
    const jointes = rev ? [] : pieces; if (!rev) pieces = [];
    if (!texte) texte = jointes.length > 1 ? "Voici des documents." : "Voici un document.";
    if (rev) { rev.retour = preparerRevision(rev); conv.messages.push({ role: "user", texte, rev: true, affiche: `Étape ${rev.e + 1} : ${rev.demande}` }); }
    else conv.messages.push({ role: "user", texte, ...(jointes.length ? { pieces: jointes } : {}), ...(affiche ? { affiche } : {}) });
    const titre = affiche || texte;
    if (!conv.titre) conv.titre = titre.length > 48 ? titre.slice(0, 46).trim() + "…" : titre;
    const nomPage = page().nom, photos = jointes.filter((p) => p.lu).length;
    suivi = [photos ? `Je lis ${photos > 1 ? "tes photos" : "ta photo"}…` : "Je lis ce que tu as devant toi…"]; let stop = false; const coupe = new AbortController();
    const arrete = new Promise((_, non) => { arret = () => { stop = true; coupe.abort(); non({ code: "arrete" }); }; }); arrete.catch(() => {});
    const appeler = (corps) => (stop ? Promise.reject({ code: "arrete" }) : Promise.race([ctx.invoquer(corps, coupe.signal), arrete]));
    enCours = true; dessiner();
    await Promise.race([Promise.all(jointes.map((p) => p.lu)), arrete]).catch(() => {}); // lecture des photos terminée avant l'envoi
    for (const p of jointes) if (texteSeul(p)) delete p.data;
    const { masquer, demasquer } = masqueur(ctx.prenoms());
    await ctx.avantContexte?.(); // v0.262 : listes lues en asynchrone (Mes documents)
    const pg = page(), cx = ctx.contexte(pg.fiche);
    // Les pièces jointes encore en mémoire sont renvoyées à chaque tour (l'IA ne garde rien) ; les plus anciennes sautent si c'est trop lourd.
    let poids = 0;
    const avecData = new Set([...conv.messages].reverse().flatMap((m) => (m.pieces ?? []).filter((p) => p.data))
      .filter((p) => (poids += p.data.length) <= MAX_ENVOI));
    const messages = conv.messages.map((m) => {
      const t = { role: m.role, texte: masquer(texteTour(m)) };
      const pj = (m.pieces ?? []).filter((p) => avecData.has(p));
      if (pj.length) t.pieces = pj.map((p) => ({ type: p.type, data: p.data }));
      return t;
    }).filter((m) => m.texte);
    let r, cout = 0;
    const t0 = Date.now(), adresse = location.hash || "#/accueil";
    const trace = () => ({ adresse, ms: Date.now() - t0, consulte: Object.keys(consulte).filter((k) => k !== "modeles" || consulte.modeles.length), contexte: masquer(JSON.stringify(cx.donnees)), brut: masquer(JSON.stringify(r?.appels ?? [])) });
    // v0.179 : l'assistant peut d'abord consulter les réglages de modèles « À imprimer » (outil consulter) : l'app les
    // ajoute au contexte et redemande, deux fois au plus.
    // v0.199 : et demander à l'app des données qui lui manquent (fiches, évaluations, une autre semaine…), même boucle.
    const consulte = { modeles: [] }; let pointPeriode = null;
    const LUS = { journal: "ton cahier journal", fiches: "tes fiches", programmations: "tes programmations", evaluations: "tes évaluations", tableaux: "tes tableaux", competences: "les compétences des programmes", finDePeriode: "le point de la période", inspection: "ton dossier d'inspection" };
    // v0.215 : préparer, organiser, répartir, emploi du temps… : le serveur demande au modèle de réfléchir davantage
    // v0.257 (Kiara 2026-12-15, « on permet plus de réflexion à Turing ») : réflexion haute pour toute vraie demande ;
    // seuls les petits mots (bonjour, merci…) gardent la réflexion moyenne, plus rapide.
    const dernier = String(conv.messages.filter((m) => m.role === "user").at(-1)?.texte ?? "").trim();
    const bavardage = dernier.length < 40 && /^(salut|bonjour|bonsoir|coucou|hello|merci|ça va|ca va|qui es[- ]tu|tu es qui)\b/i.test(dernier);
    const long = /pr[ée]par|organis|emploi du temps|r[ée]parti|[ée]quilibr|programmation|progression|ma semaine|p[ée]riode|rattrap|planifi/i.test(conv.messages.filter((m) => m.role === "user").slice(-3).map((m) => m.texte).join(" "))
      || ["edt", "programmations", "progression"].includes((location.hash.split("/")[1] || ""));
    const lourd = !bavardage;
    const avecConsulte = () => ({ ...JSON.parse(masquer(JSON.stringify(cx.donnees))), ...(consulte.modeles.length || Object.keys(consulte).length > 1 ? { consulte: JSON.parse(masquer(JSON.stringify(consulte))) } : {}) });
    suivre(`Lu : ${[nomPage ? `la page ${nomPage}` : "", "ta classe", "ta semaine", photos ? (photos > 1 ? "tes photos" : "ta photo") : ""].filter(Boolean).join(", ")}`, long ? "Je prépare une proposition, ça peut prendre un moment…" : "Je réfléchis à ta demande…");
    for (let tour = 0; tour < 3; tour++) {
      try { r = await appeler({ messages, contexte: avecConsulte(), ...(lourd ? { effort: "haut" } : {}) }); }
      catch (e) { r = { erreur: e?.code || "reseau" }; }
      if (r.erreur) break;
      cout += r.cout ?? 0;
      const ids = (r.appels ?? []).filter((a) => a.nom === "consulter").flatMap((a) => (Array.isArray(a.args?.modeles) ? a.args.modeles : [])).map(String);
      const neufs = (ctx.detailsModeles?.(ids.filter((id) => !consulte.modeles.some((m) => m.id === id))) ?? []);
      const dem = (r.appels ?? []).filter((a) => a.nom === "consulter"), voulues = dem.flatMap((a) => (Array.isArray(a.args?.donnees) ? a.args.donnees : [])).map(String);
      const semaine = dem.map((a) => a.args?.semaine).find(Boolean);
      // v0.202 : compétences des programmes, pour une discipline, un niveau et des mots (redemandées si la question change)
      const q = dem.map((a) => ({ discipline: a.args?.discipline, niveau: a.args?.niveau, recherche: a.args?.recherche })).find((x) => x.discipline || x.recherche) ?? {}, cleQ = JSON.stringify(q);
      const recues = ctx.detailsDonnees?.(voulues.map((n) => (/^fin/i.test(n) ? "finDePeriode" : n)).filter((n) => !(n in consulte) || (n === "journal" && semaine && consulte.journal?.demande !== semaine) || (n === "competences" && consulte.competences?.demande !== cleQ)), semaine, q) ?? {};
      if (recues.journal && semaine) recues.journal.demande = semaine;
      if (recues.competences) recues.competences.demande = cleQ;
      r.appels = (r.appels ?? []).filter((a) => a.nom !== "consulter");
      if ((!neufs.length && !Object.keys(recues).length) || r.appels.length || tour === 2) break;
      consulte.modeles.push(...neufs); Object.assign(consulte, recues);
      if (recues.finDePeriode?.disciplines) pointPeriode = recues.finDePeriode;
      const vus = [...Object.keys(recues).map((k) => LUS[k]).filter(Boolean), neufs.length ? "les réglages du modèle à imprimer" : ""].filter(Boolean);
      suivre(`Consulté : ${vus.join(", ") || "tes données"}`, "Je reprends avec ces informations…");
    }
    if (!r.erreur) r.cout = cout;
    // v0.181 : tour de correction. Les changements proposés sont essayés à blanc ; s'il y en a d'impossibles (identifiant
    // inconnu, champ manquant, élément déjà fait…), l'assistant reçoit les raisons et refait sa proposition, une fois.
    // essai à blanc d'une réponse : la liste des changements impossibles, et « bons » = combien passent
    const rates = (rep) => { let bons = 0; const E = (rep.appels ?? []).flatMap((a) => { const ops = versChangements({ nom: a.nom, args: demasquer(a.args ?? {}) }, pg); if (!ops?.length || !ctx.essayerApercu) return [];
      return ctx.essayerApercu(ops).map((l, i) => (l.etat === "erreur" ? `- ${ops[i].type} ${ops[i].action} ${ops[i].id ?? ""} : ${l.erreur}` : (bons++, null))).filter(Boolean); }); E.bons = bons;
      // v0.215 : un emploi du temps touché créneau par créneau est comparé aux horaires officiels avant d'être montré
      const tous = (rep.appels ?? []).flatMap((a) => versChangements({ nom: a.nom, args: demasquer(a.args ?? {}) }, pg) ?? []);
      if (tous.some((o) => o.type === "edt") && ctx.bilanEdtApres) { const b = ctx.bilanEdtApres(tous);
        if (b && (b.ecarts.length || b.nonClasse.length)) { E.bilan = b; E.push(...b.ecarts.map((x) => `- horaires officiels ${b.niveau} non respectés : ${x}`), ...b.nonClasse.map((x) => `- discipline inconnue de l'app, comptée nulle part : ${x}`)); } }
      // v0.246 : séances prévues pendant un événement ajouté ou déplacé, ni décalées ni vidées : Turing les reprend avant de montrer
      if (ctx.seancesTouchees) { const T = ctx.seancesTouchees(tous);
        if (T.length) { E.souple = true; E.calendrier = true; E.push(...T.slice(0, 16).map((x) => `- l'événement « ${x.evt} » (${x.quand}) tombe sur la séance ${x.id} : ${x.discipline} à ${x.debut}${x.contenu ? `, « ${x.contenu} »` : ""}. Si elle n'a pas lieu : journal modifier, id ${x.id}, statut reporter (elle passe au prochain cours de ${x.discipline} et les suivantes glissent d'un cours). Si elle a lieu quand même, ne la change pas et dis-le.`)); } }
      // v0.219 : créneaux qui se chevauchent après la proposition
      if (tous.some((o) => o.type === "edt" || o.type === "journal") && ctx.chevauchementsApres) { const C = ctx.chevauchementsApres(tous);
        if (C.length) { E.souple = true; E.push(...C.slice(0, 12).map((x) => `- deux créneaux se chevauchent : ${x}. Change les heures pour qu'ils se suivent.`)); } }
      return E; };
    // v0.225 : ce que l'app a vérifié sur la proposition finale, gardé sur la carte pour que la prof le voie
    // (lu = la page et les données envoyées, corrige = points repris au tour de correction, ok = contrôles passés, reste = ce qui cloche encore).
    let repris = 0;
    const controle = (rep) => { const tous = (rep.appels ?? []).flatMap((a) => versChangements({ nom: a.nom, args: demasquer(a.args ?? {}) }, pg) ?? []);
      if (!tous.length || !ctx.essayerApercu) return null;
      const ko = ctx.essayerApercu(tous).filter((l) => l.etat === "erreur").length, n = tous.length - ko; if (!n) return null;
      const page = ctx.nomAdresse?.(location.hash) || ctx.nomAdresse?.(`#/${location.hash.split("/")[1] || ""}`) || "";
      const v = { lu: [page ? `la page ${page}` : "", ...Object.keys(LUS).filter((k) => k in consulte).map((k) => LUS[k])].filter(Boolean), corrige: repris, ok: [`${n} changement${n > 1 ? "s" : ""} testé${n > 1 ? "s" : ""}`], reste: [] };
      if (tous.some((o) => o.type === "edt" || o.type === "journal" || o.type === "emploi") && ctx.chevauchementsApres) { const C = ctx.chevauchementsApres(tous);
        if (C.length) v.reste.push(...C.slice(0, 3).map((x) => ({ t: "Deux créneaux se chevauchent", d: x }))); else v.ok.push("aucun chevauchement"); }
      // v0.246 : une journée entière prise par un événement : ses séances doivent être décalées (ou Turing dit qu'elles ont lieu)
      if (ctx.seancesTouchees && tous.some((o) => o.type === "evenement")) { const T = ctx.seancesTouchees(tous), F = T.filter((x) => x.fort);
        const parEvt = new Map(); for (const x of F) parEvt.set(`${x.evt} · ${x.quand}`, [...(parEvt.get(`${x.evt} · ${x.quand}`) ?? []), x]);
        for (const [k, L] of parEvt) v.reste.push({ t: `${L.length} séance${L.length > 1 ? "s" : ""} pendant « ${k.split(" · ")[0]} »`, d: `${k.split(" · ")[1]} : ${L.map((x) => `${x.discipline} ${x.debut.replace(":", "h")}`).join(", ")}, ni décalée${L.length > 1 ? "s" : ""} ni rattrapée${L.length > 1 ? "s" : ""}` });
        const rep = tous.filter((o) => o.type === "journal" && /report/i.test(String(o.champs?.statut ?? ""))).length;
        if (!F.length) v.ok.push(rep ? `${rep} séance${rep > 1 ? "s" : ""} décalée${rep > 1 ? "s" : ""} au prochain cours` : "aucune séance prévue pendant ces événements"); }
      // v0.245 : demande « alterner, pas 2 h de la même matière » : vérifiée sur les jours que la prof va voir, pas seulement sur la base
      if (tous.some((o) => o.type === "edt" || o.type === "emploi" || o.type === "journal") && ctx.enchainementsApres) {
        const org = tous.flatMap((o) => (Array.isArray(o.champs?.organisation) ? o.champs.organisation : [])).map((x) => parseInt(x?.dureeMax ?? x?.duree, 10)).filter((n) => n >= 20 && n <= 120);
        const max = org.length ? Math.max(...org) : 60, demande = /altern|affil[ée]e|encha[iî]n|m[eê]me mati[eè]re|\b2 ?h\b|deux heures|trop long|moins long/i.test(texte);
        const E = ctx.enchainementsApres(tous, max), L = E.apres.filter((x) => demande || !E.avant.has(x));
        if (L.length) v.reste.push(...L.slice(0, 4).map((x) => ({ t: "Même matière trop longtemps", d: `${x}${E.avant.has(x) ? ", rien n'a changé ce jour-là" : ""}` })));
        else if (demande) v.ok.push(`pas plus de ${max} min d'affilée dans la même matière`); }
      if (tous.some((o) => o.type === "edt" || o.type === "emploi") && ctx.bilanEdtApres) { const b = ctx.bilanEdtApres(tous);
        if (b) { const neufs = new Set(b.ecarts);
          if (b.tous.length || b.nonClasse.length) v.reste.push(...b.tous.slice(0, 4).map((x) => ({ t: "Il reste un écart", d: `${x}${neufs.has(x) ? "" : ", déjà là avant"}` })), ...b.nonClasse.slice(0, 2).map((x) => ({ t: "Discipline non comptée", d: x })));
          else v.ok.push(`horaires officiels du ${b.niveau} respectés`); } }
      return v; };
    if (!r.erreur) {
      // v0.231 : deux passes de correction au plus ; la seconde seulement si la première a amélioré la proposition et qu'il reste des points
      let E = rates(r);
      for (let passe = 0; passe < 2 && E.length && !r.erreur; passe++) {
        const suite = [...messages, { role: "model", texte: masquer(`${r.texte || ""}\n[Changements proposés : ${JSON.stringify((r.appels ?? []).filter((a) => a.nom === "proposer_changements").map((a) => a.args)).slice(0, 3000)}]`) },
          { role: "user", texte: masquer(`Message automatique de l'app : ${E.calendrier ? `ta proposition a ${E.length} point(s) à reprendre : changements impossibles (la prof ne les verra pas) ou séances prévues pendant un événement, qui ne peuvent pas rester telles quelles sans que tu le dises.` : `${E.length} changement(s) de ta proposition sont impossibles et la prof ne les verra pas.`}\n${E.slice(0, 20).join("\n")}\n${E.bilan ? `Pour l'emploi du temps : respecte les horaires officiels du ${E.bilan.niveau} à 15 minutes près (${E.bilan.heures.join(" ; ")}), avec les noms exacts des disciplines (${E.bilan.matieres.join(" ; ")}), et garde les récréations. ` : ""}Refais ta proposition complète avec proposer_changements : garde ce qui marchait, corrige ou retire ce qui est impossible, et donne bien les champs à changer pour chaque changement. Ton message doit décrire seulement ce que tu fais vraiment.`) }];
        const nb = (r.appels ?? []).flatMap((a) => versChangements({ nom: a.nom, args: a.args ?? {} }, pg) ?? []).length;
        suivre(passe ? `Corrigé ${repris} point${repris > 1 ? "s" : ""}` : `Proposition reçue : ${nb} changement${nb > 1 ? "s" : ""}`, passe ? `Je reprends ${E.length > 1 ? `les ${E.length} points qui restent` : "le point qui reste"}…` : `Je corrige ${E.length} point${E.length > 1 ? "s" : ""} avant de te la montrer…`);
        let r2; try { r2 = await appeler({ messages: suite, contexte: avecConsulte(), ...(lourd ? { effort: "haut" } : {}) }); } catch (e) { if (e?.code === "arrete") r = { erreur: "arrete" }; r2 = { erreur: "reseau" }; }
        if (r2.erreur) break;
        r2.appels = (r2.appels ?? []).filter((a) => a.nom !== "consulter"); r2.cout = (r.cout ?? 0) + (r2.cout ?? 0); if (r2.credits) r.credits = r2.credits;
        const E2 = rates(r2);
        if (E2.length < E.length && (E2.bons >= E.bons || ((E.bilan || E.souple) && E2.bons > 0)) && (r2.appels.length || r2.texte)) { r = { ...r2, credits: r.credits }; repris += E.length - E2.length; E = E2; }
        else { r.cout = r2.cout; break; }
      }
    }
    // v0.231 : enchaînement. Une demande trop grande pour une réponse (des fiches pour chaque cours de la semaine…) : Turing fait
    // une première partie et appelle « continuer » ; l'app le relance aussitôt, huit fois au plus, et réunit tout dans une seule
    // réponse, relue pas à pas. Arrêter pendant l'enchaînement garde ce qui est déjà prêt.
    let garde = false;
    if (!r.erreur && (r.appels ?? []).some((x) => x.nom === "continuer")) {
      const texte0 = r.texte, acc = []; let cout2 = r.cout ?? 0, credits = r.credits;
      const resume = (x) => (x.nom === "proposer_fiche" ? `fiche « ${x.args?.titre ?? ""} »${x.args?.creneau ? ` pour le créneau ${x.args.creneau}` : ""}` : x.nom === "proposer_changements" ? (x.args?.changements ?? []).map((c) => `${c.type} ${c.action} ${c.id ?? ""}${c.fiche ? ` (fiche ${c.fiche})` : ""}`).join(", ") : x.nom);
      for (let suite = 0; suite < 8 && (r.appels ?? []).some((x) => x.nom === "continuer"); suite++) {
        acc.push(...r.appels.filter((x) => x.nom !== "continuer"));
        const nf = acc.filter((x) => x.nom === "proposer_fiche").length, reste = String(r.appels.find((x) => x.nom === "continuer")?.args?.reste ?? "").slice(0, 80);
        suivre(nf ? `${nf} fiche${nf > 1 ? "s" : ""} prête${nf > 1 ? "s" : ""}` : `Première partie prête (${acc.length})`, `Je continue${reste ? ` : ${reste}` : ""}…`);
        const suiteM = [...messages, { role: "model", texte: masquer(`${texte0 || ""}\n[Déjà proposé par toi, à ne pas refaire : ${acc.map(resume).join(" ; ").slice(0, 5000)}]`) },
          { role: "user", texte: "Message automatique de l'app : continue là où tu t'es arrêté, dans l'ordre, sans refaire ce qui est déjà proposé. S'il en reste encore après cette réponse, appelle de nouveau continuer ; quand tout est couvert, ne l'appelle plus." }];
        let r2; try { r2 = await appeler({ messages: suiteM, contexte: avecConsulte(), ...(lourd ? { effort: "haut" } : {}) }); } catch (e) { r2 = { erreur: e?.code || "reseau" }; }
        if (r2.erreur) { garde = true; r = { ...r, appels: [] }; break; }
        cout2 += r2.cout ?? 0; if (r2.credits) credits = r2.credits;
        r = { ...r2, appels: (r2.appels ?? []).filter((x) => x.nom !== "consulter") };
      }
      r = { ...r, texte: texte0 || r.texte, appels: [...acc, ...(r.appels ?? []).filter((x) => x.nom !== "continuer")], cout: cout2, credits };
    }
    // v0.244 : la même fiche proposée plusieurs fois (même titre, même numéro de séance), souvent d'un tour d'enchaînement
    // à l'autre, n'est gardée qu'une fois.
    if (!r.erreur && r.appels) { const vus = new Set(); r.appels = r.appels.filter((x) => { if (x.nom !== "proposer_fiche" || !normTitre(x.args?.titre)) return true;
      const k = `${normTitre(x.args.titre)}|${String(x.args.numSeance ?? "").trim()}`; if (vus.has(k)) return false; vus.add(k); return true; }); }
    let verif = null; if (!r.erreur) { try { verif = controle(r); } catch { verif = null; } }
    if (stop && !garde) r = { erreur: "arrete" };
    enCours = false; arret = null; suivi = [];
    if (r.credits) { solde = r.credits; ecrireJSON(CLE_SOLDE, solde); }
    if (r.erreur && rev) { conv.messages.pop(); rev.retour(); if (pas) { pas.attente = false; pas.erreur = r.erreur === "arrete" ? "" : ERREURS[r.erreur] ?? ERREURS.ia_erreur; } return dessiner(); }
    if (r.erreur) {
      // Arrêtée par la prof : rien n'est gardé, sa demande revient dans le champ, sans message d'erreur
      if (r.erreur !== "arrete") { echec = { code: r.erreur, demande: masquer(texte), ...trace() }; erreur = ERREURS[r.erreur] ?? ERREURS.ia_erreur; }
      conv.messages.pop(); // la demande et ses pièces jointes restent dans le champ pour réessayer
      pieces = jointes;
      if (!conv.messages.length) conv.titre = "";
      dessiner(); el.querySelector("textarea").value = texte; return;
    }
    // Un outil qui touche la page ou un contenu existant devient des changements en aperçu ; sinon une carte à ajouter,
    // qui retient la fiche ou l'évaluation ouverte au moment de la demande (la prof peut changer de page ensuite).
    const cartes = (r.appels ?? []).filter((a) => TYPE_OUTIL[a.nom] || a.nom === "proposer_changements" || a.nom === "proposer_ouverture" || a.nom === "proposer_impression" || (a.nom === "proposer_document" && ctx.documentIA) || (a.nom === "proposer_rangement" && ctx.rangementIA)).map((a) => {
      const args = demasquer(a.args ?? {}), ops = versChangements({ nom: a.nom, args }, pg);
      if (a.nom === "proposer_impression") { const m = ctx.modeleRegle?.(String(args.modele ?? ""), args.reglages);
        return { type: "impression", args: { modele: String(args.modele ?? ""), titre: String(args.titre ?? "").slice(0, 100), reglages: (Array.isArray(args.reglages) ? args.reglages : []).filter((x) => x && x.cle != null).slice(0, 30).map((x) => ({ cle: String(x.cle), valeur: x.valeur })) }, nom: m?.nom ?? "", seed: Math.floor(Math.random() * 1e9), etat: "" }; }
      if (a.nom === "proposer_rangement") return { type: "rangement", args: { dossiers: (Array.isArray(args.dossiers) ? args.dossiers : []).slice(0, 30).map((x) => ({ nom: String(x?.nom ?? "").slice(0, 60), documents: (Array.isArray(x?.documents) ? x.documents : []).map(String).slice(0, 200) })) }, plan: ctx.rangementIA(args), etat: "" };
      if (a.nom === "proposer_document") { const contenu = String(args.contenu ?? "").slice(0, 40000);
        return { type: "document", args: { titre: String(args.titre ?? "").slice(0, 120), contenu }, doc: ctx.documentIA({ ...args, contenu }), etat: "" }; }
      if (a.nom === "proposer_ouverture") { const regle = ctx.outilRegle?.(String(args.adresse ?? ""), args.reglages);
        return { type: "ouvrir", args: { adresse: String(args.adresse ?? ""), raison: String(args.raison ?? "").slice(0, 120) }, nom: ctx.nomAdresse?.(args.adresse) ?? "", etat: "", ...(regle ? { reglages: regle.valeurs, resume: regle.resume } : {}) }; }
      if (ops) { const recus = ops.some((o) => o.type === "appel" || o.type === "comportement") ? [...new Set(JSON.stringify(a.args ?? {}).match(/[ÉE]l[èe]ve \d+/g) ?? [])].slice(0, 12) : [];
        return { type: "changements", titre: String(args.resume ?? args.titre ?? "").slice(0, 80), ops, lignes: [], ...(recus.length ? { recus } : {}) }; }
      if (a.nom === "proposer_evaluation" && String(args.sujet ?? "").trim() && ctx.documentIA) { const t = String(args.titre ?? "Évaluation").slice(0, 100), cor = String(args.corrige ?? "").trim();
        return { type: "evaluation", args, etat: "", onglet: "sujet", docs: { sujet: ctx.documentIA({ titre: `${t} · sujet`, contenu: String(args.sujet).slice(0, 30000) }), ...(cor ? { corrige: ctx.documentIA({ titre: `${t} · corrigé`, contenu: cor.slice(0, 30000) }) } : {}) } }; }
      return { type: TYPE_OUTIL[a.nom], args, etat: "" };
    }).filter((c) => !(c.type === "ouvrir" && !c.reglages && c.args.adresse === location.hash)).filter((c) => (c.type === "ouvrir" || c.type === "impression" ? c.nom : c.type === "document" ? c.args.contenu.trim() : c.type === "changements" ? c.ops.length : c.type === "evaluation" ? c.args.items?.length : c.type === "mot" ? c.args.texte : c.type === "rangement" ? c.plan?.n : true));
    // v0.234 : le point de fin de période consulté pendant ce tour s'affiche en tête, tel que l'app l'a calculé.
    if (pointPeriode) cartes.unshift({ type: "periode", p: { periode: pointPeriode.periode, jours: pointPeriode.joursDeClasseRestants, L: pointPeriode.disciplines.map((x) => ({ d: x.discipline, n: x.objectifs, f: x.faits, prevus: x.restants.filter((o) => o.prevuLe).length })) } });
    // v0.178 : jamais de réponse vide. Des changements que la page ne sait pas lire sont dits, pas avalés.
    const perdus = (r.appels ?? []).some((a) => a.nom === "proposer_changements") && !cartes.some((c) => c.type === "changements");
    let reponse = demasquer(r.texte || "");
    if (perdus && !cartes.length) reponse = "Je n'ai pas réussi à préparer ces changements. Redis-moi ce que tu veux changer, en nommant l'élément.";
    if (rev && !cartes.length) { conv.messages.pop(); rev.retour(); if (pas) { pas.attente = false; pas.erreur = reponse ? `Turing n'a rien changé : ${reponse}` : "Turing n'a rien proposé de nouveau. Redis ce que tu veux changer, plus précisément."; } return dessiner(); }
    if (!reponse && !cartes.length) { r = { erreur: "ia_vide" }; erreur = ERREURS.ia_vide; conv.messages.pop(); pieces = jointes; if (!conv.messages.length) conv.titre = ""; dessiner(); el.querySelector("textarea").value = texte; return; }
    if (rev) { conv.messages.pop(); return fusionnerRevision(rev, cartes, reponse, r.cout); }
    const choix = (Array.isArray(r.choix) ? r.choix : []).map((x) => demasquer(String(x)).slice(0, 80)).filter(Boolean).slice(0, 4);
    const tr = trace();
    conv.messages.push({ role: "model", texte: reponse, cartes, base: cx.base, cout: r.cout, ...(choix.length ? { choix } : {}) });
    traces.set(conv.messages[conv.messages.length - 1], tr);
    const mi = conv.messages.length - 1;
    cartes.forEach((c, ci) => { if (c.type === "changements") c.lignes = ctx.apercevoir(`${conv.id}:${mi}:${ci}`, c.ops); });
    { const c = cartes.find((x) => x.type === "changements"); if (c && verif) c.verif = verif; }
    { const plan = planDe(cartes); if (plan) conv.messages[mi].plan = plan; }
    // Cahier journal, devoirs : si la prof regarde un autre jour que celui qui change, la page va sur le jour modifié.
    { const page = location.hash.split("/")[1] || "", L = cartes.flatMap((c) => (c.type === "changements" ? c.lignes ?? [] : [])).filter((l) => l.etat !== "erreur" && l.hash?.startsWith(`#/${page}/`));
      if (["journal", "devoirs"].includes(page) && L.length && !L.some((l) => l.hash === location.hash)) ctx.allerA(L[0].hash);
      // v0.202 : sur l'emploi du temps, un changement daté s'affiche en vue Détaillé, sur la semaine changée
      const T = cartes.flatMap((c) => (c.type === "changements" ? c.lignes ?? [] : [])).filter((l) => l.etat !== "erreur");
      const jours = T.filter((l) => /^#\/journal\/\d{4}-/.test(l.hash ?? "")).map((l) => l.hash).sort();
      if (page === "edt" && jours.length && !T.some((l) => l.hash === "#/edt")) ctx.allerA(jours[0]); }
    garder(conv); dessiner();
  }

  // ---------- v0.184 : pas à pas (carte plan + fenêtre) ----------
  let pas = null; // fenêtre ouverte : { mi, e (étape affichée, = nombre d'étapes pour l'écran de fin), non (lignes décochées), box }
  const cleL = (mi, ci, i) => `${conv.id}:${mi}:${ci}:${i}`;
  // attente (aperçu en place) | perdu (aperçu disparu, page rechargée) | ok | non
  function etatEtape(m, mi, et) {
    if (et.carte != null) { const c = m.cartes[et.carte];
      return c.type === "impression" ? (c.pas === "ok" ? "ok" : c.pas === "non" ? "non" : "attente") : c.etat === "ajoute" ? "ok" : c.etat === "ignore" ? "non" : "attente"; }
    const E = et.lignes.map(([ci, i]) => { const l = m.cartes[ci].lignes[i]; return l.etat === "attente" ? (ctx.etatApercu(cleL(mi, ci, i)) === "attente" ? "attente" : "perdu") : l.etat; });
    return E.includes("attente") ? "attente" : E.includes("perdu") ? "perdu" : E.includes("valide") ? "ok" : "non";
  }
  function resumeEtape(m, et, etat) {
    if (et.carte != null) { const c = m.cartes[et.carte];
      return etat === "non" ? "Passé" : c.type === "mot" ? (etat === "ok" ? "dans À imprimer" : "prêt à imprimer") : c.type === "impression" ? (c.nom || "") : (c.args?.titre || ""); }
    const L = et.lignes.map(([ci, i]) => m.cartes[ci].lignes[i]), n = (etat === "ok" ? L.filter((l) => l.etat === "valide") : L).length;
    if (etat === "non") return L.some((l) => l.etat === "annule") ? "Annulé" : "Passé";
    if (L.length === 1 && L[0].apres && et.nom) return L[0].apres.length > 64 ? `${L[0].apres.slice(0, 62)}…` : L[0].apres; // une tâche = un objet : ce qu'il contient
    return et.g === "calendrier" ? pluriel(n, "date notée", "dates notées") : et.g === "retirer" ? pluriel(n, "séance retirée", "séances retirées")
      : et.g === "rattrapage" ? pluriel(n, "séance replacée", "séances replacées") : et.g === "decaler" ? pluriel(n, "séance décalée", "séances décalées") : pluriel(n, "changement", "changements");
  }
  // act : ok (valide ce qui est en attente, sauf les lignes décochées qui sont refusées) | non | annuler
  function agirEtape(mi, e, act, sauf = new Set()) {
    const m = conv.messages[mi], et = m.plan.etapes[e]; if (!et) return;
    if (et.carte != null) {
      const c = m.cartes[et.carte], k = `${mi}:${et.carte}`;
      if (c.type === "impression") c.pas = act === "ok" ? "ok" : act === "non" ? "non" : "";
      else if (act === "ok") { if (c.etat !== "ajoute") { c.etat = ""; agirCarte(k, "ajouter"); } }
      else if (act === "non") { if (c.etat !== "ajoute") c.etat = "ignore"; }
      else if (c.etat === "ajoute") agirCarte(k, "annuler"); else c.etat = "";
      return;
    }
    const oui = [], non = [], defaire = [];
    for (const [ci, i] of et.lignes) {
      const l = m.cartes[ci].lignes[i], cle = cleL(mi, ci, i), vif = ctx.etatApercu(cle);
      if (act === "annuler") { if (l.etat === "valide" && vif === "valide") { defaire.push(cle); l.etat = "annule"; } }
      else if (l.etat === "attente" && vif === "attente") { if (act === "ok" && !sauf.has(`${ci}:${i}`)) { oui.push(cle); l.etat = "valide"; } else { non.push(cle); l.etat = "refuse"; } }
    }
    if (oui.length) ctx.validerApercu(oui);
    if (non.length) ctx.refuserApercu(non);
    if (defaire.length) ctx.annulerApercu(defaire);
  }
  function agirPlan(mi, act, e = null, muet = false) {
    const m = conv.messages[mi]; if (!m?.plan) return;
    const E = m.plan.etapes, etats = E.map((et) => etatEtape(m, mi, et));
    if (act === "pas") return ouvrirPas(mi, e == null ? null : +e);
    if (act === "plan-ok" || act === "plan-non") E.forEach((et, i) => { if (etats[i] === "attente") agirEtape(mi, i, act === "plan-ok" ? "ok" : "non"); });
    else if (act === "plan-annuler") E.forEach((et, i) => { if (etats[i] === "ok" && (e == null || +e === i)) agirEtape(mi, i, "annuler"); });
    else if (act === "plan-revoir") m.cartes.forEach((c, ci) => { if (c.type !== "changements") return;
      const perdu = c.lignes.map((l, i) => l.etat === "attente" && !ctx.etatApercu(cleL(mi, ci, i)));
      if (!perdu.some(Boolean)) return;
      const res = ctx.apercevoir(`${conv.id}:${mi}:${ci}`, c.ops.map((o, i) => (perdu[i] ? o : null)));
      c.lignes = c.lignes.map((l, i) => (perdu[i] ? res[i] : l)); });
    garder(conv); if (!muet) dessiner();
  }
  // Une étape validée peut-elle encore être annulée ? (les aperçus et les annulations vivent en mémoire)
  const annulable = (m, mi, et) => (et.carte != null ? (m.cartes[et.carte].type === "impression" || annulations.has(m.cartes[et.carte]))
    : et.lignes.some(([ci, i]) => m.cartes[ci].lignes[i].etat === "valide" && ctx.etatApercu(cleL(mi, ci, i)) === "valide"));
  function planHTML(m, mi) {
    journeesEdt = ctx.journees?.() === "edt";
    const E = m.plan.etapes, etats = E.map((et) => etatEtape(m, mi, et));
    const attente = etats.includes("attente"), perdu = !attente && etats.includes("perdu"), faits = etats.filter((x) => x === "ok").length;
    return `<div class="ia-carte ia-plan ${attente ? "ia-vivant" : faits ? "fait" : ""}">
      <div class="ia-c-h"><span class="ia-chg-ic">${picto("sparkles")}</span> <span>${esc(m.plan.titre)}</span><span class="sp"></span><small>${E.length} étapes</small></div>
      <ol class="ia-plan-l">${E.map((et, i) => `<li class="${etats[i]}"><span class="n">${etats[i] === "ok" ? picto("check") : etats[i] === "non" ? picto("x") : i + 1}</span><b>${esc(nomEtape(et))}</b><em>${esc(resumeEtape(m, et, etats[i]))}</em>${etats[i] === "ok" && annulable(m, mi, et) ? `<button class="link" data-plan="${mi}" data-e="${i}" data-act="plan-annuler" title="Annuler cette étape">Annuler</button>` : ""}</li>`).join("")}</ol>
      ${(m.revisions ?? []).map((r) => `<p class="ia-note">${picto("pencil")} Étape ${r.etape} refaite à ta demande : « ${esc(r.demande.length > 90 ? `${r.demande.slice(0, 88)}…` : r.demande)} »</p>`).join("")}
      ${m.plan.impossibles ? `<p class="ia-note">${picto("info")} ${pluriel(m.plan.impossibles, "changement impossible laissé de côté", "changements impossibles laissés de côté")}.</p>` : ""}
      ${attente ? `<p class="ia-note">${picto("info")} Rien n'est enregistré tant que tu n'as pas validé.</p>` : ""}
      <div class="ia-c-a">${attente ? `<span class="colle"><button class="primary small" data-plan="${mi}" data-act="pas">${picto("list-ordered")} Voir pas à pas</button><button class="ghost small" data-plan="${mi}" data-act="plan-ok">${picto("check")} Tout valider</button><button class="ghost small" data-plan="${mi}" data-act="plan-non">Refuser</button></span>`
        : perdu ? `<button class="ghost small" data-plan="${mi}" data-act="plan-revoir">${picto("sparkles")} Revoir l'aperçu</button>`
        : `${faits ? `<span class="ia-ok">${picto("circle-check")} ${pluriel(faits, "étape validée", "étapes validées")}</span>` : `<span class="ia-chg-rien">Aucun changement appliqué</span>`}<span class="sp"></span><button class="ghost small" data-plan="${mi}" data-act="pas">Revoir</button>`}</div>
    </div>`;
  }

  const VUES = new Map(); // « conversation:message:étape » -> { avant, apres } (gardé après validation, le temps de la session)
  function ouvrirPas(mi, e = null) {
    const m = conv.messages[mi]; if (!m?.plan) return;
    pas?.box.remove();
    const box = document.createElement("div"); box.className = "ia-pas no-print"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", `Pas à pas : ${m.plan.titre}`);
    document.body.append(box);
    box.addEventListener("pointerdown", () => ctx.origine?.(conv), true);
    const premier = m.plan.etapes.findIndex((et) => etatEtape(m, mi, et) === "attente");
    pas = { mi, e: e ?? (premier < 0 ? m.plan.etapes.length : premier), non: new Set(), box };
    box.onclick = clicPas; box.oninput = saisiePas;
    box.onsubmit = (ev) => { ev.preventDefault(); lancerRevision(); };
    box.onkeydown = (ev) => { if (ev.key === "Enter" && !ev.shiftKey && ev.target.matches?.("[data-revision]")) { ev.preventDefault(); lancerRevision(); } };
    dessinerPas();
  }
  function fermerPas() { if (!pas) return; pas.box.remove(); pas = null; dessiner(); }
  // ---------- v0.244 : refaire une étape sans quitter le pas à pas ----------
  // Kiara (2026-12-10) : « à l'étape 6, si ce qu'il a prévu ne nous convient pas, un moyen, sans quitter cet espace,
  // de lui faire modifier cette étape (les suivantes, si elles sont impactées, doivent être prises en compte) ».
  // L'étape en attente est retirée de l'aperçu, Turing la refait avec la demande de la prof et refait aussi les étapes
  // suivantes qu'elle touche ; les étapes validées ou passées ne bougent pas.
  const vivantes = (m, mi) => m.cartes.flatMap((c, ci) => (c.type === "changements" ? c.lignes.map((l, i) => [l, cleL(mi, ci, i)]) : []))
    .filter(([l, k]) => l.etat === "attente" && ctx.etatApercu(k) === "attente");
  function lignesVivantes(m, mi, et) { return et.carte != null ? [] : et.lignes.map(([ci, i]) => [m.cartes[ci].lignes[i], cleL(mi, ci, i)]).filter(([l, k]) => l.etat === "attente" && ctx.etatApercu(k) === "attente"); }
  function preparerRevision(rev) {
    const m = conv.messages[rev.mi], et = m.plan.etapes[rev.e];
    const avant = vivantes(m, rev.mi), L = lignesVivantes(m, rev.mi, et);
    if (L.length) { ctx.refuserApercu(L.map(([, k]) => k)); L.forEach(([l]) => (l.etat = "refuse")); }
    // Refuser l'étape peut défaire des lignes posées par-dessus elle (mêmes objets, v0.240) : on les retient pour les remettre.
    rev.touchees = avant.filter(([l, k]) => !L.some(([x]) => x === l) && ctx.etatApercu(k) !== "attente").map(([l]) => l);
    rev.etape = L.map(([l]) => l);
    return () => { [...rev.etape, ...rev.touchees].forEach((l) => { if (l.etat !== "valide") l.etat = "attente"; }); agirPlan(rev.mi, "plan-revoir", null, true); garder(conv); };
  }
  // Ce qui permet de dire qu'une nouvelle étape remplace une ancienne : même fiche (créneau, titre, séance), même tâche, même sorte.
  function cleEtape(et, C) {
    if (et.carte != null) { const c = C[et.carte]; return { t: c.type, titre: normTitre(c.args?.titre), creneau: String(c.args?.creneau ?? ""), seance: String(c.args?.seance ?? "") }; }
    return { t: "l", g: et.g, nom: normTitre(et.nom), ids: new Set(et.lignes.map(([ci, i]) => C[ci].ops[i]).filter((o) => o.id).map((o) => `${o.type}:${o.id}`)) };
  }
  const memeEtape = (a, b) => a.t === b.t && (a.t === "fiche" ? !!((a.creneau && a.creneau === b.creneau) || (a.titre && a.titre === b.titre) || (a.seance && a.seance === b.seance))
    : a.t !== "l" ? true : a.nom && b.nom ? a.nom === b.nom : a.g === b.g || [...a.ids].some((x) => b.ids.has(x)));
  function texteRevision(m, mi, e, demande) {
    const E = m.plan.etapes, etats = E.map((et) => etatEtape(m, mi, et));
    const lignesDe = (et, n) => et.lignes.map(([ci, i]) => { const o = m.cartes[ci].ops[i], l = m.cartes[ci].lignes[i];
      return n ? `- ${JSON.stringify({ type: o.type, action: o.action, ...(o.id ? { id: o.id } : {}), ...(o.etape ? { etape: o.etape } : {}), ...o.champs })}` : `- ${l.lib}${l.apres ? ` : ${l.apres}` : ""}`; }).join("\n");
    const ficheCourte = (a) => [a.titre && `« ${a.titre} »`, a.discipline, a.creneau && `créneau ${a.creneau}`, a.seance && `séance ${a.seance}`].filter(Boolean).join(", ");
    const decrire = (et, i, plein) => { const t = `Étape ${i + 1} « ${nomEtape(et)} »`;
      if (et.carte == null) return `${t} :\n${lignesDe(et, plein)}`.slice(0, plein ? 3500 : 700);
      const c = m.cartes[et.carte];
      return c.type === "fiche" ? `${t} : fiche ${plein ? JSON.stringify(c.args).slice(0, 3500) : ficheCourte(c.args)}` : `${t} : ${resumeCarte(c).slice(0, plein ? 3500 : 400)}`; };
    const suite = E.map((et, i) => (i > e && etats[i] === "attente" ? decrire(et, i, false) : "")).filter(Boolean);
    const faites = E.map((et, i) => (i !== e && (etats[i] === "ok" || etats[i] === "non") ? `${i + 1}. ${nomEtape(et)} (${etats[i] === "ok" ? "validée" : "passée"})` : "")).filter(Boolean);
    return [`Message de l'app : la prof relit ta proposition « ${m.plan.titre} » étape par étape et veut modifier l'étape ${e + 1}.`,
      `Sa demande : « ${demande} »`, "",
      `L'étape ${e + 1} telle que tu l'avais proposée (elle est retirée, tu la refais) :`, decrire(E[e], e, true), "",
      suite.length ? `Étapes suivantes, encore en attente de sa validation (elles restent telles quelles si tu ne les refais pas) :\n${suite.join("\n")}\n` : "",
      faites.length ? `Étapes déjà validées ou passées, à ne pas refaire ni toucher : ${faites.join(" ; ")}\n` : "",
      `Refais l'étape ${e + 1} en entier selon sa demande, avec les mêmes outils (proposer_fiche, proposer_changements…). Si sa demande oblige à changer une étape suivante (même créneau, même séance, suite logique, horaires), refais aussi cette étape en entier, en gardant le même nom d'étape (champ etape) ou, pour une fiche, le même créneau. Ne propose pas les étapes qui ne changent pas. Dans ton message, dis en une ou deux phrases ce que tu as changé.`].filter((x) => x !== "").join("\n");
  }
  function lancerRevision() {
    if (!pas || enCours) return;
    const ta = pas.box.querySelector("[data-revision]"), demande = String(ta?.value ?? pas.saisie ?? "").trim().slice(0, 800); if (!demande) return ta?.focus();
    const { mi, e } = pas, m = conv.messages[mi]; if (etatEtape(m, mi, m.plan.etapes[e]) !== "attente") return;
    pas.saisie = demande; pas.erreur = ""; pas.attente = true;
    envoyer(texteRevision(m, mi, e, demande), { mi, e, demande }).finally(() => { if (pas?.attente) { pas.attente = false; dessinerPas(); } });
  }
  function fusionnerRevision(rev, cartes, reponse, cout) {
    const { mi, e } = rev, m = conv.messages[mi]; if (!m?.plan) return dessiner();
    const E = m.plan.etapes, base = m.cartes.length, tout = [...m.cartes, ...cartes];
    // Brouillon des nouvelles étapes (avant l'aperçu) pour savoir quelles étapes en attente elles remplacent.
    cartes.forEach((c) => { if (c.type === "changements") c.lignes = c.ops.map((o) => ({ etat: "attente", lib: String(o.champs?.titre ?? "") })); });
    const brouillon = planDe(tout, base, true)?.etapes ?? [];
    const candidates = E.map((et, i) => (i === e || (i > e && etatEtape(m, mi, et) === "attente") ? i : -1)).filter((i) => i >= 0);
    const cibleDe = (et) => { const k = cleEtape(et, tout), ok = candidates.filter((i) => memeEtape(cleEtape(E[i], m.cartes), k)); return ok.includes(e) ? e : ok[0] ?? e; };
    const cible = new Map(); // « l:carte:ligne » ou « c:carte » -> étape remplacée
    brouillon.forEach((et) => { const i = cibleDe(et); if (et.carte != null) cible.set(`c:${et.carte}`, i); else et.lignes.forEach(([ci, li]) => cible.set(`l:${ci}:${li}`, i)); });
    const remplacees = new Set([e, ...cible.values()]);
    // Les anciennes étapes remplacées sortent de l'aperçu et de la conversation envoyée à Turing.
    const refus = [];
    for (const i of remplacees) { const et = E[i];
      if (et.carte != null) { const c = m.cartes[et.carte]; if (c.etat !== "ajoute" && c.pas !== "ok") { c.remplace = true; c.etat = "ignore"; } continue; }
      for (const [l, k] of lignesVivantes(m, mi, et)) { refus.push(k); l.etat = "remplace"; }
      for (const [ci, li] of et.lignes) { const l = m.cartes[ci].lignes[li]; if (l.etat === "refuse" && rev.etape.includes(l)) l.etat = "remplace"; } }
    if (refus.length) ctx.refuserApercu(refus);
    m.cartes.push(...cartes);
    cartes.forEach((c, j) => { if (c.type === "changements") c.lignes = ctx.apercevoir(`${conv.id}:${mi}:${base + j}`, c.ops); });
    // Lignes d'autres étapes défaites par ricochet : remises en aperçu.
    rev.touchees.forEach((l) => { if (l.etat !== "remplace" && l.etat !== "valide") l.etat = "attente"; });
    agirPlan(mi, "plan-revoir", null, true);
    const reelles = planDe(m.cartes, base, true)?.etapes ?? [];
    const cibleReelle = (et) => (et.carte != null ? cible.get(`c:${et.carte}`) : cible.get(`l:${et.lignes[0][0]}:${et.lignes[0][1]}`)) ?? e;
    const nouv = [];
    E.forEach((et, i) => { if (!remplacees.has(i)) return nouv.push(et);
      reelles.filter((x) => cibleReelle(x) === i).forEach((x) => nouv.push({ ...x, ...(i === e ? { revu: rev.demande } : { adapte: true }) })); });
    m.plan.etapes = nouv;
    m.revisions = [...(m.revisions ?? []), { etape: e + 1, demande: rev.demande, texte: reponse || "" }].slice(-12);
    m.cout = (m.cout ?? 0) + (cout ?? 0);
    for (const k of [...VUES.keys()]) if (k.startsWith(`${conv.id}:${mi}:`)) VUES.delete(k);
    if (pas && pas.mi === mi) { const p = nouv.findIndex((x) => x.revu != null || x.adapte); Object.assign(pas, { e: p < 0 ? Math.min(e, nouv.length) : p, non: new Set(), attente: false, erreur: "", saisie: "", modif: false, reponse: reponse || "", sansRien: !reelles.length }); }
    garder(conv); dessiner();
  }
  function ligneCalendrier(m, et) {
    const J = new Map(); // date -> titres
    for (const [ci, i] of et.lignes) { const o = m.cartes[ci].ops[i], d = o.champs?.date; if (o.action === "creer" && /^\d{4}-\d{2}-\d{2}$/.test(d ?? "")) J.set(d, [...(J.get(d) ?? []), String(o.champs.titre || o.champs.type || "Événement")]); }
    if (!J.size) return "";
    const lundis = [...new Set([...J.keys()].map(lundiDe))].sort().slice(0, 2);
    return lundis.map((l) => `<div class="ia-pas-cal">${[0, 1, 2, 3, 4].map((k) => { const d = isoPlus(l, k), T = J.get(d);
      return `<div class="${T ? "on" : ""}"><b>${esc(ctx.jourCourt(d))}</b>${(T ?? []).map((t) => `<span>${esc(t)}</span>`).join("")}</div>`; }).join("")}</div>`).join("");
  }
  function corpsEtape(m, mi, et, etat) {
    const [, titre, phrase] = defEtape(et.g);
    const tete = et.nom ? `<h2>${esc(et.nom)}</h2><p class="exp">Voici ce que je propose pour cette tâche.</p>` : `<h2>${titre}</h2><p class="exp">${phrase}</p>`;
    if (et.carte != null) {
      const c = m.cartes[et.carte], k = `${mi}:${et.carte}`;
      if (etat === "non") return `${tete}<p class="ia-chg-rien">Tu as passé cette étape.</p>`;
      if (c.type === "mot") {
        const a = c.args, fige = etat === "ok" ? "disabled" : "";
        return `${tete}<div class="ia-pas-deux"><div class="ia-imp-ap no-ia" data-motap="${k}"><span class="ia-imp-att">Aperçu…</span></div>
          <div class="ia-pas-carte ia-pas-form">
            <label>Titre<input type="text" data-mot="titre" value="${esc(a.titre || "")}" maxlength="120" ${fige}></label>
            <label>Message<textarea data-mot="texte" rows="9" maxlength="3000" ${fige}>${esc(a.texte || "")}</textarea></label>
            <label>Coupon-réponse<select data-mot="coupon" ${fige}><option value="">Sans coupon</option>${Object.entries(COUPON).map(([v, l]) => `<option value="${v}" ${a.coupon === v ? "selected" : ""}>${l}</option>`).join("")}</select></label>
            ${COUPON[a.coupon] ? `<label>Objet du coupon<input type="text" data-mot="objet" value="${esc(a.objet || "")}" maxlength="200" ${fige}></label>` : ""}
            ${etat === "ok" ? `<p class="ia-note">${picto("info")} Le mot est dans À imprimer. Annule l'étape pour le modifier ici.</p>` : ""}
          </div></div>`;
      }
      if (c.type === "fiche") { const F = m.plan.etapes.filter((x) => x.carte != null && m.cartes[x.carte].type === "fiche"), n = F.indexOf(et) + 1;
        return `<h2>${F.length > 1 ? `Fiche ${n} sur ${F.length}` : "Fiche de prép"}</h2><p class="exp">Relis-la, ouvre une phase pour voir son déroulement, puis valide : elle sera créée dans Fiches de prép.</p><div class="ia-pas-doc">${carteHTML({ ...c, etat: "" }, mi, et.carte)}</div>`; }
      return `${tete}<div class="ia-pas-doc">${carteHTML({ ...c, etat: "" }, mi, et.carte)}</div>`;
    }
    const lignes = et.lignes.map(([ci, i]) => {
      const l = m.cartes[ci].lignes[i], vif = ctx.etatApercu(cleL(mi, ci, i)), att = l.etat === "attente" && vif === "attente", off = pas.non.has(`${ci}:${i}`);
      const cl = att ? (off ? "non" : "vif") : l.etat === "valide" ? "ok" : l.etat === "attente" ? "perdu" : "non";
      const fin = att ? `<span class="colle"><button class="ghost small${off ? "" : " on"}" data-pas="garder" data-l="${ci}:${i}" aria-pressed="${!off}" title="Garder ce changement" aria-label="Garder ce changement">${picto("check")}</button><button class="ghost small${off ? " on" : ""}" data-pas="retirer" data-l="${ci}:${i}" aria-pressed="${off}" title="Ne pas faire ce changement" aria-label="Ne pas faire ce changement">${picto("x")}</button></span>`
        : l.etat === "valide" ? `<span class="ia-ok">${picto("check")}</span>` : `<small>${l.etat === "refuse" ? "Refusé" : l.etat === "annule" ? "Annulé" : "Non appliqué"}</small>`;
      return `<div class="ia-chg-x ${cl}"><span class="g g-${esc(l.action)}" title="${esc(VERBES[l.action] ?? "")}">${picto(l.action === "creer" ? "plus" : l.action === "modifier" ? "pencil" : "trash-2")}</span>
        <span class="t"><b>${esc(l.lib || "")}</b>${l.avant && l.action !== "creer" ? `<del>${esc(l.avant)}</del>` : ""}${l.apres ? `<span>${esc(l.apres)}</span>` : ""}</span>${fin}</div>`;
    }).join("");
    // v0.222 : à côté des lignes, une version très simplifiée de ce que l'étape change (avant / après)
    const kv = `${conv.id}:${mi}:${m.plan.etapes.indexOf(et)}`;
    if (etat === "attente") { const v = ctx.vuesEtape?.(et.lignes.map(([ci, i]) => m.cartes[ci].ops[i]), `${conv.id}:${mi}:`, [...pas.non].map((l) => `${conv.id}:${mi}:${l}`), et.lignes.map(([ci, i]) => cleL(mi, ci, i))); if (v) VUES.set(kv, v); else VUES.delete(kv); }
    const vue = VUES.get(kv);
    if (!vue) return `${tete}${et.g === "calendrier" ? ligneCalendrier(m, et) : ""}<div class="ia-pas-carte ia-chg-l">${lignes}</div>`;
    const sens = pas.vue === "avant" ? "avant" : "apres";
    return `${tete}<div class="ia-pas-duo"><div class="ia-pas-carte ia-chg-l">${lignes}</div>
      <aside class="ia-pas-vue no-ia" data-v="${sens}" aria-label="Aperçu de ce qui change"><div class="ia-vue-h"><b>Ce qui change, en un coup d'œil</b><span class="seg mini"><button type="button" data-pas="vue" data-v="avant" class="${sens === "avant" ? "on" : ""}" aria-pressed="${sens === "avant"}">Avant</button><button type="button" data-pas="vue" data-v="apres" class="${sens === "apres" ? "on" : ""}" aria-pressed="${sens === "apres"}">Après</button></span></div>
        <div class="ia-vue-c">${sens === "avant" ? vue.avant : vue.apres}</div>
        <p class="ia-vue-leg"><span><i class="${sens === "avant" ? "old" : "new"}"></i>${sens === "avant" ? "Ce qui va changer" : "Ce qui change"}</span><span><i></i>Ce qui ne bouge pas</span></p></aside></div>`;
  }
  function dessinerPas() {
    const { mi, box } = pas, m = conv.messages[mi]; if (!m?.plan) return fermerPas();
    const E = m.plan.etapes, n = E.length, etats = E.map((et) => etatEtape(m, mi, et)), fini = pas.e >= n, et = E[pas.e], etat = etats[pas.e];
    const haut = box.querySelector(".ia-pas-corps")?.scrollTop ?? 0, meme = box.dataset.e === String(pas.e);
    const faits = etats.filter((x) => x === "ok").length, mot = E.find((x, i) => x.g === "mot" && etats[i] === "ok");
    const rail = E.map((x, i) => `<button type="button" class="ia-pas-et ${i === pas.e ? "on" : ""} ${etats[i] === "ok" ? "ok" : etats[i] === "non" ? "non" : ""}" data-pas="aller" data-e="${i}" ${i === pas.e ? `aria-current="step"` : ""}><span class="n">${etats[i] === "ok" ? picto("check") : etats[i] === "non" ? picto("x") : i + 1}</span><span class="t">${esc(nomEtape(x))}<small>${etats[i] === "ok" ? "Validé" : `${etats[i] === "attente" && x.revu != null ? "Refaite · " : etats[i] === "attente" && x.adapte ? "Adaptée · " : ""}${esc(resumeEtape(m, x, etats[i]))}`}</small></span></button>`).join("");
    const corps = fini
      ? `<div class="ia-pas-fin"><div><span class="rond ${faits ? "" : "vide"}">${picto(faits ? "check" : "x")}</span><h2>${faits ? "C'est fait" : "Rien n'a été changé"}</h2>
          <p class="exp">${faits ? "Voilà ce qui a changé. Chaque étape peut encore être annulée depuis la conversation." : "Tu as passé toutes les étapes."}</p>
          <div class="ia-pas-recap">${E.map((x, i) => `<div class="${etats[i]}">${picto(etats[i] === "ok" ? "check" : etats[i] === "non" ? "x" : "clock")}<b>${esc(nomEtape(x))}</b><em>${etats[i] === "attente" || etats[i] === "perdu" ? "À relire" : esc(resumeEtape(m, x, etats[i]))}</em></div>`).join("")}</div></div></div>`
      : `${et.revu != null ? `<div class="ia-pas-revu">${picto("pencil")}<div><b>Refaite à ta demande</b> « ${esc(et.revu)} »${pas.reponse ? `<p>${esc(pas.reponse)}</p>` : ""}</div></div>` : et.adapte ? `<div class="ia-pas-revu">${picto("refresh-cw")}<div><b>Adaptée</b> à la modification que tu as demandée.</div></div>` : ""}${corpsEtape(m, mi, et, etat)}`;
    const nb = !fini && et.carte == null ? et.lignes.filter(([ci, i]) => !pas.non.has(`${ci}:${i}`) && m.cartes[ci].lignes[i].etat === "attente").length : 0;
    const dernier = pas.e === n - 1;
    const pied = fini
      ? `<span class="info">${picto("lock")} ${faits ? "Tout est enregistré sur ton appareil" : "Rien n'a été enregistré"}</span><span class="sp"></span><span class="colle">${etats.some((x) => x === "attente") ? `<button class="ghost" data-pas="aller" data-e="${etats.indexOf("attente")}">Relire ce qui reste</button>` : ""}${mot ? `<button class="ghost" data-pas="imprimer-mot">${picto("printer")} Imprimer le mot</button>` : ""}<button class="primary" data-pas="fermer">Revenir à la conversation</button></span>`
      : `<button class="ghost ico-tel" data-pas="precedent" ${pas.e ? "" : "disabled"} title="Étape précédente">${picto("arrow-left")} Précédent</button>
        <span class="info">${etat === "ok" ? `${picto("circle-check")} Étape validée` : etat === "non" ? "Étape passée" : etat === "perdu" ? "Aperçu à revoir depuis la conversation" : et.carte != null ? "1 document" : pluriel(nb, "changement gardé", "changements gardés")}</span><span class="sp"></span>
        <span class="colle">${etat === "attente" ? `<button class="ghost ico-tel ${pas.modif ? "on" : ""}" data-pas="modifier" aria-expanded="${!!pas.modif}" title="Demander à Turing de modifier cette étape">${picto("pencil")} Modifier</button><button class="ghost" data-pas="passer">Passer cette étape</button><button class="primary" data-pas="valider" ${et.carte == null && !nb ? "disabled" : ""}>${dernier ? "Valider et terminer" : "Valider et continuer"} ${picto("arrow-right")}</button>`
          : `${etat === "ok" && annulable(m, mi, et) ? `<button class="ghost" data-pas="annuler">${picto("undo-2")} Annuler cette étape</button>` : ""}<button class="primary" data-pas="suivant">${dernier ? "Terminer" : "Continuer"} ${picto("arrow-right")}</button>`}</span>`;
    // v0.244 : la demande de modification, au-dessus des boutons (et le suivi pendant que Turing refait l'étape)
    const attend = enCours && pas.attente, ouvert = !fini && (attend || ((pas.modif || pas.erreur) && etat === "attente"));
    const modif = !ouvert ? "" : attend ? `<div class="ia-pas-modif">${suiviHTML()}</div>`
      : `<form class="ia-pas-modif"><span class="ia-chg-ic">${picto("sparkles")}</span><div class="ch"><textarea data-revision rows="2" maxlength="800" placeholder="Ce qui ne te convient pas dans cette étape, et ce que tu veux à la place" aria-label="Modification demandée à Turing">${esc(pas.saisie || "")}</textarea>
          <small>${pas.erreur ? `<span class="err">${esc(pas.erreur)}</span>` : "Turing refait cette étape et adapte les suivantes si besoin. Ce que tu as déjà validé ne bouge pas."}</small></div>
          <span class="colle"><button class="primary" type="submit" title="Envoyer à Turing" aria-label="Envoyer à Turing">${picto("send")}</button><button class="ghost" type="button" data-pas="modif-fermer" title="Fermer" aria-label="Fermer">${picto("x")}</button></span></form>`;
    box.dataset.e = String(pas.e);
    box.innerHTML = `<div class="ia-pas-in${attend ? " attend" : ""}">
      <div class="ia-pas-tete"><span class="ia-chg-ic">${picto("sparkles")}</span><div><b>${esc(m.plan.titre)}</b><small>${fini ? (faits ? "Terminé" : "Rien n'a été changé") : `Étape ${pas.e + 1} sur ${n} · rien n'est enregistré tant que tu n'as pas validé`}</small></div><button class="ghost fa-x" data-pas="fermer" title="Fermer" aria-label="Fermer">${picto("x")}</button></div>
      <div class="ia-pas-rail">${rail}</div>
      <div class="ia-pas-corps">${corps}</div>
      <div class="ia-pas-pied">${modif}${pied}</div></div>`;
    if (meme) box.querySelector(".ia-pas-corps").scrollTop = haut;
    if (pas.focus) { pas.focus = false; const ta = box.querySelector("[data-revision]"); if (ta) { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); } }
    remplirApercus(box);
  }
  function clicPas(e) {
    const t = e.target.closest("button");
    if (!t) { if (e.target === pas.box) fermerPas(); return; }
    const { mi } = pas, m = conv.messages[mi], n = m.plan.etapes.length;
    if (t.dataset.act === "arreter") return arret?.();
    if (pas.attente && enCours) return;
    if (t.dataset.k) return agirCarte(t.dataset.k, t.dataset.act, t.dataset.l ?? null); // carte d'impression : Imprimer, Ajuster, Corrigé, Nouvelle série
    const a = t.dataset.pas; if (!a) return;
    if (a === "fermer") return fermerPas();
    if (["aller", "precedent", "suivant", "valider", "passer", "annuler"].includes(a)) Object.assign(pas, { modif: false, erreur: "", reponse: "" });
    if (a === "aller") pas.e = +t.dataset.e;
    else if (a === "precedent") pas.e = Math.max(0, pas.e - 1);
    else if (a === "suivant") pas.e = Math.min(n, pas.e + 1);
    else if (a === "modifier") { pas.modif = !pas.modif; pas.erreur = ""; pas.focus = pas.modif; }
    else if (a === "modif-fermer") { pas.modif = false; pas.erreur = ""; }
    else if (a === "vue") pas.vue = t.dataset.v;
    else if (a === "garder") pas.non.delete(t.dataset.l);
    else if (a === "retirer") pas.non.add(t.dataset.l);
    else if (a === "valider" || a === "passer") { agirEtape(mi, pas.e, a === "valider" ? "ok" : "non", pas.non); pas.e = Math.min(n, pas.e + 1); garder(conv); return dessiner(); }
    else if (a === "annuler") { agirEtape(mi, pas.e, "annuler"); garder(conv); return dessiner(); }
    else if (a === "imprimer-mot") { const c = m.cartes[m.plan.etapes.find((x) => x.g === "mot").carte]; return ctx.imprimerModele("mot-parents", reglagesMot(c.args), 1, false); }
    dessinerPas();
  }
  // Le mot se modifie dans la fenêtre : l'aperçu suit la frappe.
  let minuterieMot = 0;
  function saisiePas(e) {
    if (pas && e.target.matches?.("[data-revision]")) { pas.saisie = e.target.value; return; }
    const ch = e.target.closest("[data-mot]"); if (!ch || !pas) return;
    const m = conv.messages[pas.mi], et = m.plan.etapes[pas.e]; if (et?.carte == null) return;
    const c = m.cartes[et.carte]; if (c.type !== "mot" || c.etat === "ajoute") return;
    c.args[ch.dataset.mot] = ch.value; garder(conv);
    if (ch.dataset.mot === "coupon") return dessinerPas();
    clearTimeout(minuterieMot); minuterieMot = setTimeout(() => { if (pas) remplirApercus(pas.box); }, 350);
  }

  async function agirCarte(k, act, ligne = null) {
    const [mi, ci] = k.split(":").map(Number), c = conv.messages[mi]?.cartes?.[ci]; if (!c) return;
    if (c.type === "ouvrir") return c.reglages && ctx.ouvrirOutil ? ctx.ouvrirOutil(c.args.adresse, c.reglages) : ctx.allerA(c.args.adresse);
    if (c.type === "document" && act !== "ignorer" && act !== "retablir" && act !== "annuler") {
      if (act === "doc-print") { const d = await docDe(c); return d && ctx.imprimerDocumentIA(d); }
      if (act === "doc-ouvrir") return ctx.ouvrirDocumentIA(c.ref);
      if (act === "doc-ajuster") return ctx.ajusterDocument(c.doc, c.ref, (x) => {
        // Un document rangé dans Mes documents en cours d'ajustement (une image ajoutée : trop lourd pour la conversation).
        if (x.ref && !c.ref) { c.ref = x.ref; c.etat = "ajoute"; c.fait = "Rangé dans Mes documents"; }
        c.doc = { titre: x.titre, mise: x.mise, html: c.ref && /data:image/.test(x.html) ? c.doc.html : x.html };
        garder(conv);
      }, () => dessiner());
      if (act === "ajouter" && !c.ref) {
        const r = await ctx.enregistrerDocumentIA(c.doc).catch(() => null); if (!r) return;
        c.ref = r.ref; c.etat = "ajoute"; c.fait = "Dans Mes documents"; annulations.set(c, async () => { await r.annuler(); delete c.ref; });
        garder(conv); return dessiner();
      }
      return;
    }
    if (c.type === "evaluation" && c.docs && /^ev-/.test(act)) {
      const o = c.onglet === "corrige" && c.docs.corrige ? "corrige" : "sujet";
      if (act.startsWith("ev-o-")) { c.onglet = act.slice(5); garder(conv); return dessiner(); }
      if (act === "ev-print") { const d = await docDe(c); return d && ctx.imprimerDocumentIA(d); }
      if (act === "ev-ajuster") return ctx.ajusterDocument(c.docs[o], null, (x) => { c.docs[o] = { titre: x.titre, mise: x.mise, html: /data:image/.test(x.html) ? c.docs[o].html : x.html }; garder(conv); }, () => dessiner());
      if (act === "ev-facile") return envoyer(`Refais l'évaluation « ${c.args.titre || ""} » en plus facile : mêmes compétences, nombres et textes plus simples, consignes plus courtes, un exemple ou une aide par exercice. Redonne le sujet et le corrigé en entier.`);
      return;
    }
    if (c.type === "evaluation" && c.docs && act === "ajouter") {
      const r = ctx.creerEvaluation(c.args); if (!r) return;
      const refs = {}, defaire = [r.annuler];
      for (const o of ["sujet", "corrige"]) if (c.docs[o]) { const x = await ctx.enregistrerDocumentIA(c.docs[o]).catch(() => null); if (x) { refs[o] = x.ref; defaire.push(x.annuler); } }
      ctx.lierDocsEvaluation?.(r.ref, refs);
      c.etat = "ajoute"; c.ref = r.ref; c.refs = refs; c.fait = refs.sujet ? "Créée, sujet dans Mes documents" : r.fait; c.voir = r.voir;
      annulations.set(c, async () => { for (const f of defaire.reverse()) await f?.(); delete c.refs; });
      garder(conv); ctx.apres?.(c); return dessiner();
    }
    if (c.type === "mot" && /^mot-/.test(act)) {
      const a = c.args, ent = String(a.ent || "").trim(), suite = ent ? " Redonne aussi le message pour l'ENT." : "";
      if (act.startsWith("mot-o-")) { c.onglet = act.slice(6); garder(conv); return dessiner(); }
      if (act.startsWith("mot-ton-")) return envoyer(`Réécris le mot « ${a.titre || ""} » sur un ton ${act.slice(8)} : mêmes informations, même coupon.${suite}`);
      if (act === "mot-court") return envoyer(`Réécris le mot « ${a.titre || ""} » en plus court : l'essentiel en trois ou quatre phrases, même coupon.${suite}`);
      if (act === "mot-copier") {
        const texte = ent && c.onglet === "ent" ? [a.objetEnt ? `Objet : ${a.objetEnt}` : "", ent].filter(Boolean).join("\n\n") : [a.titre, a.texte, a.signe].filter(Boolean).join("\n\n");
        const fini = () => { c.copie = true; dessiner(); setTimeout(() => { delete c.copie; dessiner(); }, 2000); };
        const secours = () => { const ta = document.createElement("textarea"); ta.value = texte; ta.style.cssText = "position:fixed;opacity:0"; document.body.append(ta); ta.select(); try { document.execCommand("copy"); } catch { /* refusé */ } ta.remove(); fini(); };
        if (navigator.clipboard?.writeText) navigator.clipboard.writeText(texte).then(fini, secours); else secours();
      }
      return;
    }
    if (c.type === "rangement" && act === "ajouter") {
      if (c.etat === "ajoute") return;
      const r = await ctx.rangerDocuments(c.args).catch(() => null); if (!r) return;
      c.etat = "ajoute"; c.fait = r.fait; annulations.set(c, r.annuler); garder(conv); return dessiner();
    }
    if (c.type === "impression") {
      if (act === "imp-print") return ctx.imprimerModele(c.args.modele, c.args.reglages, c.seed, !!c.corrige);
      if (act === "imp-regler") return ctx.ajusterModele
        ? ctx.ajusterModele(c.args.modele, c.args.reglages, c.seed, !!c.corrige, (r, seed, corrige) => { c.args.reglages = r; c.seed = seed; c.corrige = corrige; garder(conv); }, () => dessiner())
        : ctx.reglerModele(c.args.modele, c.args.reglages, c.seed, !!c.corrige);
      if (act === "imp-corrige") { c.corrige = !c.corrige; garder(conv); return dessiner(); }
      if (act === "imp-serie") { c.seed = Math.floor(Math.random() * 1e9); garder(conv); return dessiner(); }
      return;
    }
    if (c.type === "changements") {
      if (act === "chg-aller") return ctx.allerA(c.lignes[+ligne]?.hash);
      const cle = (i) => `${conv.id}:${mi}:${ci}:${i}`, vif = (l, i, e) => l.etat === e && ctx.etatApercu(cle(i)) === e;
      const vises = (e) => c.lignes.map((l, i) => [l, i]).filter(([l, i]) => vif(l, i, e) && (ligne == null || i === +ligne));
      if (act === "chg-corriger") return envoyer(`Garde les changements que tu viens de proposer et règle aussi ce qui reste : ${(c.verif?.reste ?? []).map((x) => `${x.t.toLowerCase()} (${x.d})`).join(" ; ")}.`);
      if (act === "chg-ok") { const L = vises("attente"); ctx.validerApercu(L.map(([, i]) => cle(i))); L.forEach(([l]) => { l.etat = "valide"; }); }
      else if (act === "chg-non") { const L = vises("attente"); ctx.refuserApercu(L.map(([, i]) => cle(i))); L.forEach(([l]) => { l.etat = "refuse"; }); }
      else if (act === "chg-annuler") { const L = vises("valide"); ctx.annulerApercu(L.map(([, i]) => cle(i))); L.forEach(([l]) => { l.etat = "annule"; }); }
      else if (act === "chg-revoir") {
        const perdu = c.lignes.map((l, i) => l.etat === "attente" && !ctx.etatApercu(cle(i)));
        const res = ctx.apercevoir(`${conv.id}:${mi}:${ci}`, c.ops.map((o, i) => (perdu[i] ? o : null)));
        c.lignes = c.lignes.map((l, i) => (perdu[i] ? res[i] : l));
      } else if (act === "chg-voir") return ctx.allerA((c.lignes.find((l, i) => vif(l, i, "attente") && l.hash) ?? c.lignes.find((l) => l.etat === "valide" && l.hash))?.hash);
      garder(conv); return dessiner();
    }
    if (act === "ignorer") c.etat = "ignore";
    else if (act === "retablir") c.etat = "";
    else if (act === "annuler") { annulations.get(c)?.(); annulations.delete(c); c.etat = ""; delete c.ref; ctx.apres?.(c); }
    else if (act === "voir") return ctx.voir(c);
    else if (act === "ajouter" || act === "modifier") {
      const r = c.type === "fiche" ? (c.fiche ? ctx.completerFiche(c.fiche, c.args) : ctx.creerFiche(c.args))
        : c.type === "mot" ? ctx.creerMot(c.args) : c.type === "evaluation" ? (c.evaluation ? ctx.completerEvaluation(c.evaluation, c.args) : ctx.creerEvaluation(c.args))
        : c.type === "devoirs" ? ctx.ajouterDevoirs(c.args.devoirs) : ctx.remplirCreneaux(c.args.seances);
      if (!r) return;
      c.etat = "ajoute"; c.ref = r.ref; c.fait = r.fait; c.voir = r.voir;
      if (r.annuler) annulations.set(c, r.annuler);
      garder(conv);
      if (act === "ajouter") ctx.apres?.(c); // la page affichée montre tout de suite le changement
      if (act === "modifier") { dessiner(); return ctx.voir(c); }
    }
    garder(conv); dessiner();
  }

  el.onclick = (e) => {
    const t = e.target.closest("button");
    if (!t) { if (pop && !e.target.closest(".ia-pop2")) { pop = null; dessiner(); } return; }
    if (t.dataset.rapide) return envoyer(t.dataset.rapide);
    if (t.dataset.act === "mic") { if (dictee) { arreterDictee(); redessinerSaisie(); } else if (localStorage.getItem(CLE_DICTEE)) dicter(); else { infoMic = true; redessinerSaisie(); } return; }
    if (t.dataset.act === "mic-ok") { localStorage.setItem(CLE_DICTEE, "1"); infoMic = false; dicter(); return; }
    if (t.dataset.act === "mic-non") { infoMic = false; redessinerSaisie(); return; }
    if (t.dataset.pjImage) { const brouillon = el.querySelector("textarea").value, p = pieces[+t.dataset.pjImage]; if (p) p.image = !p.image; dessiner(); el.querySelector("textarea").value = brouillon; return; }
    if (t.dataset.retirer) { const brouillon = el.querySelector("textarea").value; pieces.splice(+t.dataset.retirer, 1); erreurPJ = ""; dessiner(); el.querySelector("textarea").value = brouillon; return; }
    if (t.dataset.conv) { const c = convs().find((x) => x.id === t.dataset.conv); if (c) { ctx.refuserTout?.(); conv = c; pop = null; erreur = ""; annulations.clear(); dessiner(); } return; }
    if (t.dataset.plan) return agirPlan(+t.dataset.plan, t.dataset.act, t.dataset.e ?? null);
    if (t.dataset.k) return agirCarte(t.dataset.k, t.dataset.act, t.dataset.l ?? null);
    const act = t.dataset.act;
    if (act === "arreter") return arret?.();
    if (act === "defaire") { ctx.defaire?.(conv.id); return; }
    if (act === "nouvelle") { ctx.refuserTout?.(); conv = nouvelleConv(); pop = null; erreur = ""; annulations.clear(); return dessiner(); }
    if (act === "fantome") { ctx.refuserTout?.(); conv = nouvelleConv(!conv.fantome || !!conv.messages.length); pop = null; erreur = ""; return dessiner(); }
    if (act === "menu") return document.body.classList.add("nav-open"); // v0.193 : page Turing sur téléphone, le menu est dans la barre de Turing
    if (act === "hist" || act === "gear") { pop = pop === act ? null : act; if (signale !== "envoi") signale = ""; return dessiner(); }
    if (act === "credits") {
      pop = pop === "credits" ? null : "credits"; dessiner();
      if (pop === "credits") ctx.invoquer({ action: "stats" }).then((r) => {
        stats = r?.stats ? r : { erreur: r?.erreur || "ia_erreur" };
        if (r?.credits) { solde = r.credits; ecrireJSON(CLE_SOLDE, solde); }
        if (pop === "credits") dessiner();
      }).catch(() => { stats = { erreur: "reseau" }; if (pop === "credits") dessiner(); });
      return;
    }
    if (act === "signaler") { signale = "confirmer"; noteSignal = ""; dessiner(); el.querySelector(".ia-signal textarea")?.focus(); return; }
    if (act === "signal-non") { signale = ""; dessiner(); return; }
    if (act === "signal-ok") {
      noteSignal = (el.querySelector(".ia-signal textarea")?.value ?? "").trim().slice(0, 400);
      const texte = `Signalement Turing${noteSignal ? ` : ${noteSignal}` : ""}\n\n${rapport(true)}`.slice(0, 4950);
      signale = "envoi"; dessiner();
      const fini = (ok) => { signale = ok ? "ok" : "ko"; if (pop === "gear") dessiner(); };
      Promise.resolve().then(() => ctx.signaler(texte)).then(() => fini(true), () => fini(false));
      return;
    }
    if (act === "copier-rapport") {
      const texte = rapport();
      const fini = (ok) => { copie = ok ? "ok" : "ko"; if (pop === "gear") dessiner(); setTimeout(() => { copie = ""; if (pop === "gear") dessiner(); }, 2500); };
      const secours = () => { const ta = document.createElement("textarea"); ta.value = texte; ta.style.cssText = "position:fixed;opacity:0"; document.body.append(ta); ta.select(); let ok = false; try { ok = document.execCommand("copy"); } catch { /* refusé */ } ta.remove(); fini(ok); };
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(texte).then(() => fini(true), secours); else secours();
      return;
    }
    if (act === "suppr") { ctx.refuserTout?.(); supprimerConv(conv.id); conv = nouvelleConv(); pop = null; return dessiner(); }
    if (act === "fermer") return opts.fermer();
    if (pop && !t.closest(".ia-pop2")) { pop = null; dessiner(); }
  };
  const echap = (e) => { if (e.key !== "Escape") return; if (pas && !document.querySelector(".ia-ajuste")) return fermerPas(); if (pop) { pop = null; dessiner(); } };
  document.addEventListener("keydown", echap);
  // v0.240 : valider, refuser ou annuler une proposition entraîne celles qui sont empilées avec elle (js/ia-actions.js)
  const etatsLies = (e) => {
    let n = 0;
    for (const [k, etat] of e.detail ?? []) { const [id, mi, ci, i] = k.split(":"); const l = id === conv.id ? conv.messages[+mi]?.cartes?.[+ci]?.lignes?.[+i] : null; if (l && l.etat !== etat) { l.etat = etat; n++; } }
    if (n && el.isConnected) { garder(conv); if (!enCours) dessiner(); }
  };
  addEventListener("ia-etats-lies", etatsLies);

  dessiner();
  // Solde à jour en arrivant (ne consomme rien).
  ctx.invoquer({ action: "solde" }).then((r) => { if (r?.credits) { solde = r.credits; ecrireJSON(CLE_SOLDE, solde); dessiner(); } else if (r?.erreur && ["session", "acces", "base_non_prete"].includes(r.erreur)) { erreur = ERREURS[r.erreur]; if (!conv.messages.length) dessiner(); } }).catch(() => {});
  const fin = () => { arreterDictee(); document.removeEventListener("keydown", echap); removeEventListener("ia-etats-lies", etatsLies); removeEventListener("historique-change", majDefaire); pas?.box.remove(); pas = null; };
  // La page a changé (panneau de la bulle) : l'accueil vide se redessine, une conversation en cours ne bouge pas.
  fin.conv = () => (conv.messages.length ? conv.id : null);
  // v0.257 : une page envoie une demande toute prête (texte détaillé pour Turing, phrase courte affichée), dans une nouvelle conversation.
  fin.demander = (texte, affiche = "") => { if (enCours) return; ctx.refuserTout?.(); conv = nouvelleConv(); pop = null; erreur = ""; annulations.clear(); envoyer(texte, null, affiche); };
  fin.majPage = () => { if (!conv.messages.length && !enCours && !pieces.length && !el.querySelector("textarea")?.value) dessiner(); };
  return fin;
}

// Accord la première fois : ce qui part, ce qui ne part jamais.
export function demanderAccord(openModal, closeModal) {
  if (localStorage.getItem(CLE_ACCORD) === "1") return Promise.resolve(true);
  return new Promise((ok) => {
    let fini = false;
    const bloc = (ic, cl, titre, texte) => `<div class="bloc"><span class="ic ${cl}">${picto(ic)}</span><div><b>${titre}</b><p>${texte}</p></div></div>`;
    openModal(`<div class="ia-accord"><h2>${picto("sparkles")} Avant d'utiliser l'assistant IA</h2>
      <p class="hint" style="margin:-4px 0 6px">Partout ailleurs, tes données restent sur cet appareil. Ici, ta demande part sur internet pour obtenir une réponse.</p>
      ${bloc("send", "", "Ce qui est envoyé", "Ta demande et ce qui lui sert : ta classe, ta progression, ta semaine, la fiche ouverte, et les photos ou PDF que tu joins.")}
      ${bloc("lock", "vert", "Ce qui n'est jamais envoyé", "Les prénoms des élèves : ils sont remplacés avant l'envoi et reviennent dans la réponse sur ton appareil. Sur une photo ou un PDF que tu joins, ils ne peuvent pas être remplacés.")}
      ${bloc("globe", "", "Qui le reçoit", "Gemini, l'IA de Google, en offre payante : Google ne s'en sert pas pour améliorer ses produits.")}
      ${bloc("square-check", "", "Tu gardes la main", "L'assistant propose. Rien n'est ajouté à tes fiches ou à ton cahier journal sans ton clic.")}
      <label class="coche"><input type="checkbox" id="iaOk"> J'ai compris ce qui est envoyé</label>
      <div class="actions"><button class="ghost" data-close>Plus tard</button><button class="primary" id="iaGo" disabled>${picto("sparkles")} Activer l'assistant</button></div></div>`, (m) => {
      const cb = m.querySelector("#iaOk"), go = m.querySelector("#iaGo");
      cb.onchange = () => { go.disabled = !cb.checked; };
      go.onclick = () => { localStorage.setItem(CLE_ACCORD, "1"); fini = true; closeModal(true); ok(true); };
    }, () => { if (!fini) ok(false); });
  });
}
