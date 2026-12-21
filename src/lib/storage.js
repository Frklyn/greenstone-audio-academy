/**
 * Storage adapter. MVP = localStorage. To move to Firebase/Supabase, implement the
 * same three async functions (load / save / reset) against your backend and swap
 * the export in this file. The rest of the app only talks to this module.
 */
const KEY = 'greenstone-audio-academy:v1';

export const localAdapter = {
  async load() {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },
  async save(state) {
    localStorage.setItem(KEY, JSON.stringify(state));
  },
  async reset() {
    localStorage.removeItem(KEY);
  },
};

export const storage = localAdapter;
