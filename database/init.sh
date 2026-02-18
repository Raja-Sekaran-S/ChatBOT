#!/bin/bash
set -e

echo "Initializing PostgreSQL database..."

if [ -z "$POSTGRES_PASSWORD" ]; then
  export POSTGRES_PASSWORD=postgres
fi

# Wait for PostgreSQL to start
until pg_isready -h localhost -p 5432; do
  echo "Waiting for PostgreSQL to be ready..."
  sleep 2
done

# Run initialization script
psql -U postgres -f /docker-entrypoint-initdb.d/init.sql

echo "Database initialization completed!"
