import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { StatusBadge } from '../components/ui/StatusBadge'
import { StatusTimeline } from '../components/ui/StatusTimeline'
import { FolioDisplay } from '../components/ui/FolioDisplay'
import { LoadingSpinner } from '../components/ui/LoadingSpinner'
import {
  TRANSICIONES_VALIDAS,
  ESTADO_CONFIG,
  type Ticket,
  type Cliente,
  type TicketHistorial,
  type Evidencia,
  type Pago,
  type Tecnico,
  type EstadoTicket,
} from '../types/database'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { ArrowLeft, Phone, DollarSign, Image, FileText } from 'lucide-react'

export function TicketDetailPage() {
  const { folio } = useParams<{ folio: string }>()
  const [ticket, setTicket] = useState<Ticket | null>(null)
  const [cliente, setCliente] = useState<Cliente | null>(null)
  const [tecnico, setTecnico] = useState<Tecnico | null>(null)
  const [historial, setHistorial] = useState<TicketHistorial[]>([])
  const [evidencias, setEvidencias] = useState<Evidencia[]>([])
  const [pagos, setPagos] = useState<Pago[]>([])
  const [loading, setLoading] = useState(true)
  const [cambioEstadoLoading, setCambioEstadoLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (folio) loadTicket()
  }, [folio])

  async function loadTicket() {
    setLoading(true)
    try {
      // Ticket
      const { data: t } = await supabase
        .from('tickets')
        .select('*')
        .eq('folio', folio!)
        .single()

      if (!t) { setError('Ticket no encontrado'); setLoading(false); return }
      setTicket(t as Ticket)

      // Paralelo: cliente, técnico, historial, evidencias, pagos
      const [cRes, tecRes, hRes, eRes, pRes] = await Promise.all([
        supabase.from('clientes').select('*').eq('id', t.cliente_id).single(),
        t.tecnico_id
          ? supabase.from('tecnicos').select('*').eq('id', t.tecnico_id).single()
          : Promise.resolve({ data: null }),
        supabase.from('ticket_historial').select('*').eq('ticket_id', t.id).order('created_at', { ascending: true }),
        supabase.from('evidencias').select('*').eq('ticket_id', t.id).order('created_at', { ascending: true }),
        supabase.from('pagos').select('*').eq('ticket_id', t.id).order('created_at', { ascending: true }),
      ])

      setCliente(cRes.data as Cliente)
      setTecnico(tecRes.data as Tecnico | null)
      setHistorial((hRes.data as TicketHistorial[]) ?? [])
      setEvidencias((eRes.data as Evidencia[]) ?? [])
      setPagos((pRes.data as Pago[]) ?? [])
    } finally {
      setLoading(false)
    }
  }

  const cambiarEstado = async (nuevoEstado: EstadoTicket) => {
    if (!ticket) return
    setCambioEstadoLoading(true)
    setError('')
    const { error: err } = await supabase
      .from('tickets')
      .update({ estado: nuevoEstado })
      .eq('id', ticket.id)

    if (err) {
      setError(err.message)
    } else {
      await loadTicket()
    }
    setCambioEstadoLoading(false)
  }

  if (loading) return <LoadingSpinner />
  if (!ticket || !cliente) return (
    <div className="text-center py-20">
      <p className="text-ctz-gray-500">Ticket no encontrado</p>
      <Link to="/tickets" className="text-ctz-blue text-sm mt-2 inline-block hover:underline">Volver a tickets</Link>
    </div>
  )

  const transicionesPosibles = TRANSICIONES_VALIDAS[ticket.estado]
  const totalPagado = pagos.reduce((sum, p) => sum + Number(p.monto), 0)
  const costoRef = Number(ticket.costo_final ?? ticket.costo_estimado ?? 0)
  const saldo = costoRef - totalPagado

  return (
    <div className="max-w-5xl">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <Link
          to="/tickets"
          className="p-2 hover:bg-ctz-gray-100 rounded-lg transition-colors"
        >
          <ArrowLeft size={20} className="text-ctz-gray-500" />
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="font-mono text-xl font-bold text-ctz-blue">{ticket.folio}</h1>
            <StatusBadge estado={ticket.estado} />
          </div>
          <p className="text-sm text-ctz-gray-500 mt-0.5">
            Recibido el {format(new Date(ticket.created_at), "d 'de' MMMM yyyy, h:mm a", { locale: es })}
          </p>
        </div>
      </div>

      {error && (
        <div className="mb-4 text-sm text-ctz-red bg-ctz-red-light px-4 py-2.5 rounded-xl">{error}</div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* ── Columna principal ── */}
        <div className="lg:col-span-2 space-y-6">
          {/* Folio compartible */}
          <FolioDisplay
            folio={ticket.folio}
            clienteTelefono={cliente.telefono}
            onEnviarWhatsApp={() => {
              const msg = `Hola ${cliente.nombre}, tu folio CTZ es: ${ticket.folio}. Consulta tu equipo en: https://ctz.vercel.app/consulta?folio=${ticket.folio}`
              window.open(`https://wa.me/${cliente.telefono}?text=${encodeURIComponent(msg)}`, '_blank')
            }}
          />

          {/* Datos del dispositivo */}
          <div className="bg-white rounded-2xl border border-ctz-gray-200 p-5">
            <h2 className="text-base font-semibold text-ctz-gray-900 mb-4 flex items-center gap-2">
              <FileText size={18} /> Dispositivo
            </h2>
            <div className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
              <div><span className="text-ctz-gray-500">Tipo:</span> <span className="font-medium">{ticket.tipo_dispositivo}</span></div>
              <div><span className="text-ctz-gray-500">Marca:</span> <span className="font-medium">{ticket.marca ?? '—'}</span></div>
              <div><span className="text-ctz-gray-500">Modelo:</span> <span className="font-medium">{ticket.modelo ?? '—'}</span></div>
              <div><span className="text-ctz-gray-500">Color:</span> <span className="font-medium">{ticket.color ?? '—'}</span></div>
              <div><span className="text-ctz-gray-500">Serie/IMEI:</span> <span className="font-medium">{ticket.numero_serie ?? '—'}</span></div>
              <div><span className="text-ctz-gray-500">Accesorios:</span> <span className="font-medium">{ticket.accesorios ?? '—'}</span></div>
            </div>

            <div className="mt-4 pt-4 border-t border-ctz-gray-100">
              <p className="text-sm text-ctz-gray-500 mb-1">Falla reportada</p>
              <p className="text-sm text-ctz-gray-900">{ticket.falla_reportada}</p>
            </div>

            {ticket.diagnostico && (
              <div className="mt-3 pt-3 border-t border-ctz-gray-100">
                <p className="text-sm text-ctz-gray-500 mb-1">Diagnóstico</p>
                <p className="text-sm text-ctz-gray-900">{ticket.diagnostico}</p>
              </div>
            )}

            {ticket.observaciones && (
              <div className="mt-3 pt-3 border-t border-ctz-gray-100">
                <p className="text-sm text-ctz-gray-500 mb-1">Observaciones internas</p>
                <p className="text-sm text-ctz-gray-900">{ticket.observaciones}</p>
              </div>
            )}
          </div>

          {/* Evidencias */}
          <div className="bg-white rounded-2xl border border-ctz-gray-200 p-5">
            <h2 className="text-base font-semibold text-ctz-gray-900 mb-4 flex items-center gap-2">
              <Image size={18} /> Evidencias ({evidencias.length})
            </h2>
            {evidencias.length === 0 ? (
              <p className="text-sm text-ctz-gray-500">Sin evidencia fotográfica aún.</p>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                {evidencias.map((e) => (
                  <div key={e.id} className="relative group">
                    {e.thumbnail_url ? (
                      <img
                        src={e.thumbnail_url}
                        alt={e.descripcion ?? 'Evidencia'}
                        className="w-full h-24 object-cover rounded-xl border border-ctz-gray-200"
                      />
                    ) : (
                      <div className="w-full h-24 bg-ctz-gray-100 rounded-xl flex items-center justify-center">
                        <Image size={20} className="text-ctz-gray-400" />
                      </div>
                    )}
                    <span className="absolute bottom-1 left-1 text-[10px] bg-black/60 text-white px-1.5 py-0.5 rounded">
                      {e.momento}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Pagos */}
          <div className="bg-white rounded-2xl border border-ctz-gray-200 p-5">
            <h2 className="text-base font-semibold text-ctz-gray-900 mb-4 flex items-center gap-2">
              <DollarSign size={18} /> Pagos
            </h2>
            <div className="grid grid-cols-3 gap-4 mb-4 text-center">
              <div>
                <p className="text-xs text-ctz-gray-500">Costo</p>
                <p className="text-lg font-bold text-ctz-gray-900">${costoRef.toFixed(2)}</p>
              </div>
              <div>
                <p className="text-xs text-ctz-gray-500">Pagado</p>
                <p className="text-lg font-bold text-ctz-green">${totalPagado.toFixed(2)}</p>
              </div>
              <div>
                <p className="text-xs text-ctz-gray-500">Saldo</p>
                <p className={`text-lg font-bold ${saldo > 0 ? 'text-ctz-orange' : 'text-ctz-gray-500'}`}>
                  ${saldo.toFixed(2)}
                </p>
              </div>
            </div>
            {pagos.length > 0 && (
              <div className="divide-y divide-ctz-gray-100">
                {pagos.map((p) => (
                  <div key={p.id} className="flex items-center justify-between py-2 text-sm">
                    <div>
                      <span className="font-medium capitalize">{p.concepto}</span>
                      <span className="text-ctz-gray-500 ml-2 capitalize">({p.metodo})</span>
                    </div>
                    <div className="text-right">
                      <span className="font-medium">${Number(p.monto).toFixed(2)}</span>
                      <p className="text-xs text-ctz-gray-500">
                        {format(new Date(p.created_at), 'd MMM yy', { locale: es })}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ── Sidebar derecho ── */}
        <div className="space-y-6">
          {/* Cliente */}
          <div className="bg-white rounded-2xl border border-ctz-gray-200 p-5">
            <h3 className="text-sm font-semibold text-ctz-gray-900 mb-3">Cliente</h3>
            <p className="text-sm font-medium text-ctz-gray-900">{cliente.nombre}</p>
            <a
              href={`tel:${cliente.telefono}`}
              className="inline-flex items-center gap-1.5 text-sm text-ctz-blue mt-1 hover:underline"
            >
              <Phone size={14} /> {cliente.telefono}
            </a>
            {tecnico && (
              <div className="mt-3 pt-3 border-t border-ctz-gray-100">
                <p className="text-xs text-ctz-gray-500">Técnico asignado</p>
                <p className="text-sm font-medium text-ctz-gray-900">{tecnico.nombre}</p>
              </div>
            )}
            {ticket.fecha_promesa && (
              <div className="mt-3 pt-3 border-t border-ctz-gray-100">
                <p className="text-xs text-ctz-gray-500">Fecha promesa</p>
                <p className="text-sm font-medium text-ctz-gray-900">
                  {format(new Date(ticket.fecha_promesa + 'T12:00:00'), "d 'de' MMMM yyyy", { locale: es })}
                </p>
              </div>
            )}
          </div>

          {/* Cambiar estado */}
          {transicionesPosibles.length > 0 && (
            <div className="bg-white rounded-2xl border border-ctz-gray-200 p-5">
              <h3 className="text-sm font-semibold text-ctz-gray-900 mb-3">Cambiar estado</h3>
              <div className="space-y-2">
                {transicionesPosibles.map((est) => {
                  const cfg = ESTADO_CONFIG[est]
                  return (
                    <button
                      key={est}
                      onClick={() => cambiarEstado(est)}
                      disabled={cambioEstadoLoading}
                      className="w-full text-left px-3 py-2.5 border rounded-xl text-sm font-medium hover:opacity-80 disabled:opacity-50 transition-all cursor-pointer"
                      style={{ color: cfg.color, borderColor: cfg.color, backgroundColor: cfg.bg }}
                    >
                      → {cfg.label}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* Timeline */}
          <div className="bg-white rounded-2xl border border-ctz-gray-200 p-5">
            <h3 className="text-sm font-semibold text-ctz-gray-900 mb-4">Historial</h3>
            {historial.length > 0 ? (
              <StatusTimeline
                historial={historial.map((h) => ({ estado: h.estado_nuevo, fecha: h.created_at }))}
                estadoActual={ticket.estado}
              />
            ) : (
              <p className="text-sm text-ctz-gray-500">Sin historial aún.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
