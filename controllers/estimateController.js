const vehicles = require("../data/vehicles");

const DAY_MS = 24 * 60 * 60 * 1000;

function parseDate(dateString) {
  if (typeof dateString !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(dateString)) return null;
  const [year, month, date] = dateString.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, date));
  if (parsed.getUTCFullYear() !== year || parsed.getUTCMonth() !== month - 1 || parsed.getUTCDate() !== date) return null;
  return parsed;
}

function createEstimate(req, res) {
  const { vehicleId, startDate, endDate, withDriver, renterName } = req.body ?? {};
  const errors = [];

  if (typeof renterName !== "string" || !renterName.trim()) errors.push("Enter the renter's name.");

  const vehicle = vehicles.find((item) => String(item.id) === String(vehicleId));
  if (!vehicleId) errors.push("Choose a vehicle.");
  else if (!vehicle) {
    return res.status(404).json({ message: "Vehicle not found.", errors: ["That vehicle could not be found."] });
  } else if (!vehicle.available) {
    errors.push(`${vehicle.name} is currently unavailable. Please choose an available vehicle.`);
  }

  const start = parseDate(startDate);
  const end = parseDate(endDate);
  if (!startDate) errors.push("Choose a start date.");
  else if (!start) errors.push("Enter a valid start date.");
  else {
    const today = new Date();
    const todayDate = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
    if (start < todayDate) errors.push("The start date cannot be in the past.");
  }

  if (!endDate) errors.push("Choose an end date.");
  else if (!end) errors.push("Enter a valid end date.");
  else if (start && end < start) errors.push("The end date must be on or after the start date.");

  if (typeof withDriver !== "boolean") errors.push("Choose a valid driver option.");
  if (errors.length) return res.status(400).json({ message: "Invalid rental estimate input.", errors });

  const days = Math.max(1, Math.round((end - start) / DAY_MS));
  const baseDailyRate = vehicle.dailyRate;
  const driverDailyRate = withDriver ? vehicle.driverFee : 0;
  const dailyTotal = baseDailyRate + driverDailyRate;

  return res.status(200).json({
    vehicle: {
      id: vehicle.id,
      name: vehicle.name,
      category: vehicle.category
    },
    startDate,
    endDate,
    estimate: {
      days,
      baseDailyRate,
      driverDailyRate,
      dailyTotal,
      grandTotal: dailyTotal * days
    }
  });
}

module.exports = { createEstimate };
