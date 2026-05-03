#!/bin/zsh

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"

export DATABASE_URL="${DATABASE_URL:-postgresql://pk@127.0.0.1:5432/circular_finder?schema=public}"
export DIRECT_URL="${DIRECT_URL:-$DATABASE_URL}"
export REDIS_URL="${REDIS_URL:-redis://127.0.0.1:6379}"
export CORS_ORIGINS="${CORS_ORIGINS:-http://localhost:3000,http://127.0.0.1:3000,http://localhost:3006,http://127.0.0.1:3006}"

zsh "$ROOT_DIR/scripts/start-local-stack.sh"

cd "$ROOT_DIR"
npx prisma generate
npx prisma db push

if [ "${SEED_DEMO:-true}" != "false" ]; then
  npm run prisma:seed
fi

npm run start:dev
