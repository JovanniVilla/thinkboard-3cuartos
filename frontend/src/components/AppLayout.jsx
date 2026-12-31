import { useState } from "react";
import { Outlet } from "react-router";
import Sidebar from "./Sidebar";
import Navbar from "./Navbar";

const AppLayout = () => {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  return (
    <div className="h-screen w-full flex overflow-hidden bg-canvas">
      <Sidebar
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />
      <div className="flex-1 min-w-0 flex flex-col h-full overflow-hidden">
        <Navbar
          onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
          hideDesktopProjectsLink
        />
        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden flex flex-col">
          <Outlet />
        </div>
      </div>
    </div>
  );
};

export default AppLayout;
