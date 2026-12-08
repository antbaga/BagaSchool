// Moi › Support (profs) / Messages (admin) : une conversation entre chaque prof et l'administratrice (supabase/messagerie.sql).
// Côté prof : #/messages = sa conversation. Côté administratrice : #/messages = la liste des conversations,
// #/messages/<id du compte> = une conversation, avec réponse et « traitée ».
// Mails : la fonction Edge « messagerie » prévient l'administratrice d'un nouveau message, et la prof d'une réponse.
// Moi › Inviter des collègues : chaque prof crée des liens d'invitation (un lien = un compte, 30 jours).
import * as compte from "./compte.js";
import { picto } from "./pictos.js";
import { aide } from "./aide.js";
import qrcode from "./vendor/qrcode.mjs";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const base = () => `${location.origin}${location.pathname}`;
const quand = (d) => {
  const t = new Date(d), auj = new Date();
  const heure = t.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  if (t.toDateString() === auj.toDateString()) return heure;
  return `${t.toLocaleDateString("fr-FR", { day: "numeric", month: "short", ...(t.getFullYear() !== auj.getFullYear() ? { year: "numeric" } : {}) })}, ${heure}`;
};
const texteHTML = (t) => esc(t).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>').replace(/\n/g, "<br>");

function nonConnectee(app, quoi) {
  app.innerHTML = `<div class="sheet"><h2>${quoi}</h2><p>Il faut être connectée à ton compte BagaSchool.</p>
    <div class="colle"><a class="btn primary" href="#/connexion">Se connecter</a><a class="btn ghost" href="#/lier">${picto("camera")} Relier à mon autre appareil</a></div></div>`;
}
const serveurPasPret = (quoi) => `<p class="hint">${picto("triangle-alert")} ${quoi} sera disponible dans quelques heures (mise à jour du serveur en cours).</p>`;

// ---------- fil de messages (commun prof et administratrice) ----------
// cote : "prof" (mes messages à droite) ou "admin" (les réponses de l'administratrice à droite).
function bulles(liste, cote) {
  return liste.map((m) => {
    const moi = cote === "admin" ? m.de_admin : !m.de_admin;
    const ctx = cote === "admin" && !m.de_admin ? [m.page, m.version_app && "v" + m.version_app].filter(Boolean).join(" · ") : "";
    return `<div class="bulle ${moi ? "moi" : "eux"}"><div class="bulle-t">${texteHTML(m.texte)}</div>
      <small>${!moi && cote === "prof" ? "La développeuse · " : ""}${m.cree_le ? quand(m.cree_le) : ""}${ctx ? ` · ${esc(ctx)}` : ""}</small></div>`;
  }).join("");
}
// Premier message de la conversation côté prof : affiché par l'app (rien en base), toujours en haut.
const ACCUEIL = `<div class="bulle eux msg-accueil"><div class="bulle-t"><b>Salut !</b><br>Ici, tu m'écris directement, à moi, la développeuse de BagaSchool. Pas de service client, pas de robot : c'est moi qui lis et qui réponds.<br><br>Envoie-moi tout ce qui te passe par la tête : un bug, une critique, un outil qui manque, une idée de fonctionnalité, même toute petite. C'est comme ça que l'app avance.<br><br>Seule règle : pas de nom d'élève ici.</div><small>La développeuse</small></div>`;
const zoneEcrire = (place) => `<form class="msg-ecrire">
    <textarea name="t" rows="2" maxlength="5000" required placeholder="${place}" aria-label="Message"></textarea>
    <button class="primary" aria-label="Envoyer">${picto("send")}<span class="pc-seul"> Envoyer</span></button>
  </form>`;
// Entrée envoie sur ordinateur (Maj+Entrée = nouvelle ligne) ; sur écran tactile, Entrée fait une nouvelle ligne.
function brancherEcrire(form, envoyer) {
  const ta = form.t;
  const ajuster = () => { ta.style.height = "auto"; ta.style.height = Math.min(ta.scrollHeight + 2, 220) + "px"; };
  ta.addEventListener("input", ajuster);
  ta.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey && !matchMedia("(pointer:coarse)").matches) { e.preventDefault(); form.requestSubmit(); } });
  form.onsubmit = async (e) => {
    e.preventDefault();
    const t = ta.value.trim(); if (!t) return;
    const b = form.querySelector("button"); b.disabled = true;
    try { await envoyer(t); ta.value = ""; ajuster(); }
    catch (err) { alert(compte.messageErreur(err)); }
    finally { b.disabled = false; ta.focus(); }
  };
}
const enBas = (fil) => { fil.scrollTop = fil.scrollHeight; };

