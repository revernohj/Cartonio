// Activity 1 mock fleet data; each driverFee is charged for each rental day.
const vehicles = [
  { id: 1, name: "Honda Click 125", category: "Motorcycle", subType: "Automatic scooter", capacity: "2 seats", dailyRate: 900, driverFee: 300, available: true, icon: "🛵" },
  { id: 2, name: "Yamaha NMAX", category: "Motorcycle", subType: "Automatic scooter", capacity: "2 seats", dailyRate: 1_300, driverFee: 300, available: true, icon: "🏍️" },
  { id: 3, name: "Mati Bao-Bao", category: "Bao-Bao", subType: "Local utility cab", capacity: "6 seats", dailyRate: 1_500, driverFee: 300, available: true, icon: "🛺" },
  { id: 4, name: "City E-Bike", category: "E-Bike", subType: "Electric city ride", capacity: "2 seats", dailyRate: 700, driverFee: 300, available: true, icon: "🚲" },
  { id: 5, name: "Toyota Vios", category: "Four-Wheels", subType: "Sedan · Automatic", capacity: "5 seats", dailyRate: 2_500, driverFee: 500, available: true, icon: "🚗" },
  { id: 6, name: "Toyota Fortuner", category: "Four-Wheels", subType: "SUV · Automatic", capacity: "7 seats", dailyRate: 4_500, driverFee: 800, available: true, icon: "🚙" },
  { id: 7, name: "Toyota Hiace", category: "Four-Wheels", subType: "Passenger van · Manual", capacity: "12 seats", dailyRate: 4_000, driverFee: 800, available: false, icon: "🚐" }
];

const DAY_IN_MILLISECONDS = 24 * 60 * 60 * 1000;

// Intl formatters keep all user-facing currency and date output consistent for the Philippines.
const currencyFormatter = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  maximumFractionDigits: 0
});
const dateFormatter = new Intl.DateTimeFormat("en-PH", {
  year: "numeric",
  month: "long",
  day: "numeric"
});

// PURE DATE HELPER: accept only real YYYY-MM-DD calendar dates and return a UTC timestamp.
const parseDateParts = (dateString) => {
  if (typeof dateString !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
    return null;
  }

  const [year, month, day] = dateString.split("-").map(Number);
  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(year, month - 1, day);

  if (
    date.getUTCFullYear() !== year
    || date.getUTCMonth() !== month - 1
    || date.getUTCDate() !== day
  ) {
    return null;
  }

  return { year, month, day, timestamp: date.getTime() };
};

// PURE FUNCTION: return the date difference, charge at least one day for same-day rentals,
// and return 0 when either date is invalid or the end date is earlier than the start date.
const calculateRentalDays = (startDateStr, endDateStr) => {
  const startDate = parseDateParts(startDateStr);
  const endDate = parseDateParts(endDateStr);

  if (!startDate || !endDate || endDate.timestamp < startDate.timestamp) return 0;
  return Math.max(1, (endDate.timestamp - startDate.timestamp) / DAY_IN_MILLISECONDS);
};

// PURE FUNCTION: calculate the per-day vehicle rate without changing the vehicle.
const calculateDailyRate = (vehicle, withDriver = false) => (
  vehicle.dailyRate + (withDriver ? vehicle.driverFee : 0)
);

// PURE FUNCTION: combine validated inputs into an itemized estimate; no DOM or external state.
const calculateRentalEstimate = ({ vehicle, startDateStr, endDateStr, withDriver }) => {
  const days = calculateRentalDays(startDateStr, endDateStr);
  const baseDailyRate = vehicle.dailyRate;
  const driverDailyRate = withDriver ? vehicle.driverFee : 0;
  const dailyTotal = calculateDailyRate(vehicle, withDriver);

  return {
    days,
    baseDailyRate,
    driverDailyRate,
    dailyTotal,
    grandTotal: dailyTotal * days
  };
};

