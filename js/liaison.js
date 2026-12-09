// Relier un téléphone et un ordinateur au même compte avec un QR code, dans les deux sens :
// - l'appareil connecté affiche un code « d… » : l'autre le scanne (appareil photo ou BagaSchool) et reçoit le compte ;
// - l'appareil pas encore connecté affiche un code « r… » : un appareil connecté le scanne dans BagaSchool
//   et lui prête le compte. Pratique pour l'ordinateur de l'école, qui n'a souvent pas de caméra.
// Les codes sont à usage unique et durent 3 minutes (supabase/appairage.sql, fonction Edge « appairer »).
// Si le serveur n'a pas encore la liaison, on retombe sur l'ancien QR (adresse e-mail pré-remplie).
// v0.203 : la liaison transmet aussi la clé de chiffrement du compte (js/chiffre.js). Le QR porte une clé publique
// éphémère (rien de secret : sans risque s'il est projeté ou photographié). Les deux appareils calculent un code de
// 4 caractères à comparer : s'ils diffèrent, quelqu'un s'est intercalé, et la clé n'est ni envoyée ni gardée.
import { picto } from "./pictos.js";
import { aide } from "./aide.js";
import * as C from "./chiffre.js";
import { expliquer } from "./cle.js";

const DUREE = 3 * 60e3;
const base = () => `${location.origin}${location.pathname}`;
const lienCode = (code, pub) => `${base()}#/lier/${code}${pub ? "." + pub : ""}`;
const codeHTML = (c) => `<b class="li-code">${c}</b>`;
export const autreAppareil = () => (matchMedia("(pointer:coarse)").matches ? "ordinateur" : "téléphone");

function svgQR(ctx, texte) {
  const qr = ctx.qrcode(0, "M"); qr.addData(texte); qr.make();
  return qr.createSvgTag({ cellSize: 6, margin: 3, scalable: true });
}

