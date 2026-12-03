<template>
  <div class="space-y-8">

    <!-- ========== EN-TÊTE DE SECTION ========== -->
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-2">
      <div>
        <h2 class="text-page-title font-semibold text-text-primary">Effectifs du personnel</h2>
        <p class="text-text-secondary text-base">
          Consultez les fiches de personnel validées. Seuls les agents de votre périmètre sont visibles.
        </p>
      </div>

      <div class="flex gap-3">
        <select
          v-model="filtrePerimetre"
          class="input-field w-auto max-w-xs"
          @change="chargerEffectifs"
        >
          <option value="tout">Tout le périmètre</option>
          <option value="ecole">Mon école</option>
        </select>
        <button
          @click="chargerEffectifs"
          class="btn-secondary px-5 py-3"
        >
          Actualiser
        </button>
      </div>
    </div>

    <!-- ========== ÉTATS ========== -->
    <div v-if="!isAuthenticated" class="alert alert-info">
      Connectez-vous pour consulter les effectifs.
    </div>

    <div v-else-if="chargement" class="flex items-center justify-center py-12">
      <p class="text-text-secondary text-base">Chargement des effectifs&hellip;</p>
    </div>

    <div v-else-if="erreur" class="alert alert-error">
      {{ erreur }}
    </div>

    <div v-else-if="effectifs.length === 0" class="card p-12 text-center">
      <p class="text-2xl mb-3">📭</p>
      <h3 class="text-section-title font-semibold text-text-primary mb-2">Aucun agent trouvé</h3>
      <p class="text-text-secondary text-base">
        Aucun personnel ne correspond à votre périmètre actuel.
      </p>
    </div>

    <!-- ========== TABLEAU ========== -->
    <table v-else class="table">
      <caption class="text-left px-4 py-3 text-label font-semibold text-text-secondary bg-background-secondary">
        {{ totalEffectifs }} agent{{ totalEffectifs > 1 ? 's' : '' }}
      </caption>
      <thead>
        <tr>
          <th>Nom et prénoms</th>
          <th class="w-48">Matricule</th>
          <th class="w-56">Corps et grade</th>
          <th class="w-48">Fonction</th>
          <th class="w-56">École</th>
          <th class="w-32 text-center">Âge</th>
          <th class="w-48 text-center">Retraite</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="agent in effectifs" :key="agent.id">
          <td class="font-medium text-text-primary">{{ agent.nom_prenoms }}</td>
          <td class="text-text-secondary">{{ agent.matricule }}</td>
          <td class="text-text-secondary">{{ agent.corps_grade }}</td>
          <td class="text-text-secondary">{{ agent.fonction }}</td>
          <td class="text-text-secondary">{{ agent.ecole_nom || 'Bureau CS' }}</td>
          <td class="text-center font-medium">{{ agent.age }}</td>
          <td class="text-center">
            <span
              :class="[
                'badge',
                agent.date_retraite ? 'badge-confirmee' : 'badge-en-attente',
              ]"
            >
              {{ agent.date_retraite || 'Non calculée' }}
            </span>
          </td>
        </tr>
      </tbody>
    </table>

  </div>
</template>

<script setup>
import { ref, onMounted, watch, computed } from 'vue';
import { supabase } from '../lib/supabase';
import { useAuth } from '../stores/auth';

const { isAuthenticated } = useAuth();

const filtrePerimetre = ref('tout');
const effectifs = ref([]);
const chargement = ref(false);
const erreur = ref(null);

async function chargerEffectifs() {
  if (!isAuthenticated.value) {
    effectifs.value = [];
    chargement.value = false;
    return;
  }

  chargement.value = true;
  erreur.value = null;

  try {
    const { data, error } = await supabase
      .from('v_personnel')
      .select('*')
      .order('nom_prenoms');

    if (error) throw error;
    effectifs.value = data || [];
  } catch (err) {
    erreur.value = err.message || 'Impossible de charger les effectifs.';
  } finally {
    chargement.value = false;
  }
}

const totalEffectifs = computed(() => effectifs.value.length);

onMounted(() => {
  chargerEffectifs();
});

watch(() => isAuthenticated.value, () => {
  chargerEffectifs();
});
</script>
