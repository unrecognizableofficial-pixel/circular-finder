#!/bin/zsh

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
RUNTIME_DIR="$ROOT_DIR/.local-services"
PG_DATA="$RUNTIME_DIR/postgres/data"
REDIS_PID="$RUNTIME_DIR/redis/redis.pid"
REDIS_HOST="${REDIS_HOST:-127.0.0.1}"
REDIS_PORT="${REDIS_PORT:-6379}"

if command -v pg_ctl >/dev/null 2>&1 && [ -f "$PG_DATA/PG_VERSION" ]; then
  if pg_ctl -D "$PG_DATA" status >/dev/null 2>&1; then
    echo "Stopping local Postgres..."
    pg_ctl -D "$PG_DATA" stop -m fast >/dev/null
  fi
fi

if command -v redis-cli >/dev/null 2>&1; then
  if redis-cli -h "$REDIS_HOST" -p "$REDIS_PORT" ping >/dev/null 2>&1; then
    echo "Stopping local Redis..."
    redis-cli -h "$REDIS_HOST" -p "$REDIS_PORT" shutdown nosave >/dev/null 2>&1 || true
  elif [ -f "$REDIS_PID" ] && kill -0 "$(cat "$REDIS_PID")" >/dev/null 2>&1; then
    kill "$(cat "$REDIS_PID")" >/dev/null 2>&1 || true
  fi
fi

echo "Local backend services stopped."
