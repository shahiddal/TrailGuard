
const Trip = require("../models/Trip");

const updateWeatherNotes = async (req, res) => {
  try {
    const { weatherNotes } = req.body;

    if (typeof weatherNotes !== "string") {
      return res.status(400).json({
        success: false,
        message: "Weather notes must be text",
      });
    }

    const notes = weatherNotes.trim();

    if (notes.length > 1000) {
      return res.status(400).json({
        success: false,
        message: "Weather notes cannot exceed 1000 characters",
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

    trip.weatherNotes = notes;

    await trip.save();

    return res.status(200).json({
      success: true,
      message: "Weather notes saved successfully",
      weatherNotes: trip.weatherNotes,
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
      message: "Failed to save weather notes",
    });
  }
};

module.exports = {
  updateWeatherNotes,
};
