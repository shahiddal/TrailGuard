// Shared Tailwind class strings so every page uses the same look.
// All colors are theme tokens (see tailwind.config.js), so they work in dark mode.

const btnBase =
  "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition disabled:cursor-not-allowed disabled:opacity-60";

export const btnPrimary = `${btnBase} bg-brand px-5 py-3 text-white shadow-sm hover:bg-brand-hover`;

export const btnSecondary = `${btnBase} border border-line bg-surface px-5 py-3 text-ink hover:bg-surface-muted`;

export const btnDanger = `${btnBase} border border-red-200 bg-surface px-5 py-3 text-red-700 hover:bg-red-50 dark:border-red-400/30 dark:text-red-300 dark:hover:bg-red-400/10`;

export const btnGhost = `${btnBase} px-3 py-2 text-sm text-brand-ink hover:bg-brand-soft`;

// White button for use on the dark green hero panels
export const btnOnHero = `${btnBase} bg-white px-5 py-3 text-brand hover:bg-brand-soft dark:text-[#1E5B3C]`;

export const inputClass =
  "block w-full rounded-xl border border-line bg-surface px-4 py-3 text-ink shadow-sm outline-none transition placeholder:text-ink-subtle focus:border-brand focus:ring-4 focus:ring-brand/15 disabled:opacity-60 dark:bg-surface-muted dark:focus:border-brand-ink dark:focus:ring-brand-ink/15";

export const labelClass = "mb-2 block text-sm font-semibold text-ink";

export const cardClass = "rounded-3xl border border-line bg-surface shadow-card";

export const eyebrowClass =
  "text-xs font-bold uppercase tracking-[0.18em] text-brand-ink";

export const linkClass =
  "inline-flex items-center gap-1.5 rounded-md text-sm font-semibold text-brand-ink hover:underline";
