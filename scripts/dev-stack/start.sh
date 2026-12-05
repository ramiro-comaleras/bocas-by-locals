#!/usr/bin/env bash
# =====================================================================
# Entorno local SIN Docker para pruebas (Postgres + PostgREST + GoTrue + storage mínimo).
# Lo normal es usar Supabase en la nube o `npx supabase start` (con Docker).
# Este script existe para poder probar en máquinas sin Docker (CI, sandbox).
#
# Requisitos: Postgres 15+ instalado (initdb/pg_ctl/psql), Node 20+, curl, tar.
# Uso:  npm run stack:start   ·   npm run stack:stop   ·   npm run stack:reset
# Escribe las claves en .dev-stack/supabase.env para copiar a .env.local.
# =====================================================================
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
STACK="$ROOT/.dev-stack"
PG_PORT=54322
REST_PORT=54330
AUTH_PORT=54329
GATEWAY_PORT=54321
SMTP_PORT=54325
JWT_SECRET="super-secret-jwt-token-with-at-least-32-characters-long"
POSTGREST_VERSION="v12.2.12"
AUTH_VERSION="v2.180.0"

PGBIN="${PGBIN:-$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1 || true)}"
if [ -z "$PGBIN" ]; then PGBIN="$(dirname "$(command -v pg_ctl)")"; fi

mkdir -p "$STACK"/{bin,logs,pids,storage,mail}

# initdb/pg_ctl no corren como root: usar el usuario postgres del sistema.
as_pg() {
  if [ "$(id -u)" = "0" ]; then runuser -u postgres -- "$@"; else "$@"; fi
}

psql_db() { "$PGBIN/psql" -h 127.0.0.1 -p "$PG_PORT" -U postgres -d postgres -v ON_ERROR_STOP=1 -q "$@"; }

# ---------------- Postgres ----------------
if [ ! -f "$STACK/pgdata/PG_VERSION" ]; then
  echo "> initdb"
  mkdir -p "$STACK/pgdata"
  [ "$(id -u)" = "0" ] && chown postgres "$STACK/pgdata" "$STACK/logs"
  as_pg "$PGBIN/initdb" -D "$STACK/pgdata" -U postgres --auth=trust -E UTF8 --locale=C.UTF-8 >/dev/null
fi
if ! as_pg "$PGBIN/pg_ctl" -D "$STACK/pgdata" status >/dev/null 2>&1; then
  echo "> postgres :$PG_PORT"
  as_pg "$PGBIN/pg_ctl" -D "$STACK/pgdata" -o "-p $PG_PORT -k /tmp -c timezone=UTC" -l "$STACK/logs/postgres.log" -w start >/dev/null
fi

psql_db -f "$ROOT/scripts/dev-stack/shim.sql" >/dev/null

# ---------------- Binarios ----------------
if [ ! -x "$STACK/bin/postgrest" ]; then
  echo "> descargando PostgREST $POSTGREST_VERSION"
  curl -sSL "https://github.com/PostgREST/postgrest/releases/download/$POSTGREST_VERSION/postgrest-$POSTGREST_VERSION-linux-static-x86-64.tar.xz" | tar -xJ -C "$STACK/bin"
fi
if [ ! -x "$STACK/bin/auth/auth" ]; then
  echo "> descargando GoTrue (supabase/auth) $AUTH_VERSION"
  mkdir -p "$STACK/bin/auth"
  curl -sSL "https://github.com/supabase/auth/releases/download/$AUTH_VERSION/auth-$AUTH_VERSION-x86.tar.gz" | tar -xz -C "$STACK/bin/auth"
fi

start_bg() { # nombre comando...
  local name="$1"; shift
  if [ -f "$STACK/pids/$name" ] && kill -0 "$(cat "$STACK/pids/$name")" 2>/dev/null; then return; fi
  nohup "$@" >"$STACK/logs/$name.log" 2>&1 &
  echo $! >"$STACK/pids/$name"
  echo "> $name (pid $!)"
}

wait_http() { # url
  for _ in $(seq 1 60); do curl -s -o /dev/null "$1" && return 0; sleep 0.5; done
  echo "No responde: $1" >&2; return 1
}

