# Ddemp-gestion-personnel

Plateforme de gestion du personnel de la Direction Départementale des Enseignements Maternel et Primaire (DDEMP) de l'Ouémé.

## Documentation (phase 1 : analyse et conception)

| Document | Contenu |
|---|---|
| [docs/01-analyse-cahier-de-controle.md](docs/01-analyse-cahier-de-controle.md) | Analyse du cahier de contrôle : structure, 26 colonnes, trois sections, points non précisés |
| [docs/02-modele-de-donnees.md](docs/02-modele-de-donnees.md) | Modèle de données proposé, règles d'intégrité, circuit de validation, calculs, exportation |
| [docs/03-permissions-et-securite.md](docs/03-permissions-et-securite.md) | Rôles, matrice des permissions, règles d'accès, sécurité des formulaires publics |
| [docs/04-maquettes.md](docs/04-maquettes.md) | Maquettes des trois formulaires et de l'espace directeur |
| [docs/05-points-a-valider.md](docs/05-points-a-valider.md) | Décisions et informations demandées avant le développement |
| [docs/schema_propose.sql](docs/schema_propose.sql) | Schéma PostgreSQL proposé (non appliqué) |

Les maquettes se trouvent dans [maquettes/](maquettes/) ; elles s'ouvrent avec le fichier `maquettes/index.html`.

Les contrôles automatisés se trouvent dans [tests/](tests/) (voir `tests/README.md`).
