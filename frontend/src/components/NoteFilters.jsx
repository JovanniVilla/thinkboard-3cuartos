import { useState } from "react";
import {
  SearchIcon,
  XIcon,
  ListIcon,
  Columns3Icon,
  FilterIcon,
  ArrowUpDownIcon,
  CheckCircle2Icon,
} from "lucide-react";

const NoteFilters = ({
  viewMode,
  setViewMode,
  searchQuery,
  setSearchQuery,
  selectedStatus,
  setSelectedStatus,
  selectedPriority,
  setSelectedPriority,
  selectedValue,
  setSelectedValue,
  selectedUser,
  setSelectedUser,
  selectedProject,
  setSelectedProject,
  showCompleted,
  setShowCompleted,
  showMyTasks,
  setShowMyTasks,
  sortBy,
  setSortBy,
  sortOrder,
  setSortOrder,
  statuses = [],
  priorities = [],
  values = [],
  users = [],
  projects = [],
  totalNotes = 0,
}) => {
  const [showMobileSearch, setShowMobileSearch] = useState(false);

  const toggleSortOrder = () => {
    setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    // Always sort by date when using this toggle to match the button text
    if (sortBy !== "createdAt") setSortBy("createdAt");
  };

  const hasActiveFilters = Boolean(
    selectedStatus || selectedPriority || selectedValue || selectedUser || selectedProject || showCompleted
  );

  const clearFilters = () => {
    setSelectedStatus("");
    setSelectedPriority("");
    if (setSelectedValue) setSelectedValue("");
    setSelectedUser("");
    setSelectedProject("");
    setShowCompleted(false);
  };

  return (
    <div className="bg-base-100 rounded-lg px-3 sm:px-4 py-2.5 border border-outline-subtle mb-3 w-full">
      <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
        
        {/* Left Side: Title and Electric Violet Count Pill */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <h2 className="font-display font-bold text-lg sm:text-[20px] leading-tight tracking-[-0.015em] text-base-content whitespace-nowrap">
            Tareas
          </h2>
          <span className="inline-flex items-center justify-center rounded-full bg-secondary text-secondary-content px-2.5 py-0.5 text-xs font-semibold tb-tabular leading-4">
            {totalNotes}
          </span>
          {selectedProject && (
            <div className="inline-flex items-center gap-1.5 rounded-full bg-primary-tint text-on-primary-tint border border-primary/25 text-xs font-semibold py-0.5 px-2.5">
              <span className="truncate max-w-[140px] sm:max-w-[220px]">
                {selectedProject === "Sin asignar"
                  ? "Sin proyecto"
                  : projects.find((p) => p._id === selectedProject)?.name || "Proyecto"}
              </span>
              <button
                type="button"
                onClick={() => setSelectedProject("")}
                className="hover:text-error transition-colors duration-120"
                title="Quitar filtro de proyecto"
              >
                <XIcon className="size-3" />
              </button>
            </div>
          )}
        </div>

        {/* Right Side: Quick Filters, Segmented Toggle, Sort & Search */}
        <div className="flex flex-1 items-center justify-end gap-1.5 sm:gap-2">
          
          {/* Quick Filter: Mis tareas (Electric Violet highlight) */}
          <label 
            className={`flex items-center gap-1.5 cursor-pointer select-none px-2.5 h-8 rounded-md border text-[13px] transition-all duration-120 ease-out ${
              showMyTasks 
                ? "bg-secondary-tint border-secondary/50 text-on-secondary-tint font-semibold" 
                : "bg-base-100 hover:bg-base-200 border-outline-subtle text-on-surface-variant font-medium"
            }`}
            title="Filtrar por mis tareas asignadas, puntos de checklist asignados o comentarios"
          >
            <input
              type="checkbox"
              className="sr-only"
              checked={showMyTasks}
              onChange={(e) => setShowMyTasks(e.target.checked)}
            />
            <CheckCircle2Icon
              className={`size-3.5 shrink-0 transition-colors duration-120 ${
                showMyTasks ? "text-secondary fill-secondary/15" : "text-outline-strong"
              }`}
            />
            <span className="whitespace-nowrap">Mis tareas</span>
          </label>

          {/* View Mode Segmented Control (Cobalt Blue active fill) */}
          <div className="flex items-center gap-0.5 bg-surface-low p-0.5 rounded-md border border-outline-subtle">
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`h-7 px-2.5 rounded-[5px] inline-flex items-center gap-1.5 text-[13px] font-semibold transition-all duration-120 ease-out cursor-pointer ${
                viewMode === "list"
                  ? "bg-primary text-primary-content"
                  : "text-on-surface-variant hover:text-base-content hover:bg-surface-high/60"
              }`}
            >
              <ListIcon className="size-3.5" />
              <span className="hidden sm:inline">Lista</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("board")}
              className={`h-7 px-2.5 rounded-[5px] inline-flex items-center gap-1.5 text-[13px] font-semibold transition-all duration-120 ease-out cursor-pointer ${
                viewMode === "board"
                  ? "bg-primary text-primary-content"
                  : "text-on-surface-variant hover:text-base-content hover:bg-surface-high/60"
              }`}
            >
              <Columns3Icon className="size-3.5" />
              <span className="hidden sm:inline">Tablero</span>
            </button>
          </div>

          {/* Mobile Search Toggle */}
          <button 
            type="button" 
            className={`btn btn-sm h-8 min-h-8 rounded-md bg-base-100 border border-outline-subtle text-on-surface-variant hover:bg-base-200 sm:hidden px-2 ${showMobileSearch ? "bg-primary-tint text-on-primary-tint border-primary/40" : ""}`}
            onClick={() => setShowMobileSearch(!showMobileSearch)}
          >
            <SearchIcon className="size-4" />
          </button>

          {/* Filters Dropdown */}
          <div className="dropdown dropdown-end">
            <div
              tabIndex={0}
              role="button"
              className={`h-8 px-2.5 sm:px-3 rounded-md border inline-flex items-center gap-1.5 text-[13px] font-medium transition-colors duration-120 ease-out cursor-pointer relative ${
                hasActiveFilters
                  ? "bg-secondary-tint border-secondary/45 text-on-secondary-tint font-semibold"
                  : "bg-base-100 border-outline-subtle text-base-content hover:bg-base-200"
              }`}
            >
              <FilterIcon className={`size-3.5 ${hasActiveFilters ? "text-secondary" : "text-on-surface-variant"}`} />
              <span className="hidden sm:inline">Filtros</span>
              {hasActiveFilters && (
                <span className="w-2 h-2 rounded-full bg-secondary absolute -top-0.5 -right-0.5 sm:static" />
              )}
            </div>
            <ul tabIndex={0} className="dropdown-content z-50 menu p-4 shadow-lg bg-base-100 rounded-lg w-72 flex flex-col gap-3.5 mt-2 border border-outline-subtle">
              
              <div className="flex items-center justify-between">
                <span className="font-display font-bold text-base text-base-content">Filtros</span>
                {hasActiveFilters && (
                  <button onClick={clearFilters} className="text-xs font-semibold text-primary hover:underline">
                    Limpiar
                  </button>
                )}
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-bold uppercase tracking-[0.06em] text-on-surface-variant ml-0.5">Estado</label>
                <select
                  className="select select-bordered select-sm w-full bg-surface-low border-outline-subtle rounded-md font-medium text-[13px] focus:border-primary focus:outline-none"
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                >
                  <option value="">Todos los estados</option>
                  {statuses.map((s) => (
                    <option key={s._id} value={s.name}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-bold uppercase tracking-[0.06em] text-on-surface-variant ml-0.5">Prioridad</label>
                <select
                  className="select select-bordered select-sm w-full bg-surface-low border-outline-subtle rounded-md font-medium text-[13px] focus:border-primary focus:outline-none"
                  value={selectedPriority}
                  onChange={(e) => setSelectedPriority(e.target.value)}
                >
                  <option value="">Todas las prioridades</option>
                  {priorities.map((p) => (
                    <option key={p._id} value={p.name}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-bold uppercase tracking-[0.06em] text-on-surface-variant ml-0.5">Valor</label>
                <select
                  className="select select-bordered select-sm w-full bg-surface-low border-outline-subtle rounded-md font-medium text-[13px] focus:border-primary focus:outline-none"
                  value={selectedValue || ""}
                  onChange={(e) => setSelectedValue && setSelectedValue(e.target.value)}
                >
                  <option value="">Todos los valores</option>
                  {values.map((v) => (
                    <option key={v._id} value={v.name}>
                      {v.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-bold uppercase tracking-[0.06em] text-on-surface-variant ml-0.5">Usuario</label>
                <select
                  className="select select-bordered select-sm w-full bg-surface-low border-outline-subtle rounded-md font-medium text-[13px] focus:border-primary focus:outline-none"
                  value={selectedUser}
                  onChange={(e) => setSelectedUser(e.target.value)}
                >
                  <option value="">Todos los usuarios</option>
                  <option value="Sin asignar">Sin asignar</option>
                  {users.map((u) => (
                    <option key={u._id} value={u.name}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-bold uppercase tracking-[0.06em] text-on-surface-variant ml-0.5">Proyecto</label>
                <select
                  className="select select-bordered select-sm w-full bg-surface-low border-outline-subtle rounded-md font-medium text-[13px] focus:border-primary focus:outline-none"
                  value={selectedProject}
                  onChange={(e) => setSelectedProject(e.target.value)}
                >
                  <option value="">Todos los proyectos</option>
                  <option value="Sin asignar">Sin proyecto</option>
                  {projects.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <label className="label cursor-pointer gap-2 bg-surface-low border border-outline-subtle px-3 py-2 rounded-md">
                <span className="label-text text-[13px] font-medium whitespace-nowrap">Mis tareas</span>
                <input
                  type="checkbox"
                  className="checkbox checkbox-sm checkbox-secondary"
                  checked={showMyTasks}
                  onChange={(e) => setShowMyTasks(e.target.checked)}
                />
              </label>

              <label className="label cursor-pointer gap-2 bg-surface-low border border-outline-subtle px-3 py-2 rounded-md">
                <span className="label-text text-[13px] font-medium whitespace-nowrap">Mostrar completados</span>
                <input
                  type="checkbox"
                  className="checkbox checkbox-sm checkbox-primary"
                  checked={showCompleted}
                  onChange={(e) => setShowCompleted(e.target.checked)}
                />
              </label>

            </ul>
          </div>

          {/* Sort Button */}
          <button
            type="button"
            onClick={toggleSortOrder}
            className="h-8 px-2.5 sm:px-3 rounded-md border border-outline-subtle bg-base-100 hover:bg-base-200 text-base-content inline-flex items-center gap-1.5 text-[13px] font-medium transition-colors duration-120 ease-out cursor-pointer"
            title={`Ordenar por fecha ${sortOrder === "asc" ? "ascendente" : "descendente"}`}
          >
            <ArrowUpDownIcon className="size-3.5 text-on-surface-variant" />
            <span className="hidden sm:inline">Fecha</span>
            <span className="hidden sm:inline text-primary font-bold">{sortOrder === "asc" ? "↑" : "↓"}</span>
          </button>
          
          {/* Desktop Search Input */}
          <div className="relative hidden sm:block w-48 md:w-64">
            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-outline-strong pointer-events-none" />
            <input
              type="text"
              placeholder="Buscar tareas..."
              className="h-8 w-full pl-8 pr-7 text-[13px] font-medium rounded-md border border-outline-subtle bg-base-100 text-base-content placeholder:text-outline-strong focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 transition-all duration-120 ease-out"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                type="button"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-outline-strong hover:text-base-content transition-colors duration-120"
                onClick={() => setSearchQuery("")}
              >
                <XIcon className="size-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Mobile Search Input (full width, shown when toggled) */}
        {showMobileSearch && (
          <div className="relative w-full sm:hidden mt-1 mb-0.5">
            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-outline-strong pointer-events-none" />
            <input
              type="text"
              placeholder="Buscar tareas..."
              className="h-9 w-full pl-8 pr-7 text-[13px] font-medium rounded-md border border-outline-subtle bg-base-100 text-base-content placeholder:text-outline-strong focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 transition-all duration-120 ease-out"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              autoFocus
            />
            {searchQuery && (
              <button
                type="button"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-outline-strong hover:text-base-content transition-colors duration-120"
                onClick={() => setSearchQuery("")}
              >
                <XIcon className="size-3.5" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default NoteFilters;
