import { useEffect, useState, useRef, useCallback } from "react";
import { Link, useNavigate, useLocation, useParams } from "react-router";
import { getModalCloseTarget } from "../lib/modalRoutes";
import api from "../lib/axios";
import toast from "react-hot-toast";
import {
  LoaderIcon,
  Trash2Icon,
  XIcon,
  PlusIcon,
  CalendarIcon,
  CheckSquareIcon,
  PaperclipIcon,
  CheckCircle2Icon,
  Edit3Icon,
  ChevronDownIcon,
  ImageIcon,
  MoreHorizontalIcon,
  ZapIcon,
  PencilIcon,
  CheckIcon,
  FolderIcon,
  ArchiveIcon,
  MapPinIcon,
  VideoIcon,
  TrendingUpIcon,
} from "lucide-react";
import { useAuth } from "../lib/AuthContext";
import { useTheme } from "../lib/ThemeContext";
import { getPillStyle, getStatusPill, getPriorityPill, getValuePill } from "../lib/colorUtils";
import { useStatuses } from "../lib/useStatuses";
import { useAccounts } from "../lib/useAccounts";
import { usePriorities } from "../lib/usePriorities";
import MarkdownRenderer from "../components/MarkdownRenderer";
import ThemeToggle from "../components/ThemeToggle";
import MarkdownEditor from "../components/MarkdownEditor";

import { useLabels } from "../lib/useLabels";
import { useProjects } from "../lib/useProjects";
import { useBoardConfig } from "../lib/useBoardConfig";
import { useTaskSizes } from "../lib/useTaskSizes";
import { useValues } from "../lib/useValues";
import DatesPopover from "../components/DatesPopover";
import UserSelect from "../components/UserSelect";
import ChecklistAssigneePicker from "../components/ChecklistAssigneePicker";
import VisualAnnotationsSection from "../components/annotations/VisualAnnotationsSection";
import AnnotationCanvas from "../components/annotations/AnnotationCanvas";
import VideoNotesSection from "../components/videonotes/VideoNotesSection";
import NoteTimerWidget from "../components/timetracking/NoteTimerWidget";
import NoteCommentsSection from "../components/NoteCommentsSection";
import { useTimeTracking } from "../lib/TimeTrackingContext";
import { FolderKeyIcon, ClockIcon } from "lucide-react";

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

