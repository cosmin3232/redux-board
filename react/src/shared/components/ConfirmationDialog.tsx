import { useRef, useState, type ReactNode } from 'react'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from './ui/alert-dialog'
import { notifyOperation } from '@/shared/utils/notifyOperation'

export interface ConfirmationDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: ReactNode
  // Async actions must reject on failure (use .unwrap() with RTK Query).
  onSubmit: () => void | Promise<unknown>
  confirmLabel?: string
  cancelLabel?: string
  pendingLabel?: string
  destructive?: boolean
}

export function ConfirmationDialog({
  open, onOpenChange, title, description, onSubmit,
  confirmLabel = 'Confirm', cancelLabel = 'Cancel',
  pendingLabel = 'Working...', destructive = false,
}: ConfirmationDialogProps) {
  const [pending, setPending] = useState(false)
  const submitting = useRef(false)

  function changeOpen(next: boolean) {
    if (submitting.current) return
    onOpenChange(next)
  }

  async function confirm() {
    if (submitting.current) return
    submitting.current = true
    setPending(true)
    try {
      await onSubmit()
    } catch (reason) {
      notifyOperation({
        status: 'error',
        message: reason instanceof Error ? reason.message :
          typeof reason === 'string' ? reason : 'Could not complete the action. Please try again.',
      })
      return
    } finally {
      submitting.current = false
      setPending(false)
    }
    changeOpen(false)
  }

  return (
    <AlertDialog open={open} onOpenChange={changeOpen}>
      <AlertDialogContent aria-busy={pending}>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>{cancelLabel}</AlertDialogCancel>
          <AlertDialogAction
            type="button"
            variant={destructive ? 'destructive' : 'default'}
            disabled={pending}
            onClick={() => void confirm()}
          >
            {pending ? pendingLabel : confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
