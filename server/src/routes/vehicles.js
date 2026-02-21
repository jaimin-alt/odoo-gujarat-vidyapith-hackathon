const express = require("express");
const db = require("../db");
const { authenticateToken, authorizeRoles } = require("../middleware/auth");

const router = express.Router();

// GET /api/vehicles — list all vehicles (with optional filters)
router.get("/", authenticateToken, async (req, res) => {
    try {
        const { type, status, region } = req.query;
        let query = "SELECT * FROM vehicles WHERE 1=1";
        const params = [];
        if (type) { params.push(type); query += ` AND type = $${params.length}`; }
        if (status) { params.push(status); query += ` AND status = $${params.length}`; }
        if (region) { params.push(region); query += ` AND region = $${params.length}`; }
        query += " ORDER BY id ASC";
        const result = await db.query(query, params);
        res.json(result.rows);
    } catch (error) {
        console.error("Vehicles list error:", error.message);
        res.status(500).json({ error: "Failed to fetch vehicles" });
    }
});

// GET /api/vehicles/:id — get single vehicle
router.get("/:id", authenticateToken, async (req, res) => {
    try {
        const result = await db.query("SELECT * FROM vehicles WHERE id = $1", [req.params.id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: "Vehicle not found" });
        }
        res.json(result.rows[0]);
    } catch (error) {
        console.error("Vehicle fetch error:", error.message);
        res.status(500).json({ error: "Failed to fetch vehicle" });
    }
});

// POST /api/vehicles — create new vehicle (manager only)
router.post("/", authenticateToken, authorizeRoles("manager"), async (req, res) => {
    try {
        const { name, license_plate, type, max_capacity, odometer, region } = req.body;
        if (!name || !license_plate || !type || !max_capacity) {
            return res.status(400).json({ error: "Name, license plate, type, and max capacity are required." });
        }
        const validTypes = ["truck", "van", "bike"];
        if (!validTypes.includes(type)) {
            return res.status(400).json({ error: `Type must be one of: ${validTypes.join(", ")}` });
        }
        const existing = await db.query("SELECT id FROM vehicles WHERE license_plate = $1", [license_plate]);
        if (existing.rows.length > 0) {
            return res.status(409).json({ error: "Vehicle with this license plate already exists." });
        }
        const result = await db.query(
            `INSERT INTO vehicles (name, license_plate, type, max_capacity, odometer, region, status)
             VALUES ($1, $2, $3, $4, $5, $6, 'available') RETURNING *`,
            [name, license_plate, type, max_capacity, odometer || 0, region || null]
        );
        res.status(201).json(result.rows[0]);
    } catch (error) {
        if (error.code === "23505") return res.status(409).json({ error: "License plate already exists." });
        console.error("Vehicle create error:", error.message);
        res.status(500).json({ error: "Failed to create vehicle" });
    }
});

// PUT /api/vehicles/:id — update vehicle (manager only)
router.put("/:id", authenticateToken, authorizeRoles("manager"), async (req, res) => {
    try {
        const { name, license_plate, type, max_capacity, odometer, region, status } = req.body;
        if (status) {
            const validStatuses = ["available", "on_trip", "in_shop", "retired"];
            if (!validStatuses.includes(status)) {
                return res.status(400).json({ error: `Status must be one of: ${validStatuses.join(", ")}` });
            }
        }
        const result = await db.query(
            `UPDATE vehicles
             SET name = COALESCE($1, name),
                 license_plate = COALESCE($2, license_plate),
                 type = COALESCE($3, type),
                 max_capacity = COALESCE($4, max_capacity),
                 odometer = COALESCE($5, odometer),
                 region = COALESCE($6, region),
                 status = COALESCE($7, status)
             WHERE id = $8 RETURNING *`,
            [name, license_plate, type, max_capacity, odometer, region, status, req.params.id]
        );
        if (result.rows.length === 0) return res.status(404).json({ error: "Vehicle not found" });
        res.json(result.rows[0]);
    } catch (error) {
        if (error.code === "23505") return res.status(409).json({ error: "License plate already exists." });
        console.error("Vehicle update error:", error.message);
        res.status(500).json({ error: "Failed to update vehicle" });
    }
});

// PATCH /api/vehicles/:id/status — toggle status (manager only)
router.patch("/:id/status", authenticateToken, authorizeRoles("manager"), async (req, res) => {
    try {
        const { status } = req.body;
        if (!["available", "retired", "in_shop"].includes(status)) {
            return res.status(400).json({ error: "Invalid status." });
        }
        const result = await db.query("UPDATE vehicles SET status=$1 WHERE id=$2 RETURNING *", [status, req.params.id]);
        if (result.rows.length === 0) return res.status(404).json({ error: "Vehicle not found" });
        res.json(result.rows[0]);
    } catch (error) {
        console.error("Toggle vehicle status error:", error.message);
        res.status(500).json({ error: "Failed to update status" });
    }
});

// PATCH /api/vehicles/:id/retire — toggle retired status
router.patch("/:id/retire", authenticateToken, authorizeRoles("manager"), async (req, res) => {
    try {
        const vehicle = await db.query("SELECT * FROM vehicles WHERE id = $1", [req.params.id]);
        if (vehicle.rows.length === 0) return res.status(404).json({ error: "Vehicle not found" });
        const newStatus = vehicle.rows[0].status === "retired" ? "available" : "retired";
        const result = await db.query("UPDATE vehicles SET status = $1 WHERE id = $2 RETURNING *", [newStatus, req.params.id]);
        res.json({ message: `Vehicle ${newStatus === "retired" ? "retired" : "reactivated"}`, vehicle: result.rows[0] });
    } catch (error) {
        console.error("Vehicle retire error:", error.message);
        res.status(500).json({ error: "Failed to update vehicle status" });
    }
});

// DELETE /api/vehicles/:id — delete vehicle (manager only)
router.delete("/:id", authenticateToken, authorizeRoles("manager"), async (req, res) => {
    try {
        const result = await db.query("DELETE FROM vehicles WHERE id = $1 RETURNING id", [req.params.id]);
        if (result.rows.length === 0) return res.status(404).json({ error: "Vehicle not found" });
        res.json({ message: "Vehicle deleted", id: result.rows[0].id });
    } catch (error) {
        console.error("Vehicle delete error:", error.message);
        res.status(500).json({ error: "Failed to delete vehicle" });
    }
});

module.exports = router;