// ---------- page Messages ----------
// ctx : { pageAvant(), version, surLu() }. Renvoie une fonction de nettoyage.
export function viewMessages(app, ctx, id) {
  if (!compte.configure()) { app.innerHTML = `<div class="sheet"><p>La messagerie arrive avec les comptes.</p></div>`; return; }
  let fini = false, minuteur = null;
  const nettoyer = () => { fini = true; clearInterval(minuteur); document.removeEventListener("visibilitychange", surRetour); };
  let rafraichir = () => {};
  const surRetour = () => { if (document.visibilityState === "visible") rafraichir(); };
  (async () => {
    app.innerHTML = `<p class="hint">Chargement…</p>`;
    if (!(await compte.session())) return nonConnectee(app, "Messages");
    const admin = await compte.estAdmin();
    if (fini) return;
    if (admin) rafraichir = id ? await conversationAdmin(app, ctx, id, () => fini) : await boiteAdmin(app, () => fini);
    else rafraichir = await conversationProf(app, ctx, () => fini);
    if (fini) return;
    minuteur = setInterval(() => { if (document.visibilityState === "visible") rafraichir(); }, 30000);
    document.addEventListener("visibilitychange", surRetour);
  })().catch((e) => { if (!fini) app.innerHTML = `<div class="sheet"><p class="err">${esc(compte.messageErreur(e))}</p></div>`; });
  return nettoyer;
}

async function conversationProf(app, ctx, fini) {
  let liste = [], pret = true;
  try { liste = await compte.messagerie.miens(); }
  catch (e) { if (!compte.serveurAncien(e)) throw e; pret = false; }
  const page = ctx.pageAvant();
  app.innerHTML = `<div class="sheet msg">
      <div class="msg-tete"><h2>${picto("message-circle")} Écrire à la développeuse${aide(`Un bug, une idée, un outil qui manque, une question : écris ici, je te réponds dans cette conversation et tu reçois un mail à chaque réponse.<br><br>Avec ton message, je reçois la page où tu étais (${esc(page)}), la version de l'app et le type d'appareil. Merci de ne jamais écrire de nom d'élève.`)}</h2></div>
      <div class="msg-fil" id="msgFil">${ACCUEIL}${bulles(liste, "prof")}</div>
      ${pret ? "" : serveurPasPret("La conversation")}
      ${zoneEcrire("Ton message (sans nom d'élève)")}
    </div>`;
  const fil = app.querySelector("#msgFil"); enBas(fil);
  const dessiner = (l) => { liste = l; fil.innerHTML = ACCUEIL + bulles(l, "prof"); enBas(fil); };
  brancherEcrire(app.querySelector(".msg-ecrire"), async (t) => {
    const r = await compte.messagerie.envoyer({ texte: t, page, version: ctx.version });
    if (r.ancien) { fil.insertAdjacentHTML("beforeend", bulles([{ texte: t, de_admin: false, cree_le: new Date().toISOString() }], "prof")); enBas(fil); return; }
    dessiner(await compte.messagerie.miens());
  });
  if (pret) { await compte.messagerie.lus(); ctx.surLu?.(); }
  return async () => {
    if (!pret || fini()) return;
    const l = await compte.messagerie.miens().catch(() => null);
    if (l && !fini() && l.length !== liste.length) { dessiner(l); await compte.messagerie.lus(); ctx.surLu?.(); }
  };
}

// Liste des conversations (administratrice). Aussi utilisée dans Administration.
export function listeConversations(convs) {
  if (!convs.length) return `<p class="hint">Aucun message pour l'instant.</p>`;
  return `<div class="adm-liste">${convs.map((c) => `<a class="adm-c msg-c${c.a_traiter ? "" : " traitee"}" href="#/messages/${c.user_id}">
      <span class="adm-c-t"><b>${esc(c.email || "compte supprimé")}</b>${c.non_lus ? `<span class="badge">${c.non_lus} nouveau${c.non_lus > 1 ? "x" : ""}</span>` : c.a_traiter ? `<span class="badge-off">à traiter</span>` : ""}</span>
      <small>${c.dernier_de_admin ? "Toi : " : ""}${esc(c.dernier.length > 110 ? c.dernier.slice(0, 110) + "…" : c.dernier)} · ${quand(c.dernier_le)}</small>
      ${picto("chevron-right")}</a>`).join("")}</div>`;
}

