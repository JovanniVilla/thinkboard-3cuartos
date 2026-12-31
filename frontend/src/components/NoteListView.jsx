import { useState, useEffect, useRef, useCallback } from "react";
import {
  PenSquareIcon,
  ArchiveIcon,
  ArrowUpIcon,
  ArrowDownIcon,
  ZapIcon,
  UserIcon,
  AtSignIcon,
  ListChecksIcon,
  CheckCircle2Icon,
  PlusIcon,
  CalendarIcon,
  CheckIcon,
  ClockIcon,
  GripVerticalIcon,
  SlidersHorizontalIcon,
  TrendingUpIcon,
} from "lucide-react";
import { useAuth } from "../lib/AuthContext";
import { useTheme } from "../lib/ThemeContext";
import { useLabels } from "../lib/useLabels";
import { useTaskSizes } from "../lib/useTaskSizes";
import { useTimeTracking } from "../lib/TimeTrackingContext";
import { Link, useNavigate, useLocation } from "react-router";
import { formatDate } from "../lib/utils";
import { getPillStyle, getStatusPill, getPriorityPill, getValuePill } from "../lib/colorUtils";
import api from "../lib/axios";
import toast from "react-hot-toast";
import {
  COLUMNS_CONFIG,
  DEFAULT_COLUMNS,
  getSavedColumnOrder,
  getSavedColumnWidths,
  persistColumnPreferences,
} from "../lib/columnPreferences";
import ColumnSettingsModal from "./ColumnSettingsModal";
import UserSelect from "./UserSelect";

