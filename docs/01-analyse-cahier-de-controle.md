# 1. Analyse du cahier de contrôle

## 1.1. Document analysé

| Élément | Valeur |
|---|---|
| Fichier | `Taleau modèl chier contrôl.xlsx` |
| Origine | Google Drive de la DDEMP (dernière modification : 24 novembre 2026) |
| Feuilles | Une seule : « Modèl chier contrôl » |
| Impression | A4, orientation paysage, pied de page « Page &P » |
| Contenu | Modèle **vierge** : aucun agent, aucune formule, aucune liste déroulante |

Le fichier fixe la structure du cahier de contrôle (intitulés, ordre des colonnes, organisation des sections). Il ne contient pas de données réelles : l'analyse porte donc sur la structure, pas sur des valeurs.

## 1.2. Organisation de la feuille

| Lignes | Contenu |
|---|---|
| 1 à 4 | En-tête officiel (image) : Ministère des Enseignements Maternel et Primaire — République du Bénin ; 01 BP 10 Porto-Novo ; Tél. / Fax +229 20 21 52 22 ; E-mail mempmatprim@gmail.com |
| 5 | `CS : …` (B5) — `DDEMP : OUEME` (J5) — `CAHIER DE CONTRÔLE N° …` (S5) |
| 7 | `Nombre de classes autorisées : …` (B7) — `Année scolaire : 2026-2027` (S7) |
| 9 | Titre : `CAHIER DE CONTRÔLE DU PERSONNEL` |
| 11 | Ligne masquée, vide |
| 12 et 13 | En-têtes des colonnes (deux niveaux) |
| 14 | Titre de section : `PERSONNEL DU BUREAU DE LA CIRCONSCRIPTION SCOLAIRE` |
| 15 à 20 | 6 lignes vides (section 1) |
| 21 | Titre de section : `PERSONNEL DES ECOLES MATERNENELLES` |
| 22 à 39 | 18 lignes vides (section 2) |
| 40 | Titre de section : `PERSONNEL DES ECOLES PRIMAIRES` |
| 41 à 57 | 17 lignes vides (section 3) |
| Sous le tableau | Mentions : `Fait à ……………………` et `Signature, Nom et prénoms du CCS` |

Le nombre de lignes par section (6, 18, 17) est une contrainte de mise en page du modèle, pas une limite de capacité.

## 1.3. Les 26 colonnes du cahier

Les trois sections utilisent exactement les mêmes colonnes, de A à Z, dans cet ordre.

| Col. | En-tête niveau 1 (ligne 12) | En-tête niveau 2 (ligne 13) | Intitulé retenu |
|---|---|---|---|
| A | N° d'ordre | — | N° d'ordre |
| B | Nom & Prénoms | — | Nom et prénoms |
| C | N°Mle | — | Numéro de matricule |
| D | Nom de l'époux | — | Nom de l'époux |
| E | Genre | — | Genre |
| F | Corps et Grade | — | Corps et grade |
| G | Statut | Actuel | Statut actuel |
| H | (Statut) | Ancien | Ancien statut |
| I | Fonction | — | Fonction |
| J | Cours tenu/service | — | Cours tenu / service occupé |
| K | Ancienneté | Générale | Ancienneté générale |
| L | (Ancienneté) | Département | Ancienneté dans le département |
| M | (Ancienneté) | Poste | Ancienneté au poste |
| N | Age | — | Âge |
| O | Date de | naissance | Date de naissance |
| P | (Date de) | première prise de service | Date de première prise de service |
| Q | (Date de) | arrivée au poste | Date d'arrivée au poste |
| R | (Date de) | arrivée Département | Date d'arrivée dans le département |
| S | (Date de) | retraite | Date de retraite |
| T | Départements servis | — | Départements servis |
| U | Année d'obtention du CAP | — | Année d'obtention du CAP |
| V | Note Evaluation 2022 | — | Note d'évaluation 2022 |
| W | Note Evaluation 2023 | — | Note d'évaluation 2023 |
| X | Note Evaluation 2024 | — | Note d'évaluation 2024 |
| Y | Contacts | — | Contacts |
| Z | Cbservation | — | Observation |

Deux coquilles figurent dans le modèle : « Cbservation » (colonne Z) et « ECOLES MATERNENELLES » (section 2). Par défaut, l'export reprend les intitulés exacts du document de référence ; leur correction est possible sur simple demande.

## 1.4. Ce que le modèle ne précise pas

Le modèle est entièrement libre : aucune liste déroulante, aucun format imposé pour le texte. Les points suivants ne sont donc pas définis par le document et doivent être confirmés par la DDEMP :

1. **Les valeurs possibles** de « Corps et Grade », « Statut actuel », « Statut ancien », « Fonction » et « Service occupé ». Le cahier des charges demande un filtrage par statut et par fonction : ces champs doivent devenir des listes contrôlées.
2. **La forme des notes d'évaluation** (nombre sur 20, sur 10, pourcentage ou mention).
3. **Les années d'évaluation** : le modèle prévoit 2022, 2023 et 2024 pour l'année scolaire 2026-2027. Faut-il des colonnes fixes ou une liste d'années configurable ?
4. **La règle de la date de retraite** (voir § 1.6).
5. **La définition exacte des trois anciennetés** et leur mode de calcul.
6. **La signification de « Nombre de classes autorisées »** : s'agit-il du nombre de classes ouvertes déclaré par le directeur, ou d'un nombre fixé par l'administration ?
7. **La numérotation du « CAHIER DE CONTRÔLE N° »**.
8. **Le contenu de la colonne « Contacts »** : un seul champ dans le cahier, alors que le cahier des charges distingue téléphone et adresse électronique.

