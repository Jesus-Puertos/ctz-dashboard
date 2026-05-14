import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { StatusBadge } from '../components/ui/StatusBadge'
import { StatusTimeline } from '../components/ui/StatusTimeline'
import { LoadingSpinner } from '../components/ui/LoadingSpinner'
import type { ConsultaPublica } from '../types/database'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { Search, Wrench } from 'lucide-react'
import { useEffect } from 'react'

export function ConsultaPage() {
  const [searchParams] = useSearchParams()
  const [folioInput, setFolioInput] = useState(searchParams.get('folio') ?? '')
  const [resultado, setResultado] = useState<ConsultaPublica | null>(null)
  const [loading, setLoading] = useState(false)
  const [buscado, setBuscado] = useState(false)

  // Auto-buscar si viene folio en la URL
  useEffect(() => {
    const f = searchParams.get('folio')
    if (f) {
      setFolioInput(f)
      buscar(f)
    }
  }, [])

  async function buscar(folio?: string) {
    const term = (folio ?? folioInput).trim().toUpperCase()
    if (!term) return
    setLoading(true)
    setBuscado(true)

    const { data } = await supabase.rpc('consulta_publica_folio', { folio_buscar: term })
    setResultado(data as ConsultaPublica | null)
    setLoading(false)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    buscar()
  }

  return (
    <div className="min-h-screen bg-ctz-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-ctz-gray-200 px-4 py-4">
        <div className="max-w-lg mx-auto flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-ctz-blue flex items-center justify-center">
            <Wrench size={18} className="text-white" />
          </div>
          <div>
            <h1 className="text-base font-bold text-ctz-gray-900 leading-none">CTZ</h1>
            <p className="text-[11px] text-ctz-gray-500">Consulta de reparación</p>
          </div>
        </div>
      </header>

      <div className="max-w-lg mx-auto px-4 py-8">
        {/* Búsqueda */}
        <div className="text-center mb-8">
          <h2 className="text-xl font-bold text-ctz-gray-900 mb-2">Consulta tu equipo</h2>
          <p className="text-sm text-ctz-gray-500">
            Ingresa tu folio para ver el estado de tu reparación
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex gap-2 mb-8">
          <div className="relative flex-1">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-ctz-gray-500" />
            <input
              type="text"
              value={folioInput}
              onChange={(e) => setFolioInput(e.target.value.toUpperCase())}
              placeholder="CTZ-260326-0001"
              className="w-full pl-10 pr-4 py-3 bg-white border border-ctz-gray-200 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-ctz-blue/30 focus:border-ctz-blue transition-all"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !folioInput.trim()}
            className="px-5 py-3 bg-ctz-blue text-white font-medium rounded-xl hover:bg-ctz-blue-dark disabled:opacity-50 transition-colors cursor-pointer"
          >
            Buscar
          </button>
        </form>

        {/* Resultado */}
        {loading && <LoadingSpinner />}

        {buscado && !loading && resultado && !resultado.encontrado && (
          <div className="bg-white rounded-2xl border border-ctz-gray-200 p-8 text-center">
            <p className="text-ctz-gray-500">No se encontró ningún ticket con ese folio.</p>
            <p className="text-sm text-ctz-gray-500 mt-1">Verifica que el folio sea correcto.</p>
          </div>
        )}

        {resultado?.encontrado && (
          <div className="space-y-4">
            {/* Estado principal */}
            <div className="bg-white rounded-2xl border border-ctz-gray-200 p-6 text-center">
              <p className="font-mono text-lg font-bold text-ctz-blue mb-3">{resultado.folio}</p>
              <StatusBadge estado={resultado.estado!} size="md" />
              <p className="text-sm text-ctz-gray-500 mt-3">
                {resultado.tipo_dispositivo} {resultado.marca ?? ''} {resultado.modelo ?? ''}
              </p>
            </div>

            {/* Detalles */}
            <div className="bg-white rounded-2xl border border-ctz-gray-200 p-5 space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-ctz-gray-500">Fecha de recepción</span>
                <span className="font-medium">
                  {resultado.fecha_recepcion
                    ? format(new Date(resultado.fecha_recepcion), "d 'de' MMMM yyyy", { locale: es })
                    : '—'}
                </span>
              </div>
              {resultado.fecha_promesa && (
                <div className="flex justify-between">
                  <span className="text-ctz-gray-500">Fecha estimada de entrega</span>
                  <span className="font-medium">
                    {format(new Date(resultado.fecha_promesa + 'T12:00:00'), "d 'de' MMMM yyyy", { locale: es })}
                  </span>
                </div>
              )}
              {(resultado.costo_estimado || resultado.costo_final) && (
                <div className="flex justify-between">
                  <span className="text-ctz-gray-500">Costo</span>
                  <span className="font-medium">
                    ${(resultado.costo_final ?? resultado.costo_estimado ?? 0).toFixed(2)}
                  </span>
                </div>
              )}
              {resultado.saldo_pendiente != null && resultado.saldo_pendiente > 0 && (
                <div className="flex justify-between">
                  <span className="text-ctz-gray-500">Saldo pendiente</span>
                  <span className="font-medium text-ctz-orange">${resultado.saldo_pendiente.toFixed(2)}</span>
                </div>
              )}
              {resultado.tecnico && (
                <div className="flex justify-between">
                  <span className="text-ctz-gray-500">Técnico</span>
                  <span className="font-medium">{resultado.tecnico}</span>
                </div>
              )}
            </div>

            {/* Timeline */}
            {resultado.historial && resultado.historial.length > 0 && (
              <div className="bg-white rounded-2xl border border-ctz-gray-200 p-5">
                <h3 className="text-sm font-semibold text-ctz-gray-900 mb-4">Historial</h3>
                <StatusTimeline
                  historial={resultado.historial}
                  estadoActual={resultado.estado!}
                />
              </div>
            )}
          </div>
        )}

        <p className="text-center text-xs text-ctz-gray-500 mt-10">
          Centro de Tecnología Zongolica &middot; CTZ
        </p>
      </div>
    </div>
  )
}