// PURE VALIDATION: return user-friendly errors and the matched vehicle; do not touch the DOM.
const validateRentalInput = (input, vehicleList, todayDateStr) => {
  const { vehicleId, startDateStr, endDateStr, renterName } = input;
  const errors = [];
  const vehicle = vehicleList.find((item) => String(item.id) === String(vehicleId));
  const startDate = parseDateParts(startDateStr);
  const endDate = parseDateParts(endDateStr);
  const today = parseDateParts(todayDateStr);

  if (typeof renterName !== "string" || !renterName.trim()) {
    errors.push("Enter the renter's name.");
  }

  if (!vehicleId) {
    errors.push("Choose a vehicle.");
  } else if (!vehicle) {
    errors.push("That vehicle could not be found. Please choose another.");
  } else if (!vehicle.available) {
    errors.push(`${vehicle.name} is currently unavailable. Please choose an available vehicle.`);
  }

  if (!startDateStr) {
    errors.push("Choose a start date.");
  } else if (!startDate) {
    errors.push("Enter a valid start date.");
  } else if (today && startDate.timestamp < today.timestamp) {
    errors.push("The start date cannot be in the past.");
  }

  if (!endDateStr) {
    errors.push("Choose an end date.");
  } else if (!endDate) {
    errors.push("Enter a valid end date.");
  } else if (startDate && endDate.timestamp < startDate.timestamp) {
    errors.push("The end date must be on or after the start date.");
  }

  return { errors, vehicle };
};

// DOM AND DISPLAY HELPERS: format values and convert ISO date strings for local display.
const formatCurrency = (amount) => currencyFormatter.format(amount);
const formatDate = (dateString) => {
  const { year, month, day } = parseDateParts(dateString);
  const localDate = new Date(0);
  localDate.setHours(12, 0, 0, 0);
  localDate.setFullYear(year, month - 1, day);
  return dateFormatter.format(localDate);
};
const getLocalDateString = (date) => {
  const pad = (part) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

// DOM REFERENCES AND FLEET CARD RENDERING.
const fleetContainer = document.querySelector("#fleet-container");
const filterButtons = document.querySelectorAll(".filter-button");
const vehicleSelect = document.querySelector("#estimator-vehicle");
const activeCategory = { value: "All" };

// Arrow function + default parameter + destructuring: create one card with a self-drive default.
const createVehicleCard = ({ id, name, category, subType, capacity, dailyRate, driverFee, available, icon }, withDriver = false) => {
  const totalRate = dailyRate + (withDriver ? driverFee : 0);
  const availabilityText = available ? "Available" : "Unavailable";

  return `
    <article class="vehicle-card" data-vehicle-id="${id}">
      <div class="vehicle-art" aria-hidden="true"><span>${icon}</span></div>
      <div class="vehicle-content">
        <div class="vehicle-topline">
          <h3>${name}</h3>
          <span class="category-label">${category}</span>
        </div>
        <p class="vehicle-subtype">${subType}</p>
        <div class="vehicle-badges">
          <span class="badge">${capacity}</span>
          <span class="badge availability ${available ? "" : "is-unavailable"}">${availabilityText}</span>
        </div>
        <label class="driver-toggle">
          <input class="driver-checkbox" type="checkbox" ${withDriver ? "checked" : ""} aria-label="Add a driver for ${name}">
          <span>With Driver (+${formatCurrency(driverFee)}/day)</span>
        </label>
        <div class="price-row">
          <span class="price-label">Daily rate <span class="drive-mode">${withDriver ? "with driver" : "self-drive"}</span></span>
          <span class="price">${formatCurrency(totalRate)}<span class="price-label"> / day</span></span>
        </div>
      </div>
    </article>
  `;
};

// map() builds cards; filter() selects a category; spread copies before rendering.
const renderVehicles = (category = activeCategory.value) => {
  const visibleVehicles = [...vehicles].filter((vehicle) => (
    category === "All" || vehicle.category === category
  ));

  fleetContainer.innerHTML = visibleVehicles.length
    ? visibleVehicles.map((vehicle) => createVehicleCard(vehicle)).join("")
    : `<p class="empty-state">No vehicles are listed in this category yet.</p>`;
};

// Populate the estimator from the same fleet data, including an explicit availability label.
vehicles.forEach(({ id, name, category, available }) => {
  const option = document.createElement("option");
  option.value = String(id);
  option.textContent = `${name} — ${category} · ${available ? "Available" : "Unavailable"}`;
  vehicleSelect.append(option);
});

// forEach() connects the category filters and updates their accessible active state.
filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    activeCategory.value = button.dataset.category;
    filterButtons.forEach((filterButton) => {
      const isActive = filterButton === button;
      filterButton.classList.toggle("is-active", isActive);
      filterButton.setAttribute("aria-pressed", String(isActive));
    });
    renderVehicles();
  });
});

