import { create } from 'zustand'
import type { Metric, PredictedMetric } from '../types'

interface MetricsState {
  actualMetricsByInstance: Record<string, Metric[]>
  predictedMetricsByInstance: Record<string, PredictedMetric[]>
  loading: boolean
  setActualMetrics: (metrics: Metric[]) => void
  appendActualMetric: (metric: Metric) => void
  setPredictedMetrics: (metrics: PredictedMetric[]) => void
  appendPredictedMetric: (metric: PredictedMetric) => void
  clearMetrics: () => void
  setLoading: (loading: boolean) => void
}

export const useMetricsStore = create<MetricsState>((set) => ({
  actualMetricsByInstance: {},
  predictedMetricsByInstance: {},
  loading: false,

  setActualMetrics: (metrics) => {
    const grouped: Record<string, Metric[]> = {}
    for (const m of metrics) {
      if (!grouped[m.instanceID]) grouped[m.instanceID] = []
      grouped[m.instanceID].push(m)
    }
    // Sort each instance by time
    for (const id in grouped) {
      grouped[id].sort(
        (a, b) => new Date(a.metricTime).getTime() - new Date(b.metricTime).getTime()
      )
    }
    set({ actualMetricsByInstance: grouped })
  },

  appendActualMetric: (metric) =>
    set((state) => {
      const existing = state.actualMetricsByInstance[metric.instanceID] ?? []
      const updated = [...existing, metric].sort(
        (a, b) => new Date(a.metricTime).getTime() - new Date(b.metricTime).getTime()
      )
      return {
        actualMetricsByInstance: {
          ...state.actualMetricsByInstance,
          [metric.instanceID]: updated,
        },
      }
    }),

  setPredictedMetrics: (metrics) => {
    const grouped: Record<string, PredictedMetric[]> = {}
    for (const m of metrics) {
      if (!grouped[m.instanceid]) grouped[m.instanceid] = []
      grouped[m.instanceid].push(m)
    }
    for (const id in grouped) {
      grouped[id].sort(
        (a, b) => new Date(a.metrictime).getTime() - new Date(b.metrictime).getTime()
      )
    }
    set({ predictedMetricsByInstance: grouped })
  },

  appendPredictedMetric: (metric) =>
    set((state) => {
      const existing = state.predictedMetricsByInstance[metric.instanceid] ?? []
      const incomingTime = new Date(metric.metrictime).getTime()

      // Detect a new prediction batch: incoming point is earlier than or equal to
      // the first existing predicted point — means backend regenerated predictions.
      // Replace the entire set for this instance with just this new point.
      const isNewBatch =
        existing.length === 0 ||
        incomingTime <= new Date(existing[0].metrictime).getTime()

      const updated = isNewBatch
        ? [metric]
        : [...existing, metric].sort(
            (a, b) => new Date(a.metrictime).getTime() - new Date(b.metrictime).getTime()
          )

      return {
        predictedMetricsByInstance: {
          ...state.predictedMetricsByInstance,
          [metric.instanceid]: updated,
        },
      }
    }),

  clearMetrics: () =>
    set({ actualMetricsByInstance: {}, predictedMetricsByInstance: {} }),

  setLoading: (loading) => set({ loading }),
}))
