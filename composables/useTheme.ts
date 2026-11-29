import { dark } from '~/utils/dashboard-state'

export function applyTheme(isDark: boolean) {
  dark.value = isDark
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.theme = isDark ? 'dark' : 'light'
  }
  localStorage.setItem('dash-theme', isDark ? 'dark' : 'light')
}

export function toggleTheme() { applyTheme(!dark.value) }

export function useTheme() {
  return { dark, applyTheme, toggleTheme }
}
