import { useState, useEffect } from "react";

const TOKEN = () => localStorage.getItem("token");
const headers = () => ({ Authorization: `Bearer ${TOKEN()}` });

export default function Analytics() {
    const [data, setData] = useState(null);

    const load = async () => {
        try {
            const res = await fetch("/api/analytics/overview", { headers: headers() });
            if (res.ok) setData(await res.json());
        } catch { /* ignore */ }
    };
    useEffect(() => { load(); }, []);

    const exportCSV = () => {
        window.open(`/api/analytics/export?format=csv&token=${TOKEN()}`, "_blank");
    };

    if (!data) return <div style={{ padding: "2rem", opacity: 0.5 }}>Loading analytics…</div>;

    const tripStatusMap = {};
    data.tripStats.forEach(t => { tripStatusMap[t.status] = parseInt(t.count); });

    return (
        <div>
            <div className="page-header">
                <h1 className="page-title">📈 Analytics & Reports</h1>
                <button className="btn btn--primary" onClick={exportCSV}>📥 Export CSV</button>
            </div>

            {/* Cost Summary Cards */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1rem", marginBottom: "2rem" }}>
                <div className="glass-card">
                    <div style={{ fontSize: "0.75rem", textTransform: "uppercase", color: "rgba(232,236,240,0.5)", marginBottom: "0.5rem" }}>Total Fuel Cost</div>
                    <div style={{ fontSize: "1.8rem", fontWeight: 700, color: "#f59e0b" }}>₹{data.costs.totalFuel.toLocaleString()}</div>
                </div>
                <div className="glass-card">
                    <div style={{ fontSize: "0.75rem", textTransform: "uppercase", color: "rgba(232,236,240,0.5)", marginBottom: "0.5rem" }}>Total Maintenance</div>
                    <div style={{ fontSize: "1.8rem", fontWeight: 700, color: "#ef4444" }}>₹{data.costs.totalMaintenance.toLocaleString()}</div>
                </div>
                <div className="glass-card">
                    <div style={{ fontSize: "0.75rem", textTransform: "uppercase", color: "rgba(232,236,240,0.5)", marginBottom: "0.5rem" }}>Total Operational</div>
                    <div style={{ fontSize: "1.8rem", fontWeight: 700, color: "#00d4aa" }}>₹{data.costs.totalOperational.toLocaleString()}</div>
                </div>
                <div className="glass-card">
                    <div style={{ fontSize: "0.75rem", textTransform: "uppercase", color: "rgba(232,236,240,0.5)", marginBottom: "0.5rem" }}>Fleet Size</div>
                    <div style={{ fontSize: "1.8rem", fontWeight: 700, color: "#818cf8" }}>{data.fleetSize}</div>
                </div>
            </div>

            {/* Trip Stats */}
            <h2 style={{ fontSize: "1.1rem", fontWeight: 600, marginBottom: "0.75rem" }}>Trip Statistics</h2>
            <div style={{ display: "flex", gap: "1rem", marginBottom: "2rem", flexWrap: "wrap" }}>
                {["draft", "dispatched", "completed", "cancelled"].map(s => (
                    <div key={s} className="glass-card" style={{ textAlign: "center", minWidth: "120px" }}>
                        <div style={{ fontSize: "1.5rem", fontWeight: 700 }}>{tripStatusMap[s] || 0}</div>
                        <div style={{ fontSize: "0.75rem", textTransform: "uppercase", color: "rgba(232,236,240,0.5)" }}>{s}</div>
                    </div>
                ))}
            </div>

            {/* Fuel Efficiency Table */}
            <h2 style={{ fontSize: "1.1rem", fontWeight: 600, marginBottom: "0.75rem" }}>Fuel Efficiency (km/L)</h2>
            <div className="data-table-wrap">
                <table className="data-table">
                    <thead><tr><th>Vehicle</th><th>Plate</th><th>Odometer</th><th>Total Liters</th><th>km/L</th></tr></thead>
                    <tbody>
                        {data.fuelEfficiency.map((v) => (
                            <tr key={v.id}>
                                <td>{v.name}</td>
                                <td>{v.license_plate}</td>
                                <td>{v.odometer} km</td>
                                <td>{parseFloat(v.total_liters).toFixed(1)}L</td>
                                <td style={{ fontWeight: 700, color: parseFloat(v.km_per_liter) > 5 ? "#00d4aa" : "#f59e0b" }}>
                                    {parseFloat(v.km_per_liter).toFixed(2)}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
