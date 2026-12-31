#!/usr/bin/env bash
set -euo pipefail

# Locate Node / npm if not already on PATH (supports nvm setups)
if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
  if [ -d "${HOME}/.nvm/versions/node" ]; then
    LATEST_NODE_DIR="$(ls -1 "${HOME}/.nvm/versions/node" | sort -V | tail -n 1)"
    export PATH="${HOME}/.nvm/versions/node/${LATEST_NODE_DIR}/bin:${PATH}"
  fi
fi

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../../.." && pwd)"
cd "${ROOT_DIR}"

echo "==> Node: $(node -v) | npm: $(npm -v)"

echo "==> [1/3] Checking backend ESM syntax..."
while IFS= read -r -d '' file; do
  node --check "${file}"
done < <(find backend/src -name '*.js' -type f -print0 | sort -z)
echo "    Backend syntax OK."

echo "==> [2/3] Running frontend ESLint..."
(cd frontend && npm run lint)

echo "==> [3/3] Building frontend production bundle..."
(cd frontend && npm run build)

echo "==> All ThinkBoard verification checks passed."
