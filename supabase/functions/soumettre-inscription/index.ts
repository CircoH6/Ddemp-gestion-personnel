import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.50.0';
import * as crypto from 'https://deno.land/std@0.224.0/crypto/mod.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

// Honeypot anti-robot : champ caché que les robots remplissent mais pas un humain
function estHoneypotRempli(body: any): boolean {
  const honeypotFields = ['website', 'url', 'homepage', 'confirm_email', 'confirm_password'];
  return honeypotFields.some((field) => body[field] && String(body[field]).trim().length > 0);
}

// Vérification du jeton public contre la table liens_publics (§3.5)
async function validerTokenPublic(supabase: any, typeInscription: string, token: string): Promise<boolean> {
  try {
    const { data: lien, error } = await supabase
      .from('liens_publics')
      .select('jeton_hash, actif')
      .eq('type_inscription', typeInscription)
      .single();
    if (error || !lien || !lien.actif) return false;
    const tokenBytes = new TextEncoder().encode(token);
    const hashBuffer = await crypto.subtle.digest('SHA-256', tokenBytes);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const jetonHashCalcule = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
    return jetonHashCalcule === lien.jeton_hash;
  } catch {
    return false;
  }
}

// Rate limiting simple par adresse IP (fenêtre glissante en mémoire)
const envoisParIp = new Map<string, { count: number; premiereRequete: number }>();
const LIMITE_ENVOIS_PAR_IP = 10;
const FENETRE_RATE_LIMIT_MS = 60 * 60 * 1000; // 1 heure

function verifierRateLimit(ip: string): boolean {
  const maintenant = Date.now();
  const entree = envoisParIp.get(ip);
  if (!entree || maintenant - entree.premiereRequete > FENETRE_RATE_LIMIT_MS) {
    envoisParIp.set(ip, { count: 1, premiereRequete: maintenant });
    return true;
  }
  if (entree.count >= LIMITE_ENVOIS_PAR_IP) return false;
  entree.count += 1;
  return true;
}

function genererReference(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(4));
  const valeur = Array.from(bytes)
    .map((b) => b.toString(10).padStart(3, '0'))
    .join('')
    .slice(0, 6);
  return `DDEMP-${new Date().getFullYear()}-${valeur.padStart(6, '0')}`;
}

