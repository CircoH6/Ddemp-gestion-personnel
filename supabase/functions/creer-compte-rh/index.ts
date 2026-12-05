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

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    const bootstrapSecret = Deno.env.get('RH_BOOTSTRAP_CODE') ?? '';
    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false },
    });

    const body = await req.json();
    const nomAffichage = String(body.nom_affichage || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const codeAcces = String(body.code_acces || '').trim();

    if (nomAffichage.length < 2) {
      return jsonResponse({ error: 'Le nom complet est obligatoire.' }, 400);
    }
    if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      return jsonResponse({ error: 'Adresse électronique invalide.' }, 400);
    }
    if (password.length < 8) {
      return jsonResponse({ error: 'Le mot de passe doit contenir au moins 8 caractères.' }, 400);
    }
    if (!codeAcces) {
      return jsonResponse({ error: 'Le code ou jeton d\'autorisation RH est obligatoire.' }, 403);
    }

    // Vérifier l'autorisation :
    // 1) Jeton d'invitation RH actif dans liens_publics ('rh')
    // 2) Ou code d'amorçage RH_BOOTSTRAP_CODE uniquement s'il n'existe encore aucun compte RH actif
    const { count: rhCount, error: countErr } = await supabase
      .from('utilisateurs')
      .select('id', { count: 'exact', head: true })
      .eq('role', 'rh')
      .eq('actif', true);
    if (countErr) throw countErr;

    const { data: lienRh, error: lienErr } = await supabase
      .from('liens_publics')
      .select('jeton_hash, actif')
      .eq('type_inscription', 'rh')
      .maybeSingle();
    if (lienErr) throw lienErr;

    const codeHash = await sha256Hex(codeAcces);
    const jetonValide = Boolean(
      lienRh &&
        lienRh.actif &&
        lienRh.jeton_hash !== 'A_REMPLACER_AU_DEPLOIEMENT' &&
        lienRh.jeton_hash === codeHash,
    );

    const bootstrapValide = Boolean(
      (rhCount ?? 0) === 0 &&
        bootstrapSecret.length >= 8 &&
        codeAcces === bootstrapSecret,
    );

    if (!jetonValide && !bootstrapValide) {
      return jsonResponse({
        error: 'Code ou lien d\'invitation RH invalide ou désactivé.',
      }, 403);
    }

    const { data: authData, error: authErr } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { role: 'rh', nom_affichage: nomAffichage },
    });

    if (authErr || !authData.user) {
      return jsonResponse({
        error: authErr?.message?.includes('already')
          ? 'Cette adresse électronique est déjà utilisée.'
          : (authErr?.message || 'Impossible de créer le compte RH.'),
      }, 400);
    }

    const { error: insertErr } = await supabase.from('utilisateurs').insert({
      id: authData.user.id,
      role: 'rh',
      nom_affichage: nomAffichage,
      email,
      actif: true,
    });

    if (insertErr) {
      await supabase.auth.admin.deleteUser(authData.user.id).catch(() => {});
      throw insertErr;
    }

    await supabase.from('journal_actions').insert({
      acteur_type: 'utilisateur',
      acteur_id: authData.user.id,
      action: 'creation_compte_rh',
      cible_type: 'utilisateur',
      cible_id: authData.user.id,
      details: { mode: bootstrapValide ? 'amorcage' : 'invitation' },
    });

    return jsonResponse({
      utilisateur_id: authData.user.id,
      email,
      nom_affichage: nomAffichage,
      message: 'Compte RH créé et activé. Vous pouvez maintenant vous connecter.',
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erreur interne du serveur';
    return jsonResponse({ error: message }, 500);
  }
});
