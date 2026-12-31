/**
 * ThinkBoard Cobalt & Violet — High-Contrast Color & Pill Utilities
 *
 * Transforms any hex color (stored in MongoDB for statuses, priorities, values,
 * projects, labels, or task sizes) into vivid, accessible tinted pill tokens
 * matching the Cobalt & Violet light/dark design system.
 */

const SEMANTIC_TOKENS = {
  primary: {
    light: { bg: "#DCE1FF", text: "#002682", border: "#B7C4FF", dot: "#0037B0" },
    dark: { bg: "#001551", text: "#DCE1FF", border: "#1D4ED8", dot: "#B7C4FF" },
  },
  secondary: {
    light: { bg: "#F3E8FF", text: "#4C1D95", border: "#DDD6FE", dot: "#712AE2" },
    dark: { bg: "#2E1065", text: "#E9D5FF", border: "#6001D1", dot: "#D2BBFF" },
  },
  tertiary: {
    light: { bg: "#CCFBF1", text: "#115E59", border: "#99F6E4", dot: "#006855" },
    dark: { bg: "#042F2E", text: "#CCFBF1", border: "#00836C", dot: "#74D8BD" },
  },
  warning: {
    light: { bg: "#FEF3C7", text: "#78350F", border: "#FDE68A", dot: "#B45309" },
    dark: { bg: "#451A03", text: "#FEF3C7", border: "#B45309", dot: "#FBBF24" },
  },
  info: {
    light: { bg: "#E0F2FE", text: "#0C4A6E", border: "#BAE6FD", dot: "#0369A1" },
    dark: { bg: "#082F49", text: "#E0F2FE", border: "#0369A1", dot: "#38BDF8" },
  },
  success: {
    light: { bg: "#D1FAE5", text: "#064E3B", border: "#A7F3D0", dot: "#047857" },
    dark: { bg: "#022C22", text: "#D1FAE5", border: "#047857", dot: "#34D399" },
  },
  error: {
    light: { bg: "#FFDAD6", text: "#93000A", border: "#FFB4AB", dot: "#BA1A1A" },
    dark: { bg: "#410002", text: "#FFDAD6", border: "#93000A", dot: "#FFB4AB" },
  },
  neutral: {
    light: { bg: "#EDEDF9", text: "#434655", border: "#D5D6E6", dot: "#747686" },
    dark: { bg: "#282932", text: "#C4C5D7", border: "#434655", dot: "#8E90A0" },
  },
};

