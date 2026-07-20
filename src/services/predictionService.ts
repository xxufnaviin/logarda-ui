import { fetchPredictions } from '../api'
import { useMetricsStore } from '../stores/metricsStore'
import { useAuthStore } from '../stores/authStore'
import { useSettingsStore } from '../stores/settingsStore'

let hourTimeout: ReturnType<typeof setTimeout> | null = null
let hourInterval: ReturnType<typeof setInterval> | null = null
let isPolling = false

function msUntilNextHour(): number {
  const now = new Date()
  const next = new Date(now)
  next.setMinutes(0, 0, 0)
  next.setHours(next.getHours() + 1)
  return next.getTime() - now.getTime()
}

async function runPrediction(): Promise<void> {
  const username = useAuthStore.getState().username
  const duration = useSettingsStore.getState().predictionDuration
  if (!username) return

  try {
    const res = await fetchPredictions(username, duration)
    const data = res.data
    if (Array.isArray(data) && data.length > 0) {
      useMetricsStore.getState().setPredictedMetrics(data)
    }
  } catch {
    // silently fail — prediction is best-effort
  }
}

export function startPredictionPolling(): void {
  if (isPolling) return
  isPolling = true

  const delay = msUntilNextHour()

  hourTimeout = setTimeout(() => {
    runPrediction()
    hourInterval = setInterval(runPrediction, 60 * 60 * 1000)
  }, delay)
}

export function stopPredictionPolling(): void {
  isPolling = false
  if (hourTimeout !== null) {
    clearTimeout(hourTimeout)
    hourTimeout = null
  }
  if (hourInterval !== null) {
    clearInterval(hourInterval)
    hourInterval = null
  }
}
