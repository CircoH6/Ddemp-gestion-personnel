import { supabase } from '../lib/supabase';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

function edgeUrl(slug, params = {}) {
  const url = new URL(`${SUPABASE_URL}/functions/v1/${slug}`);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') {
      url.searchParams.set(k, String(v));
    }
  }
  return url.toString();
}

export async function fetchDonneesPubliques(type, params = {}) {
  const res = await fetch(edgeUrl('donnees-publiques', { type, ...params }), {
    method: 'GET',
    headers: {
      apikey: SUPABASE_ANON_KEY,
    },
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Erreur lors du chargement des données.');
  }
  return data;
}

export async function soumettreInscription(payload) {
  const res = await fetch(edgeUrl('soumettre-inscription'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: SUPABASE_ANON_KEY,
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Erreur lors de la soumission.');
  }
  return data;
}

export async function creerCompteRh(payload) {
  const res = await fetch(edgeUrl('creer-compte-rh'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: SUPABASE_ANON_KEY,
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Impossible de créer le compte RH.');
  }
  return data;
}

async function getAccessToken() {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) {
    throw new Error('Session expirée. Veuillez vous reconnecter.');
  }
  return session.access_token;
}

export async function callLienPublic(body) {
  const token = await getAccessToken();
  const res = await fetch(edgeUrl('regenerer-lien'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Erreur lors de la gestion des liens.');
  }
  return data;
}

export async function reinitialiserMotDePasseUtilisateur(utilisateurId) {
  const token = await getAccessToken();
  const res = await fetch(edgeUrl('reinitialiser-mot-de-passe'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ utilisateur_id: utilisateurId }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Erreur lors de la réinitialisation du mot de passe.');
  }
  return data;
}
