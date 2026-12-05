import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.50.0';
import * as crypto from 'https://deno.land/std@0.224.0/crypto/mod.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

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
    const { type_inscription } = body;

    if (!type_inscription || !['bureau_cs', 'directeur', 'enseignant'].includes(type_inscription)) {
      return new Response(
        JSON.stringify({ error: "Type d'inscription requis (bureau_cs, directeur, enseignant)" }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    // Générer un nouveau jeton aléatoire (32 octets)
    const tokenBytes = crypto.getRandomValues(new Uint8Array(32));
    const token = Array.from(tokenBytes)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');

    // Calculer le hash SHA-256 du jeton (format identique utilisé lors de la vérification)
    const hashBuffer = await crypto.subtle.digest('SHA-256', tokenBytes);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const jetonHash = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');

    // Mettre à jour ou insérer le lien public
    const { error: upsertError } = await supabase
      .from('liens_publics')
      .upsert({
        type_inscription,
        jeton_hash: jetonHash,
        actif: true,
        modifie_le: new Date().toISOString(),
      }, { onConflict: 'type_inscription' });

    if (upsertError) throw upsertError;

    // Construire l'adresse complète du lien via APP_URL / SITE_URL avec repli sur l'origine requête
    const appUrl = Deno.env.get('APP_URL') || Deno.env.get('SITE_URL') || `${new URL(req.url).origin}`;
    const lienComplet = `${appUrl}/inscription-${type_inscription}.html?token=${token}`;

    // Tracer l'action
    await supabase.from('journal_actions').insert({
      acteur_type: 'utilisateur',
      acteur_id: user.id,
      action: 'regenerer_lien',
      cible_type: 'lien_public',
      cible_id: null,
      details: { type_inscription },
    });

    return new Response(
      JSON.stringify({
        type_inscription,
        lien: lienComplet,
        token,
        message: 'Lien régénéré. L ancien jeton n est plus valide.',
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
