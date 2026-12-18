import { createContext, useContext } from 'react'

export const languageOptions = [
  { value: 'browser', label: 'Browser default' },
  { value: 'en', label: 'English' },
  { value: 'ro', label: 'Română' },
] as const

export const themeOptions = [
  { value: 'dark', label: 'Dark' },
  { value: 'light', label: 'Light' },
] as const

export interface AppSettings {
  language: (typeof languageOptions)[number]['value']
  theme: (typeof themeOptions)[number]['value']
  sidebarExpanded: boolean
}

const storageKey = 'state-management-board:settings'
const defaults: AppSettings = { language: 'browser', theme: 'dark', sidebarExpanded: true }

export function readSettings(): AppSettings {
  try {
    const stored = JSON.parse(window.localStorage.getItem(storageKey) ?? 'null') as Partial<AppSettings> | null
    return {
      language: languageOptions.find(({ value }) => value === stored?.language)?.value ?? defaults.language,
      theme: themeOptions.find(({ value }) => value === stored?.theme)?.value ?? defaults.theme,
      sidebarExpanded: typeof stored?.sidebarExpanded === 'boolean' ? stored.sidebarExpanded : defaults.sidebarExpanded,
    }
  } catch {
    return defaults
  }
}

export function writeSettings(settings: AppSettings) {
  window.localStorage.setItem(storageKey, JSON.stringify(settings))
}

export const SettingsContext = createContext<{
  settings: AppSettings
  saveSettings: (settings: AppSettings) => void
} | null>(null)

export function useAppSettings() {
  const context = useContext(SettingsContext)
  if (!context) throw new Error('useAppSettings must be used within AppProviders.')
  return context
}

export function useAppLocale() {
  const language = useContext(SettingsContext)?.settings.language
  return language === 'browser' ? undefined : language
}
