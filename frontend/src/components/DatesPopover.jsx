import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { CalendarIcon, ClockIcon, ChevronDownIcon, XIcon } from "lucide-react";

const HOURLY_OPTIONS = Array.from(
  { length: 24 },
  (_, i) => `${String(i).padStart(2, "0")}:00`
);

const toLocalDateInput = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const toLocalTimeValue = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
};

const combineLocalDateTimeToISO = (dateStr, timeStr, fallbackTime = "09:00") => {
  if (!dateStr) return null;
  const dateParts = dateStr.split("-").map(Number);
  if (dateParts.length !== 3 || dateParts.some(Number.isNaN)) return null;
  const [year, month, day] = dateParts;

  const effectiveTime = timeStr || fallbackTime;
  const timeParts = effectiveTime.split(":").map(Number);
  if (timeParts.length !== 2 || timeParts.some(Number.isNaN)) return null;
  const [hours, minutes] = timeParts;

  const dt = new Date(year, month - 1, day, hours, minutes, 0, 0);
  if (Number.isNaN(dt.getTime())) return null;
  return dt.toISOString();
};

const parseManualTime = (raw) => {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed) return null;

  let meridiem = null;
  let cleaned = trimmed;
  const meridiemMatch = cleaned.match(/\s*(a\.?\s*m\.?|p\.?\s*m\.?)$/);
  if (meridiemMatch) {
    meridiem = meridiemMatch[1].replace(/[\s.]/g, "");
    cleaned = cleaned.slice(0, meridiemMatch.index).trim();
  }

  let hours;
  let minutes;

  const sepMatch = cleaned.match(/^(\d{1,2})[:.](\d{1,2})$/);
  const hourOnlyMatch = cleaned.match(/^(\d{1,2})$/);
  const compactMatch = cleaned.match(/^(\d{3,4})$/);

  if (sepMatch) {
    hours = parseInt(sepMatch[1], 10);
    minutes = parseInt(sepMatch[2], 10);
  } else if (hourOnlyMatch) {
    hours = parseInt(hourOnlyMatch[1], 10);
    minutes = 0;
  } else if (compactMatch) {
    const padded = cleaned.padStart(4, "0");
    hours = parseInt(padded.slice(0, 2), 10);
    minutes = parseInt(padded.slice(2), 10);
  } else {
    return null;
  }

  if (Number.isNaN(hours) || Number.isNaN(minutes)) return null;

  if (meridiem) {
    if (hours < 1 || hours > 12) return null;
    if (meridiem === "pm" && hours !== 12) hours += 12;
    if (meridiem === "am" && hours === 12) hours = 0;
  }

  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;

  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
};

const toComparableISO = (value) => {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString();
};

