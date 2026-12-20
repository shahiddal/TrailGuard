
const mongoose = require("mongoose");
const EmergencyContact = require("../models/EmergencyContact");

const PHONE_PATTERN = /^\+?\d{7,15}$/;
const FIELDS = ["name", "phone", "relationship"];

// "+91 98765-43210" -> "+919876543210"
const normalizePhone = (phone) => phone.trim().replace(/[\s\-().]/g, "");

// Validates the given fields. With `partial`, missing fields are allowed (update).
// Returns { values } on success or { error } with a message.
const validateContactInput = (body = {}, { partial = false } = {}) => {
  const values = {};

  for (const field of FIELDS) {
    const value = body[field];

    if (value === undefined) {
      if (!partial) {
        return { error: "Name, phone and relationship are required" };
      }
      continue;
    }

    if (typeof value !== "string") {
      return { error: "Invalid input type" };
    }

    values[field] = field === "phone" ? normalizePhone(value) : value.trim();
  }

  if (partial && Object.keys(values).length === 0) {
    return { error: "No valid fields provided for update" };
  }

  if (values.name !== undefined && (values.name.length < 2 || values.name.length > 50)) {
    return { error: "Name must be between 2 and 50 characters" };
  }

  if (values.phone !== undefined && !PHONE_PATTERN.test(values.phone)) {
    return { error: "Please provide a valid phone number (7-15 digits, optional +)" };
  }

  if (
    values.relationship !== undefined &&
    (values.relationship.length < 2 || values.relationship.length > 30)
  ) {
    return { error: "Relationship must be between 2 and 30 characters" };
  }

  return { values };
};

const duplicatePhoneResponse = (res) =>
  res.status(409).json({
    success: false,
    message: "This phone number is already in your emergency contacts",
  });

const invalidIdResponse = (res) =>
  res.status(400).json({
    success: false,
    message: "Invalid contact ID",
  });

// Shape returned to the client
const toContact = (contact) => ({
  id: contact._id,
  name: contact.name,
  phone: contact.phone,
  relationship: contact.relationship,
  createdAt: contact.createdAt,
  updatedAt: contact.updatedAt,
});

// Get all emergency contacts of the logged-in user
const getContacts = async (req, res) => {
  try {
    const contacts = await EmergencyContact.find({
      createdBy: req.user.userId,
    }).sort({ createdAt: 1 });

    return res.status(200).json({
      success: true,
      count: contacts.length,
      contacts: contacts.map(toContact),
    });
  } catch (error) {
    console.error("Get contacts error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Server error while fetching emergency contacts",
    });
  }
};

// Add a new emergency contact
const addContact = async (req, res) => {
  try {
    const { values, error } = validateContactInput(req.body);

    if (error) {
      return res.status(400).json({ success: false, message: error });
    }

    const exists = await EmergencyContact.exists({
      createdBy: req.user.userId,
      phone: values.phone,
    });

    if (exists) {
      return duplicatePhoneResponse(res);
    }

    const contact = await EmergencyContact.create({
      ...values,
      createdBy: req.user.userId,
    });

    return res.status(201).json({
      success: true,
      message: "Emergency contact added successfully",
      contact: toContact(contact),
    });
  } catch (error) {
    // Duplicate phone race condition (unique index)
    if (error.code === 11000) {
      return duplicatePhoneResponse(res);
    }

    if (error.name === "ValidationError") {
      return res.status(400).json({ success: false, message: error.message });
    }

    console.error("Add contact error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Server error while adding emergency contact",
    });
  }
};

// Update an emergency contact of the logged-in user
const updateContact = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return invalidIdResponse(res);
    }

    const { values, error } = validateContactInput(req.body, { partial: true });

    if (error) {
      return res.status(400).json({ success: false, message: error });
    }

    const contact = await EmergencyContact.findOne({
      _id: req.params.id,
      createdBy: req.user.userId,
    });

    if (!contact) {
      return res.status(404).json({
        success: false,
        message: "Emergency contact not found",
      });
    }

    if (values.phone !== undefined && values.phone !== contact.phone) {
      const exists = await EmergencyContact.exists({
        createdBy: req.user.userId,
        phone: values.phone,
        _id: { $ne: contact._id },
      });

      if (exists) {
        return duplicatePhoneResponse(res);
      }
    }

    Object.assign(contact, values);
    await contact.save();

    return res.status(200).json({
      success: true,
      message: "Emergency contact updated successfully",
      contact: toContact(contact),
    });
  } catch (error) {
    if (error.code === 11000) {
      return duplicatePhoneResponse(res);
    }

    if (error.name === "ValidationError") {
      return res.status(400).json({ success: false, message: error.message });
    }

    console.error("Update contact error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Server error while updating emergency contact",
    });
  }
};

// Delete an emergency contact of the logged-in user
const deleteContact = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return invalidIdResponse(res);
    }

    const contact = await EmergencyContact.findOneAndDelete({
      _id: req.params.id,
      createdBy: req.user.userId,
    });

    if (!contact) {
      return res.status(404).json({
        success: false,
        message: "Emergency contact not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Emergency contact deleted successfully",
    });
  } catch (error) {
    console.error("Delete contact error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Server error while deleting emergency contact",
    });
  }
};

module.exports = {
  getContacts,
  addContact,
  updateContact,
  deleteContact,
};