// Lit un QR code : renvoie { type: "d" | "r", code } ou { type: "email", email } ou null.
export function lireCode(texte) {
  const m = String(texte || "").match(/#\/lier\/([dr])([a-f0-9]{16,64})(?:\.([A-Za-z0-9_-]{86,88}))?(?![A-Za-z0-9_-])/);
  if (m) return { type: m[1], code: m[2], pub: m[3] || null };
  const e = String(texte || "").match(/#\/connexion\/([^\s#]+)/);
  return e ? { type: "email", email: e[1] } : null;
}

// Panneau réutilisable (accueil guidé, page « Lier un appareil », réglages).
// connecte = true : on montre le code de ce compte ; false : on attend qu'un appareil connecté nous prête le sien.
// opts.surConnecte() : appelé quand cet appareil vient d'être connecté par QR.
export function panneauLiaison(el, ctx, { connecte, surConnecte } = {}) {
  const autre = autreAppareil();
  let fin = 0, code = null, timer = null, gen = 0, eph = null, acc = null, cleIci = null, uid = null;
  // recevoir : cet appareil attend la clé (pas connecté, ou connecté mais sans la clé alors que le compte en a une).
  let recevoir = !connecte, besoinCle = false;
  const vivant = () => el.isConnected;
  // v0.213 (Kiara) : c'est le téléphone qui scanne. L'ordinateur affiche le QR code ; le téléphone a un grand bouton
  // Scanner et n'affiche un code que si on le demande (pas de caméra sur l'ordinateur, deux téléphones…).
  const surTel = autre === "ordinateur";
  const msg = (t, ok) => { const m = el.querySelector("#liMsg"); if (m) { m.innerHTML = t; m.classList.toggle("ok", !!ok); } };
  el.innerHTML = `<p class="hint">Un instant…</p>`;
  (async () => {
    if (connecte) {
      uid = (await ctx.compte.utilisateur().catch(() => null))?.id;
      cleIci = uid ? await ctx.cleLocale(uid) : null;
      // Connecté mais sans la clé alors que le compte en a une : cet appareil la reçoit.
      if (!cleIci && uid && (await ctx.compte.cleServeur?.().catch(() => null))) { besoinCle = true; recevoir = true; }
    }
    if (!vivant()) return;
    const chemin = "<b>Relier un appareil</b> (dans Moi › Mon compte)";
    const consigne = surTel
      ? `<p><b>Sur ton ordinateur</b>, ouvre BagaSchool et touche ${chemin} : un QR code s'affiche. Scanne-le avec ce téléphone.</p>`
        + (besoinCle ? `<p>L'ordinateur doit être un appareil où la synchro marche déjà.</p>` : "")
      : besoinCle
        ? `<p><b>Cet ordinateur n'a pas encore tes données.</b> Sur ton téléphone où la synchro marche, ouvre BagaSchool, touche ${chemin} puis <b>Scanner</b>, et vise ce code.</p>`
        : connecte
          ? `<p><b>Sur ton téléphone</b>, ouvre BagaSchool, touche ${chemin} puis <b>Scanner</b>, et vise ce code. Tu compareras ensuite un code de 4 caractères sur les deux écrans.</p>`
          : `<p><b>Sur ton téléphone déjà connecté</b>, ouvre BagaSchool, touche ${chemin} puis <b>Scanner</b>, et vise ce code. Cet ordinateur se connecte à ton compte, sans mot de passe.</p>`;
    el.innerHTML = `<div class="li-grille${surTel ? " tel" : ""}">
        <div class="li-qr-bloc"${surTel ? " hidden" : ""}>
          <div class="qr li-qr" id="liQR"><p class="hint">Préparation du code…</p></div>
          <p class="hint li-temps" id="liTemps"></p>
        </div>
        <div class="li-txt">
          <div id="liConsigne">${consigne}</div>
          ${surTel ? `<div class="row"><button class="primary big" id="liScan">${picto("camera")} Scanner le QR code de l'ordinateur</button></div>` : ""}
          <p id="liMsg" class="li-msg" role="status"></p>
          ${besoinCle && ctx.kit ? `<p class="hint">Aucun de tes appareils n'a la synchro ? <button class="link" id="liKit">J'ai mon kit de secours</button></p>` : ""}
          <p class="hint">${surTel ? `<button class="link" id="liMontrer">Afficher plutôt un code sur ce téléphone</button>`
            : `Pas de téléphone sous la main ? <button class="link" id="liScan">Scanner avec la caméra de cet ordinateur</button>`}</p>
        </div>
      </div>`;
    if (!surTel) nouveauCode();
  })();

  async function nouveauCode() {
    const g = ++gen; clearInterval(timer);
    const box = el.querySelector("#liQR"); if (!box) return;
    try {
      acc = null; eph = null;
      code = recevoir ? "r" + ctx.compte.nouveauCodeLocal() : "d" + (await ctx.compte.creerCodeLiaison());
      // Clé publique dans le QR : si cet appareil a la clé du compte (pour la donner), ou s'il l'attend (pour la recevoir).
      if (recevoir || cleIci) eph = await C.ephemere();
    } catch {
      // Liaison pas encore activée sur le serveur : ancien QR avec l'adresse e-mail.
      if (connecte) {
        const u = await ctx.compte.utilisateur().catch(() => null);
        if (u && g === gen) { box.innerHTML = svgQR(ctx, `${base()}#/connexion/${encodeURIComponent(u.email)}`); el.querySelector("#liTemps").textContent = "Il restera ton mot de passe à taper sur l'autre appareil."; }
      } else box.innerHTML = `<p class="hint">Liaison par QR code indisponible pour l'instant.</p>`;
      return;
    }
    if (g !== gen || !vivant()) return;
    box.innerHTML = svgQR(ctx, lienCode(code, eph?.pub));
    fin = Date.now() + DUREE;
    let tour = 0, echecs = 0;
    timer = setInterval(async () => {
      if (!vivant() || g !== gen) return clearInterval(timer);
      const reste = Math.max(0, Math.round((fin - Date.now()) / 1000));
      const t = el.querySelector("#liTemps");
      if (!reste) {
        clearInterval(timer);
        box.innerHTML = `<button class="primary" id="liNouveau">${picto("refresh-cw")} Afficher un nouveau code</button>`;
        if (t) t.textContent = "Le code a expiré.";
        return;
      }
      if (t) t.textContent = `Code valable encore ${Math.floor(reste / 60)} min ${String(reste % 60).padStart(2, "0")} s, une seule fois.`;
      if (++tour % 3) return; // vérifie toutes les 3 secondes
      try {
        if (!recevoir) {
          const etat = await ctx.compte.etatCodeLiaison(code.slice(1));
          if (etat?.demande && !el.querySelector("#liAutoriser")) {
            // Un appareil a scanné le code : rien ne se passe tant qu'on n'a pas autorisé ici.
            acc = eph && C.pubValide(etat.cle) ? await C.accord(eph, "q", etat.cle) : null;
            const qui = `<b>Un appareil demande à se connecter à ton compte${etat.appareil ? ` (${ctx.esc(etat.appareil)})` : ""}.</b>`;
            msg(acc
              ? `${qui}<br>Il doit afficher le code ${codeHTML(acc.code)}. Si c'est bien le même, autorise : tes données y arriveront.`
              : `${qui} C'est bien le tien ?${cleIci ? `<br><span class="hint">Tes données n'y arriveront pas (version de l'app trop ancienne) : mets-le à jour, puis relie-le à nouveau.</span>` : ""}`);
            el.querySelector("#liMsg").insertAdjacentHTML("beforeend", `<br><span class="colle li-reponse" style="margin-top:8px"><button class="primary" id="liAutoriser">${acc ? "Même code : autoriser" : "Autoriser"}</button><button class="ghost" id="liRefuser">${acc ? "Code différent : refuser" : "Refuser"}</button></span>`);
          }
          if (etat ? etat.utilise : await ctx.compte.codeLiaisonUtilise(code.slice(1))) {
            clearInterval(timer);
            box.innerHTML = `<div class="li-fait">${picto("circle-check")}</div>`;
            if (t) t.textContent = "";
            msg(`C'est fait : ton ${autre} est connecté à ton compte.`, true);
          }
        } else if ((await ctx.compte.utiliserCodeLiaison(code.slice(1))) === "ok") {
          clearInterval(timer);
          box.innerHTML = `<div class="li-fait">${picto("circle-check")}</div>`;
          if (t) t.textContent = "";
          const rec = ctx.compte.liaisonRecue(code.slice(1));
          const fini = async (texte) => { msg(texte, true); await ctx.lancerSync(); surConnecte?.(); };
          // Appareil déjà connecté : la clé doit venir du même compte.
          if (connecte && rec?.uid && rec.uid !== uid) { msg("Ce code a été scanné par un autre compte : rien n'a été gardé. Scanne-le avec un appareil de ton compte."); return; }
          if (rec?.enveloppe && C.pubValide(rec.cle_a) && eph) {
            // La clé est arrivée : on ne la garde que si le code affiché sur le téléphone est le même qu'ici.
            const a = await C.accord(eph, "q", rec.cle_a);
            msg(`Ton téléphone affiche-t-il le code ${codeHTML(a.code)} ?<br><span class="colle li-reponse" style="margin-top:8px"><button class="primary" id="liMeme">Oui, le même</button><button class="ghost" id="liPasMeme">Non</button></span>`);
            el.querySelector("#liMeme").onclick = async () => {
              try { await ctx.garderCle(rec.uid, await C.deballerEnveloppe(rec.enveloppe, a, rec.uid)); await fini("C'est fait : cet appareil est relié, tes données arrivent."); }
              catch (err) { msg(ctx.esc(ctx.compte.messageErreur(err))); }
            };
            el.querySelector("#liPasMeme").onclick = async () => { if (!connecte) await ctx.compte.deconnecter(); msg(`Liaison annulée : rien n'a été gardé${connecte ? "" : " et cet appareil a été déconnecté"}. Recommence avec un nouveau code.`); };
          } else await fini("C'est fait : cet appareil est connecté à ton compte.");
        }
        echecs = 0;
      } catch (e) {
        // Un code utilisé ou expiré est définitif ; une erreur réseau ou serveur passagère, on réessaie.
        if (recevoir && (/LIAISON_(utilise|expire)/.test(e?.message) || ++echecs >= 5)) { clearInterval(timer); msg(ctx.compte.messageErreur(e)); }
      }
    }, 1000);
  }

  el.addEventListener("click", async (e) => {
    if (e.target.closest("#liNouveau")) { nouveauCode(); return; }
    if (e.target.closest("#liKit")) { gen++; clearInterval(timer); ctx.kit?.(); return; }
    if (e.target.closest("#liMontrer")) { el.querySelector(".li-qr-bloc").hidden = false; e.target.closest("p")?.remove(); nouveauCode(); return; }
    const rep = e.target.closest("#liAutoriser, #liRefuser");
    if (rep && code) {
      const ok = rep.id === "liAutoriser";
      el.querySelectorAll("#liAutoriser, #liRefuser").forEach((b) => (b.disabled = true));
      try {
        const env = ok && acc && cleIci ? await C.envelopper(cleIci.cle, acc, uid) : null;
        await ctx.compte.repondreCodeLiaison(code.slice(1), ok, env);
        if (ok) msg("Autorisé : l'autre appareil se connecte…", true);
        else { gen++; clearInterval(timer); el.querySelector("#liQR").innerHTML = `<button class="primary" id="liNouveau">${picto("refresh-cw")} Afficher un nouveau code</button>`; el.querySelector("#liTemps").textContent = ""; msg("Connexion refusée. Ce code ne peut plus servir."); }
      } catch (err) { msg(ctx.esc(ctx.compte.messageErreur(err))); }
      return;
    }
    if (e.target.closest("#liScan")) {
      scanner(ctx, { surConnecte: () => { gen++; clearInterval(timer); el.querySelector("#liQR").innerHTML = `<div class="li-fait">${picto("circle-check")}</div>`; msg("C'est fait : cet appareil est connecté à ton compte.", true); surConnecte?.(); },
        surApprouve: () => msg(`C'est fait : ton ${autre} se connecte à ton compte.`, true) });
    }
  });
  nouveauCode();
}

