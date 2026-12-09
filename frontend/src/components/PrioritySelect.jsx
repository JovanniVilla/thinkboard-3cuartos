import { useState, useRef, useEffect } from "react";
import { ChevronDownIcon, ZapIcon } from "lucide-react";
import { useTheme } from "../lib/ThemeContext";
import { getPriorityPill } from "../lib/colorUtils";

const PrioritySelect = ({ priorities = [], value, onChange, placeholder = "— Seleccionar prioridad —" }) => {
  const [open, setOpen] = useState(false);
  const { isDark } = useTheme();
  const ref = useRef(null);

  const selected = priorities.find((p) => p.name === value);
  const selectedPill = selected ? getPriorityPill(selected.name, selected.color, isDark) : null;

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
      <button
        type="button"
        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md border border-outline-subtle bg-base-100 hover:border-primary/50 transition-colors duration-120 text-sm cursor-pointer"
        onClick={() => setOpen((o) => !o)}
      >
        {selected && selectedPill ? (
          <span
            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border flex-shrink-0"
            style={selectedPill.style}
          >
            <ZapIcon className="w-3 h-3 flex-shrink-0" style={{ color: selectedPill.dotColor }} />
            {selected.name}
          </span>
        ) : (
          <span className="text-outline-strong">{placeholder}</span>
        )}
        <ChevronDownIcon
          className={`h-4 w-4 text-outline-strong ml-auto transition-transform duration-120 ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <ul className="absolute z-50 mt-1 w-full bg-base-100 border border-outline-subtle rounded-lg shadow-lg overflow-hidden max-h-60 overflow-y-auto">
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

          {priorities.length === 0 && (
            <li className="px-3 py-3 text-sm text-outline-strong text-center">
              Sin prioridades configuradas
            </li>
          )}

          {priorities.map((p) => {
            const pill = getPriorityPill(p.name, p.color, isDark);
            return (
              <li key={p._id}>
                <button
                  type="button"
                  className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm hover:bg-surface-low transition-colors duration-120 ${
                    value === p.name ? "bg-primary-tint/40" : ""
                  }`}
                  onClick={() => handleSelect(p.name)}
                >
                  <span
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border"
                    style={pill.style}
                  >
                    <ZapIcon className="w-3 h-3 flex-shrink-0" style={{ color: pill.dotColor }} />
                    {p.name}
                  </span>
                  {value === p.name && (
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

export default PrioritySelect;
