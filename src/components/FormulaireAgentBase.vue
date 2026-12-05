<template>
  <div class="max-w-3xl mx-auto space-y-6">
    <!-- En-tête du formulaire -->
    <div class="card">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p class="text-xs uppercase tracking-wider text-[#64748B] font-semibold">
            {{ sousTitre }}
          </p>
          <h1 class="text-xl font-semibold text-[#263445] mt-1">
            {{ titre }}
          </h1>
        </div>
        <span class="badge-neutre">{{ badgePortee }}</span>
      </div>
      <p class="text-sm text-[#64748B] mt-2">
        {{ description }}
      </p>
    </div>

    <!-- Vérification du lien -->
    <div v-if="verificationEnCours" class="card text-center py-10 text-sm text-[#64748B]">
      Vérification du lien d'inscription en cours...
    </div>

    <div v-else-if="!lienValide" class="card border-[#FECACA] bg-[#FEF2F2]">
      <h2 class="text-base font-semibold text-[#991B1B]">Lien inaccessible</h2>
      <p class="text-sm text-[#991B1B] mt-1">
        {{ raisonLienInvalide || 'Ce lien d\'inscription est invalide, expiré ou désactivé.' }}
      </p>
      <p class="text-xs text-[#64748B] mt-3">
        Veuillez demander un lien valide auprès de la DDEMP Ouémé (service RH) ou de votre responsable hiérarchique.
      </p>
    </div>

    <!-- Confirmation après soumission -->
    <div v-else-if="resultatSoumission" class="card space-y-4">
      <div class="flex items-center gap-3">
        <span :class="resultatSoumission.statut === 'confirmee' ? 'badge-confirmee' : 'badge-attente'">
          {{ resultatSoumission.statut === 'confirmee' ? 'Enregistré dans les effectifs' : 'En attente de validation' }}
        </span>
        <span class="text-xs text-[#64748B]">Référence : <strong>{{ resultatSoumission.reference }}</strong></span>
      </div>

      <h2 class="text-lg font-semibold text-[#263445]">
        Inscription enregistrée avec succès
      </h2>
      <p class="text-sm text-[#263445]">
        {{ resultatSoumission.message }}
      </p>

      <div class="bg-[#F7F8FA] border border-[#E2E8F0] rounded-md p-4 text-sm text-[#64748B]">
        Conservez votre numéro de référence : <strong class="text-[#263445]">{{ resultatSoumission.reference }}</strong>.
        Aucune modification directe n'étant autorisée après soumission, en cas d'erreur veuillez demander la suppression de la fiche afin de procéder à une nouvelle inscription.
      </div>

      <div class="flex flex-wrap gap-3 pt-2">
        <router-link
          v-if="resultatSoumission.compte_active"
          to="/connexion"
          class="btn-primary"
        >
          Se connecter à mon espace
        </router-link>
        <button type="button" class="btn-secondary" @click="reinitialiserPourNouvelEnregistrement">
          Nouvelle inscription
        </button>
      </div>
    </div>

    <!-- Formulaire complet -->
    <form v-else @submit.prevent="envoyerFormulaire" class="space-y-6">
      <!-- Alerte si référentiels vides -->
      <div v-if="referentielsIncomplets" class="card border-[#FDE68A] bg-[#FFFBEB]">
        <h2 class="text-sm font-semibold text-[#92400E]">Référentiels administratifs non configurés</h2>
        <p class="text-sm text-[#92400E] mt-1">
          Les listes officielles (corps et grades, statuts ou fonctions) n'ont pas encore été renseignées par le service RH. La soumission est suspendue tant que ces listes sont vides.
        </p>
      </div>

      <!-- Champ anti-robot caché -->
      <div style="position: absolute; left: -9999px; width: 1px; height: 1px; overflow: hidden;" aria-hidden="true">
        <label for="website-hp">Site web</label>
        <input id="website-hp" type="text" v-model="form.website" tabindex="-1" autocomplete="off" />
      </div>

      <!-- 1. Structure & Affectation -->
      <section class="card space-y-4">
        <h2 class="text-base font-semibold text-[#263445] border-b border-[#E2E8F0] pb-2">
          1. Affectation administrative
        </h2>

        <!-- CCS : création ou sélection d'une CS sans CCS -->
        <template v-if="typeInscription === 'ccs'">
          <div class="space-y-3">
            <div class="flex flex-wrap gap-4">
              <label class="inline-flex items-center gap-2 text-sm text-[#263445] cursor-pointer">
                <input type="radio" value="creer" v-model="modeCircoCcs" />
                <span>Créer une nouvelle Circonscription Scolaire</span>
              </label>
              <label
                v-if="circosSansCcs.length > 0"
                class="inline-flex items-center gap-2 text-sm text-[#263445] cursor-pointer"
              >
                <input type="radio" value="existante" v-model="modeCircoCcs" />
                <span>Rattacher à une CS existante sans CCS</span>
              </label>
            </div>

            <div v-if="modeCircoCcs === 'creer'">
              <label class="label-field" for="nouvelle-circo">Nom de la Circonscription Scolaire *</label>
              <input
                id="nouvelle-circo"
                type="text"
                v-model="form.nouvelle_circonscription"
                class="input-field"
                placeholder="Ex : CS Porto-Novo 1"
                required
              />
            </div>

            <div v-else>
              <label class="label-field" for="circo-existante">Circonscription Scolaire *</label>
              <select id="circo-existante" v-model="form.circonscription_id" class="input-field" required>
                <option value="">Sélectionner une circonscription...</option>
                <option v-for="c in circosSansCcs" :key="c.id" :value="c.id">{{ c.nom }}</option>
              </select>
            </div>
          </div>

          <div>
            <label class="label-field" for="service-occupe-ccs">Service occupé (colonne Cours tenu / service) *</label>
            <input
              id="service-occupe-ccs"
              type="text"
              v-model="form.service_occupe"
              class="input-field"
              placeholder="Direction de la circonscription"
              required
            />
          </div>
        </template>

        <!-- Agent CS : sélection CS existante + service occupé -->
        <template v-else-if="typeInscription === 'agent_cs'">
          <div>
            <label class="label-field" for="circo-agent-cs">Circonscription Scolaire *</label>
            <select id="circo-agent-cs" v-model="form.circonscription_id" class="input-field" required>
              <option value="">Sélectionner votre circonscription...</option>
              <option v-for="c in circonscriptions" :key="c.id" :value="c.id">{{ c.nom }}</option>
            </select>
            <p v-if="circonscriptions.length === 0" class="help-field">
              Aucune circonscription enregistrée pour le moment. Le CCS doit d'abord enregistrer sa circonscription.
            </p>
          </div>

          <div>
            <label class="label-field" for="service-occupe-agent">Service occupé au bureau de la CS *</label>
            <input
              id="service-occupe-agent"
              type="text"
              v-model="form.service_occupe"
              class="input-field"
              placeholder="Ex : Secrétariat, Comptabilité, Statistiques..."
              required
            />
          </div>
        </template>

        <!-- Directeur : sélection CS + création école + type + classes ouvertes + assure_cours -->
        <template v-else-if="typeInscription === 'directeur'">
          <div>
            <label class="label-field" for="circo-dir">Circonscription Scolaire *</label>
            <select id="circo-dir" v-model="form.circonscription_id" class="input-field" required>
              <option value="">Sélectionner la circonscription de l'école...</option>
              <option v-for="c in circonscriptions" :key="c.id" :value="c.id">{{ c.nom }}</option>
            </select>
          </div>

          <div class="grid md:grid-cols-2 gap-4">
            <div>
              <label class="label-field" for="ecole-nom">Nom de l'école *</label>
              <input
                id="ecole-nom"
                type="text"
                v-model="form.ecole_nom"
                class="input-field"
                placeholder="Ex : EPP Ouando Centre A"
                required
              />
            </div>

            <div>
              <label class="label-field" for="type-etab">Type d'établissement *</label>
              <select id="type-etab" v-model="form.type_etablissement" class="input-field" required>
                <option value="">Choisir le type...</option>
                <option value="maternelle">École maternelle</option>
                <option value="primaire">École primaire</option>
              </select>
            </div>
          </div>

          <div v-if="form.type_etablissement">
            <span class="label-field">Classes ouvertes dans l'école *</span>
            <div class="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-1">
              <label
                v-for="cl in classesStandardsFiltrees"
                :key="cl.id"
                class="flex items-center gap-2 border border-[#E2E8F0] rounded-md px-3 py-2 text-sm cursor-pointer hover:bg-[#F1F4F7]"
              >
                <input
                  type="checkbox"
                  :value="cl.id"
                  v-model="form.classes_standard_ids"
                />
                <span>{{ cl.libelle }}</span>
              </label>
            </div>
          </div>

          <div class="space-y-2 pt-1">
            <span class="label-field">Assurez-vous un cours dans une classe ? *</span>
            <div class="flex flex-wrap gap-6">
              <label class="inline-flex items-center gap-2 text-sm cursor-pointer">
                <input type="radio" :value="false" v-model="form.assure_cours" />
                <span>Non — Directeur déchargé de cours</span>
              </label>
              <label class="inline-flex items-center gap-2 text-sm cursor-pointer">
                <input type="radio" :value="true" v-model="form.assure_cours" />
                <span>Oui — J'assure un cours</span>
              </label>
            </div>
          </div>

          <div v-if="form.assure_cours === true">
            <label class="label-field" for="classe-tenue-dir">Classe tenue *</label>
            <select id="classe-tenue-dir" v-model="form.classe_standard_id" class="input-field" required>
              <option value="">Sélectionner la classe tenue...</option>
              <option v-for="cl in classesCocheesDirecteur" :key="cl.id" :value="cl.id">
                {{ cl.libelle }}
              </option>
            </select>
            <p v-if="classesCocheesDirecteur.length === 0" class="help-field">
              Cochez d'abord au moins une classe ouverte ci-dessus.
            </p>
          </div>
        </template>

        <!-- Enseignant : cascade CS -> École -> Classe ouverte -->
        <template v-else-if="typeInscription === 'enseignant'">
          <div>
            <label class="label-field" for="circo-ens">Circonscription Scolaire *</label>
            <select id="circo-ens" v-model="form.circonscription_id" class="input-field" required>
              <option value="">Sélectionner votre circonscription...</option>
              <option v-for="c in circonscriptions" :key="c.id" :value="c.id">{{ c.nom }}</option>
            </select>
          </div>

          <div class="grid md:grid-cols-2 gap-4">
            <div>
              <label class="label-field" for="ecole-ens">École d'affectation *</label>
              <select
                id="ecole-ens"
                v-model="form.ecole_id"
                class="input-field"
                :disabled="!form.circonscription_id || chargementEcoles"
                required
              >
                <option value="">
                  {{ chargementEcoles ? 'Chargement des écoles...' : 'Sélectionner votre école...' }}
                </option>
                <option v-for="e in ecoles" :key="e.id" :value="e.id">
                  {{ e.nom }} ({{ e.type_etablissement === 'maternelle' ? 'Maternelle' : 'Primaire' }})
                </option>
              </select>
            </div>

            <div>
              <label class="label-field" for="classe-ens">Classe tenue *</label>
              <select
                id="classe-ens"
                v-model="form.ecole_classe_id"
                class="input-field"
                :disabled="!form.ecole_id || chargementClasses"
                required
              >
                <option value="">
                  {{ chargementClasses ? 'Chargement des classes...' : 'Sélectionner votre classe...' }}
                </option>
                <option v-for="cl in classesEcole" :key="cl.id" :value="cl.id">
                  {{ cl.classes_standards?.libelle }}
                </option>
              </select>
            </div>
          </div>
        </template>
      </section>

      <!-- 2. Identité et coordonnées -->
      <section class="card space-y-4">
        <h2 class="text-base font-semibold text-[#263445] border-b border-[#E2E8F0] pb-2">
          2. Identité et contacts
        </h2>

        <div class="grid md:grid-cols-2 gap-4">
          <div>
            <label class="label-field" for="nom-prenoms">Nom et prénoms *</label>
            <input id="nom-prenoms" type="text" v-model="form.nom_prenoms" class="input-field" required />
          </div>

          <div>
            <label class="label-field" for="matricule">Numéro de matricule (N°Mle) *</label>
            <input id="matricule" type="text" v-model="form.matricule" class="input-field" required />
          </div>

          <div>
            <label class="label-field" for="nom-epoux">Nom de l'époux</label>
            <input id="nom-epoux" type="text" v-model="form.nom_epoux" class="input-field" placeholder="Facultatif" />
          </div>

          <div>
            <label class="label-field" for="genre">Genre *</label>
            <select id="genre" v-model="form.genre" class="input-field" required>
              <option value="">Sélectionner...</option>
              <option value="M">Masculin</option>
              <option value="F">Féminin</option>
            </select>
          </div>

          <div>
            <label class="label-field" for="date-naissance">Date de naissance *</label>
            <input id="date-naissance" type="date" v-model="form.date_naissance" class="input-field" required />
          </div>

          <div>
            <label class="label-field" for="telephone">Téléphone *</label>
            <input
              id="telephone"
              type="tel"
              v-model="form.telephone"
              class="input-field"
              placeholder="Ex : +229 01 97 00 00 00"
              required
            />
          </div>

          <div class="md:col-span-2">
            <label class="label-field" for="email">
              Adresse électronique {{ necessiteCompte ? '*' : '(facultatif)' }}
            </label>
            <input
              id="email"
              type="email"
              v-model="form.email"
              class="input-field"
              :required="necessiteCompte"
              placeholder="nom.prenom@exemple.bj"
            />
          </div>
        </div>
      </section>

      <!-- 3. Situation administrative & Carrière -->
      <section class="card space-y-4">
        <h2 class="text-base font-semibold text-[#263445] border-b border-[#E2E8F0] pb-2">
          3. Situation professionnelle et dates de service
        </h2>

        <div class="grid md:grid-cols-2 gap-4">
          <div>
            <label class="label-field" for="corps-grade">Corps et grade *</label>
            <select id="corps-grade" v-model="form.corps_grade" class="input-field" required>
              <option value="">Sélectionner...</option>
              <option v-for="item in referentiels.corps_grade" :key="item.id" :value="item.libelle">
                {{ item.libelle }}{{ item.categorie ? ` (Cat. ${item.categorie})` : '' }}
              </option>
            </select>
          </div>

          <div>
            <label class="label-field" for="fonction">Fonction *</label>
            <select id="fonction" v-model="form.fonction" class="input-field" required>
              <option value="">Sélectionner...</option>
              <option v-for="item in fonctionsDisponibles" :key="item.id" :value="item.libelle">
                {{ item.libelle }}
              </option>
            </select>
          </div>

          <div>
            <label class="label-field" for="statut-actuel">Statut actuel *</label>
            <select id="statut-actuel" v-model="form.statut_actuel" class="input-field" required>
              <option value="">Sélectionner...</option>
              <option v-for="item in referentiels.statut_actuel" :key="item.id" :value="item.libelle">
                {{ item.libelle }}
              </option>
            </select>
          </div>

          <div>
            <label class="label-field" for="statut-ancien">Ancien statut</label>
            <select id="statut-ancien" v-model="form.statut_ancien" class="input-field">
              <option value="">Aucun / Non applicable</option>
              <option v-for="item in referentiels.statut_ancien" :key="item.id" :value="item.libelle">
                {{ item.libelle }}
              </option>
            </select>
          </div>

          <div>
            <label class="label-field" for="date-prise-service">Date de première prise de service *</label>
            <input id="date-prise-service" type="date" v-model="form.date_premiere_prise_service" class="input-field" required />
          </div>

          <div>
            <label class="label-field" for="date-arrivee-dep">Date d'arrivée dans le département *</label>
            <input id="date-arrivee-dep" type="date" v-model="form.date_arrivee_departement" class="input-field" required />
          </div>

          <div>
            <label class="label-field" for="date-arrivee-poste">Date d'arrivée au poste actuel *</label>
            <input id="date-arrivee-poste" type="date" v-model="form.date_arrivee_poste" class="input-field" required />
          </div>

          <div>
            <label class="label-field" for="annee-cap">Année d'obtention du CAP</label>
            <input
              id="annee-cap"
              type="number"
              min="1950"
              max="2100"
              v-model="form.annee_cap"
              class="input-field"
              placeholder="Ex : 2014"
            />
          </div>

          <div class="md:col-span-2">
            <label class="label-field" for="departements-servis">Départements servis</label>
            <input
              id="departements-servis"
              type="text"
              v-model="form.departements_servis"
              class="input-field"
              placeholder="Ex : Atlantique, Ouémé"
            />
          </div>
        </div>

        <!-- Notes d'évaluation -->
        <div v-if="anneesEvaluation.length > 0" class="pt-2">
          <span class="label-field">Notes d'évaluation</span>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-1">
            <div v-for="an in anneesEvaluation" :key="an.annee">
              <label class="text-xs text-[#64748B] block mb-1" :for="`note-${an.annee}`">
                Note Évaluation {{ an.annee }}
              </label>
              <input
                :id="`note-${an.annee}`"
                type="text"
                v-model="form.notes_evaluation[String(an.annee)]"
                class="input-field"
                placeholder="Facultatif"
              />
            </div>
          </div>
        </div>

        <div>
          <label class="label-field" for="observations">Observations</label>
          <textarea
            id="observations"
            v-model="form.observations"
            rows="3"
            class="input-field"
            placeholder="Informations complémentaires éventuelles..."
          ></textarea>
        </div>
      </section>

      <!-- 4. Compte de connexion (CCS et Directeur uniquement) -->
      <section v-if="necessiteCompte" class="card space-y-4">
        <h2 class="text-base font-semibold text-[#263445] border-b border-[#E2E8F0] pb-2">
          4. Création de votre accès à la plateforme
        </h2>
        <p class="text-sm text-[#64748B]">
          Votre adresse électronique servira d'identifiant de connexion. Votre accès est activé dès la validation du formulaire.
        </p>

        <div class="grid md:grid-cols-2 gap-4">
          <div>
            <label class="label-field" for="password">Mot de passe (8 caractères minimum) *</label>
            <input
              id="password"
              type="password"
              v-model="form.password"
              minlength="8"
              class="input-field"
              required
            />
          </div>

          <div>
            <label class="label-field" for="password-confirm">Confirmer le mot de passe *</label>
            <input
              id="password-confirm"
              type="password"
              v-model="passwordConfirm"
              minlength="8"
              class="input-field"
              required
            />
          </div>
        </div>
      </section>

      <!-- Erreur globale -->
      <div v-if="erreurSoumission" class="card border-[#FECACA] bg-[#FEF2F2] text-sm text-[#991B1B]">
        {{ erreurSoumission }}
      </div>

      <!-- Bouton d'envoi -->
      <div class="flex items-center justify-end gap-4">
        <button
          type="submit"
          class="btn-primary"
          :disabled="soumissionEnCours || referentielsIncomplets"
        >
          {{ soumissionEnCours ? 'Enregistrement en cours...' : texteBoutonSoumission }}
        </button>
      </div>
    </form>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue';