serve(async (req: Request) => {
  // Gérer les requêtes OPTIONS (preflight CORS)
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

    // Honeypot anti-robot
    if (estHoneypotRempli(body)) {
      return new Response(
        JSON.stringify({ error: 'Requête invalide' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    // Rate limiting par adresse IP
    const ip = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'inconnu';
    if (!verifierRateLimit(ip)) {
      return new Response(
        JSON.stringify({ error: 'Trop de requêtes. Veuillez réessayer plus tard.' }),
        { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    // Récupérer le token depuis le body (transmis via le lien public)
    const token = body.token || null;

    // Validation des champs obligatoires
    const required = [
      'type_inscription', 'nom_prenoms', 'matricule', 'genre',
      'date_naissance', 'date_premiere_prise_service', 'date_arrivee_poste',
      'date_arrivee_departement', 'corps_grade', 'statut_actuel',
      'fonction', 'telephone',
    ];
    for (const field of required) {
      if (!body[field]) {
        return new Response(
          JSON.stringify({ error: `Champ obligatoire manquant : ${field}` }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
        );
      }
    }

    // Valider le type d'inscription
    if (!['bureau_cs', 'directeur', 'enseignant'].includes(body.type_inscription)) {
      return new Response(
        JSON.stringify({ error: "Type d'inscription invalide" }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    // Valider le jeton public (§3.5)
    if (!token) {
      return new Response(
        JSON.stringify({ error: 'Jeton de lien manquant' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const tokenValide = await validerTokenPublic(supabase, body.type_inscription, token);
    if (!tokenValide) {
      return new Response(
        JSON.stringify({ error: 'Jeton invalide ou expiré' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    // Normaliser le matricule (majuscules, sans espaces/tirets/points)
    const matriculeNormalise = String(body.matricule)
      .toUpperCase()
      .replace(/[^A-Za-z0-9]/g, '');

    // Générer une référence de lecture publique (aléatoire cryptographiquement sûr)
    const reference = genererReference();

    // Préparer les données d'insertion
    const insertData: Record<string, unknown> = {
      reference,
      type_inscription: body.type_inscription,
      statut: 'en_attente',
      nom_prenoms: body.nom_prenoms.trim(),
      matricule: body.matricule.trim(),
      matricule_normalise: matriculeNormalise,
      nom_epoux: body.nom_epoux?.trim() || null,
      genre: body.genre,
      date_naissance: body.date_naissance,
      telephone: body.telephone.trim(),
      email: body.email?.trim() || null,
      corps_grade: body.corps_grade.trim(),
      statut_actuel: body.statut_actuel.trim(),
      statut_ancien: body.statut_ancien?.trim() || null,
      fonction: body.fonction.trim(),
      service_occupe: body.service_occupe?.trim() || null,
      assure_cours: body.assure_cours === true || body.assure_cours === 'true' ? true : null,
      date_premiere_prise_service: body.date_premiere_prise_service,
      date_arrivee_poste: body.date_arrivee_poste,
      date_arrivee_departement: body.date_arrivee_departement,
      departements_servis: body.departements_servis?.trim() || null,
      annee_cap: body.annee_cap ? parseInt(String(body.annee_cap)) : null,
      notes_evaluation: body.notes_evaluation ?? {},
      observations: body.observations?.trim() || null,
      est_ccs: body.est_ccs === true || body.est_ccs === 'true',
    };

    // Affectation selon le type
    if (body.type_inscription === 'bureau_cs') {
      insertData.ecole_id = null;
      insertData.ecole_classe_id = null;
      insertData.assure_cours = null;
      insertData.circonscription_id = body.circonscription_id;
    } else if (body.type_inscription === 'directeur') {
      insertData.ecole_id = body.ecole_id;
      insertData.circonscription_id = body.circonscription_id;
      insertData.ecole_classe_id = body.assure_cours ? body.ecole_classe_id : null;
    } else if (body.type_inscription === 'enseignant') {
      insertData.ecole_id = body.ecole_id;
      insertData.ecole_classe_id = body.ecole_classe_id;
      insertData.circonscription_id = body.circonscription_id;
    }

    // Insérer l'inscription
    const { data, error } = await supabase
      .from('inscriptions')
      .insert(insertData)
      .select('id, reference, statut, cree_le')
      .single();

    if (error) {
      // Gérer les erreurs de contrainte (doublon de matricule, etc.)
      return new Response(
        JSON.stringify({ error: error.message || 'Erreur lors de l\'enregistrement' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    // Pour le CCS et le directeur : créer le compte auth d'abord, puis stocker l'id dans utilisateurs et inscriptions
    let utilisateurId: string | null = null;

    if ((body.type_inscription === 'bureau_cs' && body.est_ccs) || body.type_inscription === 'directeur') {
      const email = body.email?.trim();
      const password = body.mot_de_passe || null;

      if (!email) {
        return new Response(
          JSON.stringify({ error: 'Adresse électronique requise pour créer un compte' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
        );
      }

      // Créer le compte via l'API admin (l'id sera le même que auth.users(id))
      const { data: authData, error: authError } = await supabase.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: {
          nom_affichage: body.nom_prenoms,
          role: body.type_inscription === 'bureau_cs' ? 'ccs' : 'directeur',
        },
      });

      if (authError || !authData?.user) {
        return new Response(
          JSON.stringify({ error: authError?.message || 'Impossible de créer le compte utilisateur' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
        );
      }

      utilisateurId = authData.user.id;

      // Insérer dans la table utilisateurs (id référencie auth.users(id))
      const roleUtilisateur = body.type_inscription === 'bureau_cs' ? 'ccs' : 'directeur';
      const { error: userInsertError } = await supabase.from('utilisateurs').insert({
        id: utilisateurId,
        role: roleUtilisateur,
        nom_affichage: body.nom_prenoms,
        email,
        circonscription_id: body.type_inscription === 'bureau_cs' ? body.circonscription_id : null,
        ecole_id: body.type_inscription === 'directeur' ? body.ecole_id : null,
        actif: false, // activé par le RH / CCS lors de decider_inscription
      });

      if (userInsertError) {
        // Si l'insertion échoue, supprimer le compte auth créé pour éviter les orphelins
        await supabase.auth.admin.deleteUser(utilisateurId);
        return new Response(
          JSON.stringify({ error: userInsertError.message || 'Erreur lors de la création du compte' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
        );
      }

      // Mettre à jour l'inscription avec l'user_id
      const { error: updateInscriptionError } = await supabase
        .from('inscriptions')
        .update({ utilisateur_id: utilisateurId })
        .eq('id', data.id);

      if (updateInscriptionError) {
        return new Response(
          JSON.stringify({ error: updateInscriptionError.message || 'Erreur lors de la mise à jour de l\'inscription' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
        );
      }

      // Journaliser la création du compte
      await supabase.from('journal_actions').insert({
        acteur_type: 'public',
        acteur_id: null,
        action: 'creation_compte_utilisateur',
        cible_type: 'utilisateur',
        cible_id: utilisateurId,
        details: { role: roleUtilisateur, type_inscription: body.type_inscription },
      });
    }

    // Journaliser la soumission d'inscription
    await supabase.from('journal_actions').insert({
      acteur_type: 'public',
      acteur_id: utilisateurId || null,
      action: 'soumission_inscription',
      cible_type: 'inscription',
      cible_id: data.id,
      details: { reference: data.reference, type_inscription: body.type_inscription },
    });

    return new Response(
      JSON.stringify({
        reference: data.reference,
        statut: data.statut,
        utilisateur_id: utilisateurId,
        message: 'Inscription enregistrée avec succès. En attente de validation.',
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err.message || 'Erreur interne du serveur' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  }
});
