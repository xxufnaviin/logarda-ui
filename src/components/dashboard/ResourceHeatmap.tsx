import { useState, useMemo } from 'react'
import type { Metric } from '../../types'
import { toUTC8 } from '../../utils/dayjs'

interface ResourceHeatmapProps {
  metricsByInstance: Record<string, Metric[]>
}

type MetricKey = 'cpu' | 'memory' | 'network'

const METRICS: { key: MetricKey; label: string }[] = [
  { key: 'cpu',    label: 'CPU' },
  { key: 'memory', label: 'Memory' },
  { key: 'network',label: 'Network' },
]

function getColor(v: number, metric: MetricKey, maxVal: number): string {
  if (v < 0) return '#F8FAFC' // no data

  if (metric === 'network') {
    // relative for network — units vary too much for absolute thresholds
    const norm = v / maxVal
    if (norm < 0.25) return '#D1FAE5'
    if (norm < 0.5)  return '#FEF9C3'
    if (norm < 0.75) return '#FED7AA'
    return '#FCA5A5'
  }

  // CPU and Memory — absolute percentage thresholds matching health system
  if (v < 40) return '#D1FAE5'  // healthy    <40%   green
  if (v < 60) return '#FEF9C3'  // normal     40-60% light purple
  if (v < 80) return '#FED7AA'  // elevated   60-80% purple
  return '#FCA5A5'               // high       >80%   red
}

function networkFmt(v: number) {
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`
  if (v >= 1_000) return `${(v / 1_000).toFixed(0)}K`
  return `${v.toFixed(0)}`
}

export function ResourceHeatmap({ metricsByInstance }: ResourceHeatmapProps) {
  const [activeMetric, setActiveMetric] = useState<MetricKey>('cpu')
  const instanceIDs = Object.keys(metricsByInstance)

  // Build X axis: unique time slots across all instances
  const { timeSlots, grid, maxVal } = useMemo(() => {
    // Collect all timestamps, group to 15-min buckets for readability
    const BUCKET_MS = 15 * 60 * 1000
    const bucketMap = new Map<number, Map<string, number[]>>()

    for (const id of instanceIDs) {
      for (const m of metricsByInstance[id]) {
        const t = new Date(m.metricTime).getTime()
        const bucket = Math.floor(t / BUCKET_MS) * BUCKET_MS
        if (!bucketMap.has(bucket)) bucketMap.set(bucket, new Map())
        const instMap = bucketMap.get(bucket)!
        if (!instMap.has(id)) instMap.set(id, [])
        instMap.get(id)!.push(m[activeMetric] as number)
      }
    }

    const sortedBuckets = Array.from(bucketMap.keys()).sort((a, b) => a - b)

    // Limit to last 48 buckets (12 hours at 15-min resolution) for readability
    const displayBuckets = sortedBuckets.slice(-48)

    const timeSlots = displayBuckets.map((t) =>
      toUTC8(new Date(t).toISOString()).format('HH:mm')
    )

    // grid[instanceIdx][timeIdx] = avg value
    const grid: (number | null)[][] = instanceIDs.map((id) =>
      displayBuckets.map((bucket) => {
        const vals = bucketMap.get(bucket)?.get(id)
        return vals && vals.length ? vals.reduce((a: number, b: number) => a + b, 0) / vals.length : null
      })
    )

    const allVals = grid.flat().filter((v): v is number => v !== null)
    const maxVal = allVals.length ? Math.max(...allVals) : 1

    return { timeSlots, grid, maxVal }
  }, [metricsByInstance, activeMetric, instanceIDs])

  const fmtVal = (v: number) => activeMetric === 'network' ? networkFmt(v) : `${v.toFixed(1)}%`
  
  if (instanceIDs.length === 0) return null

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-6">
      <div className="flex items-start justify-between mb-5 flex-wrap gap-3">
        <div>
          <h3 className="text-sm font-semibold text-gray-900">Resource Utilisation Heatmap</h3>
          <p className="text-xs text-gray-400 mt-0.5">
            X = time (15-min buckets) · Y = instance — color intensity = utilisation level
          </p>
        </div>
        <div className="flex items-center bg-gray-100 rounded-xl p-1 gap-0.5">
          {METRICS.map((m) => (
            <button key={m.key} onClick={() => setActiveMetric(m.key)}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                activeMetric === m.key ? 'bg-white text-purple-600 shadow-card' : 'text-gray-500 hover:text-gray-700'
              }`}>
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {timeSlots.length === 0 ? (
        <div className="h-32 flex items-center justify-center text-sm text-gray-400">No data</div>
      ) : (
        <div className="overflow-x-auto" style={{ scrollbarWidth: 'none' }}>
          <div style={{ minWidth: Math.max(timeSlots.length * 16 + 120, 400) }}>
            {/* X axis labels */}
            <div className="flex mb-2" style={{ paddingLeft: 120 }}>
              {timeSlots.map((t, i) => (
                <div key={i} className="flex-1 text-center text-[8px] text-gray-400 font-mono"
                  style={{ minWidth: 14 }}>
                  {i % 8 === 0 ? t : ''}
                </div>
              ))}
            </div>

            {/* Heatmap rows — Y axis = instance */}
            {instanceIDs.map((id, ri) => (
              <div key={id} className="flex items-center mb-1">
                <div className="text-[10px] text-gray-500 font-mono text-right pr-2 flex-shrink-0"
                  style={{ width: 118 }} title={id}>
                  {id}
                </div>
                <div className="flex flex-1 gap-px">
                  {grid[ri].map((val, ci) => (
                    <div
                      key={ci}
                      className="flex-1 h-6 rounded-sm cursor-default"
                      style={{
                        background: val !== null ? getColor(val, activeMetric, maxVal) : '#F1F5F9',
                        minWidth: 14,
                      }}
                      title={val !== null ? `${timeSlots[ci]} — ${id}: ${fmtVal(val)}` : 'No data'}
                    />
                  ))}
                </div>
              </div>
            ))}

            {/* Legend */}
            <div className="flex items-center gap-2 mt-4 justify-end">
              <span className="text-[10px] text-gray-400">Low</span>
              {['#F8FAFC', '#D1FAE5', '#FEF9C3', '#FED7AA', '#FCA5A5'].map((c) => (
                <div key={c} className="w-6 h-3 rounded-sm" style={{ background: c, border: '1px solid #E5E7EB' }} />
              ))}
              <span className="text-[10px] text-gray-400">High</span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