// Agit selon le code lu (scanner ou lien ouvert). Renvoie un message à afficher.
async function traiterCode(ctx, lu, { surConnecte, surApprouve, info } = {}) {
  const u = await ctx.compte.utilisateur().catch(() => null);
  if (lu.type === "email") {
    if (u) return { err: "Cet appareil est déjà connecté." };
    location.hash = `#/connexion/${lu.email}`; return { fini: true };
  }
  if (lu.type === "d") {
    // Déjà connecté : seulement pour recevoir la clé (appareil relié avant la v0.203, sans la clé).
    if (u && (!C.pubValide(lu.pub) || (await ctx.cleLocale(u.id)))) return { err: `Cet appareil est déjà connecté (${ctx.esc(u.email)}).` };
    // QR avec clé publique : l'autre appareil a la clé du compte et nous l'enverra, chiffrée pour nous seuls.
    const eph = C.pubValide(lu.pub) ? await C.ephemere() : null, acc = eph ? await C.accord(eph, "s", lu.pub) : null;
    let r = await ctx.compte.utiliserCodeLiaison(lu.code, eph?.pub);
    // Code avec confirmation : on attend que l'appareil qui l'affiche appuie sur « Autoriser » (3 minutes au plus).
    for (const fin = Date.now() + DUREE; r === "confirmation" && Date.now() < fin;) {
      info?.(acc ? `Code à vérifier : ${codeHTML(acc.code)}<br>Sur l'autre appareil, vérifie que c'est le même code, puis appuie sur <b>Autoriser</b>.`
        : `Appuie sur <b>Autoriser</b> sur l'autre appareil pour connecter celui-ci.`);
      await new Promise((ok) => setTimeout(ok, 2000));
      r = await ctx.compte.utiliserCodeLiaison(lu.code, eph?.pub);
    }
    if (r !== "ok") return { err: "Ce code n'est pas encore prêt. Affiche un nouveau code sur l'autre appareil." };
    const rec = ctx.compte.liaisonRecue(lu.code);
    if (u && rec?.uid && rec.uid !== u.id) { await ctx.compte.deconnecter(); return { err: "Ce code venait d'un autre compte : rien n'a été gardé. Reconnecte-toi à ton compte, puis recommence." }; }
    let avecCle = false;
    if (acc && rec?.enveloppe && rec.uid) {
      try { await ctx.garderCle(rec.uid, await C.deballerEnveloppe(rec.enveloppe, acc, rec.uid)); avecCle = true; }
      catch { await ctx.compte.deconnecter(); return { err: ctx.compte.messageErreur(new Error("CHIFFRE_ENVELOPPE")) }; }
    }
    await ctx.lancerSync(); surConnecte?.();
    return { ok: avecCle ? "Cet appareil est relié : tes données arrivent." : "Cet appareil est connecté à ton compte." };
  }
  // type "r" : l'autre appareil demande à être connecté
  // Il faut ici un appareil qui a la clé : sinon, dire lequel des deux doit utiliser le kit (avant v0.211, message trompeur).
  const kitAilleurs = "Utilise ton kit de secours sur l'un des deux (Moi › Mon compte › J'ai mon kit), puis recommence.";
  if (!u) return { err: `L'autre appareil attend la clé de tes données, mais celui-ci n'est pas connecté : il ne peut pas la lui donner. ${kitAilleurs}` };
  // Cet appareil a la clé du compte et le QR porte la clé publique de l'autre : on lui envoie la clé, chiffrée pour lui seul.
  const ici = C.pubValide(lu.pub) ? await ctx.cleLocale(u.id) : null;
  if (C.pubValide(lu.pub) && !ici && (await ctx.compte.cleServeur?.().catch(() => null))) return { err: `Aucun des deux appareils n'a la clé de tes données. ${kitAilleurs}` };
  let env = null, eph = null, acc = null;
  if (ici) { eph = await C.ephemere(); acc = await C.accord(eph, "s", lu.pub); env = await C.envelopper(ici.cle, acc, u.id); }
  if (!(await ctx.compte.approuverCodeLiaison(lu.code, env, eph?.pub))) return { err: "Ce code a déjà servi. Affiche un nouveau code sur l'autre appareil." };
  surApprouve?.();
  if (acc) return { ok: `L'autre appareil va te demander si tu vois ce code : ${codeHTML(acc.code)}<br>Réponds oui seulement si c'est le même.`, garder: true };
  return { ok: "C'est fait : l'autre appareil se connecte à ton compte." };
}

