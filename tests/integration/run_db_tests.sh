#!/usr/bin/env bash
# Applies the migration and seed to a fresh database and runs the RLS/integrity tests.
# Needs a reachable Postgres 15+ and psql. Configure with standard PG* environment variables.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$HERE/../.."
DB="garden_test_$(date +%s)"
psql -v ON_ERROR_STOP=1 -q -c "create database $DB" postgres
trap 'psql -q -c "drop database if exists $DB" postgres >/dev/null' EXIT
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f "$HERE/supabase_stubs.sql"
for m in "$ROOT"/supabase/migrations/*.sql; do psql -v ON_ERROR_STOP=1 -q -d "$DB" -f "$m"; done
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f "$ROOT/supabase/seed.sql"
psql -v ON_ERROR_STOP=1 -q -d "$DB" -v DBNAME="$DB" -f "$HERE/rls.test.sql"
