<template>
  <div class="space-y-6">
    <!-- En-tête -->
    <div class="card flex flex-wrap items-center justify-between gap-4">
      <div>
        <p class="text-xs uppercase tracking-wider text-[#64748B] font-semibold">
          Espace Directeur d'école
        </p>
        <h1 class="text-xl font-semibold text-[#263445] mt-1">
          {{ ecole?.nom || 'Mon établissement' }}
        </h1>
        <p class="text-sm text-[#64748B]">
          {{ ecole?.circonscriptions?.nom || '' }}
          <span v-if="ecole">
            — École {{ ecole.type_etablissement === 'maternelle' ? 'maternelle' : 'primaire' }}
          </span>
        </p>
      </div>

      <button type="button" class="btn-secondary text-sm" :disabled="chargement" @click="chargerDonnees">
        {{ chargement ? 'Actualisation...' : 'Actualiser' }}
      </button>
    </div>

    <!-- Onglets Directeur -->
    <div class="flex flex-wrap gap-2 border-b border-[#E2E8F0] pb-2">
      <button
        type="button"
        :class="onglet === 'validation' ? 'btn-primary text-sm' : 'btn-secondary text-sm'"
        @click="onglet = 'validation'"
      >
        Enseignants à valider ({{ inscriptionsEnAttente.length }})
      </button>
      <button
        type="button"
        :class="onglet === 'effectifs' ? 'btn-primary text-sm' : 'btn-secondary text-sm'"
        @click="onglet = 'effectifs'"
      >
        Effectifs de l'école ({{ agents.length }})
      </button>
      <button
        type="button"
        :class="onglet === 'classes' ? 'btn-primary text-sm' : 'btn-secondary text-sm'"
        @click="onglet = 'classes'"
      >
        Classes ouvertes ({{ classesSelectionnees.length }})
      </button>
    </div>

    <div v-if="erreur" class="card border-[#FECACA] bg-[#FEF2F2] text-sm text-[#991B1B]">
      {{ erreur }}
    </div>

    <!-- Onglet 1 : Validation des enseignants -->
    <section v-if="onglet === 'validation'" class="space-y-4">
      <div class="card space-y-3">
        <h2 class="text-base font-semibold text-[#263445]">
          Inscriptions d'enseignants en attente de confirmation
        </h2>
        <p class="text-sm text-[#64748B]">
          Vérifiez chaque fiche soumise pour votre école avant de confirmer son entrée dans les effectifs officiels ou de la rejeter avec un motif.
        </p>

        <div v-if="inscriptionsEnAttente.length === 0" class="py-6 text-center text-sm text-[#64748B]">
          Aucune inscription d'enseignant en attente pour votre école.
        </div>

        <div v-else class="space-y-4">
          <div
            v-for="ins in inscriptionsEnAttente"
            :key="ins.id"
            class="border border-[#E2E8F0] rounded-md p-4 bg-[#F7F8FA] space-y-3"
          >
            <div class="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div class="font-semibold text-[#263445]">{{ ins.nom_prenoms }}</div>
                <div class="text-xs text-[#64748B]">
                  Réf. : {{ ins.reference }} — Matricule : <strong>{{ ins.matricule }}</strong>
                </div>
              </div>
              <span class="badge-attente">En attente</span>
            </div>

            <div class="grid sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs text-[#263445]">
              <div><span class="text-[#64748B]">Classe demandée :</span> {{ ins.ecole_classes?.classes_standards?.libelle || '—' }}</div>
              <div><span class="text-[#64748B]">Corps et grade :</span> {{ ins.corps_grade }}</div>
              <div><span class="text-[#64748B]">Statut actuel :</span> {{ ins.statut_actuel }}</div>
              <div><span class="text-[#64748B]">Fonction :</span> {{ ins.fonction }}</div>
              <div><span class="text-[#64748B]">Téléphone :</span> {{ ins.telephone }}</div>
              <div><span class="text-[#64748B]">Date de naissance :</span> {{ formatDateFr(ins.date_naissance) }}</div>
            </div>

            <div class="flex flex-wrap justify-end gap-2 pt-2 border-t border-[#E2E8F0]">
              <button
                type="button"
                class="btn-danger text-xs"
                :disabled="decisionEnCours === ins.id"
                @click="ouvrirRejet(ins)"
              >
                Rejeter avec motif
              </button>
              <button
                type="button"
                class="btn-success text-xs"
                :disabled="decisionEnCours === ins.id"
                @click="confirmerEnseignant(ins)"
              >
                {{ decisionEnCours === ins.id ? 'Traitement...' : 'Confirmer dans les effectifs' }}
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Historique récent des rejets -->
      <div v-if="inscriptionsRejetees.length > 0" class="card space-y-3">
        <h3 class="text-sm font-semibold text-[#263445]">Inscriptions récemment rejetées</h3>
        <div class="space-y-2">
          <div
            v-for="rej in inscriptionsRejetees"
            :key="rej.id"
            class="border border-[#E2E8F0] rounded-md p-3 text-xs flex flex-wrap justify-between gap-2"
          >
            <div>
              <strong>{{ rej.nom_prenoms }}</strong> ({{ rej.matricule }}) —
              <span class="text-[#991B1B]">Motif : {{ rej.motif_rejet }}</span>
            </div>
            <span class="badge-rejetee">Rejetée</span>
          </div>
        </div>
      </div>
    </section>

    <!-- Onglet 2 : Effectifs de l'école -->
    <section v-if="onglet === 'effectifs'">
      <TableauEffectifs
        titre="Effectifs confirmés de l'école"
        :agents="agents"
        :can-filter-circo="false"
        :can-filter-ecole="false"
        :can-delete-agent="peutSupprimer"
        :scope-circonscription-nom="ecole?.circonscriptions?.nom || 'Circonscription'"
        :departement="parametres.departement || 'OUEME'"
        :annee-scolaire="parametres.annee_scolaire || '2026-2027'"
        :nombre-classes-autorisees="classesSelectionnees.length"
        @deleted="chargerDonnees"
      />
    </section>

    <!-- Onglet 3 : Gestion des classes ouvertes -->
    <section v-if="onglet === 'classes'" class="card space-y-4">
      <div>
        <h2 class="text-base font-semibold text-[#263445]">Classes fonctionnelles de l'école</h2>
        <p class="text-sm text-[#64748B] mt-1">
          Cochez les classes réellement ouvertes dans votre établissement. Une classe déclarée par un enseignant actif ou en attente ne peut pas être retirée tant que ces fiches y sont rattachées.
        </p>
      </div>

      <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <label
          v-for="cl in classesStandards"
          :key="cl.id"
          class="flex items-center gap-2 border border-[#E2E8F0] rounded-md px-3 py-2.5 text-sm cursor-pointer hover:bg-[#F1F4F7]"
        >
          <input type="checkbox" :value="cl.id" v-model="classesSelectionnees" />
          <span>{{ cl.libelle }}</span>
        </label>
      </div>

      <div v-if="messageClasses" class="text-sm text-[#166534] bg-[#F0FDF4] border border-[#BBF7D0] rounded-md p-3">
        {{ messageClasses }}
      </div>
      <div v-if="erreurClasses" class="text-sm text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-md p-3">
        {{ erreurClasses }}
      </div>

      <div class="flex justify-end">
        <button
          type="button"
          class="btn-primary text-sm"
          :disabled="sauvegardeClassesEnCours"
          @click="enregistrerClasses"
        >
          {{ sauvegardeClassesEnCours ? 'Enregistrement...' : 'Enregistrer les classes ouvertes' }}
        </button>
      </div>
    </section>

    <!-- Modale rejet enseignant -->
    <div
      v-if="inscriptionARejeter"
      class="fixed inset-0 z-50 bg-[#263445]/40 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div class="bg-white border border-[#E2E8F0] rounded-lg max-w-md w-full p-6 space-y-4">
        <h3 class="text-base font-semibold text-[#991B1B]">Rejeter l'inscription</h3>
        <p class="text-sm text-[#263445]">
          Indiquez le motif du rejet pour <strong>{{ inscriptionARejeter.nom_prenoms }}</strong> ({{ inscriptionARejeter.matricule }}).
        </p>
        <div>
          <label class="label-field" for="motif-rejet">Motif du rejet (5 caractères minimum) *</label>
          <textarea
            id="motif-rejet"
            v-model="motifRejet"
            rows="3"
            class="input-field"
            placeholder="Ex : Cet enseignant n'est pas affecté à cette école ou mauvaise classe..."
          ></textarea>
        </div>
        <p v-if="erreurRejet" class="text-sm text-[#991B1B]">{{ erreurRejet }}</p>
        <div class="flex justify-end gap-2">
          <button type="button" class="btn-secondary text-sm" @click="inscriptionARejeter = null">Annuler</button>
          <button
            type="button"
            class="btn-danger text-sm"
            :disabled="decisionEnCours === inscriptionARejeter.id"
            @click="validerRejet"
          >
            Confirmer le rejet
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { supabase } from '../lib/supabase';
import { useAuth } from '../stores/auth';
import TableauEffectifs from '../components/TableauEffectifs.vue';

const { ecoleId } = useAuth();

const onglet = ref('validation');
const chargement = ref(false);
const erreur = ref('');

const ecole = ref(null);
const agents = ref([]);
const inscriptions = ref([]);
const classesStandards = ref([]);
const classesSelectionnees = ref([]);
const parametres = ref({ annee_scolaire: '2026-2027', departement: 'OUEME' });

const decisionEnCours = ref(null);
const inscriptionARejeter = ref(null);
const motifRejet = ref('');
const erreurRejet = ref('');

const sauvegardeClassesEnCours = ref(false);
const messageClasses = ref('');
const erreurClasses = ref('');

const inscriptionsEnAttente = computed(() =>
  inscriptions.value.filter((i) => i.statut === 'en_attente'),
);

const inscriptionsRejetees = computed(() =>
  inscriptions.value.filter((i) => i.statut === 'rejetee'),
);

function peutSupprimer(agent) {
  return agent.type_agent === 'enseignant';
}

function formatDateFr(value) {
  if (!value) return '';
  const parts = String(value).slice(0, 10).split('-');
  return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : String(value);
}

async function chargerDonnees() {
  if (!ecoleId.value) return;
  chargement.value = true;
  erreur.value = '';

  try {
    const [ecoleRes, insRes, persRes, ecClassesRes, paramsRes] = await Promise.all([
      supabase
        .from('ecoles')
        .select('id, nom, type_etablissement, circonscription_id, circonscriptions(nom)')
        .eq('id', ecoleId.value)
        .single(),
      supabase
        .from('inscriptions')
        .select('*, ecole_classes(classes_standards(libelle))')
        .eq('ecole_id', ecoleId.value)
        .eq('type_inscription', 'enseignant')
        .order('cree_le', { ascending: false }),
      supabase
        .from('v_personnel')
        .select('*')
        .is('supprime_le', null)
        .order('nom_prenoms'),
      supabase
        .from('ecole_classes')
        .select('classe_standard_id')
        .eq('ecole_id', ecoleId.value),
      supabase.from('parametres').select('cle, valeur'),
    ]);

    if (ecoleRes.error) throw ecoleRes.error;
    if (insRes.error) throw insRes.error;
    if (persRes.error) throw persRes.error;

    ecole.value = ecoleRes.data;
    inscriptions.value = insRes.data || [];
    agents.value = persRes.data || [];
    classesSelectionnees.value = (ecClassesRes.data || []).map((c) => c.classe_standard_id);

    if (paramsRes.data) {
      parametres.value = Object.fromEntries(paramsRes.data.map((p) => [p.cle, p.valeur]));
    }

    if (ecole.value?.type_etablissement) {
      const { data: stdData, error: stdErr } = await supabase
        .from('classes_standards')
        .select('id, code, libelle, type_etablissement, ordre')
        .eq('type_etablissement', ecole.value.type_etablissement)
        .order('ordre');
      if (stdErr) throw stdErr;
      classesStandards.value = stdData || [];
    }
  } catch (err) {
    erreur.value = err.message || 'Impossible de charger les données de votre école.';
  } finally {
    chargement.value = false;
  }
}

async function confirmerEnseignant(ins) {
  erreur.value = '';
  decisionEnCours.value = ins.id;
  try {
    const { error: rpcErr } = await supabase.rpc('decider_inscription', {
      p_inscription_id: ins.id,
      p_decision: 'confirmee',
      p_motif: null,
    });
    if (rpcErr) throw rpcErr;
    await chargerDonnees();
  } catch (err) {
    erreur.value = err.message || 'Erreur lors de la confirmation.';
  } finally {
    decisionEnCours.value = null;
  }
}

function ouvrirRejet(ins) {
  inscriptionARejeter.value = ins;
  motifRejet.value = '';
  erreurRejet.value = '';
}

async function validerRejet() {
  erreurRejet.value = '';
  if (motifRejet.value.trim().length < 5) {
    erreurRejet.value = 'Veuillez saisir un motif d\'au moins 5 caractères.';
    return;
  }

  const cible = inscriptionARejeter.value;
  decisionEnCours.value = cible.id;
  try {
    const { error: rpcErr } = await supabase.rpc('decider_inscription', {
      p_inscription_id: cible.id,
      p_decision: 'rejetee',
      p_motif: motifRejet.value.trim(),
    });
    if (rpcErr) throw rpcErr;
    inscriptionARejeter.value = null;
    await chargerDonnees();
  } catch (err) {
    erreurRejet.value = err.message || 'Erreur lors du rejet.';
  } finally {
    decisionEnCours.value = null;
  }
}

async function enregistrerClasses() {
  messageClasses.value = '';
  erreurClasses.value = '';
  if (classesSelectionnees.value.length === 0) {
    erreurClasses.value = 'Une école doit avoir au moins une classe ouverte.';
    return;
  }

  sauvegardeClassesEnCours.value = true;
  try {
    const { error: rpcErr } = await supabase.rpc('mettre_a_jour_classes_ecole', {
      p_ecole_id: ecoleId.value,
      p_classes: classesSelectionnees.value,
    });
    if (rpcErr) throw rpcErr;
    messageClasses.value = 'Les classes ouvertes de votre école ont été mises à jour.';
  } catch (err) {
    erreurClasses.value = err.message || 'Impossible de mettre à jour les classes.';
  } finally {
    sauvegardeClassesEnCours.value = false;
  }
}

onMounted(chargerDonnees);
</script>
