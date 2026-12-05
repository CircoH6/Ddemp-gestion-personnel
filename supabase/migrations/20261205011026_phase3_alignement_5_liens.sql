-- =====================================================================
-- Phase 3 : Évolution du schéma vers le Cahier des Charges (5 liens,
-- enregistrement immédiat CCS / Agent CS / Directeur, validation
-- enseignant uniquement par le Directeur, suppression selon périmètre).
-- =====================================================================

-- 1. Liens publics : passer de 3 liens à 5 entrées distinctes
--    ('rh' pour invitation contrôlée RH, 'ccs', 'agent_cs', 'directeur', 'enseignant')
alter table public.liens_publics
  drop constraint if exists liens_publics_type_inscription_check;

delete from public.liens_publics where type_inscription = 'bureau_cs';

alter table public.liens_publics
  add constraint liens_publics_type_inscription_check
  check (type_inscription in ('rh', 'ccs', 'agent_cs', 'directeur', 'enseignant'));

insert into public.liens_publics (type_inscription, jeton_hash) values
  ('rh', 'A_REMPLACER_AU_DEPLOIEMENT'),
  ('ccs', 'A_REMPLACER_AU_DEPLOIEMENT'),
  ('agent_cs', 'A_REMPLACER_AU_DEPLOIEMENT')
on conflict (type_inscription) do nothing;

-- Paramètre départemental pour l'en-tête Excel
insert into public.parametres (cle, valeur, description) values
  ('departement', 'OUEME', 'Nom du département affiché dans l''en-tête du cahier de contrôle')
on conflict (cle) do nothing;

-- 2. Inscriptions : séparer 'ccs' et 'agent_cs', supprimer les index d'attente CCS/Directeur
drop index if exists public.idx_inscriptions_ccs_en_attente;
drop index if exists public.idx_inscriptions_directeur_en_attente;

alter table public.inscriptions
  drop constraint if exists inscriptions_type_inscription_check,
  drop constraint if exists chk_inscriptions_ccs,
  drop constraint if exists chk_inscriptions_affectation,
  drop constraint if exists chk_inscriptions_dates;

alter table public.inscriptions
  add constraint inscriptions_type_inscription_check
    check (type_inscription in ('ccs', 'agent_cs', 'directeur', 'enseignant')),
  add constraint chk_inscriptions_ccs
    check (est_ccs = (type_inscription = 'ccs')),
  add constraint chk_inscriptions_affectation
    check (
      (type_inscription in ('ccs', 'agent_cs')
        and ecole_id is null and ecole_classe_id is null and assure_cours is null)
      or (type_inscription = 'directeur'
        and ecole_id is not null and assure_cours is not null
        and ((assure_cours and ecole_classe_id is not null) or (not assure_cours and ecole_classe_id is null)))
      or (type_inscription = 'enseignant'
        and ecole_id is not null and ecole_classe_id is not null and assure_cours is null)
    ),
  add constraint chk_inscriptions_dates
    check (
      date_naissance < date_premiere_prise_service
      and date_naissance < date_arrivee_poste
      and date_naissance < date_arrivee_departement
      and date_premiere_prise_service <= date_arrivee_poste
      and date_premiere_prise_service <= date_arrivee_departement
    );

-- 3. Personnel : rendre valide_par nullable (CCS, agent CS, directeur sont enregistrés
--    immédiatement sans validation manuelle) et aligner type_agent sur 4 catégories.
drop index if exists public.idx_personnel_ccs_par_circonscription;

alter table public.personnel
  alter column valide_par drop not null;

alter table public.personnel
  drop constraint if exists personnel_type_agent_check,
  drop constraint if exists chk_personnel_affectation,
  drop constraint if exists chk_personnel_ccs;

alter table public.personnel
  add constraint personnel_type_agent_check
    check (type_agent in ('ccs', 'agent_cs', 'directeur', 'enseignant')),
  add constraint chk_personnel_ccs
    check (est_ccs = (type_agent = 'ccs')),
  add constraint chk_personnel_affectation
    check (
      (type_agent in ('ccs', 'agent_cs')
        and ecole_id is null and ecole_classe_id is null and assure_cours is null)
      or (type_agent = 'directeur'
        and ecole_id is not null and assure_cours is not null
        and ((assure_cours and ecole_classe_id is not null) or (not assure_cours and ecole_classe_id is null)))
      or (type_agent = 'enseignant'
        and ecole_id is not null and ecole_classe_id is not null and assure_cours is null)
    );

create unique index idx_personnel_ccs_par_circonscription
  on public.personnel (circonscription_id)
  where type_agent = 'ccs' and est_ccs and supprime_le is null;

-- 4. Déclencheur matricule : bloquer doublon en_attente ou confirmee vs effectif actif
create or replace function public.verifier_matricule_disponible()
returns trigger
language plpgsql
as $$
declare
  v_matricule text;
begin
  v_matricule := public.normaliser_matricule(new.matricule);

  if new.statut in ('en_attente', 'confirmee') and exists (
    select 1 from public.personnel p
    where p.matricule_normalise = v_matricule
      and p.supprime_le is null
      and p.inscription_id is distinct from new.id
  ) then
    raise exception 'MATRICULE_DEJA_ENREGISTRE: ce numéro de matricule est déjà enregistré dans les effectifs.';
  end if;

  return new;
