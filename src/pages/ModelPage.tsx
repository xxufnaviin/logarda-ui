import { useEffect, useState } from 'react'
import { fetchAllModelPerformance, fetchGRUPerformance } from '../api'
import {
  LineChart, Line, BarChart, Bar, Cell, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine,
} from 'recharts'

// ─── Types ────────────────────────────────────────────────────────────────────
interface ModelMetrics { mae: number; mse: number; rmse: number; mape: number; smape: number; params?: Record<string, unknown> }
interface AllPerf {
  cpu: Record<string, ModelMetrics>
  network: Record<string, ModelMetrics>
  memory: Record<string, ModelMetrics>
  overall: { weighted_smape: Record<string, number | Record<string, number>> }
  best_model: string
}
interface GRUPerf {
  total_epochs: number
  epoch: number[]
  train_loss: (number | null)[]
  val_loss: (number | null)[]
  train_mae: (number | null)[]
  val_mae: (number | null)[]
}

// ─── Constants ────────────────────────────────────────────────────────────────
const MODEL_ORDER = ['ARIMA', 'GRU_128_NoFE', 'LinearRegression', 'LightGBM', 'GRU_32', 'GRU_128_FE']
const MODEL_DISPLAY: Record<string, string> = {
  ARIMA: 'ARIMA',
  LinearRegression: 'Linear Regression',
  LightGBM: 'LightGBM',
  GRU_32: 'GRU 32',
  GRU_128_FE: 'GRU 128 + FE',
  GRU_128_NoFE: 'GRU 128 + No FE',
}
const SEGMENT_COLORS: Record<string, string> = {
  ARIMA: '#94A3B8',
  LinearRegression: '#34D399',
  LightGBM: '#60A5FA',
  GRU_32: '#F97316',
  GRU_128_FE: '#7C3AED',
  GRU_128_NoFE: '#A78BFA',
}
const METRICS_LIST: { key: keyof ModelMetrics; label: string; fmt: (v: number) => string }[] = [
  { key: 'mae',   label: 'MAE',   fmt: (v) => v.toFixed(4) },
  { key: 'rmse',  label: 'RMSE',  fmt: (v) => v.toFixed(4) },
  { key: 'mape',  label: 'MAPE',  fmt: (v) => `${v.toFixed(2)}%` },
  { key: 'smape', label: 'sMAPE', fmt: (v) => `${v.toFixed(2)}%` },
]

function getBestValue(data: Record<string, ModelMetrics>, metric: keyof ModelMetrics): number {
  return Math.min(...Object.values(data).map((m) => m[metric] as number))
}

