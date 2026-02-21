const express = require("express");
const cors = require("cors");
require("dotenv").config();

const db = require("./db");

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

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
    res.json({ message: "Welcome to the API" });
});

// Start server
app.listen(PORT, () => {
    console.log(`🚀 Server is running on http://localhost:${PORT}`);
});
