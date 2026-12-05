<template>
  <div class="min-h-screen flex flex-col bg-[#F7F8FA] text-[#263445]">
    <!-- En-tête institutionnel sobre -->
    <header class="bg-white border-b border-[#E2E8F0]">
      <div class="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <router-link to="/" class="block">
          <div class="text-base sm:text-lg font-semibold text-[#263445] tracking-tight">
            DDEMP Ouémé — Gestion du personnel
          </div>
          <div class="text-xs text-[#64748B]">
            Direction Départementale des Enseignements Maternel et Primaire
          </div>
        </router-link>

        <nav class="flex flex-wrap items-center gap-3 text-sm">
          <template v-if="chargementAuth">
            <span class="text-xs text-[#64748B]">Chargement...</span>
          </template>

          <template v-else-if="isAuthenticated">
            <span class="text-xs text-[#64748B]">
              {{ nomAffichage }} ({{ roleLibelle }})
            </span>

            <router-link
              v-if="role === 'rh'"
              to="/rh"
              class="btn-secondary text-xs py-1.5 px-3"
            >
              Portail RH
            </router-link>
            <router-link
              v-else-if="role === 'ccs'"
              to="/espace-ccs"
              class="btn-secondary text-xs py-1.5 px-3"
            >
              Mon espace CCS
            </router-link>
            <router-link
              v-else-if="role === 'directeur'"
              to="/espace-directeur"
              class="btn-secondary text-xs py-1.5 px-3"
            >
              Mon espace Directeur
            </router-link>

            <button type="button" class="btn-secondary text-xs py-1.5 px-3" @click="seDeconnecter">
              Déconnexion
            </button>
          </template>

          <template v-else>
            <router-link to="/connexion" class="btn-secondary text-xs py-1.5 px-3">
              Connexion CCS / Directeur
            </router-link>
            <router-link to="/rh" class="btn-primary text-xs py-1.5 px-3">
              Portail RH
            </router-link>
          </template>
        </nav>
      </div>
    </header>

    <main class="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8">
      <router-view />
    </main>

    <footer class="bg-white border-t border-[#E2E8F0] mt-12">
      <div class="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap justify-between gap-2 text-xs text-[#64748B]">
        <span>© 2026 DDEMP Ouémé — Cahier de contrôle du personnel</span>
        <span>République du Bénin — Ministère des Enseignements Maternel et Primaire</span>
      </div>
    </footer>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useAuth } from './stores/auth';

const router = useRouter();
const {
  isAuthenticated,
  role,
  nomAffichage,
  chargement: chargementAuth,
  logout,
} = useAuth();

const roleLibelle = computed(() => {
  const labels = {
    rh: 'Agent RH',
    ccs: 'CCS',
    directeur: 'Directeur d\'école',
  };
  return labels[role.value] || 'Utilisateur';
});

async function seDeconnecter() {
  await logout();
  router.push('/');
}
</script>
