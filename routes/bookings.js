const express = require("express");
const bookingController = require("../controllers/bookingController");
const { requireAuth, requireStaff } = require("../middleware/requireAuth");

const router = express.Router();

router.get("/", requireAuth, bookingController.getBookings);
router.post("/", requireAuth, bookingController.createBooking);
router.patch("/:id/status", requireStaff, bookingController.updateBookingStatus);

module.exports = router;
