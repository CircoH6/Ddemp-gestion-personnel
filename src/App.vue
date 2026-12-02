<template>
  <div class="app">
    <!-- En-tête avec les couleurs du drapeau béninois -->
    <header class="header">
      <div class="flag-band flag-green"></div>
      <div class="flag-band flag-yellow"></div>
      <div class="flag-band flag-red"></div>
      <div class="container mx-auto px-4">
        <h1 class="text-benne-green text-2xl font-bold tracking-wide">
          Gestion du personnel — DDEMP Ouémé
        </h1>
        <p class="text-sm text-gray-600 mt-1">
          Direction Départementale des Enseignements Maternel et Primaire — Ouémé
        </p>
      </div>
    </header>

    <nav class="nav bg-white border-b border-gray-200">
      <div class="container mx-auto px-4">
        <div class="flex gap-4 py-3 overflow-x-auto">
          <button
            v-for="item in navItems"
            :key="item.id"
            :class="[
              'px-3 py-2 rounded-md text-sm font-medium transition-colors',
              activeView === item.id ? 'bg-blue-50 text-blue-700 border-b-2 border-blue-600' : 'text-gray-600 hover:bg-gray-50',
            ]"
            @click="activeView = item.id"
          >
            {{ item.label }}
          </button>
        </div>
      </div>
    </nav>

    <main class="container mx-auto px-4 py-8 max-w-4xl">
      <component :is="currentComponent" />
    </main>

    <footer class="mt-12 pt-6 border-t border-gray-200">
      <div class="container mx-auto px-4 text-center text-xs text-gray-500">
        © 2026 DDEMP Ouémé — Plateforme de gestion du personnel
      </div>
    </footer>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue';
import HomeView from './views/HomeView.vue';
import InscriptionView from './views/InscriptionView.vue';
import EffectifsView from './views/EffectifsView.vue';

const navItems = [
  { id: 'home', label: 'Accueil' },
  { id: 'inscription', label: 'Inscription' },
  { id: 'effectifs', label: 'Effectifs' },
];

const activeView = ref('home');

const currentComponent = computed(() => {
  switch (activeView.value) {
    case 'home': return HomeView;
    case 'inscription': return InscriptionView;
    case 'effectifs': return EffectifsView;
    default: return HomeView;
  }
});
</script>

<style scoped>
.header {
  background: linear-gradient(to right, #14532d 33.33%, #fcd116 33.33%, #fcd116 66.66%, #ce1126 66.66%, #ce1126 100%);
  padding: 1.5rem 0;
  color: white;
}
.flag-band {
  height: 4px;
}
.flag-green { background-color: #14532d; }
.flag-yellow { background-color: #fcd116; }
.flag-red { background-color: #ce1126; }
</style>