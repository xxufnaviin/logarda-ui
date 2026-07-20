import { useNavigate } from 'react-router-dom'
import { Button } from '../common/Button'

export function AWSCredentialsBanner() {
  const navigate = useNavigate()

  return (
    <div className="bg-white border border-orange-200 rounded-2xl p-5 shadow-card">
      <div className="flex items-start gap-4">
        <div className="w-10 h-10 rounded-xl bg-orange-50 flex items-center justify-center flex-shrink-0">
          <svg className="w-5 h-5 text-orange-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 5.25a3 3 0 013 3m3 0a6 6 0 01-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1121.75 8.25z" />
          </svg>
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-semibold text-gray-900 mb-1">
            AWS credentials not configured
          </h3>
          <p className="text-sm text-gray-500 mb-3">
            Logarda cannot collect cloud metrics without valid AWS credentials.
          </p>
          <Button
            variant="orange"
            size="sm"
            onClick={() => navigate('/settings')}
          >
            Configure AWS Credentials
          </Button>
        </div>
      </div>
    </div>
  )
}
