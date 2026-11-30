# Subir LealPass a Vercel · paso a paso 🇨🇱

Guía para **Dev Media Chile**. Al final tendrás la web pública en una URL
`https://lealpass.vercel.app` y cada `git push` actualizará el sitio solo.

> 📘 Otras guías: [GITHUB.md](./GITHUB.md) · [FIREBASE.md](./FIREBASE.md)

## ⚡ Resumen en una línea

1. Entra a <https://vercel.com/new> → importa `kpz1994/LealPass`
2. Agrega las variables de entorno → **Deploy**
3. Abre `/api/health` para confirmar que la base de datos conecta
4. Cada `git push` a `main` = la web se actualiza sola

---

## PASO 1 · Crear tu cuenta en Vercel

1. Entra a **<https://vercel.com/signup>**.
2. Clic en **Continue with GitHub** (la opción recomendada: conecta el repo directamente).
3. Autoriza a Vercel para acceder a tus repositorios.

No necesitas tarjeta de crédito para el plan **Hobby** (gratis, para uso no comercial).

> **Nota del plan Hobby:** es gratis pero los términos de Vercel lo limitan a proyectos
> personales/no comerciales. Para una empresa como Dev Media Chile atendiendo clientes,
> el paso a **Pro** ($20 USD/mes por usuario) es lo correcto cuando empieces a cobrar.

---

## PASO 2 · Antes de importar: tener la base de datos lista

Vercel ejecuta el código pero **no incluye PostgreSQL**. Necesitas una base de datos ya
creada (Supabase, Neon o Cloud SQL).

Si ya tienes Supabase del paso anterior, usa esa cadena de conexión:

```
postgresql://postgres.<ref>:<password>@aws-0-sa-east-1.pooler.supabase.com:6543/postgres
```

**Puerto 6543** (pooler) para la app en Vercel · **puerto 5432** solo para `drizzle-kit push`.

Verifica que las tablas existan antes de desplegar:

```bash
DATABASE_URL="postgresql://...:5432/postgres" npx drizzle-kit push
```

Si no las creas, la web se abre pero `/api/health` responderá `{"ok":false}` y los paneles
se verán vacíos.

---

## PASO 3 · Importar el proyecto

1. Entra a **<https://vercel.com/new>**.
2. En la lista **Import Git Repository**, busca **`kpz1994/LealPass`** y clic **Import**.
   Si no aparece, usa **Adjust GitHub App Permissions** y concede acceso al repo.
3. Vercel detecta **Next.js** automáticamente. No toques Build Command ni Output Directory.

---

## PASO 4 · Configurar las variables de entorno

En la pantalla de importación, sección **Environment Variables**, agrega:

| Nombre | Valor | Obligatoria |
|---|---|---|
| `DATABASE_URL` | tu cadena de Supabase con puerto **6543** | ✅ sí |
| `ADMIN_PASSWORD` | la contraseña del panel admin | ✅ sí |
| `ADMIN_SESSION_SECRET` | `openssl rand -hex 32` | recomendada |
| `RESTAURANT_SESSION_SECRET` | otro `openssl rand -hex 32` distinto | recomendada |

**Cómo agregar cada una:**

1. En el campo **Key** escribe el nombre exacto (`DATABASE_URL`).
2. En **Value** pega el valor.
3. Deja marcado **Production**, **Preview** y **Development** para las 4.
4. Clic en **Add** por cada una.

> ⚠️ Si la contraseña de la base tiene caracteres especiales, codifícalos en la URL:
> `@` → `%40`, `#` → `%23`, `?` → `%3F`, `/` → `%2F`.

**Opcionales (cuando tengas certificados de Wallet):**
`APPLE_WALLET_CERT`, `APPLE_WALLET_KEY`, `APPLE_WALLET_PASS_ID`,
`APPLE_WALLET_TEAM_ID`, `GOOGLE_WALLET_ISSUER_ID`, `GOOGLE_WALLET_SA_JSON`.

