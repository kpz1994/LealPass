# Subir LealPass a GitHub · paso a paso 🇨🇱

Guía para **Dev Media Chile**. Al final tendrás el código en GitHub con deploy
automático opcional hacia Firebase.

> ⚡ **Atajo:** si quieres ir rápido, salta directo a la **Opción A (paso 3)** para
> usar el asistente automático incluido en el proyecto.

---

## Qué hay ya hecho en el proyecto

No necesitas empezar de cero. Esto ya está listo:

| Elemento | Estado |
|---|---|
| Repositorio Git inicializado | ✅ rama `main` |
| Commit inicial | ✅ 62 archivos, 18.225 líneas |
| `.gitignore` configurado | ✅ excluye `.env`, `node_modules`, `.next`, certificados |
| Verificación de secretos | ✅ sin credenciales reales en el código |
| Seguridad del panel admin | ✅ ya no acepta contraseña por defecto en producción |
| Asistente de conexión | ✅ `scripts/connect-github.sh` |

---

## PASO 1 · Crear el repositorio en GitHub

1. Entra a **<https://github.com/new>** (con tu sesión iniciada).
2. Completa:
   - **Repository name:** `lealpass`
   - **Description:** `Fidelización para restaurantes con pases en Apple/Google Wallet · Dev Media Chile`
   - Visibilidad: **Private** (recomendado: es lógica de negocio)
3. **Muy importante — deja SIN marcar estas tres casillas:**
   - ☐ Add a README file
   - ☐ Add .gitignore
   - ☐ Choose a license

   Si las marcas, GitHub crea un commit inicial y el `push` será rechazado
   porque los historiales no coinciden.
4. Clic en **Create repository**.
5. GitHub muestra una URL. Cópiala, por ejemplo:
   `https://github.com/tu-usuario/lealpass.git`

> **¿Público o privado?** Privado, salvo que quieras mostrarlo como portafolio.
> Si lo haces público, primero cambia la contraseña del admin (ver *Paso 6*).

---

## PASO 2 · Autenticarte en GitHub

GitHub **ya no acepta contraseñas**. Elige una de estas dos formas.

### Opción 1 · Personal Access Token (más simple)

1. GitHub → clic en tu foto → **Settings**.
2. Baja al final → **Developer settings**.
3. **Personal access tokens** → **Tokens (classic)**.
4. **Generate new token** → **Generate new token (classic)**.
5. **Note:** `lealpass-dev` · **Expiration:** 90 days o *No expiration*.
6. Marca el scope **`repo`** (acceso completo a repositorios).
7. **Generate token**.
8. **Copia el token ahora** (empieza con `ghp_`): no se vuelve a mostrar.

Ese token es tu "contraseña" cuando git lo pida.

### Opción 2 · SSH (una sola vez, luego nunca más pide nada)

```bash
# 1. Genera tu clave (acepta los valores por defecto con Enter)
ssh-keygen -t ed25519 -C "tu-correo@lealpass.cl"

# 2. Copia la clave pública al portapapeles
cat ~/.ssh/id_ed25519.pub
# en macOS:  cat ~/.ssh/id_ed25519.pub | pbcopy
# en Windows (Git Bash): clip < ~/.ssh/id_ed25519.pub

# 3. Pégala en GitHub → Settings → SSH and GPG keys → New SSH key
```

Prueba la conexión:

```bash
ssh -T git@github.com
# Debe responder: "Hi tu-usuario! You've successfully authenticated"
```

### Opción 3 · GitHub CLI (la más cómoda si trabajas mucho con GitHub)

```bash
# instalar: https://cli.github.com
gh auth login
# elige: GitHub.com → HTTPS → Login with a web browser
```

---

## PASO 3 · Conectar y subir el código

### Opción A · Con el asistente incluido (recomendado)

El proyecto trae un script que valida todo, crea el commit si falta y hace el push:

```bash
chmod +x scripts/connect-github.sh

# con HTTPS (usa el Personal Access Token como contraseña)
./scripts/connect-github.sh tu-usuario lealpass

# o con SSH (si configuraste la clave)
./scripts/connect-github.sh tu-usuario lealpass ssh
```

El script hace esto por ti:
- verifica que `.env` no se vaya a subir
- crea el commit si hay cambios pendientes
- registra el remoto `origin`
- comprueba si el repo existe en GitHub
- hace el `push` y te dice los próximos pasos

### Opción B · Manual, comando por comando

