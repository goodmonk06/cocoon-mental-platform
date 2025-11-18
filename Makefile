.PHONY: help dev build start test lint docker-up docker-down setup seed clean

help: ## Show this help message
	@echo 'Usage: make [target]'
	@echo ''
	@echo 'Available targets:'
	@awk 'BEGIN {FS = ":.*?## "} /^[a-zA-Z_-]+:.*?## / {printf "  %-15s %s\n", $$1, $$2}' $(MAKEFILE_LIST)

setup: ## Initial setup: install dependencies and setup database
	@echo "📦 Installing dependencies..."
	npm install
	@echo "🗄️  Setting up database..."
	npm run db:push
	@echo "🌱 Seeding database..."
	npm run db:seed
	@echo "✅ Setup complete!"

dev: ## Start development server
	npm run dev

build: ## Build for production
	npm run build

start: ## Start production server
	npm run start

test: ## Run tests
	npm run test

test-watch: ## Run tests in watch mode
	npm run test:watch

lint: ## Run linter
	npm run lint

type-check: ## Run TypeScript type checking
	npm run type-check

docker-up: ## Start Docker containers (DB + Redis only)
	npm run docker:dev

docker-down: ## Stop Docker containers
	npm run docker:down

docker-logs: ## View Docker logs
	npm run docker:logs

db-push: ## Push schema changes to database
	npm run db:push

db-seed: ## Seed database with demo data
	npm run db:seed

db-studio: ## Open Prisma Studio
	npm run db:studio

db-reset: ## Reset database (WARNING: deletes all data)
	npm run db:reset

clean: ## Clean build artifacts and node_modules
	rm -rf .next
	rm -rf node_modules
	rm -rf dist

reset-all: clean ## Reset everything (clean + reset database)
	npm run db:reset
