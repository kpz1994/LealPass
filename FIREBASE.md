# Subir LealPass a Firebase · paso a paso 🇨🇱

Guía para **Dev Media Chile**. Al final tendrás LealPass corriendo en
`https://<backend-id>--<project-id>.hostingservice.app` con la base de datos conectada.

> ✅ **Repositorio ya conectado:** `https://github.com/kpz1994/LealPass`
>
> ⚡ **Atajo:** `chmod +x scripts/setup-firebase.sh && ./scripts/setup-firebase.sh`
> verifica versiones, secretos, crea el backend y despliega con validaciones.

> 📘 **¿Todavía no subes el código a GitHub?** Empieza por **[GITHUB.md](./GITHUB.md)**: los
> pasos 5B y 7 de esta guía asumen que el repositorio ya existe en GitHub.

## ⚠️ Dos requisitos que rompen el deploy si se olvidan

**1. Versión de firebase-tools.** Next.js 16 necesita `firebase-tools` **15.17.0 o superior**
(en versiones anteriores el adaptador no reconoce Next.js 16 y el build falla). Verifica:

```bash
npx -y firebase-tools@latest --version    # debe ser 15.17.0 o más
```

**2. El build NO necesita la base de datos (ya corregido).** Antes, `src/db/index.ts` creaba el
pool de conexiones al importar el módulo, así que Cloud Build lanzaba
`Error: DATABASE_URL is required` y el deploy moría, porque `DATABASE_URL` está configurado como
secreto solo de RUNTIME. Ahora la conexión es **perezosa**: se crea en la primera consulta real,
no al importar. Si clonas el repo, ya viene corregido — solo tenlo presente si refactorizas
`src/db/index.ts`.

---

## ⚠️ Antes de empezar: la decisión importante

**Firebase no tiene un servicio de PostgreSQL administrado.** Sus bases de datos nativas son
Firestore y Realtime Database, que son **NoSQL**. Migrar a Firestore obligaría a reescribir
todas las consultas de Drizzle (más de 40 consultas SQL con `filter`, `groupBy`, joins,
Haversine y `interval`), así que **no lo recomendamos**.

Tienes 3 caminos reales:

| Camino | Esfuerzo | Costo | Recomendación |
|---|---|---|---|
| **A. App Hosting + Supabase/Neon** (Postgres gestionado externo) | 30 min | Free tier suficiente para arrancar | ✅ **Elegir este** |
| **B. App Hosting + Cloud SQL for Postgres** (Google Cloud) | 1,5 h | Desde ~$10 USD/mes | Solo si quieres todo dentro de Google |
| **C. Migrar a Firestore** | Días | Variable | ❌ Descartado: reescritura total |

Esta guía hace el **Camino A completo** (Firebase App Hosting) y el **Camino B** como
apéndice opcional. Ambos usan exactamente el mismo código: solo cambia el valor de
`DATABASE_URL`.

### Requisitos previos

- **Node.js 20 o superior** (`node -v`) — el proyecto usa Next.js 16, funciona con Node 22
- Una **cuenta de Google**
- El proyecto **ya subido a GitHub** (ver sección 5 del `README.md`)
- **Tarjeta de crédito o débito** para el plan Blaze (no se cobra nada si no hay tráfico)

---

## PARTE 1 · Preparar el proyecto en tu máquina

### 1.1 Instalar Firebase CLI

```bash
npm install -g firebase-tools
```

Verifica la instalación (necesitas `13.x` o superior):

```bash
firebase --version
```

> Si prefieres no instalar nada global, usa `npx firebase-tools@latest` en cada comando.

### 1.2 Iniciar sesión en Firebase

```bash
firebase login
```

Se abre el navegador. Acepta los permisos. Si estás en un servidor sin navegador:

```bash
firebase login --no-localhost
```

### 1.3 Iniciar sesión también en Google Cloud

