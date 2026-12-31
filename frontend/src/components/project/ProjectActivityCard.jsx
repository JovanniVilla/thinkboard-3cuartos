import { Link, useLocation } from "react-router";
import { getModalState } from "../../lib/modalRoutes";
import { ActivityIcon, LoaderIcon, PencilIcon, SendIcon } from "lucide-react";
import MarkdownEditor from "../MarkdownEditor";
import MarkdownRenderer from "../MarkdownRenderer";
import { formatActivityTime, getInitials } from "./projectHelpers";

const TABS = [
  { key: "all", label: "Todo" },
  { key: "actions", label: "Acciones" },
  { key: "comments", label: "Notas" },
];

const ProjectActivityCard = ({
  activities = [],
  activityFilter,
  onFilterChange,
  feedRef,
  commentText,
  onCommentTextChange,
  postingComment,
  onPostComment,
  editingCommentId,
  editingCommentText,
  onStartEditComment,
  onEditingCommentTextChange,
  onSaveEditComment,
  onCancelEditComment,
  currentUser,
  accountsList = [],
  getUserColor,
}) => {
  const location = useLocation();
  return (
    <article className="bg-surface-lowest border border-outline-subtle rounded-lg p-5 flex flex-col gap-4">
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-md shrink-0 bg-secondary-tint text-on-secondary-tint">
            <ActivityIcon className="size-4" />
          </span>
          <h2 className="font-display text-lg font-semibold text-base-content truncate">
            Log de actividad
          </h2>
        </div>
        <span className="inline-flex items-center justify-center min-w-[26px] px-2 py-0.5 rounded-full bg-secondary-tint text-on-secondary-tint text-xs font-semibold tb-tabular shrink-0">
          {activities.length}
        </span>
      </header>

      {/* Segmented filter tabs */}
      <div
        role="tablist"
        aria-label="Filtro de actividad"
        className="grid grid-cols-3 p-1 rounded-md bg-surface-low border border-outline-subtle/70 gap-1"
      >
        {TABS.map((tab) => {
          const isSelected = activityFilter === tab.key;
          return (
            <button
              key={tab.key}
              role="tab"
              aria-selected={isSelected}
              type="button"
              onClick={() => onFilterChange(tab.key)}
              className={`px-2 py-1.5 rounded text-xs font-semibold transition-colors duration-120 ${
                isSelected
                  ? "bg-primary text-primary-content shadow-sm"
                  : "text-on-surface-variant hover:text-base-content hover:bg-surface-mid"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Scrollable timeline */}
      <div
        ref={feedRef}
        className="flex flex-col gap-3 max-h-[420px] overflow-y-auto pr-1"
      >
        {activities.length === 0 ? (
          <p className="text-center text-xs text-on-surface-variant italic py-8">
            No hay actividad registrada en esta vista.
          </p>
        ) : (
          activities.map((act, index) => {
            const actId = act.id || act._id;
            const isEditing = editingCommentId === actId;
            const isComment =
              act.type === "comment" || act.type === "task_comment";
            const isDirectProjectComment =
              act.type === "comment" && !act.taskId;
            const userColor = getUserColor(
              act.user,
              isComment ? "#0037B0" : "#747686"
            );
            const isLast = index === activities.length - 1;

            return (
              <div
                key={actId}
                className={`flex items-start gap-2.5 relative group/comment ${
                  isLast ? "" : "pb-3 border-b border-outline-subtle/50"
                }`}
              >
                <span
                  className="inline-flex items-center justify-center w-6 h-6 rounded-full text-[10px] font-semibold text-white shrink-0 mt-0.5"
                  style={{ backgroundColor: userColor }}
                >
                  {getInitials(act.user)}
                </span>

                <div className="flex flex-col gap-1 min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-xs font-semibold text-base-content truncate">
                        {act.user || "Sistema"}
                      </span>
                      {act.editedAt && (
                        <span className="text-[10px] text-on-surface-variant italic shrink-0">
                          (editado)
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-on-surface-variant tb-tabular shrink-0">
                      {formatActivityTime(act.createdAt)}
                    </span>
                  </div>

                  {/* Linked task reference badge */}
                  {(act.taskKeyId || act.taskTitle) && (
                    <div>
                      {act.taskId ? (
                        <Link
                          to={`/note/${act.taskId}`}
                          state={getModalState(location)}
                          className="inline-flex items-center gap-1.5 max-w-full px-2 py-0.5 rounded bg-primary-tint/70 hover:bg-primary-tint border border-primary/15 text-[10px] transition-colors"
                          title={act.taskTitle || "Abrir tarea"}
                        >
                          {act.taskKeyId && (
                            <span className="font-mono font-semibold text-on-primary-tint shrink-0">
                              {act.taskKeyId}
                            </span>
                          )}
                          {act.taskTitle && (
                            <span className="text-on-primary-tint/85 truncate">
                              {act.taskTitle}
                            </span>
                          )}
                        </Link>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 max-w-full px-2 py-0.5 rounded bg-surface-low border border-outline-subtle/60 text-[10px]">
                          {act.taskKeyId && (
                            <span className="font-mono font-semibold text-base-content/80 shrink-0">
                              {act.taskKeyId}
                            </span>
                          )}
                          {act.taskTitle && (
                            <span className="text-on-surface-variant truncate">
                              {act.taskTitle}
                            </span>
                          )}
                        </span>
                      )}
                    </div>
                  )}

                  {act.type === "project_action" && (
                    <div>
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-secondary-tint text-on-secondary-tint text-[9px] font-semibold uppercase tracking-wide">
                        Proyecto
                      </span>
                    </div>
                  )}

                  {isEditing ? (
                    <div className="mt-1 space-y-2">
                      <MarkdownEditor
                        value={editingCommentText}
                        onChange={onEditingCommentTextChange}
                        placeholder="Edita tu comentario..."
                        minHeight="min-h-[60px]"
                        hideFooter
                        compactToolbar
                        users={accountsList}
                      />
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          className="btn btn-xs btn-ghost rounded-md"
                          onClick={onCancelEditComment}
                        >
                          Cancelar
                        </button>
                        <button
                          type="button"
                          className="btn btn-xs btn-primary rounded-md px-2.5"
                          onClick={() => onSaveEditComment(actId)}
                          disabled={!editingCommentText.trim()}
                        >
                          Guardar
                        </button>
                      </div>
                    </div>
                  ) : isComment ? (
                    <div className="text-xs text-base-content prose prose-sm max-w-none break-words prose-p:my-0.5 prose-a:text-primary bg-surface-low/80 border border-outline-subtle/50 rounded-md px-2.5 py-1.5">
                      <MarkdownRenderer content={act.text} />
                    </div>
                  ) : (
                    <p className="text-xs text-on-surface-variant leading-snug break-words">
                      {act.text}
                    </p>
                  )}
                </div>

                {isDirectProjectComment &&
                  act.user === currentUser?.name &&
                  !isEditing && (
                    <button
                      type="button"
                      className="opacity-0 group-hover/comment:opacity-100 focus:opacity-100 p-1 rounded hover:bg-surface-mid text-on-surface-variant hover:text-primary transition-all shrink-0"
                      onClick={() => onStartEditComment(act)}
                      title="Editar comentario"
                    >
                      <PencilIcon className="size-3" />
                    </button>
                  )}
              </div>
            );
          })
        )}
      </div>

      {/* Comment Composer */}
      <div className="flex flex-col gap-2 pt-3 border-t border-outline-subtle/60">
        <MarkdownEditor
          value={commentText}
          onChange={onCommentTextChange}
          placeholder="Escribe un comentario del proyecto..."
          minHeight="min-h-[68px]"
          hideFooter
          compactToolbar
          users={accountsList}
        />
        <div className="flex justify-end">
          <button
            type="button"
            className="inline-flex items-center justify-center gap-1.5 h-8 px-3.5 rounded-md bg-primary text-primary-content hover:bg-primary-container disabled:opacity-45 disabled:cursor-not-allowed text-xs font-semibold transition-colors duration-120"
            onClick={onPostComment}
            disabled={postingComment || !commentText.trim()}
          >
            {postingComment ? (
              <LoaderIcon className="size-3.5 animate-spin" />
            ) : (
              <SendIcon className="size-3.5" />
            )}
            <span>Comentar</span>
          </button>
        </div>
      </div>
    </article>
  );
};

export default ProjectActivityCard;
