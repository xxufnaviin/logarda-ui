import { useMemo, useState, useEffect } from 'react'
import type { Metric } from '../../types'

interface InstanceRankingPanelProps {
  metricsByInstance: Record<string, Metric[]>
}

type MetricKey = 'cpu' | 'memory' | 'network'

function networkFmt(v: number) {
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(2)} MB/s`
  if (v >= 1_000) return `${(v / 1_000).toFixed(2)} KB/s`
  return `${v.toFixed(0)} B/s`
}

const METRIC_CONFIG: {
  key: MetricKey
  label: string
  fmt: (v: number) => string
  color: string
  barColor: string
  textColor: string
  bg: string
  border: string
}[] = [
  { key: 'cpu',    label: 'CPU',    fmt: (v) => `${v.toFixed(2)}%`, color: '#7C3AED', barColor: 'bg-purple-500', textColor: 'text-purple-600', bg: 'bg-purple-50', border: 'border-purple-100' },
  { key: 'memory', label: 'Memory', fmt: (v) => `${v.toFixed(2)}%`, color: '#059669', barColor: 'bg-emerald-500', textColor: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-100' },
  { key: 'network',label: 'Network',fmt: networkFmt,                  color: '#F97316', barColor: 'bg-orange-500',  textColor: 'text-orange-600',  bg: 'bg-orange-50',  border: 'border-orange-100'  },
]

function avg(arr: number[]) {
  return arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0
}

const METRIC_SLIDES = [
  {
    key: 'cpu',
    label: 'CPU',
    labelColor: 'text-purple-500',
    bg: 'bg-purple-50',
    border: 'border-purple-100',
    dotColor: 'bg-purple-500',
    icon: (
      <svg className="w-4 h-4 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 3v1.5M4.5 8.25H3m18 0h-1.5M4.5 12H3m18 0h-1.5m-15 3.75H3m18 0h-1.5M8.25 19.5V21M12 3v1.5m0 15V21m3.75-18v1.5m0 15V21m-9-1.5h10.5a2.25 2.25 0 002.25-2.25V6.75a2.25 2.25 0 00-2.25-2.25H6.75A2.25 2.25 0 004.5 6.75v10.5a2.25 2.25 0 002.25 2.25zm.75-12h9v9h-9v-9z" />
      </svg>
    ),
    title: 'High CPU — what it means',
    body: 'A #1 CPU ranking means this instance is handling the most compute-heavy workload. If it consistently exceeds 80%, consider vertical scaling, distributing compute tasks, or reviewing scheduled jobs that may be causing spikes.',
  },
  {
    key: 'memory',
    label: 'Memory',
    labelColor: 'text-emerald-600',
    bg: 'bg-emerald-50',
    border: 'border-emerald-100',
    dotColor: 'bg-emerald-500',
    icon: (
      <svg className="w-4 h-4 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 6.375c0 2.278-3.694 4.125-8.25 4.125S3.75 8.653 3.75 6.375m16.5 0c0-2.278-3.694-4.125-8.25-4.125S3.75 4.097 3.75 6.375m16.5 0v11.25c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125V6.375m16.5 2.625c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125" />
      </svg>
    ),
    title: 'High Memory — what it means',
    body: 'Sustained memory pressure often signals in-memory caching, large dataset processing, or gradual memory leaks. High memory on one instance while others are low suggests uneven data distribution. Watch for OOM errors if it approaches 90%+.',
  },
  {
    key: 'network',
    label: 'Network',
    labelColor: 'text-orange-500',
    bg: 'bg-orange-50',
    border: 'border-orange-100',
    dotColor: 'bg-orange-500',
    icon: (
      <svg className="w-4 h-4 text-orange-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 017.843 4.582M12 3a8.997 8.997 0 00-7.843 4.582m15.686 0A11.953 11.953 0 0112 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0121 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0112 16.5a17.92 17.92 0 01-8.716-2.247m0 0A9.015 9.015 0 013 12c0-1.605.42-3.113 1.157-4.418" />
      </svg>
    ),
    title: 'High Network — what it means',
    body: 'The top network instance is serving the most traffic or transferring the most data. In microservice architectures this often points to a gateway or data-heavy service. High sustained I/O may indicate bandwidth bottlenecks.',
  },
]

function RankingCarousel() {
  const [active, setActive] = useState(0)

  useEffect(() => {
    const timer = setInterval(() => {
      setActive((prev) => (prev + 1) % METRIC_SLIDES.length)
    }, 4000)
    return () => clearInterval(timer)
  }, [])

  const slide = METRIC_SLIDES[active]

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-6 flex flex-col gap-4 h-full">
      {/* Fixed header */}
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-xl bg-gray-100 flex items-center justify-center flex-shrink-0">
          <svg className="w-4 h-4 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
          </svg>
        </div>
        <div>
          <p className="text-sm font-semibold text-gray-900">What are rankings for?</p>
          <p className="text-xs text-gray-400 leading-relaxed">Rankings compare instances head-to-head. #1 = highest average usage for that metric — not always a problem, but useful to know where load is concentrated.</p>
        </div>
      </div>

      <div className="border-t border-gray-50" />

      {/* Rotating metric detail */}
      <div key={slide.key} className={`flex-1 p-4 rounded-xl border ${slide.bg} ${slide.border} animate-fade-in flex flex-col gap-2`}>
        <div className="flex items-center gap-2">
          <div className={`w-6 h-6 rounded-lg flex items-center justify-center ${slide.bg} border ${slide.border}`}>
            {slide.icon}
          </div>
          <p className={`text-[9px] font-bold uppercase tracking-widest ${slide.labelColor}`}>{slide.label}</p>
          <p className="text-xs font-semibold text-gray-800 ml-1">{slide.title}</p>
        </div>
        <p className="text-xs text-gray-600 leading-relaxed">{slide.body}</p>
      </div>

      {/* Dots */}
      <div className="flex items-center justify-center gap-2">
        {METRIC_SLIDES.map((s, i) => (
          <button
            key={s.key}
            onClick={() => setActive(i)}
            className={`rounded-full transition-all duration-300 ${
              i === active ? `w-5 h-2 ${METRIC_SLIDES[i].dotColor}` : 'w-2 h-2 bg-gray-200 hover:bg-gray-300'
            }`}
          />
        ))}
      </div>
    </div>
  )
}


export function InstanceRankingPanel({ metricsByInstance }: InstanceRankingPanelProps) {
  const instanceIDs = Object.keys(metricsByInstance)

  const rankings = useMemo(() =>
    METRIC_CONFIG.map((mc) => ({
      metric: mc,
      ranked: instanceIDs
        .map((id) => ({ id, value: avg(metricsByInstance[id].map((m) => m[mc.key] as number)) }))
        .sort((a, b) => b.value - a.value),
    })),
  [metricsByInstance, instanceIDs])

  // Most resource-hungry instance overall (score across all 3 normalized)
  const overallScores = useMemo(() => {
    const maxes = METRIC_CONFIG.map((mc) =>
      Math.max(...instanceIDs.map((id) => avg(metricsByInstance[id].map((m) => m[mc.key] as number))), 0.001)
    )
    return instanceIDs.map((id) => {
      const score = METRIC_CONFIG.reduce((total, mc, i) => {
        const v = avg(metricsByInstance[id].map((m) => m[mc.key] as number))
        return total + v / maxes[i]
      }, 0)
      return { id, score: score / METRIC_CONFIG.length }
    }).sort((a, b) => b.score - a.score)
  }, [metricsByInstance, instanceIDs])

  const topInstance = overallScores[0]
  if (instanceIDs.length === 0) return null

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">

      {/* ── Left: Rankings + Most loaded ── */}
      <div className="xl:col-span-2 space-y-5">
        {/* Rankings */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-6">
          <h3 className="text-sm font-semibold text-gray-900 mb-1">Instance Rankings</h3>
          <p className="text-xs text-gray-400 mb-5">#1 = highest average usage · lower is better</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {rankings.map(({ metric, ranked }) => {
              const max = Math.max(...ranked.map((r) => r.value), 0.001)
              return (
                <div key={metric.key}>
                  <div className="flex items-center gap-2 mb-3">
                    <div className={`w-2 h-2 rounded-full ${metric.barColor}`} />
                    <span className="text-xs font-semibold text-gray-700">{metric.label}</span>
                  </div>
                  <div className="space-y-2.5">
                    {ranked.map((inst, rank) => (
                      <div key={inst.id}>
                        <div className="flex items-center justify-between mb-1">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className={`text-[10px] font-bold w-4 flex-shrink-0 ${rank === 0 ? metric.textColor : 'text-gray-400'}`}>
                              #{rank + 1}
                            </span>
                            <span className="text-[10px] font-mono text-gray-600 truncate" title={inst.id}>
                              {inst.id}
                            </span>
                          </div>
                          <span className={`text-[11px] font-bold ml-2 flex-shrink-0 ${rank === 0 ? metric.textColor : 'text-gray-500'}`}>
                            {metric.fmt(inst.value)}
                          </span>
                        </div>
                        <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${metric.barColor}`}
                            style={{ width: `${(inst.value / max) * 100}%`, opacity: rank === 0 ? 1 : 0.45 }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Most loaded instance — single card */}
        {topInstance && (
          <div className="bg-white rounded-2xl border border-purple-100 shadow-card p-5 flex gap-4">
            <div className="w-10 h-10 rounded-xl bg-purple-100 flex items-center justify-center flex-shrink-0">
              <svg className="w-5 h-5 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
              </svg>
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-purple-700 mb-0.5">Most Resource-Intensive Instance</p>
              <p className="text-xs font-mono text-gray-700 mb-2 truncate" title={topInstance.id}>{topInstance.id}</p>
              <div className="flex flex-wrap gap-3">
                <span className="text-[11px] text-gray-500">
                  CPU: <span className="font-semibold text-purple-600">{rankings[0].ranked.find(r => r.id === topInstance.id) ? METRIC_CONFIG[0].fmt(rankings[0].ranked.find(r => r.id === topInstance.id)!.value) : '—'}</span>
                </span>
                <span className="text-[11px] text-gray-500">
                  Memory: <span className="font-semibold text-emerald-600">{rankings[1].ranked.find(r => r.id === topInstance.id) ? METRIC_CONFIG[1].fmt(rankings[1].ranked.find(r => r.id === topInstance.id)!.value) : '—'}</span>
                </span>
                <span className="text-[11px] text-gray-500">
                  Network: <span className="font-semibold text-orange-500">{rankings[2].ranked.find(r => r.id === topInstance.id) ? METRIC_CONFIG[2].fmt(rankings[2].ranked.find(r => r.id === topInstance.id)!.value) : '—'}</span>
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ── Right: Auto-rotating carousel ── */}
      <RankingCarousel />

    </div>
  )
}
