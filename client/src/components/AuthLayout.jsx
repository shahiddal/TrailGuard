import { Link } from "react-router-dom";
import Icon from "./Icon";
import Logo from "./Logo";
import ThemeToggle from "./ThemeToggle";
import { HERO_IMAGES } from "../utils/tripImages";

const highlights = [
  { icon: "map", label: "Trip planning" },
  { icon: "backpack", label: "Packing lists" },
  { icon: "cloud", label: "Weather notes" },
];

// Split-screen layout shared by the Login and Register pages.
// The green brand panel shows only on large screens.
export default function AuthLayout({
  title,
  subtitle,
  sideTitle,
  sideText,
  children,
}) {
  return (
    <div className="grid min-h-screen bg-canvas lg:grid-cols-2">
      {/* Brand panel (desktop only) */}
      <aside className="relative isolate hidden overflow-hidden bg-hero p-12 lg:flex lg:flex-col lg:justify-between xl:p-16">
        <img
          src={HERO_IMAGES.auth}
          alt=""
          fetchPriority="high"
          decoding="async"
          className="absolute inset-0 -z-10 h-full w-full object-cover"
        />
        <div
          className="absolute inset-0 -z-10 bg-gradient-to-t from-black/85 via-black/45 to-black/30"
          aria-hidden="true"
        />

        <div className="relative">
          <Logo inverse />
        </div>

        <div className="relative max-w-md">
          <p className="font-script text-2xl text-[#C9DB8F]">
            Explore · Plan · Stay safe
          </p>
          <h2 className="mt-3 text-4xl font-extrabold leading-tight text-white xl:text-5xl">
            {sideTitle}
          </h2>
          <p className="mt-5 leading-7 text-white/85">{sideText}</p>
        </div>

        <ul className="relative flex flex-wrap gap-3 text-sm text-white">
          {highlights.map((item) => (
            <li
              key={item.label}
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 backdrop-blur-sm"
            >
              <Icon name={item.icon} className="h-4 w-4 text-[#C9DB8F]" />
              {item.label}
            </li>
          ))}
        </ul>
      </aside>

      {/* Form area */}
      <main className="flex flex-col px-4 py-6 sm:px-6">
        <div className="flex items-center justify-between gap-4">
          <div className="lg:invisible">
            <Logo />
          </div>
          <ThemeToggle />
        </div>

        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-md">
            <div className="overflow-hidden rounded-3xl border border-line bg-surface shadow-lift">
              {/* Photo banner (mobile / tablet; desktop has the side panel) */}
              <div className="relative isolate flex h-32 items-end px-6 pb-4 lg:hidden">
                <img
                  src={HERO_IMAGES.auth}
                  alt=""
                  decoding="async"
                  className="absolute inset-0 -z-10 h-full w-full object-cover"
                />
                <div
                  className="absolute inset-0 -z-10 bg-gradient-to-t from-black/75 to-black/10"
                  aria-hidden="true"
                />
                <p className="font-script text-2xl text-white">{sideTitle}</p>
              </div>

              <div className="p-6 sm:p-8">
                <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                  {title}
                </h1>
                <p className="mt-2 text-sm text-ink-muted sm:text-base">{subtitle}</p>

                {children}
              </div>
            </div>

            <p className="mt-6 text-center">
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 rounded-md text-sm font-medium text-ink-muted hover:text-ink"
              >
                <Icon name="arrow-left" className="h-4 w-4" />
                Back to home
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
