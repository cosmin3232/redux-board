export const overviewPeriods = [
  { value: 'today', label: 'Today' },
  { value: 'last7', label: 'Last 7 days' },
  { value: 'last30', label: 'Last 30 days' },
  { value: 'thisYear', label: 'This year' },
] as const

export type OverviewPeriod = (typeof overviewPeriods)[number]['value']

export interface OverviewDateRange {
  start: number
  end: number
}

export function getOverviewDateRange(period: OverviewPeriod, now = new Date()): OverviewDateRange {
  const year = now.getFullYear()
  const month = now.getMonth()
  const day = now.getDate()
  const end = new Date(year, month, day + 1).getTime()
  if (period === 'thisYear') return { start: new Date(year, 0, 1).getTime(), end }

  const daysBack = { today: 0, last7: 6, last30: 29 }[period]
  return { start: new Date(year, month, day - daysBack).getTime(), end }
}
