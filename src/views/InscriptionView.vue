<template>
  <div class="max-w-3xl mx-auto space-y-8">

    <!-- ========== SÉLECTION DU TYPE D'INSCRIPTION ========== -->
    <div v-if="!typeInscription" class="card p-8 text-center">
      <h2 class="text-page-title font-semibold text-text-primary mb-3">Quel type d'agent inscrire ?</h2>
      <p class="text-text-secondary text-base mb-8">
        Choisissez la catégorie qui correspond à votre fonction.
      </p>

      <div class="grid md:grid-cols-3 gap-5">
        <button
          v-for="t in typesInscription"
          :key="t.id"
          @click="selectionnerType(t.id)"
          class="btn-secondary w-full py-6 text-left justify-between"
        >
          <span class="text-lg">{{ t.label }}</span>
          <span class="text-2xl">{{ t.icon }}</span>
        </button>
      </div>
    </div>

    <!-- ========== BARRE DE PROGRESSION ========== -->
    <div v-if="etapeActuelle < 6 && typeInscription" class="stepper">
      <div
        v-for="(etape, index) in etapes"
        :key="etape.id"
        :class="[
          'step',
          index < etapeActuelle ? 'done' : index === etapeActuelle ? 'current' : 'pending',
        ]"
      >
        <span
          :class="[
            'step-number',
            index < etapeActuelle ? 'done' : index === etapeActuelle ? 'current' : 'pending',
          ]"
        >
          {{ index + 1 }}
        </span>
        <span :class="['step-label', index === etapeActuelle ? 'current' : '']">
          {{ etape.label }}
        </span>
        <div class="step-connector"></div>
      </div>
    </div>

    <div class="text-sm text-text-secondary mb-6">
      Étape {{ etapeActuelle + 1 }} sur {{ etapes.length }}
    </div>

    <!-- ========== ÉTAPE 1 : INFORMATIONS PERSONNELLES ========== -->
    <div v-if="etapeActuelle === 0" class="space-y-6">
      <h2 class="text-page-title font-semibold text-text-primary mb-2">Informations personnelles</h2>
      <p class="text-text-secondary text-base mb-6">
        Renseignez votre identité et vos coordonnées.
      </p>

      <div class="grid md:grid-cols-2 gap-5">
        <div>
          <label class="label-field champ-requis">Nom et prénoms</label>
          <input
            type="text"
            v-model="form.nom_prenoms"
            class="input-field"
            placeholder="Ex: Kossi ADJOVI"
            required
          />
          <p class="aide-champ">Indiquez vos prénoms suivis de votre nom de famille.</p>
        </div>
        <div>
          <label class="label-field">Numéro de matricule</label>
          <input
            type="text"
            v-model="form.matricule"
            class="input-field"
            placeholder="Ex: 12 3456"
          />
          <p class="aide-champ">Votre numéro matricule figurant sur vos documents administratifs.</p>
        </div>
        <div>
          <label class="label-field champ-requis">Genre</label>
          <select v-model="form.genre" class="input-field" required>
            <option value="M">Masculin</option>
            <option value="F">Féminin</option>
          </select>
        </div>
        <div>
          <label class="label-field">Nom de l'époux</label>
          <input type="text" v-model="form.nom_epoux" class="input-field" />
          <p class="aide-champ">Facultatif.</p>
        </div>
        <div>
          <label class="label-field champ-requis">Date de naissance</label>
          <input type="date" v-model="form.date_naissance" class="input-field" required />
        </div>
        <div>
          <label class="label-field champ-requis">Téléphone</label>
          <input
            type="tel"
            v-model="form.telephone"
            class="input-field"
            placeholder="Ex: 01 23 45 67 89"
            required
          />
          <p class="aide-champ">Numéro auquel vous pouvez être joint.</p>
        </div>
        <div>
          <label class="label-field">Adresse électronique</label>
          <input type="email" v-model="form.email" class="input-field" />
          <p class="aide-champ">Facultatif. Servira pour les notifications.</p>
        </div>
      </div>

      <div class="flex justify-between mt-10">
        <button type="button" class="btn-secondary" :disabled="true">Retour</button>
        <button
          type="button"
          @click="etapeSuivante"
          class="btn-primary"
          :disabled="!formulaireValideEtape(0)"
        >
          Continuer
        </button>
      </div>
    </div>

    <!-- ========== ÉTAPE 2 : INFORMATIONS PROFESSIONNELLES ========== -->
    <div v-if="etapeActuelle === 1" class="space-y-6">
      <h2 class="text-page-title font-semibold text-text-primary mb-2">Informations professionnelles</h2>
      <p class="text-text-secondary text-base mb-6">
        Précisez votre corps, grade, statut et fonction.
      </p>

      <div class="grid md:grid-cols-2 gap-5">
        <div>
          <label class="label-field champ-requis">Corps et grade</label>
          <select v-model="form.corps_grade" class="input-field" required>
            <option value="">Sélectionner un corps et grade&hellip;</option>
            <option v-for="cg in referentiels.corps_grade" :key="cg" :value="cg">{{ cg }}</option>
            <option value="Autre">Autre (préciser ci-dessous)</option>
          </select>
          <div v-if="form.corps_grade === 'Autre'" class="mt-3">
            <label class="label-field">Préciser le corps et grade</label>
            <input type="text" v-model="form.corps_grade_autre" class="input-field" />
          </div>
        </div>
        <div>
          <label class="label-field champ-requis">Statut actuel</label>
          <select v-model="form.statut_actuel" class="input-field" required>
            <option value="">Sélectionner un statut&hellip;</option>
            <option v-for="s in referentiels.statut_actuel" :key="s" :value="s">{{ s }}</option>
            <option value="Autre">Autre (préciser ci-dessous)</option>
          </select>
          <div v-if="form.statut_actuel === 'Autre'" class="mt-3">
            <label class="label-field">Préciser le statut actuel</label>
            <input type="text" v-model="form.statut_actuel_autre" class="input-field" />
          </div>
        </div>
        <div>
          <label class="label-field">Ancien statut</label>
          <select v-model="form.statut_ancien" class="input-field">
            <option value="">Aucun</option>
            <option v-for="s in referentiels.statut_ancien" :key="s" :value="s">{{ s }}</option>
          </select>
        </div>
        <div>
          <label class="label-field champ-requis">Fonction</label>
          <select v-model="form.fonction" class="input-field" required>
            <option value="">Sélectionner une fonction&hellip;</option>
            <option v-for="f in referentiels.fonctions" :key="f" :value="f">{{ f }}</option>
            <option value="Autre">Autre (préciser ci-dessous)</option>
          </select>
          <div v-if="form.fonction === 'Autre'" class="mt-3">
            <label class="label-field">Préciser la fonction</label>
            <input type="text" v-model="form.fonction_autre" class="input-field" />
          </div>
        </div>
      </div>

      <div class="flex justify-between mt-10">
        <button type="button" @click="etapePrecedente" class="btn-secondary">Retour</button>
        <button
          type="button"
          @click="etapeSuivante"
          class="btn-primary"
          :disabled="!formulaireValideEtape(1)"
        >
          Continuer
        </button>
      </div>
    </div>

    <!-- ========== ÉTAPE 3 : SITUATION ADMINISTRATIVE ========== -->
    <div v-if="etapeActuelle === 2" class="space-y-6">
      <h2 class="text-page-title font-semibold text-text-primary mb-2">Situation administrative</h2>
      <p class="text-text-secondary text-base mb-6">
        Dates de service et ancienneté.
      </p>

      <div class="grid md:grid-cols-3 gap-5">
        <div>
          <label class="label-field champ-requis">Première prise de service</label>
          <input type="date" v-model="form.date_premiere_prise_service" class="input-field" required />
        </div>
        <div>
          <label class="label-field champ-requis">Arrivée au poste</label>
          <input type="date" v-model="form.date_arrivee_poste" class="input-field" required />
        </div>
        <div>
          <label class="label-field champ-requis">Arrivée dans le département</label>
          <input type="date" v-model="form.date_arrivee_departement" class="input-field" required />
        </div>
      </div>

      <div class="grid md:grid-cols-2 gap-5 mt-6">
        <div>
          <label class="label-field">Départements servis</label>
          <input type="text" v-model="form.departements_servis" class="input-field" placeholder="Ex: Ouémé, Atlantique" />
          <p class="aide-champ">Listez les départements où vous avez déjà servi, séparés par une virgule.</p>
        </div>
        <div>
          <label class="label-field">Année d'obtention du CAP</label>
          <input type="number" v-model="form.annee_cap" class="input-field" min="1950" max="2100" />
          <p class="aide-champ">Facultatif.</p>
        </div>
      </div>

      <div class="flex justify-between mt-10">
        <button type="button" @click="etapePrecedente" class="btn-secondary">Retour</button>
        <button
          type="button"
          @click="etapeSuivante"
          class="btn-primary"
          :disabled="!formulaireValideEtape(2)"
        >
          Continuer
        </button>
      </div>
    </div>

    <!-- ========== ÉTAPE 4 : AFFECTATION ========== -->
    <div v-if="etapeActuelle === 3" class="space-y-6">
      <h2 class="text-page-title font-semibold text-text-primary mb-2">Affectation</h2>
      <p class="text-text-secondary text-base mb-6">
        Indiquez votre circonscription, école et classe.
      </p>

      <div v-if="typeRequiertCirconscription" class="mb-6">
        <label class="label-field champ-requis">Circonscription</label>
        <select
          v-model="form.circonscription_id"
          class="input-field"
          @change="chargerEcoles"
          required
        >
          <option value="">Sélectionner une circonscription&hellip;</option>
          <option v-for="c in circonscriptions" :key="c.id" :value="c.id">{{ c.nom }}</option>
        </select>
      </div>

      <div v-if="typeRequiertEcole" class="mb-6">
        <label class="label-field champ-requis">École</label>
        <select
          v-model="form.ecole_id"
          class="input-field"
          @change="chargerClassesEcole"
          required
        >
          <option value="">Sélectionner d'abord une circonscription&hellip;</option>
          <option v-for="e in ecoles" :key="e.id" :value="e.id">{{ e.nom }} ({{ e.type_etablissement }})</option>
        </select>
      </div>

      <div v-if="typeRequiertClasse" class="mb-6">
        <label class="label-field champ-requis">Classe tenue</label>
        <select v-model="form.ecole_classe_id" class="input-field" required>
          <option value="">Sélectionner d'abord une école&hellip;</option>
          <option v-for="cl in classesEcole" :key="cl.id" :value="cl.id">
            {{ cl.classes_standards?.code || cl.code }} — {{ cl.classes_standards?.libelle || cl.libelle }}
          </option>
        </select>
      </div>

      <div v-if="typeEstDirecteur" class="mb-6">
        <label class="label-field">Assure des cours ?</label>
        <select v-model="form.assure_cours" class="input-field">
          <option value="false">Non, déchargé de cours</option>
          <option value="true">Oui, assure une classe</option>
        </select>
      </div>

      <div v-if="typeEstCCS" class="mb-6">
        <div class="flex items-center gap-3">
          <input type="checkbox" v-model="form.est_ccs" id="est_ccs" class="w-5 h-5 text-primary border-border rounded focus-visible:ring-primary" />
          <label for="est_ccs" class="text-base font-medium text-text-primary">
            Je suis le CCS de cette circonscription
          </label>
        </div>
      </div>

      <div class="flex justify-between mt-10">
        <button type="button" @click="etapePrecedente" class="btn-secondary">Retour</button>
        <button
          type="button"
          @click="etapeSuivante"
          class="btn-primary"
          :disabled="!formulaireValideEtape(3)"
        >
          Continuer
        </button>
      </div>
    </div>

    <!-- ========== ÉTAPE 5 : VÉRIFICATION ========== -->
    <div v-if="etapeActuelle === 4" class="space-y-6">
      <h2 class="text-page-title font-semibold text-text-primary mb-2">Vérification des informations</h2>
      <p class="text-text-secondary text-base mb-6">
        Relisez attentivement votre fiche avant de l'envoyer.
      </p>

      <div class="bg-background-secondary border border-border rounded-lg p-5">
        <div class="grid md:grid-cols-2 gap-6">
          <div>
            <p class="text-xs font-semibold uppercase tracking-wider text-text-secondary mb-2">Identité</p>
            <p class="text-base">{{ form.nom_prenoms }}</p>
            <p class="text-text-secondary text-base">{{ form.matricule }}</p>
            <p class="text-text-secondary text-base">{{ form.genre === 'M' ? 'Masculin' : 'Féminin' }}</p>
            <p v-if="form.nom_epoux" class="text-text-secondary text-base">Époux : {{ form.nom_epoux }}</p>
            <p class="text-text-secondary text-base">Né(e) le {{ form.date_naissance }}</p>
            <p class="text-text-secondary text-base">{{ form.telephone }}</p>
            <p v-if="form.email" class="text-text-secondary text-base">{{ form.email }}</p>
          </div>
          <div>
            <p class="text-xs font-semibold uppercase tracking-wider text-text-secondary mb-2">Situation professionnelle</p>
            <p class="text-base">{{ form.corps_grade }}</p>
            <p class="text-text-secondary text-base">{{ form.statut_actuel }}</p>
            <p v-if="form.statut_ancien" class="text-text-secondary text-base">Ancien statut : {{ form.statut_ancien }}</p>
            <p class="text-text-secondary text-base">{{ form.fonction }}</p>
          </div>
          <div class="md:col-span-2">
            <p class="text-xs font-semibold uppercase tracking-wider text-text-secondary mb-2">Dates de service</p>
            <p class="text-base">Première prise de service : {{ form.date_premiere_prise_service }}</p>
            <p class="text-base">Arrivée au poste : {{ form.date_arrivee_poste }}</p>
            <p class="text-base">Arrivée dans le département : {{ form.date_arrivee_departement }}</p>
            <p v-if="form.departements_servis" class="text-text-secondary text-base">Départements : {{ form.departements_servis }}</p>
            <p v-if="form.annee_cap" class="text-text-secondary text-base">CAP : {{ form.annee_cap }}</p>
          </div>
          <div>
            <p class="text-xs font-semibold uppercase tracking-wider text-text-secondary mb-2">Affectation</p>
            <p class="text-text-secondary text-base">{{ circonscriptionSelectionnee?.nom || '—' }}</p>
            <p class="text-text-secondary text-base">{{ ecoleSelectionnee?.nom || '—' }}</p>
            <p class="text-text-secondary text-base">{{ classeSelectionnee?.classes_standards?.libelle || classeSelectionnee?.libelle || '—' }}</p>
          </div>
        </div>
      </div>

      <div class="alert alert-info mt-6">
        Une fois envoyé, votre inscription sera examinée par le responsable compétent
        (directeur d'école, CCS ou RH selon votre fonction). Vous en serez informé.
      </div>

      <div class="flex justify-between mt-10">
        <button type="button" @click="etapePrecedente" class="btn-secondary">Retour</button>
        <button
          type="button"
          @click="etapeSuivante"
          class="btn-primary"
        >
          Vérifier ma fiche
        </button>
      </div>
    </div>

    <!-- ========== ÉTAPE 6 : SOUMISSION ========== -->
    <div v-if="etapeActuelle === 5" class="space-y-6">
      <h2 class="text-page-title font-semibold text-text-primary mb-2">Envoi de la fiche</h2>
      <p class="text-text-secondary text-base mb-6">
        Votre inscription sera transmise de manière sécurisée.
      </p>

      <div class="flex justify-between mt-10">
        <button type="button" @click="etapePrecedente" class="btn-secondary">Retour</button>
        <button
          type="button"
          @click="soumettreInscription"
          class="btn-large"
          :disabled="soumissionEnCours"
        >
          {{ soumissionEnCours ? 'Envoi en cours&hellip;' : 'Envoyer ma fiche' }}
        </button>
      </div>
    </div>

    <!-- ========== RÉSULTAT ========== -->
    <div v-if="submissionResult" class="card p-6 text-center">
      <div class="w-12 h-12 rounded-full bg-success-bg text-success flex items-center justify-center mx-auto mb-4 text-2xl">
        ✓
      </div>
      <h2 class="text-page-title font-semibold text-text-primary mb-3">Inscription enregistrée</h2>
      <p class="text-text-secondary text-base mb-6">
        Votre fiche a été transmise avec succès.
      </p>
      <p class="text-base font-semibold mb-2">Référence :</p>
      <p class="text-xl font-mono text-text-primary bg-surface border border-border rounded-md p-3 inline-block">
        {{ submissionResult.reference }}
      </p>
      <p class="text-text-secondary text-base mt-4">
        Statut : <span class="badge badge-en-attente">En attente de validation</span>
      </p>
      <p class="text-text-secondary text-sm mt-6">
        Un responsable examinera votre demande. Vous serez informé de la décision.
      </p>
      <button
        @click="nouvelleInscription"
        class="btn-secondary mt-8"
      >
        Effectuer une autre inscription
      </button>
    </div>

    <div v-if="submissionError" class="alert alert-error mt-6">
      {{ submissionError }}
    </div>

  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue';
import { supabase } from '../lib/supabase';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;

const typesInscription = [
  { id: 'enseignant', label: 'Enseignant', icon: '👨‍🏫' },
  { id: 'directeur', label: 'Directeur', icon: '🏫' },
  { id: 'bureau_cs', label: 'Agent du bureau CS', icon: '🏢' },
];

const etapes = [
  { id: 'personnelle', label: 'Informations personnelles' },
  { id: 'professionnelle', label: 'Informations professionnelles' },
  { id: 'administrative', label: 'Situation administrative' },
  { id: 'affectation', label: 'Affectation' },
  { id: 'verification', label: 'Vérification' },
  { id: 'soumission', label: 'Envoi' },
];

const etapeActuelle = ref(0);

// Type d'inscription sélectionné (enseignant, directeur, bureau_cs)
const typeInscription = ref(null);

const typeLabel = computed(() => {
  const labels = {
    enseignant: 'Enseignant',
    directeur: 'Directeur',
    bureau_cs: 'Agent du bureau CS',
  };
  return labels[typeInscription.value] || '';
});

const typeRequiertCirconscription = computed(() => typeInscription.value !== null);
const typeRequiertEcole = computed(() => typeInscription.value === 'enseignant' || typeInscription.value === 'directeur');
const typeRequiertClasse = computed(() => typeInscription.value === 'enseignant' || (typeInscription.value === 'directeur' && form.assure_cours === 'true'));
const typeEstDirecteur = computed(() => typeInscription.value === 'directeur');
const typeEstCCS = computed(() => typeInscription.value === 'bureau_cs');

// Données de référence
const referentiels = ref({
  corps_grade: [],
  statut_actuel: [],
  statut_ancien: [],
  fonctions: [],
});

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

// Sélection affichage pour étape de vérification
const circonscriptionSelectionnee = computed(() =>
  circonscriptions.value.find(c => c.id === form.value.circonscription_id)
);
const ecoleSelectionnee = computed(() =>
  ecoles.value.find(e => e.id === form.value.ecole_id)
);
const classeSelectionnee = computed(() =>
  classesEcole.value.find(cl => cl.id === form.value.ecole_classe_id)
);

function selectionnerType(id) {
  typeInscription.value = id;
  form.value.type_inscription = id;
  form.value.circonscription_id = null;
  form.value.ecole_id = null;
  form.value.ecole_classe_id = null;
  ecoles.value = [];
  classesEcole.value = [];
  etapeActuelle.value = 0;
}

async function chargerDonneesPubliques(type, params = {}) {
  const query = new URLSearchParams({ type, ...params }).toString();
  const res = await fetch(`${SUPABASE_URL}/functions/v1/donnees-publiques?${query}`);
  if (!res.ok) throw new Error('Erreur lors du chargement des données publiques');
  return res.json();
}

async function chargerReferentiels() {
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

function etapePrecedente() {
  if (etapeActuelle.value > 0) {
    etapeActuelle.value--;
    submissionError.value = null;
  }
}

function etapeSuivante() {
  if (etapeActuelle.value < etapes.length - 1) {
    etapeActuelle.value++;
    submissionError.value = null;
  }
}

function formulaireValideEtape(index) {
  switch (index) {
    case 0: // Informations personnelles
      return !!form.value.nom_prenoms &&
        !!form.value.genre &&
        !!form.value.date_naissance &&
        !!form.value.telephone;
    case 1: // Informations professionnelles
      return !!form.value.corps_grade &&
        !!form.value.statut_actuel &&
        !!form.value.fonction;
    case 2: // Situation administrative
      return !!form.value.date_premiere_prise_service &&
        !!form.value.date_arrivee_poste &&
        !!form.value.date_arrivee_departement;
    case 3: // Affectation
      if (typeRequiertCirconscription.value && !form.value.circonscription_id) return false;
      if (typeRequiertEcole.value && !form.value.ecole_id) return false;
      if (typeRequiertClasse.value && !form.value.ecole_classe_id) return false;
      return true;
    default:
      return true;
  }
}

async function soumettreInscription() {
  submissionError.value = null;
  soumissionEnCours.value = true;

  const payload = { ...form.value };

  // Nettoyer les champs "Autre"
  if (payload.corps_grade === 'Autre') payload.corps_grade = payload.corps_grade_autre || 'Autre';
  if (payload.statut_actuel === 'Autre') payload.statut_actuel = payload.statut_actuel_autre || 'Autre';
  if (payload.fonction === 'Autre') payload.fonction = payload.fonction_autre || 'Autre';
  delete payload.corps_grade_autre;
  delete payload.statut_actuel_autre;
  delete payload.fonction_autre;

  if (typeInscription.value === 'bureau_cs') {
    payload.ecole_id = null;
    payload.ecole_classe_id = null;
    payload.assure_cours = null;
  } else if (typeInscription.value === 'directeur') {
    payload.assure_cours = payload.assure_cours === 'true' || payload.assure_cours === true;
    if (!payload.assure_cours) payload.ecole_classe_id = null;
  } else if (typeInscription.value === 'enseignant') {
    payload.assure_cours = null;
  }

  payload.est_ccs = payload.est_ccs === 'true' || payload.est_ccs === true;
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
    etapeActuelle.value = 5;
  } catch (err) {
    submissionError.value = err.message || 'Une erreur est survenue lors de la soumission.';
  } finally {
    soumissionEnCours.value = false;
  }
}

function nouvelleInscription() {
  etapeActuelle.value = 0;
  typeInscription.value = null;
  submissionResult.value = null;
  submissionError.value = null;
  form.value.nom_prenoms = '';
  form.value.matricule = '';
  ecoles.value = [];
  classesEcole.value = [];
}

// Sélecteur de type d'inscription (affiché au-dessus du stepper si pas encore choisi)
</script>
