<template>
  <div class="space-y-8">

    <!-- ========== EN-TÊTE ========== -->
    <div>
      <h2 class="text-page-title font-semibold text-text-primary">Administration RH</h2>
      <p class="text-text-secondary text-base">
        Gestion des liens d'inscription et des comptes utilisateurs. Réservé au rôle RH.
      </p>
    </div>

    <!-- ========== LIENS D'INSCRIPTION ========== -->
    <div class="card p-6">
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h3 class="text-section-title font-semibold text-text-primary mb-1">Liens d'inscription publics</h3>
          <p class="text-text-secondary text-base">
            Régénérez un jeton pour un type d'inscription. L'ancien lien devient inutilisable.
          </p>
        </div>
      </div>

      <div class="grid md:grid-cols-3 gap-5">
        <div v-for="type in typesLien" :key="type.id" class="card p-5">
          <div class="flex items-start justify-between mb-3">
            <div>
              <h4 class="text-label font-semibold text-text-primary">{{ type.label }}</h4>
              <p class="text-xs text-text-secondary mt-1">{{ type.desc }}</p>
            </div>
            <span
              :class="[
                'badge',
                type.actif ? 'badge-confirmee' : 'badge-en-attente',
              ]"
            >
              {{ type.actif ? 'Actif' : 'Inactif' }}
            </span>
          </div>

          <div class="mt-5">
            <button
              @click="regenererLien(type.id)"
              class="btn-secondary w-full py-3"
              :disabled="chargementRegeneration[type.id]"
            >
              {{ chargementRegeneration[type.id] ? 'Génération&hellip;' : 'Régénérer le lien' }}
            </button>
          </div>

          <div v-if="liensGenere[type.id]" class="mt-4 p-4 rounded-md bg-success-bg border border-success/20">
            <p class="text-sm text-success mb-2">Nouveau lien généré</p>
            <p class="text-xs font-mono text-text-primary break-all">{{ liensGenere[type.id].lien }}</p>
            <button
              @click="copierLien(liensGenere[type.id].lien)"
              class="mt-3 text-xs font-medium text-primary underline"
            >
              Copier le lien
            </button>
          </div>

          <div v-if="erreurRegeneration[type.id]" class="mt-4 p-3 rounded-md bg-error-bg border border-error/20">
            <p class="text-sm text-error">{{ erreurRegeneration[type.id] }}</p>
          </div>
        </div>
      </div>
    </div>

    <!-- ========== RÉINITIALISATION DE MOT DE PASSE ========== -->
    <div class="card p-6">
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h3 class="text-section-title font-semibold text-text-primary mb-1">Réinitialisation de mot de passe</h3>
          <p class="text-text-secondary text-base">
            Attribuez un mot de passe provisoire à un utilisateur. Ce mot de passe doit être
            communiqué de manière sécurisée (hors ligne).
          </p>
        </div>
      </div>

      <form @submit.prevent="reinitialiserMotDePasse" class="space-y-5">
        <div>
          <label class="label-field champ-requis">Identifiant de l'utilisateur</label>
          <input
            type="text"
            v-model="formReset.utilisateur_id"
            class="input-field"
            placeholder="Ex: 44444444-4444-4444-4444-444444444444"
          />
          <p class="aide-champ">UUID du compte utilisateur à réinitialiser.</p>
        </div>

        <button
          type="submit"
          class="btn-secondary w-full md:w-auto py-3"
          :disabled="chargementReset"
        >
          {{ chargementReset ? 'Réinitialisation&hellip;' : 'Réinitialiser le mot de passe' }}
        </button>
      </form>

      <div v-if="resultatReset" class="mt-6 p-4 rounded-md bg-success-bg border border-success/20">
        <p class="text-sm text-success font-medium mb-2">Mot de passe réinitialisé</p>
        <p class="text-text-secondary text-base mb-3">
          Utilisateur : <strong>{{ resultatReset.nom_affichage }}</strong>
        </p>
        <p class="text-text-secondary text-base mb-3">
          Mot de passe provisoire :
        </p>
        <p class="text-xl font-mono text-text-primary bg-surface border border-border rounded-md p-3 inline-block">
          {{ resultatReset.mot_de_passe_provisoire }}
        </p>
        <p class="text-xs text-text-secondary mt-3">
          {{ resultatReset.message }}
        </p>
      </div>

      <div v-if="erreurReset" class="mt-6 p-3 rounded-md bg-error-bg border border-error/20">
        <p class="text-sm text-error">{{ erreurReset }}</p>
      </div>
    </div>

  </div>
</template>

<script setup>
import { ref } from 'vue';
import { supabase } from '../lib/supabase';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;

const typesLien = ref([
  { id: 'enseignant', label: 'Enseignants', desc: 'Lien pour les enseignants', actif: false },
  { id: 'directeur', label: 'Directeurs', desc: 'Lien pour les directeurs d\'école', actif: false },
  { id: 'bureau_cs', label: 'Bureau CS', desc: 'Lien pour les agents du bureau', actif: false },
]);

const chargementRegeneration = {};
const liensGenere = ref({});
const erreurRegeneration = ref({});

typesLien.value.forEach((t) => {
  chargementRegeneration[t.id] = false;
  erreurRegeneration[t.id] = null;
});

async function regenererLien(typeId) {
  chargementRegeneration[typeId] = true;
  erreurRegeneration[typeId] = null;

  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) throw new Error('Non authentifié');

    const res = await fetch(`${SUPABASE_URL}/functions/v1/regenerer-lien`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({ type_inscription: typeId }),
    });

    const data = await res.json();

    if (!res.ok) throw new Error(data.error || 'Erreur lors de la régénération');

    liensGenere.value[typeId] = data;
    // Marquer le lien comme actif
    const type = typesLien.value.find(t => t.id === typeId);
    if (type) type.actif = true;
  } catch (err) {
    erreurRegeneration[typeId] = err.message || 'Erreur inconnue';
  } finally {
    chargementRegeneration[typeId] = false;
  }
}

function copierLien(lien) {
  navigator.clipboard.writeText(lien).then(() => {
    // Feedback visuel simple
    const btn = event?.currentTarget;
    if (btn) {
      const original = btn.textContent;
      btn.textContent = 'Copié !';
      setTimeout(() => { btn.textContent = original; }, 1500);
    }
  });
}

// Réinitialisation de mot de passe
const formReset = ref({ utilisateur_id: '' });
const chargementReset = ref(false);
const resultatReset = ref(null);
const erreurReset = ref(null);

async function reinitialiserMotDePasse() {
  erreurReset.value = null;
  resultatReset.value = null;
  chargementReset.value = true;

  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) throw new Error('Non authentifié');

    const res = await fetch(`${SUPABASE_URL}/functions/v1/reinitialiser-mot-de-passe`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify(formReset.value),
    });

    const data = await res.json();

    if (!res.ok) throw new Error(data.error || 'Erreur lors de la réinitialisation');

    resultatReset.value = data;
    formReset.value.utilisateur_id = '';
  } catch (err) {
    erreurReset.value = err.message || 'Erreur inconnue';
  } finally {
    chargementReset.value = false;
  }
}
</script>
