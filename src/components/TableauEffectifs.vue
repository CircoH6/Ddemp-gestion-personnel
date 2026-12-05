<template>
  <div class="space-y-4">
    <!-- Barre de filtres et d'export -->
    <div class="card space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-base font-semibold text-[#263445]">
            {{ titre }} ({{ agentsFiltres.length }})
          </h2>
          <p class="text-xs text-[#64748B]">
            Les filtres appliqués ci-dessous déterminent exactement le contenu de l'export Excel (26 colonnes).
          </p>
        </div>

        <div class="flex flex-wrap gap-2">
          <button type="button" class="btn-secondary text-sm" @click="reinitialiserFiltres">
            Réinitialiser les filtres
          </button>
          <button
            type="button"
            class="btn-primary text-sm"
            :disabled="exportEnCours || agentsFiltres.length === 0"
            @click="lancerExportExcel"
          >
            {{ exportEnCours ? 'Export en cours...' : 'Exporter le cahier (.xlsx)' }}
          </button>
        </div>
      </div>

      <div class="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        <div>
          <label class="label-field" for="filtre-recherche">Recherche (nom ou matricule)</label>
          <input
            id="filtre-recherche"
            type="text"
            v-model="filtres.recherche"
            class="input-field"
            placeholder="Nom, prénoms ou N°Mle..."
          />
        </div>

        <div v-if="canFilterCirco">
          <label class="label-field" for="filtre-circo">Circonscription scolaire</label>
          <select id="filtre-circo" v-model="filtres.circonscription_id" class="input-field">
            <option value="">Toutes les circonscriptions</option>
            <option v-for="c in circonscriptions" :key="c.id" :value="c.id">{{ c.nom }}</option>
          </select>
        </div>

        <div v-if="canFilterEcole">
          <label class="label-field" for="filtre-ecole">École</label>
          <select id="filtre-ecole" v-model="filtres.ecole_id" class="input-field">
            <option value="">Toutes les écoles</option>
            <option v-for="e in ecolesDisponibles" :key="e.id" :value="e.id">{{ e.nom }}</option>
          </select>
        </div>

        <div>
          <label class="label-field" for="filtre-cat">Catégorie / Section</label>
          <select id="filtre-cat" v-model="filtres.categorie" class="input-field">
            <option value="">Toutes les sections</option>
            <option value="bureau_cs">Bureau de la Circonscription Scolaire</option>
            <option value="ecole_maternelle">Écoles maternelles</option>
            <option value="ecole_primaire">Écoles primaires</option>
          </select>
        </div>

        <div>
          <label class="label-field" for="filtre-statut">Statut actuel</label>
          <select id="filtre-statut" v-model="filtres.statut_actuel" class="input-field">
            <option value="">Tous les statuts</option>
            <option v-for="s in statutsUniques" :key="s" :value="s">{{ s }}</option>
          </select>
        </div>

        <div>
          <label class="label-field" for="filtre-fonction">Fonction</label>
          <select id="filtre-fonction" v-model="filtres.fonction" class="input-field">
            <option value="">Toutes les fonctions</option>
            <option v-for="f in fonctionsUniques" :key="f" :value="f">{{ f }}</option>
          </select>
        </div>
      </div>
    </div>

    <!-- Tableau des effectifs -->
    <div class="card p-0 overflow-hidden">
      <div v-if="agentsFiltres.length === 0" class="p-8 text-center text-sm text-[#64748B]">
        Aucun agent ne correspond aux filtres sélectionnés.
      </div>

      <div v-else class="overflow-x-auto">
        <table class="w-full text-sm border-collapse">
          <thead>
            <tr class="bg-[#F1F4F7] border-b border-[#E2E8F0] text-left text-xs uppercase tracking-wide text-[#64748B]">
              <th class="px-3 py-3">N°</th>
              <th class="px-3 py-3">Nom &amp; Prénoms</th>
              <th class="px-3 py-3">N°Mle</th>
              <th class="px-3 py-3">Genre</th>
              <th class="px-3 py-3">Corps et Grade</th>
              <th class="px-3 py-3">Statut</th>
              <th class="px-3 py-3">Fonction</th>
              <th class="px-3 py-3">Affectation / Classe</th>
              <th class="px-3 py-3">Âge</th>
              <th class="px-3 py-3">Retraite</th>
              <th class="px-3 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="(agent, index) in agentsFiltres"
              :key="agent.id"
              class="border-b border-[#E2E8F0] hover:bg-[#F7F8FA]"
            >
              <td class="px-3 py-2.5 text-[#64748B]">{{ index + 1 }}</td>
              <td class="px-3 py-2.5 font-medium text-[#263445]">{{ agent.nom_prenoms }}</td>
              <td class="px-3 py-2.5 font-mono text-xs">{{ agent.matricule }}</td>
              <td class="px-3 py-2.5">{{ agent.genre }}</td>
              <td class="px-3 py-2.5">{{ agent.corps_grade }}</td>
              <td class="px-3 py-2.5">{{ agent.statut_actuel }}</td>
              <td class="px-3 py-2.5">{{ agent.fonction }}</td>
              <td class="px-3 py-2.5">
                <div>{{ agent.ecole_nom || agent.circonscription_nom }}</div>
                <div class="text-xs text-[#64748B]">{{ agent.cours_tenu_service || '—' }}</div>
              </td>
              <td class="px-3 py-2.5">{{ agent.age ?? '—' }}</td>
              <td class="px-3 py-2.5 whitespace-nowrap">
                {{ agent.date_retraite ? formatDateFr(agent.date_retraite) : 'Non calculée' }}
              </td>
              <td class="px-3 py-2.5 text-right whitespace-nowrap space-x-2">
                <button type="button" class="btn-secondary text-xs py-1 px-2.5" @click="agentDetail = agent">
                  Voir la fiche
                </button>
                <button
                  v-if="canDeleteAgent(agent)"
                  type="button"
                  class="btn-danger text-xs py-1 px-2.5"
                  @click="ouvrirSuppression(agent)"
                >
                  Supprimer
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Modale fiche complète (26 colonnes) -->
    <div
      v-if="agentDetail"
      class="fixed inset-0 z-50 bg-[#263445]/40 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div class="bg-white border border-[#E2E8F0] rounded-lg max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5">
        <div class="flex items-start justify-between gap-4 border-b border-[#E2E8F0] pb-3">
          <div>
            <p class="text-xs text-[#64748B] uppercase tracking-wide">Fiche individuelle du personnel</p>
            <h3 class="text-lg font-semibold text-[#263445]">{{ agentDetail.nom_prenoms }}</h3>
            <p class="text-xs text-[#64748B]">Matricule : {{ agentDetail.matricule }}</p>
          </div>
          <button type="button" class="btn-secondary text-xs" @click="agentDetail = null">Fermer</button>
        </div>

        <div class="grid sm:grid-cols-2 gap-3 text-sm">
          <div><span class="text-[#64748B]">Nom de l'époux :</span> {{ agentDetail.nom_epoux || '—' }}</div>
          <div><span class="text-[#64748B]">Genre :</span> {{ agentDetail.genre === 'F' ? 'Féminin' : 'Masculin' }}</div>
          <div><span class="text-[#64748B]">Date de naissance :</span> {{ formatDateFr(agentDetail.date_naissance) }}</div>
          <div><span class="text-[#64748B]">Âge :</span> {{ agentDetail.age ?? '—' }} ans</div>
          <div><span class="text-[#64748B]">Circonscription :</span> {{ agentDetail.circonscription_nom }}</div>
          <div><span class="text-[#64748B]">École :</span> {{ agentDetail.ecole_nom || 'Bureau de la CS' }}</div>
          <div><span class="text-[#64748B]">Corps et grade :</span> {{ agentDetail.corps_grade }} ({{ agentDetail.categorie_administrative ? `Cat. ${agentDetail.categorie_administrative}` : 'Catégorie non définie' }})</div>
          <div><span class="text-[#64748B]">Fonction :</span> {{ agentDetail.fonction }}</div>
          <div><span class="text-[#64748B]">Statut actuel :</span> {{ agentDetail.statut_actuel }}</div>
          <div><span class="text-[#64748B]">Ancien statut :</span> {{ agentDetail.statut_ancien || '—' }}</div>
          <div><span class="text-[#64748B]">Cours tenu / service :</span> {{ agentDetail.cours_tenu_service || '—' }}</div>
          <div><span class="text-[#64748B]">Année du CAP :</span> {{ agentDetail.annee_cap || '—' }}</div>
          <div><span class="text-[#64748B]">1re prise de service :</span> {{ formatDateFr(agentDetail.date_premiere_prise_service) }}</div>
          <div><span class="text-[#64748B]">Ancienneté générale :</span> {{ agentDetail.anciennete_generale || '—' }}</div>
          <div><span class="text-[#64748B]">Arrivée au département :</span> {{ formatDateFr(agentDetail.date_arrivee_departement) }}</div>
          <div><span class="text-[#64748B]">Ancienneté département :</span> {{ agentDetail.anciennete_departement || '—' }}</div>
          <div><span class="text-[#64748B]">Arrivée au poste :</span> {{ formatDateFr(agentDetail.date_arrivee_poste) }}</div>
          <div><span class="text-[#64748B]">Ancienneté au poste :</span> {{ agentDetail.anciennete_poste || '—' }}</div>
          <div><span class="text-[#64748B]">Date de retraite :</span> {{ agentDetail.date_retraite ? formatDateFr(agentDetail.date_retraite) : 'Non calculée (catégorie ou règle absente)' }}</div>
          <div><span class="text-[#64748B]">Départements servis :</span> {{ agentDetail.departements_servis || '—' }}</div>
          <div><span class="text-[#64748B]">Téléphone :</span> {{ agentDetail.telephone }}</div>
          <div><span class="text-[#64748B]">Adresse électronique :</span> {{ agentDetail.email || '—' }}</div>
          <div class="sm:col-span-2">
            <span class="text-[#64748B]">Notes d'évaluation :</span>
            <span v-if="agentDetail.notes_evaluation && Object.keys(agentDetail.notes_evaluation).length > 0">
              <span v-for="(val, an) in agentDetail.notes_evaluation" :key="an" class="mr-3">
                {{ an }} : <strong>{{ val }}</strong>
              </span>
            </span>
            <span v-else>—</span>
          </div>
          <div class="sm:col-span-2"><span class="text-[#64748B]">Observations :</span> {{ agentDetail.observations || '—' }}</div>
        </div>
      </div>
    </div>

    <!-- Modale suppression avec motif obligatoire -->
    <div
      v-if="agentASupprimer"
      class="fixed inset-0 z-50 bg-[#263445]/40 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div class="bg-white border border-[#E2E8F0] rounded-lg max-w-md w-full p-6 space-y-4">
        <h3 class="text-base font-semibold text-[#991B1B]">Supprimer cette fiche</h3>
        <p class="text-sm text-[#263445]">
          Vous êtes sur le point de retirer <strong>{{ agentASupprimer.nom_prenoms }}</strong> ({{ agentASupprimer.matricule }}) des effectifs actifs. Cette action est journalisée et désactive son éventuel compte d'accès.
        </p>

        <div>
          <label class="label-field" for="motif-suppression">Motif de la suppression (5 caractères minimum) *</label>
          <textarea
            id="motif-suppression"
            v-model="motifSuppression"
            rows="3"
            class="input-field"
            placeholder="Ex : Erreur de saisie, mutation, départ..."
            required
          ></textarea>
        </div>

        <p v-if="erreurSuppression" class="text-sm text-[#991B1B]">{{ erreurSuppression }}</p>

        <div class="flex justify-end gap-2">
          <button type="button" class="btn-secondary text-sm" @click="agentASupprimer = null">
            Annuler
          </button>
          <button
            type="button"
            class="btn-danger text-sm"
            :disabled="suppressionEnCours"
            @click="confirmerSuppression"
          >
            {{ suppressionEnCours ? 'Suppression...' : 'Confirmer la suppression' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue';
import { supabase } from '../lib/supabase';
import { exporterCahierControle } from '../lib/exportExcel';

const props = defineProps({
  titre: { type: String, default: 'Effectifs enregistrés' },
  agents: { type: Array, default: () => [] },
  circonscriptions: { type: Array, default: () => [] },
  ecoles: { type: Array, default: () => [] },
  canFilterCirco: { type: Boolean, default: false },
  canFilterEcole: { type: Boolean, default: false },
  canDeleteAgent: { type: Function, default: () => false },
  scopeCirconscriptionNom: { type: String, default: 'Toutes les circonscriptions' },
  departement: { type: String, default: 'OUEME' },
  anneeScolaire: { type: String, default: '2026-2027' },
  nombreClassesAutorisees: { type: [Number, String], default: '' },
});

const emit = defineEmits(['deleted']);

const filtres = ref({
  recherche: '',
  circonscription_id: '',
  ecole_id: '',
  categorie: '',
  statut_actuel: '',
  fonction: '',
});

const agentDetail = ref(null);
const agentASupprimer = ref(null);
const motifSuppression = ref('');
const erreurSuppression = ref('');
const suppressionEnCours = ref(false);
const exportEnCours = ref(false);

watch(
  () => filtres.value.circonscription_id,
  () => {
    filtres.value.ecole_id = '';
  },
);

const ecolesDisponibles = computed(() => {
  if (!filtres.value.circonscription_id) return props.ecoles;
  return props.ecoles.filter((e) => e.circonscription_id === filtres.value.circonscription_id);
});

const statutsUniques = computed(() => {
  const set = new Set(props.agents.map((a) => a.statut_actuel).filter(Boolean));
  return Array.from(set).sort((a, b) => a.localeCompare(b, 'fr'));
});

const fonctionsUniques = computed(() => {
  const set = new Set(props.agents.map((a) => a.fonction).filter(Boolean));
  return Array.from(set).sort((a, b) => a.localeCompare(b, 'fr'));
});

const agentsFiltres = computed(() => {
  const q = filtres.value.recherche.trim().toLowerCase();
  return props.agents.filter((a) => {
    if (filtres.value.circonscription_id && a.circonscription_id !== filtres.value.circonscription_id) return false;
    if (filtres.value.ecole_id && a.ecole_id !== filtres.value.ecole_id) return false;
    if (filtres.value.categorie && a.categorie !== filtres.value.categorie) return false;
    if (filtres.value.statut_actuel && a.statut_actuel !== filtres.value.statut_actuel) return false;
    if (filtres.value.fonction && a.fonction !== filtres.value.fonction) return false;
    if (q) {
      const nom = (a.nom_prenoms || '').toLowerCase();
      const mat = (a.matricule || '').toLowerCase();
      if (!nom.includes(q) && !mat.includes(q)) return false;
    }
    return true;
  });
});

function formatDateFr(value) {
  if (!value) return '';
  const s = String(value).slice(0, 10);
  const parts = s.split('-');
  if (parts.length !== 3) return String(value);
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function reinitialiserFiltres() {
  filtres.value = {
    recherche: '',
    circonscription_id: '',
    ecole_id: '',
    categorie: '',
    statut_actuel: '',
    fonction: '',
  };
}

function ouvrirSuppression(agent) {
  agentASupprimer.value = agent;
  motifSuppression.value = '';
  erreurSuppression.value = '';
}

async function confirmerSuppression() {
  erreurSuppression.value = '';
  if (motifSuppression.value.trim().length < 5) {
    erreurSuppression.value = 'Veuillez saisir un motif d\'au moins 5 caractères.';
    return;
  }

  suppressionEnCours.value = true;
  try {
    const { error } = await supabase.rpc('supprimer_fiche_personnel', {
      p_personnel_id: agentASupprimer.value.id,
      p_motif: motifSuppression.value.trim(),
    });
    if (error) throw error;
    agentASupprimer.value = null;
    emit('deleted');
  } catch (err) {
    erreurSuppression.value = err.message || 'Impossible de supprimer cette fiche.';
  } finally {
    suppressionEnCours.value = false;
  }
}

async function lancerExportExcel() {
  exportEnCours.value = true;
  try {
    const circoSelectionnee = filtres.value.circonscription_id
      ? props.circonscriptions.find((c) => c.id === filtres.value.circonscription_id)?.nom
      : null;

    await exporterCahierControle({
      agents: agentsFiltres.value,
      circonscriptionNom: circoSelectionnee || props.scopeCirconscriptionNom,
      departement: props.departement,
      anneeScolaire: props.anneeScolaire,
      nombreClassesAutorisees: props.nombreClassesAutorisees,
      nomFichier: `cahier-controle-${new Date().toISOString().slice(0, 10)}.xlsx`,
    });
  } finally {
    exportEnCours.value = false;
  }
}
</script>