Luego clic en **Deploy**. La primera compilación tarda **1 a 2 minutos**.

---

## PASO 5 · Verificar que la web funciona

Cuando el deploy termine, Vercel muestra el botón **Continue to Dashboard** y la URL de tu
proyecto (algo como `https://lealpass-xxx.vercel.app`).

Abre esta ruta en el navegador:

```
https://tu-proyecto.vercel.app/api/health
```

| Respuesta | Significado |
|---|---|
| `{"ok":true}` | ✅ La base de datos conecta. Todo listo. |
| `{"ok":false}` | ❌ Vercel no llega a la base. Ver PASO 5.1 |

Luego revisa las demás rutas:

| Ruta | Deberías ver |
|---|---|
| `/` | Landing con vídeo y el plan de $30.000 + IVA ($35.700 total) |
| `/admin` | Login que pide contraseña |
| `/login` | Acceso del restaurante |
| `/activar` | Formulario de alta con geocerca |
| `/panel` | Redirige a `/login` si no hay sesión |

### PASO 5.1 Si `/api/health` responde `{"ok":false}`

1. **Dashboard → tu proyecto → Settings → Environment Variables.** ¿Está `DATABASE_URL`?
2. ¿Usa el **puerto 6543** (pooler) y no el 5432?
3. ¿La contraseña está **URL-encoded**?
4. Después de cambiar cualquier variable, clic en **Redeploy** (las variables nuevas no
   aplican al deploy que ya está corriendo).
5. Si sigue fallando, mira los errores reales: **Deployments → clic en el deploy → Runtime
   Logs**. Nuestro código imprime mensajes legibles como
   `[db] error del pool de conexiones: ...`

---

## PASO 6 · Cómo ver que la web se actualiza (tu pregunta clave)

Esto es lo importante: **una vez importado el proyecto, Vercel queda conectado a tu repo**.
A partir de ahí el flujo es automático:

```
tú editas el código
        ↓
./scripts/update.sh "mi cambio"     ← commit + push a GitHub
        ↓
GitHub avisa a Vercel (webhook)
        ↓
Vercel compila automáticamente
        ↓
la web pública ya muestra el cambio
```

### Cómo comprobarlo paso a paso

**1. Haz un cambio pequeño y súbelo:**

```bash
./scripts/update.sh "test: verificar que la web se actualiza"
```

**2. Mira el despliegue en tiempo real:**

- Dashboard → **Deployments**
- Aparece un item nuevo arriba con tu mensaje de commit y estado:
  - 🟡 **Building** (compilando)
  - 🟢 **Ready** (listo, ya está en la web)
  - 🔴 **Error** (falló, entra para ver el log)

**3. Confirma el cambio en la web:**

Abre la URL pública. Si el navegador muestra la versión vieja, es cache:
haz **Ctrl + Shift + R** (recarga forzada sin cache).

**4. Verifica qué versión está publicada:**

En la parte inferior derecha de cualquier página de Vercel, o en **Deployments**, cada deploy
muestra el **hash del commit**. Compáralo con:

```bash
git log --oneline -1
```

Si coinciden, lo que ves en la web es exactamente tu último commit.

### Tiempos reales

| Etapa | Duración |
|---|---|
| Push a GitHub → Vercel recibe el webhook | instantáneo |
| Compilación del proyecto | 1 a 2 minutos |
| Cambio visible en la web | al terminar el build |

### Vista previa en cada rama (recomendado)

Sin configurar nada, Vercel genera una **URL de preview distinta para cada branch y cada
Pull Request**. Úsalo para probar sin tocar la web pública:

```bash
git checkout -b feature/nueva-funcionalidad
# ... tus cambios ...
git add . && git commit -m "feat: algo nuevo"
git push origin feature/nueva-funcionalidad
```

En **Deployments** verás el deploy marcado como **Preview** con su propia URL. La web
principal (Production) sigue mostrando `main` y no se afecta.

---

## PASO 7 · Dominio propio (opcional)

