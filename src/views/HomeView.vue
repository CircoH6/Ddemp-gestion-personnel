<template>
  <div class="page-stack">
    <section
      class="page-heading"
      aria-labelledby="home-title"
    >
      <p class="eyebrow">
        Espace de gestion
      </p>
      <h2 id="home-title">
        Bienvenue sur votre espace
      </h2>
      <p>
        Consultez les effectifs du département ou transmettez une fiche d’inscription
        pour le personnel des écoles et des circonscriptions scolaires.
      </p>
    </section>

    <section
      class="service-grid"
      aria-label="Services disponibles"
    >
      <article class="service-card">
        <div
          class="service-card-icon icon-green"
          aria-hidden="true"
        >
          01
        </div>
        <div>
          <p class="service-card-category">
            Nouveau dossier
          </p>
          <h3>Inscription d’un agent</h3>
          <p>Renseignez et transmettez une fiche pour un enseignant, un directeur ou un agent du bureau CS.</p>
          <button
            class="text-action"
            @click="$emit('navigate', 'inscription')"
          >
            Accéder aux formulaires <span aria-hidden="true">→</span>
          </button>
        </div>
      </article>

      <article class="service-card">
        <div
          class="service-card-icon icon-gold"
          aria-hidden="true"
        >
          02
        </div>
        <div>
          <p class="service-card-category">
            Consultation
          </p>
          <h3>Effectifs officiels</h3>
          <p>Consultez les fiches validées dans le périmètre autorisé pour votre compte.</p>
          <button
            class="text-action"
            @click="$emit('navigate', 'effectifs')"
          >
            Voir les effectifs <span aria-hidden="true">→</span>
          </button>
        </div>
      </article>
    </section>

    <section
      class="content-panel"
      aria-labelledby="retirement-title"
    >
      <div class="section-heading">
        <div>
          <p class="eyebrow">
            Référence réglementaire
          </p>
          <h3 id="retirement-title">
            Âges limites de départ à la retraite
          </h3>
        </div>
        <span class="reference-tag">Loi n° 2015-19</span>
      </div>
      <p class="panel-intro">
        Âges indiqués selon la catégorie, conformément aux règles de retraite appliquées par la plateforme.
      </p>

      <div class="table-scroll">
        <table class="data-table">
          <thead>
            <tr>
              <th scope="col">
                Catégorie
              </th>
              <th scope="col">
                Âge limite
              </th>
              <th scope="col">
                Référence
              </th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><span class="category-badge">A</span></td>
              <td>60 ans</td>
              <td>Loi n° 2015-19, code des pensions</td>
            </tr>
            <tr>
              <td><span class="category-badge">B</span></td>
              <td>58 ans</td>
              <td>Loi n° 2015-19, code des pensions</td>
            </tr>
            <tr>
              <td><span class="category-badge">C</span></td>
              <td>55 ans</td>
              <td>Loi n° 2015-19, code des pensions</td>
            </tr>
            <tr>
              <td><span class="category-badge">D</span></td>
              <td>55 ans</td>
              <td>Loi n° 2015-19, code des pensions</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>

<script setup>
defineEmits(['navigate']);
</script>
