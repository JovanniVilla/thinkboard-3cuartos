import { useState } from "react";
import { PenSquareIcon, ArchiveIcon, ZapIcon, UserIcon, AtSignIcon, CalendarIcon, CheckIcon, TrendingUpIcon, ListChecksIcon } from "lucide-react";
import { useAuth } from "../lib/AuthContext";
import { useTheme } from "../lib/ThemeContext";
import { Link, useLocation } from "react-router";
import { formatDate } from "../lib/utils";
import { getPillStyle, getPriorityPill, getValuePill, getStatusPill } from "../lib/colorUtils";
import api from "../lib/axios";
import toast from "react-hot-toast";

const getInitials = (name = "") => {
  if (!name || name === "Sin asignar") return "?";
  return name
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
};

const NoteKanbanView = ({
  notes = [],
  setNotes,
  statuses = [],
  priorities = [],
  values = [],
  users = [],
  projects = [],
  selectedProject = "",
  onSelectProject,
  highlightedNoteId,
}) => {
  const [draggingNoteId, setDraggingNoteId] = useState(null);
  const [dragOverStatus, setDragOverStatus] = useState(null);
  const { user } = useAuth();
  const { isDark } = useTheme();
  const location = useLocation();

  const getMentionCount = (note) => {
    if (!user?.name || !note.activities) return 0;
    return note.activities.reduce((acc, act) => {
      if (act.mentions?.includes(user.name) && !act.resolvedMentions?.includes(user.name)) {
        return acc + 1;
      }
      return acc;
    }, 0);
  };

  const getMyPendingChecklistCount = (note) => {
    if (!user?.name || !Array.isArray(note.checklist)) return 0;
    const myName = user.name.trim().toLowerCase();
    return note.checklist.filter(
      (item) =>
        !item.completed &&
        item.assignee &&
        item.assignee.trim().toLowerCase() === myName
    ).length;
  };

  const getChecklistParticipants = (note) => {
    if (!Array.isArray(note.checklist) || note.checklist.length === 0) return [];
    const map = new Map();
    note.checklist.forEach((item) => {
      const raw =
        item.assignee && item.assignee !== "Sin asignar"
          ? item.assignee.trim()
          : "";
      if (!raw) return;
      const key = raw.toLowerCase();
      if (!map.has(key)) {
        const acc = users.find(
          (u) => (u.name || "").trim().toLowerCase() === key
        );
        map.set(key, {
          key,
          name: acc?.name || raw,
          color: acc?.color || "#0284c7",
          completed: 0,
          total: 0,
        });
      }
      const entry = map.get(key);
      entry.total += 1;
      if (item.completed) entry.completed += 1;
    });
    return Array.from(map.values());
  };

  const handleArchive = async (e, id) => {
    e.preventDefault();
    e.stopPropagation();
    if (!window.confirm("¿Estás seguro de que quieres archivar esta tarea?")) return;

    try {
      await api.delete(`/notes/${id}`);
      setNotes((prev) => prev.filter((n) => n._id !== id));
      toast.success("Tarea archivada exitosamente");
    } catch (error) {
      console.error("Error in handleArchive", error);
      toast.error("Error al archivar la tarea");
    }
  };

  const handleDragStart = (e, note) => {
    setDraggingNoteId(note._id);
    e.dataTransfer.setData("text/plain", note._id);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e, statusName) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (dragOverStatus !== statusName) {
      setDragOverStatus(statusName);
    }
  };

  const handleDragLeave = (e, statusName) => {
    if (dragOverStatus === statusName) {
      setDragOverStatus(null);
    }
  };

  const handleDrop = async (e, targetStatusName) => {
    e.preventDefault();
    setDragOverStatus(null);
    const noteId = e.dataTransfer.getData("text/plain") || draggingNoteId;
    if (!noteId) return;

    const note = notes.find((n) => n._id === noteId);
    if (!note || note.status === targetStatusName) {
      setDraggingNoteId(null);
      return;
    }

    const previousStatus = note.status;
    setNotes((prev) =>
      prev.map((n) => (n._id === noteId ? { ...n, status: targetStatusName } : n))
    );
    setDraggingNoteId(null);

    try {
      await api.put(`/notes/${noteId}`, {
        ...note,
        status: targetStatusName,
      });
      toast.success(`Movido a "${targetStatusName}"`);
    } catch (error) {
      console.error("Error updating status via drag drop:", error);
      toast.error("Error al mover la tarea");
      setNotes((prev) =>
        prev.map((n) => (n._id === noteId ? { ...n, status: previousStatus } : n))
      );
    }
  };

  const handleDragEnd = () => {
    setDraggingNoteId(null);
    setDragOverStatus(null);
  };

  return (
    <div className="overflow-x-auto pb-6 h-full flex flex-col">
      <div className="flex items-start gap-6 min-w-max flex-1 min-h-0">
        {statuses.map((status) => {
          const columnNotes = notes.filter(
            (n) => n.status === status.name || (!n.status && status.name === "Pendiente")
          );

          const isOver = dragOverStatus === status.name;
          const statusPill = getStatusPill(status.name, status.color, isDark);

          return (
            <div
              key={status._id}
              className={`w-80 flex-shrink-0 bg-surface-low rounded-lg border border-outline-subtle flex flex-col max-h-full transition-colors duration-120 ${
                isOver ? "ring-2 ring-primary bg-primary-tint/30" : ""
              }`}
              onDragOver={(e) => handleDragOver(e, status.name)}
              onDragLeave={(e) => handleDragLeave(e, status.name)}
              onDrop={(e) => handleDrop(e, status.name)}
            >
              {/* Column Header */}
              <div
                className="px-3.5 py-2.5 bg-base-100 border-b border-outline-subtle flex items-center justify-between rounded-t-lg border-t-[3px]"
                style={{ borderTopColor: statusPill.dotColor }}
              >
                <div className="flex items-center gap-2 font-display font-bold text-base text-base-content">
                  <span
                    className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                    style={{ backgroundColor: statusPill.dotColor }}
                  />
                  <span className="truncate max-w-[175px]" title={status.name}>
                    {status.name}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span
                    className="inline-flex items-center justify-center rounded-full px-2 py-0.5 text-xs tb-tabular font-semibold border"
                    style={statusPill.style}
                  >
                    {columnNotes.length}
                  </span>
                </div>
              </div>

              {/* Column Cards */}
              <div className="p-2.5 overflow-y-auto flex-1 space-y-2.5 min-h-[150px]">
                {columnNotes.length === 0 ? (
                  <div className="h-full min-h-[120px] rounded-md border border-dashed border-outline-subtle flex items-center justify-center p-4 text-center">
                    <span className="text-xs text-outline-strong">
                      {isOver ? "Suelta la tarea aquí" : "Sin tareas en este estado"}
                    </span>
                  </div>
                ) : (
                  columnNotes.map((note) => {
                    const priorityConfig = priorities.find((p) => p.name === note.priority);
                    const priorityPill = getPriorityPill(note.priority, priorityConfig?.color, isDark);

                    const valueConfig = values.find((v) => v.name === (note.value || "Medio"));
                    const valuePill = getValuePill(note.value || "Medio", valueConfig?.color, isDark);

                    const userConfig = users.find((u) => u.name === note.user);
                    const userColor = userConfig?.color || "#712AE2";

                    const projectId = typeof note.project === "object" ? note.project?._id : note.project;
                    const projectItem = projectId ? projects.find((p) => p._id === projectId) : null;
                    const projectPill = projectItem ? getPillStyle(projectItem.color, isDark) : null;
                    const isProjectFiltered = Boolean(projectItem && selectedProject === projectItem._id);

                    const mentionCount = getMentionCount(note);
                    const myPendingChecklist = getMyPendingChecklistCount(note);
                    const checklistTotal = note.checklist?.length || 0;
                    const checklistDone = checklistTotal
                      ? note.checklist.filter((i) => i.completed).length
                      : 0;
                    const checklistParticipants = getChecklistParticipants(note);
                    const extraCollaborators = checklistParticipants.filter(
                      (p) => p.key !== (note.user || "").trim().toLowerCase()
                    );

                    const hasTopBadges = Boolean(note.projectKeyId || note.keyId || note.priority || note.value);
                    const hasSecondaryBadges = Boolean(
                      (note.labels && note.labels.length > 0) ||
                        mentionCount > 0 ||
                        myPendingChecklist > 0 ||
                        checklistTotal > 0 ||
                        note.startDate ||
                        note.dueDate
                    );

                    const actionButtons = (
                      <div className="flex items-center gap-0.5 opacity-60 hover:opacity-100 transition-opacity flex-shrink-0">
                        <Link
                          to={`/note/${note._id}`}
                          state={{ returnTo: location.pathname + location.search }}
                          className="btn btn-ghost btn-xs btn-square text-base-content/70 hover:text-primary"
                          title="Editar"
                        >
                          <PenSquareIcon className="size-3.5" />
                        </Link>
                        <button
                          type="button"
                          className="btn btn-ghost btn-xs btn-square text-base-content/50 hover:bg-base-300/60 hover:text-base-content"
                          onClick={(e) => handleArchive(e, note._id)}
                          title="Archivar tarea"
                        >
                          <ArchiveIcon className="size-3.5" />
                        </button>
                      </div>
                    );

                    const titleLink = (
                      <Link
                        to={`/note/${note._id}`}
                        state={{ returnTo: location.pathname + location.search }}
                        className="font-semibold text-sm text-base-content hover:text-primary transition-colors break-words whitespace-normal block leading-snug"
                      >
                        {note.title}
                      </Link>
                    );

                    return (
                      <div
                        key={note._id}
                        draggable
                        onDragStart={(e) => handleDragStart(e, note)}
                        onDragEnd={handleDragEnd}
                        className={`card bg-base-100 hover:border-primary/40 border rounded-md transition-all duration-120 ease-out cursor-grab active:cursor-grabbing ${
                          highlightedNoteId === note._id
                            ? "border-primary ring-2 ring-primary bg-primary-tint/30"
                            : "border-outline-subtle"
                        } ${
                          draggingNoteId === note._id ? "opacity-40 scale-95" : ""
                        }`}
                      >
                        <div className="card-body p-3 gap-2">
                          {hasTopBadges ? (
                            <>
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-1.5 min-w-0 flex-1">
                                  {(note.projectKeyId || note.keyId) && (
                                    <span
                                      className="inline-flex items-center rounded-full px-2 py-0.5 text-[10px] leading-tight tb-tabular font-semibold bg-primary-tint text-on-primary-tint border border-primary/20 whitespace-nowrap"
                                      title={
                                        note.projectKeyId && note.globalKeyId
                                          ? `ID Proyecto: ${note.projectKeyId} | Global: ${note.globalKeyId}`
                                          : `ID: ${note.keyId || note.globalKeyId}`
                                      }
                                    >
                                      {note.projectKeyId || note.keyId}
                                    </span>
                                  )}
                                  {note.priority && (
                                    <span
                                      className="inline-flex items-center rounded-full text-[11px] font-semibold gap-1 px-2 py-0.5 leading-tight whitespace-nowrap border"
                                      style={priorityPill.style}
                                    >
                                      <ZapIcon className="size-3 flex-shrink-0" style={{ color: priorityPill.dotColor }} />
                                      {note.priority}
                                    </span>
                                  )}
                                  {note.value && (
                                    <span
                                      className="inline-flex items-center rounded-full text-[11px] font-semibold gap-1 px-2 py-0.5 leading-tight whitespace-nowrap border"
                                      style={valuePill.style}
                                      title={`Valor: ${note.value}`}
                                    >
                                      <TrendingUpIcon className="size-3 flex-shrink-0" style={{ color: valuePill.dotColor }} />
                                      {note.value}
                                    </span>
                                  )}
                                </div>
                                {actionButtons}
                              </div>
                              {titleLink}
                            </>
                          ) : (
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0 flex-1">{titleLink}</div>
                              {actionButtons}
                            </div>
                          )}

                          {/* Badges Row */}
                          {hasSecondaryBadges && (
                            <div className="flex flex-wrap items-center gap-1.5">
                              {/* Labels */}
                              {note.labels?.map((label, idx) => {
                                const labelPill = getPillStyle(label.color, isDark);
                                return (
                                  <span
                                    key={idx}
                                    className="inline-flex items-center rounded-full text-[10px] font-semibold px-2 py-0.5 leading-tight max-w-full truncate border"
                                    style={labelPill.style}
                                    title={label.name}
                                  >
                                    {label.name}
                                  </span>
                                );
                              })}

                              {/* Mentions badge */}
                              {mentionCount > 0 && (
                                <div
                                  className="flex items-center gap-1 bg-secondary text-secondary-content text-[10px] tb-tabular font-bold px-1.5 py-0.5 rounded-full"
                                  title={`Tienes ${mentionCount} mención(es)`}
                                >
                                  <AtSignIcon className="size-3" />
                                  {mentionCount}
                                </div>
                              )}

                              {/* My pending checklist badge */}
                              {myPendingChecklist > 0 && (
                                <div
                                  className="flex items-center gap-1 bg-[var(--tb-warning-container)] text-[var(--tb-on-warning-container)] border border-warning/30 text-[10px] tb-tabular font-semibold px-1.5 py-0.5 rounded-full"
                                  title={`Tienes ${myPendingChecklist} punto(s) de checklist pendiente(s) asignado(s) a ti`}
                                >
                                  <ListChecksIcon className="size-3" />
                                  <span>Tuyos: {myPendingChecklist}</span>
                                </div>
                              )}

                              {/* Checklist overall progress */}
                              {checklistTotal > 0 && (
                                <div
                                  className={`flex items-center gap-1 text-[10px] tb-tabular font-semibold px-2 py-0.5 rounded-full border ${
                                    checklistDone === checklistTotal
                                      ? "bg-[var(--tb-success-container)] text-[var(--tb-on-success-container)] border-success/30"
                                      : "bg-surface-low text-on-surface-variant border-outline-subtle"
                                  }`}
                                  title={`Checklist: ${checklistDone}/${checklistTotal} completados${
                                    checklistParticipants.length > 0
                                      ? ` · Responsables: ${checklistParticipants
                                          .map((p) => `${p.name} (${p.completed}/${p.total})`)
                                          .join(", ")}`
                                      : ""
                                  }`}
                                >
                                  <ListChecksIcon className="size-3" />
                                  <span>
                                    {checklistDone}/{checklistTotal}
                                  </span>
                                </div>
                              )}

                              {/* Dates Badge */}
                              {(note.startDate || note.dueDate) && (
                                <div
                                  className={`flex items-center gap-1 text-[10px] tb-tabular font-semibold px-2 py-0.5 rounded-full border ${
                                    note.completedAt
                                      ? "bg-[var(--tb-success-container)] text-[var(--tb-on-success-container)] border-success/30"
                                      : note.dueDate && new Date(note.dueDate) < new Date()
                                      ? "bg-[var(--tb-error-container)] text-[var(--tb-on-error-container)] border-error/30"
                                      : "bg-surface-low text-on-surface-variant border-outline-subtle"
                                  }`}
                                  title={
                                    note.dueDate
                                      ? `Vence: ${new Date(note.dueDate).toLocaleString()}`
                                      : `Inicia: ${new Date(note.startDate).toLocaleString()}`
                                  }
                                >
                                  <CalendarIcon className="size-3" />
                                  {note.dueDate ? (
                                    <span>
                                      {new Date(note.dueDate).toLocaleDateString("es-ES", {
                                        month: "short",
                                        day: "numeric",
                                      })}
                                    </span>
                                  ) : (
                                    <span>
                                      {new Date(note.startDate).toLocaleDateString("es-ES", {
                                        month: "short",
                                        day: "numeric",
                                      })}
                                    </span>
                                  )}
                                  {note.completedAt && <CheckIcon className="size-3" />}
                                </div>
                              )}
                            </div>
                          )}

                          {/* Footer: Assignee, Checklist Collaborators, Project & Date */}
                          <div className="pt-2 border-t border-surface-high flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 text-[11px] text-on-surface-variant">
                            <div className="flex items-center gap-1.5 min-w-0 flex-1">
                              <div
                                className="flex items-center gap-1.5 min-w-0"
                                title={`Asignado a: ${note.user || "Sin asignar"}${userConfig?.jobTitle ? ` - ${userConfig.jobTitle}` : ""}`}
                              >
                                {note.user && note.user !== "Sin asignar" ? (
                                  <span
                                    className="w-5 h-5 rounded-full flex items-center justify-center font-bold text-white text-[9px] flex-shrink-0"
                                    style={{ backgroundColor: userColor }}
                                  >
                                    {getInitials(note.user)}
                                  </span>
                                ) : (
                                  <span className="w-5 h-5 rounded-full bg-surface-high flex items-center justify-center text-outline-strong flex-shrink-0">
                                    <UserIcon className="size-3" />
                                  </span>
                                )}
                                <span className="truncate font-medium text-base-content">
                                  {note.user || "Sin asignar"}
                                </span>
                              </div>

                              {extraCollaborators.length > 0 && (
                                <div
                                  className="flex items-center -space-x-1 ml-0.5 shrink-0"
                                  title={`Colaborando en checklist: ${extraCollaborators
                                    .map((p) => `${p.name} (${p.completed}/${p.total})`)
                                    .join(", ")}`}
                                >
                                  {extraCollaborators.slice(0, 3).map((p) => (
                                    <span
                                      key={p.key}
                                      className="w-4 h-4 rounded-full flex items-center justify-center text-[8px] font-bold text-white ring-1 ring-base-100 shrink-0"
                                      style={{ backgroundColor: p.color }}
                                    >
                                      {getInitials(p.name)}
                                    </span>
                                  ))}
                                  {extraCollaborators.length > 3 && (
                                    <span className="w-4 h-4 rounded-full bg-surface-high text-on-surface-variant flex items-center justify-center text-[8px] font-semibold ring-1 ring-base-100 shrink-0">
                                      +{extraCollaborators.length - 3}
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5 flex-shrink-0 ml-auto">
                              {projectItem && projectPill && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    if (onSelectProject) {
                                      onSelectProject(isProjectFiltered ? "" : projectItem._id);
                                    }
                                  }}
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-semibold transition-all duration-120 max-w-[115px] cursor-pointer hover:brightness-95 ${
                                    isProjectFiltered ? "ring-1 ring-primary" : ""
                                  }`}
                                  style={projectPill.style}
                                  title={
                                    isProjectFiltered
                                      ? `Quitar filtro de proyecto (${projectItem.name})`
                                      : `Filtrar por proyecto: ${projectItem.name}`
                                  }
                                >
                                  <span
                                    className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                                    style={{ backgroundColor: projectPill.dotColor }}
                                  />
                                  <span className="truncate">{projectItem.name}</span>
                                </button>
                              )}
                              <span className="whitespace-nowrap tb-tabular text-[10px]">{formatDate(new Date(note.createdAt))}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default NoteKanbanView;
