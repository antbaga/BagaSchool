-- BagaSchool : nettoyage de sécurité (v0.204, étape 3 de la synchro chiffrée).
-- 1. L'administratrice ne peut plus choisir le mot de passe d'une prof (fonction reinitialiser_mot_de_passe retirée).
--    Mot de passe oublié : l'e-mail de réinitialisation. Le lien de connexion admin reste, mais il ne donne pas la clé
--    de chiffrement : les données de la prof restent illisibles.
-- 2. Anciennes copies en clair (table donnees, synchro v0.51 à v0.65) : supprimées avec l'accord de Kiara (2026-12-09).
--    Plus aucune version de l'app ne les lit depuis la v0.68. La table reste, vide et fermée à tout le monde.
-- À lancer une fois dans l'éditeur SQL : https://supabase.com/dashboard/project/rvutzqjozduihiyvkhqr/sql/new

drop function if exists public.reinitialiser_mot_de_passe(uuid);

delete from public.donnees;
revoke all on public.donnees from anon, authenticated;
revoke execute on function public.ecrire(text, int, jsonb) from public, anon, authenticated;

-- Vérification : doit afficher 0 ligne restante et aucune fonction reinitialiser_mot_de_passe.
select (select count(*) from public.donnees) as lignes_en_clair_restantes,
       (select count(*) from pg_proc where proname = 'reinitialiser_mot_de_passe') as fonction_mot_de_passe;
