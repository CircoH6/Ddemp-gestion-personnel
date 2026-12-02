/* Vérification des maquettes avec jsdom : navigation, validation,
   listes liées, conditions, récapitulatif, confirmation, espace directeur. */
const fs = require('fs');
const path = require('path');
const { JSDOM, VirtualConsole } = require('jsdom');

const DOSSIER = process.argv[2] || path.join(__dirname, '..', '..', 'maquettes');
let reussis = 0;
let echoues = 0;

function verifier(nom, condition, detail) {
  if (condition) {
    reussis++;
  } else {
    echoues++;
    console.log('ÉCHEC : ' + nom + (detail ? ' — ' + detail : ''));
  }
}

function charger(fichier) {
  const html = fs.readFileSync(path.join(DOSSIER, fichier), 'utf8');
  const vc = new VirtualConsole();
  vc.on('jsdomError', (e) => console.log('Erreur JS (' + fichier + ') : ' + e.message));
  const dom = new JSDOM(html, {
    url: 'http://localhost/maquettes/' + fichier,
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    virtualConsole: vc,
  });
  dom.window.scrollTo = function () {};
  // Le script commun est évalué directement (pas de serveur HTTP dans le test).
  dom.window.eval(fs.readFileSync(path.join(DOSSIER, 'mockups.js'), 'utf8'));
  return dom;
}

function attendre(dom, ms) {
  return new Promise((resolve) => dom.window.setTimeout(resolve, ms || 0));
}

function cliquer(dom, selecteur) {
  const el = dom.window.document.querySelector(selecteur);
  if (!el) throw new Error('Élément introuvable : ' + selecteur);
  el.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
}

function definir(dom, selecteur, valeur) {
  const el = dom.window.document.querySelector(selecteur);
  if (!el) throw new Error('Élément introuvable : ' + selecteur);
  el.value = valeur;
  el.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
}

function cocher(dom, selecteur) {
  const el = dom.window.document.querySelector(selecteur);
  if (!el) throw new Error('Élément introuvable : ' + selecteur);
  el.checked = true;
  el.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
}

function etapeVisible(dom) {
  const etapes = Array.from(dom.window.document.querySelectorAll('.etape'));
  return etapes.findIndex((e) => !e.hidden);
}

function remplirIdentite(dom, suffixe) {
  definir(dom, '[name="nom_prenoms"]', 'TEST Nom' + suffixe);
  definir(dom, '[name="matricule"]', '12 3456');
  definir(dom, '[name="date_naissance"]', '1985-03-15');
  definir(dom, '[name="telephone"]', '01 23 45 67 89');
  cocher(dom, '[name="genre"][value="M"]');
}

function remplirDates(dom) {
  definir(dom, '[name="date_premiere_prise_service"]', '2010-10-01');
  definir(dom, '[name="date_arrivee_poste"]', '2024-09-01');
  definir(dom, '[name="date_arrivee_departement"]', '2018-09-01');
}

