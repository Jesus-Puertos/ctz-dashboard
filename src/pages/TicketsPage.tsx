import { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { SmartSearch } from '../components/ui/SmartSearch'
import { StatusBadge } from '../components/ui/StatusBadge'
import { LoadingSpinner } from '../components/ui/LoadingSpinner'
import { ESTADO_CONFIG, type TicketResumen, type EstadoTicket } from '../types/database'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { Filter } from 'lucide-react'

export function TicketsPage() {
  const [tickets, setTickets] = useState<TicketResumen[]>([])
  const [loading, setLoading] = useState(true)
  const [searchLoading, setSearchLoading] = useState(false)
  const [filtroEstado, setFiltroEstado] = useState<string>('')

  useEffect(() => {
    loadTickets()
  }, [filtroEstado])

  async function loadTickets() {
    setLoading(true)
    let query = supabase
      .from('vista_tickets_resumen')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50)

    if (filtroEstado) {
      query = query.eq('estado', filtroEstado)
    }

    const { data } = await query
    setTickets((data as TicketResumen[]) ?? [])
    setLoading(false)
  }

  const handleSearch = useCallback(async (termino: string) => {
    if (!termino) {
      loadTickets()
      return
    }
    setSearchLoading(true)
    const { data } = await supabase.rpc('buscar_tickets', {
      termino,
      limite: 50,
      pagina: 0,
    })
    if (data && typeof data === 'object' && 'resultados' in (data as any)) {
      setTickets((data as any).resultados ?? [])
    }
    setSearchLoading(false)
  }, [])

  const estados = Object.entries(ESTADO_CONFIG)

  return (
    <div className="max-w-6xl">
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-ctz-gray-900">Tickets</h1>
          <p className="text-sm text-ctz-gray-500 mt-1">{tickets.length} resultados</p>
        </div>
        <Link
          to="/recepcion"
          className="px-4 py-2.5 bg-ctz-blue text-white text-sm font-medium rounded-xl hover:bg-ctz-blue-dark transition-colors"
        >
          + Nuevo ticket
        </Link>
      </div>

      {/* Search + Filtros */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <SmartSearch onSearch={handleSearch} loading={searchLoading} />
        <div className="relative">
          <Filter size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ctz-gray-500" />
          <select
            value={filtroEstado}
            onChange={(e) => setFiltroEstado(e.target.value)}
            className="pl-9 pr-4 py-2.5 bg-white border border-ctz-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-ctz-blue/30 focus:border-ctz-blue transition-all appearance-none cursor-pointer"
          >
            <option value="">Todos los estados</option>
            {estados.map(([key, cfg]) => (
              <option key={key} value={key}>{cfg.label}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Lista */}
      {loading ? (
        <LoadingSpinner />
      ) : tickets.length === 0 ? (
        <div className="bg-white rounded-2xl border border-ctz-gray-200 p-12 text-center">
          <p className="text-ctz-gray-500">No se encontraron tickets</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-ctz-gray-200 overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-ctz-gray-200 bg-ctz-gray-50">
                <th className="text-left px-5 py-3 text-xs font-semibold text-ctz-gray-500 uppercase tracking-wider">Folio</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-ctz-gray-500 uppercase tracking-wider">Cliente</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-ctz-gray-500 uppercase tracking-wider">Dispositivo</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-ctz-gray-500 uppercase tracking-wider">Estado</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-ctz-gray-500 uppercase tracking-wider">Fecha</th>
                <th className="text-right px-5 py-3 text-xs font-semibold text-ctz-gray-500 uppercase tracking-wider">Saldo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ctz-gray-100">
              {tickets.map((t) => (
                <tr key={t.id} className="hover:bg-ctz-gray-50 transition-colors">
                  <td className="px-5 py-3.5">
                    <Link
                      to={`/tickets/${t.folio}`}
                      className="font-mono text-sm font-medium text-ctz-blue hover:underline"
                    >
                      {t.folio}
                    </Link>
                  </td>
                  <td className="px-5 py-3.5">
                    <p className="text-sm text-ctz-gray-900">{t.cliente_nombre}</p>
                    <p className="text-xs text-ctz-gray-500">{t.cliente_telefono}</p>
                  </td>
                  <td className="px-5 py-3.5">
                    <p className="text-sm text-ctz-gray-900">{t.tipo_dispositivo} {t.marca ?? ''}</p>
                    <p className="text-xs text-ctz-gray-500 truncate max-w-[200px]">{t.falla_reportada}</p>
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusBadge estado={t.estado as EstadoTicket} size="sm" />
                  </td>
                  <td className="px-5 py-3.5">
                    <p className="text-sm text-ctz-gray-700">
                      {format(new Date(t.created_at), 'd MMM yy', { locale: es })}
                    </p>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    {t.saldo_pendiente > 0 ? (
                      <span className="text-sm font-medium text-ctz-orange">${t.saldo_pendiente.toFixed(2)}</span>
                    ) : (
                      <span className="text-sm text-ctz-gray-500">$0</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
