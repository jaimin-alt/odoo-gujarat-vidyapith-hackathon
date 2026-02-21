import { useState } from "react";
import AuthPage from "./pages/AuthPage";
import DashboardLayout from "./pages/DashboardLayout";
import Dashboard from "./pages/Dashboard";
import VehicleRegistry from "./pages/VehicleRegistry";
import TripDispatcher from "./pages/TripDispatcher";
import MaintenanceLogs from "./pages/MaintenanceLogs";
import DriverSafety from "./pages/DriverSafety";
import FuelExpenses from "./pages/FuelExpenses";
import Analytics from "./pages/Analytics";

const PAGE_COMPONENTS = {
  dashboard: Dashboard,
  vehicles: VehicleRegistry,
  trips: TripDispatcher,
  maintenance: MaintenanceLogs,
  drivers: DriverSafety,
  fuel: FuelExpenses,
  analytics: Analytics,
};

function App() {
  const [page, setPage] = useState(() => {
    const token = localStorage.getItem("token");
    const user = localStorage.getItem("user");
    return token && user ? "dashboard" : "auth";
  });
  const [activePage, setActivePage] = useState("dashboard");

  const user = (() => {
    try { return JSON.parse(localStorage.getItem("user")); } catch { return null; }
  })();

  const handleLogin = () => setPage("dashboard");

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setPage("auth");
    setActivePage("dashboard");
  };

  if (page === "auth") {
    return <AuthPage onLoginSuccess={handleLogin} />;
  }

  const ActiveComponent = PAGE_COMPONENTS[activePage] || Dashboard;

  return (
    <DashboardLayout
      user={user}
      onLogout={handleLogout}
      activePage={activePage}
      setActivePage={setActivePage}
    >
      <ActiveComponent />
    </DashboardLayout>
  );
}

export default App;
