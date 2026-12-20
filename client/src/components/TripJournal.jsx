import { useEffect, useRef, useState } from "react";

import {
  addJournalEntry,
  deleteJournalEntry,
  getJournalEntries,
  updateJournalEntry,
} from "../api/journalApi";

import Icon from "./Icon";
import { Alert, ErrorState, Spinner } from "./ui/States";
import {
  btnPrimary,
  btnSecondary,
  cardClass,
  inputClass,
  labelClass,
} from "./ui/styles";
import { formatDate } from "../utils/formatDate";

const MOODS = [
  { value: "great", label: "Great", style: "bg-emerald-50 text-emerald-800 ring-emerald-600/20 dark:bg-emerald-400/10 dark:text-emerald-300 dark:ring-emerald-400/25" },
  { value: "good", label: "Good", style: "bg-sky-50 text-sky-800 ring-sky-600/20 dark:bg-sky-400/10 dark:text-sky-300 dark:ring-sky-400/25" },
  { value: "okay", label: "Okay", style: "bg-amber-50 text-amber-800 ring-amber-600/20 dark:bg-amber-400/10 dark:text-amber-300 dark:ring-amber-400/25" },
  { value: "tough", label: "Tough", style: "bg-rose-50 text-rose-800 ring-rose-600/20 dark:bg-rose-400/10 dark:text-rose-300 dark:ring-rose-400/25" },
];

const NOTES_MAX = 2000;

// "YYYY-MM-DD" of a saved trip date (UTC calendar day)
const toDayKey = (value) => new Date(value).toISOString().slice(0, 10);

// Today in the user's timezone, as "YYYY-MM-DD"
const todayKey = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
};

// Day number within the trip (1 = first day)
const dayNumber = (entryDate, startKey) =>
  Math.round((Date.parse(toDayKey(entryDate)) - Date.parse(startKey)) / 86400000) + 1;

// True when a day is before the trip start or after its end
// (happens when the trip dates are changed after writing entries)
const isOutsideTrip = (dayKey, startKey, endKey) => dayKey < startKey || dayKey > endKey;

// Same rules as the backend (server/controllers/journalController.js).
// `originalDate` is the saved date of the entry being edited: keeping it is
// allowed even if it is now outside the trip dates.
const validate = (form, startKey, endKey, originalDate = "") => {
  const errors = {};
  const title = form.title.trim();
  const notes = form.notes.trim();
  const keepsOriginalDate = Boolean(originalDate) && form.entryDate === originalDate;

  if (!form.entryDate) errors.entryDate = "Date is required";
  else if (!keepsOriginalDate && isOutsideTrip(form.entryDate, startKey, endKey)) {
    errors.entryDate = "Pick a date within the trip dates";
  }

  if (!title) errors.title = "Title is required";
  else if (title.length < 2 || title.length > 100) errors.title = "Title must be 2–100 characters";

  if (!notes) errors.notes = "Write a few words about the day";
  else if (notes.length > NOTES_MAX) errors.notes = `Notes cannot exceed ${NOTES_MAX} characters`;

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

function MoodBadge({ mood }) {
  const option = MOODS.find((item) => item.value === mood);
  if (!option) return null;

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${option.style}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {option.label}
    </span>
  );
}

