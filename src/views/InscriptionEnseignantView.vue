<template>
  <FormulaireAgentBase
    type-inscription="enseignant"
    :token="token"
    sous-titre="Lien dédié — Enseignants"
    titre="Inscription d'un Enseignant"
    badge-portee="Validation par le Directeur"
    description="Sélectionnez votre circonscription, votre école et la classe que vous tenez. Votre fiche sera soumise à la validation du directeur de votre école."
  />
</template>

<script setup>
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import FormulaireAgentBase from '../components/FormulaireAgentBase.vue';

const route = useRoute();
const token = computed(() => String(route.params.token || route.query.token || ''));
</script>
