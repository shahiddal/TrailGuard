import Icon from "./Icon";
import { useTheme } from "../context/useTheme";

const options = [
  { value: "light", label: "Light", icon: "sun" },
  { value: "dark", label: "Dark", icon: "moon" },
];

// Segmented Light / Dark switch.
// `showLabels` gives a wider version for mobile menus.
export default function ThemeToggle({ showLabels = false, className = "" }) {
  const { preference, setPreference } = useTheme();

  return (
    <div
      role="group"
      aria-label="Color theme"
      className={`inline-flex items-center gap-1 rounded-full border border-line bg-surface-muted p-1 ${className}`}
    >
      {options.map((option) => {
        const active = preference === option.value;

        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            aria-label={showLabels ? undefined : `${option.label} theme`}
            title={`${option.label} theme`}
            onClick={() => setPreference(option.value)}
            className={`inline-flex items-center justify-center gap-1.5 rounded-full text-sm font-semibold transition ${
              showLabels ? "flex-1 px-3 py-2" : "h-8 w-8"
            } ${
              active
                ? "bg-surface text-brand-ink shadow-sm ring-1 ring-line"
                : "text-ink-subtle hover:text-ink"
            }`}
          >
            <Icon name={option.icon} className="h-4 w-4" />
            {showLabels && <span>{option.label}</span>}
          </button>
        );
      })}
    </div>
  );
}
