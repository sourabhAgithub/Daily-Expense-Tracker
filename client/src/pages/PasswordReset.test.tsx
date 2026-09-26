import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { PasswordReset } from "./PasswordReset";
import { api } from "../services/api";
const mocks = vi.hoisted(() => ({
  setUser: vi.fn(),
  setRecoveryCode: vi.fn(),
}));
vi.mock("../services/api", () => ({ api: { resetPassword: vi.fn() } }));
vi.mock("../hooks/useAuth", () => ({
  useAuth: () => ({ user: null, ...mocks, logout: vi.fn() }),
}));
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});
function fill() {
  fireEvent.change(screen.getByLabelText("Email address"), {
    target: { value: "test@example.com" },
  });
  fireEvent.change(screen.getByLabelText("Recovery code"), {
    target: { value: "ABCDE-12345" },
  });
  fireEvent.change(screen.getByLabelText("New password"), {
    target: { value: "new-password-123" },
  });
}
it("requires confirmation before submitting recovery credentials", async () => {
  render(
    <MemoryRouter>
      <PasswordReset />
    </MemoryRouter>,
  );
  fill();
  fireEvent.change(screen.getByLabelText("Confirm new password"), {
    target: { value: "different-password" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Reset password" }));
  expect(screen.getByRole("alert")).toHaveTextContent("Passwords do not match");
  expect(api.resetPassword).not.toHaveBeenCalled();
});
it("keeps the saved recovery code after reset and clears authentication", async () => {
  vi.mocked(api.resetPassword).mockResolvedValue({
    signedOut: true,
    message:
      "Password changed. Your recovery code stays the same. Sign in with your new password.",
  });
  render(
    <MemoryRouter>
      <PasswordReset />
    </MemoryRouter>,
  );
  fill();
  fireEvent.change(screen.getByLabelText("Confirm new password"), {
    target: { value: "new-password-123" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Reset password" }));
  expect(await screen.findByRole("status")).toHaveTextContent(
    "Password changed",
  );
  expect(api.resetPassword).toHaveBeenCalledWith(
    "test@example.com",
    "ABCDE-12345",
    "new-password-123",
  );
  expect(mocks.setRecoveryCode).not.toHaveBeenCalled();
  expect(mocks.setUser).toHaveBeenCalledWith(null);
});
it("uses a generic message for rejected codes and unknown accounts", async () => {
  vi.mocked(api.resetPassword).mockRejectedValue(new Error("internal details"));
  render(
    <MemoryRouter>
      <PasswordReset />
    </MemoryRouter>,
  );
  fill();
  fireEvent.change(screen.getByLabelText("Confirm new password"), {
    target: { value: "new-password-123" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Reset password" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Unable to reset your password. Check your email and recovery code",
  );
  expect(screen.queryByText("internal details")).not.toBeInTheDocument();
});
