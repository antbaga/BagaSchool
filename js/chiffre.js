// Chiffrement de bout en bout des données du compte (choix de Kiara, 2026-12-09 : « sécu max »).
// - Une clé AES-GCM 256 bits par compte, créée sur un appareil, jamais envoyée en clair au serveur.
// - Elle passe d'un appareil à l'autre par la liaison QR : échange ECDH P-256 éphémère, puis un code de 4 caractères
//   à comparer sur les deux écrans (le serveur relaie les clés publiques : sans la comparaison, il pourrait s'intercaler).
// - Kit de récupération : un code de 32 caractères (160 bits) qui chiffre une copie de la clé gardée sur le serveur.
//   Ni le serveur ni l'administratrice ne peuvent l'ouvrir. Kit perdu + tous les appareils perdus = données perdues.
// - Chaque bloc chiffré est lié au compte, à la collection et à son numéro de version (données associées AES-GCM) :
//   le serveur ne peut ni échanger deux blocs, ni remettre une ancienne version sans que l'appareil le voie.
// - Avant chiffrement : compression puis remplissage, pour que la taille ne trahisse pas le nombre d'élèves.
// Ce fichier ne dépend ni du DOM ni de Supabase : testable sous Node (tools/test-chiffre.mjs).
const te = new TextEncoder(), td = new TextDecoder();
const S = () => globalThis.crypto.subtle;
const alea = (n) => globalThis.crypto.getRandomValues(new Uint8Array(n));

