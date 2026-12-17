// CONTROLLER: coordinates model and view, and translates DOM events into model updates.
// It owns event wiring and chooses which model helper and view method to call.

import {
  calculateDailyRate,
  calculateRentalEstimate,
  getLocalDateString,
  validateRentalInput
} from "../models/rentalModel.js";

export class RentalController {
  constructor(model, view) {
    this.model = model;
    this.view = view;
  }

  init() {
    this.view.populateVehicleOptions(this.model.vehicles);
    this.view.setStartDateMinimum(getLocalDateString(new Date()));
    this.view.setFooterYear(new Date().getFullYear());
    this.renderFleet();
    this.bindEvents();
  }

  renderFleet() {
    this.view.renderFilterState(this.model.activeCategory);
    this.view.renderVehicles(
      this.model.getFilteredVehicles(),
      (vehicleId) => this.model.getCardDriverState(vehicleId),
      calculateDailyRate
    );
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
      this.processEstimate();
    });

    this.view.estimatorForm.addEventListener("change", () => {
      if (!this.view.estimateSummary.hidden) this.processEstimate();
    });

    this.view.estimatorForm.addEventListener("input", (event) => {
      if (event.target.type === "text" && !this.view.estimateSummary.hidden) this.processEstimate();
    });
  }

  processEstimate() {
    const input = this.view.readEstimatorInput();
    const { errors, vehicle } = validateRentalInput(
      input,
      this.model.vehicles,
      getLocalDateString(new Date())
    );

    if (errors.length > 0) {
      this.view.showValidationErrors(errors);
      this.view.estimateSummary.hidden = true;
      return;
    }

    const estimate = calculateRentalEstimate({ ...input, vehicle });
    this.view.showEstimate({ vehicle, ...input, estimate });
  }
}