export async function scanner(ctx, rappels = {}) {
  let stream = null, timer = null, occupe = false;
  const stop = () => { clearInterval(timer); stream?.getTracks().forEach((t) => t.stop()); };
  ctx.openModal(`<h2>Scanner le QR code</h2><p class="hint">Vise le QR code affiché sur l'autre appareil (Moi › Lier un appareil).</p>
    <div class="scan"><video id="scv" playsinline muted></video></div><p class="hint" id="scm" role="status"></p>
    <div class="actions"><button data-close class="ghost">Annuler</button></div>`, null, () => { stop(); });
  const info = (t) => { const m = document.getElementById("scm"); if (m) m.innerHTML = t; };
  try {
    if (!window.jsQR) await new Promise((ok, ko) => { const s = document.createElement("script"); s.src = "js/vendor/jsQR.js"; s.onload = ok; s.onerror = ko; document.head.append(s); });
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
    const v = document.getElementById("scv"); if (!v) return stop();
    v.srcObject = stream; await v.play();
    const c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true });
    timer = setInterval(async () => {
      if (!v.isConnected) return stop();
      if (occupe || !v.videoWidth) return;
      c.width = v.videoWidth; c.height = v.videoHeight; g.drawImage(v, 0, 0);
      const r = window.jsQR(g.getImageData(0, 0, c.width, c.height).data, c.width, c.height, { inversionAttempts: "dontInvert" });
      const lu = r && lireCode(r.data); if (!lu) return;
      occupe = true; info("Code lu, un instant…");
      try {
        const res = await traiterCode(ctx, lu, { ...rappels, info });
        if (res.fini) { stop(); ctx.closeModal(true); return; }
        if (res.ok && res.garder) { stop(); const v = document.getElementById("scv"); v?.parentElement?.remove(); info(res.ok); return; }
        if (res.ok) { stop(); ctx.closeModal(true); return; }
        info(res.err); setTimeout(() => { occupe = false; }, 2500);
      } catch (e) { info(ctx.compte.messageErreur(e)); setTimeout(() => { occupe = false; }, 2500); }
    }, 250);
  } catch {
    stop(); info("Impossible d'utiliser la caméra ici. Fais l'inverse : affiche le code sur cet appareil et scanne-le avec l'autre.");
  }
}