1. Dashboard → tu proyecto → **Settings → Domains** → **Add**.
2. Escribe tu dominio (`lealpass.cl` o `www.lealpass.cl`).
3. Vercel te muestra los **registros DNS** a crear.
4. En tu proveedor (NIC Chile para un `.cl`) crea el registro:
   - Dominio raíz → registro **A** apuntando a `76.76.21.21`
   - Subdominio (`www`) → registro **CNAME** a `cname.vercel-dns.com`
5. Espera la propagación (de minutos a 24 h). Vercel emite el **SSL automáticamente**.

Para registrar un `.cl`: <https://www.nic.cl>

---

## PASO 8 · Mantenimiento

**Cambiar una variable de entorno:**
Dashboard → Settings → Environment Variables → edita → **Redeploy** (obligatorio para aplicar).

**Ver los logs de producción:**
Deployments → clic en el deploy → **Runtime Logs**. Ahí aparecen los errores de la app.

**Volver a una versión anterior:**
Deployments → los tres puntos del deploy bueno → **Instant Rollback**.
O simplemente `git revert HEAD && ./scripts/update.sh "revert"`.

**Redeploy manual sin nuevos commits:**
Deployments → los tres puntos del último deploy → **Redeploy**.

**Proteger `main` (recomendado con equipo):**
GitHub → Settings → Branches → Add rule para `main` → exigir Pull Request con 1 aprobación.
Con eso nadie despliega a producción por accidente.

---

## Vercel vs Firebase

| Aspecto | Vercel | Firebase App Hosting |
|---|---|---|
| Configuración | Casi nula | `apphosting.yaml` + CLI |
| Base de datos | Ninguna (traes la tuya) | Ninguna (traes la tuya) |
| Región LatAm | ✅ `sao1` (São Paulo) | ❌ `us-east4` / `us-west1` |
| Plan gratis | ✅ Hobby (uso no comercial) | Requiere Blaze con tarjeta |
| Deploy por push | ✅ automático | ✅ automático |
| Logs | Muy claros en el dashboard | Consola Firebase / Cloud Run |
| Vista previa por PR | ✅ automática | ✅ automática |

Para LealPass en Chile, Vercel con Supabase en São Paulo suele ser la combinación más
rápida de configurar y con mejor latencia. Ambas funcionan con el mismo código: solo cambia
dónde defines `DATABASE_URL`.

---

## Problemas frecuentes

| Síntoma | Causa | Solución |
|---|---|---|
| `{"ok":false}` en `/api/health` | Vercel no llega a la base | Puerto 6543, password URL-encoded, Redeploy |
| `Error: DATABASE_URL is required` en el build | Variable no definida | Agrégala en Environment Variables y Redeploy |
| `too many connections` | Conexión directa 5432 en producción | Usa el pooler 6543 |
| El cambio no se ve en la web | Cache del navegador | Ctrl + Shift + R |
| El deploy no se disparó | El push fue a otra rama | Vercel despliega a Production solo desde `main` |
| `Build Error: Module not found` | Dependencia nueva sin `package-lock.json` | `npm install` y sube el lockfile |
| Cookie de sesión no funciona | Falta `RESTAURANT_SESSION_SECRET` | Defínela y Redeploy |
| 404 en `/j/mi-local` | El slug no existe en la base | Revisa el slug en la tabla `restaurants` |

---

## Checklist final

- [ ] Cuenta Vercel creada con GitHub
- [ ] Tablas creadas en Supabase (`drizzle-kit push`)
- [ ] Repo `kpz1994/LealPass` importado
- [ ] `DATABASE_URL`, `ADMIN_PASSWORD` y los 2 secretos de sesión agregados
- [ ] `/api/health` responde `{"ok":true}`
- [ ] `/` muestra el plan de $30.000 + IVA con el total $35.700
- [ ] `/admin` pide la contraseña
- [ ] Un `git push` de prueba generó un deploy nuevo

---

© Dev Media Chile · Coquimbo, Chile · hola@lealpass.cl
