#!/bin/sh
set -e

# Run DB migrations before starting the server
echo "Running database migrations..."
alembic upgrade head
echo "Migrations complete."

exec "$@"
