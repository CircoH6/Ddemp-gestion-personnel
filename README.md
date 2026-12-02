# Gestion du personnel — DDEMP Ouémé

Plateforme de gestion du personnel de la Direction Départementale des Enseignements
Maternel et Primaire (DDEMP) de l'Ouémé (Bénin).

Ce dépôt contient :

- **Documents 1 à 5** : analyse du cahier de contrôle, modèle de données, permissions et sécurité, maquettes, points à valider (`docs/`)
- **Schéma SQL proposé** : `docs/schema_propose.sql`
- **Maquettes HTML/JS statiques** : `maquettes/`
- **Tests automatisés** : `tests/` (schéma 64 vérifications, maquettes 92 + 128 vérifications)
- **Application Phase 2** : Vue 3 + Vite + Tailwind CSS + client Supabase (`src/`)
- **Edge functions Supabase** : 4 fonctions serveur déployées (`supabase/functions/`)

---

## 1. Contexte

L'application numérise le *cahier de contrôle du personnel* utilisé par la DDEMP de l'Ouémé.
Elle permet :

1. L'**inscription publique** des agents (enseignants, directeurs d'école, agents du bureau de circonscription) via trois liens dédiés et sécurisés.
2. Le **circuit de validation** : directeur → enseignants de son école ; CCS → directeurs et agents du bureau de sa circonscription ; RH → CCS uniquement.
3. La constitution des **effectifs officiels** (table `personnel`, immutable sauf suppression RH avec motif).
4. Le **calcul automatique** de l'âge, des trois anciennetés et de la date de retraite.
5. L'**export Excel** du cahier de contrôle (26 colonnes, 3 sections, titres conformes au modèle de référence, coquilles conservées).
6. L'**administration RH** : régénération des liens d'inscription, réinitialisation de mot de passe, gestion des listes de valeurs.

---

## 2. Décisions validées (Phase 1)