async function testerEnseignant() {
  const dom = charger('inscription-enseignant.html');
  await attendre(dom);
  const d = dom.window.document;

  verifier('enseignant — étape initiale', etapeVisible(dom) === 0);
  verifier('enseignant — 6 étapes de navigation', d.querySelectorAll('.progression-liste li').length === 6);
  verifier('enseignant — classes du directeur désactivées au départ', d.querySelector('[name="classe_id"]').disabled);

  // Validation : une étape incomplète bloque
  cliquer(dom, '[data-continuer]');
  verifier('enseignant — étape 1 bloquée sans choix', etapeVisible(dom) === 0);
  verifier('enseignant — message d\'erreur affiché', !d.querySelector('[name="circonscription_id"]').closest('.champ').querySelector('.erreur').hidden);

  // Listes liées
  const ecoles = d.querySelector('[name="ecole_id"]');
  verifier('enseignant — écoles désactivées avant la circonscription', ecoles.disabled);
  definir(dom, '[name="circonscription_id"]', 'c1');
  verifier('enseignant — écoles de la circo c1', ecoles.options.length === 4, 'options=' + ecoles.options.length);

  definir(dom, '[name="circonscription_id"]', 'c3');
  verifier('enseignant — message « aucune école » pour c3', !d.querySelector('[data-message-vide="ecoles"]').hidden);
  verifier('enseignant — select école désactivé pour c3', ecoles.disabled);

  definir(dom, '[name="circonscription_id"]', 'c2');
  definir(dom, '[name="ecole_id"]', 'e5');
  const classes = d.querySelector('[name="classe_id"]');
  verifier('enseignant — classes de l\'école e5 (maternelle)', classes.options.length === 2 && classes.options[1].value === 'Maternelle 1');

  definir(dom, '[name="circonscription_id"]', 'c1');
  definir(dom, '[name="ecole_id"]', 'e1');
  verifier('enseignant — 6 classes pour e1', classes.options.length === 7);

  // École hors circonscription : le select repart à vide
  definir(dom, '[name="ecole_id"]', 'e4');
  verifier('enseignant — école e4 (autre circo) impossible', d.querySelector('[name="ecole_id"]').value === '');

  definir(dom, '[name="ecole_id"]', 'e2');
  verifier('enseignant — classes de e2 (5 classes)', classes.options.length === 6);
  definir(dom, '[name="classe_id"]', 'CE1');
  cliquer(dom, '[data-continuer]');
  verifier('enseignant — passage à l\'étape 2', etapeVisible(dom) === 1);

  // Erreur de format
  definir(dom, '[name="email"]', 'pas-un-email');
  cliquer(dom, '[data-continuer]');
  verifier('enseignant — email invalide refusé', etapeVisible(dom) === 1);

  remplirIdentite(dom, '1');
  definir(dom, '[name="email"]', 'test@exemple.bj');
  cliquer(dom, '[data-continuer]');
  verifier('enseignant — passage à l\'étape 3', etapeVisible(dom) === 2);

  definir(dom, '[name="corps_grade"]', 'Instituteur');
  definir(dom, '[name="statut_actuel"]', 'Permanent');
  definir(dom, '[name="fonction"]', 'Enseignant');
  cliquer(dom, '[data-continuer]');
  verifier('enseignant — passage à l\'étape 4', etapeVisible(dom) === 3);

  // Dates incohérentes
  definir(dom, '[name="date_premiere_prise_service"]', '1980-01-01');
  cliquer(dom, '[data-continuer]');
  verifier('enseignant — première prise de service avant la naissance refusée', etapeVisible(dom) === 3);

  remplirDates(dom);
  verifier('enseignant — âge calculé', d.querySelector('[data-calcul="age"]').textContent === '41 ans', d.querySelector('[data-calcul="age"]').textContent);
  verifier('enseignant — ancienneté générale calculée', d.querySelector('[data-calcul="anciennete_generale"]').textContent === '16 ans 2 mois', d.querySelector('[data-calcul="anciennete_generale"]').textContent);
  verifier('enseignant — retraite (exemple catégorie B)', d.querySelector('[data-calcul="date_retraite"]').textContent.indexOf('15/03/2043') === 0, d.querySelector('[data-calcul="date_retraite"]').textContent);

  cliquer(dom, '[data-continuer]');
  verifier('enseignant — passage à l\'étape 5', etapeVisible(dom) === 4);
  cliquer(dom, '[data-continuer]');
  verifier('enseignant — passage à la vérification', etapeVisible(dom) === 5);

  // Récapitulatif
  const recap = (nom) => d.querySelector('[data-recap="' + nom + '"]').textContent;
  verifier('enseignant — récapitulatif école', recap('ecole_id') === 'École primaire Exemple B', recap('ecole_id'));
  verifier('enseignant — récapitulatif classe', recap('classe_id') === 'CE1', recap('classe_id'));
  verifier('enseignant — récapitulatif date', recap('date_naissance') === '15/03/1985', recap('date_naissance'));
  verifier('enseignant — récapitulatif genre', recap('genre') === 'Masculin', recap('genre'));
  verifier('enseignant — récapitulatif champ vide', recap('nom_epoux') === 'Non renseigné', recap('nom_epoux'));

  // Confirmation obligatoire
  cliquer(dom, '[data-envoyer]');
  verifier('enseignant — envoi bloqué sans confirmation', etapeVisible(dom) === 5);
  cocher(dom, '[name="declaration"]');
  cliquer(dom, '[data-envoyer]');
  verifier('enseignant — confirmation affichée', etapeVisible(dom) === 6);
  verifier('enseignant — progression masquée', d.querySelector('.progression').hidden);
  verifier('enseignant — référence renseignée', /^DDEMP-2026-\d{6}$/.test(d.querySelector('[data-reference]').textContent));
  verifier('enseignant — école rappelée', d.querySelector('[data-confirmation-champ="ecole_id"]').textContent === 'École primaire Exemple B');
  verifier('enseignant — brouillon effacé', dom.window.localStorage.getItem('ddemp-maquette-enseignant') === null);

  // Retour à une étape puis retour au récapitulatif
  dom.window.close();
}

