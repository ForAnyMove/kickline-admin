import { create } from 'zustand'
import type { GlobalFilterState, RangePreset } from '@/types/admin'

interface FilterStoreState extends GlobalFilterState {
  setRange: (range: RangePreset) => void
  setFilterField: <K extends keyof GlobalFilterState>(
    key: K,
    value: GlobalFilterState[K]
  ) => void
  resetFilters: () => void
}

const DEFAULTS: GlobalFilterState = {
  range: '14d',
  deviceType: 'all',
  os: 'all',
  browser: 'all',
  source: 'all',
  buildNumber: 'all',
  includeInternal: false,
}

export const useAdminFilterStore = create<FilterStoreState>((set) => ({
  ...DEFAULTS,
  setRange: (range) => set({ range }),
  setFilterField: (key, value) => set({ [key]: value } as Partial<FilterStoreState>),
  resetFilters: () => set({ ...DEFAULTS }),
}))
