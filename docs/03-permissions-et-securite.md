# 3. Permissions et sécurité

Ce document est une proposition de conception. Il doit être validé avant le développement.

## 3.1. Principes

1. **Les droits sont appliqués par le serveur et par la base de données**, pas par l'interface. Masquer un bouton ne protège rien : chaque lecture et chaque écriture est contrôlée par les règles RLS de PostgreSQL et par les fonctions serveur.
2. **Aucun droit d'écriture direct sur les fiches.** Les seules écritures possibles passent par des fonctions serveur qui vérifient elles-mêmes le périmètre de l'utilisateur.
3. **Les formulaires publics n'ont aucun accès direct à la base.** Ils passent par des fonctions serveur ; le public ne peut rien lire ni écrire directement.
4. **Aucune clé secrète dans le navigateur.** Le navigateur n'utilise que la clé publique du projet. La clé secrète reste dans les fonctions serveur.
5. **Toute décision est tracée** : qui, quand, quoi, pourquoi.

## 3.2. Qui possède un compte ?

| Personne | Compte | Rôle |
|---|---|---|
| Agent RH de la DDEMP | oui | `rh` |
| CCS | oui | `ccs` |
| Directeur d'école | oui | `directeur` |
| Agent du bureau CS (autre que le CCS) | non | — |
| Enseignant | non | — |

Un compte est distinct d'une fiche de personnel : le directeur est à la fois une fiche des effectifs de son école et un utilisateur de la plateforme.

## 3.3. Matrice des permissions

