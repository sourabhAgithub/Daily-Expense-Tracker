import { it, expect } from "vitest";
import { comparisonRanges, comparisonValues } from "./comparison";
it("matches elapsed days, clamps both periods to February and handles year boundaries", () => {
  expect(comparisonRanges("2026-03", "2026-03-31")).toMatchObject({
    currentTo: "2026-03-28",
    previousTo: "2026-02-28",
    partial: true,
  });
  expect(comparisonRanges("2024-03", "2024-03-31")?.previousTo).toBe(
    "2024-02-29",
  );
  expect(comparisonRanges("2026-01", "2026-09-25")).toMatchObject({
    previousFrom: "2025-12-01",
    previousTo: "2025-12-31",
    currentTo: "2026-01-31",
    partial: false,
  });
  expect(comparisonRanges("2026-10", "2026-09-25")).toBeNull();
  expect(comparisonValues(100, 0).percentageChange).toBeNull();
  expect(comparisonValues(0, 100).percentageChange).toBe(-100);
});
