import { useEffect, useState, useRef } from 'react'
import { useAuthStore } from '../stores/authStore'
import { useLogsStore } from '../stores/logsStore'
import { useLogStatsStore } from '../stores/logStatsStore'
import { useSettingsStore } from '../stores/settingsStore'
import { fetchLogs, fetchLogStats } from '../api'
import { ErrorCard } from '../components/dashboard/ErrorCard'
import { LogStatsHeader } from '../components/logs/LogStatsHeader'
import { LogPieChart } from '../components/logs/LogPieChart'
import { LogBarChart } from '../components/logs/LogBarChart'
import { CardSkeleton } from '../components/common/Skeleton'
import { ErrorTimelineChart } from '../components/logs/ErrorTimelineChart'
import { ServiceHealthScorecard } from '../components/logs/ServiceHealthScorecard'
import type { Log } from '../types'

// ─── Duration options ─────────────────────────────────────────────────────────
const RECENT_WINDOWS = [
  { label: '1h',  hours: 1 },
  { label: '3h',  hours: 3 },
  { label: '6h',  hours: 6 },
  { label: '12h', hours: 12 },
  { label: '24h', hours: 24 },
  { label: '7d',  hours: 168 },
  { label: '30d', hours: 720 },
]

// ─── LLM helpers ─────────────────────────────────────────────────────────────
interface LLMResult { explanation: string; solution: string[] }

async function callLLM(query: string): Promise<LLMResult> {
  const res = await fetch('/api/analytics/llm/inference', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query }),
  })
  const json = await res.json()
  const data = json?.data ?? json
  return {
    explanation: data.explanation ?? '',
    solution: Array.isArray(data.solution) ? data.solution : [],
  }
}

