const { db, findVehicleById } = require("../database/database");
const { calculateEstimate, validateRentalInput } = require("./rentalValidation");

function createEstimate(req, res) {
  const { vehicleId, startDate, endDate, withDriver, renterName } = req.body ?? {};
  if (!vehicleId) {
    return res.status(400).json({
      message: "Invalid rental estimate input.",
      errors: ["Choose a vehicle."]
    });
  }
  const vehicle = findVehicleById(vehicleId);
  if (!vehicle) {
    return res.status(404).json({
      message: "Vehicle not found.",
      errors: ["That vehicle could not be found. Please choose another."]
    });
  }
  if (!vehicle.available) {
    return res.status(409).json({
      message: "Vehicle is unavailable.",
      errors: [`${vehicle.name} is currently unavailable. Please choose an available vehicle.`]
    });
  }

  const { errors, days } = validateRentalInput({ startDate, endDate, withDriver, renterName });
  if (errors.length) {
    return res.status(400).json({ message: "Invalid rental estimate input.", errors });
  }

  const estimate = calculateEstimate(vehicle, days, withDriver);
  const result = db.prepare(`
    INSERT INTO estimates
      (user_id, vehicle_id, renter_name, start_date, end_date, with_driver, days,
       base_daily_rate, driver_daily_rate, daily_total, grand_total)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    req.session?.user?.id ?? null,
    vehicle.id,
    renterName.trim(),
    startDate,
    endDate,
    withDriver ? 1 : 0,
    estimate.days,
    estimate.baseDailyRate,
    estimate.driverDailyRate,
    estimate.dailyTotal,
    estimate.grandTotal
  );

  return res.status(201).json({
    estimateId: Number(result.lastInsertRowid),
    vehicle: {
      id: vehicle.id,
      name: vehicle.name,
      category: vehicle.category
    },
    startDate,
    endDate,
    estimate
  });
}

function getEstimates(req, res) {
  const isStaff = ["staff", "admin"].includes(req.session.user.role);
  const rows = isStaff
    ? db.prepare(`
      SELECT e.id, e.vehicle_id AS vehicleId, v.name AS vehicleName,
        e.renter_name AS renterName, e.start_date AS startDate, e.end_date AS endDate,
        e.with_driver AS withDriver, e.days,
        e.base_daily_rate AS baseDailyRate, e.driver_daily_rate AS driverDailyRate,
        e.daily_total AS dailyTotal, e.grand_total AS grandTotal,
        e.created_at AS createdAt, u.email AS renterEmail
      FROM estimates e
      JOIN vehicles v ON v.id = e.vehicle_id
      LEFT JOIN users u ON u.id = e.user_id
      ORDER BY e.id DESC
    `).all()
    : db.prepare(`
      SELECT e.id, e.vehicle_id AS vehicleId, v.name AS vehicleName,
        e.renter_name AS renterName, e.start_date AS startDate, e.end_date AS endDate,
        e.with_driver AS withDriver, e.days,
        e.base_daily_rate AS baseDailyRate, e.driver_daily_rate AS driverDailyRate,
        e.daily_total AS dailyTotal, e.grand_total AS grandTotal,
        e.created_at AS createdAt
      FROM estimates e
      JOIN vehicles v ON v.id = e.vehicle_id
      WHERE e.user_id = ?
      ORDER BY e.id DESC
    `).all(req.session.user.id);

  const estimates = rows.map((row) => ({ ...row, withDriver: Boolean(row.withDriver) }));
  return res.status(200).json({ estimates });
}

module.exports = { createEstimate, getEstimates };
