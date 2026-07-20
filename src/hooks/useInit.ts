import { useCallback } from 'react'
import { getUser, fetchMetrics, fetchLogs } from '../api'
import { useAuthStore } from '../stores/authStore'
import { useUserStore } from '../stores/userStore'
import { useMetricsStore } from '../stores/metricsStore'
import { useLogsStore } from '../stores/logsStore'
import { useSettingsStore } from '../stores/settingsStore'
import { connectWebSocket } from '../services/websocketService'
import { startPredictionPolling } from '../services/predictionService'

export function useInit() {
  const username = useAuthStore((s) => s.username)
  const { setUser, setLoading: setUserLoading } = useUserStore()
  const { setActualMetrics, setLoading: setMetricsLoading } = useMetricsStore()
  const { setLogs, setLoading: setLogsLoading } = useLogsStore()

  const initialize = useCallback(async () => {
    if (!username) return

    // Read current duration settings (user may have changed them before re-login)
    const { metricsDuration, logsDuration } = useSettingsStore.getState()

    // 1. Fetch user
    setUserLoading(true)
    try {
      const res = await getUser(username)
      setUser(res.data)
    } finally {
      setUserLoading(false)
    }

    // 2. Connect WebSocket (includes username in URL)
    connectWebSocket()

    // 3. Fetch metrics — pass duration only if user has explicitly set one
    setMetricsLoading(true)
    try {
      const res = await fetchMetrics(username, metricsDuration)
      setActualMetrics(Array.isArray(res.data) ? res.data : [])
    } finally {
      setMetricsLoading(false)
    }

    // 4. Fetch logs — pass duration only if user has explicitly set one
    setLogsLoading(true)
    try {
      const res = await fetchLogs(username, logsDuration)
      setLogs(Array.isArray(res.data) ? res.data : [])
    } finally {
      setLogsLoading(false)
    }

    // 5. Start hourly prediction polling
    startPredictionPolling()
  }, [username, setUser, setUserLoading, setActualMetrics, setMetricsLoading, setLogs, setLogsLoading])

  return { initialize }
}
