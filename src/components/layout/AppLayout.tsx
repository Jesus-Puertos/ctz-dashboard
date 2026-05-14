import { Outlet } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import type { Tecnico } from '../../types/database'

interface Props {
  tecnico: Tecnico | null
  onSignOut: () => void
}

export function AppLayout({ tecnico, onSignOut }: Props) {
  return (
    <div className="min-h-screen bg-ctz-gray-50">
      <Sidebar tecnico={tecnico} onSignOut={onSignOut} />
      <main className="ml-64 p-6 lg:p-8">
        <Outlet />
      </main>
    </div>
  )
}
