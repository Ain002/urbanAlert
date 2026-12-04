import { ref } from 'vue';
import { Preferences } from '@capacitor/preferences';

export type ThemeMode = 'system' | 'light' | 'dark';

const themeKey = 'urbanAlert.theme';
const prefersDark = window.matchMedia('(prefers-color-scheme: dark)');

export const themeMode = ref<ThemeMode>('system');

function appliquerTheme(): void {
  const sombre =
    themeMode.value === 'dark' ||
    (themeMode.value === 'system' && prefersDark.matches);

  document.documentElement.classList.toggle('ion-palette-dark', sombre);
}

prefersDark.addEventListener('change', () => {
  if (themeMode.value === 'system') appliquerTheme();
});

appliquerTheme();

export async function initialiserTheme(): Promise<void> {
  const { value } = await Preferences.get({ key: themeKey });
  themeMode.value =
    value === 'light' || value === 'dark' ? value : 'system';
  appliquerTheme();
}

export async function definirTheme(mode: ThemeMode): Promise<void> {
  await Preferences.set({ key: themeKey, value: mode });
  themeMode.value = mode;
  appliquerTheme();
}