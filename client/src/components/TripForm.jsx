// Shared form fields for the Create Trip and Edit Trip pages.
// Pages keep their own state, validation and API calls.
import Icon from "./Icon";
import { Alert } from "./ui/States";
import {
  btnPrimary,
  btnSecondary,
  inputClass,
  labelClass,
} from "./ui/styles";

const difficultyOptions = [
  { value: "Easy", icon: "leaf", hint: "Gentle, well-marked trails" },
  { value: "Moderate", icon: "mountain", hint: "Some climbing and longer days" },
  { value: "Difficult", icon: "trending-up", hint: "Steep, long or remote" },
];

export default function TripForm({
  formData,
  onChange,
  onSubmit,
  error,
  submitting,
  submitLabel,
  submittingLabel,
  onCancel,
}) {
  return (
    <form onSubmit={onSubmit} className="space-y-6" noValidate={false}>
      {error && <Alert>{error}</Alert>}

      {/* Title */}
      <div>
        <label htmlFor="title" className={labelClass}>
          Trip title
        </label>
        <input
          id="title"
          type="text"
          name="title"
          value={formData.title}
          onChange={onChange}
          minLength={3}
          maxLength={100}
          required
          className={inputClass}
          placeholder="e.g. Weekend Mountain Trek"
        />
      </div>

      {/* Destination */}
      <div>
        <label htmlFor="destination" className={labelClass}>
          Destination
        </label>
        <div className="relative">
          <Icon
            name="map-pin"
            className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-subtle"
          />
          <input
            id="destination"
            type="text"
            name="destination"
            value={formData.destination}
            onChange={onChange}
            maxLength={150}
            required
            className={`${inputClass} pl-11`}
            placeholder="e.g. Mount Abu"
          />
        </div>
      </div>

      {/* Dates */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="startDate" className={labelClass}>
            Start date
          </label>
          <input
            id="startDate"
            type="date"
            name="startDate"
            value={formData.startDate}
            onChange={onChange}
            required
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="endDate" className={labelClass}>
            End date
          </label>
          <input
            id="endDate"
            type="date"
            name="endDate"
            value={formData.endDate}
            onChange={onChange}
            min={formData.startDate || undefined}
            required
            className={inputClass}
          />
        </div>
      </div>

      {/* Difficulty */}
      <fieldset>
        <legend className={labelClass}>Difficulty</legend>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {difficultyOptions.map((option) => {
            const selected = formData.difficulty === option.value;

            return (
              <label
                key={option.value}
                className={`relative flex cursor-pointer items-center gap-3 rounded-2xl border p-4 transition duration-200 hover:-translate-y-0.5 hover:shadow-card has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-brand/25 sm:flex-col sm:items-start sm:gap-2 ${
                  selected
                    ? "border-brand bg-brand-soft shadow-sm dark:border-brand-ink/60"
                    : "border-line bg-surface hover:border-brand/40 dark:bg-surface-muted"
                }`}
              >
                <input
                  type="radio"
                  name="difficulty"
                  value={option.value}
                  checked={selected}
                  onChange={onChange}
                  className="sr-only"
                />
                <span
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl transition-colors ${
                    selected
                      ? "bg-brand text-white"
                      : "bg-surface-muted text-ink-muted dark:bg-surface"
                  }`}
                >
                  <Icon name={option.icon} className="h-5 w-5" />
                </span>
                <span className="min-w-0">
                  <span className="block font-semibold text-ink">{option.value}</span>
                  <span className="block text-xs leading-5 text-ink-muted">{option.hint}</span>
                </span>
                {selected && (
                  <Icon
                    name="check-circle"
                    className="absolute right-3 top-3 h-5 w-5 text-brand-ink"
                  />
                )}
              </label>
            );
          })}
        </div>
      </fieldset>

      {/* Description */}
      <div>
        <label htmlFor="description" className={labelClass}>
          Description{" "}
          <span className="font-normal text-ink-subtle">(optional)</span>
        </label>
        <textarea
          id="description"
          name="description"
          value={formData.description}
          onChange={onChange}
          maxLength={1000}
          rows={5}
          className={`${inputClass} resize-y`}
          placeholder="Route highlights, meeting point, who is coming..."
        />
        <p className="mt-1.5 text-right text-xs text-ink-subtle">
          {formData.description.length}/1000
        </p>
      </div>

      {/* Actions */}
      <div className="flex flex-col-reverse gap-3 border-t border-line pt-6 sm:flex-row sm:justify-end">
        <button type="button" onClick={onCancel} className={`${btnSecondary} transition duration-200 hover:-translate-y-0.5`}>
          Cancel
        </button>

        <button type="submit" disabled={submitting} className={`${btnPrimary} transition duration-200 hover:-translate-y-0.5`}>
          {submitting && (
            <span
              className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
              aria-hidden="true"
            />
          )}
          {submitting ? submittingLabel : submitLabel}
          {!submitting && <Icon name="arrow-right" className="h-4 w-4" />}
        </button>
      </div>
    </form>
  );
}
