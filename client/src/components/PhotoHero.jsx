import TornEdge from "./TornEdge";

// Full-bleed photo with a dark gradient overlay for readable white text.
// `rounded` makes a card-style hero inside a page; otherwise it is full width
// with a torn mountain edge at the bottom.
export default function PhotoHero({
  image,
  alt = "",
  priority = false,
  rounded = false,
  className = "",
  children,
}) {
  return (
    <section
      className={`relative isolate overflow-hidden bg-hero ${
        rounded ? "rounded-3xl shadow-lift" : ""
      } ${className}`}
    >
      <img
        src={image}
        alt={alt}
        className="absolute inset-0 -z-10 h-full w-full object-cover"
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
        decoding="async"
      />
      {/* Overlay: darker at the bottom-left where text sits */}
      <div
        className="absolute inset-0 -z-10 bg-gradient-to-t from-black/75 via-black/45 to-black/25 dark:from-black/85 dark:via-black/55 dark:to-black/35"
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 -z-10 bg-gradient-to-r from-black/45 to-transparent"
        aria-hidden="true"
      />

      {children}

      {!rounded && <TornEdge />}
    </section>
  );
}
