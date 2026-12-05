<template>
  <FormulaireAgentBase
    type-inscription="ccs"
    :token="token"
    sous-titre="Lien dédié — Chef de Circonscription Scolaire"
    titre="Inscription d'un Chef de Circonscription Scolaire (CCS)"
    badge-portee="Activation immédiate"
    description="Créez ou rattachez votre circonscription scolaire et enregistrez votre fiche administrative. Votre compte CCS est activé immédiatement."
  />
</template>

<script setup>
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import FormulaireAgentBase from '../components/FormulaireAgentBase.vue';

const route = useRoute();
const token = computed(() => String(route.params.token || route.query.token || ''));
</script>
