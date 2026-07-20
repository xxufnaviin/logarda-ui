import { useState, type FormEvent } from 'react'
import { useAuthStore } from '../stores/authStore'
import { useUserStore } from '../stores/userStore'
import { updateAWSCredentials, toggleCollector } from '../api'
import { useRefetchUser } from '../hooks/useRefetchUser'
import { Button } from '../components/common/Button'
import { Input } from '../components/common/Input'
import { Badge } from '../components/common/Badge'
import { Skeleton } from '../components/common/Skeleton'
import toast from 'react-hot-toast'

function AWSLogo() {
  return (
    <svg viewBox="0 0 80 48" className="w-10 h-6" fill="none">
      <path d="M22.9 19.7c0 .7.1 1.3.2 1.7.2.4.4.9.7 1.4.1.2.2.4.2.5 0 .2-.1.4-.4.6l-1.2.8c-.2.1-.3.2-.5.2-.2 0-.4-.1-.5-.3-.3-.3-.5-.7-.7-1-.2-.4-.4-.8-.6-1.3-1.5 1.7-3.3 2.6-5.5 2.6-1.6 0-2.8-.4-3.7-1.3-.9-.9-1.4-2.1-1.4-3.5 0-1.6.6-2.8 1.7-3.8 1.1-.9 2.6-1.4 4.5-1.4.6 0 1.2.1 1.9.2.7.1 1.4.3 2.1.5v-1.3c0-1.4-.3-2.3-.9-2.9-.6-.6-1.6-.8-3-.8-.6 0-1.3.1-2 .3-.7.2-1.4.4-2 .7-.3.1-.5.2-.6.2-.2 0-.3-.1-.3-.4v-1.1c0-.3 0-.5.1-.6.1-.1.3-.3.5-.4.6-.3 1.4-.6 2.3-.8 1-.2 2-.3 3.1-.3 2.3 0 4 .5 5.1 1.6 1.1 1.1 1.7 2.6 1.7 4.7v6.2zm-7.6 2.8c.6 0 1.3-.1 1.9-.3.7-.2 1.3-.6 1.8-1.1.3-.3.5-.7.6-1.1.1-.4.2-.9.2-1.5v-.7c-.5-.1-1.1-.3-1.7-.4-.6-.1-1.2-.1-1.8-.1-1.3 0-2.2.3-2.9.8-.6.5-.9 1.2-.9 2.1 0 .8.2 1.5.7 1.9.4.3 1.1.4 2.1.4zm15.7 2.1c-.3 0-.5-.1-.6-.2-.1-.1-.3-.4-.4-.8l-4.1-13.4c-.1-.4-.2-.7-.2-.8 0-.3.2-.5.5-.5h1.9c.3 0 .5.1.6.2.1.1.3.4.4.8l2.9 11.5 2.7-11.5c.1-.4.2-.7.4-.8.1-.1.4-.2.7-.2h1.5c.3 0 .6.1.7.2.1.1.3.4.4.8l2.8 11.6 3-11.6c.1-.4.3-.7.4-.8.1-.1.4-.2.6-.2h1.8c.3 0 .5.2.5.5 0 .1 0 .2-.1.4 0 .2-.1.3-.2.5l-4.2 13.4c-.1.4-.3.7-.4.8-.1.1-.4.2-.6.2h-1.7c-.3 0-.6-.1-.7-.2-.1-.1-.3-.4-.4-.8l-2.7-11.2L33 23.6c-.1.4-.3.7-.4.8-.1.1-.4.2-.7.2h-1.7zm22.4.5c-1 0-2-.1-3-.4-.9-.3-1.7-.6-2.1-1-.3-.2-.4-.4-.4-.6v-1.1c0-.3.1-.4.4-.4.1 0 .2 0 .4.1.1.1.3.1.4.2.6.3 1.2.5 1.9.6.7.1 1.4.2 2 .2 1.1 0 1.9-.2 2.5-.6.6-.4.9-.9.9-1.6 0-.5-.2-.9-.5-1.2-.3-.3-1-.6-1.9-.9l-2.7-.9c-1.4-.4-2.4-1-3-1.8-.6-.8-.9-1.7-.9-2.7 0-.8.2-1.5.6-2.1.4-.6.9-1.1 1.5-1.5.6-.4 1.3-.7 2-.9.8-.2 1.6-.3 2.5-.3.4 0 .9 0 1.3.1.5.1.9.2 1.3.3.4.1.8.2 1.1.4.3.2.6.3.7.5.2.1.3.3.4.4 0 .1.1.3.1.5v1c0 .3-.1.4-.4.4-.1 0-.3-.1-.6-.2-.9-.4-1.9-.6-3.1-.6-1 0-1.7.2-2.3.5-.5.3-.8.8-.8 1.5 0 .5.2.9.5 1.2.4.3 1.1.7 2.1 1l2.7.8c1.4.4 2.3 1 3 1.8.6.7.9 1.6.9 2.6 0 .8-.2 1.5-.6 2.2-.4.6-.9 1.2-1.5 1.6-.6.4-1.4.8-2.2 1-.9.1-1.8.2-2.7.2z" fill="#F90"/>
      <path d="M57.8 33c-7.1 5.3-17.5 8.1-26.4 8.1-12.5 0-23.7-4.6-32.2-12.3-.7-.6-.1-1.4.7-1 9.1 5.3 20.4 8.5 32 8.5 7.9 0 16.5-1.6 24.5-5 1.2-.5 2.2.8 1.4 1.7z" fill="#F90"/>
      <path d="M60.7 29.7c-.9-1.2-6.1-.6-8.4-.3-.7.1-.8-.5-.2-.9 4.1-2.9 10.9-2 11.7-1.1.8 1-.2 7.7-4.1 10.9-.6.5-1.2.2-.9-.4.9-2.2 2.8-7 1.9-8.2z" fill="#F90"/>
    </svg>
  )
}

