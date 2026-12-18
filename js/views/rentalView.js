// VIEW: owns DOM queries, markup creation, and Intl display formatting.
// The View changes only presentation state; it does not hold or mutate model state.

export class RentalView {
  constructor() {
    this.fleetContainer = document.querySelector("#fleet-container");
    this.renterOnlySections = [
      document.querySelector("#fleet"),
      document.querySelector("#estimator")
    ];
    this.renterNavigationLinks = [...document.querySelectorAll('a[href="#fleet"]')];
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
    this.accountLayout = document.querySelector(".account-layout");
    this.loginForm = document.querySelector("#login-form");
    this.authFormTitle = document.querySelector("#auth-form-title");
    this.authSubmitButton = document.querySelector("#auth-submit");
    this.authModeToggle = document.querySelector("#auth-mode-toggle");
    this.registerNameField = document.querySelector("#register-name-field");
    this.registerNameInput = document.querySelector("#register-name");
    this.loginEmailInput = document.querySelector("#login-email");
    this.loginPasswordInput = document.querySelector("#login-password");
    this.loginMessage = document.querySelector("#login-message");
    this.renterDashboard = document.querySelector("#renter-dashboard");
    this.renterDashboardTitle = document.querySelector("#renter-dashboard-title");
    this.renterDashboardMessage = document.querySelector("#renter-dashboard-message");
    this.renterLogoutButton = document.querySelector("#logout-button");
    this.renterBookingsList = document.querySelector("#renter-bookings-list");
    this.renterBookingsLoading = document.querySelector("#renter-bookings-loading");
    this.staffDashboard = document.querySelector("#staff-dashboard");
    this.staffDashboardTitle = document.querySelector("#staff-dashboard-title");
    this.staffDashboardMessage = document.querySelector("#staff-dashboard-message");
    this.staffLogoutButton = document.querySelector("#staff-logout-button");
    this.staffBookingsList = document.querySelector("#staff-bookings-list");
    this.staffBookingsLoading = document.querySelector("#staff-bookings-loading");
    this.staffFleetList = document.querySelector("#staff-fleet-list");
    this.requestBookingButton = document.querySelector("#request-booking");
    this.bookingLoginHint = document.querySelector("#booking-login-hint");
    this.bookingMessage = document.querySelector("#booking-message");
    this.currentUser = null;
    this.authMode = "login";
    this.hasEstimate = false;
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
          <div class="vehicle-art">
            <img class="vehicle-photo" src="${vehicle.image}" alt="${vehicle.name}" loading="lazy" decoding="async">
            <span class="vehicle-art-fallback" aria-hidden="true" hidden>${vehicle.icon}</span>
          </div>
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

    this.fleetContainer.querySelectorAll(".vehicle-photo").forEach((image) => {
      image.addEventListener("error", () => {
        image.hidden = true;
        image.nextElementSibling.hidden = false;
      }, { once: true });
    });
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
    this.requestBookingButton.hidden = true;
    this.bookingLoginHint.hidden = true;
    this.bookingMessage.textContent = "";
    this.hasEstimate = false;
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
    const notice = document.createElement("p");
    notice.className = "empty-state";
    notice.textContent = `${message} Showing the locally cached fallback fleet.`;
    this.fleetContainer.prepend(notice);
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
    this.requestBookingButton.hidden = false;
    this.bookingLoginHint.hidden = Boolean(this.currentUser);
    this.bookingMessage.textContent = "";
    this.hasEstimate = true;
  }

  readLoginInput() {
    return {
      email: this.loginEmailInput.value,
      password: this.loginPasswordInput.value
    };
  }

  readRegistrationInput() {
    return {
      name: this.registerNameInput.value,
      ...this.readLoginInput()
    };
  }

  setAuthMode(mode) {
    this.authMode = mode;
    const isRegistering = mode === "register";
    this.authFormTitle.textContent = isRegistering ? "Create your renter account" : "Sign in";
    this.authSubmitButton.textContent = isRegistering ? "Create account" : "Sign in";
    this.authModeToggle.textContent = isRegistering
      ? "Already have an account? Sign in"
      : "Create a renter account";
    this.registerNameField.hidden = !isRegistering;
    this.registerNameInput.required = isRegistering;
    this.loginPasswordInput.autocomplete = isRegistering ? "new-password" : "current-password";
    this.showLoginMessage("");
  }

  renderAccount(user) {
    this.currentUser = user;
    this.loginForm.hidden = Boolean(user);
    const isStaff = Boolean(user && ["staff", "admin"].includes(user.role));
    this.renterDashboard.hidden = !user || isStaff;
    this.staffDashboard.hidden = !isStaff;
    this.accountLayout.classList.toggle("is-dashboard", Boolean(user));
    this.renterOnlySections.forEach((section) => {
      section.hidden = isStaff;
    });
    this.renterNavigationLinks.forEach((link) => {
      link.hidden = isStaff;
    });
    this.bookingLoginHint.hidden = Boolean(user) || !this.hasEstimate;
    if (user) {
      const accountType = isStaff ? "Staff" : "Renter";
      (isStaff ? this.staffDashboardTitle : this.renterDashboardTitle).textContent =
        `${user.name} · ${accountType}`;
      this.loginPasswordInput.value = "";
      this.registerNameInput.value = "";
      this.loginMessage.textContent = "";
    } else {
      this.renterDashboardTitle.textContent = "";
      this.staffDashboardTitle.textContent = "";
      this.renterBookingsList.replaceChildren();
      this.staffBookingsList.replaceChildren();
      this.staffFleetList.replaceChildren();
    }
  }

