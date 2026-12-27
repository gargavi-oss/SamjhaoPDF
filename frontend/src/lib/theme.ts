import { useSyncExternalStore } from "react";

// The class on <html> is the only place that holds the theme. index.html sets it first.
const root = document.documentElement;
const listeners = new Set<() => void>();
const isDark = () => root.classList.contains("dark");

function apply(dark: boolean) {
  root.classList.toggle("dark", dark);
  for (const listener of listeners) listener();
}

// Follow the computer's setting until the user picks one.
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (event) => {
  try {
    if (localStorage.getItem("theme")) return;
  } catch {}
  apply(event.matches);
});

function toggle() {
  apply(!isDark());
  try {
    localStorage.setItem("theme", isDark() ? "dark" : "light");
  } catch {} // private windows may not allow it
}

export function useTheme() {
  const dark = useSyncExternalStore((onChange) => {
    listeners.add(onChange);
    return () => listeners.delete(onChange);
  }, isDark);
  return { dark, toggle };
}
