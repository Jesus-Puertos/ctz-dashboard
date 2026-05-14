import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './hooks/useAuth'
import { AppLayout } from './components/layout/AppLayout'
import { LoginPage } from './pages/LoginPage'
import { DashboardPage } from './pages/DashboardPage'
import { MetricasPage } from './pages/MetricasPage'
import { RecepcionPage } from './pages/RecepcionPage'
import { TicketsPage } from './pages/TicketsPage'
import { TicketDetailPage } from './pages/TicketDetailPage'
import { ConsultaPage } from './pages/ConsultaPage'
import { ConfiguracionPage } from './pages/ConfiguracionPage'
import { LoadingSpinner } from './components/ui/LoadingSpinner'

export default function App() {
  const { user, tecnico, loading, signIn, signOut } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  const isAdmin = tecnico?.rol === 'admin'

  return (
    <BrowserRouter>
      <Routes>
        {/* Ruta pública: consulta por folio (sin login) */}
        <Route path="/consulta" element={<ConsultaPage />} />

        {/* Rutas protegidas */}
        {user ? (
          <Route element={<AppLayout tecnico={tecnico} onSignOut={signOut} />}>
            <Route path="/" element={<DashboardPage tecnico={tecnico} />} />
            <Route path="/metricas" element={isAdmin ? <MetricasPage /> : <Navigate to="/" />} />
            <Route path="/recepcion" element={<RecepcionPage />} />
            <Route path="/tickets" element={<TicketsPage />} />
            <Route path="/tickets/:folio" element={<TicketDetailPage />} />
            <Route path="/configuracion" element={isAdmin ? <ConfiguracionPage /> : <Navigate to="/" />} />
            <Route path="*" element={<DashboardPage tecnico={tecnico} />} />
          </Route>
        ) : (
          <Route path="*" element={<LoginPage onSignIn={signIn} />} />
        )}
      </Routes>
    </BrowserRouter>
  )
}
