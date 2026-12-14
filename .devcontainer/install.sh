#!/usr/bin/env bash
set -euo pipefail

# nginx, used by `make preview` (idempotent: skipped if already installed)
if ! dpkg -s nginx >/dev/null 2>&1; then
  sudo apt-get update
  sudo DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends nginx
  sudo rm -rf /var/lib/apt/lists/*
fi
