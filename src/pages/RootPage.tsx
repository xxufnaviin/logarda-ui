import { Navigate } from 'react-router-dom'
import { useAuthStore } from '../stores/authStore'

export function RootPage() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  return <Navigate to={isAuthenticated ? '/dashboard' : '/login'} replace />
}