async function testerBrouillon() {
  const dom = charger('inscription-enseignant.html');
  await attendre(dom);
  const d = dom.window.document;
  definir(dom, '[name="circonscription_id"]', 'c1');
  definir(dom, '[name="nom_prenoms"]', 'TEST Brouillon');
  await attendre(dom, 600);
  const brut = dom.window.localStorage.getItem('ddemp-maquette-enseignant');
  verifier('brouillon — enregistré', !!brut);

  // Rechargement simulé : le formulaire est remplacé par une copie vierge,
  // puis le script est réévalué comme au chargement de la page.
  const ancien = d.querySelector('[data-formulaire]');
  const copie = ancien.cloneNode(true);
  ancien.parentNode.replaceChild(copie, ancien);
  d.querySelector('[data-brouillon]').textContent = '';
  dom.window.eval(fs.readFileSync(path.join(DOSSIER, 'mockups.js'), 'utf8'));

  const d2 = dom.window.document;
  verifier('brouillon — nom rétabli', d2.querySelector('[name="nom_prenoms"]').value === 'TEST Brouillon', d2.querySelector('[name="nom_prenoms"]').value);
  verifier('brouillon — circo rétablie', d2.querySelector('[name="circonscription_id"]').value === 'c1');
  verifier('brouillon — message de rétablissement', d2.querySelector('[data-brouillon]').textContent.indexOf('rétablies') !== -1);

  // « Effacer mes réponses »
  dom.window.confirm = () => true;
  cliquer(dom, '[data-effacer-brouillon]');
  verifier('brouillon — effacé', dom.window.localStorage.getItem('ddemp-maquette-enseignant') === null);
  verifier('brouillon — champs vidés', d2.querySelector('[name="nom_prenoms"]').value === '');
  dom.window.close();
}

