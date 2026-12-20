
const Trip = require("../models/Trip");
const TripShare = require("../models/TripShare");
const User = require("../models/User");
const JournalEntry = require("../models/JournalEntry");

const stripPrivateTripFields = (trip) => {
  const tripData = trip.toObject();
  delete tripData.packingChecklist;
  delete tripData.weatherNotes;
  return tripData;
};

// Invite a user to share a trip
const inviteToTrip = async (req, res) => {
  try {
    const trip = await Trip.findOne({
      _id: req.params.id,
      createdBy: req.user.userId,
    });

    if (!trip) {
      return res.status(404).json({
        message: "Trip not found",
      });
    }

    const email = req.body && req.body.email;

    if (typeof email !== "string") {
      return res.status(400).json({
        message: "Please provide a valid email address",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({
        message: "Please provide a valid email address",
      });
    }

    const invitedUser = await User.findOne({
      email: normalizedEmail,
    });

    if (!invitedUser) {
      return res.status(404).json({
        message: "No user is registered with that email address",
      });
    }

    if (String(invitedUser._id) === String(trip.createdBy)) {
      return res.status(400).json({
        message: "You cannot invite yourself to your trip",
      });
    }

    const existingShare = await TripShare.findOne({
      trip: trip._id,
      invitedUser: invitedUser._id,
    });

    if (
      existingShare &&
      ["pending", "accepted"].includes(existingShare.status)
    ) {
      return res.status(409).json({
        message: "This user already has a pending or accepted invitation",
      });
    }

    let share;
    let statusCode = 201;
    let message = "Trip invitation sent successfully";

    if (existingShare) {
      existingShare.status = "pending";
      existingShare.invitedAt = new Date();
      existingShare.respondedAt = null;
      share = await existingShare.save();
      statusCode = 200;
      message = "Declined invitation has been sent again";
    } else {
      share = await TripShare.create({
        trip: trip._id,
        owner: trip.createdBy,
        invitedUser: invitedUser._id,
      });
    }

    return res.status(statusCode).json({
      message,
      share,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "An invitation for this user already exists",
      });
    }

    if (error.name === "CastError") {
      return res.status(400).json({
        message: "Invalid trip ID",
      });
    }

    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: error.message,
      });
    }

    console.error("Invite to trip error:", error.message);

    return res.status(500).json({
      message: "Server error while sending trip invitation",
    });
  }
};

// Get sharing invitations for a trip owned by the logged-in user
const getTripShares = async (req, res) => {
  try {
    const trip = await Trip.findOne({
      _id: req.params.id,
      createdBy: req.user.userId,
    });

    if (!trip) {
      return res.status(404).json({
        message: "Trip not found",
      });
    }

    const shares = await TripShare.find({
      trip: trip._id,
    })
      .select("status invitedAt respondedAt invitedUser")
      .populate({
        path: "invitedUser",
        select: "name email -_id",
      })
      .sort({ invitedAt: -1 });

    return res.status(200).json({
      count: shares.length,
      shares,
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        message: "Invalid trip ID",
      });
    }

    console.error("Get trip shares error:", error.message);

    return res.status(500).json({
      message: "Server error while fetching trip shares",
    });
  }
};

// Revoke a pending or accepted share from a trip owned by the logged-in user
const revokeTripShare = async (req, res) => {
  try {
    const objectIdPattern = /^[a-f\d]{24}$/i;

    if (
      !objectIdPattern.test(req.params.id) ||
      !objectIdPattern.test(req.params.shareId)
    ) {
      return res.status(400).json({
        message: "Invalid trip ID or share ID",
      });
    }

    const trip = await Trip.findOne({
      _id: req.params.id,
      createdBy: req.user.userId,
    });

    if (!trip) {
      return res.status(404).json({
        message: "Trip not found",
      });
    }

    const share = await TripShare.findOneAndDelete({
      _id: req.params.shareId,
      trip: trip._id,
      owner: trip.createdBy,
      status: { $in: ["pending", "accepted"] },
    });

    if (!share) {
      return res.status(404).json({
        message: "Trip share not found",
      });
    }

    return res.status(200).json({
      message: "Trip share revoked successfully",
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        message: "Invalid trip ID or share ID",
      });
    }

    console.error("Revoke trip share error:", error.message);

    return res.status(500).json({
      message: "Server error while revoking trip share",
    });
  }
};

