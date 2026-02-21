const fs = require("fs");
const path = require("path");
const db = require("../db");

async function initDatabase() {
    try {
        console.log("📦 Initializing database schema...");

        // Create tables one by one to avoid syntax issues
        await db.query(`
      CREATE TABLE IF NOT EXISTS users (
        id            SERIAL PRIMARY KEY,
        name          VARCHAR(100) NOT NULL,
        email         VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        role          VARCHAR(20) NOT NULL DEFAULT 'dispatcher',
        created_at    TIMESTAMP DEFAULT NOW()
      )
    `);
        console.log("  ✅ users table");

        await db.query(`
      CREATE TABLE IF NOT EXISTS vehicles (
        id             SERIAL PRIMARY KEY,
        name           VARCHAR(100) NOT NULL,
        license_plate  VARCHAR(20) UNIQUE NOT NULL,
        type           VARCHAR(20) NOT NULL,
        max_capacity   DECIMAL(10,2) NOT NULL,
        odometer       DECIMAL(12,2) DEFAULT 0,
        region         VARCHAR(50),
        status         VARCHAR(20) NOT NULL DEFAULT 'available',
        created_at     TIMESTAMP DEFAULT NOW()
      )
    `);
        console.log("  ✅ vehicles table");

        await db.query(`
      CREATE TABLE IF NOT EXISTS drivers (
        id               SERIAL PRIMARY KEY,
        name             VARCHAR(100) NOT NULL,
        email            VARCHAR(255) UNIQUE,
        license_number   VARCHAR(50) UNIQUE NOT NULL,
        license_expiry   DATE NOT NULL,
        license_category VARCHAR(20) NOT NULL,
        safety_score     DECIMAL(5,2) DEFAULT 100.00,
        status           VARCHAR(20) NOT NULL DEFAULT 'off_duty',
        created_at       TIMESTAMP DEFAULT NOW()
      )
    `);
        console.log("  ✅ drivers table");

        await db.query(`
      CREATE TABLE IF NOT EXISTS trips (
        id            SERIAL PRIMARY KEY,
        vehicle_id    INTEGER NOT NULL REFERENCES vehicles(id),
        driver_id     INTEGER NOT NULL REFERENCES drivers(id),
        origin        VARCHAR(255) NOT NULL,
        destination   VARCHAR(255) NOT NULL,
        cargo_weight  DECIMAL(10,2) NOT NULL,
        status        VARCHAR(20) NOT NULL DEFAULT 'draft',
        created_at    TIMESTAMP DEFAULT NOW(),
        completed_at  TIMESTAMP
      )
    `);
        console.log("  ✅ trips table");

        await db.query(`
      CREATE TABLE IF NOT EXISTS maintenance_logs (
        id          SERIAL PRIMARY KEY,
        vehicle_id  INTEGER NOT NULL REFERENCES vehicles(id),
        description VARCHAR(255) NOT NULL,
        cost        DECIMAL(10,2) DEFAULT 0,
        date        DATE DEFAULT CURRENT_DATE,
        created_at  TIMESTAMP DEFAULT NOW()
      )
    `);
        console.log("  ✅ maintenance_logs table");

        await db.query(`
      CREATE TABLE IF NOT EXISTS fuel_expenses (
        id          SERIAL PRIMARY KEY,
        vehicle_id  INTEGER NOT NULL REFERENCES vehicles(id),
        trip_id     INTEGER REFERENCES trips(id),
        liters      DECIMAL(10,2) NOT NULL,
        cost        DECIMAL(10,2) NOT NULL,
        date        DATE DEFAULT CURRENT_DATE,
        created_at  TIMESTAMP DEFAULT NOW()
      )
    `);
        console.log("  ✅ fuel_expenses table");

        console.log("✅ All tables created successfully!\n");

        // Check if seed data already exists
        const { rows } = await db.query("SELECT COUNT(*) FROM vehicles");
        if (parseInt(rows[0].count) === 0) {
            console.log("🌱 Seeding sample data...");
            const seedSQL = fs.readFileSync(
                path.join(__dirname, "seed.sql"),
                "utf-8"
            );
            await db.query(seedSQL);
            console.log("✅ Seed data inserted");
        } else {
            console.log("ℹ️  Seed data already exists, skipping");
        }

        console.log("\n🎉 Database initialization complete!");
        process.exit(0);
    } catch (error) {
        console.error("❌ Database initialization failed:", error.message);
        process.exit(1);
    }
}

initDatabase();