const NoteListView = ({
  notes = [],
  setNotes,
  statuses = [],
  priorities = [],
  values = [],
  users = [],
  projects = [],
  sortBy,
  setSortBy,
  sortOrder,
  setSortOrder,
  highlightedNoteId,
}) => {
  const { user, updatePreferences } = useAuth();
  const { isDark } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const { labels: boardLabels } = useLabels();
  const { taskSizes } = useTaskSizes();
  const { activeNoteEntry } = useTimeTracking();
  const [editingTitleId, setEditingTitleId] = useState(null);
  const [editingTitleValue, setEditingTitleValue] = useState("");

  // Column preferences state
  const [columnOrder, setColumnOrder] = useState(() =>
    getSavedColumnOrder(user?._id, user?.preferences)
  );
  const [columnWidths, setColumnWidths] = useState(() =>
    getSavedColumnWidths(user?._id, user?.preferences)
  );

  // Column customization modal state
  const [isColumnModalOpen, setIsColumnModalOpen] = useState(false);

  // Drag and drop reordering state
  const [draggedColId, setDraggedColId] = useState(null);
  const [dropTarget, setDropTarget] = useState(null); // { colId: string, position: 'before' | 'after' }
  const didDragRef = useRef(false);

  // Column resizing state
  const [isResizing, setIsResizing] = useState(false);
  const [resizingColId, setResizingColId] = useState(null);
  const containerRef = useRef(null);
  const resizeGuideRef = useRef(null);

  // Sync state when backend user preferences are loaded/updated
  useEffect(() => {
    if (!user?._id) return;
    const backendPrefs = user.preferences?.taskListView;
    if (backendPrefs) {
      if (backendPrefs.columnOrder && Array.isArray(backendPrefs.columnOrder)) {
        const validSaved = backendPrefs.columnOrder.filter((id) => COLUMNS_CONFIG[id]);
        const missing = DEFAULT_COLUMNS.filter((id) => !validSaved.includes(id));
        setColumnOrder([...validSaved, ...missing]);
      }
      if (backendPrefs.columnWidths && typeof backendPrefs.columnWidths === "object") {
        setColumnWidths((prev) => ({ ...prev, ...backendPrefs.columnWidths }));
      }
    }
  }, [user?._id, user?.preferences?.taskListView]);

  // Persist preferences handler
  const savePreferences = useCallback(
    (newOrder, newWidths) => {
      persistColumnPreferences(user?._id, newOrder, newWidths, updatePreferences);
    },
    [user?._id, updatePreferences]
  );

  // Drag and drop column reordering handlers
  const handleDragStart = (e, colId) => {
    if (isResizing) {
      e.preventDefault();
      return;
    }
    didDragRef.current = true;
    setDraggedColId(colId);
    e.dataTransfer.setData("text/plain", colId);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e, colId) => {
    e.preventDefault();
    e.stopPropagation();
    if (!draggedColId || draggedColId === colId) return;

    e.dataTransfer.dropEffect = "move";
    const rect = e.currentTarget.getBoundingClientRect();
    const midX = rect.left + rect.width / 2;
    const position = e.clientX < midX ? "before" : "after";

    if (dropTarget?.colId !== colId || dropTarget?.position !== position) {
      setDropTarget({ colId, position });
    }
  };

  const handleDragLeave = (e) => {
    if (e.currentTarget.contains(e.relatedTarget)) return;
    setDropTarget(null);
  };

  const handleDrop = (e, targetColId) => {
    e.preventDefault();
    e.stopPropagation();

    if (!draggedColId || draggedColId === targetColId) {
      setDraggedColId(null);
      setDropTarget(null);
      return;
    }

    const currentOrder = [...columnOrder];
    const fromIndex = currentOrder.indexOf(draggedColId);
    if (fromIndex === -1) return;

    currentOrder.splice(fromIndex, 1);
    let toIndex = currentOrder.indexOf(targetColId);
    if (dropTarget?.position === "after") {
      toIndex += 1;
    }
    currentOrder.splice(toIndex, 0, draggedColId);

    setColumnOrder(currentOrder);
    savePreferences(currentOrder, columnWidths);

    setDraggedColId(null);
    setDropTarget(null);
    setTimeout(() => {
      didDragRef.current = false;
    }, 150);
  };

  const handleDragEnd = () => {
    setDraggedColId(null);
    setDropTarget(null);
    setTimeout(() => {
      didDragRef.current = false;
    }, 150);
  };

  // Column resizing handlers
  // While dragging, a lightweight guide line is moved with 1:1 mouse synchronization (direct DOM updates, no React re-render).
  // The real column width is applied once, when the mouse button is released.
  const handleResizeStart = (e, colId) => {
    e.preventDefault();
    e.stopPropagation();

    const container = containerRef.current;
    const guide = resizeGuideRef.current;
    const thEl = e.currentTarget.parentElement;
    if (!container || !guide || !thEl) return;

    setIsResizing(true);
    setResizingColId(colId);

    const scrollContainer = container.querySelector(".overflow-auto");
    const thRect = thEl.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();

    // The column's left edge on the screen and inside the container right now
    const colLeftOnScreen = thRect.left;
    const colLeftInContainer = thRect.left - containerRect.left;
    const startScrollLeft = scrollContainer ? scrollContainer.scrollLeft : 0;

    // Start width is the ACTUAL rendered width on screen
    const startWidth = Math.round(thRect.width);
    const minW = COLUMNS_CONFIG[colId]?.minWidth || 60;
    const maxW = 800;

    let finalWidth = startWidth;
    let rafId = null;

    const positionGuide = (width, currentScrollOffset = 0) => {
      // Guide is placed at the proposed right edge of the column inside the container
      const guideX = (colLeftInContainer - currentScrollOffset) + width;
      guide.style.transform = `translateX(${guideX}px)`;
    };

    // Position guide immediately at the column's right edge (directly under mouse)
    positionGuide(startWidth, 0);
    guide.style.display = "block";

    const onMouseMove = (moveEvent) => {
      moveEvent.preventDefault();
      const currentScroll = scrollContainer ? scrollContainer.scrollLeft : 0;
      const scrollDelta = currentScroll - startScrollLeft;

      // Mouse position determines the width from the column's left edge
      const rawWidth = (moveEvent.clientX + scrollDelta) - colLeftOnScreen;
      finalWidth = Math.max(minW, Math.min(maxW, Math.round(rawWidth)));

      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = null;
        positionGuide(finalWidth, scrollDelta);
      });
    };

    const onMouseUp = () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
      if (rafId) cancelAnimationFrame(rafId);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
      guide.style.display = "none";
      setIsResizing(false);
      setResizingColId(null);

      if (finalWidth === startWidth) return;
      const updated = { ...columnWidths, [colId]: finalWidth };
      setColumnWidths(updated);
      savePreferences(columnOrder, updated);
    };

    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
  };

  const handleLabelToggle = (note, labelObj) => {
    const currentLabels = note.labels || [];
    const exists = currentLabels.some((l) => l.name.toLowerCase() === labelObj.name.toLowerCase());
    let nextLabels;
    if (exists) {
      nextLabels = currentLabels.filter((l) => l.name.toLowerCase() !== labelObj.name.toLowerCase());
    } else {
      nextLabels = [...currentLabels, { name: labelObj.name, color: labelObj.color }];
    }
    handleInlineEdit(note._id, "labels", nextLabels);
  };

  const handleInlineEdit = async (noteId, field, value) => {
    const note = notes.find((n) => n._id === noteId);
    if (!note || note[field] === value) return;

    const previousValue = note[field];
    // Optimistic update
    setNotes((prev) => prev.map((n) => (n._id === noteId ? { ...n, [field]: value } : n)));

    try {
      const res = await api.put(`/notes/${noteId}`, { ...note, [field]: value });
      if (res.data) {
        setNotes((prev) => prev.map((n) => (n._id === noteId ? res.data : n)));
      }
      toast.success("Tarea actualizada");
    } catch (error) {
      console.error("Error updating note", error);
      toast.error("Error al actualizar la tarea");
      // Revert on error
      setNotes((prev) => prev.map((n) => (n._id === noteId ? { ...n, [field]: previousValue } : n)));
    }
  };

  const getMentionCount = (note) => {
    if (!user?.name || !note.activities) return 0;
    return note.activities.reduce((acc, act) => {
      if (act.mentions?.includes(user.name) && !act.resolvedMentions?.includes(user.name)) {
        return acc + 1;
      }
      return acc;
    }, 0);
  };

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

  const handleHeaderClick = (field) => {
    if (!field) return;
    if (sortBy === field) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setSortOrder(field === "createdAt" ? "desc" : "asc");
    }
  };

  const renderSortIndicator = (field) => {
    if (sortBy !== field) return null;
    return sortOrder === "asc" ? (
      <ArrowUpIcon className="size-3.5 text-primary inline ml-1 shrink-0" />
    ) : (
      <ArrowDownIcon className="size-3.5 text-primary inline ml-1 shrink-0" />
    );
  };

  const totalTableWidth = columnOrder.reduce((acc, colId) => {
    const col = COLUMNS_CONFIG[colId];
    return acc + (columnWidths[colId] || col?.defaultWidth || 100);
  }, 0);

  if (notes.length === 0) {
    return (
      <div className="bg-base-100 rounded-lg p-12 text-center border border-outline-subtle">
        <p className="text-on-surface-variant text-sm">No se encontraron tareas que coincidan con los filtros seleccionados.</p>
      </div>
    );
  }

  // Render individual cell based on column ID
  const renderCell = (colId, note) => {
    const col = COLUMNS_CONFIG[colId];
    if (!col) return null;
    const width = columnWidths[colId] || col.defaultWidth;

    const baseTdProps = {
      key: colId,
      className: `px-3.5 py-2.5 align-middle border-b border-surface-high ${col.responsiveClass || ""} ${
        col.align === "right" ? "text-right" : ""
      }`,
      style: {
        width: `${width}px`,
        minWidth: `${width}px`,
        maxWidth: `${width}px`,
      },
    };

    switch (colId) {
      case "id":
        return (
          <td {...baseTdProps} className={`${baseTdProps.className} font-medium text-on-surface-variant`}>
            {note.projectKeyId ? (
              <div className="flex flex-col items-start gap-0.5">
                <span
                  className="inline-flex items-center rounded-full px-2 py-0.5 text-[11px] tb-tabular font-semibold bg-primary-tint text-on-primary-tint border border-primary/20 whitespace-nowrap"
                  title="ID de Proyecto"
                >
                  {note.projectKeyId}
                </span>
                {note.globalKeyId && (
                  <span
                    className="text-[10px] tb-tabular text-outline-strong pl-1"
                    title={`ID Global: ${note.globalKeyId}`}
                  >
                    #{note.globalKeyId}
                  </span>
                )}
              </div>
            ) : note.globalKeyId || note.keyId ? (
              <span
                className="inline-flex items-center rounded-full px-2 py-0.5 text-[11px] tb-tabular font-semibold bg-primary-tint text-on-primary-tint border border-primary/20 whitespace-nowrap"
                title="ID Global de Tarea"
              >
                {note.globalKeyId || note.keyId}
              </span>
            ) : (
              <span className="text-xs text-outline-strong">-</span>
            )}
          </td>
        );

      case "title":
        return (
          <td {...baseTdProps} className={`${baseTdProps.className} font-semibold text-base-content text-[14px] leading-5`}>
            <div className="flex items-start gap-2 min-w-0 group/title">
              {editingTitleId === note._id ? (
                <div className="flex items-center gap-1 w-full" onClick={(e) => e.stopPropagation()}>
                  <input
                    type="text"
                    className="input input-xs input-bordered rounded-md border-primary w-full font-semibold"
                    value={editingTitleValue}
                    onChange={(e) => setEditingTitleValue(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        handleInlineEdit(note._id, "title", editingTitleValue);
                        setEditingTitleId(null);
                      } else if (e.key === "Escape") {
                        setEditingTitleId(null);
                      }
                    }}
                    autoFocus
                    onBlur={() => {
                      handleInlineEdit(note._id, "title", editingTitleValue);
                      setEditingTitleId(null);
                    }}
                  />
                </div>
              ) : (
                <>
                  <Link
                    to={`/note/${note._id}`}
                    state={{ returnTo: location.pathname + location.search }}
                    className="hover:text-primary transition-colors duration-120 block break-words whitespace-normal flex-1"
                    title={note.title}
                    onClick={(e) => e.stopPropagation()}
                  >
                    {note.title}
                  </Link>
                  <button
                    type="button"
                    className="opacity-0 group-hover/title:opacity-100 transition-opacity duration-120 p-0.5 text-outline-strong hover:text-primary shrink-0"
                    onClick={(e) => {
                      e.stopPropagation();
                      setEditingTitleId(note._id);
                      setEditingTitleValue(note.title);
                    }}
                    title="Editar título"
                  >
                    <PenSquareIcon className="size-3.5" />
                  </button>
                </>
              )}

              {getMentionCount(note) > 0 && editingTitleId !== note._id && (
                <div
                  className="flex items-center gap-1 bg-secondary text-secondary-content text-[10px] tb-tabular font-bold px-1.5 py-0.5 rounded-full shrink-0"
                  title={`Tienes ${getMentionCount(note)} mención(es)`}
                >
                  <AtSignIcon className="size-3" />
                  {getMentionCount(note)}
                </div>
              )}

              {getMyPendingChecklistCount(note) > 0 && editingTitleId !== note._id && (
                <div
                  className="flex items-center gap-1 bg-[var(--tb-warning-container)] text-[var(--tb-on-warning-container)] border border-warning/30 text-[10px] tb-tabular font-bold px-1.5 py-0.5 rounded-full shrink-0"
                  title={`Tienes ${getMyPendingChecklistCount(note)} punto(s) de checklist pendiente(s) asignado(s) a ti`}
                >
                  <ListChecksIcon className="size-3" />
                  {getMyPendingChecklistCount(note)}
                </div>
              )}

              {activeNoteEntry &&
                String(activeNoteEntry.noteId?._id || activeNoteEntry.noteId) === String(note._id) && (
                  <span
                    className="inline-flex items-center rounded-full text-[11px] font-semibold bg-[var(--tb-success-container)] text-[var(--tb-on-success-container)] border border-success/30 gap-1 px-2 py-0.5 animate-pulse shrink-0"
                    title="Esta tarea está registrando tiempo en este momento"
                  >
                    <ClockIcon className="size-3 text-success" />
                    En curso
                  </span>
                )}
            </div>
          </td>
        );

      case "checklist": {
        const totalChecklist = note.checklist?.length || 0;
        const doneChecklist = totalChecklist
          ? note.checklist.filter((i) => i.completed).length
          : 0;
        const participants = getChecklistParticipants(note);
        const participantsSummary =
          participants.length > 0
            ? ` · Responsables: ${participants
                .map((p) => `${p.name} (${p.completed}/${p.total})`)
                .join(", ")}`
            : "";

        return (
          <td {...baseTdProps}>
            {totalChecklist > 0 ? (
              <div
                className={`flex items-center gap-1.5 text-[12px] tb-tabular font-semibold ${
                  doneChecklist === totalChecklist
                    ? "text-success"
                    : "text-on-surface-variant"
                }`}
                title={`${doneChecklist} de ${totalChecklist} completados${participantsSummary}`}
              >
                <ListChecksIcon
                  className={`size-3.5 shrink-0 ${
                    doneChecklist === totalChecklist
                      ? "text-success"
                      : "text-outline-strong"
                  }`}
                />
                <span>
                  {doneChecklist}/{totalChecklist}
                </span>
                {participants.length > 0 && (
                  <div className="flex items-center -space-x-1 ml-0.5">
                    {participants.slice(0, 3).map((p) => (
                      <span
                        key={p.key}
                        className="w-4 h-4 rounded-full flex items-center justify-center text-[8px] font-sans font-bold text-white ring-1 ring-base-100 shrink-0"
                        style={{ backgroundColor: p.color }}
                      >
                        {getInitials(p.name)}
                      </span>
                    ))}
                    {participants.length > 3 && (
                      <span className="w-4 h-4 rounded-full bg-surface-high text-on-surface-variant flex items-center justify-center text-[8px] font-sans font-semibold ring-1 ring-base-100 shrink-0">
                        +{participants.length - 3}
                      </span>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <span className="text-xs text-outline-strong">-</span>
            )}
          </td>
        );
      }

      case "labels":
        return (
          <td {...baseTdProps}>
            <div className="dropdown dropdown-bottom dropdown-end" onClick={(e) => e.stopPropagation()}>
              <div
                tabIndex={0}
                role="button"
                className="flex flex-wrap gap-1 min-h-[24px] items-center hover:bg-surface-low px-1 py-0.5 rounded-md transition-colors duration-120"
                title="Editar etiquetas"
              >
                {note.labels?.length > 0 ? (
                  note.labels.map((label, idx) => {
                    const pill = getPillStyle(label.color, isDark);
                    return (
                      <span
                        key={idx}
                        className="inline-flex items-center rounded-full text-[11px] font-semibold px-2.5 py-0.5 border truncate max-w-[130px] leading-4"
                        style={pill.style}
                      >
                        {label.name}
                      </span>
                    );
                  })
                ) : (
                  <span className="text-xs font-medium text-outline-strong hover:text-primary flex items-center gap-1 w-full transition-colors duration-120">
                    <PlusIcon className="size-3" /> Añadir
                  </span>
                )}
              </div>
              <ul
                tabIndex={0}
                className="dropdown-content z-[60] menu p-1.5 shadow-lg bg-base-100 rounded-lg w-52 max-h-60 overflow-y-auto flex-nowrap border border-outline-subtle"
              >
                {boardLabels.length === 0 && (
                  <li className="text-xs text-outline-strong p-2 text-center">No hay etiquetas creadas</li>
                )}
                {boardLabels.map((defLabel) => {
                  const isSelected = (note.labels || []).some(
                    (l) => l.name.toLowerCase() === defLabel.name.toLowerCase()
                  );
                  return (
                    <li key={defLabel._id || defLabel.name}>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          handleLabelToggle(note, defLabel);
                        }}
                        className="text-xs py-1.5 px-2 flex items-center justify-between w-full hover:bg-surface-low rounded-md text-left transition-colors duration-120"
                      >
                        <span className="flex items-center gap-2 truncate">
                          <span
                            className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                            style={{ backgroundColor: defLabel.color }}
                          />
                          <span className="truncate font-medium text-base-content">{defLabel.name}</span>
                        </span>
                        {isSelected && <CheckCircle2Icon className="size-4 text-primary" />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </td>
        );

      case "project": {
        const projectItem = note.project ? projects.find((p) => p._id === note.project) : null;
        const pill = getPillStyle(projectItem?.color, isDark);
        return (
          <td {...baseTdProps}>
            <div className="dropdown dropdown-bottom dropdown-end" onClick={(e) => e.stopPropagation()}>
              <div
                tabIndex={0}
                role="button"
                className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[12px] font-semibold whitespace-nowrap border truncate max-w-full leading-4 hover:brightness-95 transition-all duration-120 cursor-pointer"
                style={pill.style}
              >
                <span className="truncate">{projectItem ? projectItem.name : "Sin asignar"}</span>
              </div>
              <ul
                tabIndex={0}
                className="dropdown-content z-[60] menu p-1.5 shadow-lg bg-base-100 rounded-lg w-48 max-h-60 overflow-y-auto flex-nowrap border border-outline-subtle"
              >
                <li>
                  <a
                    onClick={() => {
                      handleInlineEdit(note._id, "project", null);
                      document.activeElement.blur();
                    }}
                    className={`text-xs py-1.5 px-2 rounded-md ${!note.project ? "bg-primary-tint text-on-primary-tint font-bold" : ""}`}
                  >
                    <span className="truncate">Sin asignar</span>
                  </a>
                </li>
                {projects.map((p) => (
                  <li key={p._id}>
                    <a
                      onClick={() => {
                        handleInlineEdit(note._id, "project", p._id);
                        document.activeElement.blur();
                      }}
                      className={`text-xs py-1.5 px-2 rounded-md ${note.project === p._id ? "bg-primary-tint text-on-primary-tint font-bold" : ""}`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full mr-1 flex-shrink-0"
                        style={{ backgroundColor: p.color || "#747686" }}
                      />
                      <span className="truncate">{p.name}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </td>
        );
      }

      case "size": {
        const currentSizeId = typeof note.size === "object" ? note.size?._id : note.size;
        const currentSize = (taskSizes || []).find((s) => s._id === currentSizeId);
        const pill = getPillStyle(currentSize?.color, isDark);
        return (
          <td {...baseTdProps}>
            <div className="dropdown dropdown-bottom dropdown-end" onClick={(e) => e.stopPropagation()}>
              <div
                tabIndex={0}
                role="button"
                className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] tb-tabular font-semibold whitespace-nowrap border truncate max-w-full leading-4 hover:brightness-95 transition-all duration-120 cursor-pointer"
                style={pill.style}
              >
                <span className="truncate">
                  {currentSize ? `${currentSize.value}h (${currentSize.name})` : "Sin talla"}
                </span>
              </div>
              <ul
                tabIndex={0}
                className="dropdown-content z-[60] menu p-1.5 shadow-lg bg-base-100 rounded-lg w-40 max-h-60 overflow-y-auto flex-nowrap border border-outline-subtle"
              >
                <li>
                  <a
                    onClick={() => {
                      handleInlineEdit(note._id, "size", null);
                      document.activeElement.blur();
                    }}
                    className={`text-xs py-1.5 px-2 rounded-md ${!note.size ? "bg-primary-tint text-on-primary-tint font-bold" : ""}`}
                  >
                    <span className="truncate">Sin talla</span>
                  </a>
                </li>
                {(taskSizes || []).map((sz) => {
                  const isSelected = (typeof note.size === "object" ? note.size?._id : note.size) === sz._id;
                  return (
                    <li key={sz._id}>
                      <a
                        onClick={() => {
                          handleInlineEdit(note._id, "size", sz._id);
                          document.activeElement.blur();
                        }}
                        className={`text-xs py-1.5 px-2 rounded-md ${isSelected ? "bg-primary-tint text-on-primary-tint font-bold" : ""}`}
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full mr-1 flex-shrink-0"
                          style={{ backgroundColor: sz.color || "#747686" }}
                        />
                        <span className="truncate tb-tabular">
                          {sz.name} ({sz.value}h)
                        </span>
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>
          </td>
        );
      }

      case "status": {
        const statusConfig = statuses.find((s) => s.name === note.status);
        const statusLabel = note.status || "Pendiente";
        const pill = getStatusPill(statusLabel, statusConfig?.color, isDark);
        return (
          <td {...baseTdProps}>
            <div className="dropdown dropdown-bottom dropdown-end" onClick={(e) => e.stopPropagation()}>
              <div
                tabIndex={0}
                role="button"
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12px] font-semibold whitespace-nowrap border truncate max-w-full leading-4 hover:brightness-95 transition-all duration-120 cursor-pointer"
                style={pill.style}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: pill.dotColor }}
                />
                <span className="truncate">{statusLabel}</span>
              </div>
              <ul
                tabIndex={0}
                className="dropdown-content z-[60] menu p-1.5 shadow-lg bg-base-100 rounded-lg w-44 max-h-60 overflow-y-auto flex-nowrap border border-outline-subtle"
              >
                {statuses.map((st) => (
                  <li key={st._id}>
                    <a
                      onClick={() => {
                        handleInlineEdit(note._id, "status", st.name);
                        document.activeElement.blur();
                      }}
                      className={`text-xs py-1.5 px-2 rounded-md ${note.status === st.name ? "bg-primary-tint text-on-primary-tint font-bold" : ""}`}
                    >
                      <span
                        className="w-2 h-2 rounded-full mr-1 flex-shrink-0"
                        style={{ backgroundColor: st.color || "#747686" }}
                      />
                      <span className="truncate">{st.name}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </td>
        );
      }

      case "priority": {
        const priorityConfig = priorities.find((p) => p.name === note.priority);
        const priorityLabel = note.priority || "Media";
        const pill = getPriorityPill(priorityLabel, priorityConfig?.color, isDark);
        return (
          <td {...baseTdProps}>
            <div className="dropdown dropdown-bottom dropdown-end" onClick={(e) => e.stopPropagation()}>
              <div
                tabIndex={0}
                role="button"
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[12px] font-semibold whitespace-nowrap border truncate max-w-full leading-4 hover:brightness-95 transition-all duration-120 cursor-pointer"
                style={pill.style}
              >
                <ZapIcon className="size-3 shrink-0" style={{ color: pill.dotColor }} />
                <span className="truncate">{priorityLabel}</span>
              </div>
              <ul
                tabIndex={0}
                className="dropdown-content z-[60] menu p-1.5 shadow-lg bg-base-100 rounded-lg w-40 max-h-60 overflow-y-auto flex-nowrap border border-outline-subtle"
              >
                {priorities.map((p) => (
                  <li key={p._id}>
                    <a
                      onClick={() => {
                        handleInlineEdit(note._id, "priority", p.name);
                        document.activeElement.blur();
                      }}
                      className={`text-xs py-1.5 px-2 rounded-md ${note.priority === p.name ? "bg-primary-tint text-on-primary-tint font-bold" : ""}`}
                    >
                      <ZapIcon className="size-3 shrink-0" style={{ color: p.color }} />
                      <span className="truncate">{p.name}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </td>
        );
      }

      case "value": {
        const valueLabel = note.value || "Medio";
        const valueConfig = (values || []).find((v) => v.name === valueLabel);
        const pill = getValuePill(valueLabel, valueConfig?.color, isDark);
        return (
          <td {...baseTdProps}>
            <div className="dropdown dropdown-bottom dropdown-end" onClick={(e) => e.stopPropagation()}>
              <div
                tabIndex={0}
                role="button"
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[12px] font-semibold whitespace-nowrap border truncate max-w-full leading-4 cursor-pointer hover:brightness-95 transition-all duration-120"
                style={pill.style}
                title="Cambiar valor"
              >
                <TrendingUpIcon className="size-3 shrink-0" style={{ color: pill.dotColor }} />
                <span className="truncate">{valueLabel}</span>
              </div>
              <ul
                tabIndex={0}
                className="dropdown-content z-[60] menu p-1.5 shadow-lg bg-base-100 rounded-lg w-40 max-h-60 overflow-y-auto flex-nowrap border border-outline-subtle"
              >
                {(values || []).map((v) => (
                  <li key={v._id}>
                    <a
                      onClick={() => {
                        handleInlineEdit(note._id, "value", v.name);
                        document.activeElement.blur();
                      }}
                      className={`text-xs py-1.5 px-2 rounded-md ${
                        valueLabel === v.name ? "bg-primary-tint text-on-primary-tint font-bold" : ""
                      }`}
                    >
                      <TrendingUpIcon className="size-3 shrink-0" style={{ color: v.color }} />
                      <span className="truncate">{v.name}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </td>
        );
      }

      case "dates":
        return (
          <td {...baseTdProps}>
            {note.startDate || note.dueDate ? (
              <div
                className={`inline-flex items-center gap-1 text-[11px] tb-tabular font-semibold px-2.5 py-0.5 rounded-full border leading-4 ${
                  note.completedAt
                    ? "bg-[var(--tb-success-container)] text-[var(--tb-on-success-container)] border-success/30"
                    : note.dueDate && new Date(note.dueDate) < new Date()
                    ? "bg-[var(--tb-error-container)] text-[var(--tb-on-error-container)] border-error/30"
                    : "bg-surface-mid text-on-surface-variant border-outline-subtle"
                }`}
                title={
                  note.dueDate
                    ? `Vence: ${new Date(note.dueDate).toLocaleString()}`
                    : `Inicia: ${new Date(note.startDate).toLocaleString()}`
                }
              >
                <CalendarIcon className="size-3 shrink-0" />
                {note.dueDate ? (
                  <span>
                    {new Date(note.dueDate).toLocaleDateString("es-ES", { month: "short", day: "numeric" })}
                  </span>
                ) : (
                  <span>
                    {new Date(note.startDate).toLocaleDateString("es-ES", { month: "short", day: "numeric" })}
                  </span>
                )}
                {note.completedAt && <CheckIcon className="size-3 shrink-0" />}
              </div>
            ) : (
              <span className="text-xs text-outline-strong">-</span>
            )}
          </td>
        );

      case "user": {
        return (
          <td {...baseTdProps} onClick={(e) => e.stopPropagation()}>
            <UserSelect
              variant="table"
              users={users}
              value={note.user}
              onChange={(newUserName) => handleInlineEdit(note._id, "user", newUserName)}
            />
          </td>
        );
      }

      case "createdAt":
        return (
          <td {...baseTdProps} className={`${baseTdProps.className} text-xs tb-tabular text-on-surface-variant whitespace-nowrap`}>
            {formatDate(new Date(note.createdAt))}
          </td>
        );

      case "actions":
        return (
          <td {...baseTdProps} className={`${baseTdProps.className} whitespace-nowrap`}>
            <div className="flex items-center justify-end gap-1 opacity-75 group-hover:opacity-100 transition-opacity duration-120">
              <Link
                to={`/note/${note._id}`}
                state={{ returnTo: location.pathname + location.search }}
                className="btn btn-ghost btn-xs btn-square rounded-md text-on-surface-variant hover:text-primary hover:bg-primary-tint/50"
                title="Editar tarea"
                onClick={(e) => e.stopPropagation()}
              >
                <PenSquareIcon className="size-3.5" />
              </Link>
              <button
                type="button"
                className="btn btn-ghost btn-xs btn-square rounded-md text-outline-strong hover:text-error hover:bg-error/10"
                onClick={(e) => handleArchive(e, note._id)}
                title="Archivar tarea"
              >
                <ArchiveIcon className="size-3.5" />
              </button>
            </div>
          </td>
        );

      default:
        return <td {...baseTdProps} />;
    }
  };

  return (
    <div
      ref={containerRef}
      className="bg-base-100 rounded-lg border border-outline-subtle overflow-hidden h-full flex flex-col relative"
    >
      {/* Resize guide line (moved via direct DOM updates with 1:1 mouse tracking) */}
      <div
        ref={resizeGuideRef}
        className="absolute top-0 bottom-0 left-0 w-[2px] -ml-[1px] bg-primary z-50 pointer-events-none will-change-transform"
        style={{ display: "none" }}
      />
      <div className="overflow-auto flex-1">
        <table
          className="table border-separate border-spacing-0 w-full"
          style={{
            tableLayout: "fixed",
            minWidth: `${totalTableWidth}px`,
          }}
        >
          {/* Table Header */}
          <thead className="bg-surface-low text-on-surface-variant text-[11px] uppercase tracking-[0.06em] sticky top-0 z-20">
            <tr>
              {columnOrder.map((colId) => {
                const col = COLUMNS_CONFIG[colId];
                if (!col) return null;
                const width = columnWidths[colId] || col.defaultWidth;
                const isDragging = draggedColId === colId;
                const isOver = dropTarget?.colId === colId;
                const isSorted = Boolean(col.sortKey && sortBy === col.sortKey);

                return (
                  <th
                    key={colId}
                    className={`p-0 align-top border-b border-outline-subtle relative select-none group/th transition-colors duration-120 ${
                      col.responsiveClass || ""
                    } ${isDragging ? "opacity-30 bg-surface-high" : ""} ${
                      isOver ? "bg-primary-tint/50" : ""
                    }`}
                    style={{
                      width: `${width}px`,
                      minWidth: `${width}px`,
                      maxWidth: `${width}px`,
                    }}
                    onDragOver={(e) => handleDragOver(e, colId)}
                    onDragLeave={handleDragLeave}
                    onDrop={(e) => handleDrop(e, colId)}
                  >
                    {/* Drop position indicator */}
                    {isOver && dropTarget.position === "before" && (
                      <div className="absolute left-0 top-0 bottom-0 w-0.5 bg-primary z-30 pointer-events-none" />
                    )}
                    {isOver && dropTarget.position === "after" && (
                      <div className="absolute right-0 top-0 bottom-0 w-0.5 bg-primary z-30 pointer-events-none" />
                    )}

                    <div
                      draggable={!isResizing}
                      onDragStart={(e) => handleDragStart(e, colId)}
                      onDragEnd={handleDragEnd}
                      onClick={() => {
                        if (didDragRef.current) return;
                        if (col.sortKey) handleHeaderClick(col.sortKey);
                      }}
                      className={`flex items-center gap-1 w-full h-full px-3.5 py-2.5 transition-colors duration-120 ${
                        col.sortKey ? "cursor-pointer hover:bg-surface-mid hover:text-primary" : ""
                      } ${isSorted ? "text-primary" : ""} ${isOver ? "bg-primary-tint/50" : ""}`}
                    >
                      {/* Drag grip icon */}
                      <span
                        className="cursor-grab active:cursor-grabbing text-outline-strong/40 group-hover/th:text-on-surface-variant transition-colors p-0.5 -ml-1 rounded shrink-0 opacity-0 group-hover/th:opacity-100"
                        title="Arrastra para reordenar columna"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <GripVerticalIcon className="size-3" />
                      </span>

                      <span className="truncate font-bold flex-1">
                        {col.label}
                      </span>

                      {col.sortKey && renderSortIndicator(col.sortKey)}

                      {/* If this is the actions column, show column configuration button */}
                      {colId === "actions" && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setIsColumnModalOpen(true);
                          }}
                          className="btn btn-ghost btn-xs btn-square rounded-md text-on-surface-variant hover:text-primary hover:bg-primary-tint/50 ml-1 shrink-0"
                          title="Personalizar columnas de tareas"
                        >
                          <SlidersHorizontalIcon className="size-3.5" />
                        </button>
                      )}
                    </div>

                    {/* Resizer Handle */}
                    <div
                      className="absolute right-0 top-0 bottom-0 w-3 -mr-1.5 cursor-col-resize z-20 group/resizer flex items-center justify-center select-none"
                      onMouseDown={(e) => handleResizeStart(e, colId)}
                      onClick={(e) => e.stopPropagation()}
                      title="Arrastra para redimensionar columna"
                    >
                      <div
                        className={`w-[2px] h-3.5 rounded-full transition-all duration-120 ${
                          resizingColId === colId
                            ? "bg-primary w-[2px] h-full"
                            : "bg-outline-subtle/70 group-hover/resizer:bg-primary group-hover/resizer:h-full"
                        }`}
                      />
                    </div>
                  </th>
                );
              })}
              {/* Trailing flexible column so exact column pixel widths are never distorted by table width */}
              <th className="p-0 border-b border-outline-subtle" style={{ width: "auto" }} />
            </tr>
          </thead>

          {/* Table Body */}
          <tbody className="bg-base-100">
            {notes.map((note) => (
              <tr
                key={note._id}
                className={`hover:bg-surface-low/70 transition-colors duration-120 ease-out group cursor-pointer ${
                  highlightedNoteId === note._id
                    ? "bg-primary-tint/60 ring-2 ring-primary ring-inset"
                    : ""
                }`}
                onClick={() =>
                  navigate(`/note/${note._id}`, {
                    state: { returnTo: location.pathname + location.search },
                  })
                }
              >
                {columnOrder.map((colId) => renderCell(colId, note))}
                {/* Trailing empty cell */}
                <td className="p-0 border-b border-surface-high" />
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal for Personalizar Columnas */}
      <ColumnSettingsModal
        isOpen={isColumnModalOpen}
        onClose={() => setIsColumnModalOpen(false)}
        columnOrder={columnOrder}
        columnWidths={columnWidths}
        onOrderChange={setColumnOrder}
        onWidthsChange={setColumnWidths}
      />
    </div>
  );
};

export default NoteListView;
