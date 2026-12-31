import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarIcon, ChevronDownIcon, RotateCcwIcon, TrendingUpIcon } from "lucide-react";
import { isTaskCompleted } from "../../lib/utils";

const MS_PER_DAY = 86400000;

const toUtcDayStart = (dateInput) => {
  if (!dateInput) return null;
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return null;
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
};

const toDateInputStr = (utcMs) => {
  if (utcMs === null || utcMs === undefined) return "";
  return new Date(utcMs).toISOString().split("T")[0];
};

const parseDateInputUtc = (str) => {
  if (!str) return null;
  const d = new Date(`${str}T00:00:00.000Z`);
  if (Number.isNaN(d.getTime())) return null;
  return d.getTime();
};

const formatTickDate = (utcMs, includeYear = false) => {
  return new Date(utcMs)
    .toLocaleDateString("es-ES", {
      day: "2-digit",
      month: "short",
      ...(includeYear ? { year: "numeric" } : {}),
      timeZone: "UTC",
    })
    .replace(/\./g, "");
};

const getNiceYScale = (rawMax) => {
  const targetMax = Math.max(2, rawMax);
  if (targetMax <= 4) {
    const ticks = [];
    for (let i = 0; i <= targetMax; i++) ticks.push(i);
    return { maxY: targetMax, yTicks: ticks };
  }

  const roughStep = targetMax / 4;
  const magnitude = Math.pow(10, Math.floor(Math.log10(roughStep)));
  const normalized = roughStep / magnitude;

  let step;
  if (normalized <= 1) step = 1 * magnitude;
  else if (normalized <= 2) step = 2 * magnitude;
  else if (normalized <= 2.5) step = Math.ceil(2.5 * magnitude);
  else if (normalized <= 5) step = 5 * magnitude;
  else step = 10 * magnitude;

  const maxY = Math.ceil(targetMax / step) * step;
  const yTicks = [];
  for (let val = 0; val <= maxY; val += step) {
    yTicks.push(val);
  }
  return { maxY, yTicks };
};

