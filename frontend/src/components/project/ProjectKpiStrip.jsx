import { useEffect, useMemo, useRef, useState } from "react";
import {
  CalendarIcon,
  CheckCircle2Icon,
  ChevronDownIcon,
  ClockIcon,
  UserIcon,
} from "lucide-react";
import {
  dateInputToISO,
  formatHours,
  formatShortDateUTC,
  getInitials,
  getScheduleSubtitle,
  toDateInputValue,
} from "./projectHelpers";

const ProjectKpiStrip = ({
  project,
  tasks = [],
  completedTasksCount = 0,
  tasksProgress = 0,
  accountsList = [],
  getUserColor,
  onSave,
}) => {
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [assigneeOpen, setAssigneeOpen] = useState(false);
  const scheduleRef = useRef(null);
  const assigneeRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (scheduleRef.current && !scheduleRef.current.contains(e.target)) {
        setScheduleOpen(false);
      }
      if (assigneeRef.current && !assigneeRef.current.contains(e.target)) {
        setAssigneeOpen(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === "Escape") {
        setScheduleOpen(false);
        setAssigneeOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const { totalSpent, totalEstimated, timePct, isOverTime } = useMemo(() => {
    const spent = tasks.reduce((sum, task) => sum + (Number(task.timeSpent) || 0), 0);
    const estimated = tasks.reduce((sum, task) => {
      const sizeObj = task.size && typeof task.size === "object" ? task.size : null;
      return sum + (Number(sizeObj?.value) || 0);
    }, 0);
    const pct = estimated > 0 ? (spent / estimated) * 100 : spent > 0 ? 100 : 0;
    return {
      totalSpent: spent,
      totalEstimated: estimated,
      timePct: Math.min(100, pct),
      isOverTime: estimated > 0 && spent > estimated,
    };
  }, [tasks]);

  const scheduleLabel = useMemo(() => {
    const start = formatShortDateUTC(project.startDate);
    const end = formatShortDateUTC(project.endDate);
    if (start && end) return `${start} - ${end}`;
    if (start) return `Inicio: ${start}`;
    if (end) return `Cierre: ${end}`;
    return "Sin fechas definidas";
  }, [project.startDate, project.endDate]);

  const scheduleSubtitle = useMemo(
    () => getScheduleSubtitle(project.startDate, project.endDate, tasksProgress),
    [project.startDate, project.endDate, tasksProgress]
  );

  const isAssigned = project.assignedTo && project.assignedTo !== "Sin asignar";
  const assigneeColor = isAssigned ? getUserColor(project.assignedTo) : null;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* 1. Tiempo invertido */}
      <div className="bg-surface-lowest border border-outline-subtle rounded-lg p-4 flex flex-col justify-between gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-on-surface-variant">
            Tiempo invertido
          </span>
          <span
            className="inline-flex items-center justify-center w-8 h-8 rounded-md shrink-0"
            style={{
              backgroundColor: "var(--tb-info-container)",
              color: "var(--tb-info)",
            }}
          >
            <ClockIcon className="size-4" />
          </span>
        </div>
        <div className="flex items-baseline gap-1.5 flex-wrap">
          <span
            className="font-display text-2xl font-bold leading-none tb-tabular"
            style={{
              color: isOverTime ? "var(--tb-error)" : "var(--tb-info)",
            }}
          >
            {formatHours(totalSpent)}h
          </span>
          <span className="text-xs text-on-surface-variant tb-tabular">
            de {formatHours(totalEstimated)}h estimadas
          </span>
        </div>
        <div className="w-full h-1.5 rounded-full bg-surface-high overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-200"
            style={{
              width: `${timePct}%`,
              backgroundColor: isOverTime ? "var(--tb-error)" : "var(--tb-info)",
            }}
          />
        </div>
      </div>

      {/* 2. Progreso de tareas */}
      <div className="bg-surface-lowest border border-outline-subtle rounded-lg p-4 flex flex-col justify-between gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-on-surface-variant">
            Progreso de tareas
          </span>
          <span
            className="inline-flex items-center justify-center w-8 h-8 rounded-md shrink-0"
            style={{
              backgroundColor: "var(--tb-success-container)",
              color: "var(--tb-success)",
            }}
          >
            <CheckCircle2Icon className="size-4" />
          </span>
        </div>
        <div className="flex items-baseline gap-1.5 flex-wrap">
          <span
            className="font-display text-2xl font-bold leading-none tb-tabular"
            style={{ color: "var(--tb-success)" }}
          >
            {tasksProgress}%
          </span>
          <span className="text-xs text-on-surface-variant tb-tabular">
            {completedTasksCount} de {tasks.length} completadas
          </span>
        </div>
        <div className="w-full h-1.5 rounded-full bg-surface-high overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-200"
            style={{
              width: `${tasksProgress}%`,
              backgroundColor: "var(--tb-success)",
            }}
          />
        </div>
      </div>

      {/* 3. Cronograma (popover editable) */}
      <div ref={scheduleRef} className="relative">
        <button
          type="button"
          onClick={() => {
            setScheduleOpen((v) => !v);
            setAssigneeOpen(false);
          }}
          className="w-full h-full text-left bg-surface-lowest border border-outline-subtle hover:border-primary/40 rounded-lg p-4 flex flex-col justify-between gap-2 transition-colors duration-120 group"
          title="Editar cronograma"
        >
          <div className="flex items-center justify-between gap-2 w-full">
            <span className="text-xs font-semibold text-on-surface-variant">
              Cronograma
            </span>
            <span
              className="inline-flex items-center justify-center w-8 h-8 rounded-md shrink-0"
              style={{
                backgroundColor: "var(--tb-warning-container)",
                color: "var(--tb-warning)",
              }}
            >
              <CalendarIcon className="size-4" />
            </span>
          </div>
          <div className="flex flex-col gap-0.5 min-w-0">
            <span className="text-sm font-semibold text-base-content tb-tabular truncate">
              {scheduleLabel}
            </span>
            <span className="text-xs text-on-surface-variant truncate">
              {scheduleSubtitle}
            </span>
          </div>
        </button>

        {scheduleOpen && (
          <div className="absolute left-0 right-0 sm:right-auto sm:w-72 top-full mt-2 z-40 bg-surface-lowest border border-outline-subtle rounded-lg shadow-lg p-4 space-y-3">
            <p className="text-xs font-semibold text-base-content">
              Editar cronograma
            </p>
            <div className="space-y-2.5">
              <div>
                <label className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-wide block mb-1">
                  Fecha de inicio
                </label>
                <input
                  type="date"
                  className="input input-sm input-bordered w-full rounded-md bg-surface-low border-outline-subtle text-xs tb-tabular focus:border-primary focus:outline-none"
                  value={toDateInputValue(project.startDate)}
                  onChange={(e) =>
                    onSave({ startDate: dateInputToISO(e.target.value) })
                  }
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-wide block mb-1">
                  Fecha de cierre
                </label>
                <input
                  type="date"
                  className="input input-sm input-bordered w-full rounded-md bg-surface-low border-outline-subtle text-xs tb-tabular focus:border-primary focus:outline-none"
                  value={toDateInputValue(project.endDate)}
                  onChange={(e) =>
                    onSave({ endDate: dateInputToISO(e.target.value) })
                  }
                />
              </div>
            </div>
            <div className="flex items-center justify-between pt-1 border-t border-outline-subtle/60">
              <button
                type="button"
                onClick={() => {
                  onSave({ startDate: null, endDate: null });
                  setScheduleOpen(false);
                }}
                className="text-xs font-medium text-on-surface-variant hover:text-error transition-colors"
              >
                Limpiar
              </button>
              <button
                type="button"
                onClick={() => setScheduleOpen(false)}
                className="btn btn-xs btn-primary rounded-md px-3"
              >
                Listo
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 4. Responsable (dropdown editable) */}
      <div ref={assigneeRef} className="relative">
        <button
          type="button"
          onClick={() => {
            setAssigneeOpen((v) => !v);
            setScheduleOpen(false);
          }}
          className="w-full h-full text-left bg-surface-lowest border border-outline-subtle hover:border-primary/40 rounded-lg p-4 flex flex-col justify-between gap-2 transition-colors duration-120 group"
          title="Cambiar responsable"
        >
          <div className="flex items-center justify-between gap-2 w-full">
            <span className="text-xs font-semibold text-on-surface-variant">
              Responsable
            </span>
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-md bg-secondary-tint text-on-secondary-tint shrink-0">
              <UserIcon className="size-4" />
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 min-w-0">
            <div className="flex items-center gap-2.5 min-w-0">
              {isAssigned ? (
                <span
                  className="inline-flex items-center justify-center w-7 h-7 rounded-full text-white text-xs font-semibold shrink-0"
                  style={{ backgroundColor: assigneeColor }}
                >
                  {getInitials(project.assignedTo)}
                </span>
              ) : (
                <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-surface-mid text-on-surface-variant shrink-0">
                  <UserIcon className="size-3.5" />
                </span>
              )}
              <span className="text-sm font-semibold text-base-content truncate">
                {project.assignedTo || "Sin asignar"}
              </span>
            </div>
            <ChevronDownIcon className="size-4 text-on-surface-variant opacity-60 group-hover:opacity-100 shrink-0 transition-opacity" />
          </div>
        </button>

        {assigneeOpen && (
          <div className="absolute left-0 right-0 top-full mt-2 z-40 bg-surface-lowest border border-outline-subtle rounded-lg shadow-lg p-1.5 max-h-64 overflow-y-auto">
            <button
              type="button"
              onClick={() => {
                onSave({ assignedTo: "Sin asignar" });
                setAssigneeOpen(false);
              }}
              className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-xs font-medium transition-colors ${
                !isAssigned
                  ? "bg-primary-tint text-on-primary-tint"
                  : "text-base-content hover:bg-surface-low"
              }`}
            >
              <span className="w-6 h-6 rounded-full bg-surface-mid flex items-center justify-center text-on-surface-variant shrink-0">
                <UserIcon className="size-3" />
              </span>
              <span>Sin asignar</span>
            </button>
            {accountsList.map((accName) => {
              const selected = project.assignedTo === accName;
              return (
                <button
                  key={accName}
                  type="button"
                  onClick={() => {
                    onSave({ assignedTo: accName });
                    setAssigneeOpen(false);
                  }}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-xs font-medium transition-colors ${
                    selected
                      ? "bg-primary-tint text-on-primary-tint"
                      : "text-base-content hover:bg-surface-low"
                  }`}
                >
                  <span
                    className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-semibold text-white shrink-0"
                    style={{ backgroundColor: getUserColor(accName) }}
                  >
                    {getInitials(accName)}
                  </span>
                  <span className="truncate">{accName}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default ProjectKpiStrip;
