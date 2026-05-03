#!/bin/zsh

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
RUNTIME_DIR="$ROOT_DIR/.local-services"
PG_DIR="$RUNTIME_DIR/postgres"
PG_DATA="$PG_DIR/data"
PG_LOG="$PG_DIR/postgres.log"
REDIS_DIR="$RUNTIME_DIR/redis"
REDIS_LOG="$REDIS_DIR/redis.log"
REDIS_PID="$REDIS_DIR/redis.pid"

PG_HOST="${PGHOST:-127.0.0.1}"
PG_PORT="${PGPORT:-5432}"
PG_USER="${PGUSER:-pk}"
PG_DB="${PGDATABASE:-circular_finder}"
REDIS_HOST="${REDIS_HOST:-127.0.0.1}"
REDIS_PORT="${REDIS_PORT:-6379}"

for command_name in initdb pg_ctl pg_isready psql createdb redis-server redis-cli; do
  if ! command -v "$command_name" >/dev/null 2>&1; then
    echo "Missing required command: $command_name" >&2
    exit 1
  fi
done

mkdir -p "$PG_DIR" "$REDIS_DIR"

if [ ! -f "$PG_DATA/PG_VERSION" ]; then
  echo "Initializing local Postgres data directory..."
  initdb -D "$PG_DATA" -U "$PG_USER" --auth=trust --encoding=UTF8 --no-locale >/dev/null
fi

if ! pg_isready -h "$PG_HOST" -p "$PG_PORT" >/dev/null 2>&1; then
  echo "Starting local Postgres on $PG_HOST:$PG_PORT..."
  pg_ctl -D "$PG_DATA" -l "$PG_LOG" -o "-h $PG_HOST -p $PG_PORT" start >/dev/null
fi

for _ in {1..30}; do
  if pg_isready -h "$PG_HOST" -p "$PG_PORT" >/dev/null 2>&1; then
    break
  fi
  sleep 1
done

if ! pg_isready -h "$PG_HOST" -p "$PG_PORT" >/dev/null 2>&1; then
  echo "Postgres did not become ready on $PG_HOST:$PG_PORT" >&2
  exit 1
fi

if [ "$(psql -h "$PG_HOST" -p "$PG_PORT" -U "$PG_USER" -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname = '$PG_DB'")" != "1" ]; then
  echo "Creating database $PG_DB..."
  createdb -h "$PG_HOST" -p "$PG_PORT" -U "$PG_USER" "$PG_DB"
fi

if ! redis-cli -h "$REDIS_HOST" -p "$REDIS_PORT" ping >/dev/null 2>&1; then
  echo "Starting local Redis on $REDIS_HOST:$REDIS_PORT..."
  redis-server \
    --bind "$REDIS_HOST" \
    --port "$REDIS_PORT" \
    --daemonize yes \
    --dir "$REDIS_DIR" \
    --pidfile "$REDIS_PID" \
    --logfile "$REDIS_LOG" \
    --save "" \
    --appendonly no >/dev/null
fi

for _ in {1..15}; do
  if redis-cli -h "$REDIS_HOST" -p "$REDIS_PORT" ping >/dev/null 2>&1; then
    break
  fi
  sleep 1
done

if ! redis-cli -h "$REDIS_HOST" -p "$REDIS_PORT" ping >/dev/null 2>&1; then
  echo "Redis did not become ready on $REDIS_HOST:$REDIS_PORT" >&2
  exit 1
fi

echo "Local backend services are ready."
echo "Postgres: postgresql://$PG_USER@$PG_HOST:$PG_PORT/$PG_DB"
echo "Redis: redis://$REDIS_HOST:$REDIS_PORT"