| Point | Décision |
|-------|----------|
| **Règle de retraite** | 60 ans (cat. A), 58 ans (cat. B), 55 ans (cat. C et D) — loi n° 2015-19 du 02/04/2015 modifiant le code des pensions |
| **Export Excel** | Conserver les deux coquilles du cahier : « Cbservation » (colonne Z) et « ECOLES MATERNENELLES » (titre section 2) |
| **Projet Supabase** | Nouveau projet dédié `ddemp-oueme` (réf. `dzyaxpqfmymjkjmjshjm`, région eu-west-1, organisation CircoH6's Org) |
| **Circuit de validation** | Enseignant → directeur ; Directeur et agent du bureau → CCS ; CCS → RH |
| **Fichier du cahier** | Non versionné pour l'instant (point B11) |

Les règles de retraite sont inscrites dans la table `regles_retraite` du projet Supabase.

---

## 3. Architecture technique

### Frontend (Phase 2)

| Technologie | Version | Usage |
|-------------|---------|-------|
| Vue 3 | 3.5 | Interface réactive |
| Vite | 8.4 | Build et serveur de développement |
| Tailwind CSS | 4.3 | Mise en page utilitaire |
| @supabase/supabase-js | 2.120 | Client Supabase (base + auth + edge functions) |

### Backend (Supabase)

- **Projet** : `ddemp-oueme` (ref `dzyaxpqfmymjkjmjshjm`)
- **Région** : eu-west-1
- **Base de données** : PostgreSQL via Supabase, schéma appliqué en 5 migrations
- **RLS (Row Level Security)** : activé sur toutes les tables, politiques par rôle (rh / ccs / directeur / public)
- **Fonctions serveur (SQL)** : `decider_inscription`, `supprimer_fiche_personnel`, `supprimer_inscription`, `mettre_a_jour_classes_ecole`
- **Edge functions (HTTP)** : 4 fonctions déployées (voir section 6)

---

## 4. Structure du dépôt

```
Ddemp-gestion-personnel/
├── README.md                      # Ce document
├── .gitignore                     # Ignoré : google_drive/, .local/, node_modules/, dist/, .env
├── index.html                     # Point d'entrée de l'application
├── package.json                   # Dépendances et scripts npm
├── vite.config.js                 # Configuration Vite
├── tailwind.config.js             # Configuration Tailwind CSS v4
├── postcss.config.js              # Configuration PostCSS
├── .env                           # Variables d'environnement Supabase (non versionné)
├── dist/                          # Build de production (généré, ignoré)
├── docs/                          # Documents 1 à 5 + schéma SQL
│   ├── 01-analyse-cahier-de-controle.md
│   ├── 02-modele-de-donnees.md
│   ├── 03-permissions-et-securite.md
│   ├── 04-maquettes.md
│   ├── 05-points-a-valider.md
│   └── schema_propose.sql
├── maquettes/                     # Maquettes HTML/JS statiques (Phase 1)
│   ├── index.html
│   ├── inscription-enseignant.html
│   ├── inscription-directeur.html
│   ├── inscription-bureau-cs.html
│   ├── espace-directeur.html
│   ├── styles.css
│   └── mockups.js
├── supabase/                      # Edge functions déployées
│   └── functions/
│       ├── soumettre-inscription/
│       ├── donnees-publiques/
│       ├── regenerer-lien/
│       └── reinitialiser-mot-de-passe/
├── src/                           # Code source de l'application (Phase 2)
│   ├── main.js                    # Point d'entrée Vue
│   ├── App.vue                    # Composant racine (navigation, authentification)
│   ├── assets/css/main.css        # Styles Tailwind + thème Bénin
│   ├── lib/supabase.js            # Client Supabase configuré
│   ├── stores/auth.js             # Store d'authentification (session, rôle)
│   └── views/
│       ├── HomeView.vue           # Accueil + règles de retraite
│       ├── LoginView.vue          # Connexion
│       ├── InscriptionView.vue    # Formulaire d'inscription (3 types)
│       ├── EffectifsView.vue      # Consultation des effectifs officiels
│       └── RHView.vue             # Administration RH (liens, mots de passe)
└── tests/                         # Tests automatisés (Phase 1)
    ├── package.json               # Dépendances de test
    ├── schema/test_schema.js      # 64 vérifications du schéma (PGlite)
    ├── maquettes/verifier_statique.js  # 92 vérifications statiques
    ├── maquettes/test_maquettes.js     # 128 vérifications de parcours
    └── README.md
```

---

## 5. Installation et lancement

### Prérequis

- Node.js (≥ 20) et npm
- Accès au projet Supabase `ddemp-oueme` (clés API nécessaires)

### 1. Cloner le dépôt

```bash
git clone https://github.com/CircoH6/Ddemp-gestion-personnel.git
cd Ddemp-gestion-personnel
git checkout arena/63273658-ddemp-gestion-personnel
```

### 2. Installer les dépendances (application)

```bash
npm install
```

### 3. Configurer les variables d'environnement

Créer un fichier `.env` à la racine (ce fichier est ignoré par Git) :

```env
VITE_SUPABASE_URL=https://dzyaxpqfmymjkjmjshjm.supabase.co
VITE_SUPABASE_ANON_KEY=<votre-clé-anon-Supabase>
```

La clé anon et l'URL sont disponibles dans l'interface Supabase du projet `ddemp-oueme` (menu *Settings > API*).

### 4. Lancer en développement

```bash
npm run dev
```

L'application est accessible sur `http://localhost:5173` (ou l'adresse affichée par Vite).

### 5. Builder pour la production

```bash
npm run build
```

Le résultat est généré dans le dossier `dist/`.

### 6. Tester l'application (prévisualisation)

```bash
npm run preview
```

---

## 6. Edge functions Supabase

Quatre fonctions Edge sont déployées sur le projet Supabase `ddemp-oueme` :

| Fonction | Slug | Accès | Rôle |
|----------|------|-------|------|
| Soumettre une inscription | `soumettre-inscription` | Public (sans JWT) | Tout utilisateur avec un lien public |
| Données publiques | `donnees-publiques` | Public (sans JWT) | Listes circonscriptions / écoles / classes |
| Régénérer un lien | `regenerer-lien` | JWT requis | RH uniquement |
| Réinitialiser un mot de passe | `reinitialiser-mot-de-passe` | JWT requis | RH uniquement |

