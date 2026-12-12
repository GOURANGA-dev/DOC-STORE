export type ThemeMode = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'docstore_theme_v1';

export function resolveInitialTheme(
  storedValue: string | null | undefined,
  prefersDark = false
): ThemeMode {
  if (storedValue === 'dark') return 'dark';
  if (storedValue === 'light') return 'light';
  return prefersDark ? 'dark' : 'light';
}

export function getNextTheme(current: ThemeMode): ThemeMode {
  return current === 'dark' ? 'light' : 'dark';
}

export function getThemeMetaColor(theme: ThemeMode): string {
  return theme === 'dark' ? '#0f172a' : '#ffffff';
}
