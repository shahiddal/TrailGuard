import Icon from "./Icon";

export default function Footer() {
  return (
    <footer className="mt-auto bg-hero text-white">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 text-center sm:flex-row sm:px-6 sm:text-left lg:px-10">
        <div>
          <p className="inline-flex items-center gap-2 font-display text-lg font-bold">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10">
              <Icon name="mountain" className="h-4 w-4" strokeWidth={2} />
            </span>
            TrailGuard
          </p>
          <p className="mt-1 font-script text-lg text-[#C9DB8F]">
            Plan your adventure. Stay safe.
          </p>
        </div>

        <p className="text-sm text-white/70">
          © {new Date().getFullYear()} TrailGuard · Hiking trip planner
        </p>
      </div>
    </footer>
  );
}
