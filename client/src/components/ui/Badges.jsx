const badgeBase =
  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset";

// `solid` badges sit on photos: opaque light chips that stay readable in both themes.
const solidBase = "shadow-sm backdrop-blur-sm ring-black/5";

const difficultyStyles = {
  Easy: "bg-emerald-50 text-emerald-800 ring-emerald-600/20 dark:bg-emerald-400/10 dark:text-emerald-300 dark:ring-emerald-400/25",
  Moderate:
    "bg-amber-50 text-amber-800 ring-amber-600/20 dark:bg-amber-400/10 dark:text-amber-300 dark:ring-amber-400/25",
  Difficult:
    "bg-rose-50 text-rose-800 ring-rose-600/20 dark:bg-rose-400/10 dark:text-rose-300 dark:ring-rose-400/25",
};

const solidDifficultyStyles = {
  Easy: "bg-emerald-50/95 text-emerald-800",
  Moderate: "bg-amber-50/95 text-amber-800",
  Difficult: "bg-rose-50/95 text-rose-800",
};

export function DifficultyBadge({ difficulty, solid = false }) {
  const style = solid
    ? `${solidBase} ${solidDifficultyStyles[difficulty] || "bg-white/95 text-slate-700"}`
    : difficultyStyles[difficulty] || "bg-surface-muted text-ink-muted ring-line";

  return (
    <span className={`${badgeBase} ${style}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {difficulty || "Not specified"}
    </span>
  );
}

const statusConfig = {
  upcoming: {
    label: "Upcoming",
    style: "bg-brand-soft text-brand-ink ring-brand/20 dark:ring-brand-ink/25",
    solid: "bg-white/95 text-[#1E5B3C]",
  },
  ongoing: {
    label: "In progress",
    style: "bg-sky-50 text-sky-800 ring-sky-600/20 dark:bg-sky-400/10 dark:text-sky-300 dark:ring-sky-400/25",
    solid: "bg-sky-50/95 text-sky-800",
  },
  completed: {
    label: "Completed",
    style: "bg-surface-muted text-ink-muted ring-line",
    solid: "bg-white/95 text-slate-700",
  },
};

export function StatusBadge({ status, solid = false }) {
  const config = statusConfig[status] || statusConfig.upcoming;
  const style = solid ? `${solidBase} ${config.solid}` : config.style;

  return <span className={`${badgeBase} ${style}`}>{config.label}</span>;
}
