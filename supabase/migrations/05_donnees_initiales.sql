-- ============================================================================
-- Migration 5 : Données initiales pour la base de production DDEMP Ouémé
-- ============================================================================
-- Ce fichier doit être appliqué après les migrations 1 à 4 (structure, RLS, fonctions).
-- Il peuple les tables de référence, les circonscriptions, écoles, classes,
-- années d'évaluation, règles de retraite, paramètres et liens publics.

-- ---------------------------------------------------------------------------
-- 5.1. Classes standards (8 classes du cahier des charges)
-- ---------------------------------------------------------------------------
insert into public.classes_standards (id, code, libelle, type_etablissement, ordre) values
  (1, 'CI',  'Cours d Initiation',  'primaire', 1),
  (2, 'CP',  'Cours Préparatoire',   'primaire', 2),
  (3, 'CE1', 'Cours Elémentaire 1',  'primaire', 3),
  (4, 'CE2', 'Cours Elémentaire 2',  'primaire', 4),
  (5, 'CM1', 'Cours Moyen 1',        'primaire', 5),
  (6, 'CM2', 'Cours Moyen 2',        'primaire', 6),
  (7, 'M1',  'Maternelle 1',         'maternelle', 7),
  (8, 'M2',  'Maternelle 2',         'maternelle', 8)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- 5.2. Référentiels (listes de valeurs configurables par le RH)
-- ---------------------------------------------------------------------------
insert into public.referentiels (type, libelle, categorie, ordre) values
  -- Statuts actuels
  ('statut_actuel', 'Permanent', null, 1),
  ('statut_actuel', 'Contractuel', null, 2),
  -- Statuts anciens
  ('statut_ancien', 'Stagiaire', null, 1),
  ('statut_ancien', 'Contractuel', null, 2),
  -- Corps et grades (avec catégorie pour le calcul de la retraite)
  ('corps_grade', 'Instituteur', 'B', 1),
  ('corps_grade', 'Instituteur adjoint', 'C', 2),
  ('corps_grade', 'Professeur des écoles', 'A', 3),
  ('corps_grade', 'Directeur d école', 'A', 4),
  -- Fonctions école
  ('fonction_ecole', 'Enseignant', null, 1),
  ('fonction_ecole', 'Directeur', null, 2),
  -- Fonctions bureau
  ('fonction_bureau', 'CCS', null, 1),
  ('fonction_bureau', 'Secrétaire', null, 2),
  ('fonction_bureau', 'Comptable', null, 3),
  ('fonction_bureau', 'Agent d accueil', null, 4)
on conflict (type, libelle) do nothing;

-- ---------------------------------------------------------------------------
-- 5.3. Années d'évaluation (2022, 2023, 2024 d'après le cahier)
-- ---------------------------------------------------------------------------
insert into public.annees_evaluation (annee, ordre, actif) values
  (2022, 1, true),
  (2023, 2, true),
  (2024, 3, true)
on conflict (annee) do nothing;

-- ---------------------------------------------------------------------------
-- 5.4. Règles de retraite (loi n° 2015-19 du 02/04/2015)
-- ---------------------------------------------------------------------------
insert into public.regles_retraite (categorie, age_limite, reference_legale, actif) values
  ('A', 60, 'loi n° 2015-19 du 02/04/2015, code des pensions', true),
  ('B', 58, 'loi n° 2015-19 du 02/04/2015, code des pensions', true),
  ('C', 55, 'loi n° 2015-19 du 02/04/2015, code des pensions', true),
  ('D', 55, 'loi n° 2015-19 du 02/04/2015, code des pensions', true)
on conflict (categorie) do nothing;

-- ---------------------------------------------------------------------------
-- 5.5. Paramètres de l'application
-- ---------------------------------------------------------------------------
insert into public.parametres (cle, valeur, description) values
  ('annee_scolaire', '2026-2027', 'Année scolaire en cours'),
  ('version_application', '1.0.0', 'Version de la plateforme de gestion du personnel')
