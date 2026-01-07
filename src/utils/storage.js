// Tiny localStorage abstraction so the rest of the app can pretend it has a backend.
const NAMESPACE = 'cis_v1';

const key = (k) => `${NAMESPACE}:${k}`;

export const storage = {
  get(k, fallback) {
    try {
      const raw = localStorage.getItem(key(k));
      if (raw === null || raw === undefined) return fallback;
      return JSON.parse(raw);
    } catch {
      return fallback;
    }
  },
  set(k, value) {
    localStorage.setItem(key(k), JSON.stringify(value));
  },
  remove(k) {
    localStorage.removeItem(key(k));
  },
  clearAll() {
    Object.keys(localStorage)
      .filter((x) => x.startsWith(`${NAMESPACE}:`))
      .forEach((x) => localStorage.removeItem(x));
  }
};

export const uid = () =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
