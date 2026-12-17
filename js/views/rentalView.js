// VIEW: owns DOM queries, markup creation, and Intl display formatting.
// The View changes only presentation state; it does not hold or mutate model state.

export class RentalView {
  constructor() {
    this.fleetContainer = document.querySelector("#fleet-container");
    this.filterButtons = [...document.querySelectorAll(".filter-button")];
    this.vehicleSelect = document.querySelector("#estimator-vehicle");
    this.estimatorForm = document.querySelector("#estimator-form");
    this.estimatorErrors = document.querySelector("#estimator-errors");
    this.estimateSummary = document.querySelector("#estimate-summary");
    this.estimateDates = document.querySelector("#estimate-dates");
    this.estimateBreakdown = document.querySelector("#estimate-breakdown");
    this.startDateInput = document.querySelector("#start-date");
    this.endDateInput = document.querySelector("#end-date");
    this.renterNameInput = document.querySelector("#renter-name");
    this.estimatorDriverInput = document.querySelector("#estimator-with-driver");
    this.estimateLoading = document.querySelector("#estimate-loading");
    this.fleetLoading = document.querySelector("#fleet-loading");
    this.currencyFormatter = new Intl.NumberFormat("en-PH", {
      style: "currency",
      currency: "PHP",
      maximumFractionDigits: 0
    });
    this.dateFormatter = new Intl.DateTimeFormat("en-PH", {
      year: "numeric",
      month: "long",
      day: "numeric"
    });
  }

  formatCurrency(amount) {
    return this.currencyFormatter.format(amount);
  }

  formatDate(dateString) {
    const [year, month, day] = dateString.split("-").map(Number);
    return this.dateFormatter.format(new Date(year, month - 1, day, 12));
  }

  setStartDateMinimum(dateString) {
    this.startDateInput.min = dateString;
  }

  populateVehicleOptions(vehicles) {
    this.vehicleSelect.replaceChildren();
    const prompt = document.createElement("option");
    prompt.value = "";
    prompt.textContent = "Choose a vehicle";
    this.vehicleSelect.append(prompt);
    vehicles.forEach(({ id, name, category, available }) => {
      const option = document.createElement("option");
      option.value = String(id);
      option.textContent = `${name} — ${category} · ${available ? "Available" : "Unavailable"}`;
      this.vehicleSelect.append(option);
    });
  }

  renderFilterState(activeCategory) {
    this.filterButtons.forEach((button) => {
      const isActive = button.dataset.category === activeCategory;
      button.classList.toggle("is-active", isActive);
      button.setAttribute("aria-pressed", String(isActive));
    });
  }

  renderVehicles(vehicles) {
    if (vehicles.length === 0) {
      this.fleetContainer.innerHTML = '<p class="empty-state">No vehicles are listed in this category yet.</p>';
      return;
    }

    this.fleetContainer.innerHTML = vehicles.map((vehicle) => {
      const { withDriver = false, displayDailyRate } = vehicle;
      return `
        <article class="vehicle-card" data-vehicle-id="${vehicle.id}">
          <div class="vehicle-art" aria-hidden="true"><span>${vehicle.icon}</span></div>
          <div class="vehicle-content">
            <div class="vehicle-topline">
              <h3>${vehicle.name}</h3>
              <span class="category-label">${vehicle.category}</span>
            </div>
            <p class="vehicle-subtype">${vehicle.subType}</p>
            <div class="vehicle-badges">
              <span class="badge">${vehicle.capacity}</span>
              <span class="badge availability ${vehicle.available ? "" : "is-unavailable"}">${vehicle.available ? "Available" : "Unavailable"}</span>
            </div>
            <label class="driver-toggle">
              <input class="driver-checkbox" type="checkbox" ${withDriver ? "checked" : ""} aria-label="Add a driver for ${vehicle.name}">
              <span>With Driver (+${this.formatCurrency(vehicle.driverFee)}/day)</span>
            </label>
            <div class="price-row">
              <span class="price-label">Daily rate <span class="drive-mode">${withDriver ? "with driver" : "self-drive"}</span></span>
              <span class="price">${this.formatCurrency(displayDailyRate)}<span class="price-label"> / day</span></span>
            </div>
          </div>
        </article>`;
    }).join("");
  }

  updateCardDriverPrice(card, withDriver, totalRate) {
    card.querySelector(".price").innerHTML =
      `${this.formatCurrency(totalRate)}<span class="price-label"> / day</span>`;
    card.querySelector(".drive-mode").textContent = withDriver ? "with driver" : "self-drive";
  }

  readEstimatorInput() {
    return {
      vehicleId: this.vehicleSelect.value,
      startDateStr: this.startDateInput.value,
      endDateStr: this.endDateInput.value,
      renterName: this.renterNameInput.value,
      withDriver: this.estimatorDriverInput.checked
    };
  }

  showValidationErrors(errors) {
    const list = document.createElement("ul");
    errors.forEach((message) => {
      const item = document.createElement("li");
      item.textContent = message;
      list.append(item);
    });
    this.estimatorErrors.replaceChildren(list);
    this.estimatorErrors.hidden = false;
    this.estimateSummary.hidden = true;
  }

  clearResults() {
    this.estimatorErrors.hidden = true;
    this.estimatorErrors.replaceChildren();
    this.estimateSummary.hidden = true;
  }

  showLoadingEstimate() {
    this.estimateLoading.hidden = false;
  }

  hideLoadingEstimate() {
    this.estimateLoading.hidden = true;
  }

  showLoadingFleet() {
    if (this.fleetLoading) this.fleetLoading.hidden = false;
  }

  hideLoadingFleet() {
    if (this.fleetLoading) this.fleetLoading.hidden = true;
  }

  showFleetError(message) {
    this.fleetContainer.innerHTML =
      `<p class="empty-state">${message} Showing the locally cached fallback fleet.</p>`;
  }

  showEstimate({ vehicle, startDateStr, endDateStr, estimate }) {
    this.estimatorErrors.hidden = true;
    this.estimatorErrors.replaceChildren();
    this.estimateDates.textContent =
      `${this.formatDate(startDateStr)} – ${this.formatDate(endDateStr)} · ${estimate.days} ${estimate.days === 1 ? "day" : "days"}`;

    const rows = [
      ["Vehicle", `${vehicle.name} (${vehicle.category})`, ""],
      ["Base rate / day", this.formatCurrency(estimate.baseDailyRate), ""],
      ["Driver fee / day", this.formatCurrency(estimate.driverDailyRate), ""],
      ["Daily total", `${this.formatCurrency(estimate.dailyTotal)} / day`, "estimate-line-total"],
      [`Estimated total for ${estimate.days} ${estimate.days === 1 ? "day" : "days"}`,
        this.formatCurrency(estimate.grandTotal), "estimate-line-total estimate-line-grand"]
    ];

    this.estimateBreakdown.replaceChildren();
    rows.forEach(([label, value, className]) => {
      const row = document.createElement("div");
      row.className = `estimate-line ${className}`.trim();
      const term = document.createElement("dt");
      const description = document.createElement("dd");
      term.textContent = label;
      description.textContent = value;
      row.append(term, description);
      this.estimateBreakdown.append(row);
    });
    this.estimateSummary.hidden = false;
  }

  setFooterYear(year) {
    document.querySelector("#current-year").textContent = year;
  }
}
