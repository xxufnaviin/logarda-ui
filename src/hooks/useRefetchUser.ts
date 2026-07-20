import { useCallback } from 'react'
import { getUser } from '../api'
import { useAuthStore } from '../stores/authStore'
import { useUserStore } from '../stores/userStore'

export function useRefetchUser() {
  const username = useAuthStore((s) => s.username)
  const setUser = useUserStore((s) => s.setUser)

  return useCallback(async () => {
    if (!username) return
    const res = await getUser(username)
    setUser(res.data)
  }, [username, setUser])
}
