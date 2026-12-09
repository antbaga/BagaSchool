// Comptes (Supabase) : inscription avec code d'invitation, connexion, administration, avis.
// Le client Supabase n'est chargé que si l'app est configurée (js/config.js).
import { SUPABASE_URL, SUPABASE_KEY } from "./config.js";

let sb = null, chargement = null;
export const configure = () => !!(SUPABASE_URL && SUPABASE_KEY);

function chargerScript(src) {
  return new Promise((ok, ko) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => ko(new Error("Chargement impossible : " + src)); document.head.append(s); });
}
export async function client() {
  if (!configure()) return null;
  if (sb) return sb;
  chargement ??= (async () => {
    if (!window.supabase?.createClient) await chargerScript("js/vendor/supabase.js");
    sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: "bagaschool-auth" },
    });
    return sb;
  })();
  return chargement;
}

// Messages d'erreur compréhensibles
export function messageErreur(e) {
  const m = String(e?.message || e || "");
  if (/invalid login credentials/i.test(m)) return "E-mail ou mot de passe incorrect.";
  if (/already registered|already been registered|user_already_exists/i.test(m)) return "Un compte existe déjà avec cet e-mail. Connecte-toi.";
  if (/database error saving new user|INVITATION_INVALIDE/i.test(m)) return "Ce code d'invitation n'est pas valable (inconnu, déjà utilisé ou expiré).";
  if (/password.*(at least|short|characters)|weak_password/i.test(m)) return "Mot de passe trop court : 8 caractères minimum.";
  if (/email not confirmed/i.test(m)) return "Ton adresse e-mail n'est pas encore confirmée : ouvre le lien reçu par e-mail.";
  if (/invalid.*email|email.*invalid/i.test(m)) return "Adresse e-mail invalide.";
  if (/rate limit|too many/i.test(m)) return "Trop d'essais. Réessaie dans quelques minutes.";
  if (/failed to fetch|network|load failed/i.test(m)) return "Pas de connexion internet. Réessaie quand tu es en ligne.";
  if (/LIAISON_utilise/.test(m)) return "Ce QR code ou ce lien a déjà servi (il ne marche qu'une fois). Affiche un nouveau code sur l'autre appareil, ou demande un nouveau lien.";
  if (/LIAISON_expire/.test(m)) return "Ce QR code ou ce lien a expiré, ou la connexion a été refusée. Affiche un nouveau code sur l'autre appareil, ou demande un nouveau lien.";
  if (/LIAISON_|appairage|appairer/i.test(m)) return "La liaison par QR code ne répond pas pour l'instant. Affiche un nouveau code pour réessayer, ou connecte-toi avec ton e-mail et ton mot de passe.";
  if (/CLE_EXISTE/.test(m)) return "Ton compte est déjà synchronisé depuis un autre appareil. Relie celui-ci par QR code, ou utilise ton kit de secours.";
  if (/CLE_DIFFERENTE/.test(m)) return "Cet appareil n'a pas la bonne clé pour tes données. Relie-le par QR code à un de tes autres appareils.";
  if (/CHIFFRE_KIT/.test(m)) return "Ce code de secours ne correspond pas. Vérifie chaque caractère.";
  if (/CHIFFRE_ENVELOPPE|CHIFFRE_CODE/.test(m)) return "La liaison n'a pas pu se faire de façon sûre. Recommence avec un nouveau code.";
  if (/ADMIN_SEULEMENT/.test(m)) return "Réservé à l'administratrice.";
  if (/PAS_SOI_MEME/.test(m)) return "Impossible sur ton propre compte.";
  if (/PAS_UN_ADMIN/.test(m)) return "Impossible sur un compte administrateur.";
  if (/COMPTE_INTROUVABLE/.test(m)) return "Ce compte n'existe plus ou il est désactivé.";
  if (/admin_(comptes|lien_connexion|deconnecter|desactiver|supprimer|prolonger)/.test(m)) return "Cette action n'est pas encore activée sur le serveur (script supabase/admin-comptes.sql à lancer).";
  if (/TROP_D_INVITATIONS/.test(m)) return "Tu as déjà 5 liens d'invitation en attente. Attends qu'ils servent, ou annules-en un.";
  if (/LIMITE_INVITATIONS/.test(m)) return "Tu as atteint la limite de 20 liens d'invitation. Écris-nous dans Messages si tu en as besoin d'autres.";
  if (/TROP_DE_MESSAGES/.test(m)) return "Beaucoup de messages en peu de temps : réessaie dans une heure.";
  if (/reinitialiser_ma_synchro|admin_reinitialiser_synchro/.test(m)) return "Cette action n'est pas encore activée sur le serveur (script supabase/reinitialiser-synchro.sql à lancer).";
  if (/NON_CONNECTE/.test(m)) return "Connecte-toi d'abord à ton compte.";
  if (SERVEUR_ANCIEN.test(m)) return "Cette fonction n'est pas encore activée sur le serveur (script supabase/messagerie.sql à lancer).";
  if (/TROP_DE_PARTAGES/.test(m)) return "Tu as déjà 30 liens de partage actifs. Supprimes-en un pour en créer un nouveau.";
  if (/creer_partage|lire_partage|relation .*partages/i.test(m)) return "Le partage n'est pas encore activé sur le serveur (script supabase/partages.sql à lancer).";
  return m || "Erreur inconnue.";
}
// Erreur renvoyée quand le script supabase/messagerie.sql n'est pas encore lancé.
const SERVEUR_ANCIEN = /admin_supprimer_conversation|admin_supprimer_avis|admin_avis_archive|archive_le|creer_mon_invitation|mes_invitations|annuler_mon_invitation|envoyer_message|messages_lus|messages_non_lus|admin_conversation|admin_repondre|relation .*messages|PGRST202|PGRST205/;
export const serveurAncien = (e) => SERVEUR_ANCIEN.test(String(e?.message || e || "") + " " + (e?.code || ""));
const verif = ({ data, error }) => { if (error) throw error; return data; };

