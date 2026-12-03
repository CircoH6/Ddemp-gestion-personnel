<template>
  <div class="space-y-8">

    <!-- ========== EN-TÊTE ========== -->
    <div>
      <h2 class="text-page-title font-semibold text-text-primary">Exportation Excel</h2>
      <p class="text-text-secondary text-base">
        Exportez le cahier de contrôle du personnel au format Excel.
      </p>
    </div>

    <!-- ========== AVERTISSEMENT ========== -->
    <div class="alert alert-info">
      <p class="text-text-secondary text-base mb-3">
        L'export reprend la structure du cahier de référence : en-tête officiel, 26 colonnes,
        trois sections (bureau CS, écoles maternelles, écoles primaires) et mentions de fin.
      </p>
      <p class="text-xs text-text-secondary">
        Les intitulés du cahier sont conservés tels quels, y compris les coquilles
        (« Cbservation », « ECOLES MATERNENELLES ») pour conformité au modèle de référence.
      </p>
    </div>

    <!-- ========== OPTIONS D'EXPORT ========== -->
    <div class="card p-6">
      <h3 class="text-section-title font-semibold text-text-primary mb-5">Périmètre d'exportation</h3>

      <div class="space-y-4">
        <div class="flex items-center gap-3">
          <input type="radio" v-model="perimetre" value="departement" id="radio-dep" class="w-5 h-5 text-primary border-border rounded focus-visible:ring-primary" />
          <label for="radio-dep" class="text-base font-medium text-text-primary">Tout le département</label>
          <p class="ml-6 text-text-secondary text-sm">Toutes les circonscriptions et écoles</p>
        </div>
        <div class="flex items-center gap-3">
          <input type="radio" v-model="perimetre" value="circonscription" id="radio-circ" class="w-5 h-5 text-primary border-border rounded focus-visible:ring-primary" />
          <label for="radio-circ" class="text-base font-medium text-text-primary">Une circonscription</label>
          <p class="ml-6 text-text-secondary text-sm">Personnel d'une circonscription spécifique</p>
        </div>
        <div class="flex items-center gap-3">
          <input type="radio" v-model="perimetre" value="ecole" id="radio-ecole" class="w-5 h-5 text-primary border-border rounded focus-visible:ring-primary" />
          <label for="radio-ecole" class="text-base font-medium text-text-primary">Une école</label>
          <p class="ml-6 text-text-secondary text-sm">Personnel d'un établissement spécifique</p>
        </div>
      </div>

      <div class="mt-8">
        <button
          @click="exporterExcel"
          class="btn-large"
          :disabled="chargementExport"
        >
          {{ chargementExport ? 'Génération du fichier&hellip;' : 'Générer le fichier Excel' }}
        </button>
      </div>
    </div>

    <!-- ========== RÉSULTAT ========== -->
    <div v-if="resultatExport" class="card p-6 text-center">
      <div class="w-12 h-12 rounded-full bg-success-bg text-success flex items-center justify-center mx-auto mb-4 text-2xl">
        ✓
      </div>
      <h3 class="text-section-title font-semibold text-text-primary mb-2">Export terminé</h3>
      <p class="text-text-secondary text-base mb-4">
        Le fichier a été généré avec succès.
      </p>
      <p class="text-text-secondary text-sm mb-4">
        {{ resultatExport.message }}
      </p>
      <button
        @click="telechargerExport"
        class="btn-primary px-6 py-3"
      >
        Télécharger le fichier
      </button>
    </div>

    <div v-if="erreurExport" class="alert alert-error">
      {{ erreurExport }}
    </div>

  </div>
</template>

<script setup>
import { ref } from 'vue';
import { supabase } from '../lib/supabase';

const perimetre = ref('departement');
const chargementExport = ref(false);
const resultatExport = ref(null);
const erreurExport = ref(null);

async function exporterExcel() {
  chargementExport.value = true;
  erreurExport.value = null;
  resultatExport.value = null;

  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) throw new Error('Non authentifié');

    const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/export-excel`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({ perimetre: perimetre.value }),
    });

    const data = await res.json();

    if (!res.ok) throw new Error(data.error || 'Erreur lors de l\'export');

    resultatExport.value = data;
  } catch (err) {
    erreurExport.value = err.message || 'Erreur lors de l\'exportation.';
  } finally {
    chargementExport.value = false;
  }
}

function telechargerExport() {
  // Le téléchargement serait géré par l'URL de retour de l'Edge function
  // Pour l'instant, on indique que le fichier est prêt
  alert('Le fichier Excel est prêt à être téléchargé.');
}
</script>
