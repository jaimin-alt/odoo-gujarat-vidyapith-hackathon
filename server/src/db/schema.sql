-- FleetFlow Database Schema
-- Run this file to create all tables in your PostgreSQL database

-- ============================================
-- USERS (Authentication & RBAC)
-- ============================================
CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role          VARCHAR(20) NOT NULL DEFAULT 'dispatcher'
                CHECK (role IN ('manager', 'dispatcher', 'safety_officer', 'analyst')),
  created_at    TIMESTAMP DEFAULT NOW()
);

-- ============================================
-- VEHICLES (Asset Registry)
-- ============================================
CREATE TABLE IF NOT EXISTS vehicles (
  id             SERIAL PRIMARY KEY,
  name           VARCHAR(100) NOT NULL,
  license_plate  VARCHAR(20) UNIQUE NOT NULL,
  type           VARCHAR(20) NOT NULL CHECK (type IN ('truck', 'van', 'bike')),
  max_capacity   DECIMAL(10,2) NOT NULL,
  odometer       DECIMAL(12,2) DEFAULT 0,
  region         VARCHAR(50),
  status         VARCHAR(20) NOT NULL DEFAULT 'available'
                 CHECK (status IN ('available', 'on_trip', 'in_shop', 'retired')),
  created_at     TIMESTAMP DEFAULT NOW()
);

-- ============================================
-- DRIVERS (Performance & Safety Profiles)
-- ============================================
CREATE TABLE IF NOT EXISTS drivers (
  id               SERIAL PRIMARY KEY,
  name             VARCHAR(100) NOT NULL,
  email            VARCHAR(255) UNIQUE,
  license_number   VARCHAR(50) UNIQUE NOT NULL,
  license_expiry   DATE NOT NULL,
  license_category VARCHAR(20) NOT NULL CHECK (license_category IN ('truck', 'van', 'bike')),
  safety_score     DECIMAL(5,2) DEFAULT 100.00,
  status           VARCHAR(20) NOT NULL DEFAULT 'off_duty'
                   CHECK (status IN ('on_duty', 'off_duty', 'on_trip', 'suspended')),
  created_at       TIMESTAMP DEFAULT NOW()
);

-- ============================================
-- TRIPS (Dispatch & Lifecycle)
-- ============================================
CREATE TABLE IF NOT EXISTS trips (
  id            SERIAL PRIMARY KEY,
  vehicle_id    INTEGER NOT NULL REFERENCES vehicles(id),
  driver_id     INTEGER NOT NULL REFERENCES drivers(id),
  origin        VARCHAR(255) NOT NULL,
  destination   VARCHAR(255) NOT NULL,
  cargo_weight  DECIMAL(10,2) NOT NULL,
  status        VARCHAR(20) NOT NULL DEFAULT 'draft'
                CHECK (status IN ('draft', 'dispatched', 'completed', 'cancelled')),
  created_at    TIMESTAMP DEFAULT NOW(),
  completed_at  TIMESTAMP
);

-- ============================================
-- MAINTENANCE LOGS
-- ============================================
CREATE TABLE IF NOT EXISTS maintenance_logs (
  id          SERIAL PRIMARY KEY,
  vehicle_id  INTEGER NOT NULL REFERENCES vehicles(id),
  description VARCHAR(255) NOT NULL,
  cost        DECIMAL(10,2) DEFAULT 0,
  date        DATE DEFAULT CURRENT_DATE,
  created_at  TIMESTAMP DEFAULT NOW()
);

-- ============================================
-- FUEL & EXPENSES
-- ============================================
CREATE TABLE IF NOT EXISTS fuel_expenses (
  id          SERIAL PRIMARY KEY,
  vehicle_id  INTEGER NOT NULL REFERENCES vehicles(id),
  trip_id     INTEGER REFERENCES trips(id),
  liters      DECIMAL(10,2) NOT NULL,
  cost        DECIMAL(10,2) NOT NULL,
  date        DATE DEFAULT CURRENT_DATE,
  created_at  TIMESTAMP DEFAULT NOW()
);
