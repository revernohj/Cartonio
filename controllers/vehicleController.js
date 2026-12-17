const { db, findVehicleById, listVehicles } = require("../database/database");

function getVehicles(req, res) {
  return res.json({ vehicles: listVehicles(req.query.category || "All") });
}

function updateAvailability(req, res) {
  const vehicleId = Number(req.params.id);
  const { available } = req.body ?? {};

  if (!Number.isInteger(vehicleId) || vehicleId < 1) {
    return res.status(400).json({ message: "Enter a valid vehicle ID." });
  }
  if (typeof available !== "boolean") {
    return res.status(400).json({ message: "Availability must be true or false." });
  }

  const result = db.prepare("UPDATE vehicles SET available = ? WHERE id = ?")
    .run(available ? 1 : 0, vehicleId);
  if (result.changes === 0) return res.status(404).json({ message: "Vehicle not found." });
  return res.json({ vehicle: findVehicleById(vehicleId) });
}

module.exports = { getVehicles, updateAvailability };
