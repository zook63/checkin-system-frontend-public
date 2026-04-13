import { createContext, useContext, useEffect, useState } from 'react';
import { useData } from './DataContext.jsx';

const AuthContext = createContext(null);

const SESSION_KEY = 'cis_v1:session';
const REMEMBER_KEY = 'cis_v1:rememberedCredentials';

const readSession = () => {
  try {
    const raw =
      localStorage.getItem(SESSION_KEY) ?? sessionStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const writeSession = (data, remember) => {
  const payload = JSON.stringify(data);
  if (remember) {
    localStorage.setItem(SESSION_KEY, payload);
    sessionStorage.removeItem(SESSION_KEY);
  } else {
    sessionStorage.setItem(SESSION_KEY, payload);
    localStorage.removeItem(SESSION_KEY);
  }
};

const clearSession = () => {
  localStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(SESSION_KEY);
};

export function AuthProvider({ children }) {
  const { employees, regenerateSeedData } = useData();
  const [user, setUser] = useState(null);

  useEffect(() => {
    const saved = readSession();
    if (saved && employees.length) {
      const fresh = employees.find((e) => e.id === saved.id);
      if (fresh) setUser(fresh);
      else clearSession();
    }
  }, [employees]);

  const login = (username, password, remember = false) => {
    const match = employees.find(
      (e) =>
        (e.username || '').toLowerCase() === username.trim().toLowerCase() &&
        e.password === password
    );
    if (!match) return { ok: false, error: 'Invalid username or password.' };
    writeSession({ id: match.id }, remember);
    if (remember) {
      localStorage.setItem(
        REMEMBER_KEY,
        JSON.stringify({ username: match.username || '', password })
      );
    } else {
      localStorage.removeItem(REMEMBER_KEY);
    }
    // Re-roll today's seeded check-in / schedule data so the session shows
    // fresh, date-seeded numbers — preserving anything the user added manually.
    if (typeof regenerateSeedData === 'function') {
      regenerateSeedData();
    }
    setUser(match);
    return { ok: true, user: match };
  };

  const logout = () => {
    clearSession();
    setUser(null);
  };

  const getRememberedCredentials = () => {
    try {
      const raw = localStorage.getItem(REMEMBER_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (typeof parsed?.username !== 'string') return null;
      return { username: parsed.username, password: parsed.password ?? '' };
    } catch {
      return null;
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        logout,
        getRememberedCredentials,
        isEmployer: user?.role === 'employer',
        isParent: user?.role === 'parent'
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
