#!/bin/bash
set -e

echo "============================================"
echo "  WS-CRM - WhatsApp Campaign CRM"
echo "============================================"

# ---- INTERNAL POSTGRESQL ----
if [ -z "$DB_HOST" ]; then
  echo "📦 DB_HOST not set - starting internal PostgreSQL..."
  
  mkdir -p /app/data/pgdata
  
  # Check if PG already initialized
  if [ -f /app/data/pgdata/PG_VERSION ]; then
    echo "  PostgreSQL ya inicializado"
    # Clean up stale files from crash
    rm -f /app/data/pgdata/postmaster.pid 2>/dev/null || true
    chown -R postgres:postgres /app/data/pgdata
  else
    echo "  Initializing new database..."
    rm -rf /app/data/pgdata/*
    chown -R postgres:postgres /app/data/pgdata
    su-exec postgres initdb -D /app/data/pgdata
    echo "listen_addresses = '*'" >> /app/data/pgdata/postgresql.conf
    echo "port = 5432" >> /app/data/pgdata/postgresql.conf
    
    su-exec postgres pg_ctl -D /app/data/pgdata -l /app/data/pgdata/logfile start
    sleep 3
    
    DB_USER="${DB_USER:-ws_crm}"
    DB_PASSWORD="${DB_PASSWORD:-ws_crm_secret_2026}"
    DB_NAME="${DB_NAME:-ws_crm}"
    
    su-exec postgres psql -c "CREATE USER $DB_USER WITH PASSWORD '$DB_PASSWORD';" 2>/dev/null || true
    su-exec postgres psql -c "CREATE DATABASE $DB_NAME OWNER $DB_USER;" 2>/dev/null || true
    su-exec postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE $DB_NAME TO $DB_USER;" 2>/dev/null || true
    
    su-exec postgres pg_ctl -D /app/data/pgdata -l /app/data/pgdata/logfile stop
    sleep 2
    echo "  Database initialized!"
  fi
  
  # Try to start PostgreSQL
  PG_STARTED=0
  
  # Attempt 1: normal start
  rm -f /app/data/pgdata/postmaster.pid 2>/dev/null || true
  chown -R postgres:postgres /app/data/pgdata
  echo "  Intentando iniciar PostgreSQL..."
  if su-exec postgres pg_ctl -D /app/data/pgdata -l /app/data/pgdata/logfile start; then
    sleep 3
    if su-exec postgres psql -c "SELECT 1;" > /dev/null 2>&1; then
      PG_STARTED=1
      echo '✅ PostgreSQL running - internal'
    fi
  fi
  
  # Attempt 2: reset WAL if corrupted
  if [ "$PG_STARTED" = "0" ]; then
    echo "  PostgreSQL no inicio, intentando pg_resetwal..."
    su-exec postgres pg_ctl -D /app/data/pgdata -l /app/data/pgdata/logfile stop 2>/dev/null || true
    sleep 1
    rm -f /app/data/pgdata/postmaster.pid 2>/dev/null || true
    chown -R postgres:postgres /app/data/pgdata
    
    su-exec postgres pg_resetwal -f /app/data/pgdata 2>/dev/null && echo "  WAL reseteado" || echo "  pg_resetwal fallo, reinciando DB"
    
    # Try start again
    if su-exec postgres pg_ctl -D /app/data/pgdata -l /app/data/pgdata/logfile start; then
      sleep 3
      if su-exec postgres psql -c "SELECT 1;" > /dev/null 2>&1; then
        PG_STARTED=1
        echo '✅ PostgreSQL running - internal, WAL reseteado'
      fi
    fi
  fi
  
  # Attempt 3: full reinit as last resort
  if [ "$PG_STARTED" = "0" ]; then
    echo "  PostgreSQL corrupto, reinicializando base de datos..."
    su-exec postgres pg_ctl -D /app/data/pgdata stop 2>/dev/null || true
    sleep 1
    rm -rf /app/data/pgdata/*
    chown -R postgres:postgres /app/data/pgdata
    su-exec postgres initdb -D /app/data/pgdata
    echo "listen_addresses = '*'" >> /app/data/pgdata/postgresql.conf
    echo "port = 5432" >> /app/data/pgdata/postgresql.conf
    
    su-exec postgres pg_ctl -D /app/data/pgdata -l /app/data/pgdata/logfile start
    sleep 3
    
    DB_USER="${DB_USER:-ws_crm}"
    DB_PASSWORD="${DB_PASSWORD:-ws_crm_secret_2026}"
    DB_NAME="${DB_NAME:-ws_crm}"
    
    su-exec postgres psql -c "CREATE USER $DB_USER WITH PASSWORD '$DB_PASSWORD';" 2>/dev/null || true
    su-exec postgres psql -c "CREATE DATABASE $DB_NAME OWNER $DB_USER;" 2>/dev/null || true
    su-exec postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE $DB_NAME TO $DB_USER;" 2>/dev/null || true
    
    su-exec postgres pg_ctl -D /app/data/pgdata -l /app/data/pgdata/logfile stop
    sleep 2
    
    su-exec postgres pg_ctl -D /app/data/pgdata -l /app/data/pgdata/logfile start
    sleep 3
    
    if su-exec postgres psql -c "SELECT 1;" > /dev/null 2>&1; then
      PG_STARTED=1
      echo '✅ PostgreSQL running - internal, reinciado'
    else
      echo "❌ PostgreSQL no pudo iniciar, usando JSON fallback"
    fi
  fi
  
  if [ "$PG_STARTED" = "1" ]; then
    export DB_HOST=localhost
    export DB_PORT=5432
    DB_USER="${DB_USER:-ws_crm}"
    DB_PASSWORD="${DB_PASSWORD:-ws_crm_secret_2026}"
    DB_NAME="${DB_NAME:-ws_crm}"
    export DB_USER DB_PASSWORD DB_NAME
  fi
fi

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
exec node bot.js
