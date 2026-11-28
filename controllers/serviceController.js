
const { ObjectId } = require("mongodb");
const { getDB } = require("../config/db");

// Create a service
const createService = async (req, res) => {
  try {
    const {
      serviceName,
      category,
      description,
      price,
      location,
      images,
    } = req.body;

    if (
      !serviceName ||
      !category ||
      !description ||
      price === undefined ||
      price === null ||
      price === "" ||
      !location
    ) {
      return res.status(400).json({
        message: "Please provide all required fields",
      });
    }

    if (!Number.isFinite(Number(price)) || Number(price) <= 0) {
      return res.status(400).json({
        message: "Price must be a valid positive number",
      });
    }

    const db = getDB();

    // Find the vendor's latest account information
    const userFilter = {
      $or: [
        { _id: req.user.id },
        ...(ObjectId.isValid(req.user.id)
          ? [{ _id: new ObjectId(req.user.id) }]
          : []),
        { id: req.user.id },
      ],
    };

    const user = await db.collection("user").findOne(userFilter);

    if (!user) {
      return res.status(404).json({
        message: "Vendor account not found",
      });
    }

    // Check whether the vendor has an active Premium subscription
    const isPremium =
      user.subscriptionPlan === "premium" &&
      user.subscriptionExpiresAt &&
      new Date(user.subscriptionExpiresAt) > new Date();

    // Free vendors can create a maximum of 3 active services
    if (!isPremium) {
      const activeServiceCount = await db
        .collection("services")
        .countDocuments({
          vendorId: req.user.id,
          isActive: true,
        });

      if (activeServiceCount >= 3) {
        return res.status(403).json({
          message:
            "Free plan allows a maximum of 3 active services. Upgrade to Premium for unlimited services.",
        });
      }
    }

    const service = {
      vendorId: req.user.id,
      serviceName,
      category,
      description,
      price: Number(price),
      location,
      images: Array.isArray(images) ? images : [],
      status: "pending",
      isActive: true,
      createdAt: new Date(),
    };

    const result = await db.collection("services").insertOne(service);

    res.status(201).json({
      message: "Service submitted for admin approval",
      serviceId: result.insertedId,
    });
  } catch (error) {
    console.error("Create service error:", error);

    res.status(500).json({
      message: "Failed to create service",
    });
  }
};

// Get approved services (public)
const getApprovedServices = async (req, res) => {
  try {
    const db = getDB();

    const services = await db
      .collection("services")
      .find({
        status: "approved",
        isActive: true,
      })
      .sort({ createdAt: -1 })
      .toArray();

    res.json(services);
  } catch (error) {
    console.error("Get services error:", error);

    res.status(500).json({
      message: "Failed to fetch services",
    });
  }
};

// Get services belonging to the logged-in vendor
const getVendorServices = async (req, res) => {
  try {
    const db = getDB();

    const services = await db
      .collection("services")
      .find({ vendorId: req.user.id })
      .sort({ createdAt: -1 })
      .toArray();

    res.json(services);
  } catch (error) {
    console.error("Get vendor services error:", error);

    res.status(500).json({
      message: "Failed to fetch services",
    });
  }
};

// Update a vendor's own service
const updateService = async (req, res) => {
  try {
    const { id } = req.params;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid service ID",
      });
    }

    const db = getDB();

    const allowedFields = [
      "serviceName",
      "category",
      "description",
      "price",
      "location",
      "images",
    ];

    const updates = {};

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] =
          field === "price" ? Number(req.body[field]) : req.body[field];
      }
    });

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        message: "No valid updates provided",
      });
    }

    if (
      updates.price !== undefined &&
      (!Number.isFinite(updates.price) || updates.price <= 0)
    ) {
      return res.status(400).json({
        message: "Price must be a valid positive number",
      });
    }

    const result = await db.collection("services").updateOne(
      {
        _id: new ObjectId(id),
        vendorId: req.user.id,
      },
      {
        $set: {
          ...updates,
          status: "pending",
          updatedAt: new Date(),
        },
      }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({
        message: "Service not found or you do not own this service",
      });
    }

    res.json({
      message: "Service updated and submitted for approval",
    });
  } catch (error) {
    console.error("Update service error:", error);

    res.status(500).json({
      message: "Failed to update service",
    });
  }
};

// Delete a vendor's own service
const deleteService = async (req, res) => {
  try {
    const { id } = req.params;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid service ID",
      });
    }

    const db = getDB();

    const result = await db.collection("services").deleteOne({
      _id: new ObjectId(id),
      vendorId: req.user.id,
    });

    if (result.deletedCount === 0) {
      return res.status(404).json({
        message: "Service not found or you do not own this service",
      });
    }

    res.json({
      message: "Service deleted successfully",
    });
  } catch (error) {
    console.error("Delete service error:", error);

    res.status(500).json({
      message: "Failed to delete service",
    });
  }
};

module.exports = {
  createService,
  getApprovedServices,
  getVendorServices,
  updateService,
  deleteService,
};
