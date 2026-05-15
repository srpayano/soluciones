#!/bin/bash
set -e

echo "============================================"
echo "  WS-CRM - WhatsApp Campaign CRM"
echo "============================================"

# ---- INTERNAL REDIS ----
if [ -z "$REDIS_HOST" ]; then
  echo "📦 REDIS_HOST not set - starting internal Redis..."
  redis-server --daemonize yes --dir /app/data --appendonly yes --appendfilename redis.aof
  export REDIS_HOST=localhost
  export REDIS_PORT=6379
  echo '✅ Redis running - internal'
fi

# ---- START APP ----
echo "🚀 Starting WS-CRM..."
exec node server.js