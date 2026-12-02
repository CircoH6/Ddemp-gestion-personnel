# 5. Points à valider

Ce document liste les décisions et les informations nécessaires avant de passer au développement. Chaque point indique la question posée, la proposition retenue par défaut et ce qui se passe si aucune réponse n'est donnée.

Les points A3 et A8 doivent être tranchés avant le démarrage de la phase 2. Les autres peuvent attendre, car une valeur par défaut est prévue.

## 5.1. Récapitulatif

| N° | Point | Décision demandée | Proposition par défaut | Bloque la phase 2 ? |
|---|---|---|---|---|
| A1 | Règle de retraite | Âges par catégorie et référence légale | Décidé : 60 ans (A), 58 ans (B), 55 ans (C et D), loi n° 2015-19 | Non |
| A2 | Catégorie administrative | Comment connaître la catégorie de chaque agent | Déduite du corps et grade | Non |
| A3 | Validation des fiches autres que les enseignants | Qui confirme, qui rejette | Directeur et agent du bureau : CCS ; CCS : RH | **Oui** |
| A4 | Listes de valeurs | Qui fournit les listes, et quand | Listes configurables par le RH, vides au départ | Non |
| A5 | Intitulés de l'export | Conserver ou corriger les deux coquilles du cahier | Décidé : conserver à l'identique (« Cbservation », « ECOLES MATERNENELLES ») | Non |
| A6 | Liens publics | Distribution, durée de vie | Liens permanents, désactivables par le RH | Non |
| A7 | Comptes et mots de passe | Un service de courriel est-il disponible ? | Mot de passe provisoire attribué par le RH | Non |
| A8 | Projet Supabase | Nouveau projet ou projet existant | Décidé : nouveau projet dédié (`ddemp-oueme`, région eu-west-1) | **Oui** |
| B1 à B11 | Précisions diverses | Voir la section 5.3 | Valeurs par défaut indiquées | Non |

## 5.2. Décisions à prendre

### A1. Règle de retraite

**Décision (validée le 02/12/2026).** Les âges d'admission à la retraite sont : 60 ans pour la catégorie A, 58 ans pour la catégorie B, 55 ans pour les catégories C et D. Le texte de référence est la loi n° 2015-19 du 02/04/2015 modifiant le code des pensions.

Ces valeurs sont inscrites dans la table `regles_retraite` du projet Supabase `ddemp-oueme` (référence `dzyaxpqfmymjkjmjshjm`, région eu-west-1).

Deux textes adoptés le 2 avril 2015 indiquent des âges différents (détail dans le document 1, § 1.6) :

| Texte | Catégorie A | Catégorie B | Catégories C et D |
|---|---|---|---|
| Loi n° 2015-19 modifiant le code des pensions (retenue) | 60 ans | 58 ans | 55 ans |
| Loi n° 2015-18 portant statut général de la fonction publique (âges rapportés par la presse) | 62 ans | 60 ans | 58 ans |

**Proposition initiale (non retenue).** Aucune règle n'est préremplie dans la base. Le RH saisit la règle confirmée : un âge par catégorie et la référence du texte. Tant qu'aucune règle n'est active, la colonne « retraite » reste vide et la fiche affiche « Non calculée ». Aucun seuil n'est inventé.

**Remarque.** Le départ anticipé, possible dès 55 ans sur demande, n'est pas calculé : la colonne « retraite » contient la date d'admission à la retraite à l'âge limite.

### A2. Catégorie administrative de l'agent

**Question.** Comment connaître la catégorie (A, B, C ou D) de chaque agent, alors que le cahier de contrôle ne comporte pas cette colonne ?

| Option | Conséquence |
|---|---|
| 1. La déduire du « corps et grade » grâce à un référentiel géré par le RH | Le cahier de contrôle reste inchangé. **Proposition** |
| 2. Ajouter un champ « Catégorie » dans les formulaires et une colonne dans l'export | Le cahier passe de 26 à 27 colonnes : sa structure est modifiée |
| 3. Ne pas calculer la date de retraite | La colonne « retraite » reste vide |

