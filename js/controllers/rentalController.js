// CONTROLLER: coordinates model and view, and translates DOM events into model updates.
// It owns event wiring and chooses which model helper and view method to call.

import {
  calculateDailyRate,
  calculateRentalEstimate,
  getLocalDateString,
  validateRentalInput,
  fetchVehicles,
  fetchEstimate,
  fetchCurrentUser,
  login,
  register,
  logout,
  fetchBookings,
  createBooking,
  saveBookingStatus,
  saveVehicleAvailability
} from "../models/rentalModel.js";

export class RentalController {
  constructor(model, view) {
    this.model = model;
    this.view = view;
    this.currentUser = null;
    this.lastBookingRequest = null;
  }

  async init() {
    this.view.populateVehicleOptions(this.model.vehicles);
    this.view.setStartDateMinimum(getLocalDateString(new Date()));
    this.view.setFooterYear(new Date().getFullYear());
    this.renderFleet();
    this.bindEvents();
    await Promise.all([this.loadFleet(), this.loadAccount()]);
  }

  async loadFleet() {
    this.view.showLoadingFleet();
    try {
      const vehicles = await fetchVehicles("All");
      this.model.vehicles = vehicles;
      this.view.populateVehicleOptions(vehicles);
      this.renderFleet();
      if (this.currentUser && ["staff", "admin"].includes(this.currentUser.role)) {
        this.view.renderStaffFleet(vehicles);
      }
    } catch (error) {
      this.view.showFleetError(error.message);
      if (this.currentUser && ["staff", "admin"].includes(this.currentUser.role)) {
        this.view.renderStaffFleet(this.model.vehicles);
      }
    } finally {
      this.view.hideLoadingFleet();
    }
  }

  renderFleet() {
    this.view.renderFilterState(this.model.activeCategory);
    const vehicles = this.model.getFilteredVehicles().map((vehicle) => {
      const withDriver = this.model.getCardDriverState(vehicle.id);
      return {
        ...vehicle,
        withDriver,
        displayDailyRate: calculateDailyRate(vehicle, withDriver)
      };
    });
    this.view.renderVehicles(vehicles);
  }

  bindEvents() {
    this.view.filterButtons.forEach((button) => {
      button.addEventListener("click", () => {
        this.model.setActiveCategory(button.dataset.category);
        this.renderFleet();
      });
    });

    this.view.fleetContainer.addEventListener("change", (event) => {
      if (!event.target.matches(".driver-checkbox")) return;
      const card = event.target.closest(".vehicle-card");
      const vehicleId = Number(card.dataset.vehicleId);
      const vehicle = this.model.vehicles.find((item) => item.id === vehicleId);
      const withDriver = event.target.checked;
      this.model.setCardDriverState(vehicleId, withDriver);
      this.view.updateCardDriverPrice(card, withDriver, calculateDailyRate(vehicle, withDriver));
    });

    this.view.estimatorForm.addEventListener("submit", (event) => {
      event.preventDefault();
      void this.processEstimate();
    });

    this.view.estimatorForm.addEventListener("change", () => {
      if (!this.view.estimateSummary.hidden) void this.processEstimate();
    });

    this.view.loginForm.addEventListener("submit", (event) => {
      event.preventDefault();
      if (this.view.authMode === "register") {
        void this.processRegistration();
      } else {
        void this.processLogin();
      }
    });

    this.view.authModeToggle.addEventListener("click", () => {
      this.view.setAuthMode(this.view.authMode === "login" ? "register" : "login");
    });

    this.view.renterLogoutButton.addEventListener("click", () => {
      void this.processLogout();
    });

    this.view.staffLogoutButton.addEventListener("click", () => {
      void this.processLogout();
    });

    this.view.requestBookingButton.addEventListener("click", () => {
      void this.processBookingRequest();
    });

    this.view.staffBookingsList.addEventListener("click", (event) => {
      const button = event.target.closest(".booking-status-save");
      if (button) void this.processBookingStatusUpdate(button.dataset.bookingId);
    });

    this.view.staffFleetList.addEventListener("click", (event) => {
      const button = event.target.closest(".fleet-availability-save");
      if (button) void this.processAvailabilityUpdate(button.dataset.vehicleId);
    });
  }

