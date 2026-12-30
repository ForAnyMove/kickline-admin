import { create } from 'zustand'
import { ADMIN_TOKEN_STORAGE_KEY, adminApi } from '@/services/adminApi'

interface AdminIdentity {
  email: string
  role: string
}

interface AdminAuthState {
  token: string | null
  admin: AdminIdentity | null
  isLoading: boolean
  error: string | null
  login: (email: string, password: string) => Promise<void>
  logout: () => void
}

function loadInitial(): { token: string | null; admin: AdminIdentity | null } {
  try {
    const raw = localStorage.getItem(ADMIN_TOKEN_STORAGE_KEY)
    if (!raw) return { token: null, admin: null }
    const parsed = JSON.parse(raw) as {
      token?: string
      admin?: AdminIdentity
    }
    if (!parsed?.token || !parsed?.admin?.email) {
      return { token: null, admin: null }
    }
    return { token: parsed.token, admin: parsed.admin }
  } catch {
    return { token: null, admin: null }
  }
}

const initial = loadInitial()

export const useAdminAuthStore = create<AdminAuthState>((set) => {
  if (typeof window !== 'undefined') {
    window.addEventListener('kickline-admin:unauthorized', () => {
      set({ token: null, admin: null, error: null })
    })
  }

  return {
    token: initial.token,
    admin: initial.admin,
    isLoading: false,
    error: null,
    login: async (email, password) => {
      set({ isLoading: true, error: null })
      try {
        const res = await adminApi.login(email, password)
        localStorage.setItem(ADMIN_TOKEN_STORAGE_KEY, JSON.stringify(res))
        set({ token: res.token, admin: res.admin, isLoading: false })
      } catch (err) {
        set({
          isLoading: false,
          error: err instanceof Error ? err.message : 'Login failed',
        })
        throw err
      }
    },
    logout: () => {
      localStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY)
      set({ token: null, admin: null, error: null })
    },
  }
})
