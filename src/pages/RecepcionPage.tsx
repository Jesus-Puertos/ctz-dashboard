import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { FolioDisplay } from '../components/ui/FolioDisplay'
import { TIPOS_DISPOSITIVO, type Cliente, type Tecnico, type Ticket } from '../types/database'
import { Search, UserPlus, Camera, Save, RotateCcw } from 'lucide-react'

type Step = 'cliente' | 'dispositivo' | 'evidencia' | 'confirmacion'

export function RecepcionPage() {
  const [step, setStep] = useState<Step>('cliente')

  // ── Cliente ──
  const [busquedaTel, setBusquedaTel] = useState('')
  const [clienteEncontrado, setClienteEncontrado] = useState<Cliente | null>(null)
  const [clienteNuevo, setClienteNuevo] = useState(false)
  const [clienteForm, setClienteForm] = useState({ nombre: '', telefono: '', telefono_alt: '', email: '' })
  const [clienteId, setClienteId] = useState<string | null>(null)

  // ── Dispositivo ──
  const [dispositivo, setDispositivo] = useState({
    tipo_dispositivo: 'Celular',
    marca: '',
    modelo: '',
    numero_serie: '',
    color: '',
    accesorios: '',
    falla_reportada: '',
    costo_estimado: '',
    anticipo: '',
    fecha_promesa: '',
    observaciones: '',
  })

  // ── Técnicos ──
  const [tecnicos, setTecnicos] = useState<Tecnico[]>([])
  const [tecnicoId, setTecnicoId] = useState('')

  // ── Evidencia ──
  const [fotos, setFotos] = useState<File[]>([])
  const [previews, setPreviews] = useState<string[]>([])

  // ── Resultado ──
  const [folioGenerado, setFolioGenerado] = useState<string | null>(null)
  const [_ticketCreado, setTicketCreado] = useState<Ticket | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    supabase.from('tecnicos').select('*').eq('activo', true)
      .then(({ data }) => setTecnicos(data ?? []))
  }, [])

  // ── Buscar cliente por teléfono ──
  const buscarCliente = async () => {
    if (!busquedaTel.trim()) return
    setError('')
    const { data } = await supabase
      .from('clientes')
      .select('*')
      .eq('telefono', busquedaTel.trim())
      .maybeSingle()

    if (data) {
      setClienteEncontrado(data as Cliente)
      setClienteId(data.id)
      setClienteNuevo(false)
    } else {
      setClienteEncontrado(null)
      setClienteNuevo(true)
      setClienteForm((f) => ({ ...f, telefono: busquedaTel.trim() }))
    }
  }

  // ── Crear cliente nuevo ──
  const crearCliente = async () => {
    if (!clienteForm.nombre || !clienteForm.telefono) {
      setError('Nombre y teléfono son obligatorios')
      return
    }
    setLoading(true)
    setError('')
    const { data, error: err } = await supabase
      .from('clientes')
      .insert({
        nombre: clienteForm.nombre,
        telefono: clienteForm.telefono,
        telefono_alt: clienteForm.telefono_alt || null,
        email: clienteForm.email || null,
      })
      .select()
      .single()

    setLoading(false)
    if (err) { setError(err.message); return }
    setClienteId(data.id)
    setClienteEncontrado(data as Cliente)
    setClienteNuevo(false)
  }

  // ── Avanzar a paso dispositivo ──
  const confirmarCliente = () => {
    if (!clienteId) { setError('Primero selecciona o registra un cliente'); return }
    setStep('dispositivo')
  }

  // ── Avanzar a paso evidencia ──
  const confirmarDispositivo = () => {
    if (!dispositivo.falla_reportada.trim()) { setError('Describe la falla reportada'); return }
    setError('')
    setStep('evidencia')
  }

  // ── Manejar fotos ──
  const handleFotos = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? [])
    setFotos((prev) => [...prev, ...files])
    files.forEach((f) => {
      const reader = new FileReader()
      reader.onload = (ev) => setPreviews((p) => [...p, ev.target?.result as string])
      reader.readAsDataURL(f)
    })
  }

  const removeFoto = (i: number) => {
    setFotos((prev) => prev.filter((_, idx) => idx !== i))
    setPreviews((prev) => prev.filter((_, idx) => idx !== i))
  }

  // ── Guardar todo ──
  const guardarTicket = async () => {
    setLoading(true)
    setError('')
    try {
      // 1. Crear ticket (el folio se genera automáticamente por trigger)
      const { data: ticket, error: ticketErr } = await supabase
        .from('tickets')
        .insert({
          cliente_id: clienteId!,
          tipo_dispositivo: dispositivo.tipo_dispositivo,
          marca: dispositivo.marca || null,
          modelo: dispositivo.modelo || null,
          numero_serie: dispositivo.numero_serie || null,
          color: dispositivo.color || null,
          accesorios: dispositivo.accesorios || null,
          falla_reportada: dispositivo.falla_reportada,
          tecnico_id: tecnicoId || null,
          costo_estimado: dispositivo.costo_estimado ? parseFloat(dispositivo.costo_estimado) : null,
          anticipo: dispositivo.anticipo ? parseFloat(dispositivo.anticipo) : null,
          fecha_promesa: dispositivo.fecha_promesa || null,
          observaciones: dispositivo.observaciones || null,
        })
        .select()
        .single()

      if (ticketErr) throw ticketErr

      // 2. Subir fotos a Supabase Storage y registrar en evidencias
      for (const foto of fotos) {
        const ext = foto.name.split('.').pop()
        const path = `${ticket.folio}/${Date.now()}.${ext}`

        const { error: uploadErr } = await supabase.storage
          .from('evidencias')
          .upload(path, foto, { contentType: foto.type })

        if (!uploadErr) {
          const { data: urlData } = supabase.storage
            .from('evidencias')
            .getPublicUrl(path)

          await supabase.from('evidencias').insert({
            ticket_id: ticket.id,
            tipo: 'foto',
            thumbnail_url: urlData.publicUrl,
            momento: 'recepcion',
            descripcion: 'Foto de recepción',
          })
        }
      }

      // 3. Registrar anticipo como pago si aplica
      if (dispositivo.anticipo && parseFloat(dispositivo.anticipo) > 0) {
        await supabase.from('pagos').insert({
          ticket_id: ticket.id,
          monto: parseFloat(dispositivo.anticipo),
          metodo: 'efectivo',
          concepto: 'anticipo',
        })
      }

      setTicketCreado(ticket as Ticket)
      setFolioGenerado(ticket.folio)
      setStep('confirmacion')
    } catch (err: any) {
      setError(err.message || 'Error al guardar')
    } finally {
      setLoading(false)
    }
  }

  // ── Nuevo ticket (reset) ──
  const nuevoTicket = () => {
    setStep('cliente')
    setClienteEncontrado(null)
    setClienteNuevo(false)
    setClienteId(null)
    setClienteForm({ nombre: '', telefono: '', telefono_alt: '', email: '' })
    setBusquedaTel('')
    setDispositivo({
      tipo_dispositivo: 'Celular', marca: '', modelo: '', numero_serie: '',
      color: '', accesorios: '', falla_reportada: '', costo_estimado: '',
      anticipo: '', fecha_promesa: '', observaciones: '',
    })
    setTecnicoId('')
    setFotos([])
    setPreviews([])
    setFolioGenerado(null)
    setTicketCreado(null)
    setError('')
  }

  // ── Estilos compartidos ──
  const inputClass = 'w-full px-3 py-2.5 bg-ctz-gray-50 border border-ctz-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-ctz-blue/30 focus:border-ctz-blue transition-all'
  const labelClass = 'block text-sm font-medium text-ctz-gray-700 mb-1.5'

  // ══════════════════════════════════════
  // PASO: CONFIRMACIÓN (folio generado)
  // ══════════════════════════════════════
  if (step === 'confirmacion' && folioGenerado) {
    return (
      <div className="max-w-lg mx-auto">
        <div className="text-center mb-6">
          <div className="w-16 h-16 rounded-full bg-ctz-green-light flex items-center justify-center mx-auto mb-4">
            <Save size={28} className="text-ctz-green" />
          </div>
          <h1 className="text-2xl font-bold text-ctz-gray-900">Equipo registrado</h1>
          <p className="text-sm text-ctz-gray-500 mt-1">El ticket se creó exitosamente</p>
        </div>

        <FolioDisplay
          folio={folioGenerado}
          clienteTelefono={clienteEncontrado?.telefono}
          onEnviarWhatsApp={() => {
            // TODO: integrar n8n webhook para enviar WhatsApp
            const msg = `Hola ${clienteEncontrado?.nombre}, recibimos tu equipo. Tu folio es: ${folioGenerado}`
            window.open(`https://wa.me/${clienteEncontrado?.telefono}?text=${encodeURIComponent(msg)}`, '_blank')
          }}
        />

        <div className="mt-6 bg-white rounded-2xl border border-ctz-gray-200 p-5 space-y-2">
          <p className="text-sm"><span className="font-medium">Cliente:</span> {clienteEncontrado?.nombre}</p>
          <p className="text-sm"><span className="font-medium">Dispositivo:</span> {dispositivo.tipo_dispositivo} {dispositivo.marca} {dispositivo.modelo}</p>
          <p className="text-sm"><span className="font-medium">Falla:</span> {dispositivo.falla_reportada}</p>
          {dispositivo.costo_estimado && (
            <p className="text-sm"><span className="font-medium">Costo estimado:</span> ${dispositivo.costo_estimado}</p>
          )}
          {dispositivo.anticipo && parseFloat(dispositivo.anticipo) > 0 && (
            <p className="text-sm"><span className="font-medium">Anticipo:</span> ${dispositivo.anticipo}</p>
          )}
          <p className="text-sm"><span className="font-medium">Fotos:</span> {fotos.length} capturadas</p>
        </div>

        <button
          onClick={nuevoTicket}
          className="w-full mt-6 py-3 bg-ctz-blue text-white font-medium rounded-xl hover:bg-ctz-blue-dark transition-colors cursor-pointer flex items-center justify-center gap-2"
        >
          <RotateCcw size={18} />
          Registrar otro equipo
        </button>
      </div>
    )
  }

  // ══════════════════════════════════════
  // STEPPER
  // ══════════════════════════════════════
  const steps: { key: Step; label: string }[] = [
    { key: 'cliente', label: 'Cliente' },
    { key: 'dispositivo', label: 'Dispositivo' },
    { key: 'evidencia', label: 'Evidencia' },
  ]

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold text-ctz-gray-900 mb-1">Recepción de equipo</h1>
      <p className="text-sm text-ctz-gray-500 mb-6">Registra un nuevo dispositivo para reparación</p>

      {/* Stepper */}
      <div className="flex items-center gap-2 mb-8">
        {steps.map((s, i) => (
          <div key={s.key} className="flex items-center gap-2">
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                step === s.key
                  ? 'bg-ctz-blue text-white'
                  : steps.findIndex((x) => x.key === step) > i
                  ? 'bg-ctz-green text-white'
                  : 'bg-ctz-gray-200 text-ctz-gray-500'
              }`}
            >
              {i + 1}
            </div>
            <span className={`text-sm ${step === s.key ? 'font-medium text-ctz-gray-900' : 'text-ctz-gray-500'}`}>
              {s.label}
            </span>
            {i < steps.length - 1 && <div className="w-8 h-px bg-ctz-gray-300" />}
          </div>
        ))}
      </div>

      {error && (
        <div className="mb-4 text-sm text-ctz-red bg-ctz-red-light px-4 py-2.5 rounded-xl">
          {error}
        </div>
      )}

      {/* ── PASO 1: CLIENTE ── */}
      {step === 'cliente' && (
        <div className="bg-white rounded-2xl border border-ctz-gray-200 p-6 space-y-5">
          <h2 className="text-lg font-semibold text-ctz-gray-900">Datos del cliente</h2>

          {/* Buscar */}
          <div>
            <label className={labelClass}>Buscar por teléfono</label>
            <div className="flex gap-2">
              <input
                type="tel"
                value={busquedaTel}
                onChange={(e) => setBusquedaTel(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && buscarCliente()}
                placeholder="228..."
                className={inputClass}
              />
              <button
                onClick={buscarCliente}
                className="px-4 py-2.5 bg-ctz-blue text-white rounded-xl hover:bg-ctz-blue-dark transition-colors cursor-pointer flex items-center gap-2 whitespace-nowrap"
              >
                <Search size={16} />
                Buscar
              </button>
            </div>
          </div>

          {/* Cliente encontrado */}
          {clienteEncontrado && !clienteNuevo && (
            <div className="bg-ctz-green-light border border-ctz-green/20 rounded-xl p-4">
              <p className="text-sm font-medium text-ctz-green mb-1">Cliente encontrado</p>
              <p className="text-sm text-ctz-gray-900">{clienteEncontrado.nombre}</p>
              <p className="text-xs text-ctz-gray-500">{clienteEncontrado.telefono}</p>
            </div>
          )}

          {/* Formulario nuevo cliente */}
          {clienteNuevo && (
            <div className="border border-ctz-orange/20 bg-ctz-orange-light rounded-xl p-4 space-y-3">
              <div className="flex items-center gap-2 mb-2">
                <UserPlus size={16} className="text-ctz-orange" />
                <p className="text-sm font-medium text-ctz-orange">Cliente nuevo — completar datos</p>
              </div>
              <div>
                <label className={labelClass}>Nombre completo *</label>
                <input
                  value={clienteForm.nombre}
                  onChange={(e) => setClienteForm((f) => ({ ...f, nombre: e.target.value }))}
                  className={inputClass}
                  placeholder="Juan Pérez López"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelClass}>Teléfono *</label>
                  <input
                    value={clienteForm.telefono}
                    onChange={(e) => setClienteForm((f) => ({ ...f, telefono: e.target.value }))}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Teléfono alt.</label>
                  <input
                    value={clienteForm.telefono_alt}
                    onChange={(e) => setClienteForm((f) => ({ ...f, telefono_alt: e.target.value }))}
                    className={inputClass}
                  />
                </div>
              </div>
              <div>
                <label className={labelClass}>Email (opcional)</label>
                <input
                  type="email"
                  value={clienteForm.email}
                  onChange={(e) => setClienteForm((f) => ({ ...f, email: e.target.value }))}
                  className={inputClass}
                />
              </div>
              <button
                onClick={crearCliente}
                disabled={loading}
                className="w-full py-2.5 bg-ctz-orange text-white font-medium rounded-xl hover:opacity-90 disabled:opacity-50 transition-colors cursor-pointer"
              >
                {loading ? 'Guardando...' : 'Registrar cliente'}
              </button>
            </div>
          )}

          <div className="pt-2">
            <button
              onClick={confirmarCliente}
              disabled={!clienteId}
              className="w-full py-3 bg-ctz-blue text-white font-medium rounded-xl hover:bg-ctz-blue-dark disabled:opacity-40 transition-colors cursor-pointer"
            >
              Continuar →
            </button>
          </div>
        </div>
      )}

      {/* ── PASO 2: DISPOSITIVO ── */}
      {step === 'dispositivo' && (
        <div className="bg-white rounded-2xl border border-ctz-gray-200 p-6 space-y-4">
          <h2 className="text-lg font-semibold text-ctz-gray-900">Datos del dispositivo</h2>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Tipo de dispositivo *</label>
              <select
                value={dispositivo.tipo_dispositivo}
                onChange={(e) => setDispositivo((d) => ({ ...d, tipo_dispositivo: e.target.value }))}
                className={inputClass}
              >
                {TIPOS_DISPOSITIVO.map((t) => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className={labelClass}>Marca</label>
              <input
                value={dispositivo.marca}
                onChange={(e) => setDispositivo((d) => ({ ...d, marca: e.target.value }))}
                className={inputClass}
                placeholder="Samsung, Apple, HP..."
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Modelo</label>
              <input
                value={dispositivo.modelo}
                onChange={(e) => setDispositivo((d) => ({ ...d, modelo: e.target.value }))}
                className={inputClass}
                placeholder="Galaxy S23, iPhone 15..."
              />
            </div>
            <div>
              <label className={labelClass}>Color</label>
              <input
                value={dispositivo.color}
                onChange={(e) => setDispositivo((d) => ({ ...d, color: e.target.value }))}
                className={inputClass}
                placeholder="Negro, Blanco..."
              />
            </div>
          </div>

          <div>
            <label className={labelClass}>IMEI / Número de serie</label>
            <input
              value={dispositivo.numero_serie}
              onChange={(e) => setDispositivo((d) => ({ ...d, numero_serie: e.target.value }))}
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Accesorios entregados</label>
            <input
              value={dispositivo.accesorios}
              onChange={(e) => setDispositivo((d) => ({ ...d, accesorios: e.target.value }))}
              className={inputClass}
              placeholder="Cargador, funda, mica, caja..."
            />
          </div>

          <div>
            <label className={labelClass}>Falla reportada por el cliente *</label>
            <textarea
              value={dispositivo.falla_reportada}
              onChange={(e) => setDispositivo((d) => ({ ...d, falla_reportada: e.target.value }))}
              className={`${inputClass} min-h-[80px] resize-y`}
              placeholder="Describe la falla que reporta el cliente..."
            />
          </div>

          <div>
            <label className={labelClass}>Técnico asignado</label>
            <select
              value={tecnicoId}
              onChange={(e) => setTecnicoId(e.target.value)}
              className={inputClass}
            >
              <option value="">Sin asignar</option>
              {tecnicos.map((t) => <option key={t.id} value={t.id}>{t.nombre}</option>)}
            </select>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className={labelClass}>Costo estimado</label>
              <input
                type="number"
                value={dispositivo.costo_estimado}
                onChange={(e) => setDispositivo((d) => ({ ...d, costo_estimado: e.target.value }))}
                className={inputClass}
                placeholder="$0.00"
              />
            </div>
            <div>
              <label className={labelClass}>Anticipo</label>
              <input
                type="number"
                value={dispositivo.anticipo}
                onChange={(e) => setDispositivo((d) => ({ ...d, anticipo: e.target.value }))}
                className={inputClass}
                placeholder="$0.00"
              />
            </div>
            <div>
              <label className={labelClass}>Fecha promesa</label>
              <input
                type="date"
                value={dispositivo.fecha_promesa}
                onChange={(e) => setDispositivo((d) => ({ ...d, fecha_promesa: e.target.value }))}
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className={labelClass}>Observaciones internas</label>
            <textarea
              value={dispositivo.observaciones}
              onChange={(e) => setDispositivo((d) => ({ ...d, observaciones: e.target.value }))}
              className={`${inputClass} min-h-[60px] resize-y`}
              placeholder="Notas internas del técnico..."
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button
              onClick={() => setStep('cliente')}
              className="flex-1 py-3 bg-ctz-gray-100 text-ctz-gray-700 font-medium rounded-xl hover:bg-ctz-gray-200 transition-colors cursor-pointer"
            >
              ← Atrás
            </button>
            <button
              onClick={confirmarDispositivo}
              className="flex-1 py-3 bg-ctz-blue text-white font-medium rounded-xl hover:bg-ctz-blue-dark transition-colors cursor-pointer"
            >
              Continuar →
            </button>
          </div>
        </div>
      )}

      {/* ── PASO 3: EVIDENCIA ── */}
      {step === 'evidencia' && (
        <div className="bg-white rounded-2xl border border-ctz-gray-200 p-6 space-y-5">
          <h2 className="text-lg font-semibold text-ctz-gray-900">Evidencia fotográfica</h2>
          <p className="text-sm text-ctz-gray-500">Captura fotos del dispositivo como evidencia de recepción (mínimo 2 recomendadas).</p>

          {/* Upload area */}
          <label className="block border-2 border-dashed border-ctz-gray-300 rounded-xl p-8 text-center hover:border-ctz-blue/50 hover:bg-ctz-blue-light/30 transition-colors cursor-pointer">
            <Camera size={32} className="mx-auto text-ctz-gray-500 mb-2" />
            <p className="text-sm text-ctz-gray-700 font-medium">Tomar foto o seleccionar archivo</p>
            <p className="text-xs text-ctz-gray-500 mt-1">JPG, PNG — máx 5 MB cada uno</p>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              multiple
              onChange={handleFotos}
              className="hidden"
            />
          </label>

          {/* Preview grid */}
          {previews.length > 0 && (
            <div className="grid grid-cols-3 gap-3">
              {previews.map((src, i) => (
                <div key={i} className="relative group">
                  <img
                    src={src}
                    alt={`Foto ${i + 1}`}
                    className="w-full h-28 object-cover rounded-xl border border-ctz-gray-200"
                  />
                  <button
                    onClick={() => removeFoto(i)}
                    className="absolute top-1 right-1 w-6 h-6 bg-ctz-red text-white rounded-full text-xs font-bold opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}

          <p className="text-xs text-ctz-gray-500">{fotos.length} foto(s) capturada(s)</p>

          <div className="flex gap-3 pt-2">
            <button
              onClick={() => setStep('dispositivo')}
              className="flex-1 py-3 bg-ctz-gray-100 text-ctz-gray-700 font-medium rounded-xl hover:bg-ctz-gray-200 transition-colors cursor-pointer"
            >
              ← Atrás
            </button>
            <button
              onClick={guardarTicket}
              disabled={loading}
              className="flex-1 py-3 bg-ctz-green text-white font-medium rounded-xl hover:opacity-90 disabled:opacity-50 transition-colors cursor-pointer flex items-center justify-center gap-2"
            >
              <Save size={18} />
              {loading ? 'Guardando...' : 'Guardar y generar folio'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
