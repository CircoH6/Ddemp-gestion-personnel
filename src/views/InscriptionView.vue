<template>
  <div class="space-y-6">
    <div class="card">
      <h2 class="text-lg font-semibold text-benne-green mb-4">Inscription d'un agent</h2>
      <p class="text-sm text-gray-600 mb-4">
        Sélectionnez le type d'agent à inscrire. Chaque type dispose d'un lien public dédié.
        Les données sont transmises de manière sécurisée à la fonction serveur
        <code class="bg-gray-100 px-1 py-0.5 rounded text-xs">soumettre-inscription</code>.
      </p>

      <!-- Sélecteur de type -->
      <div class="grid md:grid-cols-3 gap-4 mb-6">
        <button
          v-for="type in inscriptionTypes"
          :key="type.id"
          @click="selectionnerType(type.id)"
          :class="[
            'p-4 rounded-lg border transition-colors cursor-pointer text-left',
            selectedType === type.id
              ? 'border-benne-blue-300 bg-blue-50 text-blue-700 shadow-sm'
              : 'border-gray-200 text-gray-600 hover:bg-gray-50',
          ]"
        >
          <div class="font-semibold">{{ type.label }}</div>
          <div class="text-xs text-gray-500 mt-1">{{ type.desc }}</div>
        </button>
      </div>

      <!-- Formulaire -->
      <div v-if="selectedType" class="space-y-4">
        <form @submit.prevent="soumettreInscription" class="space-y-6">

          <!-- Champ type (caché, informatif) -->
          <div>
            <label class="label-field">Type d'inscription</label>
            <input
              type="text"
              class="input-field bg-gray-50"
              :value="typeLabel"
              readonly
            />
          </div>

          <!-- Identité -->
          <fieldset class="border border-gray-200 rounded-lg p-4">
            <legend class="text-sm font-semibold text-gray-700 px-2">Identité</legend>

            <div class="grid md:grid-cols-2 gap-4">
              <div>
                <label class="label-field">Nom et prénoms <span class="text-red-500">*</span></label>
                <input
                  type="text"
                  v-model="form.nom_prenoms"
                  class="input-field"
                  placeholder="Ex: Kossi ADJOVI"
                  required
                />
              </div>
              <div>
                <label class="label-field">Numéro de matricule <span class="text-red-500">*</span></label>
                <input
                  type="text"
                  v-model="form.matricule"
                  class="input-field"
                  placeholder="Ex: 12 3456"
                  required
                />
              </div>
            </div>

            <div class="grid md:grid-cols-4 gap-4">
              <div>
                <label class="label-field">Genre <span class="text-red-500">*</span></label>
                <select v-model="form.genre" class="input-field" required>
                  <option value="M">Masculin</option>
                  <option value="F">Féminin</option>
                </select>
              </div>
              <div>
                <label class="label-field">Nom de l'époux</label>
                <input type="text" v-model="form.nom_epoux" class="input-field" />
              </div>
              <div>
                <label class="label-field">Date de naissance <span class="text-red-500">*</span></label>
                <input type="date" v-model="form.date_naissance" class="input-field" required />
              </div>
              <div>
                <label class="label-field">Téléphone <span class="text-red-500">*</span></label>
                <input
                  type="tel"
                  v-model="form.telephone"
                  class="input-field"
                  placeholder="Ex: 01 23 45 67 89"
                  required
                />
              </div>
            </div>

            <div>
              <label class="label-field">Adresse électronique</label>
              <input type="email" v-model="form.email" class="input-field" />
            </div>
          </fieldset>

          <!-- Situation professionnelle -->
          <fieldset class="border border-gray-200 rounded-lg p-4">
            <legend class="text-sm font-semibold text-gray-700 px-2">Situation professionnelle</legend>

            <div class="grid md:grid-cols-3 gap-4">
              <div>
                <label class="label-field">Corps et grade <span class="text-red-500">*</span></label>
                <select v-model="form.corps_grade" class="input-field" required>
                  <option v-for="cg in referentiels.corps_grade" :key="cg" :value="cg">{{ cg }}</option>
                  <option value="">Autre (saisir manuellement)</option>
                </select>
              </div>
              <div>
                <label class="label-field">Statut actuel <span class="text-red-500">*</span></label>
                <select v-model="form.statut_actuel" class="input-field" required>
                  <option v-for="s in referentiels.statut_actuel" :key="s" :value="s">{{ s }}</option>
                  <option value="">Autre</option>
                </select>
              </div>
              <div>
                <label class="label-field">Ancien statut</label>
                <select v-model="form.statut_ancien" class="input-field">
                  <option value="">Aucun</option>
                  <option v-for="s in referentiels.statut_ancien" :key="s" :value="s">{{ s }}</option>
                </select>
              </div>
            </div>

            <div class="grid md:grid-cols-2 gap-4">
              <div>
                <label class="label-field">Fonction <span class="text-red-500">*</span></label>
                <select v-model="form.fonction" class="input-field" required>
                  <option v-for="f in referentiels.fonctions" :key="f" :value="f">{{ f }}</option>
                  <option value="">Autre</option>
                </select>
              </div>
              <div v-if="afficheAssureCours">
                <label class="label-field">Assure des cours ?</label>
                <select v-model="form.assure_cours" class="input-field">
                  <option value="false">Non</option>
                  <option value="true">Oui</option>
                </select>
              </div>
            </div>
          </fieldset>

          <!-- Dates et ancienneté -->
          <fieldset class="border border-gray-200 rounded-lg p-4">
            <legend class="text-sm font-semibold text-gray-700 px-2">Dates et ancienneté</legend>

            <div class="grid md:grid-cols-3 gap-4">
              <div>
                <label class="label-field">Première prise de service <span class="text-red-500">*</span></label>
                <input type="date" v-model="form.date_premiere_prise_service" class="input-field" required />
              </div>
              <div>
                <label class="label-field">Arrivée au poste <span class="text-red-500">*</span></label>
                <input type="date" v-model="form.date_arrivee_poste" class="input-field" required />
              </div>
              <div>
                <label class="label-field">Arrivée dans le département <span class="text-red-500">*</span></label>
                <input type="date" v-model="form.date_arrivee_departement" class="input-field" required />
              </div>
            </div>

            <div>
              <label class="label-field">Départements servis</label>
              <input type="text" v-model="form.departements_servis" class="input-field" placeholder="Ex: Ouémé, Atlantique" />
            </div>

            <div class="grid md:grid-cols-2 gap-4">
              <div>
                <label class="label-field">Année d'obtention du CAP</label>
                <input type="number" v-model="form.annee_cap" class="input-field" min="1950" max="2100" />
              </div>
            </div>
          </fieldset>

          <!-- Affectation -->
          <fieldset class="border border-gray-200 rounded-lg p-4">
            <legend class="text-sm font-semibold text-gray-700 px-2">Affectation</legend>

            <div v-if="afficheCirconscription" class="mb-4">
              <label class="label-field">Circonscription <span class="text-red-500">*</span></label>
              <select
                v-model="form.circonscription_id"
                class="input-field"
                @change="chargerEcoles"
                required
              >
                <option value="">Sélectionner...</option>
                <option v-for="c in circonscriptions" :key="c.id" :value="c.id">{{ c.nom }}</option>
              </select>
            </div>

            <div v-if="afficheEcole" class="mb-4">
              <label class="label-field">École <span class="text-red-500">*</span></label>
              <select
                v-model="form.ecole_id"
                class="input-field"
                @change="chargerClassesEcole"
                required
              >
                <option value="">Sélectionner d'abord une circonscription...</option>
                <option v-for="e in ecoles" :key="e.id" :value="e.id">{{ e.nom }} ({{ e.type_etablissement }})</option>
              </select>
            </div>

            <div v-if="afficheClasse" class="mb-4">
              <label class="label-field">Classe tenue <span class="text-red-500">*</span></label>
              <select v-model="form.ecole_classe_id" class="input-field" required>
                <option value="">Sélectionner d'abord une école...</option>
                <option v-for="cl in classesEcole" :key="cl.id" :value="cl.id">
                  {{ cl.classes_standards?.code || cl.code }} — {{ cl.classes_standards?.libelle || cl.libelle }}
                </option>
              </select>
            </div>

            <div v-if="afficheCcs">
              <div class="flex items-center gap-2">
                <input type="checkbox" v-model="form.est_ccs" id="est_ccs" />
                <label for="est_ccs" class="text-sm font-medium">C'est le CCS de la circonscription</label>
              </div>
            </div>
          </fieldset>

          <!-- Observations -->
          <div>
            <label class="label-field">Observations</label>
            <textarea v-model="form.observations" class="input-field" rows="3"></textarea>
          </div>

          <button type="submit" class="btn-primary w-full md:w-auto" :disabled="soumissionEnCours">
            {{ soumissionEnCours ? 'Enregistrement...' : 'Soumettre l\'inscription' }}
          </button>
        </form>
      </div>
    </div>

    <!-- Résultat -->
    <div v-if="submissionResult" class="card border-green-200 bg-green-50 p-4">
      <h3 class="font-semibold text-green-800 mb-2">Inscription enregistrée</h3>
      <p class="text-sm text-green-700">
        Référence : <strong>{{ submissionResult.reference }}</strong> — Statut : en attente de validation.
      </p>
      <p class="text-xs text-gray-500 mt-2">Un e-mail de confirmation vous sera envoyé lorsque votre fiche sera traitée.</p>
    </div>

    <div v-if="submissionError" class="card border-red-200 bg-red-50 p-4">
      <h3 class="font-semibold text-red-800 mb-2">Erreur</h3>
      <p class="text-sm text-red-700">{{ submissionError }}</p>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { supabase } from '../lib/supabase';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;

