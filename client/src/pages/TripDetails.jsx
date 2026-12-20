import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import {
  getTripById,
  deleteTrip,
  inviteToTrip,
  getTripShares,
  revokeTripShare,
} from "../api/tripApi";
import { useAuth } from "../context/useAuth";

import {
  getPackingChecklist,
  addPackingItem,
  updatePackingItem,
  deletePackingItem,
} from "../api/packingChecklistApi";

import { updateWeatherNotes } from "../api/weatherNotesApi";

import AppShell from "../components/AppShell";
import Icon from "../components/Icon";
import TripJournal from "../components/TripJournal";
import { DifficultyBadge, StatusBadge } from "../components/ui/Badges";
import {
  Alert,
  ErrorState,
  LoadingState,
  Spinner,
} from "../components/ui/States";
import {
  btnOnHero,
  btnPrimary,
  btnSecondary,
  cardClass,
  inputClass,
  linkClass,
} from "../components/ui/styles";
import {
  formatDate,
  getTripDays,
  getTripStatus,
  getTripTimingLabel,
} from "../utils/formatDate";
import { getTripCover } from "../utils/tripImages";

function TripDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [trip, setTrip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [tripShares, setTripShares] = useState([]);
  const [sharesLoading, setSharesLoading] = useState(true);
  const [sharesError, setSharesError] = useState("");
  const [shareSuccess, setShareSuccess] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviting, setInviting] = useState(false);
  const [inviteError, setInviteError] = useState("");
  const [inviteSuccess, setInviteSuccess] = useState("");
  const [revokingShareId, setRevokingShareId] = useState("");

  // Packing Checklist States
  const [packingChecklist, setPackingChecklist] = useState([]);
  const [packingLoading, setPackingLoading] = useState(true);
  const [packingError, setPackingError] = useState("");
  const [newItem, setNewItem] = useState("");
  const [addingItem, setAddingItem] = useState(false);
  const [updatingItemId, setUpdatingItemId] = useState("");
  const [deletingItemId, setDeletingItemId] = useState("");

  // Weather Notes States
  const [weatherNotes, setWeatherNotes] = useState("");
  const [savingWeatherNotes, setSavingWeatherNotes] = useState(false);
  const [weatherNotesError, setWeatherNotesError] = useState("");
  const [weatherNotesSuccess, setWeatherNotesSuccess] = useState("");

  const isOwner = Boolean(
    trip &&
      String(trip._id) === String(id) &&
      user?.id &&
      String(trip.createdBy) === String(user.id)
  );

  // Fetch Trip Details
  useEffect(() => {
    // Ignore responses from an outdated request (e.g. StrictMode re-run)
    let ignore = false;

    const fetchTrip = async () => {
      setLoading(true);
      setError("");
      setTrip(null);

      try {
        const data = await getTripById(id);
        if (ignore) return;

        setTrip(data.trip);
        setWeatherNotes(data.trip.weatherNotes || "");
      } catch (err) {
        if (ignore) return;
        setError(
          err.response?.data?.message || "Failed to load trip"
        );
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    fetchTrip();

    return () => {
      ignore = true;
    };
  }, [id]);

  // Fetch shares only for the trip owner
  useEffect(() => {
    if (!isOwner) return;

    let ignore = false;

    const fetchShares = async () => {
      try {
        setSharesLoading(true);
        setSharesError("");

        const data = await getTripShares(id);
        if (ignore) return;
        setTripShares(data.shares || []);
      } catch (err) {
        if (ignore) return;
        setSharesError(
          err.response?.data?.message || "Failed to load trip invitations"
        );
      } finally {
        if (!ignore) setSharesLoading(false);
      }
    };

    fetchShares();

    return () => {
      ignore = true;
    };
  }, [id, isOwner]);

  // Fetch Packing Checklist
  useEffect(() => {
    if (!isOwner) return;

    // Ignore responses from an outdated request (e.g. StrictMode re-run)
    let ignore = false;

    const fetchChecklist = async () => {
      try {
        setPackingLoading(true);
        setPackingError("");

        const data = await getPackingChecklist(id);
        if (ignore) return;
        setPackingChecklist(data.packingChecklist || []);
      } catch (err) {
        if (ignore) return;
        setPackingError(
          err.response?.data?.message ||
            "Failed to load packing checklist"
        );
      } finally {
        if (!ignore) setPackingLoading(false);
      }
    };

    fetchChecklist();

    return () => {
      ignore = true;
    };
  }, [id, isOwner]);

  // Add Packing Item
  const handleAddItem = async (e) => {
    e.preventDefault();

    const item = newItem.trim();

    if (!item) {
      setPackingError("Please enter a packing item");
      return;
    }

    if (item.length > 100) {
      setPackingError("Item cannot exceed 100 characters");
      return;
    }

    try {
      setAddingItem(true);
      setPackingError("");

      const data = await addPackingItem(id, item);

      setPackingChecklist((prev) => [
        ...prev,
        data.packingItem,
      ]);

      setNewItem("");
    } catch (err) {
      setPackingError(
        err.response?.data?.message || "Failed to add item"
      );
    } finally {
      setAddingItem(false);
    }
  };

  // Toggle Packing Item
  const handleToggleItem = async (item) => {
    try {
      setUpdatingItemId(item._id);
      setPackingError("");

      const data = await updatePackingItem(
        id,
        item._id,
        !item.isPacked
      );

      setPackingChecklist((prev) =>
        prev.map((currentItem) =>
          currentItem._id === item._id
            ? data.packingItem
            : currentItem
        )
      );
    } catch (err) {
      setPackingError(
        err.response?.data?.message ||
          "Failed to update packing item"
      );
    } finally {
      setUpdatingItemId("");
    }
  };

  // Delete Packing Item
  const handleDeleteItem = async (itemId) => {
    try {
      setDeletingItemId(itemId);
      setPackingError("");

      await deletePackingItem(id, itemId);

      setPackingChecklist((prev) =>
        prev.filter((item) => item._id !== itemId)
      );
    } catch (err) {
      setPackingError(
        err.response?.data?.message ||
          "Failed to delete packing item"
      );
    } finally {
      setDeletingItemId("");
    }
  };

  // Save Weather Notes
  const handleSaveWeatherNotes = async (e) => {
    e.preventDefault();

    const notes = weatherNotes.trim();

    if (notes.length > 1000) {
      setWeatherNotesError(
        "Weather notes cannot exceed 1000 characters"
      );
      return;
    }

    try {
      setSavingWeatherNotes(true);
      setWeatherNotesError("");
      setWeatherNotesSuccess("");

      await updateWeatherNotes(id, notes);

      setTrip((prev) => ({
        ...prev,
        weatherNotes: notes,
      }));

      setWeatherNotes(notes);
      setWeatherNotesSuccess(
        "Weather notes saved successfully!"
      );
    } catch (err) {
      setWeatherNotesError(
        err.response?.data?.message ||
          "Failed to save weather notes"
      );
    } finally {
      setSavingWeatherNotes(false);
    }
  };

  // Delete Trip
  const handleDelete = async () => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this trip?"
    );

    if (!confirmed) return;

    try {
      setDeleting(true);
      await deleteTrip(id);
      navigate("/trips");
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to delete trip"
      );
      setDeleting(false);
    }
  };

  const handleInvite = async (e) => {
    e.preventDefault();

    const email = inviteEmail.trim();
    if (!email) {
      setInviteError("Enter the registered user's email address.");
      return;
    }

    try {
      setInviting(true);
      setInviteError("");
      setInviteSuccess("");
      setShareSuccess("");

      const data = await inviteToTrip(id, email);
      setInviteSuccess(data.message || "Invitation sent successfully.");
      setInviteEmail("");

      try {
        const sharesData = await getTripShares(id);
        setTripShares(sharesData.shares || []);
        setSharesError("");
      } catch (refreshError) {
        setSharesError(
          refreshError.response?.data?.message ||
            "Invitation sent, but the list could not be refreshed."
        );
      }
    } catch (err) {
      setInviteError(
        err.response?.data?.message || "Failed to send invitation."
      );
    } finally {
      setInviting(false);
    }
  };

  const handleRevokeShare = async (shareId) => {
    try {
      setRevokingShareId(shareId);
      setSharesError("");
      setShareSuccess("");

      const data = await revokeTripShare(id, shareId);
      setTripShares((previous) =>
        previous.filter((share) => share._id !== shareId)
      );
      setShareSuccess(data.message || "Invitation revoked successfully.");
    } catch (err) {
      setSharesError(
        err.response?.data?.message || "Failed to revoke invitation."
      );
    } finally {
      setRevokingShareId("");
    }
  };

  // Loading / error / not found states
  if (loading) {
    return (
      <AppShell>
        <LoadingState message="Loading trip details..." />
      </AppShell>
    );
  }

  if (!trip) {
    return (
      <AppShell>
        <ErrorState
          title="Unable to load this trip"
          message={error || "Trip not found."}
          action={
            <Link to="/trips" className={btnSecondary}>
              Back to My Trips
            </Link>
          }
        />
      </AppShell>
    );
  }

  const packedCount = packingChecklist.filter(
    (item) => item.isPacked
  ).length;

  const totalItems = packingChecklist.length;

  const progress =
    totalItems === 0
      ? 0
      : Math.round((packedCount / totalItems) * 100);

  const tripDays = getTripDays(trip.startDate, trip.endDate);
  const status = getTripStatus(trip.startDate, trip.endDate);

  const stats = [
    { label: "Start", value: formatDate(trip.startDate), icon: "calendar" },
    { label: "End", value: formatDate(trip.endDate), icon: "calendar" },
    {
      label: "Duration",
      value: `${tripDays} ${tripDays === 1 ? "day" : "days"}`,
      icon: "clock",
    },
    ...(isOwner
      ? [{ label: "Packed", value: `${packedCount} / ${totalItems}`, icon: "backpack" }]
      : []),
  ];

  return (
    <AppShell>
      <Link
        to="/trips"
        className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-2 text-sm font-semibold text-brand-ink transition hover:border-brand/30 hover:bg-surface-muted"
      >
        <Icon name="arrow-left" className="h-4 w-4" />
        Back to My Trips
      </Link>

      {/* Trip Hero */}
      <section className={`${cardClass} group mt-5 overflow-hidden shadow-lift`}>
        <div className="relative isolate flex min-h-[320px] flex-col justify-end overflow-hidden bg-hero px-5 pb-7 pt-24 sm:min-h-[380px] sm:px-8 sm:pb-9 lg:min-h-[420px] lg:px-10 lg:pb-10">
          <img
            src={getTripCover(trip._id)}
            alt=""
            fetchPriority="high"
            decoding="async"
            className="absolute inset-0 -z-10 h-full w-full object-cover transition duration-700 group-hover:scale-[1.03]"
          />
          <div
            className="absolute inset-0 -z-10 bg-gradient-to-t from-black/90 via-black/45 to-black/10"
            aria-hidden="true"
          />
          <div
            className="absolute inset-0 -z-10 bg-gradient-to-r from-black/45 via-black/10 to-transparent"
            aria-hidden="true"
          />

          <div className="relative flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={status} solid />
                <DifficultyBadge difficulty={trip.difficulty} solid />
                {!isOwner && (
                  <span className="inline-flex items-center rounded-full border border-white/20 bg-black/30 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-sm">
                    Shared with me · Read only
                  </span>
                )}
              </div>

              <h1 className="mt-5 break-words font-display text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
                {trip.title}
              </h1>

              <p className="mt-4 inline-flex max-w-full items-center gap-2 rounded-full border border-white/15 bg-black/25 px-3.5 py-2 text-sm font-medium text-white/90 backdrop-blur-sm sm:text-base">
                <Icon name="map-pin" className="h-4 w-4 shrink-0" />
                <span className="break-words">{trip.destination}</span>
              </p>

              <p className="mt-3 inline-flex items-center gap-2 font-script text-xl text-[#C9DB8F] sm:text-2xl">
                <Icon name="calendar" className="h-4 w-4" />
                {getTripTimingLabel(trip.startDate, trip.endDate)}
              </p>
            </div>

            {isOwner && (
              <div className="flex w-full shrink-0 flex-col gap-3 sm:w-auto sm:flex-row">
                <Link to={`/trips/${id}/edit`} className={`${btnOnHero} w-full sm:w-auto`}>
                  <Icon name="pencil" className="h-4 w-4" />
                  Edit Trip
                </Link>

                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={deleting}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/30 px-5 py-3 font-semibold text-white transition duration-200 hover:-translate-y-0.5 hover:border-red-300 hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                >
                  <Icon name="trash" className="h-4 w-4" />
                  {deleting ? "Deleting..." : "Delete Trip"}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Stats */}
        <dl className={`grid grid-cols-2 gap-3 bg-surface-muted/50 p-4 sm:gap-4 sm:p-5 ${isOwner ? "md:grid-cols-4" : "md:grid-cols-3"}`}>
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl border border-line bg-surface p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-card sm:px-5 sm:py-4"
            >
              <dt className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-ink">
                  <Icon name={stat.icon} className="h-4 w-4" />
                </span>
                <span>{stat.label}</span>
              </dt>
              <dd className="mt-3 break-words font-display text-base font-bold text-ink sm:text-lg">
                {stat.value}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {error && <Alert className="mt-6">{error}</Alert>}

      <div className={`mt-8 grid gap-6 ${isOwner ? "lg:grid-cols-5 lg:items-start" : "lg:grid-cols-1"}`}>
        {isOwner && (
        <section className={`${cardClass} p-5 shadow-card sm:p-8 lg:col-span-3`}>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand-ink">
                <Icon name="backpack" className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-ink">
                  Gear for the trail
                </p>
                <h2 className="mt-1 text-xl font-bold text-ink sm:text-2xl">
                  Packing Checklist
                </h2>
              </div>
            </div>

            <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1.5 text-sm font-semibold text-brand-ink">
              <Icon name="check-circle" className="h-4 w-4" />
              {packedCount} / {totalItems} packed
            </span>
          </div>

          {/* Progress */}
          <div className="mt-6 rounded-2xl bg-surface-muted/60 p-4 sm:p-5">
            <div className="mb-2.5 flex justify-between text-sm text-ink-muted">
              <span>Packing progress</span>
              <span className="font-semibold text-brand-ink">{progress}%</span>
            </div>

            <div
              role="progressbar"
              aria-label="Packing progress"
              aria-valuenow={progress}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-2.5 w-full overflow-hidden rounded-full bg-surface-muted"
            >
              <div
                className="h-full rounded-full bg-brand transition-all duration-500 dark:bg-brand-ink"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          {/* Add Item Form */}
          <form
            onSubmit={handleAddItem}
            className="mt-6 flex flex-col gap-3 sm:flex-row"
          >
            <label htmlFor="newItem" className="sr-only">
              New packing item
            </label>
            <input
              id="newItem"
              type="text"
              value={newItem}
              onChange={(e) => setNewItem(e.target.value)}
              maxLength={100}
              placeholder="e.g. Water Bottle"
              className={`${inputClass} min-w-0 flex-1`}
            />

            <button type="submit" disabled={addingItem} className={`${btnPrimary} w-full sm:w-auto`}>
              <Icon name="plus" className="h-4 w-4" />
              {addingItem ? "Adding..." : "Add Item"}
            </button>
          </form>

          {packingError && <Alert className="mt-4">{packingError}</Alert>}

          {/* Checklist Items */}
          <div className="mt-5">
            {packingLoading ? (
              <div className="flex items-center justify-center gap-3 py-8 text-ink-muted" role="status">
                <Spinner className="h-6 w-6" />
                Loading packing checklist...
              </div>
            ) : totalItems === 0 ? (
              <div className="rounded-2xl border border-dashed border-line bg-surface-muted px-4 py-10 text-center">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-surface text-brand-ink shadow-sm">
                  <Icon name="backpack" className="h-6 w-6" />
                </span>
                <p className="mt-3 font-semibold text-ink">No packing items yet</p>
                <p className="mt-1 text-sm text-ink-muted">
                  Add your first item above.
                </p>
              </div>
            ) : (
              <ul className="space-y-2.5">
                {packingChecklist.map((item) => (
                  <li
                    key={item._id}
                    className={`flex items-center justify-between gap-3 rounded-2xl border p-3 transition duration-200 hover:-translate-y-0.5 hover:shadow-sm sm:p-4 ${
                      item.isPacked
                        ? "border-brand/20 bg-brand-soft/60 dark:border-brand-ink/20"
                        : "border-line bg-surface hover:border-brand/30 dark:bg-surface-muted"
                    }`}
                  >
                    <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
                      <input
                        type="checkbox"
                        checked={item.isPacked}
                        disabled={updatingItemId === item._id}
                        onChange={() => handleToggleItem(item)}
                        className="h-5 w-5 shrink-0 cursor-pointer rounded accent-brand disabled:cursor-wait"
                      />

                      <span
                        className={
                          item.isPacked
                            ? "break-words text-ink-subtle line-through"
                            : "break-words text-ink"
                        }
                      >
                        {item.item}
                      </span>
                    </label>

                    <button
                      type="button"
                      onClick={() => handleDeleteItem(item._id)}
                      disabled={deletingItemId === item._id}
                      aria-label={`Delete ${item.item}`}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-red-700 transition hover:bg-red-50 disabled:opacity-60 dark:text-red-300 dark:hover:bg-red-400/10"
                    >
                      <Icon name="trash" className="h-4 w-4" />
                      <span className="hidden sm:inline">
                        {deletingItemId === item._id ? "Deleting..." : "Delete"}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
        )}

        {/* Right Column */}
        <div className={`space-y-6 ${isOwner ? "lg:col-span-2" : ""}`}>
          {/* About */}
          <section className={`${cardClass} p-5 shadow-card sm:p-8`}>
            <h2 className="flex items-center gap-3 text-xl font-bold text-ink">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand-ink">
                <Icon name="file-text" className="h-5 w-5" />
              </span>
              About this trip
            </h2>
            <p className="mt-4 whitespace-pre-wrap break-words leading-7 text-ink-muted">
              {trip.description || "No description added."}
            </p>
          </section>

          {isOwner && (
          <section className={`${cardClass} overflow-hidden shadow-card`}>
            <div className="border-b border-line bg-surface-muted/45 p-5 sm:p-6">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand-ink">
                  <Icon name="cloud" className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-ink">
                    Trail conditions
                  </p>
                  <h2 className="mt-1 text-xl font-bold text-ink">Weather Notes</h2>
                </div>
              </div>
              <p className="mt-3 text-sm leading-6 text-ink-muted">
                Add weather conditions and safety notes for your trip.
              </p>
            </div>

            <form onSubmit={handleSaveWeatherNotes} className="p-5 sm:p-6">
              <label htmlFor="weatherNotes" className="sr-only">
                Weather notes
              </label>
              <textarea
                id="weatherNotes"
                value={weatherNotes}
                onChange={(e) => {
                  setWeatherNotes(e.target.value);
                  setWeatherNotesError("");
                  setWeatherNotesSuccess("");
                }}
                maxLength={1000}
                rows={6}
                placeholder="Example: Temperature may be low at night. Carry a rain jacket and check the weather forecast before starting."
                className={`${inputClass} resize-y`}
              />

              <p className="mt-1.5 text-right text-xs text-ink-subtle">
                {weatherNotes.length}/1000
              </p>

              {weatherNotesError && (
                <Alert className="mt-3">{weatherNotesError}</Alert>
              )}

              {weatherNotesSuccess && (
                <Alert tone="success" className="mt-3">
                  {weatherNotesSuccess}
                </Alert>
              )}

              <button
                type="submit"
                disabled={savingWeatherNotes}
                className={`${btnPrimary} mt-4 w-full sm:w-auto`}
              >
                {savingWeatherNotes
                  ? "Saving..."
                  : "Save Weather Notes"}
              </button>
            </form>
          </section>
          )}
        </div>
      </div>

      {/* Trip journal */}
      {isOwner && (
        <div className="mt-8 rounded-3xl border border-brand/10 bg-brand-soft/20 p-2 sm:p-3 [&>section]:mt-0 [&>section]:shadow-lift">
          <TripJournal tripId={id} startDate={trip.startDate} endDate={trip.endDate} />
        </div>
      )}

      {isOwner && (
        <section className="mt-10">
          <div className="flex items-start gap-3">
            <span className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand-ink">
              <Icon name="share" className="h-5 w-5" />
            </span>
            <div>
              <p className="font-script text-xl text-olive sm:text-2xl">More for this trip</p>
              <h2 className="mt-1 text-2xl font-bold text-ink">Share and stay safe</h2>
              <p className="mt-1 text-sm leading-6 text-ink-muted">
                Bring your hiking group together and keep important contacts close.
              </p>
            </div>
          </div>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <section className={`${cardClass} p-5 shadow-card transition duration-300 hover:-translate-y-0.5 hover:shadow-lift sm:p-6`}>
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand-ink">
                  <Icon name="share" className="h-5 w-5" />
                </span>
                <h3 className="text-lg font-bold text-ink">Invite someone</h3>
              </div>
              <p className="mt-1 text-sm leading-6 text-ink-muted">
                Invite a registered TrailGuard user by email.
              </p>
              <form onSubmit={handleInvite} className="mt-4 flex flex-col gap-3">
                <label htmlFor="inviteEmail" className="text-sm font-medium text-ink">
                  Email address
                </label>
                <input
                  id="inviteEmail"
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => {
                    setInviteEmail(e.target.value);
                    setInviteError("");
                    setInviteSuccess("");
                  }}
                  autoComplete="email"
                  required
                  className={inputClass}
                  placeholder="hiker@example.com"
                />
                <button type="submit" disabled={inviting} className={`${btnPrimary} self-start`}>
                  {inviting ? "Sending..." : "Send invitation"}
                </button>
              </form>
              {inviteError && <Alert className="mt-3">{inviteError}</Alert>}
              {inviteSuccess && (
                <Alert tone="success" className="mt-3">{inviteSuccess}</Alert>
              )}
            </section>

            <section className={`${cardClass} p-5 shadow-card transition duration-300 hover:-translate-y-0.5 hover:shadow-lift sm:p-6`}>
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-ink">
                    <Icon name="share" className="h-5 w-5" />
                  </span>
                  <h3 className="text-lg font-bold text-ink">Trip invitations</h3>
                </div>
                <span className="rounded-full bg-surface-muted px-3 py-1 text-xs font-semibold text-ink-muted">
                  {tripShares.length}
                </span>
              </div>
              {shareSuccess && (
                <Alert tone="success" className="mt-3">{shareSuccess}</Alert>
              )}
              {sharesError && <Alert className="mt-3">{sharesError}</Alert>}

              {sharesLoading ? (
                <div className="mt-4 flex items-center gap-3 py-4 text-sm text-ink-muted" role="status">
                  <Spinner className="h-5 w-5" />
                  Loading invitations...
                </div>
              ) : tripShares.length === 0 ? (
                <div className="mt-4 rounded-2xl border border-dashed border-line bg-surface-muted/50 px-4 py-5">
                  <p className="font-semibold text-ink">No invitations yet</p>
                  <p className="mt-1 text-sm text-ink-muted">
                    Invite a registered hiker to share this trip.
                  </p>
                </div>
              ) : (
                <ul className="mt-4 space-y-3">
                  {tripShares.map((share) => {
                    const canRevoke = ["pending", "accepted"].includes(share.status);

                    return (
                      <li
                        key={share._id}
                        className="flex flex-col justify-between gap-3 rounded-2xl border border-line bg-surface-muted p-3 transition hover:border-brand/30 sm:flex-row sm:items-center sm:p-4"
                      >
                        <div className="min-w-0">
                          <p className="break-all text-sm font-semibold text-ink">
                            {share.invitedUser?.name || "TrailGuard user"}
                          </p>
                          {share.invitedUser?.email && (
                            <p className="break-all text-xs text-ink-muted">
                              {share.invitedUser.email}
                            </p>
                          )}
                          <p className="mt-1 text-xs capitalize text-ink-subtle">
                            {share.status} · Invited {formatDate(share.invitedAt)}
                          </p>
                        </div>
                        {canRevoke && (
                          <button
                            type="button"
                            onClick={() => handleRevokeShare(share._id)}
                            disabled={revokingShareId === share._id}
                            className="inline-flex shrink-0 items-center justify-center rounded-lg border border-line px-3 py-2 text-sm font-semibold text-ink-muted transition hover:bg-surface disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {revokingShareId === share._id ? "Revoking..." : "Revoke"}
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <Link
              to="/emergency-contacts"
              className={`${cardClass} group flex gap-4 p-5 transition duration-300 hover:-translate-y-0.5 hover:border-brand/30 hover:shadow-lift sm:p-6`}
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand-ink transition group-hover:bg-brand group-hover:text-white">
                <Icon name="phone" className="h-5 w-5" />
              </span>
              <span className="min-w-0">
                <span className="block font-semibold text-ink">Emergency contacts</span>
                <span className="mt-1 block text-sm leading-6 text-ink-muted">
                  Check who to call before you set off on this trip.
                </span>
                <span className={`${linkClass} mt-2`}>
                  Manage contacts
                  <Icon name="arrow-right" className="h-4 w-4 transition group-hover:translate-x-1" />
                </span>
              </span>
            </Link>
          </div>
        </section>
      )}
    </AppShell>
  );
}

export default TripDetails;
