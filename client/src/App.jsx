import { useState } from "react";
import AuthPage from "./pages/AuthPage";
import Dashboard from "./pages/Dashboard";

function App() {
  const [page, setPage] = useState("auth");

  if (page === "dashboard") {
    return <Dashboard onLogout={() => setPage("auth")} />;
  }

  return <AuthPage onLoginSuccess={() => setPage("dashboard")} />;
}

export default App;
