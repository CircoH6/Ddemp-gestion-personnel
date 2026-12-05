<template>
  <FormulaireAgentBase
    type-inscription="agent_cs"
    :token="token"
    sous-titre="Lien dédié — Bureau de Circonscription Scolaire"
    titre="Inscription du personnel administratif de la CS"
    badge-portee="Sans compte d'accès"
    description="Sélectionnez votre circonscription scolaire et renseignez votre service occupé. Votre fiche est enregistrée immédiatement dans les effectifs du bureau."
  />
</template>

<script setup>
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import FormulaireAgentBase from '../components/FormulaireAgentBase.vue';

const route = useRoute();
const token = computed(() => String(route.params.token || route.query.token || ''));
</script>
