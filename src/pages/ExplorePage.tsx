import { useQuery } from '@tanstack/react-query'
import {
  ArrowDown,
  ArrowUp,
  Compass,
  Download,
  Filter,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { useState } from 'react'
import {
  AdminErrorState,
  AdminLoadingState,
  AdminSectionCard,
  downloadCsv,
} from '@/components/ui/AdminCard'
import {
  CHART_PALETTE,
  FunnelStepsVisualizer,
  HorizontalProgressList,
  MultiLineAreaChart,
} from '@/components/ui/Charts'
import { adminApi } from '@/services/adminApi'
import { useAdminFilterStore } from '@/store/adminFilterStore'
import { formatNum } from '@/utils/format'

const FUNNEL_PRESETS: {
  id: string
  label: string
  description: string
  steps: string[]
}[] = [
  {
    id: 'wheel-to-deposit',
    label: 'Naija Table → Wheel → Signup → Deposit',
    description: 'End-to-end partner code acquisition & monetization funnel',
    steps: [
      'client.session.start',
      'wheel.popup.open',
      'wheel.spin.win',
      'auth.register.success',
      'wallet.deposit.attempt',
    ],
  },
  {
    id: 'sportsbook-bet',
    label: 'Sportsbook Visit → Odds Pick → Bet Placed',
    description: 'Visitor conversion into placed sportsbook ticket',
    steps: [
      'client.session.start',
      'page.view',
      'betslip.pick.add',
      'bet.place.submit',
      'server.bet.placed',
    ],
  },
  {
    id: 'casino-launch',
    label: 'Casino Browse → Game Click → Launcher Preview',
    description: 'Game discovery & auth-gate pass-through rate',
    steps: [
      'client.session.start',
      'nav.tab.click',
      'game.open.attempt',
      'game.preview.view',
    ],
  },
  {
    id: 'auth-onboarding',
    label: 'Auth Modal → Register → Wallet Tab',
    description: 'Account creation & wallet exploration funnel',
    steps: [
      'client.session.start',
      'auth.modal.open',
      'auth.register.submit',
      'server.auth.register',
    ],
  },
]

const FALLBACK_KNOWN_EVENTS = [
  'client.session.start',
  'client.session.end',
  'deeplink.arrival',
  'page.view',
  'nav.tab.click',
  'nav.bottom.click',
  'auth.modal.open',
  'auth.login.success',
  'auth.register.submit',
  'auth.register.success',
  'auth.logout',
  'server.auth.register',
  'server.auth.login',
  'wheel.popup.open',
  'wheel.spin.submit',
  'wheel.spin.win',
  'server.wheel.redeem',
  'server.wheel.guest_claim',
  'betslip.pick.add',
  'bet.place.submit',
  'bet.place.success',
  'server.bet.placed',
  'server.bet.settled',
  'game.open.attempt',
  'game.preview.view',
  'wallet.tab.switch',
  'wallet.deposit.attempt',
  'wallet.withdraw.attempt',
  'feature.test_mode.blocked',
  'sport.tab.switch',
  'sport.match.open',
  'promotions.cta.click',
  'client.error',
]

export function ExplorePage() {
  const filter = useAdminFilterStore()
  const [mode, setMode] = useState<'funnel' | 'chart'>('funnel')

  // Funnel Builder State
  const [funnelSteps, setFunnelSteps] = useState<string[]>(
    FUNNEL_PRESETS[0].steps
  )
  const [windowHours, setWindowHours] = useState<number>(168)
  const [stepToAdd, setStepToAdd] = useState<string>('page.view')

  // Custom Series Chart Builder State
  const [selectedEvents, setSelectedEvents] = useState<string[]>([
    'client.session.start',
    'game.open.attempt',
    'server.bet.placed',
  ])
  const [metric, setMetric] = useState<'events' | 'players' | 'per_player'>(
    'events'
  )
  const [groupBy, setGroupBy] = useState<
    'none' | 'device_type' | 'os' | 'browser' | 'source'
  >('device_type')
  const [eventToAdd, setEventToAdd] = useState<string>('wheel.spin.win')

  const catalogQuery = useQuery({
    queryKey: ['admin-catalog'],
    queryFn: () => adminApi.getCatalog(),
  })

  const availableEventNames = Array.from(
    new Set([
      ...(catalogQuery.data?.eventNames.map((e) => e.name) ?? []),
      ...FALLBACK_KNOWN_EVENTS,
    ])
  ).sort()

  const funnelQuery = useQuery({
    queryKey: ['admin-explore-funnel', filter, funnelSteps, windowHours],
    queryFn: () =>
      adminApi.getExploreFunnel(filter, {
        steps: funnelSteps,
        windowHours,
      }),
    enabled: mode === 'funnel' && funnelSteps.length >= 2,
  })

  const seriesQuery = useQuery({
    queryKey: [
      'admin-explore-series',
      filter,
      selectedEvents,
      metric,
      groupBy,
    ],
    queryFn: () =>
      adminApi.getExploreSeries(filter, {
        eventNames: selectedEvents,
        metric,
        groupBy,
      }),
    enabled: mode === 'chart' && selectedEvents.length >= 1,
  })

  const moveStep = (idx: number, dir: -1 | 1) => {
    const next = idx + dir
    if (next < 0 || next >= funnelSteps.length) return
    const copy = [...funnelSteps]
    const tmp = copy[idx]
    copy[idx] = copy[next]
    copy[next] = tmp
    setFunnelSteps(copy)
  }

  return (
    <div className="space-y-5">
      {/* Mode Switcher Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-border-subtle bg-white p-3.5 shadow-2xs">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy-800 text-brand-yellow">
            <Compass className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-sm font-extrabold text-text-primary sm:text-base">
              Explore — Custom Funnels &amp; Event Analytics
            </h1>
            <p className="text-xs text-text-muted">
              Build arbitrary multi-step conversion funnels or compare any
              recorded events side by side
            </p>
          </div>
        </div>

        <div className="flex rounded-[8px] bg-navy-950 p-1">
          <button
            type="button"
            onClick={() => setMode('funnel')}
            className={[
              'h-8 cursor-pointer rounded-[6px] px-3.5 text-xs font-bold transition',
              mode === 'funnel'
                ? 'bg-brand-yellow text-text-primary'
                : 'text-text-on-navy hover:text-white',
            ].join(' ')}
          >
            Conversion Funnels
          </button>
          <button
            type="button"
            onClick={() => setMode('chart')}
            className={[
              'h-8 cursor-pointer rounded-[6px] px-3.5 text-xs font-bold transition',
              mode === 'chart'
                ? 'bg-brand-yellow text-text-primary'
                : 'text-text-on-navy hover:text-white',
            ].join(' ')}
          >
            Custom Event Charts
          </button>
        </div>
      </div>

      {mode === 'funnel' ? (
        <>
          {/* 1-Click Funnel Presets */}
          <AdminSectionCard
            title="1-Click Kickline Funnel Templates"
            subtitle="Load a ready-made product funnel or customize every step below"
            rightSlot={<Sparkles className="h-4 w-4 text-brand-yellow" />}
          >
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {FUNNEL_PRESETS.map((preset) => {
                const isCurrent =
                  JSON.stringify(preset.steps) === JSON.stringify(funnelSteps)
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setFunnelSteps(preset.steps)}
                    className={[
                      'cursor-pointer rounded-[8px] border p-3 text-left transition',
                      isCurrent
                        ? 'border-navy-800 bg-surface-active-tint ring-1 ring-navy-800'
                        : 'border-border-subtle bg-surface-soft hover:border-border-strong',
                    ].join(' ')}
                  >
                    <p className="text-xs font-extrabold text-navy-950">
                      {preset.label}
                    </p>
                    <p className="mt-0.5 text-[11px] text-text-muted">
                      {preset.description}
                    </p>
                  </button>
                )
              })}
            </div>
          </AdminSectionCard>

          {/* Funnel Steps Editor + Conversion Results */}
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-[360px_1fr]">
            <AdminSectionCard
              title="Funnel Steps Configuration"
              subtitle="2 to 6 ordered steps completed by the same playerId"
            >
              <div className="space-y-3">
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase text-text-muted">
                    Conversion Window
                  </label>
                  <select
                    value={windowHours}
                    onChange={(e) => setWindowHours(Number(e.target.value))}
                    className="h-9 w-full rounded-[6px] border border-border-strong bg-white px-2.5 text-xs font-semibold text-text-primary focus:border-navy-800 focus:outline-none"
                  >
                    <option value={1}>Within 1 hour</option>
                    <option value={24}>Within 24 hours</option>
                    <option value={168}>Within 7 days</option>
                    <option value={720}>Within 30 days</option>
                  </select>
                </div>

                <div className="space-y-2">
                  {funnelSteps.map((step, idx) => (
                    <div
                      key={`${idx}-${step}`}
                      className="flex items-center justify-between gap-1.5 rounded-[8px] border border-border-subtle bg-surface-soft px-2.5 py-2"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-navy-800 text-[10px] font-bold text-brand-yellow">
                          {idx + 1}
                        </span>
                        <select
                          value={step}
                          onChange={(e) => {
                            const next = [...funnelSteps]
                            next[idx] = e.target.value
                            setFunnelSteps(next)
                          }}
                          className="min-w-0 flex-1 truncate bg-transparent font-mono text-xs font-bold text-navy-950 focus:outline-none"
                        >
                          {availableEventNames.map((evName) => (
                            <option key={evName} value={evName}>
                              {evName}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex shrink-0 items-center gap-0.5">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveStep(idx, -1)}
                          className="cursor-pointer rounded p-1 text-text-muted hover:bg-white hover:text-navy-800 disabled:opacity-30"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === funnelSteps.length - 1}
                          onClick={() => moveStep(idx, 1)}
                          className="cursor-pointer rounded p-1 text-text-muted hover:bg-white hover:text-navy-800 disabled:opacity-30"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        {funnelSteps.length > 2 && (
                          <button
                            type="button"
                            onClick={() =>
                              setFunnelSteps(
                                funnelSteps.filter((_, i) => i !== idx)
                              )
                            }
                            className="cursor-pointer rounded p-1 text-text-muted hover:bg-red-500/10 hover:text-status-danger"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {funnelSteps.length < 6 && (
                  <div className="flex gap-1.5 border-t border-border-divider pt-3">
                    <select
                      value={stepToAdd}
                      onChange={(e) => setStepToAdd(e.target.value)}
                      className="h-9 min-w-0 flex-1 rounded-[6px] border border-border-strong bg-white px-2 font-mono text-xs text-text-primary"
                    >
                      {availableEventNames.map((evName) => (
                        <option key={evName} value={evName}>
                          {evName}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        setFunnelSteps([...funnelSteps, stepToAdd])
                      }
                      className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-[6px] bg-brand-yellow px-3 text-xs font-extrabold text-text-primary hover:bg-brand-yellow-hover"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add</span>
                    </button>
                  </div>
                )}
              </div>
            </AdminSectionCard>

            <AdminSectionCard
              title="Funnel Conversion & Drop-Off Breakdown"
              subtitle={`Window: ${windowHours}h · Ordered unique player progression`}
              rightSlot={
                funnelQuery.data && (
                  <button
                    type="button"
                    onClick={() =>
                      downloadCsv(
                        'kickline-funnel.csv',
                        [
                          'Step',
                          'Event',
                          'Players',
                          'From Start %',
                          'From Prev %',
                          'Drop-off Players',
                          'Median Time Sec',
                        ],
                        funnelQuery.data.steps.map((s) => [
                          s.stepIndex,
                          s.eventName,
                          s.players,
                          s.conversionFromStartPct,
                          s.conversionFromPrevPct,
                          s.dropOffPlayers,
                          s.medianTimeFromPrevSec,
                        ])
                      )
                    }
                    className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[6px] bg-white/15 px-3 text-xs font-semibold text-white hover:bg-white/25"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>CSV</span>
                  </button>
                )
              }
            >
              {funnelQuery.isLoading ? (
                <AdminLoadingState rows={1} />
              ) : funnelQuery.isError || !funnelQuery.data ? (
                <AdminErrorState message="Failed to compute funnel" />
              ) : (
                <FunnelStepsVisualizer steps={funnelQuery.data.steps} />
              )}
            </AdminSectionCard>
          </div>
        </>
      ) : (
        /* CUSTOM MULTI-EVENT SERIES BUILDER */
        <div className="space-y-5">
          <AdminSectionCard
            title="Custom Event Query Builder"
            subtitle="Compare up to 5 events by volume, unique players, or frequency per player"
            rightSlot={<Filter className="h-4 w-4 text-brand-yellow" />}
          >
            <div className="space-y-4">
              {/* Selected Event Chips */}
              <div className="flex flex-wrap items-center gap-2">
                {selectedEvents.map((evName, idx) => (
                  <span
                    key={evName}
                    className="inline-flex items-center gap-2 rounded-full border border-border-strong bg-surface-soft py-1 pr-2 pl-3 text-xs font-bold text-navy-950"
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{
                        backgroundColor:
                          CHART_PALETTE[idx % CHART_PALETTE.length],
                      }}
                    />
                    <span className="font-mono">{evName}</span>
                    {selectedEvents.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedEvents(
                            selectedEvents.filter((x) => x !== evName)
                          )
                        }
                        className="cursor-pointer rounded-full px-1 text-text-muted hover:bg-red-500/10 hover:text-status-danger"
                      >
                        ×
                      </button>
                    )}
                  </span>
                ))}

                {selectedEvents.length < 5 && (
                  <div className="flex items-center gap-1.5">
                    <select
                      value={eventToAdd}
                      onChange={(e) => setEventToAdd(e.target.value)}
                      className="h-8 rounded-[6px] border border-border-strong bg-white px-2.5 font-mono text-xs text-text-primary"
                    >
                      {availableEventNames
                        .filter((n) => !selectedEvents.includes(n))
                        .map((n) => (
                          <option key={n} value={n}>
                            {n}
                          </option>
                        ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        if (!selectedEvents.includes(eventToAdd)) {
                          setSelectedEvents([...selectedEvents, eventToAdd])
                        }
                      }}
                      className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-[6px] bg-brand-yellow px-3 text-xs font-extrabold text-text-primary hover:bg-brand-yellow-hover"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add Event</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Metric & Breakdown Controls */}
              <div className="flex flex-wrap items-center gap-3 border-t border-border-divider pt-3 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-text-secondary">Metric:</span>
                  {(
                    [
                      { id: 'events', label: 'Total Events' },
                      { id: 'players', label: 'Unique Players' },
                      { id: 'per_player', label: 'Events / Player' },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setMetric(m.id)}
                      className={[
                        'h-8 cursor-pointer rounded-[6px] px-3 font-semibold transition',
                        metric === m.id
                          ? 'bg-navy-800 text-brand-yellow'
                          : 'border border-border-subtle bg-surface-soft text-text-secondary hover:text-text-primary',
                      ].join(' ')}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <span className="font-bold text-text-secondary">
                    Breakdown:
                  </span>
                  <select
                    value={groupBy}
                    onChange={(e) =>
                      setGroupBy(
                        e.target.value as
                          | 'none'
                          | 'device_type'
                          | 'os'
                          | 'browser'
                          | 'source'
                      )
                    }
                    className="h-8 rounded-[6px] border border-border-strong bg-white px-2.5 text-xs font-semibold text-text-primary"
                  >
                    <option value="device_type">Device Type</option>
                    <option value="os">Operating System</option>
                    <option value="browser">Browser</option>
                    <option value="source">Source (client/server)</option>
                    <option value="none">No breakdown</option>
                  </select>
                </div>
              </div>
            </div>
          </AdminSectionCard>

          {seriesQuery.isLoading ? (
            <AdminLoadingState rows={1} />
          ) : seriesQuery.isError || !seriesQuery.data ? (
            <AdminErrorState message="Failed to load custom chart" />
          ) : (
            <>
              <AdminSectionCard
                title="Custom Event Comparison Chart"
                rightSlot={
                  <button
                    type="button"
                    onClick={() =>
                      downloadCsv(
                        'kickline-explore-series.csv',
                        ['Bucket', ...seriesQuery.data.eventNames],
                        seriesQuery.data.points.map((pt) => [
                          pt.bucket,
                          ...seriesQuery.data.eventNames.map(
                            (n) => pt.values[n] ?? 0
                          ),
                        ])
                      )
                    }
                    className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[6px] bg-white/15 px-3 text-xs font-semibold text-white hover:bg-white/25"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Export CSV</span>
                  </button>
                }
              >
                <MultiLineAreaChart
                  data={seriesQuery.data.points.map((pt) => ({
                    label: pt.label,
                    ...pt.values,
                  }))}
                  series={seriesQuery.data.eventNames.map((name, idx) => ({
                    key: name,
                    label: name,
                    color: CHART_PALETTE[idx % CHART_PALETTE.length],
                    fillArea: idx === 0,
                  }))}
                />
              </AdminSectionCard>

              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                <AdminSectionCard title="Selected Events Summary" noPadding>
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-border-divider bg-surface-soft text-[11px] font-bold uppercase text-text-muted">
                      <tr>
                        <th className="px-4 py-2.5">Event</th>
                        <th className="px-3 py-2.5 text-right">Total Events</th>
                        <th className="px-3 py-2.5 text-right">
                          Unique Players
                        </th>
                        <th className="px-4 py-2.5 text-right">Events/Player</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-divider">
                      {seriesQuery.data.summary.map((s) => (
                        <tr key={s.eventName}>
                          <td className="px-4 py-2.5 font-mono font-bold text-navy-950">
                            {s.eventName}
                          </td>
                          <td className="px-3 py-2.5 text-right font-bold">
                            {formatNum(s.totalEvents)}
                          </td>
                          <td className="px-3 py-2.5 text-right">
                            {formatNum(s.uniquePlayers)}
                          </td>
                          <td className="px-4 py-2.5 text-right font-semibold text-navy-800">
                            {s.eventsPerPlayer}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </AdminSectionCard>

                {groupBy !== 'none' && (
                  <AdminSectionCard
                    title={`Segment Breakdown (${groupBy})`}
                    subtitle="Event occurrences split by selected context dimension"
                  >
                    <HorizontalProgressList
                      barColor="bg-navy-800"
                      items={seriesQuery.data.breakdown.map((b) => {
                        const max = seriesQuery.data.breakdown[0]?.count || 1
                        return {
                          key: b.segment,
                          label: b.segment,
                          valueLabel: formatNum(b.count),
                          pct: (b.count / max) * 100,
                        }
                      })}
                    />
                  </AdminSectionCard>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}
