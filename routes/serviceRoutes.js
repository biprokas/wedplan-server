
const express = require("express");
const router = express.Router();

const verifyToken = require("../middleware/verifyToken");
const verifyRole = require("../middleware/verifyRole");

const {
  createService,
  getApprovedServices,
  getVendorServices,
  updateService,
  deleteService,
} = require("../controllers/serviceController");

// Public
router.get("/", getApprovedServices);

// Vendor only
router.post("/", verifyToken, verifyRole("vendor"), createService);
router.get("/my-services", verifyToken, verifyRole("vendor"), getVendorServices);
router.patch("/:id", verifyToken, verifyRole("vendor"), updateService);
router.delete("/:id", verifyToken, verifyRole("vendor"), deleteService);

module.exports = router;
