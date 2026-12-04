import { ref, computed } from 'vue';
import { supabase } from '../lib/supabase';

const user = ref(null);
const role = ref(null);
const actif = ref(false);
const chargement = ref(true);

// Écouteur d'authentification initialisé une seule fois au niveau module (singleton)
let ecouteurInitialise = false;

export function useAuth() {
  if (!ecouteurInitialise) {
    ecouteurInitialise = true;
    supabase.auth.onAuthStateChange(async (event, session) => {
      user.value = session ? session.user : null;

      if (session) {
        try {
          const { data, error } = await supabase
            .from('utilisateurs')
            .select('role, actif')
            .eq('id', session.user.id)
            .single();
          if (!error && data) {
            role.value = data.role;
            actif.value = data.actif;
          } else {
            role.value = null;
            actif.value = false;
          }
        } catch (err) {
          role.value = null;
          actif.value = false;
        }
      } else {
        role.value = null;
        actif.value = false;
      }
      chargement.value = false;
    });
  }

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
    chargement.value = true;
    try {
      const { data } = await supabase.auth.getSession();
      if (data.session) {
        user.value = data.session.user;
        try {
          const { data: prof, error } = await supabase
            .from('utilisateurs')
            .select('role, actif')
            .eq('id', data.session.user.id)
            .single();
          if (!error && prof) {
            role.value = prof.role;
            actif.value = prof.actif;
          } else {
            role.value = null;
            actif.value = false;
          }
        } catch (err) {
          role.value = null;
          actif.value = false;
        }
      } else {
        user.value = null;
        role.value = null;
        actif.value = false;
      }
    } catch (err) {
      user.value = null;
      role.value = null;
      actif.value = false;
    } finally {
      chargement.value = false;
    }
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
