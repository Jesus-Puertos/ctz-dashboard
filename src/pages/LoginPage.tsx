import { useState } from 'react'
import { Wrench } from 'lucide-react'

interface Props {
  onSignIn: (email: string, password: string) => Promise<void>
}

export function LoginPage({ onSignIn }: Props) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await onSignIn(email, password)
    } catch (err: any) {
      setError(err.message || 'Error al iniciar sesión')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-ctz-gray-50 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-ctz-blue flex items-center justify-center mx-auto mb-4">
            <Wrench size={28} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold text-ctz-gray-900">CTZ</h1>
          <p className="text-sm text-ctz-gray-500 mt-1">Centro de Tecnología Zongolica</p>
        </div>

        {/* Form */}
        <div className="bg-white rounded-2xl border border-ctz-gray-200 p-6 shadow-sm">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-ctz-gray-700 mb-1.5">
                Correo electrónico
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoFocus
                className="w-full px-3 py-2.5 bg-ctz-gray-50 border border-ctz-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-ctz-blue/30 focus:border-ctz-blue transition-all"
                placeholder="tecnico@ctz.com"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-ctz-gray-700 mb-1.5">
                Contraseña
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full px-3 py-2.5 bg-ctz-gray-50 border border-ctz-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-ctz-blue/30 focus:border-ctz-blue transition-all"
                placeholder="••••••••"
              />
            </div>

            {error && (
              <div className="text-sm text-ctz-red bg-ctz-red-light px-3 py-2 rounded-lg">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-ctz-blue text-white font-medium rounded-xl hover:bg-ctz-blue-dark disabled:opacity-50 transition-colors cursor-pointer"
            >
              {loading ? 'Ingresando...' : 'Ingresar'}
            </button>
          </form>
        </div>

        <p className="text-center text-xs text-ctz-gray-500 mt-6">
          Sistema interno CTZ &middot; v2.0
        </p>
      </div>
    </div>
  )
}
