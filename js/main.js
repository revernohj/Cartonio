// ENTRY POINT: creates MVC instances and initializes the application after the DOM is ready.

import { RentalModel } from "./models/rentalModel.js";
import { RentalView } from "./views/rentalView.js";
import { RentalController } from "./controllers/rentalController.js";

const initializeCartonio = () => {
  const model = new RentalModel();
  const view = new RentalView();
  const controller = new RentalController(model, view);
  controller.init();
};

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initializeCartonio, { once: true });
} else {
  initializeCartonio();
}
