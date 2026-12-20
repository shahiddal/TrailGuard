
import api from "./axios";

// Create a new trip
export const createTrip = async (tripData) => {
  const response = await api.post("/trips", tripData);
  return response.data;
};

// Get all trips of logged-in user
export const getMyTrips = async () => {
  const response = await api.get("/trips/my-trips");
  return response.data;
};

// Get single trip details
export const getTripById = async (tripId) => {
  const response = await api.get(`/trips/my-trips/${tripId}`);
  return response.data;
};

// Update a trip
export const updateTrip = async (tripId, tripData) => {
  const response = await api.put(`/trips/${tripId}`, tripData);
  return response.data;
};

// Delete a trip
export const deleteTrip = async (tripId) => {
  const response = await api.delete(`/trips/${tripId}`);
  return response.data;
};

// Invite a registered user to share a trip
export const inviteToTrip = async (tripId, email) => {
  const response = await api.post(`/trips/${tripId}/shares`, { email });
  return response.data;
};

// Get invitations for a trip
export const getTripShares = async (tripId) => {
  const response = await api.get(`/trips/${tripId}/shares`);
  return response.data;
};

// Revoke a trip share
export const revokeTripShare = async (tripId, shareId) => {
  const response = await api.delete(`/trips/${tripId}/shares/${shareId}`);
  return response.data;
};

// Get invitations awaiting the current user's response
export const getPendingTripInvitations = async () => {
  const response = await api.get("/trips/shares/invitations");
  return response.data;
};

// Accept or decline a trip invitation
export const respondToTripInvitation = async (shareId, action) => {
  const response = await api.patch(`/trips/shares/${shareId}/respond`, {
    action,
  });
  return response.data;
};
