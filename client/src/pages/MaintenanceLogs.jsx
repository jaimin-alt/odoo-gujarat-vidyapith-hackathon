import { useState, useEffect } from "react";

const TOKEN = () => localStorage.getItem("token");
const headers = () => ({ "Content-Type": "application/json", Authorization: `Bearer ${TOKEN()}` });

export default function MaintenanceLogs() {
    const [logs, setLogs] = useState([]);
    const [vehicles, setVehicles] = useState([]);
    const [showModal, setShowModal] = useState(false);
    const [form, setForm] = useState({ vehicle_id: "", description: "", cost: "", date: new Date().toISOString().split("T")[0] });
    const [error, setError] = useState("");

    const load = async () => {
        try {
            const [l, v] = await Promise.all([
                fetch("/api/maintenance", { headers: headers() }).then(r => r.json()),
                fetch("/api/vehicles", { headers: headers() }).then(r => r.json()),
            ]);
            setLogs(l); setVehicles(v.filter(ve => ve.status !== "retired"));
        } catch { /* ignore */ }
    };
    useEffect(() => { load(); }, []);

    const create = async (e) => {
        e.preventDefault();
        setError("");
        const res = await fetch("/api/maintenance", { method: "POST", headers: headers(), body: JSON.stringify(form) });
        const data = await res.json();
        if (!res.ok) { setError(data.error); return; }
        setShowModal(false);
        setForm({ vehicle_id: "", description: "", cost: "", date: new Date().toISOString().split("T")[0] });
        load();
    };

    return (
        <div>
            <div className="page-header">
                <h1 className="page-title">🔧 Maintenance & Service Logs</h1>
                <button className="btn btn--primary" onClick={() => { setError(""); setShowModal(true); }}>+ Add Log</button>
            </div>

            <div className="glass-card" style={{ marginBottom: "1rem", padding: "0.75rem 1rem", fontSize: "0.85rem", color: "rgba(232,236,240,0.7)" }}>
                ⚠️ Adding a maintenance log automatically sets the vehicle status to <strong style={{ color: "#f59e0b" }}>"In Shop"</strong>, removing it from the dispatcher's pool.
            </div>

            <div className="data-table-wrap">
                <table className="data-table">
                    <thead><tr><th>ID</th><th>Vehicle</th><th>Plate</th><th>Description</th><th>Cost</th><th>Date</th></tr></thead>
                    <tbody>
                        {logs.map((l) => (
                            <tr key={l.id}>
                                <td style={{ fontFamily: "monospace", opacity: 0.5 }}>{l.id}</td>
                                <td>{l.vehicle_name}</td>
                                <td>{l.license_plate}</td>
                                <td>{l.description}</td>
                                <td>₹{parseFloat(l.cost).toLocaleString()}</td>
                                <td>{new Date(l.date).toLocaleDateString()}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {showModal && (
                <div className="modal-overlay" onClick={() => setShowModal(false)}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>
                        <h2 className="modal__title">Add Maintenance Log</h2>
                        {error && <p style={{ color: "#ef4444", fontSize: "0.85rem" }}>{error}</p>}
                        <form onSubmit={create}>
                            <div className="form-grid">
                                <div className="form-field"><label>Vehicle</label>
                                    <select value={form.vehicle_id} onChange={(e) => setForm({ ...form, vehicle_id: e.target.value })} required>
                                        <option value="">Select vehicle…</option>
                                        {vehicles.map(v => <option key={v.id} value={v.id}>{v.name} — {v.license_plate}</option>)}
                                    </select>
                                </div>
                                <div className="form-field"><label>Description</label><input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="e.g. Oil change" required /></div>
                                <div className="form-field"><label>Cost (₹)</label><input type="number" value={form.cost} onChange={(e) => setForm({ ...form, cost: e.target.value })} placeholder="0" /></div>
                                <div className="form-field"><label>Date</label><input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
                            </div>
                            <div className="modal__actions">
                                <button type="button" className="btn btn--secondary" onClick={() => setShowModal(false)}>Cancel</button>
                                <button type="submit" className="btn btn--primary">Add Log</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
