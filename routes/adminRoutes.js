
const express = require("express");
const router = express.Router();

const verifyToken = require("../middleware/verifyToken");
const verifyRole = require("../middleware/verifyRole");

const {
  getPendingServices,
  updateServiceStatus,
  getAllUsers,
  updateUserBlockStatus,
} = require("../controllers/adminController");

router.use(verifyToken, verifyRole("admin"));

// Service management
router.get("/services/pending", getPendingServices);
router.patch("/services/:id/status", updateServiceStatus);

// User management
router.get("/users", getAllUsers);
router.patch("/users/:id/block", updateUserBlockStatus);

module.exports = router;
