import { create } from 'zustand'
import type { Log } from '../types'

interface LogsState {
  logs: Log[]
  loading: boolean
  setLogs: (logs: Log[]) => void
  prependLog: (log: Log) => void
  clearLogs: () => void
  setLoading: (loading: boolean) => void
}

export const useLogsStore = create<LogsState>((set) => ({
  logs: [],
  loading: false,

  setLogs: (logs) => {
    const sorted = [...logs].sort(
      (a, b) => new Date(b.eventTime).getTime() - new Date(a.eventTime).getTime()
    )
    set({ logs: sorted })
  },

  prependLog: (log) =>
    set((state) => ({
      logs: [log, ...state.logs],
    })),

  clearLogs: () => set({ logs: [] }),

  setLoading: (loading) => set({ loading }),
}))
