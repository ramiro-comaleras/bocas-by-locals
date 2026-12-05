#!/usr/bin/env bash
# =====================================================================
# Entorno local SIN Docker, solo para pruebas (CI, máquinas sin Docker).
# Lo normal es usar Supabase en la nube o `npx supabase start` (con Docker).
#
#   1. Postgres local (initdb/pg_ctl del sistema) en el puerto 54322
#   2. Roles/esquemas mínimos de Supabase (shim.sql) + migraciones + semilla
#   3. Emulador de la API de Supabase en Node (emulator.mjs) en el puerto 54321
#
# Requisitos: PostgreSQL 15+ instalado, Node 20+.
# Uso:  npm run stack:start   ·   npm run stack:stop   ·   npm run stack:reset
# Las claves para .env.local quedan en .dev-stack/supabase.env
# =====================================================================
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
STACK="$ROOT/.dev-stack"
PG_PORT=54322
API_PORT=54321
JWT_SECRET="super-secret-jwt-token-with-at-least-32-characters-long"

PGBIN="${PGBIN:-$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1 || true)}"
if [ -z "$PGBIN" ]; then PGBIN="$(dirname "$(command -v pg_ctl)")"; fi

mkdir -p "$STACK"/{logs,pids,storage,mail}

# initdb/pg_ctl no corren como root: en ese caso se usa el usuario postgres del sistema.
as_pg() { if [ "$(id -u)" = "0" ]; then runuser -u postgres -- "$@"; else "$@"; fi; }
psql_db() { "$PGBIN/psql" -h 127.0.0.1 -p "$PG_PORT" -U postgres -d postgres -v ON_ERROR_STOP=1 -q "$@"; }

# ---------------- Postgres ----------------
if [ ! -f "$STACK/pgdata/PG_VERSION" ]; then
  echo "> initdb"
  mkdir -p "$STACK/pgdata"
  if [ "$(id -u)" = "0" ]; then chown postgres "$STACK/pgdata" "$STACK/logs"; fi
  as_pg "$PGBIN/initdb" -D "$STACK/pgdata" -U postgres --auth=trust -E UTF8 --locale=C.UTF-8 >/dev/null
fi
if ! as_pg "$PGBIN/pg_ctl" -D "$STACK/pgdata" status >/dev/null 2>&1; then
  echo "> postgres :$PG_PORT"
  as_pg "$PGBIN/pg_ctl" -D "$STACK/pgdata" -o "-p $PG_PORT -k /tmp -c timezone=UTC" -l "$STACK/logs/postgres.log" -w start >/dev/null
fi

# ---------------- Esquema ----------------
psql_db -f "$ROOT/scripts/dev-stack/shim.sql" >/dev/null
for file in "$ROOT"/supabase/migrations/*.sql; do
  name="$(basename "$file")"
  if [ -z "$(psql_db -tAc "select 1 from local_dev.migrations where name = '$name'")" ]; then
    echo "> migración $name"
    psql_db -1 -f "$file" >/dev/null
    psql_db -c "insert into local_dev.migrations (name) values ('$name')" >/dev/null
  fi
done
if [ "${SKIP_SEED:-0}" != "1" ]; then
  psql_db -1 -f "$ROOT/supabase/seed.sql" >/dev/null
  echo "> semilla aplicada"
fi

# ---------------- Claves ----------------
ANON_KEY="$(JWT_SECRET="$JWT_SECRET" ROLE=anon node "$ROOT/scripts/dev-stack/sign-key.mjs")"
SERVICE_KEY="$(JWT_SECRET="$JWT_SECRET" ROLE=service_role node "$ROOT/scripts/dev-stack/sign-key.mjs")"
cat >"$STACK/supabase.env" <<EOF
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:$API_PORT
NEXT_PUBLIC_SUPABASE_ANON_KEY=$ANON_KEY
SUPABASE_SERVICE_ROLE_KEY=$SERVICE_KEY
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:$PG_PORT/postgres
EOF

# ---------------- Emulador de la API ----------------
if [ "${NO_API:-0}" != "1" ]; then
  if [ -f "$STACK/pids/api" ] && kill -0 "$(cat "$STACK/pids/api")" 2>/dev/null; then
    curl -s -o /dev/null "http://127.0.0.1:$API_PORT/__reload" || true
  else
    JWT_SECRET="$JWT_SECRET" STACK_DIR="$STACK" EMULATOR_PORT=$API_PORT \
      DATABASE_URL="postgresql://postgres:postgres@127.0.0.1:$PG_PORT/postgres" \
      nohup node "$ROOT/scripts/dev-stack/emulator.mjs" >"$STACK/logs/api.log" 2>&1 &
    echo $! >"$STACK/pids/api"
    for _ in $(seq 1 40); do curl -s -o /dev/null "http://127.0.0.1:$API_PORT/auth/v1/health" && break; sleep 0.25; done
  fi
fi

echo ""
echo "Entorno local listo:"
echo "  API Supabase (emulada)  http://127.0.0.1:$API_PORT"
echo "  Postgres                postgresql://postgres:postgres@127.0.0.1:$PG_PORT/postgres"
echo "  Magic links             $STACK/mail/"
echo "  Claves para .env.local  $STACK/supabase.env"
