import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  ClipboardPlus,
  Search,
  Settings,
  LogOut,
  Wrench,
  BarChart3,
  Shield,
} from 'lucide-react'
import type { Tecnico } from '../../types/database'

interface Props {
  tecnico: Tecnico | null
  onSignOut: () => void
}

export function Sidebar({ tecnico, onSignOut }: Props) {
  const isAdmin = tecnico?.rol === 'admin'

  const navItems = [
    { to: '/', icon: LayoutDashboard, label: 'Inicio', show: true },
    { to: '/metricas', icon: BarChart3, label: 'Métricas', show: isAdmin },
    { to: '/recepcion', icon: ClipboardPlus, label: 'Recepción', show: true },
    { to: '/tickets', icon: Search, label: 'Tickets', show: true },
    { to: '/configuracion', icon: Settings, label: 'Configuración', show: isAdmin },
  ]

  return (
    <aside className="fixed left-0 top-0 bottom-0 w-64 bg-white border-r border-ctz-gray-200 flex flex-col z-30">
      {/* Logo */}
      <div className="px-6 py-5 border-b border-ctz-gray-200">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-ctz-blue flex items-center justify-center">
            <Wrench size={18} className="text-white" />
          </div>
          <div>
            <h1 className="text-base font-bold text-ctz-gray-900 leading-none">CTZ</h1>
            <p className="text-[11px] text-ctz-gray-500 mt-0.5">Centro de Tecnología</p>
          </div>
        </div>
      </div>

      {/* Navegación */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        {navItems.filter(i => i.show).map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-ctz-blue-light text-ctz-blue'
                  : 'text-ctz-gray-700 hover:bg-ctz-gray-100'
              }`
            }
          >
            <item.icon size={18} />
            {item.label}
          </NavLink>
        ))}
      </nav>

      {/* Usuario */}
      <div className="px-4 py-4 border-t border-ctz-gray-200">
        <div className="flex items-center justify-between">
          <div className="min-w-0">
            <p className="text-sm font-medium text-ctz-gray-900 truncate">
              {tecnico?.nombre ?? 'Usuario'}
            </p>
            <div className="flex items-center gap-1 mt-0.5">
              {isAdmin && <Shield size={10} className="text-ctz-blue" />}
              <p className="text-xs text-ctz-gray-500">
                {isAdmin ? 'Administrador' : 'Técnico'}
              </p>
            </div>
          </div>
          <button
            onClick={onSignOut}
            className="p-2 text-ctz-gray-500 hover:text-ctz-red hover:bg-ctz-red-light rounded-lg transition-colors cursor-pointer"
            title="Cerrar sesión"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </aside>
  )
}
