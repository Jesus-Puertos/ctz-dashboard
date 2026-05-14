// ── Estados del ticket ──
export type EstadoTicket =
  | 'recibido'
  | 'en_diagnostico'
  | 'presupuestado'
  | 'aprobado'
  | 'en_reparacion'
  | 'reparado'
  | 'entregado'
  | 'sin_reparacion'
  | 'rechazado'
  | 'cancelado'

// ── Tablas ──
export interface Cliente {
  id: string
  nombre: string
  telefono: string
  telefono_alt: string | null
  email: string | null
  direccion: string | null
  notas: string | null
  created_at: string
  updated_at: string
}

export interface Tecnico {
  id: string
  auth_id: string | null
  nombre: string
  telefono: string | null
  rol: 'admin' | 'tecnico'
  activo: boolean
  created_at: string
}

export interface Ticket {
  id: string
  folio: string
  cliente_id: string
  tipo_dispositivo: string
  marca: string | null
  modelo: string | null
  numero_serie: string | null
  color: string | null
  accesorios: string | null
  falla_reportada: string
  diagnostico: string | null
  estado: EstadoTicket
  tecnico_id: string | null
  costo_estimado: number | null
  costo_final: number | null
  anticipo: number | null
  fecha_promesa: string | null
  observaciones: string | null
  created_at: string
  updated_at: string
}

export interface TicketHistorial {
  id: string
  ticket_id: string
  estado_anterior: EstadoTicket | null
  estado_nuevo: EstadoTicket
  nota: string | null
  cambiado_por: string | null
  created_at: string
}

export interface Evidencia {
  id: string
  ticket_id: string
  tipo: 'foto' | 'video'
  thumbnail_url: string | null
  drive_url: string | null
  drive_file_id: string | null
  descripcion: string | null
  momento: 'recepcion' | 'diagnostico' | 'reparacion' | 'entrega'
  created_at: string
}

export interface Pago {
  id: string
  ticket_id: string
  monto: number
  metodo: 'efectivo' | 'transferencia' | 'tarjeta'
  concepto: 'anticipo' | 'liquidacion' | 'refaccion' | 'otro'
  referencia: string | null
  registrado_por: string | null
  created_at: string
}

// ── Vista resumen (JOIN) ──
export interface TicketResumen {
  id: string
  folio: string
  estado: EstadoTicket
  tipo_dispositivo: string
  marca: string | null
  modelo: string | null
  falla_reportada: string
  costo_estimado: number | null
  costo_final: number | null
  anticipo: number | null
  fecha_promesa: string | null
  created_at: string
  updated_at: string
  cliente_nombre: string
  cliente_telefono: string
  tecnico_nombre: string | null
  total_pagado: number
  saldo_pendiente: number
  total_evidencias: number
}

// ── Respuesta de consulta pública ──
export interface ConsultaPublica {
  encontrado: boolean
  folio?: string
  estado?: EstadoTicket
  tipo_dispositivo?: string
  marca?: string
  modelo?: string
  fecha_recepcion?: string
  fecha_promesa?: string
  costo_estimado?: number
  costo_final?: number
  anticipo?: number
  saldo_pendiente?: number
  tecnico?: string
  historial?: { estado: EstadoTicket; fecha: string }[]
}

// ── Respuesta de búsqueda ──
export interface BusquedaResultado {
  tipo_busqueda: 'folio' | 'telefono' | 'nombre' | 'desconocido'
  resultados: TicketResumen[]
  total: number
}

// ── Formularios (para crear/editar) ──
export interface ClienteForm {
  nombre: string
  telefono: string
  telefono_alt?: string
  email?: string
  direccion?: string
  notas?: string
}

export interface TicketForm {
  cliente_id: string
  tipo_dispositivo: string
  marca?: string
  modelo?: string
  numero_serie?: string
  color?: string
  accesorios?: string
  falla_reportada: string
  tecnico_id?: string
  costo_estimado?: number
  anticipo?: number
  fecha_promesa?: string
  observaciones?: string
}

