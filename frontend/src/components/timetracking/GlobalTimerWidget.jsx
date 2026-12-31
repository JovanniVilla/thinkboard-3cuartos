import { useRef } from "react";
import { PlayIcon, PauseIcon, ClockIcon } from "lucide-react";
import { Link, useLocation } from "react-router";
import { getModalState } from "../../lib/modalRoutes";
import { useTimeTracking } from "../../lib/TimeTrackingContext";
import { formatDuration } from "../../lib/timeUtils";

const GlobalTimerWidget = () => {
  const location = useLocation();
  const {
    isGlobalRunning,
    todayGlobalSeconds,
    startGlobalTimer,
    pauseGlobalTimer,
    activeNoteEntry,
    loading,
  } = useTimeTracking();

  const isTogglingRef = useRef(false);

  const handleToggleGlobal = async () => {
    if (isTogglingRef.current) return;
    isTogglingRef.current = true;
    try {
      if (isGlobalRunning) {
        await pauseGlobalTimer();
      } else {
        await startGlobalTimer();
      }
    } finally {
      setTimeout(() => {
        isTogglingRef.current = false;
      }, 500);
    }
  };

  if (loading) {
    return (
      <div className="skeleton h-8 w-24 sm:w-32 rounded-full bg-base-200" />
    );
  }

  return (
    <div
      className={`flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1 rounded-full border transition-colors duration-120 ease-out shrink-0 ${
        isGlobalRunning
          ? "bg-tertiary-tint/80 border-accent/40"
          : "bg-surface-low border-outline-subtle"
      }`}
    >
      {/* Status pulse indicator */}
      <div className="relative flex items-center justify-center">
        {isGlobalRunning ? (
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-success" />
          </span>
        ) : (
          <span className="inline-flex rounded-full h-2 w-2 bg-primary" />
        )}
      </div>

      {/* Tabular monospace elapsed timer */}
      <div className="flex items-center gap-1 tb-tabular text-xs sm:text-[13px] font-semibold text-base-content select-none tracking-tight">
        <ClockIcon className="w-3.5 h-3.5 text-on-surface-variant hidden sm:block" />
        <span>{formatDuration(todayGlobalSeconds)}</span>
      </div>

      {/* Play / Pause button — Electric Violet when ready, Amber when active */}
      <button
        type="button"
        onClick={handleToggleGlobal}
        className={`w-6 h-6 rounded-full flex items-center justify-center transition-all duration-120 ease-out active:scale-95 cursor-pointer ${
          isGlobalRunning
            ? "bg-warning/15 text-warning hover:bg-warning/25"
            : "bg-secondary text-secondary-content hover:bg-secondary-container"
        }`}
        title={isGlobalRunning ? "Pausar jornada general" : "Iniciar / Reanudar jornada"}
      >
        {isGlobalRunning ? (
          <PauseIcon className="w-3 h-3 fill-current" />
        ) : (
          <PlayIcon className="w-3 h-3 fill-current ml-0.5" />
        )}
      </button>

      {/* Active task link */}
      {activeNoteEntry && (
        <Link
          to={`/note/${activeNoteEntry.noteId?._id || activeNoteEntry.noteId}`}
          state={getModalState(location)}
          className="hidden md:flex items-center gap-1.5 pl-2 border-l border-outline-subtle text-[11px] font-semibold text-success hover:underline max-w-[120px] sm:max-w-[160px] truncate transition-colors duration-120"
          title={`Tarea activa: ${activeNoteEntry.noteId?.title || "Tarea"} (clic para ver tarea)`}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-success animate-pulse shrink-0" />
          <span className="truncate">{activeNoteEntry.noteId?.title || "Tarea"}</span>
        </Link>
      )}
    </div>
  );
};

export default GlobalTimerWidget;
