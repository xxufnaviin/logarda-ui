import { useState, useMemo } from 'react'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer,
} from 'recharts'
import type { Metric } from '../../types'
import { formatUTC8Time } from '../../utils/dayjs'

interface InstanceComparisonChartProps {
  metricsByInstance: Record<string, Metric[]>
  windowHours: number
}

type MetricKey = 'cpu' | 'memory' | 'network'

const INSTANCE_COLORS = ['#7C3AED', '#F97316', '#059669', '#2563EB', '#DC2626', '#0891B2']

function networkFmt(v: number) {
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(2)} MB/s`
  if (v >= 1_000) return `${(v / 1_000).toFixed(2)} KB/s`
  return `${v.toFixed(0)} B/s`
}

const METRICS: { key: MetricKey; label: string; fmt: (v: number) => string }[] = [
  { key: 'cpu',     label: 'CPU',     fmt: (v) => `${v.toFixed(2)}%` },
  { key: 'memory',  label: 'Memory',  fmt: (v) => `${v.toFixed(2)}%` },
  { key: 'network', label: 'Network', fmt: networkFmt },
]

const CustomTooltip = ({
  active, payload, label, fmt,
}: {
  active?: boolean
  payload?: Array<{ name: string; value: number; color: string }>
  label?: string
  fmt: (v: number) => string
}) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white border border-gray-100 rounded-xl shadow-elevated px-4 py-3 text-xs">
      <p className="text-gray-400 font-medium mb-2">{label}</p>
      {payload.map((p) => (
        <div key={p.name} className="flex items-center gap-2 mb-1">
          <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: p.color }} />
          <span className="text-gray-500 font-mono text-[10px]">{p.name}</span>
          <span className="font-semibold text-gray-800 ml-auto pl-3">{fmt(p.value)}</span>
        </div>
      ))}
    </div>
  )
}

export function InstanceComparisonChart({ metricsByInstance, windowHours }: InstanceComparisonChartProps) {
  const [activeMetric, setActiveMetric] = useState<MetricKey>('cpu')
  const [highlighted, setHighlighted] = useState<string | null>(null)

  const instanceIDs = Object.keys(metricsByInstance)
  const metricDef = METRICS.find((m) => m.key === activeMetric)!

  const chartData = useMemo(() => {
    const allTs = instanceIDs.flatMap((id) =>
      metricsByInstance[id].map((m) => new Date(m.metricTime).getTime())
    )
    if (!allTs.length) return []
    const now = Math.max(...allTs)
    const windowStart = now - windowHours * 3600 * 1000
    const timeMap = new Map<number, Record<string, number>>()

    for (const id of instanceIDs) {
      const filtered = metricsByInstance[id].filter(
        (m) => new Date(m.metricTime).getTime() >= windowStart
      )
      for (const m of filtered) {
        const t = new Date(m.metricTime).getTime()
        if (!timeMap.has(t)) timeMap.set(t, {})
        timeMap.get(t)![id] = m[activeMetric] as number
      }
    }

    return Array.from(timeMap.entries())
      .sort(([a], [b]) => a - b)
      .map(([t, vals]) => ({
        displayTime: formatUTC8Time(new Date(t).toISOString()),
        ...vals,
      }))
  }, [metricsByInstance, activeMetric, windowHours, instanceIDs])

  if (instanceIDs.length < 2) return null

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-6">
      <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
        <div>
          <h3 className="text-sm font-semibold text-gray-900">Instance Comparison</h3>
          <p className="text-xs text-gray-400 mt-0.5">
            All {instanceIDs.length} instances overlaid — click legend to highlight
          </p>
        </div>
        <div className="flex items-center bg-gray-100 rounded-xl p-1 gap-0.5">
          {METRICS.map((m) => (
            <button key={m.key} onClick={() => setActiveMetric(m.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeMetric === m.key ? 'bg-white text-purple-600 shadow-card' : 'text-gray-500 hover:text-gray-700'
              }`}>
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Custom clickable legend */}
      <div className="flex flex-wrap gap-2 mb-4">
        {instanceIDs.map((id, i) => {
          const color = INSTANCE_COLORS[i % INSTANCE_COLORS.length]
          const isActive = highlighted === null || highlighted === id
          return (
            <button
              key={id}
              onClick={() => setHighlighted(highlighted === id ? null : id)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-mono font-medium transition-all ${
                isActive
                  ? 'bg-white border-gray-200 text-gray-700 shadow-sm'
                  : 'bg-gray-50 border-gray-100 text-gray-300'
              }`}
            >
              <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: isActive ? color : '#D1D5DB' }} />
              {id}
            </button>
          )
        })}
        {highlighted && (
          <button onClick={() => setHighlighted(null)}
            className="text-[10px] text-gray-400 hover:text-gray-600 underline underline-offset-2 px-1">
            Show all
          </button>
        )}
      </div>

      <ResponsiveContainer width="100%" height={220}>
        <LineChart data={chartData} margin={{ top: 4, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
          <XAxis dataKey="displayTime" tick={{ fontSize: 10, fill: '#94A3B8' }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
          <YAxis tick={{ fontSize: 10, fill: '#94A3B8' }} tickLine={false} axisLine={false}
            tickFormatter={metricDef.fmt} width={activeMetric === 'network' ? 64 : 44} />
          <Tooltip content={<CustomTooltip fmt={metricDef.fmt} />} />
          {instanceIDs.map((id, i) => {
            const color = INSTANCE_COLORS[i % INSTANCE_COLORS.length]
            const isActive = highlighted === null || highlighted === id
            return (
              <Line key={id} type="monotone" dataKey={id} name={id}
                stroke={color}
                strokeWidth={isActive ? (highlighted === id ? 3 : 2) : 1}
                strokeOpacity={isActive ? 1 : 0.15}
                dot={false} activeDot={isActive ? { r: 4 } : false}
                connectNulls
              />
            )
          })}
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