// ─── AI Prompt Panel ─────────────────────────────────────────────────────────
function AIPromptPanel({ username }: { username: string | null }) {
  const [prompt, setPrompt] = useState('')
  const [result, setResult] = useState<LLMResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const resultRef = useRef<HTMLDivElement>(null)

  const handleSubmit = async () => {
    if (!prompt.trim() || !username || loading) return
    setLoading(true); setResult(null); setError('')
    try {
      const data = await callLLM(prompt.trim())
      setResult(data)
      setTimeout(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80)
    } catch { setError('Failed to get a response. Please try again.') }
    finally { setLoading(false) }
  }

  const handleKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSubmit() }
  }

  return (
    <div className="bg-white rounded-2xl border border-purple-100 shadow-card p-6 flex flex-col gap-4">
      <div className="flex items-center gap-2.5">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-600 to-purple-400 flex items-center justify-center flex-shrink-0 shadow-sm">
          <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
          </svg>
        </div>
        <div>
          <p className="text-sm font-semibold text-gray-900">Ask Logarda AI</p>
          <p className="text-xs text-gray-400">One question at a time — explanation + solution steps</p>
        </div>
      </div>
      <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} onKeyDown={handleKey}
        disabled={loading} rows={5} placeholder="e.g. Why am I getting AccessDenied on S3?"
        className="w-full resize-none rounded-xl border border-gray-200 px-4 py-3 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all leading-relaxed disabled:opacity-50" />
      <div className="flex items-center justify-between">
        <span className="text-[11px] text-gray-400">Enter to submit · Shift+Enter for new line</span>
        <div className="flex items-center gap-2">
          {(result || error) && (
            <button onClick={() => { setPrompt(''); setResult(null); setError('') }}
              className="text-xs text-gray-400 hover:text-gray-600 underline underline-offset-2">Clear</button>
          )}
          <button onClick={handleSubmit} disabled={!prompt.trim() || loading}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-semibold transition-all shadow-sm">
            {loading ? <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>
              : <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5"/></svg>}
            {loading ? 'Thinking…' : 'Ask'}
          </button>
        </div>
      </div>
      {error && <div className="p-3 bg-red-50 border border-red-100 rounded-xl text-xs text-red-600">{error}</div>}
      {result && (
        <div ref={resultRef} className="space-y-3 animate-fade-in">
          <div className="p-4 bg-purple-50 border border-purple-100 rounded-xl">
            <p className="text-[9px] font-bold text-purple-500 uppercase tracking-widest mb-2">Explanation</p>
            <p className="text-sm text-gray-700 leading-relaxed">{result.explanation}</p>
          </div>
          {result.solution.length > 0 && (
            <div className="p-4 bg-gray-50 border border-gray-100 rounded-xl">
              <p className="text-[9px] font-bold text-gray-500 uppercase tracking-widest mb-3">Solution Steps</p>
              <ol className="space-y-2.5">
                {result.solution.map((step, i) => (
                  <li key={i} className="flex gap-3 text-sm text-gray-700 leading-relaxed">
                    <span className="flex-shrink-0 w-5 h-5 rounded-full bg-purple-100 text-purple-600 text-[10px] font-bold flex items-center justify-center mt-0.5">{i + 1}</span>
                    {step.replace(/^\d+\.\s*/, '')}
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ─── Insight Blurb ────────────────────────────────────────────────────────────
function InsightBlurb({ total, topService, topCode }: { total: number; topService: string; topCode: string }) {
  if (total === 0) return null
  return (
    <div className="bg-white rounded-xl shadow-card p-6 px-5 py-5 flex items-start gap-3">
      <svg className="w-4 h-4 text-purple-700 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" />
      </svg>
      <p className="text-xs text-gray-1000 leading-relaxed">
        Logarda detected <span className="font-bold text-red-600">{total} errors</span>.
        {topService && <> Top offending service: <span className="font-semibold text-purple-900">{topService}</span>.</>}
        {topCode && <> Most frequent error: <span className="font-semibold text-green-600">{topCode}</span>.</>}
        {' '}Use the charts below to identify patterns and prioritise remediation.
      </p>
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export function LogsPage() {
  const username = useAuthStore((s) => s.username)
  const { logs, loading: logsLoading, setLogs, setLoading: setLogsLoading } = useLogsStore()
  const { logsDuration, setLogsDuration } = useSettingsStore()
  const {
    byEventName, byServiceName, byErrorCode, loading: statsLoading,
    setByEventName, setByServiceName, setByErrorCode, setLoading: setStatsLoading,
  } = useLogStatsStore()

  // Separate full-history logs for timeline + scorecard
  const [allLogs, setAllLogs] = useState<Log[]>([])
  const [allLogsLoading, setAllLogsLoading] = useState(false)
  const [recentWindow, setRecentWindow] = useState(RECENT_WINDOWS[3]) // default 12h

  const [initialized, setInitialized] = useState(false)
  const aiRef = useRef<HTMLDivElement>(null)
  const prevLogsLenRef = useRef(0)

  const loadAll = async () => {
    if (!username) return
    // Load stats aggregations
    setStatsLoading(true)
    try {
      const [eventRes, serviceRes, codeRes] = await Promise.all([
        fetchLogStats(username, 'eventname'),
        fetchLogStats(username, 'servicename'),
        fetchLogStats(username, 'errorcode'),
      ])
      setByEventName(Array.isArray(eventRes.data) ? eventRes.data : [])
      setByServiceName(Array.isArray(serviceRes.data) ? serviceRes.data : [])
      setByErrorCode(Array.isArray(codeRes.data) ? codeRes.data : [])
    } finally { setStatsLoading(false) }

    // Load recent errors for the window
    setLogsLoading(true)
    try {
      const res = await fetchLogs(username, recentWindow.hours)
      setLogs(Array.isArray(res.data) ? res.data : [])
    } finally { setLogsLoading(false) }

    // Load full year for timeline + scorecard (8760h ≈ 1 year)
    setAllLogsLoading(true)
    try {
      const res = await fetchLogs(username, 8760)
      setAllLogs(Array.isArray(res.data) ? res.data : [])
    } finally { setAllLogsLoading(false) }
  }

  useEffect(() => {
    if (!initialized && username) { setInitialized(true); loadAll() }
  }, [username, initialized])

  // When a new log arrives via WebSocket, refetch from DB to get full explanation
  useEffect(() => {
    if (!username || !initialized) return
    if (logs.length > prevLogsLenRef.current) {
      prevLogsLenRef.current = logs.length
      // Refetch recent window and full-year logs to pick up new DB entry with explanation
      fetchLogs(username, recentWindow.hours).then((res) => {
        setLogs(Array.isArray(res.data) ? res.data : [])
      }).catch(() => {})
      fetchLogs(username, 8760).then((res) => {
        setAllLogs(Array.isArray(res.data) ? res.data : [])
      }).catch(() => {})
    } else {
      prevLogsLenRef.current = logs.length
    }
  }, [logs.length])

  const handleRecentWindowChange = async (w: typeof RECENT_WINDOWS[number]) => {
    setRecentWindow(w)
    setLogsDuration(w.hours as typeof logsDuration)
    if (!username) return
    setLogsLoading(true)
    try {
      const res = await fetchLogs(username, w.hours)
      setLogs(Array.isArray(res.data) ? res.data : [])
    } finally { setLogsLoading(false) }
  }

  const sortedLogs = [...logs].sort((a, b) => new Date(b.eventTime).getTime() - new Date(a.eventTime).getTime())
  const totalErrors = byServiceName.reduce((s, d) => s + parseInt(d.aggvalue, 10), 0)
  const explainedCount = allLogs.filter((l) => l.errorExplained).length
  const topService = [...byServiceName].sort((a, b) => parseInt(b.aggvalue) - parseInt(a.aggvalue))[0]?.column ?? ''
  const topCode = [...byErrorCode].sort((a, b) => parseInt(b.aggvalue) - parseInt(a.aggvalue))[0]?.column ?? ''

  return (
    <div className="p-6 lg:p-8 max-w-screen-2xl mx-auto space-y-8">

      {/* ── 1. Title + Ask button ── */}
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Error Logs</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Aggregated error analytics across your AWS infrastructure — powered by Logarda AI
          </p>
        </div>
        <button
          onClick={() => aiRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-purple-500 hover:from-purple-500 hover:to-purple-400 text-white text-sm font-semibold transition-all shadow-sm flex-shrink-0"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
          </svg>
          Ask Logarda AI
        </button>
      </div>


      {/* ── 2. Key stat cards ── */}
      {statsLoading ? (
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
          {[0,1,2,3].map((i) => <CardSkeleton key={i} />)}
        </div>
      ) : (
        <LogStatsHeader
          byServiceName={byServiceName}
          byEventName={byEventName}
          byErrorCode={byErrorCode}
          totalErrors={totalErrors}
          explainedCount={explainedCount}
        />
      )}

      {/* ── 3. Recent errors — horizontal scroll, newest left ── */}
      <section id="recent-errors">
        <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="w-1 h-5 rounded-full bg-orange-500" />
            <h2 className="text-base font-semibold text-gray-900">Recent Errors</h2>
            {logs.length > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-orange-50 border border-orange-100 text-xs font-semibold text-orange-600">
                {logs.length}
              </span>
            )}
          </div>
          {/* Extended window selector */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-gray-500">Window:</span>
            <div className="flex items-center bg-gray-100 rounded-xl p-1 gap-0.5">
              {RECENT_WINDOWS.map((w) => (
                <button key={w.label} onClick={() => handleRecentWindowChange(w)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                    recentWindow.label === w.label
                      ? 'bg-white text-purple-600 shadow-card'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}>
                  {w.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {logsLoading ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {[0,1,2,3].map((i) => <CardSkeleton key={i} />)}
          </div>
        ) : sortedLogs.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-10 text-center">
            <div className="w-12 h-12 rounded-2xl bg-green-50 flex items-center justify-center mx-auto mb-3">
              <svg className="w-6 h-6 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <p className="text-sm font-medium text-gray-700">No errors in this window</p>
            <p className="text-xs text-gray-400 mt-1">Your infrastructure looks clean</p>
          </div>
        ) : (
          <div className="overflow-x-auto logs-hscroll" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
            <div className="flex gap-4 pb-1" style={{ width: 'max-content' }}>
              {sortedLogs.map((log, idx) => (
                <div key={`${log.eventTime}-${idx}`} className="flex flex-col"
                  style={{ width: 'calc((100vw - 336px) / 2)', minWidth: 340, maxWidth: 560, flexShrink: 0 }}>
                  <ErrorCard log={log} />
                </div>
              ))}
            </div>
          </div>
        )}
      </section>


      {/* ── 4. Error breakdown charts ── */}
      <section>
        <div className="flex items-center gap-3 mb-5">
          <div className="w-1 h-5 rounded-full bg-purple-600" />
          <h2 className="text-base font-semibold text-gray-900">Error Breakdown</h2>
          
        </div>
        {/* Insight blurb */}
      {!statsLoading && totalErrors > 0 && (
        <div className="mb-4">
          <InsightBlurb total={totalErrors} topService={topService} topCode={topCode} />
        </div>
      )}
        {statsLoading ? (
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
            <CardSkeleton /><CardSkeleton /><CardSkeleton />
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
            <LogPieChart title="Errors by Service" data={byServiceName} />
            <LogBarChart title="Errors by Event Name" data={byEventName} color="#7C3AED" />
            <LogBarChart title="Errors by Error Code" data={byErrorCode} color="#F97316" />
          </div>
        )}
      </section>

      {/* ── 5. Error Timeline — full year data, adjustable window ── */}
      <section>
        <div className="flex items-center gap-3 mb-5">
          <div className="w-1 h-5 rounded-full bg-orange-500" />
          <h2 className="text-base font-semibold text-gray-900">Error Trend</h2>
        </div>
        {allLogsLoading ? <CardSkeleton /> : (
          <ErrorTimelineChart logs={logs} allLogs={allLogs} />
        )}
      </section>

      {/* ── 6. Service Health Scorecard — uses full year data ── */}
      {byServiceName.length > 0 && (
        <section>
          <div className="flex items-center gap-3 mb-5">
            <div className="w-1 h-5 rounded-full bg-emerald-500" />
            <h2 className="text-base font-semibold text-gray-900">Service Health</h2>
          </div>
          {allLogsLoading ? <CardSkeleton /> : (
            <ServiceHealthScorecard logs={allLogs} byServiceName={byServiceName} />
          )}
        </section>
      )}

      {/* ── 7. Ask Logarda AI ── */}
      <section ref={aiRef} className="scroll-mt-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-1 h-5 rounded-full bg-purple-600" />
          <h2 className="text-base font-semibold text-gray-900">Ask Logarda AI</h2>
        </div>
        <AIPromptPanel username={username} />
      </section>

    </div>
  )
}
