
const express = require("express");
const router = express.Router();

const verifyToken = require("../middleware/verifyToken");
const verifyRole = require("../middleware/verifyRole");

const {
  createCheckoutSession,
  handleStripeWebhook,
} = require("../controllers/paymentController");

// Stripe webhook — must receive the raw request body
router.post(
  "/webhook",
  express.raw({ type: "application/json" }),
  handleStripeWebhook
);

// Protected vendor checkout
router.post(
  "/create-checkout-session",
  verifyToken,
  verifyRole("vendor"),
  createCheckoutSession
);

module.exports = router;
