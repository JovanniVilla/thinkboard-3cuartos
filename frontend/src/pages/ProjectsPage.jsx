import { useState, useMemo, useEffect } from "react";
import { Link, useSearchParams } from "react-router";
import { 
  ArrowLeftIcon, PlusIcon, FolderKeyIcon, XIcon,
  LayoutGridIcon, ListIcon, ColumnsIcon, LayersIcon,
  ArchiveIcon, RotateCcwIcon
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../lib/axios";
import { useProjects } from "../lib/useProjects";
import { useProjectTypes } from "../lib/useProjectTypes";
import { useProjectStatuses } from "../lib/useProjectStatuses";
import { useAccounts } from "../lib/useAccounts";
import { useStatuses } from "../lib/useStatuses";
import { useAuth } from "../lib/AuthContext";

import ProjectGridView from "../components/ProjectGridView";
import ProjectListView from "../components/ProjectListView";
import ProjectKanbanView from "../components/ProjectKanbanView";
import ProjectFilters from "../components/ProjectFilters";

const PRESET_COLORS = [
  "#0037B0", "#1D4ED8", "#712AE2", "#8A4CFC",
  "#006855", "#047857", "#0369A1", "#06B6D4",
  "#B45309", "#BA1A1A", "#EC4899", "#747686",
];

const EditProjectModal = ({ project, onSave, onClose }) => {
  const { projectTypes } = useProjectTypes();
  const { projectStatuses } = useProjectStatuses();
  const { accounts } = useAccounts();

  const [name, setName] = useState(project?.name || "");
  const [projectKey, setProjectKey] = useState(project?.projectKey || "");
  const [color, setColor] = useState(project?.color || "#3B82F6");
  const [description, setDescription] = useState(project?.description || "");
  
  const [projectType, setProjectType] = useState(project?.projectType || "General");
  const [status, setStatus] = useState(project?.status || "");
  const [isActive, setIsActive] = useState(project?.isActive ?? true);

  useEffect(() => {
    if (!project && !status && projectStatuses.length > 0) {
      setStatus(projectStatuses[0].name);
    }
  }, [project, status, projectStatuses]);
  const [objective, setObjective] = useState(project?.objective || "");
  const [briefUrl, setBriefUrl] = useState(project?.briefUrl || "");
  const [folderUrl, setFolderUrl] = useState(project?.folderUrl || "");
  const [assignedTo, setAssignedTo] = useState(project?.assignedTo || "Sin asignar");
  const [defaultAssignee, setDefaultAssignee] = useState(project?.defaultAssignee || "Sin asignar");
  const [startDate, setStartDate] = useState(project?.startDate ? new Date(project.startDate).toISOString().split('T')[0] : "");
  const [endDate, setEndDate] = useState(project?.endDate ? new Date(project.endDate).toISOString().split('T')[0] : "");

  const [contactName, setContactName] = useState(project?.contact?.name || "");
  const [contactPosition, setContactPosition] = useState(project?.contact?.position || "");
  const [contactPhone, setContactPhone] = useState(project?.contact?.phone || "");
  const [contactEmail, setContactEmail] = useState(project?.contact?.email || "");

  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!name.trim()) {
      toast.error("El nombre del proyecto es requerido");
      return;
    }
    setSaving(true);
    try {
      const finalStatus = status || projectStatuses[0]?.name || "En planeación";
      const payload = {
        name: name.trim(), projectKey: projectKey.trim(), color, description, projectType, status: finalStatus, isActive, objective,
        briefUrl, folderUrl, assignedTo, defaultAssignee,
        startDate: startDate ? new Date(startDate).toISOString() : null,
        endDate: endDate ? new Date(endDate).toISOString() : null,
        contact: {
          name: contactName,
          position: contactPosition,
          phone: contactPhone,
          email: contactEmail
        }
      };

      if (project) {
        const res = await api.put(`/projects/${project._id}`, payload);
        onSave(res.data, false);
        toast.success("Proyecto actualizado");
      } else {
        const res = await api.post("/projects", payload);
        onSave(res.data, true);
        toast.success("Proyecto creado");
      }
    } catch {
      toast.error("Error al guardar el proyecto");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 sm:p-8">
      <div className="bg-base-100 w-full max-w-2xl max-h-full overflow-y-auto rounded-2xl shadow-2xl p-4 sm:p-6 relative border border-base-content/10">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 btn btn-sm btn-circle btn-ghost"
        >
          <XIcon className="h-5 w-5" />
        </button>
        
        <h3 className="text-xl font-bold mb-6 flex items-center gap-2 text-base-content">
          <FolderKeyIcon className="text-primary size-6" />
          {project ? "Editar Proyecto" : "Nuevo Proyecto"}
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="form-control">
            <label className="label font-bold text-sm">Nombre del Proyecto <span className="text-error">*</span></label>
            <input
              type="text"
              className="input input-bordered w-full"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. Rediseño de sitio web"
              autoFocus
            />
          </div>

          <div className="form-control">
            <label className="label font-bold text-sm">Clave / Identificador (Opcional)</label>
            <input
              type="text"
              className="input input-bordered w-full uppercase"
              value={projectKey}
              onChange={(e) => setProjectKey(e.target.value.toUpperCase())}
              placeholder="Ej. TB (Generará TB-1, TB-2...)"
              maxLength={10}
            />
          </div>

          <div className="form-control md:col-span-2">
            <label className="label font-bold text-sm">Color distintivo</label>
            <div className="flex items-center gap-2 flex-wrap bg-base-200/50 p-3 rounded-xl border border-base-content/10">
              {PRESET_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className="w-8 h-8 rounded-full transition-transform hover:scale-110"
                  style={{
                    backgroundColor: c,
                    outline: color === c ? `3px solid ${c}` : "none",
                    outlineOffset: "2px",
                  }}
                />
              ))}
            </div>
          </div>

          <div className="form-control">
            <label className="label font-bold text-sm">Tipo de Proyecto</label>
            <select className="select select-bordered w-full" value={projectType} onChange={(e) => setProjectType(e.target.value)}>
              <option value="General">General</option>
              {projectTypes.map((pt) => (
                <option key={pt._id} value={pt.name}>{pt.name}</option>
              ))}
            </select>
          </div>

          <div className="form-control">
            <label className="label font-bold text-sm">Estado</label>
            <select className="select select-bordered w-full" value={status || projectStatuses[0]?.name || "En planeación"} onChange={(e) => setStatus(e.target.value)}>
              {projectStatuses.length === 0 ? (
                <option value="En planeación">En planeación</option>
              ) : (
                <>
                  {project?.status && !projectStatuses.some((ps) => ps.name === project.status) && (
                    <option value={project.status}>{project.status}</option>
                  )}
                  {projectStatuses.map((ps) => (
                    <option key={ps._id} value={ps.name}>{ps.name}</option>
                  ))}
                </>
              )}
            </select>
          </div>

          <div className="form-control flex flex-row items-center gap-4 mt-8">
            <label className="label font-bold text-sm cursor-pointer gap-2">
              <span className="label-text font-bold text-sm">Proyecto Activo</span>
              <input
                type="checkbox"
                className="toggle toggle-success"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
              />
            </label>
          </div>
          
          <div className="form-control">
            <label className="label font-bold text-sm">Responsable del Proyecto</label>
            <select className="select select-bordered w-full" value={assignedTo} onChange={(e) => setAssignedTo(e.target.value)}>
              <option value="Sin asignar">Sin asignar</option>
              {accounts.filter(a => a.isApproved).map(a => (
                <option key={a._id} value={a.name}>{a.name}</option>
              ))}
            </select>
          </div>

          <div className="form-control">
            <label className="label font-bold text-sm">Asignado por defecto (Tareas)</label>
            <select className="select select-bordered w-full" value={defaultAssignee} onChange={(e) => setDefaultAssignee(e.target.value)}>
              <option value="Sin asignar">Sin asignar</option>
              {accounts.filter(a => a.isApproved).map(a => (
                <option key={a._id} value={a.name}>{a.name}</option>
              ))}
            </select>
          </div>

          <div className="form-control">
            <label className="label font-bold text-sm">Fecha de Inicio</label>
            <input
              type="date"
              className="input input-bordered w-full"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>

          <div className="form-control">
            <label className="label font-bold text-sm">Fecha de Cierre</label>
            <input
              type="date"
              className="input input-bordered w-full"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>

          <div className="form-control md:col-span-2">
            <label className="label font-bold text-sm">Objetivo Principal (Opcional)</label>
            <details className="mb-3 group bg-base-200/50 rounded-xl border border-base-content/5 text-xs text-base-content/70 cursor-pointer overflow-hidden">
              <summary className="p-3 font-bold text-base-content/90 hover:bg-base-300/50 transition-colors flex items-center justify-between outline-none list-none [&::-webkit-details-marker]:hidden">
                <span>Redacta objetivos SMARTER: <span className="text-primary font-medium ml-1">Ver</span></span>
                <svg className="size-3 transition-transform group-open:rotate-180" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </summary>
              <div className="px-3 pb-3 pt-0 border-t border-base-content/5">
                <ul className="list-none space-y-0.5 mt-2">
                  <li><strong className="text-base-content">S (Specific):</strong> Claro, sin dudas y fácil de entender.</li>
                  <li><strong className="text-base-content">M (Measurable):</strong> Con números/indicadores para medir el avance.</li>
                  <li><strong className="text-base-content">A (Achievable):</strong> Realista según los recursos.</li>
                  <li><strong className="text-base-content">R (Relevant):</strong> Que aporte valor real.</li>
                  <li><strong className="text-base-content">T (Time-bound):</strong> Con fecha límite clara.</li>
                  <li><strong className="text-base-content">E (Evaluated):</strong> Revisado de forma constante.</li>
                  <li><strong className="text-base-content">R (Reevaluated):</strong> Ajustable si cambian las condiciones.</li>
                </ul>
              </div>
            </details>
            <textarea
              className="textarea textarea-bordered w-full h-24 text-sm"
              value={objective}
              onChange={(e) => setObjective(e.target.value)}
              placeholder="Ej. Aumentar las ventas en un 15% para diciembre de este año..."
            />
          </div>

          <div className="form-control">
            <label className="label font-bold text-sm">Enlace al Brief</label>
            <input
              type="url"
              className="input input-bordered w-full"
              value={briefUrl}
              onChange={(e) => setBriefUrl(e.target.value)}
              placeholder="https://..."
            />
          </div>

          <div className="form-control">
            <label className="label font-bold text-sm">Carpeta del Proyecto</label>
            <input
              type="url"
              className="input input-bordered w-full"
              value={folderUrl}
              onChange={(e) => setFolderUrl(e.target.value)}
              placeholder="https://drive.google.com/..."
            />
          </div>

          <div className="md:col-span-2 pt-4 mt-2 border-t border-base-content/10">
            <h4 className="font-bold text-base-content/80 text-sm">Contacto del Proyecto</h4>
          </div>

          <div className="form-control">
            <label className="label font-bold text-sm">Nombre del Contacto</label>
            <input
              type="text"
              className="input input-bordered w-full"
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              placeholder="Ej. Juan Pérez"
            />
          </div>

          <div className="form-control">
            <label className="label font-bold text-sm">Puesto</label>
            <input
              type="text"
              className="input input-bordered w-full"
              value={contactPosition}
              onChange={(e) => setContactPosition(e.target.value)}
              placeholder="Ej. Gerente de Marketing"
            />
          </div>

          <div className="form-control">
            <label className="label font-bold text-sm">Teléfono</label>
            <input
              type="tel"
              className="input input-bordered w-full"
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              placeholder="Ej. +52 55..."
            />
          </div>

          <div className="form-control">
            <label className="label font-bold text-sm">Correo Electrónico</label>
            <input
              type="email"
              className="input input-bordered w-full"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              placeholder="Ej. juan@empresa.com"
            />
          </div>

          <div className="form-control md:col-span-2">
            <label className="label font-bold text-sm">Descripción (Opcional)</label>
            <textarea
              className="textarea textarea-bordered h-20"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Breve descripción del proyecto..."
            />
          </div>
        </div>

        <div className="mt-8 flex justify-end gap-3">
          <button className="btn btn-ghost" onClick={onClose} disabled={saving}>
            Cancelar
          </button>
          <button className="btn btn-primary" onClick={handleSave} disabled={saving || !name.trim()}>
            {saving ? "Guardando..." : "Guardar Proyecto"}
          </button>
        </div>
      </div>
    </div>
  );
};

