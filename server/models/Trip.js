
const mongoose = require("mongoose");

const packingItemSchema = new mongoose.Schema(
  {
    item: {
      type: String,
      required: [true, "Packing item is required"],
      trim: true,
      maxlength: 100,
    },

    isPacked: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

const tripSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Trip title is required"],
      trim: true,
      minlength: 3,
      maxlength: 100,
    },

    destination: {
      type: String,
      required: [true, "Destination is required"],
      trim: true,
      maxlength: 150,
    },

    description: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },

    startDate: {
      type: Date,
      required: [true, "Start date is required"],
    },

    endDate: {
      type: Date,
      required: [true, "End date is required"],
    },

    difficulty: {
      type: String,
      enum: ["Easy", "Moderate", "Difficult"],
      default: "Moderate",
    },

    packingChecklist: {
      type: [packingItemSchema],
      default: [],
    },

    weatherNotes: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
   },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Trip", tripSchema);
