<template>
  <div class="space-y-6">
    <div class="card">
      <h2 class="text-lg font-semibold text-benne-green mb-4">Bienvenue sur la plateforme de gestion du personnel</h2>
      <p class="text-gray-700 mb-4">
        Cette application permet à la DDEMP de Ouémé de gérer les fiches de personnel des enseignants,
        directeurs d'école et agents du bureau de la circonscription scolaire.
      </p>

      <div class="grid md:grid-cols-3 gap-4">
        <div class="card p-4 border-b-4 border-benne-blue">
          <h3 class="font-semibold text-benne-blue mb-2">Inscription</h3>
          <p class="text-sm text-gray-600 mb-4">
            Soumettre une fiche d'inscription via un lien public.
          </p>
          <button class="btn-primary text-sm" @click="allerInscription">Accéder aux formulaires</button>
        </div>
        <div class="card p-4 border-b-4 border-benne-green">
          <h3 class="font-semibold text-benne-green mb-2">Effectifs</h3>
          <p class="text-sm text-gray-600 mb-4">
            Consulter les effectifs officiels validés par circonscription ou école.
          </p>
          <button class="btn-primary text-sm" @click="allerEffectifs">Voir les effectifs</button>
        </div>
        <div class="card p-4 border-b-4 border-benne-orange">
          <h3 class="font-semibold text-benne-orange mb-2">Export</h3>
          <p class="text-sm text-gray-600 mb-4">
            Exporter le cahier de contrôle au format Excel.
          </p>
          <button class="btn-primary text-sm" @click="allerExport">Exporter</button>
        </div>
      </div>
    </div>

    <div class="card">
      <h3 class="font-semibold mb-4">Règles de retraite applicables (loi n° 2015-19)</h3>
      <table class="w-full text-sm border-collapse border border-gray-200">
        <thead>
          <tr class="bg-gray-50">
            <th class="px-3 py-2 text-left border-b border-gray-200 text-gray-600">Catégorie</th>
            <th class="px-3 py-2 text-left border-b border-gray-200 text-gray-600">Âge limite</th>
            <th class="px-3 py-2 text-left border-b border-gray-200 text-gray-600">Référence légale</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td class="px-3 py-2 border-b border-gray-100">A</td>
            <td class="px-3 py-2 border-b border-gray-100">60 ans</td>
            <td class="px-3 py-2 border-b border-gray-100">loi n° 2015-19, code des pensions</td>
          </tr>
          <tr>
            <td class="px-3 py-2 border-b border-gray-100">B</td>
            <td class="px-3 py-2 border-b border-gray-100">58 ans</td>
            <td class="px-3 py-2 border-b border-gray-100">loi n° 2015-19, code des pensions</td>
          </tr>
          <tr>
            <td class="px-3 py-2 border-b border-gray-100">C</td>
            <td class="px-3 py-2 border-b border-gray-100">55 ans</td>
            <td class="px-3 py-2 border-b border-gray-100">loi n° 2015-19, code des pensions</td>
          </tr>
          <tr>
            <td class="px-3 py-2 border-b border-gray-100">D</td>
            <td class="px-3 py-2 border-b border-gray-100">55 ans</td>
            <td class="px-3 py-2 border-b border-gray-100">loi n° 2015-19, code des pensions</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup>
import { useAuth } from '../stores/auth';

const { isAuthenticated } = useAuth();

function allerInscription() {
  // Navigation vers l'inscription (accessible sans authentification)
  window.appSetView?.('inscription');
}

function allerEffectifs() {
  if (!isAuthenticated.value) return;
  window.appSetView?.('effectifs');
}

function allerExport() {
  if (!isAuthenticated.value) return;
  window.appSetView?.('export');
}
</script>