const ProjectsPage = () => {
  const { projectTypes } = useProjectTypes();
  const { statuses } = useStatuses();
  const { projectStatuses } = useProjectStatuses();
  const { accounts } = useAccounts();
  const { user, isAdmin, isTeam } = useAuth();
  const canManageProjects = isAdmin || isTeam || user?.role === "team";

  const [showArchived, setShowArchived] = useState(false);
  const { projects, setProjects, loading } = useProjects({
    archived: canManageProjects && showArchived,
  });
  
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedType = searchParams.get("type") || "all";
  const [searchQuery, setSearchQuery] = useState("");

  const [editingProject, setEditingProject] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [viewMode, setViewMode] = useState(() => localStorage.getItem("project_view_mode") || "grid");

  useEffect(() => {
    localStorage.setItem("project_view_mode", viewMode);
  }, [viewMode]);

  useEffect(() => {
    if (searchParams.get("new") === "1" && canManageProjects) {
      setShowArchived(false);
      setEditingProject(null);
      setIsModalOpen(true);
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.delete("new");
          return next;
        },
        { replace: true }
      );
    }
  }, [searchParams, setSearchParams, canManageProjects]);

  const handleSelectType = (typeName) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (!typeName || typeName === "all") {
        next.delete("type");
      } else {
        next.set("type", typeName);
      }
      return next;
    }, { replace: true });
  };

  const handleToggleType = (typeName) => {
    if (selectedType.toLowerCase() === (typeName || "").toLowerCase()) {
      handleSelectType("all");
    } else {
      handleSelectType(typeName);
    }
  };

  // Derive "done" task statuses to calculate progress
  const doneStatuses = useMemo(() => {
    const fromCategory = (statuses || []).filter((s) => s.category === "done").map((s) => s.name);
    if (fromCategory.length > 0) return fromCategory;

    const commonDoneRegex = /^(completad|terminad|finalizad|listo|hecho|done|closed|cerrad)/i;
    const fallback = (statuses || []).filter((s) => commonDoneRegex.test(s.name?.trim() || "")).map((s) => s.name);
    if (fallback.length > 0) return fallback;

    return ["Completado", "Completada", "Terminado", "Terminada", "Finalizado", "Finalizada", "Listo", "Hecho", "Done"];
  }, [statuses]);

  // Filter projects by Project Type and Search Query
  const filteredProjects = useMemo(() => {
    return projects.filter((project) => {
      // 1. Filter by Project Type
      if (selectedType && selectedType !== "all") {
        const pType = (project.projectType || "General").trim().toLowerCase();
        if (pType !== selectedType.trim().toLowerCase()) {
          return false;
        }
      }

      // 2. Filter by Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchName = project.name?.toLowerCase().includes(q);
        const matchKey = project.projectKey?.toLowerCase().includes(q);
        const matchType = (project.projectType || "General").toLowerCase().includes(q);
        const matchDesc = project.description?.toLowerCase().includes(q);
        const matchObj = project.objective?.toLowerCase().includes(q);
        const matchContact = project.contact?.name?.toLowerCase().includes(q);
        const matchAssignee = project.assignedTo?.toLowerCase().includes(q);
        if (!matchName && !matchKey && !matchType && !matchDesc && !matchObj && !matchContact && !matchAssignee) {
          return false;
        }
      }

      return true;
    });
  }, [projects, selectedType, searchQuery]);

  const handleArchive = async (id) => {
    if (!window.confirm("¿Estás seguro de que deseas archivar este proyecto? Sus tareas activas también se archivarán y podrás restaurarlo desde la vista de Archivados.")) return;
    try {
      const res = await api.delete(`/projects/${id}`);
      const count = res.data?.archivedTasksCount || 0;
      setProjects((prev) => prev.filter((p) => p._id !== id));
      window.dispatchEvent(new CustomEvent("thinkboard:notes-updated"));
      window.dispatchEvent(new CustomEvent("thinkboard:projects-updated"));
      toast.success(
        count > 0
          ? `Proyecto archivado junto con ${count} ${count === 1 ? "tarea" : "tareas"}`
          : "Proyecto archivado"
      );
    } catch {
      toast.error("Error al archivar el proyecto");
    }
  };

  const handleRestore = async (id) => {
    try {
      const res = await api.patch(`/projects/${id}/restore`);
      const count = res.data?.restoredTasksCount || 0;
      setProjects((prev) => prev.filter((p) => p._id !== id));
      window.dispatchEvent(new CustomEvent("thinkboard:notes-updated"));
      window.dispatchEvent(new CustomEvent("thinkboard:projects-updated"));
      toast.success(
        count > 0
          ? `Proyecto restaurado junto con ${count} ${count === 1 ? "tarea" : "tareas"}`
          : "Proyecto restaurado"
      );
    } catch {
      toast.error("Error al restaurar el proyecto");
    }
  };

  const handleSave = (savedProject, isNew) => {
    if (isNew) {
      setProjects((prev) => [savedProject, ...prev]);
    } else {
      setProjects((prev) => prev.map((p) => (p._id === savedProject._id ? savedProject : p)));
    }
    window.dispatchEvent(new CustomEvent("thinkboard:projects-updated"));
    setIsModalOpen(false);
  };

  const openNewModal = () => {
    setEditingProject(null);
    setIsModalOpen(true);
  };

  const openEditModal = (project) => {
    setEditingProject(project);
    setIsModalOpen(true);
  };

  const effectiveViewMode = showArchived && viewMode === "kanban" ? "grid" : viewMode;

  const viewProps = {
    projects: filteredProjects,
    setProjects,
    projectStatuses,
    doneStatuses,
    accounts,
    canManageProjects,
    openEditModal,
    handleArchive,
    handleRestore,
    isArchivedView: showArchived,
    onFilterByType: handleToggleType,
    selectedType
  };

  return (
    <div className="min-h-full bg-canvas flex flex-col pb-12">
      <div className="w-full px-3 sm:px-6 py-6 flex-1">
        
        {/* Header */}
        <div className="mb-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
              <Link to="/" className="btn btn-ghost btn-sm gap-1 text-on-surface-variant hover:text-base-content self-start sm:self-auto -ml-2 sm:ml-0">
                <ArrowLeftIcon className="h-4 w-4" />
                Volver
              </Link>
              
              <div className="flex flex-col gap-0.5">
                <h1 className="font-display text-2xl sm:text-3xl font-bold flex items-center gap-2.5 text-base-content">
                  <div className="p-1.5 bg-primary/10 rounded-xl lg:bg-transparent lg:p-0 text-primary lg:text-inherit">
                    <FolderKeyIcon className="size-6 sm:size-7 lg:size-8" />
                  </div>
                  Proyectos
                </h1>
                <p className="text-on-surface-variant text-sm mt-1">
                  Administra los proyectos disponibles en el tablero.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between lg:justify-end gap-2 sm:gap-3 w-full lg:w-auto flex-wrap">
              {canManageProjects && (
                <button
                  type="button"
                  onClick={() => {
                    setShowArchived((prev) => !prev);
                    handleSelectType("all");
                    setSearchQuery("");
                  }}
                  className={`btn btn-sm h-10 lg:h-10 rounded-2xl gap-1.5 px-3.5 border transition-colors ${
                    showArchived
                      ? "bg-primary text-primary-content border-primary"
                      : "bg-base-100 hover:bg-base-200 text-base-content/75 border-base-content/10"
                  }`}
                  title={showArchived ? "Volver a proyectos activos" : "Ver proyectos archivados"}
                >
                  {showArchived ? (
                    <>
                      <RotateCcwIcon className="size-4" />
                      <span>Ver activos</span>
                    </>
                  ) : (
                    <>
                      <ArchiveIcon className="size-4" />
                      <span>Archivados</span>
                    </>
                  )}
                </button>
              )}

              <div className="flex bg-base-100 rounded-2xl border border-base-content/10 shadow-sm p-1">
                <button 
                  className={`btn btn-sm border-none rounded-xl px-3 ${effectiveViewMode === "grid" ? "bg-primary text-primary-content hover:bg-primary shadow-sm" : "bg-transparent text-base-content/60 hover:bg-base-200"}`}
                  onClick={() => setViewMode("grid")}
                  title="Vista de Tarjetas"
                >
                  <LayoutGridIcon className="size-4" />
                </button>
                <button 
                  className={`btn btn-sm border-none rounded-xl px-3 ${effectiveViewMode === "list" ? "bg-primary text-primary-content hover:bg-primary shadow-sm" : "bg-transparent text-base-content/60 hover:bg-base-200"}`}
                  onClick={() => setViewMode("list")}
                  title="Vista de Lista"
                >
                  <ListIcon className="size-4" />
                </button>
                {!showArchived && (
                  <button 
                    className={`btn btn-sm border-none rounded-xl px-3 ${viewMode === "kanban" ? "bg-primary text-primary-content hover:bg-primary shadow-sm" : "bg-transparent text-base-content/60 hover:bg-base-200"}`}
                    onClick={() => setViewMode("kanban")}
                    title="Vista Kanban"
                  >
                    <ColumnsIcon className="size-4" />
                  </button>
                )}
              </div>

              {canManageProjects && !showArchived && (
                <button onClick={openNewModal} className="btn btn-primary shadow-lg shadow-primary/20 rounded-2xl px-6 h-12 lg:h-10">
                  <PlusIcon className="size-5 -mr-1" />
                  <span className="hidden sm:inline">Nuevo Proyecto</span>
                  <span className="sm:hidden font-semibold">+ Nuevo</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Archived View Notice */}
        {showArchived && (
          <div
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3 mb-6 rounded-xl border"
            style={{
              backgroundColor: "var(--tb-warning-container)",
              color: "var(--tb-on-warning-container)",
              borderColor: "color-mix(in srgb, var(--tb-warning) 35%, transparent)",
            }}
            role="status"
          >
            <div className="flex items-center gap-2 text-xs sm:text-sm font-medium">
              <ArchiveIcon className="size-4 shrink-0" style={{ color: "var(--tb-warning)" }} />
              <span>
                Mostrando proyectos archivados. Puedes restaurar cualquiera para reactivarlo junto con sus tareas archivadas.
              </span>
            </div>
          </div>
        )}

        {/* Project Filters Toolbar */}
        {!loading && projects.length > 0 && (
          <ProjectFilters
            projectTypes={projectTypes}
            projects={projects}
            selectedType={selectedType}
            onSelectType={handleSelectType}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            totalProjects={projects.length}
            filteredCount={filteredProjects.length}
          />
        )}

        {/* Content */}
        {loading ? (
          <div className="flex items-center justify-center py-20 text-base-content/50">
            <span className="loading loading-spinner loading-lg text-primary"></span>
          </div>
        ) : projects.length === 0 ? (
          <div className="text-center py-20 px-4">
            <div className="bg-base-100 inline-block p-8 rounded-3xl border border-base-content/10 shadow-xl">
              {showArchived ? (
                <>
                  <ArchiveIcon className="size-16 mx-auto text-base-content/20 mb-4" />
                  <h3 className="text-xl font-bold mb-2">No hay proyectos archivados</h3>
                  <p className="text-base-content/60 max-w-md mx-auto mb-6">
                    Cuando archives un proyecto, aparecerá aquí para que puedas consultarlo o restaurarlo cuando lo necesites.
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowArchived(false)}
                    className="btn btn-primary"
                  >
                    <RotateCcwIcon className="size-4" /> Ver proyectos activos
                  </button>
                </>
              ) : (
                <>
                  <FolderKeyIcon className="size-16 mx-auto text-base-content/20 mb-4" />
                  <h3 className="text-xl font-bold mb-2">No hay proyectos todavía</h3>
                  <p className="text-base-content/60 max-w-md mx-auto mb-6">
                    Crea un proyecto para empezar a agrupar y organizar las tareas por clientes o iniciativas.
                  </p>
                  {canManageProjects && (
                    <button onClick={openNewModal} className="btn btn-primary">
                      <PlusIcon className="size-5" /> Crear el primer proyecto
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="text-center py-16 px-4">
            <div className="bg-base-100 inline-block p-8 rounded-3xl border border-base-content/10 shadow-sm max-w-md w-full">
              <div className="p-3 bg-primary/10 text-primary rounded-2xl w-fit mx-auto mb-3">
                <LayersIcon className="size-8" />
              </div>
              <h3 className="text-lg font-bold text-base-content mb-1">
                No se encontraron proyectos
              </h3>
              <p className="text-sm text-base-content/60 mb-6">
                {selectedType !== "all"
                  ? `No hay proyectos asignados al tipo "${selectedType}".`
                  : "No hay proyectos que coincidan con la búsqueda."}
              </p>
              <button
                type="button"
                onClick={() => {
                  handleSelectType("all");
                  setSearchQuery("");
                }}
                className="btn btn-sm btn-primary rounded-xl"
              >
                Mostrar todos los proyectos
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-2">
            {effectiveViewMode === "grid" && <ProjectGridView {...viewProps} />}
            {effectiveViewMode === "list" && <ProjectListView {...viewProps} />}
            {effectiveViewMode === "kanban" && <ProjectKanbanView {...viewProps} />}
          </div>
        )}
      </div>

      {isModalOpen && (
        <EditProjectModal 
          project={editingProject} 
          onSave={handleSave} 
          onClose={() => setIsModalOpen(false)} 
        />
      )}
    </div>
  );
};

export default ProjectsPage;
