import { BarChart3Icon, PieChartIcon } from "lucide-react";

const RADIUS = 46;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

const ProjectStatusChart = ({
  tasksCount = 0,
  taskStatusStats = [],
  chartType = "donut",
  onChartTypeChange,
}) => {
  return (
    <section
      aria-labelledby="tasks-status-title"
      className="bg-surface-lowest border border-outline-subtle rounded-lg p-5 flex flex-col justify-between gap-4 h-full"
    >
      <header className="flex items-center justify-between gap-2 pb-3 border-b border-outline-subtle/60">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className="inline-flex items-center justify-center w-8 h-8 rounded-md shrink-0"
            style={{
              backgroundColor: "var(--tb-info-container)",
              color: "var(--tb-info)",
            }}
          >
            {chartType === "donut" ? (
              <PieChartIcon className="size-4" />
            ) : (
              <BarChart3Icon className="size-4" />
            )}
          </span>
          <h2
            id="tasks-status-title"
            className="font-display text-lg font-semibold text-base-content truncate"
          >
            Tareas por Estado
          </h2>
        </div>

        <div className="flex items-center bg-surface-low p-0.5 rounded-md border border-outline-subtle/60 shrink-0">
          <button
            type="button"
            onClick={() => onChartTypeChange("donut")}
            className={`inline-flex items-center justify-center w-7 h-7 rounded transition-colors duration-120 ${
              chartType === "donut"
                ? "bg-primary text-primary-content shadow-sm"
                : "text-on-surface-variant hover:text-base-content hover:bg-surface-mid"
            }`}
            title="Gráfica de Dona"
            aria-label="Gráfica de Dona"
          >
            <PieChartIcon className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onChartTypeChange("bar")}
            className={`inline-flex items-center justify-center w-7 h-7 rounded transition-colors duration-120 ${
              chartType === "bar"
                ? "bg-primary text-primary-content shadow-sm"
                : "text-on-surface-variant hover:text-base-content hover:bg-surface-mid"
            }`}
            title="Gráfica de Barras"
            aria-label="Gráfica de Barras"
          >
            <BarChart3Icon className="size-3.5" />
          </button>
        </div>
      </header>

      {tasksCount === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center py-6 text-center gap-2">
          <div className="relative w-28 h-28 flex items-center justify-center">
            <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
              <circle
                cx="60"
                cy="60"
                r={RADIUS}
                fill="none"
                strokeWidth="14"
                style={{ stroke: "var(--tb-surface-container-high)" }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-display text-2xl font-bold text-on-surface-variant leading-none tb-tabular">
                0
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant mt-1">
                Tareas
              </span>
            </div>
          </div>
          <p className="text-xs text-on-surface-variant italic">
            Sin tareas para graficar.
          </p>
        </div>
      ) : chartType === "donut" ? (
        <>
          <div className="flex items-center justify-center py-1">
            <div className="relative w-32 h-32 flex items-center justify-center">
              <svg
                viewBox="0 0 120 120"
                className="w-full h-full -rotate-90"
                role="img"
                aria-label={`Distribución de tareas por estado: ${tasksCount} ${tasksCount === 1 ? "tarea" : "tareas"}`}
              >
                <circle
                  cx="60"
                  cy="60"
                  r={RADIUS}
                  fill="none"
                  strokeWidth="14"
                  style={{ stroke: "var(--tb-surface-container-high)" }}
                />
                {(() => {
                  let cumulative = 0;
                  return taskStatusStats
                    .filter((s) => s.count > 0)
                    .map((stat) => {
                      const fraction = stat.count / tasksCount;
                      const dash = fraction * CIRCUMFERENCE;
                      const offset = -cumulative * CIRCUMFERENCE;
                      cumulative += fraction;
                      return (
                        <circle
                          key={stat.name}
                          cx="60"
                          cy="60"
                          r={RADIUS}
                          fill="none"
                          stroke={stat.color}
                          strokeWidth="14"
                          strokeDasharray={`${dash} ${CIRCUMFERENCE - dash}`}
                          strokeDashoffset={offset}
                          className="transition-all duration-300"
                        >
                          <title>{`${stat.name}: ${stat.count} (${stat.percentage}%)`}</title>
                        </circle>
                      );
                    });
                })()}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                <span className="font-display text-2xl font-bold text-base-content leading-none tb-tabular">
                  {tasksCount}
                </span>
                <span className="text-[10px] font-semibold text-on-surface-variant uppercase tracking-wider mt-1">
                  {tasksCount === 1 ? "Tarea" : "Tareas"}
                </span>
              </div>
            </div>
          </div>

          <ul className="flex flex-col gap-1.5">
            {taskStatusStats.map((stat) => (
              <li
                key={stat.name}
                className="flex items-center justify-between gap-2 text-xs"
              >
                <span className="inline-flex items-center gap-2 min-w-0 text-base-content">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: stat.color }}
                  />
                  <span className="truncate font-medium">{stat.name}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 shrink-0 tb-tabular">
                  <span className="font-semibold text-base-content">
                    {stat.count}
                  </span>
                  <span className="text-[11px] text-on-surface-variant w-10 text-right">
                    ({stat.percentage}%)
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <div className="flex-1 flex flex-col justify-center gap-3 py-1">
          {taskStatusStats.map((stat) => (
            <div key={stat.name} className="space-y-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-2 min-w-0 text-base-content">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: stat.color }}
                  />
                  <span className="truncate font-medium">{stat.name}</span>
                </span>
                <span className="tb-tabular text-[11px] font-semibold text-base-content shrink-0">
                  {stat.count}{" "}
                  <span className="text-on-surface-variant font-normal">
                    ({stat.percentage}%)
                  </span>
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-surface-high overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${stat.percentage}%`,
                    backgroundColor: stat.color,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

export default ProjectStatusChart;
