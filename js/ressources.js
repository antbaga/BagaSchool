// « Mes ressources » : PDF, images, vidéos, diapos importés dans l'app, rangés par dossier.
// Les fichiers restent sur cet appareil (IndexedDB, base séparée « bagaschool-fichiers ») :
// ils ne sont ni synchronisés ni inclus dans la sauvegarde JSON.
// Chaque fichier a des catégories (f.cats, v0.81) : aucune, une ou plusieurs parmi « À projeter », « Cours », « Privé ».
// Le privé (papiers administratifs…) ne s'affiche jamais dans l'outil de projection : il exclut les deux autres.
// Dossiers (v0.81) : store « dossiers » ({ id, nom, parent }), imbriqués comme sur un Drive ; un fichier a f.dossierId.
// f.dossier (texte) reste le nom du dossier, pour l'affichage ailleurs et pour les supports de séance ou d'APC.
// v0.62 : les annotations faites au tableau sur un document sont dans un store à part (annotations, clé = id du fichier).
import { picto } from "./pictos.js";
const DB = "bagaschool-fichiers", ST = "fichiers", AN = "annotations", DO = "dossiers";
let dbp;
const ouvrirDB = () => (dbp ??= new Promise((ok, ko) => {
  const r = indexedDB.open(DB, 3);
  r.onupgradeneeded = () => {
    if (!r.result.objectStoreNames.contains(ST)) r.result.createObjectStore(ST, { keyPath: "id" });
    if (!r.result.objectStoreNames.contains(AN)) r.result.createObjectStore(AN);
    if (!r.result.objectStoreNames.contains(DO)) r.result.createObjectStore(DO, { keyPath: "id" });
  };
  r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error);
}));
const tx = async (mode, fn, st = ST) => { const db = await ouvrirDB(); return new Promise((ok, ko) => { const t = db.transaction(st, mode); const q = fn(t.objectStore(st)); t.oncomplete = () => ok(q?.result); t.onerror = () => ko(t.error); t.onabort = () => ko(t.error); }); };
export const lister = async () => ((await tx("readonly", (s) => s.getAll())) || []).sort((a, b) => (b.ajoute || "").localeCompare(a.ajoute || ""));
export const lire = (id) => tx("readonly", (s) => s.get(id));
// Un fichier enregistré avec un nom de dossier (séance, APC, ancien fichier) est rangé dans le dossier de ce nom, créé au besoin.
export const enregistrer = async (f) => {
  if (f.dossier && !f.dossierId) f.dossierId = await dossierParNom(f.dossier);
  if (!f.cats) f.cats = cats(f);
  // Gardé pour une version antérieure de l'app (retour en arrière) : le privé y reste privé.
  f.rangement = f.cats.includes("prive") ? "prive" : f.cats[0] || "cours";
  return ecrire(f);
};
export const supprimer = async (id) => { const av = espion ? await lire(id).catch(() => null) : null; await tx("readwrite", (s) => s.delete(id)); await tx("readwrite", (s) => s.delete(id), AN).catch(() => {}); if (av) espion?.("res", id, av, null); };
// v0.248 : chaque écriture est signalée au retour en arrière (js/historique.js), avec la version d'avant.
let espion = null;
export const espionner = (f) => { espion = f; };
const copie = (o) => { try { return structuredClone(o); } catch { return { ...o }; } };
async function ecrire(f, st = ST) {
  const av = espion ? await tx("readonly", (s) => s.get(f.id), st).catch(() => null) : null;
  await tx("readwrite", (s) => s.put(f), st);
  espion?.(st === DO ? "dos" : "res", f.id, av, copie(f));
}
// Remise d'une version (retour en arrière) : sans rien signaler, sans rien recalculer.
export async function remettre(store, id, o) {
  const st = store === "dos" ? DO : ST;
  if (o) await tx("readwrite", (s) => s.put(o), st); else await tx("readwrite", (s) => s.delete(id), st);
}
export const lireBrut = (store, id) => tx("readonly", (s) => s.get(id), store === "dos" ? DO : ST);
export const toutSupprimer = async () => { await tx("readwrite", (s) => s.clear()); await tx("readwrite", (s) => s.clear(), AN).catch(() => {}); await tx("readwrite", (s) => s.clear(), DO).catch(() => {}); };
// Annotations d'un document : { [n° de page]: données de l'encre }.
export const lireAnnotations = async (id) => (await tx("readonly", (s) => s.get(id), AN).catch(() => null)) || {};
export const ecrireAnnotations = (id, a) => tx("readwrite", (s) => (Object.keys(a).length ? s.put(a, id) : s.delete(id)), AN);

