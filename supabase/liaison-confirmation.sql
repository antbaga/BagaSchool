-- BagaSchool : liaison par QR code avec confirmation (audit sécurité du 2026-12-03).
-- Avant : le QR affiché par un appareil connecté donnait le compte à qui le scannait pendant 3 minutes, sans rien demander.
-- Après : l'appareil qui scanne se signale, et l'appareil qui a affiché le code doit appuyer sur « Autoriser ».
-- Compatible dans les deux sens : les anciennes versions de l'app appellent creer_appairage() sans paramètre
-- et gardent l'ancien comportement ; la fonction Edge « appairer » doit être redéployée avec ce fichier.
-- À lancer une fois dans l'éditeur SQL : https://supabase.com/dashboard/project/rvutzqjozduihiyvkhqr/sql/new

alter table public.appairages add column if not exists confirmer boolean not null default false;
alter table public.appairages add column if not exists demandeur text check (demandeur is null or length(demandeur) between 16 and 64);
alter table public.appairages add column if not exists appareil text check (appareil is null or length(appareil) <= 80);
alter table public.appairages add column if not exists demande_le timestamptz;
alter table public.appairages add column if not exists approuve_le timestamptz;
-- La fonction Edge note la demande (demandeur, appareil, demande_le) avec la clé de service.
grant select, update on public.appairages to service_role;

drop function if exists public.creer_appairage();
create or replace function public.creer_appairage(p_confirmer boolean default false) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare c text;
begin
  if auth.uid() is null then raise exception 'NON_CONNECTE'; end if;
  delete from public.appairages where expire_le < now() - interval '1 day';
  c := encode(gen_random_bytes(18), 'hex');
  insert into public.appairages (code, user_id, confirmer) values (c, auth.uid(), coalesce(p_confirmer, false));
  return c;
end $$;

-- L'appareil qui a affiché le code suit son état : une demande en attente, ou le code utilisé.
create or replace function public.etat_appairage(p_code text) returns jsonb
language sql security definer set search_path = public as $$
  select coalesce((select jsonb_build_object(
      'utilise', utilise_le is not null,
      'demande', demande_le is not null and approuve_le is null and expire_le > now(),
      'appareil', appareil,
      'expire', expire_le <= now())
    from public.appairages where code = p_code and user_id = auth.uid()), jsonb_build_object('inconnu', true));
$$;

-- Réponse à la demande : true autorise, false refuse (le code ne pourra plus servir).
create or replace function public.repondre_appairage(p_code text, p_ok boolean) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'NON_CONNECTE'; end if;
  if p_ok then
    update public.appairages set approuve_le = now()
      where code = p_code and user_id = auth.uid() and demande_le is not null and utilise_le is null and expire_le > now();
  else
    update public.appairages set expire_le = now()
      where code = p_code and user_id = auth.uid() and utilise_le is null;
  end if;
  return found;
end $$;

revoke execute on function public.creer_appairage(boolean), public.etat_appairage(text), public.repondre_appairage(text, boolean) from public, anon;
grant execute on function public.creer_appairage(boolean), public.etat_appairage(text), public.repondre_appairage(text, boolean) to authenticated;
