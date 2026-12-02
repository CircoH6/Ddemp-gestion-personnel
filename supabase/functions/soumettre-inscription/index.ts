import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.50.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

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
        JSON.stringify({ error: 'Type d\'inscription invalide' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    // Normaliser le matricule (majuscules, sans espaces/tirets/points)
    const matriculeNormalise = String(body.matricule)
      .toUpperCase()
      .replace(/[^A-Za-z0-9]/g, '');

    // Générer une référence de lecture publique
    const reference = `DDEMP-${new Date().getFullYear()}-${Math.floor(Math.random() * 1000000).toString().padStart(6, '0')}`;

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
      assure_cours: body.assure_cours ?? null,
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

    // Si l'inscription est pour un CCS ou un directeur, créer le compte utilisateur
    if (body.type_inscription === 'bureau_cs' && body.est_ccs) {
      // Le compte sera activé par le RH lors de la confirmation
      await supabase.from('utilisateurs').insert({
        id: body.utilisateur_id || crypto.randomUUID(),
        role: 'ccs',
        nom_affichage: body.nom_prenoms,
        email: body.email || null,
        circonscription_id: body.circonscription_id,
        actif: false,
      });
    } else if (body.type_inscription === 'directeur') {
      await supabase.from('utilisateurs').insert({
        id: body.utilisateur_id || crypto.randomUUID(),
        role: 'directeur',
        nom_affichage: body.nom_prenoms,
        email: body.email || null,
        ecole_id: body.ecole_id,
        actif: false,
      });
    }

    return new Response(
      JSON.stringify({
        reference: data.reference,
        statut: data.statut,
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
