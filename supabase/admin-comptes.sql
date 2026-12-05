-- BagaSchool : gestion des comptes depuis la page Administration (v0.113).
-- Ajoute seulement des fonctions : aucune table ni donnée existante n'est modifiée en lançant ce script.
-- Toutes les fonctions vérifient côté serveur que l'appelante est administratrice (est_admin()).
-- Elles ne lisent jamais les données de classe (table donnees).
-- À lancer une fois dans l'éditeur SQL : https://supabase.com/dashboard/project/rvutzqjozduihiyvkhqr/sql/new
-- Le lien de connexion réutilise la table appairages et la fonction Edge « appairer » (supabase/appairage.sql).

-- Liste des comptes avec ce qu'il faut pour aider une personne : invitation, dernière connexion, appareils connectés, état.
create or replace function public.admin_comptes()
returns table (user_id uuid, email text, invitation text, note text, cree_le timestamptz, vu_le timestamptz, version_app text,
               connexion_le timestamptz, confirme boolean, desactive boolean, sessions int, admin boolean)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.est_admin() then raise exception 'ADMIN_SEULEMENT'; end if;
  return query
    select p.user_id, p.email, p.invitation, coalesce(i.note, ''), p.cree_le, p.vu_le, p.version_app,
           u.last_sign_in_at, u.email_confirmed_at is not null, coalesce(u.banned_until > now(), false),
           (select count(*)::int from auth.sessions s where s.user_id = p.user_id),
           exists (select 1 from public.admins a where a.user_id = p.user_id)
    from public.profils p
    join auth.users u on u.id = p.user_id
    left join public.invitations i on i.code = p.invitation
    order by p.cree_le desc;
end $$;

-- Lien de connexion pour un compte : à usage unique, valable p_heures (1 à 72). Ouvert sur un appareil pas encore
-- connecté (#/lier/d<code>), il le connecte sans mot de passe. Ne change pas le mot de passe de la personne.
create or replace function public.admin_lien_connexion(p_user uuid, p_heures int default 24) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare c text;
begin
  if not public.est_admin() then raise exception 'ADMIN_SEULEMENT'; end if;
  if not exists (select 1 from auth.users where id = p_user and (banned_until is null or banned_until < now())) then
    raise exception 'COMPTE_INTROUVABLE';
  end if;
  delete from public.appairages where expire_le < now() - interval '1 day';
  c := encode(gen_random_bytes(18), 'hex');
  insert into public.appairages (code, user_id, confirmer, expire_le)
    values (c, p_user, false, now() + make_interval(hours => least(72, greatest(1, coalesce(p_heures, 24)))));
  return c;
end $$;

-- Déconnecte tous les appareils d'un compte (ils devront se reconnecter ; rien n'est effacé sur les appareils).
create or replace function public.admin_deconnecter(p_user uuid) returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not public.est_admin() then raise exception 'ADMIN_SEULEMENT'; end if;
  delete from auth.sessions where user_id = p_user;
  get diagnostics n = row_count;
  update public.appairages set expire_le = now() where user_id = p_user and utilise_le is null and expire_le > now();
  return n;
end $$;

-- Désactive (p_oui = true) ou réactive un compte. Désactivé : connexion refusée, appareils déconnectés. Rien n'est supprimé.
create or replace function public.admin_desactiver(p_user uuid, p_oui boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.est_admin() then raise exception 'ADMIN_SEULEMENT'; end if;
  if p_user = auth.uid() then raise exception 'PAS_SOI_MEME'; end if;
  update auth.users set banned_until = case when p_oui then now() + interval '100 years' else null end, updated_at = now()
    where id = p_user;
  if p_oui then
    delete from auth.sessions where user_id = p_user;
    update public.appairages set expire_le = now() where user_id = p_user and utilise_le is null and expire_le > now();
  end if;
end $$;

-- Supprime un compte et tout ce qui lui est rattaché sur le serveur (profil, anciennes copies, partages).
-- Les données restées sur les appareils de la personne ne sont pas touchées. Irréversible.
create or replace function public.admin_supprimer(p_user uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.est_admin() then raise exception 'ADMIN_SEULEMENT'; end if;
  if p_user = auth.uid() then raise exception 'PAS_SOI_MEME'; end if;
  if exists (select 1 from public.admins where user_id = p_user) then raise exception 'PAS_UN_ADMIN'; end if;
  delete from auth.users where id = p_user;
end $$;

-- Invitations : prolonger (jours à partir d'aujourd'hui, ou sans limite si null) et réactiver un code révoqué.
create or replace function public.admin_prolonger_invitation(p_code text, p_jours int) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.est_admin() then raise exception 'ADMIN_SEULEMENT'; end if;
  update public.invitations
    set expire_le = case when p_jours is null then null else now() + make_interval(days => least(365, greatest(1, p_jours))) end,
        revoquee = false
    where code = p_code;
end $$;

revoke execute on function public.admin_comptes(), public.admin_lien_connexion(uuid, int), public.admin_deconnecter(uuid),
  public.admin_desactiver(uuid, boolean), public.admin_supprimer(uuid), public.admin_prolonger_invitation(text, int)
  from public, anon;
grant execute on function public.admin_comptes(), public.admin_lien_connexion(uuid, int), public.admin_deconnecter(uuid),
  public.admin_desactiver(uuid, boolean), public.admin_supprimer(uuid), public.admin_prolonger_invitation(text, int)
  to authenticated;
