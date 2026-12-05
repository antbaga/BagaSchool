// Relier un téléphone et un ordinateur au même compte avec un QR code, dans les deux sens :
// - l'appareil connecté affiche un code « d… » : l'autre le scanne (appareil photo ou BagaSchool) et reçoit le compte ;
// - l'appareil pas encore connecté affiche un code « r… » : un appareil connecté le scanne dans BagaSchool
//   et lui prête le compte. Pratique pour l'ordinateur de l'école, qui n'a souvent pas de caméra.
// Les codes sont à usage unique et durent 3 minutes (supabase/appairage.sql, fonction Edge « appairer »).
// Si le serveur n'a pas encore la liaison, on retombe sur l'ancien QR (adresse e-mail pré-remplie).
import { picto } from "./pictos.js";
import { aide } from "./aide.js";

const DUREE = 3 * 60e3;
const base = () => `${location.origin}${location.pathname}`;
const lienCode = (code) => `${base()}#/lier/${code}`;
export const autreAppareil = () => (matchMedia("(pointer:coarse)").matches ? "ordinateur" : "téléphone");

function svgQR(ctx, texte) {
  const qr = ctx.qrcode(0, "M"); qr.addData(texte); qr.make();
  return qr.createSvgTag({ cellSize: 6, margin: 3, scalable: true });
}

