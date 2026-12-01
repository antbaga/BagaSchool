-- BagaSchool : liaison d'appareils par QR code + synchronisation de toutes les collections.
-- À lancer une fois dans l'éditeur SQL (déjà inclus dans setup.sql pour une nouvelle installation).
-- Va avec la fonction Edge supabase/functions/appairer.

-- ---------- toutes les collections sont synchronisées (phase de test) ----------
-- Pour revenir à des données élèves locales : remettre la liste courte ici ET LOCAL_SEULEMENT dans js/sync.js.
alter table public.donnees drop constraint if exists donnees_coll_check;
alter table public.donnees add constraint donnees_coll_check check (coll in (
  'edt', 'programmations', 'fiches', 'reglages', 'journal', 'modeles', 'decks', 'devoirs', 'cahier', 'remplacements',
  'eleves', 'evaluations', 'appel', 'fluence', 'apc', 'comportement'));

-- ---------- liaison d'appareils ----------
-- Un appareil connecté « prête » son compte à un code à usage unique (3 minutes) :
--  - soit il affiche lui-même le code (creer_appairage) et l'autre appareil le scanne ;
--  - soit il scanne le code affiché par un appareil pas encore connecté (approuver_appairage).
-- L'appareil non connecté échange le code contre une session via la fonction Edge « appairer »
-- (seule à avoir la clé de service). Personne ne lit cette table directement.
create table if not exists public.appairages (
  code text primary key check (length(code) between 16 and 64),
  user_id uuid not null references auth.users (id) on delete cascade,
  cree_le timestamptz not null default now(),
  expire_le timestamptz not null default now() + interval '3 minutes',
  utilise_le timestamptz
);
alter table public.appairages enable row level security;
revoke all on public.appairages from anon, authenticated;
-- La fonction Edge lit et marque les codes avec la clé de service (pas de droits par défaut sur les nouvelles tables).
grant select, update on public.appairages to service_role;

create or replace function public.creer_appairage() returns text
language plpgsql security definer set search_path = public, extensions as $$
declare c text;
begin
  if auth.uid() is null then raise exception 'NON_CONNECTE'; end if;
  delete from public.appairages where expire_le < now() - interval '1 day';
  c := encode(gen_random_bytes(18), 'hex');
  insert into public.appairages (code, user_id) values (c, auth.uid());
  return c;
end $$;

create or replace function public.approuver_appairage(p_code text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'NON_CONNECTE'; end if;
  if p_code !~ '^[a-z0-9]{16,64}$' then return false; end if;
  insert into public.appairages (code, user_id) values (p_code, auth.uid()) on conflict (code) do nothing;
  if found then return true; end if;
  -- même compte qui scanne une deuxième fois le même code encore valable : pas une erreur
  return exists (select 1 from public.appairages where code = p_code and user_id = auth.uid() and utilise_le is null and expire_le > now());
end $$;

-- L'appareil qui a affiché le code sait quand l'autre l'a utilisé.
create or replace function public.appairage_utilise(p_code text) returns boolean
language sql security definer set search_path = public as $$
  select coalesce((select utilise_le is not null from public.appairages where code = p_code and user_id = auth.uid()), false);
$$;

revoke execute on function public.creer_appairage, public.approuver_appairage, public.appairage_utilise from public, anon, authenticated;
grant execute on function public.creer_appairage, public.approuver_appairage, public.appairage_utilise to authenticated;