on conflict (cle) do nothing;

-- ---------------------------------------------------------------------------
-- 5.6. Circonscriptions de l'Ouémé
-- ---------------------------------------------------------------------------
insert into public.circonscriptions (id, nom, actif) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'Circonscription 1 (Ouémé)', true),
  ('aaaaaaaa-0000-0000-0000-000000000002', 'Circonscription 2 (Ouémé)', true)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- 5.7. Écoles
-- ---------------------------------------------------------------------------
insert into public.ecoles (id, nom, type_etablissement, circonscription_id, actif) values
  ('bbbbbbbb-0000-0000-0000-000000000001', 'École primaire Centre A', 'primaire', 'aaaaaaaa-0000-0000-0000-000000000001', true),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'École maternelle B', 'maternelle', 'aaaaaaaa-0000-0000-0000-000000000001', true),
  ('bbbbbbbb-0000-0000-0000-000000000003', 'École primaire C', 'primaire', 'aaaaaaaa-0000-0000-0000-000000000002', true)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- 5.8. Classes ouvertes dans chaque école
-- ---------------------------------------------------------------------------
insert into public.ecole_classes (id, ecole_id, classe_standard_id) values
  ('cccccccc-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000001', 1),
  ('cccccccc-0000-0000-0000-000000000002', 'bbbbbbbb-0000-0000-0000-000000000001', 2),
  ('cccccccc-0000-0000-0000-000000000003', 'bbbbbbbb-0000-0000-0000-000000000001', 3),
  ('cccccccc-0000-0000-0000-000000000004', 'bbbbbbbb-0000-0000-0000-000000000001', 4),
  ('cccccccc-0000-0000-0000-000000000005', 'bbbbbbbb-0000-0000-0000-000000000001', 5),
  ('cccccccc-0000-0000-0000-000000000006', 'bbbbbbbb-0000-0000-0000-000000000001', 6),
  ('dddddddd-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000002', 7),
  ('dddddddd-0000-0000-0000-000000000002', 'bbbbbbbb-0000-0000-0000-000000000002', 8),
  ('eeeeeeee-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000003', 1),
  ('eeeeeeee-0000-0000-0000-000000000002', 'bbbbbbbb-0000-0000-0000-000000000003', 2),
  ('eeeeeeee-0000-0000-0000-000000000003', 'bbbbbbbb-0000-0000-0000-000000000003', 3)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- 5.9. Comptes utilisateurs (IDs doivent correspondre à auth.users)
-- ---------------------------------------------------------------------------
insert into public.utilisateurs (id, role, nom_affichage, email, circonscription_id, ecole_id, actif) values
  ('11111111-1111-1111-1111-111111111111', 'rh', 'Agent RH DDEMP', 'rh@ddemp.bj', null, null, true),
  ('22222222-2222-2222-2222-222222222222', 'ccs', 'CCS Circonscription 1', 'ccs1@ddemp.bj', 'aaaaaaaa-0000-0000-0000-000000000001', null, false),
  ('33333333-3333-3333-3333-333333333333', 'ccs', 'CCS Circonscription 2', 'ccs2@ddemp.bj', 'aaaaaaaa-0000-0000-0000-000000000002', null, false),
  ('44444444-4444-4444-4444-444444444444', 'directeur', 'Directeur École A', 'dir1@ddemp.bj', null, 'bbbbbbbb-0000-0000-0000-000000000001', false)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- 5.10. Liens publics d'inscription (jetons à régénérer via l'Edge Function regenerer-lien)
-- ---------------------------------------------------------------------------
insert into public.liens_publics (type_inscription, jeton_hash, actif, modifie_le) values
  ('enseignant', '', true, now()),
  ('directeur', '', true, now()),
  ('bureau_cs', '', true, now())
on conflict (type_inscription) do nothing;

-- ---------------------------------------------------------------------------
-- Fin de la migration 5
-- ---------------------------------------------------------------------------