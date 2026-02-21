const express = require("express");
const db = require("../db");
const { authenticateToken } = require("../middleware/auth");

const router = express.Router();

// GET /api/vehicles — list all vehicles (with optional filters)
router.get("/", authenticateToken, async (req, res) => {
    try {
        const { type, status, region } = req.query;
        let query = "SELECT * FROM vehicles WHERE 1=1";
        const params = [];

        if (type) {
            params.push(type);
            query += ` AND type = $${params.length}`;
        }
        if (status) {
            params.push(status);
            query += ` AND status = $${params.length}`;
        }
        if (region) {
            params.push(region);
            query += ` AND region = $${params.length}`;
        }

        query += " ORDER BY id ASC";

        const result = await db.query(query, params);
        res.json(result.rows);
    } catch (error) {
        console.error("Vehicles list error:", error.message);
        res.status(500).json({ error: "Failed to fetch vehicles" });
    }
});

module.exports = router;
