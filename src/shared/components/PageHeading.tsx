import type { ReactNode } from 'react'

export function PageHeading({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <header className="flex shrink-0 items-center justify-between gap-3">
      <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
      {action}
    </header>
  )
}
