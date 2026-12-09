-- BagaSchool : repartir de zéro quand le kit de secours est perdu (v0.212).
-- Efface la clé fermée par le kit (table cles) et les données chiffrées (donnees_chiffrees) d'UN compte.
-- Personne ne lit rien : ce qui est effacé était illisible sans la clé. Les données restées sur les appareils ne sont pas touchées.
-- À lancer une fois dans l'éditeur SQL : https://supabase.com/dashboard/project/rvutzqjozduihiyvkhqr/sql/new

-- La prof elle-même (« J'ai perdu mon kit »).
create or replace function public.reinitialiser_ma_synchro() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'NON_CONNECTE'; end if;
  delete from public.donnees_chiffrees where user_id = auth.uid();
  delete from public.cles where user_id = auth.uid();
end $$;

-- L'administratrice, depuis la fiche d'un compte (« Réinitialiser la synchro »).
create or replace function public.admin_reinitialiser_synchro(p_user uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.est_admin() then raise exception 'ADMIN_SEULEMENT'; end if;
  delete from public.donnees_chiffrees where user_id = p_user;
  delete from public.cles where user_id = p_user;
end $$;

revoke all on function public.reinitialiser_ma_synchro() from public, anon;
revoke all on function public.admin_reinitialiser_synchro(uuid) from public, anon;
grant execute on function public.reinitialiser_ma_synchro() to authenticated;
grant execute on function public.admin_reinitialiser_synchro(uuid) to authenticated;
