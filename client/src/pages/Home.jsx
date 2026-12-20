import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/useAuth";

import Footer from "../components/Footer";
import Icon from "../components/Icon";
import Logo from "../components/Logo";
import PhotoHero from "../components/PhotoHero";
import ThemeToggle from "../components/ThemeToggle";
import SectionHeading from "../components/ui/SectionHeading";
import {
  btnOnHero,
  btnPrimary,
  cardClass,
} from "../components/ui/styles";
import { HERO_IMAGES } from "../utils/tripImages";

const sectionLinks = [
  { href: "#activities", label: "Adventures" },
  { href: "#features", label: "Features" },
  { href: "#how-it-works", label: "How it works" },
];

// Illustrative activity types (not user data)
const activities = [
  {
    title: "Day Hikes",
    text: "Plan routes, timing and gear for a single-day trail.",
    image: "/images/activity-hiking.webp",
    alt: "Hiker with a yellow backpack walking through a green mountain valley",
  },
  {
    title: "Camping Trips",
    text: "Multi-day plans with a full packing checklist.",
    image: "/images/activity-camping.webp",
    alt: "Friends sitting around a campfire in a pine forest at dusk",
  },
  {
    title: "Climbing",
    text: "Note the conditions and safety reminders before you go.",
    image: "/images/activity-climbing.webp",
    alt: "Climber hanging from a rock overhang above green cliffs",
  },
  {
    title: "Forest Trails",
    text: "Easy, shaded walks for every fitness level.",
    image: "/images/activity-forest.webp",
    alt: "Sunlit path through a tall forest",
  },
];

// Live features are marked "Available"; planned ones are marked honestly.
const features = [
  {
    icon: "map",
    title: "Trip Planning",
    description: "Organize destinations, dates and difficulty for every hike in one place.",
    available: true,
  },
  {
    icon: "backpack",
    title: "Packing Checklist",
    description: "Build a gear list for each trip and tick items off as you pack.",
    available: true,
  },
  {
    icon: "cloud",
    title: "Weather Notes",
    description: "Keep forecasts and safety reminders right next to your trip plan.",
    available: true,
  },
  {
    icon: "share",
    title: "Trip Sharing",
    description: "Share your itinerary with friends and family before you set off.",
    available: true,
  },
  {
    icon: "phone",
    title: "Emergency Contacts",
    description: "Keep an SOS contact list ready for every outdoor trip.",
    available: true,
  },
  {
    icon: "book",
    title: "Trip Journal",
    description: "Save notes, experiences and memories from the trail.",
    available: true,
  },
];

const steps = [
  {
    icon: "map",
    title: "Create your trip",
    text: "Add a title, destination, dates and how difficult the route is.",
  },
  {
    icon: "backpack",
    title: "Pack with a checklist",
    text: "List your gear and track what is packed with a live progress bar.",
  },
  {
    icon: "cloud",
    title: "Note the weather",
    text: "Save the forecast and safety notes so they are ready on the day.",
  },
];

