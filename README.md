# CTZ — Centro de Tecnología Zongolica

Sistema de recepción y seguimiento de dispositivos con folio digital.

## Stack

- **Frontend**: Vite + React + TypeScript + Tailwind CSS v4
- **Base de datos**: Supabase (PostgreSQL + Auth + Storage)
- **Hosting**: Vercel
- **Automatización**: n8n (VPS Cubepath)
- **Mensajería**: WhatsApp (Baileys / API)

## Estructura del proyecto

```
src/
├── lib/           → Cliente de Supabase
├── types/         → Tipos TypeScript (tablas, enums, forms)
├── hooks/         → useAuth
├── components/
│   ├── layout/    → Sidebar, AppLayout
│   └── ui/        → StatusBadge, FolioDisplay, SmartSearch, StatusTimeline
├── pages/
│   ├── LoginPage         → Autenticación
│   ├── DashboardPage     → Estadísticas + tickets recientes
│   ├── RecepcionPage     → Wizard de 4 pasos (cliente → dispositivo → evidencia → folio)
│   ├── TicketsPage       → Lista con búsqueda inteligente
│   ├── TicketDetailPage  → Expediente completo del ticket
│   ├── ConsultaPage      → Consulta pública por folio (sin login)
│   └── ConfiguracionPage → Gestión de técnicos
```

## Configuración

### 1. Clonar e instalar

```bash
git clone https://github.com/TU-USUARIO/ctz-dashboard.git
cd ctz-dashboard
npm install
```

### 2. Variables de entorno

```bash
cp .env.example .env.local
```

Edita `.env.local` con los datos de tu proyecto en Supabase:

```
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_ANON_KEY=tu-anon-key
```

Los encuentras en **Supabase → Settings → API**.

### 3. Base de datos

Ejecuta el archivo `ctz-supabase-schema.sql` en el **SQL Editor** de Supabase. Esto crea todas las tablas, triggers, funciones RPC y políticas RLS.

### 4. Primer usuario

1. En Supabase → **Authentication → Users** → crea un usuario con email y contraseña
2. Copia el `User UID`
3. En el **SQL Editor** ejecuta:

```sql
INSERT INTO tecnicos (nombre, telefono, auth_id)
VALUES ('Tu Nombre', '2281234567', 'EL-USER-UID-AQUI');
```

### 5. Desarrollo local

```bash
npm run dev
```

Abre `http://localhost:5173`

## Deploy en Vercel

### Primera vez

1. Crea un repo en GitHub y sube el código:

```bash
git init
git add .
git commit -m "CTZ Dashboard v2.0"
git branch -M main
git remote add origin https://github.com/TU-USUARIO/ctz-dashboard.git
git push -u origin main
```

2. Ve a [vercel.com](https://vercel.com) → **New Project** → importa el repo
3. En **Environment Variables** agrega:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Click en **Deploy**

### Dominio personalizado (opcional)

En Vercel → **Settings → Domains** agrega tu dominio. Si quieres usar un subdominio del ayuntamiento, configura un CNAME en tu DNS apuntando a `cname.vercel-dns.com`.

## Rutas

| Ruta | Acceso | Descripción |
|------|--------|-------------|
| `/` | Autenticado | Dashboard principal |
| `/recepcion` | Autenticado | Registrar nuevo equipo |
| `/tickets` | Autenticado | Lista y búsqueda de tickets |
| `/tickets/:folio` | Autenticado | Detalle del ticket |
| `/configuracion` | Autenticado | Gestión de técnicos |
| `/consulta` | Público | Consulta de folio para clientes |
| `/consulta?folio=CTZ-...` | Público | Consulta directa con folio en URL |

## Folio digital

Formato: `CTZ-AAMMDD-XXXX`

- Generado automáticamente por trigger en PostgreSQL
- Consecutivo diario de 4 dígitos que reinicia cada día
- Zona horaria: America/Mexico_City
- Ejemplo: `CTZ-260327-0001` → primer ticket del 27 de marzo de 2026
