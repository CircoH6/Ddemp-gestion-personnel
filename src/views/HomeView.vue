<template>
  <div class="max-w-4xl mx-auto space-y-6">
    <section class="card space-y-3">
      <p class="text-xs uppercase tracking-wider text-[#64748B] font-semibold">
        Direction Départementale des Enseignements Maternel et Primaire — Ouémé
      </p>
      <h1 class="text-2xl font-semibold text-[#263445]">
        Plateforme de gestion du personnel
      </h1>
      <p class="text-sm text-[#64748B]">
        Outil officiel de collecte, de suivi des effectifs et de génération du cahier de contrôle du personnel des circonscriptions scolaires et des écoles maternelles et primaires de l'Ouémé.
      </p>

      <div class="flex flex-wrap gap-3 pt-3">
        <router-link to="/connexion" class="btn-primary">
          Connexion CCS / Directeur
        </router-link>
        <router-link to="/rh" class="btn-secondary">
          Portail RH (DDEMP)
        </router-link>
      </div>
    </section>

    <section class="card space-y-4">
      <h2 class="text-base font-semibold text-[#263445]">
        Organisation des 5 accès de la plateforme
      </h2>
      <p class="text-sm text-[#64748B]">
        Chaque profil accède à la plateforme par son lien dédié. Les formulaires d'inscription du personnel sont protégés par un jeton communiqué par le service RH ou par votre responsable.
      </p>

      <div class="grid sm:grid-cols-2 gap-4">
        <div class="border border-[#E2E8F0] rounded-md p-4 bg-[#F7F8FA]">
          <div class="text-sm font-semibold text-[#263445]">1. Portail RH (DDEMP)</div>
          <p class="text-xs text-[#64748B] mt-1">
            Connexion et création de compte RH contrôlée, gestion des référentiels, génération des liens, consultation et export départemental.
          </p>
          <div class="mt-3">
            <router-link to="/rh" class="text-xs font-medium text-[#55758F] hover:text-[#45647E] underline">
              Ouvrir le portail RH
            </router-link>
          </div>
        </div>

        <div class="border border-[#E2E8F0] rounded-md p-4 bg-[#F7F8FA]">
          <div class="text-sm font-semibold text-[#263445]">2. Chef de Circonscription Scolaire (CCS)</div>
          <p class="text-xs text-[#64748B] mt-1">
            Lien protégé : création de la circonscription scolaire, enregistrement immédiat du CCS et activation directe de son espace.
          </p>
        </div>

        <div class="border border-[#E2E8F0] rounded-md p-4 bg-[#F7F8FA]">
          <div class="text-sm font-semibold text-[#263445]">3. Personnel administratif de la CS</div>
          <p class="text-xs text-[#64748B] mt-1">
            Lien protégé : rattachement à une circonscription existante et enregistrement immédiat au bureau de la CS (sans compte).
          </p>
        </div>

        <div class="border border-[#E2E8F0] rounded-md p-4 bg-[#F7F8FA]">
          <div class="text-sm font-semibold text-[#263445]">4. Directeurs d'école</div>
          <p class="text-xs text-[#64748B] mt-1">
            Lien protégé : création de l'école (maternelle ou primaire), ouverture des classes, enregistrement immédiat et activation de l'espace directeur.
          </p>
        </div>

        <div class="border border-[#E2E8F0] rounded-md p-4 bg-[#F7F8FA] sm:col-span-2">
          <div class="text-sm font-semibold text-[#263445]">5. Enseignants</div>
          <p class="text-xs text-[#64748B] mt-1">
            Lien protégé : choix de la circonscription, de l'école et de la classe ouverte. La fiche est soumise au directeur de l'école pour confirmation ou rejet motivé.
          </p>
        </div>
      </div>
    </section>
  </div>
</template>
