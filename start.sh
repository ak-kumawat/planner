#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

if ! command -v node >/dev/null 2>&1; then
  echo "Error: Node.js 24+ is required. Download from https://nodejs.org/"
  exit 1
fi

echo "Starting APEX 40+ Placement Command Center on http://localhost:4040 ..."
exec node server/index.js --open
