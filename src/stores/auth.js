import { ref, computed } from 'vue';
import { supabase } from '../lib/supabase';

const user = ref(null);
const role = ref(null);
const actif = ref(false);
const chargement = ref(true);

export function useAuth() {
  // Écouter les changements de session
  supabase.auth.onAuthStateChange((event, session) => {
    user.value = session ? session.user : null;
    chargement.value = false;

    if (session) {
      // Récupérer le rôle depuis la table utilisateurs
      supabase
        .from('utilisateurs')
        .select('role, actif')
        .eq('id', session.user.id)
        .single()
        .then(({ data, error }) => {
          if (!error && data) {
            role.value = data.role;
            actif.value = data.actif;
          }
        });
    } else {
      role.value = null;
      actif.value = false;
    }
  });

  async function login(email, password) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    return { data, error };
  }

  async function logout() {
    await supabase.auth.signOut();
    user.value = null;
    role.value = null;
    actif.value = false;
  }

  async function getSession() {
    const { data } = await supabase.auth.getSession();
    if (data.session) {
      user.value = data.session.user;
      const { data: prof } = await supabase
        .from('utilisateurs')
        .select('role, actif')
        .eq('id', data.session.user.id)
        .single();
      if (prof) {
        role.value = prof.role;
        actif.value = prof.actif;
      }
    }
    chargement.value = false;
  }

  return {
    user: computed(() => user.value),
    role: computed(() => role.value),
    actif: computed(() => actif.value),
    chargement: computed(() => chargement.value),
    isAuthenticated: computed(() => !!user.value),
    isRh: computed(() => role.value === 'rh'),
    isCcs: computed(() => role.value === 'ccs'),
    isDirecteur: computed(() => role.value === 'directeur'),
    login,
    logout,
    getSession,
  };
}
