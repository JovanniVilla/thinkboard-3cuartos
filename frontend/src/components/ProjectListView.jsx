import { useState, useMemo } from "react";
import { useNavigate } from "react-router";
import { PenIcon, ArchiveIcon, RotateCcwIcon, LinkIcon, FolderIcon, ArrowUpDownIcon, ArrowUpIcon, ArrowDownIcon, UserIcon } from "lucide-react";
import { isTaskCompleted } from "../lib/utils";
import { useAuth } from "../lib/AuthContext";
import { useTheme } from "../lib/ThemeContext";
import { getStatusPill } from "../lib/colorUtils";

const getInitials = (name = "") => {
  if (!name || name === "Sin asignar") return "?";
  return name.split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase();
};

const ProjectListView = ({
  projects,
  projectStatuses,
  doneStatuses,
  accounts = [],
  canManageProjects,
  openEditModal,
  handleArchive,
  handleRestore,
  isArchivedView = false,
  onFilterByType,
}) => {
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  const { isDark } = useTheme();

  const getUserColor = (userName) => {
    if (!userName || userName === "Sin asignar") return null;
    const normalized = userName.trim().toLowerCase();
    if (currentUser?.name?.trim().toLowerCase() === normalized && currentUser?.color) {
      return currentUser.color;
    }
    const found = accounts.find((a) => a.name?.trim().toLowerCase() === normalized);
    return found?.color || "#3B82F6";
  };

  const getStatusColor = (statusName) => {
    const s = projectStatuses.find(p => p.name === statusName);
    return s ? s.color : "#6B7280";
  };

  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'ascending' });

  const requestSort = (key) => {
    let direction = 'ascending';
    if (sortConfig.key === key && sortConfig.direction === 'ascending') {
      direction = 'descending';
    }
    setSortConfig({ key, direction });
  };

  const sortedProjects = useMemo(() => {
    let sortableProjects = [...projects];
    if (sortConfig.key !== null) {
      sortableProjects.sort((a, b) => {
        let aVal = a[sortConfig.key];
        let bVal = b[sortConfig.key];
        
        if (sortConfig.key === 'progress') {
           const aTotal = a.taskCount || 0;
           const aCompleted = a.noteStatuses ? a.noteStatuses.filter(s => isTaskCompleted(s, doneStatuses)).length : 0;
           aVal = aTotal > 0 ? (aCompleted / aTotal) : 0;
           
           const bTotal = b.taskCount || 0;
           const bCompleted = b.noteStatuses ? b.noteStatuses.filter(s => isTaskCompleted(s, doneStatuses)).length : 0;
           bVal = bTotal > 0 ? (bCompleted / bTotal) : 0;
        }

        if (aVal === null || aVal === undefined) aVal = "";
        if (bVal === null || bVal === undefined) bVal = "";

        if (typeof aVal === 'string') aVal = aVal.toLowerCase();
        if (typeof bVal === 'string') bVal = bVal.toLowerCase();

        if (aVal < bVal) {
          return sortConfig.direction === 'ascending' ? -1 : 1;
        }
        if (aVal > bVal) {
          return sortConfig.direction === 'ascending' ? 1 : -1;
        }
        return 0;
      });
    }
    return sortableProjects;
  }, [projects, sortConfig, doneStatuses]);

  const getSortIcon = (columnName) => {
    if (sortConfig.key !== columnName) {
      return <ArrowUpDownIcon className="size-3 ml-1 opacity-40 inline" />;
    }
    if (sortConfig.direction === 'ascending') {
      return <ArrowUpIcon className="size-3 ml-1 inline text-primary" />;
    }
    return <ArrowDownIcon className="size-3 ml-1 inline text-primary" />;
  };

  return (
    <div className="bg-base-100 rounded-lg border border-outline-subtle overflow-hidden">
      <div className="overflow-x-auto">
        <table className="table w-full">
          <thead>
            <tr className="bg-surface-low text-on-surface-variant text-[11px] uppercase tracking-[0.06em] border-b border-outline-subtle">
              <th className="font-bold py-3 w-4"></th>
              <th className={`font-bold py-3 cursor-pointer hover:bg-surface-mid transition-colors duration-120 select-none ${sortConfig.key === 'name' ? 'text-primary' : ''}`} onClick={() => requestSort('name')}>
                Proyecto {getSortIcon('name')}
              </th>
              <th className={`font-bold py-3 cursor-pointer hover:bg-surface-mid transition-colors duration-120 select-none ${sortConfig.key === 'status' ? 'text-primary' : ''}`} onClick={() => requestSort('status')}>
                Estado {getSortIcon('status')}
              </th>
              <th className={`font-bold py-3 cursor-pointer hover:bg-surface-mid transition-colors duration-120 select-none ${sortConfig.key === 'assignedTo' ? 'text-primary' : ''}`} onClick={() => requestSort('assignedTo')}>
                Responsable {getSortIcon('assignedTo')}
              </th>
              <th className={`font-bold py-3 cursor-pointer hover:bg-surface-mid transition-colors duration-120 select-none ${sortConfig.key === 'startDate' ? 'text-primary' : ''}`} onClick={() => requestSort('startDate')}>
                Fechas {getSortIcon('startDate')}
              </th>
              <th className={`font-bold py-3 cursor-pointer hover:bg-surface-mid transition-colors duration-120 select-none ${sortConfig.key === 'progress' ? 'text-primary' : ''}`} onClick={() => requestSort('progress')}>
                Progreso {getSortIcon('progress')}
              </th>
              <th className="font-bold py-3">Enlaces</th>
              {canManageProjects && <th className="font-bold py-3 text-right">Acciones</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-high">
            {sortedProjects.map((project) => {
              const statusColor = getStatusColor(project.status);
              const statusPill = getStatusPill(project.status || "En planeación", statusColor, isDark);
              const totalTasks = project.taskCount || 0;
              const completedTasks = project.noteStatuses ? project.noteStatuses.filter(s => isTaskCompleted(s, doneStatuses)).length : 0;
              const progress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

              return (
                <tr 
                  key={project._id} 
                  className="hover:bg-surface-low/70 cursor-pointer transition-colors duration-120 group"
                  onClick={() => navigate(`/projects/${project._id}`)}
                >
                  <td className="p-0 pl-2">
                    <div className="w-1.5 h-10 rounded-full" style={{ backgroundColor: project.color || "#0037B0" }} />
                  </td>
                  <td>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-base-content">{project.name}</span>
                      {isArchivedView && (
                        <span
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0"
                          style={{
                            backgroundColor: "var(--tb-warning-container)",
                            color: "var(--tb-on-warning-container)",
                          }}
                        >
                          <ArchiveIcon className="size-2.5" />
                          Archivado
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onFilterByType?.(project.projectType || "General");
                      }}
                      className="text-xs text-on-surface-variant hover:text-primary hover:underline truncate max-w-xs text-left block transition-colors duration-120"
                      title={`Filtrar por tipo: ${project.projectType || "General"}`}
                    >
                      {project.projectType || "General"}
                    </button>
                  </td>
                  <td>
                    <div 
                      className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap"
                      style={statusPill.style}
                    >
                      <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: statusPill.dotColor }} />
                      {project.status || "En planeación"}
                    </div>
                  </td>
                  <td>
                    {(() => {
                      const isAssigned = project.assignedTo && project.assignedTo !== "Sin asignar";
                      const userColor = getUserColor(project.assignedTo);
                      return (
                        <div className="flex items-center gap-2">
                          {isAssigned ? (
                            <div
                              className="rounded-full w-6 h-6 flex items-center justify-center text-[10px] font-bold text-white shadow-sm shrink-0"
                              style={{ backgroundColor: userColor }}
                            >
                              <span>{getInitials(project.assignedTo)}</span>
                            </div>
                          ) : (
                            <div className="bg-base-300 text-base-content/50 rounded-full w-6 h-6 flex items-center justify-center text-[10px] font-bold shrink-0">
                              <UserIcon className="size-3.5" />
                            </div>
                          )}
                          <span className="text-xs font-semibold">{project.assignedTo || "Sin asignar"}</span>
                        </div>
                      );
                    })()}
                  </td>
                  <td>
                    {(project.startDate || project.endDate) ? (
                      <span className="text-xs text-base-content/80 font-medium whitespace-nowrap">
                        {project.startDate ? new Date(project.startDate).toLocaleDateString() : "-"}
                        {" - "}
                        {project.endDate ? new Date(project.endDate).toLocaleDateString() : "-"}
                      </span>
                    ) : (
                      <span className="text-xs text-base-content/40">-</span>
                    )}
                  </td>
                  <td>
                    <div className="w-24">
                      <div className="flex items-center justify-between text-[10px] font-semibold mb-1 text-base-content/60">
                        <span>{completedTasks}/{totalTasks}</span>
                        <span>{progress}%</span>
                      </div>
                      <progress className="progress progress-primary w-full h-1.5" value={progress} max="100"></progress>
                    </div>
                  </td>
                  <td onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center gap-2">
                      {project.briefUrl ? (
                        <a href={project.briefUrl} target="_blank" rel="noopener noreferrer" className="btn btn-xs btn-ghost btn-square text-base-content/50 hover:text-primary" title="Ver Brief">
                          <LinkIcon className="size-3.5" />
                        </a>
                      ) : <div className="w-6" />}
                      {project.folderUrl ? (
                        <a href={project.folderUrl} target="_blank" rel="noopener noreferrer" className="btn btn-xs btn-ghost btn-square text-base-content/50 hover:text-primary" title="Carpeta Drive">
                          <FolderIcon className="size-3.5" />
                        </a>
                      ) : <div className="w-6" />}
                    </div>
                  </td>
                  {canManageProjects && (
                    <td className="text-right">
                      {isArchivedView ? (
                        <div className="flex justify-end gap-1">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRestore?.(project._id);
                            }}
                            className="btn btn-xs btn-primary gap-1 rounded-md"
                            title="Restaurar proyecto"
                          >
                            <RotateCcwIcon className="size-3.5" />
                            <span>Restaurar</span>
                          </button>
                        </div>
                      ) : (
                        <div className="flex justify-end gap-1 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                          <button 
                            type="button"
                            onClick={(e) => { e.stopPropagation(); openEditModal(project); }} 
                            className="btn btn-sm btn-ghost btn-square text-base-content/60 hover:text-primary"
                            title="Editar"
                          >
                            <PenIcon className="size-4" />
                          </button>
                          <button 
                            type="button"
                            onClick={(e) => { e.stopPropagation(); handleArchive?.(project._id); }} 
                            className="btn btn-sm btn-ghost btn-square text-base-content/60 hover:text-error"
                            title="Archivar proyecto"
                          >
                            <ArchiveIcon className="size-4" />
                          </button>
                        </div>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ProjectListView;
