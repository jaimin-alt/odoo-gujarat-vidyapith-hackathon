import { useState } from "react";
import "./DashboardLayout.css";

/* Role → allowed page keys */
const ROLE_PAGES = {
    manager: ["dashboard", "vehicles", "drivers"],
    dispatcher: ["dashboard", "trips"],
    safety_officer: ["dashboard", "maintenance", "drivers"],
    analyst: ["dashboard", "fuel", "analytics"],
};

const PAGE_META = {
    dashboard: { label: "Command Center", icon: "📊" },
    vehicles: { label: "Vehicle Registry", icon: "🚛" },
    trips: { label: "Trip Dispatcher", icon: "🗺️" },
    maintenance: { label: "Maintenance Logs", icon: "🔧" },
    drivers: { label: "Driver Safety", icon: "👷" },
    fuel: { label: "Fuel & Expenses", icon: "⛽" },
    analytics: { label: "Analytics", icon: "📈" },
};

export default function DashboardLayout({ user, onLogout, activePage, setActivePage, children }) {
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const allowedPages = ROLE_PAGES[user?.role] || ["dashboard"];

    const roleLabel = {
        manager: "Fleet Manager",
        dispatcher: "Dispatcher",
        safety_officer: "Safety Officer",
        analyst: "Financial Analyst",
    };

    return (
        <div className={`layout ${sidebarOpen ? "" : "layout--collapsed"}`}>
            {/* Sidebar */}
            <aside className="layout__sidebar">
                <div className="layout__sidebar-header">
                    <div className="layout__brand">
                        <svg className="layout__logo" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                            <path d="M9 17a2 2 0 11-4 0 2 2 0 014 0zM19 17a2 2 0 11-4 0 2 2 0 014 0z" />
                            <path d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1h-1m-6-1a1 1 0 001 1h1m5-1V7a2 2 0 012-2h1a2 2 0 012 2v9m-6 0a1 1 0 001 1h1" />
                        </svg>
                        {sidebarOpen && <span className="layout__brand-text">FleetFlow</span>}
                    </div>
                    <button
                        className="layout__toggle"
                        onClick={() => setSidebarOpen(!sidebarOpen)}
                        aria-label="Toggle sidebar"
                    >
                        {sidebarOpen ? "◀" : "▶"}
                    </button>
                </div>

                <nav className="layout__nav">
                    {allowedPages.map((key) => {
                        const meta = PAGE_META[key];
                        return (
                            <button
                                key={key}
                                className={`layout__nav-item ${activePage === key ? "layout__nav-item--active" : ""}`}
                                onClick={() => setActivePage(key)}
                            >
                                <span className="layout__nav-icon">{meta.icon}</span>
                                {sidebarOpen && <span className="layout__nav-label">{meta.label}</span>}
                            </button>
                        );
                    })}
                </nav>

                <div className="layout__sidebar-footer">
                    {sidebarOpen && (
                        <div className="layout__user-info">
                            <span className="layout__user-name">{user?.name}</span>
                            <span className="layout__user-role">{roleLabel[user?.role] || user?.role}</span>
                        </div>
                    )}
                    <button className="layout__logout" onClick={onLogout}>
                        {sidebarOpen ? "Logout" : "⏻"}
                    </button>
                </div>
            </aside>

            {/* Main content */}
            <main className="layout__content">
                {children}
            </main>
        </div>
    );
}
