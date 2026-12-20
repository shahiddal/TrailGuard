import { Link } from "react-router-dom";
import Icon from "./Icon";

// TrailGuard wordmark. `inverse` is for dark green backgrounds.
export default function Logo({ to = "/", inverse = false, onClick }) {
  return (
    <Link
      to={to}
      onClick={onClick}
      className="inline-flex items-center gap-2.5 rounded-xl"
      aria-label="TrailGuard home"
    >
      <span
        className={`flex h-10 w-10 items-center justify-center rounded-xl shadow-sm ${
          inverse ? "bg-white text-brand" : "bg-brand text-white"
        }`}
      >
        <Icon name="mountain" className="h-5 w-5" strokeWidth={2} />
      </span>
      <span
        className={`font-display text-xl font-bold tracking-tight sm:text-[1.4rem] ${
          inverse ? "text-white" : "text-ink"
        }`}
      >
        TrailGuard
      </span>
    </Link>
  );
}
