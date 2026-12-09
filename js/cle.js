// Clé de chiffrement du compte sur cet appareil (v0.201) : garde locale, activation, kit de récupération.
// Le chiffrement lui-même est dans js/chiffre.js ; la transmission par QR dans js/liaison.js.
// La clé est gardée dans IndexedDB (clé « _cleCompte ») comme objet CryptoKey, avec le compte auquel elle appartient.
// Elle n'est jamais dans le fichier d'export, ni envoyée en clair. Se déconnecter l'efface de l'appareil.
import * as db from "./db.js";
import * as C from "./chiffre.js";
import { picto } from "./pictos.js";
import { aide } from "./aide.js";

const CLE = "_cleCompte";
export async function cleLocale(uid) {
  const r = await db.get(CLE).catch(() => null);
  return r && r.uid === uid && r.cle ? r : null;
}
export async function garderCle(uid, cle) {
  const empreinte = await C.empreinte(cle);
  await db.set(CLE, { uid, cle, empreinte, depuis: Date.now() });
  return empreinte;
}
export const oublierCle = () => db.set(CLE, null);
export const formaterEmpreinte = (e) => `${e.slice(0, 4)} ${e.slice(4)}`;

// État pour l'affichage : { uid, locale, serveur } ; serveur === undefined : supabase/chiffrement.sql pas encore lancé.
export async function etat(compte) {
  const u = await compte.utilisateur().catch(() => null);
  if (!u) return null;
  const [locale, serveur] = await Promise.all([cleLocale(u.id), compte.cleServeur().catch(() => undefined)]);
  return { uid: u.id, email: u.email, locale, serveur };
}

// ---------- kit de récupération ----------
function texteKit(code, email, empreinte) {
  return `BagaSchool : kit de récupération\n\nCompte : ${email}\nCode de récupération : ${C.formaterKit(code)}\nEmpreinte de la clé : ${formaterEmpreinte(empreinte)}\nCréé le : ${new Date().toLocaleString("fr-FR")}\n\n`
    + `Ce code ouvre tes données chiffrées si tu perds tous tes appareils.\nGarde-le sur papier, dans un endroit sûr. Ne l'envoie à personne : personne ne te le demandera.\n`
    + `Sans ce code et sans aucun appareil relié, tes données ne peuvent pas être retrouvées, même par l'équipe BagaSchool.\n`;
}
function imprimerKit(ctx, code, email, empreinte) {
  const w = window.open("", "_blank", "width=720,height=820");
  if (!w) return alert("Le navigateur a bloqué la fenêtre d'impression. Télécharge plutôt le kit.");
  w.document.title = "Kit de récupération BagaSchool";
  w.document.body.innerHTML = `<div style="font-family:system-ui,sans-serif;max-width:620px;margin:40px auto;color:#222">
    <h1 style="font-size:22px">BagaSchool : kit de récupération</h1>
    <p>Compte : <b>${ctx.esc(email)}</b></p>
    <p style="font:700 26px/1.5 ui-monospace,Menlo,Consolas,monospace;letter-spacing:2px;border:2px solid #222;border-radius:10px;padding:16px;text-align:center">${C.formaterKit(code)}</p>
    <p>Empreinte de la clé : ${formaterEmpreinte(empreinte)} · créé le ${new Date().toLocaleDateString("fr-FR")}</p>
    <p>Ce code ouvre tes données chiffrées si tu perds tous tes appareils. Range cette feuille dans un endroit sûr. Ne l'envoie à personne : personne ne te le demandera.</p>
    <p>Sans ce code et sans aucun appareil relié, tes données ne peuvent pas être retrouvées, même par l'équipe BagaSchool.</p></div>`;
  w.focus(); w.print();
}
function telechargerKit(code, email, empreinte) {
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob([texteKit(code, email, empreinte)], { type: "text/plain" })), download: "bagaschool-kit-de-recuperation.txt" });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// Montre le code et attend que la prof le recopie (4 derniers caractères) avant d'enregistrer quoi que ce soit.
// enregistrer(code) : appelé après confirmation ; une erreur s'affiche et la fenêtre reste ouverte.
function fenetreKit(ctx, { titre, intro, code, email, empreinte, enregistrer, fini }) {
  ctx.openModal(`<h2>${picto("key-round")} ${titre}</h2>
    <p>${intro}</p>
    <p class="cle-code" aria-label="Code de récupération ${C.formaterKit(code)}"><span>${C.formaterKit(code.slice(0, 16))}-</span><span>${C.formaterKit(code.slice(16))}</span></p>
    <div class="colle plein-tel"><button class="ghost" id="kImp">${picto("printer")} Imprimer</button><button class="ghost" id="kDl">${picto("download")} Télécharger</button></div>
    <p class="hint">Sur papier de préférence. Pas en photo dans ton téléphone : si tu le perds, tu perds aussi le code.</p>
    <form id="kF"><label>Pour vérifier, tape les 4 derniers caractères du code<input name="fin" autocomplete="off" autocapitalize="characters" maxlength="4" required class="cle-saisie"></label>
    <p class="hint" id="kErr" role="alert"></p>
    <div class="actions"><button type="button" class="ghost" data-close>Annuler</button><button class="primary">J'ai rangé mon kit</button></div></form>`, (m) => {
    m.querySelector("#kImp").onclick = () => imprimerKit(ctx, code, email, empreinte);
    m.querySelector("#kDl").onclick = () => telechargerKit(code, email, empreinte);
    m.querySelector("#kF").onsubmit = async (e) => {
      e.preventDefault();
      const err = m.querySelector("#kErr"), b = e.target.querySelector("button.primary");
      if (C.lireKit(code.slice(0, 28) + e.target.fin.value) !== code) { err.textContent = "Ce ne sont pas les 4 derniers caractères du code."; return; }
      b.disabled = true; err.textContent = "Chiffrement et enregistrement…";
      try { await enregistrer(code); ctx.closeModal(true); fini?.(); }
      catch (x) { err.textContent = ctx.compte.messageErreur(x); b.disabled = false; }
    };
  });
}

