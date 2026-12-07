-- BagaSchool v0.153 : liens d'invitation créés par les profs + messagerie entre chaque prof et l'administratrice.
-- À lancer une fois dans l'éditeur SQL : https://supabase.com/dashboard/project/rvutzqjozduihiyvkhqr/sql/new
-- Peut être relancé sans risque. Ne supprime ni ne modifie aucune donnée existante :
--  - ajoute une colonne « cree_par » aux invitations (vide pour les codes déjà créés) ;
--  - crée les tables messages et conversations, et leurs fonctions ;
--  - COPIE les anciens avis liés à un compte dans la messagerie (la table avis reste telle quelle).
-- Les messages ne sont pas des données d'élèves ; l'app demande de ne pas y écrire de nom d'élève.
-- Mails : la fonction Edge « messagerie » prévient l'administratrice (et la prof quand on lui répond).

create extension if not exists pgcrypto with schema extensions;

-- ======================= invitations créées par une prof =======================
alter table public.invitations add column if not exists cree_par uuid references auth.users (id) on delete set null;
create index if not exists invitations_cree_par on public.invitations (cree_par);

-- Un lien = un compte, valable 30 jours. Limites (sauf administratrice) : 5 liens en attente, 20 au total par compte.
create or replace function public.creer_mon_invitation(p_note text default '') returns public.invitations
language plpgsql security definer set search_path = public, extensions as $$
declare c text; r public.invitations; adm boolean := public.est_admin();
begin
  if auth.uid() is null then raise exception 'NON_CONNECTE'; end if;
  if not adm then
    if (select count(*) from public.invitations where cree_par = auth.uid() and not revoquee
        and utilisations < max_utilisations and (expire_le is null or expire_le > now())) >= 5 then
      raise exception 'TROP_D_INVITATIONS';
    end if;
    if (select count(*) from public.invitations where cree_par = auth.uid()) >= 20 then raise exception 'LIMITE_INVITATIONS'; end if;
  end if;
  c := 'BAGA-' || (select string_agg(substr('23456789ABCDEFGHJKLMNPQRSTUVWXYZ', 1 + (get_byte(b, k) % 32), 1), '')
                   from (select gen_random_bytes(8) as b) x, generate_series(0, 7) k);
  insert into public.invitations (code, note, max_utilisations, expire_le, cree_par)
    values (c, left(trim(coalesce(p_note, '')), 80), 1, now() + interval '30 days', auth.uid())
    returning * into r;
  return r;
end $$;

-- Les liens créés par la prof connectée (on ne montre pas qui a créé son compte avec, seulement si le lien a servi).
create or replace function public.mes_invitations()
returns table (code text, note text, cree_le timestamptz, expire_le timestamptz, utilise boolean, revoquee boolean)
language sql stable security definer set search_path = public as $$
  select i.code, i.note, i.cree_le, i.expire_le, i.utilisations >= i.max_utilisations, i.revoquee
  from public.invitations i where i.cree_par = auth.uid() order by i.cree_le desc;
$$;

