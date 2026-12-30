export type RangePreset = '24h' | '7d' | '14d' | '30d' | '90d'

export interface GlobalFilterState {
  range: RangePreset
  deviceType: string
  os: string
  browser: string
  source: 'all' | 'client' | 'server'
  buildNumber: string
  includeInternal: boolean
}

export interface ForwarderStatus {
  enabled: boolean
  baseUrl: string
  analyticsEnv: 'sandbox' | 'production'
  appVersion: string
  buildNumber: string
  portalGameId: string | null
  lastPingOk: boolean | null
  queuedEvents: number
  queuedFlows: number
  totalForwardedEvents: number
  totalForwardedFlows: number
  lastForwardAt: string | null
  lastForwardError: string | null
}

export interface StoreStats {
  totalEvents: number
  realEvents: number
  demoEvents: number
  internalEvents: number
  totalFlows: number
  totalTrackedPlayers: number
}

export interface CatalogResponse {
  eventNames: { name: string; count: number }[]
  devices: string[]
  oses: string[]
  browsers: string[]
  builds: string[]
  experiments: string[]
  flowItems: string[]
  stats: StoreStats
  forwarder: ForwarderStatus
}

export interface TimelineBucket {
  bucket: string
  label: string
  events: number
  visits: number
  activePlayers: number
  newPlayers: number
  returningPlayers: number
  avgDurationSec: number
  betsPlaced: number
  wheelSpins: number
}

export interface OverviewResponse {
  range: RangePreset
  isHourly: boolean
  kpis: {
    totalPlayers: number
    newPlayers: number
    returningPlayers: number
    authenticatedPlayers: number
    dau: number
    wau: number
    mau: number
    stickinessPct: number
    totalSessions: number
    avgSessionDurationSec: number
    medianSessionDurationSec: number
    avgEventsPerSession: number
    bounceRatePct: number
    totalEvents: number
    clientEvents: number
    serverEvents: number
    registrations: number
    logins: number
    logouts: number
    betsPlaced: number
    betVolumeNgn: number
    wheelSpins: number
    freeSpinsAwarded: number
    gameOpenAttempts: number
    depositAttempts: number
    withdrawAttempts: number
    testModeBlocks: number
    errorsCount: number
  }
  timeline: TimelineBucket[]
  topEvents: {
    name: string
    source: string
    count: number
    uniquePlayers: number
    sharePct: number
  }[]
  topPages: {
    page: string
    group: string
    views: number
    uniquePlayers: number
    avgDurationSec: number
  }[]
  topTabs: {
    label: string
    category: string
    count: number
  }[]
  openAttempts: {
    games: {
      gameId: string
      title: string
      provider: string
      attempts: number
      authRequired: number
      previewOpened: number
    }[]
    blockedFeatures: {
      feature: string
      title: string
      count: number
      uniquePlayers: number
    }[]
  }
  distributions: {
    devices: { label: string; players: number; sharePct: number }[]
    os: { label: string; players: number; sharePct: number }[]
    browsers: { label: string; players: number; sharePct: number }[]
    builds: { label: string; players: number; sharePct: number }[]
  }
  platformDb: {
    registeredAccounts: number
    totalDbBets: number
    pendingDbBets: number
    wonDbBets: number
    totalDbStakedNgn: number
    oddsSyncedMatches: number
    oddsCreditsRemaining: number | null
  }
  forwarder: ForwarderStatus
  storeStats: StoreStats
}

export interface RetentionResponse {
  avgRetention: {
    d1: number
    d3: number
    d7: number
    d14: number
    d30: number
  }
  cohorts: {
    cohortDate: string
    label: string
    cohortSize: number
    d1: number | null
    d3: number | null
    d7: number | null
    d14: number | null
    d30: number | null
  }[]
  durationBuckets: { label: string; count: number }[]
  frequencyBuckets: { label: string; players: number }[]
}

export interface ExploreSeriesResponse {
  isHourly: boolean
  metric: 'events' | 'players' | 'per_player'
  eventNames: string[]
  points: {
    bucket: string
    label: string
    values: Record<string, number>
  }[]
  summary: {
    eventName: string
    totalEvents: number
    uniquePlayers: number
    eventsPerPlayer: number
  }[]
  breakdown: { segment: string; count: number }[]
}