# ---------------- GoTrue (crea el esquema auth) ----------------
cat >"$STACK/auth.env" <<EOF
API_EXTERNAL_URL=http://127.0.0.1:$GATEWAY_PORT/auth/v1
GOTRUE_API_HOST=127.0.0.1
PORT=$AUTH_PORT
GOTRUE_DB_DRIVER=postgres
DATABASE_URL=postgres://supabase_auth_admin:postgres@127.0.0.1:$PG_PORT/postgres?sslmode=disable
GOTRUE_DB_MIGRATIONS_PATH=$STACK/bin/auth/migrations
GOTRUE_SITE_URL=http://localhost:3000
GOTRUE_URI_ALLOW_LIST=http://localhost:3000/**,http://127.0.0.1:3000/**
GOTRUE_DISABLE_SIGNUP=false
GOTRUE_JWT_SECRET=$JWT_SECRET
GOTRUE_JWT_EXP=3600
GOTRUE_JWT_AUD=authenticated
GOTRUE_JWT_ADMIN_ROLES=service_role
GOTRUE_JWT_DEFAULT_GROUP_NAME=authenticated
GOTRUE_EXTERNAL_EMAIL_ENABLED=true
GOTRUE_MAILER_AUTOCONFIRM=true
GOTRUE_SMTP_HOST=127.0.0.1
GOTRUE_SMTP_PORT=$SMTP_PORT
GOTRUE_SMTP_ADMIN_EMAIL=admin@localhost
GOTRUE_SMTP_SENDER_NAME=Bocas local
GOTRUE_MAILER_URLPATHS_INVITE=/auth/v1/verify
GOTRUE_MAILER_URLPATHS_CONFIRMATION=/auth/v1/verify
GOTRUE_MAILER_URLPATHS_RECOVERY=/auth/v1/verify
GOTRUE_MAILER_URLPATHS_EMAIL_CHANGE=/auth/v1/verify
GOTRUE_RATE_LIMIT_EMAIL_SENT=1000
GOTRUE_LOG_LEVEL=warn
EOF
start_bg auth env $(grep -v '^#' "$STACK/auth.env" | xargs) "$STACK/bin/auth/auth"

# ---------------- Gateway + SMTP ----------------
start_bg gateway env JWT_SECRET="$JWT_SECRET" STACK_DIR="$STACK" GATEWAY_PORT=$GATEWAY_PORT SMTP_PORT=$SMTP_PORT \
  REST_URL="http://127.0.0.1:$REST_PORT" AUTH_URL="http://127.0.0.1:$AUTH_PORT" node "$ROOT/scripts/dev-stack/gateway.mjs"

wait_http "http://127.0.0.1:$AUTH_PORT/health"

# ---------------- Migraciones + semilla ----------------
for file in "$ROOT"/supabase/migrations/*.sql; do
  name="$(basename "$file")"
  applied="$(psql_db -tAc "select 1 from local_dev.migrations where name = '$name'")"
  if [ -z "$applied" ]; then
    echo "> migración $name"
    psql_db -1 -f "$file" >/dev/null
    psql_db -c "insert into local_dev.migrations (name) values ('$name')"
  fi
done
if [ "${SKIP_SEED:-0}" != "1" ]; then
  psql_db -1 -f "$ROOT/supabase/seed.sql" >/dev/null
fi

# ---------------- PostgREST ----------------
cat >"$STACK/postgrest.conf" <<EOF
db-uri = "postgres://authenticator:postgres@127.0.0.1:$PG_PORT/postgres"
db-schemas = "public"
db-anon-role = "anon"
db-extra-search-path = "public, extensions"
jwt-secret = "$JWT_SECRET"
server-host = "127.0.0.1"
server-port = $REST_PORT
EOF
start_bg postgrest "$STACK/bin/postgrest" "$STACK/postgrest.conf"
wait_http "http://127.0.0.1:$REST_PORT/"
# Recargar el esquema por si cambiaron las migraciones
psql_db -c "notify pgrst, 'reload schema'" >/dev/null

# ---------------- Claves ----------------
ANON_KEY="$(JWT_SECRET="$JWT_SECRET" ROLE=anon node "$ROOT/scripts/dev-stack/sign-key.mjs")"
SERVICE_KEY="$(JWT_SECRET="$JWT_SECRET" ROLE=service_role node "$ROOT/scripts/dev-stack/sign-key.mjs")"
cat >"$STACK/supabase.env" <<EOF
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:$GATEWAY_PORT
NEXT_PUBLIC_SUPABASE_ANON_KEY=$ANON_KEY
SUPABASE_SERVICE_ROLE_KEY=$SERVICE_KEY
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:$PG_PORT/postgres
EOF

echo ""
echo "Entorno local listo:"
echo "  API Supabase   http://127.0.0.1:$GATEWAY_PORT"
echo "  Postgres       postgresql://postgres:postgres@127.0.0.1:$PG_PORT/postgres"
echo "  Emails GoTrue  $STACK/mail/"
echo "  Claves         $STACK/supabase.env (copialas a .env.local)"
