/* global document, localStorage */
// Runs before the page is painted to avoid flashing the wrong theme on reload.
try {
  const saved = localStorage.getItem("daybook:theme");
  document.documentElement.dataset.theme =
    saved === "green" || saved === "custom"
      ? "custom"
      : saved === "dark"
        ? "dark"
        : "light";
} catch {
  document.documentElement.dataset.theme = "light";
}
