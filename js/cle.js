// Clé de chiffrement du compte sur cet appareil (v0.203) : garde locale, activation, kit de récupération.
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
  return `BagaSchool : kit de secours\n\nCompte : ${email}\nCode de secours : ${C.formaterKit(code)}\nRepère : ${formaterEmpreinte(empreinte)}\nCréé le : ${new Date().toLocaleString("fr-FR")}\n\n`
    + `Ce code te rend tes données si tu perds tous tes appareils.\nGarde-le sur papier, dans un endroit sûr. Ne l'envoie à personne : personne ne te le demandera.\n`
    + `Sans ce code et sans aucun appareil relié, tes données ne peuvent pas être retrouvées, même par l'équipe BagaSchool.\n`;
}
function imprimerKit(ctx, code, email, empreinte) {
  const w = window.open("", "_blank", "width=720,height=820");
  if (!w) return alert("Le navigateur a bloqué la fenêtre d'impression. Télécharge plutôt le kit.");
  w.document.title = "Kit de secours BagaSchool";
  w.document.body.innerHTML = `<div style="font-family:system-ui,sans-serif;max-width:620px;margin:40px auto;color:#222">
    <h1 style="font-size:22px">BagaSchool : kit de secours</h1>
    <p>Compte : <b>${ctx.esc(email)}</b></p>
    <p style="font:700 26px/1.5 ui-monospace,Menlo,Consolas,monospace;letter-spacing:2px;border:2px solid #222;border-radius:10px;padding:16px;text-align:center">${C.formaterKit(code)}</p>
    <p>Repère : ${formaterEmpreinte(empreinte)} · créé le ${new Date().toLocaleDateString("fr-FR")}</p>
    <p>Ce code te rend tes données si tu perds tous tes appareils. Range cette feuille dans un endroit sûr. Ne l'envoie à personne : personne ne te le demandera.</p>
    <p>Sans ce code et sans aucun appareil relié, tes données ne peuvent pas être retrouvées, même par l'équipe BagaSchool.</p></div>`;
  w.focus(); w.print();
}
function telechargerKit(code, email, empreinte) {
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob([texteKit(code, email, empreinte)], { type: "text/plain" })), download: "bagaschool-kit-de-secours.txt" });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// Montre le code et attend que la prof le recopie (4 derniers caractères) avant d'enregistrer quoi que ce soit.
// enregistrer(code) : appelé après confirmation ; une erreur s'affiche et la fenêtre reste ouverte.
function fenetreKit(ctx, { titre, intro, code, email, empreinte, enregistrer, fini }) {
  ctx.openModal(`<h2>${picto("key-round")} ${titre}</h2>
    <p>${intro}</p>
    <p class="cle-code" aria-label="Code de secours ${C.formaterKit(code)}"><span>${C.formaterKit(code.slice(0, 16))}-</span><span>${C.formaterKit(code.slice(16))}</span></p>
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
      b.disabled = true; err.textContent = "Enregistrement…";
      try { await enregistrer(code); ctx.closeModal(true); fini?.(); }
      catch (x) { err.textContent = ctx.compte.messageErreur(x); b.disabled = false; }
    };
  });
}

// Vidéo d'explication (40 s, sans son), servie avec la doc du site : site/aide/videos/ (pas mise en cache hors ligne,
// l'activation demande de toute façon internet). Source : tools/doc/videos/synchro-chiffree/.
const VIDEO = "site/aide/videos/synchro-chiffree";
const videoHTML = (auto) => `<video class="cle-video" src="${VIDEO}.mp4" poster="${VIDEO}.webp" muted playsinline ${auto ? "autoplay" : ""} controls preload="${auto ? "auto" : "none"}" aria-label="Vidéo sans son : comment marche la synchro entre tes appareils"></video>`;
// Fenêtre « comment ça marche » : la vidéo et trois phrases. suite : bouton principal (activation), sinon simple fermeture.
// v0.213 (Kiara) : l'explication passe toujours avant de mettre en place la synchro ; on continue avec « J'ai compris ».
// Les profs ne connaissent pas ces notions : dire d'abord ce que ça fait (téléphone ↔ ordinateur), sans jargon.
export function explicationHTML() {
  return `${videoHTML(true)}
    <ul class="cle-points">
      <li>${picto("monitor-smartphone")} <span><b>Tout ce que tu fais sur ton téléphone arrive sur ton ordinateur, et inversement.</b> Élèves, cahier journal, préparations : tout est à jour partout.</span></li>
      <li>${picto("lock")} <span>Tes données voyagent sous cadenas. Personne ne peut les lire, même pas nous.</span></li>
      <li>${picto("qr-code")} <span>Pour relier ton téléphone : ton ordinateur affiche un QR code, ton téléphone le scanne. Tu vérifies que le même code de 4 caractères s'affiche sur les deux écrans.</span></li>
      <li>${picto("key-round")} <span>Ton kit de secours est ta clé de rechange. Imprime-le et range-le.</span></li>
    </ul>`;
}
export function expliquer(ctx, suite, { titre = "Tes données sur tous tes appareils", intro = "", plusTard = null } = {}) {
  ctx.openModal(`<h2>${picto("lock")} ${titre}</h2>${intro ? `<p>${intro}</p>` : ""}
    ${explicationHTML()}
    <div class="actions"><button type="button" class="ghost" id="cTard">${suite ? "Plus tard" : "Fermer"}</button>${suite ? `<button class="primary" id="cGo">J'ai compris</button>` : ""}</div>`, (m) => {
    m.querySelector("#cTard").onclick = () => { ctx.closeModal(true); plusTard?.(); };
    const b = m.querySelector("#cGo");
    if (b) b.onclick = () => { ctx.closeModal(true); suite(); };
  });
}
// Première activation sur ce compte : vidéo, puis crée la clé, fait faire le kit, enregistre la copie fermée, garde la clé ici.
export async function activer(ctx, fini, options = {}) {
  const e = await etat(ctx.compte);
  if (!e) return;
  if (e.serveur) return alert(ctx.compte.messageErreur(new Error("CLE_EXISTE")));
  expliquer(ctx, () => creerKit(ctx, e, fini), options);
}
async function creerKit(ctx, e, fini, cleExistante = null) {
  const cle = cleExistante || (await C.nouvelleCle()), empreinte = await C.empreinte(cle), code = C.nouveauCodeKit();
  fenetreKit(ctx, {
    titre: "Ton kit de secours", code, email: e.email, empreinte,
    intro: "Si tu perds tous tes appareils, ce code est le seul moyen de retrouver tes données. Personne d'autre ne pourra te le redonner, même pas nous.",
    enregistrer: async (c) => { await ctx.compte.enregistrerKit(empreinte, await C.fermerKit(cle, c, e.uid), true); await garderCle(e.uid, cle); },
    fini: () => { fini?.(); ctx.apresActivation?.(); },
  });
}
// Kit perdu et aucun appareil avec la clé (v0.212) : on efface la copie illisible du serveur et on repart de cet appareil.
export async function perduKit(ctx, fini) {
  const e = await etat(ctx.compte);
  if (!e?.serveur || e.locale) return;
  ctx.openModal(`<h2>${picto("key-round")} J'ai perdu mon kit</h2>
    <p>Sans kit et sans appareil où la synchro marche, la copie sous cadenas gardée sur le serveur ne peut plus être ouverte, par personne.</p>
    <p>Tu peux repartir de zéro : cette copie est effacée, et <b>les données de cet appareil</b> repartent avec un nouveau kit. Tes autres appareils devront être reliés à nouveau.</p>
    <p class="hint" id="pErr" role="alert"></p>
    <div class="actions"><button class="ghost" data-close>Annuler</button><button class="danger" id="pOk">Repartir de cet appareil</button></div>`, (m) => {
    m.querySelector("#pOk").onclick = async (ev) => {
      ev.target.disabled = true;
      try { await ctx.compte.reinitialiserSynchro(); await ctx.oublierSync?.(); creerKit(ctx, { ...e, serveur: null }, fini); }
      catch (err) { m.querySelector("#pErr").textContent = ctx.compte.messageErreur(err); ev.target.disabled = false; }
    };
  });
}
// Synchro réinitialisée sur le serveur (kit perdu, ou par l'administratrice) alors que cet appareil a encore la clé :
// on la réenregistre avec un nouveau kit ; les appareils qui ont la même clé reprennent tout seuls.
async function reactiver(ctx, e, fini) {
  await ctx.oublierSync?.();
  creerKit(ctx, e, fini, e.locale.cle);
}

// Nouveau kit (l'ancien code ne marche plus). Même clé : les autres appareils ne changent rien.
export async function refaireKit(ctx, fini) {
  const e = await etat(ctx.compte);
  if (!e?.locale) return;
  const code = C.nouveauCodeKit();
  fenetreKit(ctx, {
    titre: "Nouveau kit de secours", code, email: e.email, empreinte: e.locale.empreinte,
    intro: "Ce nouveau code remplace l'ancien, qui ne servira plus. Rien ne change sur tes appareils reliés.",
    enregistrer: async (c) => ctx.compte.enregistrerKit(e.locale.empreinte, await C.fermerKit(e.locale.cle, c, e.uid), false),
    fini,
  });
}
// Retrouver la clé avec le kit (appareil neuf, tous les autres perdus).
export async function utiliserKit(ctx, fini) {
  const e = await etat(ctx.compte);
  if (!e?.serveur) return;
  ctx.openModal(`<h2>${picto("key-round")} Retrouver mes données</h2>
    <p>Tape le code de ton kit de secours (32 caractères, les tirets sont facultatifs).</p>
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

// ---------- bloc « Synchro chiffrée » de Moi › Mon compte ----------
export async function remplirSection(box, ctx) {
  if (!box) return;
  const e = await etat(ctx.compte);
  if (!box.isConnected || !e) return;
  const bulle = (plus = "") => aide(`<p>Tes données partent sous cadenas : le serveur ne garde que du charabia. Ni l'hébergeur, ni l'équipe BagaSchool ne peuvent lire tes élèves.</p><p>Seuls tes appareils ont la clé. Elle passe de l'un à l'autre par le QR code, avec un code de 4 caractères à comparer sur les deux écrans.</p>${plus}<p>Ce que l'assistant Turing lit, lui, est envoyé pour qu'il réponde (les prénoms sont remplacés).</p>`);
  const voir = `<button class="ghost ico-tel" id="cVid" title="Comment ça marche (vidéo)">${picto("play")} Comment ça marche</button>`;
  if (e.serveur === undefined) { box.innerHTML = `<p class="hint">Synchro entre tes appareils : pas encore disponible sur le serveur.</p>`; return; }
  if (e.locale && e.serveur === null) {
    box.innerHTML = `<p>${picto("lock")} <b>Synchro arrêtée</b> : elle a été réinitialisée pour ton compte.${bulle()}</p>
      <p>Cet appareil a encore la clé : relance la synchro avec ses données, et note ton nouveau kit de secours.</p>
      <div class="row"><button class="primary" id="cReact">${picto("lock")} Relancer la synchro</button></div>`;
    box.querySelector("#cReact").onclick = () => reactiver(ctx, e, () => { ctx.relancer?.(); remplirSection(box, ctx); });
    return;
  }
  if (e.locale) {
    box.innerHTML = `<p>${picto("lock")} <b>Synchro activée</b> sur cet appareil.${bulle(`<p>Repère de la clé : <b>${formaterEmpreinte(e.locale.empreinte)}</b>, le même sur tous tes appareils.</p>`)}</p>
      ${ctx.texteEtat?.() ? `<p class="hint">${ctx.texteEtat()}</p>` : ""}
      ${e.serveur && e.serveur.empreinte !== e.locale.empreinte ? `<p class="hint">${ctx.compte.messageErreur(new Error("CLE_DIFFERENTE"))}</p>` : ""}
      <div class="colle"><button class="ghost" id="cKit" title="Nouveau kit de secours">${picto("key-round")} Nouveau kit</button>${voir}</div>`;
    box.querySelector("#cKit").onclick = () => refaireKit(ctx, () => remplirSection(box, ctx));
    box.querySelector("#cVid").onclick = () => expliquer(ctx);
    return;
  }
  if (e.serveur) {
    box.innerHTML = `<p>${picto("lock")} <b>Synchro</b> : activée sur ton autre appareil, pas encore sur celui-ci.${bulle()}</p>
      <p>Touche <b>Relier un appareil</b> ci-dessous : ensuite, tout ce que tu fais sur l'un arrive sur l'autre.</p>
      <div class="colle"><button class="ghost" id="cKitU" title="J'ai mon kit de secours">${picto("key-round")} J'ai mon kit</button>${voir}</div>
      <p class="hint"><a href="#" id="cPerdu">J'ai perdu mon kit</a></p>`;
    box.querySelector("#cPerdu").onclick = (ev) => { ev.preventDefault(); perduKit(ctx, () => { ctx.relancer?.(); remplirSection(box, ctx); }); };
    box.querySelector("#cKitU").onclick = () => utiliserKit(ctx, () => { ctx.relancer?.(); remplirSection(box, ctx); });
    box.querySelector("#cVid").onclick = () => expliquer(ctx);
    return;
  }
  box.innerHTML = `<p>${picto("lock")} <b>Synchro entre tes appareils</b> : tout ce que tu fais sur ton téléphone arrive sur ton ordinateur, et inversement. Tes données voyagent sous cadenas : personne d'autre que toi ne peut les lire.${bulle()}</p>
    <div class="row"><button class="primary" id="cAct">${picto("lock")} Activer la synchro</button></div>`;
  box.querySelector("#cAct").onclick = () => activer(ctx, () => { ctx.relancer?.(); remplirSection(box, ctx); });
}