### A3. Circuit de validation des fiches autres que les enseignants

**Question.** Le cahier des charges définit la validation des enseignants par le directeur. Qui valide les autres fiches ?

**Proposition.**

| Fiche soumise | Validée par | Effet de la confirmation |
|---|---|---|
| Enseignant | Le directeur de l'école déclarée | La fiche entre dans les effectifs de l'école |
| Directeur d'école | Le CCS de la circonscription | La fiche entre dans les effectifs ; l'accès du directeur est activé |
| Agent du bureau | Le CCS de la circonscription | La fiche entre dans les effectifs du bureau |
| CCS | Le RH | La fiche entre dans les effectifs ; l'accès du CCS est activé |

Le rejet est possible à chaque niveau, avec un motif obligatoire. Un agent du bureau n'a pas de compte : il n'est pas informé du rejet par la plateforme et doit s'adresser au CCS.

### A4. Listes de valeurs

**Question.** Qui fournit les listes de valeurs, sous quelle forme et à quelle date ?

Champs concernés : corps et grade (avec la catégorie), statut actuel, ancien statut, fonctions du bureau, fonctions des écoles.

**Proposition.** Listes configurables par le RH dans l'application. Le développement démarre avec des listes vides ; les formulaires ne proposent que les valeurs enregistrées. Un import depuis un tableur peut être ajouté si la DDEMP le souhaite.

**À préciser.** Le « service occupé » reste-t-il un texte libre, ou devient-il une liste ?

### A5. Intitulés de l'export Excel

**Décision (validée le 02/12/2026).** Conserver les intitulés exacts du cahier de contrôle, coquilles comprises : « Cbservation » (colonne Z) et « ECOLES MATERNENELLES » (titre de la section 2). L'export est conforme au modèle de référence.

| Option | Effet |
|---|---|
| 1. Conserver les intitulés exacts du document de référence | L'export est conforme au modèle, coquilles comprises. **Décision retenue** |
| 2. Corriger les deux coquilles | L'export diffère du modèle sur deux intitulés |
| 3. Conserver les intitulés exacts dans l'export, corriger dans l'interface | L'interface affiche « Observation » et « Écoles maternelles » |

### A6. Les trois liens publics

