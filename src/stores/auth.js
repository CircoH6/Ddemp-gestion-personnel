import { ref, computed } from 'vue';
import { supabase } from '../lib/supabase';

const user = ref(null);
const profil = ref(null);
const chargement = ref(true);
let initialise = false;
let initPromise = null;

async function chargerProfil(userId) {
  if (!userId) {
    profil.value = null;
    return;
  }

  const { data, error } = await supabase
    .from('utilisateurs')
    .select('id, role, nom_affichage, email, personnel_id, circonscription_id, ecole_id, actif')
    .eq('id', userId)
    .maybeSingle();

  if (!error && data) {
    profil.value = data;
  } else {
    profil.value = null;
  }
}

export async function initAuth() {
  if (initPromise) return initPromise;

  initPromise = (async () => {
    try {
      const { data } = await supabase.auth.getSession();
      user.value = data.session ? data.session.user : null;
      await chargerProfil(user.value?.id);
    } finally {
      chargement.value = false;
    }

    if (!initialise) {
      initialise = true;
      supabase.auth.onAuthStateChange(async (_event, session) => {
        user.value = session ? session.user : null;
        await chargerProfil(user.value?.id);
        chargement.value = false;
      });
    }
  })();

  return initPromise;
}

export function useAuth() {
  async function login(email, password) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (!error && data.user) {
      user.value = data.user;
      await chargerProfil(data.user.id);
    }
    return { data, error };
  }

  async function logout() {
    await supabase.auth.signOut();
    user.value = null;
    profil.value = null;
  }

  async function refreshProfil() {
    if (user.value) {
      await chargerProfil(user.value.id);
    }
  }

  return {
    user: computed(() => user.value),
    profil: computed(() => profil.value),
    role: computed(() => (profil.value?.actif ? profil.value.role : null)),
    actif: computed(() => Boolean(profil.value?.actif)),
    nomAffichage: computed(() => profil.value?.nom_affichage || user.value?.email || ''),
    circonscriptionId: computed(() => profil.value?.circonscription_id || null),
    ecoleId: computed(() => profil.value?.ecole_id || null),
    chargement: computed(() => chargement.value),
    isAuthenticated: computed(() => Boolean(user.value && profil.value?.actif)),
    isRh: computed(() => Boolean(profil.value?.actif && profil.value?.role === 'rh')),
    isCcs: computed(() => Boolean(profil.value?.actif && profil.value?.role === 'ccs')),
    isDirecteur: computed(() => Boolean(profil.value?.actif && profil.value?.role === 'directeur')),
    initAuth,
    login,
    logout,
    refreshProfil,
  };
}