async function boiteAdmin(app, fini) {
  let convs;
  try { convs = await compte.messagerie.conversations(); }
  catch (e) { if (!compte.serveurAncien(e)) throw e; app.innerHTML = `<div class="sheet"><h2>Messages</h2><p>Le script serveur de la messagerie n'est pas encore lancé : voir <a href="#/admin">Administration</a>.</p></div>`; return () => {}; }
  const dessiner = () => {
    const n = convs.filter((c) => c.a_traiter).length;
    app.innerHTML = `<div class="sheet"><h2>${picto("message-circle")} Messages · ${n} à traiter${aide("Une conversation par compte. Tu reçois un mail à chaque nouveau message ; ta réponse arrive dans l'app de la personne et elle reçoit un mail.")}</h2>${listeConversations(convs)}</div>`;
  };
  dessiner();
  return async () => { const l = await compte.messagerie.conversations().catch(() => null); if (l && !fini() && JSON.stringify(l) !== JSON.stringify(convs)) { convs = l; dessiner(); } };
}

async function conversationAdmin(app, ctx, userId, fini) {
  const [liste0, convs] = await Promise.all([compte.messagerie.conversation(userId), compte.messagerie.conversations()]);
  let liste = liste0, conv = convs.find((c) => c.user_id === userId);
  const email = conv?.email || "Conversation";
  app.innerHTML = `<div class="sheet msg">
      <div class="msg-tete"><a class="btn ghost mini" href="#/messages">${picto("arrow-left")}<span class="pc-seul"> Messages</span></a><h2>${esc(email)}</h2>
        <button class="ghost mini" id="msgTraitee"></button></div>
      <div class="msg-fil" id="msgFil">${bulles(liste, "admin")}</div>
      ${zoneEcrire("Ta réponse")}
    </div>`;
  const fil = app.querySelector("#msgFil"), bt = app.querySelector("#msgTraitee"); enBas(fil);
  const majBouton = () => { const a = conv?.a_traiter; bt.innerHTML = a ? `${picto("check")}<span class="pc-seul"> Marquer traitée</span><span class="tel-seul"> Traitée</span>` : `${picto("rotate-ccw")}<span class="pc-seul"> Remettre à traiter</span><span class="tel-seul"> À traiter</span>`; bt.title = a ? "Marquer traitée" : "Remettre à traiter"; bt.dataset.oui = a ? "1" : ""; };
  majBouton();
  bt.onclick = async () => {
    try { await compte.messagerie.traitee(userId, !!bt.dataset.oui); conv = { ...conv, a_traiter: !bt.dataset.oui }; majBouton(); }
    catch (e) { alert(compte.messageErreur(e)); }
  };
  brancherEcrire(app.querySelector(".msg-ecrire"), async (t) => {
    await compte.messagerie.repondre(userId, t);
    liste = await compte.messagerie.conversation(userId); fil.innerHTML = bulles(liste, "admin"); enBas(fil);
    conv = { ...conv, a_traiter: false }; majBouton();
  });
  await compte.messagerie.lue(userId); ctx.surLu?.();
  return async () => {
    const l = await compte.messagerie.conversation(userId).catch(() => null);
    if (l && !fini() && l.length !== liste.length) {
      liste = l; fil.innerHTML = bulles(l, "admin"); enBas(fil);
      if (!l[l.length - 1].de_admin) { conv = { ...conv, a_traiter: true }; majBouton(); }
      await compte.messagerie.lue(userId); ctx.surLu?.();
    }
  };
}

// ---------- Inviter des collègues ----------
const lienInvitation = (code) => `${base()}#/bienvenue/${code}`;
export const messageInvitation = (code) => `Bonjour ! Je te propose de tester BagaSchool, une app pour préparer sa classe et projeter des outils au tableau (ordinateur, tablette, téléphone). C'est une version de test, ton avis compte beaucoup.\n\nOuvre ce lien, tout est guidé : ${lienInvitation(code)}`;
const etatInv = (i) => i.revoquee ? "annulee" : i.utilise ? "utilisee" : new Date(i.expire_le) < new Date() ? "expiree" : "attente";
const ETATS = { attente: "en attente", utilisee: "compte créé", expiree: "expiré", annulee: "annulé" };

