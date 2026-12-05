import { createRouter, createWebHistory } from 'vue-router';
import { initAuth, useAuth } from '../stores/auth';

import HomeView from '../views/HomeView.vue';
import LoginView from '../views/LoginView.vue';
import RhPortalView from '../views/RhPortalView.vue';
import InscriptionCcsView from '../views/InscriptionCcsView.vue';
import InscriptionAgentCsView from '../views/InscriptionAgentCsView.vue';
import InscriptionDirecteurView from '../views/InscriptionDirecteurView.vue';
import InscriptionEnseignantView from '../views/InscriptionEnseignantView.vue';
import CcsDashboardView from '../views/CcsDashboardView.vue';
import DirecteurDashboardView from '../views/DirecteurDashboardView.vue';

const routes = [
  { path: '/', name: 'accueil', component: HomeView },
  { path: '/connexion', name: 'connexion', component: LoginView },
  // Les 5 liens principaux :
  { path: '/rh', name: 'portail-rh', component: RhPortalView },
  { path: '/inscription/ccs/:token?', name: 'inscription-ccs', component: InscriptionCcsView },
  { path: '/inscription/agent-cs/:token?', name: 'inscription-agent-cs', component: InscriptionAgentCsView },
  { path: '/inscription/directeur/:token?', name: 'inscription-directeur', component: InscriptionDirecteurView },
  { path: '/inscription/enseignant/:token?', name: 'inscription-enseignant', component: InscriptionEnseignantView },
  // Tableaux de bord CCS & Directeur :
  {
    path: '/espace-ccs',
    name: 'espace-ccs',
    component: CcsDashboardView,
    meta: { roleRequis: 'ccs' },
  },
  {
    path: '/espace-directeur',
    name: 'espace-directeur',
    component: DirecteurDashboardView,
    meta: { roleRequis: 'directeur' },
  },
  { path: '/:pathMatch(.*)*', redirect: '/' },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

router.beforeEach(async (to) => {
  await initAuth();
  const { isAuthenticated, role } = useAuth();

  if (to.meta.roleRequis) {
    if (!isAuthenticated.value) {
      return { path: '/connexion' };
    }
    if (role.value !== to.meta.roleRequis) {
      if (role.value === 'rh') return { path: '/rh' };
      if (role.value === 'ccs') return { path: '/espace-ccs' };
      if (role.value === 'directeur') return { path: '/espace-directeur' };
      return { path: '/connexion' };
    }
  }

  return true;
});

export default router;
