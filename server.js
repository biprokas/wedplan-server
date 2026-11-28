require("dotenv").config();
const paymentRoutes = require("./routes/paymentRoutes");
const vendorRoutes = require("./routes/vendorRoutes");
const express = require("express");
const cors = require("cors");
const { connectDB } = require("./config/db");

const verifyToken = require("./middleware/verifyToken");
const verifyRole = require("./middleware/verifyRole");

const serviceRoutes = require("./routes/serviceRoutes");
const adminRoutes = require("./routes/adminRoutes");
const bookingRoutes = require("./routes/bookingRoutes");
const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_URL,
    credentials: true,
  }),
);

// Stripe webhook must receive the raw request body
app.use("/api/payments", paymentRoutes);

// Parse JSON for all other routes
app.use(express.json());

app.use("/api/vendor", vendorRoutes);
// Health check
app.get("/", (req, res) => {
  res.send("WedPlan API is running");
});

// Authentication test
app.get("/api/test-auth", verifyToken, (req, res) => {
  res.json({
    message: "JWT authentication successful",
    user: req.user,
  });
});

// Vendor authorization test
app.get("/api/test-vendor", verifyToken, verifyRole("vendor"), (req, res) => {
  res.json({
    message: "Vendor authorization successful",
  });
});

// Admin authorization test
app.get("/api/test-admin", verifyToken, verifyRole("admin"), (req, res) => {
  res.json({
    message: "Admin authorization successful",
  });
});

// Application routes
app.use("/api/services", serviceRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/bookings", bookingRoutes);

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`WedPlan server running on port ${PORT}`);
  });
};

startServer();
