-- BagaSchool : droits d'exécution des fonctions (audit sécurité du 2026-12-03).
-- Par défaut, Postgres donne EXECUTE à PUBLIC sur toute nouvelle fonction : les visiteurs non connectés (rôle anon)
-- peuvent donc appeler toutes les fonctions RPC. Chacune vérifie déjà auth.uid() ou est_admin(), donc aucune faille
-- connue, mais on retire ce droit par principe (alertes 0028/0029 du conseiller de sécurité Supabase).
-- À lancer dans l'éditeur SQL : https://supabase.com/dashboard/project/rvutzqjozduihiyvkhqr/sql/new
-- Sans risque pour l'app : seules invitation_valide (page d'inscription) et lire_partage (lien de journée partagée)
-- sont appelées sans être connectée, et elles restent ouvertes.

-- Réservées aux comptes connectés
revoke execute on function public.appairage_utilise(text) from public, anon;
revoke execute on function public.approuver_appairage(text) from public, anon;
revoke execute on function public.creer_appairage() from public, anon;
revoke execute on function public.creer_invitations(integer, text, integer, integer) from public, anon;
revoke execute on function public.creer_partage(text, integer, date) from public, anon;
revoke execute on function public.est_admin() from public, anon;
revoke execute on function public.je_suis_la(text) from public, anon;
revoke execute on function public.reinitialiser_mot_de_passe(uuid) from public, anon;
revoke execute on function public.revoquer_invitation(text) from public, anon;
revoke execute on function public.supprimer_mon_compte() from public, anon;
revoke execute on function public.ecrire(text, integer, jsonb) from public, anon;
grant execute on function
  public.appairage_utilise(text), public.approuver_appairage(text), public.creer_appairage(),
  public.creer_invitations(integer, text, integer, integer), public.creer_partage(text, integer, date),
  public.est_admin(), public.je_suis_la(text), public.reinitialiser_mot_de_passe(uuid),
  public.revoquer_invitation(text), public.supprimer_mon_compte(), public.ecrire(text, integer, jsonb)
  to authenticated;

-- Restent ouvertes aux visiteurs : invitation_valide(text), lire_partage(text)
grant execute on function public.invitation_valide(text), public.lire_partage(text) to anon, authenticated;
