
import api from "./axios";

// Get all journal entries of a trip
export const getJournalEntries = async (tripId) => {
  const response = await api.get(`/trips/${tripId}/journal`);
  return response.data;
};

// Add an entry: { entryDate: "YYYY-MM-DD", title, notes, mood }
export const addJournalEntry = async (tripId, entry) => {
  const response = await api.post(`/trips/${tripId}/journal`, entry);
  return response.data;
};

// Update one or more fields of an entry
export const updateJournalEntry = async (tripId, entryId, entry) => {
  const response = await api.put(`/trips/${tripId}/journal/${entryId}`, entry);
  return response.data;
};

// Delete an entry
export const deleteJournalEntry = async (tripId, entryId) => {
  const response = await api.delete(`/trips/${tripId}/journal/${entryId}`);
  return response.data;
};
