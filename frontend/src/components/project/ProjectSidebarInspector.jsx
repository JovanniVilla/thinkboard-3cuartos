import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import {
  ArrowRightIcon,
  CheckIcon,
  ChevronDownIcon,
  CopyIcon,
  ExternalLinkIcon,
  FileTextIcon,
  FolderIcon,
  LinkIcon,
  MailIcon,
  PencilIcon,
  PhoneIcon,
  PlusIcon,
  UserIcon,
  ZapIcon,
} from "lucide-react";
import { formatDisplayUrl } from "./projectHelpers";

const ProjectSidebarInspector = ({
  project,
  accountsList = [],
  onSave,
}) => {
  const [editingContact, setEditingContact] = useState(false);
  const [contactDraft, setContactDraft] = useState({
    name: "",
    position: "",
    phone: "",
    email: "",
  });

  const [editingLinks, setEditingLinks] = useState(false);
  const [linksDraft, setLinksDraft] = useState({
    folderUrl: "",
    briefUrl: "",
  });

  const [copiedKey, setCopiedKey] = useState(null);
  const [automationOpen, setAutomationOpen] = useState(false);
  const automationRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (automationRef.current && !automationRef.current.contains(e.target)) {
        setAutomationOpen(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === "Escape") setAutomationOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const contact = project.contact || {};
  const hasContactInfo = Boolean(
    contact.name?.trim() ||
      contact.position?.trim() ||
      contact.phone?.trim() ||
      contact.email?.trim()
  );
  const hasPhoneOrEmail = Boolean(contact.phone?.trim() || contact.email?.trim());
  const hasAnyLink = Boolean(project.folderUrl?.trim() || project.briefUrl?.trim());

  const startEditContact = () => {
    setContactDraft({
      name: contact.name || "",
      position: contact.position || "",
      phone: contact.phone || "",
      email: contact.email || "",
    });
    setEditingContact(true);
  };

  const handleSaveContact = async (e) => {
    e.preventDefault();
    await onSave({ contact: contactDraft });
    setEditingContact(false);
  };

  const startEditLinks = () => {
    setLinksDraft({
      folderUrl: project.folderUrl || "",
      briefUrl: project.briefUrl || "",
    });
    setEditingLinks(true);
  };

  const handleSaveLinks = async (e) => {
    e.preventDefault();
    await onSave({
      folderUrl: linksDraft.folderUrl.trim(),
      briefUrl: linksDraft.briefUrl.trim(),
    });
    setEditingLinks(false);
  };

  const handleCopy = async (key, value) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      toast.success("Enlace copiado");
      setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 1500);
    } catch {
      toast.error("No se pudo copiar el enlace");
    }
  };

  return (
    <article className="bg-surface-lowest border border-outline-subtle rounded-lg p-5 flex flex-col gap-5">
      {/* 1. Contacto del proyecto */}
      <section className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-base-content flex items-center gap-2">
            <span
              className="inline-flex items-center justify-center w-7 h-7 rounded-md shrink-0"
              style={{
                backgroundColor: "var(--tb-info-container)",
                color: "var(--tb-info)",
              }}
            >
              <UserIcon className="size-3.5" />
            </span>
            <span>Contacto del proyecto</span>
          </h2>
          {!editingContact && (
            <button
              type="button"
              onClick={startEditContact}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-primary-tint/70 text-on-primary-tint hover:bg-primary-tint transition-colors duration-120"
            >
              <PencilIcon className="size-3" />
              <span>{hasContactInfo ? "Editar" : "Añadir"}</span>
            </button>
          )}
        </div>

        {editingContact ? (
          <form
            onSubmit={handleSaveContact}
            className="p-3 rounded-md bg-surface-low border border-outline-subtle space-y-2.5"
          >
            <input
              type="text"
              placeholder="Nombre del contacto"
              className="input input-sm input-bordered w-full rounded-md bg-surface-lowest border-outline-subtle text-xs focus:border-primary focus:outline-none"
              value={contactDraft.name}
              onChange={(e) =>
                setContactDraft({ ...contactDraft, name: e.target.value })
              }
            />
            <input
              type="text"
              placeholder="Cargo o puesto (ej. CEO)"
              className="input input-sm input-bordered w-full rounded-md bg-surface-lowest border-outline-subtle text-xs focus:border-primary focus:outline-none"
              value={contactDraft.position}
              onChange={(e) =>
                setContactDraft({ ...contactDraft, position: e.target.value })
              }
            />
            <input
              type="tel"
              placeholder="Teléfono"
              className="input input-sm input-bordered w-full rounded-md bg-surface-lowest border-outline-subtle text-xs focus:border-primary focus:outline-none"
              value={contactDraft.phone}
              onChange={(e) =>
                setContactDraft({ ...contactDraft, phone: e.target.value })
              }
            />
            <input
              type="email"
              placeholder="Correo electrónico"
              className="input input-sm input-bordered w-full rounded-md bg-surface-lowest border-outline-subtle text-xs focus:border-primary focus:outline-none"
              value={contactDraft.email}
              onChange={(e) =>
                setContactDraft({ ...contactDraft, email: e.target.value })
              }
            />
            <div className="flex justify-end gap-1.5 pt-1">
              <button
                type="button"
                onClick={() => setEditingContact(false)}
                className="btn btn-xs btn-ghost rounded-md"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="btn btn-xs btn-primary rounded-md px-3"
              >
                Guardar
              </button>
            </div>
          </form>
        ) : hasContactInfo ? (
          <div
            className="p-3 rounded-md border flex flex-col gap-1.5"
            style={{
              backgroundColor: "var(--tb-primary-tint)",
              borderColor: "color-mix(in srgb, var(--tb-primary) 22%, transparent)",
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-on-primary-tint truncate">
                {contact.name || "Sin nombre"}
              </span>
              {contact.position && (
                <span className="px-2 py-0.5 rounded-full bg-surface-lowest/80 text-on-primary-tint text-[11px] font-semibold shrink-0 border border-primary/15">
                  {contact.position}
                </span>
              )}
            </div>
            {hasPhoneOrEmail ? (
              <div className="flex flex-col gap-1 text-xs text-on-primary-tint/85">
                {contact.phone && (
                  <a
                    href={`tel:${contact.phone}`}
                    className="inline-flex items-center gap-1.5 hover:underline truncate"
                  >
                    <PhoneIcon className="size-3 shrink-0" />
                    <span className="tb-tabular">{contact.phone}</span>
                  </a>
                )}
                {contact.email && (
                  <a
                    href={`mailto:${contact.email}`}
                    className="inline-flex items-center gap-1.5 hover:underline truncate"
                  >
                    <MailIcon className="size-3 shrink-0" />
                    <span className="truncate">{contact.email}</span>
                  </a>
                )}
              </div>
            ) : (
              <span className="text-xs text-on-primary-tint/70">
                Sin teléfono ni correo registrados
              </span>
            )}
          </div>
        ) : (
          <button
            type="button"
            onClick={startEditContact}
            className="flex items-center justify-between gap-2 p-2.5 rounded-md border border-dashed border-outline-subtle bg-surface-low/50 text-xs font-medium text-on-surface-variant hover:border-primary/40 hover:text-base-content transition-colors duration-120"
          >
            <span className="inline-flex items-center gap-2">
              <PlusIcon className="size-3.5" />
              Añadir contacto del proyecto
            </span>
            <ArrowRightIcon className="size-3.5" />
          </button>
        )}
      </section>

      <div className="h-px bg-outline-subtle/70" aria-hidden="true" />

      {/* 2. Enlaces rápidos */}
      <section className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-base-content flex items-center gap-2">
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-md shrink-0 bg-tertiary-tint text-on-tertiary-tint">
              <LinkIcon className="size-3.5" />
            </span>
            <span>Enlaces rápidos</span>
          </h2>
          {hasAnyLink && !editingLinks && (
            <button
              type="button"
              onClick={startEditLinks}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium text-on-surface-variant hover:text-base-content hover:bg-surface-low transition-colors duration-120"
            >
              <PencilIcon className="size-3" />
              <span>Editar</span>
            </button>
          )}
        </div>

        {editingLinks ? (
          <form
            onSubmit={handleSaveLinks}
            className="p-3 rounded-md bg-surface-low border border-outline-subtle space-y-2.5"
          >
            <div>
              <label className="text-[11px] font-semibold text-on-surface-variant block mb-1">
                Carpeta en Drive / Archivos
              </label>
              <input
                type="url"
                placeholder="https://drive.google.com/..."
                className="input input-sm input-bordered w-full rounded-md bg-surface-lowest border-outline-subtle text-xs focus:border-primary focus:outline-none"
                value={linksDraft.folderUrl}
                onChange={(e) =>
                  setLinksDraft({ ...linksDraft, folderUrl: e.target.value })
                }
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-on-surface-variant block mb-1">
                Brief del proyecto
              </label>
              <input
                type="url"
                placeholder="https://..."
                className="input input-sm input-bordered w-full rounded-md bg-surface-lowest border-outline-subtle text-xs focus:border-primary focus:outline-none"
                value={linksDraft.briefUrl}
                onChange={(e) =>
                  setLinksDraft({ ...linksDraft, briefUrl: e.target.value })
                }
              />
            </div>
            <div className="flex justify-end gap-1.5 pt-1">
              <button
                type="button"
                onClick={() => setEditingLinks(false)}
                className="btn btn-xs btn-ghost rounded-md"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="btn btn-xs btn-primary rounded-md px-3"
              >
                Guardar
              </button>
            </div>
          </form>
        ) : (
          <div className="flex flex-col gap-2">
            {/* Carpeta en Drive */}
            {project.folderUrl?.trim() ? (
              <div
                className="flex items-center justify-between gap-2 p-2.5 rounded-md border"
                style={{
                  backgroundColor: "var(--tb-success-container)",
                  borderColor: "color-mix(in srgb, var(--tb-success) 25%, transparent)",
                }}
              >
                <a
                  href={project.folderUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2.5 min-w-0 flex-1 group"
                  title={project.folderUrl}
                >
                  <span
                    className="inline-flex items-center justify-center w-8 h-8 rounded-md shrink-0 text-white"
                    style={{ backgroundColor: "var(--tb-success)" }}
                  >
                    <FolderIcon className="size-4" />
                  </span>
                  <div className="flex flex-col min-w-0">
                    <span
                      className="text-xs font-semibold flex items-center gap-1 group-hover:underline"
                      style={{ color: "var(--tb-on-success-container)" }}
                    >
                      Carpeta en Drive
                      <ExternalLinkIcon className="size-3 opacity-70" />
                    </span>
                    <span
                      className="text-[11px] truncate opacity-80"
                      style={{ color: "var(--tb-on-success-container)" }}
                    >
                      {formatDisplayUrl(project.folderUrl)}
                    </span>
                  </div>
                </a>
                <button
                  type="button"
                  onClick={() => handleCopy("folder", project.folderUrl)}
                  aria-label="Copiar enlace de Drive"
                  className="inline-flex items-center justify-center w-8 h-8 rounded-md bg-surface-lowest border border-outline-subtle/70 text-success hover:bg-success hover:text-success-content transition-colors duration-120 shrink-0"
                  title="Copiar enlace"
                >
                  {copiedKey === "folder" ? (
                    <CheckIcon className="size-3.5" />
                  ) : (
                    <CopyIcon className="size-3.5" />
                  )}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={startEditLinks}
                className="flex items-center justify-between gap-2 p-2.5 rounded-md border border-dashed text-xs font-semibold transition-colors duration-120 hover:opacity-90"
                style={{
                  borderColor: "color-mix(in srgb, var(--tb-success) 55%, transparent)",
                  backgroundColor: "color-mix(in srgb, var(--tb-success-container) 45%, transparent)",
                  color: "var(--tb-on-success-container)",
                }}
              >
                <span className="inline-flex items-center gap-2">
                  <LinkIcon className="size-3.5" />
                  Añadir carpeta en Drive
                </span>
                <ArrowRightIcon className="size-3.5" />
              </button>
            )}

            {/* Brief del proyecto */}
            {project.briefUrl?.trim() ? (
              <div
                className="flex items-center justify-between gap-2 p-2.5 rounded-md border"
                style={{
                  backgroundColor: "var(--tb-info-container)",
                  borderColor: "color-mix(in srgb, var(--tb-info) 25%, transparent)",
                }}
              >
                <a
                  href={project.briefUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2.5 min-w-0 flex-1 group"
                  title={project.briefUrl}
                >
                  <span
                    className="inline-flex items-center justify-center w-8 h-8 rounded-md shrink-0 text-white"
                    style={{ backgroundColor: "var(--tb-info)" }}
                  >
                    <FileTextIcon className="size-4" />
                  </span>
                  <div className="flex flex-col min-w-0">
                    <span
                      className="text-xs font-semibold flex items-center gap-1 group-hover:underline"
                      style={{ color: "var(--tb-on-info-container)" }}
                    >
                      Brief del proyecto
                      <ExternalLinkIcon className="size-3 opacity-70" />
                    </span>
                    <span
                      className="text-[11px] truncate opacity-80"
                      style={{ color: "var(--tb-on-info-container)" }}
                    >
                      {formatDisplayUrl(project.briefUrl)}
                    </span>
                  </div>
                </a>
                <button
                  type="button"
                  onClick={() => handleCopy("brief", project.briefUrl)}
                  aria-label="Copiar enlace del brief"
                  className="inline-flex items-center justify-center w-8 h-8 rounded-md bg-surface-lowest border border-outline-subtle/70 text-info hover:bg-info hover:text-info-content transition-colors duration-120 shrink-0"
                  title="Copiar enlace"
                >
                  {copiedKey === "brief" ? (
                    <CheckIcon className="size-3.5" />
                  ) : (
                    <CopyIcon className="size-3.5" />
                  )}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={startEditLinks}
                className="flex items-center justify-between gap-2 p-2.5 rounded-md border border-dashed text-xs font-semibold transition-colors duration-120 hover:opacity-90"
                style={{
                  borderColor: "color-mix(in srgb, var(--tb-info) 55%, transparent)",
                  backgroundColor: "color-mix(in srgb, var(--tb-info-container) 45%, transparent)",
                  color: "var(--tb-on-info-container)",
                }}
              >
                <span className="inline-flex items-center gap-2">
                  <LinkIcon className="size-3.5" />
                  Añadir brief del proyecto
                </span>
                <ArrowRightIcon className="size-3.5" />
              </button>
            )}
          </div>
        )}
      </section>

      <div className="h-px bg-outline-subtle/70" aria-hidden="true" />

      {/* 3. Automatización */}
      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-semibold text-base-content flex items-center gap-2">
          <span
            className="inline-flex items-center justify-center w-7 h-7 rounded-md shrink-0"
            style={{
              backgroundColor: "var(--tb-warning-container)",
              color: "var(--tb-warning)",
            }}
          >
            <ZapIcon className="size-3.5" />
          </span>
          <span>Automatización</span>
        </h2>

        <div ref={automationRef} className="relative">
          <div
            className="flex items-center justify-between gap-2 p-2.5 rounded-md border"
            style={{
              backgroundColor: "color-mix(in srgb, var(--tb-warning-container) 45%, transparent)",
              borderColor: "color-mix(in srgb, var(--tb-warning) 28%, transparent)",
            }}
          >
            <span className="text-xs text-on-surface-variant">
              Asignar nuevas tareas a
            </span>
            <button
              type="button"
              onClick={() => setAutomationOpen((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0 transition-opacity hover:opacity-90 max-w-[160px]"
              style={{
                backgroundColor: "var(--tb-warning)",
                color: "var(--tb-on-warning)",
              }}
              title="Cambiar asignación automática"
            >
              <span className="truncate">
                {project.defaultAssignee || "Sin asignar"}
              </span>
              <ChevronDownIcon className="size-3 shrink-0" />
            </button>
          </div>

          {automationOpen && (
            <div className="absolute right-0 top-full mt-1.5 w-56 z-40 bg-surface-lowest border border-outline-subtle rounded-lg shadow-lg p-1.5 max-h-56 overflow-y-auto">
              <button
                type="button"
                onClick={() => {
                  onSave({ defaultAssignee: "Sin asignar" });
                  setAutomationOpen(false);
                }}
                className={`w-full text-left px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  !project.defaultAssignee || project.defaultAssignee === "Sin asignar"
                    ? "bg-primary-tint text-on-primary-tint"
                    : "text-base-content hover:bg-surface-low"
                }`}
              >
                Sin asignar
              </button>
              {accountsList.map((accName) => (
                <button
                  key={accName}
                  type="button"
                  onClick={() => {
                    onSave({ defaultAssignee: accName });
                    setAutomationOpen(false);
                  }}
                  className={`w-full text-left px-2.5 py-1.5 rounded-md text-xs font-medium truncate transition-colors ${
                    project.defaultAssignee === accName
                      ? "bg-primary-tint text-on-primary-tint"
                      : "text-base-content hover:bg-surface-low"
                  }`}
                >
                  {accName}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>
    </article>
  );
};

export default ProjectSidebarInspector;
