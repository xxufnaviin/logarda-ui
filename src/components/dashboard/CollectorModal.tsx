import { useState } from 'react'
import { Modal } from '../common/Modal'
import { Button } from '../common/Button'
import { toggleCollector } from '../../api'
import { useAuthStore } from '../../stores/authStore'
import { useRefetchUser } from '../../hooks/useRefetchUser'
import toast from 'react-hot-toast'

interface CollectorModalProps {
  open: boolean
  onClose: () => void
}

export function CollectorModal({ open, onClose }: CollectorModalProps) {
  const [loading, setLoading] = useState(false)
  const username = useAuthStore((s) => s.username)
  const refetchUser = useRefetchUser()

  const handleEnable = async () => {
    if (!username) return
    setLoading(true)
    try {
      await toggleCollector(username)
      await refetchUser()
      toast.success('Collector enabled successfully')
      onClose()
    } catch {
      toast.error('Failed to enable collector')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal open={open} title="Monitoring Collector">
      <div className="space-y-4">
        <div className="flex items-start gap-3 p-4 bg-orange-50 rounded-xl border border-orange-100">
          <div className="w-8 h-8 rounded-lg bg-orange-100 flex items-center justify-center flex-shrink-0">
            <svg className="w-4 h-4 text-orange-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
            </svg>
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-900 mb-1">Collector is currently disabled</p>
            <p className="text-sm text-gray-600">
              Would you like to enable monitoring? This will begin collecting metrics from your AWS infrastructure.
            </p>
          </div>
        </div>

        <div className="flex gap-3 pt-2">
          <Button variant="orange" onClick={handleEnable} loading={loading} className="flex-1">
            Enable Collector
          </Button>
          <Button variant="secondary" onClick={onClose} disabled={loading} className="flex-1">
            Maybe Later
          </Button>
        </div>
      </div>
    </Modal>
  )
}
