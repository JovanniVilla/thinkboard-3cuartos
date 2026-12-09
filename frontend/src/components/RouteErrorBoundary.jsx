import { Component } from "react";

const isChunkLoadError = (error) => {
  const message = error?.message || "";
  return (
    error?.name === "ChunkLoadError" ||
    message.includes("Failed to fetch dynamically imported module") ||
    message.includes("Importing a module script failed") ||
    message.includes("error loading dynamically imported module")
  );
};

class RouteErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("Error al cargar la vista:", error, errorInfo);

    if (isChunkLoadError(error)) {
      const reloadKey = "tb_chunk_reload_attempted";
      if (!sessionStorage.getItem(reloadKey)) {
        sessionStorage.setItem(reloadKey, "1");
        window.location.reload();
      }
    }
  }

  handleReload = () => {
    sessionStorage.removeItem("tb_chunk_reload_attempted");
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="card bg-base-100 border border-base-content/10 shadow-2xl max-w-md w-full">
            <div className="card-body p-6 text-center space-y-3">
              <h2 className="text-lg font-semibold text-base-content">
                No se pudo cargar esta vista
              </h2>
              <p className="text-sm text-base-content/70">
                Ocurrió un error al abrir el módulo. Intenta recargar la página para obtener la versión más reciente.
              </p>
              <div className="flex items-center justify-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    this.setState({ hasError: false, error: null });
                    window.history.back();
                  }}
                  className="btn btn-sm btn-ghost"
                >
                  Volver
                </button>
                <button
                  type="button"
                  onClick={this.handleReload}
                  className="btn btn-sm btn-primary"
                >
                  Recargar página
                </button>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default RouteErrorBoundary;
