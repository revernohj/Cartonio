// MODEL: owns fleet data, active UI state, and pure pricing/validation rules.
// It has no document access or DOM rendering responsibilities.

export const vehicleFleet = [
  { id: 1, name: "Honda Click 125", category: "Motorcycle", subType: "Automatic scooter", capacity: "2 seats", dailyRate: 900, driverFee: 300, available: true, icon: "🛵", image: "/img/hondaclick125.jpg" },
  { id: 2, name: "Yamaha NMAX", category: "Motorcycle", subType: "Automatic scooter", capacity: "2 seats", dailyRate: 1300, driverFee: 300, available: true, icon: "🏍️", image: "/img/yamaha%20nmax.jpg" },
  { id: 3, name: "Mati Bao-Bao", category: "Bao-Bao", subType: "Local utility cab", capacity: "6 seats", dailyRate: 1500, driverFee: 300, available: true, icon: "🛺", image: "/img/mati%20baobao.jpg" },
  { id: 4, name: "City E-Bike", category: "E-Bike", subType: "Electric city ride", capacity: "2 seats", dailyRate: 700, driverFee: 300, available: true, icon: "🚲", image: "/img/city%20e%20bike.jpg" },
  { id: 5, name: "Toyota Vios", category: "Four-Wheels", subType: "Sedan · Automatic", capacity: "5 seats", dailyRate: 2500, driverFee: 500, available: true, icon: "🚗", image: "/img/toyota%20vios.jpg" },
  { id: 6, name: "Toyota Fortuner", category: "Four-Wheels", subType: "SUV · Automatic", capacity: "7 seats", dailyRate: 4500, driverFee: 800, available: true, icon: "🚙", image: "/img/toyota%20fortuner.jpg" },
  { id: 7, name: "Toyota Hiace", category: "Four-Wheels", subType: "Passenger van · Manual", capacity: "12 seats", dailyRate: 4000, driverFee: 800, available: false, icon: "🚐", image: "/img/toyota%20hiace.jpg" }
];

const DAY_MS = 24 * 60 * 60 * 1000;

function parseDateParts(dateString) {
  if (typeof dateString !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(dateString)) return null;
  const [year, month, day] = dateString.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return { timestamp: date.getTime(), year, month, day };
}

export function calculateRentalDays(startDateStr, endDateStr) {
  const start = parseDateParts(startDateStr);
  const end = parseDateParts(endDateStr);
  if (!start || !end || end.timestamp < start.timestamp) return 0;
  return Math.max(1, (end.timestamp - start.timestamp) / DAY_MS);
}

export function calculateDailyRate(vehicle, withDriver = false) {
  return vehicle.dailyRate + (withDriver ? vehicle.driverFee : 0);
}

export function calculateRentalEstimate({ vehicle, startDateStr, endDateStr, withDriver }) {
  const days = calculateRentalDays(startDateStr, endDateStr);
  const dailyTotal = calculateDailyRate(vehicle, withDriver);
  return {
    days,
    baseDailyRate: vehicle.dailyRate,
    driverDailyRate: withDriver ? vehicle.driverFee : 0,
    dailyTotal,
    grandTotal: dailyTotal * days
  };
}

export function validateRentalInput(input, vehicles, todayDateStr) {
  const { vehicleId, startDateStr, endDateStr, renterName } = input;
  const errors = [];
  const vehicle = vehicles.find((item) => String(item.id) === String(vehicleId));
  const start = parseDateParts(startDateStr);
  const end = parseDateParts(endDateStr);
  const today = parseDateParts(todayDateStr);

  if (!renterName?.trim()) errors.push("Enter the renter's name.");
  if (!vehicleId) errors.push("Choose a vehicle.");
  else if (!vehicle) errors.push("That vehicle could not be found. Please choose another.");
  else if (!vehicle.available) errors.push(`${vehicle.name} is currently unavailable. Please choose an available vehicle.`);

  if (!startDateStr) errors.push("Choose a start date.");
  else if (!start) errors.push("Enter a valid start date.");
  else if (today && start.timestamp < today.timestamp) errors.push("The start date cannot be in the past.");

  if (!endDateStr) errors.push("Choose an end date.");
  else if (!end) errors.push("Enter a valid end date.");
  else if (start && end.timestamp < start.timestamp) errors.push("The end date must be on or after the start date.");

  return { errors, vehicle };
}

export function getLocalDateString(date = new Date()) {
  const pad = (value) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export class RentalModel {
  constructor(vehicles = vehicleFleet) {
    this.vehicles = [...vehicles];
    this.activeCategory = "All";
    this.cardDriverState = new Map();
  }

  setActiveCategory(category) {
    this.activeCategory = category;
  }

  getFilteredVehicles() {
    return this.activeCategory === "All"
      ? [...this.vehicles]
      : this.vehicles.filter((vehicle) => vehicle.category === this.activeCategory);
  }

  setCardDriverState(vehicleId, withDriver) {
    this.cardDriverState.set(Number(vehicleId), Boolean(withDriver));
  }

  getCardDriverState(vehicleId) {
    return this.cardDriverState.get(Number(vehicleId)) ?? false;
  }
}

export async function fetchVehicles(category = "All") {
  const response = await fetch(`/api/vehicles?category=${encodeURIComponent(category)}`);
  if (!response.ok) throw new Error("The vehicle list could not be loaded.");
  const data = await response.json();
  return data.vehicles;
}

export async function fetchEstimate(input) {
  const response = await fetch("/api/estimates", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input)
  });
  const data = await response.json();
  if (!response.ok) {
    const error = new Error(data.message || "The estimate could not be calculated.");
    error.errors = data.errors || [error.message];
    throw error;
  }
  return data;
}

// API helpers keep session cookies on same-origin requests and return server messages on errors.
async function requestApi(url, { method = "GET", body } = {}) {
  const options = { method, credentials: "same-origin" };
  if (body !== undefined) {
    options.headers = { "Content-Type": "application/json" };
    options.body = JSON.stringify(body);
  }

  const response = await fetch(url, options);
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || "The request could not be completed.");
  return data;
}

export async function fetchCurrentUser() {
  return requestApi("/api/auth/me");
}

export async function login(input) {
  return requestApi("/api/auth/login", { method: "POST", body: input });
}

export async function register(input) {
  return requestApi("/api/auth/register", { method: "POST", body: input });
}

export async function logout() {
  return requestApi("/api/auth/logout", { method: "POST", body: {} });
}

export async function fetchBookings() {
  return requestApi("/api/bookings");
}

export async function createBooking(input) {
  return requestApi("/api/bookings", { method: "POST", body: input });
}

export async function saveBookingStatus(bookingId, status) {
  return requestApi(`/api/bookings/${bookingId}/status`, {
    method: "PATCH",
    body: { status }
  });
}

export async function saveVehicleAvailability(vehicleId, available) {
  return requestApi(`/api/vehicles/${vehicleId}/availability`, {
    method: "PATCH",
    body: { available }
  });
}
