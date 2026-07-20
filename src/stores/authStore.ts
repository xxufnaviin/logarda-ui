import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface AuthState {
  username: string | null
  isAuthenticated: boolean
  setUsername: (username: string) => void
  logout: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      username: null,
      isAuthenticated: false,
      setUsername: (username) => set({ username, isAuthenticated: true }),
      logout: () => set({ username: null, isAuthenticated: false }),
    }),
    {
      name: 'logarda-auth',
      partialize: (state) => ({ username: state.username, isAuthenticated: state.isAuthenticated }),
    }
  )
)
