import { useMemo } from "react";
import { CheckCircle2Icon, FlagIcon, PencilIcon } from "lucide-react";
import MarkdownEditor from "../MarkdownEditor";
import MarkdownRenderer from "../MarkdownRenderer";
import { parseScopeDeliverables } from "./projectHelpers";

const ProjectScopeCard = ({
  scope = "",
  isEditing,
  onStartEdit,
  onChange,
  onSave,
  onCancel,
}) => {
  const deliverables = useMemo(() => parseScopeDeliverables(scope), [scope]);

  return (
    <article className="bg-surface-lowest border border-outline-subtle rounded-lg p-5 sm:p-6 flex flex-col gap-4">
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span
            className="inline-flex items-center justify-center w-8 h-8 rounded-md shrink-0 bg-tertiary-tint text-on-tertiary-tint"
          >
            <FlagIcon className="size-4" />
          </span>
          <h2 className="font-display text-lg font-semibold text-base-content">
            Alcances del proyecto
          </h2>
        </div>

        <div className="flex items-center gap-2">
          {deliverables && (
            <span
              className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold tb-tabular"
              style={{
                backgroundColor: "var(--tb-success-container)",
                color: "var(--tb-on-success-container)",
              }}
            >
              {deliverables.length}{" "}
              {deliverables.length === 1 ? "entregable" : "entregables"}
            </span>
          )}
          {!isEditing && (
            <button
              type="button"
              onClick={onStartEdit}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium text-on-surface-variant hover:text-base-content hover:bg-surface-low transition-colors duration-120"
              title="Editar alcances"
            >
              <PencilIcon className="size-3.5" />
              <span className="hidden sm:inline">Editar</span>
            </button>
          )}
        </div>
      </header>

      {isEditing ? (
        <div className="animate-in fade-in duration-200">
          <MarkdownEditor
            value={scope || ""}
            onChange={onChange}
            onSave={onSave}
            onCancel={onCancel}
            placeholder="Escribe un entregable por línea o en formato lista..."
          />
        </div>
      ) : deliverables ? (
        <ul
          onClick={onStartEdit}
          className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 cursor-text p-2 -m-2 rounded-md hover:bg-surface-low/60 transition-colors duration-120"
          title="Haz clic para editar los alcances"
        >
          {deliverables.map((item, idx) => (
            <li
              key={`${idx}-${item.slice(0, 16)}`}
              className="flex items-start gap-2.5 text-sm text-base-content"
            >
              <CheckCircle2Icon
                className="size-4 mt-0.5 shrink-0"
                style={{ color: "var(--tb-success)" }}
              />
              <span className="leading-snug">{item}</span>
            </li>
          ))}
        </ul>
      ) : scope?.trim() ? (
        <div
          onClick={onStartEdit}
          className="cursor-text prose prose-sm max-w-none prose-headings:font-semibold prose-a:text-primary p-2 -m-2 rounded-md hover:bg-surface-low/60 transition-colors duration-120"
          title="Haz clic para editar los alcances"
        >
          <MarkdownRenderer content={scope} />
        </div>
      ) : (
        <button
          type="button"
          onClick={onStartEdit}
          className="w-full text-left py-4 px-3 rounded-md border border-dashed border-outline-subtle bg-surface-low/40 hover:bg-surface-low text-sm text-on-surface-variant italic flex items-center gap-2 transition-colors duration-120"
        >
          <PencilIcon className="size-4 shrink-0" />
          Haz clic aquí para detallar los entregables y alcances del proyecto...
        </button>
      )}
    </article>
  );
};

export default ProjectScopeCard;
