import { Button } from './ui/button'

interface QueryFeedbackProps {
  resource: string
  isLoading: boolean
  isError: boolean
  refetch: () => void
}

export function QueryFeedback({ resource, isLoading, isError, refetch }: QueryFeedbackProps) {
  if (isError) {
    return (
      <div role="alert" className="flex flex-wrap items-center gap-2 text-sm">
        <p>Could not load {resource}.</p>
        <Button type="button" size="sm" variant="outline" onClick={refetch}>Retry</Button>
      </div>
    )
  }
  if (isLoading) return <p role="status" className="text-sm text-muted-foreground">Loading {resource}…</p>
  return null
}
