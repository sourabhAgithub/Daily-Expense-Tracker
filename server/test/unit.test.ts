import { test } from "node:test";
import assert from "node:assert/strict";
import { hashPassword, verifyPassword } from "../src/utils/auth.js";
import { budgetValues, monthRange } from "../src/services/data.js";
import { expense, dateString, expenseQuery } from "../src/validation/index.js";
test("passwords are salted and verified", async () => {
  const a = await hashPassword("correct password");
  assert.notEqual(a, await hashPassword("correct password"));
  assert.equal(await verifyPassword("correct password", a), true);
  assert.equal(await verifyPassword("wrong password", a), false);
});
test("budget values handle unspent and exceeded budgets exactly", () => {
  assert.deepEqual(budgetValues(10000, 0), {
    spentCents: 0,
    remainingCents: 10000,
    percentageUsed: 0,
  });
  assert.deepEqual(budgetValues(10000, 12501), {
    spentCents: 12501,
    remainingCents: -2501,
    percentageUsed: 125.01,
  });
});
test("date validation rejects impossible dates and reversed ranges", () => {
  assert.equal(dateString.safeParse("2025-02-29").success, false);
  assert.equal(dateString.safeParse("2024-02-29").success, true);
  assert.equal(
    expenseQuery.safeParse({ from: "2026-03-02", to: "2026-03-01" }).success,
    false,
  );
  assert.equal(
    monthRange("2026-12").lt.toISOString().slice(0, 10),
    "2027-01-01",
  );
});
test("expense money must be positive integer cents", () => {
  const input = {
    amountCents: 0.1,
    categoryId: "b09b1f0a-7829-4f63-8b8e-cdb9a0000001",
    description: "Coffee",
    expenseDate: "2026-09-21",
    paymentMethod: "CASH",
  };
  assert.equal(expense.safeParse(input).success, false);
  assert.equal(expense.safeParse({ ...input, amountCents: -1 }).success, false);
  assert.equal(expense.safeParse({ ...input, amountCents: 150 }).success, true);
});

test("comparison date ranges match elapsed days and use full past months", async () => {
  const { comparisonRanges, comparisonValues } =
    await import("../src/services/comparison.js");
  assert.equal(
    comparisonRanges("2024-03", "2024-03-31")?.currentTo,
    "2024-03-29",
  );
  assert.equal(
    comparisonRanges("2024-03", "2024-03-31")?.previousTo,
    "2024-02-29",
  );
  assert.equal(
    comparisonRanges("2026-09", "2026-09-20")?.previousTo,
    "2026-08-20",
  );
  assert.equal(
    comparisonRanges("2026-01", "2026-09-20")?.previousFrom,
    "2025-12-01",
  );
  assert.equal(comparisonRanges("2026-10", "2026-09-20"), null);
  assert.equal(comparisonValues(100, 0).percentageChange, null);
  assert.equal(comparisonValues(100, 200).percentageChange, -50);
});