export const b64u = (u8) => { let s = ""; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
export const deB64u = (s) => Uint8Array.from(atob(String(s).replace(/-/g, "+").replace(/_/g, "/") + "===".slice((String(s).length + 3) % 4)), (c) => c.charCodeAt(0));
const concat = (...l) => { const out = new Uint8Array(l.reduce((n, x) => n + x.length, 0)); let o = 0; for (const x of l) { out.set(x, o); o += x.length; } return out; };
const sha256 = async (u8) => new Uint8Array(await S().digest("SHA-256", u8));

// ---------- clé du compte ----------
// Extractible : il faut pouvoir l'envelopper pour l'autre appareil et pour le kit. Gardée dans IndexedDB comme
// objet CryptoKey (jamais en texte), avec l'identifiant du compte.
export const nouvelleCle = () => S().generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt", "decrypt"]);
const importerCle = (brut) => S().importKey("raw", brut, { name: "AES-GCM" }, true, ["encrypt", "decrypt"]);

// Empreinte lisible (8 caractères) : permet de vérifier que deux appareils ont la même clé, sans la révéler.
export async function empreinte(cle) {
  const brut = new Uint8Array(await S().exportKey("raw", cle));
  return base32((await sha256(concat(te.encode("bagaschool-empreinte-v1"), brut))).subarray(0, 5));
}

// ---------- compression + remplissage ----------
async function flux(u8, Classe, mode) {
  if (typeof Classe !== "function") return u8;
  const s = new Blob([u8]).stream().pipeThrough(new Classe(mode));
  return new Uint8Array(await new Response(s).arrayBuffer());
}
// Tailles par paliers : 8 paliers par doublement, 1 Ko au moins (12,5 % de surplus au plus).
export function palier(n) {
  if (n <= 1024) return 1024;
  const p = 2 ** Math.floor(Math.log2(n)), pas = p / 8;
  return Math.ceil(n / pas) * pas;
}
async function emballer(texte) {
  const z = typeof CompressionStream === "function";
  const corps = z ? await flux(te.encode(texte), CompressionStream, "gzip") : te.encode(texte);
  const out = new Uint8Array(palier(corps.length + 5));
  out[0] = z ? 1 : 0; new DataView(out.buffer).setUint32(1, corps.length); out.set(corps, 5);
  return out;
}
async function deballer(u8) {
  const n = new DataView(u8.buffer, u8.byteOffset).getUint32(1), corps = u8.subarray(5, 5 + n);
  if (n > u8.length - 5) throw new Error("CHIFFRE_FORMAT");
  return td.decode(u8[0] === 1 ? await flux(corps, DecompressionStream, "gzip") : corps);
}

// ---------- blocs de données ----------
// lien = { uid, coll, v } : un bloc ne s'ouvre qu'avec le même compte, la même collection et le même numéro de version.
export const lienDe = ({ uid, coll, v }) => te.encode(`bagaschool|f1|${uid}|${coll}|${v}`);
export async function chiffrer(cle, valeur, lien) {
  const iv = alea(12);
  const ct = new Uint8Array(await S().encrypt({ name: "AES-GCM", iv, additionalData: lienDe(lien) }, cle, await emballer(JSON.stringify(valeur ?? null))));
  return { f: 1, iv: b64u(iv), ct: b64u(ct) };
}
export const estBloc = (x) => x && typeof x === "object" && x.f === 1 && typeof x.iv === "string" && typeof x.ct === "string";
// Lève « CHIFFRE_ILLISIBLE » si la clé, le compte, la collection ou la version ne correspondent pas (ou si le bloc a été modifié).
export async function dechiffrer(cle, bloc, lien) {
  if (!estBloc(bloc)) throw new Error("CHIFFRE_FORMAT");
  let clair;
  try { clair = new Uint8Array(await S().decrypt({ name: "AES-GCM", iv: deB64u(bloc.iv), additionalData: lienDe(lien) }, cle, deB64u(bloc.ct))); }
  catch { throw new Error("CHIFFRE_ILLISIBLE"); }
  return JSON.parse(await deballer(clair));
}

// ---------- liaison : ECDH éphémère ----------
const ECDH = { name: "ECDH", namedCurve: "P-256" };
// Paire jetable, le temps d'une liaison. pub = clé publique brute en base64url (87 caractères), à mettre dans le QR ou à envoyer.
export async function ephemere() {
  const p = await S().generateKey(ECDH, false, ["deriveBits"]);
  return { priv: p.privateKey, pub: b64u(new Uint8Array(await S().exportKey("raw", p.publicKey))) };
}
export const pubValide = (s) => typeof s === "string" && /^[A-Za-z0-9_-]{86,88}$/.test(s);
// Secret commun entre la clé publique du QR (pubQ) et celle de l'autre appareil (pubS). Les deux côtés obtiennent les mêmes valeurs.
async function secretCommun(priv, pubAutre, pubQ, pubS) {
  const autre = await S().importKey("raw", deB64u(pubAutre), ECDH, false, []);
  const bits = new Uint8Array(await S().deriveBits({ name: "ECDH", public: autre }, priv, 256));
  const hk = await S().importKey("raw", bits, "HKDF", false, ["deriveBits", "deriveKey"]);
  const sel = await sha256(te.encode(`bagaschool-liaison-v1|${pubQ}|${pubS}`));
  const sas = new Uint8Array(await S().deriveBits({ name: "HKDF", hash: "SHA-256", salt: sel, info: te.encode("code") }, hk, 40));
  const cle = await S().deriveKey({ name: "HKDF", hash: "SHA-256", salt: sel, info: te.encode("enveloppe") }, hk, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  return { code: base32(sas).slice(0, 4), cle };
}
// moi = { priv, pub } ; role "q" si ma clé publique est dans le QR, "s" sinon. Renvoie { code, cle }.
// (Sans le compte : l'appareil qui scanne ne le connaît pas encore. Le compte est lié ensuite à l'enveloppe.)
export const accord = (moi, role, pubAutre) =>
  role === "q" ? secretCommun(moi.priv, pubAutre, moi.pub, pubAutre) : secretCommun(moi.priv, pubAutre, pubAutre, moi.pub);
// Enveloppe la clé du compte pour l'autre appareil (texte court, illisible pour le serveur).
export async function envelopper(cleCompte, accordAB, uid) {
  const iv = alea(12), brut = new Uint8Array(await S().exportKey("raw", cleCompte));
  const ct = new Uint8Array(await S().encrypt({ name: "AES-GCM", iv, additionalData: te.encode(`bagaschool-cle-v1|${uid}`) }, accordAB.cle, brut));
  return b64u(concat(iv, ct));
}
export async function deballerEnveloppe(texte, accordAB, uid) {
  const u8 = deB64u(texte);
  try { return await importerCle(new Uint8Array(await S().decrypt({ name: "AES-GCM", iv: u8.subarray(0, 12), additionalData: te.encode(`bagaschool-cle-v1|${uid}`) }, accordAB.cle, u8.subarray(12)))); }
  catch { throw new Error("CHIFFRE_ENVELOPPE"); }
}

// ---------- kit de récupération ----------
// Base32 de Crockford : pas de I, L, O, U (pas de confusion avec 1 et 0). 32 caractères = 160 bits.
const B32 = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
export function base32(u8) {
  let bits = 0, v = 0, out = "";
  for (const b of u8) { v = ((v << 8) | b) & 0x1fff; bits += 8; while (bits >= 5) { out += B32[(v >>> (bits - 5)) & 31]; bits -= 5; } }
  if (bits) out += B32[(v << (5 - bits)) & 31];
  return out;
}
export const nouveauCodeKit = () => base32(alea(20));
export const formaterKit = (c) => c.match(/.{1,4}/g).join("-");
// Saisie tolérante : minuscules, espaces, tirets, O pour 0, I et L pour 1.
export function lireKit(saisie) {
  const c = String(saisie || "").toUpperCase().replace(/[\s-]/g, "").replace(/O/g, "0").replace(/[IL]/g, "1");
  return /^[0-9A-HJKMNP-TV-Z]{32}$/.test(c) ? c : null;
}
const TOURS_KIT = 210000;
async function cleKit(code, sel, tours) {
  const base = await S().importKey("raw", te.encode(code), "PBKDF2", false, ["deriveKey"]);
  return S().deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: sel, iterations: tours }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}
// Copie de la clé du compte chiffrée par le code du kit, à garder sur le serveur.
export async function fermerKit(cleCompte, code, uid) {
  const sel = alea(16), iv = alea(12), brut = new Uint8Array(await S().exportKey("raw", cleCompte));
  const ct = new Uint8Array(await S().encrypt({ name: "AES-GCM", iv, additionalData: te.encode(`bagaschool-kit-v1|${uid}`) }, await cleKit(code, sel, TOURS_KIT), brut));
  return { f: 1, tours: TOURS_KIT, sel: b64u(sel), iv: b64u(iv), ct: b64u(ct) };
}
export async function ouvrirKit(kit, code, uid) {
  const tours = Math.min(2e6, Math.max(1e5, +kit?.tours || TOURS_KIT));
  try { return await importerCle(new Uint8Array(await S().decrypt({ name: "AES-GCM", iv: deB64u(kit.iv), additionalData: te.encode(`bagaschool-kit-v1|${uid}`) }, await cleKit(code, deB64u(kit.sel), tours), deB64u(kit.ct)))); }
  catch { throw new Error("CHIFFRE_KIT"); }
}

// ---------- transport chiffré pour js/sync.js ----------
// Enveloppe un transport (compte.transportSupabase(…, { chiffre: true })) : tout ce qui part est chiffré, tout ce qui
// arrive est vérifié puis déchiffré. Un bloc illisible (autre clé, bloc modifié, ancienne version renumérotée) arrête
// la synchro au lieu d'écraser quoi que ce soit (erreur « CHIFFRE_ILLISIBLE », t.illisible = true).
// Le canal temps réel (télécommande, « une autre machine a écrit ») est chiffré aussi : les messages en clair ou
// trop vieux (plus de 5 minutes : rejeu) sont ignorés.
export const FENETRE_CANAL = 5 * 60e3;
export function transportChiffre(t, cle, empreinteCle) {
  const uid = t.uid;
  const tc = {
    uid, ident: `${uid}|chiffre-v1|${empreinteCle}`, chiffre: true, illisible: false,
    versions: () => t.versions(),
    async lire(colls) {
      const recs = await t.lire(colls), out = {};
      for (const [coll, r] of Object.entries(recs)) out[coll] = { v: r.v, data: await ouvrir(coll, r.v, r.data) };
      return out;
    },
    async ecrire(coll, base, data) {
      const r = await t.ecrire(coll, base, await chiffrer(cle, data, { uid, coll, v: (base || 0) + 1 }));
      if (!r.ok && r.data != null) return { ...r, data: await ouvrir(coll, r.v, r.data) };
      return r;
    },
    async canal(h) {
      const ch = await t.canal({ ...h, message: async (p) => {
        try {
          if (!estBloc(p?.b)) return;
          const m = await dechiffrer(cle, p.b, { uid, coll: "canal", v: 0 });
          if (!m || Math.abs(Date.now() - (+m.ts || 0)) > FENETRE_CANAL) return;
          delete m.ts; h.message(m);
        } catch { /* message illisible : ignoré */ }
      } });
      return { envoyer: async (payload) => ch.envoyer({ b: await chiffrer(cle, { ...payload, ts: Date.now() }, { uid, coll: "canal", v: 0 }) }), fermer: () => ch.fermer() };
    },
  };
  async function ouvrir(coll, v, bloc) {
    try { return await dechiffrer(cle, bloc, { uid, coll, v }); }
    catch (e) { tc.illisible = true; throw e; }
  }
  return tc;
}
