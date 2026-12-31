import Navbar from "./Navbar";

const ModalRouteShell = ({ children }) => (
  <div className="min-h-screen bg-canvas flex flex-col">
    <Navbar />
    {children}
  </div>
);

export default ModalRouteShell;