export default function TripJournal({ tripId, startDate, endDate }) {
  const startKey = toDayKey(startDate);
  const endKey = toDayKey(endDate);

  // New entries default to today when it falls inside the trip, else the first day
  const defaultDate = () => {
    const today = todayKey();
    return today >= startKey && today <= endKey ? today : startKey;
  };

  const emptyForm = () => ({ entryDate: defaultDate(), title: "", notes: "", mood: "" });

  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  // Saved date of the entry being edited ("" when adding)
  const [originalDate, setOriginalDate] = useState("");

  const [deletingId, setDeletingId] = useState("");
  const [listError, setListError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const formRef = useRef(null);
  const titleInputRef = useRef(null);

  // Load entries (again when "Try again" is clicked)
  useEffect(() => {
    // Ignore responses from an outdated request (e.g. StrictMode re-run)
    let ignore = false;

    const fetchEntries = async () => {
      try {
        setLoading(true);
        setLoadError("");
        const data = await getJournalEntries(tripId);
        if (ignore) return;
        setEntries(data.entries || []);
      } catch (err) {
        if (ignore) return;
        setLoadError(err.response?.data?.message || "Failed to load journal entries");
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    fetchEntries();

    return () => {
      ignore = true;
    };
  }, [tripId, reloadKey]);

  // Keep entries in day order, like the API returns them
  const sortEntries = (list) =>
    [...list].sort(
      (a, b) =>
        new Date(a.entryDate) - new Date(b.entryDate) ||
        new Date(a.createdAt) - new Date(b.createdAt)
    );

  const openForm = (values = emptyForm(), id = null, savedDate = "") => {
    setForm(values);
    setEditingId(id);
    setOriginalDate(savedDate);
    setFieldErrors({});
    setFormError("");
    setSuccessMessage("");
    setFormOpen(true);

    // Wait for the form to render, then bring it into view
    requestAnimationFrame(() => {
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      titleInputRef.current?.focus({ preventScroll: true });
    });
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingId(null);
    setOriginalDate("");
    setForm(emptyForm());
    setFieldErrors({});
    setFormError("");
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
    setFormError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    setSuccessMessage("");

    const errors = validate(form, startKey, endKey, originalDate);
    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      return;
    }

    const payload = {
      entryDate: form.entryDate,
      title: form.title.trim(),
      notes: form.notes.trim(),
      mood: form.mood || null,
    };

    // Editing without changing the date: don't send it, so an entry that is
    // now outside the trip dates can still be edited and keeps its date
    if (editingId && form.entryDate === originalDate) {
      delete payload.entryDate;
    }

    try {
      setSaving(true);

      if (editingId) {
        const data = await updateJournalEntry(tripId, editingId, payload);
        setEntries((prev) =>
          sortEntries(prev.map((item) => (item.id === editingId ? data.entry : item)))
        );
        setSuccessMessage("Journal entry updated.");
      } else {
        const data = await addJournalEntry(tripId, payload);
        setEntries((prev) => sortEntries([...prev, data.entry]));
        setSuccessMessage("Journal entry added.");
      }

      closeForm();
    } catch (err) {
      setFormError(
        err.response?.data?.message ||
          (editingId ? "Failed to update journal entry" : "Failed to add journal entry")
      );
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (entry) => {
    openForm(
      {
        entryDate: toDayKey(entry.entryDate),
        title: entry.title,
        notes: entry.notes,
        mood: entry.mood || "",
      },
      entry.id,
      toDayKey(entry.entryDate)
    );
  };

  const handleDelete = async (entry) => {
    const confirmed = window.confirm(`Delete the journal entry "${entry.title}"?`);
    if (!confirmed) return;

    try {
      setDeletingId(entry.id);
      setListError("");
      setSuccessMessage("");

      await deleteJournalEntry(tripId, entry.id);

      setEntries((prev) => prev.filter((item) => item.id !== entry.id));
      setSuccessMessage("Journal entry deleted.");

      if (editingId === entry.id) {
        closeForm();
      }
    } catch (err) {
      setListError(err.response?.data?.message || "Failed to delete journal entry");
    } finally {
      setDeletingId("");
    }
  };

  const isEditing = Boolean(editingId);
  const keepsOutsideDate =
    isEditing &&
    form.entryDate === originalDate &&
    isOutsideTrip(originalDate, startKey, endKey);
  const outsideCount = entries.filter((entry) =>
    isOutsideTrip(toDayKey(entry.entryDate), startKey, endKey)
  ).length;
  const tripRangeLabel = `${formatDate(startDate, { day: "numeric", month: "short" })} – ${formatDate(endDate)}`;

  return (
    <section aria-labelledby="journal-title" className={`${cardClass} mt-6 p-5 sm:p-8`}>
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand-ink">
            <Icon name="book" className="h-5 w-5" />
          </span>
          <div>
            <h2 id="journal-title" className="text-xl font-bold text-ink sm:text-2xl">
              Trip Journal
            </h2>
            <p className="text-sm text-ink-muted">Notes and memories from each day on the trail.</p>
          </div>
        </div>

        {!formOpen && (
          <button type="button" onClick={() => openForm()} className={`${btnPrimary} shrink-0`}>
            <Icon name="plus" className="h-4 w-4" />
            New entry
          </button>
        )}
      </div>

      {successMessage && (
        <Alert tone="success" className="mt-5">
          {successMessage}
        </Alert>
      )}

      {/* Add / edit form */}
      {formOpen && (
        <form
          ref={formRef}
          onSubmit={handleSubmit}
          noValidate
          aria-label={isEditing ? "Edit journal entry" : "New journal entry"}
          className="mt-6 scroll-mt-24 rounded-2xl border border-line bg-surface-muted/50 p-4 sm:p-6"
        >
          <h3 className="text-lg font-bold text-ink">
            {isEditing ? "Edit entry" : "New entry"}
          </h3>

          {formError && <Alert className="mt-4">{formError}</Alert>}

          <div className="mt-4 grid gap-5 sm:grid-cols-3">
            <div>
              <label htmlFor="journal-date" className={labelClass}>
                Date
              </label>
              <input
                id="journal-date"
                name="entryDate"
                type="date"
                min={startKey}
                max={endKey}
                value={form.entryDate}
                onChange={handleChange}
                aria-invalid={Boolean(fieldErrors.entryDate)}
                aria-describedby={
                  fieldErrors.entryDate
                    ? "journal-date-error"
                    : keepsOutsideDate ? "journal-date-hint" : undefined
                }
                className={fieldClass(fieldErrors.entryDate)}
              />
              <FieldError id="journal-date-error" message={fieldErrors.entryDate} />
              {!fieldErrors.entryDate && keepsOutsideDate && (
                <p id="journal-date-hint" className="mt-1.5 text-xs leading-5 text-amber-800 dark:text-amber-300">
                  This date is outside the trip ({tripRangeLabel}). You can keep it, or move the entry to a trip day.
                </p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="journal-title-input" className={labelClass}>
                Title
              </label>
              <input
                ref={titleInputRef}
                id="journal-title-input"
                name="title"
                value={form.title}
                onChange={handleChange}
                maxLength={100}
                aria-invalid={Boolean(fieldErrors.title)}
                aria-describedby={fieldErrors.title ? "journal-title-error" : undefined}
                className={fieldClass(fieldErrors.title)}
                placeholder="e.g. Sunrise at the ridge"
              />
              <FieldError id="journal-title-error" message={fieldErrors.title} />
            </div>
          </div>

          <fieldset className="mt-5">
            <legend className={labelClass}>
              Mood <span className="font-normal text-ink-subtle">(optional)</span>
            </legend>
            <div role="group" aria-label="Mood" className="flex flex-wrap gap-2">
              {[{ value: "", label: "None" }, ...MOODS].map((option) => {
                const active = form.mood === option.value;

                return (
                  <button
                    key={option.value || "none"}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setForm((prev) => ({ ...prev, mood: option.value }))}
                    className={`rounded-full px-4 py-2 text-sm font-semibold ring-1 ring-inset transition ${
                      active
                        ? option.style || "bg-surface text-ink ring-ink/30"
                        : "bg-surface text-ink-muted ring-line hover:text-ink"
                    } ${active ? "shadow-sm" : ""}`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="mt-5">
            <label htmlFor="journal-notes" className={labelClass}>
              Notes
            </label>
            <textarea
              id="journal-notes"
              name="notes"
              rows={5}
              value={form.notes}
              onChange={handleChange}
              maxLength={NOTES_MAX}
              aria-invalid={Boolean(fieldErrors.notes)}
              aria-describedby={fieldErrors.notes ? "journal-notes-error" : undefined}
              className={`${fieldClass(fieldErrors.notes)} resize-y`}
              placeholder="What happened today? Trail conditions, views, how you felt..."
            />
            <div className="flex items-start justify-between gap-3">
              <FieldError id="journal-notes-error" message={fieldErrors.notes} />
              <p className="ml-auto mt-1.5 text-xs text-ink-subtle">
                {form.notes.length}/{NOTES_MAX}
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-col-reverse gap-3 border-t border-line pt-5 sm:flex-row sm:justify-end">
            <button type="button" onClick={closeForm} className={btnSecondary}>
              Cancel
            </button>
            <button type="submit" disabled={saving} className={btnPrimary}>
              {saving && (
                <span
                  className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
                  aria-hidden="true"
                />
              )}
              {saving
                ? "Saving..."
                : isEditing ? "Save changes" : "Add entry"}
            </button>
          </div>
        </form>
      )}

      {listError && <Alert className="mt-5">{listError}</Alert>}

      {!loading && !loadError && outsideCount > 0 && (
        <div
          role="note"
          className="mt-5 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-900 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-200"
        >
          <Icon name="calendar" className="mt-px h-5 w-5 shrink-0" />
          <p>
            {outsideCount === 1 ? "1 entry is" : `${outsideCount} entries are`} outside the current
            trip dates ({tripRangeLabel}). {outsideCount === 1 ? "It is" : "They are"} kept as they
            are; edit an entry if you want to move it to a trip day.
          </p>
        </div>
      )}

      {/* Entries */}
      <div className="mt-6">
        {loading ? (
          <div role="status" aria-label="Loading journal entries" className="flex items-center justify-center gap-3 py-8 text-ink-muted">
            <Spinner className="h-6 w-6" />
            Loading journal...
          </div>
        ) : loadError ? (
          <ErrorState
            title="Unable to load the journal"
            message={loadError}
            action={
              <button type="button" onClick={() => setReloadKey((key) => key + 1)} className={btnSecondary}>
                Try again
              </button>
            }
          />
        ) : entries.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line bg-surface-muted/60 px-4 py-10 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-surface text-brand-ink shadow-sm">
              <Icon name="book" className="h-6 w-6" />
            </span>
            <p className="mt-3 font-semibold text-ink">No journal entries yet</p>
            <p className="mt-1 text-sm text-ink-muted">
              Write about each day of the trip — the trail, the views and how it felt.
            </p>
          </div>
        ) : (
          <ol className="relative space-y-5 border-l-2 border-line pl-6 sm:pl-8">
            {entries.map((entry) => {
              const isDeleting = deletingId === entry.id;
              const day = dayNumber(entry.entryDate, startKey);
              const outside = isOutsideTrip(toDayKey(entry.entryDate), startKey, endKey);

              return (
                <li key={entry.id ?? entry._id} className="relative">
                  {/* Timeline dot */}
                  <span
                    className={`absolute -left-[33px] top-5 h-4 w-4 rounded-full border-4 border-surface sm:-left-[41px] ${
                      outside ? "bg-amber-500 dark:bg-amber-400" : "bg-brand dark:bg-brand-ink"
                    }`}
                    aria-hidden="true"
                  />

                  <article
                    className={`rounded-2xl border bg-surface p-4 transition sm:p-5 ${
                      editingId === entry.id
                        ? "border-brand/50 ring-2 ring-brand/30 dark:border-brand-ink/50 dark:ring-brand-ink/30"
                        : "border-line"
                    }`}
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        {outside ? (
                          <p className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                            <span className="rounded-full bg-amber-50 px-2 py-0.5 normal-case tracking-normal ring-1 ring-inset ring-amber-600/20 dark:bg-amber-400/10 dark:ring-amber-400/25">
                              Outside trip dates
                            </span>
                            {formatDate(entry.entryDate, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}
                          </p>
                        ) : (
                          <p className="text-xs font-semibold uppercase tracking-wider text-olive">
                            Day {day} · {formatDate(entry.entryDate, { weekday: "short", day: "numeric", month: "short" })}
                          </p>
                        )}
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          <h3 className="break-words text-lg font-bold text-ink">{entry.title}</h3>
                          <MoodBadge mood={entry.mood} />
                        </div>
                      </div>

                      <div className="flex shrink-0 gap-2">
                        <button
                          type="button"
                          onClick={() => handleEdit(entry)}
                          disabled={isDeleting}
                          aria-label={`Edit entry ${entry.title}`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-sm font-semibold text-ink transition hover:bg-surface-muted disabled:opacity-60"
                        >
                          <Icon name="pencil" className="h-4 w-4" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(entry)}
                          disabled={isDeleting}
                          aria-label={`Delete entry ${entry.title}`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-sm font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-60 dark:border-red-400/30 dark:text-red-300 dark:hover:bg-red-400/10"
                        >
                          <Icon name="trash" className="h-4 w-4" />
                          {isDeleting ? "Deleting..." : "Delete"}
                        </button>
                      </div>
                    </div>

                    <p className="mt-3 whitespace-pre-wrap break-words leading-7 text-ink-muted">
                      {entry.notes}
                    </p>
                  </article>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </section>
  );
}
