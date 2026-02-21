import { useState, useEffect, useMemo } from "react";
import "./Dashboard.css";

const VEHICLE_TYPES = [
    { value: "All", icon: null },
    { value: "Truck", icon: "/icons/truck.png" },
    { value: "Van", icon: "/icons/van.png" },
    { value: "Bike", icon: "/icons/bike.png" },
];
const STATUSES = ["All", "On Trip", "Idle", "In Shop"];
const REGIONS = ["All", "Ahmedabad", "Surat", "Vadodara", "Rajkot"];

/* ── Status badge color helper ─────────────────────── */
function statusClass(status) {
    switch (status) {
        case "On Trip": case "on_trip": return "badge--trip";
        case "Idle": case "available": return "badge--idle";
        case "In Shop": case "in_shop": return "badge--shop";
        case "Pending": case "draft": return "badge--pending";
        case "Assigned": case "dispatched": return "badge--assigned";
        case "completed": return "badge--assigned";
        default: return "";
    }
}

/* ── Format status for display ─────────────────────── */
function formatStatus(status) {
    switch (status) {
        case "on_trip": return "On Trip";
        case "available": return "Idle";
        case "in_shop": return "In Shop";
        case "retired": return "Retired";
        case "draft": return "Pending";
        case "dispatched": return "Dispatched";
        case "completed": return "Completed";
        case "cancelled": return "Cancelled";
        default: return status;
    }
}

