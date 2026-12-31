---
name: thinkboard-media-storage
description: >-
  Guides maintenance and extensions of MERN Thinkboard's file uploads (images, PDFs),
  visual annotation pins/subtasks, video notes, persistent volume paths, lifecycle
  sync, and orphan cleanup cron. Use this skill when editing upload middleware,
  file/video/subtask/storage routes, or storage cleanup jobs.
---

# ThinkBoard Media & Persistent Storage

## 1. Key Files

- **Upload Middleware**: `backend/src/middleware/upload.js` (`UPLOADS_DIR`, `VIDEOS_UPLOADS_DIR`, `uploadSingleFile`, `uploadSingleVideo`).
- **Lifecycle Sync**: `backend/src/utils/fileSync.js` (`syncTaskFilesStatus`, `reconcileFilesLifecycle`).
- **Cleanup Cron**: `backend/src/cron/storageCleanup.js` (`resolveFsPath`, `runOrphanCleanup`).
- **Controllers & Routes**: `fileController.js`, `videoNoteController.js`, `subtaskController.js`, `storageController.js`.
- **Frontend Modules**: `frontend/src/components/annotations/`, `frontend/src/components/videonotes/`, `frontend/src/components/storage/StorageManagementView.jsx`, `frontend/src/lib/fileUtils.js`.

## 2. Critical Invariants

- **Persistent Volume Path**: Never use `path.resolve(process.cwd(), "uploads")`. In Docker/EasyPanel, `npm start --prefix backend` changes `cwd` to `/app/backend`, which is outside the mounted `/app/uploads` volume. Always import `UPLOADS_DIR` and `VIDEOS_UPLOADS_DIR` from `backend/src/middleware/upload.js` (resolution order: `process.env.UPLOADS_DIR` → `/app/uploads` if `/app` exists → `<project_root>/uploads`).
- **Upload Limits & Types**:
  - Attachments (`uploadSingleFile`, field `"file"`): `image/jpeg`, `image/png`, `image/webp`, `application/pdf`, max **50 MB** (`413` on `LIMIT_FILE_SIZE`).
  - Video notes (`uploadSingleVideo`, field `"video"` or `"file"`): WebM, MP4, Matroska, max **64 MB** (`413` on `LIMIT_FILE_SIZE`), saved under `VIDEOS_UPLOADS_DIR` (`uploads/videos/`).
- **Feature Flags**: Both upload middlewares check `BoardConfig.findOne().lean()` for `enableFileUploads === false` and `enableVideoNotes === false`, returning HTTP `403` when disabled by an admin.
- **Range Streaming & Missing Files**: `backend/src/server.js` sets `Accept-Ranges: bytes` on `/uploads` (required for video seeking) and returns a JSON `404` for missing files rather than falling back to `index.html`.
- **Lifecycle Sync & Orphan Cleanup**: Whenever a task (`Note`) is created, restored, archived, or deleted, call `syncTaskFilesStatus(taskId, "active" | "archived" | "deleted")`. Do **not** delete physical files immediately on task deletion unless explicitly requested via storage management—`runOrphanCleanup()` uses `markedForDeletionAt` with a default 30-day grace period and runs `reconcileFilesLifecycle()` first to self-heal mismatches.

## 3. Verification

Run [verify.sh](../thinkboard-verify-and-deploy/scripts/verify.sh) and confirm any filesystem path resolution uses `UPLOADS_DIR` / `resolveFsPath()` rather than hardcoded relative paths.
