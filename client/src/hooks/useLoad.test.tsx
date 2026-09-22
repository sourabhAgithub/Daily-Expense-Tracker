import { act, renderHook, waitFor, cleanup } from "@testing-library/react";
import { afterEach, describe, it, expect, vi } from "vitest";
import { useLoad } from "./useLoad";
afterEach(cleanup);
describe("data refresh", () => {
  it("clears the previous month when a new month fails to load", async () => {
    const loader = vi
      .fn()
      .mockResolvedValueOnce(["January budget"])
      .mockRejectedValueOnce(new Error("Unavailable"));
    const { result, rerender } = renderHook(
      ({ month }) => useLoad(loader, month),
      { initialProps: { month: "2026-01" } },
    );
    await waitFor(() =>
      expect(result.current.data).toEqual(["January budget"]),
    );
    rerender({ month: "2026-02" });
    await waitFor(() => expect(result.current.error).toBe("Unavailable"));
    expect(result.current.data).toBeNull();
    expect(result.current.loading).toBe(false);
  });
  it("ignores responses for a previously selected month", async () => {
    let resolveOld!: (value: string) => void;
    const loader = vi
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise<string>((resolve) => {
            resolveOld = resolve;
          }),
      )
      .mockResolvedValueOnce("February");
    const { result, rerender } = renderHook(
      ({ month }) => useLoad(loader, month),
      { initialProps: { month: "2026-01" } },
    );
    rerender({ month: "2026-02" });
    await waitFor(() => expect(result.current.data).toBe("February"));
    await act(async () => resolveOld("January"));
    expect(result.current.data).toBe("February");
  });
});