Firebase App Hosting usa servicios de Google Cloud (Cloud Run, Cloud Build, Secret Manager).
Conviene autenticar `gcloud` para evitar errores de permisos:

```bash
# Instala gcloud si no lo tienes: https://cloud.google.com/sdk/docs/install
gcloud auth login
gcloud config set project TU_PROJECT_ID
```

### 1.4 Copiar los archivos de configuración

Ya están incluidos en este proyecto:

- **`apphosting.yaml`** → recursos (CPU, memoria, escalado) y variables/secretos. **Se sube a
  GitHub**: es seguro porque los secretos son referencias, nunca valores.
- **`firebase.json`** → indica el `backendId` y los archivos ignorados en el build.

Revisa que el `backendId` de `firebase.json` coincida con el que crearás en el paso 2.3
(`lealpass` por defecto).

### 1.5 Verificar que el proyecto está listo

Firebase App Hosting exige dos cosas que **ya cumplimos**:

```bash
# 1. Un lockfile (obligatorio, el build falla sin él)
ls package-lock.json        # ✅ existe

# 2. Compilar sin errores
npm run build               # ✅ pasa
```

Confirma que `.gitignore` **excluye** `.env` para no subir tus secretos:

```bash
git check-ignore .env && echo "✅ .env está ignorado"
```

---

## PARTE 2 · Crear el proyecto de Firebase

### 2.1 Crear el proyecto

1. Entra a <https://console.firebase.google.com>.
2. Clic en **Create a project** / **Crear un proyecto**.
3. **Project name:** `lealpass` (puedes poner `lealpass-dev-media-chile`).
4. **Google Analytics:** puedes desactivarlo (no lo usamos).
5. Clic en **Create project** y espera unos segundos.

Guarda el **Project ID** (aparece bajo el nombre, por ejemplo `lealpass-4f2a1`). Lo usas en
todos los comandos. Puedes verlo siempre con:

```bash
firebase projects:list
```

### 2.2 Activar el plan Blaze (obligatorio)

**Firebase App Hosting no funciona en el plan Spark (gratis).** Requiere **Blaze**
(pago por uso).

