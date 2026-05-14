import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ClipboardPlus, Clock, CheckCircle2, AlertTriangle, BarChart3 } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { StatusBadge } from '../components/ui/StatusBadge'
import { LoadingSpinner } from '../components/ui/LoadingSpinner'
import type { TicketResumen, EstadoTicket, Tecnico } from '../types/database'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'

interface Stats {
  recibidos_hoy: number
  en_proceso: number
  listos_entregar: number
  vencidos: number
}

interface Props {
  tecnico: Tecnico | null
}

export function DashboardPage({ tecnico }: Props) {
  const [stats, setStats] = useState<Stats>({ recibidos_hoy: 0, en_proceso: 0, listos_entregar: 0, vencidos: 0 })
  const [recientes, setRecientes] = useState<TicketResumen[]>([])
  const [loading, setLoading] = useState(true)

  const isAdmin = tecnico?.rol === 'admin'

  useEffect(() => {
    loadDashboard()
  }, [tecnico])

  async function loadDashboard() {
    try {
      const hoy = new Date().toISOString().split('T')[0]

      // Para técnicos, filtrar por sus tickets asignados
      // Para admin, ver todos
      const baseFilter = (query: any) => {
        if (!isAdmin && tecnico?.id) {
          return query.eq('tecnico_id', tecnico.id)
        }
        return query
      }

      // Stats
      const [r1, r2, r3, r4] = await Promise.all([
        baseFilter(
          supabase.from('tickets').select('id', { count: 'exact', head: true })
            .gte('created_at', hoy)
        ),
        baseFilter(
          supabase.from('tickets').select('id', { count: 'exact', head: true })
            .in('estado', ['en_diagnostico', 'presupuestado', 'aprobado', 'en_reparacion'])
        ),
        baseFilter(
          supabase.from('tickets').select('id', { count: 'exact', head: true })
            .eq('estado', 'reparado')
        ),
        baseFilter(
          supabase.from('tickets').select('id', { count: 'exact', head: true })
            .lt('fecha_promesa', hoy)
            .not('estado', 'in', '("entregado","cancelado")')
        ),
      ])

      setStats({
        recibidos_hoy: r1.count ?? 0,
        en_proceso: r2.count ?? 0,
        listos_entregar: r3.count ?? 0,
        vencidos: r4.count ?? 0,
      })

      // Tickets recientes
      let query = supabase
        .from('vista_tickets_resumen')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(8)

      if (!isAdmin && tecnico?.id) {
        // Filtrar por nombre de técnico ya que la vista no tiene tecnico_id
        query = query.eq('tecnico_nombre', tecnico.nombre)
      }

      const { data } = await query
      setRecientes((data as TicketResumen[]) ?? [])
    } finally {
      setLoading(false)
    }
  }

  if (loading) return <LoadingSpinner />

  const statCards = [
    { label: isAdmin ? 'Recibidos hoy' : 'Asignados hoy', value: stats.recibidos_hoy, icon: ClipboardPlus, color: 'text-ctz-blue', bg: 'bg-ctz-blue-light' },
    { label: 'En proceso', value: stats.en_proceso, icon: Clock, color: 'text-ctz-orange', bg: 'bg-ctz-orange-light' },
    { label: 'Listos para entregar', value: stats.listos_entregar, icon: CheckCircle2, color: 'text-ctz-green', bg: 'bg-ctz-green-light' },
    { label: 'Fecha vencida', value: stats.vencidos, icon: AlertTriangle, color: 'text-ctz-red', bg: 'bg-ctz-red-light' },
  ]

  return (
    <div className="max-w-6xl">
      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-ctz-gray-900">
            {isAdmin ? 'Dashboard' : `Hola, ${tecnico?.nombre ?? 'Técnico'}`}
          </h1>
          <p className="text-sm text-ctz-gray-500 mt-1">
            {format(new Date(), "EEEE d 'de' MMMM, yyyy", { locale: es })}
          </p>
        </div>
        {isAdmin && (
          <Link
            to="/metricas"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-ctz-blue text-white text-sm font-medium rounded-xl hover:bg-ctz-blue-dark transition-colors"
          >
            <BarChart3 size={16} />
            Ver métricas
          </Link>
        )}
      </div>

      {/* Mensaje contextual para técnicos */}
      {!isAdmin && (
        <div className="bg-ctz-blue-light border border-ctz-blue/10 rounded-2xl px-5 py-4 mb-6">
          <p className="text-sm text-ctz-blue">
            Estás viendo tus tickets asignados. {stats.en_proceso > 0 ? `Tienes ${stats.en_proceso} en proceso.` : 'No tienes tickets en proceso.'}
            {stats.vencidos > 0 && (
              <span className="text-ctz-red font-medium"> ⚠ {stats.vencidos} con fecha vencida.</span>
            )}
          </p>
        </div>
      )}

      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {statCards.map((s) => (
          <div key={s.label} className="bg-white rounded-2xl border border-ctz-gray-200 p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm text-ctz-gray-500">{s.label}</span>
              <div className={`w-9 h-9 rounded-xl ${s.bg} flex items-center justify-center`}>
                <s.icon size={18} className={s.color} />
              </div>
            </div>
            <p className="text-3xl font-bold text-ctz-gray-900">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Tickets recientes */}
      <div className="bg-white rounded-2xl border border-ctz-gray-200">
        <div className="flex items-center justify-between px-6 py-4 border-b border-ctz-gray-200">
          <h2 className="text-base font-semibold text-ctz-gray-900">
            {isAdmin ? 'Tickets recientes' : 'Mis tickets recientes'}
          </h2>
          <Link
            to="/tickets"
            className="text-sm text-ctz-blue font-medium hover:underline"
          >
            Ver todos
          </Link>
        </div>

        {recientes.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm text-ctz-gray-500">
              {isAdmin ? 'No hay tickets aún.' : 'No tienes tickets asignados.'}
            </p>
            <Link
              to="/recepcion"
              className="inline-flex items-center gap-2 mt-3 text-sm text-ctz-blue font-medium hover:underline"
            >
              <ClipboardPlus size={16} />
              Registrar equipo
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-ctz-gray-100">
            {recientes.map((t) => (
              <Link
                key={t.id}
                to={`/tickets/${t.folio}`}
                className="flex items-center justify-between px-6 py-3.5 hover:bg-ctz-gray-50 transition-colors"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <span className="font-mono text-sm font-medium text-ctz-blue whitespace-nowrap">
                    {t.folio}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm text-ctz-gray-900 truncate">
                      {t.cliente_nombre} — {t.tipo_dispositivo} {t.marca}
                    </p>
                    <p className="text-xs text-ctz-gray-500 truncate">{t.falla_reportada}</p>
                  </div>
                </div>
                <StatusBadge estado={t.estado as EstadoTicket} size="sm" />
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
