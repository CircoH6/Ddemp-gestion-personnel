<template>
  <div class="space-y-6">
    <!-- Cas 1 : Non connecté en tant que RH -->
    <div v-if="!isRh" class="max-w-lg mx-auto space-y-6">
      <div v-if="isAuthenticated && !isRh" class="card border-[#FDE68A] bg-[#FFFBEB] space-y-3">
        <h2 class="text-base font-semibold text-[#92400E]">Compte non RH connecté</h2>
        <p class="text-sm text-[#92400E]">
          Vous êtes actuellement connecté avec un compte <strong>{{ role }}</strong>. Cet espace est réservé au service RH de la DDEMP.
        </p>
        <div class="flex gap-2">
          <router-link :to="role === 'ccs' ? '/espace-ccs' : '/espace-directeur'" class="btn-primary text-sm">
            Aller à mon espace
          </router-link>
          <button type="button" class="btn-secondary text-sm" @click="logout">
            Se déconnecter
          </button>
        </div>
      </div>

      <div class="card space-y-5">
        <div>
          <p class="text-xs uppercase tracking-wider text-[#64748B] font-semibold">
            Lien 1 — Portail d'administration
          </p>
          <h1 class="text-xl font-semibold text-[#263445] mt-1">
            Portail RH — DDEMP Ouémé
          </h1>
        </div>

        <div class="flex gap-2 border-b border-[#E2E8F0] pb-3">
          <button
            type="button"
            :class="ongletAuth === 'connexion' ? 'btn-primary text-sm' : 'btn-secondary text-sm'"
            @click="ongletAuth = 'connexion'"
          >
            Connexion RH
          </button>
          <button
            type="button"
            :class="ongletAuth === 'creation' ? 'btn-primary text-sm' : 'btn-secondary text-sm'"
            @click="ongletAuth = 'creation'"
          >
            Créer un compte RH
          </button>
        </div>

        <!-- Connexion RH -->
        <form v-if="ongletAuth === 'connexion'" @submit.prevent="soumettreConnexionRh" class="space-y-4">
          <div>
            <label class="label-field" for="rh-login-email">Adresse électronique</label>
            <input id="rh-login-email" type="email" v-model="loginForm.email" class="input-field" required />
          </div>
          <div>
            <label class="label-field" for="rh-login-pwd">Mot de passe</label>
            <input id="rh-login-pwd" type="password" v-model="loginForm.password" class="input-field" required />
          </div>

          <p v-if="erreurAuth" class="text-sm text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-md p-3">
            {{ erreurAuth }}
          </p>

          <button type="submit" class="btn-primary w-full" :disabled="chargementAuthForm">
            {{ chargementAuthForm ? 'Connexion...' : 'Se connecter au Portail RH' }}
          </button>
        </form>

        <!-- Création contrôlée de compte RH -->
        <form v-else @submit.prevent="soumettreCreationRh" class="space-y-4">
          <div class="bg-[#F7F8FA] border border-[#E2E8F0] rounded-md p-3 text-xs text-[#64748B]">
            <span v-if="!rhExiste">
              Aucun compte RH actif n'existe encore. Utilisez le code d'amorçage ou le jeton d'invitation fourni pour créer le premier compte RH.
            </span>
            <span v-else>
              La création d'un compte RH est strictement contrôlée par un lien ou jeton d'invitation actif délivré par un administrateur RH.
            </span>
          </div>

          <div>
            <label class="label-field" for="rh-create-nom">Nom et prénoms *</label>
            <input id="rh-create-nom" type="text" v-model="createForm.nom_affichage" class="input-field" required />
          </div>
          <div>
            <label class="label-field" for="rh-create-email">Adresse électronique *</label>
            <input id="rh-create-email" type="email" v-model="createForm.email" class="input-field" required />
          </div>
          <div>
            <label class="label-field" for="rh-create-pwd">Mot de passe (8 caractères min.) *</label>
            <input id="rh-create-pwd" type="password" v-model="createForm.password" minlength="8" class="input-field" required />
          </div>
          <div>
            <label class="label-field" for="rh-create-code">Jeton d'invitation / Code d'autorisation RH *</label>
            <input id="rh-create-code" type="password" v-model="createForm.code_acces" class="input-field" required />
          </div>

          <p v-if="erreurCreation" class="text-sm text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-md p-3">
            {{ erreurCreation }}
          </p>
          <p v-if="succesCreation" class="text-sm text-[#166534] bg-[#F0FDF4] border border-[#BBF7D0] rounded-md p-3">
            {{ succesCreation }}
          </p>

          <button type="submit" class="btn-primary w-full" :disabled="chargementCreation">
            {{ chargementCreation ? 'Création en cours...' : 'Créer le compte RH' }}
          </button>
        </form>
      </div>
    </div>

    <!-- Cas 2 : Connecté en tant que RH -->
    <template v-else>
      <div class="card flex flex-wrap items-center justify-between gap-4">
        <div>
          <p class="text-xs uppercase tracking-wider text-[#64748B] font-semibold">
            Administration départementale — DDEMP Ouémé
          </p>
          <h1 class="text-xl font-semibold text-[#263445] mt-1">
            Portail Ressources Humaines
          </h1>
          <p class="text-sm text-[#64748B]">
            Pilotage des effectifs, configuration des référentiels officiels, gestion des 5 liens et audit.
          </p>
        </div>

        <button type="button" class="btn-secondary text-sm" :disabled="chargement" @click="chargerTout">
          {{ chargement ? 'Actualisation...' : 'Actualiser les données' }}
        </button>
      </div>

      <!-- Alerte si référentiels vides -->
      <div v-if="referentielsManquants" class="card border-[#FDE68A] bg-[#FFFBEB] flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-sm font-semibold text-[#92400E]">Action requise : configurer les référentiels</h2>
          <p class="text-sm text-[#92400E]">
            Les listes officielles (statuts, corps et grades avec catégorie A–D, fonctions) doivent être renseignées dans l'onglet « Référentiels & Paramètres » avant l'ouverture des formulaires.
          </p>
        </div>
        <button type="button" class="btn-secondary text-xs" @click="onglet = 'referentiels'">
          Configurer maintenant
        </button>
      </div>

      <!-- Compteurs -->
      <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <div class="card p-4">
          <div class="text-xs text-[#64748B]">Agents actifs</div>
          <div class="text-xl font-semibold text-[#263445] mt-1">{{ agentsActifs.length }}</div>
        </div>
        <div class="card p-4">
          <div class="text-xs text-[#64748B]">Bureaux CS</div>
          <div class="text-xl font-semibold text-[#263445] mt-1">{{ stats.bureau }}</div>
        </div>
        <div class="card p-4">
          <div class="text-xs text-[#64748B]">Maternelles</div>
          <div class="text-xl font-semibold text-[#263445] mt-1">{{ stats.maternelle }}</div>
        </div>
        <div class="card p-4">
          <div class="text-xs text-[#64748B]">Primaires</div>
          <div class="text-xl font-semibold text-[#263445] mt-1">{{ stats.primaire }}</div>
        </div>
        <div class="card p-4">
          <div class="text-xs text-[#64748B]">Circonscriptions</div>
          <div class="text-xl font-semibold text-[#263445] mt-1">{{ circonscriptions.length }}</div>
        </div>
        <div class="card p-4">
          <div class="text-xs text-[#64748B]">Écoles</div>
          <div class="text-xl font-semibold text-[#263445] mt-1">{{ ecoles.length }}</div>
        </div>
      </div>

      <!-- Navigation onglets RH -->
      <div class="flex flex-wrap gap-2 border-b border-[#E2E8F0] pb-2">
        <button
          v-for="t in ongletsRh"
          :key="t.id"
          type="button"
          :class="onglet === t.id ? 'btn-primary text-sm' : 'btn-secondary text-sm'"
          @click="onglet = t.id"
        >
          {{ t.label }}
        </button>
      </div>

      <div v-if="erreurGlobale" class="card border-[#FECACA] bg-[#FEF2F2] text-sm text-[#991B1B]">
        {{ erreurGlobale }}
      </div>

      <!-- Onglet 1 : Effectifs & Export -->
      <section v-if="onglet === 'effectifs'">
        <TableauEffectifs
          titre="Effectifs du département"
          :agents="agentsActifs"
          :circonscriptions="circonscriptions"
          :ecoles="ecoles"
          :can-filter-circo="true"
          :can-filter-ecole="true"
          :can-delete-agent="() => true"
          scope-circonscription-nom="Toutes les circonscriptions"
          :departement="parametresMap.departement || 'OUEME'"
          :annee-scolaire="parametresMap.annee_scolaire || '2026-2027'"
          :nombre-classes-autorisees="nbClassesOuvertes"
          @deleted="chargerTout"
        />
      </section>

      <!-- Onglet 2 : Référentiels & Paramètres -->
      <section v-if="onglet === 'referentiels'" class="space-y-6">
        <!-- Listes contrôlées -->
        <div class="card space-y-5">
          <div>
            <h2 class="text-base font-semibold text-[#263445]">Listes de valeurs administratives (Référentiels)</h2>
            <p class="text-sm text-[#64748B] mt-1">
              Ajoutez uniquement des valeurs officielles vérifiées. Pour « Corps et grade », associez la catégorie administrative (A, B, C ou D) afin d'activer le calcul automatique de la date de retraite (Loi n° 2015-19).
            </p>
          </div>

          <div class="flex flex-wrap gap-2">
            <button
              v-for="rt in typesReferentiel"
              :key="rt.id"
              type="button"
              :class="refTypeActif === rt.id ? 'btn-primary text-xs' : 'btn-secondary text-xs'"
              @click="refTypeActif = rt.id"
            >
              {{ rt.label }} ({{ referentielsParType(rt.id).length }})
            </button>
          </div>

          <!-- Ajout unitaire -->
          <form @submit.prevent="ajouterReferentiel" class="grid sm:grid-cols-12 gap-3 items-end bg-[#F7F8FA] p-4 rounded-md border border-[#E2E8F0]">
            <div :class="refTypeActif === 'corps_grade' ? 'sm:col-span-6' : 'sm:col-span-9'">
              <label class="label-field" for="new-ref-libelle">Libellé officiel</label>
              <input
                id="new-ref-libelle"
                type="text"
                v-model="nouveauRef.libelle"
                class="input-field"
                placeholder="Saisir un libellé..."
                required
              />
            </div>

            <div v-if="refTypeActif === 'corps_grade'" class="sm:col-span-3">
              <label class="label-field" for="new-ref-cat">Catégorie (retraite)</label>
              <select id="new-ref-cat" v-model="nouveauRef.categorie" class="input-field" required>
                <option value="">Choisir...</option>
                <option value="A">A (60 ans)</option>
                <option value="B">B (58 ans)</option>
                <option value="C">C (55 ans)</option>
                <option value="D">D (55 ans)</option>
              </select>
            </div>

            <div class="sm:col-span-3">
              <button type="submit" class="btn-primary w-full text-sm">Ajouter</button>
            </div>
          </form>

          <!-- Import en lot -->
          <details class="border border-[#E2E8F0] rounded-md p-4">
            <summary class="text-sm font-medium text-[#263445] cursor-pointer">
              Import rapide en lot (coller plusieurs lignes)
            </summary>
            <div class="mt-3 space-y-3">
              <p class="text-xs text-[#64748B]">
                Une valeur par ligne.
                <span v-if="refTypeActif === 'corps_grade'">
                  Pour « Corps et grade », indiquez la catégorie après un point-virgule : <code>Corps et grade;B</code>
                </span>
              </p>
              <textarea
                v-model="importLotTexte"
                rows="4"
                class="input-field font-mono text-xs"
                :placeholder="refTypeActif === 'corps_grade' ? 'Instituteur;B\nInstituteur adjoint;C' : 'Permanent\nContractuel'"
              ></textarea>
              <button type="button" class="btn-secondary text-xs" @click="importerLotReferentiel">
                Importer les lignes
              </button>
            </div>
          </details>

          <p v-if="erreurRef" class="text-sm text-[#991B1B]">{{ erreurRef }}</p>

          <!-- Liste des entrées -->
          <div v-if="referentielsParType(refTypeActif).length === 0" class="text-sm text-[#64748B] py-4 text-center">
            Aucune valeur enregistrée pour cette liste.
          </div>
          <div v-else class="overflow-x-auto border border-[#E2E8F0] rounded-md">
            <table class="w-full text-sm border-collapse">
              <thead>
                <tr class="bg-[#F1F4F7] border-b border-[#E2E8F0] text-left text-xs uppercase text-[#64748B]">
                  <th class="px-3 py-2">Libellé</th>
                  <th v-if="refTypeActif === 'corps_grade'" class="px-3 py-2">Catégorie</th>
                  <th class="px-3 py-2">État</th>
                  <th class="px-3 py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="item in referentielsParType(refTypeActif)" :key="item.id" class="border-b border-[#E2E8F0]">
                  <td class="px-3 py-2 font-medium">{{ item.libelle }}</td>
                  <td v-if="refTypeActif === 'corps_grade'" class="px-3 py-2">
                    <span class="badge-neutre">Catégorie {{ item.categorie || '—' }}</span>
                  </td>
                  <td class="px-3 py-2">
                    <span :class="item.actif ? 'badge-confirmee' : 'badge-neutre'">
                      {{ item.actif ? 'Actif' : 'Inactif' }}
                    </span>
                  </td>
                  <td class="px-3 py-2 text-right space-x-2">
                    <button type="button" class="btn-secondary text-xs py-1 px-2" @click="basculerReferentiel(item)">
                      {{ item.actif ? 'Désactiver' : 'Activer' }}
                    </button>
                    <button type="button" class="btn-danger text-xs py-1 px-2" @click="supprimerReferentiel(item)">
                      Retirer
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Règles de retraite & Paramètres généraux -->
        <div class="grid md:grid-cols-2 gap-6">
          <div class="card space-y-4">
            <h2 class="text-base font-semibold text-[#263445]">Règles de retraite (Loi n° 2015-19)</h2>
            <p class="text-xs text-[#64748B]">
              Âges d'admission à la retraite appliqués automatiquement selon la catégorie du corps et grade.
            </p>
            <div class="space-y-2">
              <div
                v-for="regle in reglesRetraite"
                :key="regle.categorie"
                class="flex items-center justify-between border border-[#E2E8F0] rounded-md px-3 py-2 text-sm"
              >
                <div>
                  <strong>Catégorie {{ regle.categorie }}</strong>
                  <div class="text-xs text-[#64748B]">{{ regle.reference_legale }}</div>
                </div>
                <span class="badge-neutre">{{ regle.age_limite }} ans</span>
              </div>
            </div>
          </div>

          <div class="card space-y-4">
            <h2 class="text-base font-semibold text-[#263445]">Paramètres d'export et années d'évaluation</h2>

            <form @submit.prevent="sauvegarderParametres" class="space-y-3">
              <div>
                <label class="label-field" for="param-annee">Année scolaire (en-tête Excel)</label>
                <input id="param-annee" type="text" v-model="paramEdit.annee_scolaire" class="input-field" />
              </div>
              <div>
                <label class="label-field" for="param-dep">Département (en-tête Excel)</label>
                <input id="param-dep" type="text" v-model="paramEdit.departement" class="input-field" />
              </div>
              <button type="submit" class="btn-primary text-xs">Enregistrer les paramètres</button>
              <span v-if="msgParam" class="text-xs text-[#166534] ml-3">{{ msgParam }}</span>
            </form>

            <div class="border-t border-[#E2E8F0] pt-3 space-y-2">
              <div class="text-sm font-medium text-[#263445]">Années d'évaluation actives</div>
              <div class="flex flex-wrap gap-2">
                <button
                  v-for="an in anneesEvaluation"
                  :key="an.annee"
                  type="button"
                  :class="an.actif ? 'badge-confirmee cursor-pointer' : 'badge-neutre cursor-pointer'"
                  @click="basculerAnneeEval(an)"
                >
                  {{ an.annee }} ({{ an.actif ? 'active' : 'inactive' }})
                </button>
              </div>
              <form @submit.prevent="ajouterAnneeEval" class="flex gap-2 pt-1">
                <input type="number" min="2000" max="2100" v-model="nouvelleAnnee" placeholder="Ex : 2025" class="input-field w-32 text-xs" />
                <button type="submit" class="btn-secondary text-xs">Ajouter année</button>
              </form>
            </div>
          </div>
        </div>
      </section>

      <!-- Onglet 3 : Gestion des 5 liens -->
      <section v-if="onglet === 'liens'" class="card space-y-4">
        <div>
          <h2 class="text-base font-semibold text-[#263445]">Gestion des 5 liens de la plateforme</h2>
          <p class="text-sm text-[#64748B] mt-1">
            Régénérez ou désactivez chaque lien indépendamment. La régénération invalide immédiatement le jeton précédent ; copiez et conservez le nouveau lien généré.
          </p>
        </div>

        <div class="grid md:grid-cols-2 gap-4">
          <div v-for="t in definitionLiens" :key="t.id" class="border border-[#E2E8F0] rounded-md p-4 space-y-3 bg-[#F7F8FA]">
            <div class="flex items-start justify-between gap-2">
              <div>
                <h3 class="text-sm font-semibold text-[#263445]">{{ t.label }}</h3>
                <p class="text-xs text-[#64748B] mt-0.5">{{ t.desc }}</p>
              </div>
              <span :class="statutLien(t.id)?.actif && statutLien(t.id)?.configure ? 'badge-confirmee' : 'badge-attente'">
                {{ !statutLien(t.id)?.configure ? 'À générer' : (statutLien(t.id)?.actif ? 'Actif' : 'Désactivé') }}
              </span>
            </div>

            <div v-if="statutLien(t.id)?.modifie_le" class="text-xs text-[#64748B]">
              Dernière mise à jour : {{ formatDateHeureFr(statutLien(t.id).modifie_le) }}
            </div>

            <div class="flex flex-wrap gap-2">
              <button
                type="button"
                class="btn-primary text-xs py-1.5 px-3"
                :disabled="chargementLien[t.id]"
                @click="regenererLien(t.id)"
              >
                {{ chargementLien[t.id] ? 'Génération...' : 'Régénérer le lien' }}
              </button>
              <button
                v-if="statutLien(t.id)?.configure"
                type="button"
                class="btn-secondary text-xs py-1.5 px-3"
                :disabled="chargementLien[t.id]"
                @click="basculerLien(t.id, !statutLien(t.id)?.actif)"
              >
                {{ statutLien(t.id)?.actif ? 'Désactiver' : 'Activer' }}
              </button>
            </div>

            <div v-if="liensGeneres[t.id]" class="bg-white border border-[#E2E8F0] rounded p-3 space-y-2">
              <div class="text-xs font-mono break-all text-[#263445]">
                {{ liensGeneres[t.id].lien }}
              </div>
              <button type="button" class="btn-secondary text-xs py-1 px-2.5" @click="copierTexte(liensGeneres[t.id].lien, `lien-${t.id}`)">
                {{ copieActive === `lien-${t.id}` ? 'Copié' : 'Copier le lien' }}
              </button>
            </div>

            <p v-if="erreurLien[t.id]" class="text-xs text-[#991B1B]">{{ erreurLien[t.id] }}</p>
          </div>
        </div>
      </section>

      <!-- Onglet 4 : Comptes utilisateurs -->
      <section v-if="onglet === 'comptes'" class="card space-y-4">
        <div>
          <h2 class="text-base font-semibold text-[#263445]">Comptes d'accès (RH, CCS, Directeurs)</h2>
          <p class="text-sm text-[#64748B] mt-1">
            En cas d'oubli de mot de passe, générez un mot de passe provisoire à communiquer de manière sécurisée à l'utilisateur.
          </p>
        </div>

        <div v-if="resultatReset" class="border border-[#BBF7D0] bg-[#F0FDF4] rounded-md p-4 space-y-2 text-sm text-[#166534]">
          <div><strong>Utilisateur :</strong> {{ resultatReset.nom_affichage }}</div>
          <div class="flex flex-wrap items-center gap-2">
            <span><strong>Mot de passe provisoire :</strong></span>
            <code class="bg-white border border-[#BBF7D0] px-2 py-0.5 rounded font-mono text-[#263445]">
              {{ resultatReset.mot_de_passe_provisoire }}
            </code>
            <button type="button" class="btn-secondary text-xs py-1 px-2" @click="copierTexte(resultatReset.mot_de_passe_provisoire, 'mdp')">
              {{ copieActive === 'mdp' ? 'Copié' : 'Copier' }}
            </button>
          </div>
        </div>

        <div class="overflow-x-auto border border-[#E2E8F0] rounded-md">
          <table class="w-full text-sm border-collapse">
            <thead>
              <tr class="bg-[#F1F4F7] border-b border-[#E2E8F0] text-left text-xs uppercase text-[#64748B]">
                <th class="px-3 py-2.5">Nom</th>
                <th class="px-3 py-2.5">Email</th>
                <th class="px-3 py-2.5">Rôle</th>
                <th class="px-3 py-2.5">Périmètre</th>
                <th class="px-3 py-2.5">Statut</th>
                <th class="px-3 py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="u in utilisateurs" :key="u.id" class="border-b border-[#E2E8F0]">
                <td class="px-3 py-2.5 font-medium">{{ u.nom_affichage }}</td>
                <td class="px-3 py-2.5 text-xs">{{ u.email || '—' }}</td>
                <td class="px-3 py-2.5 uppercase text-xs font-semibold">{{ u.role }}</td>
                <td class="px-3 py-2.5 text-xs">{{ libellePerimetre(u) }}</td>
                <td class="px-3 py-2.5">
                  <span :class="u.actif ? 'badge-confirmee' : 'badge-neutre'">
                    {{ u.actif ? 'Actif' : 'Désactivé' }}
                  </span>
                </td>
                <td class="px-3 py-2.5 text-right">
                  <button
                    type="button"
                    class="btn-secondary text-xs py-1 px-2.5"
                    :disabled="resetEnCours === u.id"
                    @click="reinitialiserMdp(u)"
                  >
                    {{ resetEnCours === u.id ? 'En cours...' : 'Réinitialiser mot de passe' }}
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- Onglet 5 : Archives & Journal -->
      <section v-if="onglet === 'archives'" class="space-y-6">
        <div class="card space-y-3">
          <h2 class="text-base font-semibold text-[#263445]">Fiches supprimées (Archives)</h2>
          <div v-if="agentsSupprimes.length === 0" class="text-sm text-[#64748B]">
            Aucune fiche supprimée pour le moment.
          </div>
          <div v-else class="overflow-x-auto border border-[#E2E8F0] rounded-md">
            <table class="w-full text-sm border-collapse">
              <thead>
                <tr class="bg-[#F1F4F7] border-b border-[#E2E8F0] text-left text-xs uppercase text-[#64748B]">
                  <th class="px-3 py-2">Nom &amp; Prénoms</th>
                  <th class="px-3 py-2">Matricule</th>
                  <th class="px-3 py-2">Affectation</th>
                  <th class="px-3 py-2">Date suppression</th>
                  <th class="px-3 py-2">Motif</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="a in agentsSupprimes" :key="a.id" class="border-b border-[#E2E8F0]">
                  <td class="px-3 py-2 font-medium">{{ a.nom_prenoms }}</td>
                  <td class="px-3 py-2 font-mono text-xs">{{ a.matricule }}</td>
                  <td class="px-3 py-2 text-xs">{{ a.ecole_nom || a.circonscription_nom }}</td>
                  <td class="px-3 py-2 text-xs">{{ formatDateHeureFr(a.supprime_le) }}</td>
                  <td class="px-3 py-2 text-xs text-[#991B1B]">{{ a.supprime_motif }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="card space-y-3">
          <h2 class="text-base font-semibold text-[#263445]">Journal des actions (100 dernières)</h2>
          <div v-if="journalActions.length === 0" class="text-sm text-[#64748B]">
            Aucune action enregistrée.
          </div>
          <div v-else class="overflow-x-auto border border-[#E2E8F0] rounded-md">
            <table class="w-full text-xs border-collapse">
              <thead>
                <tr class="bg-[#F1F4F7] border-b border-[#E2E8F0] text-left uppercase text-[#64748B]">
                  <th class="px-3 py-2">Date</th>
                  <th class="px-3 py-2">Action</th>
                  <th class="px-3 py-2">Cible</th>
                  <th class="px-3 py-2">Détails</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="j in journalActions" :key="j.id" class="border-b border-[#E2E8F0]">
                  <td class="px-3 py-2 whitespace-nowrap">{{ formatDateHeureFr(j.cree_le) }}</td>
                  <td class="px-3 py-2 font-medium">{{ j.action }}</td>
                  <td class="px-3 py-2">{{ j.cible_type }}</td>
                  <td class="px-3 py-2 font-mono text-[#64748B]">{{ JSON.stringify(j.details) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </template>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { supabase } from '../lib/supabase';
import { useAuth } from '../stores/auth';
import {
  fetchDonneesPubliques,
  creerCompteRh,
  callLienPublic,
  reinitialiserMotDePasseUtilisateur,
} from '../lib/api';
import TableauEffectifs from '../components/TableauEffectifs.vue';

const route = useRoute();
const { isAuthenticated, isRh, role, login, logout } = useAuth();

// --- Auth & création compte RH ---
const ongletAuth = ref(route.query.invite ? 'creation' : 'connexion');
const rhExiste = ref(true);
const loginForm = ref({ email: '', password: '' });
const createForm = ref({
  nom_affichage: '',
  email: '',
  password: '',
  code_acces: String(route.query.invite || ''),
});
const chargementAuthForm = ref(false);
const chargementCreation = ref(false);
const erreurAuth = ref('');
const erreurCreation = ref('');
const succesCreation = ref('');

// --- Tableau de bord RH ---
const onglet = ref('effectifs');
const ongletsRh = [
  { id: 'effectifs', label: 'Effectifs & Export Excel' },
  { id: 'referentiels', label: 'Référentiels & Paramètres' },
  { id: 'liens', label: 'Les 5 liens d\'accès' },
  { id: 'comptes', label: 'Comptes utilisateurs' },
  { id: 'archives', label: 'Archives & Journal' },
];

const chargement = ref(false);
const erreurGlobale = ref('');
const personnelTout = ref([]);
const circonscriptions = ref([]);
const ecoles = ref([]);
const nbClassesOuvertes = ref(0);
const referentielsListe = ref([]);
const anneesEvaluation = ref([]);
const reglesRetraite = ref([]);
const parametresMap = ref({ annee_scolaire: '2026-2027', departement: 'OUEME' });
const paramEdit = ref({ annee_scolaire: '2026-2027', departement: 'OUEME' });
const msgParam = ref('');
const utilisateurs = ref([]);
const journalActions = ref([]);

const refTypeActif = ref('corps_grade');
const typesReferentiel = [
  { id: 'corps_grade', label: 'Corps et grades' },
  { id: 'statut_actuel', label: 'Statuts actuels' },
  { id: 'statut_ancien', label: 'Anciens statuts' },
  { id: 'fonction_bureau', label: 'Fonctions bureau CS' },
  { id: 'fonction_ecole', label: 'Fonctions écoles' },
];
const nouveauRef = ref({ libelle: '', categorie: '' });
const importLotTexte = ref('');
const erreurRef = ref('');
const nouvelleAnnee = ref('');

const definitionLiens = [
  { id: 'rh', label: '1. Invitation Portail RH', desc: 'Jeton autorisant la création d\'un nouveau compte RH sur /rh.' },
  { id: 'ccs', label: '2. Formulaire CCS', desc: 'Création de circonscription, fiche CCS et compte CCS immédiat.' },
  { id: 'agent_cs', label: '3. Formulaire Personnel CS', desc: 'Enregistrement immédiat des agents du bureau de la CS (sans compte).' },
  { id: 'directeur', label: '4. Formulaire Directeurs', desc: 'Création école + classes, fiche Directeur et compte immédiat.' },
  { id: 'enseignant', label: '5. Formulaire Enseignants', desc: 'Soumission en attente de confirmation par le directeur d\'école.' },
];
const statutsLiens = ref([]);
const chargementLien = ref({});
const liensGeneres = ref({});
const erreurLien = ref({});
const copieActive = ref('');

const resetEnCours = ref(null);
const resultatReset = ref(null);

const agentsActifs = computed(() => personnelTout.value.filter((a) => !a.supprime_le));
const agentsSupprimes = computed(() => personnelTout.value.filter((a) => Boolean(a.supprime_le)));

const stats = computed(() => ({
  bureau: agentsActifs.value.filter((a) => a.categorie === 'bureau_cs').length,
  maternelle: agentsActifs.value.filter((a) => a.categorie === 'ecole_maternelle').length,
  primaire: agentsActifs.value.filter((a) => a.categorie === 'ecole_primaire').length,
}));

const referentielsManquants = computed(() => {
  const actifs = referentielsListe.value.filter((r) => r.actif);
  const hasType = (t) => actifs.some((r) => r.type === t);
  return !hasType('corps_grade') || !hasType('statut_actuel') || !hasType('fonction_bureau') || !hasType('fonction_ecole');
});

function referentielsParType(t) {
  return referentielsListe.value.filter((r) => r.type === t);
}

function statutLien(id) {
  return statutsLiens.value.find((l) => l.type_inscription === id);
}

function libellePerimetre(u) {
  if (u.role === 'rh') return 'Département Ouémé';
  if (u.role === 'ccs') {
    return circonscriptions.value.find((c) => c.id === u.circonscription_id)?.nom || 'CS';
  }
  if (u.role === 'directeur') {
    return ecoles.value.find((e) => e.id === u.ecole_id)?.nom || 'École';
  }
  return '—';
}

function formatDateHeureFr(val) {
  if (!val) return '—';
  return new Date(val).toLocaleString('fr-FR');
}

async function chargerStatutBootstrap() {
  try {
    const res = await fetchDonneesPubliques('bootstrap-status');
    rhExiste.value = Boolean(res.rh_existe);
  } catch {
    rhExiste.value = true;
  }
}

async function soumettreConnexionRh() {
  erreurAuth.value = '';
  chargementAuthForm.value = true;
  try {
    const { error } = await login(loginForm.value.email, loginForm.value.password);
    if (error) {
      erreurAuth.value = 'Identifiants incorrects.';
    }
  } finally {
    chargementAuthForm.value = false;
  }
}

async function soumettreCreationRh() {
  erreurCreation.value = '';
  succesCreation.value = '';
  chargementCreation.value = true;
  try {
    const res = await creerCompteRh(createForm.value);
    succesCreation.value = res.message;
    loginForm.value.email = createForm.value.email;
    loginForm.value.password = createForm.value.password;
    await login(createForm.value.email, createForm.value.password);
  } catch (err) {
    erreurCreation.value = err.message || 'Impossible de créer le compte RH.';
  } finally {
    chargementCreation.value = false;
  }
}

async function chargerTout() {
  if (!isRh.value) return;
  chargement.value = true;
  erreurGlobale.value = '';

  try {
    const [persRes, circoRes, ecolesRes, classesRes, refRes, anRes, retRes, paramRes, utilRes, journalRes, liensData] =
      await Promise.all([
        supabase.from('v_personnel').select('*').order('nom_prenoms'),
        supabase.from('circonscriptions').select('id, nom').order('nom'),
        supabase.from('ecoles').select('id, nom, type_etablissement, circonscription_id').order('nom'),
        supabase.from('ecole_classes').select('id', { count: 'exact', head: true }),
        supabase.from('referentiels').select('*').order('type').order('ordre').order('libelle'),
        supabase.from('annees_evaluation').select('*').order('ordre'),
        supabase.from('regles_retraite').select('*').order('categorie'),
        supabase.from('parametres').select('cle, valeur'),
        supabase.from('utilisateurs').select('*').order('role').order('nom_affichage'),
        supabase.from('journal_actions').select('*').order('cree_le', { ascending: false }).limit(100),
        callLienPublic({ action: 'lister' }),
      ]);

    if (persRes.error) throw persRes.error;
    personnelTout.value = persRes.data || [];
    circonscriptions.value = circoRes.data || [];
    ecoles.value = ecolesRes.data || [];
    nbClassesOuvertes.value = classesRes.count ?? 0;
    referentielsListe.value = refRes.data || [];
    anneesEvaluation.value = anRes.data || [];
    reglesRetraite.value = retRes.data || [];
    utilisateurs.value = utilRes.data || [];
    journalActions.value = journalRes.data || [];
    statutsLiens.value = liensData.liens || [];

    if (paramRes.data) {
      const m = Object.fromEntries(paramRes.data.map((p) => [p.cle, p.valeur]));
      parametresMap.value = m;
      paramEdit.value = {
        annee_scolaire: m.annee_scolaire || '2026-2027',
        departement: m.departement || 'OUEME',
      };
    }
  } catch (err) {
    erreurGlobale.value = err.message || 'Erreur lors du chargement du portail RH.';
  } finally {
    chargement.value = false;
  }
}

async function ajouterReferentiel() {
  erreurRef.value = '';
  try {
    const { error } = await supabase.from('referentiels').insert({
      type: refTypeActif.value,
      libelle: nouveauRef.value.libelle.trim(),
      categorie: refTypeActif.value === 'corps_grade' ? nouveauRef.value.categorie : null,
      ordre: referentielsParType(refTypeActif.value).length + 1,
      actif: true,
    });
    if (error) throw error;
    nouveauRef.value = { libelle: '', categorie: '' };
    await chargerTout();
  } catch (err) {
    erreurRef.value = err.message || 'Impossible d\'ajouter cette valeur.';
  }
}

async function importerLotReferentiel() {
  erreurRef.value = '';
  const lignes = importLotTexte.value
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  if (lignes.length === 0) return;

  const baseOrdre = referentielsParType(refTypeActif.value).length;
  const rows = [];
  for (let i = 0; i < lignes.length; i++) {
    const [lib, cat] = lignes[i].split(';').map((x) => x.trim());
    if (!lib || lib.length < 2) continue;
    if (refTypeActif.value === 'corps_grade' && !['A', 'B', 'C', 'D'].includes((cat || '').toUpperCase())) {
      erreurRef.value = `Ligne ${i + 1} (« ${lib} ») : indiquez une catégorie valide (;A, ;B, ;C ou ;D).`;
      return;
    }
    rows.push({
      type: refTypeActif.value,
      libelle: lib,
      categorie: refTypeActif.value === 'corps_grade' ? cat.toUpperCase() : null,
      ordre: baseOrdre + i + 1,
      actif: true,
    });
  }

  try {
    const { error } = await supabase
      .from('referentiels')
      .upsert(rows, { onConflict: 'type,libelle' });
    if (error) throw error;
    importLotTexte.value = '';
    await chargerTout();
  } catch (err) {
    erreurRef.value = err.message || 'Erreur lors de l\'import.';
  }
}

async function basculerReferentiel(item) {
  await supabase.from('referentiels').update({ actif: !item.actif }).eq('id', item.id);
  await chargerTout();
}

async function supprimerReferentiel(item) {
  erreurRef.value = '';
  const { error } = await supabase.from('referentiels').delete().eq('id', item.id);
  if (error) {
    erreurRef.value = error.message;
  } else {
    await chargerTout();
  }
}

async function sauvegarderParametres() {
  msgParam.value = '';
  await supabase.from('parametres').upsert([
    { cle: 'annee_scolaire', valeur: paramEdit.value.annee_scolaire.trim() },
    { cle: 'departement', valeur: paramEdit.value.departement.trim() },
  ]);
  msgParam.value = 'Enregistré';
  await chargerTout();
}

async function basculerAnneeEval(an) {
  await supabase.from('annees_evaluation').update({ actif: !an.actif }).eq('annee', an.annee);
  await chargerTout();
}

async function ajouterAnneeEval() {
  const an = parseInt(String(nouvelleAnnee.value), 10);
  if (!an || an < 2000 || an > 2100) return;
  await supabase.from('annees_evaluation').upsert({
    annee: an,
    ordre: anneesEvaluation.value.length + 1,
    actif: true,
  });
  nouvelleAnnee.value = '';
  await chargerTout();
}

async function regenererLien(typeId) {
  chargementLien.value = { ...chargementLien.value, [typeId]: true };
  erreurLien.value = { ...erreurLien.value, [typeId]: '' };
  try {
    const res = await callLienPublic({
      action: 'regenerer',
      type_inscription: typeId,
      origin: window.location.origin,
    });
    liensGeneres.value = { ...liensGeneres.value, [typeId]: res };
    await chargerTout();
  } catch (err) {
    erreurLien.value = { ...erreurLien.value, [typeId]: err.message };
  } finally {
    chargementLien.value = { ...chargementLien.value, [typeId]: false };
  }
}

async function basculerLien(typeId, actif) {
  chargementLien.value = { ...chargementLien.value, [typeId]: true };
  try {
    await callLienPublic({ action: 'basculer', type_inscription: typeId, actif });
    await chargerTout();
  } catch (err) {
    erreurLien.value = { ...erreurLien.value, [typeId]: err.message };
  } finally {
    chargementLien.value = { ...chargementLien.value, [typeId]: false };
  }
}

async function reinitialiserMdp(u) {
  resetEnCours.value = u.id;
  resultatReset.value = null;
  try {
    resultatReset.value = await reinitialiserMotDePasseUtilisateur(u.id);
  } catch (err) {
    erreurGlobale.value = err.message;
  } finally {
    resetEnCours.value = null;
  }
}

function copierTexte(texte, cle) {
  navigator.clipboard.writeText(texte).then(() => {
    copieActive.value = cle;
    setTimeout(() => {
      if (copieActive.value === cle) copieActive.value = '';
    }, 1800);
  });
}

onMounted(() => {
  chargerStatutBootstrap();
  if (isRh.value) chargerTout();
});

watch(isRh, (val) => {
  if (val) chargerTout();
});
</script>
