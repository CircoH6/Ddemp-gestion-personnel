import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.50.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const TYPES_VALIDES = ['rh', 'ccs', 'agent_cs', 'directeur', 'enseignant'] as const;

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

function construireChemin(typeInscription: string, token: string): string {
  const routes: Record<string, string> = {
    rh: `/rh?invite=${token}`,
    ccs: `/inscription/ccs/${token}`,
    agent_cs: `/inscription/agent-cs/${token}`,
    directeur: `/inscription/directeur/${token}`,
    enseignant: `/inscription/enseignant/${token}`,
  };
  return routes[typeInscription] || `/`;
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
      return jsonResponse({ error: 'Accès réservé au RH' }, 403);
    }

    const body = await req.json();
    const action = String(body.action || 'regenerer');

    if (action === 'lister') {
      const { data: liens, error } = await supabase
        .from('liens_publics')
        .select('type_inscription, actif, modifie_le, jeton_hash')
        .order('type_inscription');
      if (error) throw error;

      return jsonResponse({
        liens: (liens || []).map((l) => ({
          type_inscription: l.type_inscription,
          actif: l.actif,
          modifie_le: l.modifie_le,
          configure: l.jeton_hash !== 'A_REMPLACER_AU_DEPLOIEMENT',
        })),
      });
    }

    const typeInscription = String(body.type_inscription || '');
    if (!TYPES_VALIDES.includes(typeInscription as (typeof TYPES_VALIDES)[number])) {
      return jsonResponse({
        error: 'Type de lien invalide (rh, ccs, agent_cs, directeur, enseignant).',
      }, 400);
    }

    if (action === 'basculer') {
      const actif = Boolean(body.actif);
      const { error: updErr } = await supabase
        .from('liens_publics')
        .update({ actif, modifie_le: new Date().toISOString() })
        .eq('type_inscription', typeInscription);
      if (updErr) throw updErr;

      await supabase.from('journal_actions').insert({
        acteur_type: 'utilisateur',
        acteur_id: user.id,
        action: actif ? 'activer_lien' : 'desactiver_lien',
        cible_type: 'lien_public',
        details: { type_inscription },
      });

      return jsonResponse({
        type_inscription,
        actif,
        message: actif ? 'Lien activé.' : 'Lien désactivé.',
      });
    }

    // Régénération d'un nouveau jeton (32 octets aléatoires -> 64 caractères hex)
    const tokenBytes = crypto.getRandomValues(new Uint8Array(32));
    const token = Array.from(tokenBytes)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
    const jetonHash = await sha256Hex(token);

    const { error: upsertError } = await supabase
      .from('liens_publics')
      .upsert(
        {
          type_inscription: typeInscription,
          jeton_hash: jetonHash,
          actif: true,
          modifie_le: new Date().toISOString(),
        },
        { onConflict: 'type_inscription' },
      );

    if (upsertError) throw upsertError;

    const chemin = construireChemin(typeInscription, token);
    const origin = typeof body.origin === 'string' ? body.origin.replace(/\/$/, '') : '';
    const lienComplet = origin ? `${origin}${chemin}` : chemin;

    await supabase.from('journal_actions').insert({
      acteur_type: 'utilisateur',
      acteur_id: user.id,
      action: 'regenerer_lien',
      cible_type: 'lien_public',
      cible_id: null,
      details: { type_inscription },
    });

    return jsonResponse({
      type_inscription,
      chemin,
      lien: lienComplet,
      token,
      message: 'Lien régénéré. L\'ancien jeton n\'est plus valide.',
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erreur interne du serveur';
    return jsonResponse({ error: message }, 500);
  }
});
