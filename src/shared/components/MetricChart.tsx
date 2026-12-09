import { Bar, BarChart, CartesianGrid, Line, LineChart, XAxis, YAxis } from 'recharts'
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/shared/components/ui/chart'

export type MetricChartType = 'bar' | 'line'

interface MetricChartProps {
  type: MetricChartType
  label: string
  data: { label: string; value: number }[]
}

export function MetricChart({ type, label, data }: MetricChartProps) {
  const Plot = type === 'bar' ? BarChart : LineChart
  const color = 'var(--color-value)'

  return (
    <ChartContainer
      config={{ value: { label, color: 'var(--chart-3)' } }}
      className="h-64 w-full"
    >
      <Plot data={data} accessibilityLayer title={label} margin={{ top: 12, right: 16, bottom: 4 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="label" axisLine={false} tickLine={false} tickMargin={8} />
        <YAxis axisLine={false} tickLine={false} width={32} />
        <ChartTooltip content={<ChartTooltipContent />} />
        {type === 'bar' ? (
          <Bar dataKey="value" fill={color} maxBarSize={48} radius={[4, 4, 0, 0]} />
        ) : (
          <Line dataKey="value" stroke={color} strokeWidth={2} dot={{ fill: color }} />
        )}
      </Plot>
    </ChartContainer>
  )
}
