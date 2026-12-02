# Contrôles automatisés

Ce dossier contient les scripts qui vérifient les livrables de la phase 1. Ils s'exécutent en local, sans connexion à Supabase.

## Installation

```bash
cd tests
npm install
```

## Exécution

```bash
npm test               # tous les contrôles
npm run test:schema    # schéma PostgreSQL : 64 contrôles
npm run test:maquettes # maquettes : 92 contrôles statiques + 128 contrôles de parcours
```

## Ce que chaque script vérifie

| Script | Objet | Résultat au dernier passage |
|---|---|---|
| `schema/test_schema.js` | Applique `docs/schema_propose.sql` sur un moteur PostgreSQL 19 embarqué (PGlite), avec un schéma `auth` minimal qui imite Supabase Auth, puis vérifie les contraintes, les règles d'accès (RLS), le circuit de validation, les calculs et la suppression par le RH | 64 réussis, 0 échoué |
| `maquettes/verifier_statique.js` | Vérifie la structure des pages HTML : langue, libellés reliés aux champs, identifiants uniques, références entre champs, conditions d'affichage, étapes | 92 réussis, 0 échoué |
| `maquettes/test_maquettes.js` | Fait fonctionner les maquettes dans un navigateur simulé (jsdom) : navigation, validation, listes liées, calculs, récapitulatif, brouillon, création de compte, confirmation et rejet par le directeur | 128 réussis, 0 échoué |

## Limites

- Le moteur utilisé pour le schéma n'est pas Supabase. Les contrôles devront être rejoués dans le projet Supabase après sa création.
- Les tests des maquettes vérifient le comportement, pas l'apparence. Le rendu visuel doit être vérifié à l'écran, sur ordinateur et sur téléphone.
