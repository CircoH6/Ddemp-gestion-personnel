<template>
  <div class="app-shell">
    <a
      class="skip-link"
      href="#main-content"
    >Aller au contenu principal</a>

    <header class="site-header">
      <div class="public-service-bar">
        <div class="site-container public-service-inner">
          <span>Service public du Bénin</span>
          <span>Département de l’Ouémé</span>
        </div>
      </div>

      <div class="site-container identity-row">
        <div class="identity-lockup">
          <div
            class="identity-mark"
            aria-hidden="true"
          >
            <span /><span /><span />
          </div>
          <div>
            <p class="identity-kicker">
              Direction départementale
            </p>
            <h1>DDEMP de l’Ouémé</h1>
            <p class="identity-description">
              Enseignements maternel et primaire
            </p>
          </div>
        </div>
        <div class="service-purpose">
          <span
            class="service-purpose-dot"
            aria-hidden="true"
          />
          Gestion du personnel
        </div>
      </div>
    </header>

    <div
      v-if="chargementAuth"
      class="loading-state"
      role="status"
    >
      <span
        class="loading-indicator"
        aria-hidden="true"
      />
      Chargement de votre session…
    </div>

    <template v-else>
      <nav
        v-if="isAuthenticated"
        class="primary-nav"
        aria-label="Navigation principale"
      >
        <div class="site-container nav-inner">
          <div class="nav-links">
            <button
              v-for="item in navItemsFiltres"
              :key="item.id"
              :class="['nav-link', { 'is-active': activeView === item.id }]"
              :aria-current="activeView === item.id ? 'page' : undefined"
              @click="activeView = item.id"
            >
              {{ item.label }}
            </button>
          </div>
          <div class="account-panel">
            <div class="account-details">
              <span class="account-email">{{ userEmail }}</span>
              <span class="account-role">{{ roleLabel }}</span>
            </div>
            <button
              class="sign-out-button"
              @click="deconnexion"
            >
              Déconnexion
            </button>
          </div>
        </div>
      </nav>

      <main
        id="main-content"
        class="site-container main-content"
      >
        <LoginView v-if="!isAuthenticated" />
        <component
          :is="currentComponent"
          v-else
          @navigate="activeView = $event"
        />
      </main>
    </template>

    <footer class="site-footer">
      <div class="site-container footer-inner">
        <div>
          <strong>DDEMP de l’Ouémé</strong>
          <p>Plateforme de gestion du personnel</p>
        </div>
        <p class="footer-note">
          Un service de la Direction départementale des enseignements maternel et primaire.
        </p>
      </div>
    </footer>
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

const { user, role, chargement: chargementAuth, logout, getSession, isAuthenticated } = useAuth();

const roleLabel = computed(() => {
  const labels = { rh: 'Agent RH', ccs: 'CCS', directeur: 'Directeur d’école' };
  return labels[role.value] || 'Utilisateur';
});

const userEmail = computed(() => user.value?.email || '');

const navItems = [
  { id: 'home', label: 'Accueil', roles: ['tous'] },
  { id: 'inscription', label: 'Inscription', roles: ['tous'] },
  { id: 'effectifs', label: 'Effectifs', roles: ['rh', 'ccs', 'directeur'] },
  { id: 'rh', label: 'Administration RH', roles: ['rh'] },
];

const navItemsFiltres = computed(() => {
  const roleActuel = role.value;
  if (!roleActuel) {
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
    default: return HomeView;
  }
});

async function deconnexion() {
  await logout();
  activeView.value = 'home';
}

getSession();
</script>
