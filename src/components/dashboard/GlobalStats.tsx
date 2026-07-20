import type { HealthStatus } from '../../utils/stats'
import { HEALTH_LABEL, HEALTH_COLOR, HEALTH_DOT } from '../../utils/stats'

interface GlobalStatsProps {
  instanceCount: number
  region: string | null
  avgCpu: number
  avgMemory: number
  cpuStatus: HealthStatus
  memoryStatus: HealthStatus
  errorCount: number
  explainedCount: number
  logWindowHours: number
}

function StatCard({
  label, value, sub, status, accent, icon,
}: {
  label: string; value: string; sub: string; status?: HealthStatus; accent?: 'purple' | 'orange'; icon: React.ReactNode
}) {
  const valColor = status ? HEALTH_COLOR[status] : accent === 'purple' ? 'text-purple-600' : accent === 'orange' ? 'text-orange-500' : 'text-gray-900'
  const iconBg = status
    ? status === 'healthy' ? 'bg-green-50 text-green-500' : status === 'monitor' ? 'bg-yellow-50 text-yellow-500' : 'bg-red-50 text-red-500'
    : accent === 'purple' ? 'bg-purple-50 text-purple-500' : 'bg-orange-50 text-orange-500'

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-5 hover:shadow-elevated transition-shadow duration-200">
      <div className="flex items-start justify-between mb-3">
        <p className="text-xs font-medium text-gray-400">{label}</p>
        <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${iconBg}`}>
          {icon}
        </div>
      </div>
      <p className={`text-2xl font-bold mb-1 ${valColor}`}>{value}</p>
      <div className="flex items-center gap-1.5">
        {status && <span className={`w-1.5 h-1.5 rounded-full ${HEALTH_DOT[status]}`} />}
        <p className="text-xs text-gray-400">{status ? HEALTH_LABEL[status] : sub}</p>
      </div>
    </div>
  )
}

export function GlobalStats({ instanceCount, region, avgCpu, avgMemory, cpuStatus, memoryStatus, errorCount, explainedCount, logWindowHours }: GlobalStatsProps) {
  return (
    <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
      <StatCard
        label="Active instances" value={String(instanceCount)} sub={region ?? 'Unknown region'} accent="purple"
        icon={<svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5.25 14.25h13.5m-13.5 0a3 3 0 01-3-3m3 3a3 3 0 100 6h13.5a3 3 0 100-6m-16.5-3a3 3 0 013-3h13.5a3 3 0 013 3m-19.5 0a4.5 4.5 0 01.9-2.7L5.737 5.1a3.375 3.375 0 012.7-1.35h7.126c1.062 0 2.062.5 2.7 1.35l2.587 3.45a4.5 4.5 0 01.9 2.7m0 0a3 3 0 01-3 3m0 3h.008v.008h-.008v-.008zm0-6h.008v.008h-.008v-.008zm-3 6h.008v.008h-.008v-.008zm0-6h.008v.008h-.008v-.008z" /></svg>}
      />
      <StatCard
        label="Avg CPU" value={`${avgCpu.toFixed(1)}%`} sub="" status={cpuStatus}
        icon={<svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8.25 3v1.5M4.5 8.25H3m18 0h-1.5M4.5 12H3m18 0h-1.5m-15 3.75H3m18 0h-1.5M8.25 19.5V21M12 3v1.5m0 15V21m3.75-18v1.5m0 15V21m-9-1.5h10.5a2.25 2.25 0 002.25-2.25V6.75a2.25 2.25 0 00-2.25-2.25H6.75A2.25 2.25 0 004.5 6.75v10.5a2.25 2.25 0 002.25 2.25zm.75-12h9v9h-9v-9z" /></svg>}
      />
      <StatCard
        label="Avg Memory" value={`${avgMemory.toFixed(1)}%`} sub="" status={memoryStatus}
        icon={<svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M20.25 6.375c0 2.278-3.694 4.125-8.25 4.125S3.75 8.653 3.75 6.375m16.5 0c0-2.278-3.694-4.125-8.25-4.125S3.75 4.097 3.75 6.375m16.5 0v11.25c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125V6.375m16.5 2.625c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125" /></svg>}
      />
      <StatCard
        label={`Errors (${logWindowHours}h)`} value={String(errorCount)} sub={`${explainedCount} explained by AI`} accent="orange"
        icon={<svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" /></svg>}
      />
    </div>
  )
}
