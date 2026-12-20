import Icon from "../Icon";
import { cardClass } from "./styles";

export function Spinner({ className = "h-10 w-10" }) {
  return (
    <span
      className={`inline-block animate-spin rounded-full border-4 border-brand-soft border-t-brand ${className}`}
      aria-hidden="true"
    />
  );
}

export function LoadingState({ message = "Loading..." }) {
  return (
    <div
      role="status"
      className={`${cardClass} flex flex-col items-center justify-center px-6 py-14 text-center`}
    >
      <Spinner />
      <p className="mt-4 font-medium text-ink-muted">{message}</p>
    </div>
  );
}

// Used by route guards while the saved login is being checked
export function FullPageLoader({ message = "Loading TrailGuard..." }) {
  return (
    <div role="status" className="flex min-h-screen flex-col items-center justify-center gap-4 bg-canvas">
      <Spinner />
      <p className="font-medium text-ink-muted">{message}</p>
    </div>
  );
}

export function ErrorState({ title = "Something went wrong", message, action }) {
  return (
    <div
      role="alert"
      className="rounded-3xl border border-red-200 bg-red-50 p-6 dark:border-red-400/30 dark:bg-red-400/10 sm:p-8"
    >
      <div className="flex gap-4">
        <Icon name="alert-circle" className="mt-0.5 h-6 w-6 shrink-0 text-red-600 dark:text-red-300" />
        <div className="min-w-0">
          <p className="font-semibold text-red-800 dark:text-red-200">{title}</p>
          {message && (
            <p className="mt-1 break-words text-sm text-red-700 dark:text-red-300">{message}</p>
          )}
          {action && <div className="mt-4">{action}</div>}
        </div>
      </div>
    </div>
  );
}

export function EmptyState({ icon = "mountain", title, message, action }) {
  return (
    <div className="rounded-3xl border border-dashed border-line bg-surface px-6 py-14 text-center sm:px-12 sm:py-16">
      <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-soft text-brand-ink">
        <Icon name={icon} className="h-8 w-8" />
      </span>
      <h2 className="mt-6 text-xl font-bold text-ink sm:text-2xl">{title}</h2>
      {message && (
        <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-ink-muted sm:text-base">
          {message}
        </p>
      )}
      {action && <div className="mt-7">{action}</div>}
    </div>
  );
}

const alertTones = {
  error:
    "border-red-200 bg-red-50 text-red-800 dark:border-red-400/30 dark:bg-red-400/10 dark:text-red-200",
  success:
    "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-400/30 dark:bg-emerald-400/10 dark:text-emerald-200",
};

export function Alert({ tone = "error", children, className = "" }) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`flex items-start gap-3 rounded-xl border p-3.5 text-sm font-medium ${alertTones[tone]} ${className}`}
    >
      <Icon
        name={tone === "error" ? "alert-circle" : "check-circle"}
        className="mt-px h-5 w-5 shrink-0"
      />
      <span className="min-w-0 break-words">{children}</span>
    </div>
  );
}