export interface FunnelStepResult {
  stepIndex: number
  eventName: string
  players: number
  conversionFromStartPct: number
  conversionFromPrevPct: number
  dropOffPlayers: number
  dropOffPct: number
  medianTimeFromPrevSec: number
}

export interface ExploreFunnelResponse {
  windowHours: number
  steps: FunnelStepResult[]
}

export interface RawAnalyticsEvent {
  id: string
  name: string
  source: 'client' | 'server'
  playerId: string
  userId?: string
  occurredAt: string
  receivedAt: string
  sessionId?: string
  seq?: number
  props?: Record<string, unknown>
  context?: {
    platform?: string
    app_version?: string
    build_number?: string
    device_type?: string
    os?: string
    browser?: string
    country?: string
  }
  variants?: Record<string, string>
  internal?: boolean
  isDemo?: boolean
}

export interface EventsListResponse {
  total: number
  page: number
  limit: number
  totalPages: number
  events: RawAnalyticsEvent[]
}

export interface FlowRecord {
  id: number
  playerId: string
  itemId: string
  delta: number
  balanceAfter: number
  reason: string
  occurredAt: string
}

export interface BalancesReportResponse {
  itemId: string
  availableItems: string[]
  summary: {
    totalInflow: number
    totalOutflow: number
    netFlow: number
    totalSupply: number
    activeHolders: number
    trackedHolders: number
    avgBalancePerHolder: number
  }
  inflowSources: {
    reason: string
    amount: number
    txCount: number
    uniquePlayers: number
  }[]
  outflowSinks: {
    reason: string
    amount: number
    txCount: number
    uniquePlayers: number
  }[]
  timeline: {
    bucket: string
    label: string
    inflow: number
    outflow: number
    net: number
    activePlayers: number
  }[]
  topHolders: {
    playerId: string
    balance: number
    lastUpdatedAt: string
  }[]
  recentFlows: FlowRecord[]
  payments: {
    realIapCount: number
    realIapUsdCents: number
    depositAttemptCount: number
    depositUniquePlayers: number
    depositRequestedVolumeNgn: number
    withdrawAttemptCount: number
    withdrawRequestedVolumeNgn: number
    byProvider: {
      provider: string
      attempts: number
      volumeNgn: number
    }[]
  }
}

export interface ExperimentsAndErrorsResponse {
  experiments: {
    experiment: string
    variants: {
      variant: string
      players: number
      sessions: number
      events: number
      avgEventsPerPlayer: number
      registeredPlayers: number
      registrationRatePct: number
      wheelWinPlayers: number
      wheelWinRatePct: number
      betPlayers: number
      betRatePct: number
      depositAttemptPlayers: number
      depositAttemptRatePct: number
    }[]
  }[]
  errors: {
    timeline: {
      bucket: string
      label: string
      runtimeErrors: number
      businessRejections: number
    }[]
    issues: {
      eventName: string
      category: 'runtime' | 'rejection'
      message: string
      count: number
      affectedPlayers: number
      lastOccurredAt: string
    }[]
    recent: RawAnalyticsEvent[]
  }
}

export interface PlayerSummaryRow {
  playerId: string
  userId: string | null
  accountNumber: string | null
  email: string | null
  firstSeenAt: string
  lastSeenAt: string
  sessionsCount: number
  eventsCount: number
  totalDurationSec: number
  deviceType: string
  os: string
  browser: string
  variants: Record<string, string>
  balanceNgn: number
  freeSpins: number
}

export interface PlayersListResponse {
  total: number
  page: number
  limit: number
  totalPages: number
  players: PlayerSummaryRow[]
}

export interface PlayerDetailResponse {
  playerId: string
  userId: string | null
  profile: {
    email: string
    accountNumber: string
    balance: number
    freeSpins: number
    kycStatus: string
    createdAt: string
  } | null
  firstSeenAt: string
  lastSeenAt: string
  totalEvents: number
  totalSessions: number
  context: Record<string, string>
  variants: Record<string, string>
  sessions: {
    sessionId: string
    startedAt: string
    endedAt: string
    durationSec: number
    eventsCount: number
    events: RawAnalyticsEvent[]
  }[]
  serverEventsWithoutSession: RawAnalyticsEvent[]
  flows: FlowRecord[]
}
