# LealPass · Fidelización para restaurantes con pase en Wallet 🇨🇱

Producto de **Dev Media Chile**. Tarjetas de sellos digitales que viven en **Apple Wallet** y
**Google Wallet**, con notificaciones por **geocerca** alrededor del local.

| Guía | Para qué |
|---|---|
| **[VERCEL.md](./VERCEL.md)** | Publicar la web y que cada `git push` la actualice solo |
| **[GITHUB.md](./GITHUB.md)** | Subir el código a GitHub |
| **[FIREBASE.md](./FIREBASE.md)** | Desplegar en Firebase App Hosting |
| `README.md` (este archivo) | Instalación local, credenciales y Supabase |

- Sitio público: landing con vídeo y un **único plan de $30.000 CLP/mes + IVA** ($35.700 con IVA incluido, 19%).
- Cuentas de restaurante: **correo + contraseña**, con su propio panel en `/panel`.
- Panel de administración (equipo LealPass): `/admin`, contraseña **`23091994`**.

---

## 1. Credenciales y rutas

| Ruta | Qué es | Cómo entro |
|---|---|---|
| `/` | Landing comercial con vídeo y planes | público |
| `/activar` | Registro del restaurante (crea la cuenta con correo + contraseña) | público |
| `/login` | **Acceso del restaurante** con correo y contraseña | público |
| `/panel` | Panel del restaurante: miembros, sellos, geocerca, promociones | sesión de restaurante |
| `/validar` | Pantalla del personal para sumar sellos y canjear premios | público (uso interno) |
| `/j/[slug]` | Landing de alta de clientes de cada local | público |
| `/pase/[token]` | Pase digital del cliente con QR y botones de Wallet | enlace privado |
| `/admin` | **Panel de administración** (una sola contraseña maestra) | contraseña `23091994` |
| `/admin/panel` | Gestión total: restaurantes, accesos, geocercas, leads | sesión admin |

**Cuentas demo** (se crean solas la primera vez que abres el sitio):

| Restaurante | Correo | Contraseña |
|---|---|---|
| Casa Fuego · Cocina de brasa | `hola@casafuego.cl` | `lealpass123` |
| Ramen Ichiban | `kenji@ichiban.cl` | `lealpass123` |
| Verde Cruz · Healthy bowls | `laura@verdecruz.cl` | `lealpass123` |
| La Molienda Café | `ricardo@lamolienda.cl` | `lealpass123` |

> Cambia esas contraseñas desde `/panel → Seguridad de mi cuenta` o desde el admin.

### Variables de entorno

```env
# Base de datos (local o Supabase)
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/app_db

# Contraseña maestra del panel de administración
ADMIN_PASSWORD=23091994

# Secretos de sesión ( genera con: openssl rand -hex 32 )
ADMIN_SESSION_SECRET=cambia-esto
RESTAURANT_SESSION_SECRET=cambia-esto

# Opcionales: para emitir pases firmados en producción
APPLE_WALLET_CERT=
APPLE_WALLET_KEY=
APPLE_WALLET_PASS_ID=
APPLE_WALLET_TEAM_ID=
GOOGLE_WALLET_ISSUER_ID=
GOOGLE_WALLET_SA_JSON=
```

---

## 2. Stack

- **Next.js 16** (App Router, Server Actions) + **React 19**
- **Tailwind CSS 4**
- **PostgreSQL** con **Drizzle ORM**
- **qrcode** para el QR de cada pase
- Hash de contraseñas con `scrypt` nativo de Node (sin dependencias extra)

---

## 3. Correr en local

```bash
npm install
cp .env.example .env      # edita DATABASE_URL y los secretos
npx drizzle-kit push      # crea las tablas
npm run dev               # http://localhost:3000
```

Build de producción:

```bash
npm run build && npm run start
```

---

## 4. Subir el proyecto a GitHub (paso a paso)

> 📘 **Guía ampliada en [GITHUB.md](./GITHUB.md)**: autenticación con Personal Access Token o
> SSH, asistente automático (`scripts/connect-github.sh`), mensajes de commit, protección de
> rama, qué hacer si subiste algo sensible y tabla de 8 problemas frecuentes.

