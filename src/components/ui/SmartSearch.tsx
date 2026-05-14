import { useState, useCallback } from 'react'
import { Search, X } from 'lucide-react'

interface Props {
  onSearch: (termino: string) => void
  placeholder?: string
  loading?: boolean
}

export function SmartSearch({ onSearch, placeholder, loading }: Props) {
  const [value, setValue] = useState('')

  const detectType = (text: string): string => {
    if (text.toUpperCase().startsWith('CTZ-')) return 'folio'
    if (/^\d{7,15}$/.test(text.trim())) return 'teléfono'
    return 'nombre'
  }

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault()
      if (value.trim()) onSearch(value.trim())
    },
    [value, onSearch]
  )

  const handleClear = () => {
    setValue('')
    onSearch('')
  }

  const tipo = value.trim() ? detectType(value.trim()) : null

  return (
    <form onSubmit={handleSubmit} className="relative w-full max-w-xl">
      <div className="relative">
        <Search
          size={18}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-ctz-gray-500"
        />
        <input
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={placeholder ?? 'Buscar por folio, teléfono o nombre...'}
          className="w-full pl-10 pr-20 py-2.5 bg-white border border-ctz-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-ctz-blue/30 focus:border-ctz-blue transition-all"
        />
        {value && (
          <button
            type="button"
            onClick={handleClear}
            className="absolute right-14 top-1/2 -translate-y-1/2 text-ctz-gray-500 hover:text-ctz-gray-700 cursor-pointer"
          >
            <X size={16} />
          </button>
        )}
        <button
          type="submit"
          disabled={!value.trim() || loading}
          className="absolute right-2 top-1/2 -translate-y-1/2 px-3 py-1.5 bg-ctz-blue text-white text-xs font-medium rounded-lg hover:bg-ctz-blue-dark disabled:opacity-50 transition-colors cursor-pointer"
        >
          {loading ? '...' : 'Buscar'}
        </button>
      </div>
      {tipo && (
        <p className="absolute -bottom-5 left-3 text-xs text-ctz-gray-500">
          Buscando por: <span className="font-medium text-ctz-blue">{tipo}</span>
        </p>
      )}
    </form>
  )
}
