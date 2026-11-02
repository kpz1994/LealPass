#!/usr/bin/env bash
# ===================================================================
# LealPass · conectar y desplegar en Firebase App Hosting
# Dev Media Chile
#
# Guía completa: FIREBASE.md
# Requisitos: firebase-tools >= 15.17 (soporta Next.js 16)
#
# Uso:
#   chmod +x scripts/setup-firebase.sh
#   ./scripts/setup-firebase.sh
# ===================================================================

set -uo pipefail

BOLD="\033[1m"; GREEN="\033[0;32m"; YELLOW="\033[1;33m"; RED="\033[0;31m"; CYAN="\033[0;36m"; RESET="\033[0m"
say()  { printf "${BOLD}%s${RESET}\n" "$1"; }
ok()   { printf "${GREEN}✅ %s${RESET}\n" "$1"; }
warn() { printf "${YELLOW}⚠️  %s${RESET}\n" "$1"; }
step() { printf "\n${CYAN}━━━ %s ━━━${RESET}\n" "$1"; }

FB="npx -y firebase-tools@latest"

step "1/8 Verificando herramientas"

command -v node >/dev/null 2>&1 || { printf "${RED}❌ Node.js no está instalado${RESET}\n"; exit 1; }
NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]')"
ok "Node.js $(node -v)"
if [ "$NODE_MAJOR" -lt 20 ]; then
  warn "App Hosting requiere Node.js 20+. Tienes $(node -v)"
fi

if ! npx -y firebase-tools@latest --version >/dev/null 2>&1; then
  printf "${RED}❌ No se pudo ejecutar firebase-tools${RESET}\n"; exit 1
fi
FB_VERSION="$(npx -y firebase-tools@latest --version 2>/dev/null | tr -d 'v')"
ok "firebase-tools $FB_VERSION"
printf "   (Next.js 16 requiere >= 15.17)\n"

step "2/8 Autenticación en Firebase"

if $FB login:list >/dev/null 2>&1; then
  ok "Sesión de Firebase activa"
else
  warn "No hay sesión. Ejecutando 'firebase login'..."
  $FB login || { printf "${RED}❌ Login falló${RESET}\n"; exit 1; }
fi

step "3/8 Seleccionar proyecto"

PROJECT_ID="${FIREBASE_PROJECT_ID:-}"
if [ -z "$PROJECT_ID" ]; then
  warn "Define tu proyecto con:  export FIREBASE_PROJECT_ID=tu-project-id"
  printf "   Puedes ver los tuyos con:  %s\n" "$FB projects:list"
  printf "\n   ¿ID del proyecto a usar? (Enter para elegirlo ahora de la lista) "
  read -r PROJECT_ID
  if [ -z "$PROJECT_ID" ]; then
    $FB projects:list || true
    printf "   ID del proyecto: "
    read -r PROJECT_ID
  fi
fi
[ -z "$PROJECT_ID" ] && { printf "${RED}❌ Sin project ID${RESET}\n"; exit 1; }
$FB use --add "$PROJECT_ID" >/dev/null 2>&1 || $FB use "$PROJECT_ID"
ok "Proyecto seleccionado: $PROJECT_ID"

step "4/8 Plan Blaze (obligatorio)"

PLAN=$($FB projects:get "$PROJECT_ID" 2>/dev/null | grep -i -E "blaze|metered|spark" | head -1)
if echo "$PLAN" | grep -qi "spark"; then
  warn "El proyecto parece estar en plan Spark. App Hosting NO funciona en Spark."
  printf "   Actualiza aquí:\n"
  printf "   https://console.firebase.google.com/project/%s/overview?purchaseBillingPlan=metered\n" "$PROJECT_ID"
  printf "\n   Presiona Enter cuando hayas activado Blaze... "
  read -r
else
  ok "Plan verificado (si aún no tienes Blaze, el deploy te lo indicará)"
fi

step "5/8 Secretos en Cloud Secret Manager"

