// BagaSchool : échange un code de liaison (QR) contre une session, pour un appareil pas encore connecté.
// Le code a été « prêté » par un appareil connecté du même compte (table public.appairages, voir supabase/appairage.sql).
// Codes avec confirmation (colonne confirmer, supabase/liaison-confirmation.sql) : le premier appel note la demande
// (demandeur = identifiant aléatoire de l'appareil qui scanne, appareil = son nom lisible) et répond
// { attente: true, confirmation: true } tant que l'appareil qui a affiché le code n'a pas appuyé sur « Autoriser ».
// Seul le même demandeur peut ensuite récupérer la session.
// Réponses : { token_hash, email } si le code est prêt ; { attente: true } s'il n'a pas encore été approuvé ;
// { erreur } sinon. Avec la clé chiffrée (v0.203) : enveloppe et cle_a en plus. Le client termine avec auth.verifyOtp({ token_hash, type: "magiclink" }).
// Déployée sans vérification de JWT : l'appareil qui appelle n'est justement pas connecté.
import { createClient } from "npm:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const rep = (corps: unknown, status = 200) =>
  new Response(JSON.stringify(corps), { status, headers: { ...CORS, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return rep({ erreur: "methode" }, 405);
  let code = "", demandeur = "", appareil = "", cle = "";
  try {
    const corps = await req.json();
    code = String(corps?.code ?? "");
    demandeur = String(corps?.demandeur ?? "");
    cle = String(corps?.cle ?? "");
    appareil = String(corps?.appareil ?? "").replace(/[^\p{L}\p{N} ·,.()'-]/gu, "").slice(0, 80);
  } catch { /* corps vide */ }
  if (!/^[a-z0-9]{16,64}$/.test(code)) return rep({ erreur: "code" }, 400);
  if (demandeur && !/^[a-z0-9]{16,64}$/.test(demandeur)) return rep({ erreur: "code" }, 400);
  // Clé publique éphémère de l'appareil qui scanne (chiffrement de bout en bout, supabase/chiffrement.sql).
  if (cle && !/^[A-Za-z0-9_-]{86,88}$/.test(cle)) return rep({ erreur: "code" }, 400);

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  // Code avec confirmation : noter la demande, puis attendre « Autoriser » sur l'appareil qui a affiché le code.
  const { data: ligne } = await admin.from("appairages")
    .select("confirmer, demandeur, approuve_le, utilise_le, expire_le").eq("code", code).maybeSingle();
  if (ligne?.confirmer && !ligne.utilise_le && new Date(ligne.expire_le) > new Date()) {
    if (!demandeur) return rep({ erreur: "version" });
    if (!ligne.demandeur) {
      const { data: pris } = await admin.from("appairages")
        .update({ demandeur, appareil: appareil || null, demande_le: new Date().toISOString(), ...(cle ? { cle_s: cle } : {}) })
        .eq("code", code).is("demandeur", null).select("code");
      if (!pris?.length) return rep({ erreur: "utilise" });
      return rep({ attente: true, confirmation: true });
    }
    if (ligne.demandeur !== demandeur) return rep({ erreur: "utilise" });
    if (!ligne.approuve_le) return rep({ attente: true, confirmation: true });
  }
  // Prend le code s'il est valable et pas encore utilisé (en une seule écriture : un code ne sert qu'une fois).
  let prise = admin.from("appairages")
    .update({ utilise_le: new Date().toISOString() })
    .eq("code", code).is("utilise_le", null).gt("expire_le", new Date().toISOString());
  if (ligne?.confirmer) prise = prise.eq("demandeur", demandeur).not("approuve_le", "is", null);
  // « * » : les colonnes enveloppe et cle_a n'existent que si supabase/chiffrement.sql a été lancé.
  const { data: lignes, error } = await prise.select("*");
  if (error) return rep({ erreur: "serveur" }, 500);
  if (!lignes?.length) {
    const { data: existe } = await admin.from("appairages").select("utilise_le, expire_le").eq("code", code).maybeSingle();
    if (!existe) return rep({ attente: true });
    return rep({ erreur: existe.utilise_le ? "utilise" : "expire" });
  }
  const { data: u, error: eu } = await admin.auth.admin.getUserById(lignes[0].user_id);
  if (eu || !u?.user?.email) return rep({ erreur: "compte" }, 500);
  const { data: lien, error: el } = await admin.auth.admin.generateLink({ type: "magiclink", email: u.user.email });
  if (el || !lien?.properties?.hashed_token) return rep({ erreur: "lien" }, 500);
  // L'enveloppe (clé du compte chiffrée pour cet appareil) est illisible ici : seul l'appareil qui scanne peut l'ouvrir.
  const { enveloppe, cle_a } = lignes[0] as { enveloppe?: string; cle_a?: string };
  return rep({ token_hash: lien.properties.hashed_token, email: u.user.email, ...(enveloppe ? { enveloppe } : {}), ...(cle_a ? { cle_a } : {}) });
});
