<template>
  <div class="min-h-screen bg-background flex items-center justify-center px-4">
    <div class="w-full max-w-md">
      <!-- En-tête de connexion -->
      <div class="text-center mb-10">
        <div class="w-12 h-12 rounded-md bg-primary flex items-center justify-center text-white text-lg font-semibold mx-auto mb-4">
          D
        </div>
        <h1 class="text-page-title font-semibold text-text-primary mb-2">Connexion</h1>
        <p class="text-text-secondary text-base">
          Accédez à votre espace de gestion du personnel DDEMP Ouémé.
        </p>
      </div>

      <!-- Formulaire de connexion -->
      <form @submit.prevent="connexion" class="space-y-5">
        <div>
          <label class="label-field champ-requis">Adresse électronique</label>
          <input
            type="email"
            v-model="credentials.email"
            class="input-field"
            placeholder="nom@exemple.bj"
            required
            autocomplete="email"
          />
        </div>

        <div>
          <label class="label-field champ-requis">Mot de passe</label>
          <input
            type="password"
            v-model="credentials.password"
            class="input-field"
            required
            autocomplete="current-password"
          />
        </div>

        <button
          type="submit"
          class="btn-large"
          :disabled="chargement"
        >
          {{ chargement ? 'Connexion en cours&hellip;' : 'Se connecter' }}
        </button>
      </form>

      <!-- Messages -->
      <div v-if="erreur" class="alert alert-error mt-6">
        {{ erreur }}
      </div>

      <!-- Informations complémentaires -->
      <div class="mt-10 pt-8 border-t border-border">
        <p class="text-text-secondary text-base mb-4">
          Vous n'avez pas encore de compte ?
        </p>
        <p class="text-text-secondary text-base mb-6">
          Commencez par <button @click="allerInscription" class="font-medium text-primary underline hover:text-primary-hover">s'inscrire via un lien public</button> transmis par votre CCS ou le RH.
        </p>
        <p class="text-text-secondary text-base">
          En cas d'oubli de mot de passe, adressez-vous à l'agent RH de votre circonscription.
        </p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { useAuth } from '../stores/auth';

const { login, chargement } = useAuth();
const emit = defineEmits(['aller-inscription']);

const credentials = ref({
  email: '',
  password: '',
});

const erreur = ref(null);

async function connexion() {
  erreur.value = null;
  const { error } = await login(credentials.value.email, credentials.value.password);
  if (error) {
    erreur.value = error.message;
  }
}

function allerInscription() {
  emit('aller-inscription');
}
</script>