const inscriptionTypes = [
  { id: 'enseignant', label: 'Enseignant', desc: 'Personnel enseignant des écoles' },
  { id: 'directeur', label: 'Directeur', desc: 'Directeur d\'école' },
  { id: 'bureau_cs', label: 'Agent du bureau CS', desc: 'Personnel du bureau de la circonscription' },
];

const selectedType = ref(null);
const typeLabel = computed(() => {
  const t = inscriptionTypes.find(x => x.id === selectedType.value);
  return t ? t.label : '';
});

// Affichage conditionnel des sections
const afficheCirconscription = computed(() => selectedType.value !== null);
const afficheEcole = computed(() => selectedType.value === 'enseignant' || selectedType.value === 'directeur');
const afficheClasse = computed(() => selectedType.value === 'enseignant' || (selectedType.value === 'directeur' && form.assure_cours === 'true'));
const afficheAssureCours = computed(() => selectedType.value === 'directeur');
const afficheCcs = computed(() => selectedType.value === 'bureau_cs');

// Données de référence (listes de valeurs — vides par défaut, remplies par le RH)
const referentiels = ref({
  corps_grade: [],
  statut_actuel: [],
  statut_ancien: [],
  fonctions: [],
});

// Données chargées dynamiquement
const circonscriptions = ref([]);
const ecoles = ref([]);
const classesEcole = ref([]);

