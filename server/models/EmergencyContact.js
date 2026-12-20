
const mongoose = require("mongoose");

const emergencyContactSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Contact name is required"],
      trim: true,
      minlength: 2,
      maxlength: 50,
    },

    // Stored normalized: optional leading "+", then 7-15 digits
    phone: {
      type: String,
      required: [true, "Phone number is required"],
      trim: true,
      match: [/^\+?\d{7,15}$/, "Please provide a valid phone number"],
    },

    relationship: {
      type: String,
      required: [true, "Relationship is required"],
      trim: true,
      minlength: 2,
      maxlength: 30,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// The same phone number can be saved only once per user
emergencyContactSchema.index({ createdBy: 1, phone: 1 }, { unique: true });

module.exports = mongoose.model("EmergencyContact", emergencyContactSchema);
