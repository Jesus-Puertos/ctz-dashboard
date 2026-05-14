import { useState } from 'react'
import { Copy, Check, Send } from 'lucide-react'

interface Props {
  folio: string
  clienteTelefono?: string
  onEnviarWhatsApp?: () => void
}

export function FolioDisplay({ folio, onEnviarWhatsApp }: Props) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    await navigator.clipboard.writeText(folio)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="bg-ctz-blue-light border-2 border-ctz-blue/20 rounded-2xl p-6 text-center">
      <p className="text-sm text-ctz-gray-500 mb-1 font-medium">Folio generado</p>
      <p className="font-mono text-3xl font-bold text-ctz-blue tracking-wider mb-4">
        {folio}
      </p>
      <div className="flex items-center justify-center gap-3">
        <button
          onClick={handleCopy}
          className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-ctz-gray-200 rounded-lg text-sm font-medium text-ctz-gray-700 hover:bg-ctz-gray-100 transition-colors cursor-pointer"
        >
          {copied ? <Check size={16} className="text-ctz-green" /> : <Copy size={16} />}
          {copied ? 'Copiado' : 'Copiar folio'}
        </button>
        {onEnviarWhatsApp && (
          <button
            onClick={onEnviarWhatsApp}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#25D366] text-white rounded-lg text-sm font-medium hover:bg-[#20bd5a] transition-colors cursor-pointer"
          >
            <Send size={16} />
            Enviar por WhatsApp
          </button>
        )}
      </div>
    </div>
  )
}
