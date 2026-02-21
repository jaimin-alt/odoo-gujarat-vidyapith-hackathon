const express = require("express");
const db = require("../db");
const { authenticateToken, authorizeRoles } = require("../middleware/auth");

const router = express.Router();

// GET /api/analytics/fleet — fleet-wide analytics
router.get("/fleet", authenticateToken, authorizeRoles("manager", "analyst"), async (req, res) => {
    try {
        const fuelEfficiency = await db.query(`
            SELECT v.id, v.name, v.license_plate, v.type, v.odometer,
                   COALESCE(SUM(fe.liters), 0) AS total_liters,
                   COALESCE(SUM(fe.cost), 0) AS total_fuel_cost,
                   CASE WHEN COALESCE(SUM(fe.liters), 0) > 0
                        THEN ROUND((v.odometer / SUM(fe.liters))::numeric, 2)
                        ELSE 0
                   END AS km_per_liter
            FROM vehicles v
            LEFT JOIN fuel_expenses fe ON v.id = fe.vehicle_id
            GROUP BY v.id
            ORDER BY km_per_liter DESC
        `);

        const costPerVehicle = await db.query(`
            SELECT v.id, v.name, v.license_plate,
                   COALESCE(f.total_fuel, 0) AS total_fuel,
                   COALESCE(m.total_maintenance, 0) AS total_maintenance,
                   COALESCE(f.total_fuel, 0) + COALESCE(m.total_maintenance, 0) AS total_cost,
                   CASE WHEN v.odometer > 0
                        THEN ROUND(((COALESCE(f.total_fuel, 0) + COALESCE(m.total_maintenance, 0)) / v.odometer)::numeric, 2)
                        ELSE 0
                   END AS cost_per_km
            FROM vehicles v
            LEFT JOIN (SELECT vehicle_id, SUM(cost) AS total_fuel FROM fuel_expenses GROUP BY vehicle_id) f ON v.id = f.vehicle_id
            LEFT JOIN (SELECT vehicle_id, SUM(cost) AS total_maintenance FROM maintenance_logs GROUP BY vehicle_id) m ON v.id = m.vehicle_id
            ORDER BY total_cost DESC
        `);

        const monthlyCosts = await db.query(`
            SELECT TO_CHAR(DATE_TRUNC('month', date), 'YYYY-MM') AS month, 'fuel' AS category, SUM(cost) AS total
            FROM fuel_expenses WHERE date >= NOW() - INTERVAL '6 months'
            GROUP BY DATE_TRUNC('month', date)
            UNION ALL
            SELECT TO_CHAR(DATE_TRUNC('month', date), 'YYYY-MM') AS month, 'maintenance' AS category, SUM(cost) AS total
            FROM maintenance_logs WHERE date >= NOW() - INTERVAL '6 months'
            GROUP BY DATE_TRUNC('month', date)
            ORDER BY month DESC
        `);

        res.json({
            fuel_efficiency: fuelEfficiency.rows,
            cost_per_vehicle: costPerVehicle.rows,
            monthly_costs: monthlyCosts.rows,
        });
    } catch (error) {
        console.error("Fleet analytics error:", error.message);
        res.status(500).json({ error: "Failed to fetch fleet analytics" });
    }
});

// GET /api/analytics/overview — fuel efficiency, vehicle ROI, cost breakdowns
router.get("/overview", authenticateToken, authorizeRoles("analyst"), async (req, res) => {
    try {
        const [costResult, fuelEffResult, tripsResult, fleetResult] = await Promise.all([
            db.query(`
                SELECT COALESCE(SUM(f.cost), 0) AS total_fuel_cost,
                    (SELECT COALESCE(SUM(cost), 0) FROM maintenance_logs) AS total_maintenance_cost
                FROM fuel_expenses f
            `),
            db.query(`
                SELECT v.id, v.name, v.license_plate, v.odometer,
                       COALESCE(SUM(f.liters), 0) AS total_liters,
                       CASE WHEN SUM(f.liters) > 0
                            THEN ROUND(v.odometer / SUM(f.liters), 2)
                            ELSE 0 END AS km_per_liter
                FROM vehicles v
                LEFT JOIN fuel_expenses f ON v.id = f.vehicle_id
                GROUP BY v.id ORDER BY km_per_liter DESC
            `),
            db.query(`SELECT status, COUNT(*) AS count FROM trips GROUP BY status`),
            db.query("SELECT COUNT(*) AS total FROM vehicles WHERE status != 'retired'"),
        ]);

        const costs = costResult.rows[0];
        res.json({
            costs: {
                totalFuel: parseFloat(costs.total_fuel_cost),
                totalMaintenance: parseFloat(costs.total_maintenance_cost),
                totalOperational: parseFloat(costs.total_fuel_cost) + parseFloat(costs.total_maintenance_cost),
            },
            fuelEfficiency: fuelEffResult.rows,
            tripStats: tripsResult.rows,
            fleetSize: parseInt(fleetResult.rows[0].total),
        });
    } catch (error) {
        console.error("Analytics overview error:", error.message);
        res.status(500).json({ error: "Failed to fetch analytics" });
    }
});

