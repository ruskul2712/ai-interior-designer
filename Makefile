.PHONY: up down build migrate test logs

# Start all services
up:
	docker-compose up -d

# Start with logs
dev:
	docker-compose up

# Stop all services
down:
	docker-compose down

# Rebuild and start
build:
	docker-compose up --build -d

# Run database migrations
migrate:
	docker-compose exec backend alembic upgrade head

# Show migration status
migration-status:
	docker-compose exec backend alembic current

# Create a new migration
migration-create:
	docker-compose exec backend alembic revision --autogenerate -m "$(name)"

# Run backend tests
test:
	docker-compose exec backend pytest tests/ -v --cov=app --cov-report=term-missing

# View logs
logs:
	docker-compose logs -f

logs-backend:
	docker-compose logs -f backend

logs-frontend:
	docker-compose logs -f frontend

# Shell access
shell-backend:
	docker-compose exec backend bash

shell-db:
	docker-compose exec postgres psql -U ai_interior -d ai_interior_db

# Copy env files
setup-env:
	cp .env.example .env
	cp backend/.env.example backend/.env
	cp frontend/.env.example frontend/.env.local

# Install frontend deps locally (for IDE support)
frontend-install:
	cd frontend && npm install

# ─── Production (VPS) ────────────────────────────────────────

# First-time SSL certificate issue (run before prod-up)
# Replace yourdomain.com with your actual domain
ssl-init:
	docker-compose -f docker-compose.prod.yml run --rm certbot \
		certonly --webroot --webroot-path=/var/www/certbot \
		--email admin@yourdomain.com --agree-tos --no-eff-email \
		-d yourdomain.com -d www.yourdomain.com

# Start production stack
prod-up:
	docker-compose -f docker-compose.prod.yml up -d

# Rebuild and restart production stack
prod-build:
	docker-compose -f docker-compose.prod.yml up --build -d

# Stop production stack
prod-down:
	docker-compose -f docker-compose.prod.yml down

# Production logs
prod-logs:
	docker-compose -f docker-compose.prod.yml logs -f

# Run migrations in production
prod-migrate:
	docker-compose -f docker-compose.prod.yml exec backend alembic upgrade head