### 4.1 Crear el repositorio

1. Entra a <https://github.com/new>.
2. **Repository name:** `lealpass` (o el que prefieras).
3. **Description:** `Fidelización para restaurantes con pases en Apple/Google Wallet · Dev Media Chile`.
4. Elige **Private** (recomendado: hay lógica de negocio).
5. **No** marques «Add a README», «.gitignore» ni «license» (ya los tenemos o los agregamos nosotros).
6. Clic en **Create repository**. Copia la URL que aparece, por ejemplo
   `https://github.com/tu-usuario/lealpass.git`.

### 4.2 Preparar el proyecto (solo la primera vez)

```bash
# 1. Entra a la carpeta del proyecto
cd ruta/a/tu-proyecto

# 2. Inicializa git si aún no lo está
git init
git branch -M main

# 3. Verifica que .gitignore excluya lo sensible
cat .gitignore          # debe incluir: node_modules, .next, .env, .env*.local

# 4. Comprueba que .env NO se va a subir
git status --short      # .env NO debe aparecer en la lista
```

> ⚠️ **Nunca subas `.env` a GitHub.** Contiene la contraseña del admin y la conexión a la base de
> datos. Usa `.env.example` como plantilla documentada.

### 4.3 Conectar y subir

```bash
git add .
git commit -m "feat: LealPass - fidelización con pases en Wallet y geocercas"

# Conecta el remoto (reemplaza con TU usuario)
git remote add origin https://github.com/tu-usuario/lealpass.git

# Sube el código
git push -u origin main
```

Si te pide credenciales, GitHub ya no acepta contraseña: usa un **Personal Access Token**
(GitHub → Settings → Developer settings → Personal access tokens → Tokens (classic) → Generate new
token, con scope `repo`) como contraseña, o autentícate por SSH.

### 4.4 Trabajo diario

```bash
git add .
git commit -m "fix: describe el cambio"
git push origin main
```

### 4.5 (Opcional) Colaboradores y protección de rama

1. Repo → **Settings → Collaborators → Add people**.
2. **Settings → Branches → Add branch protection rule** → rama `main` → exige pull request y
   revisión antes de hacer merge.

---

## 5. Pasar la base de datos a Supabase (paso a paso)

> 🚀 **¿Prefieres Firebase?** Tenemos una guía específica con `apphosting.yaml`, secretos en
> Cloud Secret Manager, Cloud SQL y solución de problemas: ver **[FIREBASE.md](./FIREBASE.md)**.

### 5.1 Crear el proyecto

1. Entra a <https://supabase.com> → **Sign in** (puedes usar tu cuenta de GitHub).
2. **New project**.
3. **Name:** `lealpass` · **Database Password:** genera una y **guárdala** (no se muestra de nuevo).
4. **Region:** `South America (São Paulo)` o la más cercana a Chile.
5. Clic en **Create new project** y espera ~2 minutos a que quede `Active`.

### 5.2 Copiar la cadena de conexión

1. En el proyecto: **Connect** (botón superior) o **Project Settings → Database**.
2. En **Connection string** elige la pestaña **URI**.
3. Usa la conexión con **pooler** (recomendada para serverless/Next.js):
   ```
   postgresql://postgres.<project-ref>:<TU-PASSWORD>@aws-0-sa-east-1.pooler.supabase.com:6543/postgres
   ```
   - Puerto **6543** = pooler en modo *transaction* (ideal para Next.js).
   - Puerto **5432** = conexión directa (úsala para `drizzle-kit push` y migraciones).

### 5.3 Configurar el `.env` local

```env
DATABASE_URL=postgresql://postgres.abcdefgh:TU_PASSWORD@aws-0-sa-east-1.pooler.supabase.com:6543/postgres
ADMIN_PASSWORD=23091994
ADMIN_SESSION_SECRET=<openssl rand -hex 32>
RESTAURANT_SESSION_SECRET=<openssl rand -hex 32>
```

> Si tu contraseña tiene caracteres especiales (`@ # ? /`), codifícalos:
> `@` → `%40`, `#` → `%23`, `?` → `%3F`, `/` → `%2F`.

### 5.4 Crear las tablas

