#!/usr/bin/env bash
# Detiene el entorno local sin Docker. Con --reset borra también la base y los archivos.
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
STACK="$ROOT/.dev-stack"
PGBIN="${PGBIN:-$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1 || true)}"
if [ -z "$PGBIN" ]; then PGBIN="$(dirname "$(command -v pg_ctl)")"; fi
as_pg() { if [ "$(id -u)" = "0" ]; then runuser -u postgres -- "$@"; else "$@"; fi; }

for pidfile in "$STACK"/pids/*; do
  [ -f "$pidfile" ] || continue
  kill "$(cat "$pidfile")" 2>/dev/null && echo "> detenido $(basename "$pidfile")"
  rm -f "$pidfile"
done
if [ -d "$STACK/pgdata" ]; then
  as_pg "$PGBIN/pg_ctl" -D "$STACK/pgdata" -m fast stop >/dev/null 2>&1 && echo "> postgres detenido"
fi
if [ "${1:-}" = "--reset" ]; then
  rm -rf "$STACK/pgdata" "$STACK/storage" "$STACK/mail"
  echo "> base local borrada"
fi
