<template>
  <div class="space-y-6">
    <div class="card">
      <h2 class="text-lg font-semibold text-benne-green mb-4">Effectifs officiels</h2>
      <p class="text-sm text-gray-600 mb-4">
        Consultez les fiches de personnel validées. Seuls les agents de votre périmètre sont visibles.
      </p>

      <div class="flex gap-2 mb-4">
        <select v-model="filtrePerimetre" class="input-field">
          <option value="tout">Tout le département</option>
          <option value="circonscription">Ma circonscription</option>
          <option value="ecole">Mon école</option>
        </select>
        <button class="btn-secondary text-sm" @click="chargerEffectifs">Actualiser</button>
      </div>

      <div v-if="chargement" class="text-center py-4 text-gray-500 text-sm">
        Chargement...
      </div>

      <div v-else-if="erreur" class="bg-red-50 border border-red-200 rounded-md p-4 text-sm text-red-700">
        {{ erreur }}
      </div>

      <div v-else-if="effectifs.length === 0" class="text-center py-8 text-gray-500">
        Aucun agent trouvé pour ce périmètre.
      </div>

      <table v-else class="w-full text-sm border-collapse border border-gray-200">
        <thead>
          <tr class="bg-gray-50">
            <th class="px-3 py-2 text-left border-b border-gray-200 text-gray-600">Nom et prénoms</th>
            <th class="px-3 py-2 text-left border-b border-gray-200 text-gray-600">Matricule</th>
            <th class="px-3 py-2 text-left border-b border-gray-200 text-gray-600">Corps et grade</th>
            <th class="px-3 py-2 text-left border-b border-gray-200 text-gray-600">Fonction</th>
            <th class="px-3 py-2 text-left border-b border-gray-200 text-gray-600">École</th>
            <th class="px-3 py-2 text-left border-b border-gray-200 text-gray-600">Âge</th>
            <th class="px-3 py-2 text-left border-b border-gray-200 text-gray-600">Retraite</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="agent in effectifs" :key="agent.id" class="border-b border-gray-100">
            <td class="px-3 py-2">{{ agent.nom_prenoms }}</td>
            <td class="px-3 py-2">{{ agent.matricule }}</td>
            <td class="px-3 py-2">{{ agent.corps_grade }}</td>
            <td class="px-3 py-2">{{ agent.fonction }}</td>
            <td class="px-3 py-2">{{ agent.ecole_nom || 'Bureau CS' }}</td>
            <td class="px-3 py-2">{{ agent.age }}</td>
            <td class="px-3 py-2">{{ agent.date_retraite || 'Non calculée' }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { supabase } from '../lib/supabase';

const filtrePerimetre = ref('tout');
const effectifs = ref([]);
const chargement = ref(false);
const erreur = ref(null);

async function chargerEffectifs() {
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

onMounted(() => {
  chargerEffectifs();
});
</script>
