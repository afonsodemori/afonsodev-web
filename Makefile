PREVIEW_DIR := $(CURDIR)/.preview
PROD_ROOT := /usr/share/nginx/html
NGINX := nginx -p $(PREVIEW_DIR) -e stderr -c $(CURDIR)/nginx/preview.conf

.PHONY: build import-resume check preview preview-config

## Build the site into dist/: public/, src/assets/ and one page per language
build:
	@node scripts/build.mjs

## Update the resume keys of src/locales/*.json from the published Markdown resumes
import-resume:
	@node scripts/import-resume.mjs

## Validate the nginx config (default.conf + redirects.conf)
check: preview-config
	@$(NGINX) -t

## Serve dist/ with the production nginx site config at http://localhost:8080
preview: build preview-config
	@echo "Serving dist/ at http://localhost:8080 (Ctrl+C to stop)"
	@$(NGINX) -g 'daemon off;'

## Generate .preview/default.conf from nginx/default.conf with root swapped for ./dist
preview-config:
	@mkdir -p $(PREVIEW_DIR)/tmp
	@sed 's#root $(PROD_ROOT);#root $(CURDIR)/dist;#' nginx/default.conf > $(PREVIEW_DIR)/default.conf
	@grep -q 'root $(CURDIR)/dist;' $(PREVIEW_DIR)/default.conf || { echo "nginx/default.conf: expected 'root $(PROD_ROOT);'" >&2; exit 1; }
