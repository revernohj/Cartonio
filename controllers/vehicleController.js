const vehicles = require("../data/vehicles");

function getVehicles(req, res) {
  const { category } = req.query;
  if (!category || category === "All") {
    return res.json({ vehicles });
  }

  const filtered = vehicles.filter((vehicle) => vehicle.category === category);
  return res.json({ vehicles: filtered });
}

module.exports = { getVehicles };
