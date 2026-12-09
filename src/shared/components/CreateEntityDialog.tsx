import { useState, type ReactElement, type ReactNode } from 'react'
import { Dialog } from '@base-ui/react/dialog'
import { Plus, X } from 'lucide-react'
import { Button } from './ui/button'

export interface CreationFormControls {
  close: () => void
  setSaving: (saving: boolean) => void
}

export function CreateEntityDialog({
  area, trigger, triggerLabel = `New ${area}`, title = triggerLabel,
  description = `Enter the details to create a ${area.toLowerCase()}.`, children,
}: {
  area: string
  trigger?: ReactElement
  triggerLabel?: string
  title?: string
  description?: string
  children: (controls: CreationFormControls) => ReactNode
}) {
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  return (
    <Dialog.Root open={open} onOpenChange={(next) => { if (!saving) setOpen(next) }}>
      {trigger ? <Dialog.Trigger render={trigger} /> : (
        <Dialog.Trigger render={<Button type="button" />}><Plus aria-hidden="true" />{triggerLabel}</Dialog.Trigger>
      )}
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/60" />
        <Dialog.Popup className="fixed left-1/2 top-1/2 z-50 max-h-[90dvh] w-[calc(100%_-_2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-lg border bg-card p-6 text-foreground shadow-xl">
          <Dialog.Title className="pr-8 text-xl font-semibold">{title}</Dialog.Title>
          <Dialog.Description className="mt-1 text-sm text-muted-foreground">{description}</Dialog.Description>
          <Dialog.Close disabled={saving} render={<Button variant="ghost" size="icon-sm" className="absolute right-3 top-3" />} aria-label="Close">
            <X aria-hidden="true" />
          </Dialog.Close>
          {open && children({ close: () => setOpen(false), setSaving })}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
