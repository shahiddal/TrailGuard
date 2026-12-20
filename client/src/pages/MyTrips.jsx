import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  getMyTrips,
  getPendingTripInvitations,
  respondToTripInvitation,
} from "../api/tripApi";
import { useAuth } from "../context/useAuth";

import AppShell from "../components/AppShell";
import Icon from "../components/Icon";
import PhotoHero from "../components/PhotoHero";
import { DifficultyBadge, StatusBadge } from "../components/ui/Badges";
import { Alert, EmptyState, ErrorState } from "../components/ui/States";
import { btnOnHero, btnPrimary, cardClass, eyebrowClass } from "../components/ui/styles";
import {
  formatDate,
  getTripDays,
  getTripStatus,
} from "../utils/formatDate";
import { getTripCover, HERO_IMAGES } from "../utils/tripImages";

const filters = [
  { value: "all", label: "All" },
  { value: "active", label: "Upcoming" },
  { value: "completed", label: "Completed" },
];

function TripCard({ trip, sharedWithMe }) {
  const status = getTripStatus(trip.startDate, trip.endDate);
  const days = getTripDays(trip.startDate, trip.endDate);
  const items = sharedWithMe ? [] : trip.packingChecklist || [];
  const packed = items.filter((item) => item.isPacked).length;
  const progress = items.length === 0 ? 0 : Math.round((packed / items.length) * 100);

  return (
    <article
      className={`${cardClass} group flex flex-col overflow-hidden transition duration-300 hover:-translate-y-1 hover:border-brand/30 hover:shadow-lift`}
    >
      <div className="relative isolate h-44 overflow-hidden sm:h-48">
        <img
          src={getTripCover(trip._id)}
          alt=""
          loading="lazy"
          decoding="async"
          className="absolute inset-0 -z-10 h-full w-full object-cover transition duration-700 group-hover:scale-105"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/40 via-transparent to-black/30" aria-hidden="true" />
        <div className="absolute inset-x-3 top-3 flex flex-wrap items-start justify-between gap-2">
          <StatusBadge status={status} solid />
          <div className="flex flex-wrap items-center gap-2">
            {sharedWithMe && (
              <span className="rounded-full bg-brand-soft px-2.5 py-1 text-xs font-semibold text-brand-ink">
                Shared with me
              </span>
            )}
            <DifficultyBadge difficulty={trip.difficulty} solid />
          </div>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <h2 className="line-clamp-2 break-words text-lg font-bold text-ink">
          <Link
            to={`/trips/${trip._id}`}
            className="rounded-md hover:text-brand-ink"
          >
            {trip.title}
          </Link>
        </h2>

        <p className="mt-2 flex items-center gap-1.5 text-sm text-ink-muted">
          <Icon name="map-pin" className="h-4 w-4 shrink-0" />
          <span className="truncate">{trip.destination}</span>
        </p>

        <dl className="mt-4 grid grid-cols-2 gap-3 rounded-2xl bg-surface-muted p-4 text-sm">
          <div className="min-w-0">
            <dt className="flex items-center gap-1.5 text-xs font-medium text-ink-subtle">
              <Icon name="calendar" className="h-3.5 w-3.5" />
              Dates
            </dt>
            <dd className="mt-1 font-semibold text-ink">
              {formatDate(trip.startDate, { day: "numeric", month: "short" })}
              <span className="font-normal text-ink-subtle"> – </span>
              {formatDate(trip.endDate, { day: "numeric", month: "short" })}
            </dd>
            <dd className="text-xs text-ink-subtle">
              {formatDate(trip.startDate, { year: "numeric" })}
            </dd>
          </div>

          <div>
            <dt className="flex items-center gap-1.5 text-xs font-medium text-ink-subtle">
              <Icon name="clock" className="h-3.5 w-3.5" />
              Duration
            </dt>
            <dd className="mt-1 font-semibold text-ink">
              {days} {days === 1 ? "day" : "days"}
            </dd>
          </div>
        </dl>

        {!sharedWithMe && (
          <div className="mt-4">
            <div className="mb-1.5 flex justify-between text-xs font-medium text-ink-muted">
              <span className="inline-flex items-center gap-1.5">
                <Icon name="backpack" className="h-3.5 w-3.5" />
                Packing
              </span>
              <span>
                {items.length === 0 ? "No items yet" : `${packed}/${items.length}`}
              </span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-surface-muted">
              <div
                className="h-full rounded-full bg-brand dark:bg-brand-ink"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        <Link
          to={`/trips/${trip._id}`}
          className={`${btnPrimary} mt-auto w-full py-2.5 text-sm`}
        >
          View trip details
          <Icon name="arrow-right" className="h-4 w-4 transition group-hover:translate-x-0.5" />
        </Link>
      </div>
    </article>
  );
}

function TripCardSkeleton() {
  return (
    <div className={`${cardClass} overflow-hidden`} aria-hidden="true">
      <div className="h-44 animate-pulse bg-surface-muted sm:h-48" />
      <div className="space-y-3 p-6">
        <div className="h-5 w-3/4 animate-pulse rounded bg-surface-muted" />
        <div className="h-4 w-1/2 animate-pulse rounded bg-surface-muted" />
        <div className="h-20 animate-pulse rounded-2xl bg-surface-muted" />
        <div className="h-10 animate-pulse rounded-xl bg-surface-muted" />
      </div>
    </div>
  );
}

function MyTrips() {
  const { user } = useAuth();
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [pendingInvitations, setPendingInvitations] = useState([]);
  const [invitationsLoading, setInvitationsLoading] = useState(true);
  const [invitationsError, setInvitationsError] = useState("");
  const [invitationSuccess, setInvitationSuccess] = useState("");
  const [respondingInvitationId, setRespondingInvitationId] = useState("");

  useEffect(() => {
    // Ignore responses from an outdated request (e.g. StrictMode re-run)
    let ignore = false;

    const fetchTrips = async () => {
      try {
        const data = await getMyTrips();
        if (ignore) return;
        setTrips(data.trips);
      } catch (err) {
        if (ignore) return;
        setError(
          err.response?.data?.message || "Failed to load trips"
        );
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    fetchTrips();

    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    let ignore = false;

    const fetchInvitations = async () => {
      try {
        const data = await getPendingTripInvitations();
        if (ignore) return;
        setPendingInvitations(data.invitations || []);
      } catch (err) {
        if (ignore) return;
        setInvitationsError(
          err.response?.data?.message || "Failed to load invitations"
        );
      } finally {
        if (!ignore) setInvitationsLoading(false);
      }
    };

    fetchInvitations();

    return () => {
      ignore = true;
    };
  }, []);

  const handleInvitationResponse = async (invitation, action) => {
    setRespondingInvitationId(invitation._id);
    setInvitationsError("");
    setInvitationSuccess("");

    try {
      const result = await respondToTripInvitation(invitation._id, action);
      setInvitationSuccess(
        result.message ||
          `Invitation ${action === "accept" ? "accepted" : "declined"}`
      );
      setPendingInvitations((previous) =>
        previous.filter((item) => item._id !== invitation._id)
      );

      try {
        const [tripData, invitationData] = await Promise.all([
          getMyTrips(),
          getPendingTripInvitations(),
        ]);
        setTrips(tripData.trips || []);
        setPendingInvitations(invitationData.invitations || []);
      } catch (refreshError) {
        setInvitationsError(
          refreshError.response?.data?.message ||
            "Invitation updated, but the lists could not be refreshed"
        );
      }
    } catch (err) {
      setInvitationsError(
        err.response?.data?.message || "Failed to respond to invitation"
      );
    } finally {
      setRespondingInvitationId("");
    }
  };

  const isCompleted = (trip) =>
    getTripStatus(trip.startDate, trip.endDate) === "completed";

  const counts = {
    all: trips.length,
    active: trips.filter((trip) => !isCompleted(trip)).length,
    completed: trips.filter(isCompleted).length,
  };

  const visibleTrips = trips.filter((trip) => {
    if (filter === "active") return !isCompleted(trip);
    if (filter === "completed") return isCompleted(trip);
    return true;
  });

  const createButton = (
    <Link to="/trips/create" className={`${btnOnHero} w-full py-3 sm:w-auto`}>
      <Icon name="plus" className="h-4 w-4" />
      Create trip
      <Icon name="arrow-right" className="h-4 w-4" />
    </Link>
  );

  return (
    <AppShell>
      <PhotoHero
        image={HERO_IMAGES.dashboard}
        priority
        rounded
        className="mb-8 px-5 py-7 sm:mb-10 sm:px-8 sm:py-9 lg:px-10 lg:py-10"
      >
        <div className="flex min-h-[230px] flex-col justify-between gap-7">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.16em] text-white/90 backdrop-blur-sm">
                <Icon name="compass" className="h-4 w-4" />
                Your adventures
              </p>
              <h1 className="mt-4 font-display text-4xl font-bold tracking-tight text-white sm:text-5xl">
                My Hiking Trips
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-6 text-white/80 sm:text-base sm:leading-7">
                Keep your hiking plans organized and get ready for your next outdoor adventure.
              </p>
            </div>
            <div className="shrink-0">{createButton}</div>
          </div>

          <div className="grid max-w-xl grid-cols-3 gap-2.5 sm:gap-3" role="group" aria-label="Trip overview">
            {[
              { label: "All trips", value: counts.all },
              { label: "Active", value: counts.active },
              { label: "Completed", value: counts.completed },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-white/15 bg-black/20 px-3 py-2.5 backdrop-blur-sm sm:px-4 sm:py-3"
              >
                <p className="font-display text-2xl font-bold leading-none text-white sm:text-3xl">
                  {stat.value}
                </p>
                <p className="mt-1.5 text-[11px] font-medium leading-tight text-white/75 sm:text-xs">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </PhotoHero>

      <section
        className={`${cardClass} mt-8 overflow-hidden`}
        aria-labelledby="pending-invitations-heading"
      >
        <div className="flex flex-col gap-4 border-b border-line bg-surface-muted/50 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand-ink">
              <Icon name="share" className="h-5 w-5" />
            </span>
            <div>
              <h2 id="pending-invitations-heading" className="text-xl font-bold text-ink">
                Pending invitations
              </h2>
              <p className="mt-1 text-sm text-ink-muted">
                Review trips shared with you.
              </p>
            </div>
          </div>
          <span className="inline-flex w-fit items-center gap-2 rounded-full bg-brand-soft px-3 py-1.5 text-sm font-semibold text-brand-ink">
            <span className="h-2 w-2 rounded-full bg-brand" aria-hidden="true" />
            {pendingInvitations.length}{" "}
            {pendingInvitations.length === 1 ? "invitation" : "invitations"}
          </span>
        </div>

        <div className="p-5 sm:p-6">
          {invitationSuccess && (
            <Alert tone="success" className="mb-4">
              {invitationSuccess}
            </Alert>
          )}
          {invitationsError && (
            <Alert className="mb-4">{invitationsError}</Alert>
          )}

          {invitationsLoading ? (
            <div
              className="h-16 animate-pulse rounded-2xl bg-surface-muted"
              role="status"
              aria-label="Loading invitations"
            />
          ) : pendingInvitations.length === 0 ? (
            <div className="flex items-center gap-3 rounded-2xl border border-dashed border-line bg-canvas/60 p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand-ink">
                <Icon name="check-circle" className="h-5 w-5" />
              </span>
              <div>
                <p className="font-semibold text-ink">You&apos;re all caught up</p>
                <p className="mt-0.5 text-sm text-ink-muted">
                  No pending invitations.
                </p>
              </div>
            </div>
          ) : (
            <ul className="space-y-3">
              {pendingInvitations.map((invitation) => (
                <li
                  key={invitation._id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-line bg-surface-muted/60 p-4 sm:flex-row sm:items-center sm:p-5"
                >
                  <div className="min-w-0">
                    <h3 className="break-words font-semibold text-ink">
                      {invitation.trip?.title || "Shared trip"}
                    </h3>
                    {invitation.trip?.destination && (
                      <p className="mt-1 text-sm text-ink-muted">
                        {invitation.trip.destination}
                      </p>
                    )}
                    <p className="mt-1 text-xs text-ink-subtle">
                      Invited by {invitation.owner?.name || "Trip owner"}
                      {invitation.owner?.email && ` · ${invitation.owner.email}`}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={() => handleInvitationResponse(invitation, "accept")}
                      disabled={Boolean(respondingInvitationId)}
                      className={`${btnPrimary} py-2 text-sm`}
                    >
                      {respondingInvitationId === invitation._id ? (
                        "Saving..."
                      ) : (
                        <>
                          <Icon name="check" className="h-4 w-4" />
                          Accept
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleInvitationResponse(invitation, "decline")}
                      disabled={Boolean(respondingInvitationId)}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-line px-4 py-2 text-sm font-semibold text-ink-muted transition hover:bg-surface disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <Icon name="x" className="h-4 w-4" />
                      Decline
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Loading */}
      {loading && (
        <div role="status" aria-label="Loading your trips" className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
          <TripCardSkeleton />
          <TripCardSkeleton />
          <TripCardSkeleton />
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div className="mt-8">
          <ErrorState title="Unable to load your trips" message={error} />
        </div>
      )}

      {/* No trips at all */}
      {!loading && !error && trips.length === 0 && (
        <div className="mt-8">
          <EmptyState
            icon="map"
            title="No trips planned yet"
            message="Your hiking adventures will appear here. Create your first trip and start planning!"
            action={
              <Link to="/trips/create" className={btnPrimary}>
                Create your first trip
                <Icon name="arrow-right" className="h-4 w-4" />
              </Link>
            }
          />
        </div>
      )}

      {/* Trips */}
      {!loading && !error && trips.length > 0 && (
        <>
          <div className="mt-10 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className={eyebrowClass}>Your trail log</p>
              <h2 className="mt-1 text-2xl font-bold text-ink sm:text-3xl">
                All your trips
              </h2>
              <p className="mt-1.5 text-sm text-ink-muted">
                Browse your plans and see how each adventure is coming along.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between lg:justify-end">
              <div
                role="group"
                aria-label="Filter trips"
                className="inline-flex w-full rounded-2xl border border-line bg-surface-muted/70 p-1 sm:w-auto"
              >
                {filters.map((option) => {
                  const active = filter === option.value;

                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setFilter(option.value)}
                      className={`flex-1 rounded-xl px-2.5 py-2.5 text-sm font-semibold transition sm:flex-none sm:px-4 ${
                        active
                          ? "bg-surface text-brand-ink shadow-sm"
                          : "text-ink-muted hover:text-ink"
                      }`}
                    >
                      {option.label}
                      <span className="ml-1.5 text-xs opacity-70">{counts[option.value]}</span>
                    </button>
                  );
                })}
              </div>

              <p className="text-sm text-ink-muted sm:whitespace-nowrap">
                {counts.all} {counts.all === 1 ? "trip" : "trips"} in total
              </p>
            </div>
          </div>

          {visibleTrips.length === 0 ? (
            <div className="mt-6">
              <EmptyState
                icon={filter === "completed" ? "check-circle" : "compass"}
                title={filter === "completed" ? "No completed trips yet" : "No upcoming trips"}
                message={
                  filter === "completed"
                    ? "Trips move here automatically once their end date has passed."
                    : "Every trip you have planned is already in the past. Time for a new one!"
                }
              />
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {visibleTrips.map((trip) => (
                <TripCard
                  key={trip._id}
                  trip={trip}
                  sharedWithMe={
                    Boolean(user?.id && trip.createdBy) &&
                    String(trip.createdBy) !== String(user.id)
                  }
                />
              ))}
            </div>
          )}
        </>
      )}
    </AppShell>
  );
}

export default MyTrips;