async function testerDirecteur() {
  const dom = charger('inscription-directeur.html');
  await attendre(dom);
  const d = dom.window.document;

  verifier('directeur — 7 étapes', d.querySelectorAll('.progression-liste li').length === 7);
  verifier('directeur — création d\'école masquée au départ', d.querySelector('[name="nom_ecole"]').closest('[data-afficher-si]').hidden);
  verifier('directeur — école existante masquée au départ', d.querySelector('[name="ecole_id"]').closest('[data-afficher-si]').hidden);

  definir(dom, '[name="circonscription_id"]', 'c1');
  cocher(dom, '[name="ecole_existante"][value="non"]');
  verifier('directeur — champs de création visibles', !d.querySelector('[name="nom_ecole"]').closest('[data-afficher-si]').hidden);
  verifier('directeur — classes standard pas encore affichées', /type de votre école/.test(d.querySelector('[data-source="classes-standard"]').textContent));

  cocher(dom, '[name="type_etablissement"][value="primaire"]');
  const cases = d.querySelectorAll('[data-source="classes-standard"] input');
  verifier('directeur — 6 classes primaires proposées', cases.length === 6);
  cocher(dom, '[name="type_etablissement"][value="maternelle"]');
  verifier('directeur — 2 classes maternelles proposées', d.querySelectorAll('[data-source="classes-standard"] input').length === 2);

  // École existante : les classes du directeur sont précochées
  cocher(dom, '[name="ecole_existante"][value="oui"]');
  definir(dom, '[name="ecole_id"]', 'e1');
  const cochees = Array.from(d.querySelectorAll('[data-source="classes-standard"] input:checked')).map((i) => i.value);
  verifier('directeur — classes de e1 précochées', cochees.length === 6);

  // École e5 : Maternelle 1 seulement
  definir(dom, '[name="circonscription_id"]', 'c2');
  definir(dom, '[name="ecole_id"]', 'e5');
  const cochees5 = Array.from(d.querySelectorAll('[data-source="classes-standard"] input:checked')).map((i) => i.value);
  verifier('directeur — classes de e5 précochées', cochees5.length === 1 && cochees5[0] === 'Maternelle 1', cochees5.join(','));

  // Aucune classe cochée : blocage à l'étape 2
  d.querySelectorAll('[data-source="classes-standard"] input').forEach((i) => { i.checked = false; });
  cliquer(dom, '[data-continuer]');
  verifier('directeur — étape 1 valide avec une école existante', etapeVisible(dom) === 1);
  verifier('directeur — message « aucune école » masqué', d.querySelector('[data-message-vide="ecoles"]').hidden);

  cliquer(dom, '[data-continuer]');
  verifier('directeur — étape 2 bloquée sans classe', etapeVisible(dom) === 1);

  d.querySelector('[data-source="classes-standard"] input[value="Maternelle 1"]').checked = true;
  cliquer(dom, '[data-continuer]');
  verifier('directeur — passage à l\'étape 3', etapeVisible(dom) === 2);

  remplirIdentite(dom, '2');
  cliquer(dom, '[data-continuer]');
  verifier('directeur — passage à l\'étape 4', etapeVisible(dom) === 3);

  verifier('directeur — fonction verrouillée', d.querySelector('[name="fonction"]').disabled && d.querySelector('[name="fonction"]').value === 'Directeur');
  verifier('directeur — classe tenue masquée si déchargé', d.querySelector('[name="classe_tenue"]').closest('[data-afficher-si]').hidden);
  cocher(dom, '[name="assure_cours"][value="oui"]');
  const tenues = d.querySelector('[name="classe_tenue"]');
  verifier('directeur — classe tenue propose les classes cochées', tenues.options.length === 2 && tenues.options[1].value === 'Maternelle 1', 'options=' + tenues.options.length);

  definir(dom, '[name="corps_grade"]', 'Instituteur');
  definir(dom, '[name="statut_actuel"]', 'Permanent');
  definir(dom, '[name="classe_tenue"]', 'Maternelle 1');
  cliquer(dom, '[data-continuer]');
  verifier('directeur — passage à l\'étape 5', etapeVisible(dom) === 4);

  remplirDates(dom);
  cliquer(dom, '[data-continuer]');
  verifier('directeur — passage à l\'étape 6', etapeVisible(dom) === 5);
  cliquer(dom, '[data-continuer]');
  verifier('directeur — passage à la vérification', etapeVisible(dom) === 6);

  const recap = (nom) => d.querySelector('[data-recap="' + nom + '"]').textContent;
  verifier('directeur — récapitulatif type d\'école', d.querySelector('[data-type-ecole]').textContent === 'École maternelle', d.querySelector('[data-type-ecole]').textContent);
  verifier('directeur — récapitulatif classes', recap('classes') === 'Maternelle 1', recap('classes'));
  verifier('directeur — récapitulatif assure_cours', recap('assure_cours') === 'Oui, j\'assure une classe', recap('assure_cours'));
  verifier('directeur — récapitulatif classe tenue', recap('classe_tenue') === 'Maternelle 1', recap('classe_tenue'));
  verifier('directeur — nom d\'école masqué (école existante)', d.querySelector('[data-recap="nom_ecole"]').closest('div').hidden);

  cocher(dom, '[name="declaration"]');
  cliquer(dom, '[data-envoyer]');
  verifier('directeur — confirmation affichée', etapeVisible(dom) === 7);

  // Création du compte
  cliquer(dom, '[data-creer-compte]');
  verifier('directeur — compte : email invalide refusé', !d.querySelector('[data-formulaire-compte]').hidden);
  definir(dom, '[name="email_compte"]', 'directeur@exemple.bj');
  definir(dom, '[name="mot_de_passe"]', 'court');
  cliquer(dom, '[data-creer-compte]');
  verifier('directeur — compte : mot de passe trop court refusé', !d.querySelector('[data-formulaire-compte]').hidden);
  definir(dom, '[name="mot_de_passe"]', 'motdepasse1');
  definir(dom, '[name="mot_de_passe_confirmation"]', 'different');
  cliquer(dom, '[data-creer-compte]');
  verifier('directeur — compte : confirmation différente refusée', !d.querySelector('[data-formulaire-compte]').hidden);
  definir(dom, '[name="mot_de_passe_confirmation"]', 'motdepasse1');
  cliquer(dom, '[data-creer-compte]');
  verifier('directeur — compte créé', d.querySelector('[data-formulaire-compte]').hidden && !d.querySelector('[data-message-compte]').hidden);
  verifier('directeur — email du compte repris de la fiche', d.querySelector('[name="email_compte"]').value === 'directeur@exemple.bj');

  dom.window.close();
}

