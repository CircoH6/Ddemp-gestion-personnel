<template>
  <div class="space-y-6">
    <div class="card flex flex-wrap items-center justify-between gap-4">
      <div>
        <p class="text-xs uppercase tracking-wider text-[#64748B] font-semibold">
          Espace Chef de Circonscription Scolaire
        </p>
        <h1 class="text-xl font-semibold text-[#263445] mt-1">
          {{ circonscriptionNom || 'Circonscription scolaire' }}
        </h1>
        <p class="text-sm text-[#64748B]">
          Suivi des effectifs du bureau de la CS et des écoles de votre circonscription.
        </p>
      </div>

      <button type="button" class="btn-secondary text-sm" :disabled="chargement" @click="chargerDonnees">
        {{ chargement ? 'Actualisation...' : 'Actualiser' }}
      </button>
    </div>

    <!-- Compteurs -->
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <div class="card">
        <div class="text-xs text-[#64748B]">Effectif total</div>
        <div class="text-2xl font-semibold text-[#263445] mt-1">{{ agents.length }}</div>
      </div>
      <div class="card">
        <div class="text-xs text-[#64748B]">Bureau de la CS</div>
        <div class="text-2xl font-semibold text-[#263445] mt-1">{{ stats.bureau }}</div>
      </div>
      <div class="card">
        <div class="text-xs text-[#64748B]">Écoles maternelles</div>
        <div class="text-2xl font-semibold text-[#263445] mt-1">{{ stats.maternelle }}</div>
      </div>
      <div class="card">
        <div class="text-xs text-[#64748B]">Écoles primaires</div>
        <div class="text-2xl font-semibold text-[#263445] mt-1">{{ stats.primaire }}</div>
      </div>
    </div>

    <div v-if="erreur" class="card border-[#FECACA] bg-[#FEF2F2] text-sm text-[#991B1B]">
      {{ erreur }}
    </div>

    <TableauEffectifs
      v-else
      titre="Personnel de la circonscription"
      :agents="agents"
      :circonscriptions="circonscriptions"
      :ecoles="ecoles"
      :can-filter-circo="false"
      :can-filter-ecole="true"
      :can-delete-agent="peutSupprimer"
      :scope-circonscription-nom="circonscriptionNom || 'Circonscription'"
      :departement="parametres.departement || 'OUEME'"
      :annee-scolaire="parametres.annee_scolaire || '2026-2027'"
      :nombre-classes-autorisees="nbClassesOuvertes"
      @deleted="chargerDonnees"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { supabase } from '../lib/supabase';
import { useAuth } from '../stores/auth';
import TableauEffectifs from '../components/TableauEffectifs.vue';

const { profil, circonscriptionId } = useAuth();

const chargement = ref(false);
const erreur = ref('');
const circonscriptions = ref([]);
const ecoles = ref([]);
const agents = ref([]);
const nbClassesOuvertes = ref(0);
const parametres = ref({ annee_scolaire: '2026-2027', departement: 'OUEME' });

const circonscriptionNom = computed(() => circonscriptions.value[0]?.nom || '');

const stats = computed(() => ({
  bureau: agents.value.filter((a) => a.categorie === 'bureau_cs').length,
  maternelle: agents.value.filter((a) => a.categorie === 'ecole_maternelle').length,
  primaire: agents.value.filter((a) => a.categorie === 'ecole_primaire').length,
}));

function peutSupprimer(agent) {
  return agent.id !== profil.value?.personnel_id;
}

async function chargerDonnees() {
  if (!circonscriptionId.value) return;
  chargement.value = true;
  erreur.value = '';

  try {
    const [circoRes, ecolesRes, persRes, classesRes, paramsRes] = await Promise.all([
      supabase.from('circonscriptions').select('id, nom').eq('id', circonscriptionId.value),
      supabase.from('ecoles').select('id, nom, type_etablissement, circonscription_id').eq('actif', true).order('nom'),
      supabase.from('v_personnel').select('*').is('supprime_le', null).order('nom_prenoms'),
      supabase.from('ecole_classes').select('id', { count: 'exact', head: true }),
      supabase.from('parametres').select('cle, valeur'),
    ]);

    if (circoRes.error) throw circoRes.error;
    if (ecolesRes.error) throw ecolesRes.error;
    if (persRes.error) throw persRes.error;

    circonscriptions.value = circoRes.data || [];
    ecoles.value = ecolesRes.data || [];
    agents.value = persRes.data || [];
    nbClassesOuvertes.value = classesRes.count ?? 0;

    if (paramsRes.data) {
      parametres.value = Object.fromEntries(paramsRes.data.map((p) => [p.cle, p.valeur]));
    }
  } catch (err) {
    erreur.value = err.message || 'Impossible de charger les effectifs de la circonscription.';
  } finally {
    chargement.value = false;
  }
}

onMounted(chargerDonnees);
</script>
