import { renderToStaticMarkup } from 'react-dom/server'
import { Provider } from 'react-redux'
import { MemoryRouter, type NavigateProps } from 'react-router'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { SettingsContext } from '@/app/providers/settings'
import { saveAccessToken, saveDemoAdminSession } from '@/app/session/session'
import { createAppStore } from '@/app/store'
import AppRouter from './AppRouter'

vi.mock('react-router', async (importOriginal) => {
  const router = await importOriginal<typeof import('react-router')>()
  return {
    ...router,
    // Expose the redirect target because navigation effects do not run during static rendering.
    Navigate: ({ to, replace }: NavigateProps) => <span data-redirect={String(to)} data-replace={replace} />,
  }
})

beforeEach(() => {
  const storage = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
  })
})

afterEach(() => vi.unstubAllGlobals())

function renderRoute(path: string) {
  return renderToStaticMarkup(
    <Provider store={createAppStore()}>
      <SettingsContext.Provider value={{
        settings: { language: 'browser', theme: 'dark', sidebarExpanded: true },
        saveSettings() {},
      }}>
        <MemoryRouter initialEntries={[path]}>
          <AppRouter />
        </MemoryRouter>
      </SettingsContext.Provider>
    </Provider>,
  )
}

test('every workspace route redirects to login without mounting the workspace when the session is missing', () => {
  for (const route of ['/', '/about', '/settings', '/users', '/projects', '/projects/example', '/board', '/teams', '/unknown']) {
    expect(renderRoute(route), route).toBe('<span data-redirect="/login" data-replace="true"></span>')
  }
})

test('login is public and the workspace opens when an access token is present', () => {
  const login = renderRoute('/login')
  expect(login).toContain('Username or email')
  expect(login).not.toContain('Main navigation')

  saveAccessToken('demo.access.token')
  const workspace = renderRoute('/settings')
  expect(workspace).toContain('Main navigation')
  expect(workspace).toContain('Desktop sidebar default')
})

test('a saved demo admin session opens protected routes', () => {
  saveDemoAdminSession()
  const workspace = renderRoute('/settings')
  expect(workspace).toContain('Main navigation')
  expect(workspace).toContain('Desktop sidebar default')
})
