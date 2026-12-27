// Small choices that this browser remembers. Private windows may not allow it.

/** The saved value, or the first allowed one. */
export function readSetting(key: string, allowed: readonly string[]): string {
  try {
    const saved = localStorage.getItem(key);
    if (saved && allowed.includes(saved)) return saved;
  } catch {}
  return allowed[0];
}

export function saveSetting(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {}
}
