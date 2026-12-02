# 4. Maquettes des formulaires

Ce document décrit les maquettes réalisées pour valider le parcours des utilisateurs avant le développement. Il complète les documents 1 (analyse du cahier), 2 (modèle de données) et 3 (permissions et sécurité).

## 4.1. Objet et limites

Les maquettes sont des pages cliquables, entièrement en français. Elles ne sont reliées à aucune base de données : les données affichées sont fictives et rien n'est envoyé.

Elles servent à valider :

- la liste des champs demandés à chaque personne ;
- l'ordre des étapes et la façon de les présenter ;
- les messages d'erreur et les explications données aux utilisateurs ;
- l'aspect général, la lisibilité et l'utilisation sur téléphone.

Elles ne montrent pas la sécurité, la connexion ni l'exportation Excel, qui sont décrits dans les documents 2 et 3.

## 4.2. Comment les ouvrir

| Méthode | Marche à suivre |
|---|---|
| Sans rien installer | Ouvrir `maquettes/index.html` dans un navigateur (double-clic sur le fichier) |
| Avec un petit serveur local | Se placer dans le dossier du projet, puis lancer `python3 -m http.server --directory maquettes 8000` et ouvrir `http://localhost:8000` |
| Sur un téléphone | Utiliser l'adresse du serveur local, ou l'aperçu mis à disposition pendant la revue |

Les pages fonctionnent sans connexion à Internet.

## 4.3. Les pages

| Page | Pour qui | Contenu |
|---|---|---|
| `index.html` | Tous | Choix du formulaire et accès à la maquette de l'espace directeur |
| `inscription-enseignant.html` | Enseignant | Formulaire en 6 étapes, puis confirmation |
| `inscription-directeur.html` | Directeur d'école | Formulaire en 7 étapes, puis confirmation et création de l'accès |
| `inscription-bureau-cs.html` | CCS et agents du bureau | Formulaire en 6 étapes, puis confirmation ; création de l'accès pour le CCS uniquement |
| `espace-directeur.html` | Directeur | Inscriptions à vérifier, confirmation, rejet avec motif, historique |

Dans l'application réelle, chacun des trois formulaires aura sa propre adresse, afin que la DDEMP puisse les diffuser séparément. La page d'accueil de la maquette ne sert qu'à naviguer entre les pages ; son maintien dans l'application reste à décider.

## 4.4. Le parcours de l'enseignant

| Étape | Contenu | Points importants |
|---|---|---|
| 1. Votre affectation | Circonscription, école, classe tenue | Trois listes qui s'enchaînent : les écoles proposées dépendent de la circonscription choisie, les classes dépendent de l'école choisie. Si une liste est vide, un message explique quoi faire |
| 2. Vos informations personnelles | Nom et prénoms, matricule, nom de l'époux, genre, date de naissance, téléphone, adresse électronique | Le matricule est obligatoire ; l'adresse électronique est facultative |
| 3. Votre situation professionnelle | Corps et grade, statut actuel, ancien statut, fonction | La classe tenue est rappelée en haut de l'étape |
| 4. Vos dates et anciennetés | Première prise de service, arrivée au poste, arrivée dans le département, départements servis, année du CAP | L'âge, les trois anciennetés et la date de retraite sont calculés et affichés dans un encadré |
| 5. Vos évaluations et observations | Notes 2022, 2023, 2024, observations | Étape facultative ; le format des notes reste à confirmer |
| 6. Vérification | Récapitulatif de toutes les réponses, case de confirmation | Chaque section porte un bouton « Modifier » qui ramène à l'étape concernée |
| Confirmation | Numéro de la fiche, école concernée, bouton « Imprimer ce récépissé » | La fiche est présentée comme « en attente de vérification par le directeur » |

## 4.5. Le parcours du directeur d'école

| Étape | Contenu | Points importants |
|---|---|---|
| 1. Votre établissement | Circonscription, puis école existante ou nouvelle école | Pour une nouvelle école : nom et type (maternelle ou primaire). Les écoles proposées appartiennent toujours à la circonscription choisie |
| 2. Les classes de votre école | Cases à cocher : CI, CP, CE1, CE2, CM1, CM2 pour une école primaire ; Maternelle 1 et Maternelle 2 pour une école maternelle | Aucune classe n'est cochée d'avance. Seules les classes cochées pourront être choisies par les enseignants |
| 3. Vos informations personnelles | Identique au formulaire enseignant | |
| 4. Votre situation professionnelle | Corps et grade, statuts, fonction, « Assurez-vous une classe ? » | La fonction « Directeur » est verrouillée. Si le directeur assure une classe, il choisit parmi les classes cochées à l'étape 2 |
| 5. Vos dates et anciennetés | Identique au formulaire enseignant | |
| 6. Vos évaluations et observations | Identique au formulaire enseignant | |
| 7. Vérification | Récapitulatif, case de confirmation | Le type d'établissement et la liste des classes ouvertes sont rappelés |
| Confirmation | Numéro de la fiche, puis création de l'accès personnel | L'accès est annoncé comme inactif tant que le CCS n'a pas confirmé la fiche |

