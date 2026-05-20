import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authApi, setToken, removeToken, getToken } from '../api/client.js';

const AuthContext = createContext(null);

/**
 * AuthProvider — wraps the whole app.
 * Exposes: user, login, logout, loading
 *
 * On mount:
 *   1. Check localStorage for a token
 *   2. If found, fetch /auth/me to validate it and hydrate `user`
 *   3. If the token is stale/invalid, clear it silently
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Boot: rehydrate user from stored token
  useEffect(() => {
    const token = getToken();
    if (!token) { setLoading(false); return; }

    authApi.me()
      .then(setUser)
      .catch(() => removeToken())   // token invalid — clear silently
      .finally(() => setLoading(false));
  }, []);

  /**
   * login(usernameOrEmail, password)
   * Stores the JWT, fetches /me, sets user state.
   * Throws on bad credentials so the Login page can show an error.
   */
  const login = useCallback(async (usernameOrEmail, password) => {
    const data = await authApi.login(usernameOrEmail, password);
    setToken(data.access_token);
    const me = await authApi.me();
    setUser(me);
    return me;
  }, []);

  const logout = useCallback(() => {
    removeToken();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

/** useAuth() — consume auth context in any component */
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}