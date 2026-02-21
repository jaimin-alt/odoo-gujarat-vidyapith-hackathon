import { useState, useEffect } from "react";

const TOKEN = () => localStorage.getItem("token");
const headers = () => ({ "Content-Type": "application/json", Authorization: `Bearer ${TOKEN()}` });

export default function TripDispatcher() {
    const [trips, setTrips] = useState([]);
    const [vehicles, setVehicles] = useState([]);
    const [drivers, setDrivers] = useState([]);
    const [showModal, setShowModal] = useState(false);
    const [form, setForm] = useState({ vehicle_id: "", driver_id: "", origin: "", destination: "", cargo_weight: "" });
    const [error, setError] = useState("");

    const load = async () => {
        try {
            const [t, v, d] = await Promise.all([
                fetch("/api/trips", { headers: headers() }).then(r => r.json()),
                fetch("/api/vehicles?status=available", { headers: headers() }).then(r => r.json()),
                fetch("/api/drivers", { headers: headers() }).then(r => r.json()),
            ]);
            setTrips(t);
            setVehicles(v);
            setDrivers(d.filter(dr => dr.status !== "on_trip" && dr.status !== "suspended" && !dr.license_expired));
        } catch { /* ignore */ }
    };
    useEffect(() => { load(); }, []);

    const create = async (e) => {
        e.preventDefault();
        setError("");
        const res = await fetch("/api/trips", { method: "POST", headers: headers(), body: JSON.stringify(form) });
        const data = await res.json();
        if (!res.ok) { setError(data.error); return; }
        setShowModal(false);
        setForm({ vehicle_id: "", driver_id: "", origin: "", destination: "", cargo_weight: "" });
        load();
    };

    const changeStatus = async (id, status) => {
        let body = { status };
        // Prompt for final odometer when completing a trip
        if (status === "completed") {
            const odo = prompt("Enter final odometer reading (km):");
            if (odo === null) return; // User cancelled
            if (odo) body.final_odometer = parseFloat(odo);
        }
        const res = await fetch(`/api/trips/${id}/status`, {
            method: "PATCH", headers: headers(), body: JSON.stringify(body),
        });
        if (!res.ok) { const d = await res.json(); alert(d.error); return; }
        load();
    };

    const statusBadge = (s) => {
        const map = { draft: "gray", dispatched: "blue", completed: "green", cancelled: "red" };
        return <span className={`status-badge status-badge--${map[s] || "gray"}`}>{s}</span>;
    };

    const selectedVehicle = vehicles.find(v => v.id === parseInt(form.vehicle_id));

    return (
        <div>
            <div className="page-header">
                <h1 className="page-title">🗺️ Trip Dispatcher</h1>
                <button className="btn btn--primary" onClick={() => { setError(""); setShowModal(true); }}>+ Create Trip</button>
            </div>

            <div className="data-table-wrap">
                <table className="data-table">
                    <thead><tr><th>ID</th><th>Vehicle</th><th>Driver</th><th>Origin</th><th>Destination</th><th>Cargo</th><th>Status</th><th>Actions</th></tr></thead>
                    <tbody>
                        {trips.map((t) => (
                            <tr key={t.id}>
                                <td style={{ fontFamily: "monospace", opacity: 0.5 }}>{t.id}</td>
                                <td>{t.vehicle_name} ({t.license_plate})</td>
                                <td>{t.driver_name}</td>
                                <td>{t.origin}</td>
                                <td>{t.destination}</td>
                                <td>{t.cargo_weight} kg</td>
                                <td>{statusBadge(t.status)}</td>
                                <td>
                                    <div style={{ display: "flex", gap: "0.3rem" }}>
                                        {t.status === "draft" && <>
                                            <button className="btn btn--primary btn--sm" onClick={() => changeStatus(t.id, "dispatched")}>Dispatch</button>
                                            <button className="btn btn--danger btn--sm" onClick={() => changeStatus(t.id, "cancelled")}>Cancel</button>
                                        </>}
                                        {t.status === "dispatched" && <>
                                            <button className="btn btn--primary btn--sm" onClick={() => changeStatus(t.id, "completed")}>Complete</button>
                                            <button className="btn btn--danger btn--sm" onClick={() => changeStatus(t.id, "cancelled")}>Cancel</button>
                                        </>}
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {showModal && (
                <div className="modal-overlay" onClick={() => setShowModal(false)}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>
                        <h2 className="modal__title">Create New Trip</h2>
                        {error && <p style={{ color: "#ef4444", fontSize: "0.85rem" }}>{error}</p>}
                        <form onSubmit={create}>
                            <div className="form-grid">
                                <div className="form-field"><label>Vehicle</label>
                                    <select value={form.vehicle_id} onChange={(e) => setForm({ ...form, vehicle_id: e.target.value })} required>
                                        <option value="">Select vehicle…</option>
                                        {vehicles.map(v => <option key={v.id} value={v.id}>{v.name} — {v.license_plate} (max {v.max_capacity}kg)</option>)}
                                    </select>
                                </div>
                                <div className="form-field"><label>Driver</label>
                                    <select value={form.driver_id} onChange={(e) => setForm({ ...form, driver_id: e.target.value })} required>
                                        <option value="">Select driver…</option>
                                        {drivers.map(d => <option key={d.id} value={d.id}>{d.name} — {d.license_category}</option>)}
                                    </select>
                                </div>
                                <div className="form-field"><label>Origin</label><input value={form.origin} onChange={(e) => setForm({ ...form, origin: e.target.value })} placeholder="e.g. Mumbai Warehouse" required /></div>
                                <div className="form-field"><label>Destination</label><input value={form.destination} onChange={(e) => setForm({ ...form, destination: e.target.value })} placeholder="e.g. Delhi Hub" required /></div>
                                <div className="form-field"><label>Cargo Weight (kg) {selectedVehicle ? `(max ${selectedVehicle.max_capacity})` : ""}</label>
                                    <input type="number" value={form.cargo_weight} onChange={(e) => setForm({ ...form, cargo_weight: e.target.value })} required />
                                </div>
                            </div>
                            <div className="modal__actions">
                                <button type="button" className="btn btn--secondary" onClick={() => setShowModal(false)}>Cancel</button>
                                <button type="submit" className="btn btn--primary">Create Trip</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
