import { toast } from 'sonner'

type OperationResult =
  | { status: 'success' | 'error'; statusCode?: never }
  | { statusCode: number; status?: never }

export type OperationNotification = OperationResult & {
  title?: string
  message: string
}

export function notifyOperation({ status, statusCode, title, message }: OperationNotification) {
  const result = status ?? (
    statusCode !== undefined && statusCode >= 200 && statusCode < 300 ? 'success' :
    statusCode !== undefined && statusCode >= 400 && statusCode < 600 ? 'error' : null
  )
  if (!result) return
  return toast[result](title ?? (result === 'success' ? 'Success' : 'Something went wrong'), {
    description: message,
  })
}
