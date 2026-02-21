const express = require("express");
const db = require("../db");
const { authenticateToken, authorizeRoles } = require("../middleware/auth");

const router = express.Router();

// GET /api/maintenance — list all maintenance logs
router.get("/", authenticateToken, async (req, res) => {
    try {
        const { vehicle_id } = req.query;
        let query = `
            SELECT ml.*, v.name AS vehicle_name, v.license_plate
            FROM maintenance_logs ml
            JOIN vehicles v ON ml.vehicle_id = v.id
        `;
        const params = [];

        if (vehicle_id) {
            params.push(vehicle_id);
            query += ` WHERE ml.vehicle_id = $${params.length}`;
        }

        query += " ORDER BY ml.date DESC, ml.created_at DESC";

        const result = await db.query(query, params);
        res.json(result.rows);
    } catch (error) {
        console.error("Maintenance list error:", error.message);
        res.status(500).json({ error: "Failed to fetch maintenance logs" });
    }
});

// POST /api/maintenance — create maintenance log (auto-sets vehicle to "in_shop")
router.post("/", authenticateToken, authorizeRoles("manager", "safety_officer"), async (req, res) => {
    try {
        const { vehicle_id, description, cost, date } = req.body;

        if (!vehicle_id || !description) {
            return res.status(400).json({ error: "vehicle_id and description are required." });
        }

        // Check vehicle exists
        const vehicle = await db.query("SELECT * FROM vehicles WHERE id = $1", [vehicle_id]);
        if (vehicle.rows.length === 0) {
            return res.status(404).json({ error: "Vehicle not found" });
        }

        // Create log
        const result = await db.query(
            `INSERT INTO maintenance_logs (vehicle_id, description, cost, date)
             VALUES ($1, $2, $3, $4)
             RETURNING *`,
            [vehicle_id, description, cost || 0, date || new Date().toISOString().split("T")[0]]
        );

        // AUTO-LOGIC: Set vehicle status to "in_shop"
        await db.query("UPDATE vehicles SET status = 'in_shop' WHERE id = $1", [vehicle_id]);

        res.status(201).json({
            message: "Maintenance log created — vehicle moved to In Shop",
            log: result.rows[0],
        });
    } catch (error) {
        console.error("Maintenance create error:", error.message);
        res.status(500).json({ error: "Failed to create maintenance log" });
    }
});

// PATCH /api/maintenance/:id/resolve — mark maintenance as resolved, vehicle back to available
router.patch("/:id/resolve", authenticateToken, authorizeRoles("manager", "safety_officer"), async (req, res) => {
    try {
        const log = await db.query("SELECT * FROM maintenance_logs WHERE id = $1", [req.params.id]);
        if (log.rows.length === 0) {
            return res.status(404).json({ error: "Maintenance log not found" });
        }

        // Set vehicle back to available
        await db.query("UPDATE vehicles SET status = 'available' WHERE id = $1", [log.rows[0].vehicle_id]);

        res.json({ message: "Maintenance resolved — vehicle back to Available" });
    } catch (error) {
        console.error("Maintenance resolve error:", error.message);
        res.status(500).json({ error: "Failed to resolve maintenance" });
    }
});

// DELETE /api/maintenance/:id — delete maintenance log
router.delete("/:id", authenticateToken, authorizeRoles("manager"), async (req, res) => {
    try {
        const result = await db.query("DELETE FROM maintenance_logs WHERE id = $1 RETURNING id", [req.params.id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: "Maintenance log not found" });
        }
        res.json({ message: "Maintenance log deleted", id: result.rows[0].id });
    } catch (error) {
        console.error("Maintenance delete error:", error.message);
        res.status(500).json({ error: "Failed to delete maintenance log" });
    }
});

module.exports = router;
