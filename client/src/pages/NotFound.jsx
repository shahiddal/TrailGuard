import { Link } from "react-router-dom";
import { useAuth } from "../context/useAuth";

import Icon from "../components/Icon";
import Logo from "../components/Logo";
import ThemeToggle from "../components/ThemeToggle";
import { btnPrimary } from "../components/ui/styles";

export default function NotFound() {
  const { user, loading } = useAuth();

  const homePath = user ? "/dashboard" : "/";
  const homeLabel = user ? "Go to Dashboard" : "Go to Home";

  return (
    <div className="flex min-h-screen flex-col bg-canvas px-4 py-6 sm:px-6">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4">
        <Logo to={user ? "/dashboard" : "/"} />
        <ThemeToggle />
      </div>

      <main className="flex flex-1 items-center justify-center py-10">
        <div className="w-full max-w-xl overflow-hidden rounded-3xl border border-line bg-surface text-center shadow-lift transition duration-300 hover:shadow-lift">
          <div className="relative isolate flex h-48 items-end justify-center overflow-hidden bg-hero px-6 pb-5 sm:h-56">
            <img
              src="/images/trip-mist.webp"
              alt="Misty green mountain valley"
              decoding="async"
              className="absolute inset-0 -z-10 h-full w-full object-cover transition duration-700 hover:scale-105"
            />
            <div
              className="absolute inset-0 -z-10 bg-gradient-to-t from-black/75 via-black/25 to-black/10"
              aria-hidden="true"
            />
            <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/25 px-4 py-2 text-sm font-semibold text-white backdrop-blur-sm">
              <Icon name="compass" className="h-4 w-4 text-[#C9DB8F]" />
              Trail navigation
            </p>
          </div>

          <div className="px-6 pb-10 pt-8 sm:px-12 sm:pb-12">
            <p className="font-display text-6xl font-bold tracking-tight text-brand-ink sm:text-7xl">
              4<span className="text-olive">0</span>4
            </p>

            <h1 className="mt-4 text-2xl font-bold text-ink sm:text-3xl">
              Looks like you're off the trail
            </h1>

            <p className="mx-auto mt-3 max-w-sm text-sm leading-7 text-ink-muted sm:text-base">
              The page you are looking for doesn't exist or has been moved.
            </p>

            {/* Wait for the auth check so the button points to the right place */}
            {loading ? (
              <div className="mx-auto mt-8 h-12" aria-hidden="true" />
            ) : (
              <Link to={homePath} className={`${btnPrimary} mt-8 rounded-full px-7 transition duration-200 hover:-translate-y-0.5`}>
                {homeLabel}
                <Icon name="arrow-right" className="h-4 w-4" />
              </Link>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
