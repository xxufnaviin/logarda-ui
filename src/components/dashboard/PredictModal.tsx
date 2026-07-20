import { useState, useEffect, useRef } from 'react'
import { Modal } from '../common/Modal'
import { Button } from '../common/Button'
import { fetchPredictions } from '../../api'
import { useAuthStore } from '../../stores/authStore'
import { useMetricsStore } from '../../stores/metricsStore'
import { useSettingsStore } from '../../stores/settingsStore'
import toast from 'react-hot-toast'
import type { Duration } from '../../types'

interface PredictModalProps {
  open: boolean
  onClose: () => void
}

export function PredictModal({ open, onClose }: PredictModalProps) {
  const username = useAuthStore((s) => s.username)
  const { predictionDuration, setPredictionDuration } = useSettingsStore()
  const predictedMetricsByInstance = useMetricsStore((s) => s.predictedMetricsByInstance)

  const [step, setStep] = useState<'info' | 'horizon-warning' | 'waiting'>('info')
  const [pendingDuration, setPendingDuration] = useState<Duration | null>(null)
  const prevPredictedKeysRef = useRef<string>('')

  const DURATIONS: { label: string; value: Duration }[] = [
    { label: '1h', value: 1 },
    { label: '3h', value: 3 },
    { label: '6h', value: 6 },
    { label: '12h', value: 12 },
    { label: '24h', value: 24 },
  ]

  // Watch for incoming predicted metrics via WebSocket while in waiting state
  useEffect(() => {
    if (step !== 'waiting') return
    const currentKeys = JSON.stringify(
      Object.fromEntries(
        Object.entries(predictedMetricsByInstance).map(([k, v]) => [k, v.length])
      )
    )
    if (prevPredictedKeysRef.current && currentKeys !== prevPredictedKeysRef.current) {
      // New predicted data arrived via WebSocket
      toast.success('Prediction results arriving on your charts!')
      handleClose()
    }
  }, [predictedMetricsByInstance, step])

  const handleClose = () => {
    setStep('info')
    setPendingDuration(null)
    onClose()
  }

  const handleLetLogardaHandle = () => {
    handleClose()
    toast.success('Logarda will automatically generate predictions each hour.')
  }

  const handlePredictNow = async (duration: Duration) => {
    if (!username) return
    // Snapshot current state so we can detect when new predictions arrive
    prevPredictedKeysRef.current = JSON.stringify(
      Object.fromEntries(
        Object.entries(predictedMetricsByInstance).map(([k, v]) => [k, v.length])
      )
    )
    setStep('waiting')
    try {
      await fetchPredictions(username, duration)
      // API just queues the job — results come via WebSocket
      // The useEffect above will fire when predictedMetricsByInstance updates
    } catch {
      toast.error('Failed to request predictions. Check your connection.')
      handleClose()
    }
  }

  const handlePredictNowFromInfo = () => {
    if (predictionDuration > 1) {
      setPendingDuration(predictionDuration)
      setStep('horizon-warning')
    } else {
      handlePredictNow(predictionDuration)
    }
  }

  return (
    <>
      {/* Main info modal */}
      <Modal open={open && step === 'info'} onClose={handleClose}>
        <div className="space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-600 to-purple-400 flex items-center justify-center flex-shrink-0 shadow-sm">
              <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" />
              </svg>
            </div>
            <div>
              <h3 className="text-base font-semibold text-gray-900">Forecast Predictions</h3>
              <p className="text-xs text-gray-400">Powered by Logarda AI</p>
            </div>
          </div>

          <div className="bg-purple-50 border border-purple-100 rounded-xl p-4 space-y-2">
            <p className="text-xs font-semibold text-purple-700 uppercase tracking-wide">How it works</p>
            <p className="text-sm text-gray-700 leading-relaxed">
              Logarda automatically generates predictions at every hour boundary —{' '}
              <span className="font-semibold">09:00, 10:00, 11:00…</span> — so your charts always stay ahead.
            </p>
            <p className="text-sm text-gray-600 leading-relaxed">
              Trigger one now to see the forecast immediately — results will stream into your charts via live connection.
            </p>
          </div>

          <div>
            <p className="text-xs font-medium text-gray-500 mb-2.5">Prediction horizon</p>
            <div className="flex gap-2">
              {DURATIONS.map((d) => (
                <button
                  key={d.value}
                  onClick={() => setPredictionDuration(d.value)}
                  className={`flex-1 py-2 rounded-xl text-xs font-semibold border transition-all ${
                    predictionDuration === d.value
                      ? 'bg-purple-600 text-white border-purple-600 shadow-sm'
                      : 'bg-white text-gray-500 border-gray-200 hover:border-purple-300 hover:text-purple-600'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
            {predictionDuration > 1 && (
              <p className="text-[11px] text-orange-500 mt-2 flex items-center gap-1">
                <svg className="w-3 h-3 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
                </svg>
                Longer horizons may be less accurate
              </p>
            )}
          </div>

          <div className="flex gap-3 pt-1">
            <Button variant="primary" onClick={handlePredictNowFromInfo} className="flex-1">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" />
              </svg>
              Predict now
            </Button>
            <Button variant="secondary" onClick={handleLetLogardaHandle} className="flex-1">
              Let Logarda handle it
            </Button>
          </div>
        </div>
      </Modal>

      {/* Long horizon warning */}
      <Modal open={open && step === 'horizon-warning'} onClose={handleClose}>
        <div className="space-y-4">
          <div className="flex items-start gap-3 p-4 bg-orange-50 border border-orange-100 rounded-xl">
            <svg className="w-5 h-5 text-orange-500 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
            </svg>
            <div>
              <p className="text-sm font-semibold text-gray-900 mb-1">
                Long horizon — {pendingDuration}h selected
              </p>
              <p className="text-sm text-gray-600 leading-relaxed">
                Predictions beyond 1 hour use previously predicted values to forecast the following hours. As errors accumulate across steps, accuracy can degrade — the further out, the less reliable the forecast.
              </p>
            </div>
          </div>
          <div className="flex gap-3">
            <Button variant="orange" onClick={() => pendingDuration && handlePredictNow(pendingDuration)} className="flex-1">
              I understand, predict now
            </Button>
            <Button variant="secondary" onClick={() => { setPredictionDuration(1); setStep('info') }} className="flex-1">
              Switch to 1h
            </Button>
          </div>
        </div>
      </Modal>

      {/* Waiting for WebSocket results */}
      <Modal open={open && step === 'waiting'}>
        <div className="flex flex-col items-center py-6 gap-4">
          <div className="relative">
            <div className="w-14 h-14 rounded-2xl bg-purple-50 flex items-center justify-center">
              <svg className="w-7 h-7 text-purple-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" />
              </svg>
            </div>
            <svg className="absolute -inset-1 w-16 h-16 text-purple-300 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-20" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" />
              <path className="opacity-60" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
          </div>
          <div className="text-center">
            <p className="text-sm font-semibold text-gray-800">Prediction job queued</p>
            <p className="text-xs text-gray-400 mt-1">Waiting for results to arrive via live connection…</p>
          </div>
          <button onClick={handleClose} className="text-xs text-gray-400 hover:text-gray-600 underline underline-offset-2 transition-colors">
            Dismiss — I'll watch the charts
          </button>
        </div>
      </Modal>
    </>
  )
}