## 4.6. Le parcours de l'agent du bureau de la Circonscription scolaire

| Étape | Contenu | Points importants |
|---|---|---|
| 1. Votre situation | « Êtes-vous le CCS ? », puis choix de la Circonscription scolaire | Le CCS choisit entre créer sa circonscription (première inscription) ou rejoindre une circonscription déjà enregistrée. Un agent du bureau choisit directement une circonscription existante |
| 2. Vos informations personnelles | Identique au formulaire enseignant | |
| 3. Votre situation professionnelle | Corps et grade, statuts, fonction, service occupé | La fonction du CCS est remplie et verrouillée ; le service occupé n'est pas demandé au CCS. Pour un agent du bureau, le service occupé est obligatoire |
| 4. Vos dates et anciennetés | Identique au formulaire enseignant | |
| 5. Vos évaluations et observations | Identique au formulaire enseignant | |
| 6. Vérification | Récapitulatif, case de confirmation | |
| Confirmation | Numéro de la fiche | Le CCS peut créer son accès personnel ; l'agent du bureau n'en a pas |

## 4.7. L'espace du directeur

La maquette montre la page principale de cet espace, centrée sur la vérification des inscriptions.

- **Compteurs** : inscriptions à vérifier, enseignants confirmés, inscriptions confirmées, inscriptions rejetées. Seul l'effectif confirmé compte dans les effectifs de l'école.
- **Inscriptions à vérifier** : une carte par enseignant, avec la fiche complète sous un bouton « Voir la fiche complète ».
- **Confirmer** : une fenêtre demande confirmation avant d'agir. Après confirmation, la carte affiche « Inscription confirmée » et les compteurs sont mis à jour.
- **Rejeter** : une fenêtre demande le motif, obligatoire. Le motif reste affiché sur la carte.
- **Décisions déjà prises** : un historique rappelle chaque décision, sa date et son motif.
- **Ce que vous ne pouvez pas faire** : un encadré rappelle qu'un directeur ne modifie pas une fiche et que son accès est limité à son école.

## 4.8. Les choix de présentation

| Exigence | Choix dans les maquettes |
|---|---|
| Lisibilité pour des utilisateurs de 40 ans et plus | Texte de 18 px, aides de 16 px, titres de 22 et 30 px, interligne 1,6, largeur maximale de 780 px |
| Commandes faciles à toucher | Champs de 54 px, boutons de 58 px, larges sur téléphone, sans défilement horizontal |
| Guidage | Une étape à la fois, progression affichée en haut (« Étape 2 sur 6 ») avec la liste des étapes, bouton « Continuer » et bouton « Retour » |
| Erreurs compréhensibles | Message en français sous le champ concerné, première erreur mise en évidence, aucune expression technique |
| Pas de perte de données | Brouillon enregistré automatiquement dans le navigateur, avec l'heure du dernier enregistrement ; bouton « Effacer mes réponses » protégé par une confirmation |
| Données calculées | Encadré « Informations calculées automatiquement », mention « Calculé » et date de référence |
| Vérification avant envoi | Récapitulatif par section avec bouton « Modifier », puis case de confirmation |
| Actions importantes | Fenêtre de confirmation pour confirmer ou rejeter une inscription ; motif obligatoire pour un rejet |
| Sobriété | Aucune animation, couleurs institutionnelles, contrastes élevés |

## 4.9. Ce que les maquettes ne montrent pas

- Les espaces du RH et du CCS : tableaux de bord, recherche, filtres, statistiques, exportation Excel.
- La connexion, la sécurité des liens publics et la protection des données.
- L'exportation Excel et sa mise en page pour l'impression.
- Le comportement avec de vraies données et un grand nombre d'enregistrements.

## 4.10. Ce qui a été vérifié

Les maquettes ont été contrôlées par des scripts (`tests/maquettes/`) :

| Contrôle | Nombre | Résultat |
|---|---|---|
| Structure des pages (libellés, champs, conditions, étapes) | 92 | Tous réussis |
| Parcours (navigation, validation, listes liées, calculs, récapitulatif, brouillon, création de compte, confirmation et rejet) | 128 | Tous réussis |

Ces contrôles portent sur le fonctionnement, pas sur l'apparence. Le rendu doit être vérifié à l'écran, sur ordinateur et sur téléphone.

## 4.11. Ce qu'il faut valider

1. La liste des champs de chaque formulaire et leur caractère obligatoire ou facultatif.
2. L'ordre des étapes et la façon de les nommer.
3. Le ton des messages : les explications sont-elles suffisantes, trop longues ou insuffisantes ?
4. La lisibilité et l'aisance d'utilisation sur un téléphone.
5. La page de l'espace directeur : les informations affichées sont-elles celles dont un directeur a besoin ?
