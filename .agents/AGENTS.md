# Project Rules & Context: MERN Thinkboard

This file contains architecture context, project features, and strict behavioral guidelines for AI agents and developers working on the MERN Thinkboard workspace.

## Tech Stack Overview
- **Type**: MERN Stack Task Management & Kanban Application (MongoDB, Express, React, Node.js).
- **Frontend Framework**: React 19 via Vite.
- **Frontend Styling**: Tailwind CSS with daisyUI component library and Lucide React icons (`lucide-react`).
- **Routing**: React Router v7.
- **HTTP Client**: Axios (`frontend/src/lib/axios.js`).
- **Backend Framework**: Express.js (REST API architecture).
- **Database & Modeling**: MongoDB via Mongoose.
- **Caching & Rate Limiting**: Redis via Upstash & ioredis.
- **Deployment**: Docker containerization, compatible with EasyPanel and equivalent modern orchestrators.

## Core Domain & Architectural Context
- **Task & Board Management**: Projects are structured around notes/tasks displayed across Kanban boards (`NoteKanbanView.jsx`) and Lists (`NoteListView.jsx`).
- **Detailed Note Interface (`NoteDetailPage.jsx`)**:
  - **Compact & Clean UI**: Maintain minimal unnecessary top padding and horizontal-first alignment (e.g., inline labels row and tight section gaps) to match professional productivity tools (like Trello or Linear).
  - **Checklists**: Supports inline item title editing (via pencil button/double click), toggling completion, and automatic compact scroll view (`max-h-[240px]`) with expand/collapse controls ("Ver todas / Contraer") when exceeding 4 items.
  - **Comments & Threads**: Activities include system actions and user comments. Comments support 1-level threaded replies (`parentId`). By default, UI restricts initial discussion feed to the last 3 main comments with a "View More" toggle.
  - **Dynamic Metadata**: Task statuses, priorities, assigned team members, and colored labels can be modified inline via tailored dropdowns.
  - **Markdown Editor**: Task descriptions are rendered and edited using customizable Markdown components (`MarkdownEditor.jsx` & `MarkdownRenderer.jsx`).

## Design System: ThinkBoard Cobalt & Violet
- **Visual Identity**: Energetic, high-contrast design system pairing cool alabaster canvas (`#FAF8FF`) and crisp white data surfaces (`#FFFFFF`) in light mode (and deep slate `#11131B` / `#1A1B23` in dark mode) with vivid **Cobalt Blue** primary actions, **Electric Violet** secondary highlights, and **Emerald Teal** positive/completion accents.
- **Color Tokens** (defined in `frontend/tailwind.config.js` and `frontend/src/index.css` as `--tb-*` custom properties):
  - **Primary (Cobalt Blue)**: Light `#0037B0` (container `#1D4ED8`, tint `#DCE1FF` / on-tint `#002682`) · Dark `#B7C4FF` (on-primary `#002682`, container `#1D4ED8`, tint `#001551`). Drives primary CTAs (`+ New Note`), brand identity, active view toggles, and active sort column headers.
  - **Secondary (Electric Violet)**: Light `#712AE2` (container `#8A4CFC`, tint `#F3E8FF` / on-tint `#4C1D95`) · Dark `#D2BBFF` (container `#6001D1`, tint `#2E1065`). Highlights personal filters (`Mis tareas`), task counts, timer trigger, and active highlights.
  - **Tertiary (Emerald Teal)**: Light `#006855` (container `#00836C`, tint `#CCFBF1` / on-tint `#115E59`) · Dark `#74D8BD` (container `#00836C`, tint `#042F2E`).
  - **Semantic Status**: Warning Amber (`#B45309` / `#FEF3C7` / `#78350F`), Info Cerulean (`#0369A1` / `#E0F2FE` / `#0C4A6E`), Success Emerald (`#047857` / `#D1FAE5` / `#064E3B`), Error Crimson (`#BA1A1A` / `#FFDAD6` / `#93000A`).
  - **Surfaces & Outlines**: Canvas `#FAF8FF` (`#11131B` dark), Data surfaces `#FFFFFF` (`#1A1B23` dark), Low tint `#F3F2FE` (`#1E1F27` dark), Hairline outline `#D5D6E6` (`#434655` dark).
  - **High-Contrast Metadata Pills**: Always render status, priority, value, project, label, and size pills via `frontend/src/lib/colorUtils.js` (`getPillStyle`, `getStatusPill`, `getPriorityPill`, `getValuePill`) so every database-configured hex color stays vivid and accessible in both light and dark themes.
- **Typography** (loaded via Google Fonts in `frontend/index.html`):
  - **Display / Headlines (`font-display`)**: `Afacad Flux` (600–700) for brand title, page titles, and section headers.
  - **UI & Body (`font-sans`)**: `Instrument Sans` (400–700) for navigation, controls, task rows, and uppercase `11px` table column headers (`tracking-[0.06em]`).
  - **Monospace Tabular (`tb-tabular` / `font-mono`)**: `Spline Sans Mono` with `tabular-nums` for timers (`00:00:00`), checklist ratios (`0/4`), effort estimates (`2h (M)`), task IDs, and badge counts.
- **Shapes, Elevation & Motion**:
  - **Compact Precision**: `6px` (`rounded-md`) radius for buttons, inputs, and toolbar controls; `8px` (`rounded-lg`) for structural containers/tables; `9999px` (`rounded-full`) pill geometry for metadata badges.
  - **Tonal Layers + Hairline Outlines**: Rely on surface tone contrast and `1px` cool-tinted borders (`border-outline-subtle`) instead of heavy drop shadows.
  - **Crisp High-Scan Density**: `10px` vertical row padding (`py-2.5`) and clean horizontal hairline dividers (`border-surface-high`) in task tables.
  - **Motion**: `120ms ease-out` for interactive state changes (`duration-120`) and `200ms cubic-bezier(0.2, 0, 0, 1)` for surface entrances.

## Coding Guidelines
- **ES Modules Only**: Both `frontend` and `backend` strictly rely on ES Modules (`"type": "module"` in package.json). Always use `import`/`export` syntax, never use `require()`.
- **Environment Variables**: Managed via `dotenv`. Backend relies on `MONGO_URI`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, and `NODE_ENV`.
- **Development Workflows**:
  - Run frontend dev server: `cd frontend && npm run dev`.
  - Run backend dev server (via nodemon): `cd backend && npm run dev`.
- **Styling & Aesthetics**:
  - Prioritize standard Tailwind CSS utility classes, daisyUI components, and the ThinkBoard Cobalt & Violet semantic tokens (`bg-canvas`, `bg-surface-low`, `border-outline-subtle`, `text-on-surface-variant`, `bg-primary-tint`, `bg-secondary-tint`, etc.).
  - Avoid adding custom vanilla CSS unless strictly required.
  - Maintain consistent Spanish localized terminology in the UI (e.g., "Checklist", "Etiquetas", "Descripción", "Ocultar completados", "Eliminar", etc.) while preserving established workflow labels like `+ New Note` or `BackLog`.
  - Avoid heavy, grotesque typography (e.g., steer away from unnecessary `font-extrabold` headlines; use refined weights like `font-semibold` or `font-medium`).
- **Linting & Verification**: ESLint is configured in the frontend (`cd frontend && npm run lint`). Always maintain lint-compliant syntax and ensure components are exported cleanly.
- **Responsive UI**: Ensure all pages and modals look excellent across mobile, tablet, and desktop viewports using Tailwind's responsive prefixes.

