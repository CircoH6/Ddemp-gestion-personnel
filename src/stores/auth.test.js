import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Définir les variables d'environnement avant tout import
process.env.VITE_SUPABASE_URL = 'http://localhost:54321';
process.env.VITE_SUPABASE_ANON_KEY = 'test-anon-key';

// Mock du client Supabase AVANT l'import du store
vi.mock('../lib/supabase', () => ({
  supabase: {
    auth: {
      onAuthStateChange: vi.fn(),
      signInWithPassword: vi.fn(),
      signOut: vi.fn(),
      getSession: vi.fn(),
    },
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          single: vi.fn(),
        })),
      })),
    })),
  },
}));

describe('useAuth store', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('doit exporter une fonction useAuth', async () => {
    const { useAuth } = await import('../stores/auth');
    expect(typeof useAuth).toBe('function');
  });

  it('useAuth doit retourner login, logout, getSession', async () => {
    const { useAuth } = await import('../stores/auth');
    const auth = useAuth();
    expect(typeof auth.login).toBe('function');
    expect(typeof auth.logout).toBe('function');
    expect(typeof auth.getSession).toBe('function');
    // Les propriétés computed retournent des objets (ComputedRef), pas des booleans directement
    expect(typeof auth.isAuthenticated).toBe('object');
    expect(typeof auth.isRh).toBe('object');
    expect(typeof auth.isCcs).toBe('object');
    expect(typeof auth.isDirecteur).toBe('object');
  });

  it('login doit appeler supabase.auth.signInWithPassword', async () => {
    const { supabase } = await import('../lib/supabase');
    supabase.auth.signInWithPassword.mockResolvedValue({ data: { user: { id: '1' } }, error: null });
    const { useAuth } = await import('../stores/auth');
    const auth = useAuth();
    const { error } = await auth.login('test@test.bj', 'password');
    expect(supabase.auth.signInWithPassword).toHaveBeenCalledWith({ email: 'test@test.bj', password: 'password' });
    expect(error).toBeNull();
  });

  it('logout doit appeler supabase.auth.signOut', async () => {
    const { supabase } = await import('../lib/supabase');
    supabase.auth.signOut.mockResolvedValue({ error: null });
    const { useAuth } = await import('../stores/auth');
    const auth = useAuth();
    await auth.logout();
    expect(supabase.auth.signOut).toHaveBeenCalled();
  });
});