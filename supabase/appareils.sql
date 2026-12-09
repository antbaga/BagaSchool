-- BagaSchool : liste des appareils connectés au compte et déconnexion à distance (v0.211).
-- Un « appareil » = une session de connexion Supabase (auth.sessions). Chacun ne voit et ne ferme que les siennes.
-- Fermer une session supprime ses jetons de renouvellement : l'appareil est déconnecté au plus tard
-- à l'expiration de son jeton en cours (1 h) ; s'il est en ligne, l'app le déconnecte tout de suite (message chiffré).
-- À lancer une fois dans l'éditeur SQL : https://supabase.com/dashboard/project/rvutzqjozduihiyvkhqr/sql/new

create or replace function public.mes_appareils()
returns table (id uuid, cree_le timestamptz, vu_le timestamptz, agent text, ici boolean)
language sql stable security definer set search_path = '' as $$
  select s.id, s.created_at,
         greatest(s.created_at, s.updated_at, s.refreshed_at at time zone 'utc'),
         left(coalesce(s.user_agent, ''), 300),
         s.id::text = coalesce(auth.jwt() ->> 'session_id', '')
  from auth.sessions s
  where s.user_id = auth.uid() and (s.not_after is null or s.not_after > now())
  order by 3 desc
  limit 50;
$$;

create or replace function public.deconnecter_appareil(p_id uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'NON_CONNECTE'; end if;
  delete from auth.sessions where id = p_id and user_id = auth.uid();
  return found;
end $$;

revoke all on function public.mes_appareils() from public, anon;
revoke all on function public.deconnecter_appareil(uuid) from public, anon;
grant execute on function public.mes_appareils() to authenticated;
grant execute on function public.deconnecter_appareil(uuid) to authenticated;