// Première activation sur ce compte : crée la clé, fait faire le kit, enregistre la copie fermée, garde la clé ici.
export async function activer(ctx, fini) {
  const e = await etat(ctx.compte);
  if (!e) return;
  if (e.serveur) return alert(ctx.compte.messageErreur(new Error("CLE_EXISTE")));
  const cle = await C.nouvelleCle(), empreinte = await C.empreinte(cle), code = C.nouveauCodeKit();
  fenetreKit(ctx, {
    titre: "Ton kit de récupération", code, email: e.email, empreinte,
    intro: "Tes données vont être chiffrées sur cet appareil avant d'être envoyées : personne d'autre que toi ne peut les lire, pas même nous. Ce code est le seul moyen de les retrouver si tu perds tous tes appareils.",
    enregistrer: async (c) => { await ctx.compte.enregistrerKit(empreinte, await C.fermerKit(cle, c, e.uid), true); await garderCle(e.uid, cle); },
    fini,
  });
}
// Nouveau kit (l'ancien code ne marche plus). Même clé : les autres appareils ne changent rien.
export async function refaireKit(ctx, fini) {
  const e = await etat(ctx.compte);
  if (!e?.locale) return;
  const code = C.nouveauCodeKit();
  fenetreKit(ctx, {
    titre: "Nouveau kit de récupération", code, email: e.email, empreinte: e.locale.empreinte,
    intro: "Ce nouveau code remplace l'ancien, qui ne servira plus. Tes appareils reliés ne changent rien.",
    enregistrer: async (c) => ctx.compte.enregistrerKit(e.locale.empreinte, await C.fermerKit(e.locale.cle, c, e.uid), false),
    fini,
  });
}
// Retrouver la clé avec le kit (appareil neuf, tous les autres perdus).
export async function utiliserKit(ctx, fini) {
  const e = await etat(ctx.compte);
  if (!e?.serveur) return;
  ctx.openModal(`<h2>${picto("key-round")} Retrouver mes données</h2>
    <p>Tape le code de ton kit de récupération (32 caractères, les tirets sont facultatifs).</p>
    <form id="rF"><input name="code" class="cle-saisie" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX" required>
    <p class="hint" id="rErr" role="alert"></p>
    <div class="actions"><button type="button" class="ghost" data-close>Annuler</button><button class="primary">Ouvrir mes données</button></div></form>`, (m) => {
    m.querySelector("#rF").onsubmit = async (ev) => {
      ev.preventDefault();
      const err = m.querySelector("#rErr"), b = ev.target.querySelector("button.primary"), code = C.lireKit(ev.target.code.value);
      if (!code) { err.textContent = "Le code doit avoir 32 caractères (chiffres et lettres)."; return; }
      b.disabled = true; err.textContent = "Vérification…";
      try {
        const cle = await C.ouvrirKit(e.serveur.kit, code, e.uid);
        if ((await C.empreinte(cle)) !== e.serveur.empreinte) throw new Error("CHIFFRE_KIT");
        await garderCle(e.uid, cle); ctx.closeModal(true); fini?.();
      } catch (x) { err.textContent = ctx.compte.messageErreur(x); b.disabled = false; }
    };
  });
}

