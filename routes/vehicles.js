const express = require("express");
const vehicleController = require("../controllers/vehicleController");
const { requireStaff } = require("../middleware/requireAuth");

const router = express.Router();

router.get("/", vehicleController.getVehicles);
router.patch("/:id/availability", requireStaff, vehicleController.updateAvailability);

module.exports = router;
