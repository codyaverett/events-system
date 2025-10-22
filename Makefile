# Event Dashboard - Development Makefile
# =======================================
# A self-documented Makefile for managing the Event Monitoring Dashboard

# Colors for output
YELLOW := \033[1;33m
GREEN := \033[1;32m
CYAN := \033[1;36m
RED := \033[1;31m
RESET := \033[0m

# Default target
.DEFAULT_GOAL := help

# Project variables
PROJECT_NAME = event-dash
COMPOSE_FILE = docker-compose.yml
COMPOSE_DEV_FILE = docker-compose.dev.yml

.PHONY: help
help: ## Show this help message
	@echo "$(CYAN)Event Dashboard - Make Commands$(RESET)"
	@echo "$(CYAN)================================$(RESET)"
	@echo ""
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "$(GREEN)%-20s$(RESET) %s\n", $$1, $$2}'
	@echo ""
	@echo "$(YELLOW)Examples:$(RESET)"
	@echo "  make build        # Build all containers"
	@echo "  make up           # Start all services"
	@echo "  make dev          # Start in development mode"
	@echo "  make logs         # View logs from all services"

.PHONY: build
build: ## Build all Docker containers
	@echo "$(YELLOW)Building all containers...$(RESET)"
	docker-compose build
	@echo "$(GREEN)✓ Build complete$(RESET)"

.PHONY: build-no-cache
build-no-cache: ## Build all containers without cache
	@echo "$(YELLOW)Building containers (no cache)...$(RESET)"
	docker-compose build --no-cache
	@echo "$(GREEN)✓ Build complete$(RESET)"

.PHONY: up
up: ## Start all services in production mode
	@echo "$(YELLOW)Starting all services...$(RESET)"
	docker-compose up -d
	@echo "$(GREEN)✓ Services started$(RESET)"
	@echo "Dashboard: http://localhost:3000"
	@echo "API: http://localhost:5000"

.PHONY: down
down: ## Stop all services
	@echo "$(YELLOW)Stopping all services...$(RESET)"
	docker-compose down
	@echo "$(GREEN)✓ Services stopped$(RESET)"

.PHONY: restart
restart: down up ## Restart all services

.PHONY: dev
dev: ## Start services in development mode with hot reload
	@echo "$(YELLOW)Starting development environment...$(RESET)"
	docker-compose -f $(COMPOSE_FILE) -f $(COMPOSE_DEV_FILE) up

.PHONY: logs
logs: ## View logs from all services
	docker-compose logs -f

.PHONY: logs-api
logs-api: ## View logs from API service only
	docker-compose logs -f api

.PHONY: logs-dashboard
logs-dashboard: ## View logs from dashboard service only
	docker-compose logs -f dashboard

.PHONY: logs-db
logs-db: ## View logs from database service only
	docker-compose logs -f postgres

.PHONY: ps
ps: ## Show status of all services
	@docker-compose ps

.PHONY: exec-api
exec-api: ## Access API container shell
	docker-compose exec api sh

.PHONY: exec-dashboard
exec-dashboard: ## Access dashboard container shell
	docker-compose exec dashboard sh

.PHONY: exec-db
exec-db: ## Access database container shell
	docker-compose exec postgres psql -U eventdash -d eventdash

.PHONY: test
test: ## Run all tests
	@echo "$(YELLOW)Running tests...$(RESET)"
	@echo "$(CYAN)API tests:$(RESET)"
	docker-compose exec api npm test
	@echo "$(CYAN)Dashboard tests:$(RESET)"
	docker-compose exec dashboard npm test
	@echo "$(CYAN)CLI tests:$(RESET)"
	docker-compose exec cli npm test
	@echo "$(GREEN)✓ All tests complete$(RESET)"

.PHONY: test-api
test-api: ## Run API tests only
	docker-compose exec api npm test

.PHONY: test-dashboard
test-dashboard: ## Run dashboard tests only
	docker-compose exec dashboard npm test

.PHONY: test-cli
test-cli: ## Run CLI tests only
	docker-compose exec cli npm test

.PHONY: lint
lint: ## Run linters on all code
	@echo "$(YELLOW)Running linters...$(RESET)"
	docker-compose exec api npm run lint
	docker-compose exec dashboard npm run lint
	docker-compose exec cli npm run lint
	@echo "$(GREEN)✓ Linting complete$(RESET)"

.PHONY: format
format: ## Format all code
	@echo "$(YELLOW)Formatting code...$(RESET)"
	docker-compose exec api npm run format
	docker-compose exec dashboard npm run format
	docker-compose exec cli npm run format
	@echo "$(GREEN)✓ Formatting complete$(RESET)"

.PHONY: db-migrate
db-migrate: ## Run database migrations
	@echo "$(YELLOW)Running database migrations...$(RESET)"
	docker-compose exec api npm run migrate
	@echo "$(GREEN)✓ Migrations complete$(RESET)"

.PHONY: db-seed
db-seed: ## Seed database with sample data
	@echo "$(YELLOW)Seeding database...$(RESET)"
	docker-compose exec api npm run seed
	@echo "$(GREEN)✓ Database seeded$(RESET)"

.PHONY: db-reset
db-reset: ## Reset database (drop and recreate)
	@echo "$(RED)WARNING: This will delete all data!$(RESET)"
	@read -p "Are you sure? [y/N]: " confirm && [ "$$confirm" = "y" ] || exit 1
	@echo "$(YELLOW)Resetting database...$(RESET)"
	docker-compose down -v
	docker-compose up -d postgres
	sleep 5
	$(MAKE) db-migrate
	$(MAKE) db-seed
	@echo "$(GREEN)✓ Database reset complete$(RESET)"

.PHONY: cli
cli: ## Run CLI tool interactively
	docker-compose run --rm cli

.PHONY: clean
clean: ## Clean up all containers, volumes, and images
	@echo "$(RED)WARNING: This will remove all containers, volumes, and images!$(RESET)"
	@read -p "Are you sure? [y/N]: " confirm && [ "$$confirm" = "y" ] || exit 1
	@echo "$(YELLOW)Cleaning up...$(RESET)"
	docker-compose down -v --rmi all
	@echo "$(GREEN)✓ Cleanup complete$(RESET)"

.PHONY: backup
backup: ## Backup database
	@echo "$(YELLOW)Creating database backup...$(RESET)"
	@mkdir -p backups
	docker-compose exec postgres pg_dump -U eventdash eventdash > backups/backup_$$(date +%Y%m%d_%H%M%S).sql
	@echo "$(GREEN)✓ Backup complete$(RESET)"

.PHONY: restore
restore: ## Restore database from latest backup
	@echo "$(YELLOW)Restoring from latest backup...$(RESET)"
	@LATEST_BACKUP=$$(ls -t backups/*.sql 2>/dev/null | head -1); \
	if [ -z "$$LATEST_BACKUP" ]; then \
		echo "$(RED)No backup found$(RESET)"; \
		exit 1; \
	fi; \
	echo "Restoring from: $$LATEST_BACKUP"; \
	docker-compose exec -T postgres psql -U eventdash eventdash < $$LATEST_BACKUP
	@echo "$(GREEN)✓ Restore complete$(RESET)"

.PHONY: podman-up
podman-up: ## Start services using Podman
	@echo "$(YELLOW)Starting services with Podman...$(RESET)"
	podman-compose up -d
	@echo "$(GREEN)✓ Services started with Podman$(RESET)"

.PHONY: podman-down
podman-down: ## Stop services using Podman
	@echo "$(YELLOW)Stopping Podman services...$(RESET)"
	podman-compose down
	@echo "$(GREEN)✓ Podman services stopped$(RESET)"

.PHONY: install
install: ## Install dependencies for local development
	@echo "$(YELLOW)Installing dependencies...$(RESET)"
	cd api && npm install
	cd dashboard && npm install
	cd cli && npm install
	@echo "$(GREEN)✓ Dependencies installed$(RESET)"

.PHONY: dev-local
dev-local: ## Run services locally without Docker
	@echo "$(YELLOW)Starting local development...$(RESET)"
	@echo "$(CYAN)Start these in separate terminals:$(RESET)"
	@echo "  API:       cd api && npm run dev"
	@echo "  Dashboard: cd dashboard && npm run dev"
	@echo "  Database:  docker-compose up postgres"

.PHONY: version
version: ## Show version information
	@echo "$(CYAN)Event Dashboard Versions$(RESET)"
	@echo "========================"
	@echo "API:       $$(cd api && npm version | grep event-dash-api)"
	@echo "Dashboard: $$(cd dashboard && npm version | grep event-dash)"
	@echo "CLI:       $$(cd cli && npm version | grep event-dash-cli)"

.PHONY: status
status: ## Check health status of all services
	@echo "$(CYAN)Service Health Status$(RESET)"
	@echo "===================="
	@curl -s http://localhost:5000/health || echo "API: $(RED)Down$(RESET)"
	@curl -s http://localhost:3000 > /dev/null && echo "Dashboard: $(GREEN)Up$(RESET)" || echo "Dashboard: $(RED)Down$(RESET)"
	@docker-compose exec postgres pg_isready > /dev/null && echo "Database: $(GREEN)Up$(RESET)" || echo "Database: $(RED)Down$(RESET)"