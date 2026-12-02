<template>
  <div class="min-h-screen flex items-center justify-center bg-gray-50">
    <div class="card w-full max-w-md">
      <div class="text-center mb-6">
        <div class="text-benne-green text-2xl font-bold mb-2">DDEMP Ouémé</div>
        <p class="text-sm text-gray-600">Connexion à la plateforme de gestion du personnel</p>
      </div>

      <form @submit.prevent="connexion" class="space-y-4">
        <div>
          <label class="label-field">Adresse électronique</label>
          <input
            type="email"
            v-model="credentials.email"
            class="input-field"
            placeholder="nom@exemple.bj"
            required
          />
        </div>

        <div>
          <label class="label-field">Mot de passe</label>
          <input
            type="password"
            v-model="credentials.password"
            class="input-field"
            required
          />
        </div>

        <button type="submit" class="btn-primary w-full" :disabled="chargement">
          Se connecter
        </button>
      </form>

      <div v-if="erreur" class="mt-4 p-3 bg-red-50 border border-red-200 rounded-md text-sm text-red-700">
        {{ erreur }}
      </div>

      <div v-if="infoCompte" class="mt-6 pt-6 border-t border-gray-200 text-sm text-gray-600">
        <p>Si vous n'avez pas encore de compte, commencez par <a href="#" class="text-blue-600 hover:underline">s'inscrire via un lien public</a>.</p>
        <p class="mt-2">En cas d'oubli de mot de passe, adressez-vous au RH.</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { useAuth } from '../stores/auth';

const { login, chargement } = useAuth();

const credentials = ref({
  email: '',
  password: '',
});

const erreur = ref(null);
const infoCompte = ref(true);

async function connexion() {
  erreur.value = null;
  const { error } = await login(credentials.value.email, credentials.value.password);
  if (error) {
    erreur.value = error.message;
  }
}
</script>
