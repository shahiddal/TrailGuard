import { useCallback, useEffect, useState } from "react";
import { ThemeContext } from "./theme-context";

// Same key is read by the inline script in index.html
const STORAGE_KEY = "trailguard-theme";
const PREFERENCES = ["light", "dark"];

// Anything else (nothing saved, or an old "system" value) falls back to light
const readPreference = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return PREFERENCES.includes(saved) ? saved : "light";
  } catch {
    return "light";
  }
};

export const ThemeProvider = ({ children }) => {
  // What the user picked: "light" or "dark"
  const [preference, setPreferenceState] = useState(readPreference);

  // The theme shown on screen
  const theme = preference;

  // Keep other open tabs in sync
  useEffect(() => {
    const handleStorage = (e) => {
      if (e.key === STORAGE_KEY) {
        setPreferenceState(PREFERENCES.includes(e.newValue) ? e.newValue : "light");
      }
    };

    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  // Apply the theme to <html>
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", theme === "dark");
    root.style.colorScheme = theme;
  }, [theme]);

  const setPreference = useCallback((value) => {
    if (!PREFERENCES.includes(value)) return;

    setPreferenceState(value);

    try {
      localStorage.setItem(STORAGE_KEY, value);
    } catch {
      // Storage can be blocked (private mode); theme still works for this visit
    }
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, preference, setPreference }}>
      {children}
    </ThemeContext.Provider>
  );
};