// ─── Architecture Diagram ─────────────────────────────────────────────────────
function ArchitectureDiagram() {
  return (
    <svg viewBox="0 0 800 180" className="w-full" style={{ height: 180 }}>
      <defs>
        <marker id="arr" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto">
          <path d="M0,0 L0,6 L8,3 z" fill="#7C3AED"/>
        </marker>
        <marker id="arrg" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto">
          <path d="M0,0 L0,6 L8,3 z" fill="#059669"/>
        </marker>
      </defs>

      {/* Input block */}
      <rect x="8" y="50" width="130" height="80" rx="12" fill="#EDE9FE" stroke="#7C3AED" strokeWidth="2"/>
      <text x="73" y="83" textAnchor="middle" fontSize="12" fontWeight="700" fill="#5B21B6">Time Series</text>
      <text x="73" y="100" textAnchor="middle" fontSize="11" fill="#7C3AED">Input Data</text>
      <text x="73" y="118" textAnchor="middle" fontSize="10" fill="#8B5CF6">CPU · Network · Memory</text>

      {/* Arrow in */}
      <line x1="138" y1="90" x2="178" y2="90" stroke="#7C3AED" strokeWidth="2" markerEnd="url(#arr)"/>

      {/* Prediction module wrapper */}
      <rect x="182" y="12" width="436" height="158" rx="14" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.5" strokeDasharray="6 3"/>
      <text x="400" y="30" textAnchor="middle" fontSize="9" fontWeight="800" fill="#94A3B8" letterSpacing="2">PREDICTION MODULE</text>

      {/* GRU block */}
      <rect x="200" y="40" width="400" height="48" rx="10" fill="#7C3AED"/>
      <text x="400" y="61" textAnchor="middle" fontSize="12" fontWeight="700" fill="#fff">GRU 128 units · Feature Engineered</text>
      <text x="400" y="78" textAnchor="middle" fontSize="10" fill="#DDD6FE">CPU &amp; Network Prediction · logcosh loss · Adam optimizer · lr 0.0003</text>

      {/* Linear Regression block */}
      <rect x="200" y="102" width="400" height="48" rx="10" fill="#059669"/>
      <text x="400" y="123" textAnchor="middle" fontSize="12" fontWeight="700" fill="#fff">Linear Regression</text>
      <text x="400" y="140" textAnchor="middle" fontSize="10" fill="#A7F3D0">Memory Prediction · sMAPE 0.46% · lowest error across all models</text>

      {/* Arrow out */}
      <line x1="618" y1="90" x2="658" y2="90" stroke="#7C3AED" strokeWidth="2" markerEnd="url(#arr)"/>

      {/* Output block */}
      <rect x="662" y="40" width="130" height="100" rx="12" fill="#FFEDD5" stroke="#F97316" strokeWidth="2"/>
      <text x="727" y="68" textAnchor="middle" fontSize="12" fontWeight="700" fill="#C2410C">Forecast</text>
      <text x="727" y="86" textAnchor="middle" fontSize="11" fill="#EA580C">CPU</text>
      <text x="727" y="102" textAnchor="middle" fontSize="11" fill="#EA580C">Network</text>
      <text x="727" y="118" textAnchor="middle" fontSize="11" fill="#EA580C">Memory</text>
      <text x="727" y="132" textAnchor="middle" fontSize="9" fill="#FB923C">+1h to +24h ahead</text>
    </svg>
  )
}

