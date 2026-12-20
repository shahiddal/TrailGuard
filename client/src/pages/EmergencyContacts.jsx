import { useEffect, useRef, useState } from "react";

import {
  addEmergencyContact,
  deleteEmergencyContact,
  getEmergencyContacts,
  updateEmergencyContact,
} from "../api/emergencyContactsApi";

import AppShell from "../components/AppShell";
import Icon from "../components/Icon";
import PhotoHero from "../components/PhotoHero";
import { Alert, EmptyState, ErrorState } from "../components/ui/States";
import {
  btnPrimary,
  btnSecondary,
  cardClass,
  inputClass,
  labelClass,
} from "../components/ui/styles";
import { HERO_IMAGES } from "../utils/tripImages";

const EMPTY_FORM = { name: "", phone: "", relationship: "" };

const RELATIONSHIP_SUGGESTIONS = [
  "Mother",
  "Father",
  "Parent",
  "Sibling",
  "Spouse",
  "Partner",
  "Friend",
  "Relative",
  "Colleague",
  "Trek guide",
];

// Same rules as the backend (server/controllers/emergencyContactController.js)
const PHONE_PATTERN = /^\+?\d{7,15}$/;
const normalizePhone = (phone) => phone.trim().replace(/[\s\-().]/g, "");

const validate = (form) => {
  const errors = {};
  const name = form.name.trim();
  const relationship = form.relationship.trim();
  const phone = normalizePhone(form.phone);

  if (!name) errors.name = "Name is required";
  else if (name.length < 2 || name.length > 50) errors.name = "Name must be 2–50 characters";

  if (!form.phone.trim()) errors.phone = "Phone number is required";
  else if (!PHONE_PATTERN.test(phone)) errors.phone = "Enter 7–15 digits, optionally starting with +";

  if (!relationship) errors.relationship = "Relationship is required";
  else if (relationship.length < 2 || relationship.length > 30) {
    errors.relationship = "Relationship must be 2–30 characters";
  }

  return errors;
};

// Input style with a red border when the field has an error
const fieldClass = (hasError) =>
  hasError
    ? inputClass
        .replace("border-line", "border-red-400 dark:border-red-400/70")
        .replace("focus:border-brand focus:ring-brand/15", "focus:border-red-500 focus:ring-red-500/15")
        .replace("dark:focus:border-brand-ink dark:focus:ring-brand-ink/15", "dark:focus:border-red-400 dark:focus:ring-red-400/20")
    : inputClass;

function FieldError({ id, message }) {
  if (!message) return null;

  return (
    <p id={id} className="mt-1.5 flex items-center gap-1.5 text-sm font-medium text-red-700 dark:text-red-300">
      <Icon name="alert-circle" className="h-4 w-4 shrink-0" />
      {message}
    </p>
  );
}

function ContactCardSkeleton() {
  return (
    <div className={`${cardClass} flex items-center gap-4 p-5`} aria-hidden="true">
      <div className="h-12 w-12 animate-pulse rounded-2xl bg-surface-muted" />
      <div className="flex-1 space-y-2">
        <div className="h-4 w-1/3 animate-pulse rounded bg-surface-muted" />
        <div className="h-3 w-1/2 animate-pulse rounded bg-surface-muted" />
      </div>
    </div>
  );
}

