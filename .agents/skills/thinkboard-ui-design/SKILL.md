---
name: thinkboard-ui-design
description: >-
  Guides UI implementation and redesigns in MERN Thinkboard using the Cobalt & Violet
  design system, light/dark tokens, high-contrast metadata pills, responsive mobile
  layouts, UTC date formatting, and Spanish UI conventions. Use this skill whenever
  creating or modifying React pages, views, cards, tables, modals, popovers, or charts
  in frontend/src/.
---

# ThinkBoard UI Design & Responsive Patterns

Follow these project-specific conventions when building or updating any UI inside `frontend/src/`.

## 1. Visual Tokens & Light/Dark Theme

Always support both light and dark modes via `useTheme().isDark` (`frontend/src/lib/ThemeContext.jsx`) and the semantic CSS custom properties defined in `frontend/src/index.css` and `frontend/tailwind.config.js`:

- **Surfaces**: `bg-canvas`, `bg-surface-lowest`, `bg-surface-low`, `bg-surface-mid`, `bg-surface-high`, `bg-surface-highest`.
- **Borders & Text**: `border-outline-subtle`, `border-outline-strong`, `text-base-content`, `text-on-surface-variant`.
- **Brand & Semantic Tints**: `bg-primary-tint` / `text-on-primary-tint`, `bg-secondary-tint` / `text-on-secondary-tint`, `bg-tertiary-tint` / `text-on-tertiary-tint`, plus CSS variables (`--tb-info`, `--tb-info-container`, `--tb-success`, `--tb-success-container`, `--tb-warning`, `--tb-warning-container`, `--tb-error`, `--tb-error-container`, `--tb-on-*-container`).
- **Never** hardcode static mockup classes (`bg-white`, `text-gray-900`, or `light-*` prefixes from design exports).
- **Typography**:
  - `font-display` (`Afacad Flux`, weights 600–700) for page and section titles.
  - `font-sans` (`Instrument Sans`) for controls, labels, and body text.
  - `tb-tabular` (`Spline Sans Mono` + `tabular-nums`) for timers, counts, checklist ratios, task keys (`EATM-1`), and date ranges.

## 2. Dynamic High-Contrast Metadata Pills

All database-configured hex colors (statuses, priorities, values, projects, project types, labels, task sizes) **must** pass through `frontend/src/lib/colorUtils.js`:

- `getPillStyle(hexColor, isDark)` for generic pills (project status, project type, labels).
- `getStatusPill(statusName, hexColor, isDark)` for task statuses.
- `getPriorityPill(priorityName, hexColor, isDark)` for priorities.
- `getValuePill(valueName, hexColor, isDark)` for task value.
- `COBALT_VIOLET_PRESETS` for user-facing color pickers.

Do not render raw `backgroundColor: color` with hardcoded white/black text.

## 3. Responsive & Mobile Layout Rules

Apply these proven safeguards to prevent overlaps at 320px–430px viewports:

- **Sticky Headers**: Give the left side `min-w-0 flex-1 overflow-hidden` and truncate long keys/labels (`max-w-[92px] sm:max-w-none truncate`). Hide secondary text badges on `< sm` and collapse right-side action buttons to compact squares (`w-8 h-8 px-0 sm:w-auto sm:h-9 sm:px-3`).
- **Full-Width Editable Titles**: Avoid `min-w-[200px]` or `fieldSizing: "content"` on title `<textarea>` elements next to pills. Place the title at `w-full` on its own row, with status/type pills below (`flex flex-wrap items-center justify-between gap-2`).
- **Popovers & Date Pickers**: Never anchor wide popovers unconditionally with `right-0` on mobile (they clip past the left edge). Use `left-0 sm:left-auto sm:right-0 w-[min(18rem,calc(100vw-4.5rem))] sm:w-80`, and stack dual date inputs with `grid-cols-1 sm:grid-cols-2` plus `min-w-0`.
- **Controlled Dropdowns**: Use React state + `mousedown` outside-click + `Escape` listeners rather than daisyUI `dropdown-hover`, which breaks on touch devices.
- **Task Rows**: Prioritize title readability. Use a 2-row layout below `xl:` (`flex flex-col gap-2.5 xl:flex-row xl:items-center xl:justify-between`) so the title spans full width with `line-clamp-2 xl:truncate`, while badges and avatar sit cleanly in row 2.
- **Completed Tasks Noise Reduction**: Default project/task summary lists to hiding completed items when appropriate, with an explicit toggle (`Ver completadas (N)` / `Ocultar completadas`).

## 4. Dates, Markdown & Localization

- **Calendar Dates (`startDate`, `endDate`, `dueDate`)**: Dates stored as UTC midnight ISO strings (`YYYY-MM-DDT00:00:00.000Z`) shift one day back in negative UTC offsets if formatted locally. Format them with `timeZone: "UTC"` (see `frontend/src/components/project/projectHelpers.js`) and serialize `<input type="date">` values as `${val}T00:00:00.000Z`.
- **Markdown**: Reuse `frontend/src/components/MarkdownEditor.jsx` (Tiptap + `@mentions`) and `frontend/src/components/MarkdownRenderer.jsx`.
- **Icons & Language**: Use `lucide-react` icons only. Keep UI labels in Spanish consistent with the app (`Checklist`, `Etiquetas`, `Descripción`, `Criterios de aceptación`, `Ocultar completadas`, `Cerrar`), while preserving established labels like `+ New Note` and `BackLog`.

## 5. Verification

After UI edits, run the workspace check script from [thinkboard-verify-and-deploy](../thinkboard-verify-and-deploy/SKILL.md) to confirm zero ESLint errors and a clean Vite production build.
