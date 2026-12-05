import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.50.0';
import * as crypto from 'https://deno.land/std@0.224.0/crypto/mod.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function estUuidValide(id: string): boolean {
  return UUID_REGEX.test(id);
}

function genererMotDeProvisoire(): string {
  const caracteres = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  let mdp = '';
  for (let i = 0; i < 10; i++) {
    mdp += caracteres.charAt(bytes[i] % caracteres.length);
  }
  return mdp;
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

    // Vérifier l'authentification et le rôle RH
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Authentification requise' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser(
      authHeader.replace('Bearer ', ''),
    );

    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Utilisateur non authentifié' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    // Vérifier que l'utilisateur est RH
    const { data: utilisateur, error: userError } = await supabase
      .from('utilisateurs')
      .select('role, actif')
      .eq('id', user.id)
      .single();

    if (userError || !utilisateur || utilisateur.role !== 'rh' || !utilisateur.actif) {
      return new Response(
        JSON.stringify({ error: 'Réservé au RH' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const body = await req.json();
    const { utilisateur_id } = body;

    if (!utilisateur_id) {
      return new Response(
        JSON.stringify({ error: 'utilisateur_id requis' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    if (!estUuidValide(utilisateur_id)) {
      return new Response(
        JSON.stringify({ error: 'Identifiant utilisateur invalide (UUID attendu)' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    // Vérifier que le compte cible existe
    const { data: cible, error: cibleError } = await supabase
      .from('utilisateurs')
      .select('id, role, nom_affichage, email')
      .eq('id', utilisateur_id)
      .single();

    if (cibleError || !cible) {
      return new Response(
        JSON.stringify({ error: 'Compte introuvable' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    // Générer un mot de passe provisoire
    const nouveauMotDePasse = genererMotDeProvisoire();

    // Mettre à jour le mot de passe via l'auth admin API
    const { error: updateError } = await supabase.auth.admin.updateUserById(
      utilisateur_id,
      { password: nouveauMotDePasse },
    );

    if (updateError) throw updateError;

    // Tracer l'action
    await supabase.from('journal_actions').insert({
      acteur_type: 'utilisateur',
      acteur_id: user.id,
      action: 'reinitialiser_mot_de_passe',
      cible_type: 'utilisateur',
      cible_id: utilisateur_id,
      details: { role_cible: cible.role },
    });

    return new Response(
      JSON.stringify({
        utilisateur_id: cible.id,
        nom_affichage: cible.nom_affichage,
        mot_de_passe_provisoire: nouveauMotDePasse,
        message: 'Mot de passe réinitialisé. Communiquez ce mot de passe à l\'utilisateur de manière sécurisée.',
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
