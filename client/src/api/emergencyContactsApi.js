
import api from "./axios";

// Get all emergency contacts of the logged-in user
export const getEmergencyContacts = async () => {
  const response = await api.get("/emergency-contacts");
  return response.data;
};

// Add a contact: { name, phone, relationship }
export const addEmergencyContact = async (contact) => {
  const response = await api.post("/emergency-contacts", contact);
  return response.data;
};

// Update one or more fields of a contact
export const updateEmergencyContact = async (contactId, contact) => {
  const response = await api.put(`/emergency-contacts/${contactId}`, contact);
  return response.data;
};

// Delete a contact
export const deleteEmergencyContact = async (contactId) => {
  const response = await api.delete(`/emergency-contacts/${contactId}`);
  return response.data;
};
