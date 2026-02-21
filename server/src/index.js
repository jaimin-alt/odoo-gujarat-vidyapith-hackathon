const express = require("express");
const cors = require("cors");
require("dotenv").config();

const db = require("./db");
const authRoutes = require("./routes/auth");
const dashboardRoutes = require("./routes/dashboard");
const vehiclesRoutes = require("./routes/vehicles");
const tripsRoutes = require("./routes/trips");
const maintenanceRoutes = require("./routes/maintenance");
const fuelRoutes = require("./routes/fuel");
const driversRoutes = require("./routes/drivers");
const analyticsRoutes = require("./routes/analytics");

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/vehicles", vehiclesRoutes);
app.use("/api/trips", tripsRoutes);
app.use("/api/maintenance", maintenanceRoutes);
app.use("/api/fuel", fuelRoutes);
app.use("/api/drivers", driversRoutes);
app.use("/api/analytics", analyticsRoutes);

// Health-check endpoint — pings the database
app.get("/api/health", async (req, res) => {
    try {
        const result = await db.query("SELECT NOW()");
        res.json({
            status: "ok",
            message: "Server is running",
            database: "connected",
            timestamp: result.rows[0].now,
        });
    } catch (error) {
        console.error("Database health check failed:", error.message);
        res.status(500).json({
            status: "error",
            message: "Server is running",
            database: "disconnected",
            error: error.message,
        });
    }
});

// Root route
app.get("/", (req, res) => {
    res.json({ message: "Welcome to FleetFlow API" });
});

// Start server
app.listen(PORT, () => {
    console.log(`🚀 Server is running on http://localhost:${PORT}`);
});

