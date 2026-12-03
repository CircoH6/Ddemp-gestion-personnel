<template>
  <div class="space-y-8">

    <!-- ========== RÉCAPITULATIF ========== -->
    <div class="grid md:grid-cols-3 gap-6">
      <div class="card p-6">
        <p class="text-xs font-semibold uppercase tracking-wider text-text-secondary mb-3">Effectifs totaux</p>
        <p class="text-3xl font-semibold text-text-primary">{{ totalPersonnel }}</p>
      </div>
      <div class="card p-6">
        <p class="text-xs font-semibold uppercase tracking-wider text-text-secondary mb-3">Inscriptions en attente</p>
        <p class="text-3xl font-semibold text-text-primary">{{ totalInscriptions }}</p>
      </div>
      <div class="card p-6">
        <p class="text-xs font-semibold uppercase tracking-wider text-text-secondary mb-3">Écoles actives</p>
        <p class="text-3xl font-semibold text-text-primary">{{ totalEcoles }}</p>
      </div>
    </div>

    <!-- ========== RÈGLES DE RETRAITE ========== -->
    <div class="card p-6">
      <h2 class="text-section-title font-semibold text-text-primary mb-5">Règles de retraite applicables</h2>
      <p class="text-secondary text-base mb-5">
        Les âges d'admission à la retraite sont définis par la loi n° 2015-19 du 02 avril 2015
        modifiant le code des pensions. La date de retraite est calculée automatiquement sur chaque fiche
        d'agent, selon sa catégorie administrative (déduite de son corps et grade).
      </p>

      <div class="overflow-x-auto">
        <table class="table">
          <thead>
            <tr>
              <th class="w-20">Catégorie</th>
              <th>Âge limite</th>
              <th class="text-left">Référence légale</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><span class="badge badge-confirmee">A</span></td>
              <td>60 ans</td>
              <td>loi n° 2015-19, code des pensions</td>
            </tr>
            <tr>
              <td><span class="badge badge-confirmee">B</span></td>
              <td>58 ans</td>
              <td>loi n° 2015-19, code des pensions</td>
            </tr>
            <tr>
              <td><span class="badge badge-confirmee">C</span></td>
              <td>55 ans</td>
              <td>loi n° 2015-19, code des pensions</td>
            </tr>
            <tr>
              <td><span class="badge badge-confirmee">D</span></td>
              <td>55 ans</td>
              <td>loi n° 2015-19, code des pensions</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- ========== ACTIONS RAPIDES ========== -->
    <div class="card p-6">
      <h2 class="text-section-title font-semibold text-text-primary mb-5">Actions rapides</h2>
      <div class="grid md:grid-cols-3 gap-4">
        <button
          @click="activeView = 'inscription'"
          class="btn-secondary w-full text-left justify-between px-5 py-4"
        >
          <span>Nouvelle inscription</span>
          <span>📋</span>
        </button>
        <button
          @click="activeView = 'personnel'"
          class="btn-secondary w-full text-left justify-between px-5 py-4"
        >
          <span>Consulter les effectifs</span>
          <span>👥</span>
        </button>
        <button
          @click="activeView = 'export'"
          class="btn-secondary w-full text-left justify-between px-5 py-4"
        >
          <span>Exporter le cahier</span>
          <span>📤</span>
        </button>
      </div>
    </div>

  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { supabase } from '../lib/supabase';
import { useAuth } from '../stores/auth';

const { isRh } = useAuth();

const totalPersonnel = ref(0);
const totalInscriptions = ref(0);
const totalEcoles = ref(0);

const chargement = ref(false);
const erreur = ref(null);

async function chargerStatistiques() {
  chargement.value = true;
  try {
    const [r1, r2, r3] = await Promise.all([
      supabase.from('personnel').select('id', { count: 'exact', head: true }),
      supabase.from('inscriptions').select('id', { count: 'exact', head: true }).eq('statut', 'en_attente'),
      supabase.from('ecoles').select('id', { count: 'exact', head: true }).eq('actif', true),
    ]);
    totalPersonnel.value = r1.count ?? 0;
    totalInscriptions.value = r2.count ?? 0;
    totalEcoles.value = r3.count ?? 0;
  } catch (err) {
    erreur.value = err.message || 'Impossible de charger les statistiques.';
  } finally {
    chargement.value = false;
  }
}

onMounted(() => {
  chargerStatistiques();
});
</script>
