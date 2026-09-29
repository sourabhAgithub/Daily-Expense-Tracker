import { describe, it, expect } from "vitest";
import {
  parseAmount,
  amountInput,
  money,
  monthFromBudgetTitle,
} from "./format";
describe("money handling", () => {
  it("converts decimal input to integer paise without rounding errors", () => {
    expect(parseAmount("0.29")).toBe(29);
    expect(parseAmount("1234.5")).toBe(123450);
    expect(parseAmount("1000000.00")).toBe(100000000);
    expect(amountInput(29)).toBe("0.29");
    expect(amountInput(123450)).toBe("1234.50");
  });
  it.each(["0", "-1", "1.001", "1e3", "Infinity", "abc", "1000000.01", ""])(
    "rejects invalid amount %s",
    (value) => expect(() => parseAmount(value)).toThrow(),
  );
  it("formats INR currency", () => expect(money(123450)).toContain("1,234.50"));
  it("reads an exact month and year from a budget title", () => {
    expect(monthFromBudgetTitle("October 2026")).toBe("2026-10");
    expect(monthFromBudgetTitle("  january 2027 ")).toBe("2027-01");
    expect(monthFromBudgetTitle("October travel plan")).toBeNull();
  });
});