// Catégories. Avant la v0.81 : un seul rangement (f.rangement) ; un fichier importé avant la v0.62
// (ou depuis une séance, une APC) est dans « Cours ».
export const RANGEMENTS = [
  ["projeter", "À projeter", picto("presentation")],
  ["cours", "Cours", picto("book-open")],
  ["prive", "Privé", picto("lock")],
];
const CLES = RANGEMENTS.map(([k]) => k);
export const cats = (f) => {
  if (Array.isArray(f?.cats)) { const c = CLES.filter((k) => f.cats.includes(k)); return c.includes("prive") ? ["prive"] : c; }
  return [CLES.includes(f?.rangement) ? f.rangement : "cours"];
};
export const dans = (f, k) => cats(f).includes(k);
export const projetable = (f) => !dans(f, "prive");
// Coche ou décoche une catégorie. Privé retire À projeter et Cours, et inversement.
export const basculer = (f, k) => {
  const c = cats(f);
  f.cats = c.includes(k) ? c.filter((x) => x !== k) : k === "prive" ? ["prive"] : [...c.filter((x) => x !== "prive"), k];
  return f;
};
// Met une catégorie à un état donné (sélection multiple : tous prennent l'état du document cliqué).
export const fixer = (f, k, on) => (dans(f, k) === on ? f : basculer(f, k));

// ---------- dossiers ----------
export const listerDossiers = async () => ((await tx("readonly", (s) => s.getAll(), DO)) || []).sort((a, b) => a.nom.localeCompare(b.nom, "fr", { numeric: true }));
export const enregistrerDossier = (d) => ecrire(d, DO);
const uidDo = () => "d" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export const creerDossier = async (nom, parent = "") => { const d = { id: uidDo(), nom: nom.trim() || "Nouveau dossier", parent: parent || "", cree: new Date().toISOString() }; await enregistrerDossier(d); return d; };
async function dossierParNom(nom) {
  const n = nom.trim().toLocaleLowerCase("fr");
  const d = (await listerDossiers()).find((x) => !x.parent && x.nom.trim().toLocaleLowerCase("fr") === n);
  return (d || (await creerDossier(nom))).id;
}
// Tous les dossiers sous un dossier (lui compris).
export const descendants = (dossiers, id) => { const out = new Set([id]); let n; do { n = out.size; dossiers.forEach((d) => { if (out.has(d.parent)) out.add(d.id); }); } while (out.size > n); return out; };
export const chemin = (dossiers, id) => { const out = []; let d = dossiers.find((x) => x.id === id); while (d && out.length < 30) { out.unshift(d); d = dossiers.find((x) => x.id === d.parent); } return out; };
// Supprime un dossier : ce qu'il contient (fichiers, sous-dossiers) remonte dans le dossier parent. Rien n'est perdu.
export async function supprimerDossier(id) {
  const dossiers = await listerDossiers(), d = dossiers.find((x) => x.id === id); if (!d) return;
  const parent = dossiers.find((x) => x.id === d.parent);
  for (const s of dossiers.filter((x) => x.parent === id)) await enregistrerDossier({ ...s, parent: d.parent || "" });
  for (const f of (await lister()).filter((x) => x.dossierId === id)) await ecrire({ ...f, dossierId: parent?.id || "", dossier: parent?.nom || "" });
  await tx("readwrite", (s) => s.delete(id), DO); espion?.("dos", id, d, null);
}
// Renomme un dossier et met à jour le nom gardé sur ses fichiers.
export async function renommerDossier(id, nom) {
  const d = (await listerDossiers()).find((x) => x.id === id); if (!d || !nom.trim()) return;
  d.nom = nom.trim(); await enregistrerDossier(d);
  for (const f of (await lister()).filter((x) => x.dossierId === id)) await ecrire({ ...f, dossier: d.nom });
}
export const deplacer = (f, dossier) => { f.dossierId = dossier?.id || ""; f.dossier = dossier?.nom || ""; return enregistrer(f); };
// Migration v0.81, une fois par fichier : catégories en liste, dossier texte → vrai dossier.
export async function migrer(liste) {
  let n = 0;
  for (const f of liste) if (!Array.isArray(f.cats) || (f.dossier && !f.dossierId)) { f.cats = cats(f); await enregistrer(f); n++; }
  return n;
}