**Proposition.** Trois adresses distinctes, chacune avec son jeton de sécurité. Le RH peut désactiver un lien ou en générer un nouveau (l'ancien devient inutilisable). Un même lien peut être utilisé par plusieurs agents.

**À préciser.**

- Qui distribue les liens : la DDEMP, les CCS, les directeurs ?
- Faut-il une date d'expiration, par exemple à la fin d'une campagne d'inscription ?

### A7. Comptes et mots de passe

**Proposition.** Le CCS et le directeur créent leur accès à la fin de leur inscription (adresse électronique et mot de passe). L'accès est activé par la personne qui valide la fiche. En cas d'oubli du mot de passe, le RH attribue un mot de passe provisoire.

**À préciser.** La DDEMP dispose-t-elle d'un service d'envoi de courriels ? Si oui, la réinitialisation par courriel pourrait être ajoutée plus tard.

### A8. Projet Supabase

**Décision (validée le 02/12/2026).** Créer un nouveau projet dédié, nommé `ddemp-oueme` (référence `dzyaxpqfmymjkjmjshjm`, région eu-west-1, organisation CircoH6's Org). Le schéma a été appliqué en 5 migrations et la table `regles_retraite` a été peuplée avec les valeurs retenues (A=60, B=58, C=55, D=55, loi n° 2015-19).

Deux projets existaient dans l'organisation et étaient inactifs : `captein_DB` et `Loka`. Ils ne sont pas réutilisés.

| Option | Remarque |
|---|---|
| 1. Créer un nouveau projet dédié | Base propre, sans mélange avec d'autres applications. **Décision retenue** |
| 2. Réutiliser `captein_DB` | Non retenu |
| 3. Réutiliser `Loka` | Non retenu |

La création d'un projet peut avoir des incidences sur l'offre souscrite : ce point a été vérifié avant la création.

## 5.3. Points à préciser

Ces points n'empêchent pas de démarrer. Les valeurs par défaut sont indiquées pour chacun.

| N° | Point | Question | Proposition par défaut |
|---|---|---|---|
| B1 | Format des notes d'évaluation | Note sur 20, sur 10, pourcentage ou mention ? | Texte libre, tant que le format n'est pas précisé |
| B2 | Années d'évaluation | Le cahier prévoit 2022, 2023 et 2024. Faut-il ajouter 2025 dès maintenant ? | Liste configurable par le RH, initialisée avec 2022, 2023 et 2024 |
| B3 | Définition des trois anciennetés | Les interruptions de service doivent-elles être déduites ? | Durée entre la date du jour et, respectivement, la première prise de service, l'arrivée dans le département, l'arrivée au poste |
| B4 | « Nombre de classes autorisées » | Nombre de classes ouvertes, ou nombre fixé par l'administration ? | Nombre de classes ouvertes déclarées par les directeurs, pour le périmètre exporté |
| B5 | Numérotation du « CAHIER DE CONTRÔLE N° » | Quelle règle de numérotation ? | Numéro séquentiel par année scolaire et par périmètre |
| B6 | Colonne « Contacts » | Un seul champ, ou téléphone et adresse électronique séparés ? | Regroupés dans une seule colonne à l'export, séparés dans l'interface |
| B7 | Un agent, une seule école | Un enseignant peut-il travailler dans deux écoles ? | Une seule école par agent. Si le cas existe, la règle à appliquer reste à définir |
| B8 | Changement d'école d'un directeur | Quelle procédure en cas de mutation ? | Le RH supprime la fiche avec un motif ; le directeur s'inscrit à nouveau dans sa nouvelle école |
| B9 | Conservation des données | Combien de temps conserver les fiches supprimées et l'historique ? | Conservation sans limite de durée, à confirmer avec le responsable du traitement des données |
| B10 | Coordonnées personnelles | Qui peut voir le téléphone et l'adresse électronique ? | Le directeur pour son école, le CCS pour sa circonscription, le RH pour tout le département |
| B11 | Fichier du cahier dans le dépôt | Faut-il versionner `google_drive/Taleau modèl chier contrôl.xlsx` ? | Non versionné pour l'instant ; il reste disponible sur Google Drive |

## 5.4. Ce qui se passe sans réponse

| Point | Comportement par défaut |
|---|---|
| A1 | Décidé : 60 ans (A), 58 ans (B), 55 ans (C et D), loi n° 2015-19 |
| A2 | La catégorie est déduite du corps et grade |
| A3 | Le circuit proposé est appliqué |
| A4 | Les listes sont vides ; le RH les remplit |
| A5 | Décidé : conserver à l'identique (« Cbservation », « ECOLES MATERNENELLES ») |
| A6 | Les liens sont permanents et désactivables |
| A7 | Le RH attribue un mot de passe provisoire |
| A8 | Décidé : nouveau projet dédié `ddemp-oueme` |
| B1 | Les notes sont saisies en texte libre |
| B2 | Les années 2022, 2023 et 2024 sont proposées |
| B3 | Les anciennetés sont calculées à la date du jour |
| B4 | Le nombre de classes ouvertes est affiché |
| B5 | Numéro séquentiel par année et périmètre |
| B6 | Les contacts sont regroupés dans l'export |
| B7 | Un agent est rattaché à une seule école |
| B8 | Suppression par le RH, puis nouvelle inscription |
| B9 | L'historique est conservé sans limite de durée |
| B10 | La visibilité suit le périmètre de chaque rôle |
| B11 | Le fichier n'est pas versionné |
