# ConquiChat

App de mensajería estilo Telegram para la comunidad de Conquistadores (asociaciones, chats directos, archivos, presencia en línea, etc.).

**Stack:** Next.js 16 · React 19 · Tailwind CSS v4 · Zustand · Supabase (Auth, Postgres, Realtime, Storage)

---

## Requisitos

- [Node.js](https://nodejs.org/) 20 o superior
- Cuenta en [Supabase](https://supabase.com) (plan gratuito sirve para empezar)
- Cuenta en [Netlify](https://netlify.com) (para publicar la app)

---

## 1. Configurar Supabase

### Crear proyecto

1. Crea un proyecto nuevo en [supabase.com/dashboard](https://supabase.com/dashboard).
2. Ve a **Project Settings → API** y anota:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public** key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`

### Base de datos

1. Abre **SQL Editor → New query**.
2. Pega y ejecuta el contenido completo de [`supabase/schema.sql`](supabase/schema.sql).
3. Verifica que existan las tablas `profiles`, `chats`, `messages`, `blocked_users`, `hidden_chats`, etc.

### Storage

El script crea dos buckets públicos de lectura:

| Bucket | Uso |
|--------|-----|
| `avatars` | Fotos de perfil |
| `chat-attachments` | Fotos y archivos en mensajes |

Comprueba en **Storage** que ambos existan.

### Auth (importante para producción)

En **Authentication → URL Configuration**:

| Campo | Valor local | Valor en producción |
|-------|-------------|---------------------|
| **Site URL** | `http://localhost:3000` | `https://tu-app.netlify.app` |
| **Redirect URLs** | `http://localhost:3000/**` | `https://tu-app.netlify.app/**` |

Si usas confirmación por email, los enlaces del correo deben apuntar a tu dominio de producción.

### Realtime

El `schema.sql` activa Realtime en `messages`, `chat_members` y `profiles`. En **Database → Replication**, confirma que esas tablas aparecen en la publicación `supabase_realtime`.

---

## 2. Desarrollo local

```bash
# Clonar e instalar
git clone <url-del-repo>
cd telegram-clone
npm install

# Variables de entorno
cp .env.example .env.local
# Edita .env.local con tu URL y anon key de Supabase

# Arrancar
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000).

### Scripts

| Comando | Descripción |
|---------|-------------|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Build de producción |
| `npm run start` | Servir el build localmente |
| `npm run lint` | ESLint |

---

## 3. Deploy en Netlify

El repo incluye [`netlify.toml`](netlify.toml) con el plugin oficial de Next.js (`@netlify/plugin-nextjs`). Netlify detecta Next.js 16 sin configuración extra.

### Opción A — Desde GitHub (recomendado)

1. Sube el repo a GitHub (si aún no está).
2. En [app.netlify.com](https://app.netlify.com) → **Add new site → Import an existing project**.
3. Conecta GitHub y elige el repositorio.
4. Netlify leerá `netlify.toml` automáticamente:
   - **Build command:** `npm run build`
   - **Publish directory:** `.next` (manejado por el plugin)
5. Antes de desplegar, en **Site configuration → Environment variables**, añade:

   | Nombre | Valor |
   |--------|-------|
   | `NEXT_PUBLIC_SUPABASE_URL` | URL de tu proyecto Supabase |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Anon key de Supabase |

   Puedes marcarlas para **Production** y **Deploy previews** si quieres probar PRs.

6. Haz clic en **Deploy site**.

### Opción B — CLI de Netlify

```bash
npm install -g netlify-cli
netlify login
netlify init

# Añade las variables (te pedirá el valor en cada una)
netlify env:set NEXT_PUBLIC_SUPABASE_URL "https://tu-proyecto.supabase.co"
netlify env:set NEXT_PUBLIC_SUPABASE_ANON_KEY "tu-anon-key"

netlify deploy --prod
```

### Después del primer deploy

1. Copia la URL de producción (ej. `https://conquichat.netlify.app`).
2. En Supabase → **Authentication → URL Configuration**, actualiza **Site URL** y añade la URL en **Redirect URLs**.
3. Regístrate o inicia sesión en la app desplegada y prueba un chat directo entre dos cuentas.

### Dominio propio (opcional)

En Netlify → **Domain management** puedes enlazar un dominio personalizado (ej. `chat.tuiglesia.org`). Si lo haces, actualiza también las URLs en Supabase Auth.

---

## Variables de entorno

| Variable | Obligatoria | Descripción |
|----------|-------------|-------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Sí | URL del proyecto Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Sí | Clave pública anónima (segura en el cliente con RLS activo) |

> **No** subas `.env.local` al repositorio. Usa `.env.example` como plantilla.

---

## Estructura del proyecto

```
src/
  app/              # App Router (página principal)
  components/       # UI (chat, sidebar, auth…)
  store/            # Estado global (Zustand)
  lib/              # Supabase, utilidades
  hooks/            # Hooks compartidos
supabase/
  schema.sql        # Esquema completo (ejecutar en Supabase SQL Editor)
netlify.toml        # Configuración de build para Netlify
```

---

## Solución de problemas

| Problema | Qué revisar |
|----------|-------------|
| Login no funciona | Variables `NEXT_PUBLIC_*` en Netlify y `.env.local` |
| Build falla en Netlify | Log de build; Node 20 (`netlify.toml`); `npm run build` local |
| No llegan mensajes en vivo | Realtime habilitado en tablas (`schema.sql`) |
| Error al subir foto/archivo | Buckets `avatars` y `chat-attachments` en Storage |
| Usuario no aparece en búsqueda | Política RLS de `profiles` y fila creada al registrarse |
| Email de confirmación roto | Site URL y Redirect URLs en Supabase Auth |

---

## Licencia

Proyecto privado / uso interno de la comunidad.
