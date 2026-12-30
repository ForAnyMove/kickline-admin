import type {
  BalancesReportResponse,
  CatalogResponse,
  EventsListResponse,
  ExperimentsAndErrorsResponse,
  ExploreFunnelResponse,
  ExploreSeriesResponse,
  GlobalFilterState,
  OverviewResponse,
  PlayerDetailResponse,
  PlayersListResponse,
  RetentionResponse,
} from '@/types/admin'

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3001/api/v1'

export const ADMIN_TOKEN_STORAGE_KEY = 'kickline_admin_auth'

export function getStoredAdminToken(): string | null {
  try {
    const raw = localStorage.getItem(ADMIN_TOKEN_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as { token?: string }
    return parsed?.token ?? null
  } catch {
    return null
  }
}

export function buildFilterQuery(
  filter: GlobalFilterState,
  extra?: Record<string, string | number | boolean | undefined>
): string {
  const params = new URLSearchParams()
  params.set('range', filter.range)
  if (filter.deviceType !== 'all') params.set('deviceType', filter.deviceType)
  if (filter.os !== 'all') params.set('os', filter.os)
  if (filter.browser !== 'all') params.set('browser', filter.browser)
  if (filter.source !== 'all') params.set('source', filter.source)
  if (filter.buildNumber !== 'all') {
    params.set('buildNumber', filter.buildNumber)
  }
  if (filter.includeInternal) params.set('includeInternal', 'true')

  if (extra) {
    for (const [k, v] of Object.entries(extra)) {
      if (v !== undefined && v !== '') {
        params.set(k, String(v))
      }
    }
  }
  return params.toString()
}

async function adminFetch<T>(
  path: string,
  options?: RequestInit
): Promise<T> {
  const token = getStoredAdminToken()
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options?.headers as Record<string, string> | undefined),
  }

  let res: Response
  try {
    res = await fetch(`${API_BASE_URL}/admin${path}`, {
      ...options,
      headers,
    })
  } catch {
    throw new Error(
      `Unable to reach server (${API_BASE_URL}). Check that Casino-server is running.`
    )
  }

  if (res.status === 401 && !path.startsWith('/auth/login')) {
    localStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY)
    window.dispatchEvent(new CustomEvent('kickline-admin:unauthorized'))
  }

  if (!res.ok) {
    let msg = `HTTP ${res.status}`
    try {
      const err = (await res.json()) as { error?: string }
      if (err.error) msg = err.error
    } catch {
      // ignore
    }
    throw new Error(msg)
  }

  return (await res.json()) as T
}

export const adminApi = {
  login(email: string, password: string) {
    return adminFetch<{
      token: string
      admin: { email: string; role: string }
    }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
  },

  me() {
    return adminFetch<{ admin: { email: string; role: string } }>('/auth/me')
  },

  getCatalog() {
    return adminFetch<CatalogResponse>('/catalog')
  },

  getOverview(filter: GlobalFilterState) {
    return adminFetch<OverviewResponse>(
      `/overview?${buildFilterQuery(filter)}`
    )
  },

  getRetention(filter: GlobalFilterState) {
    return adminFetch<RetentionResponse>(
      `/retention?${buildFilterQuery(filter)}`
    )
  },

  getExploreSeries(
    filter: GlobalFilterState,
    payload: {
      eventNames: string[]
      metric: 'events' | 'players' | 'per_player'
      groupBy: 'none' | 'device_type' | 'os' | 'browser' | 'source'
    }
  ) {
    return adminFetch<ExploreSeriesResponse>(
      `/explore/series?${buildFilterQuery(filter)}`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    )
  },

  getExploreFunnel(
    filter: GlobalFilterState,
    payload: { steps: string[]; windowHours: number }
  ) {
    return adminFetch<ExploreFunnelResponse>(
      `/explore/funnel?${buildFilterQuery(filter)}`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    )
  },

  getEvents(
    filter: GlobalFilterState,
    params: {
      eventName?: string
      search?: string
      playerId?: string
      sessionId?: string
      page?: number
      limit?: number
    }
  ) {
    return adminFetch<EventsListResponse>(
      `/events?${buildFilterQuery(filter, params)}`
    )
  },

  getBalances(filter: GlobalFilterState, itemId: string) {
    return adminFetch<BalancesReportResponse>(
      `/balances?${buildFilterQuery(filter, { itemId })}`
    )
  },

  getExperimentsAndErrors(filter: GlobalFilterState) {
    return adminFetch<ExperimentsAndErrorsResponse>(
      `/experiments-errors?${buildFilterQuery(filter)}`
    )
  },

  getPlayers(params: {
    search?: string
    onlyAuthenticated?: boolean
    includeInternal?: boolean
    page?: number
    limit?: number
  }) {
    const qs = new URLSearchParams()
    if (params.search) qs.set('search', params.search)
    if (params.onlyAuthenticated) qs.set('onlyAuthenticated', 'true')
    if (params.includeInternal) qs.set('includeInternal', 'true')
    if (params.page) qs.set('page', String(params.page))
    if (params.limit) qs.set('limit', String(params.limit))
    return adminFetch<PlayersListResponse>(`/players?${qs.toString()}`)
  },

  getPlayerDetail(playerId: string) {
    return adminFetch<PlayerDetailResponse>(
      `/players/${encodeURIComponent(playerId)}`
    )
  },

  forgetPlayer(playerId: string) {
    return adminFetch<{ ok: boolean }>(
      `/players/${encodeURIComponent(playerId)}/forget`,
      { method: 'POST' }
    )
  },

  flushForwarder() {
    return adminFetch<{ ok: boolean }>('/forwarder/flush', { method: 'POST' })
  },

  seedDemo() {
    return adminFetch<{
      ok: boolean
      addedEvents: number
      addedFlows: number
    }>('/demo/seed', { method: 'POST' })
  },

  clearDemo() {
    return adminFetch<{
      ok: boolean
      removedEvents: number
      removedFlows: number
    }>('/demo/clear', { method: 'POST' })
  },
}
