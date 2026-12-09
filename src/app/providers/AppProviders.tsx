import { useLayoutEffect, useState, type PropsWithChildren } from 'react'
import { Provider } from 'react-redux'
import { BrowserRouter } from 'react-router'
import { TooltipProvider } from '@/shared/components/ui/tooltip'
import { store } from '@/app/store'
import { Toaster } from '@/shared/components/ui/sonner'
import { readSettings, SettingsContext, writeSettings, type AppSettings } from './settings'

export function AppProviders({ children }: PropsWithChildren) {
  const [settings, setSettings] = useState(readSettings)

  useLayoutEffect(() => {
    const root = document.documentElement
    root.dataset.theme = settings.theme
    root.classList.toggle('dark', settings.theme === 'dark')
  }, [settings.theme])

  function saveSettings(next: AppSettings) {
    writeSettings(next)
    setSettings(next)
  }

  return (
    <Provider store={store}>
      <BrowserRouter>
        <SettingsContext.Provider value={{ settings, saveSettings }}>
          <TooltipProvider>
            {children}
            <Toaster position="top-center" theme={settings.theme} closeButton duration={5000} />
          </TooltipProvider>
        </SettingsContext.Provider>
      </BrowserRouter>
    </Provider>
  )
}