export async function session() {
  const c = await client(); if (!c) return null;
  const { data } = await c.auth.getSession();
  return data.session;
}
export async function utilisateur() { return (await session())?.user ?? null; }
export async function surChangementSession(cb) {
  const c = await client(); if (!c) return;
  c.auth.onAuthStateChange((evt, s) => cb(evt, s));
}

export async function codeValide(code) {
  const c = await client();
  return verif(await c.rpc("invitation_valide", { p_code: code }));
}
export async function inscrire(email, mdp, code) {
  const c = await client();
  if (String(mdp).length < 8) throw new Error("Mot de passe trop court : 8 caractères minimum.");
  if (!(await codeValide(code))) throw new Error("INVITATION_INVALIDE");
  const data = verif(await c.auth.signUp({ email: email.trim(), password: mdp, options: { data: { invitation: code.trim().toUpperCase() } } }));
  // Mail de bienvenue avec le lien de l'app (fonction Edge « bienvenue ») : sans attendre, un échec ne bloque pas l'inscription.
  if (data.session) c.functions.invoke("bienvenue").catch(() => {});
  return { session: data.session, aConfirmer: !data.session };
}
export async function connecter(email, mdp) {
  const c = await client();
  return verif(await c.auth.signInWithPassword({ email: email.trim(), password: mdp })).session;
}
// Appareils connectés au compte (sessions) et déconnexion à distance : supabase/appareils.sql (v0.211).
export async function idSession() {
  const s = await session(); if (!s?.access_token) return null;
  try { const b = s.access_token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"); return JSON.parse(atob(b + "===".slice((b.length + 3) % 4))).session_id || null; } catch { return null; }
}
export async function mesAppareils() { const c = await client(); return verif(await c.rpc("mes_appareils")); }
export async function deconnecterAppareil(id) { const c = await client(); return verif(await c.rpc("deconnecter_appareil", { p_id: id })) === true; }
export async function deconnecter() {
  const c = await client(); if (!c) return;
  await c.auth.signOut({ scope: "local" });
}
export async function changerMotDePasse(mdp) {
  if (String(mdp).length < 8) throw new Error("Mot de passe trop court : 8 caractères minimum.");
  const c = await client();
  verif(await c.auth.updateUser({ password: mdp }));
}
// Mot de passe oublié : e-mail avec un lien qui ramène dans l'app (Supabase ajoute #access_token=…&type=recovery).
// L'adresse de l'app doit figurer dans les « Redirect URLs » d'Auth, et un SMTP doit être réglé pour écrire à tout le monde.
export async function demanderNouveauMotDePasse(email) {
  const c = await client();
  verif(await c.auth.resetPasswordForEmail(String(email).trim(), { redirectTo: `${location.origin}${location.pathname}` }));
}
// Au démarrage : le lien de l'e-mail a-t-il ouvert l'app ? "recuperation" (session ouverte), "lien_expire", ou null.
export async function retourLienMotDePasse() {
  const h = new URLSearchParams(location.hash.replace(/^#\/?/, ""));
  if (h.get("error_code") || (h.get("error") && h.get("error_description"))) return "lien_expire";
  if (h.get("type") !== "recovery" || !h.get("access_token") || !h.get("refresh_token")) return null;
  const c = await client();
  verif(await c.auth.setSession({ access_token: h.get("access_token"), refresh_token: h.get("refresh_token") }));
  return "recuperation";
}
export async function supprimerCompte() {
  const c = await client();
  verif(await c.rpc("supprimer_mon_compte"));
  await c.auth.signOut({ scope: "local" });
}
export async function signalerPresence(version) {
  const c = await client(); if (!c) return;
  await c.rpc("je_suis_la", { p_version: version }).then(() => {}, () => {});
}

// ---------- liaison d'appareils par QR code (supabase/appairage.sql + fonction Edge « appairer ») ----------
// Code affiché par un appareil connecté : l'autre appareil le scanne et reçoit le compte.
// Avec confirmation : l'autre appareil devra être autorisé ici (supabase/liaison-confirmation.sql). Serveur pas encore à jour : sans.
export async function creerCodeLiaison() {
  const c = await client();
  const r = await c.rpc("creer_appairage", { p_confirmer: true });
  if (!r.error) return r.data;
  return verif(await c.rpc("creer_appairage"));
}
// État d'un code affiché ici : { utilise, demande, appareil } ; null si le serveur n'a pas encore la confirmation.
export async function etatCodeLiaison(code) {
  const c = await client();
  const r = await c.rpc("etat_appairage", { p_code: code });
  if (r.error) return null;
  return r.data;
}
// Serveur sans supabase/chiffrement.sql : la fonction n'a pas encore le paramètre de l'enveloppe.
const ancienneSignature = (e) => /PGRST202|function .* does not exist|schema cache/i.test(`${e?.code} ${e?.message}`);
// enveloppe : clé du compte chiffrée pour l'appareil qui demande (js/chiffre.js), ou rien si cet appareil n'a pas de clé.
export async function repondreCodeLiaison(code, ok, enveloppe = null) {
  const c = await client();
  if (enveloppe && ok) {
    const r = await c.rpc("repondre_appairage", { p_code: code, p_ok: true, p_enveloppe: enveloppe });
    if (!r.error) return r.data === true;
    if (!ancienneSignature(r.error)) throw r.error;
  }
  return verif(await c.rpc("repondre_appairage", { p_code: code, p_ok: !!ok })) === true;
}
// Code affiché par un appareil pas encore connecté : un appareil connecté le scanne et lui prête le compte.
export async function approuverCodeLiaison(code, enveloppe = null, cle = null) {
  const c = await client();
  if (enveloppe) {
    const r = await c.rpc("approuver_appairage", { p_code: code, p_enveloppe: enveloppe, p_cle: cle });
    if (!r.error) return r.data;
    if (!ancienneSignature(r.error)) throw r.error;
  }
  return verif(await c.rpc("approuver_appairage", { p_code: code }));
}
export async function codeLiaisonUtilise(code) { const c = await client(); return verif(await c.rpc("appairage_utilise", { p_code: code })) === true; }
export const nouveauCodeLocal = () => [...crypto.getRandomValues(new Uint8Array(18))].map((b) => b.toString(16).padStart(2, "0")).join("");
// Échange un code contre une session. Renvoie "ok", "attente" (pas encore approuvé) ou lève une erreur.
// L'appareil qui scanne se présente (identifiant aléatoire gardé le temps du code, nom lisible) pour être autorisé.
const demandeurs = new Map();
const nomAppareil = () => {
  const ua = navigator.userAgent;
  const os = /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) ? "iPad" : /Android/.test(ua) ? (/Mobile/.test(ua) ? "Téléphone Android" : "Tablette Android")
    : /Windows/.test(ua) ? "Ordinateur Windows" : /Mac OS X/.test(ua) ? "Mac" : /CrOS/.test(ua) ? "Chromebook" : /Linux/.test(ua) ? "Ordinateur Linux" : "Appareil";
  const nav = /Edg\//.test(ua) ? "Edge" : /Firefox\//.test(ua) ? "Firefox" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "";
  return nav ? `${os} · ${nav}` : os;
};
// cle : clé publique éphémère de cet appareil (js/chiffre.js), pour recevoir la clé du compte.
// Une fois connecté, ce que l'autre appareil a envoyé pour cet appareil est lisible avec liaisonRecue(code).
const recues = new Map();
export const liaisonRecue = (code) => recues.get(code) ?? null;
export async function utiliserCodeLiaison(code, cle = null) {
  const c = await client();
  if (!demandeurs.has(code)) demandeurs.set(code, nouveauCodeLocal());
  const { data, error } = await c.functions.invoke("appairer", { body: { code, demandeur: demandeurs.get(code), appareil: nomAppareil(), ...(cle ? { cle } : {}) } });
  if (error) {
    let corps = null; try { corps = await error.context?.json?.(); } catch {}
    throw new Error(corps?.erreur ? "LIAISON_" + corps.erreur : "LIAISON_INDISPONIBLE");
  }
  if (data?.attente) return data.confirmation ? "confirmation" : "attente";
  if (data?.erreur) throw new Error("LIAISON_" + data.erreur);
  const ses = verif(await c.auth.verifyOtp({ token_hash: data.token_hash, type: "magiclink" }));
  recues.set(code, { enveloppe: data.enveloppe ?? null, cle_a: data.cle_a ?? null, uid: ses?.user?.id ?? ses?.session?.user?.id ?? null });
  return "ok";
}

// ---------- clé du compte : copie fermée par le kit de récupération (supabase/chiffrement.sql) ----------
// Renvoie { empreinte, kit } ou null (pas encore de clé pour ce compte) ; undefined si le serveur n'a pas la table.
export async function cleServeur() {
  const c = await client(); const u = await utilisateur(); if (!u) return null;
  const r = await c.from("cles").select("empreinte, kit, maj_le").eq("user_id", u.id).maybeSingle();
  if (r.error) { if (/PGRST205|relation .*cles|schema cache/i.test(`${r.error.code} ${r.error.message}`)) return undefined; throw r.error; }
  return r.data;
}
// premiere = true : refuse s'il existe déjà une clé pour ce compte (un autre appareil l'a créée) → erreur « CLE_EXISTE ».
// Kit perdu : efface la clé fermée et les données chiffrées de son compte (supabase/reinitialiser-synchro.sql).
export async function reinitialiserSynchro() { const c = await client(); verif(await c.rpc("reinitialiser_ma_synchro")); }
export async function enregistrerKit(empreinte, kit, premiere) {
  const c = await client(); const u = await utilisateur(); if (!u) throw new Error("NON_CONNECTE");
  if (premiere) {
    const r = await c.from("cles").insert({ user_id: u.id, empreinte, kit });
    if (r.error?.code === "23505") throw new Error("CLE_EXISTE");
    verif(r); return;
  }
  const r = await c.from("cles").update({ empreinte, kit, maj_le: new Date().toISOString() }).eq("user_id", u.id).eq("empreinte", empreinte).select("user_id");
  if (!verif(r)?.length) throw new Error("CLE_DIFFERENTE");
}

// ---------- avis ----------
export async function envoyerAvis({ message, email, page, version }) {
  const c = await client();
  const u = await utilisateur();
  verif(await c.from("avis").insert({
    user_id: u?.id ?? null, email: (email || u?.email || "").slice(0, 200) || null, message: message.slice(0, 5000),
    page: (page || "").slice(0, 190), version_app: version, appareil: navigator.userAgent.slice(0, 390),
  }));
}

// ---------- invitations créées par une prof (supabase/messagerie.sql) ----------
export const invitations = {
  async creer(note) { const c = await client(); return verif(await c.rpc("creer_mon_invitation", { p_note: note || "" })); },
  async miennes() { const c = await client(); return verif(await c.rpc("mes_invitations")); },
  async annuler(code) { const c = await client(); verif(await c.rpc("annuler_mon_invitation", { p_code: code })); },
};

// ---------- messagerie (une conversation entre chaque prof et l'administratrice) ----------
const COLS_MSG = "id, user_id, de_admin, texte, page, version_app, cree_le";
// Prévient par mail l'autre côté (fonction Edge « messagerie ») ; sans attendre, une erreur n'empêche pas l'envoi.
const notifier = (c, id) => { c.functions.invoke("messagerie", { body: { id } }).catch(() => {}); };
export const messagerie = {
  // Renvoie { id } ; si le serveur n'a pas encore la messagerie, l'ancien « avis » est envoyé ({ ancien: true }).
  async envoyer({ texte, page, version }) {
    const c = await client();
    const r = await c.rpc("envoyer_message", { p_texte: texte, p_page: (page || "").slice(0, 190), p_version: version, p_appareil: navigator.userAgent.slice(0, 390) });
    if (r.error && serveurAncien(r.error)) { await envoyerAvis({ message: texte, page, version }); return { ancien: true }; }
    const id = verif(r); notifier(c, id); return { id };
  },
  async miens() { const c = await client(); const u = await utilisateur(); return verif(await c.from("messages").select(COLS_MSG).eq("user_id", u.id).order("cree_le").limit(500)); },
  async lus() { const c = await client(); await c.rpc("messages_lus").then(() => {}, () => {}); },
  // Nombre de non lus (0 si pas connectée ou serveur pas à jour).
  async nonLus() { const c = await client(); if (!c || !(await session())) return 0; const { data, error } = await c.rpc("messages_non_lus"); return error ? 0 : data || 0; },
  // Administratrice
  async conversations() { const c = await client(); return verif(await c.rpc("admin_conversations")); },
  async conversation(userId) { const c = await client(); return verif(await c.from("messages").select(COLS_MSG).eq("user_id", userId).order("cree_le").limit(500)); },
  async repondre(userId, texte) { const c = await client(); const id = verif(await c.rpc("admin_repondre", { p_user: userId, p_texte: texte })); notifier(c, id); return id; },
  async lue(userId) { const c = await client(); await c.rpc("admin_conversation_lue", { p_user: userId }).then(() => {}, () => {}); },
  async traitee(userId, oui) { const c = await client(); verif(await c.rpc("admin_conversation_traitee", { p_user: userId, p_oui: !!oui })); },
  // Boîte de réception (supabase/messagerie-gestion.sql) : archiver, supprimer, anciens avis anonymes.
  async gestionDispo() { const c = await client(); const { error } = await c.from("avis").select("archive_le").limit(1); return !error; },
  async archiver(userId, oui) { const c = await client(); verif(await c.rpc("admin_conversation_archivee", { p_user: userId, p_oui: !!oui })); },
  async supprimer(userId) { const c = await client(); return verif(await c.rpc("admin_supprimer_conversation", { p_user: userId })); },
  async avisAnonymes() { const c = await client(); return verif(await c.from("avis").select("*").is("user_id", null).order("cree_le", { ascending: false }).limit(300)); },
  async avisTraite(id, oui) { const c = await client(); verif(await c.from("avis").update({ traite: !!oui }).eq("id", id)); },
  async avisArchiver(id, oui) { const c = await client(); verif(await c.rpc("admin_avis_archive", { p_id: id, p_oui: !!oui })); },
  async avisSupprimer(id) { const c = await client(); verif(await c.rpc("admin_supprimer_avis", { p_id: id })); },
};

// ---------- administration ----------
export async function estAdmin() {
  const c = await client(); if (!c || !(await session())) return false;
  const { data, error } = await c.rpc("est_admin");
  return !error && data === true;
}
// Assistant IA ouvert pour ce compte ? (administratrice ou accès anticipé ; false si le script n'est pas lancé)
export async function iaMonAcces() {
  const c = await client(); if (!c || !(await session())) return false;
  const { data, error } = await c.rpc("ia_mon_acces");
  return !error && data === true;
}
export const admin = {
  async invitations() { const c = await client(); return verif(await c.from("invitations").select("*").order("cree_le", { ascending: false })); },
  async creerInvitations(nombre, note, max, jours) { const c = await client(); return verif(await c.rpc("creer_invitations", { p_nombre: nombre, p_note: note, p_max: max, p_jours: jours || null })); },
  async revoquer(code) { const c = await client(); verif(await c.rpc("revoquer_invitation", { p_code: code })); },
  async profils() { const c = await client(); return verif(await c.from("profils").select("*").order("cree_le", { ascending: false })); },
  // Comptes avec état (supabase/admin-comptes.sql). Serveur pas encore à jour : simple liste des profils, avec complet = false.
  async comptes() {
    const c = await client();
    const r = await c.rpc("admin_comptes");
    if (!r.error) return { complet: true, liste: r.data };
    if (!/admin_comptes|PGRST202|does not exist|schema cache/i.test(r.error.message + " " + r.error.code)) throw r.error;
    return { complet: false, liste: await this.profils() };
  },
  async lienConnexion(userId, heures = 24) { const c = await client(); return verif(await c.rpc("admin_lien_connexion", { p_user: userId, p_heures: heures })); },
  async reinitialiserSynchro(userId) { const c = await client(); verif(await c.rpc("admin_reinitialiser_synchro", { p_user: userId })); },
  async deconnecterPartout(userId) { const c = await client(); return verif(await c.rpc("admin_deconnecter", { p_user: userId })); },
  async desactiver(userId, oui) { const c = await client(); verif(await c.rpc("admin_desactiver", { p_user: userId, p_oui: !!oui })); },
  async supprimer(userId) { const c = await client(); verif(await c.rpc("admin_supprimer", { p_user: userId })); },
  async prolonger(code, jours) { const c = await client(); verif(await c.rpc("admin_prolonger_invitation", { p_code: code, p_jours: jours })); },
  async avis() { const c = await client(); return verif(await c.from("avis").select("*").order("cree_le", { ascending: false }).limit(300)); },
  // Assistant IA (supabase/ia-suivi.sql). Script pas encore lancé : iaStats renvoie null.
  async iaStats(jours = 30) {
    const c = await client(); const r = await c.rpc("admin_ia_stats", { p_jours: jours });
    if (!r.error) return r.data;
    if (/admin_ia_stats|PGRST202|does not exist|schema cache/i.test(r.error.message + " " + r.error.code)) return null;
    throw r.error;
  },
  async iaAcces(userId, mode, quota = null) { const c = await client(); verif(await c.rpc("admin_ia_acces", { p_user: userId, p_mode: mode, p_quota: quota })); },
  async marquerAvis(id, traite) { const c = await client(); verif(await c.from("avis").update({ traite }).eq("id", id)); },
};

// ---------- liens « Partager ma journée » (contenu déjà chiffré par partage.js) ----------
export const partages = {
  async creer(contenu, heures, jour) { const c = await client(); return verif(await c.rpc("creer_partage", { p_contenu: contenu, p_heures: heures, p_jour: jour || null })); },
  async lire(id) { const c = await client(); const rows = verif(await c.rpc("lire_partage", { p_id: id })); return rows?.[0] ?? null; },
  async miens() { const c = await client(); return verif(await c.from("partages").select("id, jour, expire_le, cree_le").gt("expire_le", new Date().toISOString()).order("cree_le", { ascending: false })); },
  async supprimer(id) { const c = await client(); verif(await c.from("partages").delete().eq("id", id)); },
};

// ---------- transport de synchronisation (utilisé par sync.js) ----------
// Une ligne par collection dans la table « donnees » ; un canal temps réel privé « u:<id> » pour
// prévenir les autres appareils d'une écriture, la télécommande et la liste des appareils connectés.
// chiffre = true : table donnees_chiffrees (blocs produits par js/chiffre.js, voir transportChiffre) ; l'ancienne table
// donnees (copies en clair d'avant la v0.66) n'est plus jamais lue ni écrite.
export async function transportSupabase(appareil, { chiffre = false } = {}) {
  const c = await client();
  const s = await session(); if (!s) return null;
  const uid = s.user.id;
  const table = chiffre ? "donnees_chiffrees" : "donnees", rpc = chiffre ? "ecrire_chiffre" : "ecrire";
  return {
    uid,
    async versions() {
      const rows = verif(await c.from(table).select("coll, version"));
      return Object.fromEntries(rows.map((r) => [r.coll, r.version]));
    },
    async lire(colls) {
      if (!colls.length) return {};
      const rows = verif(await c.from(table).select("coll, version, data").in("coll", colls));
      return Object.fromEntries(rows.map((r) => [r.coll, { v: r.version, data: r.data }]));
    },
    async ecrire(coll, base, data) { return verif(await c.rpc(rpc, { p_coll: coll, p_base: base, p_data: data })); },
    async canal({ message, appareils, statut }) {
      await c.realtime.setAuth();
      const ch = c.channel("u:" + uid, { config: { private: true, broadcast: { self: false }, presence: { key: appareil.id } } });
      ch.on("broadcast", { event: "m" }, ({ payload }) => message(payload));
      ch.on("presence", { event: "sync" }, () => appareils(Object.values(ch.presenceState()).flat().map((p) => ({ id: p.id, role: p.role }))));
      ch.subscribe(async (st) => {
        if (st === "SUBSCRIBED") { await ch.track({ id: appareil.id, role: appareil.role }); statut("ok"); }
        else if (st === "CHANNEL_ERROR" || st === "TIMED_OUT" || st === "CLOSED") statut("ko");
      });
      return {
        envoyer: (payload) => ch.send({ type: "broadcast", event: "m", payload }).then((r) => r === "ok"),
        fermer: () => c.removeChannel(ch),
      };
    },
  };
}