// Get pending invitations for the logged-in user
const getPendingTripInvitations = async (req, res) => {
  try {
    const invitations = await TripShare.find({
      invitedUser: req.user.userId,
      status: "pending",
    })
      .select("trip owner status invitedAt")
      .populate({
        path: "trip",
        select: "title destination startDate endDate difficulty",
      })
      .populate({
        path: "owner",
        select: "name email -_id",
      })
      .sort({ invitedAt: -1 });

    return res.status(200).json({
      count: invitations.length,
      invitations,
    });
  } catch (error) {
    console.error("Get pending trip invitations error:", error.message);

    return res.status(500).json({
      message: "Server error while fetching trip invitations",
    });
  }
};

// Respond to a pending trip invitation
const respondToTripInvitation = async (req, res) => {
  try {
    const action = req.body && req.body.action;

    if (action !== "accept" && action !== "decline") {
      return res.status(400).json({
        message: "Action must be either accept or decline",
      });
    }

    const share = await TripShare.findOneAndUpdate(
      {
        _id: req.params.shareId,
        invitedUser: req.user.userId,
        status: "pending",
      },
      {
        $set: {
          status: action === "accept" ? "accepted" : "declined",
          respondedAt: new Date(),
        },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!share) {
      const existingShare = await TripShare.findOne({
        _id: req.params.shareId,
        invitedUser: req.user.userId,
      }).select("status");

      if (!existingShare) {
        return res.status(404).json({
          message: "Invitation not found",
        });
      }

      return res.status(409).json({
        message: "Invitation has already been responded to",
      });
    }

    return res.status(200).json({
      message:
        action === "accept"
          ? "Invitation accepted successfully"
          : "Invitation declined successfully",
      share,
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        message: "Invalid share ID",
      });
    }

    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: error.message,
      });
    }

    console.error("Respond to trip invitation error:", error.message);

    return res.status(500).json({
      message: "Server error while responding to trip invitation",
    });
  }
};

// Create a new hiking trip
const createTrip = async (req, res) => {
  try {
    const {
      title,
      destination,
      description,
      startDate,
      endDate,
      difficulty,
    } = req.body;

    // Required fields check
    if (!title || !destination || !startDate || !endDate) {
      return res.status(400).json({
        message: "Please provide title, destination, start date and end date",
      });
    }

    // Validate text field types
    if (
      typeof title !== "string" ||
      typeof destination !== "string" ||
      (description !== undefined && typeof description !== "string")
    ) {
      return res.status(400).json({
        message: "Invalid input type",
      });
    }

    // Validate dates
    const start = new Date(startDate);
    const end = new Date(endDate);

    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      return res.status(400).json({
        message: "Please provide valid dates",
      });
    }

    if (end < start) {
      return res.status(400).json({
        message: "End date cannot be before start date",
      });
    }

    const trip = await Trip.create({
      title,
      destination,
      description,
      startDate: start,
      endDate: end,
      difficulty,
      createdBy: req.user.userId,
    });

    return res.status(201).json({
      message: "Trip created successfully",
      trip,
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: error.message,
      });
    }

    console.error("Create trip error:", error.message);

    return res.status(500).json({
      message: "Server error while creating trip",
    });
  }
};

// Get all hiking trips for the logged-in user
const getMyTrips = async (req, res) => {
  try {
    const acceptedTripIds = await TripShare.distinct("trip", {
      invitedUser: req.user.userId,
      status: "accepted",
    });

    const trips = await Trip.find({
      $or: [
        { createdBy: req.user.userId },
        { _id: { $in: acceptedTripIds } },
      ],
    }).sort({ createdAt: -1 });
    const responseTrips = trips.map((trip) =>
      String(trip.createdBy) === String(req.user.userId)
        ? trip
        : stripPrivateTripFields(trip)
    );

    return res.status(200).json({
      count: responseTrips.length,
      trips: responseTrips,
    });
  } catch (error) {
    console.error("Get trips error:", error.message);

    return res.status(500).json({
      message: "Server error while fetching trips",
    });
  }
};


