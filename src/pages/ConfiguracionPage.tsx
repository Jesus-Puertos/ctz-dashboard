import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Tecnico } from '../types/database'
import { UserPlus, Check } from 'lucide-react'

export function ConfiguracionPage() {
  const [tecnicos, setTecnicos] = useState<Tecnico[]>([])
  const [nombre, setNombre] = useState('')
  const [telefono, setTelefono] = useState('')
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState('')

  useEffect(() => {
    loadTecnicos()
  }, [])

  async function loadTecnicos() {
    const { data } = await supabase.from('tecnicos').select('*').order('nombre')
    setTecnicos((data as Tecnico[]) ?? [])
  }

  const agregarTecnico = async () => {
    if (!nombre.trim()) return
    setLoading(true)
    await supabase.from('tecnicos').insert({ nombre: nombre.trim(), telefono: telefono.trim() || null })
    setNombre('')
    setTelefono('')
    setMsg('Técnico agregado')
    setTimeout(() => setMsg(''), 2000)
    await loadTecnicos()
    setLoading(false)
  }

  const toggleActivo = async (t: Tecnico) => {
    await supabase.from('tecnicos').update({ activo: !t.activo }).eq('id', t.id)
    await loadTecnicos()
  }

  const inputClass = 'w-full px-3 py-2.5 bg-ctz-gray-50 border border-ctz-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-ctz-blue/30 focus:border-ctz-blue transition-all'

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-ctz-gray-900 mb-1">Configuración</h1>
      <p className="text-sm text-ctz-gray-500 mb-8">Administra técnicos y ajustes del sistema</p>

      {/* Agregar técnico */}
      <div className="bg-white rounded-2xl border border-ctz-gray-200 p-6 mb-6">
        <h2 className="text-base font-semibold text-ctz-gray-900 mb-4">Agregar técnico</h2>
        <div className="grid grid-cols-2 gap-3 mb-3">
          <input
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Nombre del técnico"
            className={inputClass}
          />
          <input
            value={telefono}
            onChange={(e) => setTelefono(e.target.value)}
            placeholder="Teléfono (opcional)"
            className={inputClass}
          />
        </div>
        <button
          onClick={agregarTecnico}
          disabled={loading || !nombre.trim()}
          className="px-4 py-2.5 bg-ctz-blue text-white text-sm font-medium rounded-xl hover:bg-ctz-blue-dark disabled:opacity-50 transition-colors cursor-pointer flex items-center gap-2"
        >
          <UserPlus size={16} />
          Agregar
        </button>
        {msg && (
          <p className="text-sm text-ctz-green mt-2 flex items-center gap-1">
            <Check size={14} /> {msg}
          </p>
        )}
      </div>

      {/* Lista de técnicos */}
      <div className="bg-white rounded-2xl border border-ctz-gray-200">
        <div className="px-6 py-4 border-b border-ctz-gray-200">
          <h2 className="text-base font-semibold text-ctz-gray-900">
            Técnicos ({tecnicos.length})
          </h2>
        </div>
        <div className="divide-y divide-ctz-gray-100">
          {tecnicos.map((t) => (
            <div key={t.id} className="flex items-center justify-between px-6 py-3.5">
              <div>
                <p className={`text-sm font-medium ${t.activo ? 'text-ctz-gray-900' : 'text-ctz-gray-500 line-through'}`}>
                  {t.nombre}
                </p>
                {t.telefono && <p className="text-xs text-ctz-gray-500">{t.telefono}</p>}
              </div>
              <button
                onClick={() => toggleActivo(t)}
                className={`text-xs px-3 py-1 rounded-full font-medium transition-colors cursor-pointer ${
                  t.activo
                    ? 'bg-ctz-green-light text-ctz-green hover:bg-ctz-red-light hover:text-ctz-red'
                    : 'bg-ctz-gray-100 text-ctz-gray-500 hover:bg-ctz-green-light hover:text-ctz-green'
                }`}
              >
                {t.activo ? 'Activo' : 'Inactivo'}
              </button>
            </div>
          ))}
          {tecnicos.length === 0 && (
            <p className="px-6 py-8 text-center text-sm text-ctz-gray-500">
              No hay técnicos registrados. Agrega el primero arriba.
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