| Action | Public (lien d'inscription) | Directeur | CCS | RH |
|---|---|---|---|---|
| Soumettre une fiche | oui, avec le lien | — | — | — |
| Consulter la liste des circonscriptions, des écoles et des classes ouvertes | oui, sans données personnelles | — | — | — |
| Consulter les effectifs officiels | non | son école | sa circonscription | tout le département |
| Consulter les inscriptions en attente | non | enseignants de son école | sa circonscription | tout le département |
| Confirmer ou rejeter une inscription | non | enseignants de son école | directeurs et agents du bureau de sa circonscription | CCS |
| Modifier une fiche | non | non | non | non |
| Supprimer une fiche | non | non | non | oui, avec motif |
| Modifier les classes fonctionnelles d'une école | non | son école | non | oui |
| Consulter l'historique des décisions | non | son école | sa circonscription | tout le département |
| Exporter le cahier de contrôle | non | son école | sa circonscription | tout, par circonscription, par catégorie, par établissement |
| Gérer les comptes | non | non | non | oui |
| Gérer les listes de valeurs et les paramètres | non | non | non | oui |
| Régénérer les liens d'inscription | non | non | non | oui |

Le CCS voit les inscriptions en attente des enseignants de sa circonscription, mais il ne les valide pas : cette décision appartient au directeur.

## 3.4. Règles d'accès par table

| Table | Lecture | Écriture |
|---|---|---|
| `personnel` (effectifs officiels) | RH : tout, y compris les fiches supprimées. CCS : sa circonscription. Directeur : son école | Aucune écriture directe. Création par `decider_inscription`, suppression par `supprimer_fiche_personnel` |
| `inscriptions` | RH : tout. CCS : sa circonscription. Directeur : enseignants de son école et sa propre inscription | Aucune écriture directe. Création par la fonction de soumission, décision par `decider_inscription`, suppression par `supprimer_inscription` |
| `decisions` | Même périmètre que l'inscription concernée | Aucune écriture directe |
| `journal_actions` | RH | Aucune écriture directe |
| `circonscriptions`, `ecoles`, `ecole_classes` | RH : tout. CCS : sa circonscription. Directeur : son école | Création par la fonction de soumission ; classes par `mettre_a_jour_classes_ecole` |
| `utilisateurs` | Chacun voit son propre compte. RH voit tout | Aucune écriture directe |
| `referentiels`, `annees_evaluation`, `regles_retraite`, `parametres` | Tous les comptes | RH |
| `liens_publics` | RH | RH, par une fonction serveur |
| `classes_standards` | Tous les comptes | Aucune |

Le public (rôle anonyme) n'a aucun droit sur aucune table.

## 3.5. Fonctions serveur

### Fonctions de la base de données

| Fonction | Qui l'appelle | Ce qu'elle vérifie |
|---|---|---|
| `decider_inscription` | Directeur, CCS, RH | Compte actif ; inscription en attente ; périmètre ; motif obligatoire pour un rejet ; absence de doublon ; un seul directeur par école ; un seul CCS par circonscription. Elle crée la fiche officielle, enregistre la décision, active le compte de la personne et écrit dans le journal |
| `supprimer_fiche_personnel` | RH | Rôle RH ; motif obligatoire. Elle retire la fiche des effectifs, désactive le compte associé et écrit dans le journal |
| `supprimer_inscription` | RH | Rôle RH ; motif obligatoire ; inscription en attente ou rejetée |
| `mettre_a_jour_classes_ecole` | Directeur, RH | Périmètre ; classes du bon type ; une classe utilisée par un agent ne peut pas être retirée |

### Fonctions Edge (HTTP)

| Fonction | Accès | Rôle |
|---|---|---|
| `soumettre-inscription` | public, avec le jeton du lien | Valide les données, contrôle les doublons, enregistre l'inscription et renvoie le numéro de référence. Pour le CCS et le directeur, elle crée aussi le compte |
| `donnees-publiques` | public, avec le jeton du lien | Renvoie la liste des circonscriptions, puis des écoles d'une circonscription, puis des classes ouvertes d'une école. Aucune donnée personnelle |
| `regenerer-lien` | RH | Génère un nouveau jeton pour un lien d'inscription et renvoie l'adresse complète, une seule fois |
| `reinitialiser-mot-de-passe` | RH | Attribue un mot de passe provisoire à un compte |

## 3.6. Sécurité des formulaires publics

| Mesure | But |
|---|---|
| Jeton propre à chaque lien, stocké sous forme de condensat | Empêcher les envois qui ne viennent pas d'un lien distribué par la DDEMP |
| Validation de toutes les données côté serveur | Ne jamais faire confiance au navigateur |
| Contrôle des doublons de matricule | Empêcher deux fiches pour un même agent |
| Limitation du nombre d'envois par adresse IP | Empêcher les envois automatisés |
| Champ-piège invisible | Arrêter les robots |
| Messages d'erreur sans détail technique | Ne pas révéler le fonctionnement interne |

Les trois liens sont indépendants : chacun a son jeton et son formulaire. Un enseignant ne peut pas utiliser le lien des directeurs, et inversement.

## 3.7. Création et activation des comptes

| Rôle | Création | Activation |
|---|---|---|
| CCS | À la fin de son inscription : adresse électronique et mot de passe | Par le RH, lorsqu'il confirme la fiche du CCS |
| Directeur | À la fin de son inscription : adresse électronique et mot de passe | Par le CCS, lorsqu'il confirme la fiche du directeur |
| RH | Par l'administrateur de la plateforme | Immédiate |

Tant qu'un compte n'est pas actif, la personne peut se connecter mais ne voit qu'un message d'attente et l'état de sa propre inscription. Elle n'a accès à aucune autre donnée.

En cas d'oubli du mot de passe, la personne s'adresse au RH, qui lui attribue un mot de passe provisoire. Cette solution évite de dépendre d'un service d'envoi de courriels.

## 3.8. Ce qui a été vérifié

Le schéma proposé a été appliqué sur le projet Supabase `ddemp-oueme` (référence `dzyaxpqfmymjkjmjshjm`, région eu-west-1, organisation CircoH6's Org) en 5 migrations, et la table `regles_retraite` a été peuplée avec les valeurs décidées par la DDEMP (A=60, B=58, C=55, D=55, loi n° 2015-19).

Un jeu de 64 contrôles automatisés a d'abord été exécuté sur PGlite (PostgreSQL 19 embarqué, schéma `auth` minimal) : tous réussis. Les mêmes contrôles doivent être rejoués dans Supabase après la création du projet, car Supabase peut se comporter différemment (rôles, fonctions déjà présentes, temps réel).

Les contrôles portent sur :

- les contraintes de saisie (école hors de la circonscription, classe non ouverte, agent du bureau rattaché à une école, dates incohérentes, année d'évaluation non prévue, doublon de matricule) ;
- les règles de lecture (un directeur inactif ne voit rien, un directeur ne voit que son école, un CCS ne voit que sa circonscription, le public ne lit rien) ;
- le circuit de validation (qui peut confirmer quoi, motif obligatoire, une inscription ne se traite qu'une fois, un seul directeur par école) ;
- les calculs (âge, anciennetés, date de retraite) : la date de retraite est calculée selon la règle active (60 ans A, 58 ans B, 55 ans C et D, loi n° 2015-19) ;
- la suppression par le RH et l'impossibilité de modifier une fiche, pour tous les rôles ;
- la mise à jour des classes fonctionnelles.

Le script de contrôle est conservé dans `tests/schema/test_schema.js` (voir `tests/README.md`).