// ─── Comparison Table ─────────────────────────────────────────────────────────
function ComparisonTable({ data, bestModel }: { data: AllPerf; bestModel: string }) {
  const models = MODEL_ORDER.filter((m) => m in data.cpu)
  const weighted = data.overall.weighted_smape as Record<string, number>
  const catConfig = [
    { label: 'CPU',     key: 'cpu'     as const, icon: '🖥️',  hdrBg: 'bg-blue-50',    hdrText: 'text-blue-700',    hdrBorder: 'border-blue-150' },
    { label: 'Network', key: 'network' as const, icon: '🌐',  hdrBg: 'bg-emerald-50', hdrText: 'text-emerald-700', hdrBorder: 'border-emerald-150' },
    { label: 'Memory',  key: 'memory'  as const, icon: '💾',  hdrBg: 'bg-orange-50',  hdrText: 'text-orange-700',  hdrBorder: 'border-orange-150' },
  ]

  return (
    <div className="bg-white rounded-2xl border border-purple-200 shadow-card overflow-hidden">
      <div className="px-6 py-4 border border-purple-200" style={{background:'#e9e8fc'}}>
        <h3 className="text-sm font-semibold text-gray-900">Model Comparison</h3>
        <p className="text-xs text-gray-500 mt-0.5">Experiments conducted April – June 2026 · validated on held-out data · lower is better</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-gray-100">
              <th className="text-left px-6 py-3 text-gray-400 font-medium w-36">Metric</th>
              {models.map((m) => (
                <th key={m} className="px-4 py-3 text-center">
                  <span className="font-semibold" style={{ color: SEGMENT_COLORS[m] }}>
                    {MODEL_DISPLAY[m] ?? m}
                  </span>

                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {catConfig.map(({ label, key, icon, hdrBg, hdrText, hdrBorder }) => (
              <>
                <tr key={`${key}-hdr`}>
                  <td colSpan={models.length + 1} className={`px-6 py-2 text-xs font-bold border ${hdrBorder} ${hdrBg} ${hdrText}`}>
                    {icon} {label}
                  </td>
                </tr>
                {METRICS_LIST.map(({ key: mk, label: ml, fmt }) => {
                  const bestVal = getBestValue(data[key], mk)
                  // Find all models that are best (tied)
                  const tiedModels = models.filter((m) => {
                    const v = data[key][m]?.[mk] as number
                    return Math.abs(v - bestVal) < 0.0001
                  })
                  const isTie = tiedModels.length > 1
                  return (
                    <tr key={`${key}-${mk}`} className="border-b border-gray-100 hover:bg-gray-100/40 transition-colors">
                      <td className="px-6 py-2.5 text-gray-500 font-medium">{ml}</td>
                      {models.map((model) => {
                        const val = data[key][model]?.[mk] as number
                        const isBest = Math.abs(val - bestVal) < 0.0001
                        const isDeployed = model === bestModel
                        // In a tie: only highlight deployed model; in no tie: highlight the single best
                        const highlight = isBest && (!isTie || isDeployed)
                        return (
                          <td key={model} className="px-4 py-2.5 text-center">
                            <span
                              className={`font-mono ${highlight ? 'font-bold' : 'text-gray-500 font-normal'}`}
                              style={{ color: highlight ? SEGMENT_COLORS[model] : undefined }}
                            >
                              {val !== undefined ? fmt(val) : '—'}
                            </span>
                            {highlight && <span className="ml-0.5 text-[9px]" style={{ color: SEGMENT_COLORS[model] }}>★</span>}
                          </td>
                        )
                      })}
                    </tr>
                  )
                })}
              </>
            ))}
            <tr className="border-t-2 border-purple-200 bg-purple-50/40">
              <td className="px-6 py-3 font-semibold text-gray-700">⚖️ Weighted sMAPE</td>
              {models.map((model) => {
                const val = weighted[model]
                const isDeployed = model === bestModel
                return (
                  <td key={model} className="px-4 py-3 text-center">
                    <span className="font-mono font-bold text-sm" style={{ color: isDeployed ? '#7C3AED' : '#6B7280' }}>
                      {typeof val === 'number' ? `${val.toFixed(2)}%` : '—'}
                    </span>
                    {isDeployed && <span className="ml-0.5 text-[9px] text-purple-400">★</span>}
                  </td>
                )
              })}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ─── Result + Architecture ────────────────────────────────────────────────────
function ResultAndArch({ allPerf }: { allPerf: AllPerf }) {
  // Hybrid weighted sMAPE: GRU_128_FE for cpu+network, LinearRegression for memory
  // weights: cpu=0.2, network=0.35, memory=0.45
  const gruCpuSmape    = allPerf.cpu['GRU_128_FE']?.smape ?? 0
  const gruNetSmape    = allPerf.network['GRU_128_FE']?.smape ?? 0
  const lrMemSmape     = allPerf.memory['LinearRegression']?.smape ?? 0
  const hybridSmape    = (gruCpuSmape * 0.2 + gruNetSmape * 0.35 + lrMemSmape * 0.45).toFixed(2)
  // Compare with best single model (GRU_128_FE overall)
  const weighted = allPerf.overall.weighted_smape as Record<string, number>
  const gruSmape = weighted['GRU_128_FE']?.toFixed(2) ?? '—'

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-card overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-50 flex items-center gap-3">
        <p className="text-sm font-semibold text-gray-900 flex-1">
          Result: GRU 128 + FE is best for CPU &amp; Network · Linear Regression best for Memory
        </p>
        <span className="flex items-center gap-1 text-xs font-bold text-purple-600">
          <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
          </svg>
          Deployed
        </span>
      </div>
      <div className="p-6">
        <ArchitectureDiagram />
        {/* Hybrid sMAPE result */}
        <div className="mt-5 flex items-center gap-4 p-4 bg-purple-50 border border-purple-100 rounded-xl">
          <div className="flex-1">
            <p className="text-xs font-semibold text-purple-700 mb-1">Hybrid Model — Weighted sMAPE</p>
            <p className="text-[11px] text-gray-500">
              GRU cpu({gruCpuSmape.toFixed(2)}% × 0.20) + GRU network({gruNetSmape.toFixed(2)}% × 0.35) + LR memory({lrMemSmape.toFixed(2)}% × 0.45)
            </p>
          </div>
          <div className="text-right flex-shrink-0">
            <p className="text-2xl font-bold text-purple-600">{hybridSmape}%</p>
            <p className="text-[10px] text-gray-400">vs GRU alone: {gruSmape}%</p>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Why Cards ────────────────────────────────────────────────────────────────
function WhyCards() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
      <div className="bg-white rounded-2xl border border-purple-100 shadow-card p-5 flex gap-4">
        <div className="w-10 h-10 rounded-xl bg-purple-100 flex items-center justify-center flex-shrink-0">
          <svg className="w-5 h-5 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" />
          </svg>
        </div>
        <div>
          <p className="text-xs font-bold text-purple-700 mb-1">Why GRU?</p>
          <p className="text-xs text-gray-600 leading-relaxed">
            GRU (Gated Recurrent Unit) excels at capturing temporal dependencies in sequential data. Its key advantage: it predicts all three metrics — CPU, Network, and Memory — simultaneously in a single forward pass, making it the most efficient and consistent choice for multi-variate cloud forecasting.
          </p>
        </div>
      </div>
      <div className="bg-white rounded-2xl border border-emerald-100 shadow-card p-5 flex gap-4">
        <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center flex-shrink-0">
          <svg className="w-5 h-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
          </svg>
        </div>
        <div>
          <p className="text-xs font-bold text-emerald-700 mb-1">Why Linear Regression for Memory?</p>
          <p className="text-xs text-gray-600 leading-relaxed">
            Memory usage in cloud environments tends to follow stable, near-linear growth patterns — especially for containerised workloads. Linear Regression achieved a remarkable sMAPE of just 0.46% on memory, outperforming all neural approaches. It is used alongside GRU in a hybrid configuration to maximise per-metric accuracy.
          </p>
        </div>
      </div>
    </div>
  )
}

// ─── GRU Training Chart ───────────────────────────────────────────────────────
function GRUTrainingChart({ data }: { data: GRUPerf }) {
  const [mode, setMode] = useState<'loss' | 'mae'>('loss')

  const hasEarlyStop = data.train_loss.some((v) => v === null)
  const actualEpochs = data.train_loss.filter((v) => v !== null).length
  const earlyStopEpoch = hasEarlyStop ? actualEpochs : null

  const chartData = data.epoch
    .map((ep, i) => ({
      epoch: ep,
      train: mode === 'loss' ? data.train_loss[i] : data.train_mae[i],
      val:   mode === 'loss' ? data.val_loss[i]   : data.val_mae[i],
    }))
    .filter((d) => d.train !== null && d.val !== null)

  const trainColor = '#7C3AED'
  const valColor   = '#F97316'

  const CustomTooltip = ({ active, payload, label }: { active?: boolean; payload?: Array<{ name: string; value: number; color: string }>; label?: number }) => {
    if (!active || !payload?.length) return null
    return (
      <div className="bg-white border border-gray-100 rounded-xl shadow-elevated px-4 py-3 text-xs">
        <p className="font-semibold text-gray-700 mb-2">Epoch {label}</p>
        {payload.map((p) => (
          <div key={p.name} className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full" style={{ background: p.color }} />
            <span className="text-gray-500">{p.name}:</span>
            <span className="font-mono font-semibold text-gray-800">{p.value.toFixed(4)}</span>
          </div>
        ))}
      </div>
    )
  }

  // Y axis: always start from 0, ticks every 0.05
  const allVals = chartData.flatMap((d) => [d.train ?? 0, d.val ?? 0]).filter((v): v is number => v !== null && v > 0)
  const maxY = allVals.length ? Math.max(...allVals) : 0.1
  const yMax = Math.ceil(maxY / 0.05) * 0.05 + 0.05
  const yDomain: [number, number] = [0, yMax]
  const yTicks = Array.from({ length: Math.round(yMax / 0.05) + 1 }, (_, i) => parseFloat((i * 0.05).toFixed(2)))

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
      {/* Chart */}
      <div className="xl:col-span-2 bg-white rounded-2xl border border-gray-100 shadow-card p-6">
        <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
          <div>
            <h3 className="text-sm font-semibold text-gray-900">Training History</h3>
            <p className="text-xs text-gray-400 mt-0.5">GRU 128 units — {mode === 'loss' ? 'Log-Cosh Loss' : 'Mean Absolute Error'} over epochs</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center bg-gray-100 rounded-xl p-1 gap-0.5">
              {(['loss', 'mae'] as const).map((m) => (
                <button key={m} onClick={() => setMode(m)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${mode === m ? 'bg-white text-purple-600 shadow-card' : 'text-gray-500 hover:text-gray-700'}`}>
                  {m === 'loss' ? 'Loss' : 'MAE'}
                </button>
              ))}
            </div>
            {earlyStopEpoch && (
              <div className="flex items-center gap-1.5 px-3 py-1.5 bg-orange-50 border border-orange-100 rounded-xl">
                <svg className="w-3 h-3 text-orange-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span className="text-[10px] font-semibold text-orange-600">Early stopped @ epoch {earlyStopEpoch}</span>
              </div>
            )}
          </div>
        </div>
        <ResponsiveContainer width="100%" height={320}>
          <LineChart data={chartData} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
            <XAxis dataKey="epoch" tick={{ fontSize: 10, fill: '#94A3B8' }} tickLine={false} axisLine={false}
              label={{ value: 'Epoch', position: 'insideBottom', offset: -10, fontSize: 10, fill: '#94A3B8' }} />
            <YAxis domain={yDomain} ticks={yTicks} tick={{ fontSize: 10, fill: '#94A3B8' }} tickLine={false} axisLine={false}
              width={48} tickFormatter={(v) => v.toFixed(2)} />
            <Tooltip content={<CustomTooltip />} />
            {earlyStopEpoch && (
              <ReferenceLine x={earlyStopEpoch} stroke="#F97316" strokeDasharray="5 3"
                label={{ value: 'early stop', position: 'insideTopRight', fontSize: 9, fill: '#F97316' }} />
            )}
            <Line type="monotone" dataKey="train" name={`Train ${mode === 'loss' ? 'Loss' : 'MAE'}`}
              stroke={trainColor} strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
            <Line type="monotone" dataKey="val" name={`Val ${mode === 'loss' ? 'Loss' : 'MAE'}`}
              stroke={valColor} strokeWidth={2} strokeDasharray="5 3" dot={false} activeDot={{ r: 4 }} />
          </LineChart>
        </ResponsiveContainer>
        <div className="flex items-center gap-4 mt-3 justify-center">
          <div className="flex items-center gap-1.5 text-xs text-gray-500">
            <div className="w-5 h-0.5 rounded" style={{ background: trainColor }} />
            Train {mode === 'loss' ? 'Loss' : 'MAE'}
          </div>
          <div className="flex items-center gap-1.5 text-xs text-gray-500">
            <div className="w-5 h-0.5" style={{ background: `repeating-linear-gradient(to right,${valColor} 0,${valColor} 4px,transparent 4px,transparent 7px)` }} />
            Val {mode === 'loss' ? 'Loss' : 'MAE'}
          </div>
        </div>
      </div>

      {/* Explanation panel */}
      <div className="space-y-4">
        <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-5">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-7 h-7 rounded-lg bg-purple-100 flex items-center justify-center">
              <svg className="w-3.5 h-3.5 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
              </svg>
            </div>
            <h4 className="text-xs font-semibold text-gray-800">What this graph shows</h4>
          </div>
          <p className="text-xs text-gray-600 leading-relaxed">
            Toggle between <span className="font-semibold text-purple-600">Loss</span> and <span className="font-semibold text-purple-600">MAE</span> to inspect different training aspects. The <span className="font-semibold" style={{ color: trainColor }}>solid purple</span> is training performance; the <span className="font-semibold" style={{ color: valColor }}>dashed orange</span> is validation on unseen data.
          </p>
          <p className="text-xs text-gray-500 leading-relaxed mt-2">
            A small gap between train and val is healthy. If val diverges upward while train keeps dropping, the model is overfitting. The early stop line appears only when training was cut short before the maximum epochs.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-5">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-7 h-7 rounded-lg bg-purple-600 flex items-center justify-center">
              <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" />
              </svg>
            </div>
            <h4 className="text-xs font-semibold text-gray-800">Deployed model</h4>
          </div>
          <p className="text-xs font-semibold text-purple-600 mb-2">GRU-LR Hybrid</p>
          <div className="space-y-1.5">
            {[
              ['GRU units', '128'],
              ['Dense units', '32'],
              ['Optimizer', 'Adam (lr=0.0003)'],
              ['Loss fn', 'Log-Cosh'],
              ['Feature eng.', 'Enabled'],
              ['Memory model', 'Linear Regression'],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between items-center">
                <span className="text-[11px] text-gray-400">{k}</span>
                <span className="text-[11px] font-semibold text-gray-700 font-mono">{v}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}


// ─── Model Comparison Bar Charts ─────────────────────────────────────────────
type BarMetric = 'mae' | 'rmse' | 'mape' | 'smape'

const BAR_METRICS: { key: BarMetric; label: string; fmt: (v: number) => string }[] = [
  { key: 'mae',   label: 'MAE',   fmt: (v) => v.toFixed(4) },
  { key: 'rmse',  label: 'RMSE',  fmt: (v) => v.toFixed(4) },
  { key: 'mape',  label: 'MAPE',  fmt: (v) => `${v.toFixed(2)}%` },
  { key: 'smape', label: 'sMAPE', fmt: (v) => `${v.toFixed(2)}%` },
]

const BAR_COLORS: Record<string, string> = {
  ARIMA: '#94A3B8',
  LinearRegression: '#34D399',
  LightGBM: '#60A5FA',
  GRU_32: '#F97316',
  GRU_128_FE: '#7C3AED',
  GRU_128_NoFE: '#A78BFA',
}

const CustomBarTooltip = ({
  active, payload, label, fmt,
}: {
  active?: boolean
  payload?: Array<{ value: number; fill: string }>
  label?: string
  fmt: (v: number) => string
}) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white border border-gray-100 rounded-xl shadow-elevated px-4 py-3 text-xs">
      <p className="font-semibold text-gray-700 mb-1">{MODEL_DISPLAY[label ?? ''] ?? label}</p>
      <div className="flex items-center gap-2">
        <span className="w-2 h-2 rounded-full" style={{ background: payload[0].fill }} />
        <span className="font-bold text-gray-800">{fmt(payload[0].value)}</span>
      </div>
    </div>
  )
}

function SingleBarChart({
  title, data, metric, bestModel,
}: {
  title: string
  data: Record<string, ModelMetrics>
  metric: BarMetric
  bestModel: string
}) {
  const fmt = BAR_METRICS.find((m) => m.key === metric)!.fmt
  const chartData = MODEL_ORDER
    .filter((m) => m in data)
    .map((model) => ({ model, value: data[model]?.[metric] ?? 0 }))

  const minVal = Math.min(...chartData.map((d) => d.value))

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-5">
      <h4 className="text-sm font-semibold text-gray-800 mb-4">{title}</h4>
      <ResponsiveContainer width="100%" height={240}>
        <BarChart data={chartData} margin={{ top: 4, right: 8, left: 0, bottom: 56 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
          <XAxis
            dataKey="model"
            tick={(props: { x: number; y: number; payload: { value: string } }) => (
              <g transform={`translate(${props.x},${props.y})`}>
                <text
                  x={0} y={0} dy={8}
                  textAnchor="end"
                  fill="#6B7280"
                  fontSize={10}
                  transform="rotate(-40)"
                >
                  {MODEL_DISPLAY[props.payload.value] ?? props.payload.value}
                </text>
              </g>
            )}
            tickLine={false}
            axisLine={false}
            interval={0}
            height={60}
          />
          <YAxis
            tick={{ fontSize: 10, fill: '#94A3B8' }}
            tickLine={false}
            axisLine={false}
            tickFormatter={fmt}
            width={52}
          />
          <Tooltip content={<CustomBarTooltip fmt={fmt} />} cursor={{ fill: '#F8FAFC' }} />
          <Bar dataKey="value" radius={[6, 6, 0, 0]} barSize={28}>
            {chartData.map((entry) => {
              const isBest = Math.abs(entry.value - minVal) < 0.0001
              const isDeployed = entry.model === bestModel
              return (
                <Cell
                  key={entry.model}
                  fill={BAR_COLORS[entry.model] ?? '#94A3B8'}
                  fillOpacity={isBest && isDeployed ? 1 : isBest ? 0.85 : 0.45}
                  stroke={isBest && isDeployed ? BAR_COLORS[entry.model] : 'none'}
                  strokeWidth={isBest && isDeployed ? 2 : 0}
                />
              )
            })}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

function ModelComparisonBars({ data, bestModel }: { data: AllPerf; bestModel: string }) {
  const [activeMetric, setActiveMetric] = useState<BarMetric>('smape')
  const metricDef = BAR_METRICS.find((m) => m.key === activeMetric)!

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h3 className="text-sm font-semibold text-gray-900">Per-Metric Model Comparison</h3>
          <p className="text-xs text-gray-400 mt-0.5">
            Lower is better · best bar is fully opaque · deployed model outlined
          </p>
        </div>
        <div className="flex items-center bg-gray-100 rounded-xl p-1 gap-0.5">
          {BAR_METRICS.map((m) => (
            <button key={m.key} onClick={() => setActiveMetric(m.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeMetric === m.key ? 'bg-white text-purple-600 shadow-card' : 'text-gray-500 hover:text-gray-700'
              }`}>
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Model color legend */}
      <div className="flex flex-wrap gap-3">
        {MODEL_ORDER.filter((m) => m in data.cpu).map((model) => (
          <div key={model} className="flex items-center gap-1.5 text-xs text-gray-500">
            <span className="w-2.5 h-2.5 rounded-sm flex-shrink-0" style={{ background: BAR_COLORS[model] }} />
            {MODEL_DISPLAY[model] ?? model}
            {model === bestModel && <span className="text-[9px] bg-purple-100 text-purple-600 px-1 py-0.5 rounded font-bold">DEPLOYED</span>}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <SingleBarChart title="CPU" data={data.cpu} metric={activeMetric} bestModel={bestModel} />
        <SingleBarChart title="Network" data={data.network} metric={activeMetric} bestModel={bestModel} />
        <SingleBarChart title="Memory" data={data.memory} metric={activeMetric} bestModel={bestModel} />
      </div>

      <p className="text-xs text-gray-400 text-center">
        Metric shown: <span className="font-semibold text-gray-600">{metricDef.label}</span> — toggle above to switch between MAE, RMSE, MAPE and sMAPE across all three charts simultaneously
      </p>
    </div>
  )
}

// ─── Disclaimers ──────────────────────────────────────────────────────────────
function Disclaimers() {
  const items = [
    'Predictions are estimates based on historical patterns. Sudden workload changes, deployments, or anomalies may cause deviations from predicted values.',
    'Model accuracy may degrade over time as traffic patterns evolve. Models are subject to periodic retraining to stay calibrated with current behaviour.',
    'Horizons beyond 1 hour use predicted values as inputs to forecast the next step. Errors compound — the further out the prediction, the higher the uncertainty.',
    'Logarda exposes full model evaluation metrics so you can make informed decisions about how much weight to place on predictions.',
    'The overall weighted score assigns Memory 45%, Network 35%, and CPU 20% based on their relative impact on cloud costs and user experience.',
    'Prediction results displayed on charts are subject to change as the deployed model is updated or retrained on newer data.',
  ]
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-6">
      <div className="mb-5">
        <h3 className="text-sm font-semibold text-gray-900">Transparency & Disclaimers</h3>
        <p className="text-xs text-gray-400 mt-0.5">Please read before acting on prediction results</p>
      </div>
      <ol className="space-y-3">
        {items.map((item, i) => (
          <li key={i} className="flex gap-3 text-xs text-gray-600 leading-relaxed">
            <span className="flex-shrink-0 w-5 h-5 rounded-full bg-gray-100 text-gray-400 font-semibold text-[10px] flex items-center justify-center mt-0.5">
              {i + 1}
            </span>
            {item}
          </li>
        ))}
      </ol>
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export function ModelPage() {
  const [allPerf, setAllPerf] = useState<AllPerf | null>(null)
  const [gruPerf, setGruPerf] = useState<GRUPerf | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const [allRes, gruRes] = await Promise.all([fetchAllModelPerformance(), fetchGRUPerformance()])
        setAllPerf(allRes.data as AllPerf)
        setGruPerf(gruRes.data as GRUPerf)
      } catch {
        setError('Unable to load model performance data. Ensure the backend service is running on port 8080.')
      } finally {
        setLoading(false) }
    }
    load()
  }, [])

  const bestModel = allPerf?.best_model ?? 'GRU_128_FE'

  return (
    <div className="p-6 lg:p-8 max-w-screen-2xl mx-auto space-y-8">
      {/* Hero */}
      <div className="bg-gradient-to-br from-purple-600 via-purple-700 to-[#5B21B6] rounded-2xl p-7 text-white shadow-elevated relative overflow-hidden">
        <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'radial-gradient(circle at 80% 20%, #F97316 0%, transparent 50%), radial-gradient(circle at 10% 80%, #A78BFA 0%, transparent 40%)' }} />
        <div className="relative">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-purple-200 text-xs font-semibold uppercase tracking-widest">Currently Deployed Model (Live)</span>
            <span className="bg-white/20 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">LIVE</span>
          </div>
          <h1 className="text-2xl font-bold mb-1">GRU-LR Hybrid Model</h1>
          <p className="text-purple-200 text-sm">
            Featuring a RNN with GRU Layers + Linear Regression
          </p>
          <p className="text-purple-300 text-xs mt-1">
            Selected by weighted sMAPE evaluation across CPU, memory, and network prediction tasks
          </p>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-5 text-sm text-red-600 flex items-center gap-3">
          <svg className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
          </svg>
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20 gap-3 text-gray-400">
          <svg className="w-5 h-5 animate-spin text-purple-400" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          <span className="text-sm">Loading model performance data…</span>
        </div>
      ) : (
        <>
          {allPerf && <ComparisonTable data={allPerf} bestModel={bestModel} />}
          {allPerf && <ResultAndArch allPerf={allPerf} />}
          <WhyCards />
          {allPerf && <ModelComparisonBars data={allPerf} bestModel={bestModel} />}
          {gruPerf && <GRUTrainingChart data={gruPerf} />}
          <Disclaimers />
        </>
      )}
    </div>
  )
}
