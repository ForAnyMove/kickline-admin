import { ArrowDown } from 'lucide-react'
import { useState } from 'react'
import type { FunnelStepResult } from '@/types/admin'
import { formatDuration, formatNum } from '@/utils/format'

export const CHART_PALETTE = [
  '#27318F', // Kickline Royal Navy
  '#eab915', // Kickline Brand Gold
  '#16a34a', // Kickline Success Green
  '#ef3b4a', // Kickline Live Red
  '#0891b2', // Deep Cyan
]

export interface ChartSeriesSpec {
  key: string
  label: string
  color: string
  fillArea?: boolean
}

export function MultiLineAreaChart<T extends { label: string }>({
  data,
  series,
  height = 240,
  valueFormatter = (n: number) => formatNum(n),
}: {
  data: T[]
  series: ChartSeriesSpec[]
  height?: number
  valueFormatter?: (val: number) => string
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null)
  const readVal = (row: T, key: string) =>
    Number((row as Record<string, unknown>)[key] ?? 0)

  if (data.length === 0) {
    return (
      <div className="flex h-[200px] items-center justify-center text-xs text-text-muted">
        No time-series points in selected range
      </div>
    )
  }

  const width = 760
  const padLeft = 46
  const padRight = 16
  const padTop = 18
  const padBottom = 30
  const plotW = width - padLeft - padRight
  const plotH = height - padTop - padBottom

  let maxVal = 0
  for (const row of data) {
    for (const s of series) {
      const v = readVal(row, s.key)
      if (v > maxVal) maxVal = v
    }
  }
  const yMax = maxVal <= 0 ? 4 : Math.ceil(maxVal * 1.15)
  const yTicks = [0, Math.round(yMax * 0.33), Math.round(yMax * 0.66), yMax]

  const xForIndex = (i: number) =>
    data.length <= 1
      ? padLeft + plotW / 2
      : padLeft + (i / (data.length - 1)) * plotW

  const yForVal = (v: number) =>
    padTop + plotH - Math.min(1, Math.max(0, v / yMax)) * plotH

  const labelStep = Math.max(1, Math.ceil(data.length / 8))

  return (
    <div className="space-y-2.5">
      {/* Legend & Live Hover Readout */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          {series.map((s) => (
            <span
              key={s.key}
              className="inline-flex items-center gap-1.5 font-semibold text-text-secondary"
            >
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: s.color }}
              />
              <span>{s.label}</span>
            </span>
          ))}
        </div>

        {hoverIdx !== null && data[hoverIdx] && (
          <div className="flex flex-wrap items-center gap-2.5 rounded-[6px] border border-border-subtle bg-surface-soft px-2.5 py-1 text-[11px]">
            <strong className="text-navy-950">{data[hoverIdx].label}:</strong>
            {series.map((s) => (
              <span key={s.key} className="font-semibold" style={{ color: s.color }}>
                {s.label}: {valueFormatter(readVal(data[hoverIdx], s.key))}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="relative w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full min-w-[440px] select-none overflow-visible"
          onMouseLeave={() => setHoverIdx(null)}
        >
          {/* Horizontal grid lines */}
          {yTicks.map((t, idx) => {
            const y = yForVal(t)
            return (
              <g key={idx}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="#eef2f6"
                  strokeWidth={1}
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-text-subtle text-[10px] font-medium"
                >
                  {t >= 1000 ? `${(t / 1000).toFixed(1)}k` : t}
                </text>
              </g>
            )
          })}

          {/* Series Areas & Polylines */}
          {series.map((s) => {
            const pts = data.map((row, idx) => ({
              x: xForIndex(idx),
              y: yForVal(readVal(row, s.key)),
            }))
            const linePath = pts
              .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
              .join(' ')
            const areaPath =
              pts.length > 0
                ? `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
                : ''

            return (
              <g key={s.key}>
                {s.fillArea && areaPath && (
                  <path d={areaPath} fill={s.color} fillOpacity={0.11} />
                )}
                <path
                  d={linePath}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={2.4}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {pts.map((p, idx) => (
                  <circle
                    key={idx}
                    cx={p.x}
                    cy={p.y}
                    r={hoverIdx === idx ? 4.5 : data.length <= 20 ? 2.6 : 0}
                    fill="#ffffff"
                    stroke={s.color}
                    strokeWidth={2.2}
                  />
                ))}
              </g>
            )
          })}

          {/* Hover Vertical Guide */}
          {hoverIdx !== null && data[hoverIdx] && (
            <line
              x1={xForIndex(hoverIdx)}
              y1={padTop}
              x2={xForIndex(hoverIdx)}
              y2={padTop + plotH}
              stroke="#27318F"
              strokeDasharray="3 3"
              strokeWidth={1.2}
            />
          )}

          {/* X-Axis Labels */}
          {data.map((row, idx) => {
            if (idx % labelStep !== 0 && idx !== data.length - 1) return null
            return (
              <text
                key={idx}
                x={xForIndex(idx)}
                y={height - 8}
                textAnchor="middle"
                className="fill-text-muted text-[10px] font-medium"
              >
                {row.label}
              </text>
            )
          })}

          {/* Invisible Hover Hit Columns */}
          {data.map((_, idx) => {
            const colW = data.length > 1 ? plotW / (data.length - 1) : plotW
            const x = Math.max(padLeft, xForIndex(idx) - colW / 2)
            return (
              <rect
                key={idx}
                x={x}
                y={padTop}
                width={colW}
                height={plotH}
                fill="transparent"
                className="cursor-crosshair"
                onMouseEnter={() => setHoverIdx(idx)}
              />
            )
          })}
        </svg>
      </div>
    </div>
  )
}

export function DualBarChart<T extends { label: string }>({
  data,
  primaryKey,
  primaryLabel,
  primaryColor = '#27318F',
  secondaryKey,
  secondaryLabel,
  secondaryColor = '#FFC93C',
  stacked = true,
  height = 220,
  valueFormatter = (n: number) => formatNum(n),
}: {
  data: T[]
  primaryKey: string
  primaryLabel: string
  primaryColor?: string
  secondaryKey?: string
  secondaryLabel?: string
  secondaryColor?: string
  stacked?: boolean
  height?: number
  valueFormatter?: (val: number) => string
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null)
  const readVal = (row: T, key: string) =>
    Number((row as Record<string, unknown>)[key] ?? 0)

  if (data.length === 0) {
    return (
      <div className="flex h-[180px] items-center justify-center text-xs text-text-muted">
        No data in selected period
      </div>
    )
  }

  const width = 760
  const padLeft = 46
  const padRight = 16
  const padTop = 16
  const padBottom = 30
  const plotW = width - padLeft - padRight
  const plotH = height - padTop - padBottom

  let maxVal = 0
  for (const r of data) {
    const a = readVal(r, primaryKey)
    const b = secondaryKey ? readVal(r, secondaryKey) : 0
    const tot = stacked ? a + b : Math.max(a, b)
    if (tot > maxVal) maxVal = tot
  }
  const yMax = maxVal <= 0 ? 4 : Math.ceil(maxVal * 1.15)
  const slotW = plotW / data.length
  const barW = Math.min(34, Math.max(6, slotW * 0.58))
  const labelStep = Math.max(1, Math.ceil(data.length / 8))

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 font-semibold text-text-secondary">
            <span
              className="h-2.5 w-2.5 rounded-xs"
              style={{ backgroundColor: primaryColor }}
            />
            <span>{primaryLabel}</span>
          </span>
          {secondaryKey && secondaryLabel && (
            <span className="inline-flex items-center gap-1.5 font-semibold text-text-secondary">
              <span
                className="h-2.5 w-2.5 rounded-xs"
                style={{ backgroundColor: secondaryColor }}
              />
              <span>{secondaryLabel}</span>
            </span>
          )}
        </div>

        {hoverIdx !== null && data[hoverIdx] && (
          <div className="flex items-center gap-2.5 rounded-[6px] border border-border-subtle bg-surface-soft px-2.5 py-1 text-[11px]">
            <strong className="text-navy-950">{data[hoverIdx].label}:</strong>
            <span className="font-semibold text-navy-800">
              {primaryLabel}:{' '}
              {valueFormatter(readVal(data[hoverIdx], primaryKey))}
            </span>
            {secondaryKey && secondaryLabel && (
              <span className="font-semibold text-text-primary">
                {secondaryLabel}:{' '}
                {valueFormatter(readVal(data[hoverIdx], secondaryKey))}
              </span>
            )}
          </div>
        )}
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full min-w-[440px] select-none"
          onMouseLeave={() => setHoverIdx(null)}
        >
          {[0, 0.5, 1].map((f, i) => {
            const val = Math.round(yMax * f)
            const y = padTop + plotH - f * plotH
            return (
              <g key={i}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="#eef2f6"
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-text-subtle text-[10px]"
                >
                  {val >= 1000 ? `${(val / 1000).toFixed(1)}k` : val}
                </text>
              </g>
            )
          })}

          {data.map((row, idx) => {
            const a = Math.max(0, readVal(row, primaryKey))
            const b = secondaryKey
              ? Math.max(0, readVal(row, secondaryKey))
              : 0
            const cx = padLeft + idx * slotW + slotW / 2
            const hA = (a / yMax) * plotH
            const hB = (b / yMax) * plotH
            const baseY = padTop + plotH

            return (
              <g
                key={idx}
                onMouseEnter={() => setHoverIdx(idx)}
                className="cursor-pointer"
              >
                <rect
                  x={padLeft + idx * slotW}
                  y={padTop}
                  width={slotW}
                  height={plotH}
                  fill={hoverIdx === idx ? '#eef2ff' : 'transparent'}
                  opacity={0.5}
                />
                {stacked ? (
                  <>
                    {hA > 0 && (
                      <rect
                        x={cx - barW / 2}
                        y={baseY - hA}
                        width={barW}
                        height={hA}
                        rx={2}
                        fill={primaryColor}
                      />
                    )}
                    {hB > 0 && (
                      <rect
                        x={cx - barW / 2}
                        y={baseY - hA - hB}
                        width={barW}
                        height={hB}
                        rx={2}
                        fill={secondaryColor}
                      />
                    )}
                  </>
                ) : (
                  <>
                    <rect
                      x={cx - barW / 2}
                      y={baseY - hA}
                      width={secondaryKey ? barW / 2 - 1 : barW}
                      height={hA}
                      rx={2}
                      fill={primaryColor}
                    />
                    {secondaryKey && (
                      <rect
                        x={cx + 1}
                        y={baseY - hB}
                        width={barW / 2 - 1}
                        height={hB}
                        rx={2}
                        fill={secondaryColor}
                      />
                    )}
                  </>
                )}

                {(idx % labelStep === 0 || idx === data.length - 1) && (
                  <text
                    x={cx}
                    y={height - 8}
                    textAnchor="middle"
                    className="fill-text-muted text-[10px]"
                  >
                    {row.label}
                  </text>
                )}
              </g>
            )
          })}
        </svg>
      </div>
    </div>
  )
}

export function HorizontalProgressList({
  items,
  barColor = 'bg-navy-800',
}: {
  items: {
    key: string
    label: string
    badge?: string
    valueLabel: string
    pct: number
  }[]
  barColor?: string
}) {
  if (items.length === 0) {
    return (
      <p className="py-6 text-center text-xs text-text-muted">No entries yet</p>
    )
  }

  return (
    <div className="space-y-3">
      {items.map((item) => (
        <div key={item.key} className="space-y-1">
          <div className="flex items-center justify-between gap-2 text-xs">
            <div className="flex min-w-0 items-center gap-1.5">
              <span className="truncate font-semibold text-text-primary">
                {item.label}
              </span>
              {item.badge && (
                <span className="shrink-0 rounded bg-surface-subtle px-1.5 py-0.5 text-[10px] font-semibold text-text-muted">
                  {item.badge}
                </span>
              )}
            </div>
            <span className="shrink-0 font-bold text-navy-950">
              {item.valueLabel}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-surface-subtle">
            <div
              className={`h-full rounded-full transition-all ${barColor}`}
              style={{ width: `${Math.min(100, Math.max(2, item.pct))}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  )
}

export function FunnelStepsVisualizer({
  steps,
}: {
  steps: FunnelStepResult[]
}) {
  if (steps.length === 0) return null

  return (
    <div className="space-y-2.5">
      {steps.map((step, idx) => (
        <div key={`${step.stepIndex}-${step.eventName}`} className="space-y-2">
          {idx > 0 && (
            <div className="flex flex-wrap items-center gap-3 pl-6 text-[11px] text-text-muted">
              <span className="inline-flex items-center gap-1 font-semibold text-navy-800">
                <ArrowDown className="h-3.5 w-3.5" />
                Step conversion: {step.conversionFromPrevPct}%
              </span>
              {step.dropOffPlayers > 0 && (
                <span className="text-status-live">
                  Drop-off: -{formatNum(step.dropOffPlayers)} players (
                  {step.dropOffPct}%)
                </span>
              )}
              {step.medianTimeFromPrevSec > 0 && (
                <span>
                  Median time: {formatDuration(step.medianTimeFromPrevSec)}
                </span>
              )}
            </div>
          )}

          <div className="rounded-[8px] border border-border-subtle bg-surface-soft p-3.5">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-navy-800 text-[11px] font-extrabold text-brand-yellow">
                  {step.stepIndex}
                </span>
                <code className="rounded bg-white px-2 py-0.5 text-xs font-bold text-navy-950 shadow-2xs">
                  {step.eventName}
                </code>
              </div>

              <div className="flex items-center gap-3 text-xs">
                <span className="font-semibold text-text-secondary">
                  <strong className="text-sm font-extrabold text-navy-950">
                    {formatNum(step.players)}
                  </strong>{' '}
                  players
                </span>
                <span className="rounded-full bg-brand-yellow px-2.5 py-0.5 text-[11px] font-extrabold text-navy-950">
                  {step.conversionFromStartPct}% of start
                </span>
              </div>
            </div>

            <div className="h-3.5 w-full overflow-hidden rounded-full bg-border-subtle">
              <div
                className="h-full rounded-full bg-gradient-to-r from-navy-950 via-navy-800 to-navy-600 transition-all duration-300"
                style={{
                  width: `${Math.max(step.players > 0 ? 2 : 0, step.conversionFromStartPct)}%`,
                }}
              />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
