// Fichier de sauvegarde protégé par un mot de passe (audit sécurité du 2026-12-03).
// Le fichier exporté contient les élèves : avec un mot de passe, il est chiffré sur l'appareil (AES-GCM 256 bits,
// clé dérivée du mot de passe par PBKDF2-SHA-256, 600 000 tours, sel aléatoire). Sans le mot de passe, personne
// ne peut le lire, pas même nous : un mot de passe oublié rend le fichier inutilisable.
const ITER = 600000;
const b64 = (u8) => { let s = ""; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000)); return btoa(s); };
const deB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function cle(mdp, sel, iter) {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(mdp.normalize("NFC")), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: sel, iterations: iter }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

export const estChiffre = (j) => j?.app === "bagaschool" && j.chiffre === 1 && typeof j.ct === "string";

// texte (le JSON de la sauvegarde) -> texte du fichier protégé
export async function chiffrerSauvegarde(texte, mdp) {
  const sel = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await cle(mdp, sel, ITER), new TextEncoder().encode(texte)));
  return JSON.stringify({ app: "bagaschool", chiffre: 1, kdf: { nom: "PBKDF2-SHA-256", tours: ITER, sel: b64(sel) }, iv: b64(iv), ct: b64(ct) });
}

// objet lu dans le fichier -> texte d'origine ; lève une erreur « MOT_DE_PASSE » si le mot de passe est faux
export async function dechiffrerSauvegarde(j, mdp) {
  const tours = Math.min(5e6, Math.max(1e5, +j.kdf?.tours || ITER));
  try {
    const clair = await crypto.subtle.decrypt({ name: "AES-GCM", iv: deB64(j.iv) }, await cle(mdp, deB64(j.kdf.sel), tours), deB64(j.ct));
    return new TextDecoder().decode(clair);
  } catch { throw new Error("MOT_DE_PASSE"); }
}
