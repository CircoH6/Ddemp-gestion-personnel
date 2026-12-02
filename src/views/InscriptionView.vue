<template>
  <div class="space-y-6">
    <div class="card">
      <h2 class="text-lg font-semibold text-benne-green mb-4">Inscription d'un agent</h2>
      <p class="text-sm text-gray-600 mb-4">
        Sélectionnez le type d'agent à inscrire. Chaque type dispose d'un lien public dédié.
      </p>

      <div class="grid md:grid-cols-3 gap-4">
        <button
          v-for="type in inscriptionTypes"
          :key="type.id"
          @click="selectedType = type.id"
          :class="[
            'p-4 rounded-lg border transition-colors cursor-pointer text-left',
            selectedType === type.id
              ? 'border-benne-blue-300 bg-blue-50 text-blue-700'
              : 'border-gray-200 text-gray-600 hover:bg-gray-50',
          ]"
        >
          <div class="font-semibold">{{ type.label }}</div>
          <div class="text-xs text-gray-500 mt-1">{{ type.desc }}</div>
        </button>
      </div>

      <div v-if="selectedType" class="mt-6">
        <form @submit.prevent="soumettreInscription" class="space-y-4">
          <div>
            <label class="label-field">Type d'inscription</label>
            <input
              type="text"
              class="input-field"
              :value="selectedTypeLabel"
              readonly
            />
          </div>

          <div class="grid md:grid-cols-2 gap-4">
            <div>
              <label class="label-field">Nom et prénoms <span class="text-red-500">*</span></label>
              <input
                type="text"
                v-model="form.nom_prenoms"
                class="input-field"
                placeholder="Ex: Kossi ADJOVI"
              />
            </div>
            <div>
              <label class="label-field">Numéro de matricule <span class="text-red-500">*</span></label>
              <input
                type="text"
                v-model="form.matricule"
                class="input-field"
                placeholder="Ex: 12 3456"
              />
            </div>
          </div>

          <div>
            <label class="label-field">Genre <span class="text-red-500">*</span></label>
            <select v-model="form.genre" class="input-field">
              <option value="M">Masculin</option>
              <option value="F">Féminin</option>
            </select>
          </div>

          <div class="grid md:grid-cols-3 gap-4">
            <div>
              <label class="label-field">Date de naissance <span class="text-red-500">*</span></label>
              <input type="date" v-model="form.date_naissance" class="input-field" />
            </div>
            <div>
              <label class="label-field">Première prise de service <span class="text-red-500">*</span></label>
              <input type="date" v-model="form.date_premiere_prise_service" class="input-field" />
            </div>
            <div>
              <label class="label-field">Arrivée au poste <span class="text-red-500">*</span></label>
              <input type="date" v-model="form.date_arrivee_poste" class="input-field" />
            </div>
          </div>

          <div>
            <label class="label-field">Corps et grade <span class="text-red-500">*</span></label>
            <input type="text" v-model="form.corps_grade" class="input-field" placeholder="Ex: Instituteur" />
          </div>

          <div>
            <label class="label-field">Fonction <span class="text-red-500">*</span></label>
            <input type="text" v-model="form.fonction" class="input-field" placeholder="Ex: Enseignant" />
          </div>

          <div>
            <label class="label-field">Téléphone <span class="text-red-500">*</span></label>
            <input type="tel" v-model="form.telephone" class="input-field" placeholder="Ex: 01 23 45 67 89" />
          </div>

          <button type="submit" class="btn-primary w-full md:w-auto">
            Soumettre l'inscription
          </button>
        </form>
      </div>
    </div>

    <div v-if="submissionResult" class="card border-green-200 bg-green-50">
      <h3 class="font-semibold text-green-800 mb-2">Inscription enregistrée</h3>
      <p class="text-sm text-green-700">
        Référence : <strong>{{ submissionResult.reference }}</strong>. Votre inscription est en attente de validation.
      </p>
    </div>

    <div v-if="submissionError" class="card border-red-200 bg-red-50">
      <h3 class="font-semibold text-red-800 mb-2">Erreur</h3>
      <p class="text-sm text-red-700">{{ submissionError }}</p>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue';
import { supabase } from '../lib/supabase';

const inscriptionTypes = [
  { id: 'enseignant', label: 'Enseignant', desc: 'Personnel enseignant des écoles' },
  { id: 'directeur', label: 'Directeur', desc: 'Directeur d\'école' },
  { id: 'bureau_cs', label: 'Agent du bureau CS', desc: 'Personnel du bureau de la circonscription' },
];

const selectedType = ref(null);
const selectedTypeLabel = computed(() => {
  const t = inscriptionTypes.find(x => x.id === selectedType.value);
  return t ? t.label : '';
});

const form = ref({
  type_inscription: '',
  nom_prenoms: '',
  matricule: '',
  genre: 'M',
  date_naissance: '',
  date_premiere_prise_service: '',
  date_arrivee_poste: '',
  date_arrivee_departement: '',
  corps_grade: '',
  statut_actuel: '',
  fonction: '',
  service_occupe: '',
  assure_cours: null,
  departements_servis: '',
  annee_cap: null,
  notes_evaluation: {},
  observations: '',
  est_ccs: false,
});

const submissionResult = ref(null);
const submissionError = ref(null);

async function soumettreInscription() {
  submissionError.value = null;
  submissionResult.value = null;

  form.value.type_inscription = selectedType.value;
  form.value.date_arrivee_departement = form.value.date_arrivee_poste;

  try {
    const { data, error } = await supabase.functions.invoke('soumettre-inscription', {
      body: form.value,
    });

    if (error) throw error;
    submissionResult.value = data;
  } catch (err) {
    submissionError.value = err.message || 'Une erreur est survenue lors de la soumission.';
  }
}
</script>
