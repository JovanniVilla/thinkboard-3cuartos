import { Suspense, lazy, useEffect } from "react";
import { Route, Routes, useLocation } from "react-router";

import ProtectedRoute from "./components/ProtectedRoute";
import RouteErrorBoundary from "./components/RouteErrorBoundary";
import ModalRouteShell from "./components/ModalRouteShell";
import AppLayout from "./components/AppLayout";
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
  const location = useLocation();
  const backgroundLocation = location.state?.backgroundLocation;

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
    <div className="relative h-full w-full min-h-screen bg-canvas text-base-content">
      <div
        className={`fixed inset-0 -z-10 pointer-events-none transition-colors duration-200 ${
          theme === "light"
            ? "bg-[#FAF8FF]"
            : "bg-[#11131B]"
        }`}
      />
      <RouteErrorBoundary>
        <Suspense fallback={<PageLoader />}>
          <Routes location={backgroundLocation || location}>
            {/* Public auth routes */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Protected workspace routes with persistent sidebar */}
            <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
              <Route path="/" element={<HomePage />} />
              <Route
                path="/note/:id"
                element={
                  <ModalRouteShell>
                    <RouteErrorBoundary>
                      <Suspense fallback={<ModalLoader />}>
                        <NoteDetailPage />
                      </Suspense>
                    </RouteErrorBoundary>
                  </ModalRouteShell>
                }
              />
              <Route
                path="/create"
                element={
                  <ModalRouteShell>
                    <RouteErrorBoundary>
                      <Suspense fallback={<ModalLoader />}>
                        <CreatePage />
                      </Suspense>
                    </RouteErrorBoundary>
                  </ModalRouteShell>
                }
              />
              <Route path="/projects" element={<ProtectedRoute noClient><ProjectsPage /></ProtectedRoute>} />
              <Route path="/projects/:id" element={<ProtectedRoute noClient><ProjectDetailPage /></ProtectedRoute>} />
            </Route>
            <Route path="/profile" element={<ProtectedRoute><ProfileSettingsPage /></ProtectedRoute>} />
            <Route path="/board-settings" element={<ProtectedRoute adminOnly><BoardSettingsPage /></ProtectedRoute>} />
          </Routes>
          {backgroundLocation && (
            <Routes>
              <Route
                path="/note/:id"
                element={
                  <ProtectedRoute>
                    <RouteErrorBoundary>
                      <Suspense fallback={<ModalLoader />}>
                        <NoteDetailPage />
                      </Suspense>
                    </RouteErrorBoundary>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/create"
                element={
                  <ProtectedRoute>
                    <RouteErrorBoundary>
                      <Suspense fallback={<ModalLoader />}>
                        <CreatePage />
                      </Suspense>
                    </RouteErrorBoundary>
                  </ProtectedRoute>
                }
              />
            </Routes>
          )}
        </Suspense>
      </RouteErrorBoundary>
      <IdleModal />
    </div>
  );
};
export default App;
