-- FleetFlow Sample Seed Data
-- Provides demo data so the dashboard isn't empty

-- Sample Vehicles
INSERT INTO vehicles (name, license_plate, type, max_capacity, odometer, region, status) VALUES
  ('Truck-01', 'GJ-01-AB-1234', 'truck', 5000.00, 45200, 'Ahmedabad', 'available'),
  ('Van-05',   'GJ-05-CD-5678', 'van',   500.00,  12800, 'Surat',     'on_trip'),
  ('Bike-03',  'GJ-03-EF-9012', 'bike',  50.00,   8900,  'Vadodara',  'available'),
  ('Truck-02', 'GJ-02-GH-3456', 'truck', 4500.00, 67100, 'Ahmedabad', 'in_shop'),
  ('Van-08',   'GJ-08-IJ-7890', 'van',   600.00,  21500, 'Rajkot',    'on_trip');

-- Sample Drivers
INSERT INTO drivers (name, email, license_number, license_expiry, license_category, safety_score, status) VALUES
  ('Alex Patel',   'alex@fleet.com',   'DL-001-TRUCK', '2027-06-15', 'truck', 95.50, 'on_trip'),
  ('Riya Shah',    'riya@fleet.com',   'DL-002-VAN',   '2026-12-01', 'van',   88.00, 'on_trip'),
  ('Karan Desai',  'karan@fleet.com',  'DL-003-BIKE',  '2025-03-10', 'bike',  92.00, 'off_duty'),
  ('Meera Joshi',  'meera@fleet.com',  'DL-004-TRUCK', '2027-09-20', 'truck', 97.00, 'off_duty');

-- Sample Trips
INSERT INTO trips (vehicle_id, driver_id, origin, destination, cargo_weight, status, created_at) VALUES
  (2, 2, 'Surat Warehouse',    'Mumbai Central',    450.00, 'dispatched', NOW() - INTERVAL '2 hours'),
  (5, 1, 'Rajkot Depot',       'Ahmedabad Hub',     520.00, 'dispatched', NOW() - INTERVAL '5 hours'),
  (1, 1, 'Ahmedabad Hub',      'Delhi Warehouse',  4200.00, 'completed',  NOW() - INTERVAL '3 days'),
  (3, 3, 'Vadodara Office',    'Surat Warehouse',    30.00, 'draft',      NOW() - INTERVAL '1 hour'),
  (1, 4, 'Ahmedabad Hub',      'Pune Depot',       3800.00, 'draft',      NOW() - INTERVAL '30 minutes');

-- Sample Maintenance Logs
INSERT INTO maintenance_logs (vehicle_id, description, cost, date) VALUES
  (4, 'Engine overhaul — scheduled maintenance', 15000.00, CURRENT_DATE),
  (1, 'Tire replacement — front axle',           4500.00,  CURRENT_DATE - INTERVAL '7 days'),
  (2, 'Oil change — routine',                    1200.00,  CURRENT_DATE - INTERVAL '14 days');

-- Sample Fuel Expenses
INSERT INTO fuel_expenses (vehicle_id, trip_id, liters, cost, date) VALUES
  (1, 3, 120.00, 12000.00, CURRENT_DATE - INTERVAL '3 days'),
  (2, 1,  35.00,  3500.00, CURRENT_DATE),
  (5, 2,  40.00,  4000.00, CURRENT_DATE);
