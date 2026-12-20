// Local landscape photos (see public/images/CREDITS.md).
const TRIP_COVERS = [
  "/images/trip-valley.webp",
  "/images/trip-hills.webp",
  "/images/trip-peaks.webp",
  "/images/trip-mist.webp",
  "/images/trip-summit.webp",
  "/images/trip-stars.webp",
  "/images/trip-pines.webp",
];

// Same trip always gets the same cover photo (based on its id).
export const getTripCover = (tripId = "") => {
  let hash = 0;

  for (const char of String(tripId)) {
    hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  }

  return TRIP_COVERS[hash % TRIP_COVERS.length];
};

export const HERO_IMAGES = {
  home: "/images/hero-trail.webp",
  auth: "/images/hero-pines.webp",
  dashboard: "/images/hero-clouds.webp",
};