// ---------- bloc « Synchro chiffrée » de Réglages › Mon compte ----------
export async function remplirSection(box, ctx) {
  if (!box) return;
  const e = await etat(ctx.compte);
  if (!box.isConnected || !e) return;
  const bulle = aide(`<p>Tes données sont chiffrées sur l'appareil avant d'être envoyées. Le serveur ne garde que du chiffré : ni l'hébergeur, ni l'équipe BagaSchool ne peuvent lire tes élèves.</p><p>La clé passe d'un appareil à l'autre par le QR code de liaison, avec un code de 4 caractères à comparer sur les deux écrans.</p><p>Ce que l'assistant Turing lit, lui, est envoyé pour qu'il réponde (les prénoms sont remplacés).</p>`);
  if (e.serveur === undefined) { box.innerHTML = `<p class="hint">Synchro chiffrée : pas encore activée sur le serveur.</p>`; return; }
  if (e.locale) {
    box.innerHTML = `<p>${picto("lock")} <b>Synchro chiffrée activée</b> sur cet appareil.${bulle}</p>
      <p class="hint">${ctx.texteEtat?.() ?? ""} Empreinte de la clé : <b>${formaterEmpreinte(e.locale.empreinte)}</b> (la même sur tous tes appareils).</p>
      ${e.serveur && e.serveur.empreinte !== e.locale.empreinte ? `<p class="hint">${ctx.compte.messageErreur(new Error("CLE_DIFFERENTE"))}</p>` : ""}
      <div class="colle plein-tel"><button class="ghost" id="cQR2">${picto("monitor-smartphone")} Relier un appareil</button><button class="ghost" id="cKit">${picto("key-round")} Refaire mon kit</button></div>`;
    box.querySelector("#cQR2").onclick = () => ctx.afficherQR();
    box.querySelector("#cKit").onclick = () => refaireKit(ctx, () => remplirSection(box, ctx));
    return;
  }
  if (e.serveur) {
    box.innerHTML = `<p>${picto("lock")} <b>Synchro chiffrée</b> : ton compte a une clé, mais pas cet appareil.${bulle}</p>
      <p>Relie-le par QR code à un appareil qui a la clé : tes données arrivent ensuite toutes seules.</p>
      <div class="colle plein-tel"><button class="primary" id="cQR2">${picto("monitor-smartphone")} Relier cet appareil</button><button class="ghost" id="cKitU">${picto("key-round")} J'ai mon kit de récupération</button></div>`;
    box.querySelector("#cQR2").onclick = () => ctx.afficherQR();
    box.querySelector("#cKitU").onclick = () => utiliserKit(ctx, () => { ctx.relancer?.(); remplirSection(box, ctx); });
    return;
  }
  box.innerHTML = `<p>${picto("lock")} <b>Synchro chiffrée</b> : retrouve tes données sur ton ordinateur et ton téléphone, chiffrées pour que personne d'autre ne puisse les lire.${bulle}</p>
    <div class="row"><button class="primary" id="cAct">${picto("lock")} Activer la synchro chiffrée</button></div>`;
  box.querySelector("#cAct").onclick = () => activer(ctx, () => { ctx.relancer?.(); remplirSection(box, ctx); });
}