const form = ref({
  type_inscription: '',
  nom_prenoms: '',
  matricule: '',
  nom_epoux: '',
  genre: 'M',
  date_naissance: '',
  date_premiere_prise_service: '',
  date_arrivee_poste: '',
  date_arrivee_departement: '',
  corps_grade: '',
  statut_actuel: '',
  statut_ancien: '',
  fonction: '',
  service_occupe: '',
  assure_cours: null,
  departements_servis: '',
  annee_cap: null,
  notes_evaluation: {},
  observations: '',
  est_ccs: false,
  circonscription_id: null,
  ecole_id: null,
  ecole_classe_id: null,
});

const soumissionEnCours = ref(false);
const submissionResult = ref(null);
const submissionError = ref(null);

function selectionnerType(id) {
  selectedType.value = id;
  form.value.type_inscription = id;
  // Réinitialiser l'affectation
  form.value.circonscription_id = null;
  form.value.ecole_id = null;
  form.value.ecole_classe_id = null;
  ecoles.value = [];
  classesEcole.value = [];
}

async function chargerDonneesPubliques(type, params = {}) {
  const query = new URLSearchParams({ type, ...params }).toString();
  const res = await fetch(`${SUPABASE_URL}/functions/v1/donnees-publiques?${query}`);
  if (!res.ok) throw new Error('Erreur lors du chargement des données publiques');
  return res.json();
}

