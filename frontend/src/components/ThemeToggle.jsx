import { useTheme } from "../lib/ThemeContext";
import { SunIcon, MoonIcon } from "lucide-react";

const ThemeToggle = ({ className = "" }) => {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={`btn btn-ghost btn-sm btn-square rounded-md border border-outline-subtle bg-base-100 hover:bg-base-200 hover:border-primary/40 transition-all duration-120 ease-out active:scale-95 ${className}`}
      title={theme === "light" ? "Cambiar a modo oscuro" : "Cambiar a modo claro"}
    >
      {theme === "light" ? (
        <MoonIcon className="size-4 text-primary transition-transform duration-120" />
      ) : (
        <SunIcon className="size-4 text-warning transition-transform duration-120" />
      )}
    </button>
  );
};

export default ThemeToggle;
