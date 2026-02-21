const express = require("express");
const db = require("../db");
const { authenticateToken, authorizeRoles } = require("../middleware/auth");

const router = express.Router();

// GET /api/drivers — list all drivers
router.get("/", authenticateToken, async (req, res) => {
    try {
        const { status, license_category } = req.query;
        let query = "SELECT * FROM drivers WHERE 1=1";
        const params = [];

        if (status) {
            params.push(status);
            query += ` AND status = $${params.length}`;
        }
        if (license_category) {
            params.push(license_category);
            query += ` AND license_category = $${params.length}`;
        }

        query += " ORDER BY id ASC";

        const result = await db.query(query, params);

        // Add license_expired flag to each driver
        const drivers = result.rows.map((d) => ({
            ...d,
            license_expired: new Date(d.license_expiry) < new Date(),
        }));

        res.json(drivers);
    } catch (error) {
        console.error("Drivers list error:", error.message);
        res.status(500).json({ error: "Failed to fetch drivers" });
    }
});

// GET /api/drivers/:id — single driver with stats
router.get("/:id", authenticateToken, async (req, res) => {
    try {
        const driver = await db.query("SELECT * FROM drivers WHERE id = $1", [req.params.id]);
        if (driver.rows.length === 0) {
            return res.status(404).json({ error: "Driver not found" });
        }

        // Get trip stats
        const tripStats = await db.query(
            `SELECT
                COUNT(*) FILTER (WHERE status = 'completed') AS completed_trips,
                COUNT(*) FILTER (WHERE status = 'cancelled') AS cancelled_trips,
                COUNT(*) AS total_trips
             FROM trips WHERE driver_id = $1`,
            [req.params.id]
        );

        const stats = tripStats.rows[0];
        const completionRate = parseInt(stats.total_trips) > 0
            ? ((parseInt(stats.completed_trips) / parseInt(stats.total_trips)) * 100).toFixed(1)
            : 0;

        res.json({
            ...driver.rows[0],
            license_expired: new Date(driver.rows[0].license_expiry) < new Date(),
            stats: {
                completed_trips: parseInt(stats.completed_trips),
                cancelled_trips: parseInt(stats.cancelled_trips),
                total_trips: parseInt(stats.total_trips),
                completion_rate: parseFloat(completionRate),
            },
        });
    } catch (error) {
        console.error("Driver fetch error:", error.message);
        res.status(500).json({ error: "Failed to fetch driver" });
    }
});

// POST /api/drivers — add new driver
router.post("/", authenticateToken, authorizeRoles("manager"), async (req, res) => {
    try {
        const { name, email, license_number, license_expiry, license_category } = req.body;

        if (!name || !license_number || !license_expiry || !license_category) {
            return res.status(400).json({ error: "name, license_number, license_expiry, and license_category are required." });
        }

        const validCategories = ["truck", "van", "bike"];
        if (!validCategories.includes(license_category)) {
            return res.status(400).json({ error: `license_category must be one of: ${validCategories.join(", ")}` });
        }

        // Check duplicate license
        const existing = await db.query("SELECT id FROM drivers WHERE license_number = $1", [license_number]);
        if (existing.rows.length > 0) {
            return res.status(409).json({ error: "Driver with this license number already exists." });
        }

        const result = await db.query(
            `INSERT INTO drivers (name, email, license_number, license_expiry, license_category, safety_score, status)
             VALUES ($1, $2, $3, $4, $5, 100.00, 'off_duty')
             RETURNING *`,
            [name, email || null, license_number, license_expiry, license_category]
        );

        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error("Driver create error:", error.message);
        res.status(500).json({ error: "Failed to create driver" });
    }
});

// PUT /api/drivers/:id — update driver
router.put("/:id", authenticateToken, authorizeRoles("manager", "safety_officer"), async (req, res) => {
    try {
        const { name, email, license_number, license_expiry, license_category, safety_score } = req.body;

        const result = await db.query(
            `UPDATE drivers
             SET name = COALESCE($1, name),
                 email = COALESCE($2, email),
                 license_number = COALESCE($3, license_number),
                 license_expiry = COALESCE($4, license_expiry),
                 license_category = COALESCE($5, license_category),
                 safety_score = COALESCE($6, safety_score)
             WHERE id = $7
             RETURNING *`,
            [name, email, license_number, license_expiry, license_category, safety_score, req.params.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: "Driver not found" });
        }

        res.json(result.rows[0]);
    } catch (error) {
        console.error("Driver update error:", error.message);
        res.status(500).json({ error: "Failed to update driver" });
    }
});

// PATCH /api/drivers/:id/status — toggle driver status
router.patch("/:id/status", authenticateToken, authorizeRoles("manager", "safety_officer"), async (req, res) => {
    try {
        const { status } = req.body;
        const validStatuses = ["on_duty", "off_duty", "suspended"];

        if (!status || !validStatuses.includes(status)) {
            return res.status(400).json({ error: `Status must be one of: ${validStatuses.join(", ")}` });
        }

        // Don't allow status change if driver is on trip
        const driver = await db.query("SELECT status FROM drivers WHERE id = $1", [req.params.id]);
        if (driver.rows.length === 0) {
            return res.status(404).json({ error: "Driver not found" });
        }
        if (driver.rows[0].status === "on_trip") {
            return res.status(400).json({ error: "Cannot change status — driver is currently on a trip" });
        }

        const result = await db.query(
            "UPDATE drivers SET status = $1 WHERE id = $2 RETURNING *",
            [status, req.params.id]
        );

        res.json({ message: `Driver status changed to "${status}"`, driver: result.rows[0] });
    } catch (error) {
        console.error("Driver status error:", error.message);
        res.status(500).json({ error: "Failed to update driver status" });
    }
});

// DELETE /api/drivers/:id — delete driver
router.delete("/:id", authenticateToken, authorizeRoles("manager"), async (req, res) => {
    try {
        // Check not on active trip
        const driver = await db.query("SELECT status FROM drivers WHERE id = $1", [req.params.id]);
        if (driver.rows.length === 0) {
            return res.status(404).json({ error: "Driver not found" });
        }
        if (driver.rows[0].status === "on_trip") {
            return res.status(400).json({ error: "Cannot delete — driver is currently on a trip" });
        }

        await db.query("DELETE FROM drivers WHERE id = $1", [req.params.id]);
        res.json({ message: "Driver deleted", id: parseInt(req.params.id) });
    } catch (error) {
        console.error("Driver delete error:", error.message);
        res.status(500).json({ error: "Failed to delete driver" });
    }
});

module.exports = router;
