
const mongoose = require("mongoose");

const MOODS = ["great", "good", "okay", "tough"];

const journalEntrySchema = new mongoose.Schema(
  {
    trip: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Trip",
      required: true,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // Calendar day of the entry (stored as UTC midnight, like trip dates)
    entryDate: {
      type: Date,
      required: [true, "Entry date is required"],
    },

    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      minlength: 2,
      maxlength: 100,
    },

    notes: {
      type: String,
      required: [true, "Notes are required"],
      trim: true,
      maxlength: 2000,
    },

    mood: {
      type: String,
      enum: MOODS,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

journalEntrySchema.index({ trip: 1, entryDate: 1 });

const JournalEntry = mongoose.model("JournalEntry", journalEntrySchema);

module.exports = JournalEntry;
module.exports.MOODS = MOODS;
