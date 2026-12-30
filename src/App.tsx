import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AdminLayout } from '@/components/layout/AdminLayout'
import { AdminLoginPage } from '@/pages/AdminLoginPage'
import { BalancesPage } from '@/pages/BalancesPage'
import { ExperimentsErrorsPage } from '@/pages/ExperimentsErrorsPage'
import { ExplorePage } from '@/pages/ExplorePage'
import { LiveEventsPage } from '@/pages/LiveEventsPage'
import { OverviewPage } from '@/pages/OverviewPage'
import { PlayerDetailPage } from '@/pages/PlayerDetailPage'
import { PlayersPage } from '@/pages/PlayersPage'
import { RetentionPage } from '@/pages/RetentionPage'
import { useAdminAuthStore } from '@/store/adminAuthStore'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 2_000,
      refetchOnWindowFocus: true,
    },
  },
})

function ProtectedAdminRoutes() {
  const token = useAdminAuthStore((s) => s.token)

  if (!token) {
    return <AdminLoginPage />
  }

  return (
    <Routes>
      <Route element={<AdminLayout />}>
        <Route index element={<OverviewPage />} />
        <Route path="retention" element={<RetentionPage />} />
        <Route path="explore" element={<ExplorePage />} />
        <Route path="events" element={<LiveEventsPage />} />
        <Route path="balances" element={<BalancesPage />} />
        <Route path="experiments" element={<ExperimentsErrorsPage />} />
        <Route path="players" element={<PlayersPage />} />
        <Route path="players/:playerId" element={<PlayerDetailPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <ProtectedAdminRoutes />
      </BrowserRouter>
    </QueryClientProvider>
  )
}

export default App
