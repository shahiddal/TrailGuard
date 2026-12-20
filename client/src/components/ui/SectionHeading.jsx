// Section title with a small hand-lettered accent line above it.
export default function SectionHeading({ accent, title, description, center = false, inverse = false }) {
  return (
    <div className={center ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}>
      {accent && (
        <p
          className={`font-script text-xl sm:text-2xl ${
            inverse ? "text-[#C9DB8F]" : "text-olive"
          }`}
        >
          {accent}
        </p>
      )}
      <h2
        className={`mt-1 text-3xl font-bold tracking-tight sm:text-4xl ${
          inverse ? "text-white" : "text-ink"
        }`}
      >
        {title}
      </h2>
      {description && (
        <p className={`mt-3 leading-7 ${inverse ? "text-white/80" : "text-ink-muted"}`}>
          {description}
        </p>
      )}
    </div>
  );
}
