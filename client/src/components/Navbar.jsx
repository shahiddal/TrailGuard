import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import Icon from "./Icon";
import Logo from "./Logo";
import ThemeToggle from "./ThemeToggle";

const navLinks = [
  { to: "/dashboard", label: "Dashboard" },
  { to: "/trips", label: "My Trips" },
  { to: "/trips/create", label: "New Trip" },
  { to: "/emergency-contacts", label: "Contacts" },
];

// "My Trips" stays active on trip detail and edit pages too
const isLinkActive = (to, pathname) => {
  if (to === "/trips") {
    return (
      pathname === "/trips" ||
      (pathname.startsWith("/trips/") && pathname !== "/trips/create")
    );
  }

  return pathname === to;
};

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);
  const initial = user?.name?.trim().charAt(0).toUpperCase() || "H";

  const handleLogout = () => {
    closeMenu();
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-10">
        <Logo to="/dashboard" onClick={closeMenu} />

        {/* Desktop links */}
        <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
          {navLinks.map((link) => {
            const active = isLinkActive(link.to, pathname);

            return (
              <Link
                key={link.to}
                to={link.to}
                aria-current={active ? "page" : undefined}
                className={`whitespace-nowrap rounded-full px-3 py-2 text-sm font-semibold transition xl:px-4 ${
                  active
                    ? "bg-brand-soft text-brand-ink"
                    : "text-ink-muted hover:bg-surface-muted hover:text-ink"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Desktop right side */}
        <div className="hidden items-center gap-3 lg:flex">
          <ThemeToggle />

          <div className="flex items-center gap-2.5 border-l border-line pl-3">
            <span
              className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-soft text-sm font-bold text-brand-ink"
              aria-hidden="true"
            >
              {initial}
            </span>
            <span className="hidden max-w-32 truncate text-sm font-semibold text-ink lg:block">
              {user?.name || "Hiker"}
            </span>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 rounded-full border border-line px-4 py-2 text-sm font-semibold text-ink-muted transition hover:border-brand/40 hover:text-ink"
          >
            <Icon name="log-out" className="h-4 w-4" />
            Logout
          </button>
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-line text-ink transition hover:bg-surface-muted lg:hidden"
        >
          <Icon name={menuOpen ? "x" : "menu"} className="h-5 w-5" />
        </button>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div
          id="mobile-menu"
          className="border-t border-line bg-surface px-4 pb-5 pt-4 shadow-lift lg:hidden"
        >
          <div className="flex items-center gap-3 rounded-2xl bg-surface-muted px-4 py-3">
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-soft font-bold text-brand-ink"
              aria-hidden="true"
            >
              {initial}
            </span>
            <div className="min-w-0">
              <p className="text-xs text-ink-subtle">Signed in as</p>
              <p className="truncate font-semibold text-ink">{user?.name || "Hiker"}</p>
            </div>
          </div>

          <nav aria-label="Main" className="mt-3 flex flex-col gap-1">
            {navLinks.map((link) => {
              const active = isLinkActive(link.to, pathname);

              return (
                <Link
                  key={link.to}
                  to={link.to}
                  onClick={closeMenu}
                  aria-current={active ? "page" : undefined}
                  className={`rounded-xl px-4 py-3 font-semibold transition ${
                    active
                      ? "bg-brand-soft text-brand-ink"
                      : "text-ink hover:bg-surface-muted"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <div className="mt-4 border-t border-line pt-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
              Theme
            </p>
            <ThemeToggle showLabels className="w-full" />
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-line px-4 py-3 font-semibold text-ink transition hover:bg-surface-muted"
          >
            <Icon name="log-out" className="h-4 w-4" />
            Logout
          </button>
        </div>
      )}
    </header>
  );
}
