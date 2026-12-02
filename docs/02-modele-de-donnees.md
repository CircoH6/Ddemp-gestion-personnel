# 2. Modèle de données proposé

Ce document est une proposition de conception. Il doit être validé avant la création du schéma dans Supabase. Le schéma SQL correspondant est dans [`schema_propose.sql`](schema_propose.sql).

## 2.1. Principes

1. **Séparation physique** entre les inscriptions soumises par les liens publics (`inscriptions`) et les effectifs officiels (`personnel`). Une fiche en attente ou rejetée ne se trouve jamais dans la table des effectifs.
2. **Une inscription confirmée donne naissance à une seule fiche officielle**, qui conserve le lien vers l'inscription d'origine. Il n'y a donc pas de doublon possible.
3. **Aucune modification** des fiches officielles : elles sont créées par la validation et ne peuvent être que supprimées (par le RH), avec une trace.
4. **Les listes de valeurs sont configurables** (statuts, corps et grades, fonctions) au lieu d'être figées dans le code.
5. **Les données calculées ne sont pas stockées** (âge, anciennetés, date de retraite) : elles sont recalculées à chaque affichage et à chaque export, à partir des dates saisies.
6. **Les décisions et les actions importantes sont immuables** : elles s'ajoutent, elles ne se modifient pas.

## 2.2. Vue d'ensemble

```mermaid
erDiagram
    CIRCONSCRIPTIONS ||--o{ ECOLES : "contient"
    CIRCONSCRIPTIONS ||--o{ INSCRIPTIONS : "concerne"
    CIRCONSCRIPTIONS ||--o{ PERSONNEL : "rattache"
    ECOLES ||--o{ ECOLE_CLASSES : "ouvre"
    CLASSES_STANDARDS ||--o{ ECOLE_CLASSES : "definit"
    ECOLES ||--o{ INSCRIPTIONS : "concerne"
    ECOLES ||--o{ PERSONNEL : "affecte"
    ECOLE_CLASSES ||--o{ INSCRIPTIONS : "classe declaree"
    ECOLE_CLASSES ||--o{ PERSONNEL : "classe tenue"
    INSCRIPTIONS ||--o| PERSONNEL : "devient"
    INSCRIPTIONS ||--o{ DECISIONS : "fait l'objet de"
    UTILISATEURS ||--o{ DECISIONS : "prend"
    UTILISATEURS ||--o{ PERSONNEL : "valide"
    UTILISATEURS ||--o{ JOURNAL_ACTIONS : "agit"
    UTILISATEURS }o--|| CIRCONSCRIPTIONS : "perimetre CCS"
    UTILISATEURS }o--|| ECOLES : "perimetre directeur"
```

## 2.3. Structure : circonscriptions, écoles, classes

### `circonscriptions`

| Champ | Type | Remarque |
|---|---|---|
| id | uuid | Identifiant |
| nom | texte | Obligatoire |
| nom_normalise | texte | Calculé (majuscules, espaces réduits) ; unique |
| actif | booléen | Une circonscription désactivée n'apparaît plus dans les formulaires publics |
| cree_le | date/heure | |

### `classes_standards` (référentiel figé)

Les huit classes prévues par le cahier des charges, préenregistrées : CI, CP, CE1, CE2, CM1, CM2 (primaire) ; Maternelle 1, Maternelle 2 (maternelle).

| Champ | Type | Remarque |
|---|---|---|
| id | entier | |
| code | texte | CI, CP, CE1, CE2, CM1, CM2, M1, M2 |
| libelle | texte | Libellé affiché |
| type_etablissement | maternelle / primaire | Détermine dans quelles écoles la classe peut exister |
| ordre | entier | Ordre d'affichage |

### `ecoles`

| Champ | Type | Remarque |
|---|---|---|
| id | uuid | |
| nom | texte | Obligatoire |
| nom_normalise | texte | Calculé ; unique à l'intérieur d'une circonscription |
| type_etablissement | maternelle / primaire | Obligatoire |
| circonscription_id | uuid | Obligatoire |
| actif | booléen | |
| cree_le | date/heure | |

Aucune localisation géographique n'est demandée, conformément au cahier des charges.

### `ecole_classes` (classes réellement ouvertes)

Une ligne par classe ouverte dans une école. **Aucune classe n'est créée automatiquement** : seules les classes cochées par le directeur existent.

| Champ | Type | Remarque |
|---|---|---|
| id | uuid | |
| ecole_id | uuid | |
| classe_standard_id | entier | |
| cree_le | date/heure | |

Contraintes : une classe ne peut être déclarée qu'une fois par école ; le type de la classe doit correspondre au type de l'école (primaire ou maternelle).

## 2.4. Les fiches des agents

Les tables `inscriptions` et `personnel` contiennent les mêmes champs métier, car une inscription confirmée est recopiée telle quelle dans les effectifs officiels.

### Champs communs

