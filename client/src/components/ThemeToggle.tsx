import { useEffect, useState } from "react";
import { Palette, Moon, Sun } from "lucide-react";
const key = "daybook:theme";
type Theme = "light" | "custom" | "dark";
function readTheme(value: string | null | undefined): Theme {
  if (value === "green") return "custom";
  return value === "dark" || value === "custom" ? value : "light";
}
export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(() =>
    readTheme(document.documentElement.dataset.theme),
  );
  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key === key) setTheme(readTheme(event.newValue));
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute(
        "content",
        theme === "dark"
          ? "#080808"
          : theme === "custom"
            ? "#111c18"
            : "#f7f8fa",
      );
  }, [theme]);
  function changeTheme(next: Theme) {
    setTheme(next);
    try {
      localStorage.setItem(key, next);
    } catch {
      /* Theme still works when browser storage is unavailable. */
    }
  }
  const next: Theme =
    theme === "light" ? "custom" : theme === "custom" ? "dark" : "light";
  const names = {
    light: "Light mode",
    custom: "Custom mode",
    dark: "Dark mode",
  };
  const Icon = theme === "light" ? Sun : theme === "custom" ? Palette : Moon;
  return (
    <div className="theme-toolbar">
      <button
        type="button"
        className="button secondary theme-toggle"
        onClick={() => changeTheme(next)}
        aria-label={names[theme]}
        title={`Current: ${names[theme]}. Switch to ${names[next]}`}
      >
        <Icon size={18} aria-hidden="true" />
        {names[theme]}
      </button>
    </div>
  );
}
