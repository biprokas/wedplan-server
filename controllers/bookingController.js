const { ObjectId } = require("mongodb");
const { getDB } = require("../config/db");

// Customer creates a booking
const createBooking = async (req, res) => {
  try {
    const { serviceId, eventDate, eventLocation, message } = req.body;

    if (!ObjectId.isValid(serviceId)) {
      return res.status(400).json({ message: "Invalid service ID" });
    }

    if (!eventDate || !eventLocation) {
      return res.status(400).json({
        message: "Event date and location are required",
      });
    }

    const db = getDB();

    const service = await db.collection("services").findOne({
      _id: new ObjectId(serviceId),
      status: "approved",
      isActive: true,
    });

    if (!service) {
      return res.status(404).json({
        message: "Service is not available for booking",
      });
    }

    if (String(service.vendorId) === req.user.id){
      return res.status(403).json({
        message: "You cannot book your own service",
      });
    }

    const booking = {
      serviceId: service._id,
      vendorId: service.vendorId,
      customerId: req.user.id,
      eventDate: new Date(eventDate),
      eventLocation,
      message: message || "",
      status: "pending",
      createdAt: new Date(),
    };

    const result = await db.collection("bookings").insertOne(booking);

    res.status(201).json({
      message: "Booking request submitted successfully",
      bookingId: result.insertedId,
    });
  } catch (error) {
    console.error("Create booking error:", error);
    res.status(500).json({ message: "Failed to create booking" });
  }
};

// Customer views their bookings
const getCustomerBookings = async (req, res) => {
  try {
    const db = getDB();

    const bookings = await db
      .collection("bookings")
      .aggregate([
        { $match: { customerId: req.user.id } },
        {
          $lookup: {
            from: "services",
            localField: "serviceId",
            foreignField: "_id",
            as: "service",
          },
        },
        { $unwind: { path: "$service", preserveNullAndEmptyArrays: true } },
        { $sort: { createdAt: -1 } },
      ])
      .toArray();

    res.json(bookings);
  } catch (error) {
    console.error("Customer bookings error:", error);
    res.status(500).json({ message: "Failed to fetch bookings" });
  }
};

// Vendor views booking requests
const getVendorBookings = async (req, res) => {
  try {
    const db = getDB();

    const bookings = await db
      .collection("bookings")
      .aggregate([
        {
          $match: {
            vendorId: {
              $in: [req.user.id, new ObjectId(req.user.id)],
            },
          },
        },
        {
          $lookup: {
            from: "services",
            localField: "serviceId",
            foreignField: "_id",
            as: "service",
          },
        },
        { $unwind: { path: "$service", preserveNullAndEmptyArrays: true } },
        { $sort: { createdAt: -1 } },
      ])
      .toArray();

    res.json(bookings);
  } catch (error) {
    console.error("Vendor bookings error:", error);
    res.status(500).json({ message: "Failed to fetch booking requests" });
  }
};

// Vendor accepts or rejects a booking
const updateBookingStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid booking ID" });
    }

    if (!["accepted", "rejected"].includes(status)) {
      return res.status(400).json({ message: "Invalid booking status" });
    }

    const db = getDB();

    const result = await db.collection("bookings").updateOne(
      {
  _id: new ObjectId(id),
  vendorId: {
    $in: [req.user.id, new ObjectId(req.user.id)],
  },
  status: "pending",
},
      {
        $set: {
          status,
          updatedAt: new Date(),
        },
      },
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({
        message: "Pending booking not found or you do not own it",
      });
    }

    res.json({ message: `Booking ${status} successfully` });
  } catch (error) {
    console.error("Update booking error:", error);
    res.status(500).json({ message: "Failed to update booking" });
  }
};

// Customer cancels their pending booking
const cancelBooking = async (req, res) => {
  try {
    const { id } = req.params;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid booking ID" });
    }

    const db = getDB();

    const result = await db.collection("bookings").updateOne(
      {
        _id: new ObjectId(id),
        customerId: req.user.id,
        status: "pending",
      },
      {
        $set: {
          status: "cancelled",
          updatedAt: new Date(),
        },
      },
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({
        message: "Pending booking not found or you do not own it",
      });
    }

    res.json({ message: "Booking cancelled successfully" });
  } catch (error) {
    console.error("Cancel booking error:", error);
    res.status(500).json({ message: "Failed to cancel booking" });
  }
};

module.exports = {
  createBooking,
  getCustomerBookings,
  getVendorBookings,
  updateBookingStatus,
  cancelBooking,
};
