import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { EmptyState } from './EmptyState'

interface LineChartCardProps {
  title: string
  unit: string
  data: Array<{ label: string; value: number }>
  /** Below this many points, Recharts would render a flat/degenerate line — show an empty state instead. */
  minPoints?: number
}

const AXIS_COLOR = '#94a3b8' // slate-400, legible in both themes
const LINE_COLOR = '#10b981' // emerald-500, matches the app's accent color

export function LineChartCard({ title, unit, data, minPoints = 2 }: LineChartCardProps) {
  return (
    <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
      <h3 className="mb-3 text-sm font-semibold text-slate-800 dark:text-slate-100">
        {title}
      </h3>

      {data.length < minPoints ? (
        <EmptyState
          icon="📈"
          title="Not enough data yet"
          description="Your trend line will appear here once a few more weekly check-ins come in."
        />
      ) : (
        <div className="h-48 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 4, right: 8, left: -2, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={AXIS_COLOR} strokeOpacity={0.2} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: AXIS_COLOR }} />
              <YAxis
                tick={{ fontSize: 11, fill: AXIS_COLOR }}
                width={40}
                domain={['dataMin - 1', 'dataMax + 1']}
              />
              <Tooltip
                formatter={(value) => [`${value}${unit}`, title]}
                contentStyle={{ borderRadius: 12, fontSize: 12 }}
              />
              <Line
                type="monotone"
                dataKey="value"
                stroke={LINE_COLOR}
                strokeWidth={2}
                dot={{ r: 3 }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )
}