// Page #/lier (et #/lier/d… ou #/lier/r… quand on ouvre le lien d'un QR code avec l'appareil photo).
export async function viewLier(app, ctx, arg) {
  if (!ctx.compte.configure()) { app.innerHTML = `<div class="sheet"><h2>Lier un appareil</h2><p>Les comptes ne sont pas activés sur cette version.</p></div>`; return; }
  const u = await ctx.compte.utilisateur().catch(() => null);
  const lu = arg ? lireCode("#/lier/" + arg) : null;
  const apres = () => location.replace(ctx.introVue() ? "#/accueil" : "#/bienvenue");
  if (lu?.type === "d" && (!u || (C.pubValide(lu.pub) && !(await ctx.cleLocale(u.id))))) {
    app.innerHTML = `<div class="sheet auth li-page"><h2>Connexion de cet appareil</h2><p id="liR" role="status">Un instant…</p></div>`;
    try {
      const res = await traiterCode(ctx, lu, { info: (t) => { app.querySelector("#liR").innerHTML = t; } });
      if (res.ok) { app.querySelector("#liR").innerHTML = `${picto("circle-check")} ${res.ok}`; setTimeout(apres, 1200); return; }
      app.querySelector("#liR").innerHTML = res.err + ` <a href="#/lier">Lier un appareil</a>`;
    } catch (e) { app.querySelector("#liR").innerHTML = `${ctx.esc(ctx.compte.messageErreur(e))} <a href="#/connexion">Me connecter</a>`; }
    return;
  }
  if (lu?.type === "r") {
    if (!u) {
      app.innerHTML = `<div class="sheet auth li-page"><h2>Connecter l'autre appareil</h2>
        <p>Ce code demande à connecter un autre appareil à ton compte, mais tu n'es pas connectée dans ce navigateur.</p>
        <p>Ouvre plutôt <b>l'app BagaSchool</b> sur ce téléphone, puis <b>Moi › Lier un appareil › Scanner</b>, et vise à nouveau le code.</p>
        <div class="row"><a class="btn ghost" href="#/connexion">Me connecter ici</a></div></div>`;
      return;
    }
    app.innerHTML = `<div class="sheet auth li-page"><h2>Connecter l'autre appareil</h2>
      <p>Connecter l'appareil qui affiche ce code à ton compte <b>${ctx.esc(u.email)}</b> ?${lu.pub && (await ctx.cleLocale(u.id)) ? " Tes données y arriveront." : " Il pourra servir de télécommande."}</p>
      <p id="liR" class="li-msg" role="status"></p>
      <div class="row"><button class="primary big" id="liOui">Oui, le connecter</button><a class="btn ghost" href="#/accueil">Non</a></div></div>`;
    app.querySelector("#liOui").onclick = async (e) => {
      e.target.disabled = true;
      try { const res = await traiterCode(ctx, lu); app.querySelector("#liR").innerHTML = res.ok ? `${picto("circle-check")} ${res.ok}` : res.err; app.querySelector("#liR").classList.toggle("ok", !!res.ok); }
      catch (err) { app.querySelector("#liR").textContent = ctx.compte.messageErreur(err); e.target.disabled = false; }
    };
    return;
  }
  const autre = autreAppareil();
  const ici = u ? await ctx.cleLocale(u.id) : null;
  const srv = u && !ici ? await ctx.compte.cleServeur?.().catch(() => null) : null;
  const deuxSens = `tout ce que tu fais sur l'un arrive sur l'autre.`;
  app.innerHTML = `<div class="sheet li-page">
      <h2>${picto("monitor-smartphone")} Relier un appareil</h2>
      <p class="bv-lead">${ici || srv ? `Relie ton ${autre} : ${deuxSens}`
        : u ? `Connecte ton ${autre} au même compte : ton téléphone pourra servir de télécommande du tableau.`
        : `Ton compte est déjà sur ton ${autre} ? Connecte cet appareil sans taper de mot de passe : si ta synchro est activée, ${deuxSens}`}</p>
      <div id="liPanneau"></div>
      ${ici ? `<p class="hint">Avant d'autoriser, compare le code de 4 caractères sur les deux écrans.${aide("Le QR code ne contient rien de secret. Si quelqu'un d'autre le scanne, son code sera différent : refuse. N'affiche pas ce QR code au tableau.")}</p>`
        : u && !srv ? `<p class="hint">Pour que tes données passent aussi d'un appareil à l'autre, active la synchro dans <a href="#/reglages">Moi › Mon compte</a>.</p>` : ""}
      ${u ? "" : `<p class="hint">Pas encore de compte ? <a href="#/bienvenue">Créer mon compte</a> · <a href="#/connexion">Me connecter avec mon e-mail</a></p>`}
    </div>`;
  // v0.213 : l'explication d'abord, le QR code ou le scan après « J'ai compris ».
  const box = app.querySelector("#liPanneau");
  const lancer = () => panneauLiaison(box, ctx, { connecte: !!u, surConnecte: () => setTimeout(apres, 1200) });
  box.innerHTML = `<div class="row"><button class="primary big" id="liGo">${picto("monitor-smartphone")} Commencer</button></div>`;
  box.querySelector("#liGo").onclick = () => expliquer(ctx, lancer);
  expliquer(ctx, lancer);
}
