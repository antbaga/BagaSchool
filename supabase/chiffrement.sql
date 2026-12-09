-- BagaSchool : chiffrement de bout en bout (v0.201) : clé du compte, liaison QR qui la transmet, données chiffrées.
-- Le serveur ne voit jamais la clé : seulement une copie chiffrée par le kit de récupération (table cles)
-- et, le temps d'une liaison, une enveloppe chiffrée pour l'autre appareil (table appairages).
-- Les données synchronisées vont dans une nouvelle table, donnees_chiffrees : l'ancienne table donnees n'est pas touchée.
-- Compatible avec les anciennes versions de l'app (paramètres ajoutés avec une valeur par défaut).
-- À lancer une fois dans l'éditeur SQL : https://supabase.com/dashboard/project/rvutzqjozduihiyvkhqr/sql/new
-- puis redéployer la fonction Edge « appairer ».

-- ---------- copie de la clé fermée par le kit de récupération ----------
create table if not exists public.cles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  empreinte text not null check (empreinte ~ '^[0-9A-Z]{8}$'),
  kit jsonb not null check (pg_column_size(kit) < 2000),
  cree_le timestamptz not null default now(),
  maj_le timestamptz not null default now()
);
alter table public.cles enable row level security;
drop policy if exists "cles : la sienne" on public.cles;
create policy "cles : la sienne" on public.cles for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.cles from anon, authenticated;
grant select, insert, update on public.cles to authenticated;

-- ---------- liaison : clés publiques éphémères et enveloppe ----------
alter table public.appairages add column if not exists cle_s text check (cle_s is null or cle_s ~ '^[A-Za-z0-9_-]{86,88}$');
alter table public.appairages add column if not exists cle_a text check (cle_a is null or cle_a ~ '^[A-Za-z0-9_-]{86,88}$');
alter table public.appairages add column if not exists enveloppe text check (enveloppe is null or enveloppe ~ '^[A-Za-z0-9_-]{40,200}$');

create or replace function public.etat_appairage(p_code text) returns jsonb
language sql security definer set search_path = public as $$
  select coalesce((select jsonb_build_object(
      'utilise', utilise_le is not null,
      'demande', demande_le is not null and approuve_le is null and expire_le > now(),
      'appareil', appareil,
      'cle', cle_s,
      'expire', expire_le <= now())
    from public.appairages where code = p_code and user_id = auth.uid()), jsonb_build_object('inconnu', true));
$$;

drop function if exists public.repondre_appairage(text, boolean);
create or replace function public.repondre_appairage(p_code text, p_ok boolean, p_enveloppe text default null) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'NON_CONNECTE'; end if;
  if p_ok then
    update public.appairages set approuve_le = now(), enveloppe = p_enveloppe
      where code = p_code and user_id = auth.uid() and demande_le is not null and utilise_le is null and expire_le > now();
  else
    update public.appairages set expire_le = now()
      where code = p_code and user_id = auth.uid() and utilise_le is null;
  end if;
  return found;
end $$;

drop function if exists public.approuver_appairage(text);
create or replace function public.approuver_appairage(p_code text, p_enveloppe text default null, p_cle text default null) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'NON_CONNECTE'; end if;
  if p_code !~ '^[a-z0-9]{16,64}$' then return false; end if;
  insert into public.appairages (code, user_id, enveloppe, cle_a) values (p_code, auth.uid(), p_enveloppe, p_cle) on conflict (code) do nothing;
  if found then return true; end if;
  -- même compte qui scanne une deuxième fois le même code encore valable : pas une erreur
  return exists (select 1 from public.appairages where code = p_code and user_id = auth.uid() and utilise_le is null and expire_le > now());
end $$;

revoke execute on function public.etat_appairage(text), public.repondre_appairage(text, boolean, text), public.approuver_appairage(text, text, text) from public, anon;
grant execute on function public.etat_appairage(text), public.repondre_appairage(text, boolean, text), public.approuver_appairage(text, text, text) to authenticated;

-- ---------- données chiffrées (une ligne par compte et par collection) ----------
-- data = { f: 1, iv, ct } produit par js/chiffre.js : illisible ici. Le bloc est lié au compte, à la collection et au
-- numéro de version : remettre une ancienne version ou échanger deux collections est refusé par les appareils.
create table if not exists public.donnees_chiffrees (
  user_id uuid not null references auth.users (id) on delete cascade,
  coll text not null check (coll in ('edt', 'programmations', 'fiches', 'evaluations', 'eleves', 'reglages', 'journal', 'appel',
    'modeles', 'decks', 'devoirs', 'cahier', 'remplacements', 'fluence', 'apc', 'comportement')),
  version int not null default 1,
  data jsonb not null check (data->>'f' = '1' and jsonb_typeof(data->'iv') = 'string' and jsonb_typeof(data->'ct') = 'string'
    and data - 'f' - 'iv' - 'ct' = '{}'::jsonb),
  maj_le timestamptz not null default now(),
  primary key (user_id, coll),
  constraint taille_max check (octet_length(data::text) < 12000000)
);
alter table public.donnees_chiffrees enable row level security;
drop policy if exists "donnees_chiffrees : les siennes" on public.donnees_chiffrees;
create policy "donnees_chiffrees : les siennes" on public.donnees_chiffrees for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.donnees_chiffrees from anon, authenticated;
grant select, insert, update, delete on public.donnees_chiffrees to authenticated;

-- Même principe que ecrire() : écrit si la version de départ est la bonne, sinon renvoie la version actuelle pour fusion.
create or replace function public.ecrire_chiffre(p_coll text, p_base int, p_data jsonb) returns jsonb
language plpgsql security invoker set search_path = public as $$
declare
  uid uuid := auth.uid();
  cur record;
begin
  if uid is null then raise exception 'NON_CONNECTE'; end if;
  select version, data into cur from public.donnees_chiffrees where user_id = uid and coll = p_coll for update;
  if not found then
    if coalesce(p_base, 0) <> 0 then
      return jsonb_build_object('ok', false, 'v', 0, 'data', null);
    end if;
    insert into public.donnees_chiffrees (user_id, coll, version, data) values (uid, p_coll, 1, p_data)
      on conflict (user_id, coll) do nothing;
    if not found then
      select version, data into cur from public.donnees_chiffrees where user_id = uid and coll = p_coll;
      return jsonb_build_object('ok', false, 'v', cur.version, 'data', cur.data);
    end if;
    return jsonb_build_object('ok', true, 'v', 1);
  end if;
  if cur.version <> coalesce(p_base, 0) then
    return jsonb_build_object('ok', false, 'v', cur.version, 'data', cur.data);
  end if;
  update public.donnees_chiffrees set version = version + 1, data = p_data, maj_le = now()
    where user_id = uid and coll = p_coll;
  return jsonb_build_object('ok', true, 'v', cur.version + 1);
end $$;
revoke execute on function public.ecrire_chiffre(text, int, jsonb) from public, anon;
grant execute on function public.ecrire_chiffre(text, int, jsonb) to authenticated;
