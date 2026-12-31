import { Link, useNavigate, useLocation } from "react-router";
import { getModalState } from "../lib/modalRoutes";
import { PlusIcon, SettingsIcon, UserRoundCogIcon, LogOutIcon, UserIcon, ShieldIcon, FolderKeyIcon, MenuIcon } from "lucide-react";
import ThemeToggle from "./ThemeToggle";
import { useAuth } from "../lib/AuthContext";
import { useBoardConfig } from "../lib/useBoardConfig";
import toast from "react-hot-toast";
import GlobalTimerWidget from "./timetracking/GlobalTimerWidget";

const Navbar = ({ onOpenMobileSidebar, hideDesktopProjectsLink = false } = {}) => {
  const { user, isAdmin, logout } = useAuth();
  const { boardConfig } = useBoardConfig();
  const navigate = useNavigate();
  const location = useLocation();
  const isProjectsRoute =
    location.pathname === "/projects" || location.pathname.startsWith("/projects/");

  const handleLogout = async () => {
    try {
      await logout();
      toast.success("Sesión cerrada");
      navigate("/login");
    } catch {
      toast.error("Error al cerrar sesión");
    }
  };

  // Generate initials from user name
  const getInitials = (name) => {
    if (!name) return "?";
    return name
      .split(" ")
      .map((w) => w[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <header className="bg-base-100 border-b border-outline-subtle w-full sticky top-0 z-40 h-14 shrink-0">
      <div className="w-full h-full px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 shrink-0 min-w-0">
            {onOpenMobileSidebar && (
              <button
                type="button"
                onClick={onOpenMobileSidebar}
                aria-label="Abrir barra lateral"
                title="Abrir barra lateral"
                className="lg:hidden btn btn-ghost btn-sm btn-square rounded-md border border-outline-subtle bg-base-100 text-on-surface-variant hover:bg-base-200 hover:text-primary shrink-0"
              >
                <MenuIcon className="size-4" />
              </button>
            )}
            <Link to="/" className="flex items-center gap-2.5 shrink-0 group">
              <img src="/logo.png" alt="Logo" className="w-8 h-8 sm:w-9 sm:h-9 object-contain shrink-0 rounded-md" />
              <div className="hidden sm:flex items-baseline gap-2 min-w-0">
                <h1 className="font-display text-[22px] md:text-[26px] leading-none font-bold text-primary tracking-[-0.02em] truncate max-w-[200px] md:max-w-[300px] group-hover:text-primary-container transition-colors duration-120">
                  {boardConfig?.projectName || "ThinkBoard"}
                </h1>
              </div>
            </Link>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <ThemeToggle />

            {user?.role !== "client" && (
              <Link
                to={"/projects"}
                aria-current={isProjectsRoute ? "page" : undefined}
                className={`${hideDesktopProjectsLink ? "lg:hidden " : ""}btn btn-ghost btn-sm btn-square rounded-md border transition-all duration-120 ease-out ${
                  isProjectsRoute
                    ? "bg-primary-tint text-on-primary-tint border-primary/40 hover:bg-primary-tint/80"
                    : "border-outline-subtle bg-base-100 text-on-surface-variant hover:bg-base-200 hover:text-primary hover:border-primary/40"
                }`}
                title="Proyectos"
              >
                <FolderKeyIcon className="size-4" />
              </Link>
            )}

            <Link
              to={"/create"}
              state={getModalState(location)}
              className="btn btn-primary btn-sm h-8 min-h-8 rounded-md px-3 sm:px-3.5 gap-1.5 font-semibold text-[13px] tracking-[0.01em]"
              title="New Note"
            >
              <PlusIcon className="size-4" />
              <span className="hidden sm:inline">New Note</span>
            </Link>

            {/* Global Timer Widget */}
            {user && <GlobalTimerWidget />}

            {/* User dropdown */}
            {user && (
              <div className="dropdown dropdown-end">
                <div
                  tabIndex={0}
                  role="button"
                  className="flex items-center gap-2 h-8 pl-1 pr-1 sm:pr-3 rounded-full border border-outline-subtle bg-base-100 hover:bg-base-200 hover:border-secondary/40 transition-colors duration-120 ease-out cursor-pointer"
                >
                  <div
                    className="w-6 h-6 rounded-full flex items-center justify-center text-white font-bold text-[11px] shrink-0"
                    style={{ backgroundColor: user.color || "#712AE2" }}
                  >
                    <span>{getInitials(user.name)}</span>
                  </div>
                  <span className="hidden md:inline text-[13px] font-semibold text-base-content max-w-[135px] truncate">
                    {user.name}
                  </span>
                </div>
                <ul
                  tabIndex={0}
                  className="dropdown-content menu bg-base-100 border border-outline-subtle rounded-lg shadow-lg w-64 p-2 mt-2 z-50"
                >
                  {/* User info header */}
                  <li className="pointer-events-none px-3 py-2 border-b border-outline-subtle mb-1">
                    <div className="flex items-center gap-3 p-0 hover:bg-transparent">
                      <div
                        className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 text-white font-bold text-xs"
                        style={{ backgroundColor: user.color || "#712AE2" }}
                      >
                        <span>{getInitials(user.name)}</span>
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-base-content truncate">{user.name}</p>
                        <p className="text-xs text-on-surface-variant truncate">{user.jobTitle || user.email}</p>
                        <div className="flex items-center gap-1 mt-1">
                          {isAdmin ? (
                            <span className="badge badge-xs rounded-full bg-primary-tint text-on-primary-tint border-0 font-semibold gap-1 px-2 py-1">
                              <ShieldIcon className="size-2.5" />
                              Admin
                            </span>
                          ) : (
                            <span className="badge badge-xs rounded-full bg-surface-mid text-on-surface-variant border-0 font-semibold gap-1 px-2 py-1">
                              <UserIcon className="size-2.5" />
                              Usuario
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </li>

                  {/* Profile Config */}
                  <li>
                    <Link
                      to="/profile"
                      onClick={() => document.activeElement?.blur()}
                      className="text-base-content hover:bg-base-200 rounded-md font-medium gap-2 transition-colors duration-120"
                    >
                      <UserRoundCogIcon className="size-4 text-primary" />
                      Configuración de perfil
                    </Link>
                  </li>

                  {/* Board Settings - Admin only */}
                  {isAdmin && (
                    <li>
                      <Link
                        to="/board-settings"
                        onClick={() => document.activeElement?.blur()}
                        className="text-base-content hover:bg-base-200 rounded-md font-medium gap-2 transition-colors duration-120"
                      >
                        <SettingsIcon className="size-4 text-secondary" />
                        Gestión del Tablero
                      </Link>
                    </li>
                  )}

                  {/* Proyectos link on mobile dropdown */}
                  <li className={`sm:hidden ${user?.role === "client" ? "hidden" : ""}`}>
                    <Link
                      to="/projects"
                      aria-current={isProjectsRoute ? "page" : undefined}
                      onClick={() => document.activeElement?.blur()}
                      className={`hover:bg-base-200 rounded-md font-medium gap-2 transition-colors duration-120 ${
                        isProjectsRoute ? "bg-primary-tint/60 text-on-primary-tint" : "text-base-content"
                      }`}
                    >
                      <FolderKeyIcon className={`size-4 ${isProjectsRoute ? "text-on-primary-tint" : "text-accent"}`} />
                      Proyectos
                    </Link>
                  </li>

                  {/* Logout */}
                  <li className="border-t border-outline-subtle mt-1 pt-1">
                    <button
                      onClick={handleLogout}
                      className="text-error hover:bg-error/10 hover:text-error rounded-md font-medium gap-2 transition-colors duration-120"
                    >
                      <LogOutIcon className="size-4" />
                      Cerrar sesión
                    </button>
                  </li>
                </ul>
              </div>
            )}
          </div>
      </div>
    </header>
  );
};
export default Navbar;
