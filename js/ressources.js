// « Mes ressources » : PDF, images, vidéos, diapos importés dans l'app, rangés par dossier.
// Les fichiers restent sur cet appareil (IndexedDB, base séparée « bagaschool-fichiers ») :
// ils ne sont ni synchronisés ni inclus dans la sauvegarde JSON.
// Chaque fichier a aussi un rangement (f.rangement) : « À projeter », « Cours » ou « Privé ».
// Le privé (papiers administratifs…) ne s'affiche jamais dans l'outil de projection.
// v0.62 : les annotations faites au tableau sur un document sont dans un store à part (annotations, clé = id du fichier).
import { picto } from "./pictos.js";
const DB = "bagaschool-fichiers", ST = "fichiers", AN = "annotations";
let dbp;
const ouvrirDB = () => (dbp ??= new Promise((ok, ko) => {
  const r = indexedDB.open(DB, 2);
  r.onupgradeneeded = () => {
    if (!r.result.objectStoreNames.contains(ST)) r.result.createObjectStore(ST, { keyPath: "id" });
    if (!r.result.objectStoreNames.contains(AN)) r.result.createObjectStore(AN);
  };
  r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error);
}));
const tx = async (mode, fn, st = ST) => { const db = await ouvrirDB(); return new Promise((ok, ko) => { const t = db.transaction(st, mode); const q = fn(t.objectStore(st)); t.oncomplete = () => ok(q?.result); t.onerror = () => ko(t.error); t.onabort = () => ko(t.error); }); };
export const lister = async () => ((await tx("readonly", (s) => s.getAll())) || []).sort((a, b) => (b.ajoute || "").localeCompare(a.ajoute || ""));
export const lire = (id) => tx("readonly", (s) => s.get(id));
export const enregistrer = (f) => tx("readwrite", (s) => s.put(f));
export const supprimer = async (id) => { await tx("readwrite", (s) => s.delete(id)); await tx("readwrite", (s) => s.delete(id), AN).catch(() => {}); };
export const toutSupprimer = async () => { await tx("readwrite", (s) => s.clear()); await tx("readwrite", (s) => s.clear(), AN).catch(() => {}); };
// Annotations d'un document : { [n° de page]: données de l'encre }.
export const lireAnnotations = async (id) => (await tx("readonly", (s) => s.get(id), AN).catch(() => null)) || {};
export const ecrireAnnotations = (id, a) => tx("readwrite", (s) => (Object.keys(a).length ? s.put(a, id) : s.delete(id)), AN);

// Rangements. Un fichier importé avant la v0.62 (ou depuis une séance, une APC) est rangé dans « Cours ».
export const RANGEMENTS = [
  ["projeter", "À projeter", picto("presentation")],
  ["cours", "Cours", picto("book-open")],
  ["prive", "Privé", picto("lock")],
];
export const rangement = (f) => (RANGEMENTS.some(([k]) => k === f?.rangement) ? f.rangement : "cours");
export const projetable = (f) => rangement(f) !== "prive";

export function genre(f) {
  const t = f.type || "", n = (f.nom || "").toLowerCase();
  if (t === "application/pdf" || n.endsWith(".pdf")) return "pdf";
  if (t.startsWith("image/")) return "image";
  if (t.startsWith("video/")) return "video";
  if (t.startsWith("audio/")) return "audio";
  if (/\.(pptx?|odp|key)$/.test(n)) return "diapo";
  if (/\.(docx?|odt|xlsx?|ods|rtf)$/.test(n)) return "bureautique";
  return "autre";
}
export const ICONES = { pdf: picto("file-text"), image: picto("image"), video: picto("film"), audio: picto("music"), diapo: picto("chart-column"), bureautique: picto("square-pen"), autre: picto("folder") };
export const taille = (o) => o < 1e6 ? `${Math.max(1, Math.round(o / 1e3))} Ko` : `${(o / 1e6).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} Mo`;
export async function place() {
  try { const e = await navigator.storage?.estimate?.(); return e ? { utilise: e.usage || 0, dispo: e.quota || 0 } : null; } catch { return null; }
}
