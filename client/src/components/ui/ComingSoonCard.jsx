import Icon from "../Icon";

// Placeholder for features whose backend is not built yet.
// Shows no fake data — only what the feature will do.
export default function ComingSoonCard({ icon, title, description, compact = false }) {
  return (
    <div
      className={`flex gap-4 rounded-2xl border border-dashed border-line bg-surface-muted/60 ${
        compact ? "p-4" : "p-5 sm:p-6"
      }`}
    >
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-surface text-ink-subtle shadow-sm">
        <Icon name={icon} className="h-5 w-5" />
      </span>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-semibold text-ink">{title}</h3>
          <span className="rounded-full bg-surface px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-ink-subtle ring-1 ring-inset ring-line">
            Coming soon
          </span>
        </div>
        <p className="mt-1 text-sm leading-6 text-ink-muted">{description}</p>
      </div>
    </div>
  );
}
