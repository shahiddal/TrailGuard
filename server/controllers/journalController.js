
const mongoose = require("mongoose");
const Trip = require("../models/Trip");
const JournalEntry = require("../models/JournalEntry");
const { MOODS } = require("../models/JournalEntry");

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

// "YYYY-MM-DD" of a stored date (UTC calendar day)
const toDayKey = (date) => date.toISOString().slice(0, 10);

// Shape returned to the client
const toEntry = (entry) => ({
  id: entry._id,
  entryDate: entry.entryDate,
  title: entry.title,
  notes: entry.notes,
  mood: entry.mood,
  createdAt: entry.createdAt,
  updatedAt: entry.updatedAt,
});

// Finds a trip owned by the logged-in user, or sends the error response.
// Returns the trip, or null when a response was already sent.
const findOwnedTrip = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.tripId)) {
    res.status(400).json({ success: false, message: "Invalid trip ID" });
    return null;
  }

  const trip = await Trip.findOne({
    _id: req.params.tripId,
    createdBy: req.user.userId,
  });

  if (!trip) {
    res.status(404).json({ success: false, message: "Trip not found" });
    return null;
  }

  return trip;
};

// Validates input against the trip. With `partial`, missing fields are allowed (update).
// Returns { values } or { error }.
const validateEntryInput = (body = {}, trip, { partial = false } = {}) => {
  const values = {};
  const { entryDate, title, notes, mood } = body;

  if (!partial && (entryDate === undefined || title === undefined || notes === undefined)) {
    return { error: "Entry date, title and notes are required" };
  }

  // Entry date: "YYYY-MM-DD" within the trip dates
  if (entryDate !== undefined) {
    if (typeof entryDate !== "string" || !DATE_PATTERN.test(entryDate)) {
      return { error: "Entry date must be in YYYY-MM-DD format" };
    }

    const date = new Date(entryDate);

    if (Number.isNaN(date.getTime()) || toDayKey(date) !== entryDate) {
      return { error: "Please provide a valid entry date" };
    }

    if (entryDate < toDayKey(trip.startDate) || entryDate > toDayKey(trip.endDate)) {
      return { error: "Entry date must be within the trip dates" };
    }

    values.entryDate = date;
  }

  if (title !== undefined) {
    if (typeof title !== "string") {
      return { error: "Invalid input type" };
    }

    values.title = title.trim();

    if (values.title.length < 2 || values.title.length > 100) {
      return { error: "Title must be between 2 and 100 characters" };
    }
  }

  if (notes !== undefined) {
    if (typeof notes !== "string") {
      return { error: "Invalid input type" };
    }

    values.notes = notes.trim();

    if (!values.notes) {
      return { error: "Notes are required" };
    }

    if (values.notes.length > 2000) {
      return { error: "Notes cannot exceed 2000 characters" };
    }
  }

  // Mood is optional: one of MOODS, or null / "" to clear it
  if (mood !== undefined) {
    if (mood === null || mood === "") {
      values.mood = null;
    } else if (typeof mood !== "string" || !MOODS.includes(mood)) {
      return { error: `Mood must be one of: ${MOODS.join(", ")}` };
    } else {
      values.mood = mood;
    }
  }

  if (partial && Object.keys(values).length === 0) {
    return { error: "No valid fields provided for update" };
  }

  return { values };
};

const serverError = (res, action, error) => {
  console.error(`Journal ${action} error:`, error.message);

  return res.status(500).json({
    success: false,
    message: `Server error while ${action} journal entry`,
  });
};

// Get all journal entries of a trip (oldest day first)
const getJournalEntries = async (req, res) => {
  try {
    const trip = await findOwnedTrip(req, res);
    if (!trip) return;

    const entries = await JournalEntry.find({
      trip: trip._id,
      createdBy: req.user.userId,
    }).sort({ entryDate: 1, createdAt: 1 });

    return res.status(200).json({
      success: true,
      count: entries.length,
      entries: entries.map(toEntry),
    });
  } catch (error) {
    return serverError(res, "fetching", error);
  }
};

// Add a journal entry to a trip
const addJournalEntry = async (req, res) => {
  try {
    const trip = await findOwnedTrip(req, res);
    if (!trip) return;

    const { values, error } = validateEntryInput(req.body, trip);

    if (error) {
      return res.status(400).json({ success: false, message: error });
    }

    const entry = await JournalEntry.create({
      ...values,
      trip: trip._id,
      createdBy: req.user.userId,
    });

    return res.status(201).json({
      success: true,
      message: "Journal entry added successfully",
      entry: toEntry(entry),
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({ success: false, message: error.message });
    }

    return serverError(res, "adding", error);
  }
};

// Update a journal entry
const updateJournalEntry = async (req, res) => {
  try {
    const trip = await findOwnedTrip(req, res);
    if (!trip) return;

    if (!mongoose.isValidObjectId(req.params.entryId)) {
      return res.status(400).json({ success: false, message: "Invalid journal entry ID" });
    }

    const { values, error } = validateEntryInput(req.body, trip, { partial: true });

    if (error) {
      return res.status(400).json({ success: false, message: error });
    }

    const entry = await JournalEntry.findOne({
      _id: req.params.entryId,
      trip: trip._id,
      createdBy: req.user.userId,
    });

    if (!entry) {
      return res.status(404).json({ success: false, message: "Journal entry not found" });
    }

    Object.assign(entry, values);
    await entry.save();

    return res.status(200).json({
      success: true,
      message: "Journal entry updated successfully",
      entry: toEntry(entry),
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({ success: false, message: error.message });
    }

    return serverError(res, "updating", error);
  }
};

// Delete a journal entry
const deleteJournalEntry = async (req, res) => {
  try {
    const trip = await findOwnedTrip(req, res);
    if (!trip) return;

    if (!mongoose.isValidObjectId(req.params.entryId)) {
      return res.status(400).json({ success: false, message: "Invalid journal entry ID" });
    }

    const entry = await JournalEntry.findOneAndDelete({
      _id: req.params.entryId,
      trip: trip._id,
      createdBy: req.user.userId,
    });

    if (!entry) {
      return res.status(404).json({ success: false, message: "Journal entry not found" });
    }

    return res.status(200).json({
      success: true,
      message: "Journal entry deleted successfully",
    });
  } catch (error) {
    return serverError(res, "deleting", error);
  }
};

module.exports = {
  getJournalEntries,
  addJournalEntry,
  updateJournalEntry,
  deleteJournalEntry,
};
