// Test du schéma Phase 3 sur PostgreSQL (PGlite).
// Vérifie les 5 types de liens, les contraintes, les enregistrements immédiats
// (CCS, Agent CS, Directeur), la validation enseignant par le Directeur,
// les règles d'accès RLS, les calculs v_personnel et la suppression par périmètre.

const fs = require('fs');
const path = require('path');
const { PGlite } = require('@electric-sql/pglite');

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
  console.log('== Application du schéma Phase 3 ==');
  await db.exec(fs.readFileSync(SCHEMA, 'utf8'));
  console.log('  Schéma appliqué sans erreur de syntaxe.');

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
    const cols = ['reference', 'type_inscription', 'statut'].concat(
      Object.keys(f),
      ['est_ccs', 'circonscription_id', 'ecole_id', 'ecole_classe_id', 'utilisateur_id']
    );
    const vals = [ins.reference, ins.type, ins.statut || 'en_attente'].concat(
      Object.keys(f).map((k) => f[k]),
      [ins.est_ccs || false, ins.circo, ins.ecole || null, ins.classe || null, ins.utilisateur || null]
    );
    const placeholders = vals.map((_, i) => '$' + (i + 1)).join(', ');
    return { sql: 'insert into public.inscriptions (' + cols.join(', ') + ') values (' + placeholders + ') returning id', params: vals };
  }

  let roleCourant = null;
  async function ajouterInscription(ins) {
    await db.exec('reset role');
    const q = sqlInscription(ins);
    const r = await db.query(q.sql, q.params);
    if (roleCourant) await db.exec('set role ' + roleCourant);
    return r.rows[0].id;
  }

  async function enregistrerImmediat(ins) {
    await db.exec('reset role');
    const insId = await ajouterInscription(Object.assign({}, ins, { statut: 'confirmee' }));
    const f = Object.assign({}, baseFiche, ins.fiche || {});
    const pRes = await db.query(`
      insert into public.personnel (
        inscription_id, type_agent, nom_prenoms, matricule, nom_epoux, genre, date_naissance,
        telephone, email, corps_grade, statut_actuel, statut_ancien, fonction, service_occupe,
        assure_cours, date_premiere_prise_service, date_arrivee_poste, date_arrivee_departement,
        departements_servis, annee_cap, notes_evaluation, observations,
        est_ccs, circonscription_id, ecole_id, ecole_classe_id, valide_par
      ) values (
        $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,null
      ) returning id
    `, [
      insId, ins.type, f.nom_prenoms, f.matricule, f.nom_epoux, f.genre, f.date_naissance,
      f.telephone, f.email, f.corps_grade, f.statut_actuel, f.statut_ancien, f.fonction,
      f.service_occupe, f.assure_cours, f.date_premiere_prise_service, f.date_arrivee_poste,
      f.date_arrivee_departement, f.departements_servis, f.annee_cap, f.notes_evaluation,
      f.observations, ins.est_ccs || false, ins.circo, ins.ecole || null, ins.classe || null,
    ]);
    if (ins.utilisateur) {
      await db.query('update public.utilisateurs set actif = true, personnel_id = $1 where id = $2', [pRes.rows[0].id, ins.utilisateur]);
    }
    return { insId, personnelId: pRes.rows[0].id };
  }

  async function enTantQue(utilisateurId, role) {
    roleCourant = role;
    await db.exec('reset role');
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", [utilisateurId || '']);
    if (role) await db.exec('set role ' + role);
  }

  console.log('\n== Liens publics ==');
  let r = await db.query('select type_inscription from public.liens_publics order by type_inscription');
  attendu(r.rows.length === 5 && r.rows.map((x) => x.type_inscription).join(',') === 'agent_cs,ccs,directeur,enseignant,rh', '5 liens distincts en base');

  console.log('\n== Contraintes de saisie ==');
  let q = sqlInscription({ reference: 'T1', type: 'enseignant', circo: C1, ecole: E2, classe: M1 });
  let e = await erreur(db, q.sql, q.params);
  attendu(e && e.includes('ECOLE_HORS_CIRCONSCRIPTION'), 'École hors de la circonscription refusée', e);

  q = sqlInscription({ reference: 'T2', type: 'enseignant', circo: C1, ecole: E1, classe: M1 });
  e = await erreur(db, q.sql, q.params);
  attendu(e && e.includes('CLASSE_HORS_ECOLE'), 'Classe non ouverte dans l\'école refusée', e);

  q = sqlInscription({ reference: 'T3', type: 'agent_cs', circo: C1, ecole: E1 });
  e = await erreur(db, q.sql, q.params);
  attendu(e && e.includes('chk_inscriptions_affectation'), 'Agent CS rattaché à une école refusé', e);

  q = sqlInscription({ reference: 'T3b', type: 'ccs', circo: C1, est_ccs: false });
  e = await erreur(db, q.sql, q.params);
  attendu(e && e.includes('chk_inscriptions_ccs'), 'Type ccs impose est_ccs = true', e);

  q = sqlInscription({ reference: 'T4', type: 'enseignant', circo: C1, ecole: E1, classe: CP, fiche: { date_naissance: '2015-01-01' } });
  e = await erreur(db, q.sql, q.params);
  attendu(e && e.includes('chk_inscriptions_dates'), 'Date de naissance postérieure à la prise de service refusée', e);

  q = sqlInscription({ reference: 'T5', type: 'enseignant', circo: C1, ecole: E1, classe: CP, fiche: { notes_evaluation: { '2025': '15' } } });
  e = await erreur(db, q.sql, q.params);
  attendu(e && e.includes('notes_evaluation'), 'Note d\'évaluation pour une année non prévue refusée', e);

  console.log('\n== Enregistrement immédiat (CCS, Agent CS, Directeur) ==');
  await db.exec(`
    insert into public.utilisateurs (id, role, nom_affichage, email, ecole_id, actif) values
      ('${DIR1}', 'directeur', 'Jean ZINSOU', 'dir1@exemple.bj', '${E1}', false);
    insert into public.utilisateurs (id, role, nom_affichage, email, circonscription_id, actif) values
      ('${CCS1}', 'ccs', 'Paul AGBOSSOU', 'ccs1@exemple.bj', '${C1}', false),
      ('${CCS2}', 'ccs', 'Luc KOUASSI', 'ccs2@exemple.bj', '${C2}', false);
  `);

  const ccs1Rec = await enregistrerImmediat({
    reference: 'CCS-1', type: 'ccs', circo: C1, est_ccs: true, utilisateur: CCS1,
    fiche: { matricule: '888888', nom_prenoms: 'Paul AGBOSSOU', fonction: 'CCS', service_occupe: 'Direction de la circonscription' },
  });
  const ccs2Rec = await enregistrerImmediat({
    reference: 'CCS-2', type: 'ccs', circo: C2, est_ccs: true, utilisateur: CCS2,
    fiche: { matricule: '888889', nom_prenoms: 'Luc KOUASSI', fonction: 'CCS', service_occupe: 'Direction de la circonscription' },
  });
  const bur1Rec = await enregistrerImmediat({
    reference: 'BUR-1', type: 'agent_cs', circo: C1, est_ccs: false,
    fiche: { matricule: '777777', nom_prenoms: 'Marc HOUNKPONOU', fonction: 'Secrétaire', service_occupe: 'Secrétariat' },
  });
  const dir1Rec = await enregistrerImmediat({
    reference: 'DIR-1', type: 'directeur', circo: C1, ecole: E1, classe: null, utilisateur: DIR1,
    fiche: { matricule: '555555', nom_prenoms: 'Jean ZINSOU', fonction: 'Directeur', assure_cours: false },
  });
  attendu(!!ccs1Rec.personnelId && !!bur1Rec.personnelId && !!dir1Rec.personnelId, 'CCS, Agent CS et Directeur enregistrés immédiatement (valide_par NULL)');

  try {
    await enregistrerImmediat({
      reference: 'DIR-1B', type: 'directeur', circo: C1, ecole: E1, classe: null,
      fiche: { matricule: '555556', nom_prenoms: 'Doublon DIR', fonction: 'Directeur', assure_cours: false },
    });
    attendu(false, 'Un seul directeur actif par école');
  } catch (err) {
    attendu(err.message.includes('idx_personnel_directeur_par_ecole'), 'Un seul directeur actif par école', err.message);
  }

  try {
    await enregistrerImmediat({
      reference: 'CCS-1B', type: 'ccs', circo: C1, est_ccs: true,
      fiche: { matricule: '888890', nom_prenoms: 'Doublon CCS', fonction: 'CCS', service_occupe: 'Direction' },
    });
    attendu(false, 'Un seul CCS actif par circonscription');
  } catch (err) {
    attendu(err.message.includes('idx_personnel_ccs_par_circonscription'), 'Un seul CCS actif par circonscription', err.message);
  }

  console.log('\n== Inscription et validation enseignant ==');
  const ens1 = await ajouterInscription({ reference: 'ENS-1', type: 'enseignant', circo: C1, ecole: E1, classe: CP });
  q = sqlInscription({ reference: 'ENS-1bis', type: 'enseignant', circo: C1, ecole: E1, classe: CI, fiche: { matricule: '123456' } });
  e = await erreur(db, q.sql, q.params);
  attendu(e && e.includes('idx_inscriptions_matricule_en_attente'), 'Doublon de matricule en attente refusé (123456 = 12 3456)', e);

  const ens2 = await ajouterInscription({ reference: 'ENS-2', type: 'enseignant', circo: C2, ecole: E2, classe: M1, fiche: { matricule: '999999', nom_prenoms: 'Awa DOSSOU', genre: 'F' } });

  await enTantQue(RH, 'authenticated');
  e = await erreur(db, "select public.decider_inscription($1, 'confirmee')", [ens1]);
  attendu(e && e.includes('HORS_PERIMETRE'), 'RH : ne valide pas les enseignants (validation Directeur uniquement)', e);

  await enTantQue(CCS1, 'authenticated');
  e = await erreur(db, "select public.decider_inscription($1, 'confirmee')", [ens1]);
  attendu(e && e.includes('HORS_PERIMETRE'), 'CCS : ne valide pas les enseignants', e);
  r = await db.query('select count(*)::int as n from public.personnel');
  attendu(r.rows[0].n === 3, 'CCS1 : voit 3 fiches de sa circonscription (CCS1, Agent CS, Dir1)', String(r.rows[0].n));

  await enTantQue(null, 'anon');
  e = await erreur(db, 'select count(*)::int as n from public.inscriptions');
  attendu(e && e.includes('permission denied'), 'Public : lecture des inscriptions refusée', e);
  e = await erreur(db, 'select count(*)::int as n from public.personnel');
  attendu(e && e.includes('permission denied'), 'Public : lecture des effectifs refusée', e);

  await enTantQue(DIR1, 'authenticated');
  r = await db.query("select count(*)::int as n from public.inscriptions where statut = 'en_attente'");
  attendu(r.rows[0].n === 1, 'Directeur : 1 enseignant en attente dans son école', String(r.rows[0].n));
  e = await erreur(db, "select public.decider_inscription($1, 'confirmee')", [ens2]);
  attendu(e && e.includes('HORS_PERIMETRE'), 'Directeur : enseignant d\'une autre école refusé', e);
  e = await erreur(db, "select public.decider_inscription($1, 'rejetee')", [ens1]);
  attendu(e && e.includes('MOTIF_REQUIS'), 'Directeur : rejet sans motif refusé', e);
  const pEns1 = await db.query("select public.decider_inscription($1, 'confirmee') as id", [ens1]);
  attendu(!!pEns1.rows[0].id, 'Directeur : confirmation de l\'enseignant');
  e = await erreur(db, "select public.decider_inscription($1, 'confirmee')", [ens1]);
  attendu(e && e.includes('INSCRIPTION_DEJA_TRAITEE'), 'Directeur : une inscription ne se traite qu\'une fois', e);

  r = await db.query('select count(*)::int as n from public.personnel');
  attendu(r.rows[0].n === 2, 'Directeur : 2 fiches visibles (l\'enseignant confirmé et la sienne)', String(r.rows[0].n));
  r = await db.query("select count(*)::int as n from public.personnel where type_agent in ('ccs', 'agent_cs')");
  attendu(r.rows[0].n === 0, 'Directeur : ne voit pas le personnel du bureau CS', String(r.rows[0].n));

  const ens4 = await ajouterInscription({ reference: 'ENS-4', type: 'enseignant', circo: C1, ecole: E1, classe: CI, fiche: { matricule: '424242', nom_prenoms: 'Faux ENSEIGNANT' } });
  r = await db.query("select public.decider_inscription($1, 'rejetee', $2) as id", [ens4, 'Cette personne ne travaille pas dans cette école.']);
  attendu(r.rows[0].id === null, 'Directeur : rejet avec motif');

  console.log('\n== Effectifs, calculs et vue ==');
  await enTantQue(RH, 'authenticated');
  r = await db.query('select categorie, count(*)::int as n from public.v_personnel where supprime_le is null group by categorie order by categorie');
  const parCat = Object.assign({ bureau_cs: 0, ecole_primaire: 0, ecole_maternelle: 0 }, Object.fromEntries(r.rows.map((x) => [x.categorie, x.n])));
  attendu(parCat.bureau_cs === 3 && parCat.ecole_primaire === 2 && parCat.ecole_maternelle === 0, 'Catégories calculées : 3 bureau (2 CCS + 1 agent CS), 2 primaire', JSON.stringify(parCat));

  r = await db.query("select age, anciennete_generale, anciennete_departement, anciennete_poste, date_retraite, cours_tenu_service, categorie_administrative from public.v_personnel where matricule = '12 3456'");
  const v = r.rows[0];
  attendu(v.age === 41, 'Âge calculé (41 ans en déc. 2026)', String(v.age));
  attendu(v.anciennete_generale === '16 ans 3 mois', 'Ancienneté générale', v.anciennete_generale);
  attendu(v.anciennete_departement === '11 ans 3 mois', 'Ancienneté dans le département', v.anciennete_departement);
  attendu(v.anciennete_poste === '4 ans 3 mois', 'Ancienneté au poste', v.anciennete_poste);
  attendu(v.date_retraite instanceof Date && v.date_retraite.toISOString().slice(0, 10) === '2043-05-02', 'Date de retraite calculée (Loi 2015-19 : 58 ans cat. B)', String(v.date_retraite));
  attendu(v.cours_tenu_service === 'CP', 'Cours tenu', v.cours_tenu_service);
  r = await db.query("select cours_tenu_service from public.v_personnel where matricule = '555555'");
  attendu(r.rows[0].cours_tenu_service === 'Directeur déchargé de cours', 'Directeur déchargé de cours', r.rows[0].cours_tenu_service);

  console.log('\n== Suppression selon périmètre et non-édition directe ==');
  await enTantQue(DIR1, 'authenticated');
  e = await erreur(db, 'update public.personnel set nom_prenoms = $2 where id = $1', [pEns1.rows[0].id, 'Modifié']);
  attendu(e !== null, 'Directeur : modification directe d\'une fiche refusée', e);
  e = await erreur(db, 'select public.supprimer_fiche_personnel($1, $2)', [dir1Rec.personnelId, 'Auto-suppression']);
  attendu(e && e.includes('HORS_PERIMETRE'), 'Directeur : ne peut pas supprimer sa propre fiche', e);
  e = await erreur(db, 'select public.supprimer_fiche_personnel($1, $2)', [pEns1.rows[0].id, '']);
  attendu(e && e.includes('MOTIF_REQUIS'), 'Directeur : suppression sans motif refusée', e);
  await db.query('select public.supprimer_fiche_personnel($1, $2)', [pEns1.rows[0].id, 'Mutation de l\'enseignant confirmée']);
  r = await db.query('select count(*)::int as n from public.personnel where id = $1', [pEns1.rows[0].id]);
  attendu(r.rows[0].n === 0, 'Directeur : la fiche supprimée n\'est plus visible dans ses effectifs');
  await enTantQue(RH, 'authenticated');
  r = await db.query('select supprime_le is not null as supprimee from public.personnel where id = $1', [pEns1.rows[0].id]);
  attendu(r.rows[0].supprimee === true, 'RH : fiche supprimée archivée avec supprime_le');

  // Matricule libéré après suppression
  const ens5 = await ajouterInscription({ reference: 'ENS-5', type: 'enseignant', circo: C1, ecole: E1, classe: CP, fiche: { matricule: '123456' } });
  attendu(!!ens5, 'Après suppression, le matricule peut être soumis à nouveau');

  await enTantQue(CCS1, 'authenticated');
  e = await erreur(db, 'select public.supprimer_fiche_personnel($1, $2)', [ccs1Rec.personnelId, 'Auto-suppression']);
  attendu(e && e.includes('NON_AUTORISE'), 'CCS : ne peut pas supprimer sa propre fiche', e);
  e = await erreur(db, 'select public.supprimer_fiche_personnel($1, $2)', [ccs2Rec.personnelId, 'Autre CS']);
  attendu(e && e.includes('HORS_PERIMETRE'), 'CCS : autre circonscription refusée', e);
  await db.query('select public.supprimer_fiche_personnel($1, $2)', [bur1Rec.personnelId, 'Départ de l\'agent du bureau CS']);
  r = await db.query('select count(*)::int as n from public.personnel where id = $1', [bur1Rec.personnelId]);
  attendu(r.rows[0].n === 0, 'CCS : suppression d\'un agent de son bureau (sort des effectifs actifs)');

  await enTantQue(RH, 'authenticated');
  await db.query('select public.supprimer_fiche_personnel($1, $2)', [ccs2Rec.personnelId, 'Affectation du CCS dans un autre département']);
  r = await db.query('select actif from public.utilisateurs where id = $1', [CCS2]);
  attendu(r.rows[0].actif === false, 'RH : suppression d\'un CCS désactive son compte');

  console.log('\n== Classes fonctionnelles ==');
  await enTantQue(DIR1, 'authenticated');
  e = await erreur(db, 'select public.mettre_a_jour_classes_ecole($1, $2)', [E1, [1, 2, 3, 4, 5, 6, 7]]);
  attendu(e && e.includes('CLASSE_INVALIDE'), 'Directeur : classe maternelle dans école primaire refusée', e);
  e = await erreur(db, 'select public.mettre_a_jour_classes_ecole($1, $2)', [E1, [1]]);
  attendu(e && e.includes('CLASSE_UTILISEE'), 'Directeur : retrait d\'une classe avec inscription en attente refusé', e);
  await db.query('select public.mettre_a_jour_classes_ecole($1, $2)', [E1, [1, 2, 3, 4]]);
  r = await db.query('select count(*)::int as n from public.ecole_classes where ecole_id = $1', [E1]);
  attendu(r.rows[0].n === 4, 'Directeur : ajout de CE1 et CE2', String(r.rows[0].n));

  console.log('\n== Historique ==');
  await enTantQue(RH, 'authenticated');
  r = await db.query('select decision, count(*)::int as n from public.decisions group by decision order by decision');
  const dec = Object.fromEntries(r.rows.map((x) => [x.decision, x.n]));
  attendu(dec.confirmee === 1 && dec.rejetee === 1, 'Décisions enregistrées (enseignants) : 1 confirmation, 1 rejet', JSON.stringify(dec));
  r = await db.query('select count(*)::int as n from public.journal_actions');
  attendu(r.rows[0].n === 6, 'Journal des actions : 1 confirmation, 1 rejet, 3 suppressions, 1 modification de classes', String(r.rows[0].n));

  console.log('\nRésultat : ' + ok + ' réussis, ' + ko + ' échoués');
  process.exit(ko === 0 ? 0 : 1);
})().catch((err) => {
  console.error('ERREUR :', err.message);
  process.exit(2);
});