import { fetchDonneesPubliques, soumettreInscription } from '../lib/api';

const props = defineProps({
  typeInscription: {
    type: String,
    required: true,
    validator: (v) => ['ccs', 'agent_cs', 'directeur', 'enseignant'].includes(v),
  },
  token: {
    type: String,
    default: '',
  },
  titre: {
    type: String,
    required: true,
  },
  sousTitre: {
    type: String,
    default: 'Inscription du personnel',
  },
  badgePortee: {
    type: String,
    default: '',
  },
  description: {
    type: String,
    default: '',
  },
});

const verificationEnCours = ref(true);
const lienValide = ref(false);
const raisonLienInvalide = ref('');

const circonscriptions = ref([]);
const ecoles = ref([]);
const classesEcole = ref([]);
const classesStandards = ref([]);
const anneesEvaluation = ref([]);
const referentiels = ref({
  statut_actuel: [],
  statut_ancien: [],
  corps_grade: [],
  fonction_bureau: [],
  fonction_ecole: [],
});

const chargementEcoles = ref(false);
const chargementClasses = ref(false);
const soumissionEnCours = ref(false);
const erreurSoumission = ref('');
const resultatSoumission = ref(null);
const modeCircoCcs = ref('creer');
const passwordConfirm = ref('');

function etatInitialForm() {
  return {
    website: '',
    circonscription_id: '',
    nouvelle_circonscription: '',
    ecole_id: '',
    ecole_nom: '',
    type_etablissement: '',
    classes_standard_ids: [],
    classe_standard_id: '',
    ecole_classe_id: '',
    assure_cours: false,
    service_occupe: props.typeInscription === 'ccs' ? 'Direction de la circonscription' : '',
    nom_prenoms: '',
    matricule: '',
    nom_epoux: '',
    genre: '',
    date_naissance: '',
    telephone: '',
    email: '',
    corps_grade: '',
    statut_actuel: '',
    statut_ancien: '',
    fonction: '',
    date_premiere_prise_service: '',
    date_arrivee_poste: '',
    date_arrivee_departement: '',
    departements_servis: '',
    annee_cap: '',
    notes_evaluation: {},
    observations: '',
    password: '',
  };
}