/* ── Dashboard component ───────────────────────────── */
export default function Dashboard({ onLogout }) {
    const [vehicles, setVehicles] = useState([]);
    const [trips, setTrips] = useState([]);
    const [kpis, setKpis] = useState({ activeFleet: 0, maintenanceAlerts: 0, utilizationRate: 0, pendingCargo: 0 });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const [typeFilter, setTypeFilter] = useState("All");
    const [statusFilter, setStatusFilter] = useState("All");
    const [regionFilter, setRegionFilter] = useState("All");

    /* ── Fetch data from backend ─────────────────────── */
    useEffect(() => {
        async function fetchDashboard() {
            try {
                const token = localStorage.getItem("token");
                if (!token) {
                    setError("Not authenticated. Please login.");
                    setLoading(false);
                    return;
                }

                // Fetch dashboard stats
                const statsRes = await fetch("/api/dashboard/stats", {
                    headers: { Authorization: `Bearer ${token}` },
                });

                if (statsRes.status === 401 || statsRes.status === 403) {
                    setError("Session expired. Please login again.");
                    localStorage.removeItem("token");
                    localStorage.removeItem("user");
                    if (onLogout) setTimeout(() => onLogout(), 2000);
                    setLoading(false);
                    return;
                }

                const statsData = await statsRes.json();

                if (!statsRes.ok) {
                    setError(statsData.error || "Failed to load dashboard.");
                    setLoading(false);
                    return;
                }

                setKpis(statsData.kpis);
                setTrips(statsData.recentTrips || []);

                // Fetch all vehicles for the fleet table
                const vehiclesRes = await fetch("/api/vehicles", {
                    headers: { Authorization: `Bearer ${token}` },
                });

                if (vehiclesRes.ok) {
                    const vehiclesData = await vehiclesRes.json();
                    setVehicles(vehiclesData);
                } else {
                    // Fallback: build vehicle list from stats
                    setVehicles([]);
                }

                setLoading(false);
            } catch (err) {
                setError("Network error. Please check your connection.");
                setLoading(false);
            }
        }

        fetchDashboard();
    }, [onLogout]);

    /* ── Filter vehicles ─────────────────────────────── */
    const filtered = useMemo(() => {
        return vehicles.filter((v) => {
            if (typeFilter !== "All" && v.type !== typeFilter.toLowerCase()) return false;
            if (statusFilter !== "All") {
                const statusMap = { "On Trip": "on_trip", "Idle": "available", "In Shop": "in_shop" };
                if (v.status !== statusMap[statusFilter]) return false;
            }
            if (regionFilter !== "All" && v.region !== regionFilter) return false;
            return true;
        });
    }, [vehicles, typeFilter, statusFilter, regionFilter]);

    /* ── Loading state ─────────────────────────────── */
    if (loading) {
        return (
            <div className="dashboard" style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh" }}>
                <p style={{ color: "rgba(232,236,240,0.6)", fontSize: "1.1rem" }}>Loading dashboard...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="dashboard" style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh", flexDirection: "column", gap: "1rem" }}>
                <p style={{ color: "#ef4444", fontSize: "1.1rem" }}>{error}</p>
                <button className="dashboard__logout" onClick={onLogout}>← Back to Login</button>
            </div>
        );
    }

    return (
        <div className="dashboard">
            {/* Header */}
            <header className="dashboard__header">
                <div className="dashboard__brand">
                    <svg className="dashboard__logo" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                        <path d="M9 17a2 2 0 11-4 0 2 2 0 014 0zM19 17a2 2 0 11-4 0 2 2 0 014 0z" />
                        <path d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1h-1m-6-1a1 1 0 001 1h1m5-1V7a2 2 0 012-2h1a2 2 0 012 2v9m-6 0a1 1 0 001 1h1" />
                    </svg>
                    <h1 className="dashboard__title">Command Center</h1>
                </div>
                <button className="dashboard__logout" onClick={onLogout} type="button">
                    ← Back to Login
                </button>
            </header>

            {/* KPI Cards */}
            <section className="dashboard__kpis" aria-label="Key Performance Indicators">
                <div className="kpi-card kpi-card--fleet">
                    <div className="kpi-card__icon">🚛</div>
                    <div className="kpi-card__info">
                        <span className="kpi-card__value">{kpis.activeFleet}</span>
                        <span className="kpi-card__label">Active Fleet</span>
                        <span className="kpi-card__sub">Vehicles on trip</span>
                    </div>
                </div>

                <div className="kpi-card kpi-card--maintenance">
                    <div className="kpi-card__icon">🔧</div>
                    <div className="kpi-card__info">
                        <span className="kpi-card__value">{kpis.maintenanceAlerts}</span>
                        <span className="kpi-card__label">Maintenance Alerts</span>
                        <span className="kpi-card__sub">Vehicles in shop</span>
                    </div>
                </div>

                <div className="kpi-card kpi-card--utilization">
                    <div className="kpi-card__icon">📊</div>
                    <div className="kpi-card__info">
                        <span className="kpi-card__value">{kpis.utilizationRate}%</span>
                        <span className="kpi-card__label">Utilization Rate</span>
                        <span className="kpi-card__sub">Assigned vs idle</span>
                    </div>
                </div>

                <div className="kpi-card kpi-card--cargo">
                    <div className="kpi-card__icon">📦</div>
                    <div className="kpi-card__info">
                        <span className="kpi-card__value">{kpis.pendingCargo}</span>
                        <span className="kpi-card__label">Pending Cargo</span>
                        <span className="kpi-card__sub">Awaiting assignment</span>
                    </div>
                </div>
            </section>

            {/* Filters */}
            <section className="dashboard__filters" aria-label="Filters">
                <div className="filter-group">
                    <label className="filter-group__label">Vehicle Type</label>
                    <div className="filter-group__icons">
                        {VEHICLE_TYPES.map((t) => (
                            <button
                                key={t.value}
                                className={`filter-icon-btn ${typeFilter === t.value ? "filter-icon-btn--active" : ""}`}
                                onClick={() => setTypeFilter(t.value)}
                                title={t.value}
                                aria-label={t.value}
                            >
                                {t.icon ? (
                                    <img src={t.icon} alt={t.value} className="filter-icon-btn__img" />
                                ) : (
                                    <svg className="filter-icon-btn__svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                        <rect x="3" y="3" width="7" height="7" rx="1.5" />
                                        <rect x="14" y="3" width="7" height="7" rx="1.5" />
                                        <rect x="3" y="14" width="7" height="7" rx="1.5" />
                                        <rect x="14" y="14" width="7" height="7" rx="1.5" />
                                    </svg>
                                )}
                                <span className="filter-icon-btn__label">{t.value}</span>
                            </button>
                        ))}
                    </div>
                </div>

                <div className="filter-group">
                    <label className="filter-group__label">Status</label>
                    <div className="filter-group__pills">
                        {STATUSES.map((s) => (
                            <button
                                key={s}
                                className={`filter-pill ${statusFilter === s ? "filter-pill--active" : ""}`}
                                onClick={() => setStatusFilter(s)}
                            >
                                {s}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="filter-group">
                    <label className="filter-group__label">Region</label>
                    <div className="filter-group__pills">
                        {REGIONS.map((r) => (
                            <button
                                key={r}
                                className={`filter-pill ${regionFilter === r ? "filter-pill--active" : ""}`}
                                onClick={() => setRegionFilter(r)}
                            >
                                {r}
                            </button>
                        ))}
                    </div>
                </div>
            </section>

            {/* Vehicle Fleet Table */}
            <section className="dashboard__table-section" aria-label="Fleet Overview">
                <h2 className="dashboard__section-title">
                    Fleet Overview
                    <span className="dashboard__section-count">{filtered.length} vehicles</span>
                </h2>
                <div className="dashboard__table-wrap">
                    <table className="dashboard__table">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Vehicle</th>
                                <th>Type</th>
                                <th>Status</th>
                                <th>Region</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="dashboard__empty">No vehicles match the selected filters.</td>
                                </tr>
                            ) : (
                                filtered.map((v) => (
                                    <tr key={v.id}>
                                        <td className="td-mono">V-{String(v.id).padStart(3, "0")}</td>
                                        <td>{v.name}</td>
                                        <td style={{ textTransform: "capitalize" }}>{v.type}</td>
                                        <td><span className={`badge ${statusClass(v.status)}`}>{formatStatus(v.status)}</span></td>
                                        <td>{v.region || "—"}</td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </section>

            {/* Recent Trips / Shipments Table */}
            <section className="dashboard__table-section" aria-label="Recent Trips">
                <h2 className="dashboard__section-title">
                    Recent Trips
                    <span className="dashboard__section-count">{trips.length} trips</span>
                </h2>
                <div className="dashboard__table-wrap">
                    <table className="dashboard__table">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Origin</th>
                                <th>Destination</th>
                                <th>Vehicle</th>
                                <th>Driver</th>
                                <th>Cargo</th>
                                <th>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {trips.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="dashboard__empty">No recent trips found.</td>
                                </tr>
                            ) : (
                                trips.map((t) => (
                                    <tr key={t.id}>
                                        <td className="td-mono">T-{String(t.id).padStart(3, "0")}</td>
                                        <td>{t.origin}</td>
                                        <td>{t.destination}</td>
                                        <td>{t.vehicle_name}</td>
                                        <td>{t.driver_name}</td>
                                        <td>{t.cargo_weight} kg</td>
                                        <td><span className={`badge ${statusClass(t.status)}`}>{formatStatus(t.status)}</span></td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </section>
        </div>
    );
}
