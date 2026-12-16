#!/usr/bin/env bash
set -euo pipefail

# nginx, used by `make preview` (idempotent: skipped if already installed)
if ! dpkg -s nginx >/dev/null 2>&1; then
  sudo apt-get update
  sudo DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends nginx
  sudo rm -rf /var/lib/apt/lists/*
fi

# Playwright CLI and Chromium with its system dependencies, for browser checks against `make preview`
# (idempotent: the npm install is skipped if the CLI is present; `playwright install` skips what it already has)
if ! command -v playwright >/dev/null 2>&1; then
  npm install --global playwright
fi
playwright install --with-deps chromium
sudo rm -rf /var/lib/apt/lists/*