// Get a specific hiking trip by ID for the logged-in user
const getTripById = async (req, res) => {
  try {
    let trip = await Trip.findOne({
      _id: req.params.id,
      createdBy: req.user.userId,
    });
    let sharedAccess = false;

    if (!trip) {
      const acceptedShare = await TripShare.exists({
        trip: req.params.id,
        invitedUser: req.user.userId,
        status: "accepted",
      });

      if (!acceptedShare) {
        return res.status(404).json({
          message: "Trip not found",
        });
      }

      trip = await Trip.findById(req.params.id);

      if (!trip) {
        return res.status(404).json({
          message: "Trip not found",
        });
      }

      sharedAccess = true;
    }

    return res.status(200).json({
      trip: sharedAccess ? stripPrivateTripFields(trip) : trip,
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        message: "Invalid trip ID",
      });
    }

    console.error("Get trip error:", error.message);

    return res.status(500).json({
      message: "Server error while fetching trip",
    });
  }
};


// Update a specific hiking trip by ID for the logged-in user
const updateTrip = async (req, res) => {
  try {
    const allowedFields = [
      "title",
      "destination",
      "description",
      "startDate",
      "endDate",
      "difficulty",
    ];

    const updates = {};

    // Only allow supported fields
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        message: "No valid fields provided for update",
      });
    }

    // Validate text field types if provided
    for (const field of ["title", "destination", "description"]) {
      if (
        updates[field] !== undefined &&
        typeof updates[field] !== "string"
      ) {
        return res.status(400).json({
          message: `Invalid ${field}`,
        });
      }
    }

    // Validate dates if provided
    if (updates.startDate !== undefined) {
      updates.startDate = new Date(updates.startDate);

      if (Number.isNaN(updates.startDate.getTime())) {
        return res.status(400).json({
          message: "Invalid start date",
        });
      }
    }

    if (updates.endDate !== undefined) {
      updates.endDate = new Date(updates.endDate);

      if (Number.isNaN(updates.endDate.getTime())) {
        return res.status(400).json({
          message: "Invalid end date",
        });
      }
    }

    const trip = await Trip.findOne({
      _id: req.params.id,
      createdBy: req.user.userId,
    });

    if (!trip) {
      return res.status(404).json({
        message: "Trip not found",
      });
    }

    const finalStartDate = updates.startDate || trip.startDate;
    const finalEndDate = updates.endDate || trip.endDate;

    if (finalEndDate < finalStartDate) {
      return res.status(400).json({
        message: "End date cannot be before start date",
      });
    }

    Object.assign(trip, updates);

    await trip.save();

    return res.status(200).json({
      message: "Trip updated successfully",
      trip,
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        message: "Invalid trip ID or field value",
      });
    }

    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: error.message,
      });
    }

    console.error("Update trip error:", error.message);

    return res.status(500).json({
      message: "Server error while updating trip",
    });
  }
};



// Delete a specific hiking trip by ID for the logged-in user
const deleteTrip = async (req, res) => {
  try {
    const trip = await Trip.findOne({
      _id: req.params.id,
      createdBy: req.user.userId,
    });

    if (!trip) {
      return res.status(404).json({
        message: "Trip not found",
      });
    }

    await trip.deleteOne();

    // Remove the trip's journal entries too
    await JournalEntry.deleteMany({ trip: trip._id });

    return res.status(200).json({
      message: "Trip deleted successfully",
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        message: "Invalid trip ID",
      });
    }

    console.error("Delete trip error:", error.message);

    return res.status(500).json({
      message: "Server error while deleting trip",
    });
  }
};





module.exports = {
  inviteToTrip,
  getTripShares,
  revokeTripShare,
  getPendingTripInvitations,
  respondToTripInvitation,
  createTrip,
  getMyTrips,
  getTripById,
  updateTrip,
  deleteTrip,
};
