"use client";

import { useEffect, useState } from "react";
import { THEME_STORAGE_KEY } from "@/lib/theme-init";

type Mode = "light" | "dark";

const systemMode = (): Mode => (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
const currentMode = (): Mode => {
  const set = document.documentElement.dataset["theme"];
  return set === "light" || set === "dark" ? set : systemMode();
};

/** A small switch between light and dark, unstyled: the theme passes its own `className`. The saved choice is applied before paint by the inline script in Layout. */
export function ThemeToggle({ className }: { className: string }) {
  const [mode, setMode] = useState<Mode | undefined>(undefined);
  useEffect(() => setMode(currentMode()), []);

  const toggle = () => {
    const next: Mode = currentMode() === "dark" ? "light" : "dark";
    document.documentElement.dataset["theme"] = next;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Storage can be blocked; the choice then lasts for this page view only.
    }
    setMode(next);
  };

  return (
    <button type="button" className={className} onClick={toggle} aria-label="Dark mode" aria-pressed={mode === undefined ? undefined : mode === "dark"}>
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
        <circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" strokeWidth="2" />
        <path d="M12 4a8 8 0 0 0 0 16z" fill="currentColor" />
      </svg>
    </button>
  );
}