async function testerDirecteurNouvelleEcole() {
  const dom = charger('inscription-directeur.html');
  await attendre(dom);
  const d = dom.window.document;

  definir(dom, '[name="circonscription_id"]', 'c1');
  cocher(dom, '[name="ecole_existante"][value="non"]');
  cocher(dom, '[name="type_etablissement"][value="primaire"]');
  cliquer(dom, '[data-continuer]');
  verifier('directeur — nouvelle école bloquée sans nom', etapeVisible(dom) === 0);
  verifier('directeur — erreur sur le nom de l\'école', !d.querySelector('[name="nom_ecole"]').closest('.champ').querySelector('.erreur').hidden);

  definir(dom, '[name="nom_ecole"]', 'École primaire Exemple F');
  cliquer(dom, '[data-continuer]');
  verifier('directeur — nouvelle école : étape 2', etapeVisible(dom) === 1);
  verifier('directeur — aucune classe cochée par défaut', d.querySelectorAll('[data-source="classes-standard"] input:checked').length === 0);

  // Seules les classes cochées sont proposées
  cocher(dom, '[data-source="classes-standard"] input[value="CI"]');
  cocher(dom, '[data-source="classes-standard"] input[value="CM2"]');
  cliquer(dom, '[data-continuer]');
  remplirIdentite(dom, '5');
  cliquer(dom, '[data-continuer]');
  verifier('directeur — nouvelle école : étape 4', etapeVisible(dom) === 3);
  cocher(dom, '[name="assure_cours"][value="oui"]');
  const tenues = d.querySelector('[name="classe_tenue"]');
  verifier('directeur — seules les classes cochées sont proposées', tenues.options.length === 3 && tenues.options[2].value === 'CM2', 'options=' + tenues.options.length);
  definir(dom, '[name="corps_grade"]', 'Instituteur');
  definir(dom, '[name="statut_actuel"]', 'Permanent');
  definir(dom, '[name="classe_tenue"]', 'CM2');
  cliquer(dom, '[data-continuer]');
  remplirDates(dom);
  cliquer(dom, '[data-continuer]');
  cliquer(dom, '[data-continuer]');
  verifier('directeur — nouvelle école : vérification', etapeVisible(dom) === 6);
  verifier('directeur — récapitulatif nom d\'école', d.querySelector('[data-recap="nom_ecole"]').textContent === 'École primaire Exemple F');
  verifier('directeur — récapitulatif type', d.querySelector('[data-type-ecole]').textContent === 'École primaire');
  verifier('directeur — récapitulatif classes', d.querySelector('[data-recap="classes"]').textContent === 'CI, CM2', d.querySelector('[data-recap="classes"]').textContent);
  verifier('directeur — école existante masquée dans le récapitulatif', d.querySelector('[data-recap="ecole_id"]').closest('div').hidden);
  cocher(dom, '[name="declaration"]');
  cliquer(dom, '[data-envoyer]');
  verifier('directeur — nouvelle école : confirmation', etapeVisible(dom) === 7);
  dom.window.close();
}