// Lit un QR code : renvoie { type: "d" | "r", code } ou { type: "email", email } ou null.
export function lireCode(texte) {
  const m = String(texte || "").match(/#\/lier\/([dr])([a-f0-9]{16,64})\b/);
  if (m) return { type: m[1], code: m[2] };
  const e = String(texte || "").match(/#\/connexion\/([^\s#]+)/);
  return e ? { type: "email", email: e[1] } : null;
}

// Panneau réutilisable (accueil guidé, page « Lier un appareil », réglages).
// connecte = true : on montre le code de ce compte ; false : on attend qu'un appareil connecté nous prête le sien.
// opts.surConnecte() : appelé quand cet appareil vient d'être connecté par QR.
export function panneauLiaison(el, ctx, { connecte, surConnecte } = {}) {
  const autre = autreAppareil();
  let fin = 0, code = null, timer = null, gen = 0;
  const vivant = () => el.isConnected;
  // Sur téléphone, on scanne surtout (l'ordinateur n'a souvent pas de caméra) : le bouton passe en premier.
  const surTel = autre === "ordinateur";
  const consigne = surTel
    ? `<p><b>Sur ton ordinateur</b>, ouvre BagaSchool puis <b>Moi › Lier un appareil</b> : un QR code s'affiche. Scanne-le avec ce téléphone.</p>`
    : connecte
      ? `<p><b>Sur ton téléphone</b>, ouvre l'appareil photo et vise ce code, puis autorise la connexion ici. Pas de mot de passe à taper.</p>`
      : `<p><b>Sur ton téléphone déjà connecté</b>, ouvre BagaSchool puis <b>Moi › Lier un appareil › Scanner</b>, et vise ce code. Cet ordinateur se connecte alors à ton compte.</p>`;
  el.innerHTML = `<div class="li-grille${surTel ? " tel" : ""}">
      <div class="li-qr-bloc">
        <div class="qr li-qr" id="liQR"><p class="hint">Préparation du code…</p></div>
        <p class="hint li-temps" id="liTemps"></p>
        ${surTel ? `<p class="hint">Ou fais l'inverse : montre ce code à la caméra de l'ordinateur.</p>` : ""}
      </div>
      <div class="li-txt">
        ${consigne}
        <p id="liMsg" class="li-msg" role="status"></p>
        <div class="row"><button class="${surTel ? "primary big" : "ghost"}" id="liScan">${picto("camera")} Scanner le code ${surTel ? "de l'ordinateur" : "du téléphone"}</button></div>
        ${surTel ? "" : `<p class="hint">Ton téléphone affiche un code ? Scanne-le avec la caméra de cet ordinateur.</p>`}
      </div>
    </div>`;
  const msg = (t, ok) => { const m = el.querySelector("#liMsg"); if (m) { m.innerHTML = t; m.classList.toggle("ok", !!ok); } };

  async function nouveauCode() {
    const g = ++gen; clearInterval(timer);
    const box = el.querySelector("#liQR"); if (!box) return;
    try {
      code = connecte ? "d" + (await ctx.compte.creerCodeLiaison()) : "r" + ctx.compte.nouveauCodeLocal();
    } catch {
      // Liaison pas encore activée sur le serveur : ancien QR avec l'adresse e-mail.
      if (connecte) {
        const u = await ctx.compte.utilisateur().catch(() => null);
        if (u && g === gen) { box.innerHTML = svgQR(ctx, `${base()}#/connexion/${encodeURIComponent(u.email)}`); el.querySelector("#liTemps").textContent = "Il restera ton mot de passe à taper sur l'autre appareil."; }
      } else box.innerHTML = `<p class="hint">Liaison par QR code indisponible pour l'instant.</p>`;
      return;
    }
    if (g !== gen || !vivant()) return;
    box.innerHTML = svgQR(ctx, lienCode(code));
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
        if (connecte) {
          const etat = await ctx.compte.etatCodeLiaison(code.slice(1));
          if (etat?.demande && !el.querySelector("#liAutoriser")) {
            // Un appareil a scanné le code : rien ne se passe tant qu'on n'a pas autorisé ici.
            msg(`<b>Un appareil demande à se connecter à ton compte${etat.appareil ? ` (${ctx.esc(etat.appareil)})` : ""}.</b> C'est bien le tien ?
              <br><span class="colle li-reponse" style="margin-top:8px"><button class="primary" id="liAutoriser">Autoriser</button><button class="ghost" id="liRefuser">Refuser</button></span>`);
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
          msg("C'est fait : cet appareil est connecté à ton compte.", true);
          await ctx.lancerSync();
          surConnecte?.();
        }
        echecs = 0;
      } catch (e) {
        // Un code utilisé ou expiré est définitif ; une erreur réseau ou serveur passagère, on réessaie.
        if (!connecte && (/LIAISON_(utilise|expire)/.test(e?.message) || ++echecs >= 5)) { clearInterval(timer); msg(ctx.compte.messageErreur(e)); }
      }
    }, 1000);
  }

  el.addEventListener("click", async (e) => {
    if (e.target.closest("#liNouveau")) { nouveauCode(); return; }
    const rep = e.target.closest("#liAutoriser, #liRefuser");
    if (rep && code) {
      const ok = rep.id === "liAutoriser";
      el.querySelectorAll("#liAutoriser, #liRefuser").forEach((b) => (b.disabled = true));
      try {
        await ctx.compte.repondreCodeLiaison(code.slice(1), ok);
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
    if (u) return { err: `Cet appareil est déjà connecté (${ctx.esc(u.email)}).` };
    let r = await ctx.compte.utiliserCodeLiaison(lu.code);
    // Code avec confirmation : on attend que l'appareil qui l'affiche appuie sur « Autoriser » (3 minutes au plus).
    for (const fin = Date.now() + DUREE; r === "confirmation" && Date.now() < fin;) {
      info?.(`Appuie sur <b>Autoriser</b> sur l'autre appareil pour connecter celui-ci.`);
      await new Promise((ok) => setTimeout(ok, 2000));
      r = await ctx.compte.utiliserCodeLiaison(lu.code);
    }
    if (r !== "ok") return { err: "Ce code n'est pas encore prêt. Affiche un nouveau code sur l'autre appareil." };
    await ctx.lancerSync(); surConnecte?.();
    return { ok: "Cet appareil est connecté à ton compte." };
  }
  // type "r" : l'autre appareil demande à être connecté
  if (!u) return { err: "Ce code sert à connecter l'autre appareil. Scanne-le depuis un appareil déjà connecté à ton compte." };
  if (!(await ctx.compte.approuverCodeLiaison(lu.code))) return { err: "Ce code a déjà servi. Affiche un nouveau code sur l'autre appareil." };
  surApprouve?.();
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
  if (lu?.type === "d" && !u) {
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
      <p>Connecter l'appareil qui affiche ce code à ton compte <b>${ctx.esc(u.email)}</b> ? Il pourra servir de télécommande. Tes données ne sont pas copiées.</p>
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
  app.innerHTML = `<div class="sheet li-page">
      <h2>${picto("monitor-smartphone")} Relier mon ${autre}</h2>
      <p class="bv-lead">${u ? `Connecte ton ${autre} au même compte : ton téléphone pourra servir de télécommande du tableau.` : `Ton compte est déjà sur ton ${autre} ? Connecte cet appareil sans taper de mot de passe.`}</p>
      <div id="liPanneau"></div>
      <p class="hint">Tes données ne passent pas d'un appareil à l'autre.${aide(`Élèves et préparations restent sur chaque appareil. Pour les copier, <a href="#/reglages">exporte un fichier dans Réglages</a> et importe-le sur ton ${autre}.`)}</p>
      ${u ? "" : `<p class="hint">Pas encore de compte ? <a href="#/bienvenue">Créer mon compte</a> · <a href="#/connexion">Me connecter avec mon e-mail</a></p>`}
    </div>`;
  panneauLiaison(app.querySelector("#liPanneau"), ctx, { connecte: !!u, surConnecte: () => setTimeout(apres, 1200) });
}
