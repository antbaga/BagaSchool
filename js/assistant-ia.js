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
  const profond = (v) => (typeof v === "string" ? demasquer(v) : Array.isArray(v) ? v.map(profond) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, profond(x)])) : v);
  return { masquer, demasquer: profond };
}

// ---------- conversations (sur l'appareil) ----------
const convs = () => lireJSON(CLE_CONVS, []);
function garder(conv) {
  if (conv.fantome || !conv.messages.length) return;
  const l = convs().filter((c) => c.id !== conv.id);
  const messages = conv.messages.map((m) => (m.pieces ? { ...m, pieces: m.pieces.map(({ data, ...p }) => p) } : m));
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
  if (c.type === "mot") return `[Proposition : mot aux familles « ${c.args.titre || ""} »${e}]\n${String(c.args.texte || "").slice(0, 600)}`;
  if (c.type === "evaluation") return `[Proposition : évaluation « ${c.args.titre || ""} » (${(c.args.items ?? []).length} compétences)${e}]`;
  if (c.type === "ouvrir") return `[Proposition : ouvrir ${c.nom}]`;
  if (c.type === "impression") return `[Fiche à imprimer proposée : modèle ${c.args.modele} (${c.nom})${c.args.titre ? `, ${c.args.titre}` : ""}, réglages ${JSON.stringify(c.args.reglages).slice(0, 500)}]`;
  if (c.type === "changements") return `[Changements proposés sur la page${c.titre ? ` : ${c.titre}` : ""}]\n${(c.lignes ?? []).map((l) => `- ${VERBES[l.action] ?? l.action} ${l.lib}${l.apres ? ` : ${l.apres}` : ""} (${l.etat === "valide" ? "validé" : l.etat === "refuse" ? "refusé par la prof" : l.etat === "annule" ? "annulé" : l.etat === "erreur" ? `impossible : ${l.erreur}` : "en attente de validation"})`).join("\n").slice(0, 1500)}`;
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
  if (a.nom === "proposer_changements") return (Array.isArray(g.changements) ? g.changements : []).filter((x) => x && x.type && x.action).map(({ type, action, id, champs, genre, ...reste }) => {
    // « genre » = le champ type d'un devoir ou d'un événement ; un genre mis à la place du type d'élément est remis à sa place
    const evt = EVTS_IA.includes(type), dev = DEVOIRS_IA.includes(type), g2 = genre ?? (evt || dev ? type : undefined);
    return { type: evt ? "evenement" : dev ? "devoir" : type, action, id: id ?? (type === "imprimer" ? pg.modele : undefined), champs: { ...reste, ...(g2 ? { type: g2 } : {}), ...(champs && typeof champs === "object" ? champs : {}) } };
  });
  if (a.nom === "proposer_semaine") return (g.seances ?? []).filter((x) => x?.creneau && x.contenu).map((x) => ({ type: "journal", action: "modifier", id: x.creneau, champs: { contenu: x.contenu, objectif: x.objectif } }));
  if (a.nom === "proposer_devoirs") return (g.devoirs ?? []).filter((x) => x?.texte).map((x) => ({ type: "devoir", action: "creer", champs: x }));
  if (a.nom === "proposer_fiche" && pg.fiche) return [{ type: "fiche", action: "modifier", id: pg.fiche, champs: g }];
  if (a.nom === "proposer_evaluation" && pg.evaluation) return [{ type: "evaluation", action: "modifier", id: pg.evaluation, champs: g }];
  if (a.nom === "proposer_mot" && pg.modele === "mot-parents") {
    const coupon = COUPON[g.coupon] ? g.coupon : "";
    return [{ type: "imprimer", action: "modifier", id: "mot-parents", champs: { reglages: [["titre", g.titre], ["texte", g.texte], ["signe", g.signe], ["avecCoupon", coupon ? "oui" : "non"], ...(coupon ? [["coupon", coupon], ["objet", g.objet], ["avant", g.avant]] : [])]
      .filter(([, v]) => v != null && v !== "").map(([cle, valeur]) => ({ cle, valeur })) } }];
  }
  return null;
}
const TYPE_OUTIL = { proposer_fiche: "fiche", proposer_semaine: "semaine", proposer_mot: "mot", proposer_evaluation: "evaluation", proposer_devoirs: "devoirs" };
const IGNORE = { fiche: "Fiche ignorée", semaine: "Créneaux ignorés", mot: "Mot ignoré", evaluation: "Évaluation ignorée", devoirs: "Devoirs ignorés" };
// (les cartes « devoirs » et « semaine » d'avant la v0.176 restent lisibles dans l'historique)
const COUPON = { autorisation: "Autorisation", presence: "Présence", question: "Oui ou non", lu: "Lu et pris connaissance", libre: "Réponse libre" };
const texteTour = (m) => (m.role === "user"
  ? [m.texte, ...(m.pieces ?? []).filter((p) => !p.data).map((p) => `[Pièce jointe « ${p.nom} », plus disponible]`)].filter(Boolean).join("\n")
  : [m.texte, ...(m.cartes ?? []).map(resumeCarte)].filter(Boolean).join("\n"));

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
const piecesHTML = (L, retirer) => L.map((p, i) => `<span class="ia-pj-i">${p.vignette ? `<img src="${p.vignette}" alt="">` : `<span class="ia-pj-doc">${picto(p.type === "application/pdf" ? "file-text" : "image")}</span>`}<span class="ia-pj-n">${esc(p.nom)}</span>${retirer ? `<button type="button" class="ghost" data-retirer="${i}" title="Retirer" aria-label="Retirer ${esc(p.nom)}">${picto("x")}</button>` : ""}</span>`).join("");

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
export function monterAssistant(ctx, opts) {
  const { el } = opts;
  const page = () => opts.page?.() ?? { fiche: opts.fiche };
  let conv = (opts.conv && convs().find((c) => c.id === opts.conv)) || nouvelleConv();
  if (opts.conv && conv.id !== opts.conv) ctx.refuserTout?.(); // aperçu d'une conversation qui n'existe plus
  let enCours = false, pop = null, erreur = "", pieces = [], erreurPJ = "", stats = null;
  let solde = lireJSON(CLE_SOLDE, null);
  const annulations = new Map(); // carte -> fonction d'annulation (en mémoire seulement)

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
    if (c.type === "impression") {
      const m = ctx.modeleRegle?.(c.args.modele, c.args.reglages);
      if (!m) return `<div class="ia-carte"><span class="ia-chg-rien">Ce modèle n'existe plus.</span></div>`;
      return `<div class="ia-carte ia-imp">
        <div class="ia-c-h"><span class="ia-chg-ic">${picto("printer")}</span> <span>${esc(m.nom)}${c.args.titre ? `<small class="ia-imp-t">${esc(c.args.titre)}</small>` : ""}</span></div>
        <div class="ia-imp-ap no-ia" data-imp="${k}" data-seed="${c.seed}"><span class="ia-imp-att">Aperçu…</span></div>
        ${m.lignes.length ? `<p class="ia-imp-r">${m.lignes.slice(0, 8).map((l) => `<span><i>${esc(l.label)}</i> ${esc(String(l.valeur).length > 60 ? String(l.valeur).slice(0, 58) + "…" : l.valeur)}</span>`).join("")}</p>` : ""}
        <div class="ia-c-a"><span class="colle"><button class="primary small" data-k="${k}" data-act="imp-print">${picto("printer")} Imprimer</button><button class="ghost small" data-k="${k}" data-act="imp-regler" title="Changer les réglages et voir l'aperçu, sans quitter la conversation">${picto("sliders-horizontal")} Ajuster</button>${m.aCorrige ? `<button class="ghost small${c.corrige ? " on" : ""}" data-k="${k}" data-act="imp-corrige" aria-pressed="${!!c.corrige}" title="${c.corrige ? "Revenir à la fiche élève" : "Voir et imprimer le corrigé"}">${picto("circle-check")} Corrigé</button>` : ""}${m.aleatoire ? `<button class="ghost small" data-k="${k}" data-act="imp-serie" title="Nouvelle série" aria-label="Nouvelle série">${picto("shuffle")}</button>` : ""}</span></div>
      </div>`;
    }
    if (c.type === "ouvrir") return `<div class="ia-carte ia-ouvrir"><span class="ia-chg-ic">${picto("arrow-up-right")}</span><span class="t">${esc(c.nom)}${c.args.raison ? `<small>${esc(c.args.raison)}</small>` : ""}</span><button class="primary small" data-k="${k}" data-act="ouvrir">Ouvrir</button></div>`;
    if (c.type === "changements") {
      const L = c.lignes ?? [], vu = L.map((l, i) => ({ ...l, i, vif: ctx.etatApercu(`${conv.id}:${k}:${i}`) }));
      const attente = vu.filter((l) => l.etat === "attente" && l.vif === "attente"), perdus = vu.filter((l) => l.etat === "attente" && !l.vif);
      const valides = vu.filter((l) => l.etat === "valide"), defaisables = valides.filter((l) => l.vif === "valide");
      const ailleurs = attente.find((l) => l.hash && l.hash !== location.hash) ?? (attente.length ? null : valides.find((l) => l.hash && l.hash !== location.hash));
      const ligne = (l) => {
        const cl = l.etat === "erreur" ? "err" : l.etat === "refuse" || l.etat === "annule" ? "non" : l.etat === "valide" ? "ok" : l.vif ? "vif" : "perdu";
        const fin = l.etat === "erreur" ? `<small>${esc(l.erreur || "Impossible")}</small>` : l.etat === "refuse" ? `<small>Refusé</small>` : l.etat === "annule" ? `<small>Annulé</small>`
          : l.etat === "valide" ? `<span class="ia-ok">${picto("check")}</span>`
          : l.vif ? `<span class="colle"><button class="ghost small" data-k="${k}" data-l="${l.i}" data-act="chg-ok" title="Valider ce changement" aria-label="Valider ce changement">${picto("check")}</button><button class="ghost small" data-k="${k}" data-l="${l.i}" data-act="chg-non" title="Refuser ce changement" aria-label="Refuser ce changement">${picto("x")}</button></span>` : `<small>Non appliqué</small>`;
        return `<div class="ia-chg-x ${cl}"><span class="g g-${esc(l.action)}" title="${esc(VERBES[l.action] ?? "")}">${picto(l.action === "creer" ? "plus" : l.action === "modifier" ? "pencil" : "trash-2")}</span>
          <span class="t"><b>${esc(l.lib || "")}</b>${l.avant && l.action !== "creer" ? `<del>${esc(l.avant)}</del>` : ""}${l.apres ? `<span>${esc(l.apres)}</span>` : ""}</span>${fin}</div>`;
      };
      return `<div class="ia-carte ia-chg ${attente.length ? "ia-vivant" : valides.length ? "fait" : ""}">
        <div class="ia-c-h"><span class="ia-chg-ic">${picto("sparkles")}</span> <span>${attente.length ? "Aperçu sur la page" : "Changements"}${c.titre ? ` · ${esc(c.titre)}` : ""}</span><span class="sp"></span><small>${L.length} changement${L.length > 1 ? "s" : ""}</small></div>
        <div class="ia-chg-l">${vu.map(ligne).join("")}</div>
        ${attente.length ? `<p class="ia-note">${picto("info")} Rien n'est enregistré tant que tu n'as pas validé.</p>` : ""}
        <div class="ia-c-a">${attente.length ? `<span class="colle"><button class="primary small" data-k="${k}" data-act="chg-ok">${picto("check")} Valider${attente.length > 1 ? " tout" : ""}</button><button class="ghost small" data-k="${k}" data-act="chg-non">Refuser</button></span>`
          : perdus.length ? `<button class="ghost small" data-k="${k}" data-act="chg-revoir">${picto("sparkles")} Revoir l'aperçu</button>`
          : valides.length ? `<span class="ia-ok">${picto("circle-check")} ${valides.length > 1 ? `${valides.length} changements validés` : "Changement validé"}</span>` : `<span class="ia-chg-rien">Aucun changement appliqué</span>`}
          <span class="sp"></span>${ailleurs ? `<button class="ghost small" data-k="${k}" data-act="chg-voir">Voir sur la page</button>` : ""}${!attente.length && defaisables.length ? `<button class="link" data-k="${k}" data-act="chg-annuler">Annuler</button>` : ""}</div>
      </div>`;
    }
    if (c.type === "fiche") {
      const a = c.args, ph = Array.isArray(a.phases) ? a.phases : [];
      const sur = c.fiche ? "Mettre dans la fiche" : "Créer la fiche";
      const det = [a.numSeance && `Séance ${a.numSeance}`, a.duree].filter(Boolean).join(" · ");
      return `<div class="ia-carte ${fait ? "fait" : ""}">
        <div class="ia-c-h">${ico("fiches")} <span>${c.fiche ? "Pour cette fiche" : "Fiche de prép"}${a.titre ? ` · ${esc(a.titre)}` : ""}</span><span class="sp"></span><small>${esc(det)}</small></div>
        ${a.objectif ? `<p class="ia-obj">${picto("target")}${esc(a.objectif)}</p>` : ""}
        ${ph.length ? `<div class="ia-fiche">${ph.map((p, i) => `<b>${i + 1}</b><span>${esc([p.type, p.titre].filter(Boolean).join(" : "))}${p.deroulement ? `<small class="ia-der">${esc(p.deroulement)}</small>` : ""}</span><small>${esc(p.duree || "")}</small>`).join("")}</div>` : ""}
        ${a.traceEcrite ? `<div class="ia-trace"><b>Trace écrite</b>${esc(a.traceEcrite)}</div>` : ""}
        ${a.materiel ? `<p class="ia-mat">${picto("package")} ${esc(a.materiel)}</p>` : ""}
        ${actions(sur, "Modifier")}
      </div>`;
    }
    if (c.type === "mot") {
      const a = c.args, paras = String(a.texte || "").trim().split(/\n\s*\n/).map((p) => `<p>${esc(p).replace(/\n/g, "<br>")}</p>`).join("");
      return `<div class="ia-carte ${fait ? "fait" : ""}">
        <div class="ia-c-h">${ico("gen-mot-parents")} <span>Mot aux familles${a.titre ? ` · ${esc(a.titre)}` : ""}</span><span class="sp"></span><small>À imprimer</small></div>
        <div class="ia-mot">${paras}${a.signe ? `<p class="ia-mot-s">${esc(a.signe)}</p>` : ""}</div>
        ${COUPON[a.coupon] ? `<p class="ia-mat">${picto("scissors")} Coupon : ${esc(COUPON[a.coupon])}${a.objet ? ` · ${esc(a.objet)}` : ""}${a.avant ? ` · à rendre avant le ${esc(a.avant)}` : ""}</p>` : ""}
        ${actions(`Mettre dans À imprimer`, "Modifier")}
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
    if (m.role === "user") return `${m.pieces?.length ? `<div class="ia-pj ia-pj-moi">${piecesHTML(m.pieces, false)}</div>` : ""}<div class="ia-moi">${esc(m.texte)}</div>`;
    const base = m.base?.length ? `<div class="ia-src">${picto("eye")} Basé sur ${m.base.map((b) => `<span>${esc(b)}</span>`).join("")}${m.cout ? `· ${m.cout} crédit${m.cout > 1 ? "s" : ""}` : ""}</div>` : "";
    const paras = markdown(m.texte || "");
    const choix = m.choix?.length && mi === conv.messages.length - 1 && !enCours ? `<div class="ia-rapides ia-choix">${m.choix.map((r) => `<button class="ghost" data-rapide="${esc(r)}">${esc(r)}</button>`).join("")}</div>` : "";
    return `<div class="ia-lui"><span class="ia-av">${picto("sparkles")}</span><div class="ia-corps">${base}${paras}${(m.cartes ?? []).map((c, ci) => carteHTML(c, mi, ci)).join("")}${choix}</div></div>`;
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
    return bandeau + conv.messages.map(messageHTML).join("")
      + (enCours ? `<div class="ia-lui"><span class="ia-av">${picto("sparkles")}</span><div class="ia-corps"><p class="ia-attente"><i></i><i></i><i></i></p></div></div>` : "")
      + (erreur ? `<p class="ia-err">${picto("triangle-alert")} ${esc(erreur)}</p>` : "");
  }

  function dessiner() {
    const tete = `<div class="ia-tete">
      <span class="colle ia-ico-btns"><button class="ghost" data-act="nouvelle" title="Nouvelle conversation" aria-label="Nouvelle conversation">${NOUVELLE}</button><button class="ghost ${pop === "hist" ? "on" : ""}" data-act="hist" title="Historique" aria-label="Historique">${picto("clock")}</button><button class="ghost ${conv.fantome ? "on" : ""}" data-act="fantome" title="Conversation sans historique" aria-label="Conversation sans historique" aria-pressed="${conv.fantome}">${picto("ghost")}</button></span>
      <span class="ti">${opts.panneau ? "" : `<b>${esc(titreConv())}</b>`}</span>
      ${creditsHTML()}<button class="ia-gear ${pop === "gear" ? "on" : ""}" data-act="gear" title="Réglages de la conversation" aria-label="Réglages de la conversation">${picto("settings")}</button>
      ${opts.fermer ? `<button class="ghost fa-x" data-act="fermer" title="Fermer" aria-label="Fermer">${picto("x")}</button>` : ""}</div>`;
    el.innerHTML = `${tete}<div class="ia-fil">${filHTML()}</div>
      <form class="ia-in">${pieces.length || erreurPJ ? `<div class="ia-pj">${piecesHTML(pieces, true)}${erreurPJ ? `<span class="ia-pj-err">${esc(erreurPJ)}</span>` : ""}</div>${pieces.length ? `<p class="ia-pj-note">${picto("info")} Une photo ou un PDF part tel quel : les prénoms qui y figurent ne sont pas remplacés.</p>` : ""}` : ""}
      <div class="ia-champ"><label class="ia-trombone ${enCours || pieces.length >= MAX_PIECES ? "off" : ""}" title="Joindre une photo ou un PDF" aria-label="Joindre une photo ou un PDF">${picto("paperclip")}<input type="file" accept="image/*,application/pdf" multiple hidden ${enCours || pieces.length >= MAX_PIECES ? "disabled" : ""}></label><textarea rows="1" placeholder="Demande à Turing…" aria-label="Demande à Turing" ${enCours ? "disabled" : ""}></textarea><button class="primary ronde" type="submit" title="Envoyer" aria-label="Envoyer" ${enCours ? "disabled" : ""}>${picto("send")}</button></div>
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
        try { pieces.push(await preparerPiece(f)); } catch (err) { erreurPJ = err.message; }
      }
      dessiner(); const t2 = el.querySelector("textarea"); t2.value = brouillon; t2.focus();
    };
    if (!enCours && matchMedia("(pointer:fine)").matches) ta.focus();
    remplirApercus();
  }
  // Aperçu des fiches à imprimer proposées : première page, à l'échelle de la carte (gardé en mémoire par série).
  const apercus = new Map();
  function remplirApercus() {
    for (const box of el.querySelectorAll("[data-imp]")) {
      const [mi, ci] = box.dataset.imp.split(":").map(Number), c = conv.messages[mi]?.cartes?.[ci]; if (!c) continue;
      const cle = `${conv.id}:${mi}:${ci}:${c.seed}:${c.corrige ? 1 : 0}`;
      const poser = (r) => { if (!box.isConnected) return;
        if (r.erreur) { box.innerHTML = `<span class="ia-imp-att">Aperçu impossible (${esc(r.erreur)}).</span>`; return; }
        const w = (r.paysage ? 297 : 210) * 96 / 25.4, s = Math.min(1, (box.clientWidth || 300) / w);
        box.innerHTML = `<div class="page-wrap${r.paysage ? " paysage" : ""}" style="--s:${s};width:${w * s}px;height:${(r.paysage ? 210 : 297) * 96 / 25.4 * s}px">${r.pages[0]}</div>${r.pages.length > 1 ? `<small>${r.pages.length} pages</small>` : ""}`; };
      if (apercus.has(cle)) { poser(apercus.get(cle)); continue; }
      Promise.resolve().then(() => ctx.pagesModele(c.args.modele, c.args.reglages, c.seed, !!c.corrige)).then((r) => r, (e) => ({ erreur: e?.message || "erreur" })).then((r) => { apercus.set(cle, r); poser(r); });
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
      return `<div class="ia-pop2 ia-pop-hist" role="dialog" aria-label="Historique"><div class="ia-hist">${lignes || `<p class="s">Pas encore de conversation gardée.</p>`}</div></div>`;
    }
    const cx = ctx.resume(page().fiche);
    return `<div class="ia-pop2 ia-pop-gear" role="dialog" aria-label="Réglages de la conversation"><h4>Cette conversation</h4><p class="s">L'assistant trouve seul ce qui sert à ta demande.</p>
      ${cx.map(([ic, t, s]) => `<div class="lg">${picto(ic)}<span>${esc(t)}<small>${esc(s)}</small></span></div>`).join("")}
      <hr><div class="lg">${picto("lock")}<span>Prénoms des élèves<small>Jamais envoyés, remplacés avant l'envoi</small></span></div>
      <div class="lg">${picto("coins")}<span>${solde?.illimite || (solde && solde.restant == null) ? `Sans limite de crédits<small>${solde.utilises} utilisés ce mois-ci</small>` : `${solde ? `${solde.restant} crédits sur ${solde.quota}` : "Crédits du mois"}<small>Ils reviennent le 1er du mois</small>`}</span></div>
      ${conv.messages.length && !conv.fantome ? `<hr><button class="danger-l" data-act="suppr">${picto("x")} Supprimer cette conversation</button>` : ""}</div>`;
  }

  async function envoyer(texte) {
    texte = String(texte ?? "").trim();
    if ((!texte && !pieces.length) || enCours) return;
    // « oui », « valide », « non »… tapés juste après un aperçu : la réponse s'applique à cet aperçu (celui du dernier message), sans appeler l'IA.
    const enAttente = conv.messages.flatMap((m, mi) => (mi === conv.messages.length - 1 ? m.cartes ?? [] : []).map((c, ci) => [c, `${mi}:${ci}`])).filter(([c, k]) => c.type === "changements" && c.lignes.some((l, i) => l.etat === "attente" && ctx.etatApercu(`${conv.id}:${k}:${i}`) === "attente"));
    const oui = /^((oui|ouais|yes|ok|okay|d'accord|dac|valide|valid[ée]|je valide|parfait|c'est bon|c bon|go|vas-y|vasy|fais[- ]le|confirme|je confirme|nickel|top|super|merci)[\s,.!]*){1,4}$/i.test(texte), non = /^((non|nan|refuse|je refuse|annule|laisse tomber|pas [çc]a|merci)[\s,.!]*){1,3}$/i.test(texte) && !/^merci/i.test(texte);
    if (enAttente.length && !pieces.length && (oui || non)) {
      conv.messages.push({ role: "user", texte });
      for (const [, k] of enAttente) await agirCarte(k, oui ? "chg-ok" : "chg-non");
      conv.messages.push({ role: "model", texte: oui ? "C'est validé et enregistré." : "D'accord, j'ai retiré ces changements.", cartes: [] });
      garder(conv); return dessiner();
    }
    if (!(await ctx.accord())) return;
    erreur = ""; erreurPJ = ""; pop = null;
    const jointes = pieces; pieces = [];
    if (!texte) texte = jointes.length > 1 ? "Voici des documents." : "Voici un document.";
    conv.messages.push(jointes.length ? { role: "user", texte, pieces: jointes } : { role: "user", texte });
    if (!conv.titre) conv.titre = texte.length > 48 ? texte.slice(0, 46).trim() + "…" : texte;
    enCours = true; dessiner();
    const { masquer, demasquer } = masqueur(ctx.prenoms());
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
    // v0.179 : l'assistant peut d'abord consulter les réglages de modèles « À imprimer » (outil consulter) : l'app les
    // ajoute au contexte et redemande, deux fois au plus.
    const consulte = { modeles: [] };
    for (let tour = 0; tour < 3; tour++) {
      try { r = await ctx.invoquer({ messages, contexte: { ...JSON.parse(masquer(JSON.stringify(cx.donnees))), ...(consulte.modeles.length ? { consulte } : {}) } }); }
      catch (e) { r = { erreur: e?.code || "reseau" }; }
      if (r.erreur) break;
      cout += r.cout ?? 0;
      const ids = (r.appels ?? []).filter((a) => a.nom === "consulter").flatMap((a) => (Array.isArray(a.args?.modeles) ? a.args.modeles : [])).map(String);
      const neufs = (ctx.detailsModeles?.(ids.filter((id) => !consulte.modeles.some((m) => m.id === id))) ?? []);
      r.appels = (r.appels ?? []).filter((a) => a.nom !== "consulter");
      if (!neufs.length || r.appels.length || tour === 2) break;
      consulte.modeles.push(...neufs);
    }
    if (!r.erreur) r.cout = cout;
    // v0.181 : tour de correction. Les changements proposés sont essayés à blanc ; s'il y en a d'impossibles (identifiant
    // inconnu, champ manquant, élément déjà fait…), l'assistant reçoit les raisons et refait sa proposition, une fois.
    // essai à blanc d'une réponse : la liste des changements impossibles, et « bons » = combien passent
    const rates = (rep) => { let bons = 0; const E = (rep.appels ?? []).flatMap((a) => { const ops = versChangements({ nom: a.nom, args: demasquer(a.args ?? {}) }, pg); if (!ops?.length || !ctx.essayerApercu) return [];
      return ctx.essayerApercu(ops).map((l, i) => (l.etat === "erreur" ? `- ${ops[i].type} ${ops[i].action} ${ops[i].id ?? ""} : ${l.erreur}` : (bons++, null))).filter(Boolean); }); E.bons = bons; return E; };
    if (!r.erreur) {
      const E = rates(r);
      if (E.length) {
        const suite = [...messages, { role: "model", texte: masquer(`${r.texte || ""}\n[Changements proposés : ${JSON.stringify((r.appels ?? []).filter((a) => a.nom === "proposer_changements").map((a) => a.args)).slice(0, 3000)}]`) },
          { role: "user", texte: masquer(`Message automatique de l'app : ${E.length} changement(s) de ta proposition sont impossibles et la prof ne les verra pas.\n${E.slice(0, 20).join("\n")}\nRefais ta proposition complète avec proposer_changements : garde ce qui marchait, corrige ou retire ce qui est impossible, et donne bien les champs à changer pour chaque changement. Ton message doit décrire seulement ce que tu fais vraiment.`) }];
        let r2; try { r2 = await ctx.invoquer({ messages: suite, contexte: { ...JSON.parse(masquer(JSON.stringify(cx.donnees))), ...(consulte.modeles.length ? { consulte } : {}) } }); } catch { r2 = { erreur: "reseau" }; }
        if (!r2.erreur) { r2.appels = (r2.appels ?? []).filter((a) => a.nom !== "consulter"); r2.cout = (r.cout ?? 0) + (r2.cout ?? 0); if (r2.credits) r.credits = r2.credits;
          const E2 = rates(r2); if (E2.length < E.length && E2.bons >= E.bons && (r2.appels.length || r2.texte)) r = { ...r2, credits: r.credits }; else r.cout = r2.cout; }
      }
    }
    enCours = false;
    if (r.credits) { solde = r.credits; ecrireJSON(CLE_SOLDE, solde); }
    if (r.erreur) {
      erreur = ERREURS[r.erreur] ?? ERREURS.ia_erreur;
      conv.messages.pop(); // la demande et ses pièces jointes restent dans le champ pour réessayer
      pieces = jointes;
      if (!conv.messages.length) conv.titre = "";
      dessiner(); el.querySelector("textarea").value = texte; return;
    }
    // Un outil qui touche la page ou un contenu existant devient des changements en aperçu ; sinon une carte à ajouter,
    // qui retient la fiche ou l'évaluation ouverte au moment de la demande (la prof peut changer de page ensuite).
    const cartes = (r.appels ?? []).filter((a) => TYPE_OUTIL[a.nom] || a.nom === "proposer_changements" || a.nom === "proposer_ouverture" || a.nom === "proposer_impression").map((a) => {
      const args = demasquer(a.args ?? {}), ops = versChangements({ nom: a.nom, args }, pg);
      if (a.nom === "proposer_impression") { const m = ctx.modeleRegle?.(String(args.modele ?? ""), args.reglages);
        return { type: "impression", args: { modele: String(args.modele ?? ""), titre: String(args.titre ?? "").slice(0, 100), reglages: (Array.isArray(args.reglages) ? args.reglages : []).filter((x) => x && x.cle != null).slice(0, 30).map((x) => ({ cle: String(x.cle), valeur: x.valeur })) }, nom: m?.nom ?? "", seed: Math.floor(Math.random() * 1e9), etat: "" }; }
      if (a.nom === "proposer_ouverture") return { type: "ouvrir", args: { adresse: String(args.adresse ?? ""), raison: String(args.raison ?? "").slice(0, 120) }, nom: ctx.nomAdresse?.(args.adresse) ?? "", etat: "" };
      if (ops) return { type: "changements", titre: String(args.resume ?? args.titre ?? "").slice(0, 80), ops, lignes: [] };
      return { type: TYPE_OUTIL[a.nom], args, etat: "" };
    }).filter((c) => (c.type === "ouvrir" || c.type === "impression" ? c.nom : c.type === "changements" ? c.ops.length : c.type === "evaluation" ? c.args.items?.length : c.type === "mot" ? c.args.texte : true));
    // v0.178 : jamais de réponse vide. Des changements que la page ne sait pas lire sont dits, pas avalés.
    const perdus = (r.appels ?? []).some((a) => a.nom === "proposer_changements") && !cartes.some((c) => c.type === "changements");
    let reponse = demasquer(r.texte || "");
    if (perdus && !cartes.length) reponse = "Je n'ai pas réussi à préparer ces changements. Redis-moi ce que tu veux changer, en nommant l'élément.";
    if (!reponse && !cartes.length) { r = { erreur: "ia_vide" }; erreur = ERREURS.ia_vide; conv.messages.pop(); pieces = jointes; if (!conv.messages.length) conv.titre = ""; dessiner(); el.querySelector("textarea").value = texte; return; }
    const choix = (Array.isArray(r.choix) ? r.choix : []).map((x) => demasquer(String(x)).slice(0, 80)).filter(Boolean).slice(0, 4);
    conv.messages.push({ role: "model", texte: reponse, cartes, base: cx.base, cout: r.cout, ...(choix.length ? { choix } : {}) });
    const mi = conv.messages.length - 1;
    cartes.forEach((c, ci) => { if (c.type === "changements") c.lignes = ctx.apercevoir(`${conv.id}:${mi}:${ci}`, c.ops); });
    // Cahier journal, devoirs : si la prof regarde un autre jour que celui qui change, la page va sur le jour modifié.
    { const page = location.hash.split("/")[1] || "", L = cartes.flatMap((c) => (c.type === "changements" ? c.lignes ?? [] : [])).filter((l) => l.etat !== "erreur" && l.hash?.startsWith(`#/${page}/`));
      if (["journal", "devoirs"].includes(page) && L.length && !L.some((l) => l.hash === location.hash)) ctx.allerA(L[0].hash); }
    garder(conv); dessiner();
  }

  async function agirCarte(k, act, ligne = null) {
    const [mi, ci] = k.split(":").map(Number), c = conv.messages[mi]?.cartes?.[ci]; if (!c) return;
    if (c.type === "ouvrir") return ctx.allerA(c.args.adresse);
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
      const cle = (i) => `${conv.id}:${mi}:${ci}:${i}`, vif = (l, i, e) => l.etat === e && ctx.etatApercu(cle(i)) === e;
      const vises = (e) => c.lignes.map((l, i) => [l, i]).filter(([l, i]) => vif(l, i, e) && (ligne == null || i === +ligne));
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
    if (t.dataset.retirer) { const brouillon = el.querySelector("textarea").value; pieces.splice(+t.dataset.retirer, 1); erreurPJ = ""; dessiner(); el.querySelector("textarea").value = brouillon; return; }
    if (t.dataset.conv) { const c = convs().find((x) => x.id === t.dataset.conv); if (c) { ctx.refuserTout?.(); conv = c; pop = null; erreur = ""; annulations.clear(); dessiner(); } return; }
    if (t.dataset.k) return agirCarte(t.dataset.k, t.dataset.act, t.dataset.l ?? null);
    const act = t.dataset.act;
    if (act === "nouvelle") { ctx.refuserTout?.(); conv = nouvelleConv(); pop = null; erreur = ""; annulations.clear(); return dessiner(); }
    if (act === "fantome") { ctx.refuserTout?.(); conv = nouvelleConv(!conv.fantome || !!conv.messages.length); pop = null; erreur = ""; return dessiner(); }
    if (act === "hist" || act === "gear") { pop = pop === act ? null : act; return dessiner(); }
    if (act === "credits") {
      pop = pop === "credits" ? null : "credits"; dessiner();
      if (pop === "credits") ctx.invoquer({ action: "stats" }).then((r) => {
        stats = r?.stats ? r : { erreur: r?.erreur || "ia_erreur" };
        if (r?.credits) { solde = r.credits; ecrireJSON(CLE_SOLDE, solde); }
        if (pop === "credits") dessiner();
      }).catch(() => { stats = { erreur: "reseau" }; if (pop === "credits") dessiner(); });
      return;
    }
    if (act === "suppr") { ctx.refuserTout?.(); supprimerConv(conv.id); conv = nouvelleConv(); pop = null; return dessiner(); }
    if (act === "fermer") return opts.fermer();
    if (pop && !t.closest(".ia-pop2")) { pop = null; dessiner(); }
  };
  const echap = (e) => { if (e.key === "Escape" && pop) { pop = null; dessiner(); } };
  document.addEventListener("keydown", echap);

  dessiner();
  // Solde à jour en arrivant (ne consomme rien).
  ctx.invoquer({ action: "solde" }).then((r) => { if (r?.credits) { solde = r.credits; ecrireJSON(CLE_SOLDE, solde); dessiner(); } else if (r?.erreur && ["session", "acces", "base_non_prete"].includes(r.erreur)) { erreur = ERREURS[r.erreur]; if (!conv.messages.length) dessiner(); } }).catch(() => {});
  const fin = () => { document.removeEventListener("keydown", echap); };
  // La page a changé (panneau de la bulle) : l'accueil vide se redessine, une conversation en cours ne bouge pas.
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
