// Trip dates are saved as UTC midnight ("2026-12-05T00:00:00.000Z").
// Formatting in UTC keeps the same calendar day in every timezone.
export const formatDate = (
  value,
  options = { day: "numeric", month: "short", year: "numeric" }
) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-IN", {
    ...options,
    timeZone: "UTC",
  });
};

// Number of days in a trip, counting both start and end day
export const getTripDays = (startDate, endDate) => {
  const start = new Date(startDate).getTime();
  const end = new Date(endDate).getTime();

  if (Number.isNaN(start) || Number.isNaN(end) || end < start) {
    return 0;
  }

  return Math.round((end - start) / (1000 * 60 * 60 * 24)) + 1;
};

// "YYYY-MM-DD" of a saved trip date (UTC calendar day)
const toDayKey = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
};

// "YYYY-MM-DD" of today in the user's own timezone
const todayKey = () => {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
};

// "upcoming" | "ongoing" | "completed", based on today's date
export const getTripStatus = (startDate, endDate) => {
  const start = toDayKey(startDate);
  const end = toDayKey(endDate);
  const today = todayKey();

  if (!start || !end || today < start) return "upcoming";
  if (today > end) return "completed";
  return "ongoing";
};

// Whole days from today until the trip starts (0 = today)
export const getDaysUntil = (startDate) => {
  const start = toDayKey(startDate);
  if (!start) return 0;

  return Math.round(
    (Date.parse(start) - Date.parse(todayKey())) / (1000 * 60 * 60 * 24)
  );
};

// Short human label like "Starts in 5 days" or "Happening now"
export const getTripTimingLabel = (startDate, endDate) => {
  const status = getTripStatus(startDate, endDate);

  if (status === "completed") return "Trip completed";
  if (status === "ongoing") return "Happening now";

  const days = getDaysUntil(startDate);
  if (days <= 0) return "Starts today";
  if (days === 1) return "Starts tomorrow";
  return `Starts in ${days} days`;
};