SECRETS=(lealpass-database-url lealpass-admin-password lealpass-admin-session-secret lealpass-restaurant-session-secret)
for SECRET in "${SECRETS[@]}"; do
  if $FB apphosting:secrets:access "$SECRET" --project "$PROJECT_ID" >/dev/null 2>&1; then
    ok "Ya existe: $SECRET"
  else
    warn "Falta: $SECRET"
    printf "   Créalo con:\n"
    printf "   %s apphosting:secrets:set %s --project %s\n" "$FB" "$SECRET" "$PROJECT_ID"
  fi
done

printf "\n"
warn "Asegúrate de tener los 4 secretos antes de desplegar. Si falta alguno, créalo ahora"
printf "   en otra terminal y vuelve a ejecutar este script.\n"
printf "   ¿Continuar con la creación del backend? (y/N) "
read -r CONT
[ "${CONT,,}" = "y" ] || { ok "Detenido. Vuelve a ejecutar cuando tengas los secretos."; exit 0; }

step "6/8 Crear backend de App Hosting"

BACKEND_ID="lealpass"
if $FB apphosting:backends:list --project "$PROJECT_ID" 2>/dev/null | grep -q "$BACKEND_ID"; then
  ok "El backend '$BACKEND_ID' ya existe"
else
  warn "Creando backend (elige región us-west1 o us-central1)..."
  $FB apphosting:backends:create "$BACKEND_ID" --project "$PROJECT_ID" || {
    printf "\n${YELLOW}⚠️  Crea el backend manualmente en:${RESET}\n"
    printf "   https://console.firebase.google.com/project/%s/apphosting\n" "$PROJECT_ID"
    printf "   (ahí puedes conectar GitHub %s y activar el deploy automático)\n" "kpz1994/LealPass"
    exit 0
  }
fi

step "7/8 Desplegar"

if [ -f firebase.json ] && grep -q '"backendId"' firebase.json; then
  ok "firebase.json encontrado con el backendId configurado"
fi

$FB deploy --only apphosting --project "$PROJECT_ID" || {
  printf "\n${RED}❌ El deploy falló. Revisa los logs arriba.${RESET}\n"
  printf "   Problemas frecuentes (FIREBASE.md · APÉNDICE C):\n"
  printf "   · permission denied al leer un secreto -> %s apphosting:secrets:grantaccess\n" "$FB"
  printf "   · No lockfile found                     -> npm install y sube package-lock.json\n"
  printf "   · App Hosting requires the Blaze plan    -> paso 4\n"
  exit 1
}

step "8/8 Verificar"

BACKEND_URL=$($FB apphosting:backends:get "$BACKEND_ID" --project "$PROJECT_ID" 2>/dev/null | grep -o -E "https://[a-zA-Z0-9.-]+" | head -1)

printf "\n"
ok "¡Despliegue completado!"
printf "\n"
say "Verifica estas rutas:"
if [ -n "$BACKEND_URL" ]; then
  printf "  App          : %s\n" "$BACKEND_URL"
  printf "  Salud de DB  : %s/api/health   (debe responder {\"ok\":true})\n" "$BACKEND_URL"
  printf "  Admin        : %s/admin\n" "$BACKEND_URL"
  printf "\n"
  printf "  Prueba rápida:\n"
  printf "    curl %s/api/health\n" "$BACKEND_URL"
else
  printf "  Abre App Hosting en la consola para ver la URL:\n"
  printf "  https://console.firebase.google.com/project/%s/apphosting\n" "$PROJECT_ID"
fi

printf "\n"
say "Si /api/health responde {\"ok\":false}"
printf "  1. Revisa que lealpass-database-url use el puerto 6543 (pooler de Supabase)\n"
printf "  2. Codifica los caracteres especiales de la contraseña en la URL\n"
printf "  3. %s apphosting:secrets:grantaccess\n" "$FB"
printf "  4. Logs: %s apphosting:logs:read %s --project %s\n" "$FB" "$BACKEND_ID" "$PROJECT_ID"

printf "\n"
say "Deploy automático con git push"
printf "  Conecta GitHub en la consola (recomendado):\n"
printf "  App Hosting -> %s -> Settings -> Conecta %s\n" "$BACKEND_ID" "kpz1994/LealPass"
printf "\n"
