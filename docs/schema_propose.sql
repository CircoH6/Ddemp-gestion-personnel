-- =====================================================================
-- Plateforme de gestion du personnel — DDEMP Ouémé
-- Schéma proposé (Phase 1 : conception).
--
-- Ce fichier est une PROPOSITION. Il n'a pas encore été appliqué dans
-- Supabase. Il doit être validé (voir docs/05-points-a-valider.md) avant
-- d'être exécuté.
--
-- Ordre du fichier :
--   1. Utilitaires
--   2. Référentiels et paramètres
--   3. Structure (circonscriptions, écoles, classes)
--   4. Comptes utilisateurs
--   5. Inscriptions (soumissions publiques) et effectifs officiels
--   6. Décisions et journal des actions
--   7. Calculs automatiques et vue des effectifs
--   8. Règles d'accès (Row Level Security)
--   9. Fonctions serveur (validation, suppression, classes)
--  10. Données initiales
--  11. Droits
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Utilitaires
-- ---------------------------------------------------------------------
-- (gen_random_uuid() fait partie de PostgreSQL : aucune extension n'est nécessaire.)

-- Normalise un texte libre : majuscules, espaces réduits.
create or replace function public.normaliser_texte(v text)
returns text
language sql
immutable
parallel safe
as $$
  select upper(regexp_replace(trim(coalesce(v, '')), '\s+', ' ', 'g'));
$$;

-- Normalise un matricule : majuscules, sans espaces, tirets ni points.
create or replace function public.normaliser_matricule(v text)
returns text
language sql
immutable
parallel safe
as $$
  select upper(regexp_replace(coalesce(v, ''), '[^A-Za-z0-9]', '', 'g'));
$$;

-- ---------------------------------------------------------------------
-- 2. Référentiels et paramètres
-- ---------------------------------------------------------------------

-- Listes de valeurs configurables par le RH.
-- Types : statut_actuel, statut_ancien, corps_grade, fonction_bureau, fonction_ecole.
-- Pour corps_grade, la colonne categorie (A, B, C, D) sert au calcul de la date de retraite.
create table public.referentiels (
  id smallint generated always as identity primary key,
  type text not null check (type in ('statut_actuel', 'statut_ancien', 'corps_grade', 'fonction_bureau', 'fonction_ecole')),
  libelle text not null check (char_length(trim(libelle)) >= 2),
  categorie text check (categorie is null or categorie in ('A', 'B', 'C', 'D')),
  ordre smallint not null default 0,
  actif boolean not null default true,
  unique (type, libelle)
);

-- Années pour lesquelles une note d'évaluation est demandée (2022, 2023, 2024 dans le cahier).
create table public.annees_evaluation (
  annee smallint primary key check (annee between 2000 and 2100),
  ordre smallint not null,
  actif boolean not null default true
);

-- Règle de retraite : âge limite par catégorie administrative.
-- Valeurs confirmées par la DDEMP (loi n° 2015-19 : A=60, B=58, C=55, D=55)
-- et saisies dans le projet Supabase `ddemp-oueme` (voir docs/05-points-a-valider.md, point A1).
create table public.regles_retraite (
  categorie text primary key check (categorie in ('A', 'B', 'C', 'D')),
  age_limite smallint not null check (age_limite between 50 and 70),
  reference_legale text not null,
  actif boolean not null default true
);

create table public.parametres (
  cle text primary key,
  valeur text not null,
  description text
);

-- Les trois liens d'inscription publics. Le jeton n'est jamais stocké en clair :
-- seul son condensat (SHA-256) est conservé. Le lien transmis contient le jeton.
create table public.liens_publics (
  type_inscription text primary key check (type_inscription in ('bureau_cs', 'directeur', 'enseignant')),
  jeton_hash text not null,
  actif boolean not null default true,
  modifie_le timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 3. Structure : circonscriptions, écoles, classes
-- ---------------------------------------------------------------------
create table public.circonscriptions (
  id uuid primary key default gen_random_uuid(),
  nom text not null check (char_length(trim(nom)) >= 2),
  nom_normalise text generated always as (public.normaliser_texte(nom)) stored,
  actif boolean not null default true,
  cree_le timestamptz not null default now()
);

create unique index idx_circonscriptions_nom_unique on public.circonscriptions (nom_normalise);

-- Les huit classes standards du cahier des charges.
create table public.classes_standards (
  id smallint generated always as identity primary key,
  code text not null unique,
  libelle text not null,
  type_etablissement text not null check (type_etablissement in ('maternelle', 'primaire')),
  ordre smallint not null
);

create table public.ecoles (
  id uuid primary key default gen_random_uuid(),
  nom text not null check (char_length(trim(nom)) >= 2),
  nom_normalise text generated always as (public.normaliser_texte(nom)) stored,
  type_etablissement text not null check (type_etablissement in ('maternelle', 'primaire')),
  circonscription_id uuid not null references public.circonscriptions (id) on delete restrict,
  actif boolean not null default true,
  cree_le timestamptz not null default now()
);

create unique index idx_ecoles_nom_par_circonscription
  on public.ecoles (circonscription_id, nom_normalise);

-- Classes réellement ouvertes dans une école. Aucune classe n'est créée automatiquement.
create table public.ecole_classes (
  id uuid primary key default gen_random_uuid(),
  ecole_id uuid not null references public.ecoles (id) on delete cascade,
  classe_standard_id smallint not null references public.classes_standards (id),
  cree_le timestamptz not null default now(),
  unique (ecole_id, classe_standard_id)
);

-- Le type de la classe doit correspondre au type de l'école.
create or replace function public.verifier_type_classe()
returns trigger
language plpgsql
as $$
declare
  v_type_ecole text;
  v_type_classe text;
begin
  select type_etablissement into v_type_ecole from public.ecoles where id = new.ecole_id;
  select type_etablissement into v_type_classe from public.classes_standards where id = new.classe_standard_id;

  if v_type_ecole is null or v_type_classe is null then
    raise exception 'CLASSE_INVALIDE: l''école ou la classe sélectionnée n''existe pas.';
  end if;

  if v_type_ecole <> v_type_classe then
    raise exception 'CLASSE_INVALIDE: cette classe ne correspond pas au type de cette école.';
  end if;

  return new;
end;
$$;

create trigger trg_ecole_classes_type
  before insert or update on public.ecole_classes
  for each row execute function public.verifier_type_classe();

-- ---------------------------------------------------------------------
-- 4. Comptes utilisateurs
-- ---------------------------------------------------------------------
-- Un compte est distinct d'une fiche de personnel. Le RH, le CCS et le directeur
-- ont un compte ; les enseignants et les agents du bureau n'en ont pas.
create table public.utilisateurs (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null check (role in ('rh', 'ccs', 'directeur')),
  nom_affichage text not null,
  email text,
  personnel_id uuid,
  circonscription_id uuid references public.circonscriptions (id),
  ecole_id uuid references public.ecoles (id),
  actif boolean not null default false,
  cree_le timestamptz not null default now(),
  constraint chk_utilisateurs_perimetre check (
    (role = 'rh' and circonscription_id is null and ecole_id is null)
    or (role = 'ccs' and circonscription_id is not null and ecole_id is null)
    or (role = 'directeur' and ecole_id is not null and circonscription_id is null)
  )
);

-- ---------------------------------------------------------------------
-- 5. Inscriptions (soumissions publiques) et effectifs officiels
-- ---------------------------------------------------------------------

-- Vérifie que les notes d'évaluation ne portent que sur des années autorisées.
create or replace function public.verifier_notes_evaluation(p_notes jsonb)
returns boolean
language plpgsql
stable
as $$
declare
  v_cle text;
begin
  if p_notes is null or jsonb_typeof(p_notes) <> 'object' then
    return false;
  end if;

  for v_cle in select jsonb_object_keys(p_notes) loop
    if not exists (
      select 1 from public.annees_evaluation a
      where a.annee::text = v_cle and a.actif
    ) then
      return false;
    end if;
  end loop;

  return true;
end;
$$;

-- Soumissions reçues par les trois liens publics. Tant qu'une inscription
-- n'est pas confirmée, elle ne se trouve pas dans la table personnel.
create table public.inscriptions (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  type_inscription text not null check (type_inscription in ('bureau_cs', 'directeur', 'enseignant')),
  statut text not null default 'en_attente' check (statut in ('en_attente', 'confirmee', 'rejetee', 'supprimee')),

  -- Identité
  nom_prenoms text not null check (char_length(trim(nom_prenoms)) >= 2),
  matricule text not null,
  matricule_normalise text generated always as (public.normaliser_matricule(matricule)) stored,
  nom_epoux text,
  genre text not null check (genre in ('M', 'F')),
  date_naissance date not null,
  telephone text not null check (telephone ~ '^[0-9+(). -]{8,25}$'),
  email text check (email is null or email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),

  -- Situation professionnelle
  corps_grade text not null,
  statut_actuel text not null,
  statut_ancien text,
  fonction text not null,
  service_occupe text,
  assure_cours boolean,

  -- Dates et ancienneté
  date_premiere_prise_service date not null,
  date_arrivee_poste date not null,
  date_arrivee_departement date not null,
  departements_servis text,
  annee_cap smallint check (annee_cap is null or annee_cap between 1950 and 2100),
  notes_evaluation jsonb not null default '{}'::jsonb check (public.verifier_notes_evaluation(notes_evaluation)),
  observations text,

  -- Affectation
  est_ccs boolean not null default false,
  circonscription_id uuid not null references public.circonscriptions (id) on delete restrict,
  ecole_id uuid references public.ecoles (id) on delete restrict,
  ecole_classe_id uuid references public.ecole_classes (id) on delete restrict,

  -- Compte créé par la personne (CCS, directeur)
  utilisateur_id uuid references public.utilisateurs (id),

  -- Décision
  motif_rejet text,
  decideur_id uuid references public.utilisateurs (id),
  decide_le timestamptz,
  supprime_par uuid references public.utilisateurs (id),
  supprime_le timestamptz,

  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now(),

  constraint chk_inscriptions_ccs check (not est_ccs or type_inscription = 'bureau_cs'),
  constraint chk_inscriptions_affectation check (
    (type_inscription = 'bureau_cs'
      and ecole_id is null and ecole_classe_id is null and assure_cours is null)
    or (type_inscription = 'directeur'
      and ecole_id is not null and assure_cours is not null
      and ((assure_cours and ecole_classe_id is not null) or (not assure_cours and ecole_classe_id is null)))
    or (type_inscription = 'enseignant'
      and ecole_id is not null and ecole_classe_id is not null and assure_cours is null)
  ),
  constraint chk_inscriptions_dates check (
    date_naissance < date_premiere_prise_service
    and date_naissance < date_arrivee_poste
    and date_naissance < date_arrivee_departement
    and date_premiere_prise_service <= date_arrivee_poste
  ),
  constraint chk_inscriptions_motif_rejet check (
    statut <> 'rejetee' or (motif_rejet is not null and char_length(trim(motif_rejet)) >= 5)
  )
);

-- Un même matricule ne peut être soumis qu'une fois en attente.
create unique index idx_inscriptions_matricule_en_attente
  on public.inscriptions (matricule_normalise)
  where statut = 'en_attente';

-- Une seule inscription de CCS en attente par circonscription.
create unique index idx_inscriptions_ccs_en_attente
  on public.inscriptions (circonscription_id)
  where statut = 'en_attente' and est_ccs;

-- Une seule inscription de directeur en attente par école.
create unique index idx_inscriptions_directeur_en_attente
  on public.inscriptions (ecole_id)
  where statut = 'en_attente' and type_inscription = 'directeur';

-- Effectifs officiels. Une ligne est créée uniquement par la validation d'une inscription.
create table public.personnel (
  id uuid primary key default gen_random_uuid(),
  inscription_id uuid not null unique references public.inscriptions (id) on delete restrict,
  type_agent text not null check (type_agent in ('bureau_cs', 'directeur', 'enseignant')),

  -- Identité
  nom_prenoms text not null,
  matricule text not null,
  matricule_normalise text generated always as (public.normaliser_matricule(matricule)) stored,
  nom_epoux text,
  genre text not null check (genre in ('M', 'F')),
  date_naissance date not null,
  telephone text not null,
  email text,

  -- Situation professionnelle
  corps_grade text not null,
  statut_actuel text not null,
  statut_ancien text,
  fonction text not null,
  service_occupe text,
  assure_cours boolean,

  -- Dates et ancienneté
  date_premiere_prise_service date not null,
  date_arrivee_poste date not null,
  date_arrivee_departement date not null,
  departements_servis text,
  annee_cap smallint,
  notes_evaluation jsonb not null default '{}'::jsonb,
  observations text,

  -- Affectation
  est_ccs boolean not null default false,
  circonscription_id uuid not null references public.circonscriptions (id) on delete restrict,
  ecole_id uuid references public.ecoles (id) on delete restrict,
  ecole_classe_id uuid references public.ecole_classes (id) on delete restrict,

  -- Validation
  valide_par uuid not null references public.utilisateurs (id),
  valide_le timestamptz not null default now(),

  -- Suppression par le RH (la fiche sort des effectifs mais la trace est conservée)
  supprime_par uuid references public.utilisateurs (id),
  supprime_le timestamptz,
  supprime_motif text,

  cree_le timestamptz not null default now(),

  constraint chk_personnel_affectation check (
    (type_agent = 'bureau_cs'
      and ecole_id is null and ecole_classe_id is null and assure_cours is null)
    or (type_agent = 'directeur'
      and ecole_id is not null and assure_cours is not null
      and ((assure_cours and ecole_classe_id is not null) or (not assure_cours and ecole_classe_id is null)))
    or (type_agent = 'enseignant'
      and ecole_id is not null and ecole_classe_id is not null and assure_cours is null)
  )
);

create unique index idx_personnel_matricule_unique
  on public.personnel (matricule_normalise)
  where supprime_le is null;

create unique index idx_personnel_directeur_par_ecole
  on public.personnel (ecole_id)
  where type_agent = 'directeur' and supprime_le is null;

create unique index idx_personnel_ccs_par_circonscription
  on public.personnel (circonscription_id)
  where type_agent = 'bureau_cs' and est_ccs and supprime_le is null;

-- L'école choisie doit appartenir à la circonscription choisie, et la classe
-- choisie doit être ouverte dans l'école choisie. Ce déclencheur est commun
-- aux deux tables car les noms de colonnes sont identiques.
create or replace function public.verifier_coherence_affectation()
returns trigger
language plpgsql
as $$
declare
  v_circonscription_ecole uuid;
  v_ecole_classe uuid;
begin
  if new.ecole_id is not null then
    select e.circonscription_id into v_circonscription_ecole
    from public.ecoles e
    where e.id = new.ecole_id and e.actif;

    if v_circonscription_ecole is null then
      raise exception 'ECOLE_INTROUVABLE: cette école n''existe pas ou n''est plus active.';
    end if;

    if v_circonscription_ecole <> new.circonscription_id then
      raise exception 'ECOLE_HORS_CIRCONSCRIPTION: cette école n''appartient pas à la circonscription choisie.';
    end if;
  end if;

  if new.ecole_classe_id is not null then
    select ec.ecole_id into v_ecole_classe
    from public.ecole_classes ec
    where ec.id = new.ecole_classe_id;

    if v_ecole_classe is null or v_ecole_classe <> new.ecole_id then
      raise exception 'CLASSE_HORS_ECOLE: cette classe n''est pas ouverte dans l''école choisie.';
    end if;
  end if;

  return new;
end;
$$;

create trigger trg_inscriptions_affectation
  before insert or update on public.inscriptions
  for each row execute function public.verifier_coherence_affectation();

create trigger trg_personnel_affectation
  before insert or update on public.personnel
  for each row execute function public.verifier_coherence_affectation();

-- Un matricule déjà présent dans les effectifs ne peut pas être soumis à nouveau.
create or replace function public.verifier_matricule_disponible()
returns trigger
language plpgsql
as $$
declare
  v_matricule text;
begin
  -- Dans un déclencheur « before », la colonne générée n'est pas encore calculée :
  -- on normalise donc le matricule saisi.
  v_matricule := public.normaliser_matricule(new.matricule);

  if new.statut = 'en_attente' and exists (
    select 1 from public.personnel p
    where p.matricule_normalise = v_matricule and p.supprime_le is null
  ) then
    raise exception 'MATRICULE_DEJA_ENREGISTRE: ce numéro de matricule est déjà enregistré dans les effectifs.';
  end if;

  return new;
end;
$$;

create trigger trg_inscriptions_matricule
  before insert or update on public.inscriptions
  for each row execute function public.verifier_matricule_disponible();

-- ---------------------------------------------------------------------
-- 6. Décisions et journal des actions
-- ---------------------------------------------------------------------

-- Historique des confirmations et des rejets. Cette table s'enrichit, elle ne se modifie pas.
create table public.decisions (
  id uuid primary key default gen_random_uuid(),
  inscription_id uuid not null references public.inscriptions (id) on delete restrict,
  decideur_id uuid not null references public.utilisateurs (id),
  decision text not null check (decision in ('confirmee', 'rejetee')),
  motif text,
  cree_le timestamptz not null default now(),
  constraint chk_decisions_motif check (
    decision <> 'rejetee' or (motif is not null and char_length(trim(motif)) >= 5)
  )
);

-- Trace de toutes les actions importantes.
create table public.journal_actions (
  id uuid primary key default gen_random_uuid(),
  acteur_type text not null check (acteur_type in ('public', 'utilisateur', 'systeme')),
  acteur_id uuid references public.utilisateurs (id),
  action text not null,
  cible_type text not null,
  cible_id uuid,
  details jsonb not null default '{}'::jsonb,
  cree_le timestamptz not null default now()
);

create index idx_journal_actions_cible on public.journal_actions (cible_type, cible_id);
create index idx_decisions_inscription on public.decisions (inscription_id);

-- ---------------------------------------------------------------------
-- 7. Calculs automatiques et vue des effectifs
-- ---------------------------------------------------------------------

-- Âge : années révolues à la date de référence.
create or replace function public.calculer_age(p_naissance date, p_reference date default current_date)
returns smallint
language sql
stable
as $$
  select extract(year from age(p_reference::timestamp, p_naissance::timestamp))::smallint;
$$;

-- Ancienneté : durée écoulée depuis une date de début, exprimée en années et mois.
create or replace function public.calculer_anciennete(p_debut date, p_reference date default current_date)
returns text
language plpgsql
stable
as $$
declare
  v_interval interval;
  v_ans integer;
  v_mois integer;
begin
  if p_debut is null or p_reference < p_debut then
    return null;
  end if;

  v_interval := age(p_reference::timestamp, p_debut::timestamp);
  v_ans := extract(year from v_interval)::integer;
  v_mois := extract(month from v_interval)::integer;

  if v_ans = 0 then
    return v_mois || ' mois';
  elsif v_mois = 0 then
    return v_ans || ' an' || case when v_ans > 1 then 's' else '' end;
  else
    return v_ans || ' an' || case when v_ans > 1 then 's' else '' end || ' ' || v_mois || ' mois';
  end if;
end;
$$;

-- Date de retraite : date de naissance + âge limite de la catégorie de l'agent.
-- Renvoie NULL si la catégorie est inconnue ou si aucune règle n'est active.
create or replace function public.calculer_date_retraite(p_naissance date, p_categorie text)
returns date
language sql
stable
as $$
  select (p_naissance + make_interval(years => r.age_limite))::date
  from public.regles_retraite r
  where r.categorie = p_categorie and r.actif;
$$;

-- Vue des effectifs avec la catégorie, les libellés et les données calculées.
-- security_invoker : les règles d'accès du lecteur s'appliquent aux tables consultées.
create or replace view public.v_personnel
with (security_invoker = on)
as
select
  p.id,
  p.inscription_id,
  p.type_agent,
  case
    when p.type_agent = 'bureau_cs' then 'bureau_cs'
    when e.type_etablissement = 'maternelle' then 'ecole_maternelle'
    else 'ecole_primaire'
  end as categorie,
  p.nom_prenoms,
  p.matricule,
  p.nom_epoux,
  p.genre,
  p.date_naissance,
  p.telephone,
  p.email,
  p.corps_grade,
  p.statut_actuel,
  p.statut_ancien,
  p.fonction,
  p.service_occupe,
  p.assure_cours,
  p.date_premiere_prise_service,
  p.date_arrivee_poste,
  p.date_arrivee_departement,
  p.departements_servis,
  p.annee_cap,
  p.notes_evaluation,
  p.observations,
  p.est_ccs,
  p.circonscription_id,
  c.nom as circonscription_nom,
  p.ecole_id,
  e.nom as ecole_nom,
  e.type_etablissement as ecole_type,
  p.ecole_classe_id,
  cs.libelle as classe_libelle,
  case
    when p.type_agent = 'bureau_cs' then p.service_occupe
    when p.type_agent = 'directeur' and not p.assure_cours then 'Directeur déchargé de cours'
    else cs.libelle
  end as cours_tenu_service,
  rg.categorie as categorie_administrative,
  public.calculer_age(p.date_naissance) as age,
  public.calculer_anciennete(p.date_premiere_prise_service) as anciennete_generale,
  public.calculer_anciennete(p.date_arrivee_departement) as anciennete_departement,
  public.calculer_anciennete(p.date_arrivee_poste) as anciennete_poste,
  public.calculer_date_retraite(p.date_naissance, rg.categorie) as date_retraite,
  p.valide_par,
  p.valide_le,
  p.supprime_le,
  p.supprime_motif,
  p.cree_le
from public.personnel p
join public.circonscriptions c on c.id = p.circonscription_id
left join public.ecoles e on e.id = p.ecole_id
left join public.ecole_classes ec on ec.id = p.ecole_classe_id
left join public.classes_standards cs on cs.id = ec.classe_standard_id
left join public.referentiels rg
  on rg.type = 'corps_grade' and rg.libelle = p.corps_grade and rg.actif;

-- ---------------------------------------------------------------------
-- 8. Règles d'accès (Row Level Security)
-- ---------------------------------------------------------------------
-- Principe : aucun droit d'écriture direct sur les fiches. Les écritures passent
-- par les fonctions serveur de la section 9, qui vérifient elles-mêmes le périmètre.

create or replace function public.mon_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select u.role from public.utilisateurs u where u.id = auth.uid() and u.actif;
$$;

create or replace function public.ma_circonscription_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select u.circonscription_id from public.utilisateurs u where u.id = auth.uid() and u.actif;
$$;

create or replace function public.mon_ecole_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select u.ecole_id from public.utilisateurs u where u.id = auth.uid() and u.actif;
$$;

create or replace function public.est_rh()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.mon_role() = 'rh', false);
$$;

-- Un effectif officiel est-il visible par l'utilisateur courant ?
-- RH : tout le département. CCS : sa circonscription. Directeur : son école (lui compris).
create or replace function public.personnel_visible(p_circonscription_id uuid, p_ecole_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.utilisateurs u
    where u.id = auth.uid() and u.actif
      and (
        u.role = 'rh'
        or (u.role = 'ccs' and u.circonscription_id = p_circonscription_id)
        or (u.role = 'directeur' and u.ecole_id = p_ecole_id)
      )
  );
$$;

-- Une inscription est-elle visible par l'utilisateur courant ?
-- RH : tout le département. CCS : sa circonscription.
-- Directeur : les enseignants de son école, ainsi que sa propre inscription.
create or replace function public.inscription_visible(
  p_circonscription_id uuid,
  p_ecole_id uuid,
  p_type text,
  p_utilisateur_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.utilisateurs u
    where u.id = auth.uid() and u.actif
      and (
        u.role = 'rh'
        or (u.role = 'ccs' and u.circonscription_id = p_circonscription_id)
        or (u.role = 'directeur' and (
              (u.ecole_id = p_ecole_id and p_type = 'enseignant')
              or p_utilisateur_id = auth.uid()
            ))
      )
  );
$$;

create or replace function public.circonscription_visible(p_circonscription_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.utilisateurs u
    left join public.ecoles e on e.id = u.ecole_id
    where u.id = auth.uid() and u.actif
      and (
        u.role = 'rh'
        or (u.role = 'ccs' and u.circonscription_id = p_circonscription_id)
        or (u.role = 'directeur' and e.circonscription_id = p_circonscription_id)
      )
  );
$$;

create or replace function public.ecole_visible(p_ecole_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.utilisateurs u
    join public.ecoles e on e.id = p_ecole_id
    where u.id = auth.uid() and u.actif
      and (
        u.role = 'rh'
        or (u.role = 'ccs' and e.circonscription_id = u.circonscription_id)
        or (u.role = 'directeur' and e.id = u.ecole_id)
      )
  );
$$;

create or replace function public.decision_visible(p_inscription_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.inscriptions i
    where i.id = p_inscription_id
      and (
        public.inscription_visible(i.circonscription_id, i.ecole_id, i.type_inscription, i.utilisateur_id)
        or i.utilisateur_id = auth.uid()
      )
  );
$$;

alter table public.referentiels enable row level security;
alter table public.annees_evaluation enable row level security;
alter table public.regles_retraite enable row level security;
alter table public.parametres enable row level security;
alter table public.liens_publics enable row level security;
alter table public.circonscriptions enable row level security;
alter table public.classes_standards enable row level security;
alter table public.ecoles enable row level security;
alter table public.ecole_classes enable row level security;
alter table public.utilisateurs enable row level security;
alter table public.inscriptions enable row level security;
alter table public.personnel enable row level security;
alter table public.decisions enable row level security;
alter table public.journal_actions enable row level security;

-- Référentiels : lecture pour tous les comptes, gestion par le RH.
create policy referentiels_select on public.referentiels
  for select to authenticated using (true);
create policy referentiels_rh on public.referentiels
  for all to authenticated using (public.est_rh()) with check (public.est_rh());

create policy annees_evaluation_select on public.annees_evaluation
  for select to authenticated using (true);
create policy annees_evaluation_rh on public.annees_evaluation
  for all to authenticated using (public.est_rh()) with check (public.est_rh());

create policy regles_retraite_select on public.regles_retraite
  for select to authenticated using (true);
create policy regles_retraite_rh on public.regles_retraite
  for all to authenticated using (public.est_rh()) with check (public.est_rh());

create policy parametres_select on public.parametres
  for select to authenticated using (true);
create policy parametres_rh on public.parametres
  for all to authenticated using (public.est_rh()) with check (public.est_rh());

-- Les liens publics ne sont pas lisibles directement : ils sont gérés par une fonction serveur.
create policy liens_publics_rh on public.liens_publics
  for all to authenticated using (public.est_rh()) with check (public.est_rh());

create policy classes_standards_select on public.classes_standards
  for select to authenticated using (true);

create policy circonscriptions_select on public.circonscriptions
  for select to authenticated using (public.circonscription_visible(id));

create policy ecoles_select on public.ecoles
  for select to authenticated using (public.ecole_visible(id));

create policy ecole_classes_select on public.ecole_classes
  for select to authenticated using (public.ecole_visible(ecole_id));

-- Comptes : chacun voit le sien, le RH voit tout.
create policy utilisateurs_select on public.utilisateurs
  for select to authenticated using (id = auth.uid() or public.est_rh());

-- Inscriptions : lecture selon le périmètre. La personne voit aussi la sienne,
-- même si son compte n'est pas encore actif (pour suivre l'avancement de sa fiche).
create policy inscriptions_select on public.inscriptions
  for select to authenticated
  using (
    public.inscription_visible(circonscription_id, ecole_id, type_inscription, utilisateur_id)
    or utilisateur_id = auth.uid()
  );

