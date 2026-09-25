import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { Auth } from "./Auth";
import { api } from "../services/api";
vi.mock("../services/api", () => ({ api: { login: vi.fn() } }));
vi.mock("../hooks/useAuth", () => ({
  useAuth: () => ({
    user: null,
    loading: false,
    setUser: vi.fn(),
    startGuest: vi.fn(),
  }),
}));
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});
it.each([
  "User not found",
  "Incorrect password",
  "Database connection failed",
  "Failed to fetch",
  "Too many attempts",
])("hides raw login error: %s", async (message) => {
  vi.mocked(api.login).mockRejectedValue(new Error(message));
  render(
    <MemoryRouter>
      <Auth />
    </MemoryRouter>,
  );
  fireEvent.change(screen.getByLabelText("Email address"), {
    target: { value: "test@example.com" },
  });
  fireEvent.change(screen.getByLabelText("Password"), {
    target: { value: "wrong-password" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Unable to sign in. Check your email and password, or try again later.",
  );
  expect(screen.queryByText(message)).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Sign in" })).toBeEnabled();
});