const form = ref(etatInitialForm());

const necessiteCompte = computed(() => ['ccs', 'directeur'].includes(props.typeInscription));

const circosSansCcs = computed(() => circonscriptions.value.filter((c) => !c.ccs_actif));

const classesStandardsFiltrees = computed(() =>
  classesStandards.value.filter((c) => c.type_etablissement === form.value.type_etablissement),
);

const classesCocheesDirecteur = computed(() =>
  classesStandardsFiltrees.value.filter((c) => form.value.classes_standard_ids.includes(c.id)),
);

const fonctionsDisponibles = computed(() =>
  ['ccs', 'agent_cs'].includes(props.typeInscription)
    ? referentiels.value.fonction_bureau
    : referentiels.value.fonction_ecole,
);

const referentielsIncomplets = computed(() => {
  return (
    referentiels.value.corps_grade.length === 0 ||
    referentiels.value.statut_actuel.length === 0 ||
    fonctionsDisponibles.value.length === 0
  );
});

const texteBoutonSoumission = computed(() => {
  if (props.typeInscription === 'enseignant') return 'Soumettre mon inscription';
  if (necessiteCompte.value) return 'Enregistrer et activer mon espace';
  return 'Enregistrer ma fiche';
});

async function initialiser() {
  verificationEnCours.value = true;
  lienValide.value = false;
  raisonLienInvalide.value = '';

  try {
    const verif = await fetchDonneesPubliques('verifier-lien', {
      type_inscription: props.typeInscription,
      token: props.token,
    });

    if (!verif.valide) {
      raisonLienInvalide.value = verif.raison || 'Ce lien n\'est pas valide.';
      verificationEnCours.value = false;
      return;
    }

    lienValide.value = true;

    const appels = [
      fetchDonneesPubliques('circonscriptions'),
      fetchDonneesPubliques('referentiels'),
    ];
    if (props.typeInscription === 'directeur') {
      appels.push(fetchDonneesPubliques('classes-standards'));
    }

    const [circosData, refsData, classesData] = await Promise.all(appels);
    circonscriptions.value = circosData.circonscriptions || [];
    referentiels.value = refsData.referentiels || referentiels.value;
    anneesEvaluation.value = refsData.annees_evaluation || [];
    if (classesData) {
      classesStandards.value = classesData.classes || [];
    }
  } catch (err) {
    raisonLienInvalide.value = err.message || 'Impossible de vérifier ce lien pour le moment.';
  } finally {
    verificationEnCours.value = false;
  }
}

