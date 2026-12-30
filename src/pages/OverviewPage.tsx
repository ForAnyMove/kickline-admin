import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Activity,
  Clock,
  Database,
  Gamepad2,
  ShieldAlert,
  Sparkles,
  Ticket,
  UserPlus,
  Users,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AdminEmptyState,
  AdminErrorState,
  AdminLoadingState,
  AdminSectionCard,
  KpiStatCard,
} from '@/components/ui/AdminCard'
import {
  DualBarChart,
  HorizontalProgressList,
  MultiLineAreaChart,
} from '@/components/ui/Charts'
import { adminApi } from '@/services/adminApi'
import { useAdminFilterStore } from '@/store/adminFilterStore'
import { formatDuration, formatNgn, formatNum } from '@/utils/format'

type ChartTab = 'traffic' | 'new_returning' | 'duration' | 'product'

export function OverviewPage() {
  const filter = useAdminFilterStore()
  const queryClient = useQueryClient()
  const [chartTab, setChartTab] = useState<ChartTab>('traffic')

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['admin-overview', filter],
    queryFn: () => adminApi.getOverview(filter),
    refetchInterval: 4_000,
  })

  const seedMutation = useMutation({
    mutationFn: () => adminApi.seedDemo(),
    onSuccess: () => void queryClient.invalidateQueries(),
  })

  if (isLoading) return <AdminLoadingState rows={3} />
  if (isError || !data) {
    return (
      <AdminErrorState
        message={error instanceof Error ? error.message : 'Failed to load'}
        onRetry={() => void refetch()}
      />
    )
  }

  const { kpis, timeline, platformDb, storeStats } = data

  return (
    <div className="space-y-5">
      {/* Helpful Empty-Store Onboarding Callout */}
      {storeStats.totalEvents < 5 && (
        <div className="flex flex-col justify-between gap-3 rounded-[10px] border border-brand-yellow bg-navy-950 p-4 text-white shadow-sm sm:flex-row sm:items-center">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-brand-cyan/15 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-brand-cyan">
              <Sparkles className="h-3 w-3" />
              <span>Analytics Ready</span>
            </div>
            <h2 className="text-sm font-extrabold sm:text-base">
              Waiting for visitor traffic — or load a 14-day demo dataset
            </h2>
            <p className="max-w-2xl text-xs text-text-on-navy">
              Every click on the Kickline website streams here automatically. To
              preview cohorts, funnels, A/B tests, and balance charts right now,
              load the local demo dataset (never forwarded to the external
              portal, removable in 1 click).
            </p>
          </div>
          <button
            type="button"
            disabled={seedMutation.isPending}
            onClick={() => seedMutation.mutate()}
            className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-2 rounded-[8px] bg-brand-yellow px-4 text-xs font-extrabold text-text-primary transition hover:bg-brand-yellow-hover"
          >
            <Database className="h-4 w-4" />
            <span>
              {seedMutation.isPending ? 'Generating...' : 'Load 14-Day Demo'}
            </span>
          </button>
        </div>
      )}

      {/* Primary KPI Grid (8 Core Cards) */}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <KpiStatCard
          label="Active Players"
          value={formatNum(kpis.totalPlayers)}
          accent="navy"
          icon={<Users className="h-4 w-4" />}
          sublabel={
            <span>
              <strong className="text-status-success">
                {formatNum(kpis.newPlayers)}
              </strong>{' '}
              new ·{' '}
              <strong className="text-navy-800">
                {formatNum(kpis.returningPlayers)}
              </strong>{' '}
              returning · DAU/MAU <strong>{kpis.stickinessPct}%</strong>
            </span>
          }
        />

        <KpiStatCard
          label="Visits & Avg Length"
          value={formatNum(kpis.totalSessions)}
          accent="yellow"
          icon={<Clock className="h-4 w-4" />}
          sublabel={
            <span>
              Avg <strong>{formatDuration(kpis.avgSessionDurationSec)}</strong>{' '}
              · Med{' '}
              <strong>{formatDuration(kpis.medianSessionDurationSec)}</strong> ·{' '}
              {kpis.avgEventsPerSession} ev/visit
            </span>
          }
        />

        <KpiStatCard
          label="Recorded Events"
          value={formatNum(kpis.totalEvents)}
          accent="cyan"
          icon={<Activity className="h-4 w-4" />}
          sublabel={
            <span>
              <strong>{formatNum(kpis.clientEvents)}</strong> client ·{' '}
              <strong>{formatNum(kpis.serverEvents)}</strong> server ·{' '}
              <span className="text-status-live">
                {formatNum(kpis.errorsCount)} err
              </span>
            </span>
          }
        />

        <KpiStatCard
          label="Auth & Accounts"
          value={formatNum(kpis.registrations)}
          accent="green"
          icon={<UserPlus className="h-4 w-4" />}
          sublabel={
            <span>
              signups · <strong>{formatNum(kpis.logins)}</strong> logins ·{' '}
              <strong>{formatNum(kpis.logouts)}</strong> logouts (DB:{' '}
              {formatNum(platformDb.registeredAccounts)})
            </span>
          }
        />

        <KpiStatCard
          label="Sportsbook Bets"
          value={formatNum(kpis.betsPlaced)}
          accent="navy"
          icon={<Ticket className="h-4 w-4" />}
          sublabel={
            <span>
              Staked: <strong>{formatNgn(kpis.betVolumeNgn)}</strong> (All-time
              DB: {formatNum(platformDb.totalDbBets)} tickets)
            </span>
          }
        />

        <KpiStatCard
          label="Lucky Wheel Spins"
          value={formatNum(kpis.wheelSpins)}
          accent="yellow"
          icon={<Sparkles className="h-4 w-4" />}
          sublabel={
            <span>
              Credited:{' '}
              <strong className="text-navy-800">
                {formatNum(kpis.freeSpinsAwarded)} Free Spins
              </strong>
            </span>
          }
        />

        <KpiStatCard
          label="Game Open Attempts"
          value={formatNum(kpis.gameOpenAttempts)}
          accent="navy"
          icon={<Gamepad2 className="h-4 w-4" />}
          sublabel="Clicks on Casino & Crash game tiles"
        />

        <KpiStatCard
          label="Test-Mode / Deposit Tries"
          value={formatNum(kpis.testModeBlocks)}
          accent="red"
          icon={<ShieldAlert className="h-4 w-4" />}
          sublabel={
            <span>
              <strong>{formatNum(kpis.depositAttempts)}</strong> deposit ·{' '}
              <strong>{formatNum(kpis.withdrawAttempts)}</strong> withdraw tries
            </span>
          }
        />
      </div>

      {/* Main Interactive Time-Series Chart */}
      <AdminSectionCard
        title="Traffic, Visits & Product Activity Timeline"
        subtitle={
          data.isHourly
            ? 'Hourly breakdown over the last 24 hours'
            : 'Daily breakdown across selected period'
        }
        rightSlot={
          <div className="flex flex-wrap items-center gap-1 rounded-[6px] bg-navy-950/60 p-0.5">
            {(
              [
                { id: 'traffic', label: 'Visits & Players' },
                { id: 'new_returning', label: 'New vs Returning' },
                { id: 'duration', label: 'Visit Length' },
                { id: 'product', label: 'Bets & Spins' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setChartTab(t.id)}
                className={[
                  'h-7 cursor-pointer rounded-[5px] px-2.5 text-[11px] font-bold transition',
                  chartTab === t.id
                    ? 'bg-brand-yellow text-text-primary'
                    : 'text-text-on-navy hover:text-white',
                ].join(' ')}
              >
                {t.label}
              </button>
            ))}
          </div>
        }
      >
        {chartTab === 'traffic' && (
          <MultiLineAreaChart
            data={timeline}
            series={[
              {
                key: 'visits',
                label: 'Visits (Sessions)',
                color: '#27318F',
                fillArea: true,
              },
              {
                key: 'activePlayers',
                label: 'Active Players',
                color: '#eab915',
              },
            ]}
          />
        )}

        {chartTab === 'new_returning' && (
          <DualBarChart
            data={timeline}
            primaryKey="returningPlayers"
            primaryLabel="Returning Players"
            primaryColor="#27318F"
            secondaryKey="newPlayers"
            secondaryLabel="New Players"
            secondaryColor="#FFC93C"
            stacked
          />
        )}

        {chartTab === 'duration' && (
          <MultiLineAreaChart
            data={timeline}
            valueFormatter={(v) => formatDuration(v)}
            series={[
              {
                key: 'avgDurationSec',
                label: 'Avg Visit Duration',
                color: '#16a34a',
                fillArea: true,
              },
            ]}
          />
        )}

        {chartTab === 'product' && (
          <DualBarChart
            data={timeline}
            primaryKey="betsPlaced"
            primaryLabel="Bets Placed"
            primaryColor="#27318F"
            secondaryKey="wheelSpins"
            secondaryLabel="Lucky Wheel Spins"
            secondaryColor="#16a34a"
            stacked={false}
          />
        )}
      </AdminSectionCard>

      {/* Pages & Tab Transitions */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <AdminSectionCard
          title="Most Visited Pages & Avg Time Spent"
          subtitle="Tracked via page.view across routes"
          noPadding
        >
          {data.topPages.length === 0 ? (
            <AdminEmptyState
              title="No page views recorded yet"
              description="Route transitions appear here automatically."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border-divider bg-surface-soft text-[11px] font-bold uppercase text-text-muted">
                  <tr>
                    <th className="px-4 py-2.5">Route</th>
                    <th className="px-3 py-2.5">Section</th>
                    <th className="px-3 py-2.5 text-right">Views</th>
                    <th className="px-3 py-2.5 text-right">Players</th>
                    <th className="px-4 py-2.5 text-right">Avg Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-divider">
                  {data.topPages.map((pg) => (
                    <tr key={pg.page} className="hover:bg-surface-soft">
                      <td className="px-4 py-2.5 font-mono font-bold text-navy-950">
                        {pg.page}
                      </td>
                      <td className="px-3 py-2.5">
                        <span className="rounded bg-surface-subtle px-2 py-0.5 text-[10px] font-semibold uppercase text-navy-800">
                          {pg.group}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-right font-bold text-text-primary">
                        {formatNum(pg.views)}
                      </td>
                      <td className="px-3 py-2.5 text-right text-text-secondary">
                        {formatNum(pg.uniquePlayers)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-semibold text-text-body">
                        {pg.avgDurationSec > 0
                          ? formatDuration(pg.avgDurationSec)
                          : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </AdminSectionCard>

        <AdminSectionCard
          title="Top Navigation & Sub-Tab Switches"
          subtitle="Header, bottom nav, sport filters, betslip & wallet tabs"
        >
          <HorizontalProgressList
            barColor="bg-navy-800"
            items={data.topTabs.map((t) => {
              const max = data.topTabs[0]?.count || 1
              return {
                key: `${t.category}-${t.label}`,
                label: t.label,
                badge: t.category,
                valueLabel: `${formatNum(t.count)} clicks`,
                pct: (t.count / max) * 100,
              }
            })}
          />
        </AdminSectionCard>
      </div>

      {/* Attempts to Open: Casino Games & Test-Mode Gated Features */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <AdminSectionCard
          title="Game Launch Attempts (Casino & Crash)"
          subtitle="Shows guest auth-wall hits vs authenticated preview opens"
          noPadding
        >
          {data.openAttempts.games.length === 0 ? (
            <AdminEmptyState
              title="No game click attempts yet"
              description="Clicks on game cards in Casino / Home lobby appear here."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border-divider bg-surface-soft text-[11px] font-bold uppercase text-text-muted">
                  <tr>
                    <th className="px-4 py-2.5">Game</th>
                    <th className="px-3 py-2.5">Studio</th>
                    <th className="px-3 py-2.5 text-right">Total Tries</th>
                    <th className="px-3 py-2.5 text-right">Auth Wall</th>
                    <th className="px-4 py-2.5 text-right">Preview</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-divider">
                  {data.openAttempts.games.map((g) => (
                    <tr key={g.gameId} className="hover:bg-surface-soft">
                      <td className="px-4 py-2.5 font-bold text-text-primary">
                        {g.title}
                      </td>
                      <td className="px-3 py-2.5 text-text-muted">
                        {g.provider}
                      </td>
                      <td className="px-3 py-2.5 text-right font-extrabold text-navy-950">
                        {formatNum(g.attempts)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-semibold text-amber-700">
                        {formatNum(g.authRequired)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-semibold text-status-success">
                        {formatNum(g.previewOpened)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </AdminSectionCard>

        <AdminSectionCard
          title="Blocked / Test-Mode Feature Attempts"
          subtitle="User demand for deposits, withdrawals, KYC, promo codes & 2FA"
        >
          <HorizontalProgressList
            barColor="bg-brand-yellow"
            items={data.openAttempts.blockedFeatures.map((bf) => {
              const max = data.openAttempts.blockedFeatures[0]?.count || 1
              return {
                key: bf.feature,
                label: bf.feature,
                badge: `${bf.uniquePlayers} players`,
                valueLabel: `${formatNum(bf.count)} tries`,
                pct: (bf.count / max) * 100,
              }
            })}
          />
        </AdminSectionCard>
      </div>

      {/* Top Events + Device/OS/Browser Context */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <AdminSectionCard
            title="Top Events Ranking"
            subtitle="Most frequent client & server events in selected period"
            rightSlot={
              <Link
                to="/events"
                className="text-xs font-bold text-brand-yellow hover:underline"
              >
                Inspect live stream →
              </Link>
            }
            noPadding
          >
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border-divider bg-surface-soft text-[11px] font-bold uppercase text-text-muted">
                  <tr>
                    <th className="px-4 py-2.5">Event Name</th>
                    <th className="px-3 py-2.5">Source</th>
                    <th className="px-3 py-2.5 text-right">Count</th>
                    <th className="px-3 py-2.5 text-right">Players</th>
                    <th className="px-4 py-2.5 text-right">Share</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-divider">
                  {data.topEvents.map((ev) => (
                    <tr key={ev.name} className="hover:bg-surface-soft">
                      <td className="px-4 py-2.5 font-mono font-bold text-navy-950">
                        {ev.name}
                      </td>
                      <td className="px-3 py-2.5">
                        <span
                          className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                            ev.source === 'server'
                              ? 'bg-navy-800 text-brand-yellow'
                              : 'bg-surface-subtle text-navy-800'
                          }`}
                        >
                          {ev.source}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-right font-bold text-text-primary">
                        {formatNum(ev.count)}
                      </td>
                      <td className="px-3 py-2.5 text-right text-text-secondary">
                        {formatNum(ev.uniquePlayers)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-semibold text-text-muted">
                        {ev.sharePct}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </AdminSectionCard>
        </div>

        <AdminSectionCard
          title="Audience Context"
          subtitle="Unique players by Device, OS & Browser"
        >
          <div className="space-y-5">
            <div>
              <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-text-muted">
                Device Type
              </h3>
              <HorizontalProgressList
                barColor="bg-navy-800"
                items={data.distributions.devices.map((d) => ({
                  key: d.label,
                  label: d.label,
                  valueLabel: `${d.players} (${d.sharePct}%)`,
                  pct: d.sharePct,
                }))}
              />
            </div>

            <div className="border-t border-border-divider pt-4">
              <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-text-muted">
                Operating System
              </h3>
              <HorizontalProgressList
                barColor="bg-status-success"
                items={data.distributions.os.map((d) => ({
                  key: d.label,
                  label: d.label,
                  valueLabel: `${d.players} (${d.sharePct}%)`,
                  pct: d.sharePct,
                }))}
              />
            </div>

            <div className="border-t border-border-divider pt-4">
              <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-text-muted">
                Browser
              </h3>
              <HorizontalProgressList
                barColor="bg-brand-yellow"
                items={data.distributions.browsers.map((d) => ({
                  key: d.label,
                  label: d.label,
                  valueLabel: `${d.players} (${d.sharePct}%)`,
                  pct: d.sharePct,
                }))}
              />
            </div>
          </div>
        </AdminSectionCard>
      </div>
    </div>
  )
}
