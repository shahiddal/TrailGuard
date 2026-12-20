
import api from "./axios";

// Get packing checklist
export const getPackingChecklist = async (tripId) => {
  const response = await api.get(
    `/trips/${tripId}/packing-checklist`
  );

  return response.data;
};

// Add packing item
export const addPackingItem = async (tripId, item) => {
  const response = await api.post(
    `/trips/${tripId}/packing-checklist`,
    { item }
  );

  return response.data;
};

// Update packed status
export const updatePackingItem = async (
  tripId,
  itemId,
  isPacked
) => {
  const response = await api.patch(
    `/trips/${tripId}/packing-checklist/${itemId}`,
    { isPacked }
  );

  return response.data;
};

// Delete packing item
export const deletePackingItem = async (tripId, itemId) => {
  const response = await api.delete(
    `/trips/${tripId}/packing-checklist/${itemId}`
  );

  return response.data;
};
