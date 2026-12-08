-- BagaSchool : suivi de l'assistant IA et accès anticipé (v0.170). À coller une fois dans l'éditeur SQL de Supabase.
-- Ne supprime ni ne modifie aucune donnée existante :
--  - ajoute la table ia_acces (comptes qui ont l'accès anticipé, avec ou sans limite de crédits) ;
--  - ajoute une colonne cout_usd à ia_journal (coût estimé de chaque demande, rempli par la fonction « assistant ») ;
--  - ajoute trois fonctions : ia_mon_acces (l'app sait si elle affiche l'assistant), admin_ia_stats, admin_ia_acces.

create table if not exists public.ia_acces (
  user_id uuid primary key references auth.users(id) on delete cascade,
  illimite boolean not null default false,
  quota integer,                       -- crédits par mois si limité (vide = quota par défaut de la fonction)
  accorde_le timestamptz not null default now()
);
alter table public.ia_acces enable row level security;
drop policy if exists ia_acces_lire on public.ia_acces;
create policy ia_acces_lire on public.ia_acces for select using (user_id = auth.uid() or public.est_admin());
revoke insert, update, delete on public.ia_acces from anon, authenticated;
grant select on public.ia_acces to service_role;

alter table public.ia_journal add column if not exists cout_usd numeric(12, 6);

-- L'assistant est-il ouvert pour moi ? (administratrice ou accès anticipé)
create or replace function public.ia_mon_acces() returns boolean
language sql stable security definer set search_path = public as $$
  select public.est_admin() or exists (select 1 from public.ia_acces where user_id = auth.uid());
$$;
revoke execute on function public.ia_mon_acces() from public, anon;
grant execute on function public.ia_mon_acces() to authenticated;

-- Statistiques pour la page Administration. Coût : cout_usd quand il est connu, sinon estimé avec les prix
-- de gemini-3.5-flash-lite (0,30 $ / 2,50 $ par million de tokens), comme la fonction.
create or replace function public.admin_ia_stats(p_jours int default 30) returns json
language plpgsql stable security definer set search_path = public as $$
declare j int := least(365, greatest(7, coalesce(p_jours, 30))); r json;
begin
  if not public.est_admin() then raise exception 'ADMIN_SEULEMENT'; end if;
  with l as (
    select user_id, cree_le, tokens_entree te, tokens_sortie ts, credits,
           coalesce(cout_usd, (tokens_entree * 0.30 + tokens_sortie * 2.50) / 1e6) usd
    from public.ia_journal
  ), agg as (
    select count(*)::int requetes, coalesce(sum(te), 0)::bigint te, coalesce(sum(ts), 0)::bigint ts,
           coalesce(sum(credits), 0)::int credits, coalesce(sum(usd), 0)::float usd
    from l
  ), mois as (
    select count(*)::int requetes, coalesce(sum(te), 0)::bigint te, coalesce(sum(ts), 0)::bigint ts,
           coalesce(sum(credits), 0)::int credits, coalesce(sum(usd), 0)::float usd
    from l where cree_le >= date_trunc('month', now())
  ), jours as (
    select d::date jour,
           (select count(*) from l where l.cree_le::date = d::date)::int requetes,
           (select coalesce(sum(usd), 0) from l where l.cree_le::date = d::date)::float usd,
           (select coalesce(sum(te + ts), 0) from l where l.cree_le::date = d::date)::bigint tokens
    from generate_series(current_date - (j - 1), current_date, interval '1 day') d
  ), comptes as (
    select u.id user_id, u.email::text email,
           (select count(*) from l where l.user_id = u.id)::int requetes,
           (select coalesce(sum(usd), 0) from l where l.user_id = u.id)::float usd,
           (select coalesce(sum(te + ts), 0) from l where l.user_id = u.id)::bigint tokens,
           (select max(cree_le) from l where l.user_id = u.id) dernier,
           (select case when c.mois = to_char(now(), 'YYYY-MM') then c.utilises else 0 end from public.ia_credits c where c.user_id = u.id) utilises_mois,
           a.user_id is not null acces, coalesce(a.illimite, false) illimite, a.quota,
           exists (select 1 from public.admins ad where ad.user_id = u.id) admin
    from auth.users u left join public.ia_acces a on a.user_id = u.id
    where a.user_id is not null or exists (select 1 from l where l.user_id = u.id)
       or exists (select 1 from public.admins ad where ad.user_id = u.id)
  )
  select json_build_object(
    'total', (select row_to_json(agg) from agg),
    'mois', (select row_to_json(mois) from mois),
    'jours', (select coalesce(json_agg(jours order by jour), '[]') from jours),
    'comptes', (select coalesce(json_agg(comptes order by usd desc, email), '[]') from comptes)
  ) into r;
  return r;
end $$;
revoke execute on function public.admin_ia_stats(int) from public, anon;
grant execute on function public.admin_ia_stats(int) to authenticated;

-- Donner ou retirer l'accès anticipé. p_mode : 'aucun', 'limite' (p_quota crédits par mois) ou 'illimite'.
create or replace function public.admin_ia_acces(p_user uuid, p_mode text, p_quota int default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.est_admin() then raise exception 'ADMIN_SEULEMENT'; end if;
  if p_mode = 'aucun' then delete from public.ia_acces where user_id = p_user; return; end if;
  if p_mode not in ('limite', 'illimite') then raise exception 'MODE_INCONNU'; end if;
  if p_mode = 'limite' and (p_quota is null or p_quota < 1 or p_quota > 100000) then raise exception 'QUOTA_INVALIDE'; end if;
  insert into public.ia_acces (user_id, illimite, quota) values (p_user, p_mode = 'illimite', case when p_mode = 'limite' then p_quota end)
    on conflict (user_id) do update set illimite = excluded.illimite, quota = excluded.quota;
  if p_mode = 'limite' then update public.ia_credits set quota = p_quota, maj_le = now() where user_id = p_user; end if;
end $$;
revoke execute on function public.admin_ia_acces(uuid, text, int) from public, anon;
grant execute on function public.admin_ia_acces(uuid, text, int) to authenticated;