// GET /api/analytics/drivers — driver performance analytics
router.get("/drivers", authenticateToken, authorizeRoles("manager", "analyst", "safety_officer"), async (req, res) => {
    try {
        const driverStats = await db.query(`
            SELECT d.id, d.name, d.license_category, d.safety_score, d.status, d.license_expiry,
                   COUNT(t.id) AS total_trips,
                   COUNT(t.id) FILTER (WHERE t.status = 'completed') AS completed_trips,
                   COUNT(t.id) FILTER (WHERE t.status = 'cancelled') AS cancelled_trips,
                   CASE WHEN COUNT(t.id) > 0
                        THEN ROUND((COUNT(t.id) FILTER (WHERE t.status = 'completed')::numeric / COUNT(t.id)) * 100, 1)
                        ELSE 0
                   END AS completion_rate
            FROM drivers d
            LEFT JOIN trips t ON d.id = t.driver_id
            GROUP BY d.id ORDER BY d.safety_score DESC
        `);
        const drivers = driverStats.rows.map((d) => ({
            ...d,
            license_expired: new Date(d.license_expiry) < new Date(),
        }));
        res.json(drivers);
    } catch (error) {
        console.error("Driver analytics error:", error.message);
        res.status(500).json({ error: "Failed to fetch driver analytics" });
    }
});

// GET /api/analytics/export/csv — export data as CSV (by type)
router.get("/export/csv", authenticateToken, authorizeRoles("manager", "analyst"), async (req, res) => {
    try {
        const { type } = req.query;
        let rows = [];
        let filename = "export.csv";

        switch (type) {
            case "vehicles": {
                const result = await db.query("SELECT id, name, license_plate, type, max_capacity, odometer, region, status, created_at FROM vehicles ORDER BY id");
                rows = result.rows; filename = "vehicles_report.csv"; break;
            }
            case "trips": {
                const result = await db.query(`
                    SELECT t.id, t.origin, t.destination, t.cargo_weight, t.status, t.created_at, t.completed_at,
                           v.name AS vehicle, d.name AS driver
                    FROM trips t JOIN vehicles v ON t.vehicle_id = v.id JOIN drivers d ON t.driver_id = d.id
                    ORDER BY t.created_at DESC
                `);
                rows = result.rows; filename = "trips_report.csv"; break;
            }
            case "fuel": {
                const result = await db.query(`
                    SELECT fe.id, v.name AS vehicle, fe.liters, fe.cost, fe.date
                    FROM fuel_expenses fe JOIN vehicles v ON fe.vehicle_id = v.id ORDER BY fe.date DESC
                `);
                rows = result.rows; filename = "fuel_report.csv"; break;
            }
            case "maintenance": {
                const result = await db.query(`
                    SELECT ml.id, v.name AS vehicle, ml.description, ml.cost, ml.date
                    FROM maintenance_logs ml JOIN vehicles v ON ml.vehicle_id = v.id ORDER BY ml.date DESC
                `);
                rows = result.rows; filename = "maintenance_report.csv"; break;
            }
            case "drivers": {
                const result = await db.query("SELECT id, name, email, license_number, license_expiry, license_category, safety_score, status FROM drivers ORDER BY id");
                rows = result.rows; filename = "drivers_report.csv"; break;
            }
            default:
                return res.status(400).json({ error: "Type must be one of: vehicles, trips, fuel, maintenance, drivers" });
        }

        if (rows.length === 0) return res.status(404).json({ error: "No data to export" });

        const csvHeaders = Object.keys(rows[0]).join(",");
        const csvRows = rows.map((row) =>
            Object.values(row).map((val) => {
                if (val === null) return "";
                const str = String(val);
                return str.includes(",") || str.includes('"') || str.includes("\n") ? `"${str.replace(/"/g, '""')}"` : str;
            }).join(",")
        );
        const csv = [csvHeaders, ...csvRows].join("\n");

        res.setHeader("Content-Type", "text/csv");
        res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
        res.send(csv);
    } catch (error) {
        console.error("CSV export error:", error.message);
        res.status(500).json({ error: "Failed to export CSV" });
    }
});

// GET /api/analytics/export — simple CSV export (legacy)
router.get("/export", authenticateToken, authorizeRoles("analyst"), async (req, res) => {
    try {
        const result = await db.query(`
            SELECT v.name AS vehicle, v.license_plate, v.type, v.odometer,
                   COALESCE(fuel.total_liters, 0) AS total_liters,
                   COALESCE(fuel.total_fuel_cost, 0) AS fuel_cost,
                   COALESCE(maint.total_maintenance_cost, 0) AS maintenance_cost,
                   COALESCE(fuel.total_fuel_cost, 0) + COALESCE(maint.total_maintenance_cost, 0) AS total_cost
            FROM vehicles v
            LEFT JOIN (SELECT vehicle_id, SUM(liters) AS total_liters, SUM(cost) AS total_fuel_cost FROM fuel_expenses GROUP BY vehicle_id) fuel ON v.id = fuel.vehicle_id
            LEFT JOIN (SELECT vehicle_id, SUM(cost) AS total_maintenance_cost FROM maintenance_logs GROUP BY vehicle_id) maint ON v.id = maint.vehicle_id
            ORDER BY v.id
        `);

        const rows = result.rows;
        const headers = ["Vehicle", "License Plate", "Type", "Odometer", "Total Liters", "Fuel Cost", "Maintenance Cost", "Total Cost"];
        const csv = [
            headers.join(","),
            ...rows.map(r =>
                [r.vehicle, r.license_plate, r.type, r.odometer, r.total_liters, r.fuel_cost, r.maintenance_cost, r.total_cost].join(",")
            ),
        ].join("\n");

        res.setHeader("Content-Type", "text/csv");
        res.setHeader("Content-Disposition", "attachment; filename=fleetflow_report.csv");
        res.send(csv);
    } catch (error) {
        console.error("Analytics export error:", error.message);
        res.status(500).json({ error: "Failed to export data" });
    }
});

module.exports = router;
