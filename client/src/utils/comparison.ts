export function comparisonRanges(month: string, today: string) {
  if (month > today.slice(0, 7)) return null;
  const currentStart = `${month}-01`;
  const start = new Date(`${currentStart}T00:00:00Z`);
  const previous = new Date(start);
  previous.setUTCMonth(previous.getUTCMonth() - 1);
  const previousMonth = previous.toISOString().slice(0, 7);
  const currentLast = new Date(
    Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 0),
  ).getUTCDate();
  const previousLast = new Date(
    Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), 0),
  ).getUTCDate();
  const partial = month === today.slice(0, 7);
  const day = partial
    ? Math.min(Number(today.slice(8)), previousLast)
    : currentLast;
  return {
    previousMonth,
    partial,
    currentFrom: currentStart,
    currentTo: `${month}-${String(day).padStart(2, "0")}`,
    previousFrom: `${previousMonth}-01`,
    previousTo: `${previousMonth}-${String(partial ? day : previousLast).padStart(2, "0")}`,
  };
}
export function comparisonValues(currentCents: number, previousCents: number) {
  return {
    currentCents,
    previousCents,
    differenceCents: currentCents - previousCents,
    percentageChange:
      previousCents === 0
        ? null
        : Math.round(((currentCents - previousCents) / previousCents) * 10000) /
          100,
  };
}
