---
name: thinkboard-api-module
description: >-
  Walks through creating or updating MERN Thinkboard REST API endpoints, Mongoose
  models, RBAC middleware, project activity logging, and matching frontend Axios hooks.
  Use this skill when adding or modifying backend controllers, routes, schemas, or
  frontend data-fetching hooks.
---

# ThinkBoard API & Data Module Workflow

Both `backend` and `frontend` use ES Modules (`"type": "module"`). Always use `import`/`export` with explicit `.js` extensions on backend relative imports—never `require()`.

## 1. Backend Layer Order

1. **Model** (`backend/src/models/<Entity>.js`):
   - Define the Mongoose schema with `{ timestamps: true }` when creation/update history matters (used by charts and activity feeds).
   - Sanitize subdocument arrays defensively in controllers if legacy documents might contain non-array values (e.g. `if (!Array.isArray(doc.activities)) doc.activities = [];`).
2. **Controller** (`backend/src/controllers/<entity>Controller.js`):
   - Export named async handlers (`getAll...`, `get...ById`, `create...`, `update...`, `delete...`).
   - Whitelist editable fields when handling `PUT`/`PATCH` requests—never spread `req.body` directly into a document.
   - Return Spanish user-facing error messages (`message`) and appropriate HTTP status codes (`400`, `401`, `403`, `404`, `500`).
3. **Routes** (`backend/src/routes/<entity>Routes.js`):
   - Apply auth and RBAC middleware from `backend/src/middleware/auth.js`:
     - `protectRoute` — verifies JWT cookie `token`, attaches `req.user` (without `password`).
     - `requireAdmin` — restricts to `role === "admin"`.
     - `requireAdminOrTeam` — restricts to `role === "admin" || role === "team"`.
   - Always place `protectRoute` before `requireAdmin` or `requireAdminOrTeam`.
4. **Register Route** (`backend/src/server.js`):
   - Mount under `/api/<resource>` **after** `express.json()`, `cookieParser()`, and `app.use("/api", rateLimiter)`, and **before** the production `app.get("*")` SPA fallback.

## 2. Domain Invariants

- **Client Role Scoping**: For any endpoint accessible to `role === "client"` (without `requireAdminOrTeam`), explicitly filter queries and authorize mutations against `req.user.assignedProjects`. Return `403` if a client requests an unassigned project.
- **Project Activity Logging**: When a mutation affects a project or a task linked to a project, append standardized entries using `buildProjectTaskActivity()` and `appendProjectActivities()` from `backend/src/utils/projectActivity.js`. Avoid duplicating task activities when merging via `sourceActivityId`.
- **Task Key Prefixes (`keyId`, `projectKeyId`, `globalKeyId`)**: When updating `project.projectKey`, backend updates linked `Note` documents (`projectController.js`). Because `PUT /api/projects/:id` returns the project without `tasks`, the frontend must call `fetchProject()` after a `projectKey` change to refresh task badges immediately.
- **Task Completion Tracking**: `Note.completedAt` is set/cleared when status transitions into or out of a completed state (`notesController.js`). Keep `completedAt` in sync so historical charts (`ProjectHistoryChart.jsx`) stay accurate.

## 3. Frontend Data Hook

Create or update `frontend/src/lib/use<Entities>.js`:

- Always import the shared Axios instance from `frontend/src/lib/axios.js` (configured with `withCredentials: true` and dynamic dev/prod `BASE_URL`).
- Return `{ <entities>, set<Entities>, loading, refetch }` (using `useCallback` for the fetcher).
- Match existing hook conventions (`frontend/src/lib/useValues.js`, `frontend/src/lib/useProjects.js`).

## 4. Verification

Verify backend syntax (`node --check`) and frontend lint/build using [verify.sh](../thinkboard-verify-and-deploy/scripts/verify.sh).
