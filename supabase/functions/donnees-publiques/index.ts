import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.50.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
};

async function sha256Hex(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const hashBuffer = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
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

    if (type === 'verifier-lien') {
      const typeInscription = url.searchParams.get('type_inscription') || '';
      const token = (url.searchParams.get('token') || '').trim();

      if (!['rh', 'ccs', 'agent_cs', 'directeur', 'enseignant'].includes(typeInscription)) {
        return jsonResponse({ valide: false, raison: 'Type de lien inconnu.' }, 400);
      }

      if (!token) {
        return jsonResponse({ valide: false, raison: 'Jeton d\'accès manquant dans le lien.' });
      }

      const { data: lien, error } = await supabase
        .from('liens_publics')
        .select('jeton_hash, actif')
        .eq('type_inscription', typeInscription)
        .maybeSingle();

      if (error) throw error;
      if (!lien || !lien.actif || lien.jeton_hash === 'A_REMPLACER_AU_DEPLOIEMENT') {
        return jsonResponse({
          valide: false,
          raison: 'Ce lien n\'est pas actif. Veuillez contacter le service RH de la DDEMP.',
        });
      }

      const tokenHash = await sha256Hex(token);
      const valide = lien.jeton_hash === tokenHash;
      return jsonResponse({
        valide,
        raison: valide ? null : 'Ce lien est invalide ou a été remplacé par un nouveau lien.',
      });
    }

    if (type === 'bootstrap-status') {
      const { count, error } = await supabase
        .from('utilisateurs')
        .select('id', { count: 'exact', head: true })
        .eq('role', 'rh')
        .eq('actif', true);

      if (error) throw error;
      return jsonResponse({ rh_existe: (count ?? 0) > 0 });
    }

    if (type === 'circonscriptions') {
      const { data: circos, error } = await supabase
        .from('circonscriptions')
        .select('id, nom')
        .eq('actif', true)
        .order('nom');

      if (error) throw error;

      const { data: ccsActifs, error: ccsError } = await supabase
        .from('personnel')
        .select('circonscription_id')
        .eq('type_agent', 'ccs')
        .eq('est_ccs', true)
        .is('supprime_le', null);

      if (ccsError) throw ccsError;

      const ccsSet = new Set((ccsActifs || []).map((row) => row.circonscription_id));
      const circonscriptions = (circos || []).map((c) => ({
        ...c,
        ccs_actif: ccsSet.has(c.id),
      }));

      return jsonResponse({ circonscriptions });
    }

    if (type === 'ecoles') {
      const circonscriptionId = url.searchParams.get('circonscription_id');
      if (!circonscriptionId) {
        return jsonResponse({ error: 'circonscription_id requis' }, 400);
      }

      const { data: ecolesRaw, error } = await supabase
        .from('ecoles')
        .select('id, nom, type_etablissement')
        .eq('circonscription_id', circonscriptionId)
        .eq('actif', true)
        .order('nom');

      if (error) throw error;

      const { data: dirActifs, error: dirError } = await supabase
        .from('personnel')
        .select('ecole_id')
        .eq('circonscription_id', circonscriptionId)
        .eq('type_agent', 'directeur')
        .is('supprime_le', null);

      if (dirError) throw dirError;

      const dirSet = new Set((dirActifs || []).map((row) => row.ecole_id));
      const ecoles = (ecolesRaw || []).map((e) => ({
        ...e,
        directeur_actif: dirSet.has(e.id),
      }));

      return jsonResponse({ ecoles });
    }

    if (type === 'classes') {
      const ecoleId = url.searchParams.get('ecole_id');
      if (!ecoleId) {
        return jsonResponse({ error: 'ecole_id requis' }, 400);
      }

      const { data, error } = await supabase
        .from('ecole_classes')
        .select(`
          id,
          classe_standard_id,
          classes_standards ( id, code, libelle, type_etablissement, ordre )
        `)
        .eq('ecole_id', ecoleId);

      if (error) throw error;

      const classes = (data || []).sort((a, b) => {
        const oa = (a.classes_standards as { ordre?: number } | null)?.ordre ?? 999;
        const ob = (b.classes_standards as { ordre?: number } | null)?.ordre ?? 999;
        return oa - ob;
      });

      return jsonResponse({ classes });
    }

    if (type === 'classes-standards') {
      const typeEtab = url.searchParams.get('type_etablissement');
      let query = supabase
        .from('classes_standards')
        .select('id, code, libelle, type_etablissement, ordre')
        .order('ordre');

      if (typeEtab) {
        query = query.eq('type_etablissement', typeEtab);
      }

      const { data, error } = await query;
      if (error) throw error;
      return jsonResponse({ classes: data || [] });
    }

    if (type === 'referentiels') {
      const [refRes, anneesRes, paramsRes] = await Promise.all([
        supabase
          .from('referentiels')
          .select('id, type, libelle, categorie, ordre')
          .eq('actif', true)
          .order('ordre')
          .order('libelle'),
        supabase
          .from('annees_evaluation')
          .select('annee, ordre')
          .eq('actif', true)
          .order('ordre'),
        supabase
          .from('parametres')
          .select('cle, valeur'),
      ]);

      if (refRes.error) throw refRes.error;
      if (anneesRes.error) throw anneesRes.error;
      if (paramsRes.error) throw paramsRes.error;

      const groupes: Record<string, Array<{ id: number; libelle: string; categorie: string | null }>> = {
        statut_actuel: [],
        statut_ancien: [],
        corps_grade: [],
        fonction_bureau: [],
        fonction_ecole: [],
      };

      for (const item of refRes.data || []) {
        if (groupes[item.type]) {
          groupes[item.type].push({
            id: item.id,
            libelle: item.libelle,
            categorie: item.categorie,
          });
        }
      }

      const parametres = Object.fromEntries(
        (paramsRes.data || []).map((p) => [p.cle, p.valeur]),
      );

      return jsonResponse({
        referentiels: groupes,
        annees_evaluation: anneesRes.data || [],
        parametres,
      });
    }

    return jsonResponse({ error: 'Type inconnu' }, 400);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erreur interne du serveur';
    return jsonResponse({ error: message }, 500);
  }
});
