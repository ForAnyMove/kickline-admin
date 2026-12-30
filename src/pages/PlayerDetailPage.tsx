import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  ChevronDown,
  Clock,
  ShieldAlert,
  Sparkles,
  UserRound,
} from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  AdminEmptyState,
  AdminErrorState,
  AdminLoadingState,
  AdminSectionCard,
} from '@/components/ui/AdminCard'
import { adminApi } from '@/services/adminApi'
import {
  formatDateTime,
  formatDuration,
  formatNgn,
  formatNum,
} from '@/utils/format'

export function PlayerDetailPage() {
  const { playerId = '' } = useParams<{ playerId: string }>()
  const queryClient = useQueryClient()
  const [openSessionId, setOpenSessionId] = useState<string | null>(null)
  const [confirmForget, setConfirmForget] = useState(false)

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['admin-player-detail', playerId],
    queryFn: () => adminApi.getPlayerDetail(playerId),
    enabled: Boolean(playerId),
  })

  const forgetMutation = useMutation({
    mutationFn: () => adminApi.forgetPlayer(playerId),
    onSuccess: () => {
      setConfirmForget(false)
      void queryClient.invalidateQueries({
        queryKey: ['admin-player-detail', playerId],
      })
      void queryClient.invalidateQueries({ queryKey: ['admin-players'] })
    },
  })

  if (isLoading) return <AdminLoadingState rows={2} />
  if (isError || !data) {
    return (
      <AdminErrorState
        message={
          error instanceof Error ? error.message : 'Player profile not found'
        }
        onRetry={() => void refetch()}
      />
    )
  }

  const activeOpenSession = openSessionId ?? data.sessions[0]?.sessionId ?? null

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-2">
        <Link
          to="/players"
          className="inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-border-subtle bg-white px-3.5 text-xs font-semibold text-text-primary shadow-2xs transition hover:bg-surface-muted"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Players</span>
        </Link>

        {data.userId && (
          <button
            type="button"
            onClick={() => setConfirmForget(true)}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-[8px] border border-red-500/30 bg-white px-3.5 text-xs font-bold text-status-danger transition hover:bg-red-500/10"
          >
            <ShieldAlert className="h-4 w-4" />
            <span>Forget / Anonymize userId</span>
          </button>
        )}
      </div>

      {/* Top Kickline Navy Player Summary Banner */}
      <div className="overflow-hidden rounded-[12px] border border-navy-600 bg-gradient-to-r from-navy-950 via-navy-850 to-navy-950 p-5 text-white shadow-md">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="flex items-start gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-yellow text-navy-950">
              <UserRound className="h-6 w-6" />
            </div>
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-extrabold text-white">
                  {data.profile?.accountNumber ??
                    (data.userId ? `User ${data.userId}` : 'Guest Player')}
                </h1>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
                    data.userId
                      ? 'bg-status-success text-white'
                      : 'bg-white/15 text-brand-yellow'
                  }`}
                >
                  {data.userId ? 'Authenticated' : 'Anonymous Guest'}
                </span>
              </div>

              <p className="break-all font-mono text-xs text-brand-indigo">
                playerId: {data.playerId}
              </p>
              {data.userId && (
                <p className="break-all font-mono text-xs text-text-on-navy">
                  userId: {data.userId}
                  {data.profile?.email ? ` · ${data.profile.email}` : ''}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 rounded-[10px] border border-white/10 bg-navy-950/75 px-4 py-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-text-on-navy">
                Visits / Events
              </p>
              <p className="text-base font-extrabold text-white">
                {formatNum(data.totalSessions)} visits ·{' '}
                {formatNum(data.totalEvents)} ev
              </p>
            </div>

            {data.profile && (
              <>
                <div className="border-l border-white/15 pl-4">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-text-on-navy">
                    Wallet Balance
                  </p>
                  <p className="text-base font-extrabold text-brand-yellow">
                    {formatNgn(data.profile.balance)}
                  </p>
                </div>

                <div className="border-l border-white/15 pl-4">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-brand-cyan">
                    Free Spins
                  </p>
                  <p className="inline-flex items-center gap-1 text-base font-extrabold text-brand-cyan">
                    <Sparkles className="h-4 w-4" />
                    <span>{formatNum(data.profile.freeSpins)}</span>
                  </p>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Context & A/B Variant Chips */}
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3 text-[11px] text-text-on-navy">
          <span>First seen: {formatDateTime(data.firstSeenAt)}</span>
          <span>•</span>
          <span>Last active: {formatDateTime(data.lastSeenAt)}</span>
          {Object.entries(data.context).map(([k, v]) => (
            <span
              key={k}
              className="rounded bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-white"
            >
              {k}: {v}
            </span>
          ))}
          {Object.entries(data.variants).map(([k, v]) => (
            <span
              key={k}
              className="rounded bg-brand-yellow px-2 py-0.5 text-[10px] font-extrabold text-navy-950"
            >
              A/B {k}={v}
            </span>
          ))}
        </div>
      </div>

      {/* Visits Timeline + Balance Flows */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <AdminSectionCard
            title={`Visits & In-Session Event Timeline (${data.sessions.length})`}
            subtitle="Expand any visit to inspect exact ordered user actions and props"
          >
            {data.sessions.length === 0 ? (
              <AdminEmptyState
                title="No client sessions recorded"
                description="Client visits appear here grouped by sessionId."
              />
            ) : (
              <div className="space-y-2.5">
                {data.sessions.map((sess) => {
                  const isOpen = activeOpenSession === sess.sessionId
                  return (
                    <div
                      key={sess.sessionId}
                      className="overflow-hidden rounded-[8px] border border-border-subtle"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setOpenSessionId(isOpen ? '' : sess.sessionId)
                        }
                        className="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 bg-surface-soft px-4 py-3 text-left transition hover:bg-surface-hover"
                      >
                        <div className="flex items-center gap-2.5">
                          <code className="rounded bg-navy-800 px-2 py-0.5 text-xs font-bold text-brand-yellow">
                            {sess.sessionId}
                          </code>
                          <span className="text-xs font-semibold text-text-primary">
                            {formatDateTime(sess.startedAt)}
                          </span>
                        </div>

                        <div className="flex items-center gap-3 text-xs">
                          <span className="inline-flex items-center gap-1 font-semibold text-navy-800">
                            <Clock className="h-3.5 w-3.5" />
                            {formatDuration(sess.durationSec)}
                          </span>
                          <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-text-primary shadow-2xs">
                            {sess.eventsCount} events
                          </span>
                          <ChevronDown
                            className={`h-4 w-4 text-text-muted transition-transform ${
                              isOpen ? 'rotate-180' : ''
                            }`}
                          />
                        </div>
                      </button>

                      {isOpen && (
                        <div className="divide-y divide-border-divider bg-white px-4 py-2">
                          {sess.events.map((ev) => {
                            const cleanProps = Object.fromEntries(
                              Object.entries(ev.props ?? {}).filter(
                                ([k]) => k !== '_demo'
                              )
                            )
                            return (
                              <div
                                key={ev.id}
                                className="flex flex-col justify-between gap-1.5 py-2.5 text-xs sm:flex-row sm:items-start"
                              >
                                <div className="min-w-0 space-y-0.5">
                                  <div className="flex flex-wrap items-center gap-2">
                                    {ev.seq !== undefined && (
                                      <span className="font-mono text-[10px] font-bold text-text-subtle">
                                        #{ev.seq}
                                      </span>
                                    )}
                                    <code className="font-bold text-navy-950">
                                      {ev.name}
                                    </code>
                                    <span
                                      className={`rounded px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                                        ev.source === 'server'
                                          ? 'bg-navy-800 text-brand-yellow'
                                          : 'bg-surface-subtle text-navy-800'
                                      }`}
                                    >
                                      {ev.source}
                                    </span>
                                  </div>

                                  {Object.keys(cleanProps).length > 0 && (
                                    <pre className="overflow-x-auto font-mono text-[11px] text-text-body">
                                      {JSON.stringify(cleanProps)}
                                    </pre>
                                  )}
                                </div>

                                <span className="shrink-0 font-mono text-[11px] text-text-muted">
                                  {new Date(ev.occurredAt).toLocaleTimeString()}
                                </span>
                              </div>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </AdminSectionCard>
        </div>

        {/* Player Balance Flows Ledger */}
        <AdminSectionCard
          title="Balance Flows History"
          subtitle="All NGN & Free Spins changes for this player"
          noPadding
        >
          {data.flows.length === 0 ? (
            <AdminEmptyState
              title="No balance flows"
              description="No internal balance changes recorded for this player."
            />
          ) : (
            <div className="max-h-[540px] divide-y divide-border-divider overflow-auto">
              {data.flows.map((fl) => (
                <div
                  key={fl.id}
                  className="flex items-center justify-between gap-2 px-4 py-3 text-xs"
                >
                  <div>
                    <p className="font-mono font-bold text-text-primary">
                      {fl.reason}
                    </p>
                    <p className="text-[11px] text-text-muted">
                      {fl.itemId} · {formatDateTime(fl.occurredAt)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p
                      className={`font-extrabold ${
                        fl.delta > 0
                          ? 'text-status-success'
                          : 'text-status-live'
                      }`}
                    >
                      {fl.delta > 0 ? `+${formatNum(fl.delta)}` : formatNum(fl.delta)}
                    </p>
                    <p className="text-[11px] text-text-muted">
                      After: {formatNum(fl.balanceAfter)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </AdminSectionCard>
      </div>

      {/* Confirm GDPR Forget Modal */}
      {confirmForget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          onClick={() => setConfirmForget(false)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-border-subtle bg-white p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-extrabold text-text-primary">
              Anonymize Player Account (/ext/v1/forget)?
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-text-body">
              This erases <code>userId</code> from all historical events of{' '}
              <code className="font-bold">{data.playerId}</code> locally and
              forwards <code>POST /ext/v1/forget</code> to the analytics portal,
              then rotates the account to a brand-new random{' '}
              <code>playerId</code>. Historical aggregate counts remain intact.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmForget(false)}
                className="h-9 cursor-pointer rounded-[8px] border border-border-subtle px-3.5 text-xs font-semibold text-text-secondary hover:bg-surface-muted"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={forgetMutation.isPending}
                onClick={() => forgetMutation.mutate()}
                className="h-9 cursor-pointer rounded-[8px] bg-status-danger px-4 text-xs font-bold text-white transition hover:opacity-90 disabled:opacity-50"
              >
                {forgetMutation.isPending
                  ? 'Processing...'
                  : 'Confirm Forget User'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