function LockedSection({ name, icon, description }: { name: string; icon: React.ReactNode; description: string }) {
  return (
    <div className="relative pt-5 pb-5 border-t border-gray-100 opacity-50 select-none pointer-events-none">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          {icon}
          <div>
            <p className="text-sm font-semibold text-gray-600">{name}</p>
            <p className="text-xs text-gray-400">{description}</p>
          </div>
        </div>
        <span className="text-[10px] font-bold bg-gray-100 text-gray-400 px-2.5 py-1 rounded-full uppercase tracking-wide flex items-center gap-1">
          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
          </svg>
          Coming Soon
        </span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {['Access Key', 'Secret / Token', 'Region / Project'].map((f) => (
          <div key={f} className="h-9 bg-gray-100 rounded-xl flex items-center px-3">
            <span className="text-xs text-gray-300">{f}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export function SettingsPage() {
  const username = useAuthStore((s) => s.username)
  const user = useUserStore((s) => s.user)
  const userLoading = useUserStore((s) => s.loading)
  const refetchUser = useRefetchUser()

  const [accessKeyID, setAccessKeyID] = useState('')
  const [accessKeySecret, setAccessKeySecret] = useState('')
  const [region, setRegion] = useState('')
  const [savingCreds, setSavingCreds] = useState(false)
  const [togglingCollector, setTogglingCollector] = useState(false)
  const [credsError, setCredsError] = useState('')

  const hasCredentials = !!(user?.AccessKeyID && user?.AccessKeySecret && user?.Region)

  const handleSaveCredentials = async (e: FormEvent) => {
    e.preventDefault()
    if (!username) return
    setCredsError('')
    setSavingCreds(true)
    try {
      const res = await updateAWSCredentials(username, accessKeyID, accessKeySecret, region)
      const body = res.data
      if (body?.error) { setCredsError(body.error); toast.error(body.error); return }
      await refetchUser()
      setAccessKeyID(''); setAccessKeySecret(''); setRegion('')
      toast.success('AWS credentials saved successfully')
    } catch (err: unknown) {
      const data = (err as { response?: { data?: Record<string, unknown> } })?.response?.data
      const msg = (data?.error as string) ?? (data?.message as string) ?? 'Failed to update credentials'
      setCredsError(msg); toast.error(msg)
    } finally { setSavingCreds(false) }
  }

  const handleToggleCollector = async () => {
    if (!username) return
    setTogglingCollector(true)
    try {
      await toggleCollector(username); await refetchUser()
      toast.success(user?.CollectorOn ? 'Collector disabled' : 'Collector enabled')
    } catch { toast.error('Failed to toggle collector') }
    finally { setTogglingCollector(false) }
  }

  return (
    <div className="p-6 lg:p-8 max-w-screen-xl mx-auto">
      <div className="mb-8">
        <h1 className="text-xl font-bold text-gray-900">Settings</h1>
        <p className="text-sm text-gray-500 mt-0.5">Manage your account and cloud integrations</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* ── Left col: Profile ───────────────────────────────── */}
        <div className="space-y-5">
          {/* Account card */}
          <div className="bg-white rounded-2xl shadow-card border border-gray-100 p-6">
            <h2 className="text-sm font-semibold text-gray-900 mb-5 flex items-center gap-2">
              <svg className="w-4 h-4 text-purple-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
              </svg>
              Account
            </h2>

            {/* Avatar */}
            <div className="flex flex-col items-center mb-6">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-600 to-purple-400 flex items-center justify-center shadow-elevated mb-3">
                <span className="text-white text-2xl font-bold uppercase">{username?.[0] ?? 'U'}</span>
              </div>
              {userLoading ? <Skeleton className="h-4 w-24" /> : (
                <p className="text-sm font-bold text-gray-900 font-mono">{user?.Username ?? username}</p>
              )}
              <p className="text-xs text-gray-400 mt-0.5">Cloud account</p>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between py-2.5 border-b border-gray-50">
                <span className="text-xs text-gray-400">Collector</span>
                {userLoading ? <Skeleton className="h-5 w-16" /> : (
                  <div className="flex items-center gap-2">
                    <Badge variant={user?.CollectorOn ? 'green' : 'red'} dot>
                      {user?.CollectorOn ? 'Active' : 'Off'}
                    </Badge>
                    <Button variant={user?.CollectorOn ? 'secondary' : 'primary'} size="sm" loading={togglingCollector} onClick={handleToggleCollector}>
                      {user?.CollectorOn ? 'Disable' : 'Enable'}
                    </Button>
                  </div>
                )}
              </div>
              <div className="flex items-center justify-between py-2.5 border-b border-gray-50">
                <span className="text-xs text-gray-400">AWS Region</span>
                {userLoading ? <Skeleton className="h-4 w-24" /> : (
                  <span className="text-xs font-mono font-semibold text-gray-800">{user?.Region ?? <span className="text-gray-300 italic">Not set</span>}</span>
                )}
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-xs text-gray-400">AWS Credentials</span>
                {userLoading ? <Skeleton className="h-5 w-24" /> : (
                  <Badge variant={hasCredentials ? 'green' : 'red'} dot>{hasCredentials ? 'Configured' : 'Not configured'}</Badge>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* ── Right col: Cloud integrations (scrollable) ─────── */}
        <div className="xl:col-span-2">
          <div className="bg-white rounded-2xl shadow-card border border-gray-100 overflow-y-auto" style={{ maxHeight: 'calc(100vh - 180px)' }}>
            <div className="px-6 py-4 border-b border-gray-50 sticky top-0 bg-white z-10">
              <h2 className="text-sm font-semibold text-gray-900">Cloud Integrations</h2>
              <p className="text-xs text-gray-400 mt-0.5">Connect your cloud providers to enable metric collection</p>
            </div>
            <div className="p-6 space-y-0">
              {/* AWS */}
              <div className="pb-5">
                <div className="flex items-center gap-3 mb-4">
                  <AWSLogo />
                  <div>
                    <p className="text-sm font-semibold text-gray-900">Amazon Web Services</p>
                    <p className="text-xs text-gray-400">IAM access credentials</p>
                  </div>
                  {hasCredentials && <Badge variant="green" dot className="ml-auto">Connected</Badge>}
                </div>
                <form onSubmit={handleSaveCredentials} className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input label="Access Key ID" type="text" placeholder="AKIA..." value={accessKeyID} onChange={(e) => setAccessKeyID(e.target.value)} required autoComplete="off" />
                    <Input label="Access Key Secret" type="password" placeholder="Enter secret key" value={accessKeySecret} onChange={(e) => setAccessKeySecret(e.target.value)} required autoComplete="new-password" />
                  </div>
                  <Input label="Region" type="text" placeholder="ap-southeast-1" value={region} onChange={(e) => setRegion(e.target.value)} required error={credsError} />
                  <p className="text-[11px] text-gray-400 flex items-center gap-1">
                    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" /></svg>
                    Credentials are encrypted at rest and never displayed after saving.
                  </p>
                  <Button type="submit" variant="primary" size="md" loading={savingCreds}>Save credentials</Button>
                </form>
              </div>

              {/* GCP */}
              <LockedSection
                name="Google Cloud Platform"
                description="GCP IAM integration"
                icon={
                  <svg viewBox="0 0 48 48" className="w-7 h-7">
                    <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.3 9 3.4l6.7-6.7C35.7 2.5 30.2 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.8 6.1C12.4 13.1 17.7 9.5 24 9.5z"/>
                    <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v8.5h12.7c-.5 2.9-2.2 5.4-4.7 7l7.3 5.7c4.3-3.9 6.7-9.7 6.7-16.7z"/>
                    <path fill="#FBBC05" d="M10.4 28.6A14.7 14.7 0 019.5 24c0-1.6.3-3.2.8-4.6L2.6 13.3A23.9 23.9 0 000 24c0 3.8.9 7.4 2.6 10.7l7.8-6.1z"/>
                    <path fill="#34A853" d="M24 48c6.2 0 11.4-2 15.2-5.5l-7.3-5.7c-2 1.4-4.7 2.2-7.9 2.2-6.3 0-11.6-3.6-13.6-9l-7.8 6.1C6.6 42.6 14.6 48 24 48z"/>
                  </svg>
                }
              />

              {/* Azure */}
              <LockedSection
                name="Microsoft Azure"
                description="Azure Active Directory integration"
                icon={
                  <svg viewBox="0 0 48 48" className="w-7 h-7">
                    <path fill="#0072C6" d="M27.5 6L16 22l11 4-14 16h19L27.5 6z"/>
                    <path fill="#0072C6" d="M20.5 6h-8L2 42h12l6.5-36z" opacity=".7"/>
                  </svg>
                }
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
