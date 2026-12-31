import { useMemo, useState } from "react";
import { TrendingUpIcon } from "lucide-react";
import { isTaskCompleted } from "../../lib/utils";

const MS_PER_DAY = 86400000;

const toUtcDayStart = (dateInput) => {
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return null;
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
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

const ProjectHistoryChart = ({ project, tasks = [], doneStatuses = [] }) => {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const chartData = useMemo(() => {
    const now = new Date();
    const todayMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());

    const taskCreatedMs = tasks
      .map((t) => toUtcDayStart(t.createdAt))
      .filter((v) => v !== null);
    const taskCompletedMs = tasks
      .filter((t) => isTaskCompleted(t.status, doneStatuses))
      .map((t) => toUtcDayStart(t.completedAt || t.updatedAt || t.createdAt))
      .filter((v) => v !== null);

    const projectStartMs = project?.startDate ? toUtcDayStart(project.startDate) : null;
    const projectEndMs = project?.endDate ? toUtcDayStart(project.endDate) : null;
    const projectCreatedMs = project?.createdAt ? toUtcDayStart(project.createdAt) : null;

    let rangeStart;
    let rangeEnd;

    if (projectStartMs !== null && projectEndMs !== null && projectStartMs <= projectEndMs) {
      rangeStart = projectStartMs;
      rangeEnd = projectEndMs;
    } else if (projectStartMs !== null) {
      rangeStart = projectStartMs;
      rangeEnd = Math.max(todayMs, ...taskCreatedMs, ...taskCompletedMs, projectStartMs + MS_PER_DAY);
    } else if (projectEndMs !== null) {
      const candidates = [projectEndMs - 30 * MS_PER_DAY];
      if (projectCreatedMs !== null) candidates.push(projectCreatedMs);
      candidates.push(...taskCreatedMs);
      rangeStart = Math.min(...candidates);
      rangeEnd = Math.max(projectEndMs, rangeStart + MS_PER_DAY);
    } else {
      const candidates = [todayMs - 29 * MS_PER_DAY];
      if (projectCreatedMs !== null) candidates.push(projectCreatedMs);
      candidates.push(...taskCreatedMs);
      rangeStart = Math.min(...candidates);
      rangeEnd = Math.max(todayMs, ...taskCreatedMs, ...taskCompletedMs, rangeStart + MS_PER_DAY);
    }

    const totalDays = Math.max(1, Math.round((rangeEnd - rangeStart) / MS_PER_DAY));
    const numPoints = totalDays <= 6 ? totalDays + 1 : 6;

    const pointDates = [];
    for (let i = 0; i < numPoints; i++) {
      const ms =
        i === numPoints - 1
          ? rangeEnd
          : rangeStart + Math.round((totalDays * i) / (numPoints - 1)) * MS_PER_DAY;
      pointDates.push(ms);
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
      };
    });

    const maxTotal = Math.max(0, ...points.map((p) => Math.max(p.total, p.completed)));
    const maxY = Math.max(2, Math.ceil(maxTotal / (maxTotal > 6 ? 2 : 1)) * (maxTotal > 6 ? 2 : 1));

    const yTickCount = maxY <= 4 ? maxY : 4;
    const yTicks = [];
    for (let i = 0; i <= yTickCount; i++) {
      const val = Math.round((maxY * i) / yTickCount);
      if (!yTicks.includes(val)) yTicks.push(val);
    }

    const sameYear =
      new Date(rangeStart).getUTCFullYear() === new Date(rangeEnd).getUTCFullYear();
    const rangeLabel = `${formatTickDate(rangeStart, !sameYear)} – ${formatTickDate(rangeEnd, true)}`;

    return { points, maxY, yTicks, rangeLabel };
  }, [project?.startDate, project?.endDate, project?.createdAt, tasks, doneStatuses]);

  // SVG Layout coordinates
  const width = 760;
  const height = 220;
  const padLeft = 48;
  const padRight = 28;
  const padTop = 36;
  const padBottom = 46;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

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
          <span className="px-2.5 py-1 rounded-full bg-surface-low border border-outline-subtle/60 text-[11px] font-medium text-on-surface-variant tb-tabular">
            {chartData.rangeLabel}
          </span>
        </div>
      </header>

      <div className="relative w-full overflow-x-auto">
        {activePoint && (
          <div
            className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-md border border-outline-subtle bg-surface-lowest px-2.5 py-1.5 shadow-md text-[11px] whitespace-nowrap"
            style={{
              left: `${(getX(hoveredIdx) / width) * 100}%`,
            }}
          >
            <p className="font-semibold text-base-content mb-0.5 tb-tabular">
              {activePoint.fullLabel}
            </p>
            <div className="flex items-center gap-2.5 tb-tabular">
              <span className="inline-flex items-center gap-1 text-on-surface-variant">
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: "var(--tb-info)" }}
                />
                Totales: <strong className="text-base-content">{activePoint.total}</strong>
              </span>
              <span className="inline-flex items-center gap-1 text-on-surface-variant">
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: "var(--tb-success)" }}
                />
                Comp.: <strong className="text-base-content">{activePoint.completed}</strong>
              </span>
            </div>
          </div>
        )}

        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full min-w-[480px] h-56"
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
    </section>
  );
};

export default ProjectHistoryChart;
