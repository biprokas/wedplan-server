
const express = require("express");
const router = express.Router();

const verifyToken = require("../middleware/verifyToken");
const verifyRole = require("../middleware/verifyRole");

const {
  createBooking,
  getCustomerBookings,
  getVendorBookings,
  updateBookingStatus,
  cancelBooking,
} = require("../controllers/bookingController");

router.post("/", verifyToken, verifyRole("customer"), createBooking);

router.get("/my-bookings", verifyToken, verifyRole("customer"), getCustomerBookings);

router.get("/vendor-requests", verifyToken, verifyRole("vendor"), getVendorBookings);

router.patch("/:id/status", verifyToken, verifyRole("vendor"), updateBookingStatus);

router.patch("/:id/cancel", verifyToken, verifyRole("customer"), cancelBooking);

module.exports = router;
