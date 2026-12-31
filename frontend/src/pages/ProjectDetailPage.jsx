import { useEffect, useState, useRef, useCallback, useMemo } from "react";
import { Link, useNavigate, useParams } from "react-router";
import api from "../lib/axios";
import toast from "react-hot-toast";
import {
  ArchiveIcon,
  ChevronDownIcon,
  Columns3Icon,
  FileTextIcon,
  FolderOpenIcon,
  LayersIcon,
  LoaderIcon,
  MoonIcon,
  MoreVerticalIcon,
  PencilIcon,
  PlusIcon,
  RotateCcwIcon,
  SparklesIcon,
  SunIcon,
  TargetIcon,
  XIcon,
} from "lucide-react";
import { useAuth } from "../lib/AuthContext";
import { useTheme } from "../lib/ThemeContext";
import { useProjectTypes } from "../lib/useProjectTypes";
import { useProjectStatuses } from "../lib/useProjectStatuses";
import { useAccounts } from "../lib/useAccounts";
import { useStatuses } from "../lib/useStatuses";
import { useValues } from "../lib/useValues";
import { isTaskCompleted } from "../lib/utils";
import { COBALT_VIOLET_PRESETS, getPillStyle } from "../lib/colorUtils";
import MarkdownRenderer from "../components/MarkdownRenderer";
import MarkdownEditor from "../components/MarkdownEditor";
import ProjectKpiStrip from "../components/project/ProjectKpiStrip";
import ProjectHistoryChart from "../components/project/ProjectHistoryChart";
import ProjectStatusChart from "../components/project/ProjectStatusChart";
import ProjectTasksCard from "../components/project/ProjectTasksCard";
import ProjectScopeCard from "../components/project/ProjectScopeCard";
import ProjectAcceptanceCard from "../components/project/ProjectAcceptanceCard";
import ProjectSidebarInspector from "../components/project/ProjectSidebarInspector";
import ProjectActivityCard from "../components/project/ProjectActivityCard";

const ProjectDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  const { isDark, toggleTheme } = useTheme();

  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Header & title inline controls
  const [editingKey, setEditingKey] = useState(false);
  const [keyDraft, setKeyDraft] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [statusMenuOpen, setStatusMenuOpen] = useState(false);
  const [typeMenuOpen, setTypeMenuOpen] = useState(false);

  // Content editing states
  const [showSmarter, setShowSmarter] = useState(false);
  const [isEditingObjective, setIsEditingObjective] = useState(false);
  const [isEditingDescription, setIsEditingDescription] = useState(false);
  const [isEditingScope, setIsEditingScope] = useState(false);

  // Acceptance criteria states
  const [newAcceptanceTitle, setNewAcceptanceTitle] = useState("");
  const [editingAcceptanceId, setEditingAcceptanceId] = useState(null);
  const [editingAcceptanceTitle, setEditingAcceptanceTitle] = useState("");
  const [expandAcceptance, setExpandAcceptance] = useState(false);
  const [hideCheckedAcceptance, setHideCheckedAcceptance] = useState(false);

  // Activity & comment states
  const [commentText, setCommentText] = useState("");
  const [postingComment, setPostingComment] = useState(false);
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editingCommentText, setEditingCommentText] = useState("");
  const [activityFilter, setActivityFilter] = useState("all"); // "all" | "actions" | "comments"
  const [chartType, setChartType] = useState(
    () => localStorage.getItem("project_tasks_chart_type") || "donut"
  );

  const activityFeedRef = useRef(null);
  const titleTextareaRef = useRef(null);
  const menuRef = useRef(null);
  const statusMenuRef = useRef(null);
  const typeMenuRef = useRef(null);

  useEffect(() => {
    localStorage.setItem("project_tasks_chart_type", chartType);
  }, [chartType]);

  // Close header dropdowns on outside click / Escape
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
      if (statusMenuRef.current && !statusMenuRef.current.contains(e.target)) {
        setStatusMenuOpen(false);
      }
      if (typeMenuRef.current && !typeMenuRef.current.contains(e.target)) {
        setTypeMenuOpen(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        setStatusMenuOpen(false);
        setTypeMenuOpen(false);
        setEditingKey(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const { projectTypes } = useProjectTypes();
  const { projectStatuses } = useProjectStatuses();
  const { accounts } = useAccounts();
  const { statuses } = useStatuses();
  const { values } = useValues();

  const accountsList = useMemo(
    () => accounts.filter((a) => a.isApproved).map((a) => a.name),
    [accounts]
  );

  const getUserColor = useCallback(
    (userName, fallback = "#0037B0") => {
      if (!userName || userName === "Sin asignar") return null;
      const normalized = userName.trim().toLowerCase();
      if (
        currentUser?.name?.trim().toLowerCase() === normalized &&
        currentUser?.color
      ) {
        return currentUser.color;
      }
      const found = accounts.find(
        (a) => a.name?.trim().toLowerCase() === normalized
      );
      return found?.color || fallback;
    },
    [accounts, currentUser]
  );

  const doneStatuses = useMemo(() => {
    const fromCategory = (statuses || [])
      .filter((s) => s.category === "done")
      .map((s) => s.name);
    if (fromCategory.length > 0) return fromCategory;

    const commonDoneRegex =
      /^(completad|terminad|finalizad|listo|hecho|done|closed|cerrad)/i;
    const fallback = (statuses || [])
      .filter((s) => commonDoneRegex.test(s.name?.trim() || ""))
      .map((s) => s.name);
    if (fallback.length > 0) return fallback;

    return [
      "Completado",
      "Completada",
      "Terminado",
      "Terminada",
      "Finalizado",
      "Finalizada",
      "Listo",
      "Hecho",
      "Done",
    ];
  }, [statuses]);

  const completedTasksCount = useMemo(
    () => tasks.filter((t) => isTaskCompleted(t.status, doneStatuses)).length,
    [tasks, doneStatuses]
  );

  const tasksProgress =
    tasks.length > 0 ? Math.round((completedTasksCount / tasks.length) * 100) : 0;

  const taskStatusStats = useMemo(() => {
    const counts = {};
    tasks.forEach((t) => {
      const s = t.status || "Pendiente";
      counts[s] = (counts[s] || 0) + 1;
    });

    const stats = (statuses || []).map((s) => ({
      name: s.name,
      color: s.color || "#6B7280",
      count: counts[s.name] || 0,
      percentage:
        tasks.length > 0
          ? Math.round(((counts[s.name] || 0) / tasks.length) * 100)
          : 0,
    }));

    Object.keys(counts).forEach((statusName) => {
      if (!stats.some((s) => s.name === statusName)) {
        stats.push({
          name: statusName,
          color: "#6B7280",
          count: counts[statusName],
          percentage:
            tasks.length > 0
              ? Math.round((counts[statusName] / tasks.length) * 100)
              : 0,
        });
      }
    });

    return stats;
  }, [tasks, statuses]);

  const filteredActivities = useMemo(() => {
    const raw = Array.isArray(project?.activities) ? project.activities : [];
    const sorted = [...raw].sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );
    if (activityFilter === "actions") {
      return sorted.filter(
        (act) =>
          act.type === "task_action" ||
          act.type === "project_action" ||
          act.type === "action"
      );
    }
    if (activityFilter === "comments") {
      return sorted.filter(
        (act) => act.type === "comment" || act.type === "task_comment"
      );
    }
    return sorted;
  }, [project?.activities, activityFilter]);

  useEffect(() => {
    if (titleTextareaRef.current) {
      titleTextareaRef.current.style.height = "auto";
      titleTextareaRef.current.style.height = `${titleTextareaRef.current.scrollHeight}px`;
    }
  }, [project?.name]);

  const fetchProject = useCallback(async () => {
    try {
      const res = await api.get(`/projects/${id}`);
      const { tasks: projectTasks, ...projectData } = res.data;
      setProject(projectData);
      setTasks(projectTasks || []);
    } catch (error) {
      console.error("Error in fetching project", error);
      toast.error("Error al cargar el proyecto");
      navigate("/projects");
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => {
    fetchProject();
  }, [fetchProject]);

  useEffect(() => {
    const handleNotesEvent = () => {
      fetchProject();
    };
    window.addEventListener("thinkboard:notes-updated", handleNotesEvent);
    return () => {
      window.removeEventListener("thinkboard:notes-updated", handleNotesEvent);
    };
  }, [fetchProject]);

  const handleSaveProject = async (updatedFields = {}) => {
    const mergedProject = { ...project, ...updatedFields };
    if (!mergedProject.name?.trim()) {
      toast.error("El título es obligatorio");
      return;
    }

    const keyChanged =
      updatedFields.projectKey !== undefined &&
      (updatedFields.projectKey || "").trim().toUpperCase() !==
        (project.projectKey || "").trim().toUpperCase();

    // Only send known editable fields — avoid sending tasks, activities, _id, __v, etc.
    const {
      name,
      color,
      description,
      scope,
      acceptanceCriteria,
      projectType,
      startDate,
      endDate,
      objective,
      status,
      isActive,
      projectKey,
      briefUrl,
      assignedTo,
      defaultAssignee,
      folderUrl,
      contact,
    } = mergedProject;

    const payload = {
      name,
      color,
      description,
      scope,
      acceptanceCriteria,
      projectType,
      startDate,
      endDate,
      objective,
      status,
      isActive,
      projectKey,
      briefUrl,
      assignedTo,
      defaultAssignee,
      folderUrl,
      contact,
    };

    setSaving(true);
    try {
      const res = await api.put(`/projects/${id}`, payload);
      setProject(res.data);
      if (keyChanged) {
        await fetchProject();
      }
    } catch (error) {
      console.error("Error saving project:", error);
      toast.error("Error al guardar el proyecto");
    } finally {
      setSaving(false);
    }
  };

  const handleCommitKey = () => {
    const normalized = keyDraft.trim().toUpperCase();
    setEditingKey(false);
    if (normalized !== (project.projectKey || "").trim().toUpperCase()) {
      setProject({ ...project, projectKey: normalized });
      handleSaveProject({ projectKey: normalized });
    }
  };

  const handleArchiveProject = async () => {
    setMenuOpen(false);
    if (
      !window.confirm(
        "¿Estás seguro de que deseas archivar este proyecto? Sus tareas activas también se archivarán y podrás restaurarlo después desde Proyectos archivados."
      )
    )
      return;
    try {
      const res = await api.delete(`/projects/${id}`);
      const count = res.data?.archivedTasksCount || 0;
      window.dispatchEvent(new CustomEvent("thinkboard:notes-updated"));
      toast.success(
        count > 0
          ? `Proyecto archivado junto con ${count} ${count === 1 ? "tarea" : "tareas"}`
          : "Proyecto archivado"
      );
      navigate("/projects");
    } catch (error) {
      console.error("Error archiving project:", error);
      toast.error("Error al archivar el proyecto");
    }
  };

  const handleRestoreProject = async () => {
    setMenuOpen(false);
    try {
      const res = await api.patch(`/projects/${id}/restore`);
      const { tasks: restoredTasks, ...projectData } = res.data.project || {};
      setProject(projectData);
      setTasks(restoredTasks || []);
      const count = res.data?.restoredTasksCount || 0;
      window.dispatchEvent(new CustomEvent("thinkboard:notes-updated"));
      toast.success(
        count > 0
          ? `Proyecto restaurado junto con ${count} ${count === 1 ? "tarea" : "tareas"}`
          : "Proyecto restaurado"
      );
    } catch (error) {
      console.error("Error restoring project:", error);
      toast.error("Error al restaurar el proyecto");
    }
  };

  const handlePostComment = async () => {
    if (!commentText.trim()) return;
    setPostingComment(true);

    try {
      const res = await api.post(`/projects/${id}/comments`, {
        text: commentText.trim(),
      });
      setProject(res.data);
      setCommentText("");
      if (activityFilter === "actions") {
        setActivityFilter("all");
      }
      setTimeout(() => {
        activityFeedRef.current?.scrollTo({ top: 0, behavior: "smooth" });
      }, 50);
    } catch (error) {
      console.error("Error posting comment", error);
      toast.error("Error al enviar comentario");
    } finally {
      setPostingComment(false);
    }
  };

  const handleEditComment = async (activityId) => {
    if (!editingCommentText.trim()) {
      setEditingCommentId(null);
      return;
    }

    try {
      const res = await api.patch(`/projects/${id}/comments/${activityId}`, {
        text: editingCommentText.trim(),
      });
      setProject(res.data);
      toast.success("Comentario actualizado");
    } catch (error) {
      console.error("Error updating comment", error);
      toast.error("Error al actualizar comentario");
    } finally {
      setEditingCommentId(null);
    }
  };

  const handleAddAcceptance = () => {
    if (!newAcceptanceTitle.trim()) return;
    const newItem = {
      id: Date.now().toString(),
      title: newAcceptanceTitle.trim(),
      completed: false,
    };
    const updated = [...(project.acceptanceCriteria || []), newItem];
    setProject({ ...project, acceptanceCriteria: updated });
    handleSaveProject({ acceptanceCriteria: updated });
    setNewAcceptanceTitle("");
  };

  const handleToggleAcceptance = (criteriaId) => {
    const updated = (project.acceptanceCriteria || []).map((item) =>
      item.id === criteriaId ? { ...item, completed: !item.completed } : item
    );
    setProject({ ...project, acceptanceCriteria: updated });
    handleSaveProject({ acceptanceCriteria: updated });
  };

  const handleDeleteAcceptance = (criteriaId) => {
    const updated = (project.acceptanceCriteria || []).filter(
      (item) => item.id !== criteriaId
    );
    setProject({ ...project, acceptanceCriteria: updated });
    handleSaveProject({ acceptanceCriteria: updated });
  };

  const handleUpdateAcceptance = (criteriaId) => {
    if (!editingAcceptanceTitle.trim()) return;
    const updated = (project.acceptanceCriteria || []).map((item) =>
      item.id === criteriaId
        ? { ...item, title: editingAcceptanceTitle.trim() }
        : item
    );
    setProject({ ...project, acceptanceCriteria: updated });
    handleSaveProject({ acceptanceCriteria: updated });
    setEditingAcceptanceId(null);
  };

  const handleDeleteAllAcceptance = () => {
    if (
      window.confirm(
        "¿Estás seguro de que deseas eliminar todos los criterios de aceptación?"
      )
    ) {
      setProject({ ...project, acceptanceCriteria: [] });
      handleSaveProject({ acceptanceCriteria: [] });
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-canvas">
        <LoaderIcon className="size-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!project) return null;

  const isActive = project.isActive !== false;
  const activeStatusObj = projectStatuses.find(
    (s) => s.name === project.status
  );
  const statusPill = getPillStyle(activeStatusObj?.color || "#B45309", isDark);

  const activeTypeObj = projectTypes.find(
    (pt) => pt.name === project.projectType
  );
  const typePill = getPillStyle(activeTypeObj?.color || "#0369A1", isDark);

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      {/* Top Contextual Header */}
      <header className="sticky top-0 z-30 bg-surface-lowest/95 backdrop-blur-md border-b border-outline-subtle">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 min-h-14 sm:h-16 py-2 sm:py-0 flex items-center justify-between gap-2">
          {/* Left Identity Pills */}
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1 overflow-hidden">
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-low border border-outline-subtle/70 text-xs font-semibold text-on-surface-variant shrink-0">
              <FolderOpenIcon
                className="size-3.5"
                style={{ color: project.color || "var(--tb-primary)" }}
              />
              <span>Proyecto</span>
            </span>

            {/* Inline editable projectKey */}
            {editingKey ? (
              <input
                type="text"
                autoFocus
                maxLength={10}
                value={keyDraft}
                onChange={(e) => setKeyDraft(e.target.value.toUpperCase())}
                onBlur={handleCommitKey}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleCommitKey();
                  } else if (e.key === "Escape") {
                    setEditingKey(false);
                  }
                }}
                placeholder="CLAVE"
                className="w-20 h-7 px-2 rounded-md bg-surface-lowest border border-primary text-xs font-semibold uppercase tb-tabular text-base-content focus:outline-none shrink-0"
              />
            ) : (
              <button
                type="button"
                onClick={() => {
                  setKeyDraft(project.projectKey || "");
                  setEditingKey(true);
                }}
                className="px-2 py-0.5 rounded-md bg-surface-mid hover:bg-surface-high border border-outline-subtle/60 text-[11px] sm:text-xs font-semibold text-on-surface-variant hover:text-base-content tb-tabular transition-colors duration-120 max-w-[92px] sm:max-w-none truncate"
                title="Clic para editar la clave del proyecto"
              >
                {project.projectKey || "+ Clave"}
              </button>
            )}

            {/* Active / Inactive toggle pill */}
            <button
              type="button"
              onClick={() => {
                const next = !isActive;
                setProject({ ...project, isActive: next });
                handleSaveProject({ isActive: next });
              }}
              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] sm:text-xs font-semibold transition-opacity hover:opacity-85 shrink-0"
              style={
                isActive
                  ? {
                      backgroundColor: "var(--tb-success-container)",
                      color: "var(--tb-on-success-container)",
                    }
                  : {
                      backgroundColor: "var(--tb-surface-container-high)",
                      color: "var(--tb-on-surface-variant)",
                    }
              }
              title="Clic para alternar entre Activo e Inactivo"
            >
              <span
                className="w-1.5 h-1.5 rounded-full shrink-0"
                style={{
                  backgroundColor: isActive
                    ? "var(--tb-success)"
                    : "var(--tb-outline)",
                }}
              />
              {isActive ? "Activo" : "Inactivo"}
            </button>

            {saving && (
              <LoaderIcon
                className="size-3.5 animate-spin text-primary shrink-0 ml-0.5"
                aria-label="Guardando cambios"
              />
            )}
          </div>

          {/* Right Action Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <Link
              to={`/?projectId=${project._id}`}
              className="inline-flex items-center justify-center gap-1.5 w-8 h-8 px-0 sm:w-auto sm:h-9 sm:px-3 rounded-md border text-xs font-semibold transition-colors duration-120 hover:opacity-90"
              style={{
                backgroundColor: "var(--tb-info-container)",
                color: "var(--tb-on-info-container)",
                borderColor: "color-mix(in srgb, var(--tb-info) 30%, transparent)",
              }}
              title="Ver tareas filtradas por este proyecto en el tablero"
            >
              <Columns3Icon className="size-4" />
              <span className="hidden md:inline">Ver en tablero</span>
            </Link>

            {!project.archived && (
              <Link
                to={`/create?projectId=${project._id}`}
                state={{ returnTo: `/projects/${project._id}` }}
                className="inline-flex items-center justify-center gap-1.5 w-8 h-8 px-0 sm:w-auto sm:h-9 sm:px-3 rounded-md bg-primary text-primary-content hover:bg-primary-container text-xs font-semibold transition-colors duration-120"
                title="Nueva tarea"
              >
                <PlusIcon className="size-4" />
                <span className="hidden sm:inline">Nueva tarea</span>
              </Link>
            )}

            {/* More Options Menu */}
            <div ref={menuRef} className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                aria-label="Más opciones del proyecto"
                className="inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-md bg-surface-low hover:bg-surface-mid border border-outline-subtle/70 text-on-surface-variant hover:text-base-content transition-colors duration-120"
              >
                <MoreVerticalIcon className="size-4" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 top-full mt-2 w-60 z-50 bg-surface-lowest border border-outline-subtle rounded-lg shadow-lg p-2 space-y-2">
                  {/* Theme toggle */}
                  <button
                    type="button"
                    onClick={toggleTheme}
                    className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-md text-xs font-medium text-base-content hover:bg-surface-low transition-colors"
                  >
                    <span className="inline-flex items-center gap-2">
                      {isDark ? (
                        <SunIcon className="size-4 text-warning" />
                      ) : (
                        <MoonIcon className="size-4 text-secondary" />
                      )}
                      <span>Tema {isDark ? "claro" : "oscuro"}</span>
                    </span>
                    <span className="text-[10px] text-on-surface-variant">
                      Cambiar
                    </span>
                  </button>

                  <div className="h-px bg-outline-subtle/60" />

                  {/* Color selector */}
                  <div className="px-2.5 py-1 space-y-2">
                    <span className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-wide block">
                      Color del proyecto
                    </span>
                    <div className="grid grid-cols-6 gap-1.5">
                      {COBALT_VIOLET_PRESETS.map((hex) => {
                        const selected =
                          (project.color || "").toLowerCase() ===
                          hex.toLowerCase();
                        return (
                          <button
                            key={hex}
                            type="button"
                            onClick={() => {
                              setProject({ ...project, color: hex });
                              handleSaveProject({ color: hex });
                            }}
                            className={`w-6 h-6 rounded-full transition-transform hover:scale-110 ${
                              selected
                                ? "ring-2 ring-offset-2 ring-primary ring-offset-base-100"
                                : ""
                            }`}
                            style={{ backgroundColor: hex }}
                            title={hex}
                          />
                        );
                      })}
                    </div>
                    <label className="flex items-center justify-between gap-2 pt-1 cursor-pointer">
                      <span className="text-[11px] text-on-surface-variant">
                        Personalizado
                      </span>
                      <input
                        type="color"
                        value={project.color || "#0037B0"}
                        onChange={(e) => {
                          const hex = e.target.value;
                          setProject({ ...project, color: hex });
                          handleSaveProject({ color: hex });
                        }}
                        className="w-7 h-5 rounded border border-outline-subtle bg-transparent cursor-pointer"
                      />
                    </label>
                  </div>

                  <div className="h-px bg-outline-subtle/60" />

                  {/* Archive / Restore action */}
                  {project.archived ? (
                    <button
                      type="button"
                      onClick={handleRestoreProject}
                      className="w-full flex items-center gap-2 px-2.5 py-2 rounded-md text-xs font-semibold text-primary hover:bg-primary-tint/50 transition-colors"
                    >
                      <RotateCcwIcon className="size-4" />
                      <span>Restaurar proyecto</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleArchiveProject}
                      className="w-full flex items-center gap-2 px-2.5 py-2 rounded-md text-xs font-semibold text-error hover:bg-error/10 transition-colors"
                    >
                      <ArchiveIcon className="size-4" />
                      <span>Archivar proyecto</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            <span
              className="hidden sm:inline-block h-5 w-px bg-outline-subtle mx-0.5"
              aria-hidden="true"
            />

            <Link
              to="/projects"
              aria-label="Cerrar vista del proyecto"
              className="inline-flex items-center justify-center gap-1.5 w-8 h-8 px-0 sm:w-auto sm:h-9 sm:px-3 rounded-md text-xs font-semibold transition-colors duration-120 hover:opacity-90"
              style={{
                backgroundColor: "color-mix(in srgb, var(--tb-error-container) 55%, transparent)",
                color: "var(--tb-on-error-container)",
              }}
            >
              <XIcon className="size-4" />
              <span className="hidden sm:inline">Cerrar</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 flex flex-col gap-6">
        {project.archived && (
          <div
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 rounded-lg border"
            style={{
              backgroundColor: "var(--tb-warning-container)",
              color: "var(--tb-on-warning-container)",
              borderColor: "color-mix(in srgb, var(--tb-warning) 35%, transparent)",
            }}
            role="status"
          >
            <div className="flex items-start sm:items-center gap-2.5 min-w-0">
              <ArchiveIcon
                className="size-4 shrink-0 mt-0.5 sm:mt-0"
                style={{ color: "var(--tb-warning)" }}
              />
              <p className="text-xs sm:text-sm font-medium">
                Este proyecto está archivado. Sus tareas vinculadas permanecen ocultas del tablero hasta que lo restaures.
              </p>
            </div>
            <button
              type="button"
              onClick={handleRestoreProject}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold shrink-0 transition-opacity hover:opacity-90"
              style={{
                backgroundColor: "var(--tb-warning)",
                color: "var(--tb-on-warning)",
              }}
            >
              <RotateCcwIcon className="size-3.5" />
              <span>Restaurar proyecto</span>
            </button>
          </div>
        )}

        {/* Project Title Row + KPI Strip */}
        <section aria-label="Resumen del proyecto" className="flex flex-col gap-4">
          <div className="flex flex-col gap-2.5">
            {/* Row 1: Full-width Project Title */}
            <textarea
              ref={titleTextareaRef}
              rows={1}
              value={project.name}
              onChange={(e) => setProject({ ...project, name: e.target.value })}
              onBlur={() => handleSaveProject()}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  e.currentTarget.blur();
                }
              }}
              placeholder="Nombre del proyecto..."
              className="w-full block font-display text-2xl sm:text-3xl font-bold text-base-content tracking-tight bg-transparent resize-none overflow-hidden focus:outline-none focus:ring-0 placeholder:text-on-surface-variant/40 leading-tight"
            />

            {/* Row 2: Status (left) and Type (right) */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              {/* Project Status Dropdown Pill */}
              <div ref={statusMenuRef} className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setStatusMenuOpen((v) => !v);
                    setTypeMenuOpen(false);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-semibold transition-opacity hover:opacity-85"
                  style={statusPill.style}
                  title="Cambiar estado del proyecto"
                >
                  <span
                    className="w-1.5 h-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: statusPill.dotColor }}
                  />
                  <span>{project.status || "Estado"}</span>
                  <ChevronDownIcon className="size-3.5 opacity-70" />
                </button>

                {statusMenuOpen && (
                  <div className="absolute left-0 top-full mt-1.5 w-52 z-40 bg-surface-lowest border border-outline-subtle rounded-lg shadow-lg p-1.5">
                    {projectStatuses.map((s) => {
                      const selected = project.status === s.name;
                      return (
                        <button
                          key={s._id}
                          type="button"
                          onClick={() => {
                            setProject({ ...project, status: s.name });
                            handleSaveProject({ status: s.name });
                            setStatusMenuOpen(false);
                          }}
                          className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-md text-xs font-medium transition-colors ${
                            selected
                              ? "bg-primary-tint text-on-primary-tint"
                              : "text-base-content hover:bg-surface-low"
                          }`}
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: s.color }}
                          />
                          <span className="truncate">{s.name}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Project Type Dropdown Pill */}
              <div ref={typeMenuRef} className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setTypeMenuOpen((v) => !v);
                    setStatusMenuOpen(false);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-semibold transition-opacity hover:opacity-85"
                  style={typePill.style}
                  title="Cambiar tipo de proyecto"
                >
                  <LayersIcon className="size-3.5" />
                  <span>{project.projectType || "General"}</span>
                  <ChevronDownIcon className="size-3.5 opacity-70" />
                </button>

                {typeMenuOpen && (
                  <div className="absolute right-0 top-full mt-1.5 w-52 z-40 bg-surface-lowest border border-outline-subtle rounded-lg shadow-lg p-1.5 max-h-64 overflow-y-auto">
                    <button
                      type="button"
                      onClick={() => {
                        setProject({ ...project, projectType: "General" });
                        handleSaveProject({ projectType: "General" });
                        setTypeMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-md text-xs font-medium transition-colors ${
                        (project.projectType || "General") === "General"
                          ? "bg-primary-tint text-on-primary-tint"
                          : "text-base-content hover:bg-surface-low"
                      }`}
                    >
                      <LayersIcon className="size-3.5 opacity-60" />
                      <span>General</span>
                    </button>
                    {projectTypes.map((pt) => {
                      const selected = project.projectType === pt.name;
                      return (
                        <button
                          key={pt._id}
                          type="button"
                          onClick={() => {
                            setProject({ ...project, projectType: pt.name });
                            handleSaveProject({ projectType: pt.name });
                            setTypeMenuOpen(false);
                          }}
                          className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-md text-xs font-medium transition-colors ${
                            selected
                              ? "bg-primary-tint text-on-primary-tint"
                              : "text-base-content hover:bg-surface-low"
                          }`}
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: pt.color }}
                          />
                          <span className="truncate">{pt.name}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>

          <ProjectKpiStrip
            project={project}
            tasks={tasks}
            completedTasksCount={completedTasksCount}
            tasksProgress={tasksProgress}
            accountsList={accountsList}
            getUserColor={getUserColor}
            onSave={(fields) => {
              setProject((prev) => ({ ...prev, ...fields }));
              handleSaveProject(fields);
            }}
          />
        </section>

        {/* Charts Row: Historical Progress (8 cols) + Tasks by Status (4 cols) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-8 min-w-0">
            <ProjectHistoryChart
              project={project}
              tasks={tasks}
              doneStatuses={doneStatuses}
            />
          </div>
          <div className="lg:col-span-4 min-w-0">
            <ProjectStatusChart
              tasksCount={tasks.length}
              taskStatusStats={taskStatusStats}
              chartType={chartType}
              onChartTypeChange={setChartType}
            />
          </div>
        </div>

        {/* Balanced 2-Column Workspace + Inspector */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Main Workspace (8 cols) */}
          <div className="lg:col-span-8 flex flex-col gap-6 min-w-0">
            {/* Combined Objective & Description Card */}
            <article className="bg-surface-lowest border border-outline-subtle rounded-lg p-5 sm:p-6 flex flex-col gap-5">
              {/* Objetivo principal */}
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="inline-flex items-center justify-center w-8 h-8 rounded-md shrink-0"
                      style={{
                        backgroundColor: "var(--tb-success-container)",
                        color: "var(--tb-success)",
                      }}
                    >
                      <TargetIcon className="size-4" />
                    </span>
                    <h2 className="font-display text-lg font-semibold text-base-content">
                      Objetivo principal
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowSmarter((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-opacity hover:opacity-85"
                    style={{
                      backgroundColor: "var(--tb-success-container)",
                      color: "var(--tb-on-success-container)",
                    }}
                  >
                    <SparklesIcon className="size-3.5" />
                    <span>Guía SMARTER</span>
                    <ChevronDownIcon
                      className={`size-3.5 transition-transform duration-200 ${
                        showSmarter ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                </div>

                {showSmarter && (
                  <div
                    className="p-3.5 rounded-md border text-xs leading-relaxed"
                    style={{
                      backgroundColor:
                        "color-mix(in srgb, var(--tb-success-container) 45%, transparent)",
                      borderColor:
                        "color-mix(in srgb, var(--tb-success) 25%, transparent)",
                      color: "var(--tb-on-success-container)",
                    }}
                  >
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1">
                      <li>
                        <strong>S (Específico):</strong> Claro, sin dudas y fácil de entender.
                      </li>
                      <li>
                        <strong>M (Medible):</strong> Con indicadores para medir el avance.
                      </li>
                      <li>
                        <strong>A (Alcanzable):</strong> Realista según los recursos disponibles.
                      </li>
                      <li>
                        <strong>R (Relevante):</strong> Que aporte valor real al proyecto.
                      </li>
                      <li>
                        <strong>T (Tiempo):</strong> Con fecha límite claramente definida.
                      </li>
                      <li>
                        <strong>E (Evaluable):</strong> Revisado de forma constante.
                      </li>
                      <li className="sm:col-span-2">
                        <strong>R (Reajustable):</strong> Flexible si cambian las condiciones.
                      </li>
                    </ul>
                  </div>
                )}

                {isEditingObjective ? (
                  <div className="animate-in fade-in duration-200">
                    <MarkdownEditor
                      value={project.objective || ""}
                      onChange={(val) =>
                        setProject({ ...project, objective: val })
                      }
                      onSave={() => {
                        setIsEditingObjective(false);
                        handleSaveProject();
                      }}
                      onCancel={() => setIsEditingObjective(false)}
                    />
                  </div>
                ) : (
                  <div
                    onClick={() => setIsEditingObjective(true)}
                    className="cursor-text prose prose-sm md:prose-base max-w-none prose-headings:font-semibold prose-a:text-primary p-2 -m-2 rounded-md hover:bg-surface-low/60 transition-colors duration-120 min-h-[44px]"
                    title="Haz clic para editar el objetivo"
                  >
                    {project.objective ? (
                      <MarkdownRenderer content={project.objective} />
                    ) : (
                      <span className="text-sm text-on-surface-variant italic flex items-center gap-2">
                        <PencilIcon className="size-3.5" />
                        Haz clic aquí para añadir el objetivo principal del proyecto...
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="h-px bg-outline-subtle/70" aria-hidden="true" />

              {/* Descripción */}
              <div className="flex flex-col gap-2.5">
                <div className="flex items-center gap-2.5">
                  <span
                    className="inline-flex items-center justify-center w-8 h-8 rounded-md shrink-0"
                    style={{
                      backgroundColor: "var(--tb-info-container)",
                      color: "var(--tb-info)",
                    }}
                  >
                    <FileTextIcon className="size-4" />
                  </span>
                  <h3 className="font-display text-base font-semibold text-base-content">
                    Descripción
                  </h3>
                </div>

                {isEditingDescription ? (
                  <div className="animate-in fade-in duration-200">
                    <MarkdownEditor
                      value={project.description || ""}
                      onChange={(val) =>
                        setProject({ ...project, description: val })
                      }
                      onSave={() => {
                        setIsEditingDescription(false);
                        handleSaveProject();
                      }}
                      onCancel={() => setIsEditingDescription(false)}
                    />
                  </div>
                ) : (
                  <div
                    onClick={() => setIsEditingDescription(true)}
                    className="cursor-text prose prose-sm max-w-none prose-headings:font-semibold prose-a:text-primary text-on-surface-variant p-2 -m-2 rounded-md hover:bg-surface-low/60 transition-colors duration-120 min-h-[44px]"
                    title="Haz clic para editar la descripción"
                  >
                    {project.description ? (
                      <MarkdownRenderer content={project.description} />
                    ) : (
                      <span className="text-sm text-on-surface-variant italic flex items-center gap-2">
                        <PencilIcon className="size-3.5" />
                        Haz clic aquí para añadir una descripción detallada del proyecto...
                      </span>
                    )}
                  </div>
                )}
              </div>
            </article>

            {/* Tasks Card */}
            <ProjectTasksCard
              project={project}
              tasks={tasks}
              statuses={statuses}
              values={values}
              doneStatuses={doneStatuses}
              isDark={isDark}
              getUserColor={getUserColor}
            />

            {/* Scope Card */}
            <ProjectScopeCard
              scope={project.scope}
              isEditing={isEditingScope}
              onStartEdit={() => setIsEditingScope(true)}
              onChange={(val) => setProject({ ...project, scope: val })}
              onSave={() => {
                setIsEditingScope(false);
                handleSaveProject();
              }}
              onCancel={() => setIsEditingScope(false)}
            />

            {/* Acceptance Criteria Card */}
            <ProjectAcceptanceCard
              criteria={project.acceptanceCriteria}
              newTitle={newAcceptanceTitle}
              onNewTitleChange={setNewAcceptanceTitle}
              onAdd={handleAddAcceptance}
              onToggle={handleToggleAcceptance}
              onDelete={handleDeleteAcceptance}
              onDeleteAll={handleDeleteAllAcceptance}
              editingId={editingAcceptanceId}
              editingTitle={editingAcceptanceTitle}
              onStartEdit={(item) => {
                setEditingAcceptanceId(item.id);
                setEditingAcceptanceTitle(item.title);
              }}
              onEditingTitleChange={setEditingAcceptanceTitle}
              onSaveEdit={handleUpdateAcceptance}
              onCancelEdit={() => setEditingAcceptanceId(null)}
              expandAll={expandAcceptance}
              onToggleExpand={() => setExpandAcceptance((v) => !v)}
              hideCompleted={hideCheckedAcceptance}
              onToggleHideCompleted={() => setHideCheckedAcceptance((v) => !v)}
            />
          </div>

          {/* Right Inspector & Activity Sidebar (4 cols) */}
          <aside className="lg:col-span-4 flex flex-col gap-6 min-w-0">
            <ProjectSidebarInspector
              project={project}
              accountsList={accountsList}
              onSave={(fields) => {
                setProject((prev) => ({ ...prev, ...fields }));
                return handleSaveProject(fields);
              }}
            />

            <ProjectActivityCard
              projectId={project._id}
              activities={filteredActivities}
              activityFilter={activityFilter}
              onFilterChange={setActivityFilter}
              feedRef={activityFeedRef}
              commentText={commentText}
              onCommentTextChange={setCommentText}
              postingComment={postingComment}
              onPostComment={handlePostComment}
              editingCommentId={editingCommentId}
              editingCommentText={editingCommentText}
              onStartEditComment={(act) => {
                setEditingCommentId(act.id || act._id);
                setEditingCommentText(act.text);
              }}
              onEditingCommentTextChange={setEditingCommentText}
              onSaveEditComment={handleEditComment}
              onCancelEditComment={() => setEditingCommentId(null)}
              currentUser={currentUser}
              accountsList={accountsList}
              getUserColor={getUserColor}
            />
          </aside>
        </div>
      </main>
    </div>
  );
};

export default ProjectDetailPage;
