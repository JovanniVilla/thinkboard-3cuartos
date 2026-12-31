import { useState, useMemo, useEffect, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import {
  HomeIcon,
  FolderKeyIcon,
  FolderIcon,
  LayersIcon,
  SearchIcon,
  ChevronsLeftIcon,
  PlusIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  ArrowUpRightIcon,
  SettingsIcon,
  UserRoundCogIcon,
  XIcon,
} from "lucide-react";
import { useAuth } from "../lib/AuthContext";
import { useTheme } from "../lib/ThemeContext";
import { useProjects } from "../lib/useProjects";
import { useProjectTypes } from "../lib/useProjectTypes";
import { getPillColors } from "../lib/colorUtils";

const PANEL_OPEN_STORAGE_KEY = "tb_sidebar_projects_open";
const EXPANDED_TYPES_STORAGE_KEY = "tb_sidebar_expanded_types";

const normalizeText = (value = "") => value.trim().toLowerCase();

const Sidebar = ({ mobileOpen = false, onCloseMobile = () => {} }) => {
  const { user, isAdmin } = useAuth();
  const { isDark } = useTheme();
  const { projects, loading: projectsLoading } = useProjects();
  const { projectTypes, loading: typesLoading } = useProjectTypes();
  const location = useLocation();
  const navigate = useNavigate();

  const isClient = user?.role === "client";
  const canManageProjects = isAdmin || user?.role === "team";

  const isHomeRoute = location.pathname === "/";
  const isProjectsRoute =
    location.pathname === "/projects" ||
    location.pathname.startsWith("/projects/");

  const projectRouteMatch = location.pathname.match(/^\/projects\/([^/]+)/);
  const homeSearchParams = new URLSearchParams(location.search);
  const activeProjectId = projectRouteMatch
    ? projectRouteMatch[1]
    : isHomeRoute
      ? homeSearchParams.get("projectId")
      : null;

  const activeTypeParam =
    location.pathname === "/projects" ? homeSearchParams.get("type") : null;

  const [panelOpen, setPanelOpen] = useState(() => {
    try {
      const saved = localStorage.getItem(PANEL_OPEN_STORAGE_KEY);
      return saved === null ? true : saved === "true";
    } catch {
      return true;
    }
  });

  const [expandedTypes, setExpandedTypes] = useState(() => {
    try {
      const saved = localStorage.getItem(EXPANDED_TYPES_STORAGE_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const searchInputRef = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem(PANEL_OPEN_STORAGE_KEY, String(panelOpen));
    } catch {
      // Ignore storage errors
    }
  }, [panelOpen]);

  useEffect(() => {
    try {
      localStorage.setItem(
        EXPANDED_TYPES_STORAGE_KEY,
        JSON.stringify(expandedTypes)
      );
    } catch {
      // Ignore storage errors
    }
  }, [expandedTypes]);

  useEffect(() => {
    if (searchOpen && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [searchOpen]);

  useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        onCloseMobile();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileOpen, onCloseMobile]);

  const allGroups = useMemo(() => {
    const map = new Map();

    const sortedTypes = [...(projectTypes || [])].sort((a, b) => {
      const orderDiff = (a.order ?? 0) - (b.order ?? 0);
      if (orderDiff !== 0) return orderDiff;
      return (a.name || "").localeCompare(b.name || "", "es", {
        sensitivity: "base",
      });
    });

    sortedTypes.forEach((pt) => {
      const cleanName = (pt.name || "").trim();
      if (!cleanName) return;
      const key = normalizeText(cleanName);
      if (!map.has(key)) {
        map.set(key, {
          key,
          name: cleanName,
          color: pt.color || "#3B82F6",
          order: pt.order ?? 0,
          projects: [],
        });
      }
    });

    (projects || []).forEach((project) => {
      const typeName = (project.projectType || "General").trim() || "General";
      const key = normalizeText(typeName);
      if (!map.has(key)) {
        map.set(key, {
          key,
          name: typeName,
          color: "#747686",
          order: 9999,
          projects: [],
        });
      }
      map.get(key).projects.push(project);
    });

    const groups = Array.from(map.values()).sort((a, b) => {
      const orderDiff = (a.order ?? 0) - (b.order ?? 0);
      if (orderDiff !== 0) return orderDiff;
      return a.name.localeCompare(b.name, "es", { sensitivity: "base" });
    });

    groups.forEach((group) => {
      group.projects.sort((a, b) =>
        (a.name || "").localeCompare(b.name || "", "es", {
          sensitivity: "base",
        })
      );
    });

    return groups;
  }, [projectTypes, projects]);

  const groupedProjects = useMemo(() => {
    const query = normalizeText(searchQuery);
    if (!query) return allGroups;

    return allGroups
      .map((group) => {
        const groupMatches = normalizeText(group.name).includes(query);
        if (groupMatches) return group;

        const matchingProjects = group.projects.filter((project) => {
          const nameMatches = normalizeText(project.name || "").includes(query);
          const keyMatches = normalizeText(project.projectKey || "").includes(
            query
          );
          return nameMatches || keyMatches;
        });

        return { ...group, projects: matchingProjects };
      })
      .filter((group) => group.projects.length > 0);
  }, [allGroups, searchQuery]);

  // Auto-expand the group containing the active project
  useEffect(() => {
    if (!activeProjectId || allGroups.length === 0) return;
    const ownerGroup = allGroups.find((group) =>
      group.projects.some((project) => project._id === activeProjectId)
    );
    if (!ownerGroup) return;

    setExpandedTypes((prev) => {
      if (prev[ownerGroup.key] === true) return prev;
      return { ...prev, [ownerGroup.key]: true };
    });
  }, [activeProjectId, allGroups]);

  const isGroupExpanded = (group) => {
    if (searchQuery.trim()) return true;
    if (Object.prototype.hasOwnProperty.call(expandedTypes, group.key)) {
      return Boolean(expandedTypes[group.key]);
    }
    return group.projects.length > 0;
  };

  const handleToggleGroup = (group) => {
    const currentlyExpanded = isGroupExpanded(group);
    setExpandedTypes((prev) => ({
      ...prev,
      [group.key]: !currentlyExpanded,
    }));
  };

  const handleGoHome = () => {
    navigate("/");
    onCloseMobile();
  };

  const handleToggleProjectsPanel = (isMobileDrawer = false) => {
    if (isMobileDrawer) {
      if (!isClient) {
        navigate("/projects");
        onCloseMobile();
      }
      return;
    }
    setPanelOpen((prev) => !prev);
  };

  const handleToggleSearch = () => {
    setSearchOpen((prev) => {
      if (prev) setSearchQuery("");
      return !prev;
    });
  };

  const renderRail = (isMobileDrawer = false) => (
    <nav
      aria-label="Navegación principal"
      className={`w-14 shrink-0 flex flex-col items-center py-3 gap-2 select-none h-full ${
        isDark
          ? "bg-[#0F1B4C] border-r border-outline-subtle text-[#DCE1FF]"
          : "bg-[#0037B0] text-white"
      }`}
    >
      {/* 1. Tareas (Home) */}
      <button
        type="button"
        onClick={handleGoHome}
        title="Tareas"
        aria-label="Tareas"
        aria-current={isHomeRoute ? "page" : undefined}
        className={`w-10 h-10 rounded-lg flex items-center justify-center transition-all duration-120 ease-out ${
          isHomeRoute
            ? isDark
              ? "bg-primary text-[#002682] shadow-sm"
              : "bg-white text-[#0037B0] shadow-sm"
            : isDark
              ? "text-[#DCE1FF]/70 hover:text-white hover:bg-white/10"
              : "text-white/80 hover:text-white hover:bg-white/15"
        }`}
      >
        <HomeIcon className="size-5" />
      </button>

      {/* 2. Proyectos */}
      <button
        type="button"
        onClick={() => handleToggleProjectsPanel(isMobileDrawer)}
        title="Proyectos"
        aria-label="Proyectos"
        aria-expanded={isMobileDrawer ? true : panelOpen}
        aria-current={isProjectsRoute ? "page" : undefined}
        className={`w-10 h-10 rounded-lg flex items-center justify-center transition-all duration-120 ease-out ${
          isProjectsRoute
            ? isDark
              ? "bg-primary text-[#002682] shadow-sm"
              : "bg-white text-[#0037B0] shadow-sm"
            : !isMobileDrawer && panelOpen
              ? isDark
                ? "bg-white/15 text-white ring-1 ring-white/25"
                : "bg-white/20 text-white ring-1 ring-white/30"
              : isDark
                ? "text-[#DCE1FF]/70 hover:text-white hover:bg-white/10"
                : "text-white/80 hover:text-white hover:bg-white/15"
        }`}
      >
        <FolderKeyIcon className="size-5" />
      </button>

      {/* Bottom utility links */}
      <div className="mt-auto flex flex-col items-center gap-2 pt-2 border-t border-white/15 w-9">
        {isAdmin && (
          <Link
            to="/board-settings"
            onClick={onCloseMobile}
            title="Gestión del Tablero"
            aria-label="Gestión del Tablero"
            className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors duration-120 ${
              isDark
                ? "text-[#DCE1FF]/70 hover:text-white hover:bg-white/10"
                : "text-white/80 hover:text-white hover:bg-white/15"
            }`}
          >
            <SettingsIcon className="size-4" />
          </Link>
        )}
        <Link
          to="/profile"
          onClick={onCloseMobile}
          title="Configuración de perfil"
          aria-label="Configuración de perfil"
          className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors duration-120 ${
            isDark
              ? "text-[#DCE1FF]/70 hover:text-white hover:bg-white/10"
              : "text-white/80 hover:text-white hover:bg-white/15"
          }`}
        >
          <UserRoundCogIcon className="size-4" />
        </Link>
      </div>
    </nav>
  );

  const renderProjectsPanel = () => (
    <aside
      aria-label="Lista de proyectos por tipo"
      className="w-64 shrink-0 bg-base-100 border-r border-outline-subtle flex flex-col h-full min-h-0"
    >
      {/* Header */}
      <div className="h-14 px-3 border-b border-outline-subtle flex items-center justify-between gap-1 shrink-0">
        {!isClient ? (
          <Link
            to="/projects"
            onClick={onCloseMobile}
            className="font-display font-bold text-[18px] text-base-content hover:text-primary tracking-[-0.01em] truncate transition-colors duration-120"
          >
            Proyectos
          </Link>
        ) : (
          <span className="font-display font-bold text-[18px] text-base-content tracking-[-0.01em] truncate">
            Proyectos
          </span>
        )}

        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={handleToggleSearch}
            title="Buscar proyectos"
            aria-label="Buscar proyectos"
            aria-pressed={searchOpen}
            className={`w-7 h-7 rounded-md flex items-center justify-center transition-colors duration-120 ${
              searchOpen
                ? "bg-primary-tint text-on-primary-tint"
                : "text-on-surface-variant hover:bg-surface-low hover:text-base-content"
            }`}
          >
            <SearchIcon className="size-4" />
          </button>

          <button
            type="button"
            onClick={() => setPanelOpen(false)}
            title="Ocultar panel"
            aria-label="Ocultar panel"
            className="hidden lg:inline-flex w-7 h-7 rounded-md items-center justify-center text-on-surface-variant hover:bg-surface-low hover:text-base-content transition-colors duration-120"
          >
            <ChevronsLeftIcon className="size-4" />
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            title="Cerrar menú"
            aria-label="Cerrar menú"
            className="lg:hidden inline-flex w-7 h-7 rounded-md items-center justify-center text-on-surface-variant hover:bg-surface-low hover:text-base-content transition-colors duration-120"
          >
            <XIcon className="size-4" />
          </button>

          {canManageProjects && (
            <Link
              to="/projects?new=1"
              onClick={onCloseMobile}
              title="Nuevo proyecto"
              aria-label="Nuevo proyecto"
              className="ml-0.5 w-7 h-7 rounded-md border border-outline-subtle bg-base-100 hover:bg-surface-low hover:border-primary/40 hover:text-primary text-on-surface-variant flex items-center justify-center transition-colors duration-120"
            >
              <PlusIcon className="size-4" />
            </Link>
          )}
        </div>
      </div>

      {/* Inline Search */}
      {searchOpen && (
        <div className="px-2.5 py-2 border-b border-outline-subtle shrink-0">
          <div className="relative flex items-center">
            <SearchIcon className="size-3.5 text-on-surface-variant absolute left-2.5 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar proyecto o tipo..."
              className="w-full h-8 pl-8 pr-7 text-xs bg-surface-low border border-outline-subtle rounded-md text-base-content placeholder:text-on-surface-variant/70 focus:outline-none focus:border-primary transition-colors duration-120"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                title="Limpiar búsqueda"
                aria-label="Limpiar búsqueda"
                className="absolute right-1.5 w-5 h-5 rounded flex items-center justify-center text-on-surface-variant hover:text-base-content hover:bg-surface-mid"
              >
                <XIcon className="size-3" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Scrollable Tree Content */}
      <div className="flex-1 overflow-y-auto px-2 py-2 space-y-1 min-h-0">
        {/* Top Overview Row */}
        {!isClient ? (
          <Link
            to="/projects"
            onClick={onCloseMobile}
            className={`flex items-center gap-2 px-2 py-1.5 rounded-md text-[13px] transition-colors duration-120 ${
              location.pathname === "/projects" && !activeTypeParam
                ? "bg-primary-tint text-on-primary-tint font-semibold"
                : "text-on-surface-variant hover:bg-surface-low hover:text-base-content font-medium"
            }`}
          >
            <LayersIcon className="size-4 shrink-0" />
            <span className="truncate flex-1">Todos los proyectos</span>
            <span className="tb-tabular text-[11px] font-medium px-1.5 py-0.5 rounded-full bg-surface-mid text-on-surface-variant shrink-0">
              {projects.length}
            </span>
          </Link>
        ) : (
          <Link
            to="/"
            onClick={onCloseMobile}
            className={`flex items-center gap-2 px-2 py-1.5 rounded-md text-[13px] transition-colors duration-120 ${
              isHomeRoute && !activeProjectId
                ? "bg-primary-tint text-on-primary-tint font-semibold"
                : "text-on-surface-variant hover:bg-surface-low hover:text-base-content font-medium"
            }`}
          >
            <HomeIcon className="size-4 shrink-0" />
            <span className="truncate flex-1">Todas las tareas</span>
          </Link>
        )}

        <div className="border-t border-outline-subtle/70 my-1.5" />

        {/* Loading Skeleton */}
        {projectsLoading || typesLoading ? (
          <div className="space-y-1.5 px-1 pt-1">
            {[1, 2, 3, 4].map((item) => (
              <div
                key={item}
                className="h-7 rounded-md bg-surface-low animate-pulse"
              />
            ))}
          </div>
        ) : searchQuery.trim() && groupedProjects.length === 0 ? (
          <div className="px-3 py-6 text-center space-y-2">
            <p className="text-xs text-on-surface-variant">Sin resultados</p>
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="text-xs font-semibold text-primary hover:underline"
            >
              Limpiar búsqueda
            </button>
          </div>
        ) : (
          <div className="space-y-1">
            {groupedProjects.map((group) => {
              const expanded = isGroupExpanded(group);
              const typeColors = getPillColors(group.color, isDark);
              const isTypeActive =
                Boolean(activeTypeParam) &&
                normalizeText(activeTypeParam) === group.key;

              return (
                <div key={group.key}>
                  {/* Group Header */}
                  <div
                    role="button"
                    tabIndex={0}
                    aria-expanded={expanded}
                    onClick={() => handleToggleGroup(group)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        handleToggleGroup(group);
                      }
                    }}
                    className={`group/type flex items-center gap-1.5 px-1.5 py-1.5 rounded-md cursor-pointer transition-colors duration-120 ${
                      isTypeActive
                        ? "bg-primary-tint/70 text-on-primary-tint"
                        : "hover:bg-surface-low text-base-content"
                    }`}
                  >
                    {expanded ? (
                      <ChevronDownIcon className="size-3.5 text-on-surface-variant shrink-0" />
                    ) : (
                      <ChevronRightIcon className="size-3.5 text-on-surface-variant shrink-0" />
                    )}

                    <span
                      className="w-5 h-5 rounded-md flex items-center justify-center shrink-0 border"
                      style={{
                        backgroundColor: typeColors.bg,
                        borderColor: typeColors.border,
                      }}
                    >
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: typeColors.dot }}
                      />
                    </span>

                    <span className="text-[13px] font-semibold truncate flex-1">
                      {group.name}
                    </span>

                    {!isClient && (
                      <Link
                        to={`/projects?type=${encodeURIComponent(group.name)}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onCloseMobile();
                        }}
                        title={`Ver proyectos de tipo ${group.name}`}
                        aria-label={`Ver proyectos de tipo ${group.name}`}
                        className="w-5 h-5 rounded flex items-center justify-center text-on-surface-variant hover:text-primary hover:bg-surface-mid opacity-0 group-hover/type:opacity-100 focus:opacity-100 transition-opacity duration-120 shrink-0"
                      >
                        <ArrowUpRightIcon className="size-3.5" />
                      </Link>
                    )}

                    <span className="tb-tabular text-[11px] font-medium px-1.5 py-0.5 rounded-full bg-surface-mid text-on-surface-variant shrink-0">
                      {group.projects.length}
                    </span>
                  </div>

                  {/* Nested Projects */}
                  {expanded && (
                    <div className="mt-0.5 ml-3 pl-2.5 border-l border-outline-subtle/70 space-y-0.5">
                      {group.projects.length === 0 ? (
                        <p className="px-2 py-1 text-xs italic text-on-surface-variant/70">
                          Sin proyectos
                        </p>
                      ) : (
                        group.projects.map((project) => {
                          const projColors = getPillColors(
                            project.color,
                            isDark
                          );
                          const isProjectActive =
                            activeProjectId === project._id;
                          const targetUrl = isClient
                            ? `/?projectId=${project._id}`
                            : `/projects/${project._id}`;

                          return (
                            <Link
                              key={project._id}
                              to={targetUrl}
                              onClick={onCloseMobile}
                              title={project.name}
                              aria-current={
                                isProjectActive ? "page" : undefined
                              }
                              className={`flex items-center gap-2 px-2 py-1.5 rounded-md text-[13px] transition-colors duration-120 ${
                                isProjectActive
                                  ? "bg-primary-tint text-on-primary-tint font-semibold"
                                  : "text-base-content/85 hover:bg-surface-low hover:text-base-content"
                              }`}
                            >
                              <FolderIcon
                                className="size-4 shrink-0"
                                style={{
                                  color: projColors.dot,
                                  fill: projColors.bg,
                                }}
                              />
                              <span className="truncate flex-1">
                                {project.name}
                              </span>
                              {typeof project.taskCount === "number" &&
                                project.taskCount > 0 && (
                                  <span className="tb-tabular text-[11px] text-on-surface-variant/80 shrink-0">
                                    {project.taskCount}
                                  </span>
                                )}
                            </Link>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer */}
      {canManageProjects && (
        <div className="border-t border-outline-subtle p-2 shrink-0">
          <Link
            to="/projects?new=1"
            onClick={onCloseMobile}
            className="flex items-center gap-2 w-full px-2.5 py-1.5 rounded-md text-[13px] font-medium text-on-surface-variant hover:text-primary hover:bg-surface-low transition-colors duration-120"
          >
            <PlusIcon className="size-4 shrink-0" />
            <span>Nuevo proyecto</span>
          </Link>
        </div>
      )}
    </aside>
  );

  return (
    <>
      {/* Desktop Persistent Dual-Pane Sidebar */}
      <div className="hidden lg:flex h-full shrink-0">
        {renderRail(false)}
        {panelOpen && renderProjectsPanel()}
      </div>

      {/* Mobile / Tablet Off-Canvas Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative flex h-full max-w-[calc(100vw-2rem)] shadow-2xl z-10">
            {renderRail(true)}
            {renderProjectsPanel()}
          </div>
        </div>
      )}
    </>
  );
};

export default Sidebar;
