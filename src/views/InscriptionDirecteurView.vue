<template>
  <FormulaireAgentBase
    type-inscription="directeur"
    :token="token"
    sous-titre="Lien dédié — Directeurs d'école"
    titre="Inscription d'un Directeur d'école"
    badge-portee="Activation immédiate"
    description="Créez votre établissement (maternelle ou primaire), indiquez les classes ouvertes et votre situation de cours. Votre espace directeur est activé immédiatement."
  />
</template>

<script setup>
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import FormulaireAgentBase from '../components/FormulaireAgentBase.vue';

const route = useRoute();
const token = computed(() => String(route.params.token || route.query.token || ''));
</script>
