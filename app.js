// const + array of objects: sample fleet data; driverFee is added per rental day.
const vehicles = [
  { id: 1, name: "Honda Click 125", category: "Motorcycle", subType: "Automatic scooter", capacity: "2 seats", dailyRate: 900, driverFee: 300, available: true, icon: "🛵" },
  { id: 2, name: "Yamaha NMAX", category: "Motorcycle", subType: "Automatic scooter", capacity: "2 seats", dailyRate: 1_300, driverFee: 300, available: true, icon: "🏍️" },
  { id: 3, name: "Mati Bao-Bao", category: "Bao-Bao", subType: "Local utility cab", capacity: "6 seats", dailyRate: 1_500, driverFee: 300, available: true, icon: "🛺" },
  { id: 4, name: "City E-Bike", category: "E-Bike", subType: "Electric city ride", capacity: "2 seats", dailyRate: 700, driverFee: 300, available: true, icon: "🚲" },
  { id: 5, name: "Toyota Vios", category: "Four-Wheels", subType: "Sedan · Automatic", capacity: "5 seats", dailyRate: 2_500, driverFee: 500, available: true, icon: "🚗" },
  { id: 6, name: "Toyota Fortuner", category: "Four-Wheels", subType: "SUV · Automatic", capacity: "7 seats", dailyRate: 4_500, driverFee: 800, available: true, icon: "🚙" },
  { id: 7, name: "Toyota Hiace", category: "Four-Wheels", subType: "Passenger van · Manual", capacity: "12 seats", dailyRate: 4_000, driverFee: 800, available: false, icon: "🚐" }
];

const fleetContainer = document.querySelector("#fleet-container");
const filterButtons = document.querySelectorAll(".filter-button");
let activeCategory = "All";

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

// Intl.NumberFormat formats all displayed prices as Philippine pesos.
const formatCurrency = (amount) => new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  maximumFractionDigits: 0
}).format(amount);

// map() builds cards; template literals place the resulting markup into the DOM.
const renderVehicles = (category = activeCategory) => {
  // filter() selects a category; spread copies the selected list before rendering.
  const visibleVehicles = [...vehicles].filter((vehicle) => (
    category === "All" || vehicle.category === category
  ));

  fleetContainer.innerHTML = visibleVehicles.length
    ? visibleVehicles.map((vehicle) => createVehicleCard(vehicle)).join("")
    : `<p class="empty-state">No vehicles are listed in this category yet.</p>`;
};

// forEach() attaches a click handler to each category button and updates its active state.
filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    activeCategory = button.dataset.category;
    filterButtons.forEach((filterButton) => {
      const isActive = filterButton === button;
      filterButton.classList.toggle("is-active", isActive);
      filterButton.setAttribute("aria-pressed", String(isActive));
    });
    renderVehicles();
  });
});

// Event delegation keeps each card's driver toggle working after category re-rendering.
fleetContainer.addEventListener("change", (event) => {
  if (!event.target.matches(".driver-checkbox")) return;

  const card = event.target.closest(".vehicle-card");
  const vehicle = vehicles.find((item) => item.id === Number(card.dataset.vehicleId));
  const withDriver = event.target.checked;
  const totalRate = vehicle.dailyRate + (withDriver ? vehicle.driverFee : 0);

  card.querySelector(".price").innerHTML = `${formatCurrency(totalRate)}<span class="price-label"> / day</span>`;
  card.querySelector(".drive-mode").textContent = withDriver ? "with driver" : "self-drive";
});

// forEach() initializes the footer year without a hard-coded date.
document.querySelector("#current-year").textContent = new Date().getFullYear();

renderVehicles();
