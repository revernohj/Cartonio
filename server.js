// ENTRY POINT: loads local configuration, initializes SQLite, and starts Express.
const fs = require("node:fs");
const path = require("node:path");
const envFile = path.join(__dirname, ".env");
if (fs.existsSync(envFile)) process.loadEnvFile(envFile);

const express = require("express");
const session = require("express-session");
const vehicleRoutes = require("./routes/vehicles");
const estimateRoutes = require("./routes/estimates");
const bookingRoutes = require("./routes/bookings");
const authRoutes = require("./routes/auth");
const { seedInitialData } = require("./database/database");

const app = express();
const PORT = process.env.PORT || 3000;
const sessionSecret = process.env.SESSION_SECRET
  || (process.env.NODE_ENV === "production" ? "" : "cartonio-local-demo-secret-change-before-deploy");
if (!sessionSecret) throw new Error("Set SESSION_SECRET before starting Cartonio in production.");

if (process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(session({
  name: "cartonio.sid",
  secret: sessionSecret,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 8 * 60 * 60 * 1000
  }
}));

app.use("/api/vehicles", vehicleRoutes);
app.use("/api/estimates", estimateRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/auth", authRoutes);

// Serve only browser files; do not expose source, configuration, or the SQLite database.
app.get("/", (req, res) => res.sendFile(path.join(__dirname, "index.html")));
app.get("/index.html", (req, res) => res.sendFile(path.join(__dirname, "index.html")));
app.get("/styles.css", (req, res) => res.sendFile(path.join(__dirname, "styles.css")));
app.use("/js", express.static(path.join(__dirname, "js"), { dotfiles: "deny", index: false }));
app.use("/img", express.static(path.join(__dirname, "img"), { dotfiles: "deny", index: false }));

app.use("/api", (req, res) => {
  res.status(404).json({ message: "API route not found." });
});

app.use((req, res) => res.status(404).send("Not found."));

app.use((error, req, res, next) => {
  console.error(error);
  if (res.headersSent) return next(error);
  return res.status(500).json({ message: "An unexpected server error occurred." });
});

seedInitialData()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Cartonio server running at http://localhost:${PORT}`);
    });
  })
  .catch((error) => {
    console.error("Cartonio could not initialize its database.", error);
    process.exitCode = 1;
  });
