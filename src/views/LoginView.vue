<template>
  <div class="login-layout">
    <section class="login-intro">
      <p class="eyebrow">
        Accès sécurisé
      </p>
      <h2>Connectez-vous à votre espace</h2>
      <p>
        La plateforme permet aux agents habilités de gérer et de consulter les
        informations du personnel de la DDEMP de l’Ouémé.
      </p>
      <div class="login-notice">
        <span
          class="notice-symbol"
          aria-hidden="true"
        >i</span>
        <p>Les accès sont réservés aux utilisateurs disposant d’un compte actif.</p>
      </div>
    </section>

    <section
      class="login-panel"
      aria-labelledby="login-title"
    >
      <div class="login-panel-heading">
        <div
          class="login-lock"
          aria-hidden="true"
        >
          ↗
        </div>
        <div>
          <p class="eyebrow">
            Espace personnel
          </p>
          <h3 id="login-title">
            Se connecter
          </h3>
        </div>
      </div>

      <form
        class="login-form"
        @submit.prevent="connexion"
      >
        <div>
          <label
            class="label-field"
            for="login-email"
          >Adresse électronique</label>
          <input
            id="login-email"
            v-model="credentials.email"
            type="email"
            class="input-field"
            placeholder="nom@exemple.bj"
            autocomplete="username"
            required
          >
        </div>

        <div>
          <label
            class="label-field"
            for="login-password"
          >Mot de passe</label>
          <input
            id="login-password"
            v-model="credentials.password"
            type="password"
            class="input-field"
            autocomplete="current-password"
            required
          >
        </div>

        <button
          type="submit"
          class="btn-primary login-submit"
          :disabled="chargement"
        >
          {{ chargement ? 'Connexion en cours…' : 'Se connecter' }}
        </button>
      </form>

      <div
        v-if="erreur"
        class="message-error"
        role="alert"
      >
        {{ erreur }}
      </div>

      <div
        v-if="infoCompte"
        class="login-help"
      >
        <p>Vous n’avez pas encore de compte ? Utilisez le lien d’inscription communiqué par votre service.</p>
        <p>En cas d’oubli de mot de passe, adressez-vous au service des ressources humaines.</p>
      </div>
    </section>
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
