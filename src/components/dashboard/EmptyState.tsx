import { useNavigate } from 'react-router-dom'
import { Button } from '../common/Button'
import { useUserStore } from '../../stores/userStore'
import { useAuthStore } from '../../stores/authStore'
import { toggleCollector } from '../../api'
import { useRefetchUser } from '../../hooks/useRefetchUser'
import { useState } from 'react'
import toast from 'react-hot-toast'

export function EmptyState() {
  const user = useUserStore((s) => s.user)
  const username = useAuthStore((s) => s.username)
  const refetchUser = useRefetchUser()
  const navigate = useNavigate()
  const [enabling, setEnabling] = useState(false)

  const handleEnable = async () => {
    if (!username) return
    setEnabling(true)
    try {
      await toggleCollector(username)
      await refetchUser()
      toast.success('Collector enabled')
    } catch {
      toast.error('Failed to enable collector')
    } finally {
      setEnabling(false)
    }
  }

  return (
    <div className="flex flex-col items-center justify-center py-20 px-6 text-center">
      <div className="w-16 h-16 rounded-2xl bg-purple-50 flex items-center justify-center mb-5">
        <svg className="w-8 h-8 text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15a4.5 4.5 0 004.5 4.5H18a3.75 3.75 0 001.332-7.257 3 3 0 00-3.758-3.848 5.25 5.25 0 00-10.233 2.33A4.502 4.502 0 002.25 15z" />
        </svg>
      </div>

      <h3 className="text-base font-semibold text-gray-900 mb-2">
        No monitoring data recorded yet
      </h3>

      <div className="text-sm text-gray-500 mb-6 space-y-1 text-left max-w-xs">
        <p className="font-medium text-gray-600 mb-2">Possible reasons:</p>
        <p>• Collector is disabled</p>
        <p>• AWS credentials are not configured</p>
        <p>• No active cloud instances exist</p>
      </div>

      <div className="flex flex-wrap gap-2 justify-center">
        {!user?.CollectorOn && (
          <Button variant="primary" size="sm" onClick={handleEnable} loading={enabling}>
            Enable Collector
          </Button>
        )}
        {(!user?.AccessKeyID || !user?.AccessKeySecret || !user?.Region) && (
          <Button variant="orange" size="sm" onClick={() => navigate('/settings')}>
            Configure AWS Credentials
          </Button>
        )}
        <Button variant="secondary" size="sm" onClick={() => navigate('/settings')}>
          Go to Settings
        </Button>
      </div>
    </div>
  )
}
