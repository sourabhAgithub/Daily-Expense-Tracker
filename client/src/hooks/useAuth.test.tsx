import { afterEach, describe, it, expect, vi } from "vitest";
import { render, screen, waitFor, act, cleanup } from "@testing-library/react";
import { AuthProvider, useAuth } from "./useAuth";
import { api, SESSION_EXPIRED_EVENT } from "../services/api";
vi.mock("../services/api", () => ({
  SESSION_EXPIRED_EVENT: "daybook:session-expired",
  api: { me: vi.fn(), logout: vi.fn() },
}));
afterEach(cleanup);
function Status() {
  const { user } = useAuth();
  return <div>{user ? user.name : "Signed out"}</div>;
}
describe("authentication state", () => {
  it("clears the authenticated user immediately on session expiry", async () => {
    vi.mocked(api.me).mockResolvedValue({
      user: {
        id: "one",
        name: "Alex",
        email: "alex@example.com",
        onboardingCompletedAt: null,
      },
    });
    render(
      <AuthProvider>
        <Status />
      </AuthProvider>,
    );
    await waitFor(() => expect(screen.getByText("Alex")).toBeInTheDocument());
    act(() => window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT)));
    expect(screen.getByText("Signed out")).toBeInTheDocument();
  });
});
