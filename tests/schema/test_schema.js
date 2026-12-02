// Test du schéma proposé sur PostgreSQL (PGlite).
// Ce script vérifie la syntaxe du schéma, les contraintes, les règles d'accès
// et le circuit de validation. Il s'exécute hors de Supabase, avec un schéma
// « auth » minimal qui imite Supabase Auth.

const fs = require('fs');
const { PGlite } = require('@electric-sql/pglite');

const path = require('path');
const SCHEMA = path.join(__dirname, '..', '..', 'docs', 'schema_propose.sql');

const PRELUDE = `
create schema if not exists auth;
create table if not exists auth.users (id uuid primary key, email text);
create or replace function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
$$;
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin; end if;
end $$;
`;

let ok = 0;
let ko = 0;

function attendu(condition, libelle, detail) {
  if (condition) {
    ok++;
    console.log('  OK   ' + libelle);
  } else {
    ko++;
    console.log('  ECHEC ' + libelle + (detail ? ' -> ' + detail : ''));
  }
}

async function erreur(db, sql, params) {
  try {
    await db.query(sql, params);
    return null;
  } catch (e) {
    return e.message;
  }
}

(async () => {
  const db = new PGlite();
  await db.exec(PRELUDE);
  console.log('== Application du schéma ==');
  await db.exec(fs.readFileSync(SCHEMA, 'utf8'));
  console.log('  Schéma appliqué sans erreur de syntaxe.');

  // --- Données de test ---
  const RH = '11111111-1111-1111-1111-111111111111';
  const CCS1 = '22222222-2222-2222-2222-222222222222';
  const CCS2 = '33333333-3333-3333-3333-333333333333';
  const DIR1 = '44444444-4444-4444-4444-444444444444';

  await db.exec(`
    insert into auth.users (id, email) values
      ('${RH}', 'rh@exemple.bj'), ('${CCS1}', 'ccs1@exemple.bj'),
      ('${CCS2}', 'ccs2@exemple.bj'), ('${DIR1}', 'dir1@exemple.bj');

    insert into public.referentiels (type, libelle, categorie, ordre) values
      ('statut_actuel', 'Permanent', null, 1),
      ('statut_actuel', 'Contractuel', null, 2),
      ('statut_ancien', 'Stagiaire', null, 1),
      ('corps_grade', 'Instituteur', 'B', 1),
      ('corps_grade', 'Instituteur adjoint', 'C', 2),
      ('fonction_ecole', 'Enseignant', null, 1),
      ('fonction_ecole', 'Directeur', null, 2),
      ('fonction_bureau', 'CCS', null, 1),
      ('fonction_bureau', 'Secrétaire', null, 2);

    insert into public.circonscriptions (id, nom) values
      ('aaaaaaaa-0000-0000-0000-000000000001', 'Circonscription 1'),
      ('aaaaaaaa-0000-0000-0000-000000000002', 'Circonscription 2');

    insert into public.ecoles (id, nom, type_etablissement, circonscription_id) values
      ('bbbbbbbb-0000-0000-0000-000000000001', 'École primaire A', 'primaire', 'aaaaaaaa-0000-0000-0000-000000000001'),
      ('bbbbbbbb-0000-0000-0000-000000000002', 'École maternelle B', 'maternelle', 'aaaaaaaa-0000-0000-0000-000000000002');

    insert into public.ecole_classes (id, ecole_id, classe_standard_id)
      select ('cccccccc-0000-0000-0000-00000000000' || cs.ordre)::uuid, 'bbbbbbbb-0000-0000-0000-000000000001', cs.id
      from public.classes_standards cs where cs.code in ('CI', 'CP');
    insert into public.ecole_classes (id, ecole_id, classe_standard_id)
      select ('dddddddd-0000-0000-0000-00000000000' || cs.ordre)::uuid, 'bbbbbbbb-0000-0000-0000-000000000002', cs.id
      from public.classes_standards cs where cs.code in ('M1');

    insert into public.utilisateurs (id, role, nom_affichage, email, actif) values
      ('${RH}', 'rh', 'Agent RH', 'rh@exemple.bj', true);
  `);

  const CI = 'cccccccc-0000-0000-0000-000000000001';
  const CP = 'cccccccc-0000-0000-0000-000000000002';
  const M1 = 'dddddddd-0000-0000-0000-000000000001';
  const C1 = 'aaaaaaaa-0000-0000-0000-000000000001';
  const C2 = 'aaaaaaaa-0000-0000-0000-000000000002';
  const E1 = 'bbbbbbbb-0000-0000-0000-000000000001';
  const E2 = 'bbbbbbbb-0000-0000-0000-000000000002';

  const baseFiche = {
    nom_prenoms: 'Kossi ADJOVI', matricule: '12 3456', nom_epoux: null, genre: 'M',
    date_naissance: '1985-05-02', telephone: '01 23 45 67 89', email: null,
    corps_grade: 'Instituteur', statut_actuel: 'Permanent', statut_ancien: null,
    fonction: 'Enseignant', service_occupe: null, assure_cours: null,
    date_premiere_prise_service: '2010-09-01', date_arrivee_poste: '2022-09-01',
    date_arrivee_departement: '2015-09-01', departements_servis: null, annee_cap: 2012,
    notes_evaluation: { '2022': '15', '2023': '16', '2024': '17' }, observations: null,
  };

  function sqlInscription(ins) {
    const f = Object.assign({}, baseFiche, ins.fiche || {});
    const cols = ['reference', 'type_inscription'].concat(Object.keys(f), ['est_ccs', 'circonscription_id', 'ecole_id', 'ecole_classe_id', 'utilisateur_id']);
    const vals = [ins.reference, ins.type].concat(Object.keys(f).map((k) => f[k]), [ins.est_ccs || false, ins.circo, ins.ecole || null, ins.classe || null, ins.utilisateur || null]);
    const placeholders = vals.map((_, i) => '$' + (i + 1)).join(', ');
    return { sql: 'insert into public.inscriptions (' + cols.join(', ') + ') values (' + placeholders + ') returning id', params: vals };
  }

  // Les soumissions publiques sont faites par la fonction serveur (clé de service) :
  // elles ne passent donc pas par les droits du compte connecté.
  let roleCourant = null;

  async function ajouterInscription(ins) {
    await db.exec('reset role');
    const q = sqlInscription(ins);
    const r = await db.query(q.sql, q.params);
    if (roleCourant) await db.exec('set role ' + roleCourant);
    return r.rows[0].id;
  }

  async function enTantQue(utilisateurId, role) {
    roleCourant = role;
    await db.exec('reset role');
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", [utilisateurId || '']);
    if (role) await db.exec('set role ' + role);
  }

  console.log('\n== Contraintes de saisie ==');
  let e = await erreur(db, sqlInscription({ reference: 'T1', type: 'enseignant', circo: C1, ecole: E2, classe: M1 }).sql, sqlInscription({ reference: 'T1', type: 'enseignant', circo: C1, ecole: E2, classe: M1 }).params);
  attendu(e && e.includes('ECOLE_HORS_CIRCONSCRIPTION'), 'École hors de la circonscription refusée', e);

  e = await erreur(db, sqlInscription({ reference: 'T2', type: 'enseignant', circo: C1, ecole: E1, classe: M1 }).sql, sqlInscription({ reference: 'T2', type: 'enseignant', circo: C1, ecole: E1, classe: M1 }).params);
  attendu(e && e.includes('CLASSE_HORS_ECOLE'), 'Classe non ouverte dans l\'école refusée', e);

  e = await erreur(db, sqlInscription({ reference: 'T3', type: 'bureau_cs', circo: C1, ecole: E1 }).sql, sqlInscription({ reference: 'T3', type: 'bureau_cs', circo: C1, ecole: E1 }).params);
  attendu(e && e.includes('chk_inscriptions_affectation'), 'Agent du bureau rattaché à une école refusé', e);

  e = await erreur(db, sqlInscription({ reference: 'T4', type: 'enseignant', circo: C1, ecole: E1, classe: CP, fiche: { date_naissance: '2015-01-01' } }).sql, sqlInscription({ reference: 'T4', type: 'enseignant', circo: C1, ecole: E1, classe: CP, fiche: { date_naissance: '2015-01-01' } }).params);
  attendu(e && e.includes('chk_inscriptions_dates'), 'Date de naissance postérieure à la prise de service refusée', e);

  e = await erreur(db, sqlInscription({ reference: 'T5', type: 'enseignant', circo: C1, ecole: E1, classe: CP, fiche: { notes_evaluation: { '2025': '15' } } }).sql, sqlInscription({ reference: 'T5', type: 'enseignant', circo: C1, ecole: E1, classe: CP, fiche: { notes_evaluation: { '2025': '15' } } }).params);
  attendu(e && e.includes('notes_evaluation'), 'Note d\'évaluation pour une année non prévue refusée', e);

  // Les comptes inactifs sont créés par la fonction serveur de soumission
  await db.exec(`
    insert into public.utilisateurs (id, role, nom_affichage, email, ecole_id, actif) values
      ('${DIR1}', 'directeur', 'Jean ZINSOU', 'dir1@exemple.bj', '${E1}', false);
    insert into public.utilisateurs (id, role, nom_affichage, email, circonscription_id, actif) values
      ('${CCS1}', 'ccs', 'Paul AGBOSSOU', 'ccs1@exemple.bj', '${C1}', false),
      ('${CCS2}', 'ccs', 'Luc KOUASSI', 'ccs2@exemple.bj', '${C2}', false);
  `);

  // Enseignant 1 en attente
  const ens1 = await ajouterInscription({ reference: 'ENS-1', type: 'enseignant', circo: C1, ecole: E1, classe: CP });

  e = await erreur(db, sqlInscription({ reference: 'ENS-1bis', type: 'enseignant', circo: C1, ecole: E1, classe: CI, fiche: { matricule: '123456' } }).sql, sqlInscription({ reference: 'ENS-1bis', type: 'enseignant', circo: C1, ecole: E1, classe: CI, fiche: { matricule: '123456' } }).params);
  attendu(e && e.includes('idx_inscriptions_matricule_en_attente'), 'Doublon de matricule en attente refusé (123456 = 12 3456)', e);

  // Enseignant 2 dans l'autre école
  const ens2 = await ajouterInscription({ reference: 'ENS-2', type: 'enseignant', circo: C2, ecole: E2, classe: M1, fiche: { matricule: '999999', nom_prenoms: 'Awa DOSSOU', genre: 'F' } });

  // Directeur de l'école A (compte inactif) et agent du bureau
  const dir1 = await ajouterInscription({ reference: 'DIR-1', type: 'directeur', circo: C1, ecole: E1, classe: null, utilisateur: DIR1, fiche: { matricule: '555555', nom_prenoms: 'Jean ZINSOU', fonction: 'Directeur', assure_cours: false } });
  const bur1 = await ajouterInscription({ reference: 'BUR-1', type: 'bureau_cs', circo: C1, est_ccs: false, fiche: { matricule: '777777', nom_prenoms: 'Marc HOUNKPONOU', fonction: 'Secrétaire', service_occupe: 'Secrétariat' } });
  const ccs1 = await ajouterInscription({ reference: 'CCS-1', type: 'bureau_cs', circo: C1, est_ccs: true, utilisateur: CCS1, fiche: { matricule: '888888', nom_prenoms: 'Paul AGBOSSOU', fonction: 'CCS', service_occupe: 'Direction de la circonscription' } });
  const ccs2 = await ajouterInscription({ reference: 'CCS-2', type: 'bureau_cs', circo: C2, est_ccs: true, utilisateur: CCS2, fiche: { matricule: '888889', nom_prenoms: 'Luc KOUASSI', fonction: 'CCS', service_occupe: 'Direction de la circonscription' } });

  console.log('\n== Règles d\'accès en lecture ==');
  await enTantQue(DIR1, 'authenticated');
  let r = await db.query('select count(*)::int as n from public.inscriptions');
  attendu(r.rows[0].n === 1, 'Directeur inactif : voit uniquement sa propre inscription', String(r.rows[0].n));
  r = await db.query('select count(*)::int as n from public.personnel');
  attendu(r.rows[0].n === 0, 'Directeur inactif : aucun effectif visible', String(r.rows[0].n));
  e = await erreur(db, "select public.decider_inscription($1, 'confirmee')", [ens1]);
  attendu(e && e.includes('NON_AUTORISE'), 'Directeur inactif : validation refusée', e);

  await enTantQue(RH, 'authenticated');
  r = await db.query('select count(*)::int as n from public.inscriptions');
  attendu(r.rows[0].n === 6, 'RH : toutes les inscriptions visibles', String(r.rows[0].n));

  await enTantQue(null, 'anon');
  e = await erreur(db, 'select count(*)::int as n from public.inscriptions');
  attendu(e !== null && e.includes('permission denied'), 'Public : lecture des inscriptions refusée', e);
  e = await erreur(db, 'select count(*)::int as n from public.circonscriptions');
  attendu(e !== null && e.includes('permission denied'), 'Public : lecture des circonscriptions refusée', e);
  e = await erreur(db, 'select count(*)::int as n from public.personnel');
  attendu(e !== null && e.includes('permission denied'), 'Public : lecture des effectifs refusée', e);
  e = await erreur(db, 'insert into public.personnel (inscription_id, type_agent, nom_prenoms, matricule, genre, date_naissance, telephone, corps_grade, statut_actuel, fonction, date_premiere_prise_service, date_arrivee_poste, date_arrivee_departement, circonscription_id, valide_par) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)', [ens1, 'enseignant', 'X', '1', 'M', '1980-01-01', '0100000000', 'Instituteur', 'Permanent', 'Enseignant', '2010-01-01', '2010-01-01', '2010-01-01', C1, RH]);
  attendu(e !== null, 'Public : écriture directe refusée', e);

  console.log('\n== Validation par le RH (CCS) ==');
  await enTantQue(RH, 'authenticated');
  e = await erreur(db, "select public.decider_inscription($1, 'confirmee')", [ens1]);
  attendu(e && e.includes('HORS_PERIMETRE'), 'RH : ne valide pas un enseignant', e);
  const pCcs1 = await db.query("select public.decider_inscription($1, 'confirmee') as id", [ccs1]);
  attendu(!!pCcs1.rows[0].id, 'RH : confirmation du CCS');
  r = await db.query('select actif, personnel_id is not null as fiche from public.utilisateurs where id = $1', [CCS1]);
  attendu(r.rows[0].actif === true && r.rows[0].fiche === true, 'RH : le compte du CCS est activé et relié à sa fiche');

  console.log('\n== Validation par le CCS (directeur, agent du bureau) ==');
  await enTantQue(CCS1, 'authenticated');
  r = await db.query('select count(*)::int as n from public.inscriptions');
  attendu(r.rows[0].n === 4, 'CCS : inscriptions de sa circonscription uniquement (4 sur 6)', String(r.rows[0].n));
  r = await db.query('select count(*)::int as n from public.utilisateurs');
  attendu(r.rows[0].n === 1, 'CCS : ne voit que son propre compte', String(r.rows[0].n));
  e = await erreur(db, "select public.decider_inscription($1, 'confirmee')", [ccs2]);
  attendu(e && e.includes('HORS_PERIMETRE'), 'CCS : autre circonscription refusée', e);
  e = await erreur(db, "select public.decider_inscription($1, 'confirmee')", [ens1]);
  attendu(e && e.includes('HORS_PERIMETRE'), 'CCS : ne valide pas un enseignant', e);
  const pDir1 = await db.query("select public.decider_inscription($1, 'confirmee') as id", [dir1]);
  attendu(!!pDir1.rows[0].id, 'CCS : confirmation du directeur');
  const pBur1 = await db.query("select public.decider_inscription($1, 'confirmee') as id", [bur1]);
  attendu(!!pBur1.rows[0].id, 'CCS : confirmation de l\'agent du bureau');
  await enTantQue(RH, 'authenticated');
  r = await db.query('select actif from public.utilisateurs where id = $1', [DIR1]);
  attendu(r.rows[0].actif === true, 'CCS : le compte du directeur est activé');
  await enTantQue(CCS1, 'authenticated');

  // Un second directeur pour la même école
  const dir1b = await ajouterInscription({ reference: 'DIR-1b', type: 'directeur', circo: C1, ecole: E1, classe: null, fiche: { matricule: '555556', nom_prenoms: 'Autre DIRECTEUR', fonction: 'Directeur', assure_cours: false } });
  e = await erreur(db, "select public.decider_inscription($1, 'confirmee')", [dir1b]);
  attendu(e && e.includes('DIRECTEUR_DEJA_ENREGISTRE'), 'CCS : un seul directeur par école', e);

  console.log('\n== Validation par le directeur (enseignants) ==');
  await enTantQue(DIR1, 'authenticated');
  r = await db.query("select count(*)::int as n from public.inscriptions where statut = 'en_attente'");
  attendu(r.rows[0].n === 1, 'Directeur : un seul enseignant en attente dans son école', String(r.rows[0].n));
  r = await db.query('select count(*)::int as n from public.inscriptions');
  attendu(r.rows[0].n === 2, 'Directeur : l\'enseignant en attente + sa propre inscription', String(r.rows[0].n));
  e = await erreur(db, "select public.decider_inscription($1, 'confirmee')", [ens2]);
  attendu(e && e.includes('HORS_PERIMETRE'), 'Directeur : autre école refusée', e);
  e = await erreur(db, "select public.decider_inscription($1, 'rejetee')", [ens1]);
  attendu(e && e.includes('MOTIF_REQUIS'), 'Directeur : rejet sans motif refusé', e);
  const pEns1 = await db.query("select public.decider_inscription($1, 'confirmee') as id", [ens1]);
  attendu(!!pEns1.rows[0].id, 'Directeur : confirmation de l\'enseignant');
  e = await erreur(db, "select public.decider_inscription($1, 'confirmee')", [ens1]);
  attendu(e && e.includes('INSCRIPTION_DEJA_TRAITEE'), 'Directeur : une inscription ne se traite qu\'une fois', e);

  r = await db.query('select count(*)::int as n from public.personnel');
  attendu(r.rows[0].n === 2, 'Directeur : 2 fiches visibles (l\'enseignant confirmé et la sienne)', String(r.rows[0].n));
  r = await db.query("select count(*)::int as n from public.personnel where type_agent = 'bureau_cs'");
  attendu(r.rows[0].n === 0, 'Directeur : ne voit pas le personnel du bureau', String(r.rows[0].n));
  r = await db.query("select count(*)::int as n from public.personnel where ecole_id = $1 and type_agent = 'directeur'", [E1]);
  attendu(r.rows[0].n === 1, 'Directeur : sa propre fiche est visible');

  await db.exec('reset role');
  e = await erreur(db, sqlInscription({ reference: 'ENS-3', type: 'enseignant', circo: C1, ecole: E1, classe: CI, fiche: { matricule: '123456' } }).sql, sqlInscription({ reference: 'ENS-3', type: 'enseignant', circo: C1, ecole: E1, classe: CI, fiche: { matricule: '123456' } }).params);
  attendu(e && e.includes('MATRICULE_DEJA_ENREGISTRE'), 'Matricule déjà officiel : nouvelle soumission refusée', e);
  await db.exec('set role authenticated');

  // Rejet d'un enseignant
  const ens4 = await ajouterInscription({ reference: 'ENS-4', type: 'enseignant', circo: C1, ecole: E1, classe: CI, fiche: { matricule: '424242', nom_prenoms: 'Faux ENSEIGNANT' } });
  r = await db.query("select public.decider_inscription($1, 'rejetee', $2) as id", [ens4, 'Cette personne ne travaille pas dans cette école.']);
  attendu(r.rows[0].id === null, 'Directeur : rejet avec motif');
  r = await db.query('select statut, motif_rejet from public.inscriptions where id = $1', [ens4]);
  attendu(r.rows[0].statut === 'rejetee' && r.rows[0].motif_rejet.length > 5, 'Rejet : statut et motif enregistrés');

  console.log('\n== Effectifs, calculs et vue ==');
  await enTantQue(RH, 'authenticated');
  r = await db.query('select categorie, count(*)::int as n from public.v_personnel where supprime_le is null group by categorie order by categorie');
  const parCat = Object.assign({ bureau_cs: 0, ecole_primaire: 0, ecole_maternelle: 0 }, Object.fromEntries(r.rows.map((x) => [x.categorie, x.n])));
  attendu(parCat.bureau_cs === 2 && parCat.ecole_primaire === 2 && parCat.ecole_maternelle === 0, 'Catégories calculées : 2 bureau, 2 primaire, 0 maternelle', JSON.stringify(parCat));
  r = await db.query("select age, anciennete_generale, anciennete_departement, anciennete_poste, date_retraite, cours_tenu_service, categorie_administrative from public.v_personnel where matricule = '12 3456'");
  const v = r.rows[0];
  attendu(v.age === 41, 'Âge calculé (41 ans au 02/12/2026)', String(v.age));
  attendu(v.anciennete_generale === '16 ans 3 mois', 'Ancienneté générale', v.anciennete_generale);
  attendu(v.anciennete_departement === '11 ans 3 mois', 'Ancienneté dans le département', v.anciennete_departement);
  attendu(v.anciennete_poste === '4 ans 3 mois', 'Ancienneté au poste', v.anciennete_poste);
  attendu(v.date_retraite === null, 'Sans règle active : date de retraite non calculée', String(v.date_retraite));
  await db.query("insert into public.regles_retraite (categorie, age_limite, reference_legale) values ('B', 58, 'Règle de test')");
  r = await db.query("select date_retraite from public.v_personnel where matricule = '12 3456'");
  attendu(r.rows[0].date_retraite instanceof Date && r.rows[0].date_retraite.toISOString().slice(0, 10) === '2043-05-02', 'Date de retraite (règle de test : 58 ans, catégorie B)', String(r.rows[0].date_retraite));
  r = await db.query("select public.calculer_date_retraite('1985-05-02'::date, 'C') as d");
  attendu(r.rows[0].d === null, 'Catégorie sans règle : date non calculée', String(r.rows[0].d));
  await enTantQue(DIR1, 'authenticated');
  e = await erreur(db, "insert into public.regles_retraite (categorie, age_limite, reference_legale) values ('A', 60, 'Test')");
  attendu(e !== null, 'Directeur : ajout d\'une règle de retraite refusé', e);
  await enTantQue(RH, 'authenticated');
  attendu(v.cours_tenu_service === 'CP', 'Cours tenu', v.cours_tenu_service);
  r = await db.query("select cours_tenu_service from public.v_personnel where matricule = '555555'");
  attendu(r.rows[0].cours_tenu_service === 'Directeur déchargé de cours', 'Directeur déchargé de cours', r.rows[0].cours_tenu_service);

  console.log('\n== Suppression par le RH ==');
  await enTantQue(DIR1, 'authenticated');
  e = await erreur(db, 'select public.supprimer_fiche_personnel($1, $2)', [pEns1.rows[0].id, 'Erreur de saisie']);
  attendu(e && e.includes('NON_AUTORISE'), 'Directeur : suppression refusée', e);
  e = await erreur(db, 'update public.personnel set nom_prenoms = $2 where id = $1', [pEns1.rows[0].id, 'Modifié']);
  attendu(e !== null, 'Directeur : modification directe d\'une fiche refusée', e);

  await enTantQue(RH, 'authenticated');
  e = await erreur(db, 'update public.personnel set nom_prenoms = $2 where id = $1', [pEns1.rows[0].id, 'Modifié']);
  attendu(e !== null, 'RH : modification directe d\'une fiche refusée', e);
  e = await erreur(db, 'select public.supprimer_fiche_personnel($1, $2)', [pEns1.rows[0].id, '']);
  attendu(e && e.includes('MOTIF_REQUIS'), 'RH : suppression sans motif refusée', e);
  await db.query('select public.supprimer_fiche_personnel($1, $2)', [pEns1.rows[0].id, 'Erreur de saisie signalée par le directeur']);
  r = await db.query('select supprime_le is not null as supprimee from public.personnel where id = $1', [pEns1.rows[0].id]);
  attendu(r.rows[0].supprimee === true, 'RH : fiche supprimée (archivée)');
  r = await db.query('select statut from public.inscriptions where id = $1', [ens1]);
  attendu(r.rows[0].statut === 'supprimee', 'RH : l\'inscription d\'origine passe à « supprimée »');
  r = await db.query("select count(*)::int as n from public.v_personnel where supprime_le is null");
  attendu(r.rows[0].n === 3, 'Effectifs officiels : la fiche supprimée n\'est plus comptée', String(r.rows[0].n));
  r = await db.query("select count(*)::int as n from public.journal_actions where action = 'suppression_fiche'");
  attendu(r.rows[0].n === 1, 'Journal : la suppression est tracée');

  // Le matricule peut de nouveau être soumis
  const ens5 = await ajouterInscription({ reference: 'ENS-5', type: 'enseignant', circo: C1, ecole: E1, classe: CP, fiche: { matricule: '123456' } });
  attendu(!!ens5, 'Après suppression, le matricule peut être soumis à nouveau');

  console.log('\n== Classes fonctionnelles ==');
  await enTantQue(DIR1, 'authenticated');
  e = await erreur(db, 'select public.mettre_a_jour_classes_ecole($1, $2)', [E1, [1, 2, 3, 4, 5, 6, 7]]);
  attendu(e && e.includes('CLASSE_INVALIDE'), 'Directeur : une classe maternelle dans une école primaire est refusée', e);
  e = await erreur(db, 'select public.mettre_a_jour_classes_ecole($1, $2)', [E1, [1]]);
  attendu(e && e.includes('CLASSE_UTILISEE'), 'Directeur : retrait d\'une classe utilisée refusé', e);
  await db.query('select public.mettre_a_jour_classes_ecole($1, $2)', [E1, [1, 2, 3, 4]]);
  r = await db.query('select count(*)::int as n from public.ecole_classes where ecole_id = $1', [E1]);
  attendu(r.rows[0].n === 4, 'Directeur : ajout de CE1 et CE2', String(r.rows[0].n));
  e = await erreur(db, 'select public.mettre_a_jour_classes_ecole($1, $2)', [E2, [7]]);
  attendu(e && e.includes('HORS_PERIMETRE'), 'Directeur : les classes d\'une autre école sont refusées', e);
  await enTantQue(CCS1, 'authenticated');
  e = await erreur(db, 'select public.mettre_a_jour_classes_ecole($1, $2)', [E1, [1, 2]]);
  attendu(e && e.includes('NON_AUTORISE'), 'CCS : ne modifie pas les classes d\'une école', e);

  console.log('\n== Historique ==');
  await enTantQue(RH, 'authenticated');
  r = await db.query('select decision, count(*)::int as n from public.decisions group by decision order by decision');
  const dec = Object.fromEntries(r.rows.map((x) => [x.decision, x.n]));
  attendu(dec.confirmee === 4 && dec.rejetee === 1, 'Décisions enregistrées : 4 confirmations, 1 rejet', JSON.stringify(dec));
  r = await db.query('select count(*)::int as n from public.journal_actions');
  attendu(r.rows[0].n === 7, 'Journal des actions : 4 confirmations, 1 rejet, 1 suppression, 1 modification de classes', String(r.rows[0].n));

  console.log('\nRésultat : ' + ok + ' réussis, ' + ko + ' échoués');
  process.exit(ko === 0 ? 0 : 1);
})().catch((err) => {
  console.error("ERREUR :", err.message);
  process.exit(2);
});
