/**
 * Pure helper utilities for ProjectDetailPage and its subcomponents.
 */

export const getInitials = (name = "") => {
  if (!name || name === "Sin asignar") return "?";
  return name
    .trim()
    .split(/\s+/)
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
};

/**
 * Formats an ISO date string stored as a calendar date (e.g. 2026-12-01T00:00:00.000Z)
 * using UTC so it never shifts one day back in negative UTC offsets.
 */
export const formatShortDateUTC = (dateStr, options = {}) => {
  if (!dateStr) return "";
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return "";
  const { includeYear = true } = options;
  const formatted = date.toLocaleDateString("es-ES", {
    day: "2-digit",
    month: "short",
    ...(includeYear ? { year: "numeric" } : {}),
    timeZone: "UTC",
  });
  return formatted.replace(/\./g, "");
};

/**
 * Converts a stored ISO date string to a YYYY-MM-DD value for <input type="date">.
 */
export const toDateInputValue = (dateStr) => {
  if (!dateStr) return "";
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().split("T")[0];
};

/**
 * Converts a YYYY-MM-DD input value into a UTC midnight ISO string.
 */
export const dateInputToISO = (val) => {
  if (!val) return null;
  return `${val}T00:00:00.000Z`;
};

/**
 * Formats an activity timestamp compactly:
 * - Today -> "11:34 a. m."
 * - Earlier -> "15 dic, 11:34 a. m." (adds year if different year)
 */
export const formatActivityTime = (dateStr) => {
  if (!dateStr) return "";
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return "";

  const now = new Date();
  const isToday =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  const timePart = date.toLocaleTimeString("es-MX", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });

  if (isToday) return timePart;

  const sameYear = date.getFullYear() === now.getFullYear();
  const datePart = date
    .toLocaleDateString("es-ES", {
      day: "2-digit",
      month: "short",
      ...(sameYear ? {} : { year: "numeric" }),
    })
    .replace(/\./g, "");

  return `${datePart}, ${timePart}`;
};

/**
 * Formats numeric hours without trailing zeros noise (e.g. 0.72 -> "0.72", 5 -> "5").
 */
export const formatHours = (num) => {
  const val = Number(num) || 0;
  return Number(val.toFixed(2)).toString();
};

/**
 * Returns a contextual status subtitle for the project schedule KPI card.
 */
export const getScheduleSubtitle = (startDate, endDate, tasksProgress = 0) => {
  if (!startDate && !endDate) {
    return "Haz clic para definir fechas";
  }

  const todayUTC = new Date();
  const todayMid = Date.UTC(
    todayUTC.getFullYear(),
    todayUTC.getMonth(),
    todayUTC.getDate()
  );
  const msPerDay = 86400000;

  const toUtcMid = (iso) => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return null;
    return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  };

  const startMid = startDate ? toUtcMid(startDate) : null;
  const endMid = endDate ? toUtcMid(endDate) : null;

  if (endMid !== null) {
    if (tasksProgress === 100) return "Objetivo alcanzado";

    const diffEnd = Math.round((endMid - todayMid) / msPerDay);
    if (diffEnd < 0) {
      const days = Math.abs(diffEnd);
      return `Vencido hace ${days} ${days === 1 ? "día" : "días"}`;
    }
    if (diffEnd === 0) return "Cierre hoy";

    if (startMid !== null && todayMid < startMid) {
      const diffStart = Math.round((startMid - todayMid) / msPerDay);
      return `Inicia en ${diffStart} ${diffStart === 1 ? "día" : "días"}`;
    }

    return `Cierre en curso · ${diffEnd} ${diffEnd === 1 ? "día" : "días"} rest.`;
  }

  if (startMid !== null) {
    if (todayMid < startMid) {
      const diffStart = Math.round((startMid - todayMid) / msPerDay);
      return `Inicia en ${diffStart} ${diffStart === 1 ? "día" : "días"}`;
    }
    return "En curso · Sin fecha de cierre";
  }

  return "Haz clic para definir fechas";
};

/**
 * Attempts to parse a Markdown `scope` field into a flat list of deliverables
 * suitable for a 2-column checklist grid. Returns `null` if empty or if it contains
 * complex Markdown (headings, tables, code fences, blockquotes) that should fall back
 * to MarkdownRenderer.
 */
export const parseScopeDeliverables = (markdown) => {
  if (!markdown || typeof markdown !== "string") return null;
  const trimmed = markdown.trim();
  if (!trimmed) return null;

  // Fallback to MarkdownRenderer for complex Markdown syntax
  if (/```|^\s*#{1,6}\s|^\s*>\s|\|/m.test(trimmed)) {
    return null;
  }

  const lines = trimmed
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length === 0) return null;

  const items = [];
  for (const line of lines) {
    // Strip markdown bullet, ordered list, or task-list prefixes
    const cleaned = line
      .replace(/^[-*+]\s+\[[ xX]\]\s+/, "")
      .replace(/^[-*+]\s+/, "")
      .replace(/^\d+[.)]\s+/, "")
      .replace(/^[•✓✔]\s*/, "")
      .trim();

    if (!cleaned) continue;
    // Also reject single very long paragraph-like lines with no list marker
    const hadListMarker = /^([-*+]|\d+[.)]|[•✓✔])\s/.test(line);
    if (lines.length === 1 && !hadListMarker && cleaned.length > 90) {
      return null;
    }
    items.push(cleaned);
  }

  return items.length > 0 ? items : null;
};

/**
 * Shortens a URL for compact inline display.
 */
export const formatDisplayUrl = (url = "", maxLen = 34) => {
  if (!url) return "";
  const clean = url.replace(/^https?:\/\//i, "").replace(/^www\./i, "");
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 3)}...`;
};

/**
 * Resolves a task's status category ("todo" | "in_progress" | "done") using
 * StatusConfig.category with a name-based heuristic fallback.
 */
export const getStatusCategory = (statusName = "", statuses = []) => {
  const normalized = String(statusName || "").trim().toLowerCase();
  const match = (statuses || []).find(
    (s) => String(s.name || "").trim().toLowerCase() === normalized
  );
  if (match?.category === "done" || match?.category === "in_progress" || match?.category === "todo") {
    return match.category;
  }
  if (/^(completad|terminad|finalizad|listo|hecho|done|closed|cerrad)/i.test(normalized)) {
    return "done";
  }
  if (/(progreso|curso|revisi|review|doing|wip|desarrollo|testing|qa)/i.test(normalized)) {
    return "in_progress";
  }
  return "todo";
};
