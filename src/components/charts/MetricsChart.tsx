import {
  ComposedChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts'
import type { Metric, PredictedMetric } from '../../types'
import { formatUTC8Time } from '../../utils/dayjs'

interface MetricsChartProps {
  title: string
  actualData: Metric[]
  predictedData: PredictedMetric[]
  dataKey: 'cpu' | 'memory' | 'network'
  formatter?: (v: number) => string
  spikeIndices?: number[]
  windowHours: number
  forecastHours: number
}

function networkFormatter(v: number) {
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(2)} MB/s`
  if (v >= 1_000) return `${(v / 1_000).toFixed(2)} KB/s`
  return `${v.toFixed(0)} B/s`
}

const CustomTooltip = ({
  active,
  payload,
  label,
  formatter,
}: {
  active?: boolean
  payload?: Array<{ name: string; value: number; color: string }>
  label?: string
  formatter: (v: number) => string
}) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white border border-gray-100 rounded-xl shadow-elevated px-4 py-3 text-xs z-50">
      <p className="text-gray-400 mb-2 font-medium">{label}</p>
      {payload.map((p) => (
        <div key={p.name} className="flex items-center gap-2 mb-1">
          <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: p.color }} />
          <span className="text-gray-600 capitalize">{p.name}:</span>
          <span className="font-semibold text-gray-900">{formatter(p.value)}</span>
        </div>
      ))}
    </div>
  )
}

export function MetricsChart({
  title,
  actualData,
  predictedData,
  dataKey,
  formatter,
  spikeIndices = [],
  windowHours,
  forecastHours,
}: MetricsChartProps) {
  const fmt = formatter ?? (dataKey === 'network' ? networkFormatter : (v: number) => v.toFixed(2))
  const hasPredictions = predictedData.length > 0

  // --- Actual window ---
  // Window end = latest actual timestamp (or now if no data)
  const actualTimestamps = actualData.map((m) => new Date(m.metricTime).getTime())
  const actualWindowEnd = actualTimestamps.length > 0 ? Math.max(...actualTimestamps) : Date.now()
  const actualWindowStart = actualWindowEnd - windowHours * 60 * 60 * 1000

  // Filter actual data to the window
  const windowedActual = actualData.filter(
    (m) => new Date(m.metricTime).getTime() >= actualWindowStart
  )

  // --- Predicted extension ---
  // Predicted data lives entirely to the right of actualWindowEnd
  // X axis extends by forecastHours beyond actualWindowEnd when predictions exist
  const chartEnd = hasPredictions
    ? actualWindowEnd + forecastHours * 60 * 60 * 1000
    : actualWindowEnd
  // Filter predicted to only those within forecast extension
  const windowedPredicted = predictedData.filter((m) => {
    const t = new Date(m.metrictime).getTime()
    return t > actualWindowEnd && t <= chartEnd
  })

  // --- Build unified chart points ---
  type ChartPoint = {
    time: number
    displayTime: string
    actual?: number
    predicted?: number
  }

  const actualPoints: ChartPoint[] = windowedActual.map((m) => ({
    time: new Date(m.metricTime).getTime(),
    displayTime: formatUTC8Time(m.metricTime),
    actual: m[dataKey] as number,
  }))

  const predictedPoints: ChartPoint[] = windowedPredicted.map((m) => ({
    time: new Date(m.metrictime).getTime(),
    displayTime: formatUTC8Time(m.metrictime),
    predicted: m[dataKey as keyof PredictedMetric] as number,
  }))

  // Merge by timestamp
  const merged = new Map<number, ChartPoint>()
  for (const p of actualPoints) merged.set(p.time, { ...p })
  for (const p of predictedPoints) {
    const existing = merged.get(p.time)
    if (existing) existing.predicted = p.predicted
    else merged.set(p.time, { ...p })
  }

  // Bridge: copy last actual value into predicted at junction for visual continuity
  if (actualPoints.length > 0 && predictedPoints.length > 0) {
    const lastActual = actualPoints[actualPoints.length - 1]
    const junction = merged.get(lastActual.time) ?? lastActual
    // Insert a bridge point at actualWindowEnd with both actual and predicted value
    merged.set(lastActual.time, { ...junction, predicted: junction.actual })
  }

  const allPoints = Array.from(merged.values()).sort((a, b) => a.time - b.time)

  // Y domain
  const allValues = allPoints.flatMap((p) =>
    [p.actual, p.predicted].filter((v): v is number => v !== undefined)
  )
  const minVal = allValues.length > 0 ? Math.min(...allValues) : 0
  const maxVal = allValues.length > 0 ? Math.max(...allValues) : 1
  const pad = (maxVal - minVal) * 0.15 || maxVal * 0.1
  const yDomain: [number, number] = [Math.max(0, minVal - pad), maxVal + pad]

  // X axis: tick marks at every data point (5-min intervals)
  // Labels shown at controlled intervals based on window size
  const labelIntervalMinutes =
    windowHours <= 1 ? 10 :
    windowHours <= 3 ? 20 :
    windowHours <= 6 ? 30 :
    windowHours <= 12 ? 60 : 120

  const labelIntervalMs = labelIntervalMinutes * 60 * 1000
  const firstLabel = Math.ceil(actualWindowStart / labelIntervalMs) * labelIntervalMs
  const labelSet = new Set<string>()
  for (let t = firstLabel; t <= chartEnd; t += labelIntervalMs) {
    labelSet.add(formatUTC8Time(new Date(t).toISOString()))
  }

  // All data point times as tick positions
  const xTicks = allPoints.map((p) => p.displayTime)

  // Reference line at the actual/predicted boundary
  const boundaryLabel = actualPoints.length > 0
    ? formatUTC8Time(new Date(actualWindowEnd).toISOString())
    : null

  const hasData = allPoints.length > 0
  const yAxisWidth = dataKey === 'network' ? 64 : 44

  return (
    <div className="bg-white rounded-2xl shadow-card border border-gray-100 p-5">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <h4 className="text-sm font-semibold text-gray-800">{title}</h4>
          {spikeIndices.length > 0 && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-orange-50 border border-orange-100 text-[10px] font-semibold text-orange-600">
              <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
              </svg>
              {spikeIndices.length} spike{spikeIndices.length > 1 ? 's' : ''}
            </span>
          )}
        </div>
        <div className="flex items-center gap-3 text-xs">
          <div className="flex items-center gap-1.5">
            <div className="w-5 h-0.5 bg-purple-600 rounded" />
            <span className="text-gray-400">Actual</span>
          </div>
          {hasPredictions && (
            <div className="flex items-center gap-1.5">
              <div
                className="w-5 h-0.5"
                style={{ background: 'repeating-linear-gradient(to right,#F97316 0,#F97316 4px,transparent 4px,transparent 7px)' }}
              />
              <span className="text-gray-400">Predicted</span>
            </div>
          )}
        </div>
      </div>

      {!hasData ? (
        <div className="h-40 flex items-center justify-center text-sm text-gray-400">
          No data available
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={180}>
          <ComposedChart data={allPoints} margin={{ top: 4, right: 16, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
            <XAxis
              dataKey="displayTime"
              tickLine={{ stroke: '#E2E8F0', strokeWidth: 1 }}
              axisLine={false}
              ticks={xTicks}
              interval={0}
              height={24}
              tick={(props: { x: number; y: number; payload: { value: string } }) => {
                const show = labelSet.has(props.payload.value)
                if (!show) return <g />
                return (
                  <g transform={`translate(${props.x},${props.y})`}>
                    <text x={0} y={0} dy={12} textAnchor="middle" fill="#94A3B8" fontSize={10}>
                      {props.payload.value}
                    </text>
                  </g>
                )
              }}
            />
            <YAxis
              domain={yDomain}
              tick={{ fontSize: 10, fill: '#94A3B8' }}
              tickLine={false}
              axisLine={false}
              tickFormatter={fmt}
              width={yAxisWidth}
            />
            <Tooltip content={<CustomTooltip formatter={fmt} />} />
            {/* Boundary line between actual and predicted */}
            {hasPredictions && boundaryLabel && (
              <ReferenceLine
                x={boundaryLabel}
                stroke="#E5E7EB"
                strokeDasharray="4 2"
                label={{ value: 'now', position: 'insideTopRight', fontSize: 9, fill: '#9CA3AF' }}
              />
            )}
            <Line
              type="monotone"
              dataKey="actual"
              name="actual"
              stroke="#7C3AED"
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4, fill: '#7C3AED' }}
              connectNulls
            />
            {hasPredictions && (
              <Line
                type="monotone"
                dataKey="predicted"
                name="predicted"
                stroke="#F97316"
                strokeWidth={2}
                strokeDasharray="6 3"
                dot={false}
                activeDot={{ r: 4, fill: '#F97316' }}
                connectNulls
              />
            )}
          </ComposedChart>
        </ResponsiveContainer>
      )}
    </div>
  )
}
