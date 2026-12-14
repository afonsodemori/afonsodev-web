PREVIEW_DIR := $(CURDIR)/.preview
PROD_ROOT := /usr/share/nginx/html

.PHONY: build preview

## Copy public/ into dist/ (no build tooling yet)
build:
	@rm -rf dist && cp -r public dist

## Serve dist/ with the production nginx site config at http://localhost:8080
preview:
	@mkdir -p $(PREVIEW_DIR)/tmp
	@sed 's#root $(PROD_ROOT);#root $(CURDIR)/dist;#' nginx/default.conf > $(PREVIEW_DIR)/default.conf
	@grep -q 'root $(CURDIR)/dist;' $(PREVIEW_DIR)/default.conf || { echo "nginx/default.conf: expected 'root $(PROD_ROOT);'" >&2; exit 1; }
	@echo "Serving dist/ at http://localhost:8080 (Ctrl+C to stop)"
	@nginx -p $(PREVIEW_DIR) -e stderr -c $(CURDIR)/nginx/preview.conf -g 'daemon off;'
