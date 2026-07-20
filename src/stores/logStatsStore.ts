import { create } from 'zustand'
import type { LogStat } from '../types'

interface LogStatsState {
  byEventName: LogStat[]
  byServiceName: LogStat[]
  byErrorCode: LogStat[]
  loading: boolean
  setByEventName: (data: LogStat[]) => void
  setByServiceName: (data: LogStat[]) => void
  setByErrorCode: (data: LogStat[]) => void
  setLoading: (loading: boolean) => void
}

export const useLogStatsStore = create<LogStatsState>((set) => ({
  byEventName: [],
  byServiceName: [],
  byErrorCode: [],
  loading: false,
  setByEventName: (byEventName) => set({ byEventName }),
  setByServiceName: (byServiceName) => set({ byServiceName }),
  setByErrorCode: (byErrorCode) => set({ byErrorCode }),
  setLoading: (loading) => set({ loading }),
}))
