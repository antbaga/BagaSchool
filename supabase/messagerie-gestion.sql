-- BagaSchool v0.214 : boîte de réception de l'administratrice (avis + messagerie) : archiver et supprimer.
-- À lancer une fois dans l'éditeur SQL : https://supabase.com/dashboard/project/rvutzqjozduihiyvkhqr/sql/new
-- Peut être relancé sans risque. Le script lui-même ne supprime aucune donnée : il ajoute deux colonnes
-- (conversations.archivee_le, avis.archive_le) et des fonctions. Seule l'administratrice peut ensuite, depuis l'app
-- et après confirmation, supprimer une conversation ou un avis.

alter table public.conversations add column if not exists archivee_le timestamptz;
alter table public.avis add column if not exists archive_le timestamptz;

-- Liste des conversations, avec « archivee ». Une conversation archivée revient d'elle-même dans la boîte
-- quand la prof écrit un nouveau message (archivée seulement si l'archivage est plus récent que son dernier message).
drop function if exists public.admin_conversations();
create function public.admin_conversations()
returns table (user_id uuid, email text, dernier text, dernier_le timestamptz, dernier_de_admin boolean,
               nb int, non_lus int, a_traiter boolean, traitee_le timestamptz, archivee boolean)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.est_admin() then raise exception 'ADMIN_SEULEMENT'; end if;
  return query
    select m.user_id, coalesce(p.email, ''), d.texte, d.cree_le, d.de_admin,
           count(*)::int,
           (count(*) filter (where not m.de_admin and m.cree_le > coalesce(c.lu_admin_le, '-infinity')))::int,
           coalesce(max(m.cree_le) filter (where not m.de_admin) > coalesce(c.traitee_le, '-infinity'), false),
           c.traitee_le,
           c.archivee_le is not null and c.archivee_le >= coalesce(max(m.cree_le) filter (where not m.de_admin), '-infinity')
    from public.messages m
    left join public.profils p on p.user_id = m.user_id
    left join public.conversations c on c.user_id = m.user_id
    cross join lateral (select x.texte, x.cree_le, x.de_admin from public.messages x
                        where x.user_id = m.user_id order by x.cree_le desc, x.id desc limit 1) d
    group by m.user_id, p.email, d.texte, d.cree_le, d.de_admin, c.lu_admin_le, c.traitee_le, c.archivee_le
    order by d.cree_le desc;
end $$;

-- Archiver (la conversation passe aussi en « traitée ») ou sortir des archives.
create or replace function public.admin_conversation_archivee(p_user uuid, p_oui boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.est_admin() then raise exception 'ADMIN_SEULEMENT'; end if;
  insert into public.conversations (user_id, archivee_le, traitee_le, lu_admin_le)
    values (p_user, case when p_oui then now() end, case when p_oui then now() end, now())
    on conflict (user_id) do update set archivee_le = case when p_oui then now() end,
      traitee_le = case when p_oui then now() else public.conversations.traitee_le end,
      lu_admin_le = now();
end $$;

-- Supprimer définitivement une conversation (tous ses messages). Renvoie le nombre de messages supprimés.
create or replace function public.admin_supprimer_conversation(p_user uuid) returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not public.est_admin() then raise exception 'ADMIN_SEULEMENT'; end if;
  delete from public.messages where user_id = p_user;
  get diagnostics n = row_count;
  delete from public.conversations where user_id = p_user;
  return n;
end $$;

-- Anciens avis (anonymes) : archiver, supprimer.
create or replace function public.admin_avis_archive(p_id bigint, p_oui boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.est_admin() then raise exception 'ADMIN_SEULEMENT'; end if;
  update public.avis set archive_le = case when p_oui then now() end,
    traite = case when p_oui then true else traite end where id = p_id;
end $$;

create or replace function public.admin_supprimer_avis(p_id bigint) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.est_admin() then raise exception 'ADMIN_SEULEMENT'; end if;
  delete from public.avis where id = p_id;
end $$;

revoke execute on function public.admin_conversations(), public.admin_conversation_archivee(uuid, boolean),
  public.admin_supprimer_conversation(uuid), public.admin_avis_archive(bigint, boolean), public.admin_supprimer_avis(bigint)
  from public, anon, authenticated;
grant execute on function public.admin_conversations(), public.admin_conversation_archivee(uuid, boolean),
  public.admin_supprimer_conversation(uuid), public.admin_avis_archive(bigint, boolean), public.admin_supprimer_avis(bigint)
  to authenticated;
grant select (archivee_le) on public.conversations to authenticated;
grant select (archive_le) on public.avis to authenticated;

select 'Boîte de réception prête' as resultat;