const NoteDetailPage = () => {
  const [note, setNote] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isEditingDescription, setIsEditingDescription] = useState(false);

  const titleTextareaRef = useRef(null);

  useEffect(() => {
    if (titleTextareaRef.current) {
      titleTextareaRef.current.style.height = "auto";
      titleTextareaRef.current.style.height = `${titleTextareaRef.current.scrollHeight}px`;
    }
  }, [note?.title]);

  const { boardConfig } = useBoardConfig();
  const isFileUploadsEnabled = boardConfig?.enableFileUploads !== false;
  const isVideoNotesEnabled = boardConfig?.enableVideoNotes !== false;

  // Checklist state
  const [newChecklistTitle, setNewChecklistTitle] = useState("");
  const [newChecklistAssignee, setNewChecklistAssignee] = useState("");
  const [checklistAssigneeFilter, setChecklistAssigneeFilter] = useState("");
  const [hideChecked, setHideChecked] = useState(true);
  const [editingChecklistId, setEditingChecklistId] = useState(null);
  const [editingChecklistTitle, setEditingChecklistTitle] = useState("");
  const [expandChecklist, setExpandChecklist] = useState(false);

  // Visual annotations & attached files count
  const [visualFilesCount, setVisualFilesCount] = useState(0);
  const [canvasTarget, setCanvasTarget] = useState(null); // { file, subtaskId, pageNumber }

  // Video Notes state
  const [videoNotesCount, setVideoNotesCount] = useState(0);
  const [isVideoRecorderOpen, setIsVideoRecorderOpen] = useState(false);
  const [activeVideoForPlayer, setActiveVideoForPlayer] = useState(null);

  const handleSubtasksCountChange = useCallback((_, totalFiles) => {
    setVisualFilesCount((prev) => (prev !== totalFiles ? totalFiles : prev));
  }, []);

  const handleVideoNotesCountChange = useCallback((total) => {
    setVideoNotesCount((prev) => (prev !== total ? total : prev));
  }, []);

  // Active popover state
  const [activePopover, setActivePopover] = useState(null); // 'status', 'priority', 'project', 'labels', 'dates', 'members', 'size'

  useEffect(() => {
    const handleClickOutside = (e) => {
      // If clicking inside a popover container, don't close
      if (!e.target.closest('.popover-container')) {
        setActivePopover(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const { statuses } = useStatuses();
  const { labels: boardLabels } = useLabels();
  const { priorities } = usePriorities();
  const { accounts } = useAccounts();
  const { projects } = useProjects();
  const { taskSizes } = useTaskSizes();
  const { values } = useValues();
  const accountsList = accounts.map((acc) => acc.name);
  const { user: currentUser } = useAuth();
  const { isDark } = useTheme();
  const { activeNoteEntry, pauseNoteTimer } = useTimeTracking();

  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams();

  const closeTargetRef = useRef(getModalCloseTarget(location));
  closeTargetRef.current = getModalCloseTarget(location);

  const activeNoteEntryRef = useRef(activeNoteEntry);
  activeNoteEntryRef.current = activeNoteEntry;

  const pauseNoteTimerRef = useRef(pauseNoteTimer);
  pauseNoteTimerRef.current = pauseNoteTimer;

  const noteIdRef = useRef(id);
  noteIdRef.current = id;

  const isClosingRef = useRef(false);

  // Resetear el flag de cierre al desmontar para que sea reutilizable
  useEffect(() => {
    isClosingRef.current = false;
    return () => {
      isClosingRef.current = false;
    };
  }, [id]);

  // Pausar el temporizador si pertenece a esta nota al cerrarla
  // IMPORTANTE: Solo depende de [navigate] para no recrearse en cada render.
  // Toda la info del timer se lee desde refs (activeNoteEntryRef, noteIdRef, pauseNoteTimerRef).
  const handleCloseModal = useCallback(async () => {
    if (isClosingRef.current) return;
    isClosingRef.current = true;

    const active = activeNoteEntryRef.current;
    const currentNoteId = noteIdRef.current;
    const isRunningThisNote =
      active && (String(active.noteId?._id || active.noteId) === String(currentNoteId));

    if (isRunningThisNote && active?._id && pauseNoteTimerRef.current) {
      try {
        await pauseNoteTimerRef.current(active._id);
      } catch (err) {
        console.error("Error al pausar timer al cerrar:", err);
      }
    }
    const syncId = noteIdRef.current;
    if (syncId) {
      api.get(`/notes/${syncId}`)
        .then((res) =>
          window.dispatchEvent(
            new CustomEvent("thinkboard:notes-updated", {
              detail: { action: "update", note: res.data },
            })
          )
        )
        .catch(() => {});
    }
    const { to, options } = closeTargetRef.current;
    navigate(to, options);
  }, [navigate]);

  // Manejo seguro del clic en el fondo oscuro: no cerrar al arrastrar o hacer clic en la scrollbar
  const mouseDownTargetRef = useRef(null);

  const handleBackdropMouseDown = (e) => {
    mouseDownTargetRef.current = e.target;
  };

  const handleBackdropClick = (e) => {
    // Si el mousedown no empezó en el backdrop, o si el target no es exactamente el contenedor exterior, ignorar
    if (e.target !== e.currentTarget || mouseDownTargetRef.current !== e.currentTarget) {
      return;
    }
    // Si el clic ocurrió sobre la barra de desplazamiento (scrollbar), ignorar
    if (e.clientX >= e.currentTarget.clientWidth) {
      return;
    }
    handleCloseModal();
  };

  // Tecla Escape para cerrar la vista modal
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key !== "Escape") return;
      // Leer refs en lugar de state para evitar closures obsoletos
      if (activeVideoForPlayer || isVideoRecorderOpen || canvasTarget) return;
      if (activePopover) {
        setActivePopover(null);
        return;
      }
      handleCloseModal();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleCloseModal, activeVideoForPlayer, isVideoRecorderOpen, canvasTarget, activePopover]);

  // Cleanup de seguridad al desmontar la vista de la nota (ej. navegación por historial del browser)
  useEffect(() => {
    return () => {
      const active = activeNoteEntryRef.current;
      const currentNoteId = noteIdRef.current;
      const isRunningThisNote =
        active && (String(active.noteId?._id || active.noteId) === String(currentNoteId));

      if (isRunningThisNote && active?._id && pauseNoteTimerRef.current) {
        // fire-and-forget silencioso: el usuario navegó hacia atrás con el browser
        pauseNoteTimerRef.current(active._id, { silent: true }).catch(() => {});
      }
    };
  }, [id]);

  const fetchNote = useCallback(async () => {
    try {
      const res = await api.get(`/notes/${id}`);
      setNote(res.data);
    } catch (error) {
      console.error("Error in fetching note", error);
      toast.error("Error al cargar la tarea");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchNote();
  }, [fetchNote]);

  const handleDeleteNote = async () => {
    if (!window.confirm("¿Estás seguro de que deseas archivar esta tarea?")) return;

    try {
      const active = activeNoteEntryRef.current;
      const currentNoteId = noteIdRef.current;
      const isRunningThisNote =
        active && (String(active.noteId?._id || active.noteId) === String(currentNoteId));

      if (isRunningThisNote && active?._id && pauseNoteTimerRef.current) {
        await pauseNoteTimerRef.current(active._id, { silent: true });
      }

      await api.delete(`/notes/${id}`);
      window.dispatchEvent(
        new CustomEvent("thinkboard:notes-updated", {
          detail: { action: "delete", id },
        })
      );
      toast.success("Tarea archivada");
      const { to, options } = closeTargetRef.current;
      navigate(to, options);
    } catch (error) {
      console.error("Error archiving the note:", error);
      toast.error("Error al archivar la tarea");
    }
  };

  const handleSaveNote = async (updatedFields = {}) => {
    const mergedNote = { ...note, ...updatedFields };
    if (!mergedNote.title?.trim()) {
      toast.error("El título es obligatorio");
      return;
    }

    setSaving(true);
    try {
      const res = await api.put(`/notes/${id}`, mergedNote);
      setNote(res.data);
      window.dispatchEvent(
        new CustomEvent("thinkboard:notes-updated", {
          detail: { action: "update", note: res.data },
        })
      );
      toast.success("Tarea guardada exitosamente");
    } catch (error) {
      console.error("Error saving the note:", error);
      toast.error("Error al guardar la tarea");
    } finally {
      setSaving(false);
    }
  };

  const handleEditTaskLink = () => {
    const currentLink = note.taskDriveLink || "";
    const newLink = window.prompt("Introduce el enlace de Google Drive para los archivos de esta tarea:", currentLink);
    if (newLink !== null) {
      const trimmedLink = newLink.trim();
      setNote({ ...note, taskDriveLink: trimmedLink });
      handleSaveNote({ taskDriveLink: trimmedLink });
    }
  };

  // Labels handlers
  const toggleLabel = (labelObj) => {
    const currentLabels = note.labels || [];
    const exists = currentLabels.some((l) => l.name.toLowerCase() === labelObj.name.toLowerCase());
    let nextLabels;
    if (exists) {
      nextLabels = currentLabels.filter((l) => l.name.toLowerCase() !== labelObj.name.toLowerCase());
    } else {
      nextLabels = [...currentLabels, { name: labelObj.name, color: labelObj.color }];
    }
    const updated = { ...note, labels: nextLabels };
    setNote(updated);
    handleSaveNote({ labels: nextLabels });
  };


  // Checklist handlers
  const handleAddChecklistItem = (e) => {
    e.preventDefault();
    if (!newChecklistTitle.trim()) return;

    const cleanAssignee =
      newChecklistAssignee && newChecklistAssignee !== "Sin asignar"
        ? newChecklistAssignee.trim()
        : "";

    const newItem = {
      id: Date.now().toString(),
      title: newChecklistTitle.trim(),
      completed: false,
      assignee: cleanAssignee,
    };

    const nextChecklist = [...(note.checklist || []), newItem];
    setNote({ ...note, checklist: nextChecklist });
    setNewChecklistTitle("");
    setNewChecklistAssignee("");
    handleSaveNote({ checklist: nextChecklist });
  };

  const handleAssignChecklistItem = (itemId, assigneeName) => {
    const cleanAssignee =
      assigneeName && assigneeName !== "Sin asignar" ? assigneeName.trim() : "";
    const nextChecklist = (note.checklist || []).map((item) =>
      item.id === itemId ? { ...item, assignee: cleanAssignee } : item
    );
    setNote({ ...note, checklist: nextChecklist });
    handleSaveNote({ checklist: nextChecklist });
  };

  const handleToggleChecklistItem = (itemId) => {
    const nextChecklist = (note.checklist || []).map((item) =>
      item.id === itemId ? { ...item, completed: !item.completed } : item
    );
    setNote({ ...note, checklist: nextChecklist });
    handleSaveNote({ checklist: nextChecklist });
  };

  const handleDeleteChecklistItem = async (itemId) => {
    const targetItem = (note.checklist || []).find((i) => i.id === itemId);
    const nextChecklist = (note.checklist || []).filter((item) => item.id !== itemId);
    setNote({ ...note, checklist: nextChecklist });
    handleSaveNote({ checklist: nextChecklist });

    // Sincronizar eliminación del pin en la base de datos si procede
    if (targetItem?.subtaskId) {
      try {
        await api.delete(`/subtasks/${targetItem.subtaskId}`);
      } catch (err) {
        console.warn("Could not delete associated subtask:", err);
      }
    }
  };

  const handleUpdateChecklistItem = async (itemId) => {
    if (!editingChecklistTitle.trim()) {
      setEditingChecklistId(null);
      return;
    }
    const targetItem = (note.checklist || []).find((i) => i.id === itemId);
    const nextChecklist = (note.checklist || []).map((item) =>
      item.id === itemId ? { ...item, title: editingChecklistTitle.trim() } : item
    );
    setNote({ ...note, checklist: nextChecklist });
    handleSaveNote({ checklist: nextChecklist });
    setEditingChecklistId(null);
    setEditingChecklistTitle("");

    // Sincronizar título en la subtarea visual asociada
    if (targetItem?.subtaskId) {
      try {
        await api.patch(`/subtasks/${targetItem.subtaskId}`, {
          title: editingChecklistTitle.trim(),
        });
      } catch (err) {
        console.warn("Could not update associated subtask:", err);
      }
    }
  };

  const handleOpenPinFromChecklist = async (item) => {
    if (!item.fileId) {
      const el = document.getElementById("visual-annotations-section");
      if (el) el.scrollIntoView({ behavior: "smooth" });
      return;
    }
    try {
      const res = await api.get(`/files/${item.fileId}`);
      setCanvasTarget({
        file: res.data,
        subtaskId: item.subtaskId,
        pageNumber: item.pageNumber || 1,
      });
    } catch (err) {
      console.error("Error loading file for pin:", err);
      toast.error("No se pudo cargar el archivo del marcador.");
    }
  };

  const handleOpenVideoNoteFromChecklist = async (videoNoteId) => {
    try {
      const res = await api.get(`/video-notes/${videoNoteId}`);
      setActiveVideoForPlayer(res.data);
    } catch (err) {
      console.error("Error loading video note for checklist:", err);
      const el = document.getElementById("video-notes-section");
      if (el) el.scrollIntoView({ behavior: "smooth" });
    }
  };

  const handleDeleteAllChecklist = () => {
    if (!window.confirm("¿Deseas eliminar toda la lista de comprobación?")) return;
    const nextChecklist = [];
    setNote({ ...note, checklist: nextChecklist });
    handleSaveNote({ checklist: nextChecklist });
  };

  if (loading) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
        <LoaderIcon className="animate-spin size-10 text-primary" />
      </div>
    );
  }

  if (!note) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 text-base-content bg-black/40 backdrop-blur-sm">
        <div className="bg-base-100 p-8 rounded-2xl shadow-2xl text-center space-y-4">
          <p className="text-base-content/60 font-semibold">Tarea no encontrada</p>
          <Link to="/" className="btn btn-primary btn-sm">
            Volver al tablero
          </Link>
        </div>
      </div>
    );
  }

  // Checklist calculations & participants summary
  const checklistItems = note.checklist || [];
  const completedCount = checklistItems.filter((i) => i.completed).length;
  const totalCount = checklistItems.length;
  const progressPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const participantMap = new Map();
  let unassignedChecklistCount = 0;
  let unassignedCompletedCount = 0;

  checklistItems.forEach((item) => {
    const rawAssignee = item.assignee && item.assignee !== "Sin asignar" ? item.assignee.trim() : "";
    if (!rawAssignee) {
      unassignedChecklistCount += 1;
      if (item.completed) unassignedCompletedCount += 1;
      return;
    }
    const key = rawAssignee.toLowerCase();
    if (!participantMap.has(key)) {
      const acc = accounts.find((a) => (a.name || "").trim().toLowerCase() === key);
      const isMe =
        Boolean(currentUser?.name) &&
        currentUser.name.trim().toLowerCase() === key;
      participantMap.set(key, {
        key,
        name: acc?.name || rawAssignee,
        shortName: (acc?.name || rawAssignee).split(/\s+/)[0],
        color: acc?.color || "#0284c7",
        completed: 0,
        total: 0,
        isMe,
      });
    }
    const entry = participantMap.get(key);
    entry.total += 1;
    if (item.completed) entry.completed += 1;
  });

  const checklistParticipants = Array.from(participantMap.values()).sort((a, b) => {
    if (a.isMe && !b.isMe) return -1;
    if (!a.isMe && b.isMe) return 1;
    return a.name.localeCompare(b.name);
  });

  const activeChecklistFilter =
    checklistAssigneeFilter === "__unassigned__"
      ? unassignedChecklistCount > 0
        ? "__unassigned__"
        : ""
      : checklistAssigneeFilter && participantMap.has(checklistAssigneeFilter)
      ? checklistAssigneeFilter
      : "";

  const displayedChecklist = checklistItems.filter((item) => {
    if (hideChecked && item.completed) return false;
    if (!activeChecklistFilter) return true;
    const rawAssignee =
      item.assignee && item.assignee !== "Sin asignar"
        ? item.assignee.trim().toLowerCase()
        : "";
    if (activeChecklistFilter === "__unassigned__") return !rawAssignee;
    return rawAssignee === activeChecklistFilter;
  });

  const currentStatus = note.status || "Pendiente";

  return (
    <div
      className={`fixed inset-0 z-50 flex items-start justify-center ${
        activeVideoForPlayer || isVideoRecorderOpen || canvasTarget
          ? "overflow-hidden"
          : "overflow-y-auto"
      } p-4 sm:p-6 bg-black/40 backdrop-blur-sm text-base-content`}
      onMouseDown={handleBackdropMouseDown}
      onClick={handleBackdropClick}
    >
      {/* Card Detail Modal Window Container */}
      <div className="w-full max-w-5xl bg-base-100 border border-outline-subtle rounded-xl shadow-2xl overflow-hidden mt-2 mb-4 flex-shrink-0" onClick={e => e.stopPropagation()}>
        {/* Header Bar */}
        <div className="flex items-start justify-between px-3.5 py-2.5 border-b border-outline-subtle bg-surface-low/60 gap-2">

          {/* Main Group: Status, Priority, ID, and other tools (wraps internally) */}
          <div className="flex flex-1 items-center gap-2 flex-wrap text-on-surface-variant">
            {/* Status Dropdown Pill */}
            <div className={`dropdown popover-container ${activePopover === 'status' ? 'dropdown-open' : ''}`}>
              {(() => {
                const stObj = statuses.find((s) => s.name === currentStatus);
                const pill = getStatusPill(currentStatus, stObj?.color, isDark);
                return (
                  <div
                    onClick={() => setActivePopover(activePopover === 'status' ? null : 'status')}
                    className="h-8 inline-flex items-center font-semibold text-xs gap-1.5 rounded-full border cursor-pointer px-3 flex-nowrap whitespace-nowrap hover:brightness-95 transition-all duration-120"
                    style={pill.style}
                  >
                    <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: pill.dotColor }} />
                    <span>{currentStatus}</span>
                    <ChevronDownIcon className="size-3.5 opacity-75 flex-shrink-0" />
                  </div>
                );
              })()}
              <ul
                tabIndex={0}
                className="dropdown-content menu p-2 shadow-xl bg-base-100 rounded-lg w-48 max-h-64 overflow-y-auto flex-nowrap border border-outline-subtle z-50 mt-1"
              >
                {statuses.map((st) => (
                  <li key={st._id}>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        setNote({ ...note, status: st.name });
                        handleSaveNote({ status: st.name });
                        setActivePopover(null);
                      }}
                      className={`text-sm py-2 rounded-md font-medium flex items-center justify-between ${currentStatus === st.name ? "bg-primary-tint text-on-primary-tint font-bold" : "text-base-content"
                        }`}
                    >
                      <span className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: st.color || "#747686" }}
                        />
                        {st.name}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Priority Dropdown Pill */}
            <div className={`dropdown popover-container ${activePopover === 'priority' ? 'dropdown-open' : ''}`}>
              {(() => {
                const currentPriority = (priorities || []).find(p => p.name === note.priority);
                const pill = getPriorityPill(note.priority || "Media", currentPriority?.color, isDark);
                return (
                  <div
                    onClick={() => setActivePopover(activePopover === 'priority' ? null : 'priority')}
                    className="h-8 inline-flex items-center font-semibold text-xs gap-1.5 rounded-full border cursor-pointer px-3 flex-nowrap whitespace-nowrap hover:brightness-95 transition-all duration-120"
                    style={pill.style}
                  >
                    <ZapIcon className="size-3.5 flex-shrink-0" style={{ color: pill.dotColor }} />
                    <span>{note.priority || "Media"}</span>
                    <ChevronDownIcon className="size-3.5 opacity-75 flex-shrink-0" />
                  </div>
                );
              })()}
              <ul
                tabIndex={0}
                className="dropdown-content menu p-2 shadow-xl bg-base-100 rounded-lg w-48 max-h-64 overflow-y-auto flex-nowrap border border-outline-subtle z-50 mt-1"
              >
                {(priorities || []).map((p) => (
                  <li key={p._id}>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        setNote({ ...note, priority: p.name });
                        handleSaveNote({ priority: p.name });
                        setActivePopover(null);
                      }}
                      className={`text-sm py-2 rounded-md font-medium flex items-center justify-between ${note.priority === p.name ? "bg-primary-tint text-on-primary-tint font-bold" : "text-base-content"
                        }`}
                    >
                      <span className="flex items-center gap-2">
                        <ZapIcon className="size-4" style={{ color: p.color }} />
                        {p.name}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Value Dropdown Pill */}
            <div className={`dropdown popover-container ${activePopover === 'value' ? 'dropdown-open' : ''}`}>
              {(() => {
                const currentValue = (values || []).find(v => v.name === (note.value || "Medio"));
                const pill = getValuePill(note.value || "Medio", currentValue?.color, isDark);
                return (
                  <div
                    onClick={() => setActivePopover(activePopover === 'value' ? null : 'value')}
                    className="h-8 inline-flex items-center font-semibold text-xs gap-1.5 rounded-full border cursor-pointer px-3 flex-nowrap whitespace-nowrap hover:brightness-95 transition-all duration-120"
                    style={pill.style}
                    title="Valor que agrega al proyecto"
                  >
                    <TrendingUpIcon className="size-3.5 flex-shrink-0" style={{ color: pill.dotColor }} />
                    <span>{note.value || "Medio"}</span>
                    <ChevronDownIcon className="size-3.5 opacity-75 flex-shrink-0" />
                  </div>
                );
              })()}
              <ul
                tabIndex={0}
                className="dropdown-content menu p-2 shadow-xl bg-base-100 rounded-lg w-48 max-h-64 overflow-y-auto flex-nowrap border border-outline-subtle z-50 mt-1"
              >
                {(values || []).map((v) => (
                  <li key={v._id}>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        setNote({ ...note, value: v.name });
                        handleSaveNote({ value: v.name });
                        setActivePopover(null);
                      }}
                      className={`text-sm py-2 rounded-md font-medium flex items-center justify-between ${
                        (note.value || "Medio") === v.name ? "bg-primary-tint text-on-primary-tint font-bold" : "text-base-content"
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <TrendingUpIcon className="size-4" style={{ color: v.color }} />
                        {v.name}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Project Dropdown Pill */}
            <div className={`dropdown popover-container ${activePopover === 'project' ? 'dropdown-open' : ''}`}>
              {(() => {
                const currentProject = (projects || []).find(p => p._id === note.project);
                const pill = getPillStyle(currentProject?.color, isDark);
                return (
                  <div
                    onClick={() => setActivePopover(activePopover === 'project' ? null : 'project')}
                    className="h-8 inline-flex items-center font-semibold text-xs gap-1.5 rounded-full border cursor-pointer px-3 flex-nowrap whitespace-nowrap hover:brightness-95 transition-all duration-120"
                    style={pill.style}
                  >
                    <FolderKeyIcon className="size-3.5 flex-shrink-0" style={{ color: pill.dotColor }} />
                    <span>{currentProject?.name || "Sin proyecto"}</span>
                    <ChevronDownIcon className="size-3.5 opacity-75 flex-shrink-0" />
                  </div>
                );
              })()}
              <ul
                tabIndex={0}
                className="dropdown-content menu p-2 shadow-xl bg-base-100 rounded-lg w-60 max-h-64 overflow-y-auto flex-nowrap border border-outline-subtle z-50 mt-1"
              >
                <li>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      setNote({ ...note, project: "" });
                      handleSaveNote({ project: "" });
                      setActivePopover(null);
                    }}
                    className={`text-sm py-2 rounded-md font-medium flex items-center gap-2 ${!note.project ? "bg-primary-tint text-on-primary-tint font-bold" : "text-base-content"
                      }`}
                  >
                    <FolderKeyIcon className="size-4 text-outline-strong flex-shrink-0" />
                    Sin proyecto
                  </button>
                </li>
                {(projects || []).map((p) => (
                  <li key={p._id}>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        setNote({ ...note, project: p._id });
                        handleSaveNote({ project: p._id });
                        setActivePopover(null);
                      }}
                      className={`text-sm py-2 rounded-md font-medium flex items-center justify-between ${note.project === p._id ? "bg-primary-tint text-on-primary-tint font-bold" : "text-base-content"
                        }`}
                    >
                      <span className="flex items-center gap-2 text-left">
                        <FolderKeyIcon className="size-4 flex-shrink-0" style={{ color: p.color }} />
                        <span>{p.name}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>



            <div className="flex items-center gap-1.5 flex-wrap">
              {note.projectKeyId ? (
                <>
                  <span
                    className="inline-flex items-center rounded-full bg-primary-tint text-on-primary-tint border border-primary/25 tb-tabular font-semibold text-xs px-2.5 py-0.5 whitespace-nowrap"
                    title="ID de Tarea en el Proyecto"
                  >
                    {note.projectKeyId}
                  </span>
                  {note.globalKeyId && (
                    <span
                      className="inline-flex items-center rounded-full bg-surface-mid text-on-surface-variant border border-outline-subtle tb-tabular text-[11px] font-medium px-2 py-0.5 whitespace-nowrap"
                      title="ID Global de Tarea en el Tablero"
                    >
                      Global: {note.globalKeyId}
                    </span>
                  )}
                </>
              ) : (
                (note.globalKeyId || note.keyId) && (
                  <span
                    className="inline-flex items-center rounded-full bg-primary-tint text-on-primary-tint border border-primary/25 tb-tabular font-semibold text-xs px-2.5 py-0.5 whitespace-nowrap"
                    title="ID Global de Tarea"
                  >
                    {note.globalKeyId || note.keyId}
                  </span>
                )
              )}
            </div>

            {/* Other header tools */}
            <div className="flex items-center gap-0.5 mr-1 sm:mr-2 bg-base-200/50 p-0.5 rounded-lg border border-base-content/10">
              {note.taskDriveLink ? (
                <>
                  <a
                    href={note.taskDriveLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-xs sm:btn-sm btn-ghost gap-1 sm:gap-2 text-primary px-1.5 sm:px-3"
                    title="Carpeta de archivos de esta tarea"
                  >
                    <FolderIcon className="size-4" />
                    <span className="hidden sm:inline">Archivos Tarea</span>
                  </a>
                  <button
                    type="button"
                    onClick={handleEditTaskLink}
                    className="btn btn-xs sm:btn-sm btn-ghost btn-square text-base-content/60 hover:text-primary"
                    title="Editar enlace de la carpeta"
                  >
                    <Edit3Icon className="size-3.5" />
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={handleEditTaskLink}
                  className="btn btn-xs sm:btn-sm btn-ghost gap-1 sm:gap-2 text-base-content/60 hover:text-primary px-1.5 sm:px-3"
                  title="Añadir carpeta de Google Drive"
                >
                  <FolderIcon className="size-4" />
                  <span className="hidden sm:inline">+ Drive Tarea</span>
                </button>
              )}
            </div>

            {boardConfig?.driveFolderLink && (
              <a
                href={boardConfig.driveFolderLink}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-sm btn-outline btn-primary gap-2 mr-2"
                title="Carpeta del proyecto en Drive"
              >
                <FolderIcon className="size-4" />
                <span className="hidden sm:inline">Carpeta del Proyecto</span>
              </a>
            )}

            <ThemeToggle />

            <button
              type="button"
              className="p-1.5 hover:bg-base-200 rounded-lg transition-colors"
              title="Imagen de portada"
            >
              <ImageIcon className="size-5" />
            </button>
          </div>

          {/* Right Group: More and Close (always top right) */}
          <div className="flex items-center gap-1 text-base-content/60">
            <button
              type="button"
              className="p-1.5 hover:bg-base-200 rounded-lg transition-colors"
              title="Opciones"
            >
              <MoreHorizontalIcon className="size-5" />
            </button>
            <button
              type="button"
              onClick={handleCloseModal}
              className="p-1.5 hover:bg-base-200 rounded-lg transition-colors text-base-content/60 hover:text-base-content cursor-pointer"
              title="Cerrar vista"
            >
              <XIcon className="size-5" />
            </button>
          </div>
        </div>

        {/* Main Content Layout: 2 Columns */}
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Left Column (Main Card Content) */}
          <div className="lg:col-span-8 p-3 sm:p-5 space-y-4 border-b lg:border-b-0 lg:border-r border-base-content/10">
            {/* Title Section */}
            <div className="space-y-1.5">
              <div className="flex items-start gap-2.5">
                <CheckCircle2Icon className="size-6 text-base-content/50 mt-1 flex-shrink-0" />
                <textarea
                  ref={titleTextareaRef}
                  className="w-full bg-transparent text-xl sm:text-2xl font-semibold tracking-normal text-base-content/95 font-sans border-0 border-b border-transparent focus:border-primary focus:outline-none transition-colors py-0.5 resize-none overflow-hidden leading-snug"
                  value={note.title}
                  rows={1}
                  onChange={(e) => {
                    setNote({ ...note, title: e.target.value });
                  }}
                  onBlur={() => handleSaveNote({ title: note.title })}
                  placeholder="Título de la tarjeta"
                />
              </div>

              {/* Quick Action Buttons Row */}
              <div className="flex items-center gap-1.5 flex-wrap text-sm pt-0">
                <div className="relative popover-container">
                  <button
                    type="button"
                    onClick={() => setActivePopover(activePopover === 'labels' ? null : 'labels')}
                    className="btn btn-xs sm:btn-sm bg-base-200 hover:bg-base-300 border border-base-content/10 text-base-content gap-1.5 rounded-lg"
                  >
                    <PlusIcon className="size-4" />
                    <span>Etiqueta</span>
                  </button>

                  {activePopover === 'labels' && (
                    <div className="absolute left-0 top-full mt-2 w-64 bg-base-100 border border-base-content/10 rounded-xl shadow-2xl p-4 z-50 space-y-3 text-sm">
                      <div className="flex items-center justify-between pb-2 border-b border-base-content/10">
                        <span className="font-bold text-base-content">Etiquetas</span>
                        <button
                          type="button"
                          onClick={() => setActivePopover(null)}
                          className="text-base-content/60 hover:text-base-content"
                        >
                          <XIcon className="size-4" />
                        </button>
                      </div>

                      <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1 pb-2">
                        {boardLabels.map((defLabel) => {
                          const isSelected = (note.labels || []).some(
                            (l) => l.name.toLowerCase() === defLabel.name.toLowerCase()
                          );
                          return (
                            <button
                              key={defLabel._id || defLabel.name}
                              type="button"
                              onClick={() => toggleLabel(defLabel)}
                              className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-bold text-white transition-opacity hover:opacity-90"
                              style={{ backgroundColor: defLabel.color }}
                            >
                              <span>{defLabel.name}</span>
                              {isSelected && <CheckCircle2Icon className="size-4" />}
                            </button>
                          );
                        })}
                        {boardLabels.length === 0 && (
                          <div className="text-center text-xs text-base-content/50 py-2">
                            No hay etiquetas. Configúralas en los ajustes del tablero.
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <DatesPopover
                  startDate={note.startDate}
                  dueDate={note.dueDate}
                  isOpen={activePopover === 'dates'}
                  onToggle={() => setActivePopover(activePopover === 'dates' ? null : 'dates')}
                  onClose={() => setActivePopover((prev) => (prev === 'dates' ? null : prev))}
                  onSave={(dates) => {
                    setNote({ ...note, ...dates });
                    handleSaveNote(dates);
                  }}
                />

                <button
                  type="button"
                  className={`btn btn-xs sm:btn-sm gap-1.5 rounded-lg transition-colors ${
                    totalCount > 0
                      ? completedCount === totalCount
                        ? "bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/50 text-base-content"
                        : "bg-orange-500/15 hover:bg-orange-500/25 border border-orange-500/50 text-base-content"
                      : "bg-base-200 hover:bg-base-300 border border-base-content/10 text-base-content"
                  }`}
                  onClick={() => {
                    const el = document.getElementById("add-checklist-input");
                    if (el) {
                      el.scrollIntoView({ behavior: "smooth", block: "center" });
                      el.focus();
                    }
                  }}
                  title={
                    totalCount > 0
                      ? completedCount === totalCount
                        ? `Checklist completado (${completedCount}/${totalCount})`
                        : `${completedCount} de ${totalCount} completados (${totalCount - completedCount} pendientes)`
                      : "Agregar elementos al checklist"
                  }
                >
                  <CheckSquareIcon
                    className={`size-4 ${
                      totalCount > 0
                        ? completedCount === totalCount
                          ? "text-emerald-500"
                          : "text-orange-500"
                        : ""
                    }`}
                  />
                  <span>Checklist</span>
                  {totalCount > 0 && (
                    <span
                      className={`px-1.5 py-0.5 rounded-md text-[11px] font-mono font-semibold leading-none text-white shadow-2xs ${
                        completedCount === totalCount ? "bg-emerald-500" : "bg-orange-500"
                      }`}
                    >
                      {completedCount}/{totalCount}
                    </span>
                  )}
                </button>

                {/* Assign member dropdown button */}
                <UserSelect
                  variant="button"
                  users={accounts}
                  value={note.user}
                  isOpen={activePopover === 'members'}
                  onToggle={() => setActivePopover(activePopover === 'members' ? null : 'members')}
                  onClose={() => setActivePopover((prev) => (prev === 'members' ? null : prev))}
                  onChange={(userName) => {
                    setNote({ ...note, user: userName });
                    handleSaveNote({ user: userName });
                    setActivePopover(null);
                  }}
                />

                {(isFileUploadsEnabled || visualFilesCount > 0) && (
                  <button
                    type="button"
                    className="btn btn-xs sm:btn-sm bg-base-200 hover:bg-base-300 border border-base-content/10 text-base-content gap-1.5 rounded-lg"
                    onClick={() => {
                      const el = document.getElementById("visual-annotations-section");
                      if (el) el.scrollIntoView({ behavior: "smooth" });
                    }}
                    title="Ver y subir archivos de anotaciones visuales"
                  >
                    <PaperclipIcon className="size-4" />
                    <span>Adjuntos {visualFilesCount > 0 ? `(${visualFilesCount})` : ""}</span>
                  </button>
                )}

                {isVideoNotesEnabled && (
                  <button
                    type="button"
                    className="btn btn-xs sm:btn-sm bg-base-200 hover:bg-base-300 border border-base-content/10 text-base-content gap-1.5 rounded-lg"
                    onClick={() => setIsVideoRecorderOpen(true)}
                    title="Grabar pantalla y audio para crear una Video Nota"
                  >
                    <VideoIcon className="size-4 text-error" />
                    <span>Video Nota {videoNotesCount > 0 ? `(${videoNotesCount})` : ""}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Labels (Etiquetas) Section */}
            {(note.labels || []).length > 0 && (
              <div className="flex items-center gap-2.5 flex-wrap py-0">
                <span className="text-xs font-bold uppercase tracking-wider text-base-content/50 flex-shrink-0">Etiquetas:</span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {(note.labels || []).map((lbl, idx) => (
                    <div
                      key={idx}
                      className="group relative flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white shadow-sm transition-transform hover:scale-105"
                      style={{ backgroundColor: lbl.color || "#10B981" }}
                    >
                      <span>{lbl.name}</span>
                      <button
                        type="button"
                        onClick={() => toggleLabel(lbl)}
                        className="opacity-70 hover:opacity-100 hover:bg-black/20 rounded p-0.5"
                        title="Quitar etiqueta"
                      >
                        <XIcon className="size-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Dates Display Section */}
            {(note.startDate || note.dueDate) && (
              <div className="flex items-center flex-wrap gap-3 sm:gap-4 py-2 text-sm">
                {note.startDate && (
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-base-content/50 block mb-1">Inicio:</span>
                    <button
                      type="button"
                      onClick={() => setActivePopover((prev) => (prev === "dates" ? null : "dates"))}
                      className="popover-container badge badge-lg border border-base-content/10 bg-base-200 gap-1.5 font-medium tb-tabular cursor-pointer hover:border-primary/50 hover:brightness-95 transition-all duration-120"
                      title="Editar fecha de inicio"
                      aria-label="Editar fecha de inicio"
                    >
                      <CalendarIcon className="size-3.5 opacity-70" />
                      {new Date(note.startDate).toLocaleString("es-ES", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                    </button>
                  </div>
                )}
                {note.dueDate && (
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-base-content/50 block mb-1">Vencimiento:</span>
                    <button
                      type="button"
                      onClick={() => setActivePopover((prev) => (prev === "dates" ? null : "dates"))}
                      className={`popover-container badge badge-lg border gap-1.5 font-medium tb-tabular cursor-pointer hover:border-primary/50 hover:brightness-95 transition-all duration-120 ${note.completedAt ? "bg-success/20 text-success border-success/30" :
                        new Date(note.dueDate) < new Date() ? "bg-error/20 text-error border-error/30" : "bg-base-200 border-base-content/10"
                        }`}
                      title="Editar fecha de vencimiento"
                      aria-label="Editar fecha de vencimiento"
                    >
                      <CalendarIcon className="size-3.5 opacity-70" />
                      {new Date(note.dueDate).toLocaleString("es-ES", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                      {note.completedAt && <CheckIcon className="size-3.5" />}
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Time Tracking Section */}
            <div className="bg-base-200/40 p-3 sm:p-3.5 rounded-xl border border-base-content/10 flex flex-col sm:flex-row sm:items-end gap-3">
              <div className="shrink-0">
                <span className="text-xs font-bold uppercase tracking-wider text-base-content/50 block mb-1.5">Tiempo Estimado:</span>
                <div className={`dropdown popover-container ${activePopover === 'size' ? 'dropdown-open' : ''}`}>
                  <div
                    onClick={() => setActivePopover(activePopover === 'size' ? null : 'size')}
                    className="btn bg-base-100 hover:bg-base-200 border border-base-content/10 text-base-content font-medium gap-1.5 rounded-xl cursor-pointer px-3 h-[46px] min-h-0 shadow-xs flex-nowrap whitespace-nowrap"
                  >
                    {(() => {
                      const currentSizeId = typeof note.size === "object" ? note.size?._id : note.size;
                      const currentSize = (taskSizes || []).find(s => s._id === currentSizeId);
                      return (
                        <>
                          <ClockIcon className="size-4 flex-shrink-0" style={{ color: currentSize?.color || "#6B7280" }} />
                          <span>{currentSize ? `${currentSize.value}h (${currentSize.name})` : "Asignar talla"}</span>
                        </>
                      );
                    })()}
                    <ChevronDownIcon className="size-4 text-base-content/60 flex-shrink-0 ml-1" />
                  </div>
                  <ul
                    tabIndex={0}
                    className="dropdown-content menu p-2 shadow-xl bg-base-100 rounded-xl w-52 max-h-64 overflow-y-auto flex-nowrap border border-base-content/10 z-50 mt-1"
                  >
                    <li>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.currentTarget.blur();
                          setNote({ ...note, size: null });
                          handleSaveNote({ size: "" });
                          setActivePopover(null);
                        }}
                        className={`text-sm py-2 rounded-lg font-medium flex items-center gap-2 ${!note.size ? "bg-primary/20 text-primary font-bold" : "text-base-content"
                          }`}
                      >
                        <ClockIcon className="size-4 text-base-content/60" />
                        Sin talla
                      </button>
                    </li>
                    {(taskSizes || []).map((s) => {
                      const isSelected = (typeof note.size === "object" ? note.size?._id : note.size) === s._id;
                      return (
                        <li key={s._id}>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.currentTarget.blur();
                              setNote({ ...note, size: s });
                              handleSaveNote({ size: s._id });
                              setActivePopover(null);
                            }}
                            className={`text-sm py-2 rounded-lg font-medium flex items-center justify-between ${isSelected ? "bg-primary/20 text-primary font-bold" : "text-base-content"
                              }`}
                          >
                            <span className="flex items-center gap-2">
                              <ClockIcon className="size-4" style={{ color: s.color }} />
                              {s.name} ({s.value}h)
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>

              {/* Seguimiento de Tiempo en la misma fila */}
              <div className="flex-1 min-w-0 pt-2.5 border-t sm:pt-0 sm:border-t-0 sm:pl-3.5 sm:border-l border-base-content/10">
                <span className="text-xs font-bold uppercase tracking-wider text-base-content/50 block mb-1.5">Seguimiento de Tiempo:</span>
                <NoteTimerWidget
                  noteId={note._id}
                  noteTitle={note.title}
                  onTimeUpdated={fetchNote}
                />
              </div>
            </div>

            {/* Description Section */}
            <div className="space-y-2 pt-0.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Edit3Icon className="size-5 text-base-content/60" />
                  <h3 className="font-bold text-base text-base-content">Descripción</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsEditingDescription(!isEditingDescription)}
                  className="btn btn-xs bg-base-200 hover:bg-base-300 border border-base-content/10 text-base-content rounded-lg px-3"
                >
                  {isEditingDescription ? "Vista previa" : "Editar"}
                </button>
              </div>

              <div className="bg-base-200/50 rounded-xl p-4 border border-base-content/10 max-h-[400px] overflow-y-auto">
                {isEditingDescription ? (
                  <div className="space-y-3">
                    <MarkdownEditor
                      value={note.content}
                      onChange={(val) => setNote({ ...note, content: val })}
                      placeholder="Añade una descripción más detallada..."
                      users={accountsList}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setIsEditingDescription(false);
                        handleSaveNote({ content: note.content });
                      }}
                      className="btn btn-sm btn-primary px-5 rounded-lg"
                    >
                      Guardar descripción
                    </button>
                  </div>
                ) : (
                  <MarkdownRenderer content={note.content} className="text-base-content/80" />
                )}
              </div>
            </div>

            {/* Checklist Section */}
            <div className="space-y-2.5 pt-0.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CheckSquareIcon className="size-5 text-base-content/60" />
                  <h3 className="font-bold text-base text-base-content">Checklist</h3>
                </div>
                <div className="flex items-center gap-2 text-xs flex-wrap justify-end">
                  {displayedChecklist.length > 4 && (
                    <button
                      type="button"
                      onClick={() => setExpandChecklist(!expandChecklist)}
                      className="btn btn-xs bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 rounded-lg px-2.5 font-medium"
                    >
                      {expandChecklist ? "Contraer lista" : `Ver todas (${displayedChecklist.length})`}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setHideChecked(!hideChecked)}
                    className="btn btn-xs bg-base-200 hover:bg-base-300 border border-base-content/10 text-base-content rounded-lg px-2.5"
                  >
                    {hideChecked ? "Mostrar completados" : "Ocultar completados"}
                  </button>
                  {totalCount > 0 && (
                    <button
                      type="button"
                      onClick={handleDeleteAllChecklist}
                      className="btn btn-xs bg-error/20 hover:bg-error/30 text-error border border-error/30 rounded-lg px-2.5"
                    >
                      Eliminar
                    </button>
                  )}
                </div>
              </div>

              {/* Progress Bar */}
              <div className="flex items-center gap-3">
                <span className="text-xs font-mono font-bold text-base-content/60 w-8">{progressPercent}%</span>
                <div className="w-full bg-base-300 rounded-full h-2.5 overflow-hidden">
                  <div
                    className="bg-primary h-2.5 transition-all duration-300 rounded-full"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>

              {/* Participants Filter Bar (only visible when at least one item has an assignee) */}
              {checklistParticipants.length > 0 && (
                <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-base-content/50 mr-0.5">
                    Responsables:
                  </span>
                  <button
                    type="button"
                    onClick={() => setChecklistAssigneeFilter("")}
                    className={`px-2 py-0.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                      !activeChecklistFilter
                        ? "bg-primary text-primary-content border-primary shadow-2xs"
                        : "bg-base-200 hover:bg-base-300 border-base-content/10 text-base-content/75"
                    }`}
                  >
                    Todos ({completedCount}/{totalCount})
                  </button>

                  {checklistParticipants.map((p) => {
                    const isActive = activeChecklistFilter === p.key;
                    const allDone = p.completed === p.total;
                    return (
                      <button
                        key={p.key}
                        type="button"
                        onClick={() =>
                          setChecklistAssigneeFilter(isActive ? "" : p.key)
                        }
                        className={`inline-flex items-center gap-1.5 pl-1 pr-2 py-0.5 rounded-full text-xs font-medium border transition-all cursor-pointer ${
                          isActive
                            ? "bg-primary text-primary-content border-primary shadow-2xs"
                            : p.isMe && !allDone
                            ? "bg-orange-500/15 hover:bg-orange-500/25 border-orange-500/40 text-base-content"
                            : "bg-base-200 hover:bg-base-300 border-base-content/10 text-base-content/85"
                        }`}
                        title={`Filtrar checklist de ${p.name} (${p.completed}/${p.total} completados)`}
                      >
                        <span
                          className="w-4 h-4 rounded-full flex items-center justify-center text-[8px] font-bold text-white shrink-0"
                          style={{ backgroundColor: p.color }}
                        >
                          {getInitials(p.name)}
                        </span>
                        <span className="truncate max-w-[90px]">
                          {p.isMe ? "Tú" : p.shortName}
                        </span>
                        <span
                          className={`font-mono text-[10px] ${
                            isActive
                              ? "text-primary-content/90"
                              : allDone
                              ? "text-emerald-500 font-semibold"
                              : "opacity-70"
                          }`}
                        >
                          {p.completed}/{p.total}
                        </span>
                      </button>
                    );
                  })}

                  {unassignedChecklistCount > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setChecklistAssigneeFilter(
                          activeChecklistFilter === "__unassigned__"
                            ? ""
                            : "__unassigned__"
                        )
                      }
                      className={`px-2 py-0.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                        activeChecklistFilter === "__unassigned__"
                          ? "bg-primary text-primary-content border-primary shadow-2xs"
                          : "bg-base-200 hover:bg-base-300 border-base-content/10 text-base-content/65"
                      }`}
                    >
                      Sin asignar ({unassignedCompletedCount}/{unassignedChecklistCount})
                    </button>
                  )}
                </div>
              )}

              {/* Checklist Items List Container */}
              <div className="space-y-3">
                <div className={`space-y-2 ${expandChecklist ? "" : "max-h-[240px] overflow-y-auto pr-1"}`}>
                  {displayedChecklist.map((item) => {
                    const isAssignedToMe =
                      Boolean(currentUser?.name) &&
                      Boolean(item.assignee) &&
                      item.assignee.trim().toLowerCase() ===
                        currentUser.name.trim().toLowerCase();

                    return (
                      <div
                        key={item.id}
                        className={`flex items-center justify-between gap-2 p-2.5 rounded-lg border transition-colors group ${
                          isAssignedToMe && !item.completed
                            ? "bg-orange-500/10 hover:bg-orange-500/15 border-orange-500/30"
                            : "bg-base-200 hover:bg-base-300/80 border-base-content/5"
                        }`}
                      >
                        {editingChecklistId === item.id ? (
                          <div className="flex items-center gap-2 flex-1 w-full">
                            <input
                              type="text"
                              className="flex-1 bg-base-100 border border-base-content/20 text-sm text-base-content rounded px-2.5 py-1 focus:border-primary focus:outline-none"
                              value={editingChecklistTitle}
                              onChange={(e) => setEditingChecklistTitle(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  handleUpdateChecklistItem(item.id);
                                } else if (e.key === "Escape") {
                                  setEditingChecklistId(null);
                                }
                              }}
                              autoFocus
                            />
                            <button
                              type="button"
                              onClick={() => handleUpdateChecklistItem(item.id)}
                              className="text-success hover:text-success/80 transition-colors p-1"
                              title="Guardar cambios"
                            >
                              <CheckIcon className="size-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingChecklistId(null)}
                              className="text-base-content/40 hover:text-base-content transition-colors p-1"
                              title="Cancelar"
                            >
                              <XIcon className="size-4" />
                            </button>
                          </div>
                        ) : (
                          <>
                            <label className="flex items-center gap-2.5 cursor-pointer flex-1 min-w-0">
                              <input
                                type="checkbox"
                                checked={item.completed}
                                onChange={() => handleToggleChecklistItem(item.id)}
                                className="checkbox checkbox-sm checkbox-primary rounded border-base-content/30 shrink-0"
                              />
                              <span
                                onDoubleClick={(e) => {
                                  e.preventDefault();
                                  setEditingChecklistId(item.id);
                                  setEditingChecklistTitle(item.title);
                                }}
                                className={`text-sm break-words ${
                                  item.completed
                                    ? "line-through text-base-content/40"
                                    : "text-base-content"
                                }`}
                              >
                                {item.title}
                              </span>

                              {/* Badge con enlace directo al pin en el visor de anotaciones */}
                              {item.subtaskId && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    handleOpenPinFromChecklist(item);
                                  }}
                                  className="badge badge-xs bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 gap-1 py-1 px-1.5 ml-1 transition-all cursor-pointer font-medium shrink-0"
                                  title="Abrir archivo y enfocar marcador"
                                >
                                  <MapPinIcon className="size-2.5" />
                                  <span>Pin {item.pageNumber > 1 ? `(Pág. ${item.pageNumber})` : ""}</span>
                                </button>
                              )}

                              {/* Badge con enlace directo para reproducir la video nota */}
                              {item.videoNoteId && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    handleOpenVideoNoteFromChecklist(item.videoNoteId);
                                  }}
                                  className="badge badge-xs bg-error/15 hover:bg-error/25 text-error border border-error/30 gap-1 py-1 px-1.5 ml-1 transition-all cursor-pointer font-medium shrink-0"
                                  title="Reproducir Video Nota"
                                >
                                  <VideoIcon className="size-2.5" />
                                  <span>Video Nota</span>
                                </button>
                              )}
                            </label>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <ChecklistAssigneePicker
                                users={accounts}
                                value={item.assignee || ""}
                                currentUserName={currentUser?.name || ""}
                                onChange={(newAssignee) =>
                                  handleAssignChecklistItem(item.id, newAssignee)
                                }
                              />

                              <div className="flex items-center gap-0.5 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingChecklistId(item.id);
                                    setEditingChecklistTitle(item.title);
                                  }}
                                  className="text-base-content/40 hover:text-primary transition-colors p-1"
                                  title="Editar elemento"
                                >
                                  <PencilIcon className="size-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteChecklistItem(item.id)}
                                  className="text-base-content/40 hover:text-error transition-colors p-1"
                                  title="Eliminar elemento"
                                >
                                  <Trash2Icon className="size-4" />
                                </button>
                              </div>
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>

                {displayedChecklist.length > 4 && (
                  <div className="flex justify-center pt-1">
                    <button
                      type="button"
                      onClick={() => setExpandChecklist(!expandChecklist)}
                      className="text-xs text-primary hover:underline font-semibold flex items-center gap-1 py-1 px-3 rounded-lg hover:bg-base-200 transition-colors"
                    >
                      {expandChecklist ? "▲ Contraer lista de tareas" : `▼ Ver las ${displayedChecklist.length} tareas en lista completa`}
                    </button>
                  </div>
                )}

                {/* Add Item Form */}
                <form onSubmit={handleAddChecklistItem} className="pt-1 flex items-center gap-2 flex-wrap sm:flex-nowrap">
                  <input
                    id="add-checklist-input"
                    type="text"
                    className="flex-1 min-w-[180px] bg-base-200 border border-base-content/10 text-sm text-base-content rounded-lg px-3 py-2 focus:border-primary focus:outline-none placeholder:text-base-content/40"
                    placeholder="Escribe un nuevo elemento..."
                    value={newChecklistTitle}
                    onChange={(e) => setNewChecklistTitle(e.target.value)}
                  />
                  <ChecklistAssigneePicker
                    variant="input"
                    users={accounts}
                    value={newChecklistAssignee}
                    currentUserName={currentUser?.name || ""}
                    onChange={setNewChecklistAssignee}
                  />
                  <button
                    type="submit"
                    disabled={!newChecklistTitle.trim()}
                    className="btn btn-sm btn-primary rounded-lg gap-1"
                  >
                    <PlusIcon className="size-4" />
                    <span>Agregar</span>
                  </button>
                </form>
              </div>
            </div>

            {/* Visual Annotations & Attached Files Section */}
            <VisualAnnotationsSection
              taskId={note._id}
              accounts={accounts}
              onSubtasksCountChange={handleSubtasksCountChange}
              onNoteRefresh={fetchNote}
              enableFileUploads={isFileUploadsEnabled}
              enableVideoNotes={isVideoNotesEnabled}
            />

            {/* Video Notes (Screen & Audio Recording) Section */}
            <VideoNotesSection
              taskId={note._id}
              onVideoNotesCountChange={handleVideoNotesCountChange}
              onNoteRefresh={fetchNote}
              isRecorderOpen={isVideoRecorderOpen}
              setIsRecorderOpen={setIsVideoRecorderOpen}
              activeVideoForPlayer={activeVideoForPlayer}
              setActiveVideoForPlayer={setActiveVideoForPlayer}
              enableVideoNotes={isVideoNotesEnabled}
            />

            {/* Bottom Actions: Save & Delete */}
            <div className="flex items-center justify-between pt-6 border-t border-base-content/10">
              <button
                type="button"
                onClick={handleDeleteNote}
                className="btn btn-error btn-outline btn-sm gap-1.5 rounded-lg"
              >
                <ArchiveIcon className="size-4" />
                <span>Archivar Tarea</span>
              </button>

              <button
                type="button"
                onClick={() => handleSaveNote()}
                disabled={saving}
                className="btn btn-primary px-6 rounded-lg gap-2"
              >
                {saving ? "Guardando..." : "Guardar Cambios"}
              </button>
            </div>
          </div>

          {/* Right Column: Comments and Activity (Registro de Mensajes y Actividad) */}
          <NoteCommentsSection
            noteId={note._id}
            activities={note.activities || []}
            accounts={accounts}
            currentUser={currentUser}
            onNoteUpdated={(updatedNote) => {
              setNote(updatedNote);
            }}
            onSaveActivities={(nextActivities) => {
              setNote({ ...note, activities: nextActivities });
              handleSaveNote({ activities: nextActivities });
            }}
          />
        </div>
      </div>

      {/* Direct pin focus canvas modal from checklist */}
      {canvasTarget && (
        <AnnotationCanvas
          file={canvasTarget.file}
          parentTaskId={note._id}
          accounts={accounts}
          initialSubtaskId={canvasTarget.subtaskId}
          initialPage={canvasTarget.pageNumber}
          enableVideoNotes={isVideoNotesEnabled}
          onClose={() => {
            setCanvasTarget(null);
            fetchNote();
          }}
        />
      )}
    </div>
  );
};

export default NoteDetailPage;