export default function EmergencyContacts() {
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [form, setForm] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [deletingId, setDeletingId] = useState("");
  const [listError, setListError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const formRef = useRef(null);
  const nameInputRef = useRef(null);

  // Load contacts (again when "Try again" is clicked)
  useEffect(() => {
    // Ignore responses from an outdated request (e.g. StrictMode re-run)
    let ignore = false;

    const fetchContacts = async () => {
      try {
        setLoading(true);
        setLoadError("");
        const data = await getEmergencyContacts();
        if (ignore) return;
        setContacts(data.contacts || []);
      } catch (err) {
        if (ignore) return;
        setLoadError(
          err.response?.data?.message || "Failed to load emergency contacts"
        );
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    fetchContacts();

    return () => {
      ignore = true;
    };
  }, [reloadKey]);

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setFieldErrors({});
    setFormError("");
    setEditingId(null);
  };

  const focusForm = () => {
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    nameInputRef.current?.focus({ preventScroll: true });
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({ ...prev, [name]: value }));
    // Clear the error of the field being edited
    setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
    setFormError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    setSuccessMessage("");

    const errors = validate(form);
    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      return;
    }

    const payload = {
      name: form.name.trim(),
      phone: form.phone.trim(),
      relationship: form.relationship.trim(),
    };

    try {
      setSaving(true);

      if (editingId) {
        const data = await updateEmergencyContact(editingId, payload);
        setContacts((prev) =>
          prev.map((contact) => (contact.id === editingId ? data.contact : contact))
        );
        setSuccessMessage(`${data.contact.name} was updated.`);
      } else {
        const data = await addEmergencyContact(payload);
        setContacts((prev) => [...prev, data.contact]);
        setSuccessMessage(`${data.contact.name} was added to your emergency contacts.`);
      }

      resetForm();
    } catch (err) {
      const message = err.response?.data?.message;

      // Show duplicate-phone errors next to the phone field
      if (err.response?.status === 409) {
        setFieldErrors((prev) => ({ ...prev, phone: message }));
      } else {
        setFormError(
          message || (editingId ? "Failed to update contact" : "Failed to add contact")
        );
      }
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (contact) => {
    setEditingId(contact.id);
    setForm({
      name: contact.name,
      phone: contact.phone,
      relationship: contact.relationship,
    });
    setFieldErrors({});
    setFormError("");
    setSuccessMessage("");
    focusForm();
  };

  const handleDelete = async (contact) => {
    const confirmed = window.confirm(
      `Delete ${contact.name} from your emergency contacts?`
    );

    if (!confirmed) return;

    try {
      setDeletingId(contact.id);
      setListError("");
      setSuccessMessage("");

      await deleteEmergencyContact(contact.id);

      setContacts((prev) => prev.filter((item) => item.id !== contact.id));
      setSuccessMessage(`${contact.name} was removed.`);

      if (editingId === contact.id) {
        resetForm();
      }
    } catch (err) {
      setListError(
        err.response?.data?.message || "Failed to delete contact"
      );
    } finally {
      setDeletingId("");
    }
  };

  const isEditing = Boolean(editingId);

  return (
    <AppShell>
      <PhotoHero
        image={HERO_IMAGES.auth}
        priority
        rounded
        className="px-5 py-6 sm:px-8 sm:py-8 lg:px-10 lg:py-9"
      >
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.16em] text-white/90 backdrop-blur-sm">
              <Icon name="shield" className="h-4 w-4" />
              Safety first
            </p>
            <h1 className="mt-4 font-display text-4xl font-bold tracking-tight text-white sm:text-5xl">
              Emergency Contacts
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-white/80 sm:text-base sm:leading-7">
              Keep the people who should be told if something goes wrong on the trail. Add their name, phone number and how they are related to you.
            </p>
            <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/20 px-3.5 py-2 text-sm font-medium text-white/90 backdrop-blur-sm">
              <Icon name="phone" className="h-4 w-4 text-[#C9DB8F]" />
              {contacts.length} {contacts.length === 1 ? "trusted contact" : "trusted contacts"}
            </div>
          </div>
          <button
            type="button"
            onClick={() => { resetForm(); setSuccessMessage(""); focusForm(); }}
            className={`${btnPrimary} w-full shadow-lift transition duration-200 hover:-translate-y-0.5 sm:w-auto`}
          >
            <Icon name="plus" className="h-4 w-4" />
            Add contact
            <Icon name="arrow-right" className="h-4 w-4" />
          </button>
        </div>
      </PhotoHero>

      {successMessage && (
        <Alert tone="success" className="mt-6">
          {successMessage}
        </Alert>
      )}

      <div className="mt-8 grid gap-6 lg:grid-cols-3 lg:items-start">
        {/* Add / edit form (first on mobile, right column on desktop) */}
        <section
          ref={formRef}
          aria-labelledby="contact-form-title"
          className={`${cardClass} scroll-mt-24 overflow-hidden shadow-lift lg:sticky lg:top-24 lg:order-2`}
        >
          <div className="border-b border-line bg-surface-muted/45 p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-soft text-brand-ink">
                <Icon name={isEditing ? "pencil" : "plus"} className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-ink">
                  Your safety network
                </p>
                <h2 id="contact-form-title" className="mt-1 text-xl font-bold text-ink">
                  {isEditing ? "Edit contact" : "Add a contact"}
                </h2>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-5 p-5 sm:p-6">
            {formError && <Alert>{formError}</Alert>}

            <div>
              <label htmlFor="contact-name" className={labelClass}>
                Name
              </label>
              <input
                ref={nameInputRef}
                id="contact-name"
                name="name"
                value={form.name}
                onChange={handleChange}
                maxLength={50}
                autoComplete="name"
                aria-invalid={Boolean(fieldErrors.name)}
                aria-describedby={fieldErrors.name ? "contact-name-error" : undefined}
                className={fieldClass(fieldErrors.name)}
                placeholder="e.g. Ayesha Khan"
              />
              <FieldError id="contact-name-error" message={fieldErrors.name} />
            </div>

            <div>
              <label htmlFor="contact-phone" className={labelClass}>
                Phone number
              </label>
              <input
                id="contact-phone"
                name="phone"
                type="tel"
                inputMode="tel"
                value={form.phone}
                onChange={handleChange}
                maxLength={25}
                autoComplete="tel"
                aria-invalid={Boolean(fieldErrors.phone)}
                aria-describedby={fieldErrors.phone ? "contact-phone-error" : "contact-phone-hint"}
                className={fieldClass(fieldErrors.phone)}
                placeholder="e.g. +91 98765 43210"
              />
              {fieldErrors.phone ? (
                <FieldError id="contact-phone-error" message={fieldErrors.phone} />
              ) : (
                <p id="contact-phone-hint" className="mt-1.5 text-xs text-ink-subtle">
                  Spaces and dashes are fine. Include the country code if needed.
                </p>
              )}
            </div>

            <div>
              <label htmlFor="contact-relationship" className={labelClass}>
                Relationship
              </label>
              <input
                id="contact-relationship"
                name="relationship"
                list="relationship-suggestions"
                value={form.relationship}
                onChange={handleChange}
                maxLength={30}
                aria-invalid={Boolean(fieldErrors.relationship)}
                aria-describedby={fieldErrors.relationship ? "contact-relationship-error" : undefined}
                className={fieldClass(fieldErrors.relationship)}
                placeholder="e.g. Sister, Friend, Trek guide"
              />
              <datalist id="relationship-suggestions">
                {RELATIONSHIP_SUGGESTIONS.map((option) => (
                  <option key={option} value={option} />
                ))}
              </datalist>
              <FieldError id="contact-relationship-error" message={fieldErrors.relationship} />
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-line pt-5 sm:flex-row sm:justify-end">
              {isEditing && (
                <button type="button" onClick={resetForm} className={btnSecondary}>
                  Cancel
                </button>
              )}
              <button type="submit" disabled={saving} className={btnPrimary}>
                {saving && (
                  <span
                    className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
                    aria-hidden="true"
                  />
                )}
                {saving
                  ? isEditing ? "Saving..." : "Adding..."
                  : isEditing ? "Save changes" : "Add contact"}
              </button>
            </div>
          </form>
        </section>

        {/* Contact list */}
        <section aria-labelledby="contact-list-title" className="lg:col-span-2 lg:order-1">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand-ink">
                <Icon name="phone" className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-ink">
                  People in your corner
                </p>
                <h2 id="contact-list-title" className="mt-1 text-xl font-bold text-ink sm:text-2xl">
                  Your contacts
                </h2>
              </div>
            </div>
            {!loading && !loadError && (
              <span className="rounded-full bg-brand-soft px-3 py-1.5 text-sm font-semibold text-brand-ink">
                {contacts.length} {contacts.length === 1 ? "contact" : "contacts"}
              </span>
            )}
          </div>

          {listError && <Alert className="mt-4">{listError}</Alert>}

          <div className="mt-4">
            {loading ? (
              <div role="status" aria-label="Loading emergency contacts" className="space-y-3">
                <ContactCardSkeleton />
                <ContactCardSkeleton />
              </div>
            ) : loadError ? (
              <ErrorState
                title="Unable to load your contacts"
                message={loadError}
                action={
                  <button type="button" onClick={() => setReloadKey((key) => key + 1)} className={btnSecondary}>
                    Try again
                  </button>
                }
              />
            ) : contacts.length === 0 ? (
              <EmptyState
                icon="phone"
                title="No emergency contacts yet"
                message="Add at least one person who should know your plans before you head out."
                action={
                  <button type="button" onClick={focusForm} className={btnPrimary}>
                    <Icon name="plus" className="h-4 w-4" />
                    Add your first contact
                  </button>
                }
              />
            ) : (
              <ul className="space-y-3">
                {contacts.map((contact) => {
                  const isBeingEdited = editingId === contact.id;
                  const isDeleting = deletingId === contact.id;

                  return (
                    <li
                      key={contact.id ?? contact._id}
                      className={`${cardClass} group flex flex-col gap-4 p-4 transition duration-300 hover:-translate-y-0.5 hover:shadow-lift sm:flex-row sm:items-center sm:p-5 ${
                        isBeingEdited ? "ring-2 ring-brand/40 dark:ring-brand-ink/40" : ""
                      }`}
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-4">
                        <span
                          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-soft font-display text-lg font-bold text-brand-ink transition group-hover:bg-brand group-hover:text-white"
                          aria-hidden="true"
                        >
                          {contact.name.trim().charAt(0).toUpperCase()}
                        </span>

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="break-words font-display text-lg font-bold text-ink">
                              {contact.name}
                            </p>
                            <span className="rounded-full bg-surface-muted px-2.5 py-0.5 text-xs font-semibold text-ink-muted ring-1 ring-inset ring-line">
                              {contact.relationship}
                            </span>
                          </div>
                          <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-muted">
                            <Icon name="phone" className="h-4 w-4 shrink-0" />
                            <span className="break-all">{contact.phone}</span>
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 gap-2 border-t border-line pt-3 sm:border-0 sm:pt-0">
                        <button
                          type="button"
                          onClick={() => handleEdit(contact)}
                          disabled={isDeleting}
                          aria-label={`Edit ${contact.name}`}
                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-line px-3 py-2 text-sm font-semibold text-ink transition hover:bg-surface-muted disabled:opacity-60 sm:flex-none"
                        >
                          <Icon name="pencil" className="h-4 w-4" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(contact)}
                          disabled={isDeleting}
                          aria-label={`Delete ${contact.name}`}
                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-60 dark:border-red-400/30 dark:text-red-300 dark:hover:bg-red-400/10 sm:flex-none"
                        >
                          <Icon name="trash" className="h-4 w-4" />
                          {isDeleting ? "Deleting..." : "Delete"}
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="mt-6 flex gap-3 rounded-2xl border border-line bg-surface-muted/60 p-4 text-sm leading-6 text-ink-muted">
            <Icon name="shield" className="mt-0.5 h-5 w-5 shrink-0 text-brand-ink" />
            <p>
              Before every trip, share your route and expected return time with
              at least one of these contacts.
            </p>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
