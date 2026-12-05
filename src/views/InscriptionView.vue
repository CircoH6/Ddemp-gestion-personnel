<template>
  <div class="space-y-6">
    <div class="card">
      <h2 class="text-lg font-semibold text-benne-green mb-4">
        Inscription d'un agent
      </h2>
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
          :class="[
            'p-4 rounded-lg border transition-colors cursor-pointer text-left',
            selectedType === type.id
              ? 'border-blue-300 bg-blue-50 text-blue-700 shadow-sm'
              : 'border-gray-200 text-gray-600 hover:bg-gray-50',
          ]"
          @click="selectionnerType(type.id)"
        >
          <div class="font-semibold">
            {{ type.label }}
          </div>
          <div class="text-xs text-gray-500 mt-1">
            {{ type.desc }}
          </div>
        </button>
      </div>

      <!-- Formulaire -->
      <div
        v-if="selectedType"
        class="space-y-4"
      >
        <form
          class="space-y-6"
          @submit.prevent="soumettreInscription"
        >
          <!-- Champ type (caché, informatif) -->
          <div>
            <label class="label-field">Type d'inscription</label>
            <input
              type="text"
              class="input-field bg-gray-50"
              :value="typeLabel"
              readonly
            >
          </div>

          <!-- Identité -->
          <fieldset class="border border-gray-200 rounded-lg p-4">
            <legend class="text-sm font-semibold text-gray-700 px-2">
              Identité
            </legend>

            <div class="grid md:grid-cols-2 gap-4">
              <div>
                <label class="label-field">Nom et prénoms <span class="text-red-500">*</span></label>
                <input
                  v-model="form.nom_prenoms"
                  type="text"
                  class="input-field"
                  placeholder="Ex: Kossi ADJOVI"
                  required
                >
              </div>
              <div>
                <label class="label-field">Numéro de matricule <span class="text-red-500">*</span></label>
                <input
                  v-model="form.matricule"
                  type="text"
                  class="input-field"
                  placeholder="Ex: 12 3456"
                  required
                >
              </div>
            </div>

            <div class="grid md:grid-cols-4 gap-4">
              <div>
                <label class="label-field">Genre <span class="text-red-500">*</span></label>
                <select
                  v-model="form.genre"
                  class="input-field"
                  required
                >
                  <option value="M">
                    Masculin
                  </option>
                  <option value="F">
                    Féminin
                  </option>
                </select>
              </div>
              <div>
                <label class="label-field">Nom de l'époux</label>
                <input
                  v-model="form.nom_epoux"
                  type="text"
                  class="input-field"
                >
              </div>
              <div>
                <label class="label-field">Date de naissance <span class="text-red-500">*</span></label>
                <input
                  v-model="form.date_naissance"
                  type="date"
                  class="input-field"
                  required
                >
              </div>
              <div>
                <label class="label-field">Téléphone <span class="text-red-500">*</span></label>
                <input
                  v-model="form.telephone"
                  type="tel"
                  class="input-field"
                  placeholder="Ex: 01 23 45 67 89"
                  required
                >
              </div>
            </div>

            <div>
              <label class="label-field">Adresse électronique</label>
              <input
                v-model="form.email"
                type="email"
                class="input-field"
              >
            </div>
          </fieldset>

          <!-- Situation professionnelle -->
          <fieldset class="border border-gray-200 rounded-lg p-4">
            <legend class="text-sm font-semibold text-gray-700 px-2">
              Situation professionnelle
            </legend>

            <div class="grid md:grid-cols-3 gap-4">
              <div>
                <label class="label-field">Corps et grade <span class="text-red-500">*</span></label>
                <select
                  v-model="form.corps_grade"
                  class="input-field"
                  required
                  @change="onCorpsGradeChange"
                >
                  <option
                    v-for="cg in referentiels.corps_grade"
                    :key="cg"
                    :value="cg"
                  >
                    {{ cg }}
                  </option>
                  <option value="__AUTRE__">
                    Autre (saisir manuellement)
                  </option>
                </select>
                <div
                  v-if="form.corps_grade === '__AUTRE__'"
                  class="mt-2"
                >
                  <input
                    v-model="form.corps_grade_autre"
                    type="text"
                    class="input-field"
                    placeholder="Saisir le corps et grade"
                  >
                </div>
              </div>
              <div>
                <label class="label-field">Statut actuel <span class="text-red-500">*</span></label>
                <select
                  v-model="form.statut_actuel"
                  class="input-field"
                  required
                  @change="onStatutActuelChange"
                >
                  <option
                    v-for="s in referentiels.statut_actuel"
                    :key="s"
                    :value="s"
                  >
                    {{ s }}
                  </option>
                  <option value="__AUTRE__">
                    Autre (saisir manuellement)
                  </option>
                </select>
                <div
                  v-if="form.statut_actuel === '__AUTRE__'"
                  class="mt-2"
                >
                  <input
                    v-model="form.statut_actuel_autre"
                    type="text"
                    class="input-field"
                    placeholder="Saisir le statut actuel"
                  >
                </div>
              </div>
              <div>
                <label class="label-field">Ancien statut</label>
                <select
                  v-model="form.statut_ancien"
                  class="input-field"
                >
                  <option value="">
                    Aucun
                  </option>
                  <option
                    v-for="s in referentiels.statut_ancien"
                    :key="s"
                    :value="s"
                  >
                    {{ s }}
                  </option>
                </select>
              </div>
            </div>

            <div class="grid md:grid-cols-2 gap-4">
              <div>
                <label class="label-field">Fonction <span class="text-red-500">*</span></label>
                <select
                  v-model="form.fonction"
                  class="input-field"
                  required
                  @change="onFonctionChange"
                >
                  <option
                    v-for="f in referentiels.fonctions"
                    :key="f"
                    :value="f"
                  >
                    {{ f }}
                  </option>
                  <option value="__AUTRE__">
                    Autre (saisir manuellement)
                  </option>
                </select>
                <div
                  v-if="form.fonction === '__AUTRE__'"
                  class="mt-2"
                >
                  <input
                    v-model="form.fonction_autre"
                    type="text"
                    class="input-field"
                    placeholder="Saisir la fonction"
                  >
                </div>
              </div>
              <div v-if="afficheAssureCours">
                <label class="label-field">Assure des cours ?</label>
                <select
                  v-model="form.assure_cours"
                  class="input-field"
                >
                  <option value="false">
                    Non
                  </option>
                  <option value="true">
                    Oui
                  </option>
                </select>
              </div>
            </div>
          </fieldset>

          <!-- Dates et ancienneté -->
          <fieldset class="border border-gray-200 rounded-lg p-4">
            <legend class="text-sm font-semibold text-gray-700 px-2">
              Dates et ancienneté
            </legend>

            <div class="grid md:grid-cols-3 gap-4">
              <div>
                <label class="label-field">Première prise de service <span class="text-red-500">*</span></label>
                <input
                  v-model="form.date_premiere_prise_service"
                  type="date"
                  class="input-field"
                  required
                >
              </div>
              <div>
                <label class="label-field">Arrivée au poste <span class="text-red-500">*</span></label>
                <input
                  v-model="form.date_arrivee_poste"
                  type="date"
                  class="input-field"
                  required
                >
              </div>
              <div>
                <label class="label-field">Arrivée dans le département <span class="text-red-500">*</span></label>
                <input
                  v-model="form.date_arrivee_departement"
                  type="date"
                  class="input-field"
                  required
                >
              </div>
            </div>

            <div>
              <label class="label-field">Départements servis</label>
              <input
                v-model="form.departements_servis"
                type="text"
                class="input-field"
                placeholder="Ex: Ouémé, Atlantique"
              >
            </div>

            <div class="grid md:grid-cols-2 gap-4">
              <div>
                <label class="label-field">Année d'obtention du CAP</label>
                <input
                  v-model="form.annee_cap"
                  type="number"
                  class="input-field"
                  min="1950"
                  max="2100"
                >
              </div>
            </div>

            <div v-if="anneesEvaluation.length > 0">
              <label class="label-field">Notes d'évaluation</label>
              <div class="grid md:grid-cols-3 gap-4 mt-2">
                <div
                  v-for="annee in anneesEvaluation"
                  :key="annee.annee"
                  class="flex flex-col gap-1"
                >
                  <label class="text-xs text-gray-600">{{ annee.annee }}</label>
                  <input
                    type="text"
                    :value="form.notes_evaluation[String(annee.annee)] || ''"
                    class="input-field"
                    placeholder="Note"
                    @input="(e) => { form.notes_evaluation = { ...form.notes_evaluation, [String(annee.annee)]: e.target.value }; }"
                  >
                </div>
              </div>
            </div>
          </fieldset>

          <!-- Affectation -->
          <fieldset class="border border-gray-200 rounded-lg p-4">
            <legend class="text-sm font-semibold text-gray-700 px-2">
              Affectation
            </legend>

            <div
              v-if="afficheCirconscription"
              class="mb-4"
            >
              <label class="label-field">Circonscription <span class="text-red-500">*</span></label>
              <select
                v-model="form.circonscription_id"
                class="input-field"
                required
                @change="chargerEcoles"
              >
                <option value="">
                  Sélectionner...
                </option>
                <option
                  v-for="c in circonscriptions"
                  :key="c.id"
                  :value="c.id"
                >
                  {{ c.nom }}
                </option>
              </select>
            </div>

            <div
              v-if="afficheEcole"
              class="mb-4"
            >
              <label class="label-field">École <span class="text-red-500">*</span></label>
              <select
                v-model="form.ecole_id"
                class="input-field"
                required
                @change="chargerClassesEcole"
              >
                <option value="">
                  Sélectionner d'abord une circonscription...
                </option>
                <option
                  v-for="e in ecoles"
                  :key="e.id"
                  :value="e.id"
                >
                  {{ e.nom }} ({{ e.type_etablissement }})
                </option>
              </select>
            </div>

            <div
              v-if="afficheClasse"
              class="mb-4"
            >
              <label class="label-field">Classe tenue <span class="text-red-500">*</span></label>
              <select
                v-model="form.ecole_classe_id"
                class="input-field"
                required
              >
                <option value="">
                  Sélectionner d'abord une école...
                </option>
                <option
                  v-for="cl in classesEcole"
                  :key="cl.id"
                  :value="cl.id"
                >
                  {{ cl.classes_standards?.code || cl.code }} — {{ cl.classes_standards?.libelle || cl.libelle }}
                </option>
              </select>
            </div>

            <div v-if="afficheCcs">
              <div class="flex items-center gap-2">
                <input
                  id="est_ccs"
                  v-model="form.est_ccs"
                  type="checkbox"
                >
                <label
                  for="est_ccs"
                  class="text-sm font-medium"
                >C'est le CCS de la circonscription</label>
              </div>
              <div
                v-if="!form.est_ccs"
                class="mt-4"
              >
                <label class="label-field">Service occupé <span class="text-red-500">*</span></label>
                <input
                  v-model="form.service_occupe"
                  type="text"
                  class="input-field"
                  placeholder="Ex: Secrétaire, Comptable"
                  required
                >
              </div>
            </div>
          </fieldset>

          <!-- Observations -->
          <div>
            <label class="label-field">Observations</label>
            <textarea
              v-model="form.observations"
              class="input-field"
              rows="3"
            />
          </div>

          <button
            type="submit"
            class="btn-primary w-full md:w-auto"
            :disabled="soumissionEnCours"
          >
            {{ soumissionEnCours ? 'Enregistrement...' : 'Soumettre l\'inscription' }}
          </button>
        </form>
      </div>
    </div>

    <!-- Résultat -->
    <div
      v-if="submissionResult"
      class="card border-green-200 bg-green-50 p-4"
    >
      <h3 class="font-semibold text-green-800 mb-2">
        Inscription enregistrée
      </h3>
      <p class="text-sm text-green-700">
        Référence : <strong>{{ submissionResult.reference }}</strong> — Statut : en attente de validation.
      </p>
      <p class="text-xs text-gray-500 mt-2">
        Un e-mail de confirmation vous sera envoyé lorsque votre fiche sera traitée.
      </p>
    </div>

    <div
      v-if="submissionError"
      class="card border-red-200 bg-red-50 p-4"
    >
      <h3 class="font-semibold text-red-800 mb-2">
        Erreur
      </h3>
      <p class="text-sm text-red-700">
        {{ submissionError }}
      </p>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';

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
const afficheClasse = computed(() => selectedType.value === 'enseignant' || (selectedType.value === 'directeur' && form.value.assure_cours === true));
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
const anneesEvaluation = ref([]);

