import { useQuery } from '@tanstack/react-query'
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Search,
  Sparkles,
  UserCheck,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AdminEmptyState,
  AdminErrorState,
  AdminLoadingState,
  AdminSectionCard,
} from '@/components/ui/AdminCard'
import { adminApi } from '@/services/adminApi'
import { useAdminFilterStore } from '@/store/adminFilterStore'
import {
  formatDateTime,
  formatDuration,
  formatNgn,
  formatNum,
  formatShortId,
} from '@/utils/format'

export function PlayersPage() {
  const includeInternal = useAdminFilterStore((s) => s.includeInternal)
  const [search, setSearch] = useState('')
  const [onlyAuthenticated, setOnlyAuthenticated] = useState(false)
  const [page, setPage] = useState(1)

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: [
      'admin-players',
      search,
      onlyAuthenticated,
      includeInternal,
      page,
    ],
    queryFn: () =>
      adminApi.getPlayers({
        search: search.trim() || undefined,
        onlyAuthenticated,
        includeInternal,
        page,
        limit: 25,
      }),
  })

  return (
    <div className="space-y-5">
      <AdminSectionCard
        title="Players & Visitors Directory"
        subtitle={
          data
            ? `${formatNum(data.total)} tracked players (guests & registered accounts)`
            : 'Search by analytics playerId, userId, KL-account ID, or email'
        }
      >
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-subtle" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              placeholder="Search playerId UUID, userId, KL-XXXXXXXX, or email..."
              className="h-9 w-full rounded-[8px] border border-border-strong bg-white pl-9 pr-3 text-xs text-text-primary placeholder:text-text-subtle focus:border-navy-800 focus:outline-none"
            />
          </div>

          <label className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-2 rounded-[8px] border border-border-subtle bg-surface-soft px-3.5 text-xs font-semibold text-text-primary">
            <input
              type="checkbox"
              checked={onlyAuthenticated}
              onChange={(e) => {
                setOnlyAuthenticated(e.target.checked)
                setPage(1)
              }}
              className="h-4 w-4 accent-navy-800"
            />
            <UserCheck className="h-3.5 w-3.5 text-navy-800" />
            <span>Registered accounts only</span>
          </label>
        </div>

        {isLoading ? (
          <AdminLoadingState rows={2} />
        ) : isError || !data ? (
          <AdminErrorState
            message={
              error instanceof Error ? error.message : 'Failed to load players'
            }
            onRetry={() => void refetch()}
          />
        ) : data.players.length === 0 ? (
          <AdminEmptyState
            title="No players found"
            description="Adjust your search filter or load demo traffic to explore player timelines."
          />
        ) : (
          <>
            <div className="overflow-x-auto rounded-[8px] border border-border-subtle">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border-divider bg-surface-soft text-[11px] font-bold uppercase text-text-muted">
                  <tr>
                    <th className="px-3.5 py-2.5">Player UUID</th>
                    <th className="px-3 py-2.5">Kickline Account</th>
                    <th className="px-3 py-2.5 text-right">Visits</th>
                    <th className="px-3 py-2.5 text-right">Total Time</th>
                    <th className="px-3 py-2.5 text-right">Events</th>
                    <th className="px-3 py-2.5">Balances</th>
                    <th className="px-3 py-2.5">Device &amp; A/B</th>
                    <th className="px-3 py-2.5 text-right">Last Seen</th>
                    <th className="px-3 py-2.5" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-divider">
                  {data.players.map((p) => {
                    const variantEntries = Object.entries(p.variants)
                    return (
                      <tr
                        key={p.playerId}
                        className="transition hover:bg-surface-active-tint/40"
                      >
                        <td className="px-3.5 py-2.5 font-mono font-bold text-navy-950">
                          <Link
                            to={`/players/${encodeURIComponent(p.playerId)}`}
                            className="text-navy-800 hover:underline"
                          >
                            {formatShortId(p.playerId)}
                          </Link>
                        </td>

                        <td className="px-3 py-2.5">
                          {p.userId ? (
                            <div>
                              <span className="font-bold text-text-primary">
                                {p.accountNumber ?? formatShortId(p.userId)}
                              </span>
                              {p.email && (
                                <p className="max-w-[170px] truncate text-[11px] text-text-muted">
                                  {p.email}
                                </p>
                              )}
                            </div>
                          ) : (
                            <span className="rounded bg-surface-subtle px-2 py-0.5 text-[10px] font-semibold text-text-muted">
                              Guest
                            </span>
                          )}
                        </td>

                        <td className="px-3 py-2.5 text-right font-bold text-text-primary">
                          {formatNum(p.sessionsCount)}
                        </td>

                        <td className="px-3 py-2.5 text-right text-text-secondary">
                          {formatDuration(p.totalDurationSec)}
                        </td>

                        <td className="px-3 py-2.5 text-right font-semibold text-text-body">
                          {formatNum(p.eventsCount)}
                        </td>

                        <td className="whitespace-nowrap px-3 py-2.5">
                          <span className="font-bold text-navy-950">
                            {formatNgn(p.balanceNgn)}
                          </span>
                          {p.freeSpins > 0 && (
                            <span className="ml-1.5 inline-flex items-center gap-0.5 rounded-full bg-navy-800 px-2 py-0.5 text-[10px] font-bold text-brand-yellow">
                              <Sparkles className="h-2.5 w-2.5" />
                              {p.freeSpins} FS
                            </span>
                          )}
                        </td>

                        <td className="px-3 py-2.5 text-[11px] text-text-muted">
                          <span>
                            {p.deviceType} · {p.os} · {p.browser}
                          </span>
                          {variantEntries.length > 0 && (
                            <div className="mt-0.5 flex flex-wrap gap-1">
                              {variantEntries.map(([k, v]) => (
                                <span
                                  key={k}
                                  className="rounded bg-brand-yellow/25 px-1.5 py-0.2 text-[10px] font-bold text-navy-950"
                                >
                                  {k}={v}
                                </span>
                              ))}
                            </div>
                          )}
                        </td>

                        <td className="whitespace-nowrap px-3 py-2.5 text-right text-[11px] text-text-muted">
                          {formatDateTime(p.lastSeenAt)}
                        </td>

                        <td className="px-3 py-2.5 text-right">
                          <Link
                            to={`/players/${encodeURIComponent(p.playerId)}`}
                            className="inline-flex h-7 items-center gap-1 rounded-[6px] bg-navy-800 px-2.5 text-[11px] font-bold text-white transition hover:bg-navy-950"
                          >
                            <span>Inspect</span>
                            <ArrowRight className="h-3 w-3" />
                          </Link>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            <div className="mt-3 flex items-center justify-between text-xs text-text-muted">
              <span>
                Page <strong>{data.page}</strong> of{' '}
                <strong>{data.totalPages}</strong>
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-[6px] border border-border-subtle bg-white px-2.5 font-semibold text-text-primary hover:bg-surface-soft disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  <span>Prev</span>
                </button>
                <button
                  type="button"
                  disabled={page >= data.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-[6px] border border-border-subtle bg-white px-2.5 font-semibold text-text-primary hover:bg-surface-soft disabled:opacity-40"
                >
                  <span>Next</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </>
        )}
      </AdminSectionCard>
    </div>
  )
}
