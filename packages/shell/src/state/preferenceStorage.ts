/**
 * Where small preferences live. localStorage today; the same interface can
 * later sync with the API for signed-in users.
 */
export interface PreferenceStorage {
  load(key: string): unknown;
  save(key: string, value: unknown): void;
}

/** Namespaced JSON in localStorage; storage errors never break the app. */
export function localStoragePreferences(namespace: string): PreferenceStorage {
  const fullKey = (key: string) => `${namespace}:${key}`;
  return {
    load(key) {
      try {
        const raw = globalThis.localStorage?.getItem(fullKey(key));
        return raw === null || raw === undefined ? undefined : JSON.parse(raw);
      } catch {
        return undefined;
      }
    },
    save(key, value) {
      try {
        globalThis.localStorage?.setItem(fullKey(key), JSON.stringify(value));
      } catch {
        // Full or unavailable storage: the preference just isn't kept.
      }
    },
  };
}

/** In-memory storage, for tests and non-browser runs. */
export function memoryPreferences(
  initial: Record<string, unknown> = {},
): PreferenceStorage & { data: Record<string, unknown> } {
  const data = { ...initial };
  return {
    data,
    load: (key) => data[key],
    save: (key, value) => {
      data[key] = value;
    },
  };
}
