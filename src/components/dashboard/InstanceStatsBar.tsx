import type { InstanceStats } from '../../utils/stats'
import { HEALTH_LABEL, HEALTH_COLOR, HEALTH_BG, HEALTH_DOT } from '../../utils/stats'

function networkFmt(v: number) {
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(2)} MB/s`
  if (v >= 1_000) return `${(v / 1_000).toFixed(2)} KB/s`
  return `${v.toFixed(0)} B/s`
}

interface InstanceStatsBarProps {
  stats: InstanceStats
}

export function InstanceStatsBar({ stats }: InstanceStatsBarProps) {
  const highUsage = stats.cpuStatus === 'high' || stats.memoryStatus === 'high'
  const monitorUsage =
    !highUsage && (stats.cpuStatus === 'monitor' || stats.memoryStatus === 'monitor')

  const totalSpikes =
    stats.cpuSpikes.length + stats.memorySpikes.length + stats.networkSpikes.length

  return (
    <div className="space-y-3 mb-4">
      {/* High usage warning */}
      {highUsage && (
        <div className="flex items-start gap-3 px-4 py-3 bg-red-50 border border-red-200 rounded-xl">
          <svg className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
          </svg>
          <div>
            <p className="text-xs font-semibold text-red-700">High usage detected</p>
            <p className="text-xs text-red-600 mt-0.5">
              This instance is in a high-load zone (above 80%). Monitor workload and consider scaling up.
            </p>
          </div>
        </div>
      )}

      {/* Monitor warning */}
      {monitorUsage && (
        <div className="flex items-start gap-3 px-4 py-3 bg-yellow-50 border border-yellow-200 rounded-xl">
          <svg className="w-4 h-4 text-yellow-500 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.641 0-8.573-3.007-9.963-7.178z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          <div>
            <p className="text-xs font-semibold text-yellow-700">Performance monitoring recommended</p>
            <p className="text-xs text-yellow-600 mt-0.5">
              Usage is elevated (60–80%). Keep an eye on workload and performance trends.
            </p>
          </div>
        </div>
      )}

      {/* Stats row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        <Chip
          label="Avg CPU"
          value={`${stats.avgCpu.toFixed(2)}%`}
          status={stats.cpuStatus}
        />
        <Chip
          label="Avg Memory"
          value={`${stats.avgMemory.toFixed(2)}%`}
          status={stats.memoryStatus}
        />
        <Chip
          label="Avg Network"
          value={networkFmt(stats.avgNetwork)}
          accent="purple"
        />
        <Chip
          label="Peak CPU"
          value={`${stats.maxCpu.toFixed(2)}%`}
          status={stats.cpuStatus}
        />
        <Chip
          label="Peak Memory"
          value={`${stats.maxMemory.toFixed(2)}%`}
          status={stats.memoryStatus}
        />
        <Chip
          label="Spikes"
          value={totalSpikes === 0 ? 'None' : `${totalSpikes} detected`}
          spikeCount={totalSpikes}
        />
      </div>
    </div>
  )
}

function Chip({
  label,
  value,
  status,
  spikeCount,
  accent,
}: {
  label: string
  value: string
  status?: ReturnType<typeof HEALTH_LABEL extends Record<infer K, unknown> ? () => K : never>
  spikeCount?: number
  accent?: 'purple'
}) {
  const isSpike = spikeCount !== undefined
  const hasSpike = isSpike && spikeCount > 0

  const bg = status
    ? HEALTH_BG[status as keyof typeof HEALTH_BG]
    : hasSpike
    ? 'bg-orange-50 border-orange-200'
    : accent === 'purple'
    ? 'bg-purple-50 border-purple-100'
    : 'bg-gray-50 border-gray-100'

  const textColor = status
    ? HEALTH_COLOR[status as keyof typeof HEALTH_COLOR]
    : hasSpike
    ? 'text-orange-600'
    : accent === 'purple'
    ? 'text-purple-600'
    : 'text-gray-700'

  const dot = status ? HEALTH_DOT[status as keyof typeof HEALTH_DOT] : accent === 'purple' ? 'bg-purple-500' : null

  return (
    <div className={`px-3 py-2 rounded-xl border ${bg}`}>
      <p className="text-[10px] font-medium text-gray-400 mb-0.5">{label}</p>
      <div className="flex items-center gap-1.5">
        {dot && <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${dot}`} />}
        {hasSpike && (
          <svg className="w-3 h-3 text-orange-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
          </svg>
        )}
        <p className={`text-xs font-semibold ${textColor}`}>{value}</p>
      </div>
    </div>
  )
}
