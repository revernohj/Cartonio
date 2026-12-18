// DATABASE: opens the local SQLite file, creates tables, and seeds initial records once.
const fs = require("node:fs");
const path = require("node:path");
const { DatabaseSync } = require("node:sqlite");
const seedVehicles = require("../data/vehicles");
const { hashPassword } = require("../auth/passwords");

const configuredPath = process.env.DATABASE_PATH || path.join(__dirname, "..", "data", "cartonio.sqlite");
const databasePath = configuredPath === ":memory:" ? configuredPath : path.resolve(configuredPath);

if (databasePath !== ":memory:") {
  fs.mkdirSync(path.dirname(databasePath), { recursive: true });
}

const db = new DatabaseSync(databasePath);
db.exec("PRAGMA foreign_keys = ON;");
db.exec(fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8"));

function withTransaction(callback) {
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = callback();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

function migrateBookingStatuses() {
  const definition = db.prepare(`
    SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'bookings'
  `).get();
  if (!definition || definition.sql.includes("'approved'")) return;

  db.exec("PRAGMA foreign_keys = OFF;");
  try {
    withTransaction(() => {
      db.exec(`
        DROP INDEX IF EXISTS idx_bookings_user_id;
        ALTER TABLE bookings RENAME TO bookings_legacy;
        CREATE TABLE bookings (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL REFERENCES users(id),
          vehicle_id INTEGER NOT NULL REFERENCES vehicles(id),
          estimate_id INTEGER REFERENCES estimates(id) ON DELETE SET NULL,
          renter_name TEXT NOT NULL,
          start_date TEXT NOT NULL,
          end_date TEXT NOT NULL,
          with_driver INTEGER NOT NULL CHECK (with_driver IN (0, 1)),
          days INTEGER NOT NULL CHECK (days >= 1),
          grand_total INTEGER NOT NULL,
          status TEXT NOT NULL DEFAULT 'pending'
            CHECK (status IN ('pending', 'approved', 'rejected', 'confirmed', 'cancelled')),
          created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
        INSERT INTO bookings
          (id, user_id, vehicle_id, estimate_id, renter_name, start_date, end_date,
           with_driver, days, grand_total, status, created_at)
        SELECT id, user_id, vehicle_id, estimate_id, renter_name, start_date, end_date,
          with_driver, days, grand_total, status, created_at
        FROM bookings_legacy;
        DROP TABLE bookings_legacy;
        CREATE INDEX idx_bookings_user_id ON bookings(user_id);
      `);
    });
  } finally {
    db.exec("PRAGMA foreign_keys = ON;");
  }
}

function migrateUserRoles() {
  const definition = db.prepare(`
    SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'users'
  `).get();
  if (!definition || definition.sql.includes("'renter'")) return;

  db.exec("PRAGMA foreign_keys = OFF;");
  try {
    withTransaction(() => {
      db.exec(`
        CREATE TABLE users_new (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          email TEXT NOT NULL UNIQUE COLLATE NOCASE,
          password_hash TEXT NOT NULL,
          role TEXT NOT NULL CHECK (role IN ('customer', 'renter', 'staff')),
          created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
        INSERT INTO users_new (id, name, email, password_hash, role, created_at)
        SELECT id, name, email, password_hash,
          CASE role WHEN 'customer' THEN 'renter' ELSE role END,
          created_at
        FROM users;
        DROP TABLE users;
        ALTER TABLE users_new RENAME TO users;
      `);
    });
  } finally {
    db.exec("PRAGMA foreign_keys = ON;");
  }
}

function migrateVehicleImages() {
  const columns = db.prepare("PRAGMA table_info(vehicles)").all();
  if (!columns.some((column) => column.name === "image")) {
    db.exec("ALTER TABLE vehicles ADD COLUMN image TEXT NOT NULL DEFAULT ''");
  }

  const updateImage = db.prepare("UPDATE vehicles SET image = ? WHERE id = ? AND image = ''");
  seedVehicles.forEach((vehicle) => updateImage.run(vehicle.image, vehicle.id));
}

db.exec("CREATE INDEX IF NOT EXISTS idx_estimates_user_id ON estimates(user_id)");
migrateBookingStatuses();
migrateUserRoles();
migrateVehicleImages();

const vehicleSelect = `
  SELECT
    id,
    name,
    category,
    sub_type AS subType,
    capacity,
    daily_rate AS dailyRate,
    driver_fee AS driverFee,
    available,
    icon,
    image
  FROM vehicles
`;

const toVehicle = (row) => row ? { ...row, available: Boolean(row.available) } : null;

function listVehicles(category = "All") {
  const rows = category === "All"
    ? db.prepare(`${vehicleSelect} ORDER BY id`).all()
    : db.prepare(`${vehicleSelect} WHERE category = ? ORDER BY id`).all(category);
  return rows.map(toVehicle);
}

function findVehicleById(id) {
  const vehicleId = Number(id);
  if (!Number.isInteger(vehicleId)) return null;
  return toVehicle(db.prepare(`${vehicleSelect} WHERE id = ?`).get(vehicleId));
}

async function seedInitialData() {
  const insertVehicle = db.prepare(`
    INSERT OR IGNORE INTO vehicles
      (id, name, category, sub_type, capacity, daily_rate, driver_fee, available, icon, image)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  withTransaction(() => {
    seedVehicles.forEach((vehicle) => {
      insertVehicle.run(
        vehicle.id,
        vehicle.name,
        vehicle.category,
        vehicle.subType,
        vehicle.capacity,
        vehicle.dailyRate,
        vehicle.driverFee,
        vehicle.available ? 1 : 0,
        vehicle.icon,
        vehicle.image
      );
    });
  });

  const demoUsers = [
    {
      name: "Mati Demo Renter",
      email: process.env.DEMO_RENTER_EMAIL || "renter@cartonio.local",
      password: process.env.DEMO_RENTER_PASSWORD || "MatiRide123!",
      role: "renter"
    },
    {
      name: "Cartonio Demo Staff",
      email: process.env.DEMO_STAFF_EMAIL || "staff@cartonio.local",
      password: process.env.DEMO_STAFF_PASSWORD || "MatiStaff123!",
      role: "staff"
    }
  ];
  const findUser = db.prepare("SELECT id FROM users WHERE email = ?");
  const insertUser = db.prepare(`
    INSERT INTO users (name, email, password_hash, role)
    VALUES (?, ?, ?, ?)
  `);

  for (const user of demoUsers) {
    const email = user.email.trim().toLowerCase();
    if (findUser.get(email)) continue;
    const passwordHash = await hashPassword(user.password);
    insertUser.run(user.name, email, passwordHash, user.role);
  }
}

module.exports = { db, findVehicleById, listVehicles, seedInitialData, withTransaction };
