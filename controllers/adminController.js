
const { ObjectId } = require("mongodb");
const { getDB } = require("../config/db");

// Get all pending services
const getPendingServices = async (req, res) => {
  try {
    const db = getDB();

    const services = await db
      .collection("services")
      .find({ status: "pending" })
      .sort({ createdAt: -1 })
      .toArray();

    res.json(services);
  } catch (error) {
    console.error("Get pending services error:", error);
    res.status(500).json({ message: "Failed to fetch pending services" });
  }
};

// Approve or reject a service
const updateServiceStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid service ID" });
    }

    if (!["approved", "rejected"].includes(status)) {
      return res.status(400).json({ message: "Invalid service status" });
    }

    const db = getDB();

    const result = await db.collection("services").updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          status,
          reviewedAt: new Date(),
          reviewedBy: req.user.id,
        },
      }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ message: "Service not found" });
    }

    res.json({ message: `Service ${status} successfully` });
  } catch (error) {
    console.error("Update service status error:", error);
    res.status(500).json({ message: "Failed to update service status" });
  }
};

// Get all users
const getAllUsers = async (req, res) => {
  try {
    const db = getDB();

    const users = await db
      .collection("user")
      .find(
        {},
        {
          projection: {
            name: 1,
            email: 1,
            role: 1,
            isBlocked: 1,
            createdAt: 1,
          },
        }
      )
      .sort({ createdAt: -1 })
      .toArray();

    res.json(users);
  } catch (error) {
    console.error("Get users error:", error);
    res.status(500).json({ message: "Failed to fetch users" });
  }
};

// Block or unblock a user
const updateUserBlockStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { isBlocked } = req.body;

    if (typeof isBlocked !== "boolean") {
      return res.status(400).json({
        message: "isBlocked must be true or false",
      });
    }

    if (String(id) === String(req.user.id)) {
      return res.status(400).json({
        message: "You cannot change your own account status",
      });
    }

    const db = getDB();
    const usersCollection = db.collection("user");

    const userFilter = {
      $or: [
        { _id: ObjectId.isValid(id) ? new ObjectId(id) : null },
        { _id: id },
        { id },
      ],
    };

    const targetUser = await usersCollection.findOne(userFilter);

    if (!targetUser) {
      return res.status(404).json({ message: "User not found" });
    }

    if (targetUser.role === "admin") {
      return res.status(403).json({
        message: "Admin accounts cannot be blocked",
      });
    }

    await usersCollection.updateOne(userFilter, {
      $set: {
        isBlocked,
        updatedAt: new Date(),
      },
    });

    res.json({
      message: isBlocked
        ? "User blocked successfully"
        : "User unblocked successfully",
    });
  } catch (error) {
    console.error("Update user status error:", error);
    res.status(500).json({ message: "Failed to update user status" });
  }
};

module.exports = {
  getPendingServices,
  updateServiceStatus,
  getAllUsers,
  updateUserBlockStatus,
};
