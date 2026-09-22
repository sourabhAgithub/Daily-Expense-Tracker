import { afterEach, describe, it, expect, vi } from "vitest";
import { request, SESSION_EXPIRED_EVENT } from "./api";
afterEach(() => vi.unstubAllGlobals());
describe("session expiry", () => {
  it("notifies authentication when a protected request returns 401", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue({
          status: 401,
          ok: false,
          json: async () => ({ error: { message: "Session expired" } }),
        }),
    );
    const listener = vi.fn();
    window.addEventListener(SESSION_EXPIRED_EVENT, listener);
    await expect(request("/expenses")).rejects.toThrow("Session expired");
    expect(listener).toHaveBeenCalledOnce();
    window.removeEventListener(SESSION_EXPIRED_EVENT, listener);
  });
  it.each(["/auth/login", "/auth/register"])(
    "does not expire a session for failed %s",
    async (path) => {
      vi.stubGlobal(
        "fetch",
        vi
          .fn()
          .mockResolvedValue({
            status: 401,
            ok: false,
            json: async () => ({ error: { message: "Invalid credentials" } }),
          }),
      );
      const listener = vi.fn();
      window.addEventListener(SESSION_EXPIRED_EVENT, listener);
      await expect(request(path)).rejects.toThrow("Invalid credentials");
      expect(listener).not.toHaveBeenCalled();
      window.removeEventListener(SESSION_EXPIRED_EVENT, listener);
    },
  );
});
