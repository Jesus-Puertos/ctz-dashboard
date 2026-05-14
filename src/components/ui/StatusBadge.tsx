import { ESTADO_CONFIG, type EstadoTicket } from '../../types/database'

interface Props {
  estado: EstadoTicket
  size?: 'sm' | 'md'
}

export function StatusBadge({ estado, size = 'md' }: Props) {
  const config = ESTADO_CONFIG[estado]
  const sizeClasses = size === 'sm' ? 'text-xs px-2 py-0.5' : 'text-sm px-3 py-1'

  return (
    <span
      className={`inline-flex items-center font-medium rounded-full ${sizeClasses}`}
      style={{ color: config.color, backgroundColor: config.bg }}
    >
      <span
        className="w-1.5 h-1.5 rounded-full mr-1.5"
        style={{ backgroundColor: config.color }}
      />
      {config.label}
    </span>
  )
}
