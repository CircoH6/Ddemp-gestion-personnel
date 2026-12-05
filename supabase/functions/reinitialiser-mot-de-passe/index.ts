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

function genererMotDePasseProvisoire(): string {
  const caracteres = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  const octets = new Uint8Array(12);
  crypto.getRandomValues(octets);
  let mdp = '';
  for (let i = 0; i < octets.length; i++) {
    mdp += caracteres.charAt(octets[i] % caracteres.length);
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

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return jsonResponse({ error: 'Authentification requise' }, 401);
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser(
      authHeader.replace('Bearer ', ''),
    );

    if (authError || !user) {
      return jsonResponse({ error: 'Utilisateur non authentifié' }, 401);
    }

    const { data: utilisateur, error: userError } = await supabase
      .from('utilisateurs')
      .select('role, actif')
      .eq('id', user.id)
      .single();

    if (userError || !utilisateur || utilisateur.role !== 'rh' || !utilisateur.actif) {
      return jsonResponse({ error: 'Réservé au RH' }, 403);
    }

    const body = await req.json();
    const { utilisateur_id } = body;

    if (!utilisateur_id) {
      return jsonResponse({ error: 'utilisateur_id requis' }, 400);
    }

    const { data: cible, error: cibleError } = await supabase
      .from('utilisateurs')
      .select('id, role, nom_affichage, email')
      .eq('id', utilisateur_id)
      .single();

    if (cibleError || !cible) {
      return jsonResponse({ error: 'Compte introuvable' }, 404);
    }

    const nouveauMotDePasse = genererMotDePasseProvisoire();

    const { error: updateError } = await supabase.auth.admin.updateUserById(
      utilisateur_id,
      { password: nouveauMotDePasse },
    );

    if (updateError) throw updateError;

    await supabase.from('journal_actions').insert({
      acteur_type: 'utilisateur',
      acteur_id: user.id,
      action: 'reinitialiser_mot_de_passe',
      cible_type: 'utilisateur',
      cible_id: utilisateur_id,
      details: { role_cible: cible.role },
    });

    return jsonResponse({
      utilisateur_id: cible.id,
      nom_affichage: cible.nom_affichage,
      mot_de_passe_provisoire: nouveauMotDePasse,
      message: 'Mot de passe réinitialisé. Communiquez ce mot de passe à l\'utilisateur de manière sécurisée.',
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erreur interne du serveur';
    return jsonResponse({ error: message }, 500);
  }
});