async function testerBureau() {
  const dom = charger('inscription-bureau-cs.html');
  await attendre(dom);
  const d = dom.window.document;

  verifier('bureau — 6 étapes', d.querySelectorAll('.progression-liste li').length === 6);

  // Agent du bureau
  cocher(dom, '[name="est_ccs"][value="non"]');
  verifier('bureau — select circo visible pour un agent', !d.querySelector('[name="circonscription_id"]').closest('[data-afficher-si]').hidden);
  verifier('bureau — blocs CCS masqués pour un agent', d.querySelector('[name="circo_existante"]').closest('[data-afficher-si]').hidden);
  verifier('bureau — option CCS masquée pour un agent', d.querySelector('[name="fonction"] option[value="CCS"]').hidden);

  // CCS : première inscription
  cocher(dom, '[name="est_ccs"][value="oui"]');
  verifier('bureau — choix « circo existante » visible pour le CCS', !d.querySelector('[name="circo_existante"]').closest('[data-afficher-si]').hidden);
  cocher(dom, '[name="circo_existante"][value="non"]');
  verifier('bureau — nom de la nouvelle circo visible', !d.querySelector('[name="nouvelle_circonscription"]').closest('[data-afficher-si]').hidden);
  verifier('bureau — select circo masqué', d.querySelector('[name="circonscription_id"]').closest('[data-afficher-si]').hidden);

  cliquer(dom, '[data-continuer]');
  verifier('bureau — étape 1 bloquée sans nom de circo', etapeVisible(dom) === 0);
  definir(dom, '[name="nouvelle_circonscription"]', 'Circonscription scolaire n° 9 (exemple)');
  cliquer(dom, '[data-continuer]');
  verifier('bureau — passage à l\'étape 2', etapeVisible(dom) === 1);

  remplirIdentite(dom, '3');
  cliquer(dom, '[data-continuer]');
  verifier('bureau — passage à l\'étape 3', etapeVisible(dom) === 2);

  verifier('bureau — fonction CCS verrouillée', d.querySelector('[name="fonction"]').disabled && d.querySelector('[name="fonction"]').value === 'CCS');
  verifier('bureau — service non obligatoire pour le CCS', d.querySelector('[name="service_occupe"]').dataset.obligatoire === 'non');

  definir(dom, '[name="corps_grade"]', 'Inspecteur');
  definir(dom, '[name="statut_actuel"]', 'Permanent');
  cliquer(dom, '[data-continuer]');
  verifier('bureau — CCS passe sans service occupé', etapeVisible(dom) === 3);

  remplirDates(dom);
  cliquer(dom, '[data-continuer]');
  cliquer(dom, '[data-continuer]');
  verifier('bureau — vérification', etapeVisible(dom) === 5);
  verifier('bureau — récapitulatif nouvelle circo', d.querySelector('[data-recap="nouvelle_circonscription"]').textContent === 'Circonscription scolaire n° 9 (exemple)');
  verifier('bureau — récapitulatif fonction CCS', d.querySelector('[data-recap="fonction"]').textContent.indexOf('CCS') === 0);

  cocher(dom, '[name="declaration"]');
  cliquer(dom, '[data-envoyer]');
  verifier('bureau — confirmation', etapeVisible(dom) === 6);
  verifier('bureau — message CCS affiché', !d.querySelectorAll('[data-confirmation] [data-afficher-si="est_ccs:oui"]')[0].hidden);
  verifier('bureau — message agent masqué', d.querySelectorAll('[data-confirmation] [data-afficher-si="est_ccs:non"]')[0].hidden);

  dom.window.close();

  // Agent du bureau : service obligatoire, pas de création de compte
  const dom2 = charger('inscription-bureau-cs.html');
  await attendre(dom2);
  const d2 = dom2.window.document;
  cocher(dom2, '[name="est_ccs"][value="non"]');
  definir(dom2, '[name="circonscription_id"]', 'c2');
  cliquer(dom2, '[data-continuer]');
  verifier('bureau agent — étape 2', etapeVisible(dom2) === 1);
  remplirIdentite(dom2, '4');
  cliquer(dom2, '[data-continuer]');
  definir(dom2, '[name="corps_grade"]', 'Instituteur');
  definir(dom2, '[name="statut_actuel"]', 'Permanent');
  definir(dom2, '[name="fonction"]', 'Secrétaire');
  cliquer(dom2, '[data-continuer]');
  verifier('bureau agent — service obligatoire', etapeVisible(dom2) === 2);
  definir(dom2, '[name="service_occupe"]', 'Secrétariat');
  cliquer(dom2, '[data-continuer]');
  verifier('bureau agent — étape 4', etapeVisible(dom2) === 3);
  remplirDates(dom2);
  cliquer(dom2, '[data-continuer]');
  cliquer(dom2, '[data-continuer]');
  cocher(dom2, '[name="declaration"]');
  cliquer(dom2, '[data-envoyer]');
  verifier('bureau agent — confirmation', etapeVisible(dom2) === 6);
  verifier('bureau agent — pas de création de compte', d2.querySelector('[data-formulaire-compte]').closest('[data-afficher-si]').hidden);
  dom2.window.close();
}

