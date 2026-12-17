// RENTAL VALIDATION: shared API checks and calculation helpers for estimates and bookings.
const DAY_MS = 24 * 60 * 60 * 1000;

function parseDate(dateString) {
  if (typeof dateString !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(dateString)) return null;
  const [year, month, day] = dateString.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year
    || date.getUTCMonth() !== month - 1
    || date.getUTCDate() !== day
  ) {
    return null;
  }
  return date;
}

function getTodayDateString(date = new Date()) {
  const pad = (value) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function validateRentalInput({ startDate, endDate, withDriver, renterName }) {
  const errors = [];
  const start = parseDate(startDate);
  const end = parseDate(endDate);
  const today = parseDate(getTodayDateString());

  if (typeof renterName !== "string" || !renterName.trim()) {
    errors.push("Enter the renter's name.");
  }
  if (!startDate) errors.push("Choose a start date.");
  else if (!start) errors.push("Enter a valid start date.");
  else if (start < today) errors.push("The start date cannot be in the past.");

  if (!endDate) errors.push("Choose an end date.");
  else if (!end) errors.push("Enter a valid end date.");
  else if (start && end < start) errors.push("The end date must be on or after the start date.");

  if (typeof withDriver !== "boolean") errors.push("Choose a valid driver option.");

  const days = start && end && end >= start
    ? Math.max(1, (end.getTime() - start.getTime()) / DAY_MS)
    : 0;
  return { errors, days };
}

function calculateEstimate(vehicle, days, withDriver) {
  const baseDailyRate = vehicle.dailyRate;
  const driverDailyRate = withDriver ? vehicle.driverFee : 0;
  const dailyTotal = baseDailyRate + driverDailyRate;
  return {
    days,
    baseDailyRate,
    driverDailyRate,
    dailyTotal,
    grandTotal: dailyTotal * days
  };
}

module.exports = { calculateEstimate, validateRentalInput };