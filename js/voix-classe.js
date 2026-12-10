// v0.238 : commande vocale en classe. Un bouton micro sur un outil ouvert et sur Mon tableau ; tant qu'il est allumé,
// une phrase qui commence par « Turing » lance un outil. Les ordres simples (minuteur, groupes, tirage, feu, niveau de
// voix, dés, pause) sont compris ici, sans IA ni crédit ; le reste part à Turing si la prof y a accès.
// La reconnaissance est celle du navigateur (comme la dictée) : sur l'appareil quand il sait le faire, sinon par ses serveurs.
import { picto } from "./pictos.js";

const Reco = () => window.SpeechRecognition || window.webkitSpeechRecognition;
const CLE_OK = "bagaschool-voix-classe-ok"; // "local" ou "distant" : l'explication a été lue pour ce mode
const REPOS = 20 * 60 * 1000; // sans ordre pendant 20 min, le micro se coupe seul
const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

// ---------- Comprendre une phrase (sans navigateur : testable seul) ----------
const MOTS = { zéro: 0, un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, onze: 11, douze: 12, treize: 13, quatorze: 14, quinze: 15, seize: 16, vingt: 20, trente: 30, quarante: 40, "quarante-cinq": 45, cinquante: 50, soixante: 60 };
const chiffres = (t) => t.replace(/\b(vingt|trente|quarante|cinquante)[- ](et[- ])?(un|une|deux|trois|quatre|cinq|six|sept|huit|neuf)\b/g, (_, d, _e, u) => String(MOTS[d] + MOTS[u]))
  .replace(new RegExp(`(^|[^\\p{L}-])(${Object.keys(MOTS).sort((a, b) => b.length - a.length).join("|")})(?![\\p{L}-])`, "gu"), (_, a, m) => a + MOTS[m]);
const APPEL = /(?:^|[^\p{L}])(?:turing|touring|turin|turingue|thuring|during|tu ring|tu ringues?)(?![\p{L}])[\s,.:!?]*/iu;

