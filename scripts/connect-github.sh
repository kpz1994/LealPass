#!/usr/bin/env bash
# ===================================================================
# LealPass · conectar este proyecto a GitHub
# Dev Media Chile
#
# Uso:
#   chmod +x scripts/connect-github.sh
#   ./scripts/connect-github.sh tu-usuario lealpass
#
# También puedes pasar la URL completa si usas SSH:
#   ./scripts/connect-github.sh tu-usuario lealpass ssh
# ===================================================================

set -euo pipefail

# ---------- colores ----------
BOLD="\033[1m"; GREEN="\033[0;32m"; YELLOW="\033[1;33m"; RED="\033[0;31m"; CYAN="\033[0;36m"; RESET="\033[0m"

say()  { printf "${BOLD}%s${RESET}\n" "$1"; }
ok()   { printf "${GREEN}✅ %s${RESET}\n" "$1"; }
warn() { printf "${YELLOW}⚠️  %s${RESET}\n" "$1"; }
err()  { printf "${RED}❌ %s${RESET}\n" "$1" >&2; exit 1; }

# ---------- argumentos ----------
GITHUB_USER="${1:-}"
REPO_NAME="${2:-lealpass}"
PROTOCOL="${3:-https}"

if [[ -z "$GITHUB_USER" ]]; then
  printf "${CYAN}Dev Media Chile · conectar LealPass a GitHub${RESET}\n\n"
  printf "Uso: %s\n" "$0 <usuario-github> [nombre-repo] [https|ssh]"
  printf "\nEjemplo:\n  %s mituadero lealpass\n" "$0"
  exit 1
fi

# ---------- validar entorno ----------
say "Verificando el proyecto..."

command -v git >/dev/null 2>&1 || err "git no está instalado. Instálalo desde https://git-scm.com"

if [[ ! -d .git ]]; then
  warn "No hay repositorio git, inicializando..."
  git init -q
  git branch -M main
fi

CURRENT_BRANCH="$(git branch --show-current 2>/dev/null || echo "")"
if [[ "$CURRENT_BRANCH" != "main" ]]; then
  git branch -M main
  ok "Rama renombrada a 'main'"
fi

# ---------- comprobar que .env no se sube ----------
if [[ -f .env ]] && git check-ignore -q .env; then
  ok ".env está excluido (tus secretos no se subirán)"
elif [[ -f .env ]]; then
  err "¡PELIGRO! .env existe pero NO está en .gitignore. Revisa .gitignore antes de continuar."
else
  ok "No hay archivo .env local"
fi

# ---------- crear commit si no hay nada ----------
if [[ -z "$(git status --porcelain)" && -z "$(git log --oneline -1 2>/dev/null || true)" ]]; then
  err "No hay commits ni archivos. ¿Estás en la carpeta correcta?"
fi

if [[ -n "$(git status --porcelain)" ]]; then
  warn "Hay cambios sin confirmar, creando commit..."
  git add -A
  git commit -q -m "chore: cambios antes de conectar a GitHub" || true
  ok "Commit creado"
else
  ok "Todo está confirmado"
fi

TOTAL_FILES="$(git ls-files | wc -l | tr -d ' ')"
COMMIT="$(git log --oneline -1 | head -c 40)"
ok "$TOTAL_FILES archivos listos · último commit: $COMMIT"

# ---------- construir URL ----------
if [[ "$PROTOCOL" == "ssh" ]]; then
  REMOTE_URL="git@github.com:${GITHUB_USER}/${REPO_NAME}.git"
else
  REMOTE_URL="https://github.com/${GITHUB_USER}/${REPO_NAME}.git"
fi

# ---------- registrar remoto ----------
if git remote get-url origin >/dev/null 2>&1; then
  OLD_URL="$(git remote get-url origin)"
  warn "Ya existe un remoto 'origin': $OLD_URL"
  git remote set-url origin "$REMOTE_URL"
  ok "Remoto actualizado a $REMOTE_URL"