export function viewInviter(app) {
  if (!compte.configure()) { app.innerHTML = `<div class="sheet"><p>Les invitations arrivent avec les comptes.</p></div>`; return; }
  (async () => {
    app.innerHTML = `<p class="hint">Chargement…</p>`;
    if (!(await compte.session())) return nonConnectee(app, "Inviter des collègues");
    let liste = [], pret = true, cree = null;
    try { liste = await compte.invitations.miennes(); }
    catch (e) { if (!compte.serveurAncien(e)) throw e; pret = false; }
    const dessiner = () => {
      const enAttente = liste.filter((i) => etatInv(i) === "attente"), autres = liste.filter((i) => etatInv(i) !== "attente");
      const ligne = (i) => { const e = etatInv(i);
        return `<div class="inv-l ${e}"><span class="inv-n"><b>${esc(i.note || "Sans nom")}</b><small>${ETATS[e]}${e === "attente" ? ` · jusqu'au ${new Date(i.expire_le).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}` : ""}</small></span>
          ${e === "attente" ? `<span class="colle"><button class="mini" data-cp="${esc(i.code)}">${picto("copy")}<span class="pc-seul"> Lien</span></button><button class="mini" data-pt="${esc(i.code)}">${picto("share")}<span class="pc-seul"> ${navigator.share ? "Partager" : "Message"}</span></button><button class="mini" data-qr="${esc(i.code)}" aria-label="QR code">${picto("qr-code")}</button><button class="mini" data-an="${esc(i.code)}" aria-label="Annuler">${picto("x")}</button></span>` : ""}</div>`; };
      app.innerHTML = `<div class="sheet inviter">
          <h2>${picto("user-plus")} Inviter des collègues${aide("Crée un lien pour chaque collègue : il sert une seule fois, à créer un compte, pendant 30 jours. Tu peux avoir 5 liens en attente à la fois.<br><br>La développeuse de BagaSchool voit qui a créé chaque lien. Le compte de ta collègue est le sien : tu ne vois pas ses données, et elle ne voit pas les tiennes.")}</h2>
          ${pret ? `<form class="barre" id="invF"><input name="note" maxlength="80" placeholder="Pour qui ? (prénom, facultatif)" aria-label="Pour qui"><button class="primary">${picto("plus")} Créer un lien</button></form>` : serveurPasPret("La création de liens")}
          <div id="invCree">${cree ? carteCree(cree) : ""}</div>
          ${enAttente.length ? `<h3>En attente</h3><div class="inv-liste">${enAttente.map(ligne).join("")}</div>` : ""}
          ${autres.length ? `<details class="adm-plus"><summary>Liens utilisés, expirés ou annulés (${autres.length})</summary><div class="inv-liste">${autres.map(ligne).join("")}</div></details>` : ""}
        </div>`;
      const f = app.querySelector("#invF");
      if (f) f.onsubmit = async (e) => {
        e.preventDefault(); const b = f.querySelector("button"); b.disabled = true;
        try { cree = await compte.invitations.creer(f.note.value.trim()); liste = await compte.invitations.miennes(); dessiner(); }
        catch (err) { alert(compte.messageErreur(err)); b.disabled = false; }
      };
    };
    const carteCree = (i) => `<div class="inv-cree">
        <div class="qr inv-qr">${svgQR(lienInvitation(i.code))}</div>
        <div><p><b>Lien prêt${i.note ? ` pour ${esc(i.note)}` : ""}.</b> Envoie-le, ou fais scanner le QR code avec l'appareil photo.</p>
          <input readonly value="${esc(lienInvitation(i.code))}" aria-label="Lien d'invitation">
          <span class="colle"><button class="primary" data-cp="${esc(i.code)}">${picto("copy")} Copier le lien</button><button class="ghost" data-pt="${esc(i.code)}">${picto("share")} ${navigator.share ? "Partager" : "Message"}</button></span></div></div>`;
    dessiner();
    app.onclick = async (e) => {
      const t = e.target.closest("button"); if (!t) return;
      const c = t.dataset.cp || t.dataset.pt || t.dataset.qr || t.dataset.an; if (!c) return;
      if (t.dataset.cp) return copier(t, lienInvitation(c));
      if (t.dataset.pt) { const texte = messageInvitation(c); return navigator.share ? navigator.share({ title: "Invitation BagaSchool", text: texte }).catch(() => {}) : copier(t, texte); }
      if (t.dataset.qr) { cree = liste.find((i) => i.code === c); dessiner(); app.querySelector("#invCree")?.scrollIntoView({ block: "nearest" }); return; }
      if (t.dataset.an && confirm("Annuler ce lien ? Il ne pourra plus servir.")) {
        try { await compte.invitations.annuler(c); if (cree?.code === c) cree = null; liste = await compte.invitations.miennes(); dessiner(); }
        catch (err) { alert(compte.messageErreur(err)); }
      }
    };
  })().catch((e) => { app.innerHTML = `<div class="sheet"><p class="err">${esc(compte.messageErreur(e))}</p></div>`; });
}
function svgQR(texte) { const q = qrcode(0, "M"); q.addData(texte); q.make(); return q.createSvgTag({ cellSize: 5, margin: 2, scalable: true }); }
async function copier(t, texte) {
  try { await navigator.clipboard.writeText(texte); const avant = t.innerHTML; t.innerHTML = `${picto("check")} Copié`; setTimeout(() => { if (t.isConnected) t.innerHTML = avant; }, 1600); }
  catch { prompt("Copie ce texte :", texte); }
}
