import { useState, useMemo } from "react";
import "./Dashboard.css";

/* ── Mock data ─────────────────────────────────────── */
const VEHICLES = [
    { id: "V-001", name: "Tata Ace HT", type: "Truck", status: "On Trip", region: "North" },
    { id: "V-002", name: "Ashok Leyland 12T", type: "Truck", status: "On Trip", region: "South" },
    { id: "V-003", name: "Maruti Eeco", type: "Van", status: "Idle", region: "East" },
    { id: "V-004", name: "Mahindra Bolero", type: "Van", status: "On Trip", region: "West" },
    { id: "V-005", name: "BharatBenz 1617", type: "Truck", status: "In Shop", region: "North" },
    { id: "V-006", name: "Bajaj Maxima", type: "Van", status: "In Shop", region: "South" },
    { id: "V-007", name: "Hero Xpulse", type: "Bike", status: "On Trip", region: "East" },
    { id: "V-008", name: "TVS Star City", type: "Bike", status: "Idle", region: "West" },
    { id: "V-009", name: "Tata 407", type: "Truck", status: "On Trip", region: "North" },
    { id: "V-010", name: "Force Traveller", type: "Van", status: "On Trip", region: "South" },
    { id: "V-011", name: "Eicher Pro 2049", type: "Truck", status: "Idle", region: "East" },
    { id: "V-012", name: "Honda Activa", type: "Bike", status: "On Trip", region: "West" },
    { id: "V-013", name: "Tata Ultra 1918", type: "Truck", status: "In Shop", region: "North" },
    { id: "V-014", name: "Piaggio Ape", type: "Van", status: "On Trip", region: "South" },
    { id: "V-015", name: "Royal Enfield", type: "Bike", status: "Idle", region: "East" },
    { id: "V-016", name: "Tata Signa 3518", type: "Truck", status: "On Trip", region: "West" },
];

const SHIPMENTS = [
    { id: "S-001", origin: "Mumbai", dest: "Delhi", weight: "2.4T", status: "Pending" },
    { id: "S-002", origin: "Chennai", dest: "Bangalore", weight: "1.1T", status: "Pending" },
    { id: "S-003", origin: "Kolkata", dest: "Patna", weight: "0.8T", status: "Pending" },
    { id: "S-004", origin: "Ahmedabad", dest: "Jaipur", weight: "3.6T", status: "Assigned" },
    { id: "S-005", origin: "Hyderabad", dest: "Pune", weight: "1.9T", status: "Pending" },
    { id: "S-006", origin: "Lucknow", dest: "Kanpur", weight: "0.5T", status: "Assigned" },
    { id: "S-007", origin: "Surat", dest: "Vadodara", weight: "2.1T", status: "Pending" },
    { id: "S-008", origin: "Kochi", dest: "Trivandrum", weight: "1.3T", status: "Assigned" },
];

const VEHICLE_TYPES = [
    { value: "All", icon: null },
    { value: "Truck", icon: "/icons/truck.png" },
    { value: "Van", icon: "/icons/van.png" },
    { value: "Bike", icon: "/icons/bike.png" },
];
const STATUSES = ["All", "On Trip", "Idle", "In Shop"];
const REGIONS = ["All", "North", "South", "East", "West"];

/* ── Status badge color helper ─────────────────────── */
function statusClass(status) {
    switch (status) {
        case "On Trip": return "badge--trip";
        case "Idle": return "badge--idle";
        case "In Shop": return "badge--shop";
        case "Pending": return "badge--pending";
        case "Assigned": return "badge--assigned";
        default: return "";
    }
}

/* ── Dashboard component ───────────────────────────── */
export default function Dashboard({ onLogout }) {
    const [typeFilter, setTypeFilter] = useState("All");
    const [statusFilter, setStatusFilter] = useState("All");
    const [regionFilter, setRegionFilter] = useState("All");

    const filtered = useMemo(() => {
        return VEHICLES.filter((v) => {
            if (typeFilter !== "All" && v.type !== typeFilter) return false;
            if (statusFilter !== "All" && v.status !== statusFilter) return false;
            if (regionFilter !== "All" && v.region !== regionFilter) return false;
            return true;
        });
    }, [typeFilter, statusFilter, regionFilter]);

    /* KPIs computed from filtered data */
    const activeFleet = filtered.filter((v) => v.status === "On Trip").length;
    const maintenanceAlerts = filtered.filter((v) => v.status === "In Shop").length;
    const idle = filtered.filter((v) => v.status === "Idle").length;
    const utilization = filtered.length > 0
        ? Math.round(((filtered.length - idle) / filtered.length) * 100)
        : 0;
    const pendingCargo = SHIPMENTS.filter((s) => s.status === "Pending").length;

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
                        <span className="kpi-card__value">{activeFleet}</span>
                        <span className="kpi-card__label">Active Fleet</span>
                        <span className="kpi-card__sub">Vehicles on trip</span>
                    </div>
                </div>

                <div className="kpi-card kpi-card--maintenance">
                    <div className="kpi-card__icon">🔧</div>
                    <div className="kpi-card__info">
                        <span className="kpi-card__value">{maintenanceAlerts}</span>
                        <span className="kpi-card__label">Maintenance Alerts</span>
                        <span className="kpi-card__sub">Vehicles in shop</span>
                    </div>
                </div>

                <div className="kpi-card kpi-card--utilization">
                    <div className="kpi-card__icon">📊</div>
                    <div className="kpi-card__info">
                        <span className="kpi-card__value">{utilization}%</span>
                        <span className="kpi-card__label">Utilization Rate</span>
                        <span className="kpi-card__sub">Assigned vs idle</span>
                    </div>
                </div>

                <div className="kpi-card kpi-card--cargo">
                    <div className="kpi-card__icon">📦</div>
                    <div className="kpi-card__info">
                        <span className="kpi-card__value">{pendingCargo}</span>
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
                                        <td className="td-mono">{v.id}</td>
                                        <td>{v.name}</td>
                                        <td>{v.type}</td>
                                        <td><span className={`badge ${statusClass(v.status)}`}>{v.status}</span></td>
                                        <td>{v.region}</td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </section>

            {/* Pending Shipments Table */}
            <section className="dashboard__table-section" aria-label="Shipments">
                <h2 className="dashboard__section-title">
                    Shipments
                    <span className="dashboard__section-count">{SHIPMENTS.length} total</span>
                </h2>
                <div className="dashboard__table-wrap">
                    <table className="dashboard__table">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Origin</th>
                                <th>Destination</th>
                                <th>Weight</th>
                                <th>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {SHIPMENTS.map((s) => (
                                <tr key={s.id}>
                                    <td className="td-mono">{s.id}</td>
                                    <td>{s.origin}</td>
                                    <td>{s.dest}</td>
                                    <td>{s.weight}</td>
                                    <td><span className={`badge ${statusClass(s.status)}`}>{s.status}</span></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>
        </div>
    );
}
