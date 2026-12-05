<template>
  <div class="space-y-6">
    <div class="card">
      <h2 class="text-lg font-semibold text-benne-green mb-4">
        Effectifs officiels
      </h2>
      <p class="text-sm text-gray-600 mb-4">
        Consultez les fiches de personnel validées. Seuls les agents de votre périmètre sont visibles
        (règles d'accès appliquées par la base de données).
      </p>

      <div
        v-if="!isAuthenticated"
        class="bg-gray-50 border border-gray-200 rounded-md p-4 text-sm text-gray-600"
      >
        Connectez-vous pour consulter les effectifs.
      </div>

      <div
        v-else-if="chargement"
        class="text-center py-4 text-gray-500 text-sm"
      >
        Chargement...
      </div>

      <div
        v-else-if="erreur"
        class="bg-red-50 border border-red-200 rounded-md p-4 text-sm text-red-700"
      >
        {{ erreur }}
      </div>

      <div
        v-else-if="effectifs.length === 0"
        class="text-center py-8 text-gray-500"
      >
        Aucun agent trouvé pour ce périmètre.
      </div>

      <table
        v-else
        class="w-full text-sm border-collapse border border-gray-200"
      >
        <caption class="text-left px-3 py-2 text-sm font-medium text-gray-600">
          {{ totalEffectifs }} agent{{ totalEffectifs > 1 ? 's' : '' }} trouvé{{ totalEffectifs > 1 ? 's' : '' }}
        </caption>
        <thead>
          <tr class="bg-gray-50">
            <th class="px-3 py-2 text-left border-b border-gray-200 text-gray-600">
              Nom et prénoms
            </th>
            <th class="px-3 py-2 text-left border-b border-gray-200 text-gray-600">
              Matricule
            </th>
            <th class="px-3 py-2 text-left border-b border-gray-200 text-gray-600">
              Corps et grade
            </th>
            <th class="px-3 py-2 text-left border-b border-gray-200 text-gray-600">
              Fonction
            </th>
            <th class="px-3 py-2 text-left border-b border-gray-200 text-gray-600">
              École
            </th>
            <th class="px-3 py-2 text-left border-b border-gray-200 text-gray-600">
              Âge
            </th>
            <th class="px-3 py-2 text-left border-b border-gray-200 text-gray-600">
              Retraite
            </th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="agent in effectifs"
            :key="agent.id"
            class="border-b border-gray-100 hover:bg-gray-50"
          >
            <td class="px-3 py-2">
              {{ agent.nom_prenoms }}
            </td>
            <td class="px-3 py-2">
              {{ agent.matricule }}
            </td>
            <td class="px-3 py-2">
              {{ agent.corps_grade }}
            </td>
            <td class="px-3 py-2">
              {{ agent.fonction }}
            </td>
            <td class="px-3 py-2">
              {{ agent.ecole_nom || 'Bureau CS' }}
            </td>
            <td class="px-3 py-2">
              {{ agent.age }}
            </td>
            <td class="px-3 py-2">
              {{ agent.date_retraite || 'Non calculée' }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, watch, computed } from 'vue';
import { supabase } from '../lib/supabase';
import { useAuth } from '../stores/auth';

const { isAuthenticated } = useAuth();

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
    // Lecture via la vue v_personnel avec les règles RLS appliquées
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

// Recharger quand l'authentification change
watch(() => isAuthenticated.value, () => {
  chargerEffectifs();
});
</script>
