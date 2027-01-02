#!/usr/bin/env bash
# Applies every migration to a disposable local Postgres with the Supabase shim and runs the SQL tests in
# supabase/tests. Usage: supabase/tests/local/run.sh  (needs Postgres 16 binaries; runs as a non-root user)
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd); root=$(cd "$here/../../.." && pwd)
bin=${PG_BIN:-/usr/lib/postgresql/16/bin}
data=$(mktemp -d); port=${PG_PORT:-54329}
run() { if [ "$(id -u)" = 0 ]; then su postgres -s /bin/bash -c "$*"; else bash -c "$*"; fi; }
[ "$(id -u)" = 0 ] && chown postgres "$data"
run "$bin/initdb -D $data -U postgres -A trust >/dev/null"
run "$bin/pg_ctl -D $data -o '-p $port -k /tmp -c listen_addresses=' -l $data/log -w start >/dev/null"
trap 'run "$bin/pg_ctl -D $data -m fast stop >/dev/null"; rm -rf "$data"' EXIT
psql() { command psql -X -q -v ON_ERROR_STOP=1 -h /tmp -p "$port" -U postgres -d postgres "$@"; }
psql -f "$here/shim.sql" >/dev/null
for m in "$root"/supabase/migrations/*.sql; do
  grep -v '^create extension if not exists pg_cron' "$m" | psql -f - >/dev/null || { echo "Migration failed: $(basename "$m")"; exit 1; }
done
echo "Applied $(ls "$root"/supabase/migrations/*.sql | wc -l) migrations"
status=0
for t in "$root"/supabase/tests/*.sql; do
  if out=$(psql -f "$t" 2>&1); then echo "PASS $(basename "$t")"; else echo "FAIL $(basename "$t")"; echo "$out" | tail -5; status=1; fi
done
exit $status
