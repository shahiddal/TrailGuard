import Icon from "./Icon";

const tips = [
  {
    icon: "calendar",
    title: "Pick realistic dates",
    text: "Leave a buffer day for bad weather or slow trail conditions.",
  },
  {
    icon: "backpack",
    title: "Build your checklist next",
    text: "After saving, open the trip to add packing items.",
  },
  {
    icon: "cloud",
    title: "Check the forecast",
    text: "Add weather and safety notes on the trip details page.",
  },
];

export default function TripTips() {
  return (
    <aside className="relative isolate overflow-hidden rounded-3xl bg-hero p-6 text-white shadow-lift sm:p-8 lg:sticky lg:top-24">
      <img
        src="/images/trip-hills.webp"
        alt=""
        loading="lazy"
        decoding="async"
        className="absolute inset-0 -z-10 h-full w-full object-cover"
      />
      <div
        className="absolute inset-0 -z-10 bg-gradient-to-b from-black/60 via-black/70 to-black/85"
        aria-hidden="true"
      />

      <p className="font-script text-2xl text-[#C9DB8F]">Planning tips</p>
      <h2 className="mt-1 text-2xl font-bold">Stay trail-ready</h2>

      <ul className="mt-6 space-y-5">
        {tips.map((tip) => (
          <li key={tip.title} className="flex gap-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-[#C9DB8F] backdrop-blur-sm">
              <Icon name={tip.icon} className="h-5 w-5" />
            </span>
            <div>
              <p className="font-semibold">{tip.title}</p>
              <p className="mt-1 text-sm leading-6 text-white/80">{tip.text}</p>
            </div>
          </li>
        ))}
      </ul>
    </aside>
  );
}
