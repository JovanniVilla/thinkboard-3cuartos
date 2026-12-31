import { useState, useRef, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { UserPlusIcon, UserIcon, SearchIcon, XIcon, CheckIcon } from "lucide-react";

const getInitials = (name = "") => {
  if (!name || name === "Sin asignar") return "?";
  return name
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
};

const getShortName = (name = "") => {
  if (!name || name === "Sin asignar") return "";
  return name.trim().split(/\s+/)[0] || name;
};

const normalizeText = (text = "") =>
  text
    .toString()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();

const MENU_WIDTH = 240;
const MENU_ESTIMATED_HEIGHT = 285;

const ChecklistAssigneePicker = ({
  users = [],
  value = "",
  onChange,
  currentUserName = "",
  variant = "item", // "item" | "input"
}) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [coords, setCoords] = useState({ top: null, bottom: null, left: 0 });

  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const searchInputRef = useRef(null);

  const cleanValue = value && value !== "Sin asignar" ? value.trim() : "";
  const hasAssigned = Boolean(cleanValue);

  const selected = users.find(
    (u) =>
      (typeof u === "string" ? u : u.name)?.trim().toLowerCase() ===
      cleanValue.toLowerCase()
  );

  const displayName =
    typeof selected === "string"
      ? selected
      : selected?.name || cleanValue;
  const displayColor =
    (typeof selected === "object" && selected?.color) || "#0284c7";
  const isMe =
    hasAssigned &&
    Boolean(currentUserName) &&
    displayName.trim().toLowerCase() === currentUserName.trim().toLowerCase();

  const updatePosition = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUpward = spaceBelow < MENU_ESTIMATED_HEIGHT && rect.top > spaceBelow;

    const left = Math.max(
      8,
      Math.min(window.innerWidth - MENU_WIDTH - 8, rect.right - MENU_WIDTH)
    );

    if (openUpward) {
      setCoords({
        top: null,
        bottom: window.innerHeight - rect.top + 6,
        left,
      });
    } else {
      setCoords({
        top: rect.bottom + 6,
        bottom: null,
        left,
      });
    }
  }, []);

  const handleClose = useCallback(() => {
    setOpen(false);
    setSearch("");
  }, []);

  const handleToggle = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (open) {
      handleClose();
    } else {
      updatePosition();
      setOpen(true);
    }
  };

  useEffect(() => {
    if (!open) return;

    const handleMouseDown = (e) => {
      if (
        triggerRef.current?.contains(e.target) ||
        menuRef.current?.contains(e.target)
      ) {
        return;
      }
      handleClose();
    };

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        handleClose();
      }
    };

    const handleReposition = (e) => {
      if (menuRef.current && e?.target && menuRef.current.contains(e.target)) {
        return;
      }
      updatePosition();
    };

    document.addEventListener("mousedown", handleMouseDown);
    window.addEventListener("keydown", handleKeyDown, true);
    window.addEventListener("resize", handleReposition);
    window.addEventListener("scroll", handleReposition, true);

    const timer = setTimeout(() => {
      searchInputRef.current?.focus();
    }, 30);

    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
      window.removeEventListener("keydown", handleKeyDown, true);
      window.removeEventListener("resize", handleReposition);
      window.removeEventListener("scroll", handleReposition, true);
      clearTimeout(timer);
    };
  }, [open, handleClose, updatePosition]);

  const handleSelect = (newName) => {
    onChange(newName && newName !== "Sin asignar" ? newName : "");
    handleClose();
  };

  const query = normalizeText(search);
  const showUnassigned =
    !query ||
    normalizeText("sin asignar").includes(query) ||
    normalizeText("quitar").includes(query);

  const filteredUsers = users.filter((u) => {
    if (!query) return true;
    const name = typeof u === "string" ? u : u.name || "";
    const role =
      typeof u === "object" && (u.jobTitle || u.role)
        ? u.jobTitle || u.role
        : "";
    const email = typeof u === "object" && u.email ? u.email : "";
    return (
      normalizeText(name).includes(query) ||
      normalizeText(role).includes(query) ||
      normalizeText(email).includes(query)
    );
  });

  return (
    <>
      {variant === "input" ? (
        <button
          ref={triggerRef}
          type="button"
          onClick={handleToggle}
          className={`btn btn-sm rounded-lg gap-1.5 font-medium shrink-0 transition-colors ${
            hasAssigned
              ? "bg-primary/10 hover:bg-primary/20 border border-primary/30 text-base-content px-2.5"
              : "bg-base-200 hover:bg-base-300 border border-base-content/15 text-base-content/70 px-2.5"
          }`}
          title={
            hasAssigned
              ? `Responsable para el nuevo elemento: ${displayName}`
              : "Asignar responsable al nuevo elemento"
          }
        >
          {hasAssigned ? (
            <>
              <span
                className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold text-white shrink-0 shadow-2xs"
                style={{ backgroundColor: displayColor }}
              >
                {getInitials(displayName)}
              </span>
              <span className="hidden sm:inline text-xs max-w-[90px] truncate">
                {getShortName(displayName)}
              </span>
            </>
          ) : (
            <>
              <UserPlusIcon className="size-4" />
              <span className="hidden sm:inline text-xs">Responsable</span>
            </>
          )}
        </button>
      ) : hasAssigned ? (
        <button
          ref={triggerRef}
          type="button"
          onClick={handleToggle}
          className={`inline-flex items-center gap-1.5 pl-1 pr-2 py-0.5 rounded-full border text-xs font-medium transition-all cursor-pointer shrink-0 ${
            isMe
              ? "bg-orange-500/15 hover:bg-orange-500/25 border-orange-500/40 text-base-content"
              : "bg-base-100 hover:bg-base-300 border-base-content/15 text-base-content/85"
          }`}
          title={`Responsable: ${displayName}${isMe ? " (Tú)" : ""} — Clic para cambiar`}
        >
          <span
            className="w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-bold text-white shrink-0 shadow-2xs"
            style={{ backgroundColor: displayColor }}
          >
            {getInitials(displayName)}
          </span>
          <span className="hidden sm:inline max-w-[95px] truncate text-[11px]">
            {isMe ? "Tú" : getShortName(displayName)}
          </span>
        </button>
      ) : (
        <button
          ref={triggerRef}
          type="button"
          onClick={handleToggle}
          className="inline-flex items-center gap-1 px-1.5 py-1 rounded-md text-base-content/45 hover:text-primary hover:bg-base-100 border border-transparent hover:border-base-content/15 transition-all cursor-pointer shrink-0"
          title="Asignar responsable a este punto"
        >
          <UserPlusIcon className="size-3.5" />
          <span className="hidden md:inline text-[11px] font-medium opacity-0 group-hover:opacity-100 transition-opacity">
            Asignar
          </span>
        </button>
      )}

      {open &&
        createPortal(
          <div
            ref={menuRef}
            onClick={(e) => e.stopPropagation()}
            style={{
              position: "fixed",
              top: coords.top !== null ? `${coords.top}px` : undefined,
              bottom: coords.bottom !== null ? `${coords.bottom}px` : undefined,
              left: `${coords.left}px`,
              width: `${MENU_WIDTH}px`,
            }}
            className="z-[250] bg-base-100 border border-base-content/15 rounded-xl shadow-2xl overflow-hidden flex flex-col text-base-content popover-container"
          >
            <div className="px-3 py-2 border-b border-base-content/10 flex items-center justify-between bg-base-200/50">
              <span className="text-xs font-semibold text-base-content/80">
                Responsable del punto
              </span>
              <button
                type="button"
                onClick={handleClose}
                className="text-base-content/50 hover:text-base-content p-0.5 rounded-md cursor-pointer"
                title="Cerrar"
              >
                <XIcon className="size-3.5" />
              </button>
            </div>

            <div className="p-2 border-b border-base-content/10 bg-base-100">
              <div className="relative">
                <SearchIcon className="size-3.5 text-base-content/40 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar persona..."
                  className="w-full pl-8 pr-7 py-1.5 text-xs bg-base-200/60 border border-base-content/15 rounded-lg focus:outline-none focus:border-primary text-base-content placeholder:text-base-content/40"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch("");
                      searchInputRef.current?.focus();
                    }}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-base-content/40 hover:text-base-content"
                  >
                    <XIcon className="size-3" />
                  </button>
                )}
              </div>
            </div>

            <div className="max-h-52 overflow-y-auto p-1.5 space-y-0.5">
              {showUnassigned && (
                <button
                  type="button"
                  onClick={() => handleSelect("")}
                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                    !hasAssigned
                      ? "bg-primary/15 text-primary font-semibold"
                      : "hover:bg-base-200 text-base-content/75"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-base-300 flex items-center justify-center text-base-content/50 shrink-0">
                      <UserIcon className="size-3" />
                    </span>
                    <span>Sin asignar</span>
                  </span>
                  {!hasAssigned && <CheckIcon className="size-3.5 shrink-0" />}
                </button>
              )}

              {filteredUsers.map((u, idx) => {
                const name = typeof u === "string" ? u : u.name;
                const color =
                  (typeof u === "object" && u.color) || "#0284c7";
                const subtitle =
                  typeof u === "object" ? u.jobTitle || "" : "";
                const isSelected =
                  hasAssigned &&
                  name.trim().toLowerCase() === cleanValue.toLowerCase();
                const isCurrent =
                  Boolean(currentUserName) &&
                  name.trim().toLowerCase() ===
                    currentUserName.trim().toLowerCase();

                return (
                  <button
                    key={(typeof u === "object" && u._id) || name || idx}
                    type="button"
                    onClick={() => handleSelect(name)}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer text-left ${
                      isSelected
                        ? "bg-primary/15 text-primary font-semibold"
                        : "hover:bg-base-200 text-base-content"
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-bold text-white shrink-0 shadow-2xs"
                        style={{ backgroundColor: color }}
                      >
                        {getInitials(name)}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate">
                          {name}
                          {isCurrent && (
                            <span className="ml-1 text-[10px] opacity-65 font-normal">
                              (Tú)
                            </span>
                          )}
                        </span>
                        {subtitle && (
                          <span className="block text-[10px] text-base-content/50 truncate font-normal">
                            {subtitle}
                          </span>
                        )}
                      </span>
                    </span>
                    {isSelected && <CheckIcon className="size-3.5 shrink-0" />}
                  </button>
                );
              })}

              {!showUnassigned && filteredUsers.length === 0 && (
                <p className="text-center text-xs text-base-content/45 py-3">
                  Sin resultados
                </p>
              )}
            </div>
          </div>,
          document.body
        )}
    </>
  );
};

export default ChecklistAssigneePicker;
