import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Activity,
  BarChart3,
  Coins,
  Compass,
  Database,
  FlaskConical,
  LayoutDashboard,
  LogOut,
  RefreshCw,
  RotateCcw,
  Send,
  Trash2,
  Users,
} from 'lucide-react'
import type { ComponentType } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { adminApi } from '@/services/adminApi'
import { useAdminAuthStore } from '@/store/adminAuthStore'
import { useAdminFilterStore } from '@/store/adminFilterStore'
import type { RangePreset } from '@/types/admin'
import { formatNum } from '@/utils/format'

const NAV_ITEMS: {
  to: string
  end?: boolean
  label: string
  shortLabel: string
  icon: ComponentType<{ className?: string }>
}[] = [
  {
    to: '/',
    end: true,
    label: 'Overview & Visits',
    shortLabel: 'Overview',
    icon: LayoutDashboard,
  },
  {
    to: '/retention',
    label: 'Retention & Cohorts',
    shortLabel: 'Retention',
    icon: BarChart3,
  },
  {
    to: '/explore',
    label: 'Explore & Funnels',
    shortLabel: 'Explore',
    icon: Compass,
  },
  {
    to: '/events',
    label: 'Live Events Stream',
    shortLabel: 'Events',
    icon: Activity,
  },
  {
    to: '/balances',
    label: 'Balances & Payments',
    shortLabel: 'Balances',
    icon: Coins,
  },
  {
    to: '/experiments',
    label: 'A/B Tests & Errors',
    shortLabel: 'A/B & Errors',
    icon: FlaskConical,
  },
  {
    to: '/players',
    label: 'Players & Sessions',
    shortLabel: 'Players',
    icon: Users,
  },
]

const RANGE_OPTIONS: { id: RangePreset; label: string }[] = [
  { id: '24h', label: '24h' },
  { id: '7d', label: '7 Days' },
  { id: '14d', label: '14 Days' },
  { id: '30d', label: '30 Days' },
  { id: '90d', label: '90 Days' },
]