const DatesPopover = ({
  startDate: initialStartDate,
  dueDate: initialDueDate,
  isOpen,
  onToggle,
  onClose,
  onSave,
}) => {
  const [startDateVal, setStartDateVal] = useState(() =>
    toLocalDateInput(initialStartDate)
  );
  const [startTimeVal, setStartTimeVal] = useState(() =>
    toLocalTimeValue(initialStartDate)
  );
  const [dueDateVal, setDueDateVal] = useState(() =>
    toLocalDateInput(initialDueDate)
  );
  const [dueTimeVal, setDueTimeVal] = useState(() =>
    toLocalTimeValue(initialDueDate)
  );
  // Active hourly/manual time picker: "start" | "due" | null
  const [activeTimePicker, setActiveTimePicker] = useState(null);
  const [manualTimeInput, setManualTimeInput] = useState("");
  const [manualTimeError, setManualTimeError] = useState("");
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(max-width: 639px)").matches
      : false
  );

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const mq = window.matchMedia("(max-width: 639px)");
    const handleChange = (e) => setIsMobile(e.matches);
    setIsMobile(mq.matches);
    if (mq.addEventListener) {
      mq.addEventListener("change", handleChange);
      return () => mq.removeEventListener("change", handleChange);
    }
    mq.addListener(handleChange);
    return () => mq.removeListener(handleChange);
  }, []);

  // Sync draft state with props when opened
  useEffect(() => {
    if (isOpen) {
      setStartDateVal(toLocalDateInput(initialStartDate));
      setStartTimeVal(toLocalTimeValue(initialStartDate));
      setDueDateVal(toLocalDateInput(initialDueDate));
      setDueTimeVal(toLocalTimeValue(initialDueDate));
      setActiveTimePicker(null);
      setManualTimeInput("");
      setManualTimeError("");
    }
  }, [isOpen, initialStartDate, initialDueDate]);

  const handleDateChange = (field, nextDate) => {
    if (field === "start") {
      setStartDateVal(nextDate);
      if (nextDate && !startTimeVal) {
        setStartTimeVal("09:00");
      } else if (!nextDate) {
        setStartTimeVal("");
        if (activeTimePicker === "start") {
          setActiveTimePicker(null);
          setManualTimeError("");
        }
      }
      return;
    }

    setDueDateVal(nextDate);
    if (nextDate && !dueTimeVal) {
      setDueTimeVal("18:00");
    } else if (!nextDate) {
      setDueTimeVal("");
      if (activeTimePicker === "due") {
        setActiveTimePicker(null);
        setManualTimeError("");
      }
    }
  };

  const handleToggleTimePicker = (field) => {
    if (activeTimePicker === field) {
      setActiveTimePicker(null);
      setManualTimeError("");
      return;
    }
    const currentVal =
      field === "start" ? startTimeVal || "09:00" : dueTimeVal || "18:00";
    setActiveTimePicker(field);
    setManualTimeInput(currentVal);
    setManualTimeError("");
  };

  const handleSelectHour = (field, hourStr) => {
    if (field === "start") setStartTimeVal(hourStr);
    else setDueTimeVal(hourStr);
    setManualTimeInput(hourStr);
    setManualTimeError("");
    setActiveTimePicker(null);
  };

  const handleApplyManualTime = (field) => {
    const parsed = parseManualTime(manualTimeInput);
    if (!parsed) {
      setManualTimeError("Formato inválido. Usa HH:mm (ej. 2:30 o 14:30)");
      return null;
    }
    if (field === "start") setStartTimeVal(parsed);
    else setDueTimeVal(parsed);
    setManualTimeInput(parsed);
    setManualTimeError("");
    setActiveTimePicker(null);
    return parsed;
  };

  const handleDone = () => {
    let resolvedStartTime = startTimeVal;
    let resolvedDueTime = dueTimeVal;

    if (activeTimePicker && manualTimeInput.trim()) {
      const currentTime =
        activeTimePicker === "start"
          ? startTimeVal || "09:00"
          : dueTimeVal || "18:00";
      if (manualTimeInput.trim() !== currentTime) {
        const parsed = parseManualTime(manualTimeInput);
        if (!parsed) {
          setManualTimeError("Formato inválido. Usa HH:mm (ej. 2:30 o 14:30)");
          return;
        }
        if (activeTimePicker === "start") {
          resolvedStartTime = parsed;
          setStartTimeVal(parsed);
        } else {
          resolvedDueTime = parsed;
          setDueTimeVal(parsed);
        }
      }
    }

    const nextStartISO = combineLocalDateTimeToISO(
      startDateVal,
      resolvedStartTime,
      "09:00"
    );
    const nextDueISO = combineLocalDateTimeToISO(
      dueDateVal,
      resolvedDueTime,
      "18:00"
    );

    const prevStartISO = toComparableISO(initialStartDate);
    const prevDueISO = toComparableISO(initialDueDate);

    if (nextStartISO !== prevStartISO || nextDueISO !== prevDueISO) {
      onSave({ startDate: nextStartISO, dueDate: nextDueISO });
    }
    if (onClose) onClose();
  };

  const handleClear = () => {
    setStartDateVal("");
    setStartTimeVal("");
    setDueDateVal("");
    setDueTimeVal("");
    setActiveTimePicker(null);
    setManualTimeInput("");
    setManualTimeError("");

    if (initialStartDate || initialDueDate) {
      onSave({ startDate: null, dueDate: null });
    }
    if (onClose) onClose();
  };

  const renderDateTimeField = ({ field, label, dateVal, timeVal, minDate }) => {
    const isTimeOpen = activeTimePicker === field;
    const isDisabled = !dateVal;

    return (
      <div>
        <div className="flex items-center justify-between gap-2 mb-1">
          <label
            htmlFor={`note-date-${field}`}
            className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-wide"
          >
            {label}
          </label>
          {dateVal && (
            <button
              type="button"
              onClick={() => handleDateChange(field, "")}
              className="text-[11px] font-medium text-on-surface-variant hover:text-error transition-colors"
            >
              Quitar
            </button>
          )}
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)_6.25rem] gap-2">
          <input
            id={`note-date-${field}`}
            type="date"
            min={minDate || undefined}
            className="input input-sm input-bordered w-full min-w-0 rounded-md bg-surface-low border-outline-subtle text-xs tb-tabular focus:border-primary focus:outline-none"
            value={dateVal}
            onChange={(e) => handleDateChange(field, e.target.value)}
          />

          <button
            type="button"
            disabled={isDisabled}
            onClick={() => handleToggleTimePicker(field)}
            className={`h-8 px-2 rounded-md border text-xs tb-tabular flex items-center justify-between gap-1 transition-colors duration-120 ${
              isDisabled
                ? "bg-surface-low/60 border-outline-subtle/70 text-on-surface-variant opacity-50 cursor-not-allowed"
                : isTimeOpen
                ? "border-primary bg-primary-tint/50 text-on-primary-tint"
                : "bg-surface-low border-outline-subtle text-base-content hover:border-primary/50"
            }`}
            title={isDisabled ? "Selecciona primero una fecha" : "Seleccionar hora"}
          >
            <ClockIcon className="size-3.5 shrink-0 opacity-70" />
            <span>{dateVal ? timeVal : "--:--"}</span>
            <ChevronDownIcon
              className={`size-3 shrink-0 opacity-60 transition-transform duration-120 ${
                isTimeOpen ? "rotate-180" : ""
              }`}
            />
          </button>
        </div>

        {isTimeOpen && (
          <div className="mt-2 p-2.5 rounded-md bg-surface-low border border-outline-subtle space-y-2.5">
            <span className="text-[10px] font-semibold uppercase tracking-wide text-on-surface-variant block">
              Cada hora
            </span>
            <div className="grid grid-cols-4 gap-1">
              {HOURLY_OPTIONS.map((hourStr) => {
                const isSelected = timeVal === hourStr;
                return (
                  <button
                    key={hourStr}
                    type="button"
                    onClick={() => handleSelectHour(field, hourStr)}
                    className={`py-1 rounded text-[11px] tb-tabular font-medium transition-colors duration-120 ${
                      isSelected
                        ? "bg-primary text-primary-content font-semibold"
                        : "bg-surface-lowest text-base-content border border-outline-subtle/70 hover:bg-primary-tint hover:text-on-primary-tint"
                    }`}
                  >
                    {hourStr}
                  </button>
                );
              })}
            </div>

            <div className="pt-2 border-t border-outline-subtle/60 space-y-1.5">
              <label
                htmlFor={`note-manual-time-${field}`}
                className="text-[10px] font-semibold uppercase tracking-wide text-on-surface-variant block"
              >
                Ingresar manualmente
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  id={`note-manual-time-${field}`}
                  type="text"
                  placeholder="Ej. 2:30 o 14:30"
                  value={manualTimeInput}
                  onChange={(e) => {
                    setManualTimeInput(e.target.value);
                    if (manualTimeError) setManualTimeError("");
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleApplyManualTime(field);
                    }
                  }}
                  className="input input-xs input-bordered flex-1 min-w-0 rounded-md bg-surface-lowest border-outline-subtle text-xs tb-tabular focus:border-primary focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleApplyManualTime(field)}
                  className="btn btn-xs btn-primary rounded-md px-2.5 shrink-0"
                >
                  Aplicar
                </button>
              </div>
              {manualTimeError && (
                <p className="text-[11px] text-error">{manualTimeError}</p>
              )}
            </div>
          </div>
        )}
      </div>
    );
  };

  const popoverContent = (
    <>
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold text-base-content">Editar fechas</p>
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
          className="text-on-surface-variant hover:text-base-content p-0.5 rounded-md hover:bg-surface-low transition-colors"
        >
          <XIcon className="size-4" />
        </button>
      </div>

      <div className="space-y-3">
        {renderDateTimeField({
          field: "start",
          label: "Fecha de inicio",
          dateVal: startDateVal,
          timeVal: startTimeVal || "09:00",
        })}

        {renderDateTimeField({
          field: "due",
          label: "Fecha de vencimiento",
          dateVal: dueDateVal,
          timeVal: dueTimeVal || "18:00",
          minDate: startDateVal,
        })}
      </div>

      <div className="flex items-center justify-between pt-2.5 border-t border-outline-subtle/60">
        <button
          type="button"
          onClick={handleClear}
          className="text-xs font-medium text-on-surface-variant hover:text-error transition-colors"
        >
          Limpiar
        </button>
        <button
          type="button"
          onClick={handleDone}
          className="btn btn-xs btn-primary rounded-md px-3.5"
        >
          Listo
        </button>
      </div>
    </>
  );

  return (
    <div className="relative popover-container">
      <button
        type="button"
        className="btn btn-xs sm:btn-sm bg-base-200 hover:bg-base-300 border border-base-content/10 text-base-content gap-1.5 rounded-lg"
        onClick={onToggle}
      >
        <CalendarIcon className="size-4" />
        <span>Fechas</span>
      </button>

      {isOpen &&
        (isMobile
          ? createPortal(
              <div
                className="popover-container fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/45 backdrop-blur-[1px]"
                onMouseDown={(e) => {
                  if (e.target === e.currentTarget) onClose?.();
                }}
                onClick={(e) => e.stopPropagation()}
              >
                <div
                  className="w-full max-w-[340px] max-h-[85vh] overflow-y-auto bg-surface-lowest border border-outline-subtle rounded-lg shadow-2xl p-4 space-y-3"
                  onClick={(e) => e.stopPropagation()}
                >
                  {popoverContent}
                </div>
              </div>,
              document.body
            )
          : (
              <div className="absolute left-0 top-full mt-2 w-80 max-h-[75vh] overflow-y-auto z-50 bg-surface-lowest border border-outline-subtle rounded-lg shadow-xl p-4 space-y-3">
                {popoverContent}
              </div>
            ))}
    </div>
  );
};

export default DatesPopover;
