<template>
  <div class="max-w-md mx-auto">
    <div class="card space-y-5">
      <div>
        <p class="text-xs uppercase tracking-wider text-[#64748B] font-semibold">
          Accès réservé
        </p>
        <h1 class="text-xl font-semibold text-[#263445] mt-1">
          Connexion CCS / Directeur
        </h1>
        <p class="text-sm text-[#64748B] mt-1">
          Connectez-vous avec l'adresse électronique et le mot de passe définis lors de votre inscription.
        </p>
      </div>

      <form @submit.prevent="soumettreConnexion" class="space-y-4">
        <div>
          <label class="label-field" for="login-email">Adresse électronique</label>
          <input
            id="login-email"
            type="email"
            v-model="email"
            class="input-field"
            placeholder="nom@exemple.bj"
            required
          />
        </div>

        <div>
          <label class="label-field" for="login-password">Mot de passe</label>
          <input
            id="login-password"
            type="password"
            v-model="password"
            class="input-field"
            required
          />
        </div>

        <p v-if="erreur" class="text-sm text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-md p-3">
          {{ erreur }}
        </p>

        <button type="submit" class="btn-primary w-full" :disabled="chargement">
          {{ chargement ? 'Connexion en cours...' : 'Se connecter' }}
        </button>
      </form>

      <div class="border-t border-[#E2E8F0] pt-4 text-xs text-[#64748B] space-y-1">
        <p>Mot de passe oublié ? Adressez-vous au service RH de la DDEMP pour obtenir un mot de passe provisoire.</p>
        <p>
          Vous êtes agent RH ?
          <router-link to="/rh" class="text-[#55758F] underline font-medium">Accéder au Portail RH</router-link>
        </p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watchEffect } from 'vue';
import { useRouter } from 'vue-router';
import { useAuth } from '../stores/auth';

const router = useRouter();
const { isAuthenticated, role, login } = useAuth();

const email = ref('');
const password = ref('');
const chargement = ref(false);
const erreur = ref('');

function redirigerSelonRole(r) {
  if (r === 'rh') router.replace('/rh');
  else if (r === 'ccs') router.replace('/espace-ccs');
  else if (r === 'directeur') router.replace('/espace-directeur');
}

watchEffect(() => {
  if (isAuthenticated.value && role.value) {
    redirigerSelonRole(role.value);
  }
});

async function soumettreConnexion() {
  erreur.value = '';
  chargement.value = true;
  try {
    const { error } = await login(email.value, password.value);
    if (error) {
      erreur.value = 'Identifiants incorrects ou compte inactif.';
      return;
    }
    if (role.value) {
      redirigerSelonRole(role.value);
    } else {
      erreur.value = 'Ce compte n\'est pas actif ou n\'est rattaché à aucun profil.';
    }
  } finally {
    chargement.value = false;
  }
}
</script>
