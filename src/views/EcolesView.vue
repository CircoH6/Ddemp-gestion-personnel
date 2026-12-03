<template>
  <div class="space-y-8">

    <!-- ========== EN-TÊTE ========== -->
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-2">
      <div>
        <h2 class="text-page-title font-semibold text-text-primary">Écoles</h2>
        <p class="text-text-secondary text-base">
          Liste des écoles de votre circonscription.
        </p>
      </div>
    </div>

    <!-- ========== ÉTATS ========== -->
    <div v-if="chargement" class="flex items-center justify-center py-12">
      <p class="text-text-secondary text-base">Chargement des écoles&hellip;</p>
    </div>

    <div v-else-if="erreur" class="alert alert-error">
      {{ erreur }}
    </div>

    <div v-else-if="ecoles.length === 0" class="card p-12 text-center">
      <p class="text-2xl mb-3">🏫</p>
      <h3 class="text-section-title font-semibold text-text-primary mb-2">Aucune école</h3>
      <p class="text-text-secondary text-base">
        Aucune école n'est enregistrée pour le moment.
      </p>
    </div>

    <!-- ========== LISTE ========== -->
    <table v-else class="table">
      <thead>
        <tr>
          <th>Nom de l'école</th>
          <th class="w-56">Type</th>
          <th class="w-64">Circonscription</th>
          <th class="w-64 text-center">Statut</th>
          <th class="w-64 text-center">Personnel</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="e in ecoles" :key="e.id">
          <td class="font-medium text-text-primary">{{ e.nom }}</td>
          <td class="text-text-secondary">
            <span class="badge" :class="e.type_etablissement === 'primaire' ? 'badge-confirmee' : 'badge-en-attente'">
              {{ e.type_etablissement === 'primaire' ? 'Primaire' : 'Maternelle' }}
            </span>
          </td>
          <td class="text-text-secondary">{{ e.circonscription_nom }}</td>
          <td class="text-center">
            <span class="badge badge-confirmee">Active</span>
          </td>
          <td class="text-center">
            <span class="text-xl font-semibold text-text-primary">{{ personnelParEcole[e.id] || 0 }}</span>
          </td>
        </tr>
      </tbody>
    </table>

  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { supabase } from '../lib/supabase';
import { useAuth } from '../stores/auth';

const { isCcs, isDirecteur } = useAuth();

const ecoles = ref([]);
const chargement = ref(false);
const erreur = ref(null);

const personnelParEcole = {};

async function chargerDonnees() {
  chargement.value = true;
  try {
    let query = supabase.from('ecoles').select(`
      *,
      circonscriptions ( nom )
    `).order('nom');

    // Filtrer par circonscription pour le CCS
    if (isCcs.value) {
      // Le CCS voit les écoles de sa circonscription
      const { data: profil } = await supabase
        .from('utilisateurs')
        .select('circonscription_id')
        .eq('id', (await supabase.auth.getSession()).data.session.user.id)
        .single();

      if (profil?.circonscription_id) {
        query = query.eq('circonscription_id', profil.circonscription_id);
      }
    }

    const { data, error } = await query;

    if (error) throw error;
    ecoles.value = data || [];

    // Compter le personnel par école
    const { data: personnel } = await supabase
      .from('personnel')
      .select('ecole_id')
      .is('supprime_le', null);

    if (personnel) {
      personnel.forEach((p) => {
        if (p.ecole_id) {
          personnelParEcole[p.ecole_id] = (personnelParEcole[p.ecole_id] || 0) + 1;
        }
      });
    }
  } catch (err) {
    erreur.value = err.message || 'Impossible de charger les écoles.';
  } finally {
    chargement.value = false;
  }
}

onMounted(() => {
  chargerDonnees();
});
</script>
