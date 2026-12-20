
const Trip = require("../models/Trip");

// Get checklist for a trip
const getPackingChecklist = async (req, res) => {
  try {
    const trip = await Trip.findOne({
      _id: req.params.tripId,
      createdBy: req.user.userId,
    });

    if (!trip) {
      return res.status(404).json({
        success: false,
        message: "Trip not found",
      });
    }

    return res.status(200).json({
      success: true,
      count: trip.packingChecklist.length,
      packingChecklist: trip.packingChecklist,
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid trip ID",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to get packing checklist",
    });
  }
};

// Add item to checklist
const addPackingItem = async (req, res) => {
  try {
    const rawItem = req.body?.item;
    const item = typeof rawItem === "string" ? rawItem.trim() : "";

    if (!item) {
      return res.status(400).json({
        success: false,
        message: "Packing item is required",
      });
    }

    if (item.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Packing item cannot exceed 100 characters",
      });
    }

    const trip = await Trip.findOne({
      _id: req.params.tripId,
      createdBy: req.user.userId,
    });

    if (!trip) {
      return res.status(404).json({
        success: false,
        message: "Trip not found",
      });
    }

    trip.packingChecklist.push({
      item,
      isPacked: false,
    });

    await trip.save();

    return res.status(201).json({
      success: true,
      message: "Packing item added successfully",
      packingItem:
        trip.packingChecklist[trip.packingChecklist.length - 1],
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid trip ID",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to add packing item",
    });
  }
};



const updatePackingItem = async (req, res) => {
  try {
    const { isPacked } = req.body;

    if (typeof isPacked !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isPacked must be true or false",
      });
    }

    const trip = await Trip.findOne({
      _id: req.params.tripId,
      createdBy: req.user.userId,
    });

    if (!trip) {
      return res.status(404).json({
        success: false,
        message: "Trip not found",
      });
    }

    const packingItem = trip.packingChecklist.id(
      req.params.itemId
    );

    if (!packingItem) {
      return res.status(404).json({
        success: false,
        message: "Packing item not found",
      });
    }

    packingItem.isPacked = isPacked;

    await trip.save();

    return res.status(200).json({
      success: true,
      message: "Packing item updated successfully",
      packingItem,
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid trip or packing item ID",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to update packing item",
    });
  }
};

const deletePackingItem = async (req, res) => {
  try {
    const trip = await Trip.findOne({
      _id: req.params.tripId,
      createdBy: req.user.userId,
    });

    if (!trip) {
      return res.status(404).json({
        success: false,
        message: "Trip not found",
      });
    }

    const packingItem = trip.packingChecklist.id(
      req.params.itemId
    );

    if (!packingItem) {
      return res.status(404).json({
        success: false,
        message: "Packing item not found",
      });
    }

    packingItem.deleteOne();

    await trip.save();

    return res.status(200).json({
      success: true,
      message: "Packing item deleted successfully",
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid trip or packing item ID",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to delete packing item",
    });
  }
};


module.exports = {
  getPackingChecklist,
  addPackingItem,
  updatePackingItem,
  deletePackingItem,
};
