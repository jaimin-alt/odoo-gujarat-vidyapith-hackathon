const express = require("express");
const db = require("../db");
const { authenticateToken, authorizeRoles } = require("../middleware/auth");

const router = express.Router();

// GET /api/trips — list all trips (with optional filters)
router.get("/", authenticateToken, async (req, res) => {
    try {
        const { status, vehicle_id, driver_id } = req.query;
        let query = `
            SELECT t.*, v.name AS vehicle_name, v.license_plate, v.max_capacity,
                   d.name AS driver_name
            FROM trips t
            JOIN vehicles v ON t.vehicle_id = v.id
            JOIN drivers d ON t.driver_id = d.id
            WHERE 1=1
        `;
        const params = [];
        if (status) { params.push(status); query += ` AND t.status = $${params.length}`; }
        if (vehicle_id) { params.push(vehicle_id); query += ` AND t.vehicle_id = $${params.length}`; }
        if (driver_id) { params.push(driver_id); query += ` AND t.driver_id = $${params.length}`; }
        query += " ORDER BY t.created_at DESC";
        const result = await db.query(query, params);
        res.json(result.rows);
    } catch (error) {
        console.error("Trips list error:", error.message);
        res.status(500).json({ error: "Failed to fetch trips" });
    }
});

// GET /api/trips/:id — get single trip
router.get("/:id", authenticateToken, async (req, res) => {
    try {
        const result = await db.query(
            `SELECT t.*, v.name AS vehicle_name, v.license_plate, v.max_capacity,
                    d.name AS driver_name
             FROM trips t
             JOIN vehicles v ON t.vehicle_id = v.id
             JOIN drivers d ON t.driver_id = d.id
             WHERE t.id = $1`,
            [req.params.id]
        );
        if (result.rows.length === 0) return res.status(404).json({ error: "Trip not found" });
        res.json(result.rows[0]);
    } catch (error) {
        console.error("Trip fetch error:", error.message);
        res.status(500).json({ error: "Failed to fetch trip" });
    }
});

// POST /api/trips — create new trip (manager/dispatcher)
router.post("/", authenticateToken, authorizeRoles("manager", "dispatcher"), async (req, res) => {
    try {
        const { vehicle_id, driver_id, origin, destination, cargo_weight } = req.body;
        if (!vehicle_id || !driver_id || !origin || !destination || !cargo_weight) {
            return res.status(400).json({ error: "All fields required: vehicle_id, driver_id, origin, destination, cargo_weight" });
        }

        // Check vehicle exists and is available
        const vehicle = await db.query("SELECT * FROM vehicles WHERE id = $1", [vehicle_id]);
        if (vehicle.rows.length === 0) return res.status(404).json({ error: "Vehicle not found" });
        if (vehicle.rows[0].status !== "available") {
            return res.status(400).json({ error: `Vehicle is currently "${vehicle.rows[0].status}" — must be "available"` });
        }

        // VALIDATION: cargo weight vs max capacity
        if (parseFloat(cargo_weight) > parseFloat(vehicle.rows[0].max_capacity)) {
            return res.status(400).json({
                error: `Cargo weight (${cargo_weight} kg) exceeds vehicle max capacity (${vehicle.rows[0].max_capacity} kg)`,
            });
        }

        // Check driver exists and is available
        const driver = await db.query("SELECT * FROM drivers WHERE id = $1", [driver_id]);
        if (driver.rows.length === 0) return res.status(404).json({ error: "Driver not found" });
        if (driver.rows[0].status === "on_trip") {
            return res.status(400).json({ error: "Driver is already on a trip" });
        }
        if (driver.rows[0].status === "suspended") {
            return res.status(400).json({ error: "Driver is suspended and cannot be assigned" });
        }

        // Check license expiry
        if (new Date(driver.rows[0].license_expiry) < new Date()) {
            return res.status(400).json({ error: "Driver's license has expired — cannot assign to trip" });
        }

        // Check license category matches vehicle type
        if (driver.rows[0].license_category !== vehicle.rows[0].type) {
            return res.status(400).json({
                error: `Driver's license category (${driver.rows[0].license_category}) does not match vehicle type (${vehicle.rows[0].type})`,
            });
        }

        // Create trip as "draft"
        const result = await db.query(
            `INSERT INTO trips (vehicle_id, driver_id, origin, destination, cargo_weight, status)
             VALUES ($1, $2, $3, $4, $5, 'draft') RETURNING *`,
            [vehicle_id, driver_id, origin, destination, cargo_weight]
        );
        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error("Trip create error:", error.message);
        res.status(500).json({ error: "Failed to create trip" });
    }
});