async function chargerReferentiels() {
  // Les listes de valeurs sont lues depuis la table referentiels (RLS autorise la lecture)
  try {
    const { data } = await supabase
      .from('referentiels')
      .select('type, libelle')
      .eq('actif', true)
      .order('ordre');

    if (data) {
      for (const item of data) {
        if (item.type === 'corps_grade') referentiels.value.corps_grade.push(item.libelle);
        if (item.type === 'statut_actuel') referentiels.value.statut_actuel.push(item.libelle);
        if (item.type === 'statut_ancien') referentiels.value.statut_ancien.push(item.libelle);
        if (item.type === 'fonction_ecole' || item.type === 'fonction_bureau') referentiels.value.fonctions.push(item.libelle);
      }
    }
  } catch (err) {
    // Les listes peuvent être vides si le RH n'a pas encore saisi les valeurs
    console.warn('Referentiels non disponibles:', err.message);
  }
}

async function chargerCirconscriptions() {
  try {
    const data = await chargerDonneesPubliques('circonscriptions');
    circonscriptions.value = data.circonscriptions || [];
  } catch (err) {
    submissionError.value = err.message;
  }
}

async function chargerEcoles() {
  if (!form.value.circonscription_id) {
    ecoles.value = [];
    classesEcole.value = [];
    return;
  }
  try {
    const data = await chargerDonneesPubliques('ecoles', { circonscription_id: form.value.circonscription_id });
    ecoles.value = data.ecoles || [];
    classesEcole.value = [];
  } catch (err) {
    submissionError.value = err.message;
  }
}

async function chargerClassesEcole() {
  if (!form.value.ecole_id) {
    classesEcole.value = [];
    return;
  }
  try {
    const data = await chargerDonneesPubliques('classes', { ecole_id: form.value.ecole_id });
    classesEcole.value = data.classes || [];
  } catch (err) {
    submissionError.value = err.message;
  }
}

onMounted(async () => {
  await chargerCirconscriptions();
  await chargerReferentiels();
});

async function soumettreInscription() {
  submissionError.value = null;
  submissionResult.value = null;
  soumissionEnCours.value = true;

  // Préparer les données selon le type
  const payload = { ...form.value };

  if (selectedType.value === 'bureau_cs') {
    payload.ecole_id = null;
    payload.ecole_classe_id = null;
    payload.assure_cours = null;
  } else if (selectedType.value === 'directeur') {
    payload.assure_cours = payload.assure_cours === 'true' || payload.assure_cours === true;
    if (!payload.assure_cours) payload.ecole_classe_id = null;
  } else if (selectedType.value === 'enseignant') {
    payload.assure_cours = null;
  }

  // Convertir est_ccs en booléen
  payload.est_ccs = payload.est_ccs === 'true' || payload.est_ccs === true;

  // Convertir annee_cap en nombre
  if (payload.annee_cap) payload.annee_cap = parseInt(String(payload.annee_cap));

  try {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/soumettre-inscription`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.error || 'Erreur lors de la soumission');
    }

    submissionResult.value = data;
    // Réinitialiser le formulaire après succès
    form.value.nom_prenoms = '';
    form.value.matricule = '';
  } catch (err) {
    submissionError.value = err.message || 'Une erreur est survenue lors de la soumission.';
  } finally {
    soumissionEnCours.value = false;
  }
}
</script>
