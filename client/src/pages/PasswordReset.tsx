import { useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import { api } from "../services/api";
import { useAuth } from "../hooks/useAuth";
import { ErrorMessage, Success } from "../components/ui";
export function PasswordReset() {
  const { user, setUser, logout } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password"));
    if (password !== String(form.get("confirmPassword"))) {
      setError("Passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      const result = await api.resetPassword(
        String(form.get("email")).trim(),
        String(form.get("recoveryCode")),
        password,
      );
      setUser(null);
      setMessage(result.message);
    } catch {
      setError(
        "Unable to reset your password. Check your email and recovery code, or try again later.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="password-reset-page">
      <section className="panel password-reset-card">
        <Link className="text-link" to="/login">
          Back to sign in
        </Link>
        <h1>Reset your password</h1>
        <p className="muted">
          Enter your email and the recovery code you saved to choose a new
          password. No email will be sent.
        </p>
        <ErrorMessage message={error} />
        <Success message={message} />
        {user?.isGuest ? (
          <button
            className="button secondary"
            onClick={() => {
              void logout().catch(() => setError("Unable to exit guest mode."));
            }}
          >
            Exit guest mode to reset your account password
          </button>
        ) : message ? (
          <Link className="button secondary" to="/login">
            Return to sign in
          </Link>
        ) : (
          <form onSubmit={submit}>
            <label>
              Email address
              <input
                name="email"
                type="email"
                autoComplete="email"
                required
                maxLength={254}
                disabled={busy}
              />
            </label>
            <label>
              Recovery code
              <input
                name="recoveryCode"
                type="password"
                autoComplete="off"
                spellCheck={false}
                required
                maxLength={80}
                disabled={busy}
              />
            </label>
            <label>
              New password
              <input
                name="password"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                maxLength={128}
                disabled={busy}
              />
            </label>
            <label>
              Confirm new password
              <input
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                maxLength={128}
                disabled={busy}
              />
            </label>
            <p className="field-help">
              Resetting your password signs you out on all devices. Your saved
              recovery code stays the same.
            </p>
            <button className="button primary full" disabled={busy}>
              {busy ? "Please wait…" : "Reset password"}
            </button>
            <p className="field-help">
              Lost your code? If you remember your password, sign in and open
              Account security to generate a replacement. Without either, you
              cannot recover this account.
            </p>
          </form>
        )}
      </section>
    </main>
  );
}
