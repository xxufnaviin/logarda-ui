import type { Metric } from '../types'

export type HealthStatus = 'healthy' | 'monitor' | 'high'

export function getHealthStatus(value: number): HealthStatus {
  if (value <= 60) return 'healthy'
  if (value <= 80) return 'monitor'
  return 'high'
}

export const HEALTH_LABEL: Record<HealthStatus, string> = {
  healthy: 'Healthy',
  monitor: 'Monitor',
  high: 'High Usage',
}

export const HEALTH_COLOR: Record<HealthStatus, string> = {
  healthy: 'text-green-600',
  monitor: 'text-yellow-600',
  high: 'text-red-600',
}

export const HEALTH_BG: Record<HealthStatus, string> = {
  healthy: 'bg-green-50 border-green-200',
  monitor: 'bg-yellow-50 border-yellow-200',
  high: 'bg-red-50 border-red-200',
}

export const HEALTH_DOT: Record<HealthStatus, string> = {
  healthy: 'bg-green-500',
  monitor: 'bg-yellow-500',
  high: 'bg-red-500',
}

export interface InstanceStats {
  avgCpu: number
  avgMemory: number
  avgNetwork: number
  maxCpu: number
  maxMemory: number
  cpuSpikes: number[]   // indices of spike points
  memorySpikes: number[]
  networkSpikes: number[]
  cpuStatus: HealthStatus
  memoryStatus: HealthStatus
}

function zScoreSpikes(values: number[], threshold = 2.5): number[] {
  if (values.length < 3) return []
  const mean = values.reduce((a, b) => a + b, 0) / values.length
  const std = Math.sqrt(values.reduce((a, b) => a + (b - mean) ** 2, 0) / values.length)
  if (std === 0) return []
  return values
    .map((v, i) => ({ i, z: Math.abs((v - mean) / std) }))
    .filter((x) => x.z > threshold)
    .map((x) => x.i)
}

export function computeInstanceStats(metrics: Metric[]): InstanceStats {
  if (metrics.length === 0) {
    return {
      avgCpu: 0, avgMemory: 0, avgNetwork: 0,
      maxCpu: 0, maxMemory: 0,
      cpuSpikes: [], memorySpikes: [], networkSpikes: [],
      cpuStatus: 'healthy', memoryStatus: 'healthy',
    }
  }

  const cpus = metrics.map((m) => m.cpu)
  const mems = metrics.map((m) => m.memory)
  const nets = metrics.map((m) => m.network)

  const avg = (arr: number[]) => arr.reduce((a, b) => a + b, 0) / arr.length

  const avgCpu = avg(cpus)
  const avgMemory = avg(mems)
  const avgNetwork = avg(nets)
  const maxCpu = Math.max(...cpus)
  const maxMemory = Math.max(...mems)

  return {
    avgCpu,
    avgMemory,
    avgNetwork,
    maxCpu,
    maxMemory,
    cpuSpikes: zScoreSpikes(cpus),
    memorySpikes: zScoreSpikes(mems),
    networkSpikes: zScoreSpikes(nets),
    cpuStatus: getHealthStatus(avgCpu),
    memoryStatus: getHealthStatus(avgMemory),
  }
}

export function computeGlobalStats(metricsByInstance: Record<string, Metric[]>, logs: { eventTime: string; errorExplained: boolean }[], windowHours: number) {
  const instanceIDs = Object.keys(metricsByInstance)
  if (instanceIDs.length === 0) return null

  const allCpus = instanceIDs.flatMap((id) => metricsByInstance[id].map((m) => m.cpu))
  const allMems = instanceIDs.flatMap((id) => metricsByInstance[id].map((m) => m.memory))

  const avgCpu = allCpus.length ? allCpus.reduce((a, b) => a + b, 0) / allCpus.length : 0
  const avgMemory = allMems.length ? allMems.reduce((a, b) => a + b, 0) / allMems.length : 0

  const since = new Date(Date.now() - windowHours * 3600 * 1000)
  const recentLogs = logs.filter((l) => new Date(l.eventTime) >= since)
  const explainedLogs = recentLogs.filter((l) => l.errorExplained)

  return {
    instanceCount: instanceIDs.length,
    avgCpu,
    avgMemory,
    cpuStatus: getHealthStatus(avgCpu),
    memoryStatus: getHealthStatus(avgMemory),
    errorCount: recentLogs.length,
    explainedCount: explainedLogs.length,
  }
}
