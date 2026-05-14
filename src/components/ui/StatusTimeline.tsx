import { ESTADO_CONFIG, type EstadoTicket } from '../../types/database'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'

interface HistorialEntry {
  estado: EstadoTicket
  fecha: string
}

interface Props {
  historial: HistorialEntry[]
  estadoActual: EstadoTicket
}

export function StatusTimeline({ historial, estadoActual }: Props) {
  return (
    <div className="space-y-0">
      {historial.map((entry, i) => {
        const config = ESTADO_CONFIG[entry.estado]
        const isLast = i === historial.length - 1
        const isCurrent = entry.estado === estadoActual && isLast

        return (
          <div key={i} className="flex gap-3">
            {/* Línea vertical + círculo */}
            <div className="flex flex-col items-center">
              <div
                className={`w-3 h-3 rounded-full border-2`}
                style={{
                  borderColor: config.color,
                  backgroundColor: isCurrent ? config.color : 'white',
                  boxShadow: isCurrent ? `0 0 0 4px ${config.color}33` : undefined,
                }}
              />
              {!isLast && (
                <div className="w-0.5 h-8 bg-ctz-gray-200" />
              )}
            </div>
            {/* Contenido */}
            <div className={`pb-4 ${isLast ? '' : ''}`}>
              <p
                className="text-sm font-medium leading-none"
                style={{ color: config.color }}
              >
                {config.label}
              </p>
              <p className="text-xs text-ctz-gray-500 mt-1">
                {format(new Date(entry.fecha), "d MMM yyyy, h:mm a", { locale: es })}
              </p>
            </div>
          </div>
        )
      })}
    </div>
  )
}
