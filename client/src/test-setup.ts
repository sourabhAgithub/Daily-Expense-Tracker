import "@testing-library/jest-dom/vitest";
// jsdom does not implement scrolling; browser tests verify actual scroll behavior.
Object.defineProperty(window, "scrollTo", { writable: true, value: () => {} });
