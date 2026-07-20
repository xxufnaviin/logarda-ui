import { useMemo } from 'react'
import { MetricsChart } from '../charts/MetricsChart'
import { InstanceStatsBar } from './InstanceStatsBar'
import { computeInstanceStats } from '../../utils/stats'
import type { Metric, PredictedMetric } from '../../types'

interface InstanceSectionProps {
  instanceID: string
  actualMetrics: Metric[]
  predictedMetrics: PredictedMetric[]
  windowHours: number
  forecastHours: number
}

export function InstanceSection({
  instanceID,
  actualMetrics,
  predictedMetrics,
  windowHours,
  forecastHours,
}: InstanceSectionProps) {
  const stats = useMemo(() => computeInstanceStats(actualMetrics), [actualMetrics])

  return (
    <div className="space-y-3 animate-fade-in">
      <div className="flex items-center gap-3">
        <div className="w-2 h-2 rounded-full bg-purple-500 flex-shrink-0" />
        <h3 className="text-sm font-semibold text-gray-500 font-mono">
          Instance: <span className="text-purple-600">{instanceID}</span>
        </h3>
        <div className="flex-1 h-px bg-gray-100" />
      </div>

      <InstanceStatsBar stats={stats} />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <MetricsChart
          title="CPU Usage (%)"
          actualData={actualMetrics}
          predictedData={predictedMetrics}
          dataKey="cpu"
          formatter={(v) => `${v.toFixed(2)}%`}
          spikeIndices={stats.cpuSpikes}
          windowHours={windowHours}
          forecastHours={forecastHours}
        />
        <MetricsChart
          title="Memory Usage (%)"
          actualData={actualMetrics}
          predictedData={predictedMetrics}
          dataKey="memory"
          formatter={(v) => `${v.toFixed(2)}%`}
          spikeIndices={stats.memorySpikes}
          windowHours={windowHours}
          forecastHours={forecastHours}
        />
        <MetricsChart
          title="Network I/O"
          actualData={actualMetrics}
          predictedData={predictedMetrics}
          dataKey="network"
          spikeIndices={stats.networkSpikes}
          windowHours={windowHours}
          forecastHours={forecastHours}
        />
      </div>
    </div>
  )
}
