// ENTRY POINT: configures Express, static frontend files, and REST API routes.
const path = require("path");
const express = require("express");
const vehicleRoutes = require("./routes/vehicles");
const estimateRoutes = require("./routes/estimates");
const bookingRoutes = require("./routes/bookings");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: false }));

app.use("/api/vehicles", vehicleRoutes);
app.use("/api/estimates", estimateRoutes);
app.use("/api/bookings", bookingRoutes);

app.use(express.static(__dirname));

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.listen(PORT, () => {
  console.log(`Cartonio server running at http://localhost:${PORT}`);
});
