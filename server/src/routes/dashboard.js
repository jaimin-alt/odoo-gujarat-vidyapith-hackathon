const express = require("express");
const db = require("../db");
const { authenticateToken } = require("../middleware/auth");

const router = express.Router();

// GET /api/dashboard/stats — Command Center KPIs
router.get("/stats", authenticateToken, async (req, res) => {
    try {
        // Run all KPI queries in parallel
        const [
            activeFleetResult,
            maintenanceAlertsResult,
            totalVehiclesResult,
            assignedVehiclesResult,
            pendingCargoResult,
            recentTripsResult,
            vehiclesByTypeResult,
            vehiclesByStatusResult,
        ] = await Promise.all([
            // Active Fleet: vehicles currently "on_trip"
            db.query("SELECT COUNT(*) FROM vehicles WHERE status = 'on_trip'"),

            // Maintenance Alerts: vehicles "in_shop"
            db.query("SELECT COUNT(*) FROM vehicles WHERE status = 'in_shop'"),

            // Total vehicles (excluding retired)
            db.query("SELECT COUNT(*) FROM vehicles WHERE status != 'retired'"),

            // Assigned vehicles (on_trip + in_shop)
            db.query("SELECT COUNT(*) FROM vehicles WHERE status IN ('on_trip', 'in_shop')"),

            // Pending Cargo: trips in "draft" status
            db.query("SELECT COUNT(*) FROM trips WHERE status = 'draft'"),

            // Recent trips (last 5)
            db.query(`
        SELECT t.id, t.origin, t.destination, t.cargo_weight, t.status, t.created_at,
               v.name AS vehicle_name, v.license_plate,
               d.name AS driver_name
        FROM trips t
        JOIN vehicles v ON t.vehicle_id = v.id
        JOIN drivers d ON t.driver_id = d.id
        ORDER BY t.created_at DESC
        LIMIT 5
      `),

            // Vehicles by type (for filter breakdown)
            db.query("SELECT type, COUNT(*) AS count FROM vehicles GROUP BY type"),

            // Vehicles by status
            db.query("SELECT status, COUNT(*) AS count FROM vehicles GROUP BY status"),
        ]);

        const totalVehicles = parseInt(totalVehiclesResult.rows[0].count);
        const assignedVehicles = parseInt(assignedVehiclesResult.rows[0].count);
        const utilizationRate = totalVehicles > 0
            ? ((assignedVehicles / totalVehicles) * 100).toFixed(1)
            : 0;

        res.json({
            kpis: {
                activeFleet: parseInt(activeFleetResult.rows[0].count),
                maintenanceAlerts: parseInt(maintenanceAlertsResult.rows[0].count),
                utilizationRate: parseFloat(utilizationRate),
                pendingCargo: parseInt(pendingCargoResult.rows[0].count),
            },
            recentTrips: recentTripsResult.rows,
            vehiclesByType: vehiclesByTypeResult.rows,
            vehiclesByStatus: vehiclesByStatusResult.rows,
        });
    } catch (error) {
        console.error("Dashboard stats error:", error.message);
        res.status(500).json({ error: "Failed to fetch dashboard stats" });
    }
});

module.exports = router;
