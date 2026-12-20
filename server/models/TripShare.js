const mongoose = require("mongoose");

const tripShareSchema = new mongoose.Schema(
  {
    trip: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Trip",
      required: true,
    },

    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    invitedUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    status: {
      type: String,
      enum: ["pending", "accepted", "declined"],
      default: "pending",
      required: true,
    },

    invitedAt: {
      type: Date,
      default: Date.now,
      required: true,
    },

    respondedAt: {
      type: Date,
      default: null,
      validate: {
        validator(value) {
          if (this.status === "pending") {
            return value === null || value === undefined;
          }

          return value instanceof Date && !Number.isNaN(value.getTime());
        },
        message:
          "respondedAt must be empty while pending and set after responding",
      },
    },
  },
  {
    timestamps: true,
  }
);

tripShareSchema.index(
  { trip: 1, invitedUser: 1 },
  { unique: true }
);

tripShareSchema.index({ invitedUser: 1, status: 1, invitedAt: -1 });
tripShareSchema.index({ owner: 1, trip: 1 });

module.exports = mongoose.model("TripShare", tripShareSchema);
