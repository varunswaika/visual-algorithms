.PHONY: dev build test check lint

# Serves the page at the address vite prints.
dev:
	npm run dev

build:
	npm run build

test:
	npm test

check:
	npm ci
	npm test
	npm run build

lint:
	npm run lint
