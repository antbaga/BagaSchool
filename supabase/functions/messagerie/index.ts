// BagaSchool : mail de notification de la messagerie (Moi › Support chez les profs, Messages chez l'admin).
// Appelée par l'app (js/compte.js) juste après l'envoi d'un message, avec la session de l'autrice et l'id du message.
//  - message d'une prof  -> mail à l'administratrice (secret ADMIN_EMAIL, sinon l'adresse d'envoi SMTP_USER) ;
//  - réponse de l'administratrice -> mail à la prof (adresse de son compte).
// Un seul mail par message (colonne messages.notifie_le), et seulement pour un message écrit par l'appelante.
// Aucune adresse n'est écrite ici : elles viennent des secrets de la fonction et de la base.
// Envoi par SMTP comme la fonction « bienvenue » (port 465 ; secrets SMTP_USER, SMTP_PASS, SMTP_HOST et MAIL_FROM facultatifs).
import { createClient } from "npm:@supabase/supabase-js@2";
import nodemailer from "npm:nodemailer@6";

const APP = "https://antbaga.github.io/BagaSchool/";
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const rep = (corps: unknown, status = 200) =>
  new Response(JSON.stringify(corps), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

function html(titre: string, intro: string, texte: string, lien: string, bouton: string, pied: string) {
  return `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(titre)}</title></head>
<body bgcolor="#fff7ef" style="margin:0;padding:0;background-color:#fff7ef;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#fff7ef" style="background-color:#fff7ef;font-family:Nunito,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#3b3355;">
<tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">
<tr><td style="padding:0 0 14px;font-size:20px;font-weight:900;color:#3b3355;">BagaSchool</td></tr>
<tr><td bgcolor="#ffffff" style="background-color:#ffffff;border:1px solid #f0e4d8;border-radius:18px;padding:26px 26px 24px;">
  <h1 style="margin:0 0 6px;font-size:21px;line-height:1.3;font-weight:900;">${esc(titre)}</h1>
  <p style="margin:0 0 16px;font-size:14px;line-height:1.5;color:#8a829c;">${esc(intro)}</p>
  <div style="margin:0 0 22px;padding:14px 16px;background-color:#f6f3ff;border-radius:14px;font-size:15px;line-height:1.6;white-space:pre-wrap;">${esc(texte)}</div>
  <table role="presentation" cellpadding="0" cellspacing="0"><tr>
    <td bgcolor="#7a6cf0" style="background-color:#7a6cf0;border-radius:14px;border-bottom:3px solid #5b4fd0;">
      <a href="${lien}" style="display:inline-block;padding:13px 26px;font-size:16px;font-weight:800;color:#ffffff;text-decoration:none;">${esc(bouton)}</a>
    </td></tr></table>
</td></tr>
<tr><td style="padding:14px 6px 0;font-size:12px;line-height:1.6;color:#8a829c;">${esc(pied)}</td></tr>
</table></td></tr></table></body></html>`;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return rep({ erreur: "methode" }, 405);
  const jeton = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: u, error: eu } = await admin.auth.getUser(jeton);
  if (eu || !u?.user) return rep({ erreur: "session" }, 401);
  let id = 0;
  try { id = Number((await req.json())?.id); } catch { /* corps vide */ }
  if (!Number.isInteger(id) || id <= 0) return rep({ erreur: "id" }, 400);

  const user = Deno.env.get("SMTP_USER")?.trim(), pass = Deno.env.get("SMTP_PASS")?.replace(/\s+/g, "");
  if (!user || !pass) return rep({ erreur: "smtp_non_configure" }, 503);

  // Réserve l'envoi en une seule écriture : un seul mail par message, et seulement pour son autrice.
  const { data: lignes, error } = await admin.from("messages")
    .update({ notifie_le: new Date().toISOString() })
    .eq("id", id).eq("auteur", u.user.id).is("notifie_le", null)
    .select("user_id, de_admin, texte, page, version_app");
  if (error) return rep({ erreur: "serveur" }, 500);
  const m = lignes?.[0];
  if (!m) return rep({ deja: true });

  const { data: p } = await admin.from("profils").select("email").eq("user_id", m.user_id).maybeSingle();
  const emailProf = p?.email || "";
  let to: string, sujet: string, corpsHtml: string, corpsTexte: string;
  if (!m.de_admin) {
    to = Deno.env.get("ADMIN_EMAIL")?.trim() || user;
    const lien = `${APP}#/messages/${m.user_id}`;
    const contexte = [m.page && `page ${m.page}`, m.version_app && `version ${m.version_app}`].filter(Boolean).join(" · ");
    sujet = `BagaSchool : message de ${emailProf || "une utilisatrice"}`;
    corpsTexte = `${emailProf} a écrit${contexte ? ` (${contexte})` : ""} :\n\n${m.texte}\n\nRépondre dans BagaSchool : ${lien}`;
    corpsHtml = html(`Message de ${emailProf || "une utilisatrice"}`, contexte || "Messagerie BagaSchool", m.texte, lien, "Répondre dans BagaSchool",
      "Réponds depuis l'app (Administration › Messages) : la réponse reste dans la conversation et la personne est prévenue par mail.");
  } else {
    if (!emailProf) return rep({ erreur: "destinataire" }, 404);
    to = emailProf;
    const lien = `${APP}#/messages`;
    sujet = "BagaSchool : tu as une réponse";
    corpsTexte = `La développeuse de BagaSchool t'a répondu :\n\n${m.texte}\n\nVoir la conversation et répondre : ${lien}\n\nPour répondre, passe par l'app (Moi › Support) plutôt que par ce mail.`;
    corpsHtml = html("Tu as une réponse", "La développeuse de BagaSchool t'a répondu dans la messagerie de l'app.", m.texte, lien, "Voir la conversation",
      "Pour répondre, passe par l'app (Moi › Support) plutôt que par ce mail. Tu reçois ce mail parce que tu as écrit à la développeuse de BagaSchool.");
  }

  try {
    const smtp = nodemailer.createTransport({ host: Deno.env.get("SMTP_HOST") || "smtp.gmail.com", port: 465, secure: true, auth: { user, pass } });
    await smtp.sendMail({ from: Deno.env.get("MAIL_FROM") || `BagaSchool <${user}>`, to, subject: sujet, text: corpsTexte, html: corpsHtml });
    return rep({ envoye: true });
  } catch (e) {
    console.error("messagerie: envoi impossible", e);
    await admin.from("messages").update({ notifie_le: null }).eq("id", id);
    return rep({ erreur: "envoi" }, 502);
  }
});
