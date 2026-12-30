import { Lock, ShieldCheck } from 'lucide-react'
import { type FormEvent, useState } from 'react'
import { useAdminAuthStore } from '@/store/adminAuthStore'

export function AdminLoginPage() {
  const { login, isLoading, error } = useAdminAuthStore()
  const [email, setEmail] = useState('admin@kickline.ng')
  const [password, setPassword] = useState('')

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    try {
      await login(email.trim(), password)
    } catch {
      // error rendered from store
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-navy-950 px-4 py-10 text-white">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-navy-600 bg-navy-900 shadow-2xl">
        {/* Top Brand Header */}
        <div className="border-b border-white/10 bg-navy-950 px-6 py-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 select-none">
              <span className="text-2xl font-extrabold tracking-tight">
                <span className="text-white">Kick</span>
                <span className="text-brand-yellow">line</span>
              </span>
              <span className="rounded-full bg-brand-cyan/15 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-brand-cyan ring-1 ring-brand-cyan/40">
                Admin &amp; Analytics
              </span>
            </div>
            <ShieldCheck className="h-5 w-5 text-brand-yellow" />
          </div>
          <p className="mt-2 text-xs text-text-on-navy">
            Sign in to view live visitor sessions, conversion funnels, balances,
            A/B experiments, and platform telemetry.
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <div>
            <label
              htmlFor="admin-email"
              className="mb-1.5 block text-xs font-semibold text-text-on-navy-bright"
            >
              Admin Email
            </label>
            <input
              id="admin-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@kickline.ng"
              className="h-10 w-full rounded-[8px] border border-navy-600 bg-navy-950 px-3 text-sm text-white placeholder:text-text-subtle focus:border-brand-yellow focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="mb-1.5 block text-xs font-semibold text-text-on-navy-bright"
            >
              Admin Password
            </label>
            <input
              id="admin-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter admin password"
              className="h-10 w-full rounded-[8px] border border-navy-600 bg-navy-950 px-3 text-sm text-white placeholder:text-text-subtle focus:border-brand-yellow focus:outline-none"
            />
          </div>

          {error && (
            <div className="rounded-[8px] border border-red-500/40 bg-red-500/15 px-3 py-2 text-xs font-medium text-red-200">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-[8px] bg-brand-yellow text-sm font-extrabold text-text-primary transition hover:bg-brand-yellow-hover disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Lock className="h-4 w-4" />
            <span>{isLoading ? 'Signing in...' : 'Sign In to Admin'}</span>
          </button>

          <p className="pt-1 text-center text-[11px] text-text-on-navy">
            Configured via <code className="text-brand-yellow">ADMIN_EMAIL</code>{' '}
            &amp; <code className="text-brand-yellow">ADMIN_PASSWORD</code> in{' '}
            <code>Casino-server/.env</code>
          </p>
        </form>
      </div>
    </div>
  )
}