-- Effectifs officiels : lecture selon le périmètre. Le RH voit aussi les fiches supprimées (archives).
create policy personnel_select on public.personnel
  for select to authenticated
  using (
    public.est_rh()
    or (public.personnel_visible(circonscription_id, ecole_id) and supprime_le is null)
  );

create policy decisions_select on public.decisions
  for select to authenticated using (public.decision_visible(inscription_id));

create policy journal_actions_select on public.journal_actions
  for select to authenticated using (public.est_rh());

-- ---------------------------------------------------------------------
-- 9. Fonctions serveur
-- ---------------------------------------------------------------------

-- Confirmer ou rejeter une inscription.
-- Renvoie l'identifiant de la fiche officielle créée, ou NULL en cas de rejet.
create or replace function public.decider_inscription(
  p_inscription_id uuid,
  p_decision text,
  p_motif text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text;
  v_inscription public.inscriptions%rowtype;
  v_personnel_id uuid;
begin
  v_role := public.mon_role();
  if v_role is null then
    raise exception 'NON_AUTORISE: votre compte n''est pas actif.';
  end if;

  if p_decision not in ('confirmee', 'rejetee') then
    raise exception 'DECISION_INVALIDE: la décision doit être « confirmee » ou « rejetee ».';
  end if;

  select * into v_inscription
  from public.inscriptions
  where id = p_inscription_id
  for update;

  if not found then
    raise exception 'INSCRIPTION_INTROUVABLE: cette inscription n''existe pas.';
  end if;

  if v_inscription.statut <> 'en_attente' then
    raise exception 'INSCRIPTION_DEJA_TRAITEE: cette inscription a déjà été traitée.';
  end if;

  -- Périmètre de l'utilisateur
  if v_role = 'directeur' then
    if v_inscription.type_inscription <> 'enseignant'
       or v_inscription.ecole_id is distinct from public.mon_ecole_id() then
      raise exception 'HORS_PERIMETRE: vous ne pouvez traiter que les inscriptions des enseignants de votre école.';
    end if;
  elsif v_role = 'ccs' then
    if v_inscription.est_ccs
       or v_inscription.type_inscription = 'enseignant'
       or v_inscription.circonscription_id is distinct from public.ma_circonscription_id() then
      raise exception 'HORS_PERIMETRE: vous ne pouvez traiter que les inscriptions des directeurs et des agents du bureau de votre circonscription.';
    end if;
  elsif v_role = 'rh' then
    if not v_inscription.est_ccs then
      raise exception 'HORS_PERIMETRE: le RH valide uniquement les inscriptions des CCS.';
    end if;
  else
    raise exception 'NON_AUTORISE: rôle inconnu.';
  end if;

  -- Rejet
  if p_decision = 'rejetee' then
    if p_motif is null or char_length(trim(p_motif)) < 5 then
      raise exception 'MOTIF_REQUIS: veuillez indiquer le motif du rejet.';
    end if;

    update public.inscriptions
    set statut = 'rejetee',
        motif_rejet = trim(p_motif),
        decideur_id = auth.uid(),
        decide_le = now(),
        modifie_le = now()
    where id = p_inscription_id;

    insert into public.decisions (inscription_id, decideur_id, decision, motif)
    values (p_inscription_id, auth.uid(), 'rejetee', trim(p_motif));

    insert into public.journal_actions (acteur_type, acteur_id, action, cible_type, cible_id, details)
    values ('utilisateur', auth.uid(), 'rejet_inscription', 'inscription', p_inscription_id,
            jsonb_build_object('reference', v_inscription.reference, 'motif', trim(p_motif)));

    return null;
  end if;

  -- Confirmation : contrôles de doublon
  if exists (
    select 1 from public.personnel p
    where p.matricule_normalise = v_inscription.matricule_normalise and p.supprime_le is null
  ) then
    raise exception 'MATRICULE_DEJA_ENREGISTRE: ce numéro de matricule est déjà présent dans les effectifs officiels.';
  end if;

  if v_inscription.type_inscription = 'directeur' and exists (
    select 1 from public.personnel p
    where p.ecole_id = v_inscription.ecole_id and p.type_agent = 'directeur' and p.supprime_le is null
  ) then
    raise exception 'DIRECTEUR_DEJA_ENREGISTRE: cette école a déjà un directeur enregistré. Supprimez d''abord la fiche de l''ancien directeur.';
  end if;

  if v_inscription.est_ccs and exists (
    select 1 from public.personnel p
    where p.circonscription_id = v_inscription.circonscription_id and p.est_ccs and p.supprime_le is null
  ) then
    raise exception 'CCS_DEJA_ENREGISTRE: cette circonscription a déjà un CCS enregistré. Supprimez d''abord la fiche de l''ancien CCS.';
  end if;

  -- Confirmation : création de la fiche officielle
  insert into public.personnel (
    inscription_id, type_agent,
    nom_prenoms, matricule, nom_epoux, genre, date_naissance, telephone, email,
    corps_grade, statut_actuel, statut_ancien, fonction, service_occupe, assure_cours,
    date_premiere_prise_service, date_arrivee_poste, date_arrivee_departement,
    departements_servis, annee_cap, notes_evaluation, observations,
    est_ccs, circonscription_id, ecole_id, ecole_classe_id,
    valide_par, valide_le
  )
  values (
    v_inscription.id, v_inscription.type_inscription,
    v_inscription.nom_prenoms, v_inscription.matricule, v_inscription.nom_epoux,
    v_inscription.genre, v_inscription.date_naissance, v_inscription.telephone, v_inscription.email,
    v_inscription.corps_grade, v_inscription.statut_actuel, v_inscription.statut_ancien,
    v_inscription.fonction, v_inscription.service_occupe, v_inscription.assure_cours,
    v_inscription.date_premiere_prise_service, v_inscription.date_arrivee_poste,
    v_inscription.date_arrivee_departement, v_inscription.departements_servis,
    v_inscription.annee_cap, v_inscription.notes_evaluation, v_inscription.observations,
    v_inscription.est_ccs, v_inscription.circonscription_id, v_inscription.ecole_id,
    v_inscription.ecole_classe_id, auth.uid(), now()
  )
  returning id into v_personnel_id;

  update public.inscriptions
  set statut = 'confirmee',
      decideur_id = auth.uid(),
      decide_le = now(),
      modifie_le = now()
  where id = p_inscription_id;

  insert into public.decisions (inscription_id, decideur_id, decision, motif)
  values (p_inscription_id, auth.uid(), 'confirmee', null);

  -- Le compte de la personne (CCS, directeur) devient actif.
  update public.utilisateurs
  set actif = true, personnel_id = v_personnel_id
  where id = v_inscription.utilisateur_id;

  insert into public.journal_actions (acteur_type, acteur_id, action, cible_type, cible_id, details)
  values ('utilisateur', auth.uid(), 'confirmation_inscription', 'inscription', p_inscription_id,
          jsonb_build_object('reference', v_inscription.reference, 'personnel_id', v_personnel_id));

  return v_personnel_id;
end;
$$;

-- Supprimer une fiche officielle (RH uniquement). La fiche sort des effectifs ;
-- la trace est conservée dans les archives et dans le journal.
create or replace function public.supprimer_fiche_personnel(p_personnel_id uuid, p_motif text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_fiche public.personnel%rowtype;
begin
  if not public.est_rh() then
    raise exception 'NON_AUTORISE: seul le RH peut supprimer une fiche.';
  end if;

  if p_motif is null or char_length(trim(p_motif)) < 5 then
    raise exception 'MOTIF_REQUIS: veuillez indiquer le motif de la suppression.';
  end if;

  select * into v_fiche
  from public.personnel
  where id = p_personnel_id and supprime_le is null
  for update;

  if not found then
    raise exception 'FICHE_INTROUVABLE: cette fiche n''existe pas ou a déjà été supprimée.';
  end if;

  update public.personnel
  set supprime_par = auth.uid(), supprime_le = now(), supprime_motif = trim(p_motif)
  where id = p_personnel_id;

  update public.inscriptions
  set statut = 'supprimee', supprime_par = auth.uid(), supprime_le = now(), modifie_le = now()
  where id = v_fiche.inscription_id;

  update public.utilisateurs
  set actif = false, personnel_id = null
  where personnel_id = p_personnel_id;

  insert into public.journal_actions (acteur_type, acteur_id, action, cible_type, cible_id, details)
  values ('utilisateur', auth.uid(), 'suppression_fiche', 'personnel', p_personnel_id,
          jsonb_build_object(
            'matricule', v_fiche.matricule,
            'nom_prenoms', v_fiche.nom_prenoms,
            'motif', trim(p_motif)
          ));
end;
$$;

-- Supprimer une inscription en attente ou rejetée (RH uniquement).
create or replace function public.supprimer_inscription(p_inscription_id uuid, p_motif text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_inscription public.inscriptions%rowtype;
begin
  if not public.est_rh() then
    raise exception 'NON_AUTORISE: seul le RH peut supprimer une inscription.';
  end if;

  if p_motif is null or char_length(trim(p_motif)) < 5 then
    raise exception 'MOTIF_REQUIS: veuillez indiquer le motif de la suppression.';
  end if;

  select * into v_inscription
  from public.inscriptions
  where id = p_inscription_id
  for update;

  if not found then
    raise exception 'INSCRIPTION_INTROUVABLE: cette inscription n''existe pas.';
  end if;

  if v_inscription.statut not in ('en_attente', 'rejetee') then
    raise exception 'STATUT_INVALIDE: une inscription confirmée se supprime depuis sa fiche officielle.';
  end if;

  update public.inscriptions
  set statut = 'supprimee', supprime_par = auth.uid(), supprime_le = now(), modifie_le = now()
  where id = p_inscription_id;

  insert into public.journal_actions (acteur_type, acteur_id, action, cible_type, cible_id, details)
  values ('utilisateur', auth.uid(), 'suppression_inscription', 'inscription', p_inscription_id,
          jsonb_build_object('reference', v_inscription.reference, 'motif', trim(p_motif)));
end;
$$;

-- Mettre à jour les classes fonctionnelles d'une école (directeur de l'école, ou RH).
-- Une classe ne peut pas être retirée si des agents y sont rattachés.
create or replace function public.mettre_a_jour_classes_ecole(p_ecole_id uuid, p_classes smallint[])
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text;
  v_type text;
  v_classe smallint;
begin
  v_role := public.mon_role();
  if v_role is null then
    raise exception 'NON_AUTORISE: votre compte n''est pas actif.';
  end if;

  if v_role = 'directeur' and p_ecole_id is distinct from public.mon_ecole_id() then
    raise exception 'HORS_PERIMETRE: vous ne pouvez modifier que les classes de votre école.';
  end if;

  if v_role = 'ccs' then
    raise exception 'NON_AUTORISE: seul le directeur de l''école peut modifier ses classes.';
  end if;

  select type_etablissement into v_type from public.ecoles where id = p_ecole_id;
  if v_type is null then
    raise exception 'ECOLE_INTROUVABLE: cette école n''existe pas.';
  end if;

  if p_classes is null or array_length(p_classes, 1) is null then
    raise exception 'AUCUNE_CLASSE: une école doit avoir au moins une classe ouverte.';
  end if;

  foreach v_classe in array p_classes loop
    if not exists (
      select 1 from public.classes_standards cs
      where cs.id = v_classe and cs.type_etablissement = v_type
    ) then
      raise exception 'CLASSE_INVALIDE: une des classes choisies ne correspond pas au type de cette école.';
    end if;
  end loop;

  if exists (
    select 1
    from public.ecole_classes ec
    where ec.ecole_id = p_ecole_id
      and not (ec.classe_standard_id = any (p_classes))
      and (
        exists (
          select 1 from public.personnel p
          where p.ecole_classe_id = ec.id and p.supprime_le is null
        )
        or exists (
          select 1 from public.inscriptions i
          where i.ecole_classe_id = ec.id and i.statut = 'en_attente'
        )
      )
  ) then
    raise exception 'CLASSE_UTILISEE: une classe que vous souhaitez retirer est déclarée par des agents. Traitez d''abord les inscriptions concernées.';
  end if;

  delete from public.ecole_classes ec
  where ec.ecole_id = p_ecole_id
    and not (ec.classe_standard_id = any (p_classes));

  insert into public.ecole_classes (ecole_id, classe_standard_id)
  select p_ecole_id, cs.id
  from public.classes_standards cs
  where cs.id = any (p_classes)
    and not exists (
      select 1 from public.ecole_classes ec
      where ec.ecole_id = p_ecole_id and ec.classe_standard_id = cs.id
    );

  insert into public.journal_actions (acteur_type, acteur_id, action, cible_type, cible_id, details)
  values ('utilisateur', auth.uid(), 'modification_classes_ecole', 'ecole', p_ecole_id,
          jsonb_build_object('classes', to_jsonb(p_classes)));
end;
$$;

-- ---------------------------------------------------------------------
-- 10. Données initiales
-- ---------------------------------------------------------------------

-- Les huit classes standards du cahier des charges.
insert into public.classes_standards (code, libelle, type_etablissement, ordre) values
  ('CI',  'CI',          'primaire',   1),
  ('CP',  'CP',          'primaire',   2),
  ('CE1', 'CE1',         'primaire',   3),
  ('CE2', 'CE2',         'primaire',   4),
  ('CM1', 'CM1',         'primaire',   5),
  ('CM2', 'CM2',         'primaire',   6),
  ('M1',  'Maternelle 1', 'maternelle', 1),
  ('M2',  'Maternelle 2', 'maternelle', 2);

-- Années d'évaluation figurant dans le cahier.
insert into public.annees_evaluation (annee, ordre) values
  (2022, 1), (2023, 2), (2024, 3);

-- Règle de retraite : les âges limite par catégorie et leur référence légale
-- sont confirmés par la DDEMP (loi n° 2015-19 : A=60, B=58, C=55, D=55).
-- Ils ont été saisis dans le projet Supabase `ddemp-oueme` après application
-- du schéma (voir docs/05-points-a-valider.md, point A1). Tant qu'aucune règle
-- n'est active, la date de retraite n'est pas calculée : la colonne reste
-- vide et la fiche affiche « Non calculée » ..

insert into public.parametres (cle, valeur, description) values
  ('annee_scolaire', '2026-2027', 'Année scolaire affichée dans les exports');

-- Les trois liens publics. Les jetons doivent être générés au déploiement :
--   jeton  = 32 octets aléatoires, transmis dans l'adresse du lien ;
--   jeton_hash = encode(digest(jeton, 'sha256'), 'hex').
insert into public.liens_publics (type_inscription, jeton_hash) values
  ('bureau_cs',  'A_REMPLACER_AU_DEPLOIEMENT'),
  ('directeur',  'A_REMPLACER_AU_DEPLOIEMENT'),
  ('enseignant', 'A_REMPLACER_AU_DEPLOIEMENT');

-- Les listes de valeurs (statuts, corps et grades, fonctions) ne sont pas
-- préremplies : elles doivent être fournies par la DDEMP.

-- ---------------------------------------------------------------------
-- 11. Droits
-- ---------------------------------------------------------------------
-- Le public (anon) n'a aucun accès direct à la base : les formulaires publics
-- passent par des fonctions serveur qui utilisent la clé de service.

revoke all on all tables in schema public from anon;
revoke all on all functions in schema public from anon;
revoke all on all sequences in schema public from anon;

grant usage on schema public to authenticated, service_role;

grant select on
  public.referentiels,
  public.annees_evaluation,
  public.regles_retraite,
  public.parametres,
  public.classes_standards,
  public.circonscriptions,
  public.ecoles,
  public.ecole_classes,
  public.utilisateurs,
  public.inscriptions,
  public.personnel,
  public.decisions,
  public.journal_actions,
  public.v_personnel
to authenticated;

grant insert, update, delete on
  public.referentiels,
  public.annees_evaluation,
  public.regles_retraite,
  public.parametres
to authenticated;

grant usage, select on all sequences in schema public to authenticated;

grant execute on function
  public.decider_inscription(uuid, text, text),
  public.supprimer_fiche_personnel(uuid, text),
  public.supprimer_inscription(uuid, text),
  public.mettre_a_jour_classes_ecole(uuid, smallint[]),
  public.calculer_age(date, date),
  public.calculer_anciennete(date, date),
  public.calculer_date_retraite(date, text)
to authenticated;