// ── Transiciones válidas ──
export const TRANSICIONES_VALIDAS: Record<EstadoTicket, EstadoTicket[]> = {
  recibido: ['en_diagnostico', 'cancelado'],
  en_diagnostico: ['presupuestado', 'sin_reparacion'],
  presupuestado: ['aprobado', 'rechazado'],
  aprobado: ['en_reparacion'],
  en_reparacion: ['reparado', 'sin_reparacion'],
  reparado: ['entregado'],
  entregado: [],
  sin_reparacion: ['entregado'],
  rechazado: ['entregado'],
  cancelado: [],
}

// ── Labels y colores para estados ──
export const ESTADO_CONFIG: Record<EstadoTicket, { label: string; color: string; bg: string }> = {
  recibido:        { label: 'Recibido',        color: '#1a73e8', bg: '#e8f0fe' },
  en_diagnostico:  { label: 'En diagnóstico',  color: '#e8710a', bg: '#fef7e0' },
  presupuestado:   { label: 'Presupuestado',   color: '#9334e6', bg: '#f3e8fd' },
  aprobado:        { label: 'Aprobado',         color: '#0d904f', bg: '#e6f4ea' },
  en_reparacion:   { label: 'En reparación',   color: '#e8710a', bg: '#fef7e0' },
  reparado:        { label: 'Reparado',         color: '#0d904f', bg: '#e6f4ea' },
  entregado:       { label: 'Entregado',        color: '#5f6368', bg: '#f1f3f4' },
  sin_reparacion:  { label: 'Sin reparación',  color: '#d93025', bg: '#fce8e6' },
  rechazado:       { label: 'Rechazado',        color: '#d93025', bg: '#fce8e6' },
  cancelado:       { label: 'Cancelado',        color: '#5f6368', bg: '#f1f3f4' },
}

// ── Tipos de dispositivo comunes ──
export const TIPOS_DISPOSITIVO = [
  'Celular',
  'Laptop',
  'Tablet',
  'Consola',
  'PC de escritorio',
  'Impresora',
  'Monitor',
  'Otro',
] as const

// ── Métricas (dashboard admin) ──
export interface MetricasIngresos {
  ingresos_hoy: number
  ingresos_semana: number
  ingresos_mes: number
  tickets_hoy: number
  tickets_semana: number
  tickets_mes: number
}

export interface MetricasTecnico {
  tecnico_id: string
  tecnico_nombre: string
  tickets_activos: number
  tickets_listos: number
  entregados_mes: number
  ingresos_generados_mes: number
}

export interface MetricasTiempoReparacion {
  promedio_dias: number
  minimo_dias: number
  maximo_dias: number
  total_entregados: number
}

export interface TicketSinRecoger {
  folio: string
  tipo_dispositivo: string
  marca: string | null
  modelo: string | null
  cliente_nombre: string
  cliente_telefono: string
  costo: number
  saldo_pendiente: number
  dias_esperando: number
}

// ── Supabase generic type (simplificado) ──
export interface Database {
  public: {
    Tables: {
      clientes: { Row: Cliente; Insert: ClienteForm & { id?: string }; Update: Partial<ClienteForm> }
      tecnicos: { Row: Tecnico; Insert: Partial<Tecnico>; Update: Partial<Tecnico> }
      tickets: { Row: Ticket; Insert: TicketForm & { id?: string; folio?: string }; Update: Partial<Ticket> }
      ticket_historial: { Row: TicketHistorial; Insert: Partial<TicketHistorial>; Update: never }
      evidencias: { Row: Evidencia; Insert: Partial<Evidencia>; Update: Partial<Evidencia> }
      pagos: { Row: Pago; Insert: Partial<Pago>; Update: never }
    }
    Views: {
      vista_tickets_resumen: { Row: TicketResumen }
    }
    Functions: {
      consulta_publica_folio: { Args: { folio_buscar: string }; Returns: ConsultaPublica }
      buscar_tickets: { Args: { termino: string; limite?: number; pagina?: number }; Returns: BusquedaResultado }
    }
  }
}
