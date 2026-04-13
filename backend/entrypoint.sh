#!/usr/bin/env bash
set -eo pipefail


export DATABASE_URL="postgresql+asyncpg://${DB_USER}:${DB_PASSWORD}@${DB_HOST}:${DB_PORT}/${DB_NAME}"


echo "⏳ Waiting for PostgreSQL at ${DB_HOST}:${DB_PORT}..."
until pg_isready -h "${DB_HOST}" -p "${DB_PORT}" -U "${DB_USER}" -q; do
    sleep 2
done
echo "✅ PostgreSQL is ready."


echo "🔄 Running Alembic migrations..."
alembic upgrade head
echo "✅ Migrations complete."


echo "🌱 Seeding database..."
PGPASSWORD="${DB_PASSWORD}" psql \
    -h "${DB_HOST}" -p "${DB_PORT}" \
    -U "${DB_USER}" -d "${DB_NAME}" \
    -f /app/seed.sql --quiet \
    2>&1 || echo "ℹ️  Seed skipped (data may already exist)."


echo "🚀 Starting application..."
exec "$@"
