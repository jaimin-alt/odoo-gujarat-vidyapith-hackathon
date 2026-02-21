import { useState, useEffect } from "react";

const TOKEN = () => localStorage.getItem("token");
const headers = () => ({ "Content-Type": "application/json", Authorization: `Bearer ${TOKEN()}` });

export default function DriverSafety() {
    const [drivers, setDrivers] = useState([]);
    const [showModal, setShowModal] = useState(false);
    const [form, setForm] = useState({ name: "", email: "", license_number: "", license_expiry: "", license_category: "truck" });
    const [error, setError] = useState("");

    const load = async () => {
        try {
            const res = await fetch("/api/drivers", { headers: headers() });
            if (res.ok) setDrivers(await res.json());
        } catch { /* ignore */ }
    };
    useEffect(() => { load(); }, []);

    const create = async (e) => {
        e.preventDefault();
        setError("");
        const res = await fetch("/api/drivers", { method: "POST", headers: headers(), body: JSON.stringify(form) });
        const data = await res.json();
        if (!res.ok) { setError(data.error); return; }
        setShowModal(false);
        setForm({ name: "", email: "", license_number: "", license_expiry: "", license_category: "truck" });
        load();
    };

    const changeStatus = async (id, status) => {
        await fetch(`/api/drivers/${id}/status`, {
            method: "PATCH", headers: headers(), body: JSON.stringify({ status }),
        });
        load();
    };

    const statusBadge = (s) => {
        const map = { on_duty: "green", off_duty: "gray", on_trip: "blue", suspended: "red" };
        return <span className={`status-badge status-badge--${map[s] || "gray"}`}>{s.replace("_", " ")}</span>;
    };

    const safetyColor = (score) => {
        if (score >= 90) return "#00d4aa";
        if (score >= 70) return "#f59e0b";
        return "#ef4444";
    };

    return (
        <div>
            <div className="page-header">
                <h1 className="page-title">👷 Driver Performance & Safety</h1>
                <button className="btn btn--primary" onClick={() => { setError(""); setShowModal(true); }}>+ Add Driver</button>
            </div>

            <div className="data-table-wrap">
                <table className="data-table">
                    <thead><tr><th>ID</th><th>Name</th><th>License</th><th>Expiry</th><th>Category</th><th>Safety Score</th><th>Trips</th><th>Status</th><th>Actions</th></tr></thead>
                    <tbody>
                        {drivers.map((d) => (
                            <tr key={d.id}>
                                <td style={{ fontFamily: "monospace", opacity: 0.5 }}>{d.id}</td>
                                <td>{d.name}</td>
                                <td style={{ fontFamily: "monospace", fontSize: "0.8rem" }}>{d.license_number}</td>
                                <td>
                                    <span style={{ color: d.license_expired ? "#ef4444" : "inherit", fontWeight: d.license_expired ? 600 : 400 }}>
                                        {new Date(d.license_expiry).toLocaleDateString()}
                                        {d.license_expired && " ⚠️ EXPIRED"}
                                    </span>
                                </td>
                                <td>{d.license_category}</td>
                                <td>
                                    <span style={{ color: safetyColor(parseFloat(d.safety_score)), fontWeight: 700 }}>
                                        {parseFloat(d.safety_score).toFixed(1)}
                                    </span>
                                </td>
                                <td>{d.completed_trips || 0} / {d.total_trips || 0}</td>
                                <td>{statusBadge(d.status)}</td>
                                <td>
                                    <div style={{ display: "flex", gap: "0.3rem", flexWrap: "wrap" }}>
                                        {d.status !== "on_trip" && <>
                                            {d.status !== "on_duty" && <button className="btn btn--primary btn--sm" onClick={() => changeStatus(d.id, "on_duty")}>On Duty</button>}
                                            {d.status !== "off_duty" && <button className="btn btn--secondary btn--sm" onClick={() => changeStatus(d.id, "off_duty")}>Off Duty</button>}
                                            {d.status !== "suspended" && <button className="btn btn--danger btn--sm" onClick={() => changeStatus(d.id, "suspended")}>Suspend</button>}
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
                        <h2 className="modal__title">Add New Driver</h2>
                        {error && <p style={{ color: "#ef4444", fontSize: "0.85rem" }}>{error}</p>}
                        <form onSubmit={create}>
                            <div className="form-grid">
                                <div className="form-field"><label>Full Name</label><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
                                <div className="form-field"><label>Email</label><input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="Optional" /></div>
                                <div className="form-field"><label>License Number</label><input value={form.license_number} onChange={(e) => setForm({ ...form, license_number: e.target.value })} placeholder="e.g. DL-005-VAN" required /></div>
                                <div className="form-field"><label>License Expiry</label><input type="date" value={form.license_expiry} onChange={(e) => setForm({ ...form, license_expiry: e.target.value })} required /></div>
                                <div className="form-field"><label>License Category</label>
                                    <select value={form.license_category} onChange={(e) => setForm({ ...form, license_category: e.target.value })}>
                                        <option value="truck">Truck</option><option value="van">Van</option><option value="bike">Bike</option>
                                    </select>
                                </div>
                            </div>
                            <div className="modal__actions">
                                <button type="button" className="btn btn--secondary" onClick={() => setShowModal(false)}>Cancel</button>
                                <button type="submit" className="btn btn--primary">Add Driver</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
