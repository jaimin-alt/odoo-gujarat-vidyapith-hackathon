import { useState, useEffect } from "react";

const TOKEN = () => localStorage.getItem("token");
const headers = () => ({ "Content-Type": "application/json", Authorization: `Bearer ${TOKEN()}` });

export default function FuelExpenses() {
    const [expenses, setExpenses] = useState([]);
    const [summary, setSummary] = useState([]);
    const [vehicles, setVehicles] = useState([]);
    const [trips, setTrips] = useState([]);
    const [showModal, setShowModal] = useState(false);
    const [form, setForm] = useState({ vehicle_id: "", trip_id: "", liters: "", cost: "", date: new Date().toISOString().split("T")[0] });
    const [error, setError] = useState("");
    const [tab, setTab] = useState("expenses");

    const load = async () => {
        try {
            const [e, s, v, t] = await Promise.all([
                fetch("/api/fuel", { headers: headers() }).then(r => r.json()),
                fetch("/api/fuel/summary", { headers: headers() }).then(r => r.json()),
                fetch("/api/vehicles", { headers: headers() }).then(r => r.json()),
                fetch("/api/trips", { headers: headers() }).then(r => r.json()),
            ]);
            setExpenses(e); setSummary(s); setVehicles(v); setTrips(t);
        } catch { /* ignore */ }
    };
    useEffect(() => { load(); }, []);

    const create = async (e) => {
        e.preventDefault();
        setError("");
        const res = await fetch("/api/fuel", { method: "POST", headers: headers(), body: JSON.stringify(form) });
        const data = await res.json();
        if (!res.ok) { setError(data.error); return; }
        setShowModal(false);
        setForm({ vehicle_id: "", trip_id: "", liters: "", cost: "", date: new Date().toISOString().split("T")[0] });
        load();
    };

    return (
        <div>
            <div className="page-header">
                <h1 className="page-title">⛽ Fuel & Expense Logging</h1>
                <div className="page-actions">
                    <button className={`btn ${tab === "expenses" ? "btn--primary" : "btn--secondary"}`} onClick={() => setTab("expenses")}>Expenses</button>
                    <button className={`btn ${tab === "summary" ? "btn--primary" : "btn--secondary"}`} onClick={() => setTab("summary")}>Cost Summary</button>
                    <button className="btn btn--primary" onClick={() => { setError(""); setShowModal(true); }}>+ Record Expense</button>
                </div>
            </div>

            {tab === "expenses" && (
                <div className="data-table-wrap">
                    <table className="data-table">
                        <thead><tr><th>ID</th><th>Vehicle</th><th>Trip</th><th>Liters</th><th>Cost</th><th>Date</th></tr></thead>
                        <tbody>
                            {expenses.map((e) => (
                                <tr key={e.id}>
                                    <td style={{ fontFamily: "monospace", opacity: 0.5 }}>{e.id}</td>
                                    <td>{e.vehicle_name} ({e.license_plate})</td>
                                    <td>{e.origin && e.destination ? `${e.origin} → ${e.destination}` : "—"}</td>
                                    <td>{e.liters}L</td>
                                    <td>₹{parseFloat(e.cost).toLocaleString()}</td>
                                    <td>{new Date(e.date).toLocaleDateString()}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {tab === "summary" && (
                <div className="data-table-wrap">
                    <table className="data-table">
                        <thead><tr><th>Vehicle</th><th>Plate</th><th>Odometer</th><th>Total Liters</th><th>Fuel Cost</th><th>Maintenance Cost</th><th>Total Operational</th></tr></thead>
                        <tbody>
                            {summary.map((s) => (
                                <tr key={s.id}>
                                    <td>{s.name}</td>
                                    <td>{s.license_plate}</td>
                                    <td>{s.odometer} km</td>
                                    <td>{parseFloat(s.total_liters).toFixed(1)}L</td>
                                    <td>₹{parseFloat(s.total_fuel_cost).toLocaleString()}</td>
                                    <td>₹{parseFloat(s.total_maintenance_cost).toLocaleString()}</td>
                                    <td style={{ fontWeight: 700, color: "#f59e0b" }}>₹{parseFloat(s.total_operational_cost).toLocaleString()}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {showModal && (
                <div className="modal-overlay" onClick={() => setShowModal(false)}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>
                        <h2 className="modal__title">Record Fuel Expense</h2>
                        {error && <p style={{ color: "#ef4444", fontSize: "0.85rem" }}>{error}</p>}
                        <form onSubmit={create}>
                            <div className="form-grid">
                                <div className="form-field"><label>Vehicle</label>
                                    <select value={form.vehicle_id} onChange={(e) => setForm({ ...form, vehicle_id: e.target.value })} required>
                                        <option value="">Select vehicle…</option>
                                        {vehicles.map(v => <option key={v.id} value={v.id}>{v.name} — {v.license_plate}</option>)}
                                    </select>
                                </div>
                                <div className="form-field"><label>Trip (optional)</label>
                                    <select value={form.trip_id} onChange={(e) => setForm({ ...form, trip_id: e.target.value })}>
                                        <option value="">None</option>
                                        {trips.map(t => <option key={t.id} value={t.id}>#{t.id} {t.origin} → {t.destination}</option>)}
                                    </select>
                                </div>
                                <div className="form-field"><label>Liters</label><input type="number" step="0.1" value={form.liters} onChange={(e) => setForm({ ...form, liters: e.target.value })} required /></div>
                                <div className="form-field"><label>Cost (₹)</label><input type="number" value={form.cost} onChange={(e) => setForm({ ...form, cost: e.target.value })} required /></div>
                                <div className="form-field"><label>Date</label><input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
                            </div>
                            <div className="modal__actions">
                                <button type="button" className="btn btn--secondary" onClick={() => setShowModal(false)}>Cancel</button>
                                <button type="submit" className="btn btn--primary">Record</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
