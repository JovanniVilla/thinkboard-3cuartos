import { PenSquareIcon, Trash2Icon, ZapIcon, UserIcon, ClockIcon, TrendingUpIcon } from "lucide-react";
import { Link, useLocation } from "react-router";
import { getModalState } from "../lib/modalRoutes";
import { formatDate, stripMarkdown } from "../lib/utils";
import api from "../lib/axios";
import toast from "react-hot-toast";
import { useTimeTracking } from "../lib/TimeTrackingContext";
import { useTheme } from "../lib/ThemeContext";
import { getPillStyle, getStatusPill, getPriorityPill, getValuePill } from "../lib/colorUtils";

const getInitials = (name = "") => {
  if (!name || name === "Sin asignar") return "?";
  return name
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
};

const NoteCard = ({ note, setNotes, statuses = [], priorities = [], values = [], users = [] }) => {
  const location = useLocation();
  const { activeNoteEntry } = useTimeTracking();
  const { isDark } = useTheme();
  const isRunning = Boolean(
    activeNoteEntry &&
    (String(activeNoteEntry.noteId?._id || activeNoteEntry.noteId) === String(note._id))
  );

  const statusConfig = statuses.find((s) => s.name === note.status);
  const statusPill = getStatusPill(note.status || "Pendiente", statusConfig?.color, isDark);

  const priorityConfig = priorities.find((p) => p.name === note.priority);
  const priorityPill = getPriorityPill(note.priority, priorityConfig?.color, isDark);

  const valueConfig = values.find((v) => v.name === (note.value || "Medio"));
  const valuePill = getValuePill(note.value || "Medio", valueConfig?.color, isDark);

  const userConfig = users.find((u) => u.name === note.user);
  const userColor = userConfig?.color || "#712AE2";

  const handleDelete = async (e, id) => {
    e.preventDefault();
    if (!window.confirm("¿Estás seguro de que quieres eliminar esta tarea?")) return;

    try {
      await api.delete(`/notes/${id}`);
      setNotes((prev) => prev.filter((n) => n._id !== id));
      toast.success("Tarea eliminada correctamente");
    } catch (error) {
      console.error("Error in handleDelete", error);
      toast.error("Error al eliminar la tarea");
    }
  };

  const cleanContent = stripMarkdown(note.content);

  return (
    <Link
      to={`/note/${note._id}`}
      state={getModalState(location)}
      className="card bg-base-100 hover:border-primary/40 transition-all duration-120 border-t-[3px] border-solid overflow-hidden border border-outline-subtle rounded-lg"
      style={{ borderTopColor: statusPill.dotColor }}
    >
      <div className="card-body p-4 space-y-3">
        {/* Title and Status Badge */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2 min-w-0 pt-0.5">
            {(note.projectKeyId || note.keyId) && (
              <span
                className="inline-flex items-center rounded-full px-2 py-0.5 text-[11px] tb-tabular font-semibold bg-primary-tint text-on-primary-tint border border-primary/25 flex-shrink-0"
                title={
                  note.projectKeyId && note.globalKeyId
                    ? `ID Proyecto: ${note.projectKeyId} | Global: ${note.globalKeyId}`
                    : `ID: ${note.keyId || note.globalKeyId}`
                }
              >
                {note.projectKeyId || note.keyId}
              </span>
            )}
            <h3 className="font-semibold text-[15px] leading-snug text-base-content break-words whitespace-normal">{note.title}</h3>
          </div>
          {note.status && (
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold border flex-shrink-0"
              style={statusPill.style}
            >
              <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: statusPill.dotColor }} />
              {note.status}
            </span>
          )}
        </div>

        {/* Labels badges */}
        {note.labels && note.labels.length > 0 && (
          <div className="flex items-center gap-1.5 flex-wrap">
            {note.labels.map((lbl, idx) => {
              const lblPill = getPillStyle(lbl.color, isDark);
              return (
                <span
                  key={idx}
                  className="inline-flex items-center rounded-full text-[11px] font-semibold px-2.5 py-0.5 border"
                  style={lblPill.style}
                >
                  {lbl.name}
                </span>
              );
            })}
          </div>
        )}

        {/* Priority & Indicators badge */}
        <div className="flex items-center gap-1.5 flex-wrap text-xs">
          {note.priority && (
            <span
              className="inline-flex items-center rounded-full text-[11px] font-semibold gap-1 px-2.5 py-0.5 border"
              style={priorityPill.style}
              title={`Prioridad: ${note.priority}`}
            >
              <ZapIcon className="size-3" style={{ color: priorityPill.dotColor }} />
              {note.priority}
            </span>
          )}

          {note.value && (
            <span
              className="inline-flex items-center rounded-full text-[11px] font-semibold gap-1 px-2.5 py-0.5 border"
              style={valuePill.style}
              title={`Valor: ${note.value}`}
            >
              <TrendingUpIcon className="size-3" style={{ color: valuePill.dotColor }} />
              {note.value}
            </span>
          )}

          {/* Checklist progress indicator */}
          {note.checklist && note.checklist.length > 0 && (
            <span className="inline-flex items-center gap-1 text-[11px] text-on-surface-variant bg-surface-low border border-outline-subtle px-2 py-0.5 rounded-full tb-tabular font-semibold">
              ✓ {note.checklist.filter((i) => i.completed).length}/{note.checklist.length}
            </span>
          )}

          {/* Comments count indicator */}
          {note.activities && note.activities.filter((a) => a.type === "comment").length > 0 && (
            <span className="inline-flex items-center gap-1 text-[11px] text-on-surface-variant bg-surface-low border border-outline-subtle px-2 py-0.5 rounded-full tb-tabular font-semibold">
              💬 {note.activities.filter((a) => a.type === "comment").length}
            </span>
          )}

          {/* Time Tracking Indicator */}
          {isRunning ? (
            <span
              className="inline-flex items-center rounded-full text-[11px] font-semibold bg-[var(--tb-success-container)] text-[var(--tb-on-success-container)] border border-success/30 gap-1 px-2.5 py-0.5 animate-pulse"
              title="Esta tarea está registrando tiempo en este momento"
            >
              <ClockIcon className="size-3 text-success" />
              En curso
            </span>
          ) : note.timeSpent && note.timeSpent > 0 ? (
            <span
              className="inline-flex items-center gap-1 text-[11px] text-on-surface-variant bg-surface-low border border-outline-subtle px-2 py-0.5 rounded-full tb-tabular font-semibold"
              title={`Tiempo acumulado: ${note.timeSpent}h`}
            >
              <ClockIcon className="size-3 text-outline-strong" />
              {note.timeSpent}h
            </span>
          ) : null}
        </div>

        <p className="text-sm text-base-content/70 line-clamp-3 leading-relaxed">{cleanContent}</p>

        {/* Footer: User avatar, Date, Actions */}
        <div className="pt-3 border-t border-base-content/10 flex items-center justify-between text-xs text-base-content/60">
          <div className="flex items-center gap-2" title={`Asignado a: ${note.user || "Sin asignar"}`}>
            {note.user && note.user !== "Sin asignar" ? (
              <span
                className="w-6 h-6 rounded-full flex items-center justify-center font-bold text-white text-[10px] shadow-sm flex-shrink-0"
                style={{ backgroundColor: userColor }}
              >
                {getInitials(note.user)}
              </span>
            ) : (
              <span className="w-6 h-6 rounded-full bg-base-300 flex items-center justify-center text-base-content/40 flex-shrink-0">
                <UserIcon className="size-3.5" />
              </span>
            )}
            <span className="truncate max-w-[110px] text-base-content/80 font-medium">
              {note.user || "Sin asignar"}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span>{formatDate(new Date(note.createdAt))}</span>
            <div className="flex items-center gap-0.5">
              <span className="btn btn-ghost btn-xs btn-square text-base-content/70 hover:text-primary">
                <PenSquareIcon className="size-3.5" />
              </span>
              <button
                type="button"
                className="btn btn-ghost btn-xs btn-square text-error hover:bg-error/10"
                onClick={(e) => handleDelete(e, note._id)}
                title="Eliminar tarea"
              >
                <Trash2Icon className="size-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
};
export default NoteCard;
