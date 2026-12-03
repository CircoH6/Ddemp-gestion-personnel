<template>
  <div class="space-y-8">

    <!-- ========== EN-TÊTE ========== -->
    <div>
      <h2 class="text-page-title font-semibold text-text-primary">Statistiques</h2>
      <p class="text-text-secondary text-base">
        Indicateurs clés sur le personnel du département.
      </p>
    </div>

    <!-- ========== ÉTATS ========== -->
    <div v-if="chargement" class="flex items-center justify-center py-12">
      <p class="text-text-secondary text-base">Chargement des statistiques&hellip;</p>
    </div>

    <div v-else-if="erreur" class="alert alert-error">
      {{ erreur }}
    </div>

    <!-- ========== CARTES STATISTIQUES ========== -->
    <div v-else class="grid md:grid-cols-3 gap-6">
      <div class="card p-6">
        <p class="text-xs font-semibold uppercase tracking-wider text-text-secondary mb-3">Effectifs totaux</p>
        <p class="text-3xl font-semibold text-text-primary">{{ stats.personnel }}</p>
        <p class="text-xs text-text-secondary mt-4">Fiches officielles validées</p>
      </div>
      <div class="card p-6">
        <p class="text-xs font-semibold uppercase tracking-wider text-text-secondary mb-3">En attente de validation</p>
        <p class="text-3xl font-semibold text-text-primary">{{ stats.attente }}</p>
        <p class="text-xs text-text-secondary mt-4">Inscriptions non traitées</p>
      </div>
      <div class="card p-6">
        <p class="text-xs font-semibold uppercase tracking-wider text-text-secondary mb-3">Rejetées</p>
        <p class="text-3xl font-semibold text-text-primary">{{ stats.rejetees }}</p>
        <p class="text-xs text-text-secondary mt-4">Inscriptions rejetées</p>
      </div>
      <div class="card p-6">
        <p class="text-xs font-semibold uppercase tracking-wider text-text-secondary mb-3">Écoles actives</p>
        <p class="text-3xl font-semibold text-text-primary">{{ stats.ecoles }}</p>
        <p class="text-xs text-text-secondary mt-4">Établissements ouverts</p>
      </div>
      <div class="card p-6">
        <p class="text-xs font-semibold uppercase tracking-wider text-text-secondary mb-3">Circonscriptions</p>
        <p class="text-3xl font-semibold text-text-primary">{{ stats.circonscriptions }}</p>
        <p class="text-xs text-text-secondary mt-4">Zones administratives</p>
      </div>
      <div class="card p-6">
        <p class="text-xs font-semibold uppercase tracking-wider text-text-secondary mb-3">Comptes actifs</p>
        <p class="text-3xl font-semibold text-text-primary">{{ stats.comptes }}</p>
        <p class="text-xs text-text-secondary mt-4">Utilisateurs connectés</p>
      </div>
    </div>

    <!-- ========== RÉPARTITION PAR CATÉGORIE ========== -->
    <div class="card p-6">
      <h3 class="text-section-title font-semibold text-text-primary mb-5">Répartition des effectifs par catégorie</h3>

      <div v-if="parCategorie.length === 0" class="py-8 text-center text-text-secondary">
        Aucune donnée disponible.
      </div>

      <div v-else class="overflow-x-auto">
        <table class="table">
          <thead>
            <tr>
              <th>Catégorie</th>
              <th class="w-64 text-center">Nombre d'agents</th>
              <th class="w-64 text-center">Pourcentage</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="c in parCategorie" :key="c.categorie">
              <td class="font-medium text-text-primary">{{ c.libelle }}</td>
              <td class="text-center">{{ c.count }}</td>
              <td class="text-center">
                <span class="text-text-secondary">{{ c.pourcentage }} %</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { supabase } from '../lib/supabase';

const stats = ref({
  personnel: 0,
  attente: 0,
  rejetees: 0,
  ecoles: 0,
  circonscriptions: 0,
  comptes: 0,
});

const parCategorie = ref([]);
const chargement = ref(false);
const erreur = ref(null);

async function chargerDonnees() {
  chargement.value = true;
  try {
    const [
      rPersonnel,
      rInscriptions,
      rEcoles,
      rCirconscriptions,
      rComptes,
    ] = await Promise.all([
      supabase.from('personnel').select('id, type_agent', { count: 'exact', head: true }).is('supprime_le', null),
      supabase.from('inscriptions').select('statut', { count: 'exact', head: true }),
      supabase.from('ecoles').select('id', { count: 'exact', head: true }).eq('actif', true),
      supabase.from('circonscriptions').select('id', { count: 'exact', head: true }),
      supabase.from('utilisateurs').select('id', { count: 'exact', head: true }).eq('actif', true),
    ]);

    stats.value.personnel = rPersonnel.count ?? 0;

    // Compter inscriptions par statut
    let attente = 0, rejetees = 0;
    // Note: head: true ne retourne pas les lignes, donc on fait des requêtes séparées pour les statuts
    const [rAttente, rRejetees] = await Promise.all([
      supabase.from('inscriptions').select('id', { count: 'exact', head: true }).eq('statut', 'en_attente'),
      supabase.from('inscriptions').select('id', { count: 'exact', head: true }).eq('statut', 'rejetee'),
    ]);
    stats.value.attente = rAttente.count ?? 0;
    stats.value.rejetees = rRejetees.count ?? 0;

    stats.value.ecoles = rEcoles.count ?? 0;
    stats.value.circonscriptions = rCirconscriptions.count ?? 0;
    stats.value.comptes = rComptes.count ?? 0;

    // Répartition par catégorie (type_agent)
    const { data: parCat } = await supabase
      .from('personnel')
      .select('type_agent')
      .is('supprime_le', null);

    const counts = {};
    (parCat || []).forEach((p) => {
      counts[p.type_agent] = (counts[p.type_agent] || 0) + 1;
    });

    const total = stats.value.personnel;
    const libelles = {
      bureau_cs: 'Bureau CS',
      directeur: 'Directeurs',
      enseignant: 'Enseignants',
    };

    parCategorie.value = Object.entries(counts).map(([key, val]) => ({
      categorie: key,
      libelle: libelles[key] || key,
      count: val,
      pourcentage: total > 0 ? Math.round((val / total) * 100) : 0,
    })).sort((a, b) => b.count - a.count);

  } catch (err) {
    erreur.value = err.message || 'Impossible de charger les statistiques.';
  } finally {
    chargement.value = false;
  }
}

onMounted(() => {
  chargerDonnees();
});
</script>
