import { useQuery } from '@tanstack/react-query'
import { AlertTriangle, FlaskConical, Trophy } from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  AdminEmptyState,
  AdminErrorState,
  AdminLoadingState,
  AdminSectionCard,
} from '@/components/ui/AdminCard'
import { DualBarChart } from '@/components/ui/Charts'
import { adminApi } from '@/services/adminApi'
import { useAdminFilterStore } from '@/store/adminFilterStore'
import { formatDateTime, formatNum, formatShortId } from '@/utils/format'

export function ExperimentsErrorsPage() {
  const filter = useAdminFilterStore()

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['admin-experiments-errors', filter],
    queryFn: () => adminApi.getExperimentsAndErrors(filter),
  })

  if (isLoading) return <AdminLoadingState rows={2} />
  if (isError || !data) {
    return (
      <AdminErrorState
        message={
          error instanceof Error
            ? error.message
            : 'Failed to load A/B & errors'
        }
        onRetry={() => void refetch()}
      />
    )
  }

  return (
    <div className="space-y-5">
      {/* A/B Experiments Section */}
      <AdminSectionCard
        title="A/B Experiments & Variant Conversions"
        subtitle="Compares player cohorts by event.variants (e.g. Naija Table deep-link ?v=A vs ?v=B)"
        rightSlot={<FlaskConical className="h-4 w-4 text-brand-yellow" />}
      >
        {data.experiments.length === 0 ? (
          <AdminEmptyState
            title="No A/B variants detected in selected period"
            description="Players arriving via ?ref=naija_table&v=A|B (or any experiment tag in variants) are automatically compared here."
          />
        ) : (
          <div className="space-y-5">
            {data.experiments.map((exp) => {
              const bestRegRate = Math.max(
                ...exp.variants.map((v) => v.registrationRatePct)
              )
              return (
                <div
                  key={exp.experiment}
                  className="overflow-hidden rounded-[8px] border border-border-subtle"
                >
                  <div className="flex items-center justify-between bg-surface-soft px-4 py-2.5">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-text-muted">
                        Experiment:
                      </span>
                      <code className="rounded bg-navy-800 px-2 py-0.5 text-xs font-extrabold text-brand-yellow">
                        {exp.experiment}
                      </code>
                    </div>
                    <span className="text-xs text-text-muted">
                      {exp.variants.length} variant groups
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-y border-border-divider bg-white text-[11px] font-bold uppercase text-text-muted">
                        <tr>
                          <th className="px-4 py-2.5">Variant</th>
                          <th className="px-3 py-2.5 text-right">Players</th>
                          <th className="px-3 py-2.5 text-right">Visits</th>
                          <th className="px-3 py-2.5 text-right">Ev/Player</th>
                          <th className="px-3 py-2.5 text-right">
                            Wheel Win %
                          </th>
                          <th className="px-3 py-2.5 text-right">Signup %</th>
                          <th className="px-3 py-2.5 text-right">
                            Bet Placed %
                          </th>
                          <th className="px-4 py-2.5 text-right">
                            Deposit Try %
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border-divider">
                        {exp.variants.map((v) => {
                          const isLeader =
                            exp.variants.length > 1 &&
                            v.registrationRatePct === bestRegRate &&
                            bestRegRate > 0
                          return (
                            <tr
                              key={v.variant}
                              className={
                                isLeader
                                  ? 'bg-status-success-soft/40'
                                  : 'hover:bg-surface-soft'
                              }
                            >
                              <td className="px-4 py-3 font-bold text-navy-950">
                                <div className="inline-flex items-center gap-2">
                                  <span className="flex h-6 min-w-6 items-center justify-center rounded bg-navy-800 px-1.5 text-xs font-extrabold text-brand-yellow">
                                    {v.variant}
                                  </span>
                                  {isLeader && (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-status-success-bg px-2 py-0.5 text-[10px] font-bold text-status-success-dark">
                                      <Trophy className="h-3 w-3" />
                                      Leading Signup
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="px-3 py-3 text-right font-extrabold text-text-primary">
                                {formatNum(v.players)}
                              </td>
                              <td className="px-3 py-3 text-right text-text-secondary">
                                {formatNum(v.sessions)}
                              </td>
                              <td className="px-3 py-3 text-right text-text-secondary">
                                {v.avgEventsPerPlayer}
                              </td>
                              <td className="px-3 py-3 text-right font-semibold text-navy-800">
                                {v.wheelWinRatePct}% ({v.wheelWinPlayers})
                              </td>
                              <td className="px-3 py-3 text-right font-extrabold text-status-success">
                                {v.registrationRatePct}% ({v.registeredPlayers})
                              </td>
                              <td className="px-3 py-3 text-right font-semibold text-text-primary">
                                {v.betRatePct}% ({v.betPlayers})
                              </td>
                              <td className="px-4 py-3 text-right font-semibold text-navy-950">
                                {v.depositAttemptRatePct}% (
                                {v.depositAttemptPlayers})
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </AdminSectionCard>

      {/* Errors & Business Rejections Timeline */}
      <AdminSectionCard
        title="Client Runtime Errors & Business Validation Rejections"
        subtitle="Monitors uncaught browser errors alongside invalid codes, RG bet blocks, and auth failures"
        rightSlot={<AlertTriangle className="h-4 w-4 text-brand-yellow" />}
      >
        <DualBarChart
          data={data.errors.timeline}
          primaryKey="runtimeErrors"
          primaryLabel="Runtime JS Errors (client.error)"
          primaryColor="#ef3b4a"
          secondaryKey="businessRejections"
          secondaryLabel="Auth / Wheel / Bet Rejections"
          secondaryColor="#27318F"
          stacked
        />
      </AdminSectionCard>

      {/* Grouped Top Issues + Recent Error Occurrences */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <AdminSectionCard
          title="Grouped Issues by Frequency"
          subtitle="Deduplicated by event name and error reason"
          noPadding
        >
          {data.errors.issues.length === 0 ? (
            <AdminEmptyState
              title="Zero errors in selected range"
              description="No client crashes or rejected actions recorded."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border-divider bg-surface-soft text-[11px] font-bold uppercase text-text-muted">
                  <tr>
                    <th className="px-4 py-2.5">Type / Event</th>
                    <th className="px-3 py-2.5">Message / Reason</th>
                    <th className="px-3 py-2.5 text-right">Count</th>
                    <th className="px-4 py-2.5 text-right">Players</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-divider">
                  {data.errors.issues.map((iss, idx) => (
                    <tr key={idx} className="hover:bg-surface-soft">
                      <td className="px-4 py-2.5">
                        <span
                          className={`mr-1.5 rounded px-1.5 py-0.5 text-[9px] font-extrabold uppercase ${
                            iss.category === 'runtime'
                              ? 'bg-red-500/15 text-status-live'
                              : 'bg-amber-500/15 text-amber-800'
                          }`}
                        >
                          {iss.category}
                        </span>
                        <code className="block pt-1 font-bold text-navy-950">
                          {iss.eventName}
                        </code>
                      </td>
                      <td className="max-w-[240px] truncate px-3 py-2.5 text-text-body">
                        {iss.message}
                      </td>
                      <td className="px-3 py-2.5 text-right font-extrabold text-text-primary">
                        {formatNum(iss.count)}
                      </td>
                      <td className="px-4 py-2.5 text-right text-text-secondary">
                        {formatNum(iss.affectedPlayers)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </AdminSectionCard>

        <AdminSectionCard
          title="Recent Error & Failure Log"
          subtitle="Latest 30 error/rejection occurrences"
          noPadding
        >
          {data.errors.recent.length === 0 ? (
            <AdminEmptyState
              title="Clean log"
              description="Recent error occurrences will stream here."
            />
          ) : (
            <div className="max-h-[380px] overflow-auto">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 border-b border-border-divider bg-surface-soft text-[11px] font-bold uppercase text-text-muted">
                  <tr>
                    <th className="px-3 py-2.5">Time</th>
                    <th className="px-3 py-2.5">Event</th>
                    <th className="px-3 py-2.5">Player</th>
                    <th className="px-3 py-2.5">Detail</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-divider">
                  {data.errors.recent.map((ev) => (
                    <tr key={ev.id} className="hover:bg-surface-soft">
                      <td className="whitespace-nowrap px-3 py-2 text-[11px] text-text-muted">
                        {formatDateTime(ev.occurredAt)}
                      </td>
                      <td className="px-3 py-2 font-mono font-bold text-navy-950">
                        {ev.name}
                      </td>
                      <td className="px-3 py-2 font-mono text-[11px]">
                        <Link
                          to={`/players/${encodeURIComponent(ev.playerId)}`}
                          className="font-bold text-navy-800 hover:underline"
                        >
                          {formatShortId(ev.playerId)}
                        </Link>
                      </td>
                      <td className="max-w-[200px] truncate px-3 py-2 text-text-body">
                        {String(
                          ev.props?.message ?? ev.props?.reason ?? '—'
                        )}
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
