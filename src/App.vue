<template>
  <div class="app min-h-screen flex flex-col bg-background">

    <!-- ========== BARRE D'EN-TÊTE ========== -->
    <header class="bg-surface border-b border-border px-6 py-4 flex items-center justify-between shrink-0">
      <div class="flex items-center gap-3">
        <div class="w-8 h-8 rounded-md bg-primary flex items-center justify-center text-white text-sm font-semibold">
          D
        </div>
        <div>
          <h1 class="text-label font-semibold text-text-primary leading-tight">DDEMP Ouémé</h1>
          <p class="text-xs text-text-secondary">Gestion du personnel — Direction Départementale des Enseignements Maternel et Primaire</p>
        </div>
      </div>

      <div v-if="!isAuthenticated" class="ml-4">
        <button
          @click="allerVersLogin"
          class="btn-secondary px-5 py-2.5 text-base"
        >
          Se connecter
        </button>
      </div>

      <div v-else class="ml-6 flex items-center gap-4">
        <div class="text-right hidden md:block">
          <p class="text-base font-medium text-text-primary">{{ userEmail }}</p>
          <p class="text-xs text-text-secondary">{{ roleLabel }}</p>
        </div>
        <button
          @click="deconnexion"
          class="btn-secondary px-5 py-2.5 text-base text-error hover:bg-error-bg"
        >
          Déconnexion
        </button>
      </div>
    </header>

    <!-- ========== CHARGEMENT DE SESSION ========== -->
    <div v-if="chargementAuth" class="flex-1 flex items-center justify-center">
      <p class="text-text-secondary text-base">Chargement de la session&hellip;</p>
    </div>

    <!-- ========== PAGE DE CONNEXION OU INSCRIPTION PUBLIQUE ========== -->
    <div v-else-if="!isAuthenticated && !vuePublique" class="flex-1 flex items-center justify-center bg-background px-4">
      <LoginView @aller-inscription="vuePublique = true" />
    </div>

    <div v-else-if="!isAuthenticated && vuePublique" class="flex-1 px-4">
      <InscriptionView />
    </div>

    <!-- ========== APPLICATION AUTHENTIFIÉE ========== -->
    <div v-else class="flex flex-1">

      <!-- Navigation latérale -->
      <nav class="w-64 bg-surface border-r border-border shrink-0 flex flex-col">
        <div class="p-6 border-b border-border">
          <h2 class="text-xs font-semibold uppercase tracking-wider text-text-secondary">Navigation</h2>
        </div>

        <ul class="flex-1 overflow-y-auto">
          <li v-for="item in navItems" :key="item.id" v-if="item.roles.includes(role) || item.roles.includes('tous')">
            <button
              @click="activeView = item.id"
              :class="[
                'flex items-center gap-3 px-6 py-3.5 text-base transition-colors',
                activeView === item.id
                  ? 'bg-primary/10 text-primary border-r-3 border-primary'
                  : 'text-text-secondary hover:bg-background-secondary hover:text-text-primary',
              ]"
              role="menuitem"
            >
              <span :class="item.icon" class="w-5 h-5 shrink-0 text-text-secondary"></span>
              <span>{{ item.label }}</span>
            </button>
          </li>
        </ul>

        <div class="p-6 border-t border-border">
          <p class="text-xs text-text-secondary">Version 2.0 — Phase 2</p>
        </div>
      </nav>

      <!-- Contenu principal -->
      <main class="flex-1 overflow-y-auto bg-background p-8 md:p-12 max-w-5xl mx-auto w-full">
        <div class="page-header">
          <h1 class="page-title">{{ currentPageTitle }}</h1>
          <p class="page-subtitle">{{ currentPageSubtitle }}</p>
        </div>

        <component :is="currentComponent" />
      </main>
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
import CirconscriptionsView from './views/CirconscriptionsView.vue';
import EcolesView from './views/EcolesView.vue';
import StatistiquesView from './views/StatistiquesView.vue';
import ExportView from './views/ExportView.vue';
import ParametresView from './views/ParametresView.vue';

