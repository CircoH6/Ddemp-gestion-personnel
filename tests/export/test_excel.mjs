import assert from 'node:assert/strict';
import ExcelJS from 'exceljs';

// Test unitaire de génération Excel 26 colonnes (environnement Node)
// On vérifie la structure complète produite par ExcelJS en simulant Blob/URL minimal.
let capturedBuffer = null;
globalThis.Blob = class FakeBlob {
  constructor(parts) {
    capturedBuffer = parts[0];
  }
};
globalThis.URL = {
  createObjectURL: () => 'blob:test',
  revokeObjectURL: () => {},
};
globalThis.document = {
  createElement: () => ({ click() {}, set href(_) {}, set download(_) {} }),
  body: { appendChild() {}, removeChild() {} },
};

const { exporterCahierControle } = await import('../../src/lib/exportExcel.js');

const sampleAgents = [
  {
    categorie: 'bureau_cs',
    nom_prenoms: 'AGBOSSOU Paul',
    matricule: '888888',
    nom_epoux: null,
    genre: 'M',
    corps_grade: 'Inspecteur',
    statut_actuel: 'Permanent',
    statut_ancien: 'Instituteur',
    fonction: 'CCS',
    cours_tenu_service: 'Direction de la circonscription',
    anciennete_generale: '20 ans 2 mois',
    anciennete_departement: '10 ans 1 mois',
    anciennete_poste: '3 ans',
    age: 50,
    date_naissance: '1976-04-10',
    date_premiere_prise_service: '2006-10-01',
    date_arrivee_poste: '2023-10-01',
    date_arrivee_departement: '2016-10-01',
    date_retraite: '2036-04-10',
    departements_servis: 'Atlantique, Ouémé',
    annee_cap: 2008,
    notes_evaluation: { '2022': '17', '2023': '18', '2024': '18' },
    telephone: '0197000001',
    email: 'paul@exemple.bj',
    observations: 'RAS',
  },
  {
    categorie: 'ecole_maternelle',
    nom_prenoms: 'DOSSOU Awa',
    matricule: '999999',
    genre: 'F',
    corps_grade: 'Instituteur',
    statut_actuel: 'Permanent',
    fonction: 'Enseignant',
    cours_tenu_service: 'Maternelle 1',
    age: 35,
    date_naissance: '1991-01-15',
    date_premiere_prise_service: '2015-09-01',
    date_arrivee_poste: '2022-09-01',
    date_arrivee_departement: '2019-09-01',
    date_retraite: '2049-01-15',
    telephone: '0197000002',
    notes_evaluation: { '2022': '15', '2024': '16' },
  },
  {
    categorie: 'ecole_primaire',
    nom_prenoms: 'ZINSOU Jean',
    matricule: '555555',
    genre: 'M',
    corps_grade: 'Instituteur',
    statut_actuel: 'Permanent',
    fonction: 'Directeur',
    cours_tenu_service: 'Directeur déchargé de cours',
    age: 45,
    date_naissance: '1981-03-20',
    date_premiere_prise_service: '2008-09-01',
    date_arrivee_poste: '2020-09-01',
    date_arrivee_departement: '2014-09-01',
    date_retraite: '2039-03-20',
    telephone: '0197000003',
  },
];

await exporterCahierControle({
  agents: sampleAgents,
  circonscriptionNom: 'CS Porto-Novo 1',
  departement: 'OUEME',
  anneeScolaire: '2026-2027',
  numeroCahier: '01',
  nombreClassesAutorisees: 12,
});

assert.ok(capturedBuffer, 'Le buffer Excel doit être généré');
const wb = new ExcelJS.Workbook();
await wb.xlsx.load(capturedBuffer);
const ws = wb.getWorksheet('Cahier de contrôle');
assert.ok(ws, 'La feuille Cahier de contrôle doit exister');

assert.equal(ws.getCell('B4').value, 'CS : CS Porto-Novo 1');
assert.equal(ws.getCell('J4').value, 'DDEMP : OUEME');
assert.equal(ws.getCell('S5').value, 'Année scolaire : 2026-2027');
assert.equal(ws.getCell('A7').value, 'CAHIER DE CONTRÔLE DU PERSONNEL');
assert.equal(ws.getCell('A9').value, "N° d'ordre");
assert.equal(ws.getCell('G9').value, 'Statut');
assert.equal(ws.getCell('G10').value, 'Actuel');
assert.equal(ws.getCell('H10').value, 'Ancien');
assert.equal(ws.getCell('Z9').value, 'Cbservation');

// Sections & lignes
assert.equal(ws.getCell('A11').value, 'PERSONNEL DU BUREAU DE LA CIRCONSCRIPTION SCOLAIRE');
assert.equal(ws.getCell('A12').value, 1);
assert.equal(ws.getCell('B12').value, 'AGBOSSOU Paul');
assert.equal(ws.getCell('Y12').value, '0197000001 / paul@exemple.bj');
assert.equal(ws.getCell('A13').value, 'PERSONNEL DES ECOLES MATERNENELLES');
assert.equal(ws.getCell('A14').value, 1);
assert.equal(ws.getCell('B14').value, 'DOSSOU Awa');
assert.equal(ws.getCell('A15').value, 'PERSONNEL DES ECOLES PRIMAIRES');
assert.equal(ws.getCell('A16').value, 1);
assert.equal(ws.getCell('J16').value, 'Directeur déchargé de cours');

console.log('OK : export Excel 26 colonnes conforme au cahier de contrôle.');