function parseHex(hex) {
  if (!hex || typeof hex !== "string") return null;
  let clean = hex.trim().replace(/^#/, "");
  if (clean.length === 3) {
    clean = clean
      .split("")
      .map((c) => c + c)
      .join("");
  }
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

function rgbToHsl(r, g, b) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;

  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (delta !== 0) {
    s = delta / (1 - Math.abs(2 * l - 1));
    switch (max) {
      case rn:
        h = ((gn - bn) / delta) % 6;
        break;
      case gn:
        h = (bn - rn) / delta + 2;
        break;
      default:
        h = (rn - gn) / delta + 4;
        break;
    }
    h = Math.round(h * 60);
    if (h < 0) h += 360;
  }

  return {
    h,
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

/**
 * Generates high-contrast pill styling (backgroundColor, color, borderColor, dotColor)
 * from any hex color, optimized for both Light (cool alabaster/white) and Dark (#1A1B23) surfaces.
 */
export function getPillColors(hexColor, isDark = false) {
  const rgb = parseHex(hexColor);
  if (!rgb) {
    return SEMANTIC_TOKENS.neutral[isDark ? "dark" : "light"];
  }

  const { h, s } = rgbToHsl(rgb.r, rgb.g, rgb.b);

  // Neutral / grayish colors map cleanly to cool alabaster / slate neutral tokens
  if (s < 14) {
    return SEMANTIC_TOKENS.neutral[isDark ? "dark" : "light"];
  }

  if (isDark) {
    const bgS = Math.min(Math.max(Math.round(s * 0.65), 40), 68);
    const borderS = Math.min(Math.max(Math.round(s * 0.72), 48), 76);
    const textS = Math.min(Math.max(s, 78), 96);
    return {
      bg: `hsl(${h}, ${bgS}%, 19%)`,
      text: `hsl(${h}, ${textS}%, 84%)`,
      border: `hsl(${h}, ${borderS}%, 32%)`,
      dot: `hsl(${h}, ${textS}%, 66%)`,
    };
  }

  // Light mode: crisp saturated tint + deep high-contrast readable text
  const isWarmYellow = h >= 35 && h <= 65;
  const isGreenish = h > 65 && h <= 170;

  const bgS = Math.min(Math.max(s, 76), 94);
  const bgL = isWarmYellow ? 90 : 92;

  const borderS = Math.min(Math.max(s, 64), 88);
  const borderL = isWarmYellow ? 78 : 82;

  const textS = Math.min(Math.max(s, 74), 94);
  const textL = isWarmYellow ? 25 : isGreenish ? 24 : 29;

  const dotS = Math.min(Math.max(s, 78), 96);
  const dotL = isWarmYellow ? 38 : 42;

  return {
    bg: `hsl(${h}, ${bgS}%, ${bgL}%)`,
    text: `hsl(${h}, ${textS}%, ${textL}%)`,
    border: `hsl(${h}, ${borderS}%, ${borderL}%)`,
    dot: `hsl(${h}, ${dotS}%, ${dotL}%)`,
  };
}

/**
 * Returns React inline style object ready to spread on a pill badge,
 * plus the matching dotColor / iconColor.
 */
export function getPillStyle(hexColor, isDark = false) {
  const tokens = getPillColors(hexColor, isDark);
  return {
    style: {
      backgroundColor: tokens.bg,
      color: tokens.text,
      borderColor: tokens.border,
    },
    dotColor: tokens.dot,
    tokens,
  };
}

/**
 * Semantic status pill styling (falls back to Cobalt & Violet semantic tokens
 * if color is missing or generic).
 */
export function getStatusPill(statusName = "", hexColor, isDark = false) {
  const normalized = statusName.trim().toLowerCase();
  const mode = isDark ? "dark" : "light";

  if (!hexColor) {
    if (normalized.includes("pendiente")) {
      const t = SEMANTIC_TOKENS.warning[mode];
      return { style: { backgroundColor: t.bg, color: t.text, borderColor: t.border }, dotColor: t.dot };
    }
    if (normalized.includes("progreso") || normalized.includes("curso")) {
      const t = SEMANTIC_TOKENS.info[mode];
      return { style: { backgroundColor: t.bg, color: t.text, borderColor: t.border }, dotColor: t.dot };
    }
    if (normalized.includes("complet") || normalized.includes("termin") || normalized.includes("hecho") || normalized.includes("done")) {
      const t = SEMANTIC_TOKENS.success[mode];
      return { style: { backgroundColor: t.bg, color: t.text, borderColor: t.border }, dotColor: t.dot };
    }
    const t = SEMANTIC_TOKENS.neutral[mode];
    return { style: { backgroundColor: t.bg, color: t.text, borderColor: t.border }, dotColor: t.dot };
  }

  return getPillStyle(hexColor, isDark);
}

/**
 * Semantic priority pill styling.
 */
export function getPriorityPill(priorityName = "", hexColor, isDark = false) {
  const normalized = priorityName.trim().toLowerCase();
  const mode = isDark ? "dark" : "light";

  if (!hexColor) {
    if (normalized.includes("urgent") || normalized.includes("crít") || normalized.includes("crit")) {
      const t = SEMANTIC_TOKENS.error[mode];
      return { style: { backgroundColor: t.bg, color: t.text, borderColor: t.border }, dotColor: t.dot };
    }
    if (normalized.includes("alta") || normalized.includes("high")) {
      const t = SEMANTIC_TOKENS.warning[mode];
      return { style: { backgroundColor: t.bg, color: t.text, borderColor: t.border }, dotColor: t.dot };
    }
    if (normalized.includes("media") || normalized.includes("med")) {
      const t = SEMANTIC_TOKENS.primary[mode];
      return { style: { backgroundColor: t.bg, color: t.text, borderColor: t.border }, dotColor: t.dot };
    }
    const t = SEMANTIC_TOKENS.neutral[mode];
    return { style: { backgroundColor: t.bg, color: t.text, borderColor: t.border }, dotColor: t.dot };
  }

  return getPillStyle(hexColor, isDark);
}

/**
 * Semantic value pill styling.
 */
export function getValuePill(valueName = "", hexColor, isDark = false) {
  const normalized = valueName.trim().toLowerCase();
  const mode = isDark ? "dark" : "light";

  if (!hexColor) {
    if (normalized.includes("muy alto")) {
      const t = SEMANTIC_TOKENS.success[mode];
      return { style: { backgroundColor: t.bg, color: t.text, borderColor: t.border }, dotColor: t.dot };
    }
    if (normalized.includes("alto")) {
      const t = SEMANTIC_TOKENS.info[mode];
      return { style: { backgroundColor: t.bg, color: t.text, borderColor: t.border }, dotColor: t.dot };
    }
    if (normalized.includes("medio")) {
      const t = SEMANTIC_TOKENS.secondary[mode];
      return { style: { backgroundColor: t.bg, color: t.text, borderColor: t.border }, dotColor: t.dot };
    }
    const t = SEMANTIC_TOKENS.neutral[mode];
    return { style: { backgroundColor: t.bg, color: t.text, borderColor: t.border }, dotColor: t.dot };
  }

  return getPillStyle(hexColor, isDark);
}

export const COBALT_VIOLET_PRESETS = [
  "#0037B0", // Cobalt Blue (Primary)
  "#1D4ED8", // Royal Cobalt
  "#712AE2", // Electric Violet (Secondary)
  "#8A4CFC", // Vivid Violet
  "#006855", // Emerald Teal (Tertiary)
  "#047857", // Emerald Success
  "#0369A1", // Cerulean Info
  "#06B6D4", // Cyan
  "#B45309", // Amber Warning
  "#BA1A1A", // Crimson Error
  "#EC4899", // Magenta Rose
  "#747686", // Cool Slate
];
