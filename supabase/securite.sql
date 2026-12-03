-- BagaSchool : droits d'exécution des fonctions (audit sécurité du 2026-12-03).
-- Par défaut, Postgres donne EXECUTE à PUBLIC sur toute nouvelle fonction : les visiteurs non connectés (rôle anon)
-- peuvent donc appeler toutes les fonctions RPC. Chacune vérifie déjà auth.uid() ou est_admin(), donc aucune faille
-- connue, mais on retire ce droit par principe (alertes 0028/0029 du conseiller de sécurité Supabase).
-- À lancer dans l'éditeur SQL : https://supabase.com/dashboard/project/rvutzqjozduihiyvkhqr/sql/new
-- Peut être relancé après chaque nouvelle fonction (par exemple après liaison-confirmation.sql).
-- Sans risque pour l'app : seules invitation_valide (page d'inscription) et lire_partage (lien de journée partagée)
-- sont appelées sans être connectée, et elles restent ouvertes. Les fonctions de déclencheur ne sont pas touchées.

do $$
declare f record;
begin
  for f in
    select p.oid::regprocedure as sig from pg_proc p
    where p.pronamespace = 'public'::regnamespace and p.prokind = 'f' and p.prorettype <> 'trigger'::regtype
      and p.proname not in ('invitation_valide', 'lire_partage')
  loop
    execute format('revoke execute on function %s from public, anon', f.sig);
    execute format('grant execute on function %s to authenticated', f.sig);
  end loop;
end $$;

-- Restent ouvertes aux visiteurs
grant execute on function public.invitation_valide(text), public.lire_partage(text) to anon, authenticated;

-- Plus tard, quand « Mot de passe oublié » par e-mail marche pour tout le monde (SMTP réglé dans Auth) :
-- retirer le mot de passe provisoire fixé par l'admin, qui permet d'entrer dans n'importe quel compte.
-- drop function if exists public.reinitialiser_mot_de_passe(uuid);
