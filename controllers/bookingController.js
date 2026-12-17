const vehicles = require("../data/vehicles");

const bookings = [];

function getBookings(req, res) {
  res.status(200).json({ bookings });
}

function createBooking(req, res) {
  const { vehicleId, startDate, endDate, withDriver, renterName } = req.body ?? {};
  const vehicle = vehicles.find((item) => String(item.id) === String(vehicleId));

  if (!renterName?.trim() || !startDate || !endDate) {
    return res.status(400).json({ message: "renterName, startDate, and endDate are required." });
  }
  if (!vehicle) return res.status(404).json({ message: "Vehicle not found." });
  if (!vehicle.available) return res.status(400).json({ message: "Vehicle is unavailable." });

  const booking = {
    id: bookings.length + 1,
    vehicleId: vehicle.id,
    vehicleName: vehicle.name,
    renterName: renterName.trim(),
    startDate,
    endDate,
    withDriver: Boolean(withDriver),
    status: "pending",
    createdAt: new Date().toISOString()
  };
  bookings.push(booking);
  res.status(201).json({ booking });
}

module.exports = { getBookings, createBooking };
