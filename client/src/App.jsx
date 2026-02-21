import { useState, useEffect } from "react";
import "./App.css";

function App() {
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetch("/api/health")
      .then((res) => res.json())
      .then((data) => {
        setHealth(data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, []);

  return (
    <div className="app">
      <header className="app-header">
        <h1>🚀 Full-Stack App</h1>
        <p className="subtitle">React + Express + PostgreSQL</p>
      </header>

      <main className="status-card">
        <h2>System Status</h2>

        {loading && <p className="loading">Checking connection...</p>}

        {error && (
          <div className="status-item error">
            <span className="label">Error:</span>
            <span className="value">{error}</span>
          </div>
        )}

        {health && (
          <>
            <div className="status-item">
              <span className="label">Server:</span>
              <span className={`value ${health.status === "ok" ? "ok" : "fail"}`}>
                {health.status === "ok" ? "✅ Running" : "❌ Down"}
              </span>
            </div>
            <div className="status-item">
              <span className="label">Database:</span>
              <span className={`value ${health.database === "connected" ? "ok" : "fail"}`}>
                {health.database === "connected" ? "✅ Connected" : "❌ Disconnected"}
              </span>
            </div>
            {health.timestamp && (
              <div className="status-item">
                <span className="label">DB Time:</span>
                <span className="value">{new Date(health.timestamp).toLocaleString()}</span>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}

export default App;
