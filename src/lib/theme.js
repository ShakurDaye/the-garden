import { S, persist } from './store.js';

export function setTheme(t) {
  S.theme = t;
  document.documentElement.dataset.theme = t;
  persist();
}
export const isDark = () => {
  const a = document.documentElement.dataset.theme;
  if (a === 'dark' || a === 'light') return a === 'dark';
  return matchMedia('(prefers-color-scheme: dark)').matches;
};
