import { AlertCircle, Inbox, RefreshCw } from 'lucide-react'
import type { ReactNode } from 'react'

export function AdminSectionCard({
  title,
  subtitle,
  rightSlot,
  children,
  noPadding = false,
}: {
  title: string
  subtitle?: string
  rightSlot?: ReactNode
  children: ReactNode
  noPadding?: boolean
}) {
  return (
    <section className="overflow-hidden rounded-[10px] border border-border-subtle bg-white shadow-2xs">
      <div className="flex min-h-[46px] flex-wrap items-center justify-between gap-2 bg-navy-800 px-4 py-2 text-white">
        <div className="min-w-0">
          <h2 className="truncate text-[14px] font-bold tracking-tight text-white">
            {title}
          </h2>
          {subtitle && (
            <p className="truncate text-[11px] text-brand-indigo">{subtitle}</p>
          )}
        </div>
        {rightSlot && (
          <div className="flex shrink-0 items-center gap-2">{rightSlot}</div>
        )}
      </div>
      <div className={noPadding ? '' : 'p-4'}>{children}</div>
    </section>
  )
}

export function KpiStatCard({
  label,
  value,
  sublabel,
  accent = 'navy',
  icon,
}: {
  label: string
  value: string | number
  sublabel?: ReactNode
  accent?: 'navy' | 'yellow' | 'green' | 'red' | 'cyan'
  icon?: ReactNode
}) {
  const valueColor =
    accent === 'green'
      ? 'text-status-success'
      : accent === 'red'
        ? 'text-status-live'
        : 'text-navy-950'

  const iconBg =
    accent === 'yellow'
      ? 'bg-brand-yellow/20 text-navy-950'
      : accent === 'green'
        ? 'bg-status-success-bg text-status-success-dark'
        : accent === 'red'
          ? 'bg-red-500/10 text-status-live'
          : accent === 'cyan'
            ? 'bg-navy-950 text-brand-cyan'
            : 'bg-navy-800/10 text-navy-800'

  return (
    <div className="flex flex-col justify-between rounded-[10px] border border-border-subtle bg-white p-4 shadow-2xs">
      <div className="flex items-start justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
          {label}
        </span>
        {icon && (
          <span
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${iconBg}`}
          >
            {icon}
          </span>
        )}
      </div>
      <div className="mt-2">
        <p className={`text-xl font-extrabold tracking-tight sm:text-2xl ${valueColor}`}>
          {value}
        </p>
        {sublabel && (
          <div className="mt-1 text-[11px] text-text-muted">{sublabel}</div>
        )}
      </div>
    </div>
  )
}

export function AdminLoadingState({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div
            key={idx}
            className="h-[98px] animate-pulse rounded-[10px] border border-border-subtle bg-white p-4"
          >
            <div className="h-3 w-24 rounded bg-surface-skeleton" />
            <div className="mt-4 h-6 w-20 rounded bg-surface-skeleton" />
          </div>
        ))}
      </div>
      {Array.from({ length: rows }).map((_, idx) => (
        <div
          key={idx}
          className="h-[220px] animate-pulse rounded-[10px] border border-border-subtle bg-white"
        />
      ))}
    </div>
  )
}

export function AdminErrorState({
  message,
  onRetry,
}: {
  message: string
  onRetry?: () => void
}) {
  return (
    <div className="rounded-[10px] border border-red-500/30 bg-white p-8 text-center shadow-2xs">
      <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-red-500/10 text-status-danger">
        <AlertCircle className="h-5 w-5" />
      </div>
      <h3 className="text-sm font-bold text-text-primary">
        Unable to load analytics report
      </h3>
      <p className="mt-1 text-xs text-text-muted">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-[8px] bg-navy-800 px-4 text-xs font-semibold text-white transition hover:bg-navy-950"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Retry</span>
        </button>
      )}
    </div>
  )
}

export function AdminEmptyState({
  title,
  description,
  action,
}: {
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center py-8 text-center">
      <div className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-full bg-surface-subtle text-navy-800">
        <Inbox className="h-5 w-5" />
      </div>
      <p className="text-sm font-bold text-text-primary">{title}</p>
      <p className="mt-1 max-w-md text-xs text-text-muted">{description}</p>
      {action && <div className="mt-3.5">{action}</div>}
    </div>
  )
}

export function downloadCsv(
  filename: string,
  headers: string[],
  rows: (string | number | null | undefined)[][]
) {
  const escapeCell = (v: string | number | null | undefined) => {
    const str = v === null || v === undefined ? '' : String(v)
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`
    }
    return str
  }
  const csv = [
    headers.map(escapeCell).join(','),
    ...rows.map((r) => r.map(escapeCell).join(',')),
  ].join('\n')

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
