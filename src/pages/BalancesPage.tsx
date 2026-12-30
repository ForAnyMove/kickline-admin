import { useQuery } from '@tanstack/react-query'
import {
  ArrowDownLeft,
  ArrowUpRight,
  Coins,
  CreditCard,
  Sparkles,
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
import { DualBarChart, HorizontalProgressList } from '@/components/ui/Charts'
import { adminApi } from '@/services/adminApi'
import { useAdminFilterStore } from '@/store/adminFilterStore'
import {
  formatDateTime,
  formatNgn,
  formatNum,
  formatShortId,
} from '@/utils/format'

function formatItemAmount(itemId: string, val: number): string {
  if (itemId === 'balance_ngn') return formatNgn(val)
  if (itemId === 'free_spins') return `${formatNum(val)} FS`
  return formatNum(val)
}

export function BalancesPage() {
  const filter = useAdminFilterStore()
  const [itemId, setItemId] = useState<string>('balance_ngn')

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['admin-balances', filter, itemId],
    queryFn: () => adminApi.getBalances(filter, itemId),
  })

  if (isLoading) return <AdminLoadingState rows={3} />
  if (isError || !data) {
    return (
      <AdminErrorState
        message={
          error instanceof Error ? error.message : 'Failed to load balances'
        }
        onRetry={() => void refetch()}
      />
    )
  }

  const fmt = (v: number) => formatItemAmount(data.itemId, v)

  return (
    <div className="space-y-5">
      {/* Currency / Balance Item Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-border-subtle bg-white p-3.5 shadow-2xs">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy-800 text-brand-yellow">
            <Coins className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-sm font-extrabold text-text-primary sm:text-base">
              Internal Balances (/ext/v1/flows) &amp; Payment Demand
            </h1>
            <p className="text-xs text-text-muted">
              Tracks inflows, outflows, player supply, and payment gateway
              attempts
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 rounded-[8px] bg-navy-950 p-1">
          {data.availableItems.map((id) => {
            const label =
              id === 'balance_ngn'
                ? 'NGN Balance (₦)'
                : id === 'free_spins'
                  ? 'Free Spins (Wheel)'
                  : id
            return (
              <button
                key={id}
                type="button"
                onClick={() => setItemId(id)}
                className={[
                  'h-8 cursor-pointer rounded-[6px] px-3 text-xs font-bold transition',
                  itemId === id
                    ? 'bg-brand-yellow text-text-primary'
                    : 'text-text-on-navy hover:text-white',
                ].join(' ')}
              >
                {label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Balance KPIs */}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <KpiStatCard
          label="Total Credited (Inflow)"
          value={fmt(data.summary.totalInflow)}
          accent="green"
          icon={<ArrowDownLeft className="h-4 w-4" />}
          sublabel="Issued into player accounts in period"
        />
        <KpiStatCard
          label="Total Spent (Outflow)"
          value={fmt(data.summary.totalOutflow)}
          accent="red"
          icon={<ArrowUpRight className="h-4 w-4" />}
          sublabel="Deducted via stakes / redemptions"
        />
        <KpiStatCard
          label="Current Player Supply"
          value={fmt(data.summary.totalSupply)}
          accent="navy"
          icon={<Sparkles className="h-4 w-4" />}
          sublabel={`Avg ${fmt(data.summary.avgBalancePerHolder)} per player`}
        />
        <KpiStatCard
          label="Active Holders"
          value={formatNum(data.summary.activeHolders)}
          accent="yellow"
          icon={<Users className="h-4 w-4" />}
          sublabel={`Out of ${formatNum(data.summary.trackedHolders)} tracked`}
        />
      </div>

      {/* Daily Inflow vs Outflow Chart */}
      <AdminSectionCard
        title={`Inflow vs Outflow Timeline (${data.itemId})`}
        subtitle="Daily credits vs debits across selected range"
      >
        <DualBarChart
          data={data.timeline}
          primaryKey="inflow"
          primaryLabel="Credited (Inflow)"
          primaryColor="#16a34a"
          secondaryKey="outflow"
          secondaryLabel="Spent (Outflow)"
          secondaryColor="#27318F"
          stacked={false}
          valueFormatter={fmt}
        />
      </AdminSectionCard>

      {/* Sources & Sinks */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <AdminSectionCard
          title="Where Balance Comes From (Inflow Sources)"
          subtitle="Grouped by flow.reason"
        >
          <HorizontalProgressList
            barColor="bg-status-success"
            items={data.inflowSources.map((s) => {
              const max = data.inflowSources[0]?.amount || 1
              return {
                key: s.reason,
                label: s.reason,
                badge: `${s.txCount} tx · ${s.uniquePlayers} players`,
                valueLabel: `+${fmt(s.amount)}`,
                pct: (s.amount / max) * 100,
              }
            })}
          />
        </AdminSectionCard>

        <AdminSectionCard
          title="Where Balance Goes (Outflow Sinks)"
          subtitle="Grouped by flow.reason"
        >
          <HorizontalProgressList
            barColor="bg-navy-800"
            items={data.outflowSinks.map((s) => {
              const max = data.outflowSinks[0]?.amount || 1
              return {
                key: s.reason,
                label: s.reason,
                badge: `${s.txCount} tx · ${s.uniquePlayers} players`,
                valueLabel: `-${fmt(s.amount)}`,
                pct: (s.amount / max) * 100,
              }
            })}
          />
        </AdminSectionCard>
      </div>

      {/* Payments & Test-Mode Deposit Demand */}
      <AdminSectionCard
        title="Payments & Deposit Gateway Demand"
        subtitle="Real-money IAP (intent.iap) remains $0 in Test Mode; tracks player deposit & withdrawal intent"
        rightSlot={<CreditCard className="h-4 w-4 text-brand-yellow" />}
      >
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-[8px] border border-border-divider bg-surface-soft p-3.5">
              <span className="text-[11px] font-semibold uppercase text-text-muted">
                Confirmed IAP Revenue
              </span>
              <p className="mt-1 text-lg font-extrabold text-navy-950">
                ${(data.payments.realIapUsdCents / 100).toFixed(2)}
              </p>
              <p className="mt-0.5 text-[11px] text-text-muted">
                {data.payments.realIapCount} confirmed `intent.iap`
              </p>
            </div>

            <div className="rounded-[8px] border border-border-divider bg-surface-soft p-3.5">
              <span className="text-[11px] font-semibold uppercase text-text-muted">
                Deposit Attempts
              </span>
              <p className="mt-1 text-lg font-extrabold text-status-success">
                {formatNum(data.payments.depositAttemptCount)}
              </p>
              <p className="mt-0.5 text-[11px] text-text-muted">
                {formatNum(data.payments.depositUniquePlayers)} unique players
              </p>
            </div>

            <div className="rounded-[8px] border border-border-divider bg-surface-soft p-3.5">
              <span className="text-[11px] font-semibold uppercase text-text-muted">
                Requested Deposit Volume
              </span>
              <p className="mt-1 text-lg font-extrabold text-navy-950">
                {formatNgn(data.payments.depositRequestedVolumeNgn)}
              </p>
              <p className="mt-0.5 text-[11px] text-text-muted">
                Test-mode intent volume
              </p>
            </div>

            <div className="rounded-[8px] border border-border-divider bg-surface-soft p-3.5">
              <span className="text-[11px] font-semibold uppercase text-text-muted">
                Withdrawal Attempts
              </span>
              <p className="mt-1 text-lg font-extrabold text-text-primary">
                {formatNum(data.payments.withdrawAttemptCount)}
              </p>
              <p className="mt-0.5 text-[11px] text-text-muted">
                {formatNgn(data.payments.withdrawRequestedVolumeNgn)} requested
              </p>
            </div>
          </div>

          <div>
            <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-text-muted">
              Preferred Deposit Providers (Nigeria)
            </h3>
            <HorizontalProgressList
              barColor="bg-brand-yellow"
              items={data.payments.byProvider.map((p) => {
                const max = data.payments.byProvider[0]?.volumeNgn || 1
                return {
                  key: p.provider,
                  label: p.provider,
                  badge: `${p.attempts} attempts`,
                  valueLabel: formatNgn(p.volumeNgn),
                  pct: (p.volumeNgn / max) * 100,
                }
              })}
            />
          </div>
        </div>
      </AdminSectionCard>

      {/* Top Holders & Recent Flows Ledger */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <AdminSectionCard
          title={`Top Player Balances (${data.itemId})`}
          subtitle="Determined by largest monotonic flow.id per player"
          noPadding
        >
          {data.topHolders.length === 0 ? (
            <AdminEmptyState
              title="No balance records yet"
              description="Registrations, bets, and wheel claims populate balance flows."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border-divider bg-surface-soft text-[11px] font-bold uppercase text-text-muted">
                  <tr>
                    <th className="px-4 py-2.5">Player UUID</th>
                    <th className="px-3 py-2.5 text-right">Balance</th>
                    <th className="px-4 py-2.5 text-right">Last Change</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-divider">
                  {data.topHolders.map((h) => (
                    <tr key={h.playerId} className="hover:bg-surface-soft">
                      <td className="px-4 py-2.5 font-mono">
                        <Link
                          to={`/players/${encodeURIComponent(h.playerId)}`}
                          className="font-bold text-navy-800 hover:underline"
                        >
                          {formatShortId(h.playerId)}
                        </Link>
                      </td>
                      <td className="px-3 py-2.5 text-right font-extrabold text-navy-950">
                        {fmt(h.balance)}
                      </td>
                      <td className="px-4 py-2.5 text-right text-[11px] text-text-muted">
                        {formatDateTime(h.lastUpdatedAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </AdminSectionCard>

        <AdminSectionCard
          title="Recent Flow Journal"
          subtitle="Latest 40 balance movements"
          noPadding
        >
          {data.recentFlows.length === 0 ? (
            <AdminEmptyState
              title="No flow movements in range"
              description="Balance mutations appear here in real time."
            />
          ) : (
            <div className="max-h-[380px] overflow-auto">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 border-b border-border-divider bg-surface-soft text-[11px] font-bold uppercase text-text-muted">
                  <tr>
                    <th className="px-3 py-2.5">Time</th>
                    <th className="px-3 py-2.5">Player</th>
                    <th className="px-3 py-2.5">Reason</th>
                    <th className="px-3 py-2.5 text-right">Delta</th>
                    <th className="px-3 py-2.5 text-right">After</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-divider">
                  {data.recentFlows.map((fl) => (
                    <tr key={fl.id} className="hover:bg-surface-soft">
                      <td className="whitespace-nowrap px-3 py-2 text-[11px] text-text-muted">
                        {formatDateTime(fl.occurredAt)}
                      </td>
                      <td className="px-3 py-2 font-mono text-[11px]">
                        <Link
                          to={`/players/${encodeURIComponent(fl.playerId)}`}
                          className="font-bold text-navy-800 hover:underline"
                        >
                          {formatShortId(fl.playerId)}
                        </Link>
                      </td>
                      <td className="px-3 py-2 font-mono text-[11px] font-semibold text-text-primary">
                        {fl.reason}
                      </td>
                      <td
                        className={`px-3 py-2 text-right font-bold ${
                          fl.delta > 0
                            ? 'text-status-success'
                            : 'text-status-live'
                        }`}
                      >
                        {fl.delta > 0 ? `+${fmt(fl.delta)}` : fmt(fl.delta)}
                      </td>
                      <td className="px-3 py-2 text-right font-semibold text-navy-950">
                        {fmt(fl.balanceAfter)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </AdminSectionCard>
      </div>
    </div>
  )
}
