import { useState, useEffect } from "react";
import "../pages/DashboardLayout.css";

const TOKEN = () => localStorage.getItem("token");
const headers = () => ({ "Content-Type": "application/json", Authorization: `Bearer ${TOKEN()}` });

export default function VehicleRegistry() {
    const [vehicles, setVehicles] = useState([]);
    const [showModal, setShowModal] = useState(false);
    const [editing, setEditing] = useState(null);
    const [form, setForm] = useState({ name: "", license_plate: "", type: "truck", max_capacity: "", odometer: "0", region: "" });
    const [error, setError] = useState("");

    const load = async () => {
        try {
            const res = await fetch("/api/vehicles", { headers: headers() });
            if (res.ok) setVehicles(await res.json());
        } catch { /* ignore */ }
    };
    useEffect(() => { load(); }, []);

    const openNew = () => { setEditing(null); setForm({ name: "", license_plate: "", type: "truck", max_capacity: "", odometer: "0", region: "" }); setError(""); setShowModal(true); };
    const openEdit = (v) => { setEditing(v); setForm({ name: v.name, license_plate: v.license_plate, type: v.type, max_capacity: v.max_capacity, odometer: v.odometer, region: v.region || "" }); setError(""); setShowModal(true); };

    const save = async (e) => {
        e.preventDefault();
        setError("");
        const url = editing ? `/api/vehicles/${editing.id}` : "/api/vehicles";
        const method = editing ? "PUT" : "POST";
        const res = await fetch(url, { method, headers: headers(), body: JSON.stringify(form) });
        const data = await res.json();
        if (!res.ok) { setError(data.error); return; }
        setShowModal(false);
        load();
    };

    const toggleStatus = async (v, newStatus) => {
        await fetch(`/api/vehicles/${v.id}/status`, {
            method: "PATCH", headers: headers(), body: JSON.stringify({ status: newStatus }),
        });
        load();
    };

    const statusBadge = (s) => {
        const map = { available: "green", on_trip: "blue", in_shop: "yellow", retired: "gray" };
        return <span className={`status-badge status-badge--${map[s] || "gray"}`}>{s.replace("_", " ")}</span>;
    };

    return (
        <div>
            <div className="page-header">
                <h1 className="page-title">🚛 Vehicle Registry</h1>
                <button className="btn btn--primary" onClick={openNew}>+ Add Vehicle</button>
            </div>

            <div className="data-table-wrap">
                <table className="data-table">
                    <thead><tr><th>ID</th><th>Name</th><th>Plate</th><th>Type</th><th>Capacity</th><th>Odometer</th><th>Region</th><th>Status</th><th>Actions</th></tr></thead>
                    <tbody>
                        {vehicles.map((v) => (
                            <tr key={v.id}>
                                <td style={{ fontFamily: "monospace", opacity: 0.5 }}>{v.id}</td>
                                <td>{v.name}</td>
                                <td>{v.license_plate}</td>
                                <td>{v.type}</td>
                                <td>{v.max_capacity} kg</td>
                                <td>{v.odometer} km</td>
                                <td>{v.region || "—"}</td>
                                <td>{statusBadge(v.status)}</td>
                                <td>
                                    <div style={{ display: "flex", gap: "0.3rem" }}>
                                        <button className="btn btn--secondary btn--sm" onClick={() => openEdit(v)}>Edit</button>
                                        {v.status !== "retired" ? (
                                            <button className="btn btn--danger btn--sm" onClick={() => toggleStatus(v, "retired")}>Retire</button>
                                        ) : (
                                            <button className="btn btn--sm btn--primary" onClick={() => toggleStatus(v, "available")}>Reactivate</button>
                                        )}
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
                        <h2 className="modal__title">{editing ? "Edit Vehicle" : "Add Vehicle"}</h2>
                        {error && <p style={{ color: "#ef4444", fontSize: "0.85rem" }}>{error}</p>}
                        <form onSubmit={save}>
                            <div className="form-grid">
                                <div className="form-field"><label>Name</label><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
                                <div className="form-field"><label>License Plate</label><input value={form.license_plate} onChange={(e) => setForm({ ...form, license_plate: e.target.value })} required /></div>
                                <div className="form-field"><label>Type</label>
                                    <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                                        <option value="truck">Truck</option><option value="van">Van</option><option value="bike">Bike</option>
                                    </select>
                                </div>
                                <div className="form-field"><label>Max Capacity (kg)</label><input type="number" value={form.max_capacity} onChange={(e) => setForm({ ...form, max_capacity: e.target.value })} required /></div>
                                <div className="form-field"><label>Odometer (km)</label><input type="number" value={form.odometer} onChange={(e) => setForm({ ...form, odometer: e.target.value })} /></div>
                                <div className="form-field"><label>Region</label><input value={form.region} onChange={(e) => setForm({ ...form, region: e.target.value })} placeholder="e.g. Ahmedabad" /></div>
                            </div>
                            <div className="modal__actions">
                                <button type="button" className="btn btn--secondary" onClick={() => setShowModal(false)}>Cancel</button>
                                <button type="submit" className="btn btn--primary">{editing ? "Update" : "Create"}</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
