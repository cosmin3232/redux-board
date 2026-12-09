import { useState, type FormEvent } from 'react'
import { languageOptions, themeOptions, type AppSettings } from '@/app/providers/settings'
import { PageHeading } from '@/shared/components/PageHeading'
import { Button } from '@/shared/components/ui/button'
import { Card, CardContent, CardFooter, CardHeader } from '@/shared/components/ui/card'
import { notifyOperation } from '@/shared/utils/notifyOperation'
import { historyService } from '@/infrastructure/api/historyService'
import { getLocalUserId } from '@/infrastructure/persistence/localUserId'

const selectClass = 'w-full rounded-md border border-input bg-background px-3 py-2 text-sm'

export function SettingsPage({ settings, onSave }: { settings: AppSettings; onSave: (settings: AppSettings) => void }) {
  const [draft, setDraft] = useState(settings)
  const hasChanges = draft.language !== settings.language || draft.theme !== settings.theme || draft.sidebarExpanded !== settings.sidebarExpanded

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!hasChanges) return

    try {
      onSave(draft)
      notifyOperation({ status: 'success', message: 'Settings saved.' })
    } catch {
      notifyOperation({ status: 'error', message: 'Could not save settings. Check whether your browser allows local storage.' })
      return
    }

    void historyService.post({ userId: getLocalUserId(), action: 'settings.update' }).catch(() => {
      notifyOperation({ status: 'error', message: 'Settings were saved, but the history entry could not be recorded.' })
    })
  }

  return (
    <section className="max-w-2xl space-y-5 pb-6">
      <PageHeading title="Settings" />
      <form aria-labelledby="general-settings-heading" onSubmit={save}>
        <Card>
          <CardHeader>
            <h2 id="general-settings-heading" className="text-base font-semibold">General</h2>
          </CardHeader>
          <CardContent className="grid gap-5">
            <div className="grid gap-1.5">
              <label htmlFor="settings-language" className="font-medium">Language</label>
              <select
                id="settings-language"
                aria-describedby="settings-language-description"
                className={selectClass}
                value={draft.language}
                onChange={(event) => {
                  const language = languageOptions.find(({ value }) => value === event.target.value)
                  if (language) setDraft((current) => ({ ...current, language: language.value }))
                }}
              >
                {languageOptions.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
              </select>
              <p id="settings-language-description" className="text-muted-foreground">Used to format dates and numbers.</p>
            </div>
            <label className="grid gap-1.5">
              <span className="font-medium">Theme</span>
              <select
                className={selectClass}
                value={draft.theme}
                onChange={(event) => {
                  const theme = themeOptions.find(({ value }) => value === event.target.value)
                  if (theme) setDraft((current) => ({ ...current, theme: theme.value }))
                }}
              >
                {themeOptions.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
            <label className="grid gap-1.5">
              <span className="font-medium">Desktop sidebar default</span>
              <select
                className={selectClass}
                value={draft.sidebarExpanded ? 'expanded' : 'collapsed'}
                onChange={(event) => {
                  const sidebarExpanded = event.target.value === 'expanded'
                  setDraft((current) => ({ ...current, sidebarExpanded }))
                }}
              >
                <option value="expanded">Expanded</option>
                <option value="collapsed">Collapsed</option>
              </select>
            </label>
          </CardContent>
          <CardFooter className="justify-end">
            <Button type="submit" disabled={!hasChanges}>Save settings</Button>
          </CardFooter>
        </Card>
      </form>
    </section>
  )
}
