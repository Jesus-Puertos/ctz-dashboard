import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import type { User, Session } from '@supabase/supabase-js'
import type { Tecnico } from '../types/database'

interface AuthState {
  user: User | null
  tecnico: Tecnico | null
  session: Session | null
  loading: boolean
}

export function useAuth() {
  const [state, setState] = useState<AuthState>({
    user: null,
    tecnico: null,
    session: null,
    loading: true,
  })

  // Cargar datos del técnico asociado al usuario
  const loadTecnico = useCallback(async (userId: string) => {
    const { data } = await supabase
      .from('tecnicos')
      .select('*')
      .eq('auth_id', userId)
      .single()
    return data as Tecnico | null
  }, [])

  useEffect(() => {
    // Obtener sesión actual
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      let tecnico: Tecnico | null = null
      if (session?.user) {
        tecnico = await loadTecnico(session.user.id)
      }
      setState({ user: session?.user ?? null, tecnico, session, loading: false })
    })

    // Escuchar cambios de auth
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        let tecnico: Tecnico | null = null
        if (session?.user) {
          tecnico = await loadTecnico(session.user.id)
        }
        setState({ user: session?.user ?? null, tecnico, session, loading: false })
      }
    )

    return () => subscription.unsubscribe()
  }, [loadTecnico])

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
  }

  const signOut = async () => {
    await supabase.auth.signOut()
    setState({ user: null, tecnico: null, session: null, loading: false })
  }

  return { ...state, signIn, signOut }
}