async function testerEspaceDirecteur() {
  const dom = charger('espace-directeur.html');
  await attendre(dom);
  const d = dom.window.document;

  // jsdom n'implémente pas showModal : le repli « open » est utilisé.
  const dialogues = d.querySelectorAll('dialog');
  verifier('directeur — deux fenêtres de confirmation', dialogues.length === 2);

  const carte = d.querySelector('.inscription-carte');
  cliquer(dom, '.inscription-carte [data-action="confirmer"]');
  verifier('directeur — fenêtre de confirmation ouverte', d.querySelector('#dialogue-confirmation').hasAttribute('open'));
  verifier('directeur — nom dans la fenêtre', d.querySelector('#dialogue-confirmation [data-nom]').textContent === 'ADANDÉ Kossi (exemple)');
  verifier('directeur — classe dans la fenêtre', d.querySelector('#dialogue-confirmation [data-classe]').textContent === 'CE1');

  cliquer(dom, '#dialogue-confirmation [data-decision="annuler"]');
  verifier('directeur — annulation : rien ne change', Number(d.querySelector('[data-stat="en_attente"]').textContent) === 2 && carte.querySelector('[data-action="confirmer"]'));

  cliquer(dom, '.inscription-carte [data-action="confirmer"]');
  cliquer(dom, '#dialogue-confirmation [data-decision="confirmer"]');
  verifier('directeur — en attente décrémenté', Number(d.querySelector('[data-stat="en_attente"]').textContent) === 1);
  verifier('directeur — effectif incrémenté', Number(d.querySelector('[data-stat="effectif"]').textContent) === 6);
  verifier('directeur — boutons remplacés', !carte.querySelector('[data-action]'));
  verifier('directeur — message de succès', /confirmée/.test(d.querySelector('[data-message-zone]').textContent));

  // Rejet sans motif
  const cartes = d.querySelectorAll('.inscription-carte');
  const carte2 = cartes[1];
  cliquer(dom, '.inscription-carte:nth-of-type(2) [data-action="rejeter"]');
  verifier('directeur — fenêtre de rejet ouverte', d.querySelector('#dialogue-rejet').hasAttribute('open'));
  cliquer(dom, '#dialogue-rejet [data-decision="rejeter"]');
  verifier('directeur — rejet refusé sans motif', d.querySelector('#dialogue-rejet').hasAttribute('open'));
  verifier('directeur — erreur de motif affichée', !d.querySelector('#dialogue-rejet .erreur').hidden);

  d.querySelector('#dialogue-rejet [name="motif"]').value = 'L\'agent n\'est pas affecté à cette école.';
  cliquer(dom, '#dialogue-rejet [data-decision="rejeter"]');
  verifier('directeur — fenêtre de rejet fermée', !d.querySelector('#dialogue-rejet').hasAttribute('open'));
  verifier('directeur — rejets incrémenté', Number(d.querySelector('[data-stat="rejetees"]').textContent) === 2);
  verifier('directeur — effectif inchangé', Number(d.querySelector('[data-stat="effectif"]').textContent) === 6);
  verifier('directeur — motif conservé', /n'est pas affecté/.test(carte2.textContent));

  dom.window.close();
}

async function testerAccueil() {
  const dom = charger('index.html');
  await attendre(dom);
  const d = dom.window.document;
  verifier('accueil — trois liens d\'inscription', d.querySelectorAll('.lien-inscription').length === 3);
  const hrefs = Array.from(d.querySelectorAll('.lien-inscription')).map((a) => a.getAttribute('href'));
  verifier('accueil — liens distincts', new Set(hrefs).size === 3);
  for (const h of hrefs) {
    verifier('accueil — fichier existant : ' + h, fs.existsSync(path.join(DOSSIER, h)));
  }
  dom.window.close();
}

(async () => {
  await testerAccueil();
  await testerEnseignant();
  await testerBrouillon();
  await testerDirecteur();
  await testerDirecteurNouvelleEcole();
  await testerBureau();
  await testerEspaceDirecteur();
  console.log('Résultat : ' + reussis + ' réussis, ' + echoues + ' échoués');
  process.exit(echoues ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