Ces points sont repris et complétés dans le document 5 (points à valider), qui indique pour chacun la proposition retenue par défaut.

## 1.5. Correspondance entre les colonnes et les champs de la plateforme

| Col. | Champ dans la plateforme | Saisie ou calcul | Remarque |
|---|---|---|---|
| A | N° d'ordre | Calculé | Numérotation automatique à l'export, par section |
| B | Nom et prénoms | Saisie obligatoire | |
| C | Numéro de matricule | Saisie obligatoire | Unique ; contrôle des doublons |
| D | Nom de l'époux | Saisie facultative | |
| E | Genre | Saisie obligatoire | Masculin / Féminin |
| F | Corps et grade | Saisie obligatoire | Liste contrôlée à fournir |
| G | Statut actuel | Saisie obligatoire | Liste contrôlée à fournir |
| H | Ancien statut | Saisie facultative | Liste contrôlée à fournir |
| I | Fonction | Saisie obligatoire | Liste contrôlée à fournir |
| J | Service occupé (bureau) / Classe tenue (écoles) | Saisie obligatoire | Une seule colonne dans le cahier pour deux usages |
| K | Ancienneté générale | Calculé (proposé) | À partir de la date de première prise de service |
| L | Ancienneté dans le département | Calculé (proposé) | À partir de la date d'arrivée dans le département |
| M | Ancienneté au poste | Calculé (proposé) | À partir de la date d'arrivée au poste |
| N | Âge | Calculé | À partir de la date de naissance |
| O | Date de naissance | Saisie obligatoire | |
| P | Date de première prise de service | Saisie obligatoire | |
| Q | Date d'arrivée au poste | Saisie obligatoire | |
| R | Date d'arrivée dans le département | Saisie obligatoire | |
| S | Date de retraite | Calculé | Selon la règle officielle, à confirmer (§ 1.6) |
| T | Départements servis | Saisie facultative | |
| U | Année d'obtention du CAP | Saisie facultative | |
| V à X | Notes d'évaluation | Saisie facultative | Années du cahier : 2022, 2023, 2024 |
| Y | Téléphone + adresse électronique | Saisie | Téléphone obligatoire, adresse électronique facultative ; regroupés dans une seule colonne à l'export |
| Z | Observations | Saisie facultative | |

Les champs du cahier des charges et ceux du cahier de contrôle coïncident : aucune colonne du cahier n'est absente de la plateforme, et aucun champ supplémentaire n'est nécessaire, à l'exception éventuelle de la catégorie administrative (voir § 1.6).

## 1.6. La date de retraite : une règle qui dépend d'une donnée absente du cahier

Le cahier des charges interdit d'inventer un seuil ou une formule. La règle applicable au Bénin n'est pas un âge unique : elle dépend de la **catégorie administrative** de l'agent.

Deux textes adoptés le même jour indiquent des âges différents :

| Texte | Catégorie A | Catégorie B | Catégories C et D | Départ anticipé |
|---|---|---|---|---|
| **Loi n° 2015-19 du 02 avril 2015** modifiant le code des pensions (article 3 nouveau-1) | 60 ans | 58 ans | 55 ans | Possible dès 55 ans, sur demande ; pénalité de 2 % par année d'anticipation, 10 % au maximum |
| **Loi n° 2015-18 du 02 avril 2015** portant statut général de la fonction publique | 62 ans | 60 ans | 58 ans | Possible dès 55 ans, sur demande |

Sources : [texte de la loi n° 2015-19](https://natlex.ilo.org/dyn/natlex2/natlex2/files/download/99943/BEN-99943.pdf) ; [compte rendu de l'adoption de la loi n° 2015-18](https://lanation.bj/actualites/fonction-publiqueles-nouvelles-conditions-dadmission-a-la-retraite).

Les âges de la deuxième ligne proviennent d'un compte rendu de presse : je n'ai pas pu consulter le texte officiel de la loi n° 2015-18 pour les vérifier. Les deux textes emploient des termes différents (« droit à la pension normale » et « âge d'admission à la retraite ») : je ne peux pas déterminer lequel s'applique aux agents de la DDEMP. **La règle doit être confirmée par la DDEMP** ; tant qu'elle ne l'est pas, aucune date de retraite n'est calculée.

Or le cahier de contrôle ne comporte pas de colonne « catégorie ». Trois solutions sont possibles :

1. **Déduire la catégorie du « Corps et grade »** grâce à un référentiel géré par le RH (un corps/grade → une catégorie). Le cahier reste inchangé. C'est l'option proposée.
2. **Ajouter un champ « Catégorie (A, B, C, D) »** aux formulaires et à l'export. C'est une modification de la structure du cahier, justifiée par le calcul, mais qui doit être validée.
3. **Ne pas calculer la date de retraite** dans la première version et laisser la colonne vide.

Dans tous les cas, la règle (âge par catégorie et référence légale) sera enregistrée comme un paramètre modifiable, et la fiche affichera la règle utilisée pour que le calcul soit vérifiable. Aucune valeur n'est préremplie dans le schéma proposé : le RH saisit la règle confirmée par la DDEMP.

## 1.7. Les trois sections et les catégories de personnel

| Section du cahier | Catégorie | Rattachement |
|---|---|---|
| 1 | Personnel du bureau de la Circonscription scolaire | Une circonscription scolaire |
| 2 | Personnel des écoles maternelles | Une circonscription + une école maternelle |
| 3 | Personnel des écoles primaires | Une circonscription + une école primaire |

La catégorie est déterminée par le rattachement, pas par la fonction : un directeur d'école primaire appartient à la section 3. La fonction (directeur, enseignant, CCS, agent du bureau) est une information distincte, et les droits d'accès à la plateforme en sont une troisième, indépendante des deux autres.