// comprendre("Turing, minuteur 10 minutes, groupes de 4") → { ordres: [{ outil, reglages, lance }], cmd, reste }
// null si la phrase ne s'adresse pas à Turing.
export function comprendre(phrase) {
  const brut = String(phrase ?? "").replace(/\s+/g, " ").trim(), m = APPEL.exec(brut);
  if (!m) return null;
  const dit = brut.slice(m.index + m[0].length).replace(/^(s'il te pla[iî]t|stp)[ ,]*/i, "").trim();
  const t = chiffres(dit.toLowerCase().replace(/[’`]/g, "'"));
  if (!t) return { ordres: [], cmd: null, reste: "", dit };
  if (/arr[êe]te(r)? d'[ée]couter|n'[ée]coute plus|coupe le micro|[ée]teins le micro|ferme le micro/.test(t)) return { ordres: [], cmd: "fin", reste: "", dit };
  const ordres = [], poser = (outil, reglages = [], lance = false) => { if (!ordres.some((o) => o.outil === outil)) ordres.push({ outil, reglages, lance }); };
  let cmd = null;
  for (const s of t.split(/[,;.]|\bpuis\b|\bet\b(?! demie?)/).map((x) => x.trim()).filter(Boolean)) {
    // minuteur : « minuteur 10 minutes », « 5 minutes », « un quart d'heure », « 1 minute 30 »
    const duree = (() => {
      let sec = 0, vu = false; const add = (n) => { sec += n; vu = true; };
      const h = /(\d+) ?(?:heures?|h)\b ?(\d+)?/.exec(s); if (h) add(+h[1] * 3600 + (+h[2] || 0) * 60);
      if (/demi[- ]heure/.test(s)) add(1800); if (/quart d'heure/.test(s)) add(900);
      const mi = /(\d+) ?(?:minutes?|min|mn)\b(?: ?(\d+)(?! ?(?:minutes?|groupes?|dés?|élèves?)))?/.exec(s); if (mi) add(+mi[1] * 60 + (mi[2] && !/secondes?/.test(s) ? +mi[2] : 0));
      if (/minutes? et demie?/.test(s)) add(30);
      const se = /(\d+) ?secondes?/.exec(s); if (se) add(+se[1]);
      return vu ? Math.min(7200, sec) : null;
    })();
    if (/minuteur|chrono|compte à rebours|timer|sablier/.test(s) || (duree != null && !/groupe|dés?\b/.test(s))) {
      poser("minuteur", duree ? [{ cle: "minutes", valeur: String(Math.floor(duree / 60)) }, { cle: "secondes", valeur: String(duree % 60) }] : [], !!duree); continue; }
    // groupes : « groupes de 4 », « 6 groupes », « binômes »
    const gt = /groupes? de (\d+)|par (\d+)\b/.exec(s), gn = /(\d+) (?:groupes?|[ée]quipes?)/.exec(s);
    if (gt || gn || /groupes?|[ée]quipes?|bin[ôo]mes?|trin[ôo]mes?/.test(s)) {
      const taille = gt ? +(gt[1] ?? gt[2]) : /bin[ôo]mes?/.test(s) ? 2 : /trin[ôo]mes?/.test(s) ? 3 : null;
      poser("groupes", taille ? [{ cle: "mode", valeur: "taille" }, { cle: "nombre", valeur: String(taille) }] : gn ? [{ cle: "mode", valeur: "nb" }, { cle: "nombre", valeur: gn[1] }] : [], true); continue; }
    if (/tir(e|er|age)\b.*(sort|hasard|[ée]l[èe]ve|quelqu'un|pr[ée]nom)|au sort|au hasard|d[ée]signe|interroge|choisis (un|une|quelqu'un)/.test(s)) { poser("tirage", [], true); continue; }
    const feu = /\b(?:feu|lumi[èe]re)\b.*?\b(rouge|orange|vert)\b/.exec(s) ?? /\b(rouge|orange|vert)\b.*\bfeu\b/.exec(s);
    if (feu || /\bfeu\b/.test(s)) { poser("feu", feu ? [{ cle: "couleur", valeur: feu[1] }] : []); continue; }
    const voix = /silence/.test(s) ? 0 : /chuchot/.test(s) ? 1 : /doucement|voix basse/.test(s) ? 2 : /parle à la classe|voix normale/.test(s) ? 3 : /parler fort|voix forte/.test(s) ? 4 : /niveau (?:de voix )?(\d)/.test(s) ? Math.min(4, +/niveau (?:de voix )?(\d)/.exec(s)[1]) : null;
    if (voix != null || /niveaux? de voix/.test(s)) { poser("voix", voix != null ? [{ cle: "niveau", valeur: String(voix) }] : []); continue; }
    const de = /(?:(\d+) )?(?<![\p{L}])dés?(?![\p{L}])/u.exec(s);
    if (de) { poser("des", [{ cle: "nombre", valeur: de[1] ?? (/\bdés\b/.test(s) ? "2" : "1") }], true); continue; }
    if (/\b(pause|stop|arr[êe]te)\b/.test(s)) { cmd ??= "pause"; continue; }
    if (/repren|continue|relance|red[ée]marre|c'est reparti/.test(s)) { cmd ??= "reprendre"; continue; }
    if (/remets? .*(z[ée]ro|à 0)|recommence/.test(s)) { cmd ??= "zero"; continue; }
  }
  return { ordres, cmd, reste: ordres.length || cmd ? "" : dit, dit };
}

// ---------- L'écoute ----------
let d = null, reco = null, actif = false, local = false, etat = { dit: "", suite: "", ton: "" }, pastille = null, demande = false, repos = 0, dernier = "";
export const voixDispo = () => !!Reco();
export const voixActive = () => actif;
export function installerVoix(deps) { d = deps; document.addEventListener("fullscreenchange", loger); document.addEventListener("visibilitychange", () => { if (document.hidden && actif) arreter(); }); }
// Bouton micro à poser dans une barre d'outil ; la classe .on suit l'écoute.
export const boutonVoix = (cls) => (voixDispo() ? `<button type="button" class="${cls} vx-btn${actif ? " on" : ""}" data-vx title="${actif ? "Arrêter d'écouter" : "Commander à la voix : « Turing, minuteur 5 minutes »"}" aria-label="Commande vocale" aria-pressed="${actif}">${picto("mic")}</button>` : "");
function majBoutons() { for (const b of document.querySelectorAll("[data-vx]")) { b.classList.toggle("on", actif); b.setAttribute("aria-pressed", actif); b.title = actif ? "Arrêter d'écouter" : "Commander à la voix : « Turing, minuteur 5 minutes »"; } }
document.addEventListener("click", (e) => { const b = e.target.closest?.("[data-vx]"); if (b) { e.preventDefault(); basculerVoix(); } });

function loger() { if (pastille) (document.fullscreenElement ?? document.body).append(pastille); }
function dessiner() {
  if (!actif && !demande) { pastille?.remove(); pastille = null; majBoutons(); return; }
  pastille ??= Object.assign(document.createElement("div"), { className: "vx" });
  pastille.classList.toggle("vx-info", demande);
  pastille.innerHTML = demande
    ? `<p>${picto("mic")} <b>Commande vocale.</b> Tant que le voyant est allumé, le micro reste ouvert et BagaSchool n'agit que sur les phrases qui commencent par « Turing ». ${local
      ? "La reconnaissance se fait sur cet appareil : rien de ce qui est dit ne le quitte."
      : "Ce navigateur envoie ce qu'il entend à ses serveurs pour le transcrire (Google pour Chrome, Apple pour Safari) : la voix des élèves aussi. BagaSchool ne garde rien."}</p>
      <span class="colle"><button type="button" class="primary small" data-vxa="ok">Écouter</button><button type="button" class="ghost small" data-vxa="non">Annuler</button></span>`
    : `<span class="vx-onde" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span><span class="vx-dit${etat.dit || etat.aide ? "" : " vx-veille"}">${etat.dit ? `« ${esc(etat.dit)} »` : etat.aide ? "Dis « Turing, minuteur 5 minutes »" : "Turing écoute"}</span>${etat.suite ? `<b class="vx-suite ${etat.ton}">${esc(etat.suite)}</b>` : ""}<button type="button" class="vx-x" data-vxa="fin" title="Arrêter d'écouter" aria-label="Arrêter d'écouter">${picto("x")}</button>`;
  pastille.setAttribute("role", "status");
  pastille.onclick = (e) => { const a = e.target.closest("[data-vxa]")?.dataset.vxa; if (a === "ok") { localStorage.setItem(CLE_OK, local ? "local" : "distant"); demande = false; ecouter(); } else if (a) arreter(); };
  loger(); majBoutons();
}
// la phrase et son résultat restent 5 s, puis la pastille se replie pour ne pas cacher l'outil
let repli = 0;
const replier = (ms) => { clearTimeout(repli); repli = setTimeout(() => { if (actif) { etat = { dit: "", suite: "", ton: "" }; dessiner(); } }, ms); };
const dire = (dit, suite = "", ton = "") => { etat = { dit, suite, ton }; dessiner(); replier(5000); };

export async function basculerVoix() {
  if (actif || demande) return arreter();
  const R = Reco(); if (!R) return;
  // sur l'appareil si le navigateur sait le faire en français (Chrome récent), sinon par ses serveurs
  local = false;
  try {
    if (R.available) {
      let dispo = await R.available({ langs: ["fr-FR"], processLocally: true });
      if (dispo === "downloadable" || dispo === "downloading") dispo = (await Promise.race([R.install({ langs: ["fr-FR"], processLocally: true }), new Promise((r) => setTimeout(() => r(false), 4000))])) ? "available" : dispo;
      local = dispo === "available";
    }
  } catch { local = false; }
  const lu = localStorage.getItem(CLE_OK);
  if (lu === "distant" || (lu === "local" && local)) return ecouter();
  demande = true; dessiner();
}
export function arreter() { actif = false; demande = false; const r = reco; reco = null; clearTimeout(repos); try { r?.stop(); } catch { /* déjà arrêtée */ } dessiner(); }

function ecouter() {
  const R = Reco(); if (!R) return;
  actif = true; etat = { dit: "", suite: "", ton: "", aide: true }; replier(7000);
  const lancer = () => {
    if (!actif) return;
    const r = new R(); r.lang = "fr-FR"; r.continuous = true; r.interimResults = true;
    if (local) try { r.processLocally = true; } catch { /* propriété absente */ }
    r.onresult = (e) => {
      if (reco !== r) return;
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i], t = res[0]?.transcript ?? "";
        if (!res.isFinal) { const c = comprendre(t); if (c) dire(c.dit || "Turing…"); continue; }
        entendre(t);
      }
    };
    r.onerror = (e) => { if (reco !== r) return;
      if (e.error === "not-allowed" || e.error === "service-not-allowed") { if (local && e.error === "service-not-allowed") { arreter(); local = false; if (localStorage.getItem(CLE_OK) === "distant") ecouter(); else { demande = true; dessiner(); } return; } arreter(); d?.toast("Micro refusé : autorise le micro pour BagaSchool dans les réglages du navigateur."); }
      else if (e.error === "network") { arreter(); d?.toast("La commande vocale a besoin d'une connexion à Internet sur ce navigateur."); }
      else if (e.error === "audio-capture") { arreter(); d?.toast("Aucun micro trouvé sur cet appareil."); } };
    // le navigateur coupe l'écoute après un silence : on la relance tant que le voyant est allumé
    r.onend = () => { if (reco === r && actif) setTimeout(lancer, 250); };
    reco = r;
    try { r.start(); } catch { arreter(); d?.toast("La commande vocale ne marche pas sur ce navigateur."); }
  };
  const veille = () => { clearTimeout(repos); repos = setTimeout(() => { if (actif) { arreter(); d?.toast("Commande vocale coupée après 20 minutes sans ordre."); } }, REPOS); };
  ecouter.veille = veille; veille(); lancer(); dessiner();
}

// Une phrase entière vient d'être reconnue.
export function entendre(texte) {
  const c = comprendre(texte); if (!c) return false;
  if (c.dit && c.dit === dernier && Date.now() - entendre.quand < 2500) return true; // même phrase rendue deux fois par le navigateur
  dernier = c.dit; entendre.quand = Date.now(); ecouter.veille?.();
  if (c.cmd === "fin") { arreter(); d?.toast("Commande vocale arrêtée."); return true; }
  if (!c.dit) { dire("", "Je t'écoute"); return true; }
  if (c.cmd) {
    const n = d?.commande(c.cmd) ?? 0;
    dire(c.dit, n ? { pause: "En pause", reprendre: "C'est reparti", zero: "Remis à zéro" }[c.cmd] : "Rien à " + { pause: "arrêter", reprendre: "reprendre", zero: "remettre à zéro" }[c.cmd], n ? "ok" : "non");
    if (!c.ordres.length) return true;
  }
  if (c.ordres.length) { const fait = d?.lancer(c.ordres); dire(c.dit, fait ? "Lancé" : "Impossible ici", fait ? "ok" : "non"); return true; }
  if (c.reste.split(" ").length >= 2 && d?.turing) { dire(c.dit, "Turing s'en occupe", "ok"); d.turing(c.reste); }
  else dire(c.dit, "Pas compris", "non");
  return true;
}
entendre.quand = 0;
