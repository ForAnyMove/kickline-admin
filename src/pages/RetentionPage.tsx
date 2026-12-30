import { useQuery } from '@tanstack/react-query'
import { Download, Repeat, Timer, Users } from 'lucide-react'
import {
  AdminErrorState,
  AdminLoadingState,
  AdminSectionCard,
  downloadCsv,
  KpiStatCard,
} from '@/components/ui/AdminCard'
import { HorizontalProgressList } from '@/components/ui/Charts'
import { adminApi } from '@/services/adminApi'
import { useAdminFilterStore } from '@/store/adminFilterStore'
import { formatNum } from '@/utils/format'

function retentionCellStyle(pct: number | null): string {
  if (pct === null) {
    return 'bg-surface-subtle/60 text-text-subtle'
  }
  if (pct >= 50) return 'bg-navy-950 font-extrabold text-brand-yellow'
  if (pct >= 35) return 'bg-navy-800 font-bold text-white'
  if (pct >= 20) return 'bg-navy-600 font-bold text-white'
  if (pct >= 10) return 'bg-brand-indigo/45 font-semibold text-navy-950'
  if (pct > 0) return 'bg-surface-active-tint font-semibold text-navy-800'
  return 'bg-surface-soft text-text-muted'
}

export function RetentionPage() {
  const filter = useAdminFilterStore()

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['admin-retention', filter],
    queryFn: () => adminApi.getRetention(filter),
  })

  if (isLoading) return <AdminLoadingState rows={2} />
  if (isError || !data) {
    return (
      <AdminErrorState
        message={
          error instanceof Error ? error.message : 'Failed to load retention'
        }
        onRetry={() => void refetch()}
      />
    )
  }

  const handleExportCsv = () => {
    downloadCsv(
      `kickline-retention-${filter.range}.csv`,
      ['Cohort Date', 'Cohort Size', 'D1 %', 'D3 %', 'D7 %', 'D14 %', 'D30 %'],
      data.cohorts.map((c) => [
        c.cohortDate,
        c.cohortSize,
        c.d1,
        c.d3,
        c.d7,
        c.d14,
        c.d30,
      ])
    )
  }

  const totalDurCount =
    data.durationBuckets.reduce((s, b) => s + b.count, 0) || 1
  const totalFreqPlayers =
    data.frequencyBuckets.reduce((s, b) => s + b.players, 0) || 1

  return (
    <div className="space-y-5">
      {/* Weighted Retention Summary KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <KpiStatCard
          label="Day 1 Retention"
          value={`${data.avgRetention.d1}%`}
          accent="yellow"
          sublabel="Returned next day"
        />
        <KpiStatCard
          label="Day 3 Retention"
          value={`${data.avgRetention.d3}%`}
          accent="navy"
          sublabel="Active on day +3"
        />
        <KpiStatCard
          label="Day 7 Retention"
          value={`${data.avgRetention.d7}%`}
          accent="navy"
          sublabel="Active on day +7"
        />
        <KpiStatCard
          label="Day 14 Retention"
          value={`${data.avgRetention.d14}%`}
          accent="green"
          sublabel="Active on day +14"
        />
        <KpiStatCard
          label="Day 30 Retention"
          value={`${data.avgRetention.d30}%`}
          accent="cyan"
          sublabel="Active on day +30"
        />
      </div>

      {/* Cohort Heatmap Table */}
      <AdminSectionCard
        title="Player Acquisition Cohorts & Retention Heatmap"
        subtitle="Percentage of new players acquired on Cohort Date who returned on Day +N"
        rightSlot={
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[6px] bg-white/15 px-3 text-xs font-semibold text-white transition hover:bg-white/25"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </button>
        }
        noPadding
      >
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-xs">
            <thead className="border-b border-border-divider bg-surface-soft text-[11px] font-bold uppercase text-text-muted">
              <tr>
                <th className="px-4 py-3 text-left">Cohort Date</th>
                <th className="px-3 py-3 text-right">New Players</th>
                <th className="px-3 py-3 text-center">Day 1</th>
                <th className="px-3 py-3 text-center">Day 3</th>
                <th className="px-3 py-3 text-center">Day 7</th>
                <th className="px-3 py-3 text-center">Day 14</th>
                <th className="px-4 py-3 text-center">Day 30</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-divider">
              {data.cohorts.map((row) => (
                <tr key={row.cohortDate} className="hover:bg-surface-soft/50">
                  <td className="px-4 py-2.5 font-bold text-text-primary">
                    {row.label}{' '}
                    <span className="ml-1 font-normal text-text-subtle">
                      ({row.cohortDate})
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-right font-extrabold text-navy-950">
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3 w-3 text-navy-800" />
                      {formatNum(row.cohortSize)}
                    </span>
                  </td>
                  {(['d1', 'd3', 'd7', 'd14', 'd30'] as const).map((key) => {
                    const val = row[key]
                    return (
                      <td key={key} className="p-1.5 text-center">
                        <div
                          className={`mx-auto flex h-8 min-w-[64px] items-center justify-center rounded-[6px] px-2 text-xs transition ${retentionCellStyle(val)}`}
                        >
                          {val === null ? '—' : `${val}%`}
                        </div>
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </AdminSectionCard>

      {/* Engagement Depth: Visit Duration & Visit Frequency */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <AdminSectionCard
          title="Visit Length Distribution"
          subtitle="Measured from first to last client event per sessionId"
          rightSlot={<Timer className="h-4 w-4 text-brand-yellow" />}
        >
          <HorizontalProgressList
            barColor="bg-navy-800"
            items={data.durationBuckets.map((b) => {
              const pct = Number(((b.count / totalDurCount) * 100).toFixed(1))
              return {
                key: b.label,
                label: b.label,
                valueLabel: `${formatNum(b.count)} visits (${pct}%)`,
                pct,
              }
            })}
          />
        </AdminSectionCard>

        <AdminSectionCard
          title="Return Frequency (Visits per Player)"
          subtitle="How often unique players return within the selected window"
          rightSlot={<Repeat className="h-4 w-4 text-brand-yellow" />}
        >
          <HorizontalProgressList
            barColor="bg-status-success"
            items={data.frequencyBuckets.map((b) => {
              const pct = Number(
                ((b.players / totalFreqPlayers) * 100).toFixed(1)
              )
              return {
                key: b.label,
                label: b.label,
                valueLabel: `${formatNum(b.players)} players (${pct}%)`,
                pct,
              }
            })}
          />
        </AdminSectionCard>
      </div>
    </div>
  )
}
