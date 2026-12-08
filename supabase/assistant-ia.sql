-- BagaSchool : assistant IA (v0.167). À coller une fois dans l'éditeur SQL de Supabase.
-- Ajoute deux tables, sans toucher aux données existantes :
--  - ia_credits : crédits du mois par compte (remis à zéro au changement de mois par la fonction « assistant ») ;
--  - ia_journal : une ligne par demande (tokens et crédits seulement, jamais le texte), pour mesurer le coût réel.
-- Seule la fonction « assistant » (clé service) écrit dans ces tables. Une prof peut lire ses propres lignes.

create table if not exists public.ia_credits (
  user_id uuid primary key references auth.users(id) on delete cascade,
  mois text not null default to_char(now(), 'YYYY-MM'),
  utilises integer not null default 0,
  quota integer not null default 300,
  maj_le timestamptz not null default now()
);

create table if not exists public.ia_journal (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  cree_le timestamptz not null default now(),
  modele text not null,
  tokens_entree integer not null default 0,
  tokens_sortie integer not null default 0,
  credits integer not null default 0,
  outils text[] not null default '{}'
);
create index if not exists ia_journal_user_cree on public.ia_journal (user_id, cree_le desc);

alter table public.ia_credits enable row level security;
alter table public.ia_journal enable row level security;

drop policy if exists ia_credits_lire on public.ia_credits;
create policy ia_credits_lire on public.ia_credits for select using (user_id = auth.uid() or public.est_admin());
drop policy if exists ia_journal_lire on public.ia_journal;
create policy ia_journal_lire on public.ia_journal for select using (user_id = auth.uid() or public.est_admin());

-- Aucune écriture depuis l'app : pas de policy insert/update/delete (la clé service passe outre la RLS).
revoke insert, update, delete on public.ia_credits from anon, authenticated;
revoke insert, update, delete on public.ia_journal from anon, authenticated;

-- v0.169 : sur ce projet, les nouvelles tables ne donnent aucun droit à la clé service par défaut.
-- Sans ces lignes, la fonction « assistant » ne peut lire ni admins ni les crédits (erreur 403 / 503).
grant select on public.admins to service_role;
grant select, insert, update on public.ia_credits to service_role;
grant select, insert on public.ia_journal to service_role;