  showLoginMessage(message, isError = true) {
    this.loginMessage.textContent = message;
    this.loginMessage.classList.toggle("is-error", isError);
  }

  showDashboardMessage(role, message, isError = false) {
    const target = role === "staff" || role === "admin"
      ? this.staffDashboardMessage
      : this.renterDashboardMessage;
    target.textContent = message;
    target.classList.toggle("is-error", isError);
  }

  setBookingsLoading(role, isLoading) {
    const target = role === "staff" || role === "admin"
      ? this.staffBookingsLoading
      : this.renterBookingsLoading;
    target.hidden = !isLoading;
  }

  renderRenterBookings(bookings) {
    this.renterBookingsList.replaceChildren();
    if (bookings.length === 0) {
      const item = document.createElement("li");
      item.textContent = "No bookings yet. Submit a vehicle request to see it here.";
      this.renterBookingsList.append(item);
      return;
    }

    bookings.forEach((booking) => {
      const item = document.createElement("li");
      const dateRange = `${this.formatDate(booking.startDate)} – ${this.formatDate(booking.endDate)}`;
      const driverText = booking.withDriver ? "with driver" : "self-drive";
      item.textContent =
        `#${booking.id} · ${booking.vehicleName} · ${dateRange} · ${booking.days} ${booking.days === 1 ? "day" : "days"} · ${driverText} · ${this.formatCurrency(booking.grandTotal)} · ${booking.status}`;
      this.renterBookingsList.append(item);
    });
  }

  renderStaffBookings(bookings) {
    this.staffBookingsList.replaceChildren();
    if (bookings.length === 0) {
      const item = document.createElement("li");
      item.textContent = "There are no booking requests yet.";
      this.staffBookingsList.append(item);
      return;
    }

    const statuses = ["pending", "approved", "rejected", "confirmed", "cancelled"];
    bookings.forEach((booking) => {
      const item = document.createElement("li");
      const details = document.createElement("p");
      const dateRange = `${this.formatDate(booking.startDate)} – ${this.formatDate(booking.endDate)}`;
      details.textContent =
        `#${booking.id} · ${booking.renterName} (${booking.renterEmail}) · ${booking.vehicleName} · ${dateRange} · ${booking.days} ${booking.days === 1 ? "day" : "days"} · ${booking.withDriver ? "with driver" : "self-drive"} · ${this.formatCurrency(booking.grandTotal)} · ${booking.status}`;

      const controls = document.createElement("div");
      controls.className = "staff-booking-controls";
      const label = document.createElement("label");
      label.textContent = "Status";
      const select = document.createElement("select");
      select.className = "booking-status-select";
      select.dataset.bookingId = String(booking.id);
      select.setAttribute("aria-label", `Status for booking ${booking.id}`);
      statuses.forEach((status) => {
        const option = document.createElement("option");
        option.value = status;
        option.textContent = status.charAt(0).toUpperCase() + status.slice(1);
        select.append(option);
      });
      select.value = booking.status;
      const button = document.createElement("button");
      button.className = "button button-secondary booking-status-save";
      button.type = "button";
      button.dataset.bookingId = String(booking.id);
      button.textContent = "Update status";
      label.append(select);
      controls.append(label, button);
      item.append(details, controls);
      this.staffBookingsList.append(item);
    });
  }

  renderStaffFleet(vehicles) {
    this.staffFleetList.replaceChildren();
    vehicles.forEach((vehicle) => {
      const item = document.createElement("li");
      const name = document.createElement("span");
      name.textContent = `${vehicle.name} · ${vehicle.category}`;
      const label = document.createElement("label");
      label.className = "fleet-availability-control";
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = vehicle.available;
      checkbox.dataset.vehicleId = String(vehicle.id);
      checkbox.setAttribute("aria-label", `Set ${vehicle.name} available`);
      label.append(checkbox, document.createTextNode(" Available"));
      const button = document.createElement("button");
      button.className = "button button-secondary fleet-availability-save";
      button.type = "button";
      button.dataset.vehicleId = String(vehicle.id);
      button.textContent = "Save";
      item.append(name, label, button);
      this.staffFleetList.append(item);
    });
  }

  showBookingsError(role, message) {
    const list = role === "staff" || role === "admin"
      ? this.staffBookingsList
      : this.renterBookingsList;
    list.replaceChildren();
    const item = document.createElement("li");
    item.textContent = message;
    list.append(item);
  }

  showBookingMessage(message, isError = false) {
    this.bookingMessage.textContent = message;
    this.bookingMessage.classList.toggle("is-error", isError);
  }

  setBookingSubmitting(isSubmitting) {
    this.requestBookingButton.disabled = isSubmitting;
    this.requestBookingButton.textContent = isSubmitting ? "Submitting..." : "Request this booking";
  }

  readAvailability(vehicleId) {
    const checkbox = this.staffFleetList.querySelector(
      `input[data-vehicle-id="${Number(vehicleId)}"]`
    );
    return checkbox ? checkbox.checked : null;
  }

  setFooterYear(year) {
    document.querySelector("#current-year").textContent = year;
  }
}
