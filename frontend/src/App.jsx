import { Suspense, lazy } from "react";
import { Route, Routes } from "react-router";

import ProtectedRoute from "./components/ProtectedRoute";
import { useTheme } from "./lib/ThemeContext";
import IdleModal from "./components/timetracking/IdleModal";

const HomePage = lazy(() => import("./pages/HomePage"));
const CreatePage = lazy(() => import("./pages/CreatePage"));
const NoteDetailPage = lazy(() => import("./pages/NoteDetailPage"));
const BoardSettingsPage = lazy(() => import("./pages/BoardSettingsPage"));
const ProfileSettingsPage = lazy(() => import("./pages/ProfileSettingsPage"));
const ProjectsPage = lazy(() => import("./pages/ProjectsPage"));
const ProjectDetailPage = lazy(() => import("./pages/ProjectDetailPage"));
const LoginPage = lazy(() => import("./pages/LoginPage"));
const RegisterPage = lazy(() => import("./pages/RegisterPage"));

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

  return (
    <div className="relative h-full w-full min-h-screen">
      <div
        className={`absolute inset-0 -z-10 h-full w-full items-center px-5 py-24 transition-all duration-500 ${
          theme === "light"
            ? "[background:radial-gradient(125%_125%_at_50%_10%,#ffffff_60%,#00FF9D15_100%)]"
            : "[background:radial-gradient(125%_125%_at_50%_10%,#000000_60%,#00FF9D40_100%)]"
        }`}
      />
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
                <Suspense fallback={<ModalLoader />}>
                  <NoteDetailPage />
                </Suspense>
              }
            />
            <Route
              path="create"
              element={
                <Suspense fallback={<ModalLoader />}>
                  <CreatePage />
                </Suspense>
              }
            />
          </Route>
          <Route path="/projects" element={<ProtectedRoute noClient><ProjectsPage /></ProtectedRoute>} />
          <Route path="/projects/:id" element={<ProtectedRoute noClient><ProjectDetailPage /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><ProfileSettingsPage /></ProtectedRoute>} />
          <Route path="/board-settings" element={<ProtectedRoute adminOnly><BoardSettingsPage /></ProtectedRoute>} />
        </Routes>
      </Suspense>
      <IdleModal />
    </div>
  );
};
export default App;
