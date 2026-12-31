import {
  CheckIcon,
  EyeIcon,
  EyeOffIcon,
  ListChecksIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react";

const ProjectAcceptanceCard = ({
  criteria = [],
  newTitle,
  onNewTitleChange,
  onAdd,
  onToggle,
  onDelete,
  onDeleteAll,
  editingId,
  editingTitle,
  onStartEdit,
  onEditingTitleChange,
  onSaveEdit,
  onCancelEdit,
  expandAll,
  onToggleExpand,
  hideCompleted,
  onToggleHideCompleted,
}) => {
  const items = Array.isArray(criteria) ? criteria : [];
  const totalCount = items.length;
  const completedCount = items.filter((i) => i.completed).length;
  const percent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const visibleItems = items.filter((item) => !hideCompleted || !item.completed);

  const handleSubmit = (e) => {
    e.preventDefault();
    onAdd();
  };

  return (
    <article className="bg-surface-lowest border border-outline-subtle rounded-lg p-5 sm:p-6 flex flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-md shrink-0 bg-secondary-tint text-on-secondary-tint">
            <ListChecksIcon className="size-4" />
          </span>
          <h2 className="font-display text-lg font-semibold text-base-content">
            Criterios de aceptación
          </h2>
          <span className="inline-flex items-center justify-center px-2.5 py-0.5 rounded-full bg-secondary-tint text-on-secondary-tint text-[11px] font-semibold tb-tabular">
            {completedCount} / {totalCount}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {totalCount > 4 && (
            <button
              type="button"
              onClick={onToggleExpand}
              className="px-2.5 py-1 rounded-md text-xs font-medium bg-surface-low border border-outline-subtle text-on-surface-variant hover:text-base-content hover:bg-surface-mid transition-colors duration-120"
            >
              {expandAll ? "Contraer" : `Ver todos (${totalCount})`}
            </button>
          )}
          <button
            type="button"
            onClick={onToggleHideCompleted}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-primary-tint/70 text-on-primary-tint border border-primary/20 hover:bg-primary-tint transition-colors duration-120"
          >
            {hideCompleted ? (
              <EyeIcon className="size-3.5" />
            ) : (
              <EyeOffIcon className="size-3.5" />
            )}
            <span>
              {hideCompleted ? "Mostrar completados" : "Ocultar completados"}
            </span>
          </button>
          {totalCount > 0 && (
            <button
              type="button"
              onClick={onDeleteAll}
              className="inline-flex items-center justify-center w-7 h-7 rounded-md text-on-surface-variant hover:text-error hover:bg-error/10 transition-colors duration-120"
              title="Eliminar todos los criterios"
              aria-label="Eliminar todos los criterios"
            >
              <Trash2Icon className="size-3.5" />
            </button>
          )}
          <span
            className="text-xs font-semibold tb-tabular min-w-[30px] text-right"
            style={{
              color: percent === 100 && totalCount > 0 ? "var(--tb-success)" : "var(--tb-secondary)",
            }}
          >
            {percent}%
          </span>
        </div>
      </header>

      {/* Progress Bar */}
      <div className="w-full h-2 rounded-full bg-surface-high overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{
            width: `${percent}%`,
            backgroundColor:
              percent === 100 && totalCount > 0
                ? "var(--tb-success)"
                : "var(--tb-secondary)",
          }}
        />
      </div>

      {/* Criteria Items */}
      <div
        className={`flex flex-col gap-2 ${
          !expandAll && totalCount > 4 ? "max-h-[260px] overflow-y-auto pr-1" : ""
        }`}
      >
        {visibleItems.length === 0 ? (
          <p className="text-xs text-on-surface-variant italic py-3 text-center">
            {totalCount === 0
              ? "Aún no hay criterios de aceptación registrados."
              : "Todos los criterios están completados y ocultos."}
          </p>
        ) : (
          visibleItems.map((item) => {
            const isEditing = editingId === item.id;
            return (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-md bg-surface-low border border-outline-subtle/70 hover:bg-surface-mid/70 transition-colors duration-120 group"
              >
                {isEditing ? (
                  <div className="flex items-center gap-2 flex-1">
                    <input
                      type="text"
                      className="flex-1 bg-surface-lowest border border-outline-subtle text-sm text-base-content rounded-md px-2.5 py-1 focus:border-primary focus:outline-none"
                      value={editingTitle}
                      onChange={(e) => onEditingTitleChange(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          onSaveEdit(item.id);
                        } else if (e.key === "Escape") {
                          onCancelEdit();
                        }
                      }}
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={() => onSaveEdit(item.id)}
                      className="p-1 text-success hover:bg-success/10 rounded transition-colors"
                      title="Guardar cambios"
                    >
                      <CheckIcon className="size-4" />
                    </button>
                    <button
                      type="button"
                      onClick={onCancelEdit}
                      className="p-1 text-on-surface-variant hover:text-base-content rounded transition-colors"
                      title="Cancelar"
                    >
                      <XIcon className="size-4" />
                    </button>
                  </div>
                ) : (
                  <>
                    <label
                      className="flex items-center gap-3 cursor-pointer flex-1 min-w-0"
                      onDoubleClick={() => onStartEdit(item)}
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(item.completed)}
                        onChange={() => onToggle(item.id)}
                        className="checkbox checkbox-sm checkbox-primary rounded border-outline-strong/50 shrink-0"
                      />
                      <span
                        className={`text-sm leading-snug ${
                          item.completed
                            ? "line-through text-on-surface-variant opacity-70"
                            : "text-base-content"
                        }`}
                      >
                        {item.title}
                      </span>
                    </label>
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity shrink-0">
                      <button
                        type="button"
                        onClick={() => onStartEdit(item)}
                        className="p-1 text-on-surface-variant hover:text-primary rounded transition-colors"
                        title="Editar"
                      >
                        <PencilIcon className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(item.id)}
                        className="p-1 text-on-surface-variant hover:text-error rounded transition-colors"
                        title="Eliminar"
                      >
                        <Trash2Icon className="size-3.5" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Add Criterion Form */}
      <form onSubmit={handleSubmit} className="flex items-center gap-2 pt-1">
        <input
          type="text"
          placeholder="Añadir criterio de aceptación..."
          aria-label="Añadir criterio de aceptación"
          className="flex-1 input input-sm input-bordered h-9 rounded-md bg-surface-lowest border-outline-subtle text-sm text-base-content placeholder:text-on-surface-variant/70 focus:border-primary focus:outline-none"
          value={newTitle}
          onChange={(e) => onNewTitleChange(e.target.value)}
        />
        <button
          type="submit"
          disabled={!newTitle.trim()}
          className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-md bg-primary text-primary-content hover:bg-primary-container disabled:opacity-45 disabled:cursor-not-allowed text-xs font-semibold transition-colors duration-120 shrink-0"
        >
          <PlusIcon className="size-4" />
          <span>Añadir</span>
        </button>
      </form>
    </article>
  );
};

export default ProjectAcceptanceCard;