else
  git remote add origin "$REMOTE_URL"
  ok "Remoto 'origin' agregado: $REMOTE_URL"
fi

# ---------- comprobar si el repo existe en GitHub ----------
printf "\n${BOLD}Comprobando si el repositorio existe en GitHub...${RESET}\n"
HTTP_CODE="$(curl -s -o /dev/null -w '%{http_code}' "https://github.com/${GITHUB_USER}/${REPO_NAME}")" || HTTP_CODE="000"

if [[ "$HTTP_CODE" == "200" ]]; then
  ok "El repositorio existe en GitHub"
elif [[ "$HTTP_CODE" == "404" ]]; then
  warn "El repositorio NO existe todavía (o es privado y no estás autenticado)"
  printf "\n"
  say "Crea el repositorio ahora:"
  printf "  1. Abre: ${CYAN}https://github.com/new${RESET}\n"
  printf "  2. Repository name: ${CYAN}%s${RESET}\n" "$REPO_NAME"
  printf "  3. Marca %sPrivate%s (recomendado)\n" "${BOLD}" "${RESET}"
  printf "  4. NO marques 'Add a README', '.gitignore' ni 'license'\n"
  printf "  5. Clic en %sCreate repository%s\n" "${BOLD}" "${RESET}"
  printf "\n"
  if command -v gh >/dev/null 2>&1; then
    printf "${GREEN}Tienes GitHub CLI instalado.${RESET} Puedes crearlo con:\n"
    printf "  gh repo create %s/%s --private --source=. --push\n" "$GITHUB_USER" "$REPO_NAME"
    printf "\n"
  fi
  printf "Cuando lo hayas creado, presiona %sEnter%s para continuar (o Ctrl+C para salir)... " "${BOLD}" "${RESET}"
  read -r
else
  warn "No pudimos comprobar GitHub (código $HTTP_CODE). Continuamos igualmente."
fi

# ---------- push ----------
printf "\n${BOLD}Subiendo a GitHub...${RESET}\n"
if git push -u origin main; then
  printf "\n"
  ok "¡Listo! Tu código está en GitHub"
  printf "\n"
  say "Resumen"
  printf "  Repositorio : %s\n" "https://github.com/${GITHUB_USER}/${REPO_NAME}"
  printf "  Rama        : main\n"
  printf "  Archivos    : %s\n" "$TOTAL_FILES"
  printf "  Commit      : %s\n" "$COMMIT"
  printf "\n"
  say "Próximos pasos"
  printf "  1. Verifica en GitHub que %s.env%s NO aparece en la lista de archivos\n" "${BOLD}" "${RESET}"
  printf "  2. Para conectar el deploy automático a Firebase:\n"
  printf "     %sFIREBASE.md%s · PARTE 5B\n" "${BOLD}" "${RESET}"
  printf "  3. Para subir la base de datos a Supabase:\n"
  printf "     %sREADME.md%s · sección 5\n" "${BOLD}" "${RESET}"
  printf "\n"
  say "Trabajo diario"
  printf "  ${CYAN}git add . && git commit -m \"mi cambio\" && git push origin main${RESET}\n"
  printf "\n"
else
  printf "\n"
  err "El push falló. Causas más comunes:

  1. El repositorio no existe aún  →  créalo en https://github.com/new

  2. No estás autenticado. GitHub ya no acepta contraseñas.
     Usa un Personal Access Token:
       GitHub → Settings → Developer settings
       → Personal access tokens → Tokens (classic)
       → Generate new token (scope: repo)
     Cuando git pida contraseña, pega el token.

  3. O autentícate con SSH:
       ssh-keygen -t ed25519 -C \"tu@correo.cl\"
       cat ~/.ssh/id_ed25519.pub   # cópiala en GitHub → Settings → SSH keys
       # y usa: ./scripts/connect-github.sh ${GITHUB_USER} ${REPO_NAME} ssh

  4. O usa GitHub CLI:
       gh auth login
"
fi
