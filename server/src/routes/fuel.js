const express = require("express");
const db = require("../db");
const { authenticateToken, authorizeRoles } = require("../middleware/auth");

const router = express.Router();

// GET /api/fuel — list all fuel expenses
router.get("/", authenticateToken, async (req, res) => {
    try {
        const { vehicle_id, trip_id } = req.query;
        let query = `
            SELECT fe.*, v.name AS vehicle_name, v.license_plate
            FROM fuel_expenses fe
            JOIN vehicles v ON fe.vehicle_id = v.id
        `;
        const params = [];
        const conditions = [];

        if (vehicle_id) {
            params.push(vehicle_id);
            conditions.push(`fe.vehicle_id = $${params.length}`);
        }
        if (trip_id) {
            params.push(trip_id);
            conditions.push(`fe.trip_id = $${params.length}`);
        }

        if (conditions.length > 0) {
            query += " WHERE " + conditions.join(" AND ");
        }

        query += " ORDER BY fe.date DESC, fe.created_at DESC";

        const result = await db.query(query, params);
        res.json(result.rows);
    } catch (error) {
        console.error("Fuel list error:", error.message);
        res.status(500).json({ error: "Failed to fetch fuel expenses" });
    }
});

// POST /api/fuel — record fuel expense
router.post("/", authenticateToken, authorizeRoles("manager", "dispatcher"), async (req, res) => {
    try {
        const { vehicle_id, trip_id, liters, cost, date } = req.body;

        if (!vehicle_id || !liters || !cost) {
            return res.status(400).json({ error: "vehicle_id, liters, and cost are required." });
        }

        // Verify vehicle exists
        const vehicle = await db.query("SELECT id FROM vehicles WHERE id = $1", [vehicle_id]);
        if (vehicle.rows.length === 0) {
            return res.status(404).json({ error: "Vehicle not found" });
        }

        // Verify trip exists if provided
        if (trip_id) {
            const trip = await db.query("SELECT id FROM trips WHERE id = $1", [trip_id]);
            if (trip.rows.length === 0) {
                return res.status(404).json({ error: "Trip not found" });
            }
        }

        const result = await db.query(
            `INSERT INTO fuel_expenses (vehicle_id, trip_id, liters, cost, date)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING *`,
            [vehicle_id, trip_id || null, liters, cost, date || new Date().toISOString().split("T")[0]]
        );

        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error("Fuel create error:", error.message);
        res.status(500).json({ error: "Failed to record fuel expense" });
    }
});

// GET /api/fuel/vehicle/:id/total — total operational cost per vehicle
router.get("/vehicle/:id/total", authenticateToken, async (req, res) => {
    try {
        const vehicleId = req.params.id;

        // Get fuel costs
        const fuelResult = await db.query(
            "SELECT COALESCE(SUM(cost), 0) AS total_fuel FROM fuel_expenses WHERE vehicle_id = $1",
            [vehicleId]
        );

        // Get maintenance costs
        const maintenanceResult = await db.query(
            "SELECT COALESCE(SUM(cost), 0) AS total_maintenance FROM maintenance_logs WHERE vehicle_id = $1",
            [vehicleId]
        );

        const totalFuel = parseFloat(fuelResult.rows[0].total_fuel);
        const totalMaintenance = parseFloat(maintenanceResult.rows[0].total_maintenance);

        // Get trip count for this vehicle
        const tripsResult = await db.query(
            "SELECT COUNT(*) AS trip_count FROM trips WHERE vehicle_id = $1 AND status = 'completed'",
            [vehicleId]
        );

        res.json({
            vehicle_id: parseInt(vehicleId),
            total_fuel_cost: totalFuel,
            total_maintenance_cost: totalMaintenance,
            total_operational_cost: totalFuel + totalMaintenance,
            completed_trips: parseInt(tripsResult.rows[0].trip_count),
        });
    } catch (error) {
        console.error("Vehicle total cost error:", error.message);
        res.status(500).json({ error: "Failed to calculate operational costs" });
    }
});

// DELETE /api/fuel/:id — delete fuel expense
router.delete("/:id", authenticateToken, authorizeRoles("manager"), async (req, res) => {
    try {
        const result = await db.query("DELETE FROM fuel_expenses WHERE id = $1 RETURNING id", [req.params.id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: "Fuel expense not found" });
        }
        res.json({ message: "Fuel expense deleted", id: result.rows[0].id });
    } catch (error) {
        console.error("Fuel delete error:", error.message);
        res.status(500).json({ error: "Failed to delete fuel expense" });
    }
});

module.exports = router;