const form = ref({
  type_inscription: '',
  nom_prenoms: '',
  matricule: '',
  nom_epoux: '',
  email: '',
  genre: 'M',
  date_naissance: '',
  date_premiere_prise_service: '',
  date_arrivee_poste: '',
  date_arrivee_departement: '',
  corps_grade: '',
  corps_grade_autre: '',
  statut_actuel: '',
  statut_actuel_autre: '',
  statut_ancien: '',
  fonction: '',
  fonction_autre: '',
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

function onCorpsGradeChange() {
  if (form.value.corps_grade !== '__AUTRE__') form.value.corps_grade_autre = '';
}

function onStatutActuelChange() {
  if (form.value.statut_actuel !== '__AUTRE__') form.value.statut_actuel_autre = '';
}

function onFonctionChange() {
  if (form.value.fonction !== '__AUTRE__') form.value.fonction_autre = '';
}

function selectionnerType(id) {
  selectedType.value = id;
  form.value.type_inscription = id;
  // Réinitialiser l'affectation et les champs dépendants du type
  form.value.circonscription_id = null;
  form.value.ecole_id = null;
  form.value.ecole_classe_id = null;
  form.value.assure_cours = null;
  form.value.est_ccs = false;
  form.value.service_occupe = '';
  ecoles.value = [];
  classesEcole.value = [];
  // Vider les messages de résultat/erreur
  submissionResult.value = null;
  submissionError.value = null;
}

async function chargerDonneesPubliques(type, params = {}) {
  const query = new URLSearchParams({ type, ...params }).toString();
  const res = await fetch(`${SUPABASE_URL}/functions/v1/donnees-publiques?${query}`);
  if (!res.ok) throw new Error('Erreur lors du chargement des données publiques');
  return res.json();
}

async function chargerReferentiels() {
  // Charger les référentiels via donnees-publiques (accessible sans session)
  try {
    const data = await chargerDonneesPubliques('referentiels');
    const referentielsData = data.referentiels || [];

    // Vider avant remplissage pour éviter les doublons
    referentiels.value.corps_grade = [];
    referentiels.value.statut_actuel = [];
    referentiels.value.statut_ancien = [];
    referentiels.value.fonctions = [];

    for (const item of referentielsData) {
      if (item.type === 'corps_grade') referentiels.value.corps_grade.push(item.libelle);
      if (item.type === 'statut_actuel') referentiels.value.statut_actuel.push(item.libelle);
      if (item.type === 'statut_ancien') referentiels.value.statut_ancien.push(item.libelle);
      if (item.type === 'fonction_ecole' || item.type === 'fonction_bureau') referentiels.value.fonctions.push(item.libelle);
    }
  } catch (err) {
    // Les listes peuvent être vides si le RH n'a pas encore saisi les valeurs
  }
}

async function chargerAnneesEvaluation() {
  try {
    const data = await chargerDonneesPubliques('annees_evaluation');
    anneesEvaluation.value = data.annees_evaluation || [];
  } catch (err) {
    // Les années d'évaluation peuvent être vides si le RH n'a pas encore saisi les valeurs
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
  await chargerAnneesEvaluation();
});

async function soumettreInscription() {
  submissionError.value = null;
  submissionResult.value = null;
  soumissionEnCours.value = true;

  // Récupérer le token depuis l'URL si présent (lien public d'inscription)
  const urlParams = new URLSearchParams(window.location.search);
  const token = urlParams.get('token') || null;

  // Préparer les données selon le type
  const payload = { ...form.value, token };

  // Utiliser la valeur saisie manuellement si "Autre" sélectionné
  if (payload.corps_grade === '__AUTRE__') {
    payload.corps_grade = payload.corps_grade_autre || '';
  }
  delete payload.corps_grade_autre;

  if (payload.statut_actuel === '__AUTRE__') {
    payload.statut_actuel = payload.statut_actuel_autre || '';
  }
  delete payload.statut_actuel_autre;

  if (payload.fonction === '__AUTRE__') {
    payload.fonction = payload.fonction_autre || '';
  }
  delete payload.fonction_autre;

  if (selectedType.value === 'bureau_cs') {
    payload.ecole_id = null;
    payload.ecole_classe_id = null;
    payload.assure_cours = null;
  } else if (selectedType.value === 'directeur') {
    payload.assure_cours = payload.assure_cours === true || payload.assure_cours === 'true';
    if (!payload.assure_cours) payload.ecole_classe_id = null;
  } else if (selectedType.value === 'enseignant') {
    payload.assure_cours = null;
  }

  // Convertir est_ccs en booléen
  payload.est_ccs = payload.est_ccs === true || payload.est_ccs === 'true';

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
    form.value.email = '';
  } catch (err) {
    submissionError.value = err.message || 'Une erreur est survenue lors de la soumission.';
  } finally {
    soumissionEnCours.value = false;
  }
}
</script>
