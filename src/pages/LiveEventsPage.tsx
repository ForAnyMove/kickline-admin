import { useQuery } from '@tanstack/react-query'
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Radio,
  Search,
} from 'lucide-react'
import { Fragment, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AdminEmptyState,
  AdminErrorState,
  AdminLoadingState,
  AdminSectionCard,
  downloadCsv,
} from '@/components/ui/AdminCard'
import { adminApi } from '@/services/adminApi'
import { useAdminFilterStore } from '@/store/adminFilterStore'
import { formatDateTime, formatNum, formatShortId } from '@/utils/format'

export function LiveEventsPage() {
  const filter = useAdminFilterStore()

  const [eventName, setEventName] = useState<string>('all')
  const [search, setSearch] = useState<string>('')
  const [sessionFilter, setSessionFilter] = useState<string>('')
  const [page, setPage] = useState<number>(1)
  const [livePoll, setLivePoll] = useState<boolean>(true)
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const catalogQuery = useQuery({
    queryKey: ['admin-catalog'],
    queryFn: () => adminApi.getCatalog(),
  })

  const eventsQuery = useQuery({
    queryKey: [
      'admin-events',
      filter,
      eventName,
      search,
      sessionFilter,
      page,
    ],
    queryFn: () =>
      adminApi.getEvents(filter, {
        eventName,
        search: search.trim() || undefined,
        sessionId: sessionFilter.trim() || undefined,
        page,
        limit: 40,
      }),
    refetchInterval: livePoll ? 4000 : false,
  })

  const data = eventsQuery.data

  const handleExport = () => {
    if (!data) return
    downloadCsv(
      `kickline-events-page-${data.page}.csv`,
      [
        'ID',
        'OccurredAt',
        'Name',
        'Source',
        'PlayerId',
        'UserId',
        'SessionId',
        'Seq',
        'Device',
        'OS',
        'Browser',
        'Props',
      ],
      data.events.map((e) => [
        e.id,
        e.occurredAt,
        e.name,
        e.source,
        e.playerId,
        e.userId ?? '',
        e.sessionId ?? '',
        e.seq ?? '',
        e.context?.device_type ?? '',
        e.context?.os ?? '',
        e.context?.browser ?? '',
        JSON.stringify(e.props ?? {}),
      ])
    )
  }

  return (
    <div className="space-y-5">
      <AdminSectionCard
        title="Live Analytics Event Stream"
        subtitle={
          data
            ? `${formatNum(data.total)} matching events in selected period`
            : 'Real-time client & server telemetry'
        }
        rightSlot={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLivePoll((v) => !v)}
              className={[
                'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[11px] font-extrabold uppercase tracking-wider transition',
                livePoll
                  ? 'bg-status-live text-white shadow-2xs'
                  : 'bg-white/15 text-text-on-navy hover:text-white',
              ].join(' ')}
            >
              <Radio
                className={`h-3.5 w-3.5 ${livePoll ? 'animate-pulse' : ''}`}
              />
              <span>{livePoll ? 'Live 4s' : 'Paused'}</span>
            </button>

            <button
              type="button"
              onClick={handleExport}
              disabled={!data || data.events.length === 0}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[6px] bg-white/15 px-3 text-xs font-semibold text-white transition hover:bg-white/25 disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" />
              <span>CSV</span>
            </button>
          </div>
        }
      >
        {/* Filter Toolbar */}
        <div className="mb-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-text-subtle" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              placeholder="Search event, prop, playerId, userId..."
              className="h-9 w-full rounded-[8px] border border-border-strong bg-white pl-8 pr-3 text-xs text-text-primary placeholder:text-text-subtle focus:border-navy-800 focus:outline-none"
            />
          </div>

          <select
            value={eventName}
            onChange={(e) => {
              setEventName(e.target.value)
              setPage(1)
            }}
            className="h-9 rounded-[8px] border border-border-strong bg-white px-3 font-mono text-xs font-semibold text-text-primary focus:border-navy-800 focus:outline-none"
          >
            <option value="all">All Event Names</option>
            {(catalogQuery.data?.eventNames ?? []).map((ev) => (
              <option key={ev.name} value={ev.name}>
                {ev.name} ({ev.count})
              </option>
            ))}
          </select>

          <input
            type="text"
            value={sessionFilter}
            onChange={(e) => {
              setSessionFilter(e.target.value)
              setPage(1)
            }}
            placeholder="Filter by sessionId (e.g. v-8d2f...)"
            className="h-9 rounded-[8px] border border-border-strong bg-white px-3 font-mono text-xs text-text-primary placeholder:font-sans placeholder:text-text-subtle focus:border-navy-800 focus:outline-none"
          />
        </div>

        {eventsQuery.isLoading ? (
          <AdminLoadingState rows={2} />
        ) : eventsQuery.isError || !data ? (
          <AdminErrorState
            message="Failed to fetch events"
            onRetry={() => void eventsQuery.refetch()}
          />
        ) : data.events.length === 0 ? (
          <AdminEmptyState
            title="No matching events"
            description="Interact with the Kickline website or adjust your active filters."
          />
        ) : (
          <>
            <div className="overflow-x-auto rounded-[8px] border border-border-subtle">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border-divider bg-surface-soft text-[11px] font-bold uppercase text-text-muted">
                  <tr>
                    <th className="px-3 py-2.5">Timestamp</th>
                    <th className="px-3 py-2.5">Event Name</th>
                    <th className="px-2.5 py-2.5">Source</th>
                    <th className="px-3 py-2.5">Player / Account</th>
                    <th className="px-3 py-2.5">Visit / Seq</th>
                    <th className="px-3 py-2.5">Context</th>
                    <th className="px-3 py-2.5">Key Props</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-divider">
                  {data.events.map((ev) => {
                    const isOpen = expandedId === ev.id
                    const propEntries = Object.entries(ev.props ?? {}).filter(
                      ([k]) => k !== '_demo'
                    )
                    return (
                      <Fragment key={ev.id}>
                        <tr
                          onClick={() =>
                            setExpandedId(isOpen ? null : ev.id)
                          }
                          className="cursor-pointer transition hover:bg-surface-active-tint/50"
                        >
                          <td className="whitespace-nowrap px-3 py-2.5 text-[11px] text-text-muted">
                            {formatDateTime(ev.occurredAt)}
                          </td>
                          <td className="px-3 py-2.5">
                            <div className="flex items-center gap-1.5">
                              <code className="font-bold text-navy-950">
                                {ev.name}
                              </code>
                              {ev.isDemo && (
                                <span className="rounded bg-brand-cyan/20 px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-navy-950">
                                  demo
                                </span>
                              )}
                              {ev.internal && (
                                <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-amber-800">
                                  internal
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-2.5 py-2.5">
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
                          <td
                            className="px-3 py-2.5 font-mono text-[11px]"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <Link
                              to={`/players/${encodeURIComponent(ev.playerId)}`}
                              className="font-bold text-navy-800 hover:underline"
                            >
                              {formatShortId(ev.playerId)}
                            </Link>
                            {ev.userId && (
                              <span className="ml-1.5 rounded bg-status-success-bg px-1.5 py-0.5 font-sans text-[10px] font-bold text-status-success-dark">
                                auth
                              </span>
                            )}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2.5 font-mono text-[11px] text-text-secondary">
                            {ev.sessionId ? formatShortId(ev.sessionId) : '—'}
                            {ev.seq !== undefined && (
                              <span className="ml-1 text-text-subtle">
                                #{ev.seq}
                              </span>
                            )}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2.5 text-[11px] text-text-muted">
                            {[
                              ev.context?.device_type,
                              ev.context?.os,
                              ev.context?.browser,
                            ]
                              .filter(Boolean)
                              .join(' · ') || '—'}
                          </td>
                          <td className="max-w-[260px] px-3 py-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="truncate font-mono text-[11px] text-text-body">
                                {propEntries.length === 0
                                  ? '{}'
                                  : propEntries
                                      .slice(0, 3)
                                      .map(
                                        ([k, v]) => `${k}=${JSON.stringify(v)}`
                                      )
                                      .join(', ')}
                              </span>
                              <ChevronDown
                                className={`h-3.5 w-3.5 shrink-0 text-text-subtle transition-transform ${
                                  isOpen ? 'rotate-180' : ''
                                }`}
                              />
                            </div>
                          </td>
                        </tr>

                        {isOpen && (
                          <tr className="bg-surface-soft">
                            <td colSpan={7} className="px-4 py-3">
                              <div className="grid grid-cols-1 gap-3 text-[11px] md:grid-cols-3">
                                <div className="space-y-1">
                                  <p className="font-bold uppercase text-text-muted">
                                    Identifiers
                                  </p>
                                  <p>
                                    Event ID:{' '}
                                    <code className="text-text-primary">
                                      {ev.id}
                                    </code>
                                  </p>
                                  <p>
                                    Player UUID:{' '}
                                    <code className="text-text-primary">
                                      {ev.playerId}
                                    </code>
                                  </p>
                                  <p>
                                    User ID:{' '}
                                    <code className="text-text-primary">
                                      {ev.userId ?? 'guest'}
                                    </code>
                                  </p>
                                  <p>
                                    Session ID:{' '}
                                    <code className="text-text-primary">
                                      {ev.sessionId ?? 'none'}
                                    </code>
                                  </p>
                                  <p>
                                    Received At:{' '}
                                    <code>{formatDateTime(ev.receivedAt)}</code>
                                  </p>
                                </div>

                                <div>
                                  <p className="mb-1 font-bold uppercase text-text-muted">
                                    Props Payload
                                  </p>
                                  <pre className="max-h-[160px] overflow-auto rounded-[6px] border border-border-subtle bg-white p-2.5 font-mono text-[11px] text-navy-950">
                                    {JSON.stringify(ev.props ?? {}, null, 2)}
                                  </pre>
                                </div>

                                <div>
                                  <p className="mb-1 font-bold uppercase text-text-muted">
                                    Context &amp; A/B Variants
                                  </p>
                                  <pre className="max-h-[160px] overflow-auto rounded-[6px] border border-border-subtle bg-white p-2.5 font-mono text-[11px] text-navy-950">
                                    {JSON.stringify(
                                      {
                                        context: ev.context ?? {},
                                        variants: ev.variants ?? null,
                                      },
                                      null,
                                      2
                                    )}
                                  </pre>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="mt-3 flex items-center justify-between text-xs text-text-muted">
              <span>
                Page <strong>{data.page}</strong> of{' '}
                <strong>{data.totalPages}</strong> ({formatNum(data.total)}{' '}
                events)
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
