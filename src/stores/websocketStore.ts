import { create } from 'zustand'

type WsStatus = 'disconnected' | 'connecting' | 'connected' | 'error'

interface WebSocketState {
  status: WsStatus
  setStatus: (status: WsStatus) => void
}

export const useWebSocketStore = create<WebSocketState>((set) => ({
  status: 'disconnected',
  setStatus: (status) => set({ status }),
}))