end;
$$;

-- 5. Vue v_personnel : prendre en charge 'ccs' et 'agent_cs' dans la section bureau_cs
create or replace view public.v_personnel
with (security_invoker = on)
as
select
  p.id,
  p.inscription_id,
  p.type_agent,
  case
    when p.type_agent in ('ccs', 'agent_cs') then 'bureau_cs'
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
    when p.type_agent in ('ccs', 'agent_cs') then p.service_occupe
    when p.type_agent = 'directeur' and not coalesce(p.assure_cours, false) then 'Directeur déchargé de cours'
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

-- 6. Validation : uniquement les directeurs valident ou rejettent les enseignants de leur école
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

  if v_role <> 'directeur' then
    raise exception 'HORS_PERIMETRE: seul le directeur d''école valide ou rejette les inscriptions des enseignants.';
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

  if v_inscription.type_inscription <> 'enseignant'
     or v_inscription.ecole_id is distinct from public.mon_ecole_id() then
    raise exception 'HORS_PERIMETRE: vous ne pouvez traiter que les inscriptions des enseignants de votre école.';
  end if;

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

  if exists (
    select 1 from public.personnel p
    where p.matricule_normalise = v_inscription.matricule_normalise and p.supprime_le is null
  ) then
    raise exception 'MATRICULE_DEJA_ENREGISTRE: ce numéro de matricule est déjà présent dans les effectifs officiels.';
  end if;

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

  insert into public.journal_actions (acteur_type, acteur_id, action, cible_type, cible_id, details)
  values ('utilisateur', auth.uid(), 'confirmation_inscription', 'inscription', p_inscription_id,
          jsonb_build_object('reference', v_inscription.reference, 'personnel_id', v_personnel_id));

  return v_personnel_id;
end;
$$;

-- 7. Suppression d'une fiche officielle selon le périmètre d'autorisation :
--    - RH : tout le département
--    - CCS : agents de sa circonscription (hors sa propre fiche)
--    - Directeur : enseignants de son école
create or replace function public.supprimer_fiche_personnel(p_personnel_id uuid, p_motif text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text;
  v_mon_personnel_id uuid;
  v_fiche public.personnel%rowtype;
begin
  v_role := public.mon_role();
  if v_role is null then
    raise exception 'NON_AUTORISE: votre compte n''est pas actif.';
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

  select u.personnel_id into v_mon_personnel_id
  from public.utilisateurs u
  where u.id = auth.uid();

  if v_role = 'rh' then
    null;
  elsif v_role = 'ccs' then
    if v_fiche.circonscription_id is distinct from public.ma_circonscription_id() then
      raise exception 'HORS_PERIMETRE: vous ne pouvez supprimer que les fiches de votre circonscription.';
    end if;
    if v_fiche.id = v_mon_personnel_id then
      raise exception 'NON_AUTORISE: vous ne pouvez pas supprimer votre propre fiche de CCS.';
    end if;
  elsif v_role = 'directeur' then
    if v_fiche.type_agent <> 'enseignant' or v_fiche.ecole_id is distinct from public.mon_ecole_id() then
      raise exception 'HORS_PERIMETRE: vous ne pouvez supprimer que les fiches des enseignants de votre école.';
    end if;
  else
    raise exception 'NON_AUTORISE: rôle inconnu.';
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
            'motif', trim(p_motif),
            'role_suppresseur', v_role
          ));
end;
$$;

-- 8. Suppression d'une inscription en attente ou rejetée selon le périmètre
create or replace function public.supprimer_inscription(p_inscription_id uuid, p_motif text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text;
  v_inscription public.inscriptions%rowtype;
begin
  v_role := public.mon_role();
  if v_role is null then
    raise exception 'NON_AUTORISE: votre compte n''est pas actif.';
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

  if v_role = 'rh' then
    null;
  elsif v_role = 'ccs' then
    if v_inscription.circonscription_id is distinct from public.ma_circonscription_id() then
      raise exception 'HORS_PERIMETRE: cette inscription n''appartient pas à votre circonscription.';
    end if;
  elsif v_role = 'directeur' then
    if v_inscription.type_inscription <> 'enseignant' or v_inscription.ecole_id is distinct from public.mon_ecole_id() then
      raise exception 'HORS_PERIMETRE: vous ne pouvez supprimer que les inscriptions d''enseignants de votre école.';
    end if;
  else
    raise exception 'NON_AUTORISE: rôle inconnu.';
  end if;

  update public.inscriptions
  set statut = 'supprimee', supprime_par = auth.uid(), supprime_le = now(), modifie_le = now()
  where id = p_inscription_id;

  insert into public.journal_actions (acteur_type, acteur_id, action, cible_type, cible_id, details)
  values ('utilisateur', auth.uid(), 'suppression_inscription', 'inscription', p_inscription_id,
          jsonb_build_object('reference', v_inscription.reference, 'motif', trim(p_motif), 'role_suppresseur', v_role));
end;
$$;
