import { create } from 'zustand'
import type { Duration } from '../types'

interface SettingsState {
  metricsDuration: Duration
  logsDuration: Duration
  predictionDuration: Duration
  setMetricsDuration: (d: Duration) => void
  setLogsDuration: (d: Duration) => void
  setPredictionDuration: (d: Duration) => void
}

export const useSettingsStore = create<SettingsState>((set) => ({
  metricsDuration: 3,   // backend default is 3h
  logsDuration: 24,     // backend default is 24h
  predictionDuration: 1, // spec default is 1h
  setMetricsDuration: (metricsDuration) => set({ metricsDuration }),
  setLogsDuration: (logsDuration) => set({ logsDuration }),
  setPredictionDuration: (predictionDuration) => set({ predictionDuration }),
}))
