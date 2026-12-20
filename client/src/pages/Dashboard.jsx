import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { useAuth } from "../context/useAuth";
import { getMyTrips } from "../api/tripApi";

import AppShell from "../components/AppShell";
import Icon from "../components/Icon";
import PhotoHero from "../components/PhotoHero";
import { DifficultyBadge, StatusBadge } from "../components/ui/Badges";
import SectionHeading from "../components/ui/SectionHeading";
import { Alert } from "../components/ui/States";
import {
  btnOnHero,
  btnPrimary,
  cardClass,
  eyebrowClass,
  linkClass,
} from "../components/ui/styles";
import {
  formatDate,
  getTripDays,
  getTripStatus,
  getTripTimingLabel,
} from "../utils/formatDate";
import { getTripCover, HERO_IMAGES } from "../utils/tripImages";

// Packed / total counts for a list of checklist items
const countPacked = (items = []) => ({
  packed: items.filter((item) => item.isPacked).length,
  total: items.length,
});

function ProgressBar({ value, label }) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
      className="h-2 w-full overflow-hidden rounded-full bg-surface-muted"
    >
      <div
        className="h-full rounded-full bg-brand transition-all duration-500 dark:bg-brand-ink"
        style={{ width: `${value}%` }}
      />
    </div>
  );
}

function StatCardSkeleton() {
  return (
    <div className={`${cardClass} flex items-center gap-3 p-3 sm:gap-4 sm:p-5`} aria-hidden="true">
      <div className="h-10 w-10 shrink-0 animate-pulse rounded-xl bg-surface-muted sm:h-11 sm:w-11" />
      <div className="min-w-0 flex-1">
        <div className="h-7 w-14 animate-pulse rounded bg-surface-muted sm:h-8" />
        <div className="mt-2 h-3 w-20 animate-pulse rounded bg-surface-muted" />
      </div>
    </div>
  );
}

