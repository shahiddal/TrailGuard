// Ragged mountain-ridge edge placed at the bottom of a photo hero.
// It is filled with the page background, so it "cuts" the photo.
export default function TornEdge({ className = "" }) {
  return (
    <svg
      viewBox="0 0 1440 64"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
      className={`pointer-events-none absolute inset-x-0 -bottom-px h-8 w-full fill-canvas sm:h-12 lg:h-16 ${className}`}
    >
      <path d="M0 40 L60 30 L110 44 L170 22 L230 38 L300 18 L360 36 L420 28 L470 42 L540 14 L600 34 L660 26 L720 40 L780 10 L840 32 L900 24 L960 40 L1030 20 L1090 36 L1150 26 L1210 42 L1270 16 L1330 34 L1390 24 L1440 34 V64 H0 Z" />
    </svg>
  );
}
