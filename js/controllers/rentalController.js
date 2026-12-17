// CONTROLLER: coordinates model and view, and translates DOM events into model updates.
// It owns event wiring and chooses which model helper and view method to call.

import {
  calculateDailyRate,
  calculateRentalEstimate,
  getLocalDateString,
  validateRentalInput,
  fetchVehicles,
  fetchEstimate
} from "../models/rentalModel.js";

export class RentalController {
  constructor(model, view) {
    this.model = model;
    this.view = view;
  }

  async init() {
    this.view.populateVehicleOptions(this.model.vehicles);
    this.view.setStartDateMinimum(getLocalDateString(new Date()));
    this.view.setFooterYear(new Date().getFullYear());
    this.renderFleet();
    this.bindEvents();
    await this.loadFleet();
  }

  async loadFleet() {
    this.view.showLoadingFleet();
    try {
      const vehicles = await fetchVehicles("All");
      this.model.vehicles = vehicles;
      this.view.populateVehicleOptions(vehicles);
      this.renderFleet();
    } catch (error) {
      this.view.showFleetError(error.message);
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
  }

  async processEstimate() {
    this.view.clearResults();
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
}
