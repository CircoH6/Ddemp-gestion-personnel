import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.50.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

async function sha256Hex(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const hashBuffer = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function normaliserTexte(v: string): string {
  return (v || '').trim().replace(/\s+/g, ' ').toUpperCase();
}

function genererReference(typeInscription: string): string {
  const prefixes: Record<string, string> = {
    ccs: 'CCS',
    agent_cs: 'ACS',
    directeur: 'DIR',
    enseignant: 'ENS',
  };
  const prefix = prefixes[typeInscription] || 'AGT';
  const octets = new Uint8Array(4);
  crypto.getRandomValues(octets);
  const suffix = Array.from(octets)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
  return `DDEMP-${prefix}-${new Date().getFullYear()}-${suffix}`;
}

function traduireErreurSql(msg: string): string {
  if (!msg) return 'Erreur lors de l\'enregistrement de la fiche.';
  if (msg.includes('idx_personnel_matricule_unique') || msg.includes('MATRICULE_DEJA_ENREGISTRE')) {
    return 'Ce numéro de matricule est déjà enregistré dans les effectifs.';
  }
  if (msg.includes('idx_inscriptions_matricule_en_attente')) {
    return 'Une inscription avec ce numéro de matricule est déjà en attente de validation.';
  }
  if (msg.includes('idx_personnel_directeur_par_ecole')) {
    return 'Cette école dispose déjà d\'un directeur actif.';
  }
  if (msg.includes('idx_personnel_ccs_par_circonscription')) {
    return 'Cette circonscription scolaire dispose déjà d\'un CCS actif.';
  }
  if (msg.includes('chk_inscriptions_dates')) {
    return 'Vérifiez la cohérence chronologique des dates saisies (naissance, première prise de service, arrivée).';
  }
  if (msg.includes('inscriptions_telephone_check')) {
    return 'Le format du numéro de téléphone est invalide.';
  }
  if (msg.includes('inscriptions_email_check')) {
    return 'Le format de l\'adresse électronique est invalide.';
  }
  if (msg.includes('inscriptions_notes_evaluation_check')) {
    return 'Une des années des notes d\'évaluation n\'est pas autorisée.';
  }
  return msg;
}

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false },
    });

    const body = await req.json();

    // 1. Protection anti-robot (honeypot)
    if (body.website || body.site_web || body.hp_champ) {
      return jsonResponse({ error: 'Soumission rejetée.' }, 400);
    }

    // 2. Vérifier le type d'inscription et le jeton du lien public
    const typeInscription = String(body.type_inscription || '');
    if (!['ccs', 'agent_cs', 'directeur', 'enseignant'].includes(typeInscription)) {
      return jsonResponse({ error: 'Type d\'inscription invalide.' }, 400);
    }

    const token = String(body.token || '').trim();
    if (!token) {
      return jsonResponse({ error: 'Jeton d\'accès manquant. Utilisez le lien officiel communiqué.' }, 403);
    }

    const { data: lien, error: lienError } = await supabase
      .from('liens_publics')
      .select('jeton_hash, actif')
      .eq('type_inscription', typeInscription)
      .maybeSingle();

    if (lienError) throw lienError;
    if (!lien || !lien.actif || lien.jeton_hash === 'A_REMPLACER_AU_DEPLOIEMENT') {
      return jsonResponse({
        error: 'Ce lien d\'inscription n\'est pas actif. Contactez le service RH de la DDEMP.',
      }, 403);
    }

    const tokenHash = await sha256Hex(token);
    if (tokenHash !== lien.jeton_hash) {
      return jsonResponse({
        error: 'Lien d\'inscription invalide ou expiré. Demandez le lien en vigueur.',
      }, 403);
    }

    // 3. Vérifier les champs obligatoires communs
    const required = [
      'nom_prenoms', 'matricule', 'genre', 'date_naissance', 'telephone',
      'corps_grade', 'statut_actuel', 'fonction',
      'date_premiere_prise_service', 'date_arrivee_poste', 'date_arrivee_departement',
    ];
    for (const field of required) {
      if (!body[field] || String(body[field]).trim() === '') {
        return jsonResponse({ error: `Champ obligatoire manquant : ${field}` }, 400);
      }
    }

    if (!['M', 'F'].includes(body.genre)) {
      return jsonResponse({ error: 'Genre invalide (M ou F attendu).' }, 400);
    }

    // 4. Vérifier que les référentiels obligatoires sont configurés et que les valeurs choisies existent
    const typeFonction = (typeInscription === 'ccs' || typeInscription === 'agent_cs')
      ? 'fonction_bureau'
      : 'fonction_ecole';

    const { data: refs, error: refError } = await supabase
      .from('referentiels')
      .select('type, libelle')
      .eq('actif', true)
      .in('type', ['corps_grade', 'statut_actuel', 'statut_ancien', typeFonction]);

    if (refError) throw refError;

    const parType: Record<string, Set<string>> = {
      corps_grade: new Set(),
      statut_actuel: new Set(),
      statut_ancien: new Set(),
      [typeFonction]: new Set(),
    };
    for (const r of refs || []) {
      parType[r.type]?.add(r.libelle);
    }

    if (parType.corps_grade.size === 0 || parType.statut_actuel.size === 0 || parType[typeFonction].size === 0) {
      return jsonResponse({
        error: 'Les listes de référence (corps et grades, statuts, fonctions) doivent d\'abord être configurées par le service RH.',
      }, 400);
    }

    if (!parType.corps_grade.has(String(body.corps_grade).trim())) {
      return jsonResponse({ error: 'Corps et grade non reconnu dans le référentiel officiel.' }, 400);
    }
    if (!parType.statut_actuel.has(String(body.statut_actuel).trim())) {
      return jsonResponse({ error: 'Statut actuel non reconnu dans le référentiel officiel.' }, 400);
    }
    if (!parType[typeFonction].has(String(body.fonction).trim())) {
      return jsonResponse({ error: 'Fonction non reconnue dans le référentiel officiel.' }, 400);
    }
    if (body.statut_ancien && String(body.statut_ancien).trim() !== '' && parType.statut_ancien.size > 0) {
      if (!parType.statut_ancien.has(String(body.statut_ancien).trim())) {
        return jsonResponse({ error: 'Ancien statut non reconnu dans le référentiel officiel.' }, 400);
      }
    }

    // Nettoyer les notes d'évaluation (ne conserver que les valeurs non vides)
    const notesNettoyees: Record<string, string> = {};
    if (body.notes_evaluation && typeof body.notes_evaluation === 'object') {
      for (const [annee, val] of Object.entries(body.notes_evaluation)) {
        if (val !== null && val !== undefined && String(val).trim() !== '') {
          notesNettoyees[annee] = String(val).trim();
        }
      }
    }

    // 5. Validation spécifique et création de structure / compte selon le type
    let circonscriptionId: string | null = body.circonscription_id || null;
    let ecoleId: string | null = body.ecole_id || null;
    let ecoleClasseId: string | null = body.ecole_classe_id || null;
    let assureCours: boolean | null = null;
    let serviceOccupe: string | null = body.service_occupe ? String(body.service_occupe).trim() : null;
    let createdCircoId: string | null = null;
    let createdEcoleId: string | null = null;
    let createdAuthUserId: string | null = null;

    const cleanup = async () => {
      if (createdAuthUserId) {
        await supabase.auth.admin.deleteUser(createdAuthUserId).catch(() => {});
      }
      if (createdEcoleId) {
        await supabase.from('ecoles').delete().eq('id', createdEcoleId).catch(() => {});
      }
      if (createdCircoId) {
        await supabase.from('circonscriptions').delete().eq('id', createdCircoId).catch(() => {});
      }
    };

    try {
      if (typeInscription === 'ccs') {
        const email = String(body.email || '').trim().toLowerCase();
        const password = String(body.password || '');
        if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
          return jsonResponse({ error: 'Une adresse électronique valide est obligatoire pour créer votre accès CCS.' }, 400);
        }
        if (password.length < 8) {
          return jsonResponse({ error: 'Le mot de passe doit contenir au moins 8 caractères.' }, 400);
        }
        if (!serviceOccupe) {
          serviceOccupe = 'Direction de la circonscription';
        }

        const nouvelleCirco = String(body.nouvelle_circonscription || '').trim();
        if (!circonscriptionId && nouvelleCirco.length < 2) {
          return jsonResponse({ error: 'Indiquez le nom de la circonscription scolaire à créer ou sélectionnez-en une.' }, 400);
        }

        if (!circonscriptionId) {
          const norm = normaliserTexte(nouvelleCirco);
          const { data: existante } = await supabase
            .from('circonscriptions')
            .select('id')
            .eq('nom_normalise', norm)
            .maybeSingle();

          if (existante) {
            circonscriptionId = existante.id;
          } else {
            const { data: creee, error: circoErr } = await supabase
              .from('circonscriptions')
              .insert({ nom: nouvelleCirco })
              .select('id')
              .single();
            if (circoErr) throw circoErr;
            circonscriptionId = creee.id;
            createdCircoId = creee.id;
          }
        }

        // Vérifier qu'il n'y a pas déjà un CCS actif dans cette circonscription
        const { data: ccsExistant } = await supabase
          .from('personnel')
          .select('id')
          .eq('circonscription_id', circonscriptionId)
          .eq('type_agent', 'ccs')
          .is('supprime_le', null)
          .maybeSingle();

        if (ccsExistant) {
          await cleanup();
          return jsonResponse({ error: 'Cette circonscription scolaire dispose déjà d\'un CCS enregistré.' }, 409);
        }

        const { data: authData, error: authErr } = await supabase.auth.admin.createUser({
          email,
          password,
          email_confirm: true,
          user_metadata: { role: 'ccs', nom_affichage: String(body.nom_prenoms).trim() },
        });

        if (authErr || !authData.user) {
          await cleanup();
          return jsonResponse({
            error: authErr?.message?.includes('already')
              ? 'Cette adresse électronique est déjà associée à un compte.'
              : (authErr?.message || 'Impossible de créer le compte CCS.'),
          }, 400);
        }
        createdAuthUserId = authData.user.id;

        const { error: utilErr } = await supabase.from('utilisateurs').insert({
          id: createdAuthUserId,
          role: 'ccs',
          nom_affichage: String(body.nom_prenoms).trim(),
          email,
          circonscription_id: circonscriptionId,
          actif: true,
        });
        if (utilErr) throw utilErr;
      } else if (typeInscription === 'agent_cs') {
        if (!circonscriptionId) {
          return jsonResponse({ error: 'Veuillez sélectionner votre circonscription scolaire.' }, 400);
        }
        if (!serviceOccupe) {
          return jsonResponse({ error: 'Veuillez indiquer le service occupé au bureau de la circonscription.' }, 400);
        }
      } else if (typeInscription === 'directeur') {
        const email = String(body.email || '').trim().toLowerCase();
        const password = String(body.password || '');
        if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
          return jsonResponse({ error: 'Une adresse électronique valide est obligatoire pour créer votre accès Directeur.' }, 400);
        }
        if (password.length < 8) {
          return jsonResponse({ error: 'Le mot de passe doit contenir au moins 8 caractères.' }, 400);
        }
        if (!circonscriptionId) {
          return jsonResponse({ error: 'Veuillez sélectionner votre circonscription scolaire.' }, 400);
        }
        if (typeof body.assure_cours !== 'boolean') {
          return jsonResponse({ error: 'Veuillez indiquer si vous assurez un cours ou si vous êtes déchargé de cours.' }, 400);
        }
        assureCours = body.assure_cours;

        const ecoleNom = String(body.ecole_nom || '').trim();
        const typeEtab = String(body.type_etablissement || '');
        const classesIds: number[] = Array.isArray(body.classes_standard_ids)
          ? body.classes_standard_ids.map((x: unknown) => Number(x)).filter((x: number) => Number.isInteger(x))
          : [];

        if (!ecoleId) {
          if (ecoleNom.length < 2) {
            return jsonResponse({ error: 'Veuillez saisir le nom de votre école.' }, 400);
          }
          if (!['maternelle', 'primaire'].includes(typeEtab)) {
            return jsonResponse({ error: 'Type d\'établissement invalide (maternelle ou primaire).' }, 400);
          }
          if (classesIds.length === 0) {
            return jsonResponse({ error: 'Veuillez sélectionner au moins une classe ouverte dans votre école.' }, 400);
          }

          // Vérifier que les classes correspondent au type d'établissement
          const { data: standards, error: stdErr } = await supabase
            .from('classes_standards')
            .select('id, type_etablissement')
            .in('id', classesIds);
          if (stdErr) throw stdErr;
          if (!standards || standards.length !== classesIds.length || standards.some((s) => s.type_etablissement !== typeEtab)) {
            return jsonResponse({ error: 'Les classes sélectionnées ne correspondent pas au type d\'établissement.' }, 400);
          }

          const normEcole = normaliserTexte(ecoleNom);
          const { data: ecoleExistante } = await supabase
            .from('ecoles')
            .select('id, type_etablissement')
            .eq('circonscription_id', circonscriptionId)
            .eq('nom_normalise', normEcole)
            .maybeSingle();

          if (ecoleExistante) {
            const { data: dirExistant } = await supabase
              .from('personnel')
              .select('id')
              .eq('ecole_id', ecoleExistante.id)
              .eq('type_agent', 'directeur')
              .is('supprime_le', null)
              .maybeSingle();
            if (dirExistant) {
              return jsonResponse({ error: 'Cette école dispose déjà d\'un directeur actif dans cette circonscription.' }, 409);
            }
            ecoleId = ecoleExistante.id;
          } else {
            const { data: ecoleCreee, error: ecoleErr } = await supabase
              .from('ecoles')
              .insert({
                nom: ecoleNom,
                type_etablissement: typeEtab,
                circonscription_id: circonscriptionId,
              })
              .select('id')
              .single();
            if (ecoleErr) throw ecoleErr;
            ecoleId = ecoleCreee.id;
            createdEcoleId = ecoleCreee.id;
          }

          // Insérer les classes ouvertes pour l'école
          const { data: dejaClasses } = await supabase
            .from('ecole_classes')
            .select('id, classe_standard_id')
            .eq('ecole_id', ecoleId);

          const existantMap = new Map((dejaClasses || []).map((c) => [c.classe_standard_id, c.id]));
          const aInserer = classesIds
            .filter((cid) => !existantMap.has(cid))
            .map((cid) => ({ ecole_id: ecoleId, classe_standard_id: cid }));

          if (aInserer.length > 0) {
            const { error: ecErr } = await supabase.from('ecole_classes').insert(aInserer);
            if (ecErr) throw ecErr;
          }

          if (assureCours) {
            const classeTenueStandardId = Number(body.classe_standard_id);
            if (!classeTenueStandardId || !classesIds.includes(classeTenueStandardId)) {
              await cleanup();
              return jsonResponse({ error: 'La classe tenue par le directeur doit faire partie des classes ouvertes.' }, 400);
            }
            const { data: ecRow } = await supabase
              .from('ecole_classes')
              .select('id')
              .eq('ecole_id', ecoleId)
              .eq('classe_standard_id', classeTenueStandardId)
              .single();
            ecoleClasseId = ecRow.id;
          } else {
            ecoleClasseId = null;
          }
        } else if (assureCours && !ecoleClasseId) {
          return jsonResponse({ error: 'Veuillez sélectionner la classe tenue.' }, 400);
        }

        const { data: authData, error: authErr } = await supabase.auth.admin.createUser({
          email,
          password,
          email_confirm: true,
          user_metadata: { role: 'directeur', nom_affichage: String(body.nom_prenoms).trim() },
        });

        if (authErr || !authData.user) {
          await cleanup();
          return jsonResponse({
            error: authErr?.message?.includes('already')
              ? 'Cette adresse électronique est déjà associée à un compte.'
              : (authErr?.message || 'Impossible de créer le compte Directeur.'),
          }, 400);
        }
        createdAuthUserId = authData.user.id;

        const { error: utilErr } = await supabase.from('utilisateurs').insert({
          id: createdAuthUserId,
          role: 'directeur',
          nom_affichage: String(body.nom_prenoms).trim(),
          email,
          ecole_id: ecoleId,
          actif: true,
        });
        if (utilErr) throw utilErr;
      } else if (typeInscription === 'enseignant') {
        if (!circonscriptionId || !ecoleId || !ecoleClasseId) {
          return jsonResponse({ error: 'Veuillez sélectionner votre circonscription, votre école et votre classe.' }, 400);
        }
      }

      const estImmediat = typeInscription !== 'enseignant';
      const reference = genererReference(typeInscription);
      const maintenant = new Date().toISOString();

      const inscriptionPayload = {
        reference,
        type_inscription: typeInscription,
        statut: estImmediat ? 'confirmee' : 'en_attente',
        nom_prenoms: String(body.nom_prenoms).trim(),
        matricule: String(body.matricule).trim(),
        nom_epoux: body.nom_epoux ? String(body.nom_epoux).trim() : null,
        genre: body.genre,
        date_naissance: body.date_naissance,
        telephone: String(body.telephone).trim(),
        email: body.email ? String(body.email).trim().toLowerCase() : null,
        corps_grade: String(body.corps_grade).trim(),
        statut_actuel: String(body.statut_actuel).trim(),
        statut_ancien: body.statut_ancien ? String(body.statut_ancien).trim() : null,
        fonction: String(body.fonction).trim(),
        service_occupe: (typeInscription === 'ccs' || typeInscription === 'agent_cs') ? serviceOccupe : null,
        assure_cours: typeInscription === 'directeur' ? assureCours : null,
        date_premiere_prise_service: body.date_premiere_prise_service,
        date_arrivee_poste: body.date_arrivee_poste,
        date_arrivee_departement: body.date_arrivee_departement,
        departements_servis: body.departements_servis ? String(body.departements_servis).trim() : null,
        annee_cap: body.annee_cap ? parseInt(String(body.annee_cap), 10) : null,
        notes_evaluation: notesNettoyees,
        observations: body.observations ? String(body.observations).trim() : null,
        est_ccs: typeInscription === 'ccs',
        circonscription_id: circonscriptionId,
        ecole_id: (typeInscription === 'directeur' || typeInscription === 'enseignant') ? ecoleId : null,
        ecole_classe_id: (typeInscription === 'enseignant' || (typeInscription === 'directeur' && assureCours))
          ? ecoleClasseId
          : null,
        utilisateur_id: createdAuthUserId,
        decide_le: estImmediat ? maintenant : null,
      };

      const { data: insRow, error: insError } = await supabase
        .from('inscriptions')
        .insert(inscriptionPayload)
        .select('id, reference, statut, cree_le')
        .single();

      if (insError) {
        await cleanup();
        return jsonResponse({ error: traduireErreurSql(insError.message) }, 400);
      }

      if (estImmediat) {
        const { data: persRow, error: persError } = await supabase
          .from('personnel')
          .insert({
            inscription_id: insRow.id,
            type_agent: typeInscription,
            nom_prenoms: inscriptionPayload.nom_prenoms,
            matricule: inscriptionPayload.matricule,
            nom_epoux: inscriptionPayload.nom_epoux,
            genre: inscriptionPayload.genre,
            date_naissance: inscriptionPayload.date_naissance,
            telephone: inscriptionPayload.telephone,
            email: inscriptionPayload.email,
            corps_grade: inscriptionPayload.corps_grade,
            statut_actuel: inscriptionPayload.statut_actuel,
            statut_ancien: inscriptionPayload.statut_ancien,
            fonction: inscriptionPayload.fonction,
            service_occupe: inscriptionPayload.service_occupe,
            assure_cours: inscriptionPayload.assure_cours,
            date_premiere_prise_service: inscriptionPayload.date_premiere_prise_service,
            date_arrivee_poste: inscriptionPayload.date_arrivee_poste,
            date_arrivee_departement: inscriptionPayload.date_arrivee_departement,
            departements_servis: inscriptionPayload.departements_servis,
            annee_cap: inscriptionPayload.annee_cap,
            notes_evaluation: inscriptionPayload.notes_evaluation,
            observations: inscriptionPayload.observations,
            est_ccs: inscriptionPayload.est_ccs,
            circonscription_id: inscriptionPayload.circonscription_id,
            ecole_id: inscriptionPayload.ecole_id,
            ecole_classe_id: inscriptionPayload.ecole_classe_id,
            valide_par: null,
            valide_le: maintenant,
          })
          .select('id')
          .single();

        if (persError) {
          await supabase.from('inscriptions').delete().eq('id', insRow.id).catch(() => {});
          await cleanup();
          return jsonResponse({ error: traduireErreurSql(persError.message) }, 400);
        }

        if (createdAuthUserId) {
          await supabase
            .from('utilisateurs')
            .update({ personnel_id: persRow.id })
            .eq('id', createdAuthUserId);
        }

        await supabase.from('journal_actions').insert({
          acteur_type: 'public',
          acteur_id: createdAuthUserId,
          action: `inscription_${typeInscription}_immediate`,
          cible_type: 'personnel',
          cible_id: persRow.id,
          details: { reference: insRow.reference, type_inscription: typeInscription },
        });

        return jsonResponse({
          reference: insRow.reference,
          statut: 'confirmee',
          compte_active: createdAuthUserId !== null,
          message: createdAuthUserId
            ? 'Inscription enregistrée et compte activé immédiatement. Vous pouvez vous connecter.'
            : 'Inscription enregistrée immédiatement dans les effectifs de la circonscription.',
        });
      }

      // Enseignant : en attente de validation par le directeur
      await supabase.from('journal_actions').insert({
        acteur_type: 'public',
        acteur_id: null,
        action: 'soumission_enseignant',
        cible_type: 'inscription',
        cible_id: insRow.id,
        details: { reference: insRow.reference, ecole_id: ecoleId },
      });

      return jsonResponse({
        reference: insRow.reference,
        statut: 'en_attente',
        compte_active: false,
        message: 'Votre fiche a bien été soumise. Elle est en attente de confirmation par le directeur de votre école.',
      });
    } catch (innerErr) {
      await cleanup();
      const msg = innerErr instanceof Error ? innerErr.message : 'Erreur lors de l\'enregistrement';
      return jsonResponse({ error: traduireErreurSql(msg) }, 400);
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erreur interne du serveur';
    return jsonResponse({ error: message }, 500);
  }
});
