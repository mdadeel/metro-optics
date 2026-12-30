import { describe, expect, it, vi } from 'vitest';

// Simulate Firebase mode without touching the network: the config module
// reports "configured" and every Firebase call is a local mock.
vi.mock('../config/firebase', () => ({ auth: {}, db: {}, hasFirebaseConfig: true }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }));

let authListener = null;
const unsubscribe = vi.fn();
vi.mock('firebase/auth', () => ({
  onAuthStateChanged: vi.fn((_auth, callback) => {
    authListener = callback;
    return unsubscribe;
  }),
  signInWithEmailAndPassword: vi.fn(async () => ({ user: { uid: 'u1', email: 'u1@example.com' } })),
  createUserWithEmailAndPassword: vi.fn(),
  signOut: vi.fn(),
  updateProfile: vi.fn(),
}));
vi.mock('firebase/firestore', () => ({
  doc: vi.fn((_db, ...path) => path.join('/')),
  getDoc: vi.fn(async (ref) => ({
    exists: () => true,
    data: () => ({ role: ref === 'users/admin1' ? 'admin' : 'customer' }),
  })),
  setDoc: vi.fn(),
  serverTimestamp: vi.fn(),
}));

const { onAuthStateChanged } = await import('firebase/auth');
const { useAuthStore } = await import('./useAuthStore');

describe('useAuthStore in Firebase mode', () => {
  it('starts loading, and initAuth restores a persisted session', async () => {
    expect(useAuthStore.getState().loading).toBe(true);

    const unsub = useAuthStore.getState().initAuth();
    expect(onAuthStateChanged).toHaveBeenCalledTimes(1);

    // Firebase reports the session it restored from storage after a reload.
    await authListener({ uid: 'admin1', email: 'admin@example.com' });

    const state = useAuthStore.getState();
    expect(state.loading).toBe(false);
    expect(state.user.uid).toBe('admin1');
    expect(state.isAdmin).toBe(true);
    expect(unsub).toBe(unsubscribe);
  });

  it('registers only one auth listener when initAuth is called again', () => {
    const callsBefore = onAuthStateChanged.mock.calls.length;
    const unsub = useAuthStore.getState().initAuth();
    expect(onAuthStateChanged.mock.calls.length).toBe(callsBefore);
    expect(unsub).toBe(unsubscribe);
  });

  it('clears loading when Firebase reports no user', async () => {
    useAuthStore.setState({ loading: true });
    await authListener(null);
    expect(useAuthStore.getState()).toMatchObject({ user: null, isAdmin: false, loading: false });
  });

  it('login() sets the user and clears loading', async () => {
    useAuthStore.setState({ loading: true, user: null });
    const result = await useAuthStore.getState().login('u1@example.com', 'secret1');
    expect(result.role).toBe('customer');
    expect(useAuthStore.getState()).toMatchObject({ loading: false, isAdmin: false });
    expect(useAuthStore.getState().user.uid).toBe('u1');
  });
});
