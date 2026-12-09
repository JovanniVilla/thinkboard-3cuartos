import { Suspense, lazy, useEffect } from "react";
import { Route, Routes } from "react-router";

import ProtectedRoute from "./components/ProtectedRoute";
import RouteErrorBoundary from "./components/RouteErrorBoundary";
import { useTheme } from "./lib/ThemeContext";
import IdleModal from "./components/timetracking/IdleModal";

const lazyWithRetry = (importer) =>
  lazy(() =>
    importer()
      .then((module) => {
        sessionStorage.removeItem("tb_chunk_reload_attempted");
        return module;
      })
      .catch((error) => {
        const reloadKey = "tb_chunk_reload_attempted";
        if (!sessionStorage.getItem(reloadKey)) {
          sessionStorage.setItem(reloadKey, "1");
          window.location.reload();
          return new Promise(() => {});
        }
        throw error;
      })
  );

const HomePage = lazyWithRetry(() => import("./pages/HomePage"));
const CreatePage = lazyWithRetry(() => import("./pages/CreatePage"));
const NoteDetailPage = lazyWithRetry(() => import("./pages/NoteDetailPage"));
const BoardSettingsPage = lazyWithRetry(() => import("./pages/BoardSettingsPage"));
const ProfileSettingsPage = lazyWithRetry(() => import("./pages/ProfileSettingsPage"));
const ProjectsPage = lazyWithRetry(() => import("./pages/ProjectsPage"));
const ProjectDetailPage = lazyWithRetry(() => import("./pages/ProjectDetailPage"));
const LoginPage = lazyWithRetry(() => import("./pages/LoginPage"));
const RegisterPage = lazyWithRetry(() => import("./pages/RegisterPage"));

const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center">
    <span className="loading loading-spinner loading-lg text-primary" />
  </div>
);

const ModalLoader = () => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[1px]">
    <span className="loading loading-spinner loading-lg text-primary" />
  </div>
);

const App = () => {
  const { theme } = useTheme();

  useEffect(() => {
    const handlePreloadError = () => {
      const reloadKey = "tb_chunk_reload_attempted";
      if (!sessionStorage.getItem(reloadKey)) {
        sessionStorage.setItem(reloadKey, "1");
        window.location.reload();
      }
    };
    window.addEventListener("vite:preloadError", handlePreloadError);
    return () => window.removeEventListener("vite:preloadError", handlePreloadError);
  }, []);

  return (
    <div className="relative h-full w-full min-h-screen">
      <div
        className={`absolute inset-0 -z-10 h-full w-full items-center px-5 py-24 transition-all duration-500 ${
          theme === "light"
            ? "[background:radial-gradient(125%_125%_at_50%_10%,#ffffff_60%,#00FF9D15_100%)]"
            : "[background:radial-gradient(125%_125%_at_50%_10%,#000000_60%,#00FF9D40_100%)]"
        }`}
      />
      <RouteErrorBoundary>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            {/* Public auth routes */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Protected routes */}
            <Route path="/" element={<ProtectedRoute><HomePage /></ProtectedRoute>}>
              <Route
                path="note/:id"
                element={
                  <RouteErrorBoundary>
                    <Suspense fallback={<ModalLoader />}>
                      <NoteDetailPage />
                    </Suspense>
                  </RouteErrorBoundary>
                }
              />
              <Route
                path="create"
                element={
                  <RouteErrorBoundary>
                    <Suspense fallback={<ModalLoader />}>
                      <CreatePage />
                    </Suspense>
                  </RouteErrorBoundary>
                }
              />
            </Route>
            <Route path="/projects" element={<ProtectedRoute noClient><ProjectsPage /></ProtectedRoute>} />
            <Route path="/projects/:id" element={<ProtectedRoute noClient><ProjectDetailPage /></ProtectedRoute>} />
            <Route path="/profile" element={<ProtectedRoute><ProfileSettingsPage /></ProtectedRoute>} />
            <Route path="/board-settings" element={<ProtectedRoute adminOnly><BoardSettingsPage /></ProtectedRoute>} />
          </Routes>
        </Suspense>
      </RouteErrorBoundary>
      <IdleModal />
    </div>
  );
};
export default App;