Opción A — desde tu máquina (recomendada):

```bash
# apunta DATABASE_URL al puerto 5432 (conexión directa) para este paso
npx drizzle-kit push
```

Opción B — con SQL manual: abre **SQL Editor** en Supabase y pega el resultado de:

```bash
npx drizzle-kit generate   # genera el SQL en ./drizzle
```

luego ejecútalo.

### 5.5 Verificar que las tablas existen

En Supabase → **Table editor** deberías ver:

`restaurants`, `members`, `visits`, `promotions`, `geofence_events`, `wallet_events`, `leads`.

### 5.6 Correr la app contra Supabase

```bash
npm run dev
```

Abre <http://localhost:3000>: el seed de demo se carga solo la primera vez y ya estás usando
Supabase.

### 5.7 Desplegar en Vercel (opcional)

1. <https://vercel.com/new> → **Import Git Repository** → elige `tu-usuario/lealpass`.
2. Framework: **Next.js** (detectado automáticamente).
3. **Environment Variables**: agrega `DATABASE_URL`, `ADMIN_PASSWORD`,
   `ADMIN_SESSION_SECRET`, `RESTAURANT_SESSION_SECRET` (y las de Wallet si las tienes).
4. **Deploy**.
5. Al final, en Supabase vuelve a permitir el acceso a Vercel si te lo pide
   (**Project Settings → Database → Network restrictions**, normalmente no hace falta).

### 5.8 Buenas prácticas con Supabase

- **Backups:** plan Pro incluye *Point-in-Time Recovery*; en el plan free usa
  **Database → Backups** manualmente.
- **RLS:** este proyecto accede a la base con el rol `postgres` desde el servidor, por lo que no
  depende de Row Level Security. Si expones tablas por la API de Supabase (`/rest/v1`), activa RLS
  o deshabilita la *Data API* en **Project Settings → API**.
- ** Pooler:** si ves errores `too many connections`, asegúrate de usar el puerto **6543**.
- **Rotación de secretos:** cambia `ADMIN_PASSWORD` y los `*_SESSION_SECRET` periódicamente; al
  hacerlo todas las sesiones se invalidan.

---

## 6. Cómo funciona la geocerca

1. El restaurante guarda dirección, latitud, longitud y **radio** (50 m a 5 km).
2. El pase enviado a las Wallets incluye `locations` + `maxDistance` + `relevantText`, así
   **Apple Wallet y Google Wallet muestran la promoción en la pantalla de bloqueo**.
3. `POST /api/geofence` calcula la distancia con **Haversine**, revisa todos los locales donde la
   persona está registrada y devuelve las promociones dentro del radio.
4. Cada aviso se guarda en `geofence_events` con la distancia; hay **anti-spam** de 1 aviso por
   local y por hora.

---

## 7. Despliegue

| Destino | Guía |
|---|---|
| **Supabase** (base de datos PostgreSQL) | Sección 5 de este README |
| **Vercel** (hosting + Supabase) | Sección 5.7 de este README |
| **Firebase App Hosting** | **[FIREBASE.md](./FIREBASE.md)** — incluye `apphosting.yaml`, Cloud Secret Manager y Cloud SQL |

Los archivos de Firebase ya están incluidos en el proyecto: `apphosting.yaml` y `firebase.json`.

## 8. Estructura del proyecto

```
src/
├── app/
│   ├── page.tsx                  # landing con vídeo
│   ├── activar/                  # registro del restaurante (correo + contraseña)
│   ├── login/                    # acceso del restaurante
│   ├── panel/                    # panel del restaurante
│   ├── admin/                    # panel de administración (23091994)
│   ├── validar/                  # validación en caja
│   ├── j/[slug]/                 # alta de clientes por local
│   ├── pase/[token]/             # pase digital del cliente
│   └── api/                      # health, wallet, geofence
├── components/                   # UI y formularios cliente
├── db/
│   ├── schema.ts                 # tablas Drizzle
│   ├── seed.ts                   # datos demo de Chile
│   └── index.ts                  # cliente Postgres
└── lib/                          # auth, password, geo, planes
```

---

© Dev Media Chile · Coquimbo, Chile · hola@lealpass.cl