// Right side of the welcome banner: the next real trip, or a prompt
function NextTripCard({ trip, loading, sharedWithMe }) {
  if (loading) {
    return (
      <div className="overflow-hidden rounded-3xl border border-line bg-surface shadow-lift" aria-hidden="true">
        <div className="h-24 animate-pulse bg-surface-muted" />
        <div className="p-5 sm:p-6">
          <div className="h-5 w-3/4 animate-pulse rounded bg-surface-muted" />
          <div className="mt-3 h-4 w-1/2 animate-pulse rounded bg-surface-muted" />
          <div className="mt-4 h-4 w-2/3 animate-pulse rounded bg-surface-muted" />
          <div className="mt-6 h-2 w-full animate-pulse rounded-full bg-surface-muted" />
          <div className="mt-5 h-5 w-24 animate-pulse rounded bg-surface-muted" />
        </div>
      </div>
    );
  }

  if (!trip) {
    return (
      <div className={`${cardClass} p-5 shadow-lift sm:p-6`}>
        <p className={eyebrowClass}>Next adventure</p>
        <p className="mt-3 font-display text-xl font-bold text-ink">No upcoming trips yet</p>
        <p className="mt-2 text-sm leading-6 text-ink-muted">
          Plan your next hike and it will show up here with its packing progress.
        </p>
        <Link to="/trips/create" className={`${linkClass} mt-4`}>
          Plan a trip
          <Icon name="arrow-right" className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  const { packed, total } = countPacked(
    sharedWithMe ? [] : trip.packingChecklist
  );
  const progress = total === 0 ? 0 : Math.round((packed / total) * 100);

  return (
    <div className={`${cardClass} overflow-hidden shadow-lift`}>
      <div className="relative isolate flex h-24 items-start justify-between gap-2 p-4">
        <img
          src={getTripCover(trip._id)}
          alt=""
          decoding="async"
          className="absolute inset-0 -z-10 h-full w-full object-cover"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/50 to-black/0" aria-hidden="true" />
        <span className="rounded-full bg-black/40 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-sm">
          Next adventure
        </span>
        <DifficultyBadge difficulty={trip.difficulty} solid />
      </div>

      <div className="p-5 sm:p-6">
        <p className="line-clamp-2 break-words font-display text-xl font-bold text-ink">
          {trip.title}
        </p>

        <p className="mt-1.5 flex items-center gap-1.5 text-sm text-ink-muted">
          <Icon name="map-pin" className="h-4 w-4 shrink-0" />
          <span className="truncate">{trip.destination}</span>
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
          <span className="inline-flex items-center gap-1.5 text-ink-muted">
            <Icon name="calendar" className="h-4 w-4" />
            {formatDate(trip.startDate, { day: "numeric", month: "short" })} –{" "}
            {formatDate(trip.endDate)}
          </span>
          <span className="font-semibold text-brand-ink">
            {getTripTimingLabel(trip.startDate, trip.endDate)}
          </span>
        </div>

        {!sharedWithMe && (
          <div className="mt-5">
            <div className="mb-2 flex justify-between text-xs font-medium text-ink-muted">
              <span>Packing</span>
              <span>
                {total === 0 ? "No items yet" : `${packed} of ${total} packed`}
              </span>
            </div>
            <ProgressBar value={progress} label="Packing progress for next trip" />
          </div>
        )}

        <Link to={`/trips/${trip._id}`} className={`${linkClass} mt-5`}>
          Open trip
          <Icon name="arrow-right" className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}

// Compact photo card for the "Upcoming trips" row
function UpcomingTripCard({ trip, sharedWithMe }) {
  const { packed, total } = countPacked(
    sharedWithMe ? [] : trip.packingChecklist
  );
  const days = getTripDays(trip.startDate, trip.endDate);

  return (
    <Link
      to={`/trips/${trip._id}`}
      className={`${cardClass} group flex h-full flex-col overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:border-brand/30 hover:shadow-lift`}
    >
      <div className="relative isolate flex h-40 items-start justify-between gap-2 p-3 sm:h-44 sm:p-4">
        <img
          src={getTripCover(trip._id)}
          alt=""
          loading="lazy"
          decoding="async"
          className="absolute inset-0 -z-10 h-full w-full object-cover transition duration-700 group-hover:scale-105"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/45 to-transparent" aria-hidden="true" />
        <StatusBadge status={getTripStatus(trip.startDate, trip.endDate)} solid />
        <DifficultyBadge difficulty={trip.difficulty} solid />
      </div>
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <h3 className="line-clamp-1 break-words text-lg font-bold text-ink">{trip.title}</h3>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-muted">
          <Icon name="map-pin" className="h-4 w-4 shrink-0" />
          <span className="truncate">{trip.destination}</span>
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-xs font-medium text-ink-muted">
          <span className="inline-flex items-center gap-1.5">
            <Icon name="calendar" className="h-3.5 w-3.5" />
            {formatDate(trip.startDate, { day: "numeric", month: "short" })} · {days}{" "}
            {days === 1 ? "day" : "days"}
          </span>
          {!sharedWithMe && (
            <span className="inline-flex items-center gap-1.5">
              <Icon name="backpack" className="h-3.5 w-3.5" />
              {total === 0 ? "No items" : `${packed}/${total}`}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}

function UpcomingTripSkeleton() {
  return (
    <div className={`${cardClass} overflow-hidden`} aria-hidden="true">
      <div className="h-40 animate-pulse bg-surface-muted sm:h-44" />
      <div className="space-y-3 p-4 sm:p-5">
        <div className="h-5 w-3/4 animate-pulse rounded bg-surface-muted" />
        <div className="h-4 w-1/2 animate-pulse rounded bg-surface-muted" />
        <div className="mt-4 border-t border-line pt-3">
          <div className="h-4 w-2/3 animate-pulse rounded bg-surface-muted" />
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const isOwnedTrip = (trip) =>
    Boolean(
      user?.id &&
        trip?.createdBy &&
        String(trip.createdBy) === String(user.id)
    );

  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    // Ignore responses from an outdated request (e.g. StrictMode re-run)
    let ignore = false;

    const fetchTrips = async () => {
      try {
        const data = await getMyTrips();
        if (ignore) return;
        setTrips(data.trips || []);
      } catch (err) {
        if (ignore) return;
        setError(
          err.response?.data?.message || "Failed to load your trips"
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

  // All numbers below come from the user's real trips
  const activeTrips = trips
    .filter((trip) => getTripStatus(trip.startDate, trip.endDate) !== "completed")
    .sort((a, b) => new Date(a.startDate) - new Date(b.startDate));

  const nextTrip = activeTrips[0];
  const nextTripIsShared = Boolean(nextTrip && !isOwnedTrip(nextTrip));
  const completedCount = trips.length - activeTrips.length;
  const allItems = countPacked(
    trips
      .filter(isOwnedTrip)
      .flatMap((trip) => trip.packingChecklist || [])
  );
  const firstName = user?.name?.trim().split(" ")[0] || "Hiker";

  const stats = [
    { label: "Total trips", value: trips.length, icon: "map" },
    { label: "Upcoming & ongoing", value: activeTrips.length, icon: "compass" },
    { label: "Completed", value: completedCount, icon: "check-circle" },
    {
      label: "Items packed",
      value: allItems.total === 0 ? "0" : `${allItems.packed}/${allItems.total}`,
      icon: "backpack",
    },
  ];

  const nextTripPath = nextTrip ? `/trips/${nextTrip._id}` : "/trips";

  const quickActions = [
    {
      title: "My Trips",
      description: "See every planned hike, its dates and difficulty.",
      to: "/trips",
      icon: "map",
    },
    {
      title: "Create Trip",
      description: "Pick a destination, set dates and choose difficulty.",
      to: "/trips/create",
      icon: "plus",
    },
    {
      title: "Packing Checklist",
      description: nextTrip
        ? nextTripIsShared
          ? `View the shared trip details for “${nextTrip.title}”.`
          : `Tick off the gear list for “${nextTrip.title}”.`
        : "Open any trip to build its packing list.",
      to: nextTripPath,
      icon: nextTripIsShared ? "map" : "backpack",
    },
  ];

  return (
    <AppShell>
      {/* Welcome banner */}
      <PhotoHero image={HERO_IMAGES.dashboard} rounded priority>
        <div className="grid min-w-0 gap-7 px-5 py-7 sm:gap-8 sm:px-8 sm:py-10 lg:grid-cols-5 lg:items-center lg:gap-10 lg:px-10 lg:py-12">
          <div className="min-w-0 lg:col-span-3">
            <p className="inline-flex max-w-full flex-wrap items-center gap-2 rounded-full border border-white/15 bg-black/20 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.16em] text-white/90 backdrop-blur-sm">
              <Icon name="compass" className="h-4 w-4 text-[#C9DB8F]" />
              Your adventure space
            </p>
            <h1 className="mt-4 text-3xl font-extrabold leading-tight text-white sm:text-4xl lg:text-5xl">
              Welcome back, {firstName}
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-7 text-white/90 sm:text-base">
              Organize your hiking trips, prepare your gear and keep weather
              notes ready for the journey ahead.
            </p>
            <Link to="/trips/create" className={`${btnOnHero} group mt-7 rounded-full px-6 shadow-lift transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lift active:translate-y-0`}>
              <Icon name="plus" className="h-4 w-4" />
              Plan a new trip
              <Icon name="arrow-right" className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
          </div>

          <div className="min-w-0 lg:col-span-2">
            <NextTripCard
              trip={nextTrip}
              loading={loading}
              sharedWithMe={nextTripIsShared}
            />
          </div>
        </div>
      </PhotoHero>

      {error && <Alert className="mt-6">{error}</Alert>}

      {/* Real trip summary */}
      {loading && !error && (
        <section
          aria-label="Loading trip summary"
          aria-busy="true"
          className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4"
        >
          {[0, 1, 2, 3].map((item) => <StatCardSkeleton key={item} />)}
        </section>
      )}
      {!loading && !error && (
        <section aria-label="Trip summary" className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {stats.map((stat) => (
            <div key={stat.label} className={`${cardClass} group flex items-center gap-3 p-3 transition-all duration-300 hover:-translate-y-1 hover:border-brand/30 hover:shadow-lift sm:gap-4 sm:p-5`}>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-ink transition-transform duration-300 group-hover:scale-105 sm:h-11 sm:w-11">
                <Icon name={stat.icon} className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="font-display text-2xl font-bold leading-none text-ink sm:text-3xl">{stat.value}</p>
                <p className="mt-1.5 text-xs font-medium leading-4 text-ink-muted sm:text-sm">{stat.label}</p>
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Upcoming trips */}
      {loading && !error && (
        <section className="mt-12" aria-label="Loading upcoming trips" aria-busy="true">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <SectionHeading accent="On the horizon" title="Upcoming trips" />
            <div className="h-5 w-28 animate-pulse rounded bg-surface-muted" aria-hidden="true" />
          </div>
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((item) => <UpcomingTripSkeleton key={item} />)}
          </div>
        </section>
      )}
      {!loading && !error && activeTrips.length > 0 && (
        <section className="mt-12">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <SectionHeading accent="On the horizon" title="Upcoming trips" />
            <Link to="/trips" className={linkClass}>
              View all trips
              <Icon name="arrow-right" className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {activeTrips.slice(0, 3).map((trip) => (
              <UpcomingTripCard
                key={trip._id}
                trip={trip}
                sharedWithMe={!isOwnedTrip(trip)}
              />
            ))}
          </div>
        </section>
      )}

      {/* Quick actions */}
      <section className="mt-12">
        <SectionHeading accent="Your tools" title="Manage your adventures" />

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
          {quickActions.map((action) => (
            <Link
              key={action.title}
              to={action.to}
              className={`${cardClass} group flex h-full items-start gap-4 p-5 transition-all duration-300 hover:-translate-y-1 hover:border-brand/30 hover:shadow-lift sm:p-6`}
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand text-white shadow-sm transition-transform duration-300 group-hover:scale-105">
                <Icon name={action.icon} className="h-6 w-6" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-2">
                  <span className="font-display text-lg font-bold text-ink">{action.title}</span>
                  <Icon
                    name="arrow-right"
                    className="h-4 w-4 shrink-0 text-brand-ink transition group-hover:translate-x-1"
                  />
                </span>
                <span className="mt-1.5 block break-words text-sm leading-6 text-ink-muted">
                  {action.description}
                </span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Weather + safety */}
      <section className="mt-6 grid gap-4 sm:gap-5 lg:grid-cols-5">
        <div className={`${cardClass} p-5 sm:p-6 lg:col-span-3`}>
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand-ink">
              <Icon name="cloud" className="h-5 w-5" />
            </span>
            <h3 className="text-lg font-bold text-ink">Weather notes</h3>
          </div>

          {loading ? (
            <div className="mt-4 h-12 animate-pulse rounded-xl bg-surface-muted" aria-hidden="true" />
          ) : nextTripIsShared ? (
            <p className="mt-4 text-sm leading-6 text-ink-muted">
              Weather notes are hidden for trips shared with you.
            </p>
          ) : nextTrip?.weatherNotes ? (
            <>
              <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                For {nextTrip.title}
              </p>
              <p className="mt-2 line-clamp-3 whitespace-pre-wrap break-words rounded-xl border-l-4 border-olive bg-surface-muted p-4 text-sm leading-6 text-ink-muted">
                {nextTrip.weatherNotes}
              </p>
              <Link to={nextTripPath} className={`${linkClass} mt-4`}>
                View or edit notes
                <Icon name="arrow-right" className="h-4 w-4" />
              </Link>
            </>
          ) : (
            <>
              <p className="mt-4 text-sm leading-6 text-ink-muted">
                {nextTrip
                  ? `No weather notes for “${nextTrip.title}” yet. Add the forecast and safety reminders before you go.`
                  : "Weather notes for your next trip will appear here."}
              </p>
              <Link to={nextTrip ? nextTripPath : "/trips/create"} className={`${btnPrimary} mt-5 py-2.5 text-sm`}>
                {nextTrip ? "Add weather notes" : "Plan a trip"}
              </Link>
            </>
          )}
        </div>

        <div className="space-y-4 lg:col-span-2">
          <Link
            to="/emergency-contacts"
            className="group flex gap-4 rounded-2xl border border-line bg-surface p-5 transition hover:border-brand/30 hover:shadow-card sm:p-6"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand text-white">
              <Icon name="phone" className="h-5 w-5" />
            </span>
            <span className="min-w-0">
              <span className="block font-semibold text-ink">Emergency contacts</span>
              <span className="mt-1 block text-sm leading-6 text-ink-muted">
                Keep the people to call if something goes wrong on the trail.
              </span>
              <span className={`${linkClass} mt-2`}>
                Manage contacts
                <Icon name="arrow-right" className="h-4 w-4 transition group-hover:translate-x-1" />
              </span>
            </span>
          </Link>

          <div className="flex gap-4 rounded-2xl border border-line bg-surface p-5 sm:p-6">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-ink">
              <Icon name="shield" className="h-5 w-5" />
            </span>
            <div>
              <h3 className="font-semibold text-ink">Adventure responsibly</h3>
              <p className="mt-1 text-sm leading-6 text-ink-muted">
                Share your plan with someone you trust, check the forecast on the
                day and turn back if conditions change.
              </p>
            </div>
          </div>
        </div>
      </section>
    </AppShell>
  );
}
