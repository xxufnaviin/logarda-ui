import axios from 'axios'
import type { User, Metric, PredictedMetric, Log, LogStat } from '../types'

const api = axios.create({
  baseURL: '',
  headers: { 'Content-Type': 'application/json' },
})

// Unwrap backend envelope: { data: {...}, status/message } → inner data
api.interceptors.response.use((response) => {
  const body = response.data
  if (body && typeof body === 'object' && 'data' in body && ('status' in body || 'message' in body) && (typeof body.data === 'object' || Array.isArray(body.data))) {
    response.data = body.data
  }
  return response
})

// Auth
export const register = (username: string, password: string) => api.post('/api/auth/register', { username, password })
export const login = (username: string, password: string) => api.post('/api/auth/login', { username, password })

// User
export const getUser = (username: string): Promise<{ data: User }> => api.get(`/api/user?username=${encodeURIComponent(username)}`)
export const toggleCollector = (username: string) => api.get(`/api/user/collector?username=${encodeURIComponent(username)}`)

// AWS Credentials
export const updateAWSCredentials = (username: string, accessKeyID: string, accessKeySecret: string, region: string): Promise<{ data: { message: string; status: number; error?: string } }> =>
  api.post('/api/aws/credentials/update', { username, accessKeyID, accessKeySecret, region })

// Metrics
export const fetchMetrics = (username: string, duration?: number): Promise<{ data: Metric[] }> => {
  const base = `/api/metrics?username=${encodeURIComponent(username)}`
  return api.get(duration !== undefined ? `${base}&duration=${duration}` : base)
}

// Logs
export const fetchLogs = (username: string, duration?: number): Promise<{ data: Log[] }> => {
  const base = `/api/logs?username=${encodeURIComponent(username)}`
  return api.get(duration !== undefined ? `${base}&duration=${duration}` : base)
}

// Predictions
export const fetchPredictions = (username: string, duration: number = 1): Promise<{ data: PredictedMetric[] }> =>
  api.get(`/api/analytics/predict?username=${encodeURIComponent(username)}&duration=${duration}`)

// Log stats
export type LogAggregateBy = 'errorcode' | 'eventname' | 'servicename'
export const fetchLogStats = (username: string, aggregateBy: LogAggregateBy): Promise<{ data: LogStat[] }> =>
  api.get(`/api/logs/stats?username=${encodeURIComponent(username)}&aggregate=COUNT&aggregateBy=${aggregateBy}`)

// Model performance — both on port 8080 via Vite proxy
export const fetchAllModelPerformance = () => api.get('/api/models/performance?model=all')
export const fetchGRUPerformance = () => api.get('/api/models/performance?model=gru')

// Health
export const healthCheck = () => api.get('/api/health')

export default api
