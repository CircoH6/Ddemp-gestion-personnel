<template>
  <div class="space-y-8">

    <!-- ========== EN-TÊTE ========== -->
    <div>
      <h2 class="text-page-title font-semibold text-text-primary">Paramètres de la plateforme</h2>
      <p class="text-text-secondary text-base">
        Configurez les listes de valeurs et les paramètres généraux.
      </p>
    </div>

    <!-- ========== LISTES DE VALEURS ========== -->
    <div class="card p-6">
      <h3 class="text-section-title font-semibold text-text-primary mb-5">Listes de valeurs</h3>
      <p class="text-text-secondary text-base mb-6">
        Ces listes alimentent les formulaires d'inscription. Elles sont gérées par le RH.
      </p>

      <div v-if="chargementReferentiels" class="flex items-center justify-center py-8">
        <p class="text-text-secondary text-base">Chargement&hellip;</p>
      </div>

      <div v-else-if="erreurReferentiels" class="alert alert-error">
        {{ erreurReferentiels }}
      </div>

      <div v-else class="grid md:grid-cols-2 gap-6">
        <div v-for="(items, type) in referentielsParType" :key="type" class="card p-5">
          <h4 class="text-label font-semibold text-text-primary mb-3">{{ libelleType(type) }}</h4>
          <ul class="space-y-3">
            <li v-for="(item, index) in items" :key="index" class="flex items-center justify-between p-2 rounded-md bg-background-secondary">
              <span class="text-base text-text-primary">{{ item.libelle }}</span>
              <span class="text-xs text-text-secondary">Ordre {{ item.ordre }}</span>
            </li>
            <li v-if="items.length === 0" class="py-3 text-center text-text-secondary text-sm">
              Aucune valeur saisie
            </li>
          </ul>
        </div>
      </div>
    </div>

    <!-- ========== PARAMÈTRES GÉNÉRAUX ========== -->
    <div class="card p-6">
      <h3 class="text-section-title font-semibold text-text-primary mb-5">Paramètres généraux</h3>

      <div class="space-y-5">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-base font-medium text-text-primary">Année scolaire</p>
            <p class="text-xs text-text-secondary">Affichée dans les exports et en-têtes</p>
          </div>
          <div class="text-base font-medium text-text-primary">{{ parametres.annee_scolaire }}</div>
        </div>

        <div class="flex items-center justify-between pt-4 border-t border-border">
          <div>
            <p class="text-base font-medium text-text-primary">Règle de retraite</p>
            <p class="text-xs text-text-secondary">Loi n° 2015-19, code des pensions</p>
          </div>
          <div class="text-left">
            <p class="text-base font-medium text-text-primary">A: 60 ans · B: 58 ans · C: 55 ans · D: 55 ans</p>
          </div>
        </div>
      </div>
    </div>

  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { supabase } from '../lib/supabase';

const referentielsParType = ref({});
const chargementReferentiels = ref(false);
const erreurReferentiels = ref(null);

const parametres = ref({
  annee_scolaire: '2026-2027',
});

const typesReferentiel = [
  'statut_actuel',
  'statut_ancien',
  'corps_grade',
  'fonction_bureau',
  'fonction_ecole',
];

async function chargerReferentiels() {
  chargementReferentiels.value = true;
  try {
    const { data, error } = await supabase
      .from('referentiels')
      .select('type, libelle, ordre')
      .eq('actif', true)
      .order('ordre');

    if (error) throw error;

    typesReferentiel.forEach((t) => {
      referentielsParType.value[t] = (data || []).filter((item) => item.type === t);
    });
  } catch (err) {
    erreurReferentiels.value = err.message || 'Impossible de charger les listes de valeurs.';
  } finally {
    chargementReferentiels.value = false;
  }
}

function libelleType(type) {
  const libelles = {
    statut_actuel: 'Statuts actuels',
    statut_ancien: 'Statuts anciens',
    corps_grade: 'Corps et grades',
    fonction_bureau: 'Fonctions bureau',
    fonction_ecole: 'Fonctions écoles',
  };
  return libelles[type] || type;
}

onMounted(() => {
  chargerReferentiels();
});
</script>