watch(
  () => form.value.type_etablissement,
  () => {
    form.value.classes_standard_ids = [];
    form.value.classe_standard_id = '';
  },
);

watch(
  () => form.value.assure_cours,
  (val) => {
    if (!val) form.value.classe_standard_id = '';
  },
);

watch(
  () => form.value.circonscription_id,
  async (circoId) => {
    if (props.typeInscription !== 'enseignant') return;
    form.value.ecole_id = '';
    form.value.ecole_classe_id = '';
    ecoles.value = [];
    classesEcole.value = [];
    if (!circoId) return;

    chargementEcoles.value = true;
    try {
      const data = await fetchDonneesPubliques('ecoles', { circonscription_id: circoId });
      ecoles.value = data.ecoles || [];
    } finally {
      chargementEcoles.value = false;
    }
  },
);

watch(
  () => form.value.ecole_id,
  async (ecoleId) => {
    if (props.typeInscription !== 'enseignant') return;
    form.value.ecole_classe_id = '';
    classesEcole.value = [];
    if (!ecoleId) return;

    chargementClasses.value = true;
    try {
      const data = await fetchDonneesPubliques('classes', { ecole_id: ecoleId });
      classesEcole.value = data.classes || [];
    } finally {
      chargementClasses.value = false;
    }
  },
);

