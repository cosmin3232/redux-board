import { Injectable, signal } from '@angular/core'
import { getLocalUserId } from '@/infrastructure/persistence/localUserId'
import { historyService } from '@/infrastructure/api/historyService'

export interface Preferences {
  theme: 'dark' | 'light'
  language: 'browser' | 'en' | 'ro'
  sidebarExpanded: boolean
}

const key = 'state-management-board:settings'

function read(): Preferences {
  let saved: Partial<Preferences> = {}
  try { saved = JSON.parse(localStorage.getItem(key) ?? '{}') ?? {} } catch { /* Use defaults. */ }
  return {
    theme: saved.theme === 'light' ? 'light' : 'dark',
    language: saved.language === 'en' || saved.language === 'ro' ? saved.language : 'browser',
    sidebarExpanded: saved.sidebarExpanded !== false,
  }
}

@Injectable({ providedIn: 'root' })
export class Settings {
  readonly values = signal(read())
  readonly expanded = signal(this.values().sidebarExpanded)

  date(timestamp: number, time = false) {
    const { language } = this.values()
    return new Intl.DateTimeFormat(language === 'browser' ? undefined : language, {
      dateStyle: 'medium', timeStyle: time ? 'short' : undefined,
    }).format(timestamp)
  }

  async save(next: Preferences) {
    localStorage.setItem(key, JSON.stringify(next))
    this.values.set(next)
    this.expanded.set(next.sidebarExpanded)
    await historyService.post({ userId: getLocalUserId(), action: 'settings.update' })
  }
}
