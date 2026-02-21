import { useState, useEffect } from "react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import "./Dashboard.css";

const TOKEN = () => localStorage.getItem("token");
const headers = () => ({ Authorization: `Bearer ${TOKEN()}` });

/* ── Status badge color helper ─────────────────────── */
function statusClass(status) {
    switch (status) {
        case "On Trip": case "on_trip": case "dispatched": return "badge--trip";
        case "Idle": case "available": return "badge--idle";
        case "In Shop": case "in_shop": return "badge--shop";
        case "Pending": case "draft": return "badge--pending";
        case "Assigned": case "completed": return "badge--assigned";
        default: return "";
    }
}

const VEHICLE_TYPES = [
    { value: "All", icon: null },
    { value: "truck", icon: "/icons/truck.png" },
    { value: "van", icon: "/icons/van.png" },
    { value: "bike", icon: "/icons/bike.png" },
];
const STATUSES = ["All", "available", "on_trip", "in_shop", "retired"];
const REGIONS = ["All"];

/* ── Dashboard component ───────────────────────────── */
export default function Dashboard() {
    const [vehicles, setVehicles] = useState([]);
    const [trips, setTrips] = useState([]);
    const [typeFilter, setTypeFilter] = useState("All");
    const [statusFilter, setStatusFilter] = useState("All");
    const [kpis, setKpis] = useState({ activeFleet: 0, maintenanceAlerts: 0, utilizationRate: 0, pendingCargo: 0 });

    useEffect(() => {
        const load = async () => {
            try {
                const [vRes, statsRes] = await Promise.all([
                    fetch("/api/vehicles", { headers: headers() }),
                    fetch("/api/dashboard/stats", { headers: headers() }),
                ]);
                if (vRes.ok) setVehicles(await vRes.json());
                if (statsRes.ok) {
                    const stats = await statsRes.json();
                    setKpis(stats.kpis);
                    setTrips(stats.recentTrips || []);
                    // Build unique regions
                }
            } catch { /* ignore */ }
        };
        load();
    }, []);

    const filtered = vehicles.filter((v) => {
        if (typeFilter !== "All" && v.type !== typeFilter) return false;
        if (statusFilter !== "All" && v.status !== statusFilter) return false;
        return true;
    });

    return (
        <div className="dashboard" style={{ padding: 0, background: "none", minHeight: "auto" }}>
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

                <div className="kpi-card kpi-card--utilization" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', paddingRight: '1rem' }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem', width: '100%' }}>
                        <div className="kpi-card__icon">📊</div>
                        <div className="kpi-card__info" style={{ flex: 1 }}>
                            <span className="kpi-card__value">{kpis.utilizationRate}%</span>
                            <span className="kpi-card__label">Utilization Rate</span>
                        </div>
                    </div>
                    {/* Animated Apple-Style Donut Chart */}
                    <div style={{ width: '100%', height: '100px', alignSelf: 'center', marginTop: '0.25rem' }}>
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={[
                                        { name: 'Active', value: kpis.utilizationRate },
                                        { name: 'Idle', value: 100 - kpis.utilizationRate }
                                    ]}
                                    innerRadius={30}
                                    outerRadius={45}
                                    paddingAngle={5}
                                    dataKey="value"
                                    stroke="none"
                                >
                                    <Cell key="cell-0" fill="#6366f1" />  {/* Active - Indigo */}
                                    <Cell key="cell-1" fill="rgba(255,255,255,0.1)" /> {/* Idle - Translucent */}
                                </Pie>
                                <Tooltip
                                    cursor={{ fill: 'transparent' }}
                                    contentStyle={{ background: 'rgba(30, 30, 35, 0.85)', backdropFilter: 'blur(20px)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', color: '#fff' }}
                                    itemStyle={{ color: '#fff' }}
                                />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                <div className="kpi-card kpi-card--cargo">
                    <div className="kpi-card__icon">📦</div>
                    <div className="kpi-card__info">
                        <span className="kpi-card__value">{kpis.pendingCargo}</span>
                        <span className="kpi-card__label">Pending Cargo</span>
                        <span className="kpi-card__sub">Awaiting dispatch</span>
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
                                {s === "All" ? s : s.replace("_", " ")}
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
                            <tr><th>ID</th><th>Vehicle</th><th>Type</th><th>Status</th><th>Region</th></tr>
                        </thead>
                        <tbody>
                            {filtered.length === 0 ? (
                                <tr><td colSpan={5} className="dashboard__empty">No vehicles match the selected filters.</td></tr>
                            ) : (
                                filtered.map((v) => (
                                    <tr key={v.id}>
                                        <td className="td-mono">{v.id}</td>
                                        <td>{v.name}</td>
                                        <td>{v.type}</td>
                                        <td><span className={`badge ${statusClass(v.status)}`}>{v.status.replace("_", " ")}</span></td>
                                        <td>{v.region || "—"}</td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </section>

            {/* Recent Trips */}
            {trips.length > 0 && (
                <section className="dashboard__table-section" aria-label="Recent Trips">
                    <h2 className="dashboard__section-title">
                        Recent Trips
                        <span className="dashboard__section-count">{trips.length} trips</span>
                    </h2>
                    <div className="dashboard__table-wrap">
                        <table className="dashboard__table">
                            <thead>
                                <tr><th>ID</th><th>Vehicle</th><th>Driver</th><th>Route</th><th>Cargo</th><th>Status</th></tr>
                            </thead>
                            <tbody>
                                {trips.map((t) => (
                                    <tr key={t.id}>
                                        <td className="td-mono">{t.id}</td>
                                        <td>{t.vehicle_name}</td>
                                        <td>{t.driver_name}</td>
                                        <td>{t.origin} → {t.destination}</td>
                                        <td>{t.cargo_weight} kg</td>
                                        <td><span className={`badge ${statusClass(t.status)}`}>{t.status}</span></td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>
            )}
        </div>
    );
}