export function AdminLayout() {
  const queryClient = useQueryClient()
  const { admin, logout } = useAdminAuthStore()
  const filter = useAdminFilterStore()

  const catalogQuery = useQuery({
    queryKey: ['admin-catalog'],
    queryFn: () => adminApi.getCatalog(),
    refetchInterval: 4_000,
  })

  const invalidateAll = () => {
    void queryClient.invalidateQueries()
  }

  const seedMutation = useMutation({
    mutationFn: () => adminApi.seedDemo(),
    onSuccess: invalidateAll,
  })

  const clearDemoMutation = useMutation({
    mutationFn: () => adminApi.clearDemo(),
    onSuccess: invalidateAll,
  })

  const flushMutation = useMutation({
    mutationFn: () => adminApi.flushForwarder(),
    onSuccess: invalidateAll,
  })

  const fwd = catalogQuery.data?.forwarder
  const stats = catalogQuery.data?.stats
  const hasActiveFilter =
    filter.deviceType !== 'all' ||
    filter.os !== 'all' ||
    filter.browser !== 'all' ||
    filter.source !== 'all' ||
    filter.buildNumber !== 'all' ||
    filter.includeInternal

  return (
    <div className="flex min-h-screen flex-col bg-surface-page">
      {/* Top Kickline Navy Bar */}
      <header className="sticky top-0 z-40 shadow-md">
        <div className="bg-navy-950 text-white">
          <div className="mx-auto flex min-h-[58px] max-w-[1440px] flex-wrap items-center justify-between gap-2 px-3 py-2 sm:px-5">
            {/* Brand + Portal Link Status */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 select-none">
                <span className="text-[22px] font-extrabold tracking-tight">
                  <span className="text-white">Kick</span>
                  <span className="text-brand-yellow">line</span>
                </span>
                <span className="rounded-full bg-brand-cyan/15 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-brand-cyan ring-1 ring-brand-cyan/40">
                  Analytics Admin
                </span>
              </div>

              {fwd && (
                <div
                  title={`External portal: ${fwd.baseUrl} (forwarded ${fwd.totalForwardedEvents} events, ${fwd.totalForwardedFlows} flows)`}
                  className="hidden items-center gap-2 rounded-[6px] border border-navy-600 bg-navy-850 px-2.5 py-1 text-[11px] md:flex"
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      fwd.lastPingOk === false
                        ? 'bg-status-live'
                        : fwd.enabled
                          ? 'bg-status-success'
                          : 'bg-brand-yellow'
                    }`}
                  />
                  <span className="text-text-on-navy">
                    Portal:{' '}
                    <strong className="text-white">
                      {fwd.portalGameId ?? 'kickline'}
                    </strong>
                  </span>
                  <span className="rounded bg-brand-yellow/15 px-1.5 py-0.5 text-[10px] font-bold uppercase text-brand-yellow">
                    {fwd.analyticsEnv}
                  </span>
                  {(fwd.queuedEvents > 0 || fwd.queuedFlows > 0) && (
                    <button
                      type="button"
                      disabled={flushMutation.isPending}
                      onClick={() => flushMutation.mutate()}
                      className="inline-flex cursor-pointer items-center gap-1 rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold text-brand-cyan hover:bg-white/20"
                    >
                      <Send className="h-2.5 w-2.5" />
                      <span>
                        Flush ({fwd.queuedEvents + fwd.queuedFlows})
                      </span>
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Right Controls: Store Stats, Demo Seed/Clear, Refresh, Logout */}
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              {stats && (
                <span className="hidden items-center gap-1.5 rounded-[6px] border border-navy-600 bg-navy-800/60 px-2.5 py-1 text-[11px] text-text-on-navy xl:inline-flex">
                  <Database className="h-3.5 w-3.5 text-brand-yellow" />
                  <span>
                    <strong className="text-white">
                      {formatNum(stats.realEvents)}
                    </strong>{' '}
                    live
                    {stats.demoEvents > 0 && (
                      <>
                        {' '}
                        +{' '}
                        <strong className="text-brand-cyan">
                          {formatNum(stats.demoEvents)}
                        </strong>{' '}
                        demo
                      </>
                    )}{' '}
                    events
                  </span>
                </span>
              )}

              {stats && stats.demoEvents > 0 ? (
                <button
                  type="button"
                  disabled={clearDemoMutation.isPending}
                  onClick={() => clearDemoMutation.mutate()}
                  title="Remove local demo dataset and keep only real live events"
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[6px] border border-red-400/40 bg-red-500/15 px-2.5 text-[11px] font-bold text-red-200 transition hover:bg-red-500/25"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Clear Demo</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={seedMutation.isPending}
                  onClick={() => seedMutation.mutate()}
                  title="Populate local 14-day demo traffic (strictly local, never sent to external portal)"
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[6px] bg-brand-yellow px-2.5 text-[11px] font-extrabold text-text-primary transition hover:bg-brand-yellow-hover"
                >
                  <Database className="h-3.5 w-3.5" />
                  <span>
                    {seedMutation.isPending ? 'Seeding...' : 'Load Demo Data'}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={invalidateAll}
                title="Refresh all reports"
                className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-[6px] border border-navy-600 bg-navy-800/60 px-2.5 text-xs font-semibold text-white transition hover:bg-navy-700"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Refresh</span>
              </button>

              <div className="hidden h-5 w-px bg-white/15 sm:block" />

              <span className="hidden text-xs text-text-on-navy lg:inline">
                {admin?.email}
              </span>

              <button
                type="button"
                onClick={logout}
                title="Sign out"
                className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-[6px] border border-navy-600 bg-navy-800/60 px-2.5 text-xs font-semibold text-white transition hover:bg-navy-700"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Sub-Bar: Global Period & Context Filters */}
        <div className="border-t border-white/10 bg-navy-800 text-white">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-3 py-2 sm:px-5">
            {/* Date Range Pills */}
            <div className="flex items-center gap-1 rounded-[7px] bg-navy-950/65 p-1">
              {RANGE_OPTIONS.map((opt) => {
                const active = filter.range === opt.id
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => filter.setRange(opt.id)}
                    className={[
                      'h-7 cursor-pointer rounded-[5px] px-2.5 text-[11px] font-bold transition',
                      active
                        ? 'bg-brand-yellow text-text-primary shadow-2xs'
                        : 'text-text-on-navy hover:bg-white/10 hover:text-white',
                    ].join(' ')}
                  >
                    {opt.label}
                  </button>
                )
              })}
            </div>

            {/* Context Dimension Filters (`device_type`, `os`, `browser`, `source`, `build_number`, `internal`) */}
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <select
                aria-label="Filter by source"
                value={filter.source}
                onChange={(e) =>
                  filter.setFilterField(
                    'source',
                    e.target.value as 'all' | 'client' | 'server'
                  )
                }
                className="h-7 rounded-[6px] border border-navy-600 bg-navy-900 px-2 text-[11px] font-semibold text-white focus:border-brand-yellow focus:outline-none"
              >
                <option value="all">Source: All</option>
                <option value="client">Client only</option>
                <option value="server">Server only</option>
              </select>

              <select
                aria-label="Filter by device type"
                value={filter.deviceType}
                onChange={(e) =>
                  filter.setFilterField('deviceType', e.target.value)
                }
                className="h-7 rounded-[6px] border border-navy-600 bg-navy-900 px-2 text-[11px] font-semibold text-white focus:border-brand-yellow focus:outline-none"
              >
                <option value="all">Device: All</option>
                {(catalogQuery.data?.devices ?? ['desktop', 'mobile', 'tablet']).map(
                  (d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  )
                )}
              </select>

              <select
                aria-label="Filter by OS"
                value={filter.os}
                onChange={(e) => filter.setFilterField('os', e.target.value)}
                className="h-7 rounded-[6px] border border-navy-600 bg-navy-900 px-2 text-[11px] font-semibold text-white focus:border-brand-yellow focus:outline-none"
              >
                <option value="all">OS: All</option>
                {(catalogQuery.data?.oses ?? []).map((os) => (
                  <option key={os} value={os}>
                    {os}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by Browser"
                value={filter.browser}
                onChange={(e) =>
                  filter.setFilterField('browser', e.target.value)
                }
                className="hidden h-7 rounded-[6px] border border-navy-600 bg-navy-900 px-2 text-[11px] font-semibold text-white focus:border-brand-yellow focus:outline-none sm:block"
              >
                <option value="all">Browser: All</option>
                {(catalogQuery.data?.browsers ?? []).map((br) => (
                  <option key={br} value={br}>
                    {br}
                  </option>
                ))}
              </select>

              {(catalogQuery.data?.builds.length ?? 0) > 0 && (
                <select
                  aria-label="Filter by Build"
                  value={filter.buildNumber}
                  onChange={(e) =>
                    filter.setFilterField('buildNumber', e.target.value)
                  }
                  className="hidden h-7 rounded-[6px] border border-navy-600 bg-navy-900 px-2 text-[11px] font-semibold text-white focus:border-brand-yellow focus:outline-none md:block"
                >
                  <option value="all">Build: All</option>
                  {catalogQuery.data!.builds.map((b) => (
                    <option key={b} value={b}>
                      Build #{b}
                    </option>
                  ))}
                </select>
              )}

              <label className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[6px] border border-navy-600 bg-navy-900 px-2.5 font-semibold text-text-on-navy hover:text-white">
                <input
                  type="checkbox"
                  checked={filter.includeInternal}
                  onChange={(e) =>
                    filter.setFilterField('includeInternal', e.target.checked)
                  }
                  className="h-3.5 w-3.5 accent-brand-yellow"
                />
                <span>Internal</span>
              </label>

              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={filter.resetFilters}
                  className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-[6px] bg-white/15 px-2 font-bold text-brand-yellow hover:bg-white/25"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Mobile / Tablet Horizontal Module Strip (< 1024px) */}
        <nav
          aria-label="Analytics modules"
          className="no-scrollbar flex items-center gap-1.5 overflow-x-auto border-b border-border-subtle bg-white px-3 py-2 lg:hidden"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  [
                    'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition',
                    isActive
                      ? 'border-navy-800 bg-navy-800 text-brand-yellow'
                      : 'border-border-subtle bg-surface-soft text-text-primary hover:border-border-strong',
                  ].join(' ')
                }
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{item.shortLabel}</span>
              </NavLink>
            )
          })}
        </nav>
      </header>

      {/* Main 2-Column Workspace */}
      <div className="mx-auto grid w-full max-w-[1440px] flex-1 grid-cols-1 items-start gap-5 px-3 py-5 sm:px-5 lg:grid-cols-[244px_1fr]">
        {/* Desktop Sidebar */}
        <aside className="hidden overflow-hidden rounded-[10px] border border-border-subtle bg-white shadow-2xs lg:sticky lg:top-[122px] lg:block">
          <div className="flex h-[44px] items-center justify-between bg-navy-800 px-4">
            <span className="text-xs font-bold uppercase tracking-wider text-white">
              Reports &amp; Tools
            </span>
            <span className="rounded bg-white/15 px-1.5 py-0.5 text-[10px] font-bold text-brand-yellow">
              v1
            </span>
          </div>

          <nav className="space-y-1 p-2">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    [
                      'flex items-center gap-2.5 rounded-[8px] px-3 py-2.5 text-[13px] font-medium transition',
                      isActive
                        ? 'bg-navy-800 font-semibold text-white shadow-2xs'
                        : 'text-text-secondary hover:bg-surface-page hover:text-text-primary',
                    ].join(' ')
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon
                        className={[
                          'h-4 w-4 shrink-0',
                          isActive ? 'text-brand-yellow' : 'text-navy-800',
                        ].join(' ')}
                      />
                      <span className="truncate">{item.label}</span>
                    </>
                  )}
                </NavLink>
              )
            })}
          </nav>

          {fwd && (
            <div className="border-t border-border-divider bg-surface-soft p-3.5 text-[11px] text-text-muted">
              <div className="flex items-center justify-between font-semibold text-text-primary">
                <span>External Ingest</span>
                <span className="uppercase text-navy-800">
                  {fwd.analyticsEnv}
                </span>
              </div>
              <p className="mt-1 truncate">
                Forwarded:{' '}
                <strong className="text-text-primary">
                  {formatNum(fwd.totalForwardedEvents)}
                </strong>{' '}
                ev ·{' '}
                <strong className="text-text-primary">
                  {formatNum(fwd.totalForwardedFlows)}
                </strong>{' '}
                flows
              </p>
              {fwd.lastForwardError && (
                <p className="mt-1 truncate text-status-danger">
                  {fwd.lastForwardError}
                </p>
              )}
            </div>
          )}
        </aside>

        {/* Active Module Content */}
        <main className="min-w-0">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
