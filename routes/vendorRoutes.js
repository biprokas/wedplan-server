
const express = require("express");
const router = express.Router();

const verifyToken = require("../middleware/verifyToken");
const verifyRole = require("../middleware/verifyRole");

const {
  getVendorProfile,
  updateVendorProfile,
} = require("../controllers/vendorController");

router.use(verifyToken, verifyRole("vendor"));

router.get("/profile", getVendorProfile);
router.patch("/profile", updateVendorProfile);

module.exports = router;
