import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.50.0';
import * as crypto from 'https://deno.land/std@0.224.0/crypto/mod.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
};

// Vérification du jeton public (§3.5)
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

    const url = new URL(req.url);
    const type = url.searchParams.get('type') || 'circonscriptions';
    const token = url.searchParams.get('token') || null;

    // Validation du jeton pour les données nécessitant un lien public (§3.5)
    if (type !== 'classes-standards' && type !== 'referentiels' && type !== 'annees_evaluation') {
      if (!token) {
        return new Response(
          JSON.stringify({ error: 'Jeton de lien manquant' }),
          { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
        );
      }
      const lienValide = await validerTokenPublic(supabase, 'enseignant', token);
      if (!lienValide) {
        return new Response(
          JSON.stringify({ error: 'Jeton invalide ou expiré' }),
          { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
        );
      }
    }

    if (type === 'circonscriptions') {
      const { data, error } = await supabase
        .from('circonscriptions')
        .select('id, nom')
        .eq('actif', true)
        .order('nom');

      if (error) throw error;
      return new Response(
        JSON.stringify({ circonscriptions: data || [] }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    if (type === 'ecoles') {
      const circonscriptionId = url.searchParams.get('circonscription_id');
      if (!circonscriptionId) {
        return new Response(
          JSON.stringify({ error: 'circonscription_id requis' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
        );
      }

      const { data, error } = await supabase
        .from('ecoles')
        .select('id, nom, type_etablissement')
        .eq('circonscription_id', circonscriptionId)
        .eq('actif', true)
        .order('nom');

      if (error) throw error;
      return new Response(
        JSON.stringify({ ecoles: data || [] }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    if (type === 'classes') {
      const ecoleId = url.searchParams.get('ecole_id');
      if (!ecoleId) {
        return new Response(
          JSON.stringify({ error: 'ecole_id requis' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
        );
      }

      const { data, error } = await supabase
        .from('ecole_classes')
        .select(`
          id,
          classe_standard_id,
          classes_standards ( code, libelle, type_etablissement, ordre )
        `)
        .eq('ecole_id', ecoleId);

      if (error) throw error;

      // Trier côté code car .order('classes_standards.ordre') est invalide en v2
      const classesTriees = (data || []).sort((a: any, b: any) => {
        const ordreA = a.classes_standards?.ordre ?? 0;
        const ordreB = b.classes_standards?.ordre ?? 0;
        return ordreA - ordreB;
      });

      return new Response(
        JSON.stringify({ classes: classesTriees }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    if (type === 'classes-standards') {
      const typeEtab = url.searchParams.get('type_etablissement');
      const query = supabase
        .from('classes_standards')
        .select('id, code, libelle, type_etablissement, ordre')
        .order('ordre');

      if (typeEtab) {
        query.eq('type_etablissement', typeEtab);
      }

      const { data, error } = await query;
      if (error) throw error;
      return new Response(
        JSON.stringify({ classes: data || [] }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    if (type === 'referentiels') {
      const { data, error } = await supabase
        .from('referentiels')
        .select('type, libelle, categorie, ordre')
        .eq('actif', true)
        .order('ordre');

      if (error) throw error;
      return new Response(
        JSON.stringify({ referentiels: data || [] }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    if (type === 'annees_evaluation') {
      const { data, error } = await supabase
        .from('annees_evaluation')
        .select('annee, ordre')
        .eq('actif', true)
        .order('ordre');

      if (error) throw error;
      return new Response(
        JSON.stringify({ annees_evaluation: data || [] }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    return new Response(
      JSON.stringify({ error: 'Type inconnu' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err.message || 'Erreur interne du serveur' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  }
});