// Event delegation keeps each fleet-card driver toggle working after re-rendering.
fleetContainer.addEventListener("change", (event) => {
  if (!event.target.matches(".driver-checkbox")) return;

  const card = event.target.closest(".vehicle-card");
  const vehicle = vehicles.find((item) => item.id === Number(card.dataset.vehicleId));
  const withDriver = event.target.checked;
  const totalRate = calculateDailyRate(vehicle, withDriver);

  card.querySelector(".price").innerHTML = `${formatCurrency(totalRate)}<span class="price-label"> / day</span>`;
  card.querySelector(".drive-mode").textContent = withDriver ? "with driver" : "self-drive";
});

// VALIDATION DISPLAY: build error text with textContent so messages are not interpreted as markup.
const showValidationErrors = (errors) => {
  const errorList = document.createElement("ul");
  errors.forEach((message) => {
    const item = document.createElement("li");
    item.textContent = message;
    errorList.append(item);
  });
  estimatorErrors.replaceChildren(errorList);
  estimatorErrors.hidden = false;
};

// ESTIMATE DISPLAY: show formatted dates and a per-day plus total cost breakdown.
const showEstimate = ({ vehicle, startDateStr, endDateStr, estimate }) => {
  estimateDates.textContent = `${formatDate(startDateStr)} – ${formatDate(endDateStr)} · ${estimate.days} ${estimate.days === 1 ? "day" : "days"}`;

  const rows = [
    { label: "Vehicle", value: `${vehicle.name} (${vehicle.category})` },
    { label: "Base rate / day", value: formatCurrency(estimate.baseDailyRate) },
    { label: "Driver fee / day", value: formatCurrency(estimate.driverDailyRate) },
    { label: "Daily total", value: `${formatCurrency(estimate.dailyTotal)} / day`, className: "estimate-line-total" },
    { label: `Estimated total for ${estimate.days} ${estimate.days === 1 ? "day" : "days"}`, value: formatCurrency(estimate.grandTotal), className: "estimate-line-total estimate-line-grand" }
  ];

  estimateBreakdown.replaceChildren();
  rows.forEach(({ label, value, className = "" }) => {
    const row = document.createElement("div");
    row.className = `estimate-line ${className}`.trim();
    const term = document.createElement("dt");
    const description = document.createElement("dd");
    term.textContent = label;
    description.textContent = value;
    row.append(term, description);
    estimateBreakdown.append(row);
  });

  estimateSummary.hidden = false;
};

// ESTIMATOR EVENT HANDLER: read form values, validate first, then calculate and display.
const estimatorForm = document.querySelector("#estimator-form");
const estimatorErrors = document.querySelector("#estimator-errors");
const estimateSummary = document.querySelector("#estimate-summary");
const estimateDates = document.querySelector("#estimate-dates");
const estimateBreakdown = document.querySelector("#estimate-breakdown");
const startDateInput = document.querySelector("#start-date");
startDateInput.min = getLocalDateString(new Date());

estimatorForm.addEventListener("submit", (event) => {
  event.preventDefault();
  estimatorErrors.hidden = true;
  estimateSummary.hidden = true;

  const input = {
    vehicleId: vehicleSelect.value,
    startDateStr: startDateInput.value,
    endDateStr: document.querySelector("#end-date").value,
    renterName: document.querySelector("#renter-name").value,
    withDriver: document.querySelector("#estimator-with-driver").checked
  };
  const { errors, vehicle } = validateRentalInput(input, vehicles, getLocalDateString(new Date()));

  if (errors.length > 0) {
    showValidationErrors(errors);
    return;
  }

  const estimate = calculateRentalEstimate({ ...input, vehicle });
  showEstimate({ vehicle, ...input, estimate });
});

// Initialize the footer year and Activity 1 fleet list.
document.querySelector("#current-year").textContent = new Date().getFullYear();
renderVehicles();