```bash
# 1. Asegúrate de estar en la carpeta del proyecto
cd ruta/a/tu-proyecto

# 2. Confirma el estado (ya debería estar todo commiteado)
git status
git log --oneline -1

# 3. Conecta el remoto  ← REEMPLAZA tu-usuario
git remote add origin https://github.com/tu-usuario/lealpass.git

# 4. Verifica el remoto
git remote -v
# origin  https://github.com/tu-usuario/lealpass.git (fetch)
# origin  https://github.com/tu-usuario/lealpass.git (push)

# 5. Sube el código
git push -u origin main
```

Cuando pida credenciales:
- **Username:** tu usuario de GitHub
- **Password:** pega el **Personal Access Token** (no tu contraseña de GitHub)

La opción `-u` guarda la relación, así que después solo necesitas `git push`.

### Si el push es rechazado

```bash
remote: Repository not found.
```
→ El repo no existe, el nombre está mal escrito, o es privado y no estás autenticado.

```bash
! [rejected] main -> main (fetch first)
```
→ Marcaste "Add a README" en GitHub. Resuelve con:

```bash
git pull origin main --allow-unrelated-histories --no-edit
git push -u origin main
```

---

## PASO 4 · Verificar que todo salió bien

1. Abre `https://github.com/tu-usuario/lealpass`.
2. Revisa esta lista:

| Debe aparecer | NO debe aparecer |
|---|---|
| `src/` | ❌ `.env` |
| `package.json` | ❌ `node_modules/` |
| `apphosting.yaml` | ❌ `.next/` |
| `firebase.json` | ❌ `*.pem`, `*.p12`, `*.key` |
| `README.md`, `FIREBASE.md` | ❌ `firebase-debug.log` |
| `.env.example` | |

**La comprobación más importante:** busca `.env` en la lista de archivos. Si aparece,
**elimínalo del repo inmediatamente**:

```bash
git rm --cached .env
git commit -m "security: excluir .env del repositorio"
git push
# y rota todas tus credenciales (ver Paso 6)
```

### Comprobación por consola

```bash
# clona el repo en una carpeta temporal para ver exactamente qué se subió
git clone https://github.com/tu-usuario/lealpass.git /tmp/verificacion
ls -a /tmp/verificacion | grep -E "^\.env$" && echo "❌ .env se subió" || echo "✅ .env no está en el repo"
rm -rf /tmp/verificacion
```

---

## PASO 5 · Trabajar en el día a día

### Ciclo normal

```bash
git status                 # qué cambió
git add .                  # prepara todo
git commit -m "feat: agrego reporte de canjes"   # guarda
git push origin main       # sube a GitHub
```

### Mensajes de commit recomendados

Usa prefijos para mantener el historial legible:

| Prefijo | Cuándo usarlo | Ejemplo |
|---|---|---|
| `feat:` | funcionalidad nueva | `feat: exportar clientes a CSV` |
| `fix:` | corrección de error | `fix: geocerca no notificaba en radio mayor a 500 m` |
| `docs:` | solo documentación | `docs: actualizar guía de Firebase` |
| `refactor:` | reorganizar sin cambiar comportamiento | `refactor: extraer helper safeQuery` |
| `style:` | formato, sin cambios lógicos | `style: formatear panel admin` |
| `chore:` | tareas de mantenimiento | `chore: actualizar dependencias` |
| `security:` | corrección de seguridad | `security: exigir ADMIN_PASSWORD en producción` |

### Antes de cada push (recomendado)

```bash
npm run build     # si compila, no romperás el deploy
```

### Ver el historial

```bash
git log --oneline -10     # últimos 10 commits
git log --stat -1         # qué archivos cambió el último commit
git diff                  # cambios sin preparar
```

---

## PASO 6 · Seguridad después de subir

La contraseña del panel de administración (`23091994`) aparece como **ejemplo** en
`README.md` y `FIREBASE.md`. Si el repo va a ser visible por otras personas:

1. **Cambia la contraseña real** en tu `.env`:
   ```env
   ADMIN_PASSWORD=una-clave-larga-y-unica
   ```
2. **Opcional pero recomendado:** quítala también de la documentación:
   ```bash
   # reemplaza en README.md y FIREBASE.md
   sed -i 's/23091994/TU_CONTRASEÑA/g' README.md FIREBASE.md
   git add -A && git commit -m "docs: no exponer contraseña de ejemplo" && git push
   ```
3. **Genera los secretos de sesión únicos:**
   ```bash
   openssl rand -hex 32   # ADMIN_SESSION_SECRET
   openssl rand -hex 32   # RESTAURANT_SESSION_SECRET
   ```

### Si subiste algo sensible por error

Borrar el archivo en un commit nuevo **no** lo elimina del historial. Entonces:

