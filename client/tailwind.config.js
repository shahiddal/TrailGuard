/** @type {import('tailwindcss').Config} */

// Semantic colors read CSS variables (defined in src/index.css),
// so one class like `bg-surface` works in both light and dark mode.
const token = (name) => `rgb(var(--tg-${name}) / <alpha-value>)`;

export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  // Dark mode is switched by adding the `dark` class to <html>
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        canvas: token("canvas"),
        surface: {
          DEFAULT: token("surface"),
          muted: token("surface-muted"),
        },
        line: token("line"),
        ink: {
          DEFAULT: token("ink"),
          muted: token("ink-muted"),
          subtle: token("ink-subtle"),
        },
        brand: {
          DEFAULT: token("brand"),
          hover: token("brand-hover"),
          ink: token("brand-ink"),
          soft: token("brand-soft"),
        },
        hero: token("hero"),
        olive: {
          DEFAULT: token("olive"),
          strong: token("olive-strong"),
        },
      },
      fontFamily: {
        display: ["Outfit", "Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        script: ["Caveat Brush", "cursive"],
        sans: [
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Roboto",
          "Helvetica Neue",
          "Arial",
          "sans-serif",
        ],
      },
      boxShadow: {
        card: "0 1px 2px rgb(16 24 20 / 0.04), 0 12px 32px -16px rgb(16 24 20 / 0.14)",
        lift: "0 2px 4px rgb(16 24 20 / 0.05), 0 24px 48px -20px rgb(16 24 20 / 0.22)",
      },
    },
  },
  plugins: [],
};
