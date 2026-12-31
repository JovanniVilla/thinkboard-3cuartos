import { useMemo } from "react";
import { Link } from "react-router";
import {
  CheckCircle2Icon,
  CheckSquareIcon,
  PlusIcon,
} from "lucide-react";
import { getStatusPill, getValuePill } from "../../lib/colorUtils";
import { isTaskCompleted } from "../../lib/utils";
import { getInitials, getStatusCategory } from "./projectHelpers";

const ProjectTasksCard = ({
  project,
  tasks = [],
  statuses = [],
  values = [],
  doneStatuses = [],
  isDark = false,
  getUserColor,
}) => {
  const categoryCounts = useMemo(() => {
    const counts = { todo: 0, in_progress: 0, done: 0 };
    tasks.forEach((task) => {
      const cat = getStatusCategory(task.status, statuses);
      counts[cat] = (counts[cat] || 0) + 1;
    });
    return counts;
  }, [tasks, statuses]);

  const statusByName = useMemo(() => {
    const map = new Map();
    (statuses || []).forEach((s) => {
      map.set(String(s.name || "").trim().toLowerCase(), s);
    });
    return map;
  }, [statuses]);

  const valueByName = useMemo(() => {
    const map = new Map();
    (values || []).forEach((v) => {
      map.set(String(v.name || "").trim().toLowerCase(), v);
    });
    return map;
  }, [values]);

  return (
    <article className="bg-surface-lowest border border-outline-subtle rounded-lg p-5 sm:p-6 flex flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 shrink-0">
          <span
            className="inline-flex items-center justify-center w-8 h-8 rounded-md shrink-0"
            style={{
              backgroundColor: "var(--tb-info-container)",
              color: "var(--tb-info)",
            }}
          >
            <CheckCircle2Icon className="size-4" />
          </span>
          <h2 className="font-display text-lg font-semibold text-base-content">
            Tareas del proyecto
          </h2>
          <span className="inline-flex items-center justify-center min-w-[24px] px-2 py-0.5 rounded-full bg-primary text-primary-content text-xs font-semibold tb-tabular">
            {tasks.length}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1.5 tb-tabular text-[11px] font-semibold">
            <span
              className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full whitespace-nowrap"
              style={{
                backgroundColor: "var(--tb-warning-container)",
                color: "var(--tb-on-warning-container)",
              }}
            >
              <span
                className="w-1.5 h-1.5 rounded-full shrink-0"
                style={{ backgroundColor: "var(--tb-warning)" }}
              />
              Pendiente: {categoryCounts.todo}
            </span>
            <span
              className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full whitespace-nowrap"
              style={{
                backgroundColor: "var(--tb-info-container)",
                color: "var(--tb-on-info-container)",
              }}
            >
              En progreso: {categoryCounts.in_progress}
            </span>
            <span
              className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full whitespace-nowrap"
              style={{
                backgroundColor: "var(--tb-success-container)",
                color: "var(--tb-on-success-container)",
              }}
            >
              Completado: {categoryCounts.done}
            </span>
          </div>
          <Link
            to={`/create?projectId=${project._id}`}
            state={{ returnTo: `/projects/${project._id}` }}
            className="inline-flex items-center justify-center w-8 h-8 rounded-md bg-primary text-primary-content hover:bg-primary-container transition-colors duration-120 shrink-0"
            title="Agregar tarea"
            aria-label="Agregar tarea"
          >
            <PlusIcon className="size-4" />
          </Link>
        </div>
      </header>

      {tasks.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 px-4 rounded-md border border-dashed border-outline-subtle bg-surface-low/50 text-center gap-3">
          <p className="text-sm text-on-surface-variant">
            No hay tareas vinculadas a este proyecto todavía.
          </p>
          <Link
            to={`/create?projectId=${project._id}`}
            state={{ returnTo: `/projects/${project._id}` }}
            className="btn btn-sm btn-primary rounded-md gap-1.5"
          >
            <PlusIcon className="size-4" />
            Nueva tarea
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {tasks.map((task) => {
            const isDone = isTaskCompleted(task.status, doneStatuses);
            const statusObj = statusByName.get(
              String(task.status || "").trim().toLowerCase()
            );
            const valueObj = valueByName.get(
              String(task.value || "").trim().toLowerCase()
            );
            const statusPill = getStatusPill(
              task.status || "Pendiente",
              statusObj?.color,
              isDark
            );
            const valuePill = task.value
              ? getValuePill(task.value, valueObj?.color, isDark)
              : null;

            const checklist = Array.isArray(task.checklist) ? task.checklist : [];
            const checklistDone = checklist.filter((i) => i.completed).length;

            return (
              <Link
                key={task._id}
                to={`/note/${task._id}`}
                state={{ returnTo: `/projects/${project._id}` }}
                className="bg-surface-low border border-outline-subtle/70 rounded-md px-3.5 py-2.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 hover:bg-surface-mid/70 hover:border-primary/40 transition-colors duration-120 group"
              >
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: statusPill.dotColor }}
                    aria-hidden="true"
                  />
                  {(task.projectKeyId || task.keyId) && (
                    <span className="px-2 py-0.5 rounded bg-primary-tint text-on-primary-tint text-[11px] font-semibold tb-tabular shrink-0">
                      {task.projectKeyId || task.keyId}
                    </span>
                  )}
                  <span
                    className={`text-sm font-medium truncate transition-colors ${
                      isDone
                        ? "line-through text-on-surface-variant opacity-70"
                        : "text-base-content group-hover:text-primary"
                    }`}
                  >
                    {task.title}
                  </span>
                  {checklist.length > 0 && (
                    <span
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold tb-tabular shrink-0"
                      style={{
                        backgroundColor: "var(--tb-success-container)",
                        color: "var(--tb-on-success-container)",
                      }}
                      title="Checklist de la tarea"
                    >
                      <CheckSquareIcon className="size-3" />
                      {checklistDone}/{checklist.length}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0 ml-auto">
                  <span
                    className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-semibold whitespace-nowrap"
                    style={statusPill.style}
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full shrink-0"
                      style={{ backgroundColor: statusPill.dotColor }}
                    />
                    {task.status || "Pendiente"}
                  </span>

                  {valuePill && (
                    <span
                      className="inline-flex items-center px-2.5 py-0.5 rounded-full border text-[11px] font-semibold whitespace-nowrap"
                      style={valuePill.style}
                      title={`Valor: ${task.value}`}
                    >
                      {task.value}
                    </span>
                  )}

                  {task.user && task.user !== "Sin asignar" && (
                    <span
                      className="inline-flex items-center justify-center w-7 h-7 rounded-full text-[10px] font-semibold text-white shrink-0"
                      style={{ backgroundColor: getUserColor(task.user) }}
                      title={task.user}
                    >
                      {getInitials(task.user)}
                    </span>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </article>
  );
};

export default ProjectTasksCard;