const ProjectHistoryChart = ({ project, tasks = [], doneStatuses = [] }) => {
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [filterMode, setFilterMode] = useState("all"); // "all" | "schedule" | "7d" | "30d" | "month" | "custom"
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");

  const filterRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (filterRef.current && !filterRef.current.contains(e.target)) {
        setFilterOpen(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === "Escape") setFilterOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const hasSchedule = Boolean(project?.startDate || project?.endDate);

  const chartData = useMemo(() => {
    const now = new Date();
    const todayMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());

    const createdPerDay = new Map();
    const completedPerDay = new Map();
    const activityDays = new Set();

    for (const t of tasks) {
      const createdDay = toUtcDayStart(t.createdAt);
      if (createdDay !== null) {
        activityDays.add(createdDay);
        createdPerDay.set(createdDay, (createdPerDay.get(createdDay) || 0) + 1);
      }
      if (isTaskCompleted(t.status, doneStatuses)) {
        const doneDay = toUtcDayStart(t.completedAt || t.updatedAt || t.createdAt);
        if (doneDay !== null) {
          activityDays.add(doneDay);
          completedPerDay.set(doneDay, (completedPerDay.get(doneDay) || 0) + 1);
        }
      }
    }

    const projectStartMs = project?.startDate ? toUtcDayStart(project.startDate) : null;
    const projectEndMs = project?.endDate ? toUtcDayStart(project.endDate) : null;
    const projectCreatedMs = project?.createdAt ? toUtcDayStart(project.createdAt) : null;

    const activityArr = Array.from(activityDays);
    const minCandidates = [...activityArr];
    if (projectCreatedMs !== null) minCandidates.push(projectCreatedMs);

    const fullMinMs =
      minCandidates.length > 0 ? Math.min(...minCandidates) : todayMs - 6 * MS_PER_DAY;
    const fullMaxMs =
      activityArr.length > 0 ? Math.max(todayMs, ...activityArr) : todayMs;

    let rangeStart = fullMinMs;
    let rangeEnd = fullMaxMs;

    if (filterMode === "schedule" && (projectStartMs !== null || projectEndMs !== null)) {
      rangeStart = projectStartMs ?? fullMinMs;
      rangeEnd = projectEndMs ?? fullMaxMs;
    } else if (filterMode === "7d") {
      rangeStart = todayMs - 6 * MS_PER_DAY;
      rangeEnd = todayMs;
    } else if (filterMode === "30d") {
      rangeStart = todayMs - 29 * MS_PER_DAY;
      rangeEnd = todayMs;
    } else if (filterMode === "month") {
      rangeStart = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1);
      rangeEnd = todayMs;
    } else if (filterMode === "custom") {
      const parsedFrom = parseDateInputUtc(customFrom);
      const parsedTo = parseDateInputUtc(customTo);
      rangeStart = parsedFrom ?? fullMinMs;
      rangeEnd = parsedTo ?? fullMaxMs;
    }

    if (rangeStart > rangeEnd) {
      const tmp = rangeStart;
      rangeStart = rangeEnd;
      rangeEnd = tmp;
    }

    // Collect start, end, and every real activity date inside [rangeStart, rangeEnd]
    const dateSet = new Set([rangeStart, rangeEnd]);
    for (const dMs of activityDays) {
      if (dMs >= rangeStart && dMs <= rangeEnd) {
        dateSet.add(dMs);
      }
    }

    const pointDates = Array.from(dateSet).sort((a, b) => a - b);
    if (pointDates.length === 1) {
      pointDates.unshift(pointDates[0] - MS_PER_DAY);
    }

    const points = pointDates.map((dayMs) => {
      const dayEndMs = dayMs + MS_PER_DAY - 1;
      let total = 0;
      let completed = 0;

      for (const t of tasks) {
        const createdTime = new Date(t.createdAt).getTime();
        if (!Number.isNaN(createdTime) && createdTime <= dayEndMs) {
          total++;
        }
        if (isTaskCompleted(t.status, doneStatuses)) {
          const doneTime = new Date(t.completedAt || t.updatedAt || t.createdAt).getTime();
          if (!Number.isNaN(doneTime) && doneTime <= dayEndMs) {
            completed++;
          }
        }
      }

      return {
        dayMs,
        label: formatTickDate(dayMs),
        fullLabel: formatTickDate(dayMs, true),
        total,
        completed,
        createdOnDay: createdPerDay.get(dayMs) || 0,
        completedOnDay: completedPerDay.get(dayMs) || 0,
      };
    });

    const maxTotal = Math.max(0, ...points.map((p) => Math.max(p.total, p.completed)));
    const { maxY, yTicks } = getNiceYScale(maxTotal);

    const sameYear =
      new Date(rangeStart).getUTCFullYear() === new Date(rangeEnd).getUTCFullYear();
    const rangeLabel = `${formatTickDate(rangeStart, !sameYear)} – ${formatTickDate(rangeEnd, true)}`;

    return {
      points,
      maxY,
      yTicks,
      rangeLabel,
      activeFromStr: toDateInputStr(rangeStart),
      activeToStr: toDateInputStr(rangeEnd),
      fullFromStr: toDateInputStr(fullMinMs),
      fullToStr: toDateInputStr(fullMaxMs),
    };
  }, [
    project?.startDate,
    project?.endDate,
    project?.createdAt,
    tasks,
    doneStatuses,
    filterMode,
    customFrom,
    customTo,
  ]);

  const handleSelectPreset = (mode) => {
    setFilterMode(mode);
    setHoveredIdx(null);
    if (mode === "all") {
      setCustomFrom("");
      setCustomTo("");
    }
  };

  const handleCustomFromChange = (val) => {
    setCustomFrom(val);
    if (!customTo) setCustomTo(chartData.activeToStr);
    setFilterMode("custom");
    setHoveredIdx(null);
  };

  const handleCustomToChange = (val) => {
    setCustomTo(val);
    if (!customFrom) setCustomFrom(chartData.activeFromStr);
    setFilterMode("custom");
    setHoveredIdx(null);
  };

  // Dynamic SVG width so every real activity date label stays readable
  const padLeft = 48;
  const padRight = 28;
  const padTop = 36;
  const padBottom = 46;
  const height = 220;
  const minPointSpacing = 76;
  const width = Math.max(
    720,
    padLeft + padRight + Math.max(1, chartData.points.length - 1) * minPointSpacing + 28
  );
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;
  const isScrollable = width > 720;

  const getX = (idx) => {
    const count = chartData.points.length;
    if (count <= 1) return padLeft + plotW / 2;
    return padLeft + 14 + ((plotW - 28) * idx) / (count - 1);
  };

  const getY = (val) => {
    return padTop + plotH - (val / chartData.maxY) * plotH;
  };

  const totalPath = chartData.points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${getX(i)} ${getY(p.total)}`)
    .join(" ");

  const totalAreaPath =
    chartData.points.length > 0
      ? `${totalPath} L ${getX(chartData.points.length - 1)} ${getY(0)} L ${getX(0)} ${getY(0)} Z`
      : "";

  const completedPath = chartData.points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${getX(i)} ${getY(p.completed)}`)
    .join(" ");

  const activePoint = hoveredIdx !== null ? chartData.points[hoveredIdx] : null;
  const isFiltered = filterMode !== "all";

  const tooltipAlignClass =
    hoveredIdx === 0
      ? "translate-x-0"
      : hoveredIdx === chartData.points.length - 1
      ? "-translate-x-full"
      : "-translate-x-1/2";

  const presets = [
    { key: "all", label: "Todo el historial" },
    ...(hasSchedule ? [{ key: "schedule", label: "Cronograma del proyecto" }] : []),
    { key: "7d", label: "Últimos 7 días" },
    { key: "30d", label: "Últimos 30 días" },
    { key: "month", label: "Este mes" },
  ];

  return (
    <section
      aria-labelledby="project-history-title"
      className="bg-surface-lowest border border-outline-subtle rounded-lg p-5 sm:p-6 flex flex-col justify-between gap-4 h-full"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-outline-subtle/60">
        <div className="flex items-center gap-2.5">
          <span
            className="inline-flex items-center justify-center w-8 h-8 rounded-md shrink-0"
            style={{
              backgroundColor: "var(--tb-info-container)",
              color: "var(--tb-info)",
            }}
          >
            <TrendingUpIcon className="size-4" />
          </span>
          <h2
            id="project-history-title"
            className="font-display text-lg font-semibold text-base-content"
          >
            Avance histórico de tareas
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-3 text-xs font-medium text-on-surface-variant">
            <span className="inline-flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: "var(--tb-info)" }}
              />
              <span>Tareas totales</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: "var(--tb-success)" }}
              />
              <span>Completadas</span>
            </span>
          </div>

          {/* Interactive Date Range Filter Pill */}
          <div ref={filterRef} className="relative">
            <button
              type="button"
              onClick={() => setFilterOpen((v) => !v)}
              aria-expanded={filterOpen}
              aria-haspopup="dialog"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-semibold tb-tabular transition-colors duration-120 ${
                isFiltered
                  ? "bg-primary-tint text-on-primary-tint border-primary/25 hover:bg-primary-tint/80"
                  : "bg-surface-low text-on-surface-variant border-outline-subtle hover:border-primary/40 hover:text-base-content"
              }`}
              title="Filtrar rango de fechas"
            >
              <CalendarIcon className="size-3.5 shrink-0" />
              <span>{chartData.rangeLabel}</span>
              <ChevronDownIcon
                className={`size-3 shrink-0 transition-transform duration-120 ${
                  filterOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {filterOpen && (
              <div
                role="dialog"
                aria-label="Filtrar rango de fechas"
                className="absolute left-0 sm:left-auto sm:right-0 top-full mt-2 w-[min(18rem,calc(100vw-4.5rem))] sm:w-80 z-40 bg-surface-lowest border border-outline-subtle rounded-lg shadow-lg p-3.5 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-base-content">
                    Filtrar rango de fechas
                  </span>
                  {isFiltered && (
                    <button
                      type="button"
                      onClick={() => handleSelectPreset("all")}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline"
                    >
                      <RotateCcwIcon className="size-3" />
                      Restablecer
                    </button>
                  )}
                </div>

                {/* Preset quick-select chips */}
                <div className="flex flex-wrap gap-1.5">
                  {presets.map((preset) => {
                    const selected = filterMode === preset.key;
                    return (
                      <button
                        key={preset.key}
                        type="button"
                        onClick={() => handleSelectPreset(preset.key)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors duration-120 ${
                          selected
                            ? "bg-primary text-primary-content border-primary"
                            : "bg-surface-low text-on-surface-variant border-outline-subtle hover:bg-surface-mid hover:text-base-content"
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>

                <div className="h-px bg-outline-subtle/60" />

                {/* Custom date range inputs */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="min-w-0">
                    <label
                      htmlFor="history-date-from"
                      className="text-[10px] font-semibold uppercase tracking-wide text-on-surface-variant block mb-1"
                    >
                      Desde
                    </label>
                    <input
                      id="history-date-from"
                      type="date"
                      value={filterMode === "custom" ? customFrom : chartData.activeFromStr}
                      onChange={(e) => handleCustomFromChange(e.target.value)}
                      className="input input-xs input-bordered h-8 w-full min-w-0 rounded-md bg-surface-low border-outline-subtle text-xs tb-tabular focus:border-primary focus:outline-none"
                    />
                  </div>
                  <div className="min-w-0">
                    <label
                      htmlFor="history-date-to"
                      className="text-[10px] font-semibold uppercase tracking-wide text-on-surface-variant block mb-1"
                    >
                      Hasta
                    </label>
                    <input
                      id="history-date-to"
                      type="date"
                      value={filterMode === "custom" ? customTo : chartData.activeToStr}
                      onChange={(e) => handleCustomToChange(e.target.value)}
                      className="input input-xs input-bordered h-8 w-full min-w-0 rounded-md bg-surface-low border-outline-subtle text-xs tb-tabular focus:border-primary focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1.5 border-t border-outline-subtle/60">
                  <span className="text-[11px] text-on-surface-variant tb-tabular">
                    {chartData.points.length}{" "}
                    {chartData.points.length === 1 ? "fecha en vista" : "fechas en vista"}
                  </span>
                  <button
                    type="button"
                    onClick={() => setFilterOpen(false)}
                    className="btn btn-xs btn-primary rounded-md px-3"
                  >
                    Listo
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="w-full overflow-x-auto pb-1">
        <div
          className="relative"
          style={{
            width: isScrollable ? `${width}px` : "100%",
            minWidth: "480px",
          }}
        >
          {activePoint && (
            <div
              className={`pointer-events-none absolute top-0 z-10 rounded-md border border-outline-subtle bg-surface-lowest px-2.5 py-1.5 shadow-md text-[11px] whitespace-nowrap ${tooltipAlignClass}`}
              style={{
                left: `${(getX(hoveredIdx) / width) * 100}%`,
              }}
            >
              <p className="font-semibold text-base-content mb-0.5 tb-tabular">
                {activePoint.fullLabel}
              </p>
              <div className="flex flex-col gap-0.5 tb-tabular">
                <span className="inline-flex items-center gap-1.5 text-on-surface-variant">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: "var(--tb-info)" }}
                  />
                  <span>
                    Totales: <strong className="text-base-content">{activePoint.total}</strong>
                    {activePoint.createdOnDay > 0 && (
                      <span
                        className="ml-1 font-semibold"
                        style={{ color: "var(--tb-info)" }}
                      >
                        (+{activePoint.createdOnDay})
                      </span>
                    )}
                  </span>
                </span>
                <span className="inline-flex items-center gap-1.5 text-on-surface-variant">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: "var(--tb-success)" }}
                  />
                  <span>
                    Completadas:{" "}
                    <strong className="text-base-content">{activePoint.completed}</strong>
                    {activePoint.completedOnDay > 0 && (
                      <span
                        className="ml-1 font-semibold"
                        style={{ color: "var(--tb-success)" }}
                      >
                        (+{activePoint.completedOnDay})
                      </span>
                    )}
                  </span>
                </span>
              </div>
            </div>
          )}

          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-56 block"
            role="img"
            aria-label="Gráfica de avance histórico de tareas"
            onMouseLeave={() => setHoveredIdx(null)}
          >
            <defs>
              <linearGradient id="tbTasksTotalArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" style={{ stopColor: "var(--tb-info)", stopOpacity: 0.16 }} />
                <stop offset="100%" style={{ stopColor: "var(--tb-info)", stopOpacity: 0 }} />
              </linearGradient>
            </defs>

            <text
              x="8"
              y="18"
              className="text-[11px] font-semibold"
              style={{ fill: "var(--tb-on-surface-variant)" }}
            >
              Tareas
            </text>

            {/* Horizontal grid lines & Y axis ticks */}
            {chartData.yTicks.map((val) => {
              const y = getY(val);
              const isBase = val === 0;
              return (
                <g key={val}>
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={width - padRight}
                    y2={y}
                    strokeWidth="1"
                    strokeDasharray={isBase ? undefined : "4 4"}
                    style={{
                      stroke: "var(--tb-outline-variant)",
                      opacity: isBase ? 1 : 0.55,
                    }}
                  />
                  <text
                    x={padLeft - 10}
                    y={y + 4}
                    textAnchor="end"
                    className="text-[11px] font-mono"
                    style={{ fill: "var(--tb-on-surface-variant)" }}
                  >
                    {val}
                  </text>
                </g>
              );
            })}

            {/* Hover vertical guide line */}
            {hoveredIdx !== null && (
              <line
                x1={getX(hoveredIdx)}
                y1={padTop}
                x2={getX(hoveredIdx)}
                y2={getY(0)}
                strokeWidth="1"
                strokeDasharray="3 3"
                style={{ stroke: "var(--tb-outline)", opacity: 0.45 }}
              />
            )}

            {/* X axis labels */}
            {chartData.points.map((p, i) => (
              <text
                key={p.dayMs}
                x={getX(i)}
                y={height - 16}
                textAnchor="middle"
                className="text-[11px] font-mono"
                style={{ fill: "var(--tb-on-surface-variant)" }}
              >
                {p.label}
              </text>
            ))}

            {/* Total tasks area + line */}
            {totalAreaPath && <path d={totalAreaPath} fill="url(#tbTasksTotalArea)" />}
            {totalPath && (
              <path
                d={totalPath}
                fill="none"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ stroke: "var(--tb-info)" }}
              />
            )}

            {/* Completed tasks line */}
            {completedPath && (
              <path
                d={completedPath}
                fill="none"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ stroke: "var(--tb-success)" }}
              />
            )}

            {/* Data points & hover hit targets */}
            {chartData.points.map((p, i) => {
              const cx = getX(i);
              const cyTotal = getY(p.total);
              const cyDone = getY(p.completed);
              const isActive = hoveredIdx === i;

              return (
                <g
                  key={p.dayMs}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredIdx(i)}
                >
                  <rect
                    x={cx - 32}
                    y={padTop - 8}
                    width={64}
                    height={plotH + 16}
                    fill="transparent"
                  />
                  <circle
                    cx={cx}
                    cy={cyTotal}
                    r={isActive ? 5.5 : 4}
                    strokeWidth="2"
                    style={{
                      fill: isActive ? "var(--tb-info)" : "var(--tb-surface-container-lowest)",
                      stroke: "var(--tb-info)",
                    }}
                  >
                    <title>{`${p.fullLabel}: ${p.total} totales, ${p.completed} completadas`}</title>
                  </circle>
                  <circle
                    cx={cx}
                    cy={cyDone}
                    r={isActive ? 5 : 3.5}
                    strokeWidth="2"
                    style={{
                      fill: isActive ? "var(--tb-success)" : "var(--tb-surface-container-lowest)",
                      stroke: "var(--tb-success)",
                    }}
                  >
                    <title>{`${p.fullLabel}: ${p.completed} completadas`}</title>
                  </circle>
                </g>
              );
            })}

            {tasks.length === 0 && (
              <text
                x={padLeft + plotW / 2}
                y={padTop + plotH / 2 - 4}
                textAnchor="middle"
                className="text-xs italic"
                style={{ fill: "var(--tb-on-surface-variant)", opacity: 0.75 }}
              >
                Agrega tareas para visualizar el avance histórico
              </text>
            )}
          </svg>
        </div>
      </div>
    </section>
  );
};

export default ProjectHistoryChart;
