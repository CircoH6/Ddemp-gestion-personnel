import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.50.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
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

    const url = new URL(req.url);
    const type = url.searchParams.get('type') || 'circonscriptions';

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
        .eq('ecole_id', ecoleId)
        .order('classes_standards.ordre');

      if (error) throw error;
      return new Response(
        JSON.stringify({ classes: data || [] }),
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
