// ============================================================================
// Chargeur de données de test pour PGlite
// Utilisé par tests/schema/test_schema.js pour peupler la base avant les tests
// ============================================================================

const fs = require('fs');
const path = require('path');

const SEED_SQL = path.join(__dirname, 'seed_test_data.sql');

async function chargerDonneesTest(db) {
  const sql = fs.readFileSync(SEED_SQL, 'utf8');
  await db.exec(sql);
  console.log('  Données de test chargées avec succès.');
}

module.exports = { chargerDonneesTest };