1. **Rota la credencial comprometida** (lo más importante y lo primero).
2. Para limpiar el historial (destructivo, avisa a tu equipo):
   ```bash
   git filter-repo --path .env --invert-paths   # requiere: pip install git-filter-repo
   git push origin --force --all
   ```
3. En un repo privado con acceso limitado, normalmente basta con rotar la credencial.

---

## PASO 7 · Conectar GitHub con Firebase (deploy automático)

Una vez el código esté en GitHub, puedes hacer que cada `git push` a `main`
despliegue automáticamente. Detalle completo en **`FIREBASE.md` · PARTE 5B**.

Resumen:

1. Crea el backend en **Firebase console → App Hosting → Create backend**.
2. En **GitHub repository** clic en **Authorize GitHub** y concede acceso.
3. Elige el repositorio `lealpass` y la rama `main`.
4. Activa:
   - ✅ **Rollout on push to `main`** → deploy en producción
   - ✅ **Pull request checks** → URL de vista previa en cada PR
5. **Create and deploy**.

Desde ese momento:

```bash
git push origin main        # = deploy a producción
```

Y para probar sin tocar producción:

```bash
git checkout -b feature/nueva-funcionalidad
git add . && git commit -m "feat: algo nuevo"
git push origin feature/nueva-funcionalidad
# abre el Pull Request en GitHub → Firebase crea una URL de vista previa
```

---

## PASO 8 · Colaboración y protección de la rama

### Invitar a tu equipo

Repo → **Settings** → **Collaborators** → **Add people** → escribe su usuario →
**Add**. Recibirán un correo para aceptar.

### Proteger `main` (evita pushes accidentales)

1. Repo → **Settings** → **Branches**.
2. **Add branch protection rule**.
3. **Branch name pattern:** `main`.
4. Activa:
   - ✅ Require a pull request before merging
   - ✅ Require approvals: `1`
   - ✅ Require status checks to pass (Firebase aparece aquí si conectaste el paso 7)
5. **Create** / **Save changes**.

Con esto nadie puede subir directo a `main`: todo pasa por Pull Request revisado.

### Archivos que nunca deben ir a GitHub

- `.env` (credenciales de base de datos)
- `*.pem`, `*.p12`, `*.key` (certificados de Apple/Google Wallet)
- respaldos `.sql` con datos de clientes
- `firebase-debug.log`

Todos ya están excluidos en el `.gitignore` del proyecto.

---

## Referencia rápida de comandos

```bash
# ── primera vez ──────────────────────────────────────────────
git remote add origin https://github.com/tu-usuario/lealpass.git
git push -u origin main

# ── día a día ────────────────────────────────────────────────
git status
git add .
git commit -m "feat: mi cambio"
git push

# ── traer cambios del equipo ─────────────────────────────────
git pull

# ── ramas ────────────────────────────────────────────────────
git checkout -b feature/mi-rama     # crear y cambiar
git push origin feature/mi-rama     # subir la rama
git checkout main && git pull       # volver a main actualizada

# ── deshacer ─────────────────────────────────────────────────
git restore archivo.txt             # descartar cambios de un archivo
git restore --staged archivo.txt    # sacar del staging
git revert HEAD                     # deshacer el último commit (crea uno nuevo)

# ── inspeccionar ─────────────────────────────────────────────
git log --oneline -10
git remote -v
git ls-files                        # archivos que el repo controla
```

---

## Problemas frecuentes

| Síntoma | Causa | Solución |
|---|---|---|
| `Authentication failed` | Usaste contraseña en vez de token | Usa un Personal Access Token (Paso 2, opción 1) |
| `Repository not found` | Repo inexistente o mal escrito | Revisa el nombre y que exista en github.com/new |
| `! [rejected] (fetch first)` | Marcaste "Add a README" en GitHub | `git pull origin main --allow-unrelated-histories` |
| `Permission denied (publickey)` | SSH sin configurar | Usa HTTPS + token, o configura la clave SSH (Paso 2, opción 2) |
| `nothing to commit` | No hay cambios | Normal: no hay nada nuevo que subir |
| `.env` aparece en GitHub | `.gitignore` no se aplicó | `git rm --cached .env` + rotar credenciales |
| `failed to push some refs` | Otro equipo subió antes | `git pull --rebase` y luego `git push` |
| Pide usuario/contraseña en cada push | Remoto en HTTPS sin cache de credenciales | `git config --global credential.helper store` o usa SSH |

---

© Dev Media Chile SpA · Santiago de Chile · hola@lealpass.cl
