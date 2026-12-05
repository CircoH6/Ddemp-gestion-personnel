<template>
  <div class="space-y-6">
    <div class="card">
      <h2 class="text-lg font-semibold text-benne-green mb-4">
        Administration RH
      </h2>
      <p class="text-sm text-gray-600 mb-4">
        Gestion des liens d'inscription et des comptes utilisateurs. Réservé au rôle RH.
      </p>
    </div>

    <!-- Régénération des liens -->
    <div class="card">
      <h3 class="font-semibold text-benne-blue mb-4">
        Liens d'inscription publics
      </h3>
      <p class="text-sm text-gray-600 mb-4">
        Régénérez un jeton pour un type d'inscription. L'ancien lien devient inutilisable.
      </p>

      <div class="grid md:grid-cols-3 gap-4">
        <div
          v-for="type in typesLien"
          :key="type.id"
          class="border border-gray-200 rounded-lg p-4"
        >
          <div class="font-semibold text-sm">
            {{ type.label }}
          </div>
          <div class="text-xs text-gray-500 mt-1">
            {{ type.desc }}
          </div>

          <div class="mt-4 space-y-2">
            <button
              class="btn-primary w-full text-xs py-2"
              :disabled="chargementRegeneration[type.id]"
              @click="regenererLien(type.id)"
            >
              {{ chargementRegeneration[type.id] ? 'Génération...' : 'Régénérer le lien' }}
            </button>

            <div
              v-if="liensGenere[type.id]"
              class="p-3 bg-blue-50 border border-blue-200 rounded text-sm text-blue-800 break-all"
            >
              Lien : {{ liensGenere[type.id].lien }}
              <button
                class="ml-2 text-xs text-blue-600 hover:underline"
                @click="copierLien(type.id, $event)"
              >
                Copier
              </button>
            </div>

            <div
              v-if="erreurRegeneration[type.id]"
              class="text-xs text-red-600 mt-1"
            >
              {{ erreurRegeneration[type.id] }}
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Réinitialisation de mot de passe -->
    <div class="card">
      <h3 class="font-semibold text-benne-orange mb-4">
        Réinitialisation de mot de passe
      </h3>
      <p class="text-sm text-gray-600 mb-4">
        Attribuez un mot de passe provisoire à un utilisateur. Ce mot de passe doit être
        communiqué de manière sécurisée (hors ligne).
      </p>

      <form
        class="space-y-4"
        @submit.prevent="reinitialiserMotDePasse"
      >
        <div>
          <label class="label-field">Utilisateur</label>
          <select
            v-model="formReset.utilisateur_id"
            class="input-field"
            required
          >
            <option value="">
              Sélectionner un utilisateur...
            </option>
            <option
              v-for="u in utilisateurs"
              :key="u.id"
              :value="u.id"
            >
              {{ u.nom_affichage }} ({{ u.email }}) — {{ u.role }}
            </option>
          </select>
        </div>

        <button
          type="submit"
          class="btn-primary w-full md:w-auto"
          :disabled="chargementReset"
        >
          {{ chargementReset ? 'Réinitialisation...' : 'Réinitialiser le mot de passe' }}
        </button>
      </form>

      <div
        v-if="resultatReset"
        class="mt-4 p-3 bg-green-50 border border-green-200 rounded-md text-sm text-green-700"
      >
        <p><strong>Utilisateur :</strong> {{ resultatReset.nom_affichage }}</p>
        <p><strong>Mot de passe provisoire :</strong> <code class="bg-gray-100 px-1 py-0.5 rounded">{{ resultatReset.mot_de_passe_provisoire }}</code></p>
        <p class="text-xs text-gray-500 mt-2">
          {{ resultatReset.message }}
        </p>
      </div>

      <div
        v-if="erreurReset"
        class="mt-4 p-3 bg-red-50 border border-red-200 rounded-md text-sm text-red-700"
      >
        {{ erreurReset }}
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { supabase } from '../lib/supabase';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;

const utilisateurs = ref([]);

async function chargerUtilisateurs() {
  try {
    const { data, error } = await supabase
      .from('utilisateurs')
      .select('id, nom_affichage, email, role, actif')
      .order('nom_affichage');
    if (error) throw error;
    utilisateurs.value = data || [];
  } catch (err) {
    // Erreur de chargement des utilisateurs (ignivée en silence)
  }
}

const typesLien = [
  { id: 'enseignant', label: 'Enseignants', desc: 'Lien pour les enseignants' },
  { id: 'directeur', label: 'Directeurs', desc: 'Lien pour les directeurs d\'école' },
  { id: 'bureau_cs', label: 'Bureau CS', desc: 'Lien pour les agents du bureau' },
];

const chargementRegeneration = ref({});
const liensGenere = ref({});
const erreurRegeneration = ref({});

for (const t of typesLien) {
  chargementRegeneration.value[t.id] = false;
  erreurRegeneration.value[t.id] = null;
}

async function regenererLien(typeId) {
  chargementRegeneration.value[typeId] = true;
  erreurRegeneration.value[typeId] = null;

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
  } catch (err) {
    erreurRegeneration.value[typeId] = err.message || 'Erreur inconnue';
  } finally {
    chargementRegeneration.value[typeId] = false;
  }
}

function copierLien(typeId, event) {
  const lien = liensGenere.value[typeId]?.lien;
  if (!lien) return;
  navigator.clipboard.writeText(lien).then(() => {
    const btn = event?.currentTarget;
    const original = btn.textContent;
    btn.textContent = 'Copié !';
    setTimeout(() => { btn.textContent = original; }, 1500);
  }).catch(() => {
    // Fallback : sélectionner le texte du lien pour copie manuelle
    const lienElement = event?.currentTarget?.parentElement?.querySelector('.break-all');
    if (lienElement) {
      const range = document.createRange();
      range.selectNodeContents(lienElement);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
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

// Charger la liste des utilisateurs au démarrage
chargerUtilisateurs();
</script>