// PATCH /api/trips/:id/status — generic lifecycle transition (dispatcher)
router.patch("/:id/status", authenticateToken, authorizeRoles("manager", "dispatcher"), async (req, res) => {
    try {
        const { status, final_odometer } = req.body;
        const validTransitions = {
            draft: ["dispatched", "cancelled"],
            dispatched: ["completed", "cancelled"],
        };

        const tripResult = await db.query("SELECT * FROM trips WHERE id = $1", [req.params.id]);
        if (tripResult.rows.length === 0) return res.status(404).json({ error: "Trip not found" });
        const trip = tripResult.rows[0];

        const allowed = validTransitions[trip.status];
        if (!allowed || !allowed.includes(status)) {
            return res.status(400).json({ error: `Cannot change from '${trip.status}' to '${status}'.` });
        }

        const completedAt = status === "completed" ? "NOW()" : "NULL";
        const result = await db.query(
            `UPDATE trips SET status=$1, completed_at=${completedAt} WHERE id=$2 RETURNING *`,
            [status, req.params.id]
        );

        if (status === "dispatched") {
            await db.query("UPDATE vehicles SET status='on_trip' WHERE id=$1", [trip.vehicle_id]);
            await db.query("UPDATE drivers SET status='on_trip' WHERE id=$1", [trip.driver_id]);
        } else if (status === "completed" || status === "cancelled") {
            if (status === "completed" && final_odometer) {
                await db.query("UPDATE vehicles SET status='available', odometer=$1 WHERE id=$2", [final_odometer, trip.vehicle_id]);
            } else {
                await db.query("UPDATE vehicles SET status='available' WHERE id=$1", [trip.vehicle_id]);
            }
            await db.query("UPDATE drivers SET status='off_duty' WHERE id=$1", [trip.driver_id]);
            if (status === "completed") {
                await db.query("UPDATE drivers SET safety_score = LEAST(safety_score + 0.5, 100) WHERE id=$1", [trip.driver_id]);
            }
        }

        res.json(result.rows[0]);
    } catch (error) {
        console.error("Update trip status error:", error.message);
        res.status(500).json({ error: "Failed to update trip status" });
    }
});

// PATCH /api/trips/:id/dispatch — Draft → Dispatched
router.patch("/:id/dispatch", authenticateToken, authorizeRoles("manager", "dispatcher"), async (req, res) => {
    try {
        const trip = await db.query("SELECT * FROM trips WHERE id = $1", [req.params.id]);
        if (trip.rows.length === 0) return res.status(404).json({ error: "Trip not found" });
        if (trip.rows[0].status !== "draft") {
            return res.status(400).json({ error: `Cannot dispatch — trip is currently "${trip.rows[0].status}"` });
        }
        const result = await db.query("UPDATE trips SET status = 'dispatched' WHERE id = $1 RETURNING *", [req.params.id]);
        await db.query("UPDATE vehicles SET status = 'on_trip' WHERE id = $1", [trip.rows[0].vehicle_id]);
        await db.query("UPDATE drivers SET status = 'on_trip' WHERE id = $1", [trip.rows[0].driver_id]);
        res.json({ message: "Trip dispatched", trip: result.rows[0] });
    } catch (error) {
        console.error("Trip dispatch error:", error.message);
        res.status(500).json({ error: "Failed to dispatch trip" });
    }
});

// PATCH /api/trips/:id/complete — Dispatched → Completed
router.patch("/:id/complete", authenticateToken, authorizeRoles("manager", "dispatcher"), async (req, res) => {
    try {
        const { final_odometer } = req.body;
        const trip = await db.query("SELECT * FROM trips WHERE id = $1", [req.params.id]);
        if (trip.rows.length === 0) return res.status(404).json({ error: "Trip not found" });
        if (trip.rows[0].status !== "dispatched") {
            return res.status(400).json({ error: `Cannot complete — trip is currently "${trip.rows[0].status}"` });
        }
        const result = await db.query("UPDATE trips SET status = 'completed', completed_at = NOW() WHERE id = $1 RETURNING *", [req.params.id]);
        if (final_odometer) {
            await db.query("UPDATE vehicles SET status = 'available', odometer = $1 WHERE id = $2", [final_odometer, trip.rows[0].vehicle_id]);
        } else {
            await db.query("UPDATE vehicles SET status = 'available' WHERE id = $1", [trip.rows[0].vehicle_id]);
        }
        await db.query("UPDATE drivers SET status = 'off_duty', safety_score = LEAST(safety_score + 0.5, 100) WHERE id = $1", [trip.rows[0].driver_id]);
        res.json({ message: "Trip completed", trip: result.rows[0] });
    } catch (error) {
        console.error("Trip complete error:", error.message);
        res.status(500).json({ error: "Failed to complete trip" });
    }
});

// PATCH /api/trips/:id/cancel — Any → Cancelled
router.patch("/:id/cancel", authenticateToken, authorizeRoles("manager", "dispatcher"), async (req, res) => {
    try {
        const trip = await db.query("SELECT * FROM trips WHERE id = $1", [req.params.id]);
        if (trip.rows.length === 0) return res.status(404).json({ error: "Trip not found" });
        if (trip.rows[0].status === "completed" || trip.rows[0].status === "cancelled") {
            return res.status(400).json({ error: `Cannot cancel — trip is already "${trip.rows[0].status}"` });
        }
        const wasDispatched = trip.rows[0].status === "dispatched";
        const result = await db.query("UPDATE trips SET status = 'cancelled' WHERE id = $1 RETURNING *", [req.params.id]);
        if (wasDispatched) {
            await db.query("UPDATE vehicles SET status = 'available' WHERE id = $1", [trip.rows[0].vehicle_id]);
            await db.query("UPDATE drivers SET status = 'off_duty' WHERE id = $1", [trip.rows[0].driver_id]);
        }
        res.json({ message: "Trip cancelled", trip: result.rows[0] });
    } catch (error) {
        console.error("Trip cancel error:", error.message);
        res.status(500).json({ error: "Failed to cancel trip" });
    }
});

module.exports = router;
