
const { ObjectId } = require("mongodb");
const { getDB } = require("../config/db");

// Find the logged-in vendor
const findVendor = async (id) => {
  const db = getDB();

  const filter = {
    $or: [
      { _id: id },
      ...(ObjectId.isValid(id) ? [{ _id: new ObjectId(id) }] : []),
      { id },
    ],
  };

  return db.collection("user").findOne(filter);
};

// Get vendor profile
const getVendorProfile = async (req, res) => {
  try {
    const vendor = await findVendor(req.user.id);

    if (!vendor || vendor.role !== "vendor") {
      return res.status(404).json({
        message: "Vendor profile not found",
      });
    }

    res.json({
      name: vendor.name,
      email: vendor.email,
      image: vendor.image || "",
      businessName: vendor.businessName || "",
    });
  } catch (error) {
    console.error("Get vendor profile error:", error);
    res.status(500).json({
      message: "Failed to fetch vendor profile",
    });
  }
};

// Update vendor profile
const updateVendorProfile = async (req, res) => {
  try {
    const { name, businessName, image } = req.body;

    if (!name || !businessName) {
      return res.status(400).json({
        message: "Name and business name are required",
      });
    }

    const vendor = await findVendor(req.user.id);

    if (!vendor || vendor.role !== "vendor") {
      return res.status(404).json({
        message: "Vendor profile not found",
      });
    }

    const db = getDB();

    const result = await db.collection("user").updateOne(
      { _id: vendor._id },
      {
        $set: {
          name: name.trim(),
          businessName: businessName.trim(),
          image: image || "",
          updatedAt: new Date(),
        },
      }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({
        message: "Vendor profile not found",
      });
    }

    res.json({
      message: "Vendor profile updated successfully",
    });
  } catch (error) {
    console.error("Update vendor profile error:", error);
    res.status(500).json({
      message: "Failed to update vendor profile",
    });
  }
};

module.exports = {
  getVendorProfile,
  updateVendorProfile,
};
