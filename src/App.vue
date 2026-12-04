<template>
  <div class="app">
    <!-- En-tête avec les couleurs du drapeau béninois -->
    <header class="header">
      <div class="flag-band flag-green"></div>
      <div class="flag-band flag-yellow"></div>
      <div class="flag-band flag-red"></div>
      <div class="container mx-auto px-4">
        <h1 class="text-white text-2xl font-bold tracking-wide">
          Gestion du personnel — DDEMP Ouémé
        </h1>
        <p class="text-yellow-100 text-sm mt-1">
          Direction Départementale des Enseignements Maternel et Primaire — Ouémé
        </p>
      </div>
    </header>

    <!-- Authentification requise -->
    <div v-if="chargementAuth" class="flex items-center justify-center h-96">
      <p class="text-sm text-gray-500">Chargement de la session...</p>
    </div>

    <div v-else-if="!isAuthenticated">
      <nav class="nav bg-white border-b border-gray-200">
        <div class="container mx-auto px-4 py-3">
          <button @click="activeView = 'login'" class="btn-secondary text-sm">Se connecter</button>
        </div>
      </nav>
      <main class="container mx-auto px-4 py-8 max-w-md">
        <LoginView />
      </main>
    </div>

    <div v-else>
      <nav class="nav bg-white border-b border-gray-200 sticky top-0 z-10">
        <div class="container mx-auto px-4">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-3">
              <span class="text-sm font-medium text-gray-600">
                {{ userEmail }} ({{ roleLabel }})
              </span>
              <button
                @click="deconnexion"
                class="text-sm text-red-600 hover:text-red-700 underline"
              >
                Déconnexion
              </button>
            </div>

            <div class="flex gap-2">
              <button
                v-for="item in navItemsFiltres"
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
  </div>
</template>

<script setup>
import { ref, computed } from 'vue';
import { useAuth } from './stores/auth';
import LoginView from './views/LoginView.vue';
import HomeView from './views/HomeView.vue';
import InscriptionView from './views/InscriptionView.vue';
import EffectifsView from './views/EffectifsView.vue';
import RHView from './views/RHView.vue';

const { user, role, actif, chargement: chargementAuth, login, logout, getSession, isAuthenticated, isRh, isCcs, isDirecteur } = useAuth();

const roleLabel = computed(() => {
  const labels = { rh: 'Agent RH', ccs: 'CCS', directeur: 'Directeur d\'école' };
  return labels[role.value] || 'Utilisateur';
});

const userEmail = computed(() => user.value?.email || '');

const navItems = [
  { id: 'home', label: 'Accueil', roles: ['tous'] },
  { id: 'inscription', label: 'Inscription', roles: ['tous'] },
  { id: 'effectifs', label: 'Effectifs', roles: ['rh', 'ccs', 'directeur'] },
  { id: 'rh', label: 'Administration RH', roles: ['rh'] },
];

// Filtrer les items de navigation selon le rôle (évite v-for + v-if sur le même élément)
const navItemsFiltres = computed(() => {
  const roleActuel = role.value;
  if (!roleActuel) {
    // Non connecté : seuls les items 'tous' et 'inscription' sont accessibles
    return navItems.filter((item) => item.roles.includes('tous'));
  }
  return navItems.filter((item) =>
    item.roles.includes(roleActuel) || item.roles.includes('tous')
  );
});

const activeView = ref('home');

const currentComponent = computed(() => {
  switch (activeView.value) {
    case 'home': return HomeView;
    case 'inscription': return InscriptionView;
    case 'effectifs': return EffectifsView;
    case 'rh': return RHView;
    case 'login': return LoginView;
    default: return HomeView;
  }
});

async function deconnexion() {
  await logout();
  activeView.value = 'home';
}

// Initialiser la session au chargement
getSession();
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