const { db, findVehicleById, withTransaction } = require("../database/database");
const { calculateEstimate, validateRentalInput } = require("./rentalValidation");

function getBookings(req, res) {
  const isStaff = ["staff", "admin"].includes(req.session.user.role);
  const rows = isStaff
    ? db.prepare(`
      SELECT b.id, b.vehicle_id AS vehicleId, v.name AS vehicleName,
        b.renter_name AS renterName, b.start_date AS startDate, b.end_date AS endDate,
        b.with_driver AS withDriver, b.days, b.grand_total AS grandTotal,
        b.status, b.created_at AS createdAt, u.email AS renterEmail
      FROM bookings b
      JOIN vehicles v ON v.id = b.vehicle_id
      JOIN users u ON u.id = b.user_id
      ORDER BY b.id DESC
    `).all()
    : db.prepare(`
      SELECT b.id, b.vehicle_id AS vehicleId, v.name AS vehicleName,
        b.renter_name AS renterName, b.start_date AS startDate, b.end_date AS endDate,
        b.with_driver AS withDriver, b.days, b.grand_total AS grandTotal,
        b.status, b.created_at AS createdAt
      FROM bookings b
      JOIN vehicles v ON v.id = b.vehicle_id
      WHERE b.user_id = ?
      ORDER BY b.id DESC
    `).all(req.session.user.id);

  const bookings = rows.map((row) => ({ ...row, withDriver: Boolean(row.withDriver) }));
  return res.status(200).json({ bookings });
}

function createBooking(req, res) {
  const { vehicleId, startDate, endDate, withDriver } = req.body ?? {};
  const vehicle = findVehicleById(vehicleId);
  if (!vehicle) return res.status(404).json({ message: "Vehicle not found." });
  if (!vehicle.available) return res.status(409).json({ message: "Vehicle is unavailable." });

  const renterName = req.session.user.name;
  const { errors, days } = validateRentalInput({ startDate, endDate, withDriver, renterName });
  if (errors.length) {
    return res.status(400).json({ message: "Invalid booking details.", errors });
  }

  const estimate = calculateEstimate(vehicle, days, withDriver);
  const booking = withTransaction(() => {
    const estimateResult = db.prepare(`
      INSERT INTO estimates
        (user_id, vehicle_id, renter_name, start_date, end_date, with_driver, days,
         base_daily_rate, driver_daily_rate, daily_total, grand_total)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      req.session.user.id,
      vehicle.id,
      renterName,
      startDate,
      endDate,
      withDriver ? 1 : 0,
      estimate.days,
      estimate.baseDailyRate,
      estimate.driverDailyRate,
      estimate.dailyTotal,
      estimate.grandTotal
    );
    const estimateId = Number(estimateResult.lastInsertRowid);
    const bookingResult = db.prepare(`
      INSERT INTO bookings
        (user_id, vehicle_id, estimate_id, renter_name, start_date, end_date,
         with_driver, days, grand_total)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      req.session.user.id,
      vehicle.id,
      estimateId,
      renterName,
      startDate,
      endDate,
      withDriver ? 1 : 0,
      estimate.days,
      estimate.grandTotal
    );

    return {
      id: Number(bookingResult.lastInsertRowid),
      vehicleId: vehicle.id,
      vehicleName: vehicle.name,
      renterName,
      startDate,
      endDate,
      withDriver,
      days: estimate.days,
      grandTotal: estimate.grandTotal,
      status: "pending"
    };
  });

  return res.status(201).json({ booking });
}

function updateBookingStatus(req, res) {
  const bookingId = Number(req.params.id);
  const { status } = req.body ?? {};
  const allowedStatuses = ["pending", "approved", "rejected", "confirmed", "cancelled"];

  if (!Number.isInteger(bookingId) || bookingId < 1) {
    return res.status(400).json({ message: "Enter a valid booking ID." });
  }
  if (!allowedStatuses.includes(status)) {
    return res.status(400).json({
      message: `Status must be one of: ${allowedStatuses.join(", ")}.`
    });
  }

  const result = db.prepare("UPDATE bookings SET status = ? WHERE id = ?").run(status, bookingId);
  if (result.changes === 0) return res.status(404).json({ message: "Booking not found." });

  return res.json({
    booking: db.prepare("SELECT id, status FROM bookings WHERE id = ?").get(bookingId)
  });
}

module.exports = { createBooking, getBookings, updateBookingStatus };
