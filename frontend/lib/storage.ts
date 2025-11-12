export const store = {
  get<T>(key: string, fallback: T): T {
    if (typeof window === "undefined") return fallback as T;
    try { const v = localStorage.getItem(key); return v ? JSON.parse(v) as T : fallback; }
    catch { return fallback; }
  },
  set<T>(key: string, value: T) {
    if (typeof window === "undefined") return;
    try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
  }
};