| Champ | Type | Obligatoire | Remarque |
|---|---|---|---|
| nom_prenoms | texte | oui | |
| matricule | texte | oui | Tel que saisi |
| matricule_normalise | texte | oui | Calculé : majuscules, sans espaces ni tirets ; sert au contrôle des doublons |
| nom_epoux | texte | non | |
| genre | M / F | oui | |
| date_naissance | date | oui | |
| telephone | texte | oui | |
| email | texte | non | |
| corps_grade | texte | oui | Valeur du référentiel |
| statut_actuel | texte | oui | Valeur du référentiel |
| statut_ancien | texte | non | Valeur du référentiel |
| fonction | texte | oui | Valeur du référentiel |
| service_occupe | texte | bureau CS | Service occupé au bureau |
| assure_cours | booléen | directeur | Directeur assurant une classe ou déchargé de cours |
| date_premiere_prise_service | date | oui | |
| date_arrivee_poste | date | oui | |
| date_arrivee_departement | date | oui | |
| departements_servis | texte | non | |
| annee_cap | entier | non | |
| notes_evaluation | JSON | non | Exemple : `{ "2022": "15", "2023": "16", "2024": "17" }` ; les années autorisées sont celles du référentiel |
| observations | texte | non | |
| est_ccs | booléen | non | Vrai uniquement pour le CCS |
| circonscription_id | uuid | oui | |
| ecole_id | uuid | écoles | Interdit pour le personnel du bureau |
| ecole_classe_id | uuid | selon le cas | Classe tenue : obligatoire pour un enseignant, obligatoire pour un directeur qui assure une classe, interdit sinon |

### `inscriptions` (soumissions publiques)

| Champ | Type | Remarque |
|---|---|---|
| id | uuid | |
| reference | texte | Numéro lisible remis à l'agent, exemple `DDEMP-2026-000123` |
| type_inscription | bureau_cs / directeur / enseignant | Détermine le circuit de validation |
| statut | en_attente / confirmee / rejetee / supprimee | |
| utilisateur_id | uuid | Compte créé par la personne, s'il y en a un (CCS, directeur) |
| motif_rejet | texte | Obligatoire en cas de rejet |
| decideur_id | uuid | Utilisateur ayant confirmé ou rejeté |
| decide_le | date/heure | |
| supprime_par, supprime_le | uuid, date/heure | |
| cree_le, modifie_le | date/heure | |

### `personnel` (effectifs officiels)

| Champ | Type | Remarque |
|---|---|---|
| id | uuid | |
| inscription_id | uuid | Unique : une inscription ne peut produire qu'une fiche officielle |
| type_agent | bureau_cs / directeur / enseignant | Recopié de l'inscription |
| valide_par | uuid | Utilisateur ayant confirmé |
| valide_le | date/heure | |
| supprime_par, supprime_le, supprime_motif | uuid, date/heure, texte | Renseignés lorsque le RH supprime la fiche |
| cree_le | date/heure | |

La **catégorie** (bureau CS, école maternelle, école primaire) n'est pas stockée : elle se déduit du type d'agent et du type de l'école, ce qui évite toute incohérence.

## 2.5. Comptes, décisions et historique

### `utilisateurs`

| Champ | Type | Remarque |
|---|---|---|
| id | uuid | Identique au compte Supabase Auth |
| role | rh / ccs / directeur | |
| nom_affichage | texte | |
| email | texte | |
| personnel_id | uuid | Fiche officielle de la personne |
| circonscription_id | uuid | Renseigné pour un CCS |
| ecole_id | uuid | Renseigné pour un directeur |
| actif | booléen | Un compte n'est actif qu'après validation de la fiche |

### `decisions`

| Champ | Type | Remarque |
|---|---|---|
| id | uuid | |
| inscription_id | uuid | |
| decideur_id | uuid | Le directeur, le CCS ou le RH |
| decision | confirmee / rejetee | |
| motif | texte | Obligatoire pour un rejet |
| cree_le | date/heure | |

### `journal_actions`

Trace de toutes les actions importantes : soumission, confirmation, rejet, suppression, création ou désactivation d'un compte, modification des classes d'une école, export.

| Champ | Type | Remarque |
|---|---|---|
| id | uuid | |
| acteur_type | public / utilisateur / systeme | |
| acteur_id | uuid | |
| action | texte | |
| cible_type, cible_id | texte, uuid | |
| details | JSON | |
| cree_le | date/heure | |

## 2.6. Référentiels et paramètres

| Table | Rôle |
|---|---|
| `referentiels` | Listes configurables : statut actuel, ancien statut, corps et grade (avec la catégorie A/B/C/D), fonctions du bureau, fonctions des écoles |
| `annees_evaluation` | Années pour lesquelles une note est demandée : 2022, 2023, 2024 d'après le cahier |
| `regles_retraite` | Âge limite par catégorie et référence légale. Valeurs appliquées : A=60, B=58, C=55, D=55 (loi n° 2015-19 du 02/04/2015), décidées par la DDEMP le 02/12/2026 |
| `parametres` | Année scolaire, etc. |
| `liens_publics` | Les trois liens d'inscription, avec un jeton de sécurité |

