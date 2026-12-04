// BagaSchool : mail de bienvenue envoyé une seule fois, juste après l'inscription.
// Appelée par l'app (js/compte.js, inscrire) avec la session du nouveau compte : l'adresse vient du jeton, pas du corps.
// profils.bienvenue_le marque l'envoi (un seul mail par compte, même si la fonction est rappelée).
// Envoi par SMTP (port 465, SSL ; les ports 25 et 587 sont fermés côté Supabase). Secrets de la fonction :
//   SMTP_USER  adresse d'envoi (ex. compte Gmail)          SMTP_PASS  mot de passe d'application
//   SMTP_HOST  facultatif, smtp.gmail.com par défaut       MAIL_FROM  facultatif, « BagaSchool <SMTP_USER> »
// Modèle validé par Kiara le 2026-12-01 ; images servies par GitHub Pages (img/mail/).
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

const SUJET = "Bienvenue sur BagaSchool";
const TEXTE = `Bienvenue, tu es inscrit·e !

Ton compte BagaSchool est prêt. Merci de faire partie des premiers à tester l'app.

Garde ce mail sous la main : ce lien ouvre BagaSchool sur ton téléphone comme sur ton ordinateur. Connecte-toi avec l'adresse et le mot de passe choisis à l'inscription.

Ouvrir BagaSchool : ${APP}#/connexion

Astuce : installe-la comme une vraie app. Sur téléphone, ouvre le lien puis « Ajouter à l'écran d'accueil ». Sur ordinateur, icône d'installation à droite de la barre d'adresse (Chrome ou Edge).

BagaSchool est encore en phase de test : ton avis compte. Le bouton Donner mon avis (dans Moi) nous arrive directement.

Belle découverte, et bonne classe !
L'équipe BagaSchool`;
const HTML = `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Bienvenue sur BagaSchool</title></head>
<body bgcolor="#fff7ef" style="margin:0;padding:0;background-color:#fff7ef;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#fff7ef" style="background-color:#fff7ef;font-family:Nunito,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#3b3355;">
<tr><td align="center" style="padding:28px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">

<tr><td align="center" style="padding:0 0 18px;">
  <table role="presentation" cellpadding="0" cellspacing="0"><tr>
    <td bgcolor="#ffe1e8" style="background-color:#ffe1e8;border-radius:14px;padding:6px;"><img src="cid:logo" width="36" height="36" alt="" style="display:block;border:0;"></td>
    <td style="padding-left:10px;font-size:22px;font-weight:900;color:#3b3355;">BagaSchool</td>
  </tr></table>
</td></tr>

<tr><td bgcolor="#ffffff" style="background-color:#ffffff;border:1px solid #f0e4d8;border-radius:18px;padding:34px 30px 30px;">
  <h1 style="margin:0 0 6px;font-size:26px;line-height:1.25;font-weight:900;color:#3b3355;">Bienvenue, tu es inscrit·e&nbsp;!</h1>
  <p style="margin:0 0 20px;font-size:16px;line-height:1.6;color:#8a829c;">Ton compte BagaSchool est prêt. Merci de faire partie des premiers à tester l'app.</p>

  <p style="margin:0 0 22px;font-size:16px;line-height:1.6;">Garde ce mail sous la main&nbsp;: le bouton ci-dessous ouvre BagaSchool sur ton téléphone comme sur ton ordinateur. Connecte-toi avec l'adresse et le mot de passe choisis à l'inscription, et tes préparations te suivent d'un appareil à l'autre.</p>

  <table role="presentation" cellpadding="0" cellspacing="0" align="center" style="margin:0 auto 26px;"><tr>
    <td align="center" bgcolor="#7a6cf0" style="background-color:#7a6cf0;border-radius:14px;border-bottom:3px solid #5b4fd0;">
      <a href="https://antbaga.github.io/BagaSchool/#/connexion" style="display:inline-block;padding:15px 30px;font-size:17px;font-weight:800;color:#ffffff;text-decoration:none;background-color:#7a6cf0;border-radius:14px;">Ouvrir BagaSchool</a>
    </td>
  </tr></table>

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#ece9ff" style="background-color:#ece9ff;border-radius:14px;margin:0 0 24px;">
    <tr><td style="padding:16px 18px;font-size:15px;line-height:1.55;color:#3b3355;">
      <b>Astuce&nbsp;:</b> installe-la comme une vraie app, en plein écran et même sans internet. Sur téléphone, ouvre le lien puis choisis «&nbsp;Ajouter à l'écran d'accueil&nbsp;». Sur ordinateur, clique sur l'icône d'installation à droite de la barre d'adresse (Chrome ou Edge).
    </td></tr>
  </table>

  <p style="margin:0 0 12px;font-size:16px;font-weight:800;">Ce qui t'attend</p>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 24px;">
    <tr>
      <td width="56" valign="middle" style="padding:6px 0;"><img src="cid:preparer" width="44" height="44" alt="" style="display:block;border:0;"></td>
      <td valign="middle" style="padding:6px 0;font-size:15px;line-height:1.5;"><b>Préparer</b>&nbsp;: emploi du temps, programmations, fiches de prép.</td>
    </tr>
    <tr>
      <td width="56" valign="middle" style="padding:6px 0;"><img src="cid:aujourdhui" width="44" height="44" alt="" style="display:block;border:0;"></td>
      <td valign="middle" style="padding:6px 0;font-size:15px;line-height:1.5;"><b>Aujourd'hui</b>&nbsp;: ta journée, le cahier journal, l'appel.</td>
    </tr>
    <tr>
      <td width="56" valign="middle" style="padding:6px 0;"><img src="cid:tableau" width="44" height="44" alt="" style="display:block;border:0;"></td>
      <td valign="middle" style="padding:6px 0;font-size:15px;line-height:1.5;"><b>Au tableau</b>&nbsp;: rituels, calcul, jeux et outils à projeter en classe.</td>
    </tr>
  </table>

  <p style="margin:0 0 6px;font-size:15px;line-height:1.6;">BagaSchool est encore en phase de test&nbsp;: il peut rester des petits bugs, et c'est justement là que ton avis compte. Le bouton <b>Donner mon avis</b> (dans Moi) nous arrive directement.</p>
  <p style="margin:18px 0 0;font-size:15px;line-height:1.6;">Belle découverte, et bonne classe&nbsp;!<br><b>L'équipe BagaSchool</b></p>
</td></tr>

<tr><td align="center" style="padding:18px 20px 0;font-size:12px;line-height:1.6;color:#8a829c;">
  Le bouton ne marche pas&nbsp;? Copie ce lien dans ton navigateur&nbsp;:<br>
  <a href="https://antbaga.github.io/BagaSchool/" style="color:#7a6cf0;">https://antbaga.github.io/BagaSchool/</a><br>
  Tu reçois ce mail parce que tu viens de créer un compte BagaSchool.
</td></tr>

</table>
</td></tr></table>
</body></html>
`;
const IMAGES = ["logo", "preparer", "aujourdhui", "tableau"].map((n) => ({ filename: `${n}.png`, href: `${APP}img/mail/${n}.png`, cid: n }));

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return rep({ erreur: "methode" }, 405);
  const jeton = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: u, error: eu } = await admin.auth.getUser(jeton);
  if (eu || !u?.user?.email) return rep({ erreur: "session" }, 401);

  // Espaces et retours à la ligne retirés : Google affiche le mot de passe d'application en 4 groupes, et la case Value accepte plusieurs lignes.
  const user = Deno.env.get("SMTP_USER")?.trim(), pass = Deno.env.get("SMTP_PASS")?.replace(/\s+/g, "");
  if (!user || !pass) return rep({ erreur: "smtp_non_configure" }, 503);

  // Réserve l'envoi en une seule écriture : un seul mail par compte, même en cas d'appels simultanés.
  const { data: lignes, error } = await admin.from("profils")
    .update({ bienvenue_le: new Date().toISOString() })
    .eq("user_id", u.user.id).is("bienvenue_le", null).select("email");
  if (error) return rep({ erreur: "serveur" }, 500);
  if (!lignes?.length) return rep({ deja: true });

  try {
    const smtp = nodemailer.createTransport({ host: Deno.env.get("SMTP_HOST") || "smtp.gmail.com", port: 465, secure: true, auth: { user, pass } });
    await smtp.sendMail({
      from: Deno.env.get("MAIL_FROM") || `BagaSchool <${user}>`,
      to: u.user.email, subject: SUJET, text: TEXTE, html: HTML, attachments: IMAGES,
    });
    return rep({ envoye: true });
  } catch (e) {
    console.error("bienvenue: envoi impossible", e);
    await admin.from("profils").update({ bienvenue_le: null }).eq("user_id", u.user.id);
    return rep({ erreur: "envoi" }, 502);
  }
});
