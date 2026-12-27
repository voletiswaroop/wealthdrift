export type Appearance = 'dark' | 'light' | 'system';

const preferenceKey = 'wf-appearance';

export function readAppearance(): Appearance {
  const value = localStorage.getItem(preferenceKey);
  return value === 'dark' || value === 'light' || value === 'system' ? value : 'system';
}

export function applyAppearance(appearance: Appearance): void {
  const useDark =
    appearance === 'dark' ||
    (appearance === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = useDark ? 'dark' : 'light';
}

export function saveAppearance(appearance: Appearance): void {
  localStorage.setItem(preferenceKey, appearance);
  applyAppearance(appearance);
  window.dispatchEvent(new Event('wealthdrift-theme-change'));
}
