import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Faltan variables de entorno. Copia .env.example a .env.local y agrega tus valores de Supabase.'
  )
}

// Nota: Para tipado estricto, genera tipos con:
// npx supabase gen types typescript --project-id TU_PROJECT_ID > src/types/supabase.ts
// y usa createClient<Database>(...)
export const supabase = createClient(supabaseUrl, supabaseAnonKey)
