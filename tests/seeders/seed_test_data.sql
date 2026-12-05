-- ============================================================================
-- Données de test pour PGlite (tests/schema/test_schema.js)
-- Ce fichier est chargé par tests/seeders/seed_test_data.js
-- ============================================================================

-- Comptes auth (simulation Supabase Auth)
insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'rh@ddemp.bj'),
  ('22222222-2222-2222-2222-222222222222', 'ccs1@ddemp.bj'),
  ('33333333-3333-3333-3333-333333333333', 'ccs2@ddemp.bj'),
  ('44444444-4444-4444-4444-444444444444', 'dir1@ddemp.bj');

-- Référentiels
insert into public.referentiels (type, libelle, categorie, ordre) values
  ('statut_actuel', 'Permanent', null, 1),
  ('statut_actuel', 'Contractuel', null, 2),
  ('statut_ancien', 'Stagiaire', null, 1),
  ('statut_ancien', 'Contractuel', null, 2),
  ('corps_grade', 'Instituteur', 'B', 1),
  ('corps_grade', 'Instituteur adjoint', 'C', 2),
  ('fonction_ecole', 'Enseignant', null, 1),
  ('fonction_ecole', 'Directeur', null, 2),
  ('fonction_bureau', 'CCS', null, 1),
  ('fonction_bureau', 'Secrétaire', null, 2);

-- Circonscriptions
insert into public.circonscriptions (id, nom, actif) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'Circonscription 1', true),
  ('aaaaaaaa-0000-0000-0000-000000000002', 'Circonscription 2', true);

-- Écoles
insert into public.ecoles (id, nom, type_etablissement, circonscription_id, actif) values
  ('bbbbbbbb-0000-0000-0000-000000000001', 'École primaire A', 'primaire', 'aaaaaaaa-0000-0000-0000-000000000001', true),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'École maternelle B', 'maternelle', 'aaaaaaaa-0000-0000-0000-000000000002', true);

-- Classes ouvertes (école A : CI, CP ; école B : M1)
insert into public.ecole_classes (id, ecole_id, classe_standard_id)
  select ('cccccccc-0000-0000-0000-00000000000' || cs.ordre)::uuid, 'bbbbbbbb-0000-0000-0000-000000000001', cs.id
  from public.classes_standards cs where cs.code in ('CI', 'CP');
insert into public.ecole_classes (id, ecole_id, classe_standard_id)
  select ('dddddddd-0000-0000-0000-00000000000' || cs.ordre)::uuid, 'bbbbbbbb-0000-0000-0000-000000000002', cs.id
  from public.classes_standards cs where cs.code = 'M1';

-- Utilisateurs (comptes inactifs par défaut, activés par decider_inscription)
insert into public.utilisateurs (id, role, nom_affichage, email, actif) values
  ('11111111-1111-1111-1111-111111111111', 'rh', 'Agent RH', 'rh@ddemp.bj', true);

-- Liens publics (jetons vides, à remplir via regenerer-lien pour les tests réels)
insert into public.liens_publics (type_inscription, jeton_hash, actif, modifie_le) values
  ('enseignant', '', true, now()),
  ('directeur', '', true, now()),
  ('bureau_cs', '', true, now());