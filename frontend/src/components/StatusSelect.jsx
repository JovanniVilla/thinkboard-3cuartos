import { useState, useRef, useEffect } from "react";
import { ChevronDownIcon } from "lucide-react";
import { useTheme } from "../lib/ThemeContext";
import { getStatusPill } from "../lib/colorUtils";

/**
 * Custom status selector showing a colored dot + name for each option.
 *
 * Props:
 *  - statuses: array of { _id, name, color }
 *  - value: current status name (string)
 *  - onChange: (name: string) => void
 *  - placeholder: string (optional)
 */
const StatusSelect = ({ statuses = [], value, onChange, placeholder = "— Seleccionar estado —" }) => {
  const [open, setOpen] = useState(false);
  const { isDark } = useTheme();
  const ref = useRef(null);

  const selected = statuses.find((s) => s.name === value);
  const selectedPill = selected ? getStatusPill(selected.name, selected.color, isDark) : null;

  // Close on outside click
  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleSelect = (name) => {
    onChange(name);
    setOpen(false);
  };

  return (
    <div ref={ref} className="relative w-full">
      {/* Trigger button */}
      <button
        type="button"
        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md border border-outline-subtle bg-base-100 hover:border-primary/50 transition-colors duration-120 text-sm cursor-pointer"
        onClick={() => setOpen((o) => !o)}
      >
        {selected && selectedPill ? (
          <span
            className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border flex-shrink-0"
            style={selectedPill.style}
          >
            <span
              className="w-1.5 h-1.5 rounded-full flex-shrink-0"
              style={{ backgroundColor: selectedPill.dotColor }}
            />
            {selected.name}
          </span>
        ) : (
          <span className="text-outline-strong">{placeholder}</span>
        )}
        <ChevronDownIcon
          className={`h-4 w-4 text-outline-strong ml-auto transition-transform duration-120 ${open ? "rotate-180" : ""}`}
        />
      </button>

      {/* Dropdown */}
      {open && (
        <ul className="absolute z-50 mt-1 w-full bg-base-100 border border-outline-subtle rounded-lg shadow-lg overflow-hidden">
          {/* Optional empty option */}
          {placeholder && !value && (
            <li>
              <button
                type="button"
                className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-outline-strong hover:bg-surface-low transition-colors duration-120"
                onClick={() => handleSelect("")}
              >
                {placeholder}
              </button>
            </li>
          )}

          {statuses.length === 0 && (
            <li className="px-3 py-3 text-sm text-outline-strong text-center">
              Sin estados configurados
            </li>
          )}

          {statuses.map((s) => {
            const pill = getStatusPill(s.name, s.color, isDark);
            return (
              <li key={s._id}>
                <button
                  type="button"
                  className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm hover:bg-surface-low transition-colors duration-120 ${
                    value === s.name ? "bg-primary-tint/40" : ""
                  }`}
                  onClick={() => handleSelect(s.name)}
                >
                  <span
                    className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border"
                    style={pill.style}
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                      style={{ backgroundColor: pill.dotColor }}
                    />
                    {s.name}
                  </span>
                  {value === s.name && (
                    <span className="ml-auto text-primary text-xs font-bold">✓</span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export default StatusSelect;
