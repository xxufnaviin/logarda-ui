import toast from 'react-hot-toast'
import type { WsMessage } from '../types'
import { useMetricsStore } from '../stores/metricsStore'
import { useLogsStore } from '../stores/logsStore'
import { useWebSocketStore } from '../stores/websocketStore'
import { useAuthStore } from '../stores/authStore'

const WS_BASE = 'ws://localhost:8080/websocket'
const BASE_DELAY = 1000
const MAX_DELAY = 30000

let socket: WebSocket | null = null
let retryCount = 0
let retryTimeout: ReturnType<typeof setTimeout> | null = null
let active = false  // true = user is logged in and wants a connection

function clearRetryTimeout() {
  if (retryTimeout !== null) {
    clearTimeout(retryTimeout)
    retryTimeout = null
  }
}

function backoffDelay(attempt: number): number {
  return Math.min(BASE_DELAY * Math.pow(2, attempt), MAX_DELAY)
}

export function connectWebSocket(): void {
  active = true
  retryCount = 0
  clearRetryTimeout()
  _connect()
}

function _connect(): void {
  if (!active) return

  // Already open or mid-handshake — nothing to do
  if (socket && (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)) return

  const username = useAuthStore.getState().username
  if (!username) return

  useWebSocketStore.getState().setStatus('connecting')

  const url = `${WS_BASE}?username=${encodeURIComponent(username)}`
  socket = new WebSocket(url)

  socket.onopen = () => {
    retryCount = 0   // reset backoff on successful connect
    useWebSocketStore.getState().setStatus('connected')
  }

  socket.onmessage = (event: MessageEvent) => {
    try {
      handleMessage(JSON.parse(event.data as string) as WsMessage)
    } catch { /* ignore malformed */ }
  }

  socket.onerror = () => {
    // onerror always precedes onclose — status update only, reconnect in onclose
    useWebSocketStore.getState().setStatus('error')
  }

  socket.onclose = () => {
    socket = null
    if (!active) return  // intentional disconnect — don't reconnect
    useWebSocketStore.getState().setStatus('disconnected')
    // Schedule next attempt with exponential backoff, no retry cap
    const delay = backoffDelay(retryCount)
    retryCount++
    clearRetryTimeout()
    retryTimeout = setTimeout(_connect, delay)
  }
}

function handleMessage(msg: WsMessage): void {
  if (msg.type === 'metrics') {
    useMetricsStore.getState().appendActualMetric(msg.msg)
  } else if (msg.type === 'predicted_metrics') {
    useMetricsStore.getState().appendPredictedMetric(msg.msg)
  } else if (msg.type === 'logs') {
    useLogsStore.getState().prependLog(msg.msg)
    showLogToast()
  }
}

function showLogToast(): void {
  toast('☁️  Cloud error detected — explanation generated', {
    duration: 6000,
    style: {
      borderLeft: '4px solid #F97316',
      background: '#fff',
      color: '#111827',
      fontSize: '13px',
      cursor: 'pointer',
    },
  })
}

export function disconnectWebSocket(): void {
  active = false
  clearRetryTimeout()
  retryCount = 0
  if (socket) {
    socket.onclose = null  // suppress onclose so it doesn't trigger reconnect
    socket.close()
    socket = null
  }
  useWebSocketStore.getState().setStatus('disconnected')
}

export function getWebSocketStatus() {
  return useWebSocketStore.getState().status
}
