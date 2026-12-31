---
name: thinkboard-verify-and-deploy
description: >-
  Runs verification checks (backend ESM syntax check, frontend ESLint, Vite production
  build) and documents Docker/EasyPanel production serving and resource constraints
  for MERN Thinkboard. Use this skill before completing changes, diagnosing build or
  chunk-loading issues, or updating Dockerfile/server.js production config.
---

# ThinkBoard Verification & Deployment

## 1. Run the Verification Script

Execute the helper script from the repository root (it automatically locates Node/npm via `nvm` when not on default `PATH`):

```bash
bash .agents/skills/thinkboard-verify-and-deploy/scripts/verify.sh
```

What it checks:
1. `node --check` on every `.js` file under `backend/src/`.
2. `npm run lint` inside `frontend/` (must exit with **0 errors**; 3 pre-existing `react-refresh/only-export-components` warnings live in `AuthContext.jsx`, `ThemeContext.jsx`, and `TimeTrackingContext.jsx`).
3. `npm run build` inside `frontend/` (verifies Vite bundling and chunk generation).

## 2. Production Serving Rules (`backend/src/server.js`)

When `NODE_ENV=production`:
- `index.html` must always be served with `Cache-Control: no-cache, no-store, must-revalidate` so clients pick up new chunk hashes after deploys.
- Files under `/assets` are served with `Cache-Control: public, max-age=31536000, immutable`.
- Missing `/assets/*` requests must return **404**—never fall back to `index.html` (prevents MIME-type mismatch errors on stale lazy chunks).
- Keep `lazyWithRetry` and the `vite:preloadError` reload handler in `frontend/src/App.jsx`.

## 3. Docker / EasyPanel Constraints (`Dockerfile`)

The production image is tuned for low-resource shared VPS environments (2 vCPU):
- Frontend build stage limits `GOMAXPROCS=1`, `UV_THREADPOOL_SIZE=2`, `NODE_OPTIONS="--max-old-space-size=1536"`, `npm_config_maxsockets=3`, and runs with `nice -n 19` and `--legacy-peer-deps`.
- Backend production stage installs `--omit=dev` with `--max-old-space-size=512`, creates `/app/uploads`, exposes port `5001`, and runs `node src/server.js` directly (no `npm` wrapper) to conserve RAM and handle `SIGTERM`.
- Required backend env vars: `MONGO_URI`, `JWT_SECRET`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `NODE_ENV`, and optional `PORT` / `UPLOADS_DIR`.

Do not remove the memory/socket/CPU limits in `Dockerfile` unless the deployment target changes.