### Variables d'environnement Edge functions

Chaque fonction utilise `SUPABASE_URL` et `SUPABASE_SERVICE_ROLE_KEY` (configurées automatiquement par Supabase lors du déploiement).

Les fonctions `regenerer-lien` et `reinitialiser-mot-de-passe` vérifient le JWT de l'appelant et exigent le rôle `rh` avec un compte actif.

---

## 7. Base de données

Le schéma est appliqué sur Supabase en 5 migrations :

1. Utilitaires, référentiels, structure (circonscriptions, écoles, classes)
2. Comptes utilisateurs, inscriptions, effectifs (`personnel`)
3. Décisions, journal, fonctions de calcul, vue `v_personnel`
4. RLS (Row Level Security) et fonctions serveur SQL
5. Données initiales (8 classes standards, années d'évaluation 2022-2024, paramètres, liens publics) et droits

### Table `regles_retraite` (valeurs appliquées)

| Catégorie | Âge limite | Référence légale |
|-----------|------------|------------------|
| A | 60 ans | loi n° 2015-19 du 02/04/2015, code des pensions |
| B | 58 ans | loi n° 2015-19 du 02/04/2015, code des pensions |
| C | 55 ans | loi n° 2015-19 du 02/04/2015, code des pensions |
| D | 55 ans | loi n° 2015-19 du 02/04/2015, code des pensions |

La fonction `calculer_date_retraite(date_naissance, categorie)` retourne `NULL` si aucune règle active n'existe pour la catégorie.

---

## 8. Tests (Phase 1)

Les tests sont dans le dossier `tests/` et s'exécutent indépendamment de l'application :

```bash
cd tests
npm install   # une seule fois
npm test
```

Résultat attendu :

- **Schéma** : 64 réussis / 0 échoué (PGlite, PostgreSQL 19)
- **Maquettes statiques** : 92 réussis / 0 échoué
- **Parcours maquettes** : 128 réussis / 0 échoué

Ces tests valident la syntaxe du schéma, les contraintes de saisie, les règles RLS, le circuit de validation et les calculs (âge, anciennetés, date de retraite).

---

## 9. Documentation associée

Tous les documents de conception sont dans `docs/` :

| Document | Contenu |
|----------|---------|
| `01-analyse-cahier-de-controle.md` | Analyse du classeur Excel de référence, 26 colonnes, règle de retraite (§1.6) |
| `02-modele-de-donnees.md` | Modèle de données, intégrité, circuit de validation, calculs, export |
| `03-permissions-et-securite.md` | Matrice des permissions, RLS, fonctions serveur, vérifications (§3.8) |
| `04-maquettes.md` | Description des maquettes et des checks de validation |
| `05-points-a-valider.md` | Points A1–A8 et B1–B11 avec les décisions retenues |
| `schema_propose.sql` | Schéma SQL complet proposé |

---

## 10. Couleurs et identité visuelle

L'application reprend les couleurs du drapeau béninois :

- **Vert** : `#14532d` (classes CSS : `text-benne-green`, `bg-benne-green`)
- **Jaune** : `#fcd116` (bandeau d'en-tête)
- **Rouge** : `#ce1126` / `#b91c1c` (bandeau d'en-tête, actions dangereuses)
- **Bleu** : `#1e40af` (actions principales, liens)

---

## 11. Licence

Ce projet est développé pour la DDEMP de l'Ouémé dans le cadre de la numérisation du cahier de contrôle du personnel.

---

## 12. Contact et statut

- **Branche de travail** : `arena/63273658-ddemp-gestion-personnel`
- **Dépôt distant** : `https://github.com/CircoH6/Ddemp-gestion-personnel.git`
- **Dernier commit** : Phase 2 — authentification, inscription connectée et administration RH

Les contributions et retours sont les bienvenus via les issues et pull requests sur GitHub.
