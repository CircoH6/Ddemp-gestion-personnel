<template>
  <div class="space-y-8">

    <!-- ========== EN-TÊTE ========== -->
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-2">
      <div>
        <h2 class="text-page-title font-semibold text-text-primary">Circonscriptions scolaires</h2>
        <p class="text-text-secondary text-base">
          Liste des circonscriptions du département de l'Ouémé.
        </p>
      </div>
    </div>

    <!-- ========== ÉTATS ========== -->
    <div v-if="chargement" class="flex items-center justify-center py-12">
      <p class="text-text-secondary text-base">Chargement des circonscriptions&hellip;</p>
    </div>

    <div v-else-if="erreur" class="alert alert-error">
      {{ erreur }}
    </div>

    <div v-else-if="circonscriptions.length === 0" class="card p-12 text-center">
      <p class="text-2xl mb-3">🗺️</p>
      <h3 class="text-section-title font-semibold text-text-primary mb-2">Aucune circonscription</h3>
      <p class="text-text-secondary text-base">
        Aucune circonscription n'est enregistrée pour le moment.
      </p>
    </div>

    <!-- ========== LISTE ========== -->
    <table v-else class="table">
      <thead>
        <tr>
          <th>Nom de la circonscription</th>
          <th class="w-64">Statut</th>
          <th class="w-64 text-center">Écoles</th>
          <th class="w-64 text-center">Personnel</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="c in circonscriptions" :key="c.id">
          <td class="font-medium text-text-primary">{{ c.nom }}</td>
          <td>
            <span class="badge badge-confirmee">Active</span>
          </td>
          <td class="text-center">
            <span class="text-xl font-semibold text-text-primary">{{ ecolesParCirconscription[c.id] }}</span>
          </td>
          <td class="text-center">
            <span class="text-xl font-semibold text-text-primary">{{ personnelParCirconscription[c.id] }}</span>
          </td>
        </tr>
      </tbody>
    </table>

  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { supabase } from '../lib/supabase';

const circonscriptions = ref([]);
const chargement = ref(false);
const erreur = ref(null);

const ecolesParCirconscription = {};
const personnelParCirconscription = {};

async function chargerDonnees() {
  chargement.value = true;
  try {
    const { data, error } = await supabase
      .from('circonscriptions')
      .select('*')
      .order('nom');

    if (error) throw error;
    circonscriptions.value = data || [];

    // Compter les écoles par circonscription
    const { data: ecoles } = await supabase
      .from('ecoles')
      .select('circonscription_id')
      .eq('actif', true);

    if (ecoles) {
      ecoles.forEach((e) => {
        ecolesParCirconscription[e.circonscription_id] = (ecolesParCirconscription[e.circonscription_id] || 0) + 1;
      });
    }

    // Compter le personnel par circonscription
    const { data: personnel } = await supabase
      .from('personnel')
      .select('circonscription_id')
      .is('supprime_le', null);

    if (personnel) {
      personnel.forEach((p) => {
        personnelParCirconscription[p.circonscription_id] = (personnelParCirconscription[p.circonscription_id] || 0) + 1;
      });
    }
  } catch (err) {
    erreur.value = err.message || 'Impossible de charger les circonscriptions.';
  } finally {
    chargement.value = false;
  }
}

onMounted(() => {
  chargerDonnees();
});
</script>