function FeatureCard({ icon, title, description, available }) {
  return (
    <div
      className={`${cardClass} flex h-full flex-col p-6 transition duration-300 hover:-translate-y-1 hover:border-brand/30 hover:shadow-lift sm:p-7`}
    >
      <div className="flex items-start justify-between gap-3">
        <span
          className={`flex h-12 w-12 items-center justify-center rounded-2xl ${
            available ? "bg-brand text-white" : "bg-surface-muted text-ink-subtle"
          }`}
        >
          <Icon name={icon} className="h-6 w-6" />
        </span>
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${
            available
              ? "bg-brand-soft text-brand-ink ring-brand/20 dark:ring-brand-ink/25"
              : "bg-surface-muted text-ink-subtle ring-line"
          }`}
        >
          {available ? "Available" : "Coming soon"}
        </span>
      </div>
      <h3 className="mt-5 text-lg font-bold text-ink">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-ink-muted">{description}</p>
    </div>
  );
}

export default function Home() {
  const { user, loading } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const pageRef = useRef(null);

  const closeMenu = () => setMenuOpen(false);

  useEffect(() => {
    const revealItems = pageRef.current?.querySelectorAll("[data-home-reveal]");
    if (!revealItems?.length) return;

    if (!("IntersectionObserver" in window)) {
      revealItems.forEach((item) => item.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -6% 0px" }
    );

    revealItems.forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, []);

  // Auth-aware buttons (hidden while the saved login is checked)
  const authLinks = loading ? null : user ? (
    <Link to="/dashboard" onClick={closeMenu} className={`${btnPrimary} rounded-full py-2.5 text-sm`}>
      Go to Dashboard
    </Link>
  ) : (
    <>
      <Link
        to="/login"
        onClick={closeMenu}
        className="rounded-full px-4 py-2.5 text-center text-sm font-semibold text-ink hover:bg-surface-muted"
      >
        Login
      </Link>
      <Link to="/register" onClick={closeMenu} className={`${btnPrimary} rounded-full py-2.5 text-sm`}>
        Get Started
      </Link>
    </>
  );

  return (
    <div ref={pageRef} className="min-h-screen overflow-x-hidden bg-canvas">
      <style>{`
        .home-reveal {
          opacity: 0;
          transform: translateY(22px);
          transition: opacity 650ms ease, transform 650ms cubic-bezier(.2,.7,.2,1);
        }
        .home-reveal.is-visible {
          opacity: 1;
          transform: translateY(0);
        }
        .home-hero-copy {
          animation: home-hero-enter 750ms cubic-bezier(.2,.7,.2,1) both;
        }
        .home-hero > img {
          object-position: 70% center;
        }
        @media (min-width: 640px) {
          .home-hero > img {
            object-position: center 68%;
          }
        }
        @keyframes home-hero-enter {
          from { opacity: 0; transform: translateY(18px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @media (prefers-reduced-motion: reduce) {
          .home-reveal, .home-reveal.is-visible, .home-hero-copy {
            animation: none;
            opacity: 1;
            transform: none;
            transition: none;
          }
        }
      `}</style>
      {/* Olive info strip */}
      <div className="bg-olive-strong text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-center gap-2 px-4 py-2 text-xs font-medium sm:justify-between sm:px-6 lg:px-10">
          <p className="inline-flex items-center gap-2">
            <Icon name="compass" className="h-4 w-4 shrink-0" />
            It's your time to start an adventure — plan your next trail today.
          </p>
          <p className="hidden items-center gap-2 sm:inline-flex">
            <Icon name="shield" className="h-4 w-4" />
            Stay safe on every trail
          </p>
        </div>
      </div>

      {/* Navbar */}
      <header className="sticky top-0 z-30 border-b border-line bg-surface/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-10">
          <Logo onClick={closeMenu} />

          <nav aria-label="Sections" className="hidden items-center gap-1 lg:flex">
            {sectionLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold text-ink-muted transition duration-200 hover:-translate-y-px hover:bg-surface-muted hover:text-ink"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="hidden items-center gap-2 lg:flex">
            <ThemeToggle />
            {authLinks}
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="home-mobile-menu"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-line text-ink transition duration-200 hover:bg-surface-muted active:scale-95 lg:hidden"
          >
            <Icon name={menuOpen ? "x" : "menu"} className="h-5 w-5" />
          </button>
        </div>

        {menuOpen && (
          <div id="home-mobile-menu" className="border-t border-line bg-surface px-4 pb-5 pt-3 shadow-lift lg:hidden">
            <nav aria-label="Sections" className="flex flex-col gap-1">
              {sectionLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={closeMenu}
                  className="rounded-xl px-4 py-3 font-semibold text-ink transition-colors hover:bg-surface-muted"
                >
                  {link.label}
                </a>
              ))}
            </nav>

            <div className="mt-4 border-t border-line pt-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                Theme
              </p>
              <ThemeToggle showLabels className="w-full" />
            </div>

            <div className="mt-4 flex flex-col gap-2">{authLinks}</div>
          </div>
        )}
      </header>

      <main>
        {/* Photo hero */}
        <PhotoHero image={HERO_IMAGES.home} priority className="home-hero">
          <div className="relative mx-auto flex min-h-[580px] max-w-7xl flex-col justify-center px-4 py-16 sm:min-h-[660px] sm:px-6 sm:py-20 lg:min-h-[720px] lg:px-10">
            <div className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-r from-black/50 via-black/15 to-transparent" aria-hidden="true" />
            <div className="home-hero-copy max-w-3xl">
              <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/20 px-4 py-2 text-xs font-bold uppercase tracking-[0.2em] text-white/95 shadow-sm backdrop-blur-md">
                <Icon name="mountain" className="h-4 w-4 text-[#C9DB8F]" strokeWidth={2} />
                Outdoor adventures
              </p>

              <h1 className="mt-7 text-5xl font-extrabold leading-[0.98] tracking-tight text-white drop-shadow-lg sm:text-6xl sm:leading-[0.95] lg:text-7xl">
                Discover the trail.
                <span className="mt-3 block font-script text-[0.78em] font-normal leading-tight text-[#C9DB8F] drop-shadow-md">
                  Plan every step.
                </span>
              </h1>

              <p className="mt-7 max-w-2xl text-base leading-7 text-white/90 drop-shadow sm:text-lg sm:leading-8 lg:text-xl">
                Plan your hiking routes, prepare your packing checklist and keep
                weather and safety notes ready for every adventure.
              </p>

              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                {user ? (
                  <Link to="/dashboard" className={`${btnOnHero} group rounded-full px-7 py-4 shadow-lift transition-all duration-300 hover:-translate-y-1 hover:shadow-lift active:translate-y-0`}>
                    Go to Dashboard
                    <Icon name="arrow-right" className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                  </Link>
                ) : (
                  <>
                    <Link to="/register" className={`${btnOnHero} group rounded-full px-7 py-4 shadow-lift transition-all duration-300 hover:-translate-y-1 hover:shadow-lift active:translate-y-0`}>
                      Start planning
                      <Icon name="arrow-right" className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                    </Link>
                    <Link
                      to="/login"
                      className="inline-flex items-center justify-center rounded-full border border-white/40 bg-white/10 px-7 py-4 font-semibold text-white shadow-sm backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 hover:border-white/70 hover:bg-white/20 active:translate-y-0"
                    >
                      I have an account
                    </Link>
                  </>
                )}
              </div>

              <ul className="mt-10 flex flex-wrap gap-x-6 gap-y-3 border-t border-white/20 pt-6 text-sm text-white/90">
                {["Trip plans in one place", "Packing checklists", "Weather & safety notes"].map(
                  (item) => (
                    <li key={item} className="inline-flex items-center gap-2">
                      <Icon name="check-circle" className="h-4 w-4 shrink-0 text-[#C9DB8F]" />
                      {item}
                    </li>
                  )
                )}
              </ul>
            </div>
          </div>
        </PhotoHero>

        {/* Activities */}
        <section id="activities" className="scroll-mt-20 px-4 py-20 sm:px-6 sm:py-24 lg:px-10 lg:py-28">
          <div className="mx-auto max-w-7xl">
            <div data-home-reveal>
              <SectionHeading
                center
                accent="Our top picks this season"
                title="Adventures you can plan"
                description="Whatever the trail, TrailGuard keeps your plan, gear and safety notes together."
              />
            </div>

            <div data-home-reveal className="mt-14 grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4">
              {activities.map((activity) => (
                <article
                  key={activity.title}
                  className="group relative isolate flex aspect-[4/5] items-end overflow-hidden rounded-3xl shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-lift sm:aspect-[3/4]"
                >
                  <img
                    src={activity.image}
                    alt={activity.alt}
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-0 -z-10 h-full w-full object-cover transition duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/80 via-black/25 to-transparent" aria-hidden="true" />
                  <div className="p-5 text-white sm:p-6">
                    <h3 className="text-xl font-bold drop-shadow sm:text-2xl">{activity.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-white/85">{activity.text}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="scroll-mt-20 border-y border-line bg-surface-muted/70 px-4 py-20 sm:px-6 sm:py-24 lg:px-10 lg:py-28">
          <div className="mx-auto max-w-7xl">
            <div data-home-reveal>
              <SectionHeading
                center
                accent="Everything you need"
                title="Your adventure, organized."
                description="Simple tools designed for hikers, with more on the way."
              />
            </div>

            <div data-home-reveal className="mt-14 grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
              {features.map((feature) => (
                <FeatureCard key={feature.title} {...feature} />
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="scroll-mt-20 px-4 py-20 sm:px-6 sm:py-24 lg:px-10 lg:py-28">
          <div className="mx-auto max-w-7xl">
            <div data-home-reveal>
              <SectionHeading
                center
                accent="How it works"
                title="Ready for the trail in three steps"
              />
            </div>

            <ol data-home-reveal className="mt-14 grid gap-5 md:grid-cols-3 md:gap-6">
              {steps.map((step, index) => (
                <li key={step.title} className={`${cardClass} relative overflow-hidden p-6 transition duration-300 hover:-translate-y-1 hover:shadow-lift sm:p-7`}>
                  <span
                    className="pointer-events-none absolute -right-2 -top-6 font-display text-8xl font-extrabold text-surface-muted"
                    aria-hidden="true"
                  >
                    {index + 1}
                  </span>
                  <span className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-soft text-brand-ink">
                    <Icon name={step.icon} className="h-6 w-6" />
                  </span>
                  <h3 className="relative mt-5 text-lg font-bold text-ink">
                    <span className="text-olive">Step {index + 1}.</span> {step.title}
                  </h3>
                  <p className="relative mt-2 text-sm leading-6 text-ink-muted">{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Call to action */}
        <section data-home-reveal className="px-4 pb-20 sm:px-6 sm:pb-24 lg:px-10 lg:pb-28">
          <PhotoHero image={HERO_IMAGES.dashboard} rounded className="mx-auto max-w-6xl">
            <div className="px-6 py-16 text-center sm:px-12 sm:py-20">
              <SectionHeading
                center
                inverse
                accent="Your next journey"
                title="Explore more. Worry less."
                description="Make every hiking trip more organized, prepared and memorable with TrailGuard."
              />
              <Link
                to={user ? "/dashboard" : "/register"}
                className={`${btnOnHero} mt-8 rounded-full px-7`}
              >
                {user ? "Open your dashboard" : "Create your account"}
                <Icon name="arrow-right" className="h-4 w-4" />
              </Link>
            </div>
          </PhotoHero>
        </section>
      </main>

      <Footer />
    </div>
  );
}