// v0.257 : un lien (vidéo YouTube, site web) est un document comme un autre : f.lien = adresse, pas de blob.
// Il a un dossier et des catégories, s'ouvre au tableau (Projeter un document, Pause active) et ne quitte pas l'appareil.
export function idYoutube(u) {
  let x; try { x = new URL(String(u ?? "").trim()); } catch { return ""; }
  const h = x.hostname.replace(/^(www\.|m\.|music\.)/, "");
  let id = "";
  if (h === "youtu.be") id = x.pathname.slice(1).split("/")[0];
  else if (h === "youtube.com" || h === "youtube-nocookie.com") {
    id = x.searchParams.get("v") || (/^\/(embed|shorts|live|v)\/([^/?#]+)/.exec(x.pathname) || [])[2] || "";
  }
  return /^[\w-]{6,20}$/.test(id) ? id : "";
}
// Début de la vidéo (« ?t=90 », « t=1m30s », « start=90 »), en secondes.
export function debutYoutube(u) {
  let x; try { x = new URL(String(u ?? "").trim()); } catch { return 0; }
  const t = x.searchParams.get("t") || x.searchParams.get("start") || (/[#&]t=([^&]+)/.exec(x.hash) || [])[1] || "";
  const m = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/.exec(t);
  return m ? (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0) : 0;
}
// Adresse tapée ou collée : « youtube.com/… » ou « www.site.fr » sans https:// sont acceptés. "" si ce n'est pas une adresse web.
export function adresseWeb(t) {
  let s = String(t ?? "").trim();
  const m = /https?:\/\/[^\s"'<>]+/i.exec(s); if (m) s = m[0];
  else if (/^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(s)) s = "https://" + s;
  try { const u = new URL(s); return /^https?:$/.test(u.protocol) && u.hostname.includes(".") ? u.href : ""; } catch { return ""; }
}
export const vignetteYoutube = (f) => { const id = idYoutube(f?.lien); return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : ""; };
export const nomDuSite = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return String(u ?? ""); } };
export const estLien = (f) => !!f?.lien;

export function genre(f) {
  if (f?.lien) return idYoutube(f.lien) ? "youtube" : "site";
  const t = f.type || "", n = (f.nom || "").toLowerCase();
  if (t === "application/pdf" || n.endsWith(".pdf")) return "pdf";
  if (t.startsWith("image/")) return "image";
  if (t.startsWith("video/")) return "video";
  if (t.startsWith("audio/")) return "audio";
  if (/\.(pptx?|odp|key)$/.test(n)) return "diapo";
  if (/\.(docx?|odt|xlsx?|ods|rtf)$/.test(n)) return "bureautique";
  return "autre";
}
export const ICONES = { youtube: picto("monitor-play"), site: picto("globe"), pdf: picto("file-text"), image: picto("image"), video: picto("film"), audio: picto("music"), diapo: picto("chart-column"), bureautique: picto("square-pen"), autre: picto("folder") };
export const taille = (o) => o < 1e6 ? `${Math.max(1, Math.round(o / 1e3))} Ko` : `${(o / 1e6).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} Mo`;
export async function place() {
  try { const e = await navigator.storage?.estimate?.(); return e ? { utilise: e.usage || 0, dispo: e.quota || 0 } : null; } catch { return null; }
}
