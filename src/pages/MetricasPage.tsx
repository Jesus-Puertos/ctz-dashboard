import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { LoadingSpinner } from '../components/ui/LoadingSpinner'
import {
  DollarSign,
  Users,
  Clock,
  AlertTriangle,
  Phone,
} from 'lucide-react'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import type {
  MetricasIngresos,
  MetricasTecnico,
  MetricasTiempoReparacion,
  TicketSinRecoger,
} from '../types/database'

export function MetricasPage() {
  const [ingresos, setIngresos] = useState<MetricasIngresos | null>(null)
  const [tecnicos, setTecnicos] = useState<MetricasTecnico[]>([])
  const [tiempo, setTiempo] = useState<MetricasTiempoReparacion | null>(null)
  const [sinRecoger, setSinRecoger] = useState<TicketSinRecoger[]>([])
  const [loading, setLoading] = useState(true)
  const [periodoIngresos, setPeriodoIngresos] = useState<'hoy' | 'semana' | 'mes'>('hoy')

  useEffect(() => {
    loadMetricas()
  }, [])

  async function loadMetricas() {
    try {
      const [r1, r2, r3, r4] = await Promise.all([
        supabase.rpc('metricas_ingresos'),
        supabase.rpc('metricas_por_tecnico'),
        supabase.rpc('metricas_tiempo_reparacion'),
        supabase.rpc('metricas_sin_recoger'),
      ])

      setIngresos(r1.data as MetricasIngresos)
      setTecnicos((r2.data as MetricasTecnico[]) ?? [])
      setTiempo(r3.data as MetricasTiempoReparacion)
      setSinRecoger((r4.data as TicketSinRecoger[]) ?? [])
    } finally {
      setLoading(false)
    }
  }

  if (loading) return <LoadingSpinner />

  const ingresoPeriodo = ingresos
    ? periodoIngresos === 'hoy'
      ? ingresos.ingresos_hoy
      : periodoIngresos === 'semana'
      ? ingresos.ingresos_semana
      : ingresos.ingresos_mes
    : 0

  const ticketsPeriodo = ingresos
    ? periodoIngresos === 'hoy'
      ? ingresos.tickets_hoy
      : periodoIngresos === 'semana'
      ? ingresos.tickets_semana
      : ingresos.tickets_mes
    : 0

  const totalSaldoPendiente = sinRecoger.reduce((sum, t) => sum + Number(t.saldo_pendiente), 0)

  return (
    <div className="max-w-6xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-ctz-gray-900">Métricas</h1>
        <p className="text-sm text-ctz-gray-500 mt-1">
          {format(new Date(), "EEEE d 'de' MMMM, yyyy", { locale: es })}
        </p>
      </div>

      {/* ══════════════════════════════════════════════════════ */}
      {/* SECCIÓN 1: INGRESOS */}
      {/* ══════════════════════════════════════════════════════ */}
      <div className="bg-white rounded-2xl border border-ctz-gray-200 p-6 mb-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-base font-semibold text-ctz-gray-900 flex items-center gap-2">
            <DollarSign size={18} className="text-ctz-green" />
            Ingresos
          </h2>
          <div className="flex bg-ctz-gray-100 rounded-lg p-0.5">
            {(['hoy', 'semana', 'mes'] as const).map((p) => (
              <button
                key={p}
                onClick={() => setPeriodoIngresos(p)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  periodoIngresos === p
                    ? 'bg-white text-ctz-gray-900 shadow-sm'
                    : 'text-ctz-gray-500 hover:text-ctz-gray-700'
                }`}
              >
                {p === 'hoy' ? 'Hoy' : p === 'semana' ? 'Semana' : 'Mes'}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div>
            <p className="text-sm text-ctz-gray-500 mb-1">
              Ingresos {periodoIngresos === 'hoy' ? 'del día' : periodoIngresos === 'semana' ? 'de la semana' : 'del mes'}
            </p>
            <p className="text-3xl font-bold text-ctz-green">
              ${Number(ingresoPeriodo).toLocaleString('es-MX', { minimumFractionDigits: 2 })}
            </p>
          </div>
          <div>
            <p className="text-sm text-ctz-gray-500 mb-1">Tickets recibidos</p>
            <p className="text-3xl font-bold text-ctz-gray-900">{ticketsPeriodo}</p>
          </div>
          <div>
            <p className="text-sm text-ctz-gray-500 mb-1">Ticket promedio</p>
            <p className="text-3xl font-bold text-ctz-gray-900">
              ${ticketsPeriodo > 0
                ? (Number(ingresoPeriodo) / Number(ticketsPeriodo)).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
                : '0.00'}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* ══════════════════════════════════════════════════════ */}
        {/* SECCIÓN 2: CARGA POR TÉCNICO */}
        {/* ══════════════════════════════════════════════════════ */}
        <div className="bg-white rounded-2xl border border-ctz-gray-200 p-6">
          <h2 className="text-base font-semibold text-ctz-gray-900 flex items-center gap-2 mb-5">
            <Users size={18} className="text-ctz-blue" />
            Carga por técnico
          </h2>

          {tecnicos.length === 0 ? (
            <p className="text-sm text-ctz-gray-500">No hay técnicos registrados.</p>
          ) : (
            <div className="space-y-4">
              {tecnicos.map((t) => {
                const maxBar = Math.max(...tecnicos.map(x => Number(x.tickets_activos) + Number(x.tickets_listos)), 1)

                return (
                  <div key={t.tecnico_id}>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-sm font-medium text-ctz-gray-900">{t.tecnico_nombre}</span>
                      <span className="text-xs text-ctz-gray-500">
                        {t.tickets_activos} activos · {t.tickets_listos} listos
                      </span>
                    </div>
                    {/* Barra */}
                    <div className="h-3 bg-ctz-gray-100 rounded-full overflow-hidden">
                      <div className="h-full rounded-full flex">
                        {Number(t.tickets_activos) > 0 && (
                          <div
                            className="bg-ctz-blue transition-all"
                            style={{ width: `${(Number(t.tickets_activos) / maxBar) * 100}%` }}
                          />
                        )}
                        {Number(t.tickets_listos) > 0 && (
                          <div
                            className="bg-ctz-green transition-all"
                            style={{ width: `${(Number(t.tickets_listos) / maxBar) * 100}%` }}
                          />
                        )}
                      </div>
                    </div>
                    <div className="flex justify-between mt-1">
                      <span className="text-[11px] text-ctz-gray-500">
                        {t.entregados_mes} entregados este mes
                      </span>
                      <span className="text-[11px] text-ctz-green font-medium">
                        ${Number(t.ingresos_generados_mes).toLocaleString('es-MX')}
                      </span>
                    </div>
                  </div>
                )
              })}

              <div className="flex items-center gap-4 pt-2 border-t border-ctz-gray-100 text-[11px] text-ctz-gray-500">
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-ctz-blue" /> Activos
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-ctz-green" /> Listos
                </span>
              </div>
            </div>
          )}
        </div>

        {/* ══════════════════════════════════════════════════════ */}
        {/* SECCIÓN 3: TIEMPO PROMEDIO DE REPARACIÓN */}
        {/* ══════════════════════════════════════════════════════ */}
        <div className="bg-white rounded-2xl border border-ctz-gray-200 p-6">
          <h2 className="text-base font-semibold text-ctz-gray-900 flex items-center gap-2 mb-5">
            <Clock size={18} className="text-ctz-orange" />
            Tiempo de reparación
          </h2>

          {tiempo && Number(tiempo.total_entregados) > 0 ? (
            <div className="space-y-6">
              {/* Número grande */}
              <div className="text-center py-4">
                <p className="text-5xl font-bold text-ctz-gray-900">
                  {tiempo.promedio_dias}
                </p>
                <p className="text-sm text-ctz-gray-500 mt-2">días en promedio</p>
              </div>

              {/* Min/Max */}
              <div className="grid grid-cols-3 gap-4 text-center pt-4 border-t border-ctz-gray-100">
                <div>
                  <p className="text-lg font-bold text-ctz-green">{tiempo.minimo_dias}</p>
                  <p className="text-xs text-ctz-gray-500">Mínimo</p>
                </div>
                <div>
                  <p className="text-lg font-bold text-ctz-gray-900">{tiempo.promedio_dias}</p>
                  <p className="text-xs text-ctz-gray-500">Promedio</p>
                </div>
                <div>
                  <p className="text-lg font-bold text-ctz-red">{tiempo.maximo_dias}</p>
                  <p className="text-xs text-ctz-gray-500">Máximo</p>
                </div>
              </div>

              <p className="text-xs text-ctz-gray-500 text-center">
                Basado en {tiempo.total_entregados} tickets entregados en los últimos 90 días
              </p>
            </div>
          ) : (
            <div className="text-center py-8">
              <Clock size={32} className="mx-auto text-ctz-gray-300 mb-3" />
              <p className="text-sm text-ctz-gray-500">
                Aún no hay suficientes tickets entregados para calcular promedios.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════ */}
      {/* SECCIÓN 4: EQUIPOS SIN RECOGER */}
      {/* ══════════════════════════════════════════════════════ */}
      <div className="bg-white rounded-2xl border border-ctz-gray-200 p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-base font-semibold text-ctz-gray-900 flex items-center gap-2">
            <AlertTriangle size={18} className="text-ctz-red" />
            Equipos listos sin recoger ({sinRecoger.length})
          </h2>
          {totalSaldoPendiente > 0 && (
            <div className="text-right">
              <p className="text-xs text-ctz-gray-500">Dinero pendiente total</p>
              <p className="text-lg font-bold text-ctz-orange">
                ${totalSaldoPendiente.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
              </p>
            </div>
          )}
        </div>

        {sinRecoger.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-sm text-ctz-gray-500">
              No hay equipos esperando ser recogidos. ¡Todo al día!
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-ctz-gray-200">
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-ctz-gray-500 uppercase tracking-wider">Folio</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-ctz-gray-500 uppercase tracking-wider">Cliente</th>
                  <th className="text-left px-4 py-2.5 text-xs font-semibold text-ctz-gray-500 uppercase tracking-wider">Dispositivo</th>
                  <th className="text-center px-4 py-2.5 text-xs font-semibold text-ctz-gray-500 uppercase tracking-wider">Días esperando</th>
                  <th className="text-right px-4 py-2.5 text-xs font-semibold text-ctz-gray-500 uppercase tracking-wider">Saldo</th>
                  <th className="px-4 py-2.5"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ctz-gray-100">
                {sinRecoger.map((t) => (
                  <tr key={t.folio} className="hover:bg-ctz-gray-50 transition-colors">
                    <td className="px-4 py-3">
                      <Link
                        to={`/tickets/${t.folio}`}
                        className="font-mono text-sm font-medium text-ctz-blue hover:underline"
                      >
                        {t.folio}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-sm text-ctz-gray-900">{t.cliente_nombre}</p>
                      <p className="text-xs text-ctz-gray-500">{t.cliente_telefono}</p>
                    </td>
                    <td className="px-4 py-3 text-sm text-ctz-gray-700">
                      {t.tipo_dispositivo} {t.marca ?? ''}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
                        Number(t.dias_esperando) >= 7
                          ? 'bg-ctz-red-light text-ctz-red'
                          : Number(t.dias_esperando) >= 3
                          ? 'bg-ctz-orange-light text-ctz-orange'
                          : 'bg-ctz-gray-100 text-ctz-gray-700'
                      }`}>
                        {t.dias_esperando} días
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {Number(t.saldo_pendiente) > 0 ? (
                        <span className="text-sm font-medium text-ctz-orange">
                          ${Number(t.saldo_pendiente).toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                        </span>
                      ) : (
                        <span className="text-sm text-ctz-green">Pagado</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <a
                        href={`https://wa.me/${t.cliente_telefono}?text=${encodeURIComponent(
                          `Hola ${t.cliente_nombre}, tu equipo (folio ${t.folio}) lleva ${t.dias_esperando} días listo para recoger. Te esperamos en CTZ.`
                        )}`}
                        target="_blank"
                        rel="noopener"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#25D366]/10 text-[#25D366] text-xs font-medium rounded-lg hover:bg-[#25D366]/20 transition-colors"
                        title="Enviar recordatorio por WhatsApp"
                      >
                        <Phone size={12} />
                        Avisar
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
