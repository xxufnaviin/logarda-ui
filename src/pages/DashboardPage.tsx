import { useEffect, useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../stores/authStore'
import { useUserStore } from '../stores/userStore'
import { useMetricsStore } from '../stores/metricsStore'
import { useLogsStore } from '../stores/logsStore'
import { useSettingsStore } from '../stores/settingsStore'
import { useInit } from '../hooks/useInit'
import { fetchMetrics } from '../api'
import { CollectorModal } from '../components/dashboard/CollectorModal'
import { AWSCredentialsBanner } from '../components/dashboard/AWSCredentialsBanner'
import { EmptyState } from '../components/dashboard/EmptyState'
import { InstanceSection } from '../components/dashboard/InstanceSection'
import { DurationSelector } from '../components/dashboard/DurationSelector'
import { PredictModal } from '../components/dashboard/PredictModal'
import { ChartSkeleton } from '../components/common/Skeleton'
import { GlobalStats } from '../components/dashboard/GlobalStats'
import { InstanceComparisonChart } from '../components/dashboard/InstanceComparisonChart'
import { InstanceRankingPanel } from '../components/dashboard/InstanceRankingPanel'
import { ResourceHeatmap } from '../components/dashboard/ResourceHeatmap'
import { computeGlobalStats } from '../utils/stats'
import { formatUTC8Full } from '../utils/dayjs'
import type { Duration } from '../types'

export function DashboardPage() {
  const navigate = useNavigate()
  const username = useAuthStore((s) => s.username)
  const user = useUserStore((s) => s.user)
  const userLoading = useUserStore((s) => s.loading)
  const {
    actualMetricsByInstance,
    predictedMetricsByInstance,
    loading: metricsLoading,
    setActualMetrics,
    setLoading: setMetricsLoading,
  } = useMetricsStore()
  const { logs } = useLogsStore()
  const {
    metricsDuration,
    logsDuration,
    predictionDuration,
    setMetricsDuration,
    setPredictionDuration,
  } = useSettingsStore()
  const { initialize } = useInit()

  const [collectorModalOpen, setCollectorModalOpen] = useState(false)
  const [predictModalOpen, setPredictModalOpen] = useState(false)
  const [initialized, setInitialized] = useState(false)
  // WS-only notification: tracks logs that arrived via WebSocket, each with a 30s countdown
  const [wsNotifs, setWsNotifs] = useState<{ log: typeof logs[number]; arrivedAt: number; remaining: number }[]>([])
  const wsNotifsRef = useRef<{ log: typeof logs[number]; arrivedAt: number; remaining: number }[]>([])
  const prevLogsLenRef = useRef(0)

  useEffect(() => {
    if (!initialized && username) {
      setInitialized(true)
      initialize()
    }
  }, [username, initialize, initialized])

  useEffect(() => {
    if (user && !user.CollectorOn) {
      setCollectorModalOpen(true)
    }
  }, [user])

  // Detect new WS arrivals by watching logs length
  useEffect(() => {
    if (logs.length > prevLogsLenRef.current) {
      const newLogs = logs.slice(0, logs.length - prevLogsLenRef.current)
      const now = Date.now()
      const newNotifs = newLogs.map((log) => ({ log, arrivedAt: now, remaining: 30 }))
      setWsNotifs((prev) => {
        const updated = [...newNotifs, ...prev]
        wsNotifsRef.current = updated
        return updated
      })
    }
    prevLogsLenRef.current = logs.length
  }, [logs.length])

  // Tick down the 30s countdown every second, remove expired
  useEffect(() => {
    if (wsNotifs.length === 0) return
    const interval = setInterval(() => {
      setWsNotifs((prev) => {
        const updated = prev
          .map((n) => ({ ...n, remaining: Math.max(0, 30 - Math.floor((Date.now() - n.arrivedAt) / 1000)) }))
          .filter((n) => n.remaining > 0)
        wsNotifsRef.current = updated
        return updated
      })
    }, 1000)
    return () => clearInterval(interval)
  }, [wsNotifs.length > 0])

  const handleMetricsDurationChange = async (d: Duration) => {
    setMetricsDuration(d)
    if (!username) return
    setMetricsLoading(true)
    try {
      const res = await fetchMetrics(username, d)
      setActualMetrics(Array.isArray(res.data) ? res.data : [])
    } finally {
      setMetricsLoading(false)
    }
  }

  const instanceIDs = Object.keys(actualMetricsByInstance)
  const hasMetrics = instanceIDs.length > 0
  const multipleInstances = instanceIDs.length > 1
  const missingCredentials = !user?.AccessKeyID || !user?.AccessKeySecret || !user?.Region
  const isLoading = userLoading || metricsLoading
  const globalStats = computeGlobalStats(actualMetricsByInstance, logs, logsDuration)
  // recentLogs not used for notification panel anymore — panel uses wsNotifs

  return (
    <div className="p-6 lg:p-8 max-w-screen-2xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-sm text-gray-500 mt-0.5">Real-time cloud infrastructure monitoring</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setPredictModalOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-purple-500 hover:from-purple-500 hover:to-purple-400 text-white text-xs font-semibold transition-all shadow-sm"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" />
            </svg>
            Predict
          </button>
          <DurationSelector label="Forecast:" value={predictionDuration} onChange={setPredictionDuration} />
        </div>
      </div>

      {/* AWS credentials warning */}
      {user && missingCredentials && (
        <div className="mb-6"><AWSCredentialsBanner /></div>
      )}

      {/* Global stats */}
      {!isLoading && globalStats && (
        <GlobalStats
          instanceCount={globalStats.instanceCount}
          region={user?.Region ?? null}
          avgCpu={globalStats.avgCpu}
          avgMemory={globalStats.avgMemory}
          cpuStatus={globalStats.cpuStatus}
          memoryStatus={globalStats.memoryStatus}
          errorCount={globalStats.errorCount}
          explainedCount={globalStats.explainedCount}
          logWindowHours={logsDuration}
        />
      )}

      {/* WS-only error notification panel — expires 30s after arrival */}
      {wsNotifs.length > 0 && (
        <div className="mb-8 bg-white rounded-2xl border-2 border-orange-200 shadow-elevated overflow-hidden w-full">
          <div className="flex items-center justify-between px-5 py-4 bg-gradient-to-r from-orange-50 to-red-50 border-b border-orange-100">
            <div className="flex items-center gap-3">
              <div className="relative flex-shrink-0">
                <div className="w-9 h-9 rounded-xl bg-orange-100 flex items-center justify-center">
                  <svg className="w-5 h-5 text-orange-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
                  </svg>
                </div>
                <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-orange-500 border-2 border-white animate-ping" />
                <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-orange-500 border-2 border-white" />
              </div>
              <div>
                <p className="text-sm font-bold text-orange-800">
                  {wsNotifs.length} new cloud error{wsNotifs.length > 1 ? 's' : ''} detected
                </p>
                <p className="text-xs text-orange-500">Live — arriving via WebSocket</p>
              </div>
            </div>
            <button
              onClick={() => { setWsNotifs([]); navigate('/logs') }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold transition-all shadow-sm"
            >
              View all
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
              </svg>
            </button>
          </div>
          <div className="divide-y divide-gray-50 overflow-y-auto" style={{ maxHeight: 220 }}>
            {wsNotifs.map((notif, idx) => (
              <div key={idx} className="flex items-start gap-3 px-5 py-3 hover:bg-gray-50/60 transition-colors">
                <div className="w-7 h-7 rounded-lg bg-red-50 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <svg className="w-3.5 h-3.5 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
                  </svg>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-0.5">
                    <span className="text-xs font-bold text-orange-600">{notif.log.serviceName}</span>
                    <span className="text-[10px] font-mono text-red-500 bg-red-50 px-1.5 py-0.5 rounded">{notif.log.errorCode}</span>
                    <span className="text-xs text-gray-600 font-medium">{notif.log.eventName}</span>
                  </div>
                  {notif.log.errorExplained && notif.log.explanation && (
                    <p className="text-xs text-gray-400 leading-relaxed line-clamp-1 overflow-hidden">
                      {(() => { try { const p = JSON.parse(notif.log.explanation) as {explanation?: string}; return p.explanation ?? notif.log.explanation } catch { return notif.log.explanation } })()}
                    </p>
                  )}
                </div>
                {/* Countdown timer */}
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <span className="text-[10px] text-gray-400 font-mono whitespace-nowrap">
                    {formatUTC8Full(notif.log.eventTime)}
                  </span>
                  <span className={`text-[10px] font-bold tabular-nums px-1.5 py-0.5 rounded-md ${
                    notif.remaining <= 10 ? 'bg-red-50 text-red-500' : 'bg-orange-50 text-orange-500'
                  }`}>
                    {notif.remaining}s
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Metrics section */}
      <section className="mb-10">
        <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="w-1 h-5 rounded-full bg-purple-600" />
            <h2 className="text-base font-semibold text-gray-900">Instance Metrics</h2>
          </div>
          <DurationSelector label="History:" value={metricsDuration} onChange={handleMetricsDurationChange} />
        </div>

        {isLoading ? (
          <div className="space-y-8">
            {[0, 1].map((i) => (
              <div key={i} className="space-y-4">
                <div className="h-4 w-48 bg-gray-100 rounded-lg animate-shimmer" />
                <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
                  <ChartSkeleton /><ChartSkeleton /><ChartSkeleton />
                </div>
              </div>
            ))}
          </div>
        ) : !hasMetrics ? (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-card">
            <EmptyState />
          </div>
        ) : (
          <div className="space-y-8">
            {instanceIDs.map((id) => (
              <InstanceSection
                key={id}
                instanceID={id}
                actualMetrics={actualMetricsByInstance[id] ?? []}
                predictedMetrics={predictedMetricsByInstance[id] ?? []}
                windowHours={metricsDuration}
                forecastHours={predictionDuration}
              />
            ))}
          </div>
        )}
      </section>

      {/* ── NEW: Instance Comparison — only shown when >1 instance ── */}
      {!isLoading && multipleInstances && (
        <section className="mb-10">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-1 h-5 rounded-full bg-purple-600" />
            <h2 className="text-base font-semibold text-gray-900">Instance Comparison</h2>
          </div>
          <InstanceComparisonChart
            metricsByInstance={actualMetricsByInstance}
            windowHours={metricsDuration}
          />
        </section>
      )}

      {/* ── NEW: Instance Ranking Panel ── */}
      {!isLoading && hasMetrics && (
        <section className="mb-10">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-1 h-5 rounded-full bg-purple-600" />
            <h2 className="text-base font-semibold text-gray-900">Instance Rankings</h2>
          </div>
          <InstanceRankingPanel metricsByInstance={actualMetricsByInstance} />
        </section>
      )}

      {/* ── NEW: Resource Utilisation Heatmap ── */}
      {!isLoading && hasMetrics && (
        <section className="mb-10">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-1 h-5 rounded-full bg-purple-600" />
            <h2 className="text-base font-semibold text-gray-900">Resource Utilisation Heatmap</h2>
          </div>
          <ResourceHeatmap metricsByInstance={actualMetricsByInstance} />
        </section>
      )}

      <CollectorModal open={collectorModalOpen} onClose={() => setCollectorModalOpen(false)} />
      <PredictModal open={predictModalOpen} onClose={() => setPredictModalOpen(false)} />
    </div>
  )
}
