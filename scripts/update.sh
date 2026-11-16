#!/usr/bin/env bash
# ===================================================================
# LealPass · actualizar el sitio
# Dev Media Chile
#
# Hace el ciclo completo en un solo comando:
#   revisar cambios -> commit -> push a GitHub
#
# Uso:
#   ./scripts/update.sh "lo que cambié"
#   ./scripts/update.sh "fix: corregir el radio de la geocerca"
#
# Sin mensaje usa uno automático con la fecha.
# ===================================================================

set -uo pipefail

BOLD="\033[1m"; GREEN="\033[0;32m"; YELLOW="\033[1;33m"; RED="\033[0;31m"; CYAN="\033[0;36m"; RESET="\033[0m"
ok()   { printf "${GREEN}✅ %s${RESET}\n" "$1"; }
warn() { printf "${YELLOW}⚠️  %s${RESET}\n" "$1"; }
err()  { printf "${RED}❌ %s${RESET}\n" "$1" >&2; }

command -v git >/dev/null 2>&1 || err "git no está instalado"
[[ -d .git ]] || err "Esta carpeta no es un repositorio git. Ejecuta: git init"

# ---------- 1. qué cambió ----------
CHANGES="$(git status --porcelain)"
if [[ -z "$CHANGES" ]]; then
  printf "${CYAN}No hay cambios que subir.${RESET}\n"
  printf "Último commit en GitHub: ${BOLD}%s${RESET}\n" "$(git log --oneline -1)"
  exit 0
fi

printf "\n${BOLD}Cambios detectados:${RESET}\n"
printf "%s\n" "$CHANGES"
printf "\n"

# ---------- 2. comprobar que .env no se sube ----------
if git check-ignore -q .env 2>/dev/null; then
  ok ".env protegido (no se sube)"
else
  err "PELIGRO: .env existe y NO está en .gitignore. Cancelado por seguridad."
fi

if [[ -n "$(git status --porcelain | grep -E '^\?\? *\.env$')" ]]; then
  err "PELIGRO: .env aparecería en el commit. Cancelado."
fi

# ---------- 3. verificación de build (opcional, rápida) ----------
if [[ "${SKIP_BUILD:-0}" != "1" ]] && [[ -f package.json ]]; then
  printf "${CYAN}Compilando para verificar que nada se rompe...${RESET}\n"
  if npm run build >/tmp/lealpass-build.log 2>&1; then
    ok "Compilación exitosa"
  else
    warn "La compilación falló. Últimas líneas:"
    tail -12 /tmp/lealpass-build.log
    printf "\n"
    printf "¿Subir de todas formas? (y/N) "
    read -r FORCE
    [[ "${FORCE,,}" == "y" ]] || { err "Cancelado. Revisa el log en /tmp/lealpass-build.log"; }
    warn "Subiendo con build fallido"
  fi
fi

# ---------- 4. commit ----------
MSG="${1:-}"
if [[ -z "$MSG" ]]; then
  MSG="update: cambios del $(date '+%d-%m-%Y %H:%M')"
  warn "Sin mensaje, usando: $MSG"
fi

git add -A
git commit -q -m "$MSG" || err "El commit falló"
ok "Commit creado: $(git log --oneline -1)"

# ---------- 5. push ----------
BRANCH="$(git branch --show-current)"
printf "\n${CYAN}Subiendo a GitHub (%s)...${RESET}\n" "$BRANCH"

if git push origin "$BRANCH" 2>/tmp/lealpass-push.err; then
  printf "\n"
  ok "¡Actualización publicada en GitHub!"
  printf "\n"
  printf "  Repo    : %s\n" "$(git remote get-url origin | sed 's|https://github.com/|https://github.com/|')"
  printf "  Commit  : %s\n" "$(git log --oneline -1)"
  printf "  Rama    : %s\n" "$BRANCH"
  printf "\n"
  printf "${BOLD}Nota:${RESET} esto solo actualiza GitHub. Para que llegue a la web\n"
  printf "necesitas Firebase conectado (ver FIREBASE.md · PARTE 5B).\n"
  printf "Si ya lo conectaste, este push desplegó los cambios automáticamente.\n"
  printf "\n"
else
  printf "\n"
  err "El push falló:
$(cat /tmp/lealpass-push.err)

Causas comunes:
  · Sin autenticación  ->  crea un token en https://github.com/settings/tokens
                           y úsalo como contraseña, o ejecuta: gh auth login
  · Repo renombrado    ->  git remote set-url origin https://github.com/TU-USUARIO/LealPass.git
  · Sin permisos       ->  revisa que tu token tenga scope 'repo'"
fi
