/* Vérifications statiques des maquettes HTML : identifiants, libellés,
   références entre champs, cohérence des attributs de pilotage.
   Usage : node verifier_statique.js <dossier-des-maquettes> */
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const DOSSIER = process.argv[2] || path.join(__dirname, '..', '..', 'maquettes');
const FICHIERS = [
  'index.html',
  'inscription-enseignant.html',
  'inscription-directeur.html',
  'inscription-bureau-cs.html',
  'espace-directeur.html',
];

// Champs créés par le script (cases à cocher des classes), absents du HTML statique.
const NOMS_DYNAMIQUES = new Set(['classes']);

const CALCULS_CONNUS = ['date_reference', 'age', 'anciennete_generale', 'anciennete_departement', 'anciennete_poste', 'date_retraite'];
const SOURCES = ['circonscriptions', 'ecoles', 'classes', 'classes-standard', 'classes-tenues'];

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

for (const fichier of FICHIERS) {
  const html = fs.readFileSync(path.join(DOSSIER, fichier), 'utf8');
  const dom = new JSDOM(html);
  const d = dom.window.document;
  const p = (nom) => fichier + ' — ' + nom;

  verifier(p('langue française'), d.documentElement.lang === 'fr');
  verifier(p('titre renseigné'), d.title.trim().length > 10);
  verifier(p('viewport présent'), !!d.querySelector('meta[name="viewport"]'));
  verifier(p('feuille de style locale'), d.querySelector('link[rel="stylesheet"]').getAttribute('href') === 'styles.css');
  verifier(p('aucune ressource externe'), !/https?:\/\//.test(html));

  // Identifiants uniques
  const ids = Array.from(d.querySelectorAll('[id]')).map((e) => e.id);
  const doublons = ids.filter((id, i) => ids.indexOf(id) !== i);
  verifier(p('identifiants uniques'), doublons.length === 0, doublons.join(', '));

  // Chaque libellé pointe vers un champ existant
  const labelsSansChamp = Array.from(d.querySelectorAll('label[for]'))
    .filter((l) => !d.getElementById(l.getAttribute('for')))
    .map((l) => l.getAttribute('for'));
  verifier(p('libellés reliés à un champ'), labelsSansChamp.length === 0, labelsSansChamp.join(', '));

  // Les champs de saisie ont tous un libellé accessible
  const champsSansLabel = Array.from(d.querySelectorAll('input, select, textarea'))
    .filter((e) => e.type !== 'hidden')
    .filter((e) => {
      if (e.id && d.querySelector('label[for="' + e.id + '"]')) return false;
      if (e.closest('label')) return false;
      if (e.closest('fieldset') && e.closest('fieldset').querySelector('legend')) return false;
      return true;
    })
    .map((e) => e.name || e.id || e.type);
  verifier(p('chaque champ a un libellé'), champsSansLabel.length === 0, champsSansLabel.join(', '));

  const form = d.querySelector('[data-formulaire]');
  if (!form) continue;

  const noms = new Set(Array.from(form.elements).map((e) => e.name).filter(Boolean));
  const aNom = (nom) => noms.has(nom) || NOMS_DYNAMIQUES.has(nom);

  // Références au récapitulatif, aux rappels et à la confirmation
  for (const attribut of ['data-recap', 'data-rappel', 'data-confirmation-champ']) {
    const inconnus = Array.from(d.querySelectorAll('[' + attribut + ']'))
      .map((e) => e.getAttribute(attribut))
      .filter((v) => v && !aNom(v));
    verifier(p(attribut + ' : champs existants'), inconnus.length === 0, inconnus.join(', '));
  }

  // Calculs
  const calculs = Array.from(d.querySelectorAll('[data-calcul]')).map((e) => e.getAttribute('data-calcul'));
  verifier(p('calculs connus'), calculs.every((c) => CALCULS_CONNUS.indexOf(c) !== -1), calculs.join(', '));

  // Listes liées
  for (const select of d.querySelectorAll('select[data-source]')) {
    const source = select.getAttribute('data-source');
    verifier(p('source connue : ' + source), SOURCES.indexOf(source) !== -1);
    if (source === 'ecoles' || source === 'classes') {
      const parent = select.getAttribute('data-parent');
      verifier(p('parent renseigné pour ' + select.name), !!parent && aNom(parent), String(parent));
    }
  }

  // Conditions d'affichage
  const conditions = [];
  d.querySelectorAll('[data-afficher-si], [data-obligatoire-si]').forEach((e) => {
    for (const attribut of ['data-afficher-si', 'data-obligatoire-si']) {
      const valeur = e.getAttribute(attribut);
      if (!valeur) continue;
      valeur.split('|').forEach((condition) => {
        const [champ, attendu] = condition.split(':');
        conditions.push({ champ, attendu, attribut });
      });
    }
  });
  const conditionsInvalides = conditions.filter((c) => !aNom(c.champ) || c.attendu === undefined);
  verifier(p('conditions d\'affichage valides'), conditionsInvalides.length === 0, JSON.stringify(conditionsInvalides));

  // Contraintes de dates
  for (const attribut of ['data-apres-de', 'data-apres-ou-egal-de']) {
    const inconnus = Array.from(d.querySelectorAll('[' + attribut + ']'))
      .map((e) => e.getAttribute(attribut))
      .filter((v) => !aNom(v));
    verifier(p(attribut + ' : champs existants'), inconnus.length === 0, inconnus.join(', '));
  }

  // Boutons « Modifier » du récapitulatif
  const nbEtapes = form.querySelectorAll('.etape').length;
  const indexes = Array.from(d.querySelectorAll('[data-aller-etape]')).map((b) => Number(b.getAttribute('data-aller-etape')));
  verifier(p('boutons « Modifier » : étapes existantes'), indexes.every((i) => i >= 0 && i < nbEtapes - 1), indexes.join(', '));

  // Une seule étape visible, une seule confirmation
  verifier(p('une seule étape de confirmation'), form.querySelectorAll('[data-confirmation]').length === 1);
  verifier(p('une seule étape de vérification'), form.querySelectorAll('[data-etape-recap]').length === 1);
  verifier(p('les étapes ont un titre'), Array.from(form.querySelectorAll('.etape:not([data-confirmation])')).every((e) => e.getAttribute('data-titre')));

  // Les boutons ont un type explicite (pas d'envoi involontaire)
  const boutonsSansType = Array.from(form.querySelectorAll('button')).filter((b) => !b.getAttribute('type')).length;
  verifier(p('boutons typés'), boutonsSansType === 0, String(boutonsSansType));

  // Champs obligatoires déclarés
  const champsObligatoires = Array.from(form.querySelectorAll('[data-obligatoire]')).map((e) => e.name);
  verifier(p('champs obligatoires sans message'), Array.from(form.querySelectorAll('[data-obligatoire]')).every((e) => e.getAttribute('data-message')), champsObligatoires.join(', '));
  verifier(p('groupes obligatoires sans message'), Array.from(form.querySelectorAll('[data-obligatoire-groupe]')).every((e) => e.getAttribute('data-message')));
}

console.log('Résultat : ' + reussis + ' réussis, ' + echoues + ' échoués');
process.exit(echoues ? 1 : 0);