  async processEstimate() {
    this.view.clearResults();
    this.lastBookingRequest = null;
    const input = this.view.readEstimatorInput();
    const { errors, vehicle } = validateRentalInput(
      input,
      this.model.vehicles,
      getLocalDateString(new Date())
    );

    if (errors.length > 0) {
      this.view.showValidationErrors(errors);
      return;
    }

    this.view.showLoadingEstimate();
    try {
      const result = await fetchEstimate({
        vehicleId: input.vehicleId,
        startDate: input.startDateStr,
        endDate: input.endDateStr,
        withDriver: input.withDriver,
        renterName: input.renterName
      });
      this.lastBookingRequest = {
        vehicleId: Number(input.vehicleId),
        startDate: input.startDateStr,
        endDate: input.endDateStr,
        withDriver: input.withDriver
      };
      this.view.showEstimate({
        vehicle: result.vehicle,
        startDateStr: result.startDate,
        endDateStr: result.endDate,
        estimate: result.estimate
      });
    } catch (error) {
      this.view.showValidationErrors(error.errors || [error.message]);
    } finally {
      this.view.hideLoadingEstimate();
    }
  }

  async loadAccount() {
    try {
      const { user } = await fetchCurrentUser();
      this.currentUser = user;
      this.view.renderAccount(user);
      if (user) {
        await this.loadBookings();
        if (["staff", "admin"].includes(user.role)) {
          this.view.renderStaffFleet(this.model.vehicles);
        }
      }
    } catch (error) {
      this.currentUser = null;
      this.view.renderAccount(null);
      this.view.showLoginMessage(error.message);
    }
  }

  async loadBookings() {
    const role = this.currentUser.role;
    this.view.setBookingsLoading(role, true);
    try {
      const { bookings } = await fetchBookings();
      if (["staff", "admin"].includes(role)) {
        this.view.renderStaffBookings(bookings);
      } else {
        this.view.renderRenterBookings(bookings);
      }
    } catch (error) {
      this.view.showBookingsError(role, error.message);
    } finally {
      this.view.setBookingsLoading(role, false);
    }
  }

  async processLogin() {
    this.view.showLoginMessage("");
    try {
      const { user } = await login(this.view.readLoginInput());
      this.currentUser = user;
      this.view.renderAccount(user);
      this.view.showLoginMessage("");
      await this.loadBookings();
      if (["staff", "admin"].includes(user.role)) {
        this.view.renderStaffFleet(this.model.vehicles);
      }
    } catch (error) {
      this.view.showLoginMessage(error.message, true);
    }
  }

  async processRegistration() {
    this.view.showLoginMessage("");
    try {
      const { user } = await register(this.view.readRegistrationInput());
      this.currentUser = user;
      this.view.renderAccount(user);
      this.view.showDashboardMessage("renter", "Your renter account is ready.");
      await this.loadBookings();
    } catch (error) {
      this.view.showLoginMessage(error.message, true);
    }
  }

  async processLogout() {
    try {
      await logout();
      this.currentUser = null;
      this.view.renderAccount(null);
      this.view.showLoginMessage("You have signed out.");
    } catch (error) {
      this.view.showLoginMessage(error.message, true);
    }
  }

  async processBookingRequest() {
    if (!this.lastBookingRequest) return;
    if (!this.currentUser) {
      this.view.showBookingMessage("Sign in to your account before requesting this booking.", true);
      this.view.loginForm.scrollIntoView({ behavior: "smooth", block: "center" });
      this.view.loginEmailInput.focus();
      return;
    }

    this.view.setBookingSubmitting(true);
    this.view.showBookingMessage("");
    try {
      const { booking } = await createBooking(this.lastBookingRequest);
      this.view.showBookingMessage(`Booking request #${booking.id} was saved as ${booking.status}.`);
      await this.loadBookings();
    } catch (error) {
      this.view.showBookingMessage(error.message, true);
    } finally {
      this.view.setBookingSubmitting(false);
    }
  }

  async processBookingStatusUpdate(bookingId) {
    const select = this.view.staffBookingsList.querySelector(
      `.booking-status-select[data-booking-id="${Number(bookingId)}"]`
    );
    if (!select) return;

    try {
      const { booking } = await saveBookingStatus(bookingId, select.value);
      this.view.showDashboardMessage(
        "staff",
        `Booking #${booking.id} updated to ${booking.status}.`
      );
      await this.loadBookings();
    } catch (error) {
      this.view.showDashboardMessage("staff", error.message, true);
    }
  }

  async processAvailabilityUpdate(vehicleId) {
    const available = this.view.readAvailability(vehicleId);
    if (available === null) return;

    try {
      const { vehicle } = await saveVehicleAvailability(vehicleId, available);
      this.model.vehicles = this.model.vehicles.map((item) => (
        item.id === vehicle.id ? vehicle : item
      ));
      this.view.populateVehicleOptions(this.model.vehicles);
      this.renderFleet();
      this.view.renderStaffFleet(this.model.vehicles);
      this.view.showDashboardMessage(
        "staff",
        `${vehicle.name} is now ${vehicle.available ? "available" : "unavailable"}.`
      );
    } catch (error) {
      this.view.showDashboardMessage("staff", error.message, true);
    }
  }
}