## 2.7. Règles d'intégrité

| Règle | Où elle est appliquée |
|---|---|
| Un matricule ne peut apparaître qu'une fois dans les effectifs officiels | Index unique sur `personnel` |
| Un matricule ne peut être soumis qu'une fois en attente | Index unique partiel sur `inscriptions` (statut « en attente ») |
| Un matricule déjà présent dans les effectifs ne peut pas être soumis à nouveau | Contrôle à la soumission et déclencheur en base |
| Une école appartient à une seule circonscription | Clé étrangère |
| Deux écoles d'une même circonscription ne peuvent pas porter le même nom | Index unique (circonscription + nom normalisé) |
| Une classe ne peut être choisie que si elle est ouverte dans l'école choisie | Clé étrangère + déclencheur |
| L'école choisie doit appartenir à la circonscription choisie | Déclencheur |
| Un seul directeur par école | Index unique partiel |
| Un seul CCS par circonscription | Index unique partiel |
| Le personnel du bureau n'est jamais rattaché à une école | Contrainte de vérification |
| La date de naissance est antérieure aux dates de service | Contrainte de vérification |
| Un rejet doit avoir un motif | Contrainte de vérification |

## 2.8. Circuit de validation

Le cahier des charges définit la validation des enseignants par le directeur. Pour les autres fiches, il ne précise pas qui valide. La proposition suivante applique le même principe à chaque niveau :

| Fiche soumise | Validée par | Effet de la confirmation |
|---|---|---|
| Enseignant | Le directeur de l'école déclarée | La fiche entre dans les effectifs officiels de l'école |
| Directeur d'école | Le CCS de la circonscription | La fiche entre dans les effectifs ; le compte du directeur est activé |
| Agent du bureau CS | Le CCS de la circonscription | La fiche entre dans les effectifs du bureau |
| CCS | Le RH | La fiche entre dans les effectifs ; le compte du CCS est activé |

Une fiche suit les états suivants :

```
                 ┌──────────────┐
   soumission ──►│  en_attente  │
                 └──────┬───────┘
                        │
            ┌───────────┴───────────┐
            ▼                       ▼
      ┌───────────┐           ┌──────────┐
      │ confirmee │           │ rejetee  │
      └─────┬─────┘           └────┬─────┘
            │ suppression (RH)     │ suppression (RH)
            └───────────┬──────────┘
                        ▼
                  ┌───────────┐
                  │ supprimee │
                  └───────────┘
```

Une fiche rejetée ou supprimée n'est jamais comptée dans les effectifs et n'est jamais exportée.

## 2.9. Calculs automatiques

Les calculs sont refaits à chaque affichage et à chaque export, à la date du jour (appelée « date de référence »).

| Donnée | Calcul | Affichage |
|---|---|---|
| Âge | Années révolues entre la date de naissance et la date de référence | « 45 ans » |
| Ancienneté générale | Durée entre la date de première prise de service et la date de référence | « 13 ans 3 mois » |
| Ancienneté dans le département | Durée entre la date d'arrivée dans le département et la date de référence | « 6 ans 1 mois » |
| Ancienneté au poste | Durée entre la date d'arrivée au poste et la date de référence | « 2 ans 4 mois » |
| Date de retraite | Date de naissance + âge limite de la catégorie de l'agent (règle active : 60 ans A, 58 ans B, 55 ans C et D, loi n° 2015-19) | « 02/05/2041 » ou « Non calculée » |
| N° d'ordre | Rang de la ligne dans sa section, à l'export | « 12 » |

Sur la fiche de l'agent, chaque valeur calculée porte la mention « Calculé automatiquement » et indique la date de référence ainsi que la donnée utilisée (par exemple : « à partir de la date de première prise de service du 01/09/2013 »). La date de retraite indique en plus la règle appliquée (âge limite et référence légale : 60 ans A, 58 ans B, 55 ans C et D, loi n° 2015-19), ou la mention « Non calculée » si la catégorie de l'agent n'est pas renseignée dans le référentiel.

## 2.10. Exportation Excel

Le fichier exporté reprend la feuille du cahier de contrôle :

- l'en-tête officiel, puis `CS`, `DDEMP : OUEME`, `CAHIER DE CONTRÔLE N°`, `Nombre de classes autorisées`, `Année scolaire` ;
- le titre `CAHIER DE CONTRÔLE DU PERSONNEL` ;
- les 26 colonnes, dans l'ordre et avec les intitulés du document de référence ;
- les trois sections, dans l'ordre du cahier, chacune avec son titre ;
- les mentions de fin (`Fait à …`, `Signature, Nom et prénoms du CCS`) et la pagination.

| Export | Contenu |
|---|---|
| Tout le département | Les trois sections, classées par circonscription puis par école |
| Une circonscription | Les trois sections, limitées à la circonscription |
| Une catégorie | Une seule section |
| Un établissement | Une seule section, limitée à l'école |

Seules les fiches validées sont exportées.
