import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';

const SOURCE = readFileSync('./src/views/InscriptionView.vue', 'utf8');

describe('InscriptionView (vérifications statiques)', () => {
  it('doit utiliser form.value.assure_cours (pas form.assure_cours)', () => {
    expect(SOURCE).toContain("form.value.assure_cours === true");
    expect(SOURCE).not.toContain("form.assure_cours === 'true'");
  });

  it('doit réinitialiser assure_cours, est_ccs, service_occupe dans selectionnerType', () => {
    expect(SOURCE).toContain("form.value.assure_cours = null");
    expect(SOURCE).toContain("form.value.est_ccs = false");
    expect(SOURCE).toContain("form.value.service_occupe = ''");
  });

  it('doit avoir un champ service_occupe pour bureau_cs non-CCS', () => {
    expect(SOURCE).toContain('Service occupé');
    expect(SOURCE).toContain("form.service_occupe");
  });

  it('doit initialiser email dans le formulaire', () => {
    expect(SOURCE).toContain("email: '',");
  });

  it('doit charger les référentiels via donnees-publiques (pas supabase.from("referentiels"))', () => {
    expect(SOURCE).toContain("chargerDonneesPubliques('referentiels')");
    expect(SOURCE).not.toContain("from('referentiels')");
  });

  it('doit vider les tableaux de referentiels avant remplissage', () => {
    expect(SOURCE).toContain("referentiels.value.corps_grade = []");
    expect(SOURCE).toContain("referentiels.value.statut_actuel = []");
    expect(SOURCE).toContain("referentiels.value.statut_ancien = []");
    expect(SOURCE).toContain("referentiels.value.fonctions = []");
  });

  it('doit proposer un champ de saisie manuelle pour corps_grade "Autre"', () => {
    expect(SOURCE).toContain('__AUTRE__');
    expect(SOURCE).toContain('corps_grade_autre');
  });

  it('doit proposer un champ de saisie manuelle pour statut_actuel "Autre"', () => {
    expect(SOURCE).toContain('statut_actuel_autre');
  });

  it('doit proposer un champ de saisie manuelle pour fonction "Autre"', () => {
    expect(SOURCE).toContain('fonction_autre');
  });

  it('doit avoir des champs de notes_evaluation', () => {
    expect(SOURCE).toContain('notes_evaluation');
    expect(SOURCE).toContain('anneesEvaluation');
  });

  it('doit transmettre le token depuis l URL dans la soumission', () => {
    expect(SOURCE).toContain("urlParams.get('token')");
    expect(SOURCE).toContain('const payload = { ...form.value, token }');
  });
});