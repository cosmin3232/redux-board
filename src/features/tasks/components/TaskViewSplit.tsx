import type { ReactNode } from 'react'

export function TaskViewSplit({ details, children }: { details: ReactNode; children: ReactNode }) {
  return (
    <div className={details
      ? 'grid h-full min-h-0 min-w-0 grid-rows-2 gap-5 md:grid-cols-[minmax(0,1fr)_minmax(14rem,30%)] md:grid-rows-1'
      : 'h-full min-h-0 min-w-0'}
    >
      {children}
      {details}
    </div>
  )
}