async function envoyerFormulaire() {
  erreurSoumission.value = '';

  if (necessiteCompte.value && form.value.password !== passwordConfirm.value) {
    erreurSoumission.value = 'Les deux mots de passe saisis ne correspondent pas.';
    return;
  }

  if (props.typeInscription === 'directeur' && form.value.classes_standard_ids.length === 0) {
    erreurSoumission.value = 'Veuillez cocher au moins une classe ouverte dans votre école.';
    return;
  }

  soumissionEnCours.value = true;

  try {
    const payload = {
      type_inscription: props.typeInscription,
      token: props.token,
      website: form.value.website,
      nom_prenoms: form.value.nom_prenoms,
      matricule: form.value.matricule,
      nom_epoux: form.value.nom_epoux || null,
      genre: form.value.genre,
      date_naissance: form.value.date_naissance,
      telephone: form.value.telephone,
      email: form.value.email || null,
      corps_grade: form.value.corps_grade,
      statut_actuel: form.value.statut_actuel,
      statut_ancien: form.value.statut_ancien || null,
      fonction: form.value.fonction,
      date_premiere_prise_service: form.value.date_premiere_prise_service,
      date_arrivee_poste: form.value.date_arrivee_poste,
      date_arrivee_departement: form.value.date_arrivee_departement,
      departements_servis: form.value.departements_servis || null,
      annee_cap: form.value.annee_cap || null,
      notes_evaluation: form.value.notes_evaluation,
      observations: form.value.observations || null,
    };

    if (props.typeInscription === 'ccs') {
      payload.service_occupe = form.value.service_occupe;
      payload.password = form.value.password;
      if (modeCircoCcs.value === 'existante') {
        payload.circonscription_id = form.value.circonscription_id;
      } else {
        payload.nouvelle_circonscription = form.value.nouvelle_circonscription;
      }
    } else if (props.typeInscription === 'agent_cs') {
      payload.circonscription_id = form.value.circonscription_id;
      payload.service_occupe = form.value.service_occupe;
    } else if (props.typeInscription === 'directeur') {
      payload.circonscription_id = form.value.circonscription_id;
      payload.ecole_nom = form.value.ecole_nom;
      payload.type_etablissement = form.value.type_etablissement;
      payload.classes_standard_ids = form.value.classes_standard_ids;
      payload.assure_cours = form.value.assure_cours;
      payload.classe_standard_id = form.value.assure_cours ? form.value.classe_standard_id : null;
      payload.password = form.value.password;
    } else if (props.typeInscription === 'enseignant') {
      payload.circonscription_id = form.value.circonscription_id;
      payload.ecole_id = form.value.ecole_id;
      payload.ecole_classe_id = form.value.ecole_classe_id;
    }

    const res = await soumettreInscription(payload);
    resultatSoumission.value = res;
  } catch (err) {
    erreurSoumission.value = err.message || 'Erreur lors de la soumission de votre inscription.';
  } finally {
    soumissionEnCours.value = false;
  }
}

function reinitialiserPourNouvelEnregistrement() {
  resultatSoumission.value = null;
  erreurSoumission.value = '';
  passwordConfirm.value = '';
  form.value = etatInitialForm();
  initialiser();
}

onMounted(initialiser);
watch(() => [props.typeInscription, props.token], initialiser);
</script>
