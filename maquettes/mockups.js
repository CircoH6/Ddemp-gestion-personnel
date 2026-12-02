/* Maquettes — plateforme de gestion du personnel de la DDEMP Ouémé.
 *
 * Ce fichier fait fonctionner les maquettes : navigation par étapes,
 * validation en français, listes liées (circonscription → école → classe),
 * calculs automatiques, récapitulatif, sauvegarde du brouillon.
 * Aucune donnée n'est envoyée : tout reste dans le navigateur.
 */
(function () {
  'use strict';

  /* =====================================================================
     Données d'exemple (fictives)
     ===================================================================== */
  var CIRCONSCRIPTIONS = [
    { id: 'c1', nom: 'Circonscription scolaire n° 1 (exemple)' },
    { id: 'c2', nom: 'Circonscription scolaire n° 2 (exemple)' },
    { id: 'c3', nom: 'Circonscription scolaire n° 3 (exemple)' }
  ];

  // La circonscription n° 3 n'a pas encore d'école : cela montre le message prévu dans ce cas.
  var ECOLES = [
    { id: 'e1', circo: 'c1', nom: 'École primaire Exemple A', type: 'primaire', classes: ['CI', 'CP', 'CE1', 'CE2', 'CM1', 'CM2'] },
    { id: 'e2', circo: 'c1', nom: 'École primaire Exemple B', type: 'primaire', classes: ['CI', 'CP', 'CE1', 'CE2', 'CM1'] },
    { id: 'e3', circo: 'c1', nom: 'École maternelle Exemple C', type: 'maternelle', classes: ['Maternelle 1', 'Maternelle 2'] },
    { id: 'e4', circo: 'c2', nom: 'École primaire Exemple D', type: 'primaire', classes: ['CI', 'CP'] },
    { id: 'e5', circo: 'c2', nom: 'École maternelle Exemple E', type: 'maternelle', classes: ['Maternelle 1'] }
  ];

  var CLASSES_PAR_TYPE = {
    primaire: ['CI', 'CP', 'CE1', 'CE2', 'CM1', 'CM2'],
    maternelle: ['Maternelle 1', 'Maternelle 2']
  };

  // Exemple de correspondance « corps et grade » → catégorie administrative.
  // La liste officielle et les âges seront confirmés par la DDEMP.
  var CATEGORIES_EXEMPLE = {
    'Instituteur': { categorie: 'B', age: 58 },
    'Instituteur adjoint': { categorie: 'C', age: 55 },
    'Instituteur principal': { categorie: 'A', age: 60 },
    'Conseiller pédagogique': { categorie: 'A', age: 60 },
    'Inspecteur': { categorie: 'A', age: 60 }
  };

  /* =====================================================================
     Utilitaires
     ===================================================================== */
  function $(selecteur, racine) {
    return (racine || document).querySelector(selecteur);
  }

  function $$(selecteur, racine) {
    return Array.prototype.slice.call((racine || document).querySelectorAll(selecteur));
  }

  function aujourdhui() {
    var d = new Date();
    return d.getFullYear() + '-' + deuxChiffres(d.getMonth() + 1) + '-' + deuxChiffres(d.getDate());
  }

  function deuxChiffres(n) {
    return (n < 10 ? '0' : '') + n;
  }

  function heure() {
    var d = new Date();
    return deuxChiffres(d.getHours()) + ' h ' + deuxChiffres(d.getMinutes());
  }

  function formaterDate(valeur) {
    if (!valeur) return '';
    var p = valeur.split('-');
    return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : valeur;
  }

  function creerOption(valeur, texte) {
    var o = document.createElement('option');
    o.value = valeur;
    o.textContent = texte;
    return o;
  }

  function remplirSelect(select, options, texteVide) {
    var valeur = select.value;
    select.innerHTML = '';
    select.appendChild(creerOption('', texteVide));
    options.forEach(function (o) {
      select.appendChild(creerOption(o.valeur, o.texte));
    });
    var conservee = options.some(function (o) { return o.valeur === valeur; });
    select.value = conservee ? valeur : '';
    select.disabled = options.length === 0;
  }

  function libelleChoix(input) {
    var texte = input.parentElement.querySelector('.choix-texte');
    if (!texte) return input.value;
    var copie = texte.cloneNode(true);
    Array.prototype.forEach.call(copie.querySelectorAll('.choix-aide'), function (a) { a.remove(); });
    return copie.textContent.trim();
  }

  /* ---------- Calculs ---------- */
  function calculerAge(naissance, reference) {
    var n = new Date(naissance + 'T00:00:00');
    var r = new Date(reference + 'T00:00:00');
    var ans = r.getFullYear() - n.getFullYear();
    if (r.getMonth() < n.getMonth() || (r.getMonth() === n.getMonth() && r.getDate() < n.getDate())) {
      ans -= 1;
    }
    return ans;
  }

  function calculerAnciennete(debut, reference) {
    if (!debut) return null;
    var d = new Date(debut + 'T00:00:00');
    var r = new Date(reference + 'T00:00:00');
    if (r < d) return null;
    var ans = r.getFullYear() - d.getFullYear();
    var mois = r.getMonth() - d.getMonth();
    if (r.getDate() < d.getDate()) mois -= 1;
    if (mois < 0) {
      ans -= 1;
      mois += 12;
    }
    return { ans: ans, mois: mois };
  }

  function texteAnciennete(a) {
    if (!a) return 'Non calculable';
    if (a.ans === 0) return a.mois + ' mois';
    var t = a.ans + ' an' + (a.ans > 1 ? 's' : '');
    if (a.mois > 0) t += ' ' + a.mois + ' mois';
    return t;
  }

  function ajouterAnnees(date, annees) {
    var p = date.split('-');
    return (Number(p[0]) + annees) + '-' + p[1] + '-' + p[2];
  }

  /* =====================================================================
     Formulaires à étapes
     ===================================================================== */
  function initialiserFormulaire(form) {
    var etapes = $$('.etape', form);
    var confirmation = etapes.filter(function (e) { return e.hasAttribute('data-confirmation'); })[0];
    var recap = etapes.filter(function (e) { return e.hasAttribute('data-etape-recap'); })[0];
    var navigation = etapes.filter(function (e) { return e !== confirmation; });
    var index = 0;

    var blocProgression = $('.progression');
    var texteProgression = $('.progression-texte');
    var remplissage = $('.progression-remplissage');
    var listeProgression = $('.progression-liste');

    if (listeProgression) {
      navigation.forEach(function (etape, i) {
        var li = document.createElement('li');
        li.textContent = (i + 1) + '. ' + (etape.dataset.titre || '');
        listeProgression.appendChild(li);
      });
    }

    /* ---------- Valeurs ---------- */
    function valeur(nom) {
      var el = form.elements[nom];
      return el ? String(el.value || '').trim() : '';
    }

    /* ---------- Affichage conditionnel ---------- */
    // Une condition s'écrit « champ:valeur ». Plusieurs conditions séparées par « | »
    // signifient « ou » : l'élément est visible si l'une d'elles est vraie.
    function conditionVraie(expression) {
      return expression.split('|').some(function (condition) {
        var parts = condition.split(':');
        return valeur(parts[0]) === parts[1];
      });
    }

    function appliquerConditions() {
      $$('[data-afficher-si]', form).forEach(function (el) {
        el.hidden = !conditionVraie(el.dataset.afficherSi);
      });
      $$('[data-obligatoire-si]', form).forEach(function (el) {
        el.dataset.obligatoire = conditionVraie(el.dataset.obligatoireSi) ? '' : 'non';
      });
    }

    function estObligatoire(champ) {
      return champ.dataset.obligatoire !== undefined && champ.dataset.obligatoire !== 'non';
    }

    /* ---------- Listes liées ---------- */
    function ecoleExistante() {
      var id = valeur('ecole_id');
      return ECOLES.filter(function (e) { return e.id === id; })[0];
    }

    function typeEcole() {
      if (valeur('ecole_existante') === 'oui') {
        var e = ecoleExistante();
        return e ? e.type : '';
      }
      return valeur('type_etablissement');
    }

    function construireClassesStandard(conteneur) {
      var type = typeEcole();
      var coches = $$('input:checked', conteneur).map(function (i) { return i.value; });
      var ecole = valeur('ecole_existante') === 'oui' ? ecoleExistante() : null;
      conteneur.innerHTML = '';

      if (!type) {
        var p = document.createElement('p');
        p.className = 'message message-info';
        p.textContent = 'Choisissez d\'abord le type de votre école pour afficher les classes.';
        conteneur.appendChild(p);
        return;
      }

      CLASSES_PAR_TYPE[type].forEach(function (libelle) {
        var label = document.createElement('label');
        label.className = 'choix';
        var input = document.createElement('input');
        input.type = 'checkbox';
        input.name = 'classes';
        input.value = libelle;
        input.checked = ecole ? ecole.classes.indexOf(libelle) !== -1 : coches.indexOf(libelle) !== -1;
        var span = document.createElement('span');
        span.className = 'choix-texte';
        span.textContent = libelle;
        label.appendChild(input);
        label.appendChild(span);
        conteneur.appendChild(label);
      });
    }

    function remplirClassesTenues(select) {
      var coches = $$('[data-source="classes-standard"] input:checked', form).map(function (i) { return i.value; });
      remplirSelect(select, coches.map(function (c) { return { valeur: c, texte: c }; }), '— Choisissez la classe que vous assurez —');
    }

    function rafraichirDonnees() {
      $$('select[data-source="circonscriptions"]', form).forEach(function (sel) {
        remplirSelect(sel, CIRCONSCRIPTIONS.map(function (c) { return { valeur: c.id, texte: c.nom }; }), '— Choisissez une circonscription —');
      });

      $$('select[data-source="ecoles"]', form).forEach(function (sel) {
        var ecoles = ECOLES.filter(function (e) { return e.circo === valeur(sel.dataset.parent); });
        remplirSelect(sel, ecoles.map(function (e) { return { valeur: e.id, texte: e.nom }; }), '— Choisissez une école —');
        var vide = $('[data-message-vide="ecoles"]', form);
        if (vide) vide.hidden = ecoles.length > 0;
      });

      $$('select[data-source="classes"]', form).forEach(function (sel) {
        var ecole = ECOLES.filter(function (e) { return e.id === valeur(sel.dataset.parent); })[0];
        var classes = ecole ? ecole.classes : [];
        remplirSelect(sel, classes.map(function (c) { return { valeur: c, texte: c }; }), '— Choisissez une classe —');
        var vide = $('[data-message-vide="classes"]', form);
        if (vide) vide.hidden = classes.length > 0;
      });

      $$('[data-source="classes-standard"]', form).forEach(construireClassesStandard);
      $$('select[data-source="classes-tenues"]', form).forEach(remplirClassesTenues);

      // Le CCS est le chef de la circonscription : sa fonction est fixe.
      var fonction = form.elements['fonction'];
      if (fonction && fonction.tagName === 'SELECT' && form.elements['est_ccs']) {
        var estCcs = valeur('est_ccs') === 'oui';
        var optionCcs = $('option[value="CCS"]', fonction);
        if (optionCcs) optionCcs.hidden = !estCcs;
        fonction.disabled = estCcs;
        if (estCcs) fonction.value = 'CCS';
        else if (fonction.value === 'CCS') fonction.value = '';
      }
    }

    /* ---------- Calculs automatiques ---------- */
    function definirCalcul(cle, texte) {
      $$('[data-calcul="' + cle + '"]', form).forEach(function (el) { el.textContent = texte; });
    }

    function mettreAJourCalculs() {
      var reference = aujourdhui();
      var naissance = valeur('date_naissance');

      definirCalcul('date_reference', formaterDate(reference));
      definirCalcul('age', naissance ? calculerAge(naissance, reference) + ' ans' : 'Non calculable');
      definirCalcul('anciennete_generale', texteAnciennete(calculerAnciennete(valeur('date_premiere_prise_service'), reference)));
      definirCalcul('anciennete_departement', texteAnciennete(calculerAnciennete(valeur('date_arrivee_departement'), reference)));
      definirCalcul('anciennete_poste', texteAnciennete(calculerAnciennete(valeur('date_arrivee_poste'), reference)));

      var regle = CATEGORIES_EXEMPLE[valeur('corps_grade')];
      var retraite = 'Non calculée : la règle de retraite n\'est pas confirmée pour ce corps et grade.';
      if (naissance && regle) {
        retraite = formaterDate(ajouterAnnees(naissance, regle.age)) + ' (exemple non confirmé : ' + regle.age + ' ans, catégorie ' + regle.categorie + ')';
      }
      definirCalcul('date_retraite', retraite);
    }

    /* ---------- Validation ---------- */
    function messageErreur(champ) {
      var v = String(champ.value || '').trim();
      if (!v) return champ.dataset.message || 'Veuillez renseigner ce champ.';

      if (champ.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) {
        return 'Veuillez saisir une adresse électronique valide, par exemple nom@domaine.bj.';
      }
      if (champ.type === 'tel' && v.replace(/\D/g, '').length < 8) {
        return 'Veuillez saisir un numéro de téléphone valide, avec au moins 8 chiffres.';
      }
      if (champ.type === 'number') {
        var n = Number(v);
        if (champ.min && n < Number(champ.min)) return 'Veuillez saisir une année à partir de ' + champ.min + '.';
        if (champ.max && n > Number(champ.max)) return 'Veuillez saisir une année au plus égale à ' + champ.max + '.';
      }
      if (champ.type === 'date') {
        if (champ.max && v > champ.max) return champ.dataset.messageMax || 'Cette date ne peut pas être dans le futur.';
        var apres = champ.dataset.apresDe;
        if (apres && valeur(apres) && v <= valeur(apres)) return champ.dataset.messageApres || 'Cette date doit être postérieure à la précédente.';
        var apresOuEgal = champ.dataset.apresOuEgalDe;
        if (apresOuEgal && valeur(apresOuEgal) && v < valeur(apresOuEgal)) return champ.dataset.messageApres || 'Cette date ne peut pas être antérieure à la précédente.';
      }
      return '';
    }

    function zoneErreur(element) {
      var zone = element.closest('.champ') || element.closest('.groupe-choix') || element.parentElement;
      var erreur = $('.erreur', zone);
      if (!erreur) {
        erreur = document.createElement('p');
        erreur.className = 'erreur';
        erreur.setAttribute('role', 'alert');
        zone.appendChild(erreur);
      }
      return erreur;
    }

    function afficherErreur(champ, message) {
      var erreur = zoneErreur(champ);
      erreur.textContent = message;
      erreur.hidden = !message;
      if (message) champ.setAttribute('aria-invalid', 'true');
      else champ.removeAttribute('aria-invalid');
    }

    function validerGroupe(groupe) {
      var coche = $$('input', groupe).some(function (i) { return i.checked; });
      var message = coche ? '' : (groupe.dataset.message || 'Veuillez faire un choix.');
      var erreur = zoneErreur(groupe);
      erreur.textContent = message;
      erreur.hidden = !message;
      return !message;
    }

    function validerEtape(etape, donnerFocus) {
      var premier = null;

      $$('[data-obligatoire]', etape).forEach(function (champ) {
        if (!estObligatoire(champ) || champ.closest('[hidden]') || champ.disabled) return;
        var message = messageErreur(champ);
        afficherErreur(champ, message);
        if (message && !premier) premier = champ;
      });

      $$('[data-obligatoire-groupe]', etape).forEach(function (groupe) {
        if (groupe.closest('[hidden]')) return;
        if (!validerGroupe(groupe) && !premier) premier = $('input', groupe);
      });

      if (premier && donnerFocus) {
        premier.focus();
        window.scrollTo(0, Math.max(0, premier.getBoundingClientRect().top + window.scrollY - 140));
      }
      return !premier;
    }

    /* ---------- Récapitulatif ---------- */
    function valeurRecap(nom) {
      var elements = form.elements[nom];
      if (!elements) return '';

      if (elements.length && elements[0].type === 'radio') {
        var radio = Array.prototype.filter.call(elements, function (r) { return r.checked; })[0];
        return radio ? libelleChoix(radio) : '';
      }
      if (elements.length && elements[0].type === 'checkbox') {
        return Array.prototype.filter.call(elements, function (c) { return c.checked; })
          .map(libelleChoix).join(', ');
      }

      var el = elements;
      if (el.tagName === 'SELECT') {
        var option = el.options[el.selectedIndex];
        return el.value && option ? option.textContent : '';
      }
      if (el.type === 'date') return formaterDate(el.value);
      return String(el.value || '').trim();
    }

    function remplirRecap() {
      appliquerConditions();
      $$('[data-recap]', form).forEach(function (el) {
        var v = valeurRecap(el.dataset.recap);
        el.textContent = v || 'Non renseigné';
        el.classList.toggle('recap-vide', !v);
      });
      $$('[data-type-ecole]', form).forEach(function (el) {
        var type = typeEcole();
        var libelles = { primaire: 'École primaire', maternelle: 'École maternelle' };
        el.textContent = libelles[type] || 'Non renseigné';
        el.classList.toggle('recap-vide', !type);
      });
    }

    function remplirRappels() {
      $$('[data-rappel]', form).forEach(function (el) {
        el.textContent = valeurRecap(el.dataset.rappel) || 'Non renseigné';
      });
    }

    /* ---------- Navigation ---------- */
    function afficher(i, focus) {
      index = i;
      etapes.forEach(function (etape, j) { etape.hidden = j !== i; });

      var courante = etapes[i];
      var numero = navigation.indexOf(courante);

      if (blocProgression) blocProgression.hidden = numero < 0;

      if (numero >= 0) {
        if (texteProgression) {
          texteProgression.textContent = 'Étape ' + (numero + 1) + ' sur ' + navigation.length + ' — ' + (courante.dataset.titre || '');
        }
        if (remplissage) remplissage.style.width = ((numero + 1) / navigation.length * 100) + '%';
        if (listeProgression) {
          $$('li', listeProgression).forEach(function (li, j) {
            li.classList.toggle('actuelle', j === numero);
            li.classList.toggle('faite', j < numero);
          });
        }
      }

      appliquerConditions();
      remplirRappels();
      if (courante === recap) remplirRecap();
      window.scrollTo(0, 0);

      if (focus !== false) {
        var titre = $('h2', courante);
        if (titre) {
          titre.setAttribute('tabindex', '-1');
          titre.focus();
        }
      }
    }

    function continuer() {
      if (!validerEtape(etapes[index], true)) return;
      if (index < navigation.length - 1) afficher(index + 1);
    }

    function reculer() {
      if (index > 0) afficher(index - 1);
    }

    function envoyer() {
      for (var i = 0; i < navigation.length; i++) {
        if (!validerEtape(navigation[i], false)) {
          afficher(etapes.indexOf(navigation[i]), false);
          validerEtape(navigation[i], true);
          return;
        }
      }

      try { localStorage.removeItem(cleBrouillon); } catch (e) { /* stockage indisponible */ }

      var reference = 'DDEMP-2026-' + String(Math.floor(100000 + Math.random() * 900000));
      $$('[data-reference]', form).forEach(function (el) { el.textContent = reference; });
      if (confirmation) {
        $$('[data-confirmation-champ]', confirmation).forEach(function (el) {
          el.textContent = valeurRecap(el.dataset.confirmationChamp) || 'Non renseigné';
        });
      }
      afficher(etapes.indexOf(confirmation));
    }

    /* ---------- Brouillon ---------- */
    var cleBrouillon = 'ddemp-maquette-' + (form.dataset.formulaire || 'formulaire');
    var indicateur = $('[data-brouillon]');
    var minuteur = null;

    function enregistrerBrouillon() {
      var donnees = {};
      Array.prototype.forEach.call(form.elements, function (el) {
        if (!el.name || el.type === 'password' || el.type === 'submit' || el.type === 'button') return;
        if (el.type === 'checkbox') donnees[el.name + '::' + el.value] = el.checked;
        else if (el.type === 'radio') { if (el.checked) donnees[el.name] = el.value; }
        else donnees[el.name] = el.value;
      });
      try {
        localStorage.setItem(cleBrouillon, JSON.stringify({ date: new Date().toISOString(), donnees: donnees }));
      } catch (e) { /* stockage indisponible */ }
      if (indicateur) indicateur.textContent = 'Vos réponses ont été enregistrées automatiquement à ' + heure() + '.';
    }

    function programmerSauvegarde() {
      window.clearTimeout(minuteur);
      minuteur = window.setTimeout(enregistrerBrouillon, 400);
    }

    function appliquerBrouillon(donnees) {
      Array.prototype.forEach.call(form.elements, function (el) {
        if (!el.name) return;
        if (el.type === 'checkbox') {
          var cle = el.name + '::' + el.value;
          if (donnees[cle] !== undefined) el.checked = !!donnees[cle];
        } else if (el.type === 'radio') {
          if (donnees[el.name] !== undefined) el.checked = donnees[el.name] === el.value;
        } else if (donnees[el.name] !== undefined) {
          el.value = donnees[el.name];
        }
      });
    }

    function chargerBrouillon() {
      var brut = null;
      try { brut = localStorage.getItem(cleBrouillon); } catch (e) { /* stockage indisponible */ }
      if (!brut) return;
      var sauvegarde;
      try { sauvegarde = JSON.parse(brut); } catch (e) { return; }
      if (!sauvegarde || !sauvegarde.donnees) return;
      appliquerBrouillon(sauvegarde.donnees);
      rafraichirDonnees();
      appliquerBrouillon(sauvegarde.donnees);
      if (indicateur) indicateur.textContent = 'Vos réponses précédentes ont été rétablies.';
    }

    /* ---------- Événements ---------- */
    form.addEventListener('click', function (e) {
      var cible = e.target.closest('button');
      if (!cible) return;
      if (cible.hasAttribute('data-continuer')) continuer();
      else if (cible.hasAttribute('data-retour')) reculer();
      else if (cible.hasAttribute('data-envoyer')) envoyer();
      else if (cible.hasAttribute('data-aller-etape')) afficher(Number(cible.dataset.allerEtape));
      else if (cible.hasAttribute('data-effacer-brouillon')) {
        if (window.confirm('Voulez-vous vraiment effacer toutes vos réponses ?')) {
          try { localStorage.removeItem(cleBrouillon); } catch (err) { /* stockage indisponible */ }
          form.reset();
          rafraichirDonnees();
          appliquerConditions();
          mettreAJourCalculs();
          afficher(0);
          if (indicateur) indicateur.textContent = 'Vos réponses ont été effacées.';
        }
      }
    });

    form.addEventListener('submit', function (e) { e.preventDefault(); });

    var CHAMPS_PILOTES = ['est_ccs', 'ecole_existante', 'type_etablissement', 'circonscription_id', 'ecole_id'];

    function piloteLesDonnees(el) {
      return CHAMPS_PILOTES.indexOf(el.name) !== -1 || el.hasAttribute('data-source');
    }

    form.addEventListener('change', function (e) {
      appliquerConditions();
      if (e.target.closest && e.target.closest('[data-source="classes-standard"]')) {
        $$('select[data-source="classes-tenues"]', form).forEach(remplirClassesTenues);
      } else if (piloteLesDonnees(e.target)) {
        rafraichirDonnees();
      }
      mettreAJourCalculs();
      programmerSauvegarde();
    });

    form.addEventListener('input', function (e) {
      var champ = e.target;
      if (estObligatoire(champ) && messageErreur(champ) === '') {
        afficherErreur(champ, '');
      }
      programmerSauvegarde();
    });

    // La touche Entrée valide l'étape en cours, comme le bouton « Continuer ».
    form.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter') return;
      var types = ['text', 'email', 'tel', 'number', 'password'];
      if (types.indexOf(e.target.type) === -1) return;
      e.preventDefault();
      if (etapes[index] !== recap && etapes[index] !== confirmation) continuer();
    });

    /* ---------- Démarrage ---------- */
    // La date de naissance ne peut pas être dans le futur.
    $$('input[type="date"][data-max-aujourdhui]', form).forEach(function (el) { el.max = aujourdhui(); });

    rafraichirDonnees();
    chargerBrouillon();
    appliquerConditions();
    mettreAJourCalculs();
    afficher(0, false);

    initialiserCreationCompte();
  }

  /* =====================================================================
     Création de l'accès personnel (CCS, directeur) — écran de confirmation
     ===================================================================== */
  function initialiserCreationCompte() {
    var bloc = $('[data-formulaire-compte]');
    if (!bloc) return;

    var email = $('[name="email_compte"]', bloc);
    var motDePasse = $('[name="mot_de_passe"]', bloc);
    var confirmation = $('[name="mot_de_passe_confirmation"]', bloc);
    var message = $('[data-message-compte]'); // le message est affiché à la place du bloc
    var bouton = $('[data-creer-compte]', bloc);

    // L'adresse saisie dans la fiche est reprise automatiquement.
    var fiche = $('[data-formulaire]');
    if (email && fiche && fiche.elements['email'] && fiche.elements['email'].value) {
      email.value = fiche.elements['email'].value;
    }

    function erreur(champ, texte) {
      var zone = champ.closest('.champ');
      var el = $('.erreur', zone);
      if (!el) {
        el = document.createElement('p');
        el.className = 'erreur';
        el.setAttribute('role', 'alert');
        zone.appendChild(el);
      }
      el.textContent = texte;
      el.hidden = !texte;
      if (texte) champ.setAttribute('aria-invalid', 'true');
      else champ.removeAttribute('aria-invalid');
      return !texte;
    }

    function creer() {
      var valide = erreur(email, /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim()) ? '' : 'Veuillez saisir une adresse électronique valide.');
      valide = erreur(motDePasse, motDePasse.value.length >= 8 ? '' : 'Veuillez choisir un mot de passe d\'au moins 8 caractères.') && valide;
      valide = erreur(confirmation, confirmation.value === motDePasse.value ? '' : 'Les deux mots de passe ne sont pas identiques.') && valide;
      if (!valide) return;

      bloc.hidden = true;
      if (message) message.hidden = false;
    }

    if (bouton) bouton.addEventListener('click', creer);
    bloc.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && e.target.type === 'password') {
        e.preventDefault();
        creer();
      }
    });
  }

  /* =====================================================================
     Espace directeur — confirmation et rejet
     ===================================================================== */
  function initialiserEspaceDirecteur() {
    var racine = $('[data-espace-directeur]');
    if (!racine) return;

    var dialogueConfirmation = $('#dialogue-confirmation');
    var dialogueRejet = $('#dialogue-rejet');
    var carteCourante = null;
    var zoneMessage = $('[data-message-zone]');

    function statistique(cle) {
      var el = $('[data-stat="' + cle + '"]', racine);
      return el ? Number(el.textContent) : 0;
    }

    function modifierStatistique(cle, variation) {
      var el = $('[data-stat="' + cle + '"]', racine);
      if (el) el.textContent = String(statistique(cle) + variation);
    }

    function afficherMessage(texte, type) {
      if (!zoneMessage) return;
      zoneMessage.className = 'message message-' + type;
      zoneMessage.textContent = texte;
      zoneMessage.hidden = false;
      zoneMessage.setAttribute('tabindex', '-1');
      zoneMessage.focus();
    }

    function ouvrir(dialogue) {
      if (!dialogue) return;
      if (dialogue.showModal) dialogue.showModal();
      else dialogue.setAttribute('open', '');
    }

    function fermer(dialogue) {
      if (!dialogue) return;
      if (dialogue.close) dialogue.close();
      else dialogue.removeAttribute('open');
    }

    function nomCarte(carte) {
      return $('h3', carte).textContent;
    }

    function classeCarte(carte) {
      return carte.dataset.classe || '';
    }

    racine.addEventListener('click', function (e) {
      var bouton = e.target.closest('button[data-action]');
      if (!bouton) return;
      carteCourante = bouton.closest('.inscription-carte');
      if (!carteCourante) return;

        if (bouton.dataset.action === 'confirmer') {
        $('[data-nom]', dialogueConfirmation).textContent = nomCarte(carteCourante);
        var classe = classeCarte(carteCourante);
        var ligneClasse = $('[data-ligne-classe]', dialogueConfirmation);
        $('[data-classe]', dialogueConfirmation).textContent = classe;
        if (ligneClasse) ligneClasse.hidden = !classe;
        ouvrir(dialogueConfirmation);
      } else if (bouton.dataset.action === 'rejeter') {
        $('[data-nom]', dialogueRejet).textContent = nomCarte(carteCourante);
        var motif = $('[name="motif"]', dialogueRejet);
        motif.value = '';
        var erreur = $('.erreur', dialogueRejet);
        if (erreur) erreur.hidden = true;
        motif.removeAttribute('aria-invalid');
        ouvrir(dialogueRejet);
      }
    });

    if (dialogueConfirmation) {
      dialogueConfirmation.addEventListener('click', function (e) {
        var bouton = e.target.closest('button[data-decision]');
        if (!bouton) return;
        if (bouton.dataset.decision === 'confirmer' && carteCourante) {
          var actions = $('.inscription-actions', carteCourante);
          actions.innerHTML = '';
          var mention = document.createElement('p');
          mention.className = 'message message-succes';
          var fort = document.createElement('strong');
          fort.textContent = 'Inscription confirmée.';
          mention.appendChild(fort);
          mention.appendChild(document.createTextNode(' L\'enseignant fait maintenant partie des effectifs officiels de votre école.'));
          actions.appendChild(mention);
          carteCourante.style.borderLeftColor = '#14532d';
          modifierStatistique('en_attente', -1);
          modifierStatistique('confirmees', 1);
          modifierStatistique('effectif', 1);
          afficherMessage('L\'inscription de ' + nomCarte(carteCourante) + ' a bien été confirmée. La fiche est intégrée aux effectifs officiels.', 'succes');
        }
        fermer(dialogueConfirmation);
      });
    }

    if (dialogueRejet) {
      dialogueRejet.addEventListener('click', function (e) {
        var bouton = e.target.closest('button[data-decision]');
        if (!bouton) return;

        if (bouton.dataset.decision === 'rejeter' && carteCourante) {
          var motif = $('[name="motif"]', dialogueRejet);
          var erreur = $('.erreur', dialogueRejet);
          if (motif.value.trim().length < 5) {
            erreur.textContent = 'Veuillez indiquer le motif du rejet (au moins quelques mots).';
            erreur.hidden = false;
            motif.setAttribute('aria-invalid', 'true');
            motif.focus();
            return;
          }

          var actions = $('.inscription-actions', carteCourante);
          actions.innerHTML = '';
          var mention = document.createElement('p');
          mention.className = 'message message-erreur';
          var fort = document.createElement('strong');
          fort.textContent = 'Inscription rejetée.';
          mention.appendChild(fort);
          mention.appendChild(document.createTextNode(' Motif : ' + motif.value.trim()));
          actions.appendChild(mention);
          carteCourante.style.borderLeftColor = '#b91c1c';
          modifierStatistique('en_attente', -1);
          modifierStatistique('rejetees', 1);
          afficherMessage('L\'inscription de ' + nomCarte(carteCourante) + ' a été rejetée. Le motif est conservé dans l\'historique.', 'info');
        }
        fermer(dialogueRejet);
      });
    }
  }

  /* =====================================================================
     Démarrage
     ===================================================================== */
  var formulaire = $('[data-formulaire]');
  if (formulaire) initialiserFormulaire(formulaire);
  initialiserEspaceDirecteur();
})();
