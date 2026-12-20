
const express = require("express");
const router = express.Router();

const {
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
} = require("../controllers/tripController");
const protect = require("../middleware/authMiddleware");
const {
  getPackingChecklist,
  addPackingItem,
  updatePackingItem,
  deletePackingItem,
} = require("../controllers/packingChecklistController");
const {updateWeatherNotes,} = require("../controllers/weatherNotesController");
const {
  getJournalEntries,
  addJournalEntry,
  updateJournalEntry,
  deleteJournalEntry,
} = require("../controllers/journalController");


router.post("/", protect, createTrip);
router.get("/shares/invitations", protect, getPendingTripInvitations);
router.patch(
  "/shares/:shareId/respond",
  protect,
  respondToTripInvitation
);
router.post("/:id/shares", protect, inviteToTrip);
router.get("/:id/shares", protect, getTripShares);
router.delete("/:id/shares/:shareId", protect, revokeTripShare);
router.get("/my-trips", protect, getMyTrips);
router.get("/my-trips/:id", protect, getTripById);
router.put("/:id", protect, updateTrip);
router.delete("/:id", protect, deleteTrip);
router.get("/:tripId/packing-checklist", protect, getPackingChecklist);
router.post("/:tripId/packing-checklist", protect, addPackingItem);
router.patch("/:tripId/packing-checklist/:itemId", protect, updatePackingItem);
router.delete("/:tripId/packing-checklist/:itemId", protect, deletePackingItem);
router.patch("/:tripId/weather-notes",protect,updateWeatherNotes);
router.get("/:tripId/journal", protect, getJournalEntries);
router.post("/:tripId/journal", protect, addJournalEntry);
router.put("/:tripId/journal/:entryId", protect, updateJournalEntry);
router.delete("/:tripId/journal/:entryId", protect, deleteJournalEntry);

module.exports = router;