const { user, role, chargement: chargementAuth, login, logout, getSession, isAuthenticated } = useAuth();

const roleLabel = computed(() => {
  const labels = { rh: 'Agent RH', ccs: 'CCS', directeur: 'Directeur d\'école' };
  return labels[role.value] || 'Utilisateur';
});

const userEmail = computed(() => user.value?.email || '');

const activeView = ref('home');
const vuePublique = ref(false); // Affiche le formulaire d'inscription publique sans authentification

// Navigation avec intitulés explicites et contrôle d'accès par rôle
const navItems = [
  { id: 'home', label: 'Tableau de bord', icon: '🏠', roles: ['tous'] },
  { id: 'personnel', label: 'Personnel', icon: '👥', roles: ['rh', 'ccs', 'directeur'] },
  { id: 'inscriptions', label: 'Inscriptions en attente', icon: '📋', roles: ['rh', 'ccs', 'directeur'] },
  { id: 'circonscriptions', label: 'Circonscriptions', icon: '🗺️', roles: ['rh', 'ccs'] },
  { id: 'ecoles', label: 'Écoles', icon: '🏫', roles: ['rh', 'ccs', 'directeur'] },
  { id: 'statistiques', label: 'Statistiques', icon: '📊', roles: ['rh'] },
  { id: 'export', label: 'Exportation Excel', icon: '📤', roles: ['rh', 'ccs', 'directeur'] },
  { id: 'parametres', label: 'Paramètres', icon: '⚙️', roles: ['rh'] },
];

const currentComponent = computed(() => {
  switch (activeView.value) {
    case 'home': return HomeView;
    case 'inscription': return InscriptionView;
    case 'inscriptions': return InscriptionView; // même vue, onglet "en attente" peut être ajouté plus tard
    case 'personnel': return EffectifsView;
    case 'circonscriptions': return CirconscriptionsView;
    case 'ecoles': return EcolesView;
    case 'statistiques': return StatistiquesView;
    case 'export': return ExportView;
    case 'parametres': return ParametresView;
    case 'rh': return RHView;
    default: return HomeView;
  }
});

const currentPageTitle = computed(() => {
  const titles = {
    home: 'Tableau de bord',
    inscription: 'Nouvelle inscription',
    inscriptions: 'Inscriptions en attente',
    personnel: 'Effectifs du personnel',
    circonscriptions: 'Circonscriptions scolaires',
    ecoles: 'Écoles',
    statistiques: 'Statistiques',
    export: 'Exportation Excel',
    parametres: 'Paramètres de la plateforme',
    rh: 'Administration RH',
  };
  return titles[activeView.value] || 'Tableau de bord';
});

const currentPageSubtitle = computed(() => {
  const subtitles = {
    home: 'Vue d\'avant de votre espace de travail.',
    inscription: 'Créez une fiche d\'inscription pour un agent.',
    inscriptions: 'Consultez et traitez les inscriptions en attente.',
    personnel: 'Consultez les fiches de personnel validées.',
    circonscriptions: 'Gérez les circonscriptions de votre département.',
    ecoles: 'Gérez les écoles de votre circonscription.',
    statistiques: 'Indicateurs clés sur le personnel.',
    export: 'Exportez le cahier de contrôle au format Excel.',
    parametres: 'Configurez les listes de valeurs et paramètres.',
    rh: 'Gérez les liens d\'inscription et les comptes utilisateurs.',
  };
  return subtitles[activeView.value] || '';
});

function allerVersLogin() {
  activeView.value = 'home';
  // La page login s'affiche car isAuthenticated est false
}

async function deconnexion() {
  await logout();
  activeView.value = 'home';
}

// Initialiser la session au chargement
getSession();
</script>

<style scoped>
.app {
  min-height: 100vh;
}
</style>