1. En la consola: ⚙️ **Upgrade** / **Actualizar** (o
   <https://console.firebase.google.com/project/_/overview?purchaseBillingPlan=metered>).
2. Selecciona **Blaze plan**.
3. Asocia tu cuenta de facturación y acepta.

> 💡 **Costo real de Blaze con poco tráfico:** App Hosting corre sobre Cloud Run, que tiene una
> **capa gratuita permanente** (2 millones de solicitudes/mes, 360.000 GB-s de cómputo). Con
> `minInstances: 0` (ya configurado en `apphosting.yaml`) una app de prueba suele quedar en
> **$0 USD**. Solo pagas si escalo mucho.
>
> 💡 Los **secretos** usan Cloud Secret Manager: 6 secretos activos cuestan menos de
> **$0,02 USD/mes**.

### 2.3 Habilitar App Hosting

1. En el menú lateral de la consola: **Hosting** → pestaña **App Hosting**.
   (Enlace directo: <https://console.firebase.google.com/project/_/apphosting>.)
2. Si te lo pide, clic en **Enable** / **Habilitar** los servicios necesarios
   (Cloud Run, Cloud Build, Artifact Registry, Secret Manager, Compute Engine API).

---

## PARTE 3 · Crear la base de datos PostgreSQL

Si ya tienes Supabase desde la guía del `README.md`, **salta a la PARTE 4**.

### 3.1 Crear el proyecto en Supabase

1. Entra a <https://supabase.com> → **Sign in with GitHub**.
2. **New project**.
3. **Name:** `lealpass` · **Database Password:** genera una y **guárdala**.
4. **Region:** `South America (São Paulo)` — es la más cercana a Chile y la que mejor latencia
   da contra `us-west1`/`us-central1` de Google Cloud.
5. **Create new project** y espera ~2 minutos.

### 3.2 Copiar la cadena de conexión

1. Botón **Connect** (arriba) o **Project Settings → Database**.
2. Pestaña **Connection string** → **URI**.
3. Usa el **pooler** (imprescindible para App Hosting, que escala a varias instancias):

```
postgresql://postgres.<project-ref>:<TU_PASSWORD>@aws-0-sa-east-1.pooler.supabase.com:6543/postgres
```

| Puerto | Uso |
|---|---|
| **6543** | Pooler (transaction mode) → **para la app en producción** |
| **5432** | Conexión directa → **solo para `drizzle-kit push`** (migraciones) |

> ⚠️ Si tu contraseña tiene caracteres especiales, codifícalos en la URL:
> `@` → `%40`, `#` → `%23`, `?` → `%3F`, `/` → `%2F`, `:` → `%3A`.

### 3.3 Probar la conexión antes de seguir

```bash
DATABASE_URL="postgresql://postgres.<ref>:<password>@aws-0-sa-east-1.pooler.supabase.com:5432/postgres" \
  npx drizzle-kit push
```

Si ves `Changes applied`, la base está lista. En Supabase → **Table editor** deben aparecer:
`restaurants`, `members`, `visits`, `promotions`, `geofence_events`, `wallet_events`, `leads`.

---

## PARTE 4 · Guardar los secretos en Cloud Secret Manager

Nunca pongas `DATABASE_URL` ni la contraseña del admin en claro en `apphosting.yaml`: se
guardan como **secretos** y el archivo solo contiene el nombre de la referencia.

### 4.1 Seleccionar el proyecto

```bash
firebase use --add
```

Elige tu proyecto y ponle el alias `default` (o escribe el ID directamente en cada comando con
`--project TU_PROJECT_ID`).

### 4.2 Crear cada secreto

El nombre debe coincidir **exactamente** con lo declarado en `apphosting.yaml`.

```bash
# 1. Cadena de conexión a la base de datos
npx firebase-tools@latest apphosting:secrets:set lealpass-database-url
# Te pide el valor → pega tu DATABASE_URL completa del paso 3.2

# 2. Contraseña del panel de administración
npx firebase-tools@latest apphosting:secrets:set lealpass-admin-password
# Valor: 23091994   (cámbiala por una más fuerte para producción)

# 3. Secreto de firma de la sesión de administrador
npx firebase-tools@latest apphosting:secrets:set lealpass-admin-session-secret
# Valor: genera uno con  openssl rand -hex 32

# 4. Secreto de firma de la sesión del restaurante
npx firebase-tools@latest apphosting:secrets:set lealpass-restaurant-session-secret
# Valor: otro distinto con  openssl rand -hex 32
```

En cada uno, cuando pregunte si quieres **conceder permisos al backend**, responde **sí (y)**.
Si lo omites, el build falla con `permission denied`. Puedes arreglarlo después con:

```bash
npx firebase-tools@latest apphosting:secrets:grantaccess
```

### 4.3 Generar los secretos de sesión

```bash
openssl rand -hex 32
# copia el resultado y pégalo cuando el CLI lo pida
```

### 4.4 Verificar que quedaron guardados

```bash
npx firebase-tools@latest apphosting:secrets:access lealpass-database-url
# Debe imprimir tu cadena de conexión
```

Lista completa de los secretos del proyecto:

| Secreto | Contiene |
|---|---|
| `lealpass-database-url` | `DATABASE_URL` de Supabase/Cloud SQL |
| `lealpass-admin-password` | Contraseña de `/admin` (`23091994`) |
| `lealpass-admin-session-secret` | Firma de la cookie `lp_admin` |
| `lealpass-restaurant-session-secret` | Firma de la cookie `lp_restaurante` |

---

## PARTE 5 · Crear el backend y conectar GitHub

Tienes dos formas de desplegar. Elige **una**:

- **5A · Deploy desde la CLI** (rápido, ideal para probar la primera vez)
- **5B · Conectar GitHub** (automático con cada `git push`: recomendado para trabajo en equipo)

### 5A · Deploy directo desde la CLI (primera prueba)

#### 5A.1 Crear el backend

```bash
firebase apphosting:backends:create --project TU_PROJECT_ID
```

El CLI te pregunta:

- **Backend ID:** `lealpass`
- **Region:** elige `us-west1` o `us-central1` (App Hosting aún no tiene región en Sudamérica).
  Junto con Supabase en São Paulo da buena latencia para Chile.

Al terminar imprime la URL del backend. Guárdala.

#### 5A.2 Desplegar

```bash
firebase deploy --only apphosting --project TU_PROJECT_ID
```

El CLI sube el código, ejecuta `npm run build` en Cloud Build y publica. Tarda **3 a 6 minutos**
la primera vez.

> El `firebase.json` de este proyecto ya tiene el bloque `apphosting` con `backendId: "lealpass"`.
> Si usaste otro ID, cámbialo ahí.

### 5B · Conectar GitHub (deploy automático)

#### 5B.1 Desde la consola

1. Ve a **App Hosting** → **Create backend** / **Crear backend**.
2. **Backend ID:** `lealpass`.
3. **Region:** App Hosting no tiene región en Sudamérica. `us-east4` es el nuevo default del CLI;
   `us-west1` también funciona bien. Junto con Supabase en São Paulo da buena latencia a Chile.
4. En **GitHub repository**: clic **Authorize GitHub** y concede acceso a Firebase.
5. Elige el repositorio **`kpz1994/LealPass`** y la rama **`main`**.
6. **Deploy settings**:
   - **Rollout on push to `main`:** ✅ activado → cada `git push` a `main` despliega en producción.
   - **Pull request checks:** ✅ activado → Firebase deja un comentario con la URL de vista previa
     en cada PR (muy útil para revisar antes de mezclar).
7. **Root directory:** `/` (raíz).
8. Clic en **Create and deploy**.

#### 5B.2 Comandos útiles del backend

```bash
# Crear backend por CLI
firebase apphosting:backends:create lealpass --project TU_PROJECT_ID

# Ver estado y URL del backend
firebase apphosting:backends:get lealpass --project TU_PROJECT_ID

# Listar todos los backends
firebase apphosting:backends:list --project TU_PROJECT_ID

# Lanzar un rollout manual (rebuild desde la última conexión de GitHub)
firebase apphosting:rollouts:create lealpass --project TU_PROJECT_ID

# Ver los rollouts (builds) recientes
firebase apphosting:rollouts:list lealpass --project TU_PROJECT_ID
```

#### 5B.3 Flujo de trabajo diario

```bash
git add .
git commit -m "feat: mi cambio"
git push origin main        # ← despliega solo en producción
```

Para probar sin tocar producción, trabaja en una rama y abre un Pull Request: Firebase genera
una **URL de vista previa** por cada PR.

---

## PARTE 6 · Verificar el despliegue

### 6.1 Comprobar que la app responde

Abre la URL que te dio el backend (o consíguela con `backends:get`) y revisa:

| Ruta | Deberías ver |
|---|---|
| `/` | Landing con vídeo y planes en CLP |
| `/api/health` | `{"ok":true}` → la base de datos está conectada ✅ |
| `/admin` | Login con contraseña `23091994` |
| `/login` | Acceso del restaurante |

La prueba más importante es `/api/health`: si responde `{"ok":true}`, la conexión a PostgreSQL
funciona desde Firebase.

```bash
curl https://TU-BACKEND--TU-PROYECTO.hostingservice.app/api/health
```

### 6.2 Si `/api/health` responde `{"ok":false}`

La app está arriba pero **no llega a la base de datos**. Revisa en orden:

1. ¿El secreto `lealpass-database-url` existe?
   ```bash
   npx firebase-tools@latest apphosting:secrets:access lealpass-database-url
   ```
2. ¿La URL usa el **puerto 6543** (pooler) y no el 5432?
3. ¿Los caracteres especiales de la contraseña están **codificados en la URL**?
4. ¿Concediste permisos? `firebase apphosting:secrets:grantaccess`
5. Revisa los logs en tiempo real (ver 6.3).

### 6.3 Ver los logs de la aplicación

**Desde la consola:**
Firebase console → **App Hosting** → tu backend → **Rollouts** → clic en el build →
**Build logs** (errores de compilación) o **App logs** (errores en ejecución).

**Desde la CLI:**

```bash
# Logs de la app en ejecución
npx firebase-tools@latest apphosting:logs:read lealpass --project TU_PROJECT_ID --follow

# Alternativa por Cloud Run
gcloud logging read 'resource.type=cloud_run_revision' --limit 50 --project TU_PROJECT_ID
```

Nuestro código imprime errores legibles en español, por ejemplo:
`[db] error inesperado en el pool de conexiones` o
`[admin/panel] consulta con error, usando valores por defecto`.

### 6.4 Poblar la base de datos si está vacía

La primera vez que abras la landing, el seed de demo se carga solo (4 restaurantes de Chile con
sus clientes). Si no aparecen, revisa el paso 3.3: la base debe tener las tablas creadas.

---

## PARTE 7 · Dominio propio y producción

### 7.1 Dominio personalizado

1. Firebase console → **App Hosting** → tu backend → pestaña **Hosting**.
2. **Add custom domain** / **Agregar dominio personalizado**.
3. Escribe tu dominio (`lealpass.cl` o `www.lealpass.cl`).
4. Firebase te da los **registros DNS**: un `A` (o `CNAME` para subdominios) y, si quieres, un
   `TXT` para verificación.
5. Entra al administrador de tu DNS (NIC Chile si es un `.cl`, Cloudflare, etc.) y crea los
   registros.
6. Espera la propagación (de minutos a 48 h). Firebase emite el **certificado SSL automático**.

> Para registrar un `.cl` en Chile: <https://www.nic.cl> — apunta los nameservers o solo el
> registro `A` al dominio que te dé Firebase.

### 7.2 Ajustes recomendados para producción

En `apphosting.yaml`:

```yaml
runConfig:
  minInstances: 1     # elimina el arranque en frío (~$10-15 USD/mes adicionales)
  maxInstances: 20
  concurrency: 80
  cpu: 1
  memoryMiB: 512
```

Cambia la contraseña del admin por una más fuerte:

```bash
npx firebase-tools@latest apphosting:secrets:set lealpass-admin-password
```

Y rota los secretos de sesión (invalida todas las sesiones abiertas):

```bash
npx firebase-tools@latest apphosting:secrets:set lealpass-admin-session-secret
npx firebase-tools@latest apphosting:secrets:set lealpass-restaurant-session-secret
```

### 7.3 Monitoreo y alertas

- **Firebase console → App Hosting → Rollouts**: historial de despliegues y quién los hizo.
- **Google Cloud Console → Cloud Run → tu servicio**: métricas de solicitudes, latencia, CPU y
  memoria.
- **Billing**: presupuesto y alertas en
  <https://console.cloud.google.com/billing>. Configura una **alerta de presupuesto** (por
  ejemplo, aviso al llegar a $5 USD/mes).

### 7.4 Revertir a una versión anterior

Cada rollout queda guardado. Para volver atrás:

```bash
# Ver los rollouts con su estado
firebase apphosting:rollouts:list lealpass --project TU_PROJECT_ID
```

En la consola: **App Hosting → Rollouts** → los tres puntos del rollout bueno → **Roll back**.

O la forma más simple con Git:

```bash
git revert HEAD && git push origin main
```

---

## APÉNDICE A · Usar Cloud SQL en lugar de Supabase (opcional)

Si quieres que la base de datos quede dentro de Google Cloud, usa **Cloud SQL for PostgreSQL**.
El código no cambia: solo el valor de `DATABASE_URL`.

### A.1 Crear la instancia

```bash
gcloud sql instances create lealpass-db \
  --database-version=POSTGRES_16 \
  --tier=db-g1-small \
  --region=us-west1 \
  --storage-size=10GB \
  --project=TU_PROJECT_ID
```

### A.2 Crear la base y el usuario

```bash
gcloud sql databases create lealpass --instance=lealpass-db --project=TU_PROJECT_ID

gcloud sql users create lealpass_user \
  --instance=lealpass-db \
  --password=UNA_CLAVE_MUY_LARGA \
  --project=TU_PROJECT_ID
```

### A.3 Obtener la cadena de conexión

```bash
gcloud sql instances describe lealpass-db --project=TU_PROJECT_ID \
  --format='value(ipAddresses[0].ipAddress)'
```

Cadena sugerida (usa el **Cloud SQL Auth Proxy** o conexión privada; ver A.4):

```
postgresql://lealpass_user:UNA_CLAVE_MUY_LARGA@127.0.0.1:5432/lealpass
```

### A.4 Dar acceso a App Hosting

App Hosting corre en Cloud Run, así que necesita llegar a Cloud SQL. Dos opciones:

**Opción 1 · IP pública con acceso autorizado (más simple):**

```bash
# Permite el tráfico de las IPs de Cloud Run (rango público)
gcloud sql instances patch lealpass-db \
  --authorized-networks=0.0.0.0/0 \
  --enable-ip-v4 \
  --project=TU_PROJECT_ID
```

> Es obligatorio usar una clave fuerte y SSL. Nuestro `src/db/index.ts` ya activa SSL
> automáticamente para hosts que no son locales.

Luego la cadena usa la IP pública directamente:

```
postgresql://lealpass_user:CLAVE@34.XX.XX.XX:5432/lealpass?sslmode=require
```

**Opción 2 · Conector nativo de Cloud SQL (más seguro):** agrega
`cloud-sql-js` o usa el conector de Cloud Run (*Cloud SQL sidecar*), disponible en la
configuración del backend en la consola (**App Hosting → backend → Settings → Cloud SQL
instance**). Selecciona la instancia y Firebase inyecta la conexión por socket privado.

### A.5 Crear las tablas

```bash
# Con Cloud SQL Auth Proxy (https://cloud.google.com/sql/docs/postgres/sql-proxy)
./cloud-sql-proxy TU_PROJECT_ID:us-west1:lealpass-db --port 5432 &
DATABASE_URL="postgresql://lealpass_user:CLAVE@127.0.0.1:5432/lealpass" npx drizzle-kit push
```

### A.6 Guardar la cadena como secreto

```bash
npx firebase-tools@latest apphosting:secrets:set lealpass-database-url
# pega la cadena de conexión de Cloud SQL
```

Todo lo demás de esta guía es idéntico.

---

## APÉNDICE B · Emulador local (probar sin desplegar)

Firebase App Hosting tiene emulador local que respeta `apphosting.yaml`:

```bash
firebase emulators:start --only apphosting
```

Abre `http://localhost:5001`. Útil para comprobar que las variables y secretos están bien
referenciados antes de gastar un build en producción.

> El emulador no puede firmar secretos: para probar en local usa tu `.env` normal con
> `npm run dev`.

---

## APÉNDICE C · Problemas frecuentes

| Síntoma | Causa | Solución |
|---|---|---|
| `App Hosting requires the Blaze plan` | Plan Spark | Sube a Blaze (paso 2.2) |
| `No lockfile found` | Falta `package-lock.json` | `npm install` y súbelo a GitHub |
| El adaptador no reconoce Next.js 16 | `firebase-tools` < 15.17 | `npx -y firebase-tools@latest` (paso 1.1) |
| `Error: DATABASE_URL is required` durante el build | Se creaba el pool al importar | Ya corregido: conexión perezosa en `src/db/index.ts` |
| Build falla con `permission denied` al leer un secreto | Falta conceder acceso | `firebase apphosting:secrets:grantaccess` |
| `NEXT_PUBLIC_...` no llega al navegador | Se marcó solo `RUNTIME` | Las `NEXT_PUBLIC_` deben estar en `BUILD` |
| `/api/health` → `{"ok":false}` | No conecta a la base | Puerto 6543, password URL-encoded, SSL |
| `too many connections` | Conexión directa 5432 en producción | Usa el pooler 6543 |
| `self signed certificate` | SSL bloqueado | Nuestro `src/db/index.ts` lo activa solo; no pongas `sslmode=disable` |
| Página en blanco tras hacer login | Cookie `Secure` sin HTTPS | Ya corregido: se detecta `x-forwarded-proto` |
| El build tarda mucho | Instala `devDependencies` | Normal: 3-6 min la primera vez, menos después |
| `secret not found` | Nombre distinto al de `apphosting.yaml` | Los nombres deben coincidir exactamente |
| Cambios no aparecen | Cache del navegador | Reintento duro (Ctrl+Shift+R) o revisa el rollout |

---

## Resumen de comandos

```bash
# 1. Instalar y autenticar
npm install -g firebase-tools
firebase login
firebase use --add

# 2. Crear secretos
npx firebase-tools@latest apphosting:secrets:set lealpass-database-url
npx firebase-tools@latest apphosting:secrets:set lealpass-admin-password
npx firebase-tools@latest apphosting:secrets:set lealpass-admin-session-secret
npx firebase-tools@latest apphosting:secrets:set lealpass-restaurant-session-secret

# 3. Crear tablas en la base
DATABASE_URL="postgresql://...:5432/postgres" npx drizzle-kit push

# 4. Crear backend y desplegar
firebase apphosting:backends:create lealpass
firebase deploy --only apphosting

# 5. Verificar
curl https://TU-BACKEND--TU-PROYECTO.hostingservice.app/api/health

# 6. Cada cambio nuevo
git push origin main
```

---

## Comparación: Firebase vs Vercel vs Supabase

Para que elijas con datos en Dev Media Chile:

| Aspecto | Firebase App Hosting | Vercel | Supabase (solo DB) |
|---|---|---|---|
| Aloja Next.js con SSR | ✅ vía Cloud Run | ✅ nativo | ❌ solo base de datos |
| Base PostgreSQL propia | ❌ (usa Cloud SQL aparte) | ❌ | ✅ |
| Capa gratuita de cómputo | ✅ generosa (Cloud Run) | ✅ Hobby | ✅ (500 MB DB) |
| Deploy por `git push` | ✅ | ✅ | ✅ (edge functions) |
| Región en Sudamérica | ❌ (`us-west1` más cercano) | ✅ `sao1` (São Paulo) | ✅ São Paulo |
| Requiere tarjeta | ✅ Blaze | ❌ Hobby | ❌ |
| Autenticación incluida | ✅ Firebase Auth | ✅ NextAuth | ✅ Supabase Auth |
| Ideal si… | ya usas GCP o quieres Firebase Auth | quieres la mejor DX | priorizas la DB en LatAm |

**Nuestra recomendación para Chile:** Firebase App Hosting (con `us-west1`) + Supabase
(São Paulo) da la mejor combinación de latencia y costo. Si el único motivo para Firebase es
usar **Firebase Auth** o **FCM push notifications**, ambos se pueden agregar al proyecto actual
sin cambiar el hosting.

---

© Dev Media Chile SpA · Santiago de Chile · hola@lealpass.cl