create or replace function public.annuler_mon_invitation(p_code text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'NON_CONNECTE'; end if;
  update public.invitations set revoquee = true where code = p_code and cree_par = auth.uid();
end $$;

-- ======================= messagerie =======================
-- Une conversation par prof (user_id). de_admin : message écrit par l'administratrice.
create table if not exists public.messages (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  de_admin boolean not null default false,
  auteur uuid references auth.users (id) on delete set null,
  texte text not null check (length(texte) between 1 and 5000),
  page text check (length(page) < 200),
  version_app text check (length(version_app) < 40),
  appareil text check (length(appareil) < 400),
  avis_id bigint unique,          -- ancien avis copié ici (rien sinon)
  notifie_le timestamptz,         -- mail envoyé (fonction Edge « messagerie »)
  cree_le timestamptz not null default now()
);
create index if not exists messages_conv on public.messages (user_id, cree_le);

-- État de chaque conversation : lu par la prof, lu par l'administratrice, traitée.
-- « À traiter » = un message de la prof plus récent que traitee_le.
create table if not exists public.conversations (
  user_id uuid primary key references auth.users (id) on delete cascade,
  lu_prof_le timestamptz,
  lu_admin_le timestamptz,
  traitee_le timestamptz
);

alter table public.messages enable row level security;
alter table public.conversations enable row level security;
drop policy if exists "messages : les siens ou admin" on public.messages;
create policy "messages : les siens ou admin" on public.messages for select to authenticated
  using (user_id = auth.uid() or public.est_admin());
drop policy if exists "conversations : la sienne ou admin" on public.conversations;
create policy "conversations : la sienne ou admin" on public.conversations for select to authenticated
  using (user_id = auth.uid() or public.est_admin());
-- Lecture seule par l'API : on écrit uniquement par les fonctions ci-dessous.
revoke all on public.messages, public.conversations from anon, authenticated;
grant select (id, user_id, de_admin, texte, page, version_app, appareil, cree_le) on public.messages to authenticated;
grant select on public.conversations to authenticated;
-- La fonction Edge lit le message et marque l'envoi du mail.
grant select, update (notifie_le) on public.messages to service_role;
grant select on public.profils to service_role;

-- La prof écrit (au plus 20 messages par heure).
create or replace function public.envoyer_message(p_texte text, p_page text default null, p_version text default null, p_appareil text default null)
returns bigint
language plpgsql security definer set search_path = public as $$
declare v_id bigint; t text := trim(coalesce(p_texte, ''));
begin
  if auth.uid() is null then raise exception 'NON_CONNECTE'; end if;
  if t = '' then raise exception 'MESSAGE_VIDE'; end if;
  if (select count(*) from public.messages where auteur = auth.uid() and cree_le > now() - interval '1 hour') >= 20 then
    raise exception 'TROP_DE_MESSAGES';
  end if;
  insert into public.messages (user_id, de_admin, auteur, texte, page, version_app, appareil)
    values (auth.uid(), false, auth.uid(), left(t, 5000), left(p_page, 190), left(p_version, 39), left(p_appareil, 390))
    returning id into v_id;
  insert into public.conversations (user_id, lu_prof_le) values (auth.uid(), now())
    on conflict (user_id) do update set lu_prof_le = now();
  return v_id;
end $$;

-- La prof a lu les réponses.
create or replace function public.messages_lus() returns void
language sql security definer set search_path = public as $$
  insert into public.conversations (user_id, lu_prof_le) select auth.uid(), now() where auth.uid() is not null
    on conflict (user_id) do update set lu_prof_le = now();
$$;

-- Nombre de messages non lus : réponses pour une prof ; messages de profs pour l'administratrice.
create or replace function public.messages_non_lus() returns int
language sql stable security definer set search_path = public as $$
  select case when public.est_admin() then
    (select count(*)::int from public.messages m left join public.conversations c on c.user_id = m.user_id
      where not m.de_admin and m.cree_le > coalesce(c.lu_admin_le, '-infinity'))
  else
    (select count(*)::int from public.messages m left join public.conversations c on c.user_id = m.user_id
      where m.user_id = auth.uid() and m.de_admin and m.cree_le > coalesce(c.lu_prof_le, '-infinity'))
  end;
$$;

-- Administratrice : liste des conversations, la plus récente d'abord.
create or replace function public.admin_conversations()
returns table (user_id uuid, email text, dernier text, dernier_le timestamptz, dernier_de_admin boolean,
               nb int, non_lus int, a_traiter boolean, traitee_le timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.est_admin() then raise exception 'ADMIN_SEULEMENT'; end if;
  return query
    select m.user_id, coalesce(p.email, ''), d.texte, d.cree_le, d.de_admin,
           count(*)::int,
           (count(*) filter (where not m.de_admin and m.cree_le > coalesce(c.lu_admin_le, '-infinity')))::int,
           coalesce(max(m.cree_le) filter (where not m.de_admin) > coalesce(c.traitee_le, '-infinity'), false),
           c.traitee_le
    from public.messages m
    left join public.profils p on p.user_id = m.user_id
    left join public.conversations c on c.user_id = m.user_id
    cross join lateral (select x.texte, x.cree_le, x.de_admin from public.messages x
                        where x.user_id = m.user_id order by x.cree_le desc, x.id desc limit 1) d
    group by m.user_id, p.email, d.texte, d.cree_le, d.de_admin, c.lu_admin_le, c.traitee_le
    order by d.cree_le desc;
end $$;

-- Administratrice : répondre (la conversation passe en « traitée »).
create or replace function public.admin_repondre(p_user uuid, p_texte text) returns bigint
language plpgsql security definer set search_path = public as $$
declare v_id bigint; t text := trim(coalesce(p_texte, ''));
begin
  if not public.est_admin() then raise exception 'ADMIN_SEULEMENT'; end if;
  if t = '' then raise exception 'MESSAGE_VIDE'; end if;
  if not exists (select 1 from auth.users where id = p_user) then raise exception 'COMPTE_INTROUVABLE'; end if;
  insert into public.messages (user_id, de_admin, auteur, texte) values (p_user, true, auth.uid(), left(t, 5000))
    returning id into v_id;
  insert into public.conversations (user_id, lu_admin_le, traitee_le) values (p_user, now(), now())
    on conflict (user_id) do update set lu_admin_le = now(), traitee_le = now();
  return v_id;
end $$;

-- Administratrice : conversation lue, ou marquée traitée / à traiter.
create or replace function public.admin_conversation_lue(p_user uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.est_admin() then raise exception 'ADMIN_SEULEMENT'; end if;
  insert into public.conversations (user_id, lu_admin_le) values (p_user, now())
    on conflict (user_id) do update set lu_admin_le = now();
end $$;

create or replace function public.admin_conversation_traitee(p_user uuid, p_oui boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.est_admin() then raise exception 'ADMIN_SEULEMENT'; end if;
  insert into public.conversations (user_id, traitee_le) values (p_user, case when p_oui then now() end)
    on conflict (user_id) do update set traitee_le = case when p_oui then now() end;
end $$;

-- ======================= anciens avis =======================
-- Copie (sans rien effacer) des avis envoyés avec un compte. Les avis anonymes restent visibles dans Administration.
insert into public.messages (user_id, de_admin, auteur, texte, page, version_app, appareil, avis_id, notifie_le, cree_le)
select a.user_id, false, a.user_id, a.message, a.page, a.version_app, a.appareil, a.id, a.cree_le, a.cree_le
from public.avis a
where a.user_id is not null and exists (select 1 from auth.users u where u.id = a.user_id)
on conflict (avis_id) do nothing;

insert into public.conversations (user_id, lu_admin_le, traitee_le)
select a.user_id, now(), case when bool_and(a.traite) then now() end
from public.avis a
where a.user_id is not null and exists (select 1 from auth.users u where u.id = a.user_id)
group by a.user_id
on conflict (user_id) do nothing;

-- Un avis envoyé avec un compte par une ancienne version de l'app arrive aussi dans la messagerie.
create or replace function public.avis_vers_messagerie() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.user_id is not null then
    insert into public.messages (user_id, de_admin, auteur, texte, page, version_app, appareil, avis_id, cree_le)
      values (new.user_id, false, new.user_id, new.message, new.page, new.version_app, new.appareil, new.id, new.cree_le)
      on conflict (avis_id) do nothing;
  end if;
  return new;
end $$;
drop trigger if exists bagaschool_avis_messagerie on public.avis;
create trigger bagaschool_avis_messagerie after insert on public.avis
  for each row execute function public.avis_vers_messagerie();

-- ======================= droits d'exécution =======================
revoke execute on function public.creer_mon_invitation(text), public.mes_invitations(), public.annuler_mon_invitation(text),
  public.envoyer_message(text, text, text, text), public.messages_lus(), public.messages_non_lus(), public.admin_conversations(),
  public.admin_repondre(uuid, text), public.admin_conversation_lue(uuid), public.admin_conversation_traitee(uuid, boolean),
  public.avis_vers_messagerie() from public, anon, authenticated;
grant execute on function public.creer_mon_invitation(text), public.mes_invitations(), public.annuler_mon_invitation(text),
  public.envoyer_message(text, text, text, text), public.messages_lus(), public.messages_non_lus(), public.admin_conversations(),
  public.admin_repondre(uuid, text), public.admin_conversation_lue(uuid), public.admin_conversation_traitee(uuid, boolean)
  to authenticated;

select 'Messagerie et invitations prêtes' as resultat,
  (select count(*) from public.messages where avis_id is not null) as anciens_avis_copies